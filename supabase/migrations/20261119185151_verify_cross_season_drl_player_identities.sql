begin;

create table dfm_private.drl_nrl_player_source_map (
  season smallint not null,
  season_player_id bigint not null,
  drl_player_id bigint not null
    references dfm_private.drl_nrl_player_master(drl_player_id)
    on update cascade on delete restrict,
  identity_status text not null default 'unverified'
    check (identity_status in ('unverified','verified')),
  match_method text not null default 'unresolved',
  created_at timestamptz not null default now(),
  primary key (season, season_player_id)
);

with source_rows as (
  select 2020::smallint as season, drl_player_2020_id as season_player_id,
         drl_player_id as existing_master_id, first_name, last_name
  from dfm_private.drl_nrl_players_2020
  union all
  select 2021, drl_player_2021_id, drl_player_id, first_name, last_name
  from dfm_private.drl_nrl_players_2021
  union all
  select 2022, drl_player_2022_id, drl_player_id, first_name, last_name
  from dfm_private.drl_nrl_players_2022
  union all
  select 2023, drl_player_2023_id, drl_player_id, first_name, last_name
  from dfm_private.drl_nrl_players_2023
  union all
  select 2024, drl_player_2024_id, drl_player_id, first_name, last_name
  from dfm_private.drl_nrl_players_2024
  union all
  select 2026, drl_player_2026_id, drl_player_id, first_name, last_name
  from dfm_private.drl_nrl_players_2026
),
normalised as (
  select *,
    regexp_replace(lower(trim(first_name)), '[^[:alnum:]]', '', 'g') as fn_key,
    regexp_replace(lower(trim(last_name)), '[^[:alnum:]]', '', 'g') as ln_key
  from source_rows
),
confirmed_groups as (
  select season_player_id, fn_key, ln_key,
         min(existing_master_id) as canonical_master_id,
         count(distinct season) as season_count
  from normalised
  group by season_player_id, fn_key, ln_key
  having count(distinct season) >= 2
),
mapped as (
  select n.season, n.season_player_id,
         coalesce(g.canonical_master_id, n.existing_master_id) as canonical_master_id,
         (g.canonical_master_id is not null) as verified
  from normalised n
  left join confirmed_groups g
    on g.season_player_id = n.season_player_id
   and g.fn_key = n.fn_key
   and g.ln_key = n.ln_key
)
insert into dfm_private.drl_nrl_player_source_map
  (season, season_player_id, drl_player_id, identity_status, match_method)
select season, season_player_id, canonical_master_id,
       case when verified then 'verified' else 'unverified' end,
       case when verified then 'stable_source_id_and_normalised_full_name'
            else 'unresolved_or_conflicting_source_identity' end
from mapped;

update dfm_private.drl_nrl_players_2020 p
set drl_player_id = m.drl_player_id
from dfm_private.drl_nrl_player_source_map m
where m.season = 2020 and m.season_player_id = p.drl_player_2020_id;

update dfm_private.drl_nrl_players_2021 p
set drl_player_id = m.drl_player_id
from dfm_private.drl_nrl_player_source_map m
where m.season = 2021 and m.season_player_id = p.drl_player_2021_id;

update dfm_private.drl_nrl_players_2022 p
set drl_player_id = m.drl_player_id
from dfm_private.drl_nrl_player_source_map m
where m.season = 2022 and m.season_player_id = p.drl_player_2022_id;

update dfm_private.drl_nrl_players_2023 p
set drl_player_id = m.drl_player_id
from dfm_private.drl_nrl_player_source_map m
where m.season = 2023 and m.season_player_id = p.drl_player_2023_id;

update dfm_private.drl_nrl_players_2024 p
set drl_player_id = m.drl_player_id
from dfm_private.drl_nrl_player_source_map m
where m.season = 2024 and m.season_player_id = p.drl_player_2024_id;

update dfm_private.drl_nrl_players_2026 p
set drl_player_id = m.drl_player_id
from dfm_private.drl_nrl_player_source_map m
where m.season = 2026 and m.season_player_id = p.drl_player_2026_id;

update dfm_private.drl_nrl_player_master master
set identity_status = 'verified'
where exists (
  select 1 from dfm_private.drl_nrl_player_source_map sm
  where sm.drl_player_id = master.drl_player_id
    and sm.identity_status = 'verified'
);

delete from dfm_private.drl_nrl_player_master master
where not exists (
  select 1 from dfm_private.drl_nrl_player_source_map sm
  where sm.drl_player_id = master.drl_player_id
);

alter table dfm_private.drl_nrl_player_source_map enable row level security;
revoke all on dfm_private.drl_nrl_player_source_map from public, anon, authenticated;
grant select, insert, update, delete on dfm_private.drl_nrl_player_source_map to service_role;

commit;
