-- PROPOSAL ONLY. Requires verified Package A, approved migration and recovery.
-- Public entry point is deliberately narrow: no owner ID, asset URL or balance input.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
DO $$
BEGIN
 IF has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE')
 OR has_table_privilege('authenticated','public.franchises','DELETE')
 OR NOT has_column_privilege('authenticated','public.franchises','primary_name','INSERT')
 OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.franchises'::regclass)
 THEN RAISE EXCEPTION 'DFM-003B requires reviewed Package A baseline'; END IF;
END $$;
-- Do not allow clients to bypass the validated creation path or mutate a locked identity.
REVOKE INSERT,UPDATE,DELETE ON public.franchises FROM PUBLIC,anon,authenticated;
REVOKE INSERT (id,user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url,regeneration_count,is_locked,created_at),
 UPDATE (id,user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url,regeneration_count,is_locked,created_at)
 ON public.franchises FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.dfm_create_franchise(p_identity jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $fn$
DECLARE
  owner_id uuid := auth.uid();
  session_text text := auth.jwt()->>'session_id';
  session_uuid uuid;
  p text; s text; a text; pc text; sc text; tc text; ac text; region text;
  created_id uuid; existing_id uuid;
  allowed constant text[] := ARRAY['primary_name','secondary_name','primary_colour','secondary_colour','tertiary_colour','accent_colour','region'];
  k text;
BEGIN
 IF owner_id IS NULL OR session_text IS NULL OR session_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
   RAISE EXCEPTION 'Verified account session required' USING ERRCODE='42501';
 END IF;
 session_uuid := session_text::uuid;
 IF NOT EXISTS(SELECT 1 FROM auth.users u JOIN auth.sessions x ON x.user_id=u.id
   WHERE u.id=owner_id AND u.email_confirmed_at IS NOT NULL AND u.is_anonymous IS FALSE
   AND x.id=session_uuid AND (x.not_after IS NULL OR x.not_after>now())) THEN
   RAISE EXCEPTION 'Verified account session required' USING ERRCODE='42501';
 END IF;
 IF p_identity IS NULL OR jsonb_typeof(p_identity)<>'object' OR octet_length(p_identity::text)>2048 THEN
   RAISE EXCEPTION 'Invalid franchise identity' USING ERRCODE='22023';
 END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_identity) AS keys(key) WHERE NOT (key=ANY(allowed))) THEN
   RAISE EXCEPTION 'Unexpected franchise field' USING ERRCODE='22023';
 END IF;
 FOREACH k IN ARRAY ARRAY['primary_name','secondary_name','primary_colour','secondary_colour','region'] LOOP
   IF jsonb_typeof(p_identity->k) IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'Invalid required field' USING ERRCODE='22023'; END IF;
 END LOOP;
 FOREACH k IN ARRAY ARRAY['tertiary_colour','accent_colour'] LOOP
   IF p_identity ? k AND jsonb_typeof(p_identity->k) NOT IN ('string','null') THEN RAISE EXCEPTION 'Invalid optional field' USING ERRCODE='22023'; END IF;
 END LOOP;
 p:=btrim(p_identity->>'primary_name'); s:=btrim(p_identity->>'secondary_name'); a:=left(upper(left(p,1)),1)||left(upper(left(s,1)),1);
 pc:=upper(p_identity->>'primary_colour'); sc:=upper(p_identity->>'secondary_colour');
 tc:=upper(p_identity->>'tertiary_colour'); ac:=upper(p_identity->>'accent_colour'); region:=p_identity->>'region';
 IF char_length(p) NOT BETWEEN 2 AND 40 OR char_length(s) NOT BETWEEN 2 AND 40 OR p ~ '[[:cntrl:]<>]' OR s ~ '[[:cntrl:]<>]'
 OR p !~ '^[[:alpha:]]' OR s !~ '^[[:alpha:]]' OR char_length(a)<>2 OR pc !~ '^#[0-9A-F]{6}$' OR sc !~ '^#[0-9A-F]{6}$' OR pc=sc
 OR (tc IS NOT NULL AND tc !~ '^#[0-9A-F]{6}$') OR (ac IS NOT NULL AND ac !~ '^#[0-9A-F]{6}$')
 OR region NOT IN ('Metro CBD','Inner Urban','Suburban','Coastal','Regional','Rural','Remote') THEN
   RAISE EXCEPTION 'Invalid franchise identity' USING ERRCODE='22023';
 END IF;
 -- Initials are derived here; no caller-supplied abbreviation is accepted.
 -- Unique user_id constraint arbitrates concurrent requests. No upsert/overwrite.
 INSERT INTO public.franchises(user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url)
 VALUES(owner_id,p,s,a,pc,sc,tc,ac,jsonb_build_object('identity_version',1,'logo_type','Unselected','badge_enabled',true,'badge_shape','Shield','region',region,'logo_status','placeholder'),
 '/assets/dfm/franchise-placeholder.svg','/assets/dfm/franchise-placeholder.svg','/assets/dfm/franchise-placeholder.svg')
 ON CONFLICT(user_id) DO NOTHING RETURNING id INTO created_id;
 IF created_id IS NOT NULL THEN RETURN jsonb_build_object('franchise_id',created_id,'created',true); END IF;
 SELECT f.id INTO existing_id FROM public.franchises f WHERE f.user_id=owner_id;
 IF existing_id IS NULL THEN RAISE EXCEPTION 'Creation result unavailable; retry' USING ERRCODE='40001'; END IF;
 RETURN jsonb_build_object('franchise_id',existing_id,'created',false);
END
$fn$;
-- Definer needed because direct table writes are revoked. No dynamic SQL, no
-- caller-controlled owner or identifiers; explicit session and identity checks.
REVOKE ALL ON FUNCTION public.dfm_create_franchise(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.dfm_create_franchise(jsonb) TO authenticated;
DO $$
DECLARE c text;
BEGIN
 FOREACH c IN ARRAY ARRAY['id','user_id','primary_name','secondary_name','abbreviated_name','primary_colour','secondary_colour','tertiary_colour','accent_colour','wizard_config','primary_logo_url','wordmark_logo_url','simplified_logo_url','regeneration_count','is_locked','created_at'] LOOP
   IF has_column_privilege('authenticated','public.franchises',c,'INSERT') OR has_column_privilege('authenticated','public.franchises',c,'UPDATE') THEN RAISE EXCEPTION 'Unexpected direct franchise write grant'; END IF;
 END LOOP;
 IF has_function_privilege('anon','public.dfm_create_franchise(jsonb)','EXECUTE') OR has_function_privilege('service_role','public.dfm_create_franchise(jsonb)','EXECUTE') OR NOT has_function_privilege('authenticated','public.dfm_create_franchise(jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Unexpected RPC grant'; END IF;
END $$;
COMMIT;
