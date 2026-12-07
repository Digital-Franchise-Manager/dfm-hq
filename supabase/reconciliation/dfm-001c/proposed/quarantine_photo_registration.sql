-- PROPOSAL ONLY: quarantine the existing invoker registration RPC until
-- a narrow server-side workflow can validate independent licensing and identity
-- evidence. Do not widen dfm_private USAGE and do not remove existing media.
BEGIN;
REVOKE ALL ON FUNCTION public.drl_register_player_photo_asset(jsonb)
  FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
