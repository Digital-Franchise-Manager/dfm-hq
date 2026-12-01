create table if not exists dfm_private.drl_nrl_players_1998 (
  drl_player_1998_id bigint generated always as identity primary key,
  drl_player_id bigint not null references dfm_private.drl_nrl_player_master(drl_player_id),
  source_player_id bigint not null,
  player_name_source text not null,
  age smallint,
  teams jsonb not null default '[]'::jsonb,
  positions jsonb not null default '[]'::jsonb,
  appearances_start integer,
  appearances_interchange integer,
  appearances_total integer,
  wins integer,
  losses integer,
  draws integer,
  win_percentage numeric(6,2),
  tries integer,
  goals integer,
  goal_percentage numeric(6,2),
  field_goals integer,
  points integer,
  source_url text not null default 'https://www.rugbyleagueproject.org/seasons/nrl-1998/players.html',
  source_record jsonb not null default '{}'::jsonb,
  data_quality_status text not null default 'unverified'
    check (data_quality_status in ('unverified','partially_verified','verified','incomplete')),
  imported_at timestamptz not null default now(),
  unique (source_player_id),
  unique (drl_player_id)
);
alter table dfm_private.drl_nrl_players_1998 enable row level security;
comment on table dfm_private.drl_nrl_players_1998 is 'Private archive of 1998 NRL Premiership first-grade player season statistics sourced from Rugby League Project.';
