-- DE LAW Electrical & Rewinding Engineering Services — Developer 10% Commission & Shop Owner Notification System
-- Additive, idempotent migration. Preserves all existing customers, orders, products, payments, and admins.
-- Authorized Admins:
--   ADMIN 1 (Website Developer / Super-Admin): Oladelejude@yahoo.com
--   ADMIN 2 (Shop Owner): delawjoseph0@gmail.com

-- 1. ROLE SEPARATION ON PROFILES (preserves existing role = 'admin' for backward compatibility)
alter table if exists public.profiles
  add column if not exists admin_role text check (admin_role in ('developer', 'shop_owner'));

-- Backfill existing authorized administrators without touching customer rows or passwords
update public.profiles
set
  role = 'admin',
  admin_role = 'developer',
  updated_at = now()
where lower(email) = 'oladelejude@yahoo.com';

update public.profiles
set
  role = 'admin',
  admin_role = 'shop_owner',
  updated_at = now()
where lower(email) = 'delawjoseph0@gmail.com'
  and (admin_role is null or admin_role <> 'shop_owner');

-- Ensure helper functions exist for RLS (security definer avoids RLS recursion)
create or replace function public.is_developer()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and (admin_role = 'developer' or lower(email) = 'oladelejude@yahoo.com')
  );
$$;

create or replace function public.is_shop_owner()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and (admin_role = 'shop_owner' or lower(email) = 'delawjoseph0@gmail.com')
  );
$$;

-- Harden profile trigger so non-developers cannot escalate role or admin_role
create or replace function public.prevent_non_admin_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_developer() and not public.is_admin() then
      raise exception 'Only authorized administrators can modify user roles.';
    end if;
  end if;
  if new.admin_role is distinct from old.admin_role then
    if auth.uid() is not null and not public.is_developer() then
      raise exception 'Only the Website Developer / Super-Admin can modify admin_role privileges.';
    end if;
  end if;
  return new;
end;
$$;

-- 2. EXPLICIT DISCOUNT & TAX TRACKING ON ORDERS (for clean discounted product subtotal excluding shipping & tax)
alter table if exists public.orders
  add column if not exists discount_ngn numeric(12,2) not null default 0 check (discount_ngn >= 0);

alter table if exists public.orders
  add column if not exists tax_ngn numeric(12,2) not null default 0 check (tax_ngn >= 0);

-- 3. COMMISSION SETTINGS (Single-row control table; rate locked to 10%)
create table if not exists public.commission_settings (
  id text primary key default 'default',
  commission_rate numeric(5,2) not null default 10.00 check (commission_rate = 10.00),
  developer_email text not null default 'Oladelejude@yahoo.com',
  shop_owner_email text not null default 'delawjoseph0@gmail.com',
  overdue_after_days integer not null default 3 check (overdue_after_days >= 1 and overdue_after_days <= 90),
  reminder_frequency_hours integer not null default 24 check (reminder_frequency_hours >= 1 and reminder_frequency_hours <= 720),
  reminders_enabled boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.commission_settings (
  id, commission_rate, developer_email, shop_owner_email, overdue_after_days, reminder_frequency_hours, reminders_enabled
) values (
  'default', 10.00, 'Oladelejude@yahoo.com', 'delawjoseph0@gmail.com', 3, 24, true
) on conflict (id) do nothing;

-- 4. DEVELOPER COMMISSIONS LEDGER
create table if not exists public.developer_commissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  order_code text not null,
  payment_reference text not null,
  entry_type text not null default 'commission' check (entry_type in ('commission', 'reversal', 'adjustment')),
  reversal_of_commission_id uuid references public.developer_commissions(id) on delete set null,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  customer_details jsonb not null default '{}'::jsonb,
  product_details jsonb not null default '[]'::jsonb,
  product_subtotal_ngn numeric(12,2) not null,
  discount_ngn numeric(12,2) not null default 0,
  shipping_ngn numeric(12,2) not null default 0,
  tax_ngn numeric(12,2) not null default 0,
  verified_total_ngn numeric(12,2) not null default 0,
  commission_percentage numeric(5,2) not null default 10.00 check (commission_percentage = 10.00),
  developer_commission_amount numeric(12,2) not null,
  shop_owner_remaining_amount numeric(12,2) not null,
  developer_email text not null default 'Oladelejude@yahoo.com',
  shop_owner_email text not null default 'delawjoseph0@gmail.com',
  payment_verification_status text not null default 'verified' check (payment_verification_status in ('verified', 'reversed', 'disputed', 'refunded')),
  payment_verification_source text not null default 'paystack_verify',
  payment_verified_at timestamptz not null default now(),
  commission_payment_status text not null default 'Pending' check (commission_payment_status in ('Pending', 'Paid', 'Overdue', 'Disputed')),
  commission_payment_reference text,
  owner_payment_submitted_ref text,
  owner_payment_submitted_at timestamptz,
  owner_payment_note text,
  developer_confirmation_note text,
  confirmed_by_developer_id uuid references auth.users(id) on delete set null,
  due_date timestamptz not null default (now() + interval '3 days'),
  last_reminder_sent_at timestamptz,
  reminder_count integer not null default 0,
  created_at timestamptz not null default now(),
  commission_settlement_date timestamptz,
  updated_at timestamptz not null default now()
);

-- Strict DB-level idempotency indexes (prevents duplicate purchase commissions & duplicate reversals)
create unique index if not exists ux_dev_commissions_order_purchase
  on public.developer_commissions (order_id)
  where entry_type = 'commission' and order_id is not null;

create unique index if not exists ux_dev_commissions_payref_purchase
  on public.developer_commissions (payment_reference)
  where entry_type = 'commission';

create unique index if not exists ux_dev_commissions_reversal_parent
  on public.developer_commissions (reversal_of_commission_id)
  where entry_type = 'reversal' and reversal_of_commission_id is not null;

create index if not exists idx_dev_commissions_status on public.developer_commissions (commission_payment_status);
create index if not exists idx_dev_commissions_created_at on public.developer_commissions (created_at desc);
create index if not exists idx_dev_commissions_order_code on public.developer_commissions (order_code);

-- 5. COMMISSION SETTLEMENT PAYMENTS (Shop Owner payment submissions + Developer confirmations)
create table if not exists public.commission_settlement_payments (
  id uuid primary key default gen_random_uuid(),
  commission_ids jsonb not null default '[]'::jsonb,
  order_codes jsonb not null default '[]'::jsonb,
  amount_ngn numeric(12,2) not null check (amount_ngn > 0),
  payment_reference text not null,
  payment_method text not null default 'Bank Transfer',
  payment_note text,
  proof_url text,
  submitted_by uuid references auth.users(id) on delete set null,
  submitted_by_email text not null default 'delawjoseph0@gmail.com',
  submitted_at timestamptz not null default now(),
  status text not null default 'pending_verification' check (status in ('pending_verification', 'confirmed', 'rejected')),
  confirmed_by uuid references auth.users(id) on delete set null,
  confirmed_by_email text,
  confirmed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comm_settlement_status on public.commission_settlement_payments (status);
create index if not exists idx_comm_settlement_created on public.commission_settlement_payments (created_at desc);

-- 6. COMMISSION NOTIFICATION LOGS (Deduplicated alert & reminder audit trail)
create table if not exists public.commission_notification_logs (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid references public.developer_commissions(id) on delete cascade,
  order_code text,
  notification_type text not null check (notification_type in (
    'shop_owner_payable',
    'developer_earned',
    'shop_owner_reminder',
    'commission_settled',
    'commission_reversed'
  )),
  event_key text unique not null,
  recipient_email text not null,
  subject text not null,
  body_preview text,
  email_status text not null default 'queued' check (email_status in ('queued', 'accepted', 'sent', 'delivered', 'failed', 'skipped')),
  provider_message_id text,
  error_message text,
  sent_at timestamptz not null default now()
);

create index if not exists idx_comm_notif_logs_comm_id on public.commission_notification_logs (commission_id);
create index if not exists idx_comm_notif_logs_sent_at on public.commission_notification_logs (sent_at desc);

-- 7. IMMUTABILITY & ROLE PROTECTION TRIGGER ON DEVELOPER_COMMISSIONS
create or replace function public.protect_developer_commission_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Commission percentage is locked at 10% for purchase rows
  if new.commission_percentage is distinct from old.commission_percentage then
    raise exception 'Developer commission percentage is fixed at 10%% and cannot be modified.';
  end if;

  -- When executed by an authenticated client (auth.uid() is not null) who is NOT the Developer:
  if auth.uid() is not null and not public.is_developer() then
    if not public.is_shop_owner() then
      raise exception 'Unauthorized access to developer commission ledger.';
    end if;

    -- Shop Owner cannot change financial amounts, order metadata, or mark commission as Paid
    if new.developer_commission_amount is distinct from old.developer_commission_amount
       or new.shop_owner_remaining_amount is distinct from old.shop_owner_remaining_amount
       or new.product_subtotal_ngn is distinct from old.product_subtotal_ngn
       or new.commission_payment_status is distinct from old.commission_payment_status
       or new.commission_settlement_date is distinct from old.commission_settlement_date
       or new.confirmed_by_developer_id is distinct from old.confirmed_by_developer_id
       or new.payment_verification_status is distinct from old.payment_verification_status then
      raise exception 'Only the Website Developer can confirm commission settlement or change financial figures.';
    end if;
  end if;

  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_protect_developer_commission_fields on public.developer_commissions;
create trigger trg_protect_developer_commission_fields
  before update on public.developer_commissions
  for each row execute procedure public.protect_developer_commission_fields();

-- 8. ROW LEVEL SECURITY
alter table public.commission_settings enable row level security;
alter table public.developer_commissions enable row level security;
alter table public.commission_settlement_payments enable row level security;
alter table public.commission_notification_logs enable row level security;

-- commission_settings: both Developer and Shop Owner can view; ONLY Developer can update
drop policy if exists "Admins view commission_settings" on public.commission_settings;
create policy "Admins view commission_settings" on public.commission_settings
  for select using (public.is_developer() or public.is_shop_owner());

drop policy if exists "Developer manage commission_settings" on public.commission_settings;
create policy "Developer manage commission_settings" on public.commission_settings
  for all using (public.is_developer()) with check (public.is_developer());

-- developer_commissions: both Developer & Shop Owner can view; ONLY Developer can update directly (trigger enforces fields); server service_role inserts
drop policy if exists "Admins view developer_commissions" on public.developer_commissions;
create policy "Admins view developer_commissions" on public.developer_commissions
  for select using (public.is_developer() or public.is_shop_owner());

drop policy if exists "Developer update developer_commissions" on public.developer_commissions;
create policy "Developer update developer_commissions" on public.developer_commissions
  for update using (public.is_developer()) with check (public.is_developer());

-- commission_settlement_payments: both view; Shop Owner can submit pending payment; ONLY Developer can confirm/reject
drop policy if exists "Admins view commission_settlement_payments" on public.commission_settlement_payments;
create policy "Admins view commission_settlement_payments" on public.commission_settlement_payments
  for select using (public.is_developer() or public.is_shop_owner());

drop policy if exists "Shop Owner submit settlement payment" on public.commission_settlement_payments;
create policy "Shop Owner submit settlement payment" on public.commission_settlement_payments
  for insert with check (
    (public.is_shop_owner() or public.is_developer())
    and status = 'pending_verification'
  );

drop policy if exists "Developer manage commission_settlement_payments" on public.commission_settlement_payments;
create policy "Developer manage commission_settlement_payments" on public.commission_settlement_payments
  for update using (public.is_developer()) with check (public.is_developer());

-- commission_notification_logs: both Developer & Shop Owner can view audit logs
drop policy if exists "Admins view commission_notification_logs" on public.commission_notification_logs;
create policy "Admins view commission_notification_logs" on public.commission_notification_logs
  for select using (public.is_developer() or public.is_shop_owner());

-- 9. SEED COMMISSION EMAIL TEMPLATES IN public.email_templates
insert into public.email_templates (template_key, name, category, subject, preheader, html_content, variables, is_active) values
(
  'shop_owner_commission_payable',
  'Shop Owner — New Successful Order & 10% Commission Payable',
  'transactional',
  'New Successful Order – Developer''s 10% Commission Payable',
  'Order {{order_number}} verified. 10% developer commission: {{calculated_commission}}.',
  '<div style="font-family:Public Sans,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;"><div style="background:#10243A;color:#ffffff;padding:20px 24px;"><h2 style="margin:0;font-size:18px;">New Successful Order – Developer''s 10% Commission Payable</h2></div><div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;"><p>Hello Shop Owner,</p><p>A new customer transaction has been successfully completed on your website.</p><p><strong>Transaction Details:</strong></p><ul><li><strong>Transaction Reference:</strong> {{transaction_reference}}</li><li><strong>Customer Name:</strong> {{customer_name}}</li><li><strong>Order Number:</strong> {{order_number}}</li><li><strong>Products Purchased:</strong> {{product_names}}</li><li><strong>Total Product Amount:</strong> {{product_subtotal}}</li><li><strong>Developer Commission Rate:</strong> 10%</li><li><strong>Developer Commission Payable:</strong> {{calculated_commission}}</li><li><strong>Shop Owner''s Remaining Amount:</strong> {{remaining_amount}}</li><li><strong>Transaction Date:</strong> {{transaction_date}}</li><li><strong>Payment Status:</strong> SUCCESSFUL</li></ul><div style="background:#fff7ed;border:1px solid #fdba74;border-radius:10px;padding:14px;margin-top:16px;"><p style="margin:0 0 6px;font-weight:700;color:#9a3412;">IMPORTANT PAYMENT NOTICE:</p><p style="margin:0;">According to the existing agreement between the website developer and the shop owner, the developer is entitled to 10% of every successfully completed product transaction.<br>Please ensure that the calculated developer commission is paid accordingly.</p></div><p style="margin-top:18px;">Thank you.</p></div></div>',
  '["transaction_reference","customer_name","order_number","product_names","product_subtotal","calculated_commission","remaining_amount","transaction_date"]'::jsonb,
  true
),
(
  'developer_commission_earned',
  'Developer — 10% Commission Earned Notification',
  'transactional',
  '10% Developer Commission Earned — Order {{order_number}} ({{calculated_commission}})',
  'Customer order {{order_number}} verified. 10% commission earned: {{calculated_commission}}.',
  '<div style="font-family:Public Sans,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;"><div style="background:#10243A;color:#ffffff;padding:20px 24px;"><h2 style="margin:0;font-size:18px;">10% Developer Commission Earned</h2></div><div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;"><p>Hello Developer,</p><p>A successful customer transaction has been verified on <strong>DE LAW Electrical &amp; Rewinding Engineering Services</strong>.</p><ul><li><strong>Customer Order Number:</strong> {{order_number}}</li><li><strong>Transaction Reference:</strong> {{transaction_reference}}</li><li><strong>Products Purchased:</strong> {{product_names}}</li><li><strong>Total Transaction Amount:</strong> {{product_subtotal}}</li><li><strong>10% Commission Earned:</strong> {{calculated_commission}}</li><li><strong>Shop Owner''s Commission Payment Status:</strong> {{commission_payment_status}}</li><li><strong>Transaction Date:</strong> {{transaction_date}}</li></ul></div></div>',
  '["order_number","transaction_reference","product_names","product_subtotal","calculated_commission","commission_payment_status","transaction_date"]'::jsonb,
  true
),
(
  'shop_owner_commission_reminder',
  'Shop Owner — Outstanding Developer Commission Reminder',
  'transactional',
  'Reminder: Outstanding 10% Developer Commission Payable ({{outstanding_amount}})',
  'Outstanding developer commission balance of {{outstanding_amount}} awaits settlement.',
  '<div style="font-family:Public Sans,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;"><div style="background:#10243A;color:#ffffff;padding:20px 24px;"><h2 style="margin:0;font-size:18px;">Developer Commission Settlement Reminder</h2></div><div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;"><p>Hello Shop Owner,</p><p>Developer Commission Reminder: You are required to pay 10% of each successful product transaction to the website developer (<strong>Oladelejude@yahoo.com</strong>).</p><p><strong>Total Outstanding Commission:</strong> {{outstanding_amount}}<br><strong>Open / Overdue Transactions:</strong> {{pending_count}}</p><p>Please settle the outstanding balance and submit your payment reference in the Shop Owner Admin Dashboard (<strong>DEVELOPER COMMISSION &amp; PAYMENTS</strong>).</p></div></div>',
  '["outstanding_amount","pending_count"]'::jsonb,
  true
),
(
  'shop_owner_commission_settled',
  'Shop Owner & Developer — Commission Settlement Confirmation',
  'transactional',
  'Developer Commission Marked Paid — {{settled_amount}} (Ref: {{commission_payment_reference}})',
  'Developer confirmed receipt of {{settled_amount}}.',
  '<div style="font-family:Public Sans,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;"><div style="background:#065f46;color:#ffffff;padding:20px 24px;"><h2 style="margin:0;font-size:18px;">Commission Settlement Confirmed</h2></div><div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;"><p>The Website Developer has confirmed receipt of the following 10% commission settlement:</p><ul><li><strong>Commission Reference:</strong> {{commission_payment_reference}}</li><li><strong>Amount Settled:</strong> {{settled_amount}}</li><li><strong>Orders Covered:</strong> {{order_numbers}}</li><li><strong>Settlement Date:</strong> {{settlement_date}}</li></ul></div></div>',
  '["commission_payment_reference","settled_amount","order_numbers","settlement_date"]'::jsonb,
  true
)
on conflict (template_key) do nothing;
