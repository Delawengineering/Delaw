-- DE LAW Electrical & Rewinding Engineering Services — Complete Supabase Postgres Schema & Hardened RLS Policies
-- IMPORTANT: Review this file carefully before running in your Supabase SQL Editor.

-- 1. PROFILES (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  phone text,
  address text,
  city_state text,
  tailoring_notes text,
  engineering_notes text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper: check admin role safely (security definer avoids RLS recursion)
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Auto-create profile on signup: every newly registered user receives 'customer' role
-- (Initial admins are promoted manually via supabase/assign-admins.sql)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Prevent non-admin users from modifying their own or anyone else's role (no RLS recursion)
create or replace function public.prevent_non_admin_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    -- Allow trusted server processes (auth.uid() is null for service_role/SQL editor) or existing admins
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only authorized administrators can modify user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_non_admin_role_change on public.profiles;
create trigger trg_prevent_non_admin_role_change
  before update on public.profiles
  for each row execute procedure public.prevent_non_admin_role_change();

-- 2. SERVICES & EQUIPMENT CATALOG (Inflation-safe quote-first default)
create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  type text,
  price_ngn numeric(12,2) not null default 0 check (price_ngn >= 0),
  original_price_ngn numeric(12,2),
  price_mode text not null default 'quote_only' check (price_mode in ('quote_only', 'fixed')),
  stock_qty integer not null default 25 check (stock_qty >= 0),
  availability text not null default 'Workshop & Field',
  img text not null,
  gallery jsonb not null default '[]'::jsonb,
  description text,
  sizes jsonb not null default '["Standard Spec"]'::jsonb,
  colors jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. CARTS & CART ITEMS
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id text not null,
  name text not null,
  size text not null default 'Standard Spec',
  color text not null default 'Workshop / Site',
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity integer not null default 1 check (quantity > 0),
  quote_code text,
  img text,
  unique (cart_id, product_id, size, color)
);

-- 4. SERVICE JOB ORDERS & ORDER ITEMS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address text not null,
  city_state text not null,
  tailoring_notes text,
  engineering_notes text,
  quote_code text,
  subtotal_ngn numeric(12,2) not null check (subtotal_ngn >= 0),
  logistics_ngn numeric(12,2) not null default 0 check (logistics_ngn >= 0),
  total_ngn numeric(12,2) not null check (total_ngn >= 0),
  currency text not null default 'NGN',
  payment_method text not null check (payment_method in ('PAYSTACK', 'POD', 'TRANSFER', 'BANK', 'PI', 'CRYPTO')),
  payment_reference text unique,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  delivery_status text not null default 'Processing' check (delivery_status in ('Pending Quote', 'Processing', 'Tailoring', 'Rewinding / Field Work', 'Quality Testing', 'Dispatched', 'In Transit', 'Delivered', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  size text,
  color text,
  unit_price_ngn numeric(12,2) not null check (unit_price_ngn >= 0),
  quantity integer not null check (quantity > 0),
  line_total_ngn numeric(12,2) not null check (line_total_ngn >= 0)
);

-- ================= ROW LEVEL SECURITY =================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Profiles RLS (role changes are enforced by trg_prevent_non_admin_role_change without subquery recursion)
drop policy if exists "Users view own profile" on public.profiles;
create policy "Users view own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Products RLS (Public read active, Admin write)
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products" on public.products
  for insert with check (public.is_admin());

drop policy if exists "Admins update products" on public.products;
create policy "Admins update products" on public.products
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products" on public.products
  for delete using (public.is_admin());

-- Carts RLS
drop policy if exists "Users manage own cart" on public.carts;
create policy "Users manage own cart" on public.carts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own cart items" on public.cart_items;
create policy "Users manage own cart items" on public.cart_items
  for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- Orders RLS
-- All order creation is handled server-side by Netlify Functions using SUPABASE_SERVICE_ROLE_KEY,
-- which validates product prices, quantities, logistics fees, and totals before inserting.
-- Therefore, direct client INSERTs on orders and order_items are intentionally disallowed.
drop policy if exists "Users view own orders" on public.orders;
create policy "Users view own orders" on public.orders
  for select using ((auth.uid() is not null and auth.uid() = user_id) or public.is_admin());

drop policy if exists "Authenticated users create own orders" on public.orders;
drop policy if exists "Authenticated users create own pending orders" on public.orders;

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users view own order items" on public.order_items;
create policy "Users view own order items" on public.order_items
  for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and ((auth.uid() is not null and o.user_id = auth.uid()) or public.is_admin())
    )
  );

drop policy if exists "Insert order items with order" on public.order_items;

-- Storage bucket for Admin Product Images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images" on storage.objects
  for update
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());


-- =============================================================================
-- EMAIL MANAGEMENT, POPUP MANAGEMENT & NEWSLETTER MANAGEMENT SYSTEMS
-- (See also supabase/migrations/20261207_email_popup_newsletter.sql)
-- =============================================================================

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

create or replace function public.increment_popup_impression(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.popups set impressions_count = impressions_count + 1 where id = p_id and is_active = true;
$$;

create or replace function public.increment_popup_conversion(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.popups set conversions_count = conversions_count + 1 where id = p_id and is_active = true;
$$;

alter table public.email_settings enable row level security;
alter table public.email_templates enable row level security;
alter table public.email_logs enable row level security;
alter table public.popups enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_campaigns enable row level security;

drop policy if exists "Admins manage email settings" on public.email_settings;
create policy "Admins manage email settings" on public.email_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage email templates" on public.email_templates;
create policy "Admins manage email templates" on public.email_templates for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins view email logs" on public.email_logs;
create policy "Admins view email logs" on public.email_logs for select using (public.is_admin());

drop policy if exists "Public read active popups" on public.popups;
create policy "Public read active popups" on public.popups for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage popups" on public.popups;
create policy "Admins manage popups" on public.popups for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public subscribe with consent" on public.newsletter_subscribers;
create policy "Public subscribe with consent" on public.newsletter_subscribers for insert with check (consent_given = true and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

drop policy if exists "Admins manage newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins manage newsletter subscribers" on public.newsletter_subscribers for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage newsletter campaigns" on public.newsletter_campaigns;
create policy "Admins manage newsletter campaigns" on public.newsletter_campaigns for all using (public.is_admin()) with check (public.is_admin());

-- =============================================================================
-- 6. SERVICE QUOTATIONS (WhatsApp Request -> Admin Quote -> Client Pending Acceptance -> Cart)
-- =============================================================================
create table if not exists public.service_quotes (
  id uuid primary key default gen_random_uuid(),
  quote_code text unique not null,
  client_token text not null default encode(gen_random_bytes(16), 'hex'),
  user_id uuid references auth.users(id) on delete set null,
  product_id text not null,
  service_name text not null,
  category text not null default 'Engineering Service',
  spec_label text not null default 'Standard Spec',
  service_mode text not null default 'Workshop / Site Inspection',
  quantity integer not null default 1 check (quantity > 0),
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  site_address text,
  customer_notes text,
  img text,
  quoted_price_ngn numeric(12,2) check (quoted_price_ngn is null or quoted_price_ngn >= 0),
  mobilization_fee_ngn numeric(12,2) not null default 0 check (mobilization_fee_ngn >= 0),
  currency text not null default 'NGN',
  admin_quote_notes text,
  quoted_by uuid references auth.users(id) on delete set null,
  quoted_at timestamptz,
  expires_at timestamptz,
  accepted_at timestamptz,
  declined_at timestamptz,
  order_code text,
  status text not null default 'pending_quote' check (
    status in ('pending_quote', 'quoted', 'accepted', 'added_to_cart', 'ordered', 'declined', 'expired', 'cancelled')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_quotes_status on public.service_quotes (status, created_at desc);
create index if not exists idx_service_quotes_code on public.service_quotes (quote_code);
create index if not exists idx_service_quotes_user on public.service_quotes (user_id);

alter table public.service_quotes enable row level security;

drop policy if exists "Admins manage service_quotes" on public.service_quotes;
create policy "Admins manage service_quotes" on public.service_quotes
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users view own service_quotes" on public.service_quotes;
create policy "Users view own service_quotes" on public.service_quotes
  for select using (auth.uid() is not null and auth.uid() = user_id);

create or replace function public.request_service_quote(
  p_product_id text,
  p_service_name text,
  p_category text default 'Engineering Service',
  p_spec_label text default 'Standard Spec',
  p_service_mode text default 'Workshop / Site Inspection',
  p_quantity integer default 1,
  p_customer_name text default '',
  p_customer_phone text default '',
  p_customer_email text default null,
  p_site_address text default null,
  p_customer_notes text default null,
  p_img text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_row public.service_quotes%rowtype;
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
    raise exception 'Customer name and phone/WhatsApp number are required.';
  end if;

  v_code := 'DLQ-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));

  insert into public.service_quotes (
    quote_code, user_id, product_id, service_name, category,
    spec_label, service_mode, quantity, customer_name, customer_phone,
    customer_email, site_address, customer_notes, img, status
  ) values (
    v_code,
    auth.uid(),
    coalesce(nullif(trim(p_product_id), ''), 'custom-service'),
    coalesce(nullif(trim(p_service_name), ''), 'DE LAW Engineering Service'),
    coalesce(nullif(trim(p_category), ''), 'Engineering Service'),
    coalesce(nullif(trim(p_spec_label), ''), 'Standard Spec'),
    coalesce(nullif(trim(p_service_mode), ''), 'Workshop / Site Inspection'),
    greatest(1, coalesce(p_quantity, 1)),
    trim(p_customer_name),
    trim(p_customer_phone),
    nullif(trim(coalesce(p_customer_email, '')), ''),
    nullif(trim(coalesce(p_site_address, '')), ''),
    nullif(trim(coalesce(p_customer_notes, '')), ''),
    nullif(trim(coalesce(p_img, '')), ''),
    'pending_quote'
  )
  returning * into v_row;

  return to_jsonb(v_row);
end;
$$;

create or replace function public.get_service_quote_status(
  p_quote_code text,
  p_client_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.service_quotes%rowtype;
begin
  select * into v_row
  from public.service_quotes
  where quote_code = trim(coalesce(p_quote_code, ''))
    and (
      client_token = trim(coalesce(p_client_token, ''))
      or public.is_admin()
      or (auth.uid() is not null and user_id = auth.uid())
    )
  limit 1;

  if not found then
    return null;
  end if;

  return to_jsonb(v_row) - 'client_token';
end;
$$;

create or replace function public.accept_service_quote(
  p_quote_code text,
  p_client_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.service_quotes%rowtype;
begin
  update public.service_quotes
  set
    status = 'accepted',
    accepted_at = coalesce(accepted_at, now()),
    updated_at = now()
  where quote_code = trim(coalesce(p_quote_code, ''))
    and (
      client_token = trim(coalesce(p_client_token, ''))
      or (auth.uid() is not null and user_id = auth.uid())
    )
    and status in ('quoted', 'accepted', 'added_to_cart')
    and quoted_price_ngn is not null
  returning * into v_row;

  if not found then
    raise exception 'Quote is not ready for acceptance or verification token is invalid.';
  end if;

  return to_jsonb(v_row) - 'client_token';
end;
$$;

create or replace function public.mark_quote_added_to_cart(
  p_quote_code text,
  p_client_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.service_quotes%rowtype;
begin
  update public.service_quotes
  set
    status = 'added_to_cart',
    accepted_at = coalesce(accepted_at, now()),
    updated_at = now()
  where quote_code = trim(coalesce(p_quote_code, ''))
    and (
      client_token = trim(coalesce(p_client_token, ''))
      or (auth.uid() is not null and user_id = auth.uid())
    )
    and status in ('quoted', 'accepted', 'added_to_cart')
    and quoted_price_ngn is not null
  returning * into v_row;

  if not found then
    return null;
  end if;

  return to_jsonb(v_row) - 'client_token';
end;
$$;

create or replace function public.decline_service_quote(
  p_quote_code text,
  p_client_token text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.service_quotes%rowtype;
begin
  update public.service_quotes
  set
    status = 'declined',
    declined_at = now(),
    admin_quote_notes = case
      when nullif(trim(coalesce(p_reason, '')), '') is not null
        then coalesce(admin_quote_notes || E'\nClient note: ', 'Client note: ') || trim(p_reason)
      else admin_quote_notes
    end,
    updated_at = now()
  where quote_code = trim(coalesce(p_quote_code, ''))
    and (
      client_token = trim(coalesce(p_client_token, ''))
      or (auth.uid() is not null and user_id = auth.uid())
    )
    and status in ('pending_quote', 'quoted')
  returning * into v_row;

  if not found then
    raise exception 'Unable to decline quote or verification failed.';
  end if;

  return to_jsonb(v_row) - 'client_token';
end;
$$;

grant execute on function public.request_service_quote(text, text, text, text, text, integer, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_service_quote_status(text, text) to anon, authenticated;
grant execute on function public.accept_service_quote(text, text) to anon, authenticated;
grant execute on function public.mark_quote_added_to_cart(text, text) to anon, authenticated;
grant execute on function public.decline_service_quote(text, text, text) to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.service_quotes;
exception when others then
  null;
end $$;

