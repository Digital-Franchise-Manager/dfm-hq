-- Disposable CI candidate only. Synthetic pre-existing account/franchise and
-- master identity, deliberately unlinked from the 2026 publication feed.
INSERT INTO auth.users(id) VALUES ('00000000-0000-4000-8000-000000000900');
INSERT INTO public.franchises(user_id,primary_name,secondary_name,abbreviated_name,
 primary_colour,secondary_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url,
 regeneration_count,is_locked)
 VALUES ('00000000-0000-4000-8000-000000000900','Existing','Synthetic','EXST','#123456','#654321','{}','a','b','c',3,true);
INSERT INTO dfm_private.drl_nrl_player_master
 (drl_player_id,first_name,last_name,identity_status,source_season,source_player_id)
 OVERRIDING SYSTEM VALUE VALUES (900,'Existing','Synthetic','verified',2026,900);
CREATE TEMP TABLE before_release AS
 SELECT 'franchises' AS name,coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.id),'[]'::jsonb) AS records FROM public.franchises f
 UNION ALL SELECT 'profiles',coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.franchise_id),'[]'::jsonb) FROM public.franchise_public_profiles f
 UNION ALL SELECT 'masters',coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.drl_player_id),'[]'::jsonb) FROM dfm_private.drl_nrl_player_master m
 UNION ALL SELECT 'users',coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.id),'[]'::jsonb) FROM auth.users u;
