-- NIYYA.ai V2 — 0032: allow compressed JPEG character avatars.
-- The application accepts JPEG data URLs up to 280,000 characters.
-- The original varchar(500) column silently prevented those uploads from being saved.
ALTER TABLE public.characters
  ALTER COLUMN avatar_url TYPE TEXT;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0032', 'Expand character avatar storage for compressed JPEG data URLs')
ON CONFLICT (version) DO NOTHING;
