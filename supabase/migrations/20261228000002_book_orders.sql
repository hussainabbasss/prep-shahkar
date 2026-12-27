-- Book pack orders: students order and pay from their panel, admins move each order along. Run once, after 20261228000001.
begin;

create table public.book_orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null check (length(full_name) <= 120),
  phone text not null check (length(phone) <= 20),
  address text not null check (length(address) between 10 and 300),
  city text not null check (length(city) <= 80),
  notes text not null default '' check (length(notes) <= 300),
  price integer not null check (price > 0),
  method text not null check (method in ('JazzCash', 'Easypaisa', 'Bank transfer')),
  transaction_id text not null check (length(trim(transaction_id)) between 4 and 80),
  screenshot_path text not null,
  screenshot_hash text not null,
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  courier text check (length(courier) <= 80),
  tracking_number text check (length(tracking_number) <= 80),
  message text check (length(message) <= 500),
  history jsonb not null default '[]', -- [{status, at}], added to by update_book_order
  created_at timestamptz not null default now()
);
-- A cancelled order's transaction ID can be used again, like a rejected payment's.
create unique index book_orders_transaction_unique on public.book_orders (upper(trim(transaction_id))) where status <> 'cancelled';
create index on public.book_orders (user_id, created_at desc);
create index on public.book_orders (status, created_at);

-- One transfer can't pay for both an account and a book order. Raised as a duplicate, which the app already explains.
create function private.transaction_used_once() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_key text := upper(trim(new.transaction_id)); v_used boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(v_key, 0));
  if tg_table_name = 'payments' then
    v_used := exists (select 1 from public.book_orders where upper(trim(transaction_id)) = v_key and status <> 'cancelled');
  else
    v_used := exists (select 1 from public.payments where upper(trim(transaction_id)) = v_key and status <> 'rejected');
  end if;
  if v_used then raise exception 'TRANSACTION_USED' using errcode = '23505'; end if;
  return new;
end $$;
create trigger transaction_used_once before insert on public.payments for each row execute function private.transaction_used_once();
create trigger transaction_used_once before insert on public.book_orders for each row execute function private.transaction_used_once();

alter table public.book_orders enable row level security;
revoke all on public.book_orders from anon, authenticated;
grant select on public.book_orders to authenticated;
grant all on public.book_orders to service_role;
create policy "read own" on public.book_orders for select to authenticated using (user_id = (select auth.uid()));
create policy "admins read" on public.book_orders for select to authenticated using ((select private.is_admin()));

-- Returns true if anything changed, so the student is only told about real updates.
create function public.update_book_order(p_id uuid, p_status text, p_courier text, p_tracking text, p_message text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v public.book_orders; n public.book_orders;
begin
  perform private.require_admin();
  p_courier := nullif(trim(p_courier), ''); p_tracking := nullif(trim(p_tracking), ''); p_message := nullif(trim(p_message), '');
  if p_status = 'cancelled' and p_message is null then raise exception 'ORDER_REASON_REQUIRED'; end if;
  select * into v from public.book_orders where id = p_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if (v.status, v.courier, v.tracking_number, v.message) is not distinct from (p_status, p_courier, p_tracking, p_message) then return false; end if;
  update public.book_orders set status = p_status, courier = p_courier, tracking_number = p_tracking, message = p_message,
      history = case when v.status = p_status then history else history || jsonb_build_object('status', p_status, 'at', now()) end
    where id = p_id returning * into n;
  insert into public.notifications (user_id, type, payload) values (v.user_id, 'book_order', jsonb_build_object(
    'number', n.number, 'status', n.status, 'courier', n.courier, 'tracking', n.tracking_number, 'message', n.message));
  perform private.log('book_order.update', 'book_order', p_id::text,
    jsonb_build_object('status', v.status, 'courier', v.courier, 'tracking', v.tracking_number, 'message', v.message),
    jsonb_build_object('name', '#' || n.number || ' ' || n.full_name, 'status', n.status, 'courier', n.courier, 'tracking', n.tracking_number, 'message', n.message));
  return true;
end $$;
revoke all on function private.transaction_used_once() from public, anon, authenticated;
revoke all on function public.update_book_order(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.update_book_order(uuid, text, text, text, text) to authenticated;

commit;
