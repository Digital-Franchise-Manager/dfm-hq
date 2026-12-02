-- Disposable database integration test; all rows are rolled back.
BEGIN;

INSERT INTO auth.users(id) VALUES
 ('00000000-0000-4000-8000-000000000101'),
 ('00000000-0000-4000-8000-000000000102')
ON CONFLICT DO NOTHING;

INSERT INTO dfm_private.drl_classic_leagues
 (id,name,visibility,commissioner_user_id,invite_code_hash)
VALUES
 ('10000000-0000-4000-8000-000000000101','Classic League A','public',
  '00000000-0000-4000-8000-000000000101',NULL);

INSERT INTO dfm_private.drl_classic_league_memberships
 (league_id,user_id,member_role,membership_status)
VALUES
 ('10000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000101','commissioner','active');

INSERT INTO dfm_private.drl_draft_leagues
 (id,name,visibility,commissioner_user_id,invite_code_hash)
VALUES
 ('20000000-0000-4000-8000-000000000102','Draft League B','public',
  '00000000-0000-4000-8000-000000000102',NULL);

INSERT INTO dfm_private.drl_draft_league_memberships
 (league_id,user_id,member_role,membership_status)
VALUES
 ('20000000-0000-4000-8000-000000000102',
  '00000000-0000-4000-8000-000000000102','commissioner','active');

INSERT INTO dfm_private.drl_classic_news_articles
 (league_id,article_id,round_number,category,title,summary,content,published)
VALUES
 ('10000000-0000-4000-8000-000000000101','classic-only-article',1,'preview',
  'Classic private preview','Classic summary','Classic article body',true);

INSERT INTO dfm_private.drl_draft_news_articles
 (league_id,article_id,round_number,category,title,summary,content,published)
VALUES
 ('20000000-0000-4000-8000-000000000102','draft-only-article',1,'preview',
  'Draft private preview','Draft summary','Draft article body',true);

SET LOCAL ROLE service_role;

DO $mode_isolation$
DECLARE
  classic_count integer;
  draft_count integer;
  classic_news integer;
  draft_news integer;
BEGIN
  SELECT count(*) INTO classic_count
    FROM public.dfm_drl_classic_list_member_leagues('00000000-0000-4000-8000-000000000101');
  SELECT count(*) INTO draft_count
    FROM public.dfm_drl_draft_list_member_leagues('00000000-0000-4000-8000-000000000101');
  IF classic_count <> 1 OR draft_count <> 0 THEN
    RAISE EXCEPTION 'Classic membership crossed into Draft or was not returned';
  END IF;

  SELECT count(*) INTO draft_count
    FROM public.dfm_drl_draft_list_member_leagues('00000000-0000-4000-8000-000000000102');
  SELECT count(*) INTO classic_count
    FROM public.dfm_drl_classic_list_member_leagues('00000000-0000-4000-8000-000000000102');
  IF draft_count <> 1 OR classic_count <> 0 THEN
    RAISE EXCEPTION 'Draft membership crossed into Classic or was not returned';
  END IF;

  SELECT count(*) INTO classic_news
    FROM public.dfm_drl_classic_list_news(
      '00000000-0000-4000-8000-000000000101',
      '10000000-0000-4000-8000-000000000101',25
    );
  SELECT count(*) INTO draft_news
    FROM public.dfm_drl_draft_list_news(
      '00000000-0000-4000-8000-000000000102',
      '20000000-0000-4000-8000-000000000102',25
    );
  IF classic_news <> 1 OR draft_news <> 1 THEN
    RAISE EXCEPTION 'Mode-specific newsroom feed was not returned';
  END IF;

  BEGIN
    PERFORM * FROM public.dfm_drl_classic_list_news(
      '00000000-0000-4000-8000-000000000102',
      '10000000-0000-4000-8000-000000000101',25
    );
    RAISE EXCEPTION 'Non-member unexpectedly read Classic newsroom';
  EXCEPTION WHEN SQLSTATE '42501' THEN NULL;
  END;

  BEGIN
    PERFORM * FROM public.dfm_drl_draft_list_news(
      '00000000-0000-4000-8000-000000000101',
      '20000000-0000-4000-8000-000000000102',25
    );
    RAISE EXCEPTION 'Non-member unexpectedly read Draft newsroom';
  EXCEPTION WHEN SQLSTATE '42501' THEN NULL;
  END;
END;
$mode_isolation$;

RESET ROLE;
ROLLBACK;

SELECT 'drl_league_membership_integration: PASS' AS result;
