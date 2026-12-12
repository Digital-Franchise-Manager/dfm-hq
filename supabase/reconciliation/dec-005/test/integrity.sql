\set ON_ERROR_STOP on
BEGIN;
DO $$ DECLARE r record; n bigint; BEGIN
 FOR r IN SELECT c.relname FROM pg_class c JOIN pg_namespace s ON s.oid=c.relnamespace WHERE s.nspname='dfm_private' AND c.relkind='r' AND (c.relname LIKE 'drl_nrl_player%' OR c.relname IN ('nrl_import_runs','nrl_fixtures','nrl_stat_revisions')) LOOP
 EXECUTE format('SELECT count(*) FROM dfm_private.%I',r.relname) INTO n;
 IF n<>0 THEN RAISE EXCEPTION 'Unexpected player seed %',r.relname; END IF;
 END LOOP;
END $$;
DO $$ BEGIN IF (SELECT count(*) FROM dfm_private.drl_player_card_role_definitions)<>3 THEN RAISE EXCEPTION 'Role palette missing'; END IF; END $$;
INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-000000000001');
INSERT INTO public.franchises(id,user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url)
VALUES ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000001','Synthetic','One','SO','#123456','#FFFFFF','{}','/test.svg','/test.svg','/test.svg');
INSERT INTO dfm_private.wallets(franchise_id,currency) VALUES('00000000-0000-0000-0000-000000000011','test');
DO $$ DECLARE f uuid:='00000000-0000-0000-0000-000000000011'; BEGIN
 IF dfm_private.apply_wallet_movement(f,'test','credit',repeat('a',64),100)<>100 THEN RAISE EXCEPTION 'Credit failed'; END IF;
 IF dfm_private.apply_wallet_movement(f,'test','debit',repeat('b',64),-40)<>60 THEN RAISE EXCEPTION 'Debit failed'; END IF;
 IF dfm_private.apply_wallet_movement(f,'test','debit',repeat('b',64),-40)<>60 OR (SELECT count(*) FROM dfm_private.wallet_movements)<>2 THEN RAISE EXCEPTION 'Replay duplicated'; END IF;
 BEGIN PERFORM dfm_private.apply_wallet_movement(f,'test','debit',repeat('b',64),-41); RAISE EXCEPTION 'Conflict accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM dfm_private.apply_wallet_movement(f,'test','overdraft',repeat('c',64),-61); RAISE EXCEPTION 'Overdraft accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN DELETE FROM dfm_private.wallet_movements; RAISE EXCEPTION 'History deletion accepted'; EXCEPTION WHEN SQLSTATE '55000' THEN NULL; END;
 IF (SELECT balance FROM dfm_private.wallets WHERE franchise_id=f AND currency='test')<>60 THEN RAISE EXCEPTION 'Balance corrupted'; END IF;
 BEGIN INSERT INTO public.franchises(user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url) VALUES ('00000000-0000-0000-0000-000000000001','Duplicate','One','DO','#123456','#FFFFFF','{}','/test.svg','/test.svg','/test.svg'); RAISE EXCEPTION 'Duplicate owner accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
INSERT INTO dfm_private.stadium_layouts VALUES('fixture',1,'test');
INSERT INTO dfm_private.stadium_layout_slots VALUES('fixture',1,'slot','field',0,0);
INSERT INTO dfm_private.stadiums VALUES('00000000-0000-0000-0000-000000000031','00000000-0000-0000-0000-000000000011','fixture',1,0);
INSERT INTO dfm_private.stadium_facilities VALUES('00000000-0000-0000-0000-000000000031','fixture',1,'slot','field',0,NULL);
DO $$ BEGIN
 BEGIN INSERT INTO dfm_private.stadium_facilities VALUES('00000000-0000-0000-0000-000000000031','fixture',1,'bad','field',0,NULL); RAISE EXCEPTION 'Unapproved slot accepted'; EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN INSERT INTO dfm_private.stadium_facilities VALUES('00000000-0000-0000-0000-000000000031','fixture',1,'slot','field',0,NULL); RAISE EXCEPTION 'Double occupancy'; EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
INSERT INTO dfm_private.nrl_import_runs(id,provider,source_url,rights_evidence,checksum_sha256,observed_at) VALUES('00000000-0000-0000-0000-000000000041','synthetic','https://example.invalid/test','synthetic-only',repeat('d',64),now());
INSERT INTO dfm_private.drl_nrl_player_master(first_name,last_name,source_season,source_player_id,import_id) VALUES('Synthetic','Player',2026,1,'00000000-0000-0000-0000-000000000041');
INSERT INTO dfm_private.drl_draft_leagues(id,name,visibility,commissioner_user_id) VALUES('00000000-0000-0000-0000-000000000051','Synthetic Draft','public','00000000-0000-0000-0000-000000000001');
INSERT INTO dfm_private.drl_draft_player_ownership(league_id,drl_player_id,franchise_id) SELECT '00000000-0000-0000-0000-000000000051',drl_player_id,'00000000-0000-0000-0000-000000000011' FROM dfm_private.drl_nrl_player_master;
DO $$ BEGIN
 BEGIN INSERT INTO dfm_private.drl_draft_player_ownership SELECT * FROM dfm_private.drl_draft_player_ownership; RAISE EXCEPTION 'Duplicate Draft ownership accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
INSERT INTO dfm_private.drl_classic_leagues(id,name,visibility,commissioner_user_id) VALUES('00000000-0000-0000-0000-000000000051','Synthetic Classic','public','00000000-0000-0000-0000-000000000001');
INSERT INTO dfm_private.drl_classic_rule_versions VALUES('test-a',100,1,'{}'),('test-b',100,1,'{}');
INSERT INTO dfm_private.drl_classic_price_versions(drl_player_id,season,round_number,version,price,rule_version,import_id) SELECT drl_player_id,2026,1,1,10,'test-a','00000000-0000-0000-0000-000000000041' FROM dfm_private.drl_nrl_player_master;
INSERT INTO dfm_private.drl_classic_rosters VALUES('00000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000011',2026,1,'test-a',now());
INSERT INTO dfm_private.drl_classic_roster_slots SELECT '00000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000011',2026,1,1,drl_player_id,1,'test-a' FROM dfm_private.drl_nrl_player_master;
INSERT INTO dfm_private.nrl_fixtures VALUES('00000000-0000-0000-0000-000000000061','synthetic','fixture',2026,1,now(),'00000000-0000-0000-0000-000000000041');
INSERT INTO dfm_private.nrl_stat_revisions SELECT '00000000-0000-0000-0000-000000000061',drl_player_id,1,'{}',false,'00000000-0000-0000-0000-000000000041' FROM dfm_private.drl_nrl_player_master;
INSERT INTO dfm_private.nrl_stat_revisions SELECT '00000000-0000-0000-0000-000000000061',drl_player_id,2,'{}',true,'00000000-0000-0000-0000-000000000041' FROM dfm_private.drl_nrl_player_master;
DO $$ BEGIN
 BEGIN INSERT INTO dfm_private.drl_classic_roster_slots SELECT league_id,franchise_id,season,round_number,2,drl_player_id,price_version,rule_version FROM dfm_private.drl_classic_roster_slots; RAISE EXCEPTION 'Duplicate Classic player accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
 BEGIN UPDATE dfm_private.drl_classic_roster_slots SET rule_version='test-b'; RAISE EXCEPTION 'Mismatched rule accepted'; EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN INSERT INTO dfm_private.drl_classic_base_scores(fixture_id,drl_player_id,stat_revision,rule_version,base_score) SELECT fixture_id,drl_player_id,revision,'test-a',5 FROM dfm_private.nrl_stat_revisions WHERE NOT verified; RAISE EXCEPTION 'Unverified scoring input accepted'; EXCEPTION WHEN foreign_key_violation THEN NULL; END;
END $$;
INSERT INTO dfm_private.drl_classic_base_scores(fixture_id,drl_player_id,stat_revision,rule_version,base_score) SELECT fixture_id,drl_player_id,revision,'test-a',5 FROM dfm_private.nrl_stat_revisions WHERE verified;
INSERT INTO dfm_private.drl_classic_captain_adjustments SELECT league_id,franchise_id,season,round_number,drl_player_id,2 FROM dfm_private.drl_classic_roster_slots;
DO $$ BEGIN
 IF (SELECT base_score FROM dfm_private.drl_classic_base_scores)<>5 THEN RAISE EXCEPTION 'Captain adjustment altered base score'; END IF;
 BEGIN UPDATE dfm_private.drl_classic_base_scores SET base_score=10; RAISE EXCEPTION 'Score history rewritten'; EXCEPTION WHEN SQLSTATE '55000' THEN NULL; END;
END $$;
ROLLBACK;
