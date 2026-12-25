-- Shahkar Prep: tables, Row Level Security, exam engine, storage (docs/project-overview.md §7-§9).
--
-- Rules this file enforces:
--   * Students never read `questions` or `test_questions`. They get questions through get_attempt()
--     (no key) and get_attempt_review() (key and explanation, only after submitting).
--   * Students never write attempts or answers directly, only through the functions below.
--   * Account status, role and access dates change only through admin functions, which are audited.

create schema if not exists private;

-- ---------- people and payments ----------
create table public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code)),
  ambassador_name text not null,
  commission integer not null default 0 check (commission >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (length(full_name) <= 120),
  email text not null,
  phone text not null default '' check (length(phone) <= 30),
  city text not null default '' check (length(city) <= 80),
  institution text not null default '' check (length(institution) <= 160),
  target_program text not null default '' check (length(target_program) <= 80),
  target_round smallint not null default 1 check (target_round between 1 and 3),
  role text not null default 'student' check (role in ('student', 'admin', 'reviewer')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended', 'expired')),
  access_expires_at timestamptz,
  referral_code_id uuid references public.referral_codes (id) on delete set null,
  approved_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.profiles (status);
create index on public.profiles (referral_code_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  method text not null check (method in ('JazzCash', 'Easypaisa', 'Bank transfer')),
  transaction_id text not null check (length(trim(transaction_id)) between 4 and 80),
  amount integer not null check (amount > 0),
  screenshot_path text not null,
  screenshot_hash text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
-- One use per transaction ID, but a rejected payment can be corrected and sent again.
create unique index payments_transaction_unique on public.payments (upper(trim(transaction_id))) where status <> 'rejected';
create index on public.payments (user_id);
create index on public.payments (status, created_at);
create index on public.payments (screenshot_hash);

create table public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid not null unique,
  device_label text not null default '',
  ip text,
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.user_sessions (user_id);

-- ---------- content ----------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key in ('maths', 'english')),
  name text not null,
  "order" integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete restrict,
  slug text not null unique,
  area text not null,
  name text not null,
  description text not null default '',
  "order" integer not null default 0,
  created_at timestamptz not null default now()
);
create index on public.topics (subject_id);

create table public.passages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  text text not null,
  image_path text,
  created_at timestamptz not null default now()
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  uploaded_by uuid references public.profiles (id) on delete set null,
  total_rows integer not null default 0,
  imported_rows integer not null default 0,
  error_rows integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'rolled_back')),
  created_at timestamptz not null default now()
);
create index on public.import_batches (uploaded_by);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete restrict,
  topic_id uuid not null references public.topics (id) on delete restrict,
  passage_id uuid references public.passages (id) on delete restrict,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  stem text not null check (length(trim(stem)) > 0),
  stem_image_path text,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D')),
  explanation text not null default '',
  explanation_image_path text,
  method_tag text,
  est_time_seconds integer not null default 90 check (est_time_seconds > 0),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  import_batch_id uuid references public.import_batches (id) on delete set null,
  version integer not null default 1,
  created_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.questions (topic_id, status);
create index on public.questions (subject_id);
create index on public.questions (passage_id);
create index on public.questions (import_batch_id);

create table public.question_versions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  version integer not null,
  snapshot jsonb not null,
  changed_by uuid references public.profiles (id) on delete set null,
  change_note text,
  created_at timestamptz not null default now(),
  unique (question_id, version)
);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  type text not null check (type in ('mock', 'topical', 'lab', 'speed')),
  duration_seconds integer check (duration_seconds > 0),
  sectioned boolean not null default false,
  sections jsonb not null default '[]',
  marks_correct integer not null default 4,
  marks_wrong integer not null default 0,
  marks_skipped integer not null default 0,
  instant_feedback boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  visible_from timestamptz,
  created_at timestamptz not null default now()
);

create table public.test_questions (
  test_id uuid not null references public.tests (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  section text not null check (section in ('maths', 'english')),
  position integer not null check (position > 0),
  primary key (test_id, question_id),
  unique (test_id, position)
);
create index on public.test_questions (question_id);

create table public.lab_lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  method_tag text not null,
  summary text not null default '',
  body text not null default '',
  minutes integer not null default 5,
  "order" integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

-- ---------- attempts ----------
create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  test_id uuid references public.tests (id) on delete restrict,
  attempt_number integer not null default 1,
  type text not null check (type in ('mock', 'topical', 'lab', 'speed')),
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'auto_submitted')),
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  submitted_at timestamptz,
  score_total integer,
  max_total integer,
  score_by_section jsonb,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  skipped_count integer not null default 0,
  rescored_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, test_id, attempt_number)
);
create unique index attempts_one_open on public.attempts (user_id, test_id) where status = 'in_progress';
create index on public.attempts (test_id);

create table public.attempt_answers (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  question_version integer not null,
  section text not null check (section in ('maths', 'english')),
  position integer not null,
  selected_option text check (selected_option in ('A', 'B', 'C', 'D')),
  is_correct boolean,
  marked_for_review boolean not null default false,
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  answered_at timestamptz,
  primary key (attempt_id, question_id),
  unique (attempt_id, position)
);
create index on public.attempt_answers (question_id);

-- ---------- feedback and site ----------
create table public.question_flags (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  attempt_id uuid references public.attempts (id) on delete set null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('wrong_key', 'two_correct', 'typo', 'explanation_wrong', 'rendering', 'other')),
  comment text not null default '' check (length(comment) <= 2000),
  suggested_option text check (suggested_option in ('A', 'B', 'C', 'D')),
  status text not null default 'open' check (status in ('open', 'under_review', 'fixed', 'no_change')),
  admin_reply text,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.question_flags (question_id);
create index on public.question_flags (user_id);
create index on public.question_flags (status);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('bug', 'feature', 'content', 'payment', 'other')),
  message text not null check (length(trim(message)) between 1 and 4000),
  screenshot_path text,
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  admin_reply text,
  created_at timestamptz not null default now()
);
create index on public.feedback (user_id);

create table public.cutoffs (
  id uuid primary key default gen_random_uuid(),
  program text not null,
  round smallint not null check (round between 1 and 3),
  year smallint not null,
  maths_cutoff integer not null,
  english_cutoff integer not null,
  total_cutoff integer not null,
  maths_max integer not null default 180,
  english_max integer not null default 180,
  total_max integer not null default 360,
  source_url text,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique (program, round, year)
);
create unique index cutoffs_one_current on public.cutoffs (program) where is_current;

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  type text not null default 'info' check (type in ('info', 'warning')),
  active_from timestamptz not null default now(),
  active_to timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false, -- readable without logging in (e.g. price)
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_log (created_at desc);
create index on public.audit_log (actor_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ---------- permission helpers ----------
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin' and status = 'approved');
$$;

create function private.has_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and status = 'approved'
      and (role = 'admin' or access_expires_at > now())
  );
$$;

-- Every new auth user gets a pending student profile. Role and status are never taken from sign-up data.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  insert into public.profiles (id, email, full_name, phone, city, institution, target_program, target_round, referral_code_id)
  values (
    new.id, coalesce(new.email, ''),
    left(coalesce(m ->> 'full_name', ''), 120), left(coalesce(m ->> 'phone', ''), 30),
    left(coalesce(m ->> 'city', ''), 80), left(coalesce(m ->> 'institution', ''), 160),
    left(coalesce(m ->> 'target_program', ''), 80),
    case when m ->> 'target_round' in ('1', '2', '3') then (m ->> 'target_round')::smallint else 1 end,
    (select id from public.referral_codes where code = upper(trim(m ->> 'referral_code')) and active)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create function private.sync_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users for each row execute function private.sync_email();

-- ---------- exam engine ----------
create function private.finish_attempt(p_attempt uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_test public.tests; v_attempt public.attempts;
begin
  select * into v_attempt from public.attempts where id = p_attempt;
  select * into v_test from public.tests where id = v_attempt.test_id;

  update public.attempt_answers aa
     set is_correct = case when aa.selected_option is null then null else aa.selected_option = q.correct_option end
    from public.questions q where q.id = aa.question_id and aa.attempt_id = p_attempt;

  with s as (
    select section, min(position) as first_position, count(*) as total,
           count(*) filter (where is_correct) as correct,
           count(*) filter (where not is_correct) as wrong,
           count(*) filter (where is_correct is null) as skipped
      from public.attempt_answers where attempt_id = p_attempt group by section
  ), scored as (
    select *, correct * v_test.marks_correct + wrong * v_test.marks_wrong + skipped * v_test.marks_skipped as score,
           total * v_test.marks_correct as max_score from s
  ), t as (
    select coalesce(sum(score), 0) as score, coalesce(sum(max_score), 0) as max_score,
           coalesce(sum(correct), 0) as correct, coalesce(sum(wrong), 0) as wrong, coalesce(sum(skipped), 0) as skipped,
           coalesce(jsonb_agg(jsonb_build_object('key', section, 'score', score, 'max', max_score,
             'correct', correct, 'wrong', wrong, 'skipped', skipped) order by first_position), '[]') as sections
      from scored
  )
  update public.attempts a
     set status = p_status, submitted_at = coalesce(a.submitted_at, least(now(), a.deadline_at)),
         score_total = t.score, max_total = t.max_score, score_by_section = t.sections,
         correct_count = t.correct, wrong_count = t.wrong, skipped_count = t.skipped
    from t where a.id = p_attempt;
end $$;

-- Starts a test, or returns the attempt already in progress.
create function public.start_attempt(p_test_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_test public.tests; v_open public.attempts; v_id uuid;
begin
  if not private.has_access() then raise exception 'NO_ACCESS' using errcode = '42501'; end if;
  perform 1 from public.profiles where id = v_user for update; -- one start at a time per student

  select * into v_open from public.attempts where user_id = v_user and test_id = p_test_id and status = 'in_progress' for update;
  if found then
    if v_open.deadline_at is null or now() <= v_open.deadline_at then return v_open.id; end if;
    perform private.finish_attempt(v_open.id, 'auto_submitted');
  end if;

  select * into v_test from public.tests
   where id = p_test_id and status = 'published' and (visible_from is null or visible_from <= now());
  if not found then raise exception 'TEST_NOT_AVAILABLE'; end if;
  if not exists (select 1 from public.test_questions where test_id = p_test_id) then raise exception 'TEST_EMPTY'; end if;

  insert into public.attempts (user_id, test_id, type, attempt_number, deadline_at)
  values (v_user, p_test_id, v_test.type,
    (select coalesce(max(attempt_number), 0) + 1 from public.attempts where user_id = v_user and test_id = p_test_id),
    now() + make_interval(secs => v_test.duration_seconds))
  returning id into v_id;

  insert into public.attempt_answers (attempt_id, question_id, question_version, section, position)
  select v_id, tq.question_id, q.version, tq.section, tq.position
    from public.test_questions tq join public.questions q on q.id = tq.question_id where tq.test_id = p_test_id;
  return v_id;
end $$;

-- Everything the test screen needs. Never includes the answer key.
create function public.get_attempt(p_attempt_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.attempts;
begin
  if not private.has_access() then raise exception 'NO_ACCESS' using errcode = '42501'; end if;
  select * into v from public.attempts where id = p_attempt_id and user_id = auth.uid() for update;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status = 'in_progress' and now() > v.deadline_at then
    perform private.finish_attempt(v.id, 'auto_submitted');
    select * into v from public.attempts where id = v.id;
  end if;
  return jsonb_build_object(
    'attempt', to_jsonb(v), 'server_time', now(),
    'questions', case when v.status <> 'in_progress' then '[]'::jsonb else (
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'position', aa.position, 'section', aa.section, 'topic_id', q.topic_id, 'passage_id', q.passage_id,
        'stem', q.stem, 'stem_image_path', q.stem_image_path, 'options', q.options,
        'selected_option', aa.selected_option, 'marked_for_review', aa.marked_for_review,
        'time_spent_seconds', aa.time_spent_seconds) order by aa.position)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id where aa.attempt_id = v.id) end,
    'passages', case when v.status <> 'in_progress' then '[]'::jsonb else (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.passages p where p.id in (
        select q.passage_id from public.attempt_answers aa join public.questions q on q.id = aa.question_id
         where aa.attempt_id = v.id)) end
  );
end $$;

create function public.save_answer(p_attempt_id uuid, p_question_id uuid, p_selected text, p_marked boolean, p_time_spent integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.attempts;
begin
  if not private.has_access() then raise exception 'NO_ACCESS' using errcode = '42501'; end if;
  select * into v from public.attempts where id = p_attempt_id and user_id = auth.uid() for share;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status <> 'in_progress' then raise exception 'ATTEMPT_CLOSED'; end if;
  if now() > v.deadline_at then raise exception 'TIME_UP'; end if;
  update public.attempt_answers
     set selected_option = p_selected, marked_for_review = coalesce(p_marked, false),
         time_spent_seconds = greatest(time_spent_seconds, least(coalesce(p_time_spent, 0), 86400)), answered_at = now()
   where attempt_id = p_attempt_id and question_id = p_question_id;
  if not found then raise exception 'QUESTION_NOT_IN_ATTEMPT'; end if;
end $$;

-- Safe to call twice: a finished attempt is left as it is.
create function public.submit_attempt(p_attempt_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.attempts;
begin
  if not private.has_access() then raise exception 'NO_ACCESS' using errcode = '42501'; end if;
  select * into v from public.attempts where id = p_attempt_id and user_id = auth.uid() for update;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status <> 'in_progress' then return; end if;
  perform private.finish_attempt(v.id, case when now() > v.deadline_at then 'auto_submitted' else 'submitted' end);
end $$;

-- Answers and explanations, only once the attempt is finished.
create function public.get_attempt_review(p_attempt_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.attempts;
begin
  if not private.has_access() then raise exception 'NO_ACCESS' using errcode = '42501'; end if;
  select * into v from public.attempts where id = p_attempt_id and (user_id = auth.uid() or private.is_admin());
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if v.status = 'in_progress' then raise exception 'ATTEMPT_OPEN'; end if;
  return jsonb_build_object('attempt', to_jsonb(v),
    'questions', (select jsonb_agg(jsonb_build_object(
        'id', q.id, 'position', aa.position, 'section', aa.section, 'topic_id', q.topic_id, 'passage_id', q.passage_id,
        'stem', q.stem, 'stem_image_path', q.stem_image_path, 'options', q.options,
        'correct_option', q.correct_option, 'explanation', q.explanation, 'explanation_image_path', q.explanation_image_path,
        'selected_option', aa.selected_option, 'is_correct', aa.is_correct,
        'marked_for_review', aa.marked_for_review, 'time_spent_seconds', aa.time_spent_seconds) order by aa.position)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id where aa.attempt_id = v.id),
    'passages', (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.passages p where p.id in (
        select q.passage_id from public.attempt_answers aa join public.questions q on q.id = aa.question_id
         where aa.attempt_id = v.id)));
end $$;

-- ---------- admin actions (audited) ----------
create function public.review_payment(p_payment_id uuid, p_approve boolean, p_reason text default null) returns void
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
    jsonb_build_object('status', case when p_approve then 'approved' else 'rejected' end, 'reason', p_reason));
end $$;

create function public.set_student_access(p_user_id uuid, p_status text, p_expires_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.profiles;
begin
  if not private.is_admin() then raise exception 'NOT_ADMIN' using errcode = '42501'; end if;
  select * into v from public.profiles where id = p_user_id and role = 'student' for update;
  if not found then raise exception 'STUDENT_NOT_FOUND'; end if;
  update public.profiles set status = p_status, access_expires_at = p_expires_at where id = p_user_id;
  insert into public.audit_log (actor_id, action, entity, entity_id, before, after)
  values (auth.uid(), 'student.access', 'profile', p_user_id::text,
    jsonb_build_object('status', v.status, 'access_expires_at', v.access_expires_at),
    jsonb_build_object('status', p_status, 'access_expires_at', p_expires_at));
end $$;

-- ---------- grants: start from nothing, then allow exactly what is needed ----------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;

grant usage on schema private to authenticated;
grant execute on function private.is_admin(), private.has_access() to authenticated;
grant execute on function public.start_attempt(uuid), public.get_attempt(uuid), public.submit_attempt(uuid),
  public.get_attempt_review(uuid), public.save_answer(uuid, uuid, text, boolean, integer),
  public.review_payment(uuid, boolean, text), public.set_student_access(uuid, text, timestamptz) to authenticated;

grant select on public.settings to anon;
grant select on all tables in schema public to authenticated; -- rows are limited by the policies below
grant update (full_name, phone, city, institution, target_program, target_round) on public.profiles to authenticated;
grant insert (question_id, attempt_id, user_id, reason, comment, suggested_option) on public.question_flags to authenticated;
grant update (status, admin_reply, resolved_by, resolved_at) on public.question_flags to authenticated;
grant insert (user_id, category, message, screenshot_path) on public.feedback to authenticated;
grant update (status, admin_reply) on public.feedback to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant insert, update, delete on public.referral_codes, public.subjects, public.topics, public.passages, public.questions,
  public.import_batches, public.tests, public.test_questions, public.lab_lessons, public.cutoffs, public.announcements,
  public.settings to authenticated;
grant insert on public.question_versions, public.audit_log, public.notifications to authenticated;

-- Tables and functions added later start closed too, instead of getting Supabase's open defaults.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- ---------- Row Level Security ----------
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  -- Admins manage content and site data.
  foreach t in array array['referral_codes','subjects','topics','passages','questions','import_batches','tests',
                           'test_questions','lab_lessons','cutoffs','announcements','settings'] loop
    execute format('create policy "admins manage" on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
  -- Admins read everything else.
  foreach t in array array['profiles','payments','user_sessions','question_versions','attempts','attempt_answers',
                           'question_flags','feedback','audit_log','notifications'] loop
    execute format('create policy "admins read" on public.%I for select to authenticated using ((select private.is_admin()))', t);
  end loop;
end $$;

create policy "read own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "update own" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin())) with check (id = (select auth.uid()) or (select private.is_admin()));
create policy "read own" on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy "read own" on public.user_sessions for select to authenticated using (user_id = (select auth.uid()));

create policy "students read" on public.subjects for select to authenticated using ((select private.has_access()));
create policy "students read" on public.topics for select to authenticated using ((select private.has_access()));
create policy "students read" on public.cutoffs for select to authenticated using ((select private.has_access()));
create policy "students read published" on public.tests for select to authenticated using (status = 'published' and (select private.has_access()));
create policy "students read published" on public.lab_lessons for select to authenticated using (status = 'published' and (select private.has_access()));
create policy "students read active" on public.announcements for select to authenticated
  using (now() between active_from and active_to and (select private.has_access()));
create policy "public settings" on public.settings for select to anon, authenticated using (is_public);

create policy "read own" on public.attempts for select to authenticated using (user_id = (select auth.uid()) and (select private.has_access()));
create policy "read own" on public.attempt_answers for select to authenticated
  using ((select private.has_access()) and exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = (select auth.uid())));

create policy "read own" on public.question_flags for select to authenticated using (user_id = (select auth.uid()));
create policy "report" on public.question_flags for insert to authenticated with check (
  user_id = (select auth.uid()) and (select private.has_access())
  and exists (select 1 from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
               where a.id = question_flags.attempt_id and a.user_id = (select auth.uid()) and aa.question_id = question_flags.question_id));
create policy "admins resolve" on public.question_flags for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "read own" on public.feedback for select to authenticated using (user_id = (select auth.uid()));
create policy "send" on public.feedback for insert to authenticated with check (user_id = (select auth.uid()) and (select private.has_access()));
create policy "admins reply" on public.feedback for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "read own" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "mark read" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admins notify" on public.notifications for insert to authenticated with check ((select private.is_admin()));
create policy "admins version" on public.question_versions for insert to authenticated with check ((select private.is_admin()));
create policy "admins log" on public.audit_log for insert to authenticated with check ((select private.is_admin()) and actor_id = (select auth.uid()));

-- ---------- storage: all private; students see question images through signed URLs made on the server ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('question-media', 'question-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('feedback-media', 'feedback-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('imports', 'imports', false, 52428800, null);

create policy "admins read files" on storage.objects for select to authenticated
  using (bucket_id in ('payment-proofs', 'question-media', 'feedback-media', 'imports') and (select private.is_admin()));
create policy "admins add media" on storage.objects for insert to authenticated
  with check (bucket_id in ('question-media', 'imports') and (select private.is_admin()));
create policy "admins change media" on storage.objects for update to authenticated
  using (bucket_id in ('question-media', 'imports') and (select private.is_admin()))
  with check (bucket_id in ('question-media', 'imports') and (select private.is_admin()));
create policy "admins delete media" on storage.objects for delete to authenticated
  using (bucket_id in ('question-media', 'imports') and (select private.is_admin()));
create policy "students add feedback files" on storage.objects for insert to authenticated
  with check (bucket_id = 'feedback-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.has_access()));
create policy "students read own feedback files" on storage.objects for select to authenticated
  using (bucket_id = 'feedback-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
