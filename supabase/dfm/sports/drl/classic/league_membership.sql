-- DRL Classic Cup league membership and newsroom read boundary.
-- Draft only: run after core/drl_mode_persistence.sql and its RPC companion
-- on a disposable database. Never apply to hosted JARVIS without approval.

CREATE TABLE dfm_private.drl_classic_leagues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 60),
  visibility text NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('public','private')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','archived','suspended')),
  commissioner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  invite_code_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT drl_classic_private_invite_ck
    CHECK (visibility <> 'private' OR invite_code_hash IS NOT NULL)
);

CREATE TABLE dfm_private.drl_classic_league_memberships (
  league_id uuid NOT NULL REFERENCES dfm_private.drl_classic_leagues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_role text NOT NULL DEFAULT 'member'
    CHECK (member_role IN ('commissioner','member')),
  membership_status text NOT NULL DEFAULT 'active'
    CHECK (membership_status IN ('active','invited','suspended')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (league_id,user_id)
);

CREATE INDEX drl_classic_memberships_user_idx
  ON dfm_private.drl_classic_league_memberships(user_id,membership_status,joined_at DESC);

ALTER TABLE dfm_private.drl_classic_leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE dfm_private.drl_classic_league_memberships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dfm_private.drl_classic_leagues,
  dfm_private.drl_classic_league_memberships
FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.dfm_drl_classic_list_member_leagues(p_user_id uuid)
RETURNS TABLE (
  league_id uuid,
  league_name text,
  visibility text,
  member_role text,
  joined_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT l.id,l.name,l.visibility,m.member_role,m.joined_at
  FROM dfm_private.drl_classic_leagues AS l
  JOIN dfm_private.drl_classic_league_memberships AS m
    ON m.league_id=l.id
  WHERE m.user_id=p_user_id
    AND m.membership_status='active'
    AND l.status='active'
  ORDER BY l.name,l.id;
$function$;

CREATE OR REPLACE FUNCTION public.dfm_drl_classic_list_news(
  p_user_id uuid,p_league_id uuid,p_limit integer DEFAULT 25
)
RETURNS TABLE (
  article_id text,
  league_id text,
  round_number integer,
  category text,
  title text,
  summary text,
  content text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF p_user_id IS NULL OR p_league_id IS NULL
     OR p_limit IS NULL OR p_limit < 1 OR p_limit > 50 THEN
    RAISE EXCEPTION 'Invalid Classic newsroom request' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM dfm_private.drl_classic_league_memberships AS m
    JOIN dfm_private.drl_classic_leagues AS l ON l.id=m.league_id
    WHERE m.user_id=p_user_id AND m.league_id=p_league_id
      AND m.membership_status='active' AND l.status='active'
  ) THEN
    RAISE EXCEPTION 'Active Classic league membership required' USING ERRCODE='42501';
  END IF;
  RETURN QUERY
    SELECT n.article_id,n.league_id,n.round_number,n.category,
           n.title,n.summary,n.content,n.created_at
    FROM dfm_private.drl_classic_news_articles AS n
    WHERE n.league_id=p_league_id::text AND n.published
    ORDER BY n.created_at DESC,n.article_id
    LIMIT p_limit;
END;
$function$;

REVOKE ALL ON FUNCTION public.dfm_drl_classic_list_member_leagues(uuid)
  FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.dfm_drl_classic_list_news(uuid,uuid,integer)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.dfm_drl_classic_list_member_leagues(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.dfm_drl_classic_list_news(uuid,uuid,integer) TO service_role;
