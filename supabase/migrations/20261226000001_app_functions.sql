-- Everything the student and admin panels call. Builds on 20261225000001_schema.sql.
-- Lists come back as jsonb so the API's 1,000-row limit can't silently cut them short.

-- ---------- the No-Calculator Lab was dropped from the product ----------
drop table public.lab_lessons;
alter table public.tests drop constraint tests_type_check, add constraint tests_type_check check (type in ('mock', 'topical', 'speed'));
alter table public.attempts drop constraint attempts_type_check, add constraint attempts_type_check check (type in ('mock', 'topical', 'speed'));

-- ---------- new columns ----------
alter table public.questions add column number integer generated always as identity unique; -- shown as M-0012 / E-0012
alter table public.attempts add column topic_id uuid references public.topics (id) on delete restrict; -- topic practice has no test
create index on public.attempts (topic_id);
create unique index attempts_one_open_practice on public.attempts (user_id, topic_id) where status = 'in_progress' and topic_id is not null;

-- ---------- rate limits ----------
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1
);
alter table public.rate_limits enable row level security; -- no policies: only the functions below touch it

create function public.hit_rate_limit(p_key text, p_max integer, p_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hits integer;
begin
  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning hits into v_hits;
  if random() < 0.01 then delete from public.rate_limits where window_start < now() - interval '2 days'; end if;
  return v_hits <= p_max;
end $$;

-- ---------- helpers ----------
create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NOT_ADMIN' using errcode = '42501'; end if;
end $$;

create function private.require_access() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_access() then raise exception 'NO_ACCESS' using errcode = '42501'; end if;
end $$;

create function private.log(p_action text, p_entity text, p_id text, p_before jsonb, p_after jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, entity, entity_id, before, after) values (auth.uid(), p_action, p_entity, p_id, p_before, p_after);
$$;

create function private.question_code(q public.questions) returns text
language sql stable security definer set search_path = '' as $$
  select case s.key when 'maths' then 'M-' else 'E-' end || lpad(q.number::text, 4, '0') from public.subjects s where s.id = q.subject_id;
$$;

-- One question as the app needs it. p_key adds the answer and explanation; only pass true once they may be seen.
create function private.question_json(q public.questions, p_key boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', q.id, 'code', private.question_code(q), 'topic_id', q.topic_id, 'passage_id', q.passage_id,
      'subject', (select key from public.subjects where id = q.subject_id), 'difficulty', q.difficulty,
      'stem', q.stem, 'stem_image_path', q.stem_image_path, 'options', q.options, 'est_time_seconds', q.est_time_seconds)
    || case when p_key then jsonb_build_object('correct_option', q.correct_option, 'explanation', q.explanation,
      'explanation_image_path', q.explanation_image_path) else '{}'::jsonb end;
$$;

create function private.attempt_passages(p_attempt uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.passages p where p.id in (
    select q.passage_id from public.attempt_answers aa join public.questions q on q.id = aa.question_id where aa.attempt_id = p_attempt);
$$;

-- ---------- exam engine ----------
-- New attempts only use published questions, so unpublishing a broken one takes effect at once.
create or replace function public.start_attempt(p_test_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_test public.tests; v_open public.attempts; v_id uuid;
begin
  perform private.require_access();
  perform 1 from public.profiles where id = v_user for update; -- one start at a time per student

  select * into v_open from public.attempts where user_id = v_user and test_id = p_test_id and status = 'in_progress' for update;
  if found then
    if v_open.deadline_at is null or now() <= v_open.deadline_at then return v_open.id; end if;
    perform private.finish_attempt(v_open.id, 'auto_submitted');
  end if;

  select * into v_test from public.tests
   where id = p_test_id and status = 'published' and (visible_from is null or visible_from <= now());
  if not found then raise exception 'TEST_NOT_AVAILABLE'; end if;
  if not exists (select 1 from public.test_questions tq join public.questions q on q.id = tq.question_id
                  where tq.test_id = p_test_id and q.status = 'published') then raise exception 'TEST_EMPTY'; end if;

  insert into public.attempts (user_id, test_id, type, attempt_number, deadline_at)
  values (v_user, p_test_id, v_test.type,
    (select coalesce(max(attempt_number), 0) + 1 from public.attempts where user_id = v_user and test_id = p_test_id),
    now() + make_interval(secs => v_test.duration_seconds))
  returning id into v_id;

  insert into public.attempt_answers (attempt_id, question_id, question_version, section, position)
  select v_id, tq.question_id, q.version, tq.section, row_number() over (order by tq.position)
    from public.test_questions tq join public.questions q on q.id = tq.question_id
   where tq.test_id = p_test_id and q.status = 'published';
  return v_id;
end $$;

create or replace function public.get_attempt(p_attempt_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.attempts;
begin
  perform private.require_access();
  select * into v from public.attempts where id = p_attempt_id and user_id = auth.uid() and test_id is not null for update;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status = 'in_progress' and now() > v.deadline_at then
    perform private.finish_attempt(v.id, 'auto_submitted');
    select * into v from public.attempts where id = v.id;
  end if;
  if v.status <> 'in_progress' then return jsonb_build_object('attempt', to_jsonb(v)); end if;
  return jsonb_build_object('attempt', to_jsonb(v), 'server_time', now(),
    'test', (select to_jsonb(t) from public.tests t where t.id = v.test_id),
    'questions', (select jsonb_agg(private.question_json(q, false) || jsonb_build_object('section', aa.section,
        'selected_option', aa.selected_option, 'marked_for_review', aa.marked_for_review, 'time_spent_seconds', aa.time_spent_seconds)
        order by aa.position)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id where aa.attempt_id = v.id),
    'passages', private.attempt_passages(v.id));
end $$;

create or replace function public.get_attempt_review(p_attempt_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.attempts;
begin
  perform private.require_access();
  select * into v from public.attempts where id = p_attempt_id and test_id is not null and (user_id = auth.uid() or private.is_admin());
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status = 'in_progress' then raise exception 'ATTEMPT_OPEN'; end if;
  return jsonb_build_object('attempt', to_jsonb(v),
    'test', (select to_jsonb(t) from public.tests t where t.id = v.test_id),
    'questions', (select jsonb_agg(private.question_json(q, true) || jsonb_build_object('section', aa.section,
        'selected_option', aa.selected_option, 'is_correct', aa.is_correct,
        'marked_for_review', aa.marked_for_review, 'time_spent_seconds', aa.time_spent_seconds) order by aa.position)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id where aa.attempt_id = v.id),
    'passages', private.attempt_passages(v.id));
end $$;

-- Saves several answers in one call. A few seconds of grace cover an answer already on its way at the deadline.
drop function public.save_answer(uuid, uuid, text, boolean, integer);
create function public.save_answers(p_attempt_id uuid, p_answers jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.attempts; v_rows integer;
begin
  perform private.require_access();
  select * into v from public.attempts where id = p_attempt_id and user_id = auth.uid() and test_id is not null for share;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status <> 'in_progress' then raise exception 'ATTEMPT_CLOSED'; end if;
  if now() > v.deadline_at + interval '5 seconds' then raise exception 'TIME_UP'; end if;
  update public.attempt_answers aa
     set selected_option = x.selected, marked_for_review = coalesce(x.marked, false),
         time_spent_seconds = greatest(aa.time_spent_seconds, least(greatest(coalesce(x.time_spent, 0), 0), 86400)), answered_at = now()
    from jsonb_to_recordset(p_answers) as x (question_id uuid, selected text, marked boolean, time_spent integer)
   where aa.attempt_id = p_attempt_id and aa.question_id = x.question_id;
  get diagnostics v_rows = row_count;
  if v_rows <> jsonb_array_length(p_answers) then raise exception 'QUESTION_NOT_IN_ATTEMPT'; end if;
end $$;

-- The student's own test attempts, newest first. Closes any whose time ran out while they were away.
create function public.my_attempts() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.require_access();
  for v_id in select id from public.attempts
               where user_id = auth.uid() and status = 'in_progress' and test_id is not null and deadline_at < now() for update loop
    perform private.finish_attempt(v_id, 'auto_submitted');
  end loop;
  return coalesce((select jsonb_agg(to_jsonb(a) || jsonb_build_object('test', to_jsonb(t),
      'answered', (select count(*) from public.attempt_answers where attempt_id = a.id and selected_option is not null),
      'total', (select count(*) from public.attempt_answers where attempt_id = a.id)) order by a.started_at desc)
    from public.attempts a join public.tests t on t.id = a.test_id where a.user_id = auth.uid()), '[]');
end $$;

-- ---------- topic practice (instant feedback) ----------
create function public.get_topic_session(p_topic_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_access();
  return jsonb_build_object(
    'questions', coalesce((select jsonb_agg(private.question_json(q, aa.question_id is not null)
        || jsonb_build_object('selected_option', aa.selected_option) order by q.number)
      from public.questions q
      left join public.attempts a on a.topic_id = p_topic_id and a.user_id = auth.uid() and a.status = 'in_progress'
      left join public.attempt_answers aa on aa.attempt_id = a.id and aa.question_id = q.id
      where q.topic_id = p_topic_id and q.status = 'published'), '[]'),
    'passages', coalesce((select jsonb_agg(to_jsonb(p)) from public.passages p where p.id in (
      select passage_id from public.questions where topic_id = p_topic_id and status = 'published')), '[]'));
end $$;

-- Records the first answer to a practice question, then reveals the key. Later answers don't change it.
create function public.answer_practice(p_question_id uuid, p_selected text, p_time_spent integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_q public.questions; v_attempt uuid; v_user uuid := auth.uid(); v_chosen text;
begin
  perform private.require_access();
  if p_selected is null or p_selected not in ('A', 'B', 'C', 'D') then raise exception 'BAD_OPTION'; end if;
  select * into v_q from public.questions where id = p_question_id and status = 'published';
  if not found then raise exception 'QUESTION_NOT_AVAILABLE'; end if;
  perform 1 from public.profiles where id = v_user for update;
  select id into v_attempt from public.attempts where user_id = v_user and topic_id = v_q.topic_id and status = 'in_progress';
  if not found then
    insert into public.attempts (user_id, topic_id, type) values (v_user, v_q.topic_id, 'topical') returning id into v_attempt;
  end if;
  insert into public.attempt_answers (attempt_id, question_id, question_version, section, position, selected_option, is_correct, time_spent_seconds, answered_at)
  values (v_attempt, v_q.id, v_q.version, (select key from public.subjects where id = v_q.subject_id),
    (select coalesce(max(position), 0) + 1 from public.attempt_answers where attempt_id = v_attempt),
    p_selected, p_selected = v_q.correct_option, least(greatest(coalesce(p_time_spent, 0), 0), 3600), now())
  on conflict (attempt_id, question_id) do nothing;
  select selected_option into v_chosen from public.attempt_answers where attempt_id = v_attempt and question_id = v_q.id;
  return private.question_json(v_q, true) || jsonb_build_object('selected_option', v_chosen);
end $$;

-- Starts the topic again. Earlier answers still count towards progress.
create function public.reset_practice(p_topic_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_access();
  update public.attempts set status = 'submitted', submitted_at = now()
   where user_id = auth.uid() and topic_id = p_topic_id and status = 'in_progress';
end $$;

-- Per topic: how many questions exist, how many are done in the current run, and accuracy over everything answered.
create function public.my_topic_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_access();
  return (select jsonb_agg(jsonb_build_object('topic_id', t.id, 'total', coalesce(b.total, 0), 'practised', coalesce(m.practised, 0),
      'answered', coalesce(m.answered, 0), 'correct', coalesce(m.correct, 0), 'last_at', m.last_at) order by t."order")
    from public.topics t
    left join (select topic_id, count(*) as total from public.questions where status = 'published' group by topic_id) b on b.topic_id = t.id
    left join (
      select q.topic_id, count(*) as answered, count(*) filter (where aa.is_correct) as correct,
             count(*) filter (where a.topic_id is not null and a.status = 'in_progress' and q.status = 'published') as practised,
             max(aa.answered_at) as last_at
        from public.attempts a join public.attempt_answers aa on aa.attempt_id = a.id join public.questions q on q.id = aa.question_id
       where a.user_id = auth.uid() and aa.is_correct is not null group by q.topic_id
    ) m on m.topic_id = t.id);
end $$;

create function public.my_activity() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_access();
  return jsonb_build_object(
    'per_day', (select jsonb_agg(jsonb_build_object('day', d::date, 'answered', (
        select count(*) from public.attempts a join public.attempt_answers aa on aa.attempt_id = a.id
         where a.user_id = auth.uid() and aa.selected_option is not null and (aa.answered_at at time zone 'Asia/Karachi')::date = d::date)) order by d)
      from generate_series((now() at time zone 'Asia/Karachi')::date - 27, (now() at time zone 'Asia/Karachi')::date, interval '1 day') d),
    'sections', (select coalesce(jsonb_object_agg(section, jsonb_build_object('answered', n, 'correct', c, 'avg_time', t)), '{}') from (
      select aa.section, count(*) as n, count(*) filter (where aa.is_correct) as c, round(avg(aa.time_spent_seconds)) as t
        from public.attempts a join public.attempt_answers aa on aa.attempt_id = a.id
       where a.user_id = auth.uid() and aa.is_correct is not null group by aa.section) x));
end $$;

-- ---------- reports and feedback: only through these, so the limits can't be skipped ----------
revoke insert on public.question_flags, public.feedback from authenticated;
drop policy "report" on public.question_flags;
drop policy "send" on public.feedback;

create function public.report_question(p_question_id uuid, p_attempt_id uuid, p_reason text, p_comment text, p_option text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_access();
  if not public.hit_rate_limit('flag:' || auth.uid(), 30, 3600) then raise exception 'RATE_LIMITED'; end if;
  if p_attempt_id is not null and not exists (
    select 1 from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
     where a.id = p_attempt_id and a.user_id = auth.uid() and aa.question_id = p_question_id) then raise exception 'QUESTION_NOT_IN_ATTEMPT'; end if;
  if p_attempt_id is null and not exists (select 1 from public.questions where id = p_question_id and status = 'published') then
    raise exception 'QUESTION_NOT_AVAILABLE'; end if;
  insert into public.question_flags (question_id, attempt_id, user_id, reason, comment, suggested_option)
  values (p_question_id, p_attempt_id, auth.uid(), p_reason, left(coalesce(trim(p_comment), ''), 2000), p_option);
end $$;

create function public.my_flags() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_access();
  return coalesce((select jsonb_agg(to_jsonb(f) || jsonb_build_object('code', private.question_code(q), 'stem', q.stem) order by f.created_at desc)
    from public.question_flags f join public.questions q on q.id = f.question_id where f.user_id = auth.uid()), '[]');
end $$;

create function public.send_feedback(p_category text, p_message text, p_screenshot_path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_access();
  if not public.hit_rate_limit('feedback:' || auth.uid(), 10, 3600) then raise exception 'RATE_LIMITED'; end if;
  if p_screenshot_path is not null and p_screenshot_path not like auth.uid()::text || '/%' then raise exception 'BAD_PATH'; end if;
  insert into public.feedback (user_id, category, message, screenshot_path) values (auth.uid(), p_category, trim(p_message), p_screenshot_path);
end $$;

-- ---------- admin: people ----------
drop function public.set_student_access(uuid, text, timestamptz);
create function public.set_student_access(p_user_id uuid, p_action text, p_months integer default null, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.profiles; n public.profiles;
begin
  perform private.require_admin();
  select * into v from public.profiles where id = p_user_id and role = 'student' for update;
  if not found then raise exception 'STUDENT_NOT_FOUND'; end if;
  if p_action = 'suspend' then
    if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED'; end if;
    update public.profiles set status = 'suspended' where id = v.id;
    update public.user_sessions set revoked_at = now() where user_id = v.id and revoked_at is null;
  elsif p_action = 'unsuspend' then
    if v.status <> 'suspended' then raise exception 'NOT_SUSPENDED'; end if;
    update public.profiles set status = case when v.access_expires_at is null then 'pending' else 'approved' end where id = v.id;
  elsif p_action = 'extend' then
    if p_months is null or p_months not between 1 and 24 then raise exception 'BAD_MONTHS'; end if;
    if v.access_expires_at is null then raise exception 'NOT_APPROVED_YET'; end if;
    update public.profiles set access_expires_at = greatest(v.access_expires_at, now()) + make_interval(months => p_months) where id = v.id;
  else raise exception 'BAD_ACTION'; end if;
  select * into n from public.profiles where id = v.id;
  perform private.log('student.' || p_action, 'profile', v.id::text,
    jsonb_build_object('name', v.full_name, 'status', v.status, 'access_expires_at', v.access_expires_at),
    jsonb_build_object('name', n.full_name, 'status', n.status, 'access_expires_at', n.access_expires_at, 'reason', nullif(trim(p_reason), '')));
end $$;

create function public.set_admin(p_email text, p_on boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v public.profiles;
begin
  perform private.require_admin();
  select * into v from public.profiles where lower(email) = lower(trim(p_email)) for update;
  if not found then raise exception 'ACCOUNT_NOT_FOUND'; end if;
  if v.id = auth.uid() then raise exception 'NOT_YOURSELF'; end if;
  update public.profiles set role = case when p_on then 'admin' else 'student' end,
    status = case when p_on then 'approved' else v.status end where id = v.id;
  perform private.log(case when p_on then 'admin.add' else 'admin.remove' end, 'profile', v.id::text,
    jsonb_build_object('email', v.email, 'role', v.role), jsonb_build_object('email', v.email, 'role', case when p_on then 'admin' else 'student' end));
  return v.id;
end $$;

create or replace function public.review_payment(p_payment_id uuid, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.payments; v_student public.profiles; v_months integer;
begin
  if not private.is_admin() then raise exception 'NOT_ADMIN' using errcode = '42501'; end if;
  if p_approve is null then raise exception 'DECISION_REQUIRED'; end if;
  if not p_approve and coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED'; end if;
  select * into v from public.payments where id = p_payment_id for update;
  if not found or v.status <> 'pending' then raise exception 'PAYMENT_NOT_PENDING'; end if;
  select * into v_student from public.profiles where id = v.user_id for update;
  if p_approve and v_student.status = 'suspended' then raise exception 'STUDENT_SUSPENDED'; end if;

  update public.payments
     set status = case when p_approve then 'approved' else 'rejected' end,
         rejection_reason = case when p_approve then null else trim(p_reason) end,
         reviewed_by = auth.uid(), reviewed_at = now()
   where id = v.id;
  if p_approve then
    select (value #>> '{}')::integer into v_months from public.settings where key = 'access_months';
    update public.profiles
       set status = 'approved', approved_at = now(), approved_by = auth.uid(),
           access_expires_at = greatest(access_expires_at, now() + make_interval(months => coalesce(v_months, 6)))
     where id = v.user_id;
  else
    update public.profiles set status = 'rejected' where id = v.user_id and status = 'pending';
  end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, before, after)
  values (auth.uid(), case when p_approve then 'payment.approve' else 'payment.reject' end, 'payment', v.id::text,
    jsonb_build_object('status', v.status),
    jsonb_build_object('status', case when p_approve then 'approved' else 'rejected' end, 'reason', p_reason, 'name', v_student.full_name, 'amount', v.amount));
end $$;

-- Sign-ups are approved students; revenue is their approved payments.
create function public.referral_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return coalesce((select jsonb_agg(to_jsonb(r) || jsonb_build_object(
      'registered', (select count(*) from public.profiles p where p.referral_code_id = r.id),
      'signups', (select count(*) from public.profiles p where p.referral_code_id = r.id and p.approved_at is not null),
      'revenue', (select coalesce(sum(y.amount), 0) from public.payments y join public.profiles p on p.id = y.user_id
                   where p.referral_code_id = r.id and y.status = 'approved')) order by r.created_at desc)
    from public.referral_codes r), '[]');
end $$;

-- ---------- admin: content ----------
create function private.write_question(p jsonb, p_batch uuid, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old public.questions; v public.questions; v_topic public.topics;
begin
  select * into v_topic from public.topics where id = (p ->> 'topic_id')::uuid;
  if not found then raise exception 'TOPIC_NOT_FOUND'; end if;
  if p ->> 'id' is null then
    insert into public.questions (subject_id, topic_id, passage_id, difficulty, stem, stem_image_path, options, correct_option, explanation,
      explanation_image_path, method_tag, est_time_seconds, tags, status, import_batch_id, created_by)
    values (v_topic.subject_id, v_topic.id, (p ->> 'passage_id')::uuid, p ->> 'difficulty', p ->> 'stem', p ->> 'stem_image_path', p -> 'options',
      p ->> 'correct_option', coalesce(p ->> 'explanation', ''), p ->> 'explanation_image_path', p ->> 'method_tag',
      coalesce((p ->> 'est_time_seconds')::integer, 90),
      coalesce((select array_agg(x) from jsonb_array_elements_text(p -> 'tags') x), '{}'), p ->> 'status', p_batch, auth.uid())
    returning * into v;
  else
    select * into v_old from public.questions where id = (p ->> 'id')::uuid for update;
    if not found then raise exception 'QUESTION_NOT_AVAILABLE'; end if;
    update public.questions set subject_id = v_topic.subject_id, topic_id = v_topic.id, passage_id = (p ->> 'passage_id')::uuid,
      difficulty = p ->> 'difficulty', stem = p ->> 'stem', stem_image_path = p ->> 'stem_image_path', options = p -> 'options',
      correct_option = p ->> 'correct_option', explanation = coalesce(p ->> 'explanation', ''),
      explanation_image_path = p ->> 'explanation_image_path', method_tag = p ->> 'method_tag',
      est_time_seconds = coalesce((p ->> 'est_time_seconds')::integer, 90), status = p ->> 'status', version = v_old.version + 1, updated_at = now()
    where id = v_old.id returning * into v;
  end if;
  insert into public.question_versions (question_id, version, snapshot, changed_by, change_note)
  values (v.id, v.version, to_jsonb(v), auth.uid(), p_note);
  return v.id;
end $$;

create function public.save_question(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_old public.questions; v public.questions; v_key boolean; v_id uuid;
begin
  perform private.require_admin();
  select * into v_old from public.questions where id = (p ->> 'id')::uuid;
  v_key := v_old.id is not null and v_old.correct_option <> p ->> 'correct_option';
  v_id := private.write_question(p, null, case when v_old.id is null then 'Created' when v_key then
    'Answer key changed from ' || v_old.correct_option || ' to ' || (p ->> 'correct_option') else 'Edited' end);
  select * into v from public.questions where id = v_id;
  perform private.log(case when v_old.id is null then 'question.create' when v_key then 'question.answer_key' else 'question.edit' end,
    'question', v.id::text,
    case when v_old.id is null then null else jsonb_build_object('code', private.question_code(v_old), 'correct_option', v_old.correct_option, 'status', v_old.status, 'stem', v_old.stem) end,
    jsonb_build_object('code', private.question_code(v), 'correct_option', v.correct_option, 'status', v.status, 'stem', v.stem));
  return jsonb_build_object('id', v.id, 'code', private.question_code(v), 'version', v.version);
end $$;

create function public.set_question_status(p_ids uuid[], p_status text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  perform private.require_admin();
  update public.questions set status = p_status, updated_at = now() where id = any (p_ids) and status <> p_status;
  get diagnostics v_n = row_count;
  perform private.log('question.status', 'question', array_length(p_ids, 1) || ' questions', null, jsonb_build_object('status', p_status, 'ids', to_jsonb(p_ids)));
  return v_n;
end $$;

-- All or nothing. Passages are created first, then each row points at one by its ref.
create function public.import_questions(p_file text, p_total integer, p_errors integer, p_publish boolean, p_passages jsonb, p_rows jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_batch uuid; v_row jsonb; v_refs jsonb := '{}'; v_id uuid;
begin
  perform private.require_admin();
  insert into public.import_batches (file_name, uploaded_by, total_rows, imported_rows, error_rows, status)
  values (p_file, auth.uid(), p_total, jsonb_array_length(p_rows), p_errors, case when p_publish then 'published' else 'draft' end) returning id into v_batch;
  for v_row in select * from jsonb_array_elements(p_passages) loop
    insert into public.passages (title, text) values (v_row ->> 'title', v_row ->> 'text') returning id into v_id;
    v_refs := v_refs || jsonb_build_object(v_row ->> 'ref', v_id);
  end loop;
  for v_row in select * from jsonb_array_elements(p_rows) loop
    perform private.write_question(v_row || jsonb_build_object('passage_id', v_refs ->> (v_row ->> 'passage_ref'),
      'status', case when p_publish then 'published' else 'draft' end), v_batch, 'Imported from ' || p_file);
  end loop;
  perform private.log('import.create', 'import_batch', v_batch::text, null,
    jsonb_build_object('file', p_file, 'questions', jsonb_array_length(p_rows), 'published', p_publish));
  return v_batch;
end $$;

create function public.set_batch_status(p_batch uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.import_batches;
begin
  perform private.require_admin();
  if p_status not in ('published', 'rolled_back') then raise exception 'BAD_ACTION'; end if;
  select * into v from public.import_batches where id = p_batch for update;
  if not found or v.status = 'rolled_back' then raise exception 'BATCH_NOT_AVAILABLE'; end if;
  update public.import_batches set status = p_status where id = p_batch;
  update public.questions set status = case when p_status = 'published' then 'published' else 'archived' end, updated_at = now()
   where import_batch_id = p_batch and (p_status = 'rolled_back' or status = 'draft');
  perform private.log(case when p_status = 'published' then 'import.publish' else 'import.rollback' end, 'import_batch', p_batch::text,
    jsonb_build_object('status', v.status), jsonb_build_object('status', p_status, 'file', v.file_name));
end $$;

create function public.save_test(p jsonb, p_questions uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p ->> 'id')::uuid; v_old public.tests;
begin
  perform private.require_admin();
  if v_id is null then
    insert into public.tests (name, type) values (p ->> 'name', p ->> 'type') returning id into v_id;
  else
    select * into v_old from public.tests where id = v_id for update;
    if not found then raise exception 'TEST_NOT_AVAILABLE'; end if;
  end if;
  delete from public.test_questions where test_id = v_id;
  insert into public.test_questions (test_id, question_id, section, position)
  select v_id, q.id, s.key, x.ord from unnest(p_questions) with ordinality as x (qid, ord)
    join public.questions q on q.id = x.qid join public.subjects s on s.id = q.subject_id;
  update public.tests set name = p ->> 'name', description = coalesce(p ->> 'description', ''), type = p ->> 'type',
    duration_seconds = (p ->> 'duration_seconds')::integer, marks_correct = (p ->> 'marks_correct')::integer,
    marks_wrong = (p ->> 'marks_wrong')::integer, marks_skipped = (p ->> 'marks_skipped')::integer, status = p ->> 'status',
    visible_from = (p ->> 'visible_from')::timestamptz,
    sections = (select coalesce(jsonb_agg(jsonb_build_object('key', section, 'label', initcap(section), 'count', n) order by pos), '[]')
      from (select section, count(*) as n, min(position) as pos from public.test_questions where test_id = v_id group by section) z)
  where id = v_id;
  perform private.log(case when v_old.id is null then 'test.create' else 'test.edit' end, 'test', v_id::text,
    case when v_old.id is null then null else jsonb_build_object('name', v_old.name, 'status', v_old.status) end,
    jsonb_build_object('name', p ->> 'name', 'status', p ->> 'status', 'questions', coalesce(array_length(p_questions, 1), 0)));
  return v_id;
end $$;

create function public.set_current_cutoff(p_id uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.cutoffs;
begin
  perform private.require_admin();
  select * into v from public.cutoffs where id = p_id for update;
  if not found then raise exception 'CUTOFF_NOT_FOUND'; end if;
  update public.cutoffs set is_current = false where program = v.program and is_current;
  if p_on then update public.cutoffs set is_current = true where id = p_id; end if;
  perform private.log('cutoff.current', 'cutoff', p_id::text, jsonb_build_object('is_current', v.is_current),
    jsonb_build_object('is_current', p_on, 'program', v.program, 'year', v.year, 'round', v.round));
end $$;

-- ---------- admin: quality ----------
-- Times answered, option split and open reports for every question (or just the ones asked for).
create function public.question_stats(p_ids uuid[] default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'answered', coalesce(s.n, 0), 'correct', coalesce(s.c, 0),
      'a', coalesce(s.a, 0), 'b', coalesce(s.b, 0), 'c', coalesce(s.cc, 0), 'd', coalesce(s.d, 0), 'open_flags', coalesce(f.n, 0)))
    from public.questions q
    left join (select question_id, count(*) as n, count(*) filter (where is_correct) as c,
        count(*) filter (where selected_option = 'A') as a, count(*) filter (where selected_option = 'B') as b,
        count(*) filter (where selected_option = 'C') as cc, count(*) filter (where selected_option = 'D') as d
      from public.attempt_answers where is_correct is not null and (p_ids is null or question_id = any (p_ids)) group by question_id) s on s.question_id = q.id
    left join (select question_id, count(*) as n from public.question_flags where status in ('open', 'under_review') group by question_id) f on f.question_id = q.id
    where p_ids is null or q.id = any (p_ids)), '[]');
end $$;

-- Closes every open report on a question with one reply, and tells the students.
create function public.resolve_flags(p_question_id uuid, p_status text, p_reply text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_n integer; v_q public.questions;
begin
  perform private.require_admin();
  if p_status not in ('under_review', 'fixed', 'no_change') then raise exception 'BAD_ACTION'; end if;
  select * into v_q from public.questions where id = p_question_id;
  if p_status <> 'under_review' then
    insert into public.notifications (user_id, type, payload)
    select distinct user_id, 'flag_resolved', jsonb_build_object('code', private.question_code(v_q), 'reply', p_reply, 'status', p_status)
      from public.question_flags where question_id = p_question_id and status in ('open', 'under_review');
  end if;
  update public.question_flags set status = p_status, admin_reply = coalesce(p_reply, admin_reply),
    resolved_by = case when p_status = 'under_review' then null else auth.uid() end, resolved_at = case when p_status = 'under_review' then null else now() end
   where question_id = p_question_id and status in ('open', 'under_review');
  get diagnostics v_n = row_count;
  perform private.log('flag.' || p_status, 'question', p_question_id::text, null, jsonb_build_object('code', private.question_code(v_q), 'reports', v_n, 'reply', p_reply));
  return v_n;
end $$;

-- Marks every finished attempt again with the current key. Students whose score changed are told.
create function public.rescore_question(p_question_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_a public.attempts; v_n integer := 0; v_changed integer := 0; v_after integer; v_q public.questions;
begin
  perform private.require_admin();
  select * into v_q from public.questions where id = p_question_id;
  if not found then raise exception 'QUESTION_NOT_AVAILABLE'; end if;
  update public.attempt_answers aa set is_correct = (aa.selected_option = v_q.correct_option)
    from public.attempts a where a.id = aa.attempt_id and a.topic_id is not null and aa.question_id = p_question_id and aa.selected_option is not null;
  for v_a in select a.* from public.attempts a join public.attempt_answers aa on aa.attempt_id = a.id and aa.question_id = p_question_id
              where a.status <> 'in_progress' and a.test_id is not null for update of a loop
    perform private.finish_attempt(v_a.id, v_a.status);
    select score_total into v_after from public.attempts where id = v_a.id;
    v_n := v_n + 1;
    if v_after is distinct from v_a.score_total then
      v_changed := v_changed + 1;
      update public.attempts set rescored_at = now() where id = v_a.id;
      insert into public.notifications (user_id, type, payload)
      select v_a.user_id, 'rescored', jsonb_build_object('attempt_id', v_a.id, 'attempt', v_a.attempt_number, 'test', t.name, 'before', v_a.score_total, 'after', v_after)
        from public.tests t where t.id = v_a.test_id;
    end if;
  end loop;
  perform private.log('attempt.rescore', 'question', p_question_id::text, null, jsonb_build_object('code', private.question_code(v_q), 'attempts', v_n, 'changed', v_changed));
  return jsonb_build_object('attempts', v_n, 'changed', v_changed);
end $$;

-- Replying to feedback also tells the student.
create function public.answer_feedback(p_id uuid, p_status text, p_reply text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.feedback;
begin
  perform private.require_admin();
  select * into v from public.feedback where id = p_id for update;
  if not found then raise exception 'FEEDBACK_NOT_FOUND'; end if;
  update public.feedback set status = p_status, admin_reply = coalesce(p_reply, admin_reply) where id = p_id;
  if p_reply is not null then
    insert into public.notifications (user_id, type, payload) values (v.user_id, 'feedback_reply', jsonb_build_object('reply', p_reply));
  end if;
  perform private.log('feedback.' || case when p_reply is null then 'status' else 'reply' end, 'feedback', p_id::text,
    jsonb_build_object('status', v.status), jsonb_build_object('status', p_status, 'reply', p_reply));
end $$;

-- ---------- admin: dashboard ----------
create function public.admin_stats(p_days integer default null, p_round integer default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_from timestamptz := case when p_days is null then '-infinity' else ((v_today - (p_days - 1))::timestamp at time zone 'Asia/Karachi') end;
  v_first date := v_today - (coalesce(p_days, 90) - 1);
begin
  perform private.require_admin();
  return (
    with s as (select * from public.profiles where role = 'student' and (p_round is null or target_round = p_round)),
    pay as (select y.amount, y.reviewed_at, (y.reviewed_at at time zone 'Asia/Karachi')::date as day
              from public.payments y join s on s.id = y.user_id where y.status = 'approved'),
    att as (select a.*, (a.started_at at time zone 'Asia/Karachi')::date as day from public.attempts a join s on s.id = a.user_id)
    select jsonb_build_object(
      'approved', (select count(*) from s where status = 'approved' and access_expires_at > now()),
      'pending', (select count(*) from s where status = 'pending'),
      'rejected', (select count(*) from s where status = 'rejected'),
      'revenue', (select coalesce(sum(amount), 0) from pay where reviewed_at >= v_from),
      'approvals_today', (select count(*) from pay where day = v_today),
      'approvals_week', (select count(*) from pay where day > v_today - 7),
      'active_7d', (select count(distinct u.user_id) from public.user_sessions u join s on s.id = u.user_id where u.last_seen_at > now() - interval '7 days'),
      'attempts_today', (select count(*) from att where day = v_today),
      'questions_answered', (select count(*) from att join public.attempt_answers aa on aa.attempt_id = att.id
                              where aa.selected_option is not null and aa.answered_at >= v_from),
      'daily', (select jsonb_agg(jsonb_build_object('date', d::date,
          'approvals', (select count(*) from pay where day = d::date), 'revenue', (select coalesce(sum(amount), 0) from pay where day = d::date),
          'mock', (select count(*) from att where day = d::date and type = 'mock'),
          'topical', (select count(*) from att where day = d::date and type = 'topical'),
          'speed', (select count(*) from att where day = d::date and type = 'speed'),
          'avg_mock', (select round(avg(score_total * 360.0 / nullif(max_total, 0))) from att where day = d::date and type = 'mock' and status <> 'in_progress')) order by d)
        from generate_series(v_first, v_today, interval '1 day') d),
      'by_program', (select coalesce(jsonb_agg(jsonb_build_object('name', target_program, 'students', n) order by n desc), '[]')
        from (select target_program, count(*) as n from s where status = 'approved' group by 1) x),
      'by_city', (select coalesce(jsonb_agg(jsonb_build_object('name', city, 'students', n) order by n desc), '[]')
        from (select initcap(trim(city)) as city, count(*) as n from s where status = 'approved' group by 1 order by 2 desc limit 8) x),
      'open_flags', (select count(distinct question_id) from public.question_flags where status in ('open', 'under_review')),
      'oldest_flag', (select min(created_at) from public.question_flags where status in ('open', 'under_review')),
      'time_by_topic', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'seconds', t) order by t desc), '[]') from (
        select tp.name, round(avg(aa.time_spent_seconds)) as t from att join public.attempt_answers aa on aa.attempt_id = att.id
          join public.questions q on q.id = aa.question_id join public.topics tp on tp.id = q.topic_id
         where aa.selected_option is not null and aa.answered_at >= v_from group by tp.name order by 2 desc limit 8) x)));
end $$;

-- Numbers next to the admin menu items.
create function public.admin_badges() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return jsonb_build_object('payments', (select count(*) from public.payments where status = 'pending'),
    'flags', (select count(distinct question_id) from public.question_flags where status in ('open', 'under_review')),
    'feedback', (select count(*) from public.feedback where status = 'new'));
end $$;

-- ---------- grants ----------
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(), private.has_access() to authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function
  public.start_attempt(uuid), public.get_attempt(uuid), public.submit_attempt(uuid), public.get_attempt_review(uuid),
  public.save_answers(uuid, jsonb), public.my_attempts(), public.get_topic_session(uuid), public.answer_practice(uuid, text, integer),
  public.reset_practice(uuid), public.my_topic_stats(), public.my_activity(), public.report_question(uuid, uuid, text, text, text),
  public.my_flags(), public.send_feedback(text, text, text), public.review_payment(uuid, boolean, text),
  public.set_student_access(uuid, text, integer, text), public.set_admin(text, boolean), public.referral_stats(),
  public.save_question(jsonb), public.set_question_status(uuid[], text),
  public.import_questions(text, integer, integer, boolean, jsonb, jsonb), public.set_batch_status(uuid, text), public.save_test(jsonb, uuid[]),
  public.set_current_cutoff(uuid, boolean), public.question_stats(uuid[]), public.resolve_flags(uuid, text, text), public.rescore_question(uuid),
  public.answer_feedback(uuid, text, text), public.admin_stats(integer, integer), public.admin_badges()
  to authenticated;

-- The real course price. Payment accounts and cut-offs are entered by an admin in Settings.
insert into public.settings (key, value, is_public) values ('price', '1000', true) on conflict (key) do update set value = excluded.value, is_public = true;
update public.settings set is_public = true where key = 'predictor_band'; -- the result screen explains the bands
