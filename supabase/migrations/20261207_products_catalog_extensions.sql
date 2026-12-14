-- DE LAW Electrical & Rewinding Engineering Services — Service & Equipment Catalog Extensions for Bulk Import & Anti-Duplication
-- Adds SKU, subcategory, image hash, attribution, and merchandising flags to public.products.

alter table public.products
  add column if not exists sku text unique,
  add column if not exists subcategory text,
  add column if not exists image_hash text,
  add column if not exists image_source_url text,
  add column if not exists image_attribution text,
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_new_arrival boolean not null default false,
  add column if not exists is_best_seller boolean not null default false,
  add column if not exists tags jsonb not null default '[]'::jsonb;

create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_subcategory on public.products (subcategory);
create index if not exists idx_products_image_hash on public.products (image_hash);

-- Audit log of bulk product import runs
create table if not exists public.product_import_runs (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  total_processed integer not null default 0,
  imported_count integer not null default 0,
  skipped_duplicates integer not null default 0,
  missing_images integer not null default 0,
  category_breakdown jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.product_import_runs enable row level security;

drop policy if exists "Admins manage product import runs" on public.product_import_runs;
create policy "Admins manage product import runs" on public.product_import_runs
  for all using (public.is_admin()) with check (public.is_admin());
