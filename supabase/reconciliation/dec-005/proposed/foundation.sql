-- B01-B04: candidate only; invoke via guarded bootstrap.sql.
BEGIN;
CREATE SCHEMA dfm_private AUTHORIZATION postgres;
CREATE SCHEMA drl_archive AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA dfm_private,drl_archive FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE public.franchises (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE RESTRICT,
 primary_name text NOT NULL CHECK(length(btrim(primary_name)) BETWEEN 1 AND 60),
 secondary_name text NOT NULL CHECK(length(btrim(secondary_name)) BETWEEN 1 AND 60),
 abbreviated_name varchar(4) NOT NULL CHECK(length(abbreviated_name) BETWEEN 1 AND 4),
 primary_colour varchar(7) NOT NULL CHECK(primary_colour ~ '^#[0-9A-Fa-f]{6}$'),
 secondary_colour varchar(7) NOT NULL CHECK(secondary_colour ~ '^#[0-9A-Fa-f]{6}$'),
 tertiary_colour varchar(7) CHECK(tertiary_colour ~ '^#[0-9A-Fa-f]{6}$'),
 accent_colour varchar(7) CHECK(accent_colour ~ '^#[0-9A-Fa-f]{6}$'),
 wizard_config jsonb NOT NULL CHECK(jsonb_typeof(wizard_config)='object'),
 primary_logo_url text NOT NULL, wordmark_logo_url text NOT NULL, simplified_logo_url text NOT NULL,
 regeneration_count integer NOT NULL DEFAULT 0 CHECK(regeneration_count>=0),
 is_locked boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.franchises ENABLE ROW LEVEL SECURITY;
CREATE POLICY franchise_owner_read ON public.franchises FOR SELECT TO authenticated USING ((SELECT auth.uid())=user_id);
CREATE TABLE public.franchise_public_profiles (
 franchise_id uuid PRIMARY KEY REFERENCES public.franchises(id) ON DELETE RESTRICT,
 primary_name text NOT NULL, secondary_name text NOT NULL, abbreviated_name varchar(4) NOT NULL,
 primary_colour varchar(7) NOT NULL, secondary_colour varchar(7) NOT NULL, tertiary_colour varchar(7),accent_colour varchar(7),
 primary_logo_url text NOT NULL,wordmark_logo_url text NOT NULL,simplified_logo_url text NOT NULL
);
ALTER TABLE public.franchise_public_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY branding_read ON public.franchise_public_profiles FOR SELECT TO authenticated USING (true);
CREATE FUNCTION dfm_private.sync_franchise_public_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 INSERT INTO public.franchise_public_profiles VALUES (NEW.id,NEW.primary_name,NEW.secondary_name,NEW.abbreviated_name,NEW.primary_colour,NEW.secondary_colour,NEW.tertiary_colour,NEW.accent_colour,NEW.primary_logo_url,NEW.wordmark_logo_url,NEW.simplified_logo_url)
 ON CONFLICT(franchise_id) DO UPDATE SET primary_name=EXCLUDED.primary_name,secondary_name=EXCLUDED.secondary_name,abbreviated_name=EXCLUDED.abbreviated_name,primary_colour=EXCLUDED.primary_colour,secondary_colour=EXCLUDED.secondary_colour,tertiary_colour=EXCLUDED.tertiary_colour,accent_colour=EXCLUDED.accent_colour,primary_logo_url=EXCLUDED.primary_logo_url,wordmark_logo_url=EXCLUDED.wordmark_logo_url,simplified_logo_url=EXCLUDED.simplified_logo_url;
 RETURN NEW;
END $$;
CREATE TRIGGER sync_franchise_public_profile AFTER INSERT OR UPDATE ON public.franchises FOR EACH ROW EXECUTE FUNCTION dfm_private.sync_franchise_public_profile();

-- Virtual units only. No opening balance seeded and no external mutation grants.
CREATE TABLE dfm_private.wallets (
 franchise_id uuid NOT NULL REFERENCES public.franchises(id) ON DELETE RESTRICT,
 currency text NOT NULL CHECK(length(btrim(currency))>0),
 balance bigint NOT NULL DEFAULT 0 CHECK(balance>=0),PRIMARY KEY(franchise_id,currency)
);
CREATE TABLE dfm_private.wallet_movements (
 franchise_id uuid NOT NULL,currency text NOT NULL,idempotency_key text NOT NULL CHECK(length(btrim(idempotency_key)) BETWEEN 1 AND 128),
 request_hash text NOT NULL CHECK(request_hash ~ '^[0-9a-f]{64}$'),delta bigint NOT NULL CHECK(delta<>0),
 balance_after bigint NOT NULL CHECK(balance_after>=0),created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(franchise_id,currency,idempotency_key), FOREIGN KEY(franchise_id,currency) REFERENCES dfm_private.wallets(franchise_id,currency) ON DELETE RESTRICT
);
CREATE FUNCTION dfm_private.reject_history_change() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN RAISE EXCEPTION 'Append-only history' USING ERRCODE='55000'; END $$;
CREATE TRIGGER wallet_history_immutable BEFORE UPDATE OR DELETE ON dfm_private.wallet_movements FOR EACH ROW EXECUTE FUNCTION dfm_private.reject_history_change();
CREATE FUNCTION dfm_private.apply_wallet_movement(p_franchise uuid,p_currency text,p_key text,p_hash text,p_delta bigint) RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE bal bigint; previous dfm_private.wallet_movements%ROWTYPE;
BEGIN
 IF p_key IS NULL OR length(btrim(p_key)) NOT BETWEEN 1 AND 128 OR p_hash IS NULL OR p_hash !~ '^[0-9a-f]{64}$' OR p_delta IS NULL OR p_delta=0 THEN RAISE EXCEPTION 'Invalid movement' USING ERRCODE='22023'; END IF;
 SELECT balance INTO STRICT bal FROM dfm_private.wallets WHERE franchise_id=p_franchise AND currency=p_currency FOR UPDATE;
 SELECT * INTO previous FROM dfm_private.wallet_movements WHERE franchise_id=p_franchise AND currency=p_currency AND idempotency_key=p_key;
 IF FOUND THEN
  IF previous.request_hash<>p_hash OR previous.delta<>p_delta THEN RAISE EXCEPTION 'Idempotency conflict' USING ERRCODE='22023'; END IF;
  RETURN previous.balance_after;
 END IF;
 IF bal+p_delta<0 THEN RAISE EXCEPTION 'Insufficient virtual balance' USING ERRCODE='23514'; END IF;
 bal:=bal+p_delta;
 UPDATE dfm_private.wallets SET balance=bal WHERE franchise_id=p_franchise AND currency=p_currency;
 INSERT INTO dfm_private.wallet_movements(franchise_id,currency,idempotency_key,request_hash,delta,balance_after) VALUES(p_franchise,p_currency,p_key,p_hash,p_delta,bal);
 RETURN bal;
END $$;
CREATE TABLE dfm_private.stadium_layouts (
 layout_code text NOT NULL,version integer NOT NULL CHECK(version>0),region_code text NOT NULL,
 PRIMARY KEY(layout_code,version)
);
CREATE TABLE dfm_private.stadium_layout_slots (
 layout_code text NOT NULL,version integer NOT NULL,slot_code text NOT NULL,facility_type text NOT NULL,
 x integer NOT NULL CHECK(x>=0),y integer NOT NULL CHECK(y>=0),
 PRIMARY KEY(layout_code,version,slot_code),UNIQUE(layout_code,version,x,y),UNIQUE(layout_code,version,slot_code,facility_type),
 FOREIGN KEY(layout_code,version) REFERENCES dfm_private.stadium_layouts ON DELETE RESTRICT
);
CREATE TABLE dfm_private.stadiums (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),franchise_id uuid NOT NULL UNIQUE REFERENCES public.franchises(id) ON DELETE RESTRICT,
 layout_code text NOT NULL,version integer NOT NULL,capacity integer NOT NULL CHECK(capacity>=0),
 UNIQUE(id,layout_code,version),FOREIGN KEY(layout_code,version) REFERENCES dfm_private.stadium_layouts ON DELETE RESTRICT
);
CREATE TABLE dfm_private.stadium_facilities (
 stadium_id uuid NOT NULL,layout_code text NOT NULL,version integer NOT NULL,slot_code text NOT NULL,facility_type text NOT NULL,
 upgrade_level integer NOT NULL CHECK(upgrade_level>=0),maintenance_due_at timestamptz,
 PRIMARY KEY(stadium_id,slot_code),
 FOREIGN KEY(stadium_id,layout_code,version) REFERENCES dfm_private.stadiums(id,layout_code,version) ON DELETE RESTRICT,
 FOREIGN KEY(layout_code,version,slot_code,facility_type) REFERENCES dfm_private.stadium_layout_slots(layout_code,version,slot_code,facility_type) ON DELETE RESTRICT
);
CREATE TABLE dfm_private.stadium_construction_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),stadium_id uuid NOT NULL,slot_code text NOT NULL,
 idempotency_key text NOT NULL, cost bigint NOT NULL CHECK(cost>=0), starts_at timestamptz NOT NULL, completes_at timestamptz NOT NULL CHECK(completes_at>=starts_at),
 state text NOT NULL CHECK(state IN ('planned','building','complete','cancelled')),
 UNIQUE(stadium_id,idempotency_key), FOREIGN KEY(stadium_id,slot_code) REFERENCES dfm_private.stadium_facilities ON DELETE RESTRICT
);
CREATE UNIQUE INDEX one_active_construction ON dfm_private.stadium_construction_jobs(stadium_id,slot_code) WHERE state IN ('planned','building');

-- Source metadata must be approved before imports; no seed data.
CREATE TABLE dfm_private.nrl_import_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),provider text NOT NULL CHECK(length(btrim(provider))>0),
 source_url text NOT NULL CHECK(source_url LIKE 'https://%'),rights_evidence text NOT NULL CHECK(length(btrim(rights_evidence))>0),
 checksum_sha256 text NOT NULL CHECK(checksum_sha256 ~ '^[0-9a-f]{64}$'),observed_at timestamptz NOT NULL,
 UNIQUE(provider,checksum_sha256),UNIQUE(id,provider)
);
CREATE TABLE dfm_private.drl_nrl_player_master (
 drl_player_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,first_name text NOT NULL,last_name text NOT NULL,
 identity_status text NOT NULL DEFAULT 'unverified' CHECK(identity_status IN ('unverified','verified','merged')),
 source_season smallint NOT NULL,source_player_id bigint NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
 import_id uuid NOT NULL REFERENCES dfm_private.nrl_import_runs ON DELETE RESTRICT,UNIQUE(source_season,source_player_id)
);
CREATE TABLE dfm_private.drl_nrl_player_source_map (
 season smallint NOT NULL,season_player_id bigint NOT NULL,drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master ON DELETE RESTRICT,
 provider text NOT NULL,import_id uuid NOT NULL,identity_status text NOT NULL DEFAULT 'unverified' CHECK(identity_status IN ('unverified','verified')),
 match_method text NOT NULL DEFAULT 'unresolved',created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(provider,season,season_player_id),FOREIGN KEY(import_id,provider) REFERENCES dfm_private.nrl_import_runs(id,provider) ON DELETE RESTRICT
);
CREATE INDEX player_source_master_idx ON dfm_private.drl_nrl_player_source_map(drl_player_id);
CREATE TABLE dfm_private.drl_nrl_player_seasons (
 drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master ON DELETE RESTRICT,season smallint NOT NULL,
 import_id uuid NOT NULL REFERENCES dfm_private.nrl_import_runs ON DELETE RESTRICT,PRIMARY KEY(drl_player_id,season)
);
CREATE TABLE dfm_private.drl_nrl_player_positions (
 drl_player_id bigint NOT NULL,season smallint NOT NULL,fantasy_position text NOT NULL CHECK(fantasy_position IN ('HOK','MID','EDG','HLF','CTR','WFB')),
 rule_version text NOT NULL,import_id uuid NOT NULL REFERENCES dfm_private.nrl_import_runs ON DELETE RESTRICT,
 PRIMARY KEY(drl_player_id,season,fantasy_position,rule_version),FOREIGN KEY(drl_player_id,season) REFERENCES dfm_private.drl_nrl_player_seasons ON DELETE RESTRICT
);
CREATE TABLE dfm_private.nrl_fixtures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),provider text NOT NULL,external_id text NOT NULL,season smallint NOT NULL,round_number integer NOT NULL CHECK(round_number>0),
 kickoff_at timestamptz NOT NULL,import_id uuid NOT NULL,UNIQUE(provider,external_id),
 FOREIGN KEY(import_id,provider) REFERENCES dfm_private.nrl_import_runs(id,provider) ON DELETE RESTRICT
);
CREATE TABLE dfm_private.nrl_stat_revisions (
 fixture_id uuid NOT NULL REFERENCES dfm_private.nrl_fixtures ON DELETE RESTRICT,drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master ON DELETE RESTRICT,
 revision integer NOT NULL CHECK(revision>0),stats jsonb NOT NULL CHECK(jsonb_typeof(stats)='object'),verified boolean NOT NULL DEFAULT false,
 import_id uuid NOT NULL REFERENCES dfm_private.nrl_import_runs ON DELETE RESTRICT,PRIMARY KEY(fixture_id,drl_player_id,revision),UNIQUE(fixture_id,drl_player_id,revision,verified)
);
CREATE TRIGGER stats_history_immutable BEFORE UPDATE OR DELETE ON dfm_private.nrl_stat_revisions FOR EACH ROW EXECUTE FUNCTION dfm_private.reject_history_change();
CREATE TABLE dfm_private.drl_nrl_player_photo_assets (
 photo_asset_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master ON DELETE RESTRICT,
 photo_type text NOT NULL CHECK(photo_type IN ('profile','action','card')),object_path text NOT NULL UNIQUE CHECK(object_path LIKE 'players/%'),
 source_url text NOT NULL CHECK(source_url LIKE 'https://%'),rights_status text NOT NULL CHECK(rights_status IN ('permission_granted','licensed')),
 rights_evidence_url text NOT NULL CHECK(rights_evidence_url LIKE 'https://%'),identity_verified boolean NOT NULL CHECK(identity_verified),
 checksum_sha256 text NOT NULL CHECK(checksum_sha256 ~ '^[0-9a-f]{64}$')
);
CREATE TABLE drl_archive.season_datasets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),season_key text NOT NULL,category text NOT NULL,
 import_id uuid NOT NULL REFERENCES dfm_private.nrl_import_runs ON DELETE RESTRICT,record_count integer NOT NULL CHECK(record_count>=0),
 UNIQUE(season_key,category,import_id)
);
COMMIT;
