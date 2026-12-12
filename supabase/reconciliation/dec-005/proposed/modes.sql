-- B05-B06: independent gameplay foundations, no enabled mutation API.
BEGIN;
CREATE TABLE dfm_private.drl_classic_rule_versions (
 version text PRIMARY KEY,salary_cap bigint NOT NULL CHECK(salary_cap>0),squad_size integer NOT NULL CHECK(squad_size>0),
 scoring_definition jsonb NOT NULL CHECK(jsonb_typeof(scoring_definition)='object')
);
CREATE TABLE dfm_private.drl_classic_price_versions (
 drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master ON DELETE RESTRICT,
 season smallint NOT NULL,round_number integer NOT NULL CHECK(round_number>0),version integer NOT NULL CHECK(version>0),
 price bigint NOT NULL CHECK(price>=0),rule_version text NOT NULL REFERENCES dfm_private.drl_classic_rule_versions ON DELETE RESTRICT,
 import_id uuid NOT NULL REFERENCES dfm_private.nrl_import_runs ON DELETE RESTRICT,
 PRIMARY KEY(drl_player_id,season,round_number,version),UNIQUE(drl_player_id,season,round_number,version,rule_version)
);
CREATE TABLE dfm_private.drl_classic_rosters (
 league_id uuid NOT NULL REFERENCES dfm_private.drl_classic_leagues ON DELETE RESTRICT,
 franchise_id uuid NOT NULL REFERENCES public.franchises ON DELETE RESTRICT,season smallint NOT NULL,round_number integer NOT NULL CHECK(round_number>0),
 rule_version text NOT NULL REFERENCES dfm_private.drl_classic_rule_versions ON DELETE RESTRICT,lock_at timestamptz NOT NULL,
 PRIMARY KEY(league_id,franchise_id,season,round_number),UNIQUE(league_id,franchise_id,season,round_number,rule_version)
);
CREATE TABLE dfm_private.drl_classic_roster_slots (
 league_id uuid NOT NULL,franchise_id uuid NOT NULL,season smallint NOT NULL,round_number integer NOT NULL,
 slot integer NOT NULL CHECK(slot>0),drl_player_id bigint NOT NULL,price_version integer NOT NULL,rule_version text NOT NULL,
 PRIMARY KEY(league_id,franchise_id,season,round_number,slot),UNIQUE(league_id,franchise_id,season,round_number,drl_player_id),
 FOREIGN KEY(league_id,franchise_id,season,round_number,rule_version) REFERENCES dfm_private.drl_classic_rosters(league_id,franchise_id,season,round_number,rule_version) ON DELETE RESTRICT,
 FOREIGN KEY(drl_player_id,season,round_number,price_version,rule_version) REFERENCES dfm_private.drl_classic_price_versions(drl_player_id,season,round_number,version,rule_version) ON DELETE RESTRICT
);
CREATE TABLE dfm_private.drl_classic_base_scores (
 fixture_id uuid NOT NULL,drl_player_id bigint NOT NULL,stat_revision integer NOT NULL,rule_version text NOT NULL REFERENCES dfm_private.drl_classic_rule_versions ON DELETE RESTRICT,
 base_score integer NOT NULL,verified boolean NOT NULL DEFAULT true CHECK(verified),PRIMARY KEY(fixture_id,drl_player_id,stat_revision,rule_version),
 FOREIGN KEY(fixture_id,drl_player_id,stat_revision,verified) REFERENCES dfm_private.nrl_stat_revisions(fixture_id,drl_player_id,revision,verified) ON DELETE RESTRICT
);
CREATE TABLE dfm_private.drl_classic_captain_adjustments (
 league_id uuid NOT NULL,franchise_id uuid NOT NULL,season smallint NOT NULL,round_number integer NOT NULL,
 drl_player_id bigint NOT NULL,multiplier numeric(5,2) NOT NULL CHECK(multiplier>0),
 PRIMARY KEY(league_id,franchise_id,season,round_number),
 FOREIGN KEY(league_id,franchise_id,season,round_number,drl_player_id) REFERENCES dfm_private.drl_classic_roster_slots(league_id,franchise_id,season,round_number,drl_player_id) ON DELETE RESTRICT
);
CREATE TABLE dfm_private.drl_draft_player_ownership (
 league_id uuid NOT NULL REFERENCES dfm_private.drl_draft_leagues ON DELETE RESTRICT,
 drl_player_id bigint NOT NULL REFERENCES dfm_private.drl_nrl_player_master ON DELETE RESTRICT,
 franchise_id uuid NOT NULL REFERENCES public.franchises ON DELETE RESTRICT,
 acquired_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(league_id,drl_player_id)
);
CREATE TRIGGER classic_rules_immutable BEFORE UPDATE OR DELETE ON dfm_private.drl_classic_rule_versions FOR EACH ROW EXECUTE FUNCTION dfm_private.reject_history_change();
CREATE TRIGGER classic_prices_immutable BEFORE UPDATE OR DELETE ON dfm_private.drl_classic_price_versions FOR EACH ROW EXECUTE FUNCTION dfm_private.reject_history_change();
CREATE TRIGGER classic_scores_immutable BEFORE UPDATE OR DELETE ON dfm_private.drl_classic_base_scores FOR EACH ROW EXECUTE FUNCTION dfm_private.reject_history_change();
COMMIT;
