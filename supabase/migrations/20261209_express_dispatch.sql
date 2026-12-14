-- DE LAW Electrical & Rewinding Engineering Services — Express Dispatch & Distance-Based Field Mobilisation Fees
-- Run in Supabase SQL Editor to enable cloud persistence across devices.

create table if not exists public.express_dispatch_config (
  id text primary key,
  config jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.express_dispatch_config enable row level security;

drop policy if exists "Public can read express dispatch config" on public.express_dispatch_config;
create policy "Public can read express dispatch config"
  on public.express_dispatch_config
  for select
  using (true);

drop policy if exists "Admins can manage express dispatch config" on public.express_dispatch_config;
create policy "Admins can manage express dispatch config"
  on public.express_dispatch_config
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
