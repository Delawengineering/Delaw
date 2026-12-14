-- DE LAW Electrical & Rewinding Engineering Services — Three-Level Referral & Rewards System + Catalog Draft Review Migration
-- Safe, idempotent migration reusing existing profiles, products, orders, and is_admin().

-- 1. EXTEND PROFILES WITH REFERRAL IDENTIFICATION & IMMUTABLE ATTRIBUTION
alter table public.profiles
  add column if not exists referral_code text unique,
  add column if not exists referred_by_user_id uuid references auth.users(id) on delete set null,
  add column if not exists referred_by_code text,
  add column if not exists referral_locked_at timestamptz,
  add column if not exists is_verified_account boolean not null default false;

create index if not exists idx_profiles_referral_code on public.profiles (referral_code);
create index if not exists idx_profiles_referred_by on public.profiles (referred_by_user_id);

-- Helper to generate a clean, unique referral code like HFH7K9M2PQ
create or replace function public.generate_referral_code(seed_text text default '')
returns text
language plpgsql
as $$
declare
  candidate text;
  attempts integer := 0;
begin
  loop
    attempts := attempts + 1;
    candidate := 'HFH' || upper(substring(md5(coalesce(seed_text, '') || random()::text || clock_timestamp()::text || attempts::text) from 1 for 7));
    exit when not exists (select 1 from public.profiles where referral_code = candidate);
    if attempts > 20 then
      candidate := 'HFH' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 9));
      exit;
    end if;
  end loop;
  return candidate;
end;
$$;

-- Backfill referral_code for any existing profiles missing one
update public.profiles
set referral_code = public.generate_referral_code(id::text)
where referral_code is null or btrim(referral_code) = '';

-- Update handle_new_user() to populate phone, referral_code, and capture raw_user_meta_data->>'referred_by_code'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
begin
  v_code := public.generate_referral_code(new.id::text);
  insert into public.profiles (id, email, full_name, phone, role, referral_code, is_verified_account)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    nullif(btrim(coalesce(new.raw_user_meta_data->>'phone', '')), ''),
    'customer',
    v_code,
    (new.email_confirmed_at is not null)
  )
  on conflict (id) do update
    set referral_code = coalesce(public.profiles.referral_code, excluded.referral_code),
        phone = coalesce(public.profiles.phone, excluded.phone),
        is_verified_account = (public.profiles.is_verified_account or excluded.is_verified_account);
  return new;
end;
$$;

-- Prevent non-admin users from altering referral ownership, referral code, or verification flags
create or replace function public.prevent_profile_referral_tampering()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.referral_code is distinct from old.referral_code
       or new.referred_by_user_id is distinct from old.referred_by_user_id
       or new.referred_by_code is distinct from old.referred_by_code
       or new.referral_locked_at is distinct from old.referral_locked_at
       or new.is_verified_account is distinct from old.is_verified_account then
      raise exception 'Referral identity and attribution fields cannot be modified directly.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_referral_tampering on public.profiles;
create trigger trg_prevent_profile_referral_tampering
  before update on public.profiles
  for each row execute procedure public.prevent_profile_referral_tampering();

-- 2. EXTEND ORDERS FOR ALL STOREFRONT PAYMENT METHODS & STORE CREDIT REDEMPTION
alter table public.orders
  add column if not exists applied_store_credit_ngn numeric(12,2) not null default 0 check (applied_store_credit_ngn >= 0),
  add column if not exists referral_processed boolean not null default false;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'orders_payment_method_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders drop constraint orders_payment_method_check;
  end if;
  alter table public.orders
    add constraint orders_payment_method_check
    check (payment_method in ('PAYSTACK', 'POD', 'TRANSFER', 'BANK', 'PI', 'CRYPTO'));
exception when others then
  null;
end $$;

-- 3. EXTEND PRODUCTS FOR DRAFT REVIEW WORKFLOW & DRIVE SOURCE TRACKING
alter table public.products
  add column if not exists publication_status text not null default 'published' check (publication_status in ('draft', 'published', 'rejected')),
  add column if not exists source_folder text,
  add column if not exists source_file_id text,
  add column if not exists import_notes text,
  add column if not exists needs_review boolean not null default false,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists slug text;

create index if not exists idx_products_publication_status on public.products (publication_status);
create index if not exists idx_products_source_file_id on public.products (source_file_id);

-- Enforce that public catalog queries only expose published + active products
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using ((is_active = true and publication_status = 'published') or public.is_admin());

-- 4. REFERRAL PROGRAMME SETTINGS (Admin-configurable; zero hard-coded commission values)
create table if not exists public.referral_settings (
  id text primary key default 'default',
  program_status text not null default 'paused' check (program_status in ('active', 'paused', 'terminated')),
  start_at timestamptz,
  end_at timestamptz,
  tier1_reward_type text not null default 'percent' check (tier1_reward_type in ('fixed', 'percent', 'store_credit')),
  tier1_reward_value numeric(12,2) not null default 0 check (tier1_reward_value >= 0),
  tier2_reward_type text not null default 'percent' check (tier2_reward_type in ('fixed', 'percent', 'store_credit')),
  tier2_reward_value numeric(12,2) not null default 0 check (tier2_reward_value >= 0),
  tier3_reward_type text not null default 'percent' check (tier3_reward_type in ('fixed', 'percent', 'store_credit')),
  tier3_reward_value numeric(12,2) not null default 0 check (tier3_reward_value >= 0),
  min_qualifying_purchase_ngn numeric(12,2) not null default 0 check (min_qualifying_purchase_ngn >= 0),
  min_order_value_ngn numeric(12,2) not null default 0 check (min_order_value_ngn >= 0),
  eligible_categories jsonb not null default '[]'::jsonb,
  eligible_product_ids jsonb not null default '[]'::jsonb,
  first_order_only boolean not null default false,
  qualification_conditions jsonb not null default '{"require_registration":true,"require_verified_email":false,"require_verified_account":false,"require_first_purchase":false,"require_paid_order":true,"require_delivered_order":false,"require_not_cancelled_or_refunded":true}'::jsonb,
  holding_period_days integer not null default 0 check (holding_period_days >= 0),
  max_reward_per_user_ngn numeric(12,2) not null default 0 check (max_reward_per_user_ngn >= 0),
  max_reward_per_campaign_ngn numeric(12,2) not null default 0 check (max_reward_per_campaign_ngn >= 0),
  allow_store_credit_redemption boolean not null default true,
  allow_payout_requests boolean not null default true,
  min_payout_ngn numeric(12,2) not null default 5000 check (min_payout_ngn >= 0),
  auto_approve_after_holding boolean not null default false,
  auto_reverse_on_refund_cancel boolean not null default true,
  max_signups_per_ip_day integer not null default 5 check (max_signups_per_ip_day >= 1),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.referral_settings (id)
values ('default')
on conflict (id) do nothing;

-- 5. REFERRAL CAMPAIGNS
create table if not exists public.referral_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'ended')),
  start_at timestamptz,
  end_at timestamptz,
  tier1_reward_type text not null default 'percent' check (tier1_reward_type in ('fixed', 'percent', 'store_credit')),
  tier1_reward_value numeric(12,2) not null default 0 check (tier1_reward_value >= 0),
  tier2_reward_type text not null default 'percent' check (tier2_reward_type in ('fixed', 'percent', 'store_credit')),
  tier2_reward_value numeric(12,2) not null default 0 check (tier2_reward_value >= 0),
  tier3_reward_type text not null default 'percent' check (tier3_reward_type in ('fixed', 'percent', 'store_credit')),
  tier3_reward_value numeric(12,2) not null default 0 check (tier3_reward_value >= 0),
  min_order_value_ngn numeric(12,2) not null default 0 check (min_order_value_ngn >= 0),
  eligible_categories jsonb not null default '[]'::jsonb,
  eligible_product_ids jsonb not null default '[]'::jsonb,
  max_campaign_budget_ngn numeric(12,2) not null default 0 check (max_campaign_budget_ngn >= 0),
  spent_budget_ngn numeric(12,2) not null default 0 check (spent_budget_ngn >= 0),
  max_user_cap_ngn numeric(12,2) not null default 0 check (max_user_cap_ngn >= 0),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. THREE-LEVEL REFERRAL RELATIONSHIPS (Ancestry Graph)
create table if not exists public.referral_relationships (
  id uuid primary key default gen_random_uuid(),
  descendant_user_id uuid not null references auth.users(id) on delete cascade,
  ancestor_user_id uuid not null references auth.users(id) on delete cascade,
  tier_level integer not null check (tier_level between 1 and 3),
  referral_code_used text not null,
  campaign_id uuid references public.referral_campaigns(id) on delete set null,
  attribution_source text not null default 'link',
  ip_hash text,
  device_hash text,
  is_flagged boolean not null default false,
  flag_reason text,
  created_at timestamptz not null default now(),
  check (descendant_user_id <> ancestor_user_id),
  unique (descendant_user_id, tier_level),
  unique (descendant_user_id, ancestor_user_id)
);

create index if not exists idx_ref_rel_ancestor on public.referral_relationships (ancestor_user_id, tier_level);
create index if not exists idx_ref_rel_descendant on public.referral_relationships (descendant_user_id);
create index if not exists idx_ref_rel_flagged on public.referral_relationships (is_flagged) where is_flagged = true;
create index if not exists idx_ref_rel_ip on public.referral_relationships (ip_hash, created_at desc);

-- Prevent circular referral chains (ancestor cannot already descend from descendant)
create or replace function public.prevent_referral_cycle()
returns trigger
language plpgsql
as $$
begin
  if new.descendant_user_id = new.ancestor_user_id then
    raise exception 'Self-referral is not permitted.';
  end if;
  if exists (
    select 1 from public.referral_relationships
    where descendant_user_id = new.ancestor_user_id
      and ancestor_user_id = new.descendant_user_id
  ) then
    raise exception 'Circular referral relationship detected.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_referral_cycle on public.referral_relationships;
create trigger trg_prevent_referral_cycle
  before insert on public.referral_relationships
  for each row execute procedure public.prevent_referral_cycle();

-- 7. REFERRAL REWARDS LEDGER (Idempotent per Order / Event + Beneficiary + Tier)
create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  beneficiary_user_id uuid not null references auth.users(id) on delete cascade,
  referred_user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  order_code text,
  campaign_id uuid references public.referral_campaigns(id) on delete set null,
  tier_level integer not null check (tier_level between 1 and 3),
  reward_type text not null check (reward_type in ('fixed', 'percent', 'store_credit')),
  basis_amount_ngn numeric(12,2) not null default 0 check (basis_amount_ngn >= 0),
  configured_rate_or_amount numeric(12,2) not null default 0 check (configured_rate_or_amount >= 0),
  reward_amount_ngn numeric(12,2) not null default 0 check (reward_amount_ngn >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'available', 'redeemed', 'reversed', 'rejected', 'expired')),
  qualification_snapshot jsonb not null default '{}'::jsonb,
  available_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  reversed_by uuid references auth.users(id) on delete set null,
  reversed_at timestamptz,
  reversal_reason text,
  idempotency_key text unique not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (beneficiary_user_id <> referred_user_id)
);

create index if not exists idx_ref_rewards_beneficiary on public.referral_rewards (beneficiary_user_id, status);
create index if not exists idx_ref_rewards_referred on public.referral_rewards (referred_user_id);
create index if not exists idx_ref_rewards_order on public.referral_rewards (order_id);
create index if not exists idx_ref_rewards_created on public.referral_rewards (created_at desc);

-- 8. INTEGRATED REWARD WALLETS & TRANSACTION HISTORY
create table if not exists public.reward_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pending_ngn numeric(12,2) not null default 0 check (pending_ngn >= 0),
  approved_ngn numeric(12,2) not null default 0 check (approved_ngn >= 0),
  available_ngn numeric(12,2) not null default 0 check (available_ngn >= 0),
  store_credit_ngn numeric(12,2) not null default 0 check (store_credit_ngn >= 0),
  redeemed_ngn numeric(12,2) not null default 0 check (redeemed_ngn >= 0),
  reversed_ngn numeric(12,2) not null default 0 check (reversed_ngn >= 0),
  total_earned_ngn numeric(12,2) not null default 0 check (total_earned_ngn >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.reward_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id uuid references public.referral_rewards(id) on delete set null,
  payout_request_id uuid,
  order_code text,
  tx_reference text unique not null,
  tx_type text not null check (tx_type in (
    'earn_pending',
    'earn_approved',
    'release_available',
    'redeem_store_credit',
    'apply_order_credit',
    'payout_reserve',
    'payout_paid',
    'payout_refund',
    'reversal',
    'admin_adjustment',
    'campaign_bonus'
  )),
  tier_level integer check (tier_level is null or (tier_level between 1 and 3)),
  amount_ngn numeric(12,2) not null,
  balance_bucket text not null default 'available',
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reward_tx_user on public.reward_transactions (user_id, created_at desc);
create index if not exists idx_reward_tx_reward on public.reward_transactions (reward_id);

-- 9. PAYOUT REQUESTS
create table if not exists public.referral_payout_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_code text unique not null,
  amount_ngn numeric(12,2) not null check (amount_ngn > 0),
  payout_method text not null default 'bank_transfer' check (payout_method in ('bank_transfer', 'store_credit')),
  bank_name text,
  account_number text,
  account_name text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected', 'cancelled')),
  admin_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ref_payouts_user on public.referral_payout_requests (user_id, created_at desc);
create index if not exists idx_ref_payouts_status on public.referral_payout_requests (status);

-- 10. AUDIT LOGS FOR REFERRAL & CATALOG OPERATIONS
create table if not exists public.referral_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ref_audit_created on public.referral_audit_logs (created_at desc);

-- 11. ATOMIC WALLET RECOMPUTATION FUNCTION (Source-of-truth balance integrity)
create or replace function public.recalculate_reward_wallet(p_user_id uuid)
returns public.reward_wallets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pending numeric(12,2) := 0;
  v_approved numeric(12,2) := 0;
  v_cash_available numeric(12,2) := 0;
  v_direct_sc numeric(12,2) := 0;
  v_reversed numeric(12,2) := 0;
  v_adj numeric(12,2) := 0;
  v_converted_to_sc numeric(12,2) := 0;
  v_store_credit_used numeric(12,2) := 0;
  v_payout_reserved numeric(12,2) := 0;
  v_redeemed_total numeric(12,2) := 0;
  v_wallet public.reward_wallets;
begin
  select
    coalesce(sum(case when status = 'pending' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status = 'approved' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status in ('available', 'redeemed') and reward_type <> 'store_credit' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status in ('available', 'redeemed') and reward_type = 'store_credit' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status = 'reversed' then reward_amount_ngn else 0 end), 0)
  into v_pending, v_approved, v_cash_available, v_direct_sc, v_reversed
  from public.referral_rewards
  where beneficiary_user_id = p_user_id;

  select
    coalesce(sum(case when tx_type = 'admin_adjustment' and balance_bucket = 'available' then amount_ngn else 0 end), 0),
    coalesce(sum(case when tx_type = 'redeem_store_credit' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'apply_order_credit' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'payout_reserve' then abs(amount_ngn) else 0 end), 0)
      - coalesce(sum(case when tx_type = 'payout_refund' then abs(amount_ngn) else 0 end), 0)
  into v_adj, v_converted_to_sc, v_store_credit_used, v_payout_reserved
  from public.reward_transactions
  where user_id = p_user_id;

  v_redeemed_total := greatest(0, v_store_credit_used + v_payout_reserved);

  insert into public.reward_wallets (
    user_id,
    pending_ngn,
    approved_ngn,
    available_ngn,
    store_credit_ngn,
    redeemed_ngn,
    reversed_ngn,
    total_earned_ngn,
    updated_at
  )
  values (
    p_user_id,
    greatest(0, v_pending),
    greatest(0, v_approved),
    greatest(0, v_cash_available + v_adj - v_converted_to_sc - v_payout_reserved),
    greatest(0, v_direct_sc + v_converted_to_sc - v_store_credit_used),
    v_redeemed_total,
    greatest(0, v_reversed),
    greatest(0, v_pending + v_approved + v_cash_available + v_direct_sc + greatest(0, v_adj)),
    now()
  )
  on conflict (user_id) do update set
    pending_ngn = excluded.pending_ngn,
    approved_ngn = excluded.approved_ngn,
    available_ngn = excluded.available_ngn,
    store_credit_ngn = excluded.store_credit_ngn,
    redeemed_ngn = excluded.redeemed_ngn,
    reversed_ngn = excluded.reversed_ngn,
    total_earned_ngn = excluded.total_earned_ngn,
    updated_at = now()
  returning * into v_wallet;

  return v_wallet;
end;
$$;

-- 12. ROW LEVEL SECURITY POLICIES
alter table public.referral_settings enable row level security;
alter table public.referral_campaigns enable row level security;
alter table public.referral_relationships enable row level security;
alter table public.referral_rewards enable row level security;
alter table public.reward_wallets enable row level security;
alter table public.reward_transactions enable row level security;
alter table public.referral_payout_requests enable row level security;
alter table public.referral_audit_logs enable row level security;

drop policy if exists "Public read referral settings summary" on public.referral_settings;
create policy "Public read referral settings summary" on public.referral_settings
  for select using (true);

drop policy if exists "Admins manage referral settings" on public.referral_settings;
create policy "Admins manage referral settings" on public.referral_settings
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read active referral campaigns" on public.referral_campaigns;
create policy "Public read active referral campaigns" on public.referral_campaigns
  for select using (status = 'active' or public.is_admin());

drop policy if exists "Admins manage referral campaigns" on public.referral_campaigns;
create policy "Admins manage referral campaigns" on public.referral_campaigns
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own referral relationships" on public.referral_relationships;
create policy "Users read own referral relationships" on public.referral_relationships
  for select using (auth.uid() = ancestor_user_id or auth.uid() = descendant_user_id or public.is_admin());

drop policy if exists "Admins manage referral relationships" on public.referral_relationships;
create policy "Admins manage referral relationships" on public.referral_relationships
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own referral rewards" on public.referral_rewards;
create policy "Users read own referral rewards" on public.referral_rewards
  for select using (auth.uid() = beneficiary_user_id or public.is_admin());

drop policy if exists "Admins manage referral rewards" on public.referral_rewards;
create policy "Admins manage referral rewards" on public.referral_rewards
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own reward wallet" on public.reward_wallets;
create policy "Users read own reward wallet" on public.reward_wallets
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage reward wallets" on public.reward_wallets;
create policy "Admins manage reward wallets" on public.reward_wallets
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own reward transactions" on public.reward_transactions;
create policy "Users read own reward transactions" on public.reward_transactions
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage reward transactions" on public.reward_transactions;
create policy "Admins manage reward transactions" on public.reward_transactions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own payout requests" on public.referral_payout_requests;
create policy "Users read own payout requests" on public.referral_payout_requests
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage payout requests" on public.referral_payout_requests;
create policy "Admins manage payout requests" on public.referral_payout_requests
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins view referral audit logs" on public.referral_audit_logs;
create policy "Admins view referral audit logs" on public.referral_audit_logs
  for all using (public.is_admin()) with check (public.is_admin());
