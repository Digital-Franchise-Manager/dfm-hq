ALTER TABLE dfm_private.drl_nrl_player_photo_assets
  DROP CONSTRAINT drl_nrl_player_photo_assets_rights_status_check,
  DROP CONSTRAINT drl_nrl_player_photo_assets_rights_evidence_url_check;

ALTER TABLE dfm_private.drl_nrl_player_photo_assets
  ALTER COLUMN rights_status DROP NOT NULL,
  ALTER COLUMN rights_evidence_url DROP NOT NULL;
