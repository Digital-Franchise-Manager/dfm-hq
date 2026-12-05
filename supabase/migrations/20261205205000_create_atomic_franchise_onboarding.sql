BEGIN;

CREATE TABLE dfm_private.franchise_starter_venues (
  franchise_id uuid PRIMARY KEY REFERENCES public.franchises(id) ON DELETE CASCADE,
  tier text NOT NULL DEFAULT 'community-ground' CHECK (tier = 'community-ground'),
  grid_width smallint NOT NULL DEFAULT 24 CHECK (grid_width > 0),
  grid_height smallint NOT NULL DEFAULT 16 CHECK (grid_height > 0)
);

CREATE TABLE dfm_private.franchise_wallets (
  franchise_id uuid PRIMARY KEY REFERENCES public.franchises(id) ON DELETE CASCADE,
  unit text NOT NULL DEFAULT 'DFM_CREDIT' CHECK (unit = 'DFM_CREDIT')
);

CREATE TABLE dfm_private.franchise_wallet_ledger (
  entry_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  franchise_id uuid NOT NULL REFERENCES dfm_private.franchise_wallets(franchise_id) ON DELETE CASCADE,
  operation_key text NOT NULL,
  amount integer NOT NULL CHECK (amount <> 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (franchise_id, operation_key)
);

CREATE TABLE dfm_private.franchise_starter_progression (
  franchise_id uuid PRIMARY KEY REFERENCES public.franchises(id) ON DELETE CASCADE,
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  onboarding_key uuid NOT NULL,
  onboarding_identity jsonb NOT NULL
);

ALTER TABLE dfm_private.franchise_starter_venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE dfm_private.franchise_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE dfm_private.franchise_wallet_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE dfm_private.franchise_starter_progression ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE dfm_private.franchise_starter_venues, dfm_private.franchise_wallets,
  dfm_private.franchise_wallet_ledger, dfm_private.franchise_starter_progression
FROM PUBLIC, anon, authenticated, service_role;

-- New authenticated ownership must be created atomically. Existing owner read/update
-- and administrator/Auth account cleanup are not changed. Audit older writers before applying.
REVOKE INSERT, DELETE ON TABLE public.franchises FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.dfm_get_starter_franchise(p_franchise_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_owner uuid := auth.uid();
  v_franchise_id uuid;
  v_result jsonb;
BEGIN
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT f.id INTO v_franchise_id FROM public.franchises AS f
    WHERE f.user_id = v_owner AND (p_franchise_id IS NULL OR f.id = p_franchise_id);
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT jsonb_build_object(
    'id', f.id, 'primary_name', f.primary_name, 'secondary_name', f.secondary_name,
    'abbreviated_name', f.abbreviated_name, 'primary_colour', f.primary_colour,
    'secondary_colour', f.secondary_colour, 'region', p.onboarding_identity->>'region',
    'mascot', p.onboarding_identity->>'mascot', 'logo', p.onboarding_identity->>'logo',
    'venue', jsonb_build_object('tier', v.tier, 'grid_width', v.grid_width, 'grid_height', v.grid_height),
    'wallet', jsonb_build_object('unit', w.unit, 'balance', (
      SELECT COALESCE(sum(e.amount), 0) FROM dfm_private.franchise_wallet_ledger e
      WHERE e.franchise_id = w.franchise_id
    )),
    'progression', jsonb_build_object('level', p.level, 'xp', p.xp)
  ) INTO v_result
  FROM public.franchises f
  JOIN dfm_private.franchise_starter_progression p ON p.franchise_id = f.id
  JOIN dfm_private.franchise_starter_venues v ON v.franchise_id = f.id
  JOIN dfm_private.franchise_wallets w ON w.franchise_id = f.id
  WHERE f.id = v_franchise_id AND f.user_id = v_owner;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This account has an existing franchise without starter state' USING ERRCODE = 'DF409';
  END IF;
  RETURN v_result;
END;
$$;

CREATE FUNCTION public.dfm_create_starter_franchise(
  p_onboarding_key uuid, p_primary_name text, p_secondary_name text,
  p_abbreviated_name text, p_primary_colour text, p_secondary_colour text,
  p_region text, p_mascot text, p_logo text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_owner uuid := auth.uid();
  v_franchise_id uuid;
  v_identity jsonb;
  v_logo_path text;
  v_opening_credits constant integer := 1000;
BEGIN
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_onboarding_key IS NULL OR
     p_primary_name IS NULL OR char_length(p_primary_name) NOT BETWEEN 2 AND 40 OR p_primary_name <> btrim(p_primary_name) OR
     p_secondary_name IS NULL OR char_length(p_secondary_name) NOT BETWEEN 2 AND 32 OR p_secondary_name <> btrim(p_secondary_name) OR
     p_primary_name ~ '[[:cntrl:]]' OR p_secondary_name ~ '[[:cntrl:]]' OR
     p_abbreviated_name IS NULL OR p_abbreviated_name !~ '^[A-Z0-9]{2,4}$' OR
     p_primary_colour IS NULL OR p_primary_colour !~ '^#[0-9a-f]{6}$' OR
     p_secondary_colour IS NULL OR p_secondary_colour !~ '^#[0-9a-f]{6}$' OR p_primary_colour = p_secondary_colour OR
     p_region IS NULL OR p_region NOT IN ('NSW','VIC','QLD','SA','WA','TAS','ACT','NT','NZ','OTHER') OR
     p_mascot IS NULL OR p_mascot NOT IN ('falcon','dingo','orca') OR
     p_logo IS NULL OR p_logo NOT IN ('shield','roundel')
  THEN
    RAISE EXCEPTION 'Invalid starter identity' USING ERRCODE = '22023';
  END IF;

  v_identity := jsonb_build_object(
    'primary_name', p_primary_name, 'secondary_name', p_secondary_name, 'abbreviated_name', p_abbreviated_name,
    'primary_colour', p_primary_colour, 'secondary_colour', p_secondary_colour, 'region', p_region,
    'mascot', p_mascot, 'logo', p_logo
  );
  v_logo_path := '/assets/dfm-starter-' || p_logo || '.svg';

  -- Serialize setup for this owner. The unique user_id also protects the legacy table.
  PERFORM pg_advisory_xact_lock(hashtextextended('dfm:starter:' || v_owner::text, 0));
  SELECT f.id INTO v_franchise_id FROM public.franchises f WHERE f.user_id = v_owner;
  IF FOUND THEN
    IF EXISTS (
      SELECT 1 FROM dfm_private.franchise_starter_progression p
      WHERE p.franchise_id = v_franchise_id AND p.onboarding_key = p_onboarding_key
        AND p.onboarding_identity = v_identity
    ) THEN
      RETURN public.dfm_get_starter_franchise(v_franchise_id);
    END IF;
    RAISE EXCEPTION 'This account already has a franchise' USING ERRCODE = 'DF409';
  END IF;

  INSERT INTO public.franchises (
    user_id, primary_name, secondary_name, abbreviated_name, primary_colour, secondary_colour,
    wizard_config, primary_logo_url, wordmark_logo_url, simplified_logo_url
  ) VALUES (
    v_owner, p_primary_name, p_secondary_name, p_abbreviated_name, p_primary_colour, p_secondary_colour,
    v_identity, v_logo_path, v_logo_path, v_logo_path
  ) RETURNING id INTO v_franchise_id;
  INSERT INTO dfm_private.franchise_starter_venues(franchise_id) VALUES (v_franchise_id);
  INSERT INTO dfm_private.franchise_wallets(franchise_id) VALUES (v_franchise_id);
  INSERT INTO dfm_private.franchise_wallet_ledger(franchise_id, operation_key, amount)
    VALUES (v_franchise_id, 'starter-opening', v_opening_credits);
  INSERT INTO dfm_private.franchise_starter_progression(franchise_id, onboarding_key, onboarding_identity)
    VALUES (v_franchise_id, p_onboarding_key, v_identity);

  RETURN public.dfm_get_starter_franchise(v_franchise_id);
END;
$$;

REVOKE ALL ON FUNCTION public.dfm_get_starter_franchise(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.dfm_create_starter_franchise(uuid,text,text,text,text,text,text,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.dfm_get_starter_franchise(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.dfm_create_starter_franchise(uuid,text,text,text,text,text,text,text,text)
  TO authenticated;

COMMIT;
