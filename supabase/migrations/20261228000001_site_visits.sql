-- Counts visits to the public pages, for the admin dashboard. Run once, after 20261227000001.
-- A visitor is one browser with a random ID in a cookie. Registering links that ID to the new account, so the
-- dashboard can show how many visitors went on to buy.
begin;

create table public.site_visitors (
  id uuid primary key,
  first_seen timestamptz not null default now(),
  user_id uuid references public.profiles (id) on delete set null
);
create index on public.site_visitors (user_id);

create table public.page_views (
  id bigint generated always as identity primary key,
  visitor_id uuid not null references public.site_visitors (id) on delete cascade,
  path text not null check (length(path) <= 80),
  viewed_at timestamptz not null default now()
);
create index on public.page_views (viewed_at, visitor_id);
create index on public.page_views (visitor_id);

-- No policies: only the server writes here, and admins see totals through site_stats().
alter table public.site_visitors enable row level security;
alter table public.page_views enable row level security;
revoke all on public.site_visitors, public.page_views from anon, authenticated;
grant all on public.site_visitors, public.page_views to service_role;

create function public.record_view(p_visitor uuid, p_path text) returns void
language sql security definer set search_path = '' as $$
  insert into public.site_visitors (id) values (p_visitor) on conflict do nothing;
  insert into public.page_views (visitor_id, path) values (p_visitor, p_path);
$$;

-- Buyers are this period's visitors who have had a payment approved, whenever that happened.
create function public.site_stats(p_days integer default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_from timestamptz := case when p_days is null then '-infinity' else ((v_today - (p_days - 1))::timestamp at time zone 'Asia/Karachi') end;
  v_first date := v_today - (coalesce(p_days, 90) - 1);
begin
  perform private.require_admin();
  return (
    with seen as (select v.id, v.user_id from public.site_visitors v
                   where exists (select 1 from public.page_views w where w.visitor_id = v.id and w.viewed_at >= v_from)),
    per_day as (select (viewed_at at time zone 'Asia/Karachi')::date as day, count(*) as views, count(distinct visitor_id) as visitors
                  from public.page_views where viewed_at >= (v_first::timestamp at time zone 'Asia/Karachi') group by 1)
    select jsonb_build_object(
      'views', (select count(*) from public.page_views where viewed_at >= v_from),
      'visitors', (select count(*) from seen),
      'registered', (select count(*) from seen where user_id is not null),
      'buyers', (select count(*) from seen where exists (select 1 from public.payments y where y.user_id = seen.user_id and y.status = 'approved')),
      'since', (select (min(viewed_at) at time zone 'Asia/Karachi')::date from public.page_views),
      'daily', (select jsonb_agg(jsonb_build_object('date', d::date, 'views', coalesce(p.views, 0), 'visitors', coalesce(p.visitors, 0)) order by d)
        from generate_series(v_first, v_today, interval '1 day') d left join per_day p on p.day = d::date)));
end $$;

revoke all on function public.record_view(uuid, text), public.site_stats(integer) from public, anon, authenticated;
grant execute on function public.record_view(uuid, text) to service_role;
grant execute on function public.site_stats(integer) to authenticated;

commit;
