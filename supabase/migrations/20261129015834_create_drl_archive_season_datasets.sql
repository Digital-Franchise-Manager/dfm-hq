create schema if not exists drl_archive;
create table if not exists drl_archive.season_datasets (
 id uuid primary key default gen_random_uuid(),
 season_key text not null,
 season_name text not null,
 competition_name text not null,
 category text not null check (category in ('fixture_results','ladder','teams','trade_history','round_lineups')),
 source_files text[] not null,
 record_count integer not null check (record_count >= 0),
 data jsonb not null,
 imported_at timestamptz not null default now(),
 unique (season_key, category)
);
alter table drl_archive.season_datasets enable row level security;
revoke all on schema drl_archive from PUBLIC, anon, authenticated;
revoke all on table drl_archive.season_datasets from PUBLIC, anon, authenticated;
comment on schema drl_archive is 'Private archive for DFM season datasets.';
comment on table drl_archive.season_datasets is 'Private JSONB archive grouped by season and dataset category.';
