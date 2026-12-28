-- Study material shop: books sold one at a time or as a pack, to anyone. Run once, after 20261228000003.
begin;

alter table public.book_orders
  alter column user_id drop not null, -- null when the buyer has no account
  add column email text check (length(email) <= 254),
  add column items text[] not null default '{maths,english,mock}'
    check (items <@ array['maths', 'english', 'mock'] and cardinality(items) between 1 and 3),
  add constraint book_orders_has_contact check (user_id is not null or email is not null);

-- As before, but buyers without an account have no notifications: they get an email and their tracking page.
create or replace function public.update_book_order(p_id uuid, p_status text, p_courier text, p_tracking text, p_message text) returns boolean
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
  if v.user_id is not null then
    insert into public.notifications (user_id, type, payload) values (v.user_id, 'book_order', jsonb_build_object(
      'number', n.number, 'status', n.status, 'courier', n.courier, 'tracking', n.tracking_number, 'message', n.message));
  end if;
  perform private.log('book_order.update', 'book_order', p_id::text,
    jsonb_build_object('status', v.status, 'courier', v.courier, 'tracking', v.tracking_number, 'message', v.message),
    jsonb_build_object('name', '#' || n.number || ' ' || n.full_name, 'status', n.status, 'courier', n.courier, 'tracking', n.tracking_number, 'message', n.message));
  return true;
end $$;

commit;
