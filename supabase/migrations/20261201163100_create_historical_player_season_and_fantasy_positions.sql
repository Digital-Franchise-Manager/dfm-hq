create table if not exists dfm_private.drl_nrl_player_seasons (
  drl_player_season_id bigint generated always as identity primary key,
  drl_player_id bigint not null references dfm_private.drl_nrl_player_master(drl_player_id),
  season smallint not null,
  source_player_id bigint not null,
  player_name_source text not null,
  age smallint,
  teams_raw text,
  positions_raw text,
  position_appearances jsonb not null default '{}'::jsonb,
  appearances_start integer,
  appearances_interchange integer,
  appearances_total integer,
  wins integer,
  losses integer,
  draws integer,
  win_percentage_raw text,
  tries integer,
  goals_raw text,
  goal_percentage_raw text,
  field_goals integer,
  points integer,
  source_url text not null,
  source_profile_url text,
  source_record jsonb not null default '{}'::jsonb,
  identity_status text not null default 'unverified'
    check (identity_status in ('unverified','age_club_position_matched','review_required','incomplete')),
  fantasy_primary_position text,
  fantasy_secondary_positions text[] not null default '{}',
  dpp_assessed boolean not null default false,
  dpp_threshold numeric(5,2) not null default 20.00,
  imported_at timestamptz not null default now(),
  unique (season, source_player_id)
);

create table if not exists dfm_private.drl_nrl_player_positions (
  drl_player_position_id bigint generated always as identity primary key,
  drl_player_id bigint not null references dfm_private.drl_nrl_player_master(drl_player_id),
  season smallint not null,
  source_position_code text not null,
  source_position_name text,
  appearances integer,
  fantasy_position text not null
    check (fantasy_position in ('HOK','MID','EDG','HLF','CTR','WFB')),
  is_primary boolean not null default false,
  qualifies_dpp boolean not null default false,
  source_player_id bigint not null,
  unique (season, source_player_id, source_position_code)
);

alter table dfm_private.drl_nrl_player_seasons enable row level security;
alter table dfm_private.drl_nrl_player_positions enable row level security;
