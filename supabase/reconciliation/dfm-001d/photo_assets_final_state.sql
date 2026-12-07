-- CI ONLY: catalog-derived final-state reconstruction, not historical DDL or a migration.
-- No production rows, account data or credentials. The existing live rights columns are nullable.
CREATE TABLE dfm_private.drl_nrl_player_photo_assets (
  "photo_asset_id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "drl_player_id" bigint NOT NULL,
  "photo_type" text NOT NULL,
  "bucket_id" text DEFAULT 'drl-player-media'::text NOT NULL,
  "object_path" text NOT NULL,
  "source_url" text NOT NULL,
  "rights_status" text,
  "rights_evidence_url" text,
  "identity_verified" boolean NOT NULL,
  "identity_verified_at" timestamp with time zone DEFAULT now() NOT NULL,
  "mime_type" text NOT NULL,
  "file_size_bytes" bigint NOT NULL,
  "image_width" integer,
  "image_height" integer,
  "checksum_sha256" text NOT NULL,
  "is_primary" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "drl_nrl_player_photo_assets_bucket_id_check" CHECK ((bucket_id = 'drl-player-media'::text)),
  CONSTRAINT "drl_nrl_player_photo_assets_checksum_sha256_check" CHECK ((checksum_sha256 ~ '^[0-9a-f]{64}$'::text)),
  CONSTRAINT "drl_nrl_player_photo_assets_drl_player_id_fkey" FOREIGN KEY (drl_player_id) REFERENCES dfm_private.drl_nrl_player_master(drl_player_id) ON DELETE RESTRICT,
  CONSTRAINT "drl_nrl_player_photo_assets_file_size_bytes_check" CHECK (((file_size_bytes > 0) AND (file_size_bytes <= 10485760))),
  CONSTRAINT "drl_nrl_player_photo_assets_identity_verified_check" CHECK ((identity_verified = true)),
  CONSTRAINT "drl_nrl_player_photo_assets_image_height_check" CHECK (((image_height IS NULL) OR (image_height > 0))),
  CONSTRAINT "drl_nrl_player_photo_assets_image_width_check" CHECK (((image_width IS NULL) OR (image_width > 0))),
  CONSTRAINT "drl_nrl_player_photo_assets_mime_type_check" CHECK ((mime_type = ANY (ARRAY['image/jpeg'::text, 'image/png'::text, 'image/webp'::text]))),
  CONSTRAINT "drl_nrl_player_photo_assets_object_path_check" CHECK ((object_path ~~ 'players/%'::text)),
  CONSTRAINT "drl_nrl_player_photo_assets_object_path_key" UNIQUE (object_path),
  CONSTRAINT "drl_nrl_player_photo_assets_photo_type_check" CHECK ((photo_type = ANY (ARRAY['profile'::text, 'action'::text, 'card'::text]))),
  CONSTRAINT "drl_nrl_player_photo_assets_pkey" PRIMARY KEY (photo_asset_id),
  CONSTRAINT "drl_nrl_player_photo_assets_source_url_check" CHECK ((source_url ~ '^https://'::text))
);
CREATE UNIQUE INDEX drl_nrl_player_photo_assets_one_primary_profile ON dfm_private.drl_nrl_player_photo_assets USING btree (drl_player_id) WHERE ((photo_type = 'profile'::text) AND (is_primary = true));
CREATE INDEX drl_nrl_player_photo_assets_player_idx ON dfm_private.drl_nrl_player_photo_assets USING btree (drl_player_id);
CREATE INDEX drl_nrl_player_photo_assets_type_idx ON dfm_private.drl_nrl_player_photo_assets USING btree (photo_type);
ALTER TABLE dfm_private.drl_nrl_player_photo_assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dfm_private.drl_nrl_player_photo_assets FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON dfm_private.drl_nrl_player_photo_assets TO service_role;
-- Observed invoker RPC definition, retained for the quarantine regression test.
CREATE OR REPLACE FUNCTION public.drl_register_player_photo_asset(p_asset jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_photo_type text;
  v_photo_asset_id uuid;
  v_is_primary boolean := false;
begin
  v_photo_type := p_asset->>'photo_type';

  if v_photo_type not in ('profile', 'action', 'card') then
    raise exception 'Unsupported photo type';
  end if;

  if v_photo_type = 'profile' then
    v_is_primary := not exists (
      select 1
      from dfm_private.drl_nrl_player_photo_assets a
      where a.drl_player_id = (p_asset->>'drl_player_id')::bigint
        and a.photo_type = 'profile'
        and a.is_primary = true
    );
  end if;

  insert into dfm_private.drl_nrl_player_photo_assets (
    drl_player_id, photo_type, bucket_id, object_path,
    source_url, rights_status, rights_evidence_url,
    identity_verified, mime_type, file_size_bytes,
    image_width, image_height, checksum_sha256, is_primary
  )
  values (
    (p_asset->>'drl_player_id')::bigint,
    v_photo_type,
    'drl-player-media',
    p_asset->>'object_path',
    p_asset->>'source_url',
    p_asset->>'rights_status',
    p_asset->>'rights_evidence_url',
    true,
    p_asset->>'mime_type',
    (p_asset->>'file_size_bytes')::bigint,
    nullif(p_asset->>'image_width', '')::integer,
    nullif(p_asset->>'image_height', '')::integer,
    p_asset->>'checksum_sha256',
    v_is_primary
  )
  on conflict (object_path) do update set
    source_url = excluded.source_url,
    rights_status = excluded.rights_status,
    rights_evidence_url = excluded.rights_evidence_url,
    mime_type = excluded.mime_type,
    file_size_bytes = excluded.file_size_bytes,
    image_width = excluded.image_width,
    image_height = excluded.image_height,
    checksum_sha256 = excluded.checksum_sha256,
    updated_at = now()
  returning photo_asset_id into v_photo_asset_id;

  return v_photo_asset_id;
end;
$function$;
REVOKE ALL ON FUNCTION public.drl_register_player_photo_asset(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.drl_register_player_photo_asset(jsonb) TO service_role;
