create table if not exists dfm_private.drl_nrl_players (
  season smallint not null,
  player_id bigint not null,
  first_name text not null,
  last_name text not null,
  squad_id bigint,
  cost integer,
  status text,
  stats jsonb not null default '{}'::jsonb,
  positions smallint[] not null default '{}',
  original_positions smallint[] not null default '{}',
  original_squad_id bigint,
  transfer_round integer,
  start_cost integer,
  is_bye smallint,
  locked smallint,
  source_record jsonb not null,
  imported_at timestamptz not null default now(),
  constraint drl_nrl_players_pkey primary key (season, player_id)
);
create index if not exists drl_nrl_players_season_squad_idx
  on dfm_private.drl_nrl_players (season, squad_id);
create index if not exists drl_nrl_players_season_name_idx
  on dfm_private.drl_nrl_players (season, lower(last_name), lower(first_name));
alter table dfm_private.drl_nrl_players enable row level security;
revoke all on table dfm_private.drl_nrl_players from public, anon, authenticated;
grant usage on schema dfm_private to service_role;
grant select, insert, update, delete on table dfm_private.drl_nrl_players to service_role;
