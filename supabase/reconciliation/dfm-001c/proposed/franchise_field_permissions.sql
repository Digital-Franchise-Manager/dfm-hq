-- PROPOSAL ONLY: run against disposable fixtures, never against JARVIS without approval.
-- Preserve owner RLS and branding projection. Server-managed fields rely on defaults
-- at creation and are not writable by browser roles. Franchise deletion is a
-- separate audited lifecycle operation, not a browser gameplay action.
BEGIN;
REVOKE ALL PRIVILEGES ON TABLE public.franchises FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id,user_id,primary_name,secondary_name,abbreviated_name,
  primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,
  primary_logo_url,wordmark_logo_url,simplified_logo_url,regeneration_count,is_locked,created_at)
  ON TABLE public.franchises FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.franchises TO authenticated;
GRANT INSERT (user_id,primary_name,secondary_name,abbreviated_name,
  primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,
  primary_logo_url,wordmark_logo_url,simplified_logo_url)
  ON TABLE public.franchises TO authenticated;
GRANT UPDATE (primary_name,secondary_name,abbreviated_name,
  primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,
  primary_logo_url,wordmark_logo_url,simplified_logo_url)
  ON TABLE public.franchises TO authenticated;
COMMIT;
