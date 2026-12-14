-- DE LAW Electrical & Rewinding Engineering Services — SEO/GEO Subscription Management Schema & RLS
-- Integrates with existing auth.users, profiles, public.is_admin(), Paystack & Email Management.

-- 1. SEO/GEO SUBSCRIPTION PLANS
create table if not exists public.seo_geo_plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text,
  price_ngn numeric(12,2) not null check (price_ngn >= 0),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'quarterly', 'yearly')),
  paystack_plan_code text,
  geo_regions_limit integer not null default 3,
  keywords_limit integer not null default 25,
  ai_audits_limit integer not null default 2,
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 10,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. SEO/GEO SUBSCRIPTIONS
create table if not exists public.seo_geo_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  plan_id uuid references public.seo_geo_plans(id) on delete set null,
  plan_slug text not null,
  subscriber_email text not null,
  subscriber_name text,
  business_name text,
  target_domain text,
  target_regions jsonb not null default '["Lagos","Abuja"]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'active', 'past_due', 'cancelled', 'expired')),
  amount_ngn numeric(12,2) not null default 0,
  payment_reference text unique,
  paystack_subscription_code text,
  paystack_customer_code text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  auto_renew boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_seo_geo_subs_user on public.seo_geo_subscriptions (user_id);
create index if not exists idx_seo_geo_subs_status on public.seo_geo_subscriptions (status);

-- 3. SEO/GEO DELIVERABLE REPORTS
create table if not exists public.seo_geo_reports (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.seo_geo_subscriptions(id) on delete cascade,
  title text not null,
  period_label text not null,
  geo_score integer check (geo_score >= 0 and geo_score <= 100),
  seo_score integer check (seo_score >= 0 and seo_score <= 100),
  ai_visibility_score integer check (ai_visibility_score >= 0 and ai_visibility_score <= 100),
  summary text,
  recommendations jsonb not null default '[]'::jsonb,
  published_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ================= ROW LEVEL SECURITY =================
alter table public.seo_geo_plans enable row level security;
alter table public.seo_geo_subscriptions enable row level security;
alter table public.seo_geo_reports enable row level security;

-- Plans: Public read active plans; Admin full write
drop policy if exists "Public read active seo_geo_plans" on public.seo_geo_plans;
create policy "Public read active seo_geo_plans" on public.seo_geo_plans
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage seo_geo_plans" on public.seo_geo_plans;
create policy "Admins manage seo_geo_plans" on public.seo_geo_plans
  for all using (public.is_admin()) with check (public.is_admin());

-- Subscriptions: Users read own subscriptions; Admins manage all; server service_role writes on Paystack verify/webhook
drop policy if exists "Users view own seo_geo_subscriptions" on public.seo_geo_subscriptions;
create policy "Users view own seo_geo_subscriptions" on public.seo_geo_subscriptions
  for select using ((auth.uid() is not null and auth.uid() = user_id) or public.is_admin());

drop policy if exists "Users update own auto_renew" on public.seo_geo_subscriptions;
create policy "Users update own auto_renew" on public.seo_geo_subscriptions
  for update using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage seo_geo_subscriptions" on public.seo_geo_subscriptions;
create policy "Admins manage seo_geo_subscriptions" on public.seo_geo_subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- Reports: Users read reports for own subscriptions; Admins manage all
drop policy if exists "Users view own seo_geo_reports" on public.seo_geo_reports;
create policy "Users view own seo_geo_reports" on public.seo_geo_reports
  for select using (
    public.is_admin() or exists (
      select 1 from public.seo_geo_subscriptions s
      where s.id = subscription_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "Admins manage seo_geo_reports" on public.seo_geo_reports;
create policy "Admins manage seo_geo_reports" on public.seo_geo_reports
  for all using (public.is_admin()) with check (public.is_admin());
