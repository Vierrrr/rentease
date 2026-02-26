-- RentEase schema for Supabase
-- Run this in Supabase SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text not null,
  role text not null check (role in ('admin', 'tenant')),
  avatar text,
  created_at timestamptz not null default now()
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  location text not null,
  monthly_rent numeric not null check (monthly_rent >= 0),
  status text not null check (status in ('available', 'occupied')),
  tenant_name text,
  image text not null,
  bedrooms int not null check (bedrooms >= 0),
  bathrooms int not null check (bathrooms >= 0),
  sqft int not null check (sqft >= 0),
  inclusions text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  phone text not null,
  unit_id uuid not null references public.units (id) on delete restrict,
  move_in_date date not null,
  avatar text not null,
  user_id uuid unique references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  status text not null check (status in ('pending', 'in_progress', 'resolved')),
  date date not null,
  unit_id uuid not null references public.units (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  priority text not null check (priority in ('low', 'medium', 'high')),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  amount numeric not null check (amount >= 0),
  date date not null,
  status text not null check (status in ('paid', 'pending', 'overdue')),
  month text not null,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.units enable row level security;
alter table public.tenants enable row level security;
alter table public.maintenance_requests enable row level security;
alter table public.payments enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
for insert to authenticated
with check (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists units_read on public.units;
create policy units_read on public.units
for select to authenticated
using (true);

drop policy if exists units_write on public.units;
create policy units_write on public.units
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists tenants_read on public.tenants;
create policy tenants_read on public.tenants
for select to authenticated
using (public.is_admin() or user_id = auth.uid());

drop policy if exists tenants_write on public.tenants;
create policy tenants_write on public.tenants
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists maintenance_read on public.maintenance_requests;
create policy maintenance_read on public.maintenance_requests
for select to authenticated
using (
  public.is_admin()
  or tenant_id in (
    select t.id from public.tenants t where t.user_id = auth.uid()
  )
);

drop policy if exists maintenance_insert on public.maintenance_requests;
create policy maintenance_insert on public.maintenance_requests
for insert to authenticated
with check (
  public.is_admin()
  or tenant_id in (
    select t.id from public.tenants t where t.user_id = auth.uid()
  )
);

drop policy if exists maintenance_update on public.maintenance_requests;
create policy maintenance_update on public.maintenance_requests
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments
for select to authenticated
using (
  public.is_admin()
  or tenant_id in (
    select t.id from public.tenants t where t.user_id = auth.uid()
  )
);

drop policy if exists payments_write on public.payments;
create policy payments_write on public.payments
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'unit-images',
  'unit-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Unit images are publicly readable" on storage.objects;
create policy "Unit images are publicly readable" on storage.objects
for select
to public
using (bucket_id = 'unit-images');

drop policy if exists "Authenticated users can upload unit images" on storage.objects;
create policy "Authenticated users can upload unit images" on storage.objects
for insert
to authenticated
with check (bucket_id = 'unit-images');

drop policy if exists "Authenticated users can update unit images" on storage.objects;
create policy "Authenticated users can update unit images" on storage.objects
for update
to authenticated
using (bucket_id = 'unit-images')
with check (bucket_id = 'unit-images');

drop policy if exists "Authenticated users can delete unit images" on storage.objects;
create policy "Authenticated users can delete unit images" on storage.objects
for delete
to authenticated
using (bucket_id = 'unit-images');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tenant-avatars',
  'tenant-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Tenant avatars are publicly readable" on storage.objects;
create policy "Tenant avatars are publicly readable" on storage.objects
for select
to public
using (bucket_id = 'tenant-avatars');

drop policy if exists "Authenticated users can upload tenant avatars" on storage.objects;
create policy "Authenticated users can upload tenant avatars" on storage.objects
for insert
to authenticated
with check (bucket_id = 'tenant-avatars');

drop policy if exists "Authenticated users can update tenant avatars" on storage.objects;
create policy "Authenticated users can update tenant avatars" on storage.objects
for update
to authenticated
using (bucket_id = 'tenant-avatars')
with check (bucket_id = 'tenant-avatars');

drop policy if exists "Authenticated users can delete tenant avatars" on storage.objects;
create policy "Authenticated users can delete tenant avatars" on storage.objects
for delete
to authenticated
using (bucket_id = 'tenant-avatars');
