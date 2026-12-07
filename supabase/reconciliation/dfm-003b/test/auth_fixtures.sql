-- Disposable candidate only. Managed Auth objects are synthetic substitutes.
ALTER TABLE auth.users ADD COLUMN email_confirmed_at timestamptz, ADD COLUMN is_anonymous boolean DEFAULT false;
CREATE TABLE auth.sessions(id uuid PRIMARY KEY,user_id uuid REFERENCES auth.users(id),not_after timestamptz);
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
INSERT INTO auth.users(id,email_confirmed_at,is_anonymous) VALUES
 ('00000000-0000-4000-8000-000000000301',now(),false),
 ('00000000-0000-4000-8000-000000000302',now(),false),
 ('00000000-0000-4000-8000-000000000303',null,false),
 ('00000000-0000-4000-8000-000000000304',now(),true);
INSERT INTO auth.sessions VALUES
 ('00000000-0000-4000-8000-000000000311','00000000-0000-4000-8000-000000000301',null),
 ('00000000-0000-4000-8000-000000000312','00000000-0000-4000-8000-000000000302',null),
 ('00000000-0000-4000-8000-000000000313','00000000-0000-4000-8000-000000000303',null),
 ('00000000-0000-4000-8000-000000000314','00000000-0000-4000-8000-000000000304',null),
 ('00000000-0000-4000-8000-000000000315','00000000-0000-4000-8000-000000000301',now()-interval '1 hour');
