-- Topic practice shows the answer straight away, so it must not use questions that are in a mock or speed drill.
-- A question leaves practice as soon as it is added to one, even a draft. Topic sets don't count: they are practice.
-- Run once, after 20261226000001_app_functions.sql. It changes no questions, tests or student answers.
begin;

create function private.in_practice(p_question public.questions) returns boolean
language sql stable set search_path = '' as $$
  select p_question.status = 'published' and not exists (
    select 1 from public.test_questions tq join public.tests t on t.id = tq.test_id
     where tq.question_id = p_question.id and t.type <> 'topical');
$$;
revoke all on function private.in_practice(public.questions) from public, anon, authenticated;

create or replace function public.get_topic_session(p_topic_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_access();
  return jsonb_build_object(
    'questions', coalesce((select jsonb_agg(private.question_json(q, aa.question_id is not null)
        || jsonb_build_object('selected_option', aa.selected_option) order by q.number)
      from public.questions q
      left join public.attempts a on a.topic_id = p_topic_id and a.user_id = auth.uid() and a.status = 'in_progress'
      left join public.attempt_answers aa on aa.attempt_id = a.id and aa.question_id = q.id
      where q.topic_id = p_topic_id and private.in_practice(q)), '[]'),
    'passages', coalesce((select jsonb_agg(to_jsonb(p)) from public.passages p where p.id in (
      select q.passage_id from public.questions q where q.topic_id = p_topic_id and private.in_practice(q))), '[]'));
end $$;

create or replace function public.answer_practice(p_question_id uuid, p_selected text, p_time_spent integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_q public.questions; v_attempt uuid; v_user uuid := auth.uid(); v_chosen text;
begin
  perform private.require_access();
  if p_selected is null or p_selected not in ('A', 'B', 'C', 'D') then raise exception 'BAD_OPTION'; end if;
  select * into v_q from public.questions q where q.id = p_question_id and private.in_practice(q);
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

-- 'total' and 'practised' count practice questions only. Accuracy still covers everything answered, mocks included.
create or replace function public.my_topic_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_access();
  return (select jsonb_agg(jsonb_build_object('topic_id', t.id, 'total', coalesce(b.total, 0), 'practised', coalesce(m.practised, 0),
      'answered', coalesce(m.answered, 0), 'correct', coalesce(m.correct, 0), 'last_at', m.last_at) order by t."order")
    from public.topics t
    left join (select q.topic_id, count(*) as total from public.questions q where private.in_practice(q) group by q.topic_id) b on b.topic_id = t.id
    left join (
      select q.topic_id, count(*) as answered, count(*) filter (where aa.is_correct) as correct,
             count(*) filter (where a.topic_id is not null and a.status = 'in_progress' and private.in_practice(q)) as practised,
             max(aa.answered_at) as last_at
        from public.attempts a join public.attempt_answers aa on aa.attempt_id = a.id join public.questions q on q.id = aa.question_id
       where a.user_id = auth.uid() and aa.is_correct is not null group by q.topic_id
    ) m on m.topic_id = t.id);
end $$;

commit;
