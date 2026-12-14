-- DE LAW Electrical & Rewinding Engineering Services
-- Additive & Idempotent Migration: Inflation-Safe Service Quotations, Pending Quote Acceptance & Schema Cleanup
-- Safe to run on existing Supabase databases without breaking existing rows or functions.

-- 1. CLEAN UP LEGACY PROFILES / PRODUCTS / CART_ITEMS / ORDERS CONSTRAINTS & COLUMNS
alter table public.profiles
  add column if not exists engineering_notes text;

alter table public.products
  alter column price_ngn set default 0,
  add column if not exists price_mode text not null default 'quote_only',
  alter column availability set default 'Workshop & Field',
  alter column sizes set default '["Standard Spec"]'::jsonb;

do $$
begin
  alter table public.products drop constraint if exists products_price_mode_check;
  alter table public.products
    add constraint products_price_mode_check check (price_mode in ('quote_only', 'fixed'));
exception when others then null;
end $$;

alter table public.cart_items
  alter column size set default 'Standard Spec',
  alter column color set default 'Workshop / Site',
  add column if not exists quote_code text;

alter table public.orders
  add column if not exists engineering_notes text,
  add column if not exists quote_code text;

do $$
begin
  alter table public.orders drop constraint if exists orders_payment_method_check;
  alter table public.orders
    add constraint orders_payment_method_check
    check (payment_method in ('PAYSTACK', 'POD', 'TRANSFER', 'BANK', 'PI', 'CRYPTO'));
exception when others then null;
end $$;

do $$
begin
  alter table public.orders drop constraint if exists orders_delivery_status_check;
  alter table public.orders
    add constraint orders_delivery_status_check
    check (delivery_status in (
      'Pending Quote', 'Processing', 'Tailoring', 'Rewinding / Field Work',
      'Quality Testing', 'Dispatched', 'In Transit', 'Delivered', 'Completed', 'Cancelled'
    ));
exception when others then null;
end $$;

-- 2. SERVICE QUOTES TABLE (WhatsApp Request -> Admin Quotation -> Client Pending Window Acceptance -> Cart)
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

-- 3. SECURE QUOTE TRACKING & ACCEPTANCE RPCS (Token-verified for guests & logged-in users)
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

-- 4. CLEAN UP ANY REMAINING LEGACY DEFAULTS IN EXISTING TABLES
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'seo_billing_settings') then
    update public.seo_billing_settings
    set default_owner_notification_email = 'delawjoseph0@gmail.com', updated_at = now()
    where id = 'default' and default_owner_notification_email ilike '%horllarx%';
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'seo_clients') then
    update public.seo_clients
    set owner_email = 'delawjoseph0@gmail.com', updated_at = now()
    where owner_email ilike '%horllarx%';
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'popups') then
    update public.popups
    set consent_label = replace(consent_label, 'Horllarx Fashion Home', 'DE LAW Electrical & Rewinding Engineering Services'),
        updated_at = now()
    where consent_label ilike '%Horllarx%';
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'customer_debts') then
    update public.customer_debts
    set reason = replace(reason, 'Horllarx Dispatch', 'DE LAW Dispatch'),
        updated_at = now()
    where reason ilike '%Horllarx%';
  end if;
end $$;
