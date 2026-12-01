begin;

create temporary table tmp_drl_ambiguous_identity_rows on commit drop as
select 2020::smallint as season, drl_player_2020_id as season_player_id, first_name, last_name
from dfm_private.drl_nrl_players_2020
union all select 2021, drl_player_2021_id, first_name, last_name from dfm_private.drl_nrl_players_2021
union all select 2022, drl_player_2022_id, first_name, last_name from dfm_private.drl_nrl_players_2022
union all select 2023, drl_player_2023_id, first_name, last_name from dfm_private.drl_nrl_players_2023
union all select 2024, drl_player_2024_id, first_name, last_name from dfm_private.drl_nrl_players_2024
union all select 2026, drl_player_2026_id, first_name, last_name from dfm_private.drl_nrl_players_2026;

create temporary table tmp_drl_conflicting_ids on commit drop as
select season_player_id
from (
  select season_player_id,
         regexp_replace(lower(trim(first_name)), '[^[:alnum:]]', '', 'g') || '|' ||
         regexp_replace(lower(trim(last_name)), '[^[:alnum:]]', '', 'g') as name_key
  from tmp_drl_ambiguous_identity_rows
) x
group by season_player_id
having count(distinct name_key) > 1;

create temporary table tmp_drl_new_master_ids (
  season smallint not null,
  season_player_id bigint not null,
  new_drl_player_id bigint not null,
  primary key (season, season_player_id)
) on commit drop;

alter table dfm_private.drl_nrl_player_master
  drop constraint drl_nrl_player_master_source_unique;

with inserted as (
  insert into dfm_private.drl_nrl_player_master
    (first_name, last_name, identity_status, source_season, source_player_id)
  select a.first_name, a.last_name, 'unverified', a.season, a.season_player_id
  from tmp_drl_ambiguous_identity_rows a
  join tmp_drl_conflicting_ids c using (season_player_id)
  returning drl_player_id, source_season, source_player_id
)
insert into tmp_drl_new_master_ids (season, season_player_id, new_drl_player_id)
select source_season, source_player_id, drl_player_id
from inserted;

update dfm_private.drl_nrl_player_source_map sm
set drl_player_id = n.new_drl_player_id,
    identity_status = 'unverified',
    match_method = 'conflicting_source_name_variants_requires_manual_review'
from tmp_drl_new_master_ids n
where sm.season = n.season
  and sm.season_player_id = n.season_player_id;

update dfm_private.drl_nrl_players_2020 p
set drl_player_id = sm.drl_player_id
from dfm_private.drl_nrl_player_source_map sm
where sm.season = 2020 and sm.season_player_id = p.drl_player_2020_id;

update dfm_private.drl_nrl_players_2021 p
set drl_player_id = sm.drl_player_id
from dfm_private.drl_nrl_player_source_map sm
where sm.season = 2021 and sm.season_player_id = p.drl_player_2021_id;

update dfm_private.drl_nrl_players_2022 p
set drl_player_id = sm.drl_player_id
from dfm_private.drl_nrl_player_source_map sm
where sm.season = 2022 and sm.season_player_id = p.drl_player_2022_id;

update dfm_private.drl_nrl_players_2023 p
set drl_player_id = sm.drl_player_id
from dfm_private.drl_nrl_player_source_map sm
where sm.season = 2023 and sm.season_player_id = p.drl_player_2023_id;

update dfm_private.drl_nrl_players_2024 p
set drl_player_id = sm.drl_player_id
from dfm_private.drl_nrl_player_source_map sm
where sm.season = 2024 and sm.season_player_id = p.drl_player_2024_id;

update dfm_private.drl_nrl_players_2026 p
set drl_player_id = sm.drl_player_id
from dfm_private.drl_nrl_player_source_map sm
where sm.season = 2026 and sm.season_player_id = p.drl_player_2026_id;

delete from dfm_private.drl_nrl_player_master master
where not exists (
  select 1 from dfm_private.drl_nrl_player_source_map sm
  where sm.drl_player_id = master.drl_player_id
);

alter table dfm_private.drl_nrl_player_master
  add constraint drl_nrl_player_master_source_unique
  unique (source_season, source_player_id);

commit;
