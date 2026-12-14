-- DE LAW Electrical & Rewinding Engineering Services — Assign Authorized Administrators
-- Run this in the Supabase SQL Editor AFTER the accounts exist in Authentication -> Users.
-- IMPORTANT: Replace 'REPLACE_WITH_STRONG_PASSWORD' before running, and do not commit real passwords to git.

alter table if exists public.profiles
  add column if not exists admin_role text check (admin_role in ('developer', 'shop_owner'));

with admin_seed (full_name, email, admin_role, plain_password) as (
  values
    ('DE LAW Engineering Shop Owner', 'delawjoseph0@gmail.com', 'shop_owner', 'REPLACE_WITH_STRONG_PASSWORD'),
    ('Jude IntelliSoft Developer Admin', 'Oladelejude@yahoo.com', 'developer', 'REPLACE_WITH_STRONG_PASSWORD')
),
updated_auth as (
  update auth.users u
  set
    encrypted_password = case
      when a.plain_password is not null
        and a.plain_password <> ''
        and a.plain_password <> 'REPLACE_WITH_STRONG_PASSWORD'
      then extensions.crypt(a.plain_password, extensions.gen_salt('bf'))
      else u.encrypted_password
    end,
    raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', a.full_name, 'admin_role', a.admin_role),
    email_confirmed_at = coalesce(u.email_confirmed_at, now()),
    updated_at = now()
  from admin_seed a
  where lower(u.email) = lower(a.email)
  returning u.id, u.email, a.full_name, a.admin_role
)
insert into public.profiles (id, email, full_name, role, admin_role)
select
  ua.id,
  ua.email,
  ua.full_name,
  'admin',
  ua.admin_role
from updated_auth ua
on conflict (id) do update
set
  email = excluded.email,
  full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
  role = 'admin',
  admin_role = excluded.admin_role,
  updated_at = now();
