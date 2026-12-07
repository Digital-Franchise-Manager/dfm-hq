-- PROPOSAL ONLY. No automatic deployment. Publication rights and authenticated
-- server integration must be approved before creating this RPC on hosted JARVIS.
-- Match the legacy response contract, but expose no inferred stats, prices, club
-- names, career totals, imagery or achievements. A verified master identity must
-- have exactly one linked 2026 archive row and a consistent verified seasonal
-- source-map record; ambiguous, missing or unverified associations are excluded.
BEGIN;
CREATE FUNCTION public.drl_nrl_player_profiles_read(p_season smallint)
RETURNS TABLE (
  drl_player_id bigint, first_name text, last_name text,
  appearances smallint, tries smallint, try_assists smallint, points smallint,
  tackles smallint, tackle_efficiency numeric, metres_gained integer,
  line_breaks smallint, errors smallint, penalties_conceded smallint,
  storage_object_path text, photo_alt text, current_club_name text,
  current_squad_id bigint, career_appearances integer, achievement_cards jsonb
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $function$
  SELECT m.drl_player_id,m.first_name,m.last_name,
    NULL::smallint,NULL::smallint,NULL::smallint,NULL::smallint,
    NULL::smallint,NULL::numeric,NULL::integer,NULL::smallint,NULL::smallint,NULL::smallint,
    NULL::text,NULL::text,NULL::text,NULL::bigint,NULL::integer,'[]'::jsonb
  FROM dfm_private.drl_nrl_player_master m
  JOIN (
    SELECT a.drl_player_id
    FROM dfm_private.drl_nrl_players_2026 a
    WHERE a.drl_player_id IS NOT NULL
    GROUP BY a.drl_player_id HAVING count(*) = 1
  ) linked ON linked.drl_player_id=m.drl_player_id
  JOIN dfm_private.drl_nrl_players_2026 a ON a.drl_player_id=m.drl_player_id
  JOIN dfm_private.drl_nrl_player_source_map sm
    ON sm.season=2026 AND sm.season_player_id=a.drl_player_2026_id
    AND sm.drl_player_id=m.drl_player_id AND sm.identity_status='verified'
  WHERE p_season=2026 AND m.identity_status='verified'
  ORDER BY m.last_name,m.first_name,m.drl_player_id;
$function$;
REVOKE ALL ON FUNCTION public.drl_nrl_player_profiles_read(smallint)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.drl_nrl_player_profiles_read(smallint) TO service_role;
COMMIT;
