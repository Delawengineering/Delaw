-- DE LAW Electrical & Rewinding Engineering Services
-- Separate SQL Migration for Direct Intake Form & Submit Service / Quotation Request Submissions
-- Stores submissions from home-4.html (#h4-dispatch-form) and contact.html (#contact-inquiry-form)
-- in dedicated tables with strict RLS and transactional email audit tracking.

-- 1. Helper trigger function for updated_at timestamps
create or replace function public.touch_intake_quote_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. DIRECT INTAKE REQUESTS TABLE (from home-4.html Direct Intake Form)
create table if not exists public.direct_intake_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  equipment_type text not null,
  fault_notes text not null,
  source_page text not null default 'home-4.html',
  whatsapp_url text,
  whatsapp_dispatched boolean not null default true,
  email_status text not null default 'pending' check (
    email_status in ('pending', 'sent', 'failed', 'not_configured')
  ),
  email_message_id text,
  email_error text,
  status text not null default 'new' check (
    status in ('new', 'contacted', 'quoted', 'scheduled', 'closed')
  ),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_direct_intake_created
  on public.direct_intake_requests (created_at desc);

create index if not exists idx_direct_intake_status_created
  on public.direct_intake_requests (status, created_at desc);

create index if not exists idx_direct_intake_user
  on public.direct_intake_requests (user_id);

drop trigger if exists trg_direct_intake_updated_at on public.direct_intake_requests;
create trigger trg_direct_intake_updated_at
  before update on public.direct_intake_requests
  for each row execute function public.touch_intake_quote_updated_at();

alter table public.direct_intake_requests enable row level security;

drop policy if exists "Admins manage direct_intake_requests" on public.direct_intake_requests;
create policy "Admins manage direct_intake_requests" on public.direct_intake_requests
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users view own direct_intake_requests" on public.direct_intake_requests;
create policy "Users view own direct_intake_requests" on public.direct_intake_requests
  for select
  using (auth.uid() is not null and auth.uid() = user_id);

-- 3. SERVICE QUOTATION REQUESTS TABLE (from contact.html Submit Service / Quotation Request)
create table if not exists public.service_quotation_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  service_division text not null,
  site_location text,
  request_details text not null,
  source_page text not null default 'contact.html',
  whatsapp_url text,
  whatsapp_dispatched boolean not null default true,
  email_status text not null default 'pending' check (
    email_status in ('pending', 'sent', 'failed', 'not_configured')
  ),
  email_message_id text,
  email_error text,
  status text not null default 'new' check (
    status in ('new', 'contacted', 'quoted', 'scheduled', 'closed')
  ),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_quotation_created
  on public.service_quotation_requests (created_at desc);

create index if not exists idx_service_quotation_status_created
  on public.service_quotation_requests (status, created_at desc);

create index if not exists idx_service_quotation_user
  on public.service_quotation_requests (user_id);

drop trigger if exists trg_service_quotation_updated_at on public.service_quotation_requests;
create trigger trg_service_quotation_updated_at
  before update on public.service_quotation_requests
  for each row execute function public.touch_intake_quote_updated_at();

alter table public.service_quotation_requests enable row level security;

drop policy if exists "Admins manage service_quotation_requests" on public.service_quotation_requests;
create policy "Admins manage service_quotation_requests" on public.service_quotation_requests
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users view own service_quotation_requests" on public.service_quotation_requests;
create policy "Users view own service_quotation_requests" on public.service_quotation_requests
  for select
  using (auth.uid() is not null and auth.uid() = user_id);

-- 4. OPTIONAL EMAIL TEMPLATES SEED (Idempotent; preserves existing templates)
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'email_templates'
  ) then
    insert into public.email_templates (template_key, name, category, subject, preheader, html_content, variables, is_active)
    values
      (
        'direct_intake_admin_alert',
        'Direct Intake Form Alert (Admin)',
        'transactional',
        'New Workshop Direct Intake Request [{{request_code}}] — {{customer_name}}',
        'A new direct inspection or workshop drop-off request was submitted.',
        '<h2>New Direct Intake Request</h2><p><strong>Ref:</strong> {{request_code}}</p><p><strong>Client:</strong> {{customer_name}} ({{customer_phone}})</p><p><strong>Equipment / Job Type:</strong> {{scope}}</p><p><strong>Fault Symptoms &amp; Location:</strong> {{notes}}</p><p><a href="{{whatsapp_reply_url}}">Reply to Client on WhatsApp</a></p>',
        '["request_code","customer_name","customer_phone","customer_email","scope","notes","whatsapp_reply_url"]'::jsonb,
        true
      ),
      (
        'service_quotation_admin_alert',
        'Service Quotation Request Alert (Admin)',
        'transactional',
        'New Service / Quotation Request [{{request_code}}] — {{scope}}',
        'A new technical service quotation request was submitted via Contact Desk.',
        '<h2>New Service / Quotation Request</h2><p><strong>Ref:</strong> {{request_code}}</p><p><strong>Client:</strong> {{customer_name}} ({{customer_phone}})</p><p><strong>Division:</strong> {{scope}}</p><p><strong>Location:</strong> {{location}}</p><p><strong>Details:</strong> {{notes}}</p><p><a href="{{whatsapp_reply_url}}">Reply to Client on WhatsApp</a></p>',
        '["request_code","customer_name","customer_phone","customer_email","scope","location","notes","whatsapp_reply_url"]'::jsonb,
        true
      ),
      (
        'client_request_receipt',
        'Client Intake & Quotation Confirmation',
        'transactional',
        'DE LAW Engineering Received Your Request [{{request_code}}]',
        'Thank you for contacting DE LAW Electrical & Rewinding Engineering Services.',
        '<h2>Request Received — {{request_code}}</h2><p>Hello {{customer_name}},</p><p>We have logged your request for <strong>{{scope}}</strong>. Our engineering desk will review your details and reply via WhatsApp (+234 816 740 4788) or phone.</p><p><strong>Details Submitted:</strong> {{notes}}</p>',
        '["request_code","customer_name","scope","location","notes","whatsapp_url"]'::jsonb,
        true
      )
    on conflict (template_key) do nothing;
  end if;
exception when others then
  null;
end $$;
