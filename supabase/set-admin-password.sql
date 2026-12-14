-- DE LAW Electrical & Rewinding Engineering Services — Ensure Both Admin Roles & Passwords
-- Run this in the Supabase SQL Editor.
-- IMPORTANT: Replace 'REPLACE_WITH_STRONG_PASSWORD' before running, and NEVER commit real passwords to git.

alter table if exists public.profiles
  add column if not exists admin_role text check (admin_role in ('developer', 'shop_owner'));

-- 1. Confirm email (and optionally update password only when placeholder is replaced) for existing authorized admins
update auth.users
set
  encrypted_password = case
    when 'REPLACE_WITH_STRONG_PASSWORD' <> 'REPLACE_WITH_STRONG_PASSWORD'
      then extensions.crypt('REPLACE_WITH_STRONG_PASSWORD', extensions.gen_salt('bf'))
    else encrypted_password
  end,
  email_confirmed_at = coalesce(email_confirmed_at, now()),
  updated_at = now()
where lower(email) in (
  'delawjoseph0@gmail.com',
  'oladelejude@yahoo.com'
);

-- 2. Ensure authorized admin accounts have 'admin' role + exact admin_role in public.profiles
insert into public.profiles (id, email, full_name, role, admin_role)
select
  u.id,
  u.email,
  coalesce(
    u.raw_user_meta_data->>'full_name',
    case when lower(u.email) = 'oladelejude@yahoo.com' then 'Jude IntelliSoft Developer Admin' else 'DE LAW Engineering Shop Owner' end
  ),
  'admin',
  case when lower(u.email) = 'oladelejude@yahoo.com' then 'developer' else 'shop_owner' end
from auth.users u
where lower(u.email) in (
  'delawjoseph0@gmail.com',
  'oladelejude@yahoo.com'
)
on conflict (id) do update
set
  role = 'admin',
  admin_role = excluded.admin_role,
  updated_at = now();
