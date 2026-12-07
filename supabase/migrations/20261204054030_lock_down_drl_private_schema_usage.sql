-- Keep the private DRL persistence schema inaccessible to API roles.
-- SECURITY DEFINER newsroom RPCs execute with their owner privileges and
-- remain callable only by service_role through the public function signatures.
REVOKE ALL ON SCHEMA dfm_private FROM PUBLIC, anon, authenticated, service_role;
