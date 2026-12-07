create table if not exists public.franchises (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references auth.users(id) on delete cascade not null unique,
    primary_name text not null,
    secondary_name text not null,
    abbreviated_name varchar(4) not null,
    primary_colour varchar(7) not null,
    secondary_colour varchar(7) not null,
    tertiary_colour varchar(7),
    accent_colour varchar(7),
    wizard_config jsonb not null,
    primary_logo_url text not null,
    wordmark_logo_url text not null,
    simplified_logo_url text not null,
    regeneration_count int default 0 not null,
    is_locked boolean default true not null,
    created_at timestamptz default timezone('utc'::text, now()) not null
);

alter table public.franchises enable row level security;

drop policy if exists "Owners have full control over their franchise data" on public.franchises;
create policy "Owners have full control over their franchise data"
    on public.franchises
    for all
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

-- Explicit table privileges: no anonymous access; authenticated operations remain subject to RLS.
revoke all on table public.franchises from anon;
grant select, insert, update, delete on table public.franchises to authenticated;

-- This view deliberately uses the view owner's privileges (PostgreSQL's default
-- security-definer view behavior) so opponents can read only the projected branding
-- columns despite the base table's owner-only RLS. The projection excludes private fields.
create or replace view public.franchise_public_profiles
with (security_barrier = true)
as
select
    id as franchise_id,
    primary_name,
    secondary_name,
    abbreviated_name,
    primary_colour,
    secondary_colour,
    tertiary_colour,
    accent_colour,
    primary_logo_url,
    wordmark_logo_url,
    simplified_logo_url
from public.franchises;

revoke all on table public.franchise_public_profiles from public, anon;
grant select on table public.franchise_public_profiles to authenticated;
