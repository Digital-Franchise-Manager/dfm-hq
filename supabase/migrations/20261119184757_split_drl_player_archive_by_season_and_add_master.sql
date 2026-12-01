begin;

alter table dfm_private.drl_nrl_players
  rename to drl_nrl_players_legacy_archive;

create table dfm_private.drl_nrl_player_master (
  drl_player_id bigint generated always as identity primary key,
  first_name text not null,
  last_name text not null,
  identity_status text not null default 'unverified'
    check (identity_status in ('unverified','verified','merged')),
  source_season smallint not null,
  source_player_id bigint not null,
  created_at timestamptz not null default now(),
  constraint drl_nrl_player_master_source_unique
    unique (source_season, source_player_id)
);

create index drl_nrl_player_master_name_idx
  on dfm_private.drl_nrl_player_master (lower(last_name), lower(first_name));

insert into dfm_private.drl_nrl_player_master
  (first_name, last_name, source_season, source_player_id)
select first_name, last_name, season, player_id
from dfm_private.drl_nrl_players_legacy_archive
order by season, player_id;

do $$
declare
  yr integer;
  tbl text;
  id_col text;
begin
  foreach yr in array array[2020,2021,2022,2023,2024,2026]
  loop
    tbl := 'drl_nrl_players_' || yr::text;
    id_col := 'drl_player_' || yr::text || '_id';

    execute format(
      'create table dfm_private.%I (like dfm_private.drl_nrl_players_legacy_archive including defaults)',
      tbl
    );

    execute format('alter table dfm_private.%I drop column season', tbl);
    execute format('alter table dfm_private.%I rename column player_id to %I', tbl, id_col);
    execute format(
      'alter table dfm_private.%I add column drl_player_id bigint',
      tbl
    );

    execute format(
      'insert into dfm_private.%I (%I, first_name, last_name, squad_id, cost, status, stats, positions, original_positions, original_squad_id, transfer_round, start_cost, is_bye, locked, source_record, imported_at, drl_player_id)
       select s.player_id, s.first_name, s.last_name, s.squad_id, s.cost, s.status, s.stats, s.positions, s.original_positions, s.original_squad_id, s.transfer_round, s.start_cost, s.is_bye, s.locked, s.source_record, s.imported_at, m.drl_player_id
       from dfm_private.drl_nrl_players_legacy_archive s
       join dfm_private.drl_nrl_player_master m
         on m.source_season = s.season and m.source_player_id = s.player_id
       where s.season = %L',
      tbl, id_col, yr
    );

    execute format('alter table dfm_private.%I alter column drl_player_id set not null', tbl);
    execute format('alter table dfm_private.%I add constraint %I primary key (%I)',
      tbl, tbl || '_pkey', id_col);
    execute format('alter table dfm_private.%I add constraint %I foreign key (drl_player_id) references dfm_private.drl_nrl_player_master(drl_player_id) on update cascade on delete restrict',
      tbl, tbl || '_master_fkey');
    execute format('create index %I on dfm_private.%I (lower(last_name), lower(first_name))',
      tbl || '_name_idx', tbl);
    execute format('create index %I on dfm_private.%I (squad_id)',
      tbl || '_squad_idx', tbl);

    execute format('alter table dfm_private.%I enable row level security', tbl);
    execute format('revoke all on dfm_private.%I from public, anon, authenticated', tbl);
    execute format('grant select, insert, update, delete on dfm_private.%I to service_role', tbl);
  end loop;
end $$;

alter table dfm_private.drl_nrl_player_master enable row level security;
revoke all on dfm_private.drl_nrl_player_master from public, anon, authenticated;
grant select, insert, update, delete on dfm_private.drl_nrl_player_master to service_role;
grant usage, select on sequence dfm_private.drl_nrl_player_master_drl_player_id_seq to service_role;

revoke all on dfm_private.drl_nrl_players_legacy_archive from public, anon, authenticated;
grant select on dfm_private.drl_nrl_players_legacy_archive to service_role;

commit;
