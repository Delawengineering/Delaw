-- DE LAW Electrical & Rewinding Engineering Services — Email, Popup & Newsletter Management Migration
-- Run this in Supabase SQL Editor if you already applied the base schema.sql.

-- 1. EMAIL SETTINGS (Admin-only; never stores API secrets or SMTP passwords)
create table if not exists public.email_settings (
  id text primary key default 'default',
  provider text not null default 'resend' check (provider in ('resend', 'brevo', 'ses', 'supabase_smtp')),
  sender_name text not null default 'DE LAW Electrical & Rewinding Engineering Services',
  sender_email text not null default 'delawjoseph0@gmail.com',
  reply_to_email text not null default 'delawjoseph0@gmail.com',
  verified_domain text not null default 'delawengineering.netlify.app',
  smtp_host text default 'smtp.resend.com',
  smtp_port integer default 587,
  smtp_username text,
  brand_logo_url text default 'https://delawengineering.netlify.app/public/assets/aistudio/logo_4fbc1c26.jpg',
  brand_primary_color text default '#10243A',
  brand_accent_color text default '#F28C28',
  brand_bg_color text default '#F4F6F8',
  brand_font_family text default '''Plus Jakarta Sans'', ''Public Sans'', sans-serif',
  brand_footer_text text default 'DE LAW Electrical & Rewinding Engineering Services • Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State • 08167404788',
  failure_alert_email text,
  notify_on_failure boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 2. EMAIL TEMPLATES (Auth, Transactional, Newsletter, Custom)
create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text unique not null,
  name text not null,
  category text not null default 'transactional' check (category in ('auth', 'transactional', 'newsletter', 'custom')),
  is_supabase_auth boolean not null default false,
  subject text not null,
  preheader text,
  html_content text not null,
  visual_config jsonb not null default '{}'::jsonb,
  variables jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. EMAIL DELIVERY LOGS (Server-side writes via service_role; Admin read)
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  template_key text,
  provider text not null,
  provider_message_id text,
  recipient_email text not null,
  recipient_name text,
  subject text not null,
  status text not null default 'accepted' check (status in ('queued', 'accepted', 'sent', 'delivered', 'bounced', 'complained', 'failed')),
  status_detail text,
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  is_test boolean not null default false,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_email_logs_created_at on public.email_logs (created_at desc);
create index if not exists idx_email_logs_status on public.email_logs (status);
create index if not exists idx_email_logs_provider_msg on public.email_logs (provider_message_id);

-- 4. POPUPS (System 3: Popup Management)
create table if not exists public.popups (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  popup_type text not null default 'newsletter' check (popup_type in ('newsletter', 'promo', 'announcement', 'exit_intent', 'custom')),
  is_active boolean not null default false,
  priority integer not null default 10,
  title text not null,
  subtitle text,
  body_html text,
  cta_text text default 'Subscribe',
  cta_url text,
  image_url text,
  collect_email boolean not null default true,
  collect_name boolean not null default false,
  consent_label text default 'I agree to receive technical maintenance updates and engineering notices from DE LAW Electrical & Rewinding Engineering Services.',
  success_message text default 'Thank you! Your request has been registered with DE LAW Engineering Desk.',
  welcome_template_key text default 'welcome',
  visual_config jsonb not null default '{}'::jsonb,
  targeting_config jsonb not null default '{}'::jsonb,
  schedule_start timestamptz,
  schedule_end timestamptz,
  animation text not null default 'fade-up' check (animation in ('fade', 'fade-up', 'zoom-in', 'slide-right', 'slide-bottom', 'none')),
  impressions_count integer not null default 0,
  conversions_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. NEWSLETTER SUBSCRIBERS (System 4: Newsletter Management + Popup Lead Capture)
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text,
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed', 'bounced', 'pending')),
  consent_given boolean not null default true,
  consent_text text,
  consent_timestamp timestamptz not null default now(),
  source text not null default 'website',
  popup_id uuid references public.popups(id) on delete set null,
  tags jsonb not null default '[]'::jsonb,
  unsubscribe_token text unique not null default encode(gen_random_bytes(16), 'hex'),
  welcome_email_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_newsletter_subscribers_status on public.newsletter_subscribers (status);

-- 6. NEWSLETTER CAMPAIGNS
create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  preheader text,
  template_key text default 'custom_transactional',
  html_content text not null,
  segment_tags jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'sent', 'failed')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  total_recipients integer not null default 0,
  accepted_count integer not null default 0,
  failed_count integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe RPCs for anonymous storefront popup telemetry
create or replace function public.increment_popup_impression(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.popups
  set impressions_count = impressions_count + 1
  where id = p_id and is_active = true;
$$;

create or replace function public.increment_popup_conversion(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.popups
  set conversions_count = conversions_count + 1
  where id = p_id and is_active = true;
$$;

-- ================= ROW LEVEL SECURITY =================
alter table public.email_settings enable row level security;
alter table public.email_templates enable row level security;
alter table public.email_logs enable row level security;
alter table public.popups enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;

-- Email Settings (Admin only)
drop policy if exists "Admins manage email settings" on public.email_settings;
create policy "Admins manage email settings" on public.email_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- Email Templates (Admin only)
drop policy if exists "Admins manage email templates" on public.email_templates;
create policy "Admins manage email templates" on public.email_templates
  for all using (public.is_admin()) with check (public.is_admin());

-- Email Logs (Admin read; server service_role writes bypass RLS)
drop policy if exists "Admins view email logs" on public.email_logs;
create policy "Admins view email logs" on public.email_logs
  for select using (public.is_admin());

-- Popups (Public read active; Admin full write)
drop policy if exists "Public read active popups" on public.popups;
create policy "Public read active popups" on public.popups
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage popups" on public.popups;
create policy "Admins manage popups" on public.popups
  for all using (public.is_admin()) with check (public.is_admin());

-- Newsletter Subscribers (Public consent-validated insert; Admin full read/write)
drop policy if exists "Public subscribe with consent" on public.newsletter_subscribers;
create policy "Public subscribe with consent" on public.newsletter_subscribers
  for insert with check (
    consent_given = true
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );

drop policy if exists "Admins manage newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins manage newsletter subscribers" on public.newsletter_subscribers
  for all using (public.is_admin()) with check (public.is_admin());

-- Newsletter Campaigns (Admin only)
drop policy if exists "Admins manage newsletter campaigns" on public.newsletter_campaigns;
create policy "Admins manage newsletter campaigns" on public.newsletter_campaigns
  for all using (public.is_admin()) with check (public.is_admin());
