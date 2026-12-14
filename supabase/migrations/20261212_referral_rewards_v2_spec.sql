-- DE LAW Electrical & Rewinding Engineering Services — Updated Referral & Rewards Specification Migration (v2)
-- Safe, additive & idempotent upgrade on top of 20261211_referral_rewards_and_drafts.sql.
-- Preserves all existing tables, relationships, and RLS integrity.

-- 1. PROFILES: Account recovery flagging & tamper protection
alter table public.profiles
  add column if not exists is_referral_flagged boolean not null default false,
  add column if not exists referral_flag_reason text,
  add column if not exists recovery_owed_ngn numeric(12,2) not null default 0 check (recovery_owed_ngn >= 0);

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
       or new.is_verified_account is distinct from old.is_verified_account
       or new.is_referral_flagged is distinct from old.is_referral_flagged
       or new.referral_flag_reason is distinct from old.referral_flag_reason
       or new.recovery_owed_ngn is distinct from old.recovery_owed_ngn then
      raise exception 'Referral identity, attribution, and recovery fields cannot be modified directly.';
    end if;
  end if;
  return new;
end;
$$;

-- 2. REFERRAL SETTINGS & CAMPAIGNS: Dual Store Credit / Cash per tier, redemption rules, expiration & banking controls
alter table public.referral_settings
  add column if not exists tier1_reward_method text not null default 'store_credit' check (tier1_reward_method in ('store_credit', 'cash', 'both')),
  add column if not exists tier1_calc_mode text not null default 'percent' check (tier1_calc_mode in ('percent', 'fixed')),
  add column if not exists tier1_cash_calc_mode text not null default 'percent' check (tier1_cash_calc_mode in ('percent', 'fixed')),
  add column if not exists tier1_cash_value numeric(12,2) not null default 0 check (tier1_cash_value >= 0),
  add column if not exists tier2_reward_method text not null default 'store_credit' check (tier2_reward_method in ('store_credit', 'cash', 'both')),
  add column if not exists tier2_calc_mode text not null default 'percent' check (tier2_calc_mode in ('percent', 'fixed')),
  add column if not exists tier2_cash_calc_mode text not null default 'percent' check (tier2_cash_calc_mode in ('percent', 'fixed')),
  add column if not exists tier2_cash_value numeric(12,2) not null default 0 check (tier2_cash_value >= 0),
  add column if not exists tier3_reward_method text not null default 'store_credit' check (tier3_reward_method in ('store_credit', 'cash', 'both')),
  add column if not exists tier3_calc_mode text not null default 'percent' check (tier3_calc_mode in ('percent', 'fixed')),
  add column if not exists tier3_cash_calc_mode text not null default 'percent' check (tier3_cash_calc_mode in ('percent', 'fixed')),
  add column if not exists tier3_cash_value numeric(12,2) not null default 0 check (tier3_cash_value >= 0),
  add column if not exists max_payout_ngn numeric(12,2) not null default 0 check (max_payout_ngn >= 0),
  add column if not exists store_credit_expiry_days integer not null default 90 check (store_credit_expiry_days >= 0),
  add column if not exists min_order_for_credit_ngn numeric(12,2) not null default 0 check (min_order_for_credit_ngn >= 0),
  add column if not exists max_credit_redemption_pct numeric(5,2) not null default 100 check (max_credit_redemption_pct >= 0 and max_credit_redemption_pct <= 100),
  add column if not exists max_credit_per_order_ngn numeric(12,2) not null default 0 check (max_credit_per_order_ngn >= 0),
  add column if not exists require_withdrawal_approval boolean not null default true,
  add column if not exists require_reward_approval boolean not null default true,
  add column if not exists require_bank_verification boolean not null default false;

-- Enforce strict Paid + Delivered default in qualification_conditions
update public.referral_settings
set qualification_conditions = coalesce(qualification_conditions, '{}'::jsonb) || '{"require_paid_order":true,"require_delivered_order":true,"require_not_cancelled_or_refunded":true}'::jsonb
where id = 'default';

alter table public.referral_campaigns
  add column if not exists tier1_reward_method text not null default 'store_credit' check (tier1_reward_method in ('store_credit', 'cash', 'both')),
  add column if not exists tier1_calc_mode text not null default 'percent' check (tier1_calc_mode in ('percent', 'fixed')),
  add column if not exists tier1_cash_calc_mode text not null default 'percent' check (tier1_cash_calc_mode in ('percent', 'fixed')),
  add column if not exists tier1_cash_value numeric(12,2) not null default 0 check (tier1_cash_value >= 0),
  add column if not exists tier2_reward_method text not null default 'store_credit' check (tier2_reward_method in ('store_credit', 'cash', 'both')),
  add column if not exists tier2_calc_mode text not null default 'percent' check (tier2_calc_mode in ('percent', 'fixed')),
  add column if not exists tier2_cash_calc_mode text not null default 'percent' check (tier2_cash_calc_mode in ('percent', 'fixed')),
  add column if not exists tier2_cash_value numeric(12,2) not null default 0 check (tier2_cash_value >= 0),
  add column if not exists tier3_reward_method text not null default 'store_credit' check (tier3_reward_method in ('store_credit', 'cash', 'both')),
  add column if not exists tier3_calc_mode text not null default 'percent' check (tier3_calc_mode in ('percent', 'fixed')),
  add column if not exists tier3_cash_calc_mode text not null default 'percent' check (tier3_cash_calc_mode in ('percent', 'fixed')),
  add column if not exists tier3_cash_value numeric(12,2) not null default 0 check (tier3_cash_value >= 0);

-- 3. REFERRAL REWARDS: Separate payout_method (store_credit vs cash), audit timestamps, expiry & uniqueness
alter table public.referral_rewards
  add column if not exists payout_method text not null default 'store_credit' check (payout_method in ('store_credit', 'cash')),
  add column if not exists calc_mode text not null default 'percent' check (calc_mode in ('percent', 'fixed')),
  add column if not exists qualified_at timestamptz,
  add column if not exists delivery_verified_at timestamptz,
  add column if not exists expires_at timestamptz,
  add column if not exists reversal_reference text;

-- Allow both 'store_credit' and 'cash' alongside legacy reward_type values
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'referral_rewards_reward_type_check'
      and conrelid = 'public.referral_rewards'::regclass
  ) then
    alter table public.referral_rewards drop constraint referral_rewards_reward_type_check;
  end if;
  alter table public.referral_rewards
    add constraint referral_rewards_reward_type_check
    check (reward_type in ('fixed', 'percent', 'store_credit', 'cash'));
exception when others then
  null;
end $$;

-- Prevent duplicate rewards for the same order, beneficiary, referred customer, tier, and payout method
create unique index if not exists idx_ref_rewards_unique_order_payout
  on public.referral_rewards (beneficiary_user_id, referred_user_id, order_id, tier_level, payout_method)
  where order_id is not null;

-- 4. REWARD WALLETS: Six separated balances + recovery deficit & flag
alter table public.reward_wallets
  add column if not exists pending_store_credit_ngn numeric(12,2) not null default 0 check (pending_store_credit_ngn >= 0),
  add column if not exists available_store_credit_ngn numeric(12,2) not null default 0 check (available_store_credit_ngn >= 0),
  add column if not exists redeemed_store_credit_ngn numeric(12,2) not null default 0 check (redeemed_store_credit_ngn >= 0),
  add column if not exists expired_store_credit_ngn numeric(12,2) not null default 0 check (expired_store_credit_ngn >= 0),
  add column if not exists pending_cash_ngn numeric(12,2) not null default 0 check (pending_cash_ngn >= 0),
  add column if not exists available_cash_ngn numeric(12,2) not null default 0 check (available_cash_ngn >= 0),
  add column if not exists withdrawn_cash_ngn numeric(12,2) not null default 0 check (withdrawn_cash_ngn >= 0),
  add column if not exists recovery_owed_ngn numeric(12,2) not null default 0 check (recovery_owed_ngn >= 0),
  add column if not exists is_account_flagged boolean not null default false;

-- 5. REWARD TRANSACTIONS: Full audit metadata & expanded tx_type
alter table public.reward_transactions
  add column if not exists referred_user_id uuid references auth.users(id) on delete set null,
  add column if not exists order_id uuid references public.orders(id) on delete set null,
  add column if not exists reward_type text check (reward_type is null or reward_type in ('store_credit', 'cash', 'fixed', 'percent')),
  add column if not exists qualified_at timestamptz,
  add column if not exists approved_at timestamptz,
  add column if not exists tx_status text not null default 'completed' check (tx_status in ('pending', 'completed', 'reversed', 'cancelled', 'expired', 'recovery_required')),
  add column if not exists reversal_reference text;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'reward_transactions_tx_type_check'
      and conrelid = 'public.reward_transactions'::regclass
  ) then
    alter table public.reward_transactions drop constraint reward_transactions_tx_type_check;
  end if;
  alter table public.reward_transactions
    add constraint reward_transactions_tx_type_check
    check (tx_type in (
      'earn_pending',
      'earn_approved',
      'release_available',
      'redeem_store_credit',
      'apply_order_credit',
      'credit_expired',
      'payout_reserve',
      'payout_paid',
      'payout_refund',
      'payout_cancel',
      'reversal',
      'recovery_owed',
      'recovery_settled',
      'admin_adjustment',
      'campaign_bonus'
    ));
exception when others then
  null;
end $$;

-- 6. PAYOUT REQUESTS: Nigerian bank verification & expanded approval workflow
alter table public.referral_payout_requests
  add column if not exists bank_code text,
  add column if not exists bank_verification_status text not null default 'unverified' check (bank_verification_status in ('unverified', 'pending', 'verified', 'failed')),
  add column if not exists bank_verification_provider text,
  add column if not exists bank_verification_reference text,
  add column if not exists rejection_reason text;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'referral_payout_requests_status_check'
      and conrelid = 'public.referral_payout_requests'::regclass
  ) then
    alter table public.referral_payout_requests drop constraint referral_payout_requests_status_check;
  end if;
  alter table public.referral_payout_requests
    add constraint referral_payout_requests_status_check
    check (status in ('pending', 'under_review', 'approved', 'processing', 'paid', 'rejected', 'cancelled'));
exception when others then
  null;
end $$;

-- 7. ATOMIC 6-BUCKET WALLET RECOMPUTATION WITH SEPARATED STORE CREDIT, CASH & RECOVERY TRACKING
create or replace function public.recalculate_reward_wallet(p_user_id uuid)
returns public.reward_wallets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pending_sc numeric(12,2) := 0;
  v_pending_cash numeric(12,2) := 0;
  v_approved numeric(12,2) := 0;
  v_earned_sc numeric(12,2) := 0;
  v_earned_cash numeric(12,2) := 0;
  v_reversed numeric(12,2) := 0;

  v_adj_cash numeric(12,2) := 0;
  v_adj_sc numeric(12,2) := 0;
  v_converted_to_sc numeric(12,2) := 0;
  v_sc_used numeric(12,2) := 0;
  v_sc_expired numeric(12,2) := 0;
  v_payout_reserved numeric(12,2) := 0;
  v_rec_settled_cash numeric(12,2) := 0;
  v_rec_settled_sc numeric(12,2) := 0;
  v_recovery_settled numeric(12,2) := 0;

  v_raw_cash numeric(12,2) := 0;
  v_raw_sc numeric(12,2) := 0;
  v_avail_cash numeric(12,2) := 0;
  v_avail_sc numeric(12,2) := 0;
  v_recovery_owed numeric(12,2) := 0;
  v_is_flagged boolean := false;
  v_wallet public.reward_wallets;
begin
  select
    coalesce(sum(case when status = 'pending' and (payout_method = 'store_credit' or reward_type = 'store_credit') then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status = 'pending' and payout_method = 'cash' and reward_type <> 'store_credit' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status = 'approved' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status in ('available', 'redeemed', 'expired') and (payout_method = 'store_credit' or reward_type = 'store_credit') then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status in ('available', 'redeemed') and payout_method = 'cash' and reward_type <> 'store_credit' then reward_amount_ngn else 0 end), 0),
    coalesce(sum(case when status = 'reversed' then reward_amount_ngn else 0 end), 0)
  into v_pending_sc, v_pending_cash, v_approved, v_earned_sc, v_earned_cash, v_reversed
  from public.referral_rewards
  where beneficiary_user_id = p_user_id;

  select
    coalesce(sum(case when tx_type = 'admin_adjustment' and balance_bucket in ('available', 'cash') then amount_ngn else 0 end), 0),
    coalesce(sum(case when tx_type = 'admin_adjustment' and balance_bucket = 'store_credit' then amount_ngn else 0 end), 0),
    coalesce(sum(case when tx_type = 'redeem_store_credit' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'apply_order_credit' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'credit_expired' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'payout_reserve' then abs(amount_ngn) else 0 end), 0)
      - coalesce(sum(case when tx_type in ('payout_refund', 'payout_cancel') then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'recovery_settled' and balance_bucket = 'cash' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'recovery_settled' and balance_bucket = 'store_credit' then abs(amount_ngn) else 0 end), 0),
    coalesce(sum(case when tx_type = 'recovery_settled' and coalesce(balance_bucket, 'recovery') not in ('cash', 'store_credit') then abs(amount_ngn) else 0 end), 0)
  into v_adj_cash, v_adj_sc, v_converted_to_sc, v_sc_used, v_sc_expired, v_payout_reserved, v_rec_settled_cash, v_rec_settled_sc, v_recovery_settled
  from public.reward_transactions
  where user_id = p_user_id;

  v_raw_cash := v_earned_cash + v_adj_cash + v_rec_settled_cash - v_converted_to_sc - v_payout_reserved;
  v_raw_sc := v_earned_sc + v_adj_sc + v_rec_settled_sc + v_converted_to_sc - v_sc_used - v_sc_expired;

  v_avail_cash := greatest(0, v_raw_cash);
  v_avail_sc := greatest(0, v_raw_sc);
  v_recovery_owed := greatest(0, greatest(0, -v_raw_cash) + greatest(0, -v_raw_sc) - v_recovery_settled);

  select is_referral_flagged into v_is_flagged from public.profiles where id = p_user_id;
  v_is_flagged := coalesce(v_is_flagged, false) or (v_recovery_owed > 0);

  if v_recovery_owed > 0 then
    update public.profiles
    set is_referral_flagged = true,
        recovery_owed_ngn = v_recovery_owed,
        referral_flag_reason = coalesce(nullif(referral_flag_reason, ''), 'Reversed reward already spent or withdrawn'),
        updated_at = now()
    where id = p_user_id;
  end if;

  insert into public.reward_wallets (
    user_id,
    pending_store_credit_ngn,
    available_store_credit_ngn,
    redeemed_store_credit_ngn,
    expired_store_credit_ngn,
    pending_cash_ngn,
    available_cash_ngn,
    withdrawn_cash_ngn,
    recovery_owed_ngn,
    is_account_flagged,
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
    greatest(0, v_pending_sc),
    v_avail_sc,
    greatest(0, v_sc_used),
    greatest(0, v_sc_expired),
    greatest(0, v_pending_cash),
    v_avail_cash,
    greatest(0, v_payout_reserved),
    v_recovery_owed,
    v_is_flagged,
    greatest(0, v_pending_sc + v_pending_cash),
    greatest(0, v_approved),
    v_avail_cash,
    v_avail_sc,
    greatest(0, v_sc_used + v_payout_reserved),
    greatest(0, v_reversed),
    greatest(0, v_pending_sc + v_pending_cash + v_approved + v_earned_sc + v_earned_cash + greatest(0, v_adj_cash) + greatest(0, v_adj_sc)),
    now()
  )
  on conflict (user_id) do update set
    pending_store_credit_ngn = excluded.pending_store_credit_ngn,
    available_store_credit_ngn = excluded.available_store_credit_ngn,
    redeemed_store_credit_ngn = excluded.redeemed_store_credit_ngn,
    expired_store_credit_ngn = excluded.expired_store_credit_ngn,
    pending_cash_ngn = excluded.pending_cash_ngn,
    available_cash_ngn = excluded.available_cash_ngn,
    withdrawn_cash_ngn = excluded.withdrawn_cash_ngn,
    recovery_owed_ngn = excluded.recovery_owed_ngn,
    is_account_flagged = excluded.is_account_flagged,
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
