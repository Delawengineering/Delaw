-- DE LAW Electrical & Rewinding Engineering Services — Customer Balance Account (Unpaid Field Dispatch Fees)
-- Run in Supabase SQL Editor to enable cloud persistence for customer debt accounts.

create table if not exists public.customer_debts (
  id text primary key,
  order_id text,
  customer_name text not null default '',
  customer_email text not null default '',
  customer_phone text not null default '',
  city_state text default '',
  dispatch_zone_id text default '',
  dispatch_zone_name text default '',
  amount_ngn numeric(12,2) not null default 0 check (amount_ngn >= 0),
  reason text not null default 'Uncollected Workshop Job converted to DE LAW Dispatch',
  status text not null default 'unpaid' check (status in ('unpaid', 'pending_verification', 'paid', 'waived')),
  payment_method text default '',
  payment_reference text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists idx_customer_debts_email on public.customer_debts (lower(customer_email));
create index if not exists idx_customer_debts_phone on public.customer_debts (customer_phone);
create index if not exists idx_customer_debts_order_id on public.customer_debts (order_id);

alter table public.customer_debts enable row level security;

drop policy if exists "Public can read own debt by lookup" on public.customer_debts;
create policy "Public can read own debt by lookup"
  on public.customer_debts
  for select
  using (true);

drop policy if exists "Public can submit payment reference for debt" on public.customer_debts;
create policy "Public can submit payment reference for debt"
  on public.customer_debts
  for update
  using (status in ('unpaid', 'pending_verification'))
  with check (status in ('unpaid', 'pending_verification'));

drop policy if exists "Admins can manage all customer debts" on public.customer_debts;
create policy "Admins can manage all customer debts"
  on public.customer_debts
  for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
