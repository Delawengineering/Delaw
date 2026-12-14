-- Jude IntelliSoft Limited — Automated SEO/GEO Subscription, Payment Management,
-- File Control & Email Notification System (10-Table Supabase Schema + Hardened RLS)

-- 1. SEO CLIENTS (Registered Website Owners & Websites)
create table if not exists public.seo_clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  business_name text not null,
  website_url text not null,
  owner_name text not null,
  owner_email text not null default 'delawjoseph0@gmail.com',
  contact_phone text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. SEO SUBSCRIPTIONS
create table if not exists public.seo_subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.seo_clients(id) on delete cascade,
  monthly_price_ngn numeric(12,2) not null default 50000 check (monthly_price_ngn >= 0),
  commencement_date date not null default current_date,
  payment_due_date date not null default (current_date + interval '30 days')::date,
  renewal_date date,
  last_payment_date timestamptz,
  grace_period_days integer not null default 5 check (grace_period_days >= 0),
  status text not null default 'pending_payment' check (status in ('active', 'pending_payment', 'awaiting_admin_confirmation', 'overdue', 'grace_period', 'suspended', 'cancelled')),
  payment_eligible_for_activation boolean not null default false,
  reminder_frequency_days integer not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. SEO SERVICES (Folder / Category Master Controls per Subscription)
create table if not exists public.seo_services (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.seo_subscriptions(id) on delete cascade,
  category text not null,
  folder_name text not null,
  is_enabled boolean not null default false,
  activated_at timestamptz,
  activated_by uuid references auth.users(id) on delete set null,
  suspended_at timestamptz,
  suspension_reason text,
  unique (subscription_id, folder_name)
);

-- 4. SEO SERVICE FILES (Independent File-Level Controls)
create table if not exists public.seo_service_files (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.seo_subscriptions(id) on delete cascade,
  service_id uuid references public.seo_services(id) on delete cascade,
  category text not null,
  folder_name text not null,
  file_name text not null,
  file_path text not null,
  is_enabled boolean not null default false,
  execution_status text not null default 'suspended' check (execution_status in ('active', 'suspended', 'paused')),
  activated_at timestamptz,
  activated_by uuid references auth.users(id) on delete set null,
  suspended_at timestamptz,
  suspension_reason text,
  unique (subscription_id, file_path)
);

-- 5. SEO PAYMENTS
create table if not exists public.seo_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.seo_subscriptions(id) on delete cascade,
  client_id uuid references public.seo_clients(id) on delete set null,
  amount_ngn numeric(12,2) not null check (amount_ngn >= 0),
  gateway text not null default 'paystack' check (gateway in ('paystack', 'flutterwave', 'bank_transfer', 'manual')),
  transaction_reference text unique not null,
  gateway_verified boolean not null default false,
  verification_result jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'awaiting_admin_confirmation', 'confirmed', 'rejected', 'failed')),
  paid_at timestamptz,
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  rejection_reason text,
  receipt_number text,
  created_at timestamptz not null default now()
);

-- 6. SEO PAYMENT REMINDERS
create table if not exists public.seo_payment_reminders (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.seo_subscriptions(id) on delete cascade,
  reminder_stage text not null check (reminder_stage in ('7_days_before', '3_days_before', 'due_date', 'overdue', 'grace_end', 'suspended')),
  dismissed_by_owner boolean not null default false,
  dismissed_at timestamptz,
  email_sent boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. SEO EMAIL NOTIFICATIONS
create table if not exists public.seo_email_notifications (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.seo_subscriptions(id) on delete set null,
  notification_type text not null,
  recipient_email text not null,
  subject text not null,
  status text not null default 'queued' check (status in ('queued', 'accepted', 'sent', 'delivered', 'failed', 'bounced')),
  provider_message_id text,
  error_message text,
  sent_at timestamptz not null default now()
);

-- 8. SEO EMAIL TEMPLATES
create table if not exists public.seo_email_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text unique not null,
  name text not null,
  subject text not null,
  html_body text not null,
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 9. SEO ACTIVITY LOGS (Audit Trail)
create table if not exists public.seo_activity_logs (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.seo_subscriptions(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 10. SEO BILLING SETTINGS
create table if not exists public.seo_billing_settings (
  id text primary key default 'default',
  provider_company text not null default 'Jude IntelliSoft Limited',
  provider_phone text not null default '09015092132',
  provider_email text not null default 'Oladelejude@yahoo.com',
  default_owner_notification_email text not null default 'delawjoseph0@gmail.com',
  default_grace_period_days integer not null default 5,
  reminder_days_before jsonb not null default '[7, 3, 0]'::jsonb,
  active_gateway text not null default 'paystack',
  updated_at timestamptz not null default now()
);

-- ================= ROW LEVEL SECURITY =================
alter table public.seo_clients enable row level security;
alter table public.seo_subscriptions enable row level security;
alter table public.seo_services enable row level security;
alter table public.seo_service_files enable row level security;
alter table public.seo_payments enable row level security;
alter table public.seo_payment_reminders enable row level security;
alter table public.seo_email_notifications enable row level security;
alter table public.seo_email_templates enable row level security;
alter table public.seo_activity_logs enable row level security;
alter table public.seo_billing_settings enable row level security;

-- Helper: check if current authenticated user owns the client record
create or replace function public.is_seo_client_owner(c_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.seo_clients c
    where c.id = c_id and (c.user_id = auth.uid() or lower(c.owner_email) = lower(coalesce(auth.jwt()->>'email', '')))
  );
$$;

-- Admin policies (full control) & Owner read-only policies
drop policy if exists "Admins manage seo_clients" on public.seo_clients;
create policy "Admins manage seo_clients" on public.seo_clients for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view own seo_clients" on public.seo_clients;
create policy "Owners view own seo_clients" on public.seo_clients for select using (public.is_seo_client_owner(id));

drop policy if exists "Admins manage seo_subscriptions" on public.seo_subscriptions;
create policy "Admins manage seo_subscriptions" on public.seo_subscriptions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view own seo_subscriptions" on public.seo_subscriptions;
create policy "Owners view own seo_subscriptions" on public.seo_subscriptions for select using (public.is_seo_client_owner(client_id));

drop policy if exists "Admins manage seo_services" on public.seo_services;
create policy "Admins manage seo_services" on public.seo_services for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view own seo_services" on public.seo_services;
create policy "Owners view own seo_services" on public.seo_services for select using (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
);

drop policy if exists "Admins manage seo_service_files" on public.seo_service_files;
create policy "Admins manage seo_service_files" on public.seo_service_files for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view own seo_service_files" on public.seo_service_files;
create policy "Owners view own seo_service_files" on public.seo_service_files for select using (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
);

drop policy if exists "Admins manage seo_payments" on public.seo_payments;
create policy "Admins manage seo_payments" on public.seo_payments for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view own seo_payments" on public.seo_payments;
create policy "Owners view own seo_payments" on public.seo_payments for select using (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
);

drop policy if exists "Admins manage seo_payment_reminders" on public.seo_payment_reminders;
create policy "Admins manage seo_payment_reminders" on public.seo_payment_reminders for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view/dismiss own reminders" on public.seo_payment_reminders;
create policy "Owners view/dismiss own reminders" on public.seo_payment_reminders for select using (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
);
drop policy if exists "Owners update own reminders" on public.seo_payment_reminders;
create policy "Owners update own reminders" on public.seo_payment_reminders for update using (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
) with check (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
);

drop policy if exists "Admins manage seo_email_notifications" on public.seo_email_notifications;
create policy "Admins manage seo_email_notifications" on public.seo_email_notifications for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Owners view own email notifications" on public.seo_email_notifications;
create policy "Owners view own email notifications" on public.seo_email_notifications for select using (
  exists (select 1 from public.seo_subscriptions s where s.id = subscription_id and public.is_seo_client_owner(s.client_id))
);

drop policy if exists "Admins manage seo_email_templates" on public.seo_email_templates;
create policy "Admins manage seo_email_templates" on public.seo_email_templates for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage seo_activity_logs" on public.seo_activity_logs;
create policy "Admins manage seo_activity_logs" on public.seo_activity_logs for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read seo_billing_settings" on public.seo_billing_settings;
create policy "Public read seo_billing_settings" on public.seo_billing_settings for select using (true);
drop policy if exists "Admins manage seo_billing_settings" on public.seo_billing_settings;
create policy "Admins manage seo_billing_settings" on public.seo_billing_settings for all using (public.is_admin()) with check (public.is_admin());

-- ================= SEED DEFAULT SETTINGS & TEMPLATES =================
insert into public.seo_billing_settings (
  id, provider_company, provider_phone, provider_email,
  default_owner_notification_email, default_grace_period_days,
  reminder_days_before, active_gateway
) values (
  'default', 'Jude IntelliSoft Limited', '09015092132', 'Oladelejude@yahoo.com',
  'delawjoseph0@gmail.com', 5, '[7, 3, 0]'::jsonb, 'paystack'
) on conflict (id) do nothing;

insert into public.seo_email_templates (template_key, name, subject, html_body, is_enabled) values
('subscription_activation', 'A. Subscription Activation Email', 'Your SEO/GEO Subscription Is Now Active',
 '<p>Dear {{owner_name}},</p><p>Your payment for <strong>{{website_domain}}</strong> has been confirmed and your provider-managed SEO/GEO services have been activated by the administrator.</p><p><strong>Monthly Fee:</strong> ₦{{amount_ngn}}<br><strong>Next Due Date:</strong> {{due_date}}</p><p>Regards,<br><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true),
('upcoming_payment', 'B. Upcoming Payment Email', 'Reminder: Your SEO/GEO Subscription Is Due Soon',
 '<p>Dear {{owner_name}},</p><p>Your monthly SEO/GEO maintenance subscription for <strong>{{website_domain}}</strong> is approaching its payment due date.</p><p><strong>Subscription Amount:</strong> ₦{{amount_ngn}}<br><strong>Payment Due Date:</strong> {{due_date}}</p><p><a href="{{payment_link}}">Pay Now</a> to maintain uninterrupted SEO and GEO automation.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true),
('payment_due', 'C. Payment Due Today Email', 'Your SEO/GEO Monthly Payment Is Due Today',
 '<p>Dear {{owner_name}},</p><p>This is a reminder that your monthly SEO/GEO subscription payment of <strong>₦{{amount_ngn}}</strong> for <strong>{{website_domain}}</strong> is due today ({{due_date}}).</p><p><a href="{{payment_link}}">Complete Payment Now</a></p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true),
('overdue_payment', 'D. Overdue Payment Email', 'Action Required: Your SEO/GEO Subscription Payment Is Overdue',
 '<p>Dear {{owner_name}},</p><p>Your SEO/GEO subscription payment for <strong>{{website_domain}}</strong> is now <strong>overdue</strong>.</p><p><strong>Outstanding Amount:</strong> ₦{{amount_ngn}}<br><strong>Original Due Date:</strong> {{due_date}}</p><p>Please complete payment immediately via <a href="{{payment_link}}">your subscription portal</a> to avoid service suspension.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true),
('payment_confirmation', 'E. Payment Confirmation Email', 'Your SEO/GEO Payment Has Been Confirmed',
 '<p>Dear {{owner_name}},</p><p>We have confirmed your SEO/GEO subscription payment for <strong>{{website_domain}}</strong>.</p><p><strong>Amount Received:</strong> ₦{{amount_ngn}}<br><strong>Transaction Reference:</strong> {{transaction_reference}}<br><strong>Payment Date:</strong> {{payment_date}}<br><strong>Receipt Number:</strong> {{receipt_number}}<br><strong>Updated Expiry / Next Due Date:</strong> {{due_date}}</p><p>Thank you for choosing <strong>Jude IntelliSoft Limited</strong>.<br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true),
('service_suspension', 'F. Service Suspension Email', 'Notice: Your SEO/GEO Maintenance Services Have Been Suspended',
 '<p>Dear {{owner_name}},</p><p>Your provider-managed SEO/GEO maintenance and automation services for <strong>{{website_domain}}</strong> have been suspended due to an outstanding subscription payment of <strong>₦{{amount_ngn}}</strong>.</p><p><em>Please note: Your existing website content, sitemaps, and previously delivered SEO assets remain intact.</em></p><p><a href="{{payment_link}}">Renew Subscription</a> to reactivate managed services.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true),
('service_reactivation', 'G. Service Reactivation Email', 'Your SEO/GEO Services Have Been Reactivated',
 '<p>Dear {{owner_name}},</p><p>Your subscription for <strong>{{website_domain}}</strong> has been renewed and the administrator has reactivated your provider-managed SEO/GEO services.</p><p><strong>Next Due Date:</strong> {{due_date}}</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>', true)
on conflict (template_key) do nothing;
