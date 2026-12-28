-- Emails sent to the support address, and the replies admins send from the Mail page. Run once, after 20261228000002.
begin;

create table public.support_mail (
  id uuid primary key default gen_random_uuid(),
  resend_id text unique,
  direction text not null check (direction in ('in', 'out')),
  contact_email text not null check (contact_email = lower(contact_email) and length(contact_email) <= 320),
  contact_name text not null default '' check (length(contact_name) <= 200),
  subject text not null default '' check (length(subject) <= 500),
  body text not null default '' check (length(body) <= 50000),
  message_id text check (length(message_id) <= 998),
  verified boolean not null default false, -- the sender's address passed DMARC
  attachments jsonb not null default '[]', -- [{id, name, size}], the files stay at Resend
  sent_by uuid references public.profiles (id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.support_mail (created_at desc);
create index on public.support_mail (contact_email, created_at desc);
create index on public.support_mail (sent_by);

-- Only the server writes here. Admins can read.
alter table public.support_mail enable row level security;
revoke all on public.support_mail from anon, authenticated;
grant select on public.support_mail to authenticated;
grant all on public.support_mail to service_role;
create policy "admins read" on public.support_mail for select to authenticated using ((select private.is_admin()));

commit;
