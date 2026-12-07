-- Disposable PostgreSQL only; never run against hosted JARVIS.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
CREATE SCHEMA dfm_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA dfm_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE dfm_private.drl_nrl_player_master (
  drl_player_id bigint PRIMARY KEY, first_name text NOT NULL,last_name text NOT NULL,identity_status text NOT NULL
);
CREATE TABLE dfm_private.drl_nrl_players_2026 (
  drl_player_2026_id bigint PRIMARY KEY,drl_player_id bigint REFERENCES dfm_private.drl_nrl_player_master
);
CREATE TABLE dfm_private.drl_nrl_player_source_map (
  season smallint NOT NULL, season_player_id bigint NOT NULL,
  drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master,
  identity_status text NOT NULL, PRIMARY KEY (season,season_player_id)
);
CREATE FUNCTION public.drl_register_player_photo_asset(p_asset jsonb)
RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
REVOKE ALL ON FUNCTION public.drl_register_player_photo_asset(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.drl_register_player_photo_asset(jsonb) TO service_role;
