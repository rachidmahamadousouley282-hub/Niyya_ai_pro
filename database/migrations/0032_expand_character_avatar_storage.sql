-- NIYYA.ai V2 — 0032: allow compressed JPEG character avatars.
-- The application accepts JPEG data URLs up to 280,000 characters.
-- The original varchar(500) column prevented uploads from being saved.
-- Recreate the update trigger because PostgreSQL tracks its column dependency.
DROP TRIGGER IF EXISTS trg_characters_republish_guard ON public.characters;

ALTER TABLE public.characters
  ALTER COLUMN avatar_url TYPE TEXT;

CREATE TRIGGER trg_characters_republish_guard
BEFORE UPDATE OF name, tagline, personality_prompt, scenario, avatar_url
ON public.characters
FOR EACH ROW
EXECUTE FUNCTION public.characters_republish_guard();

INSERT INTO public.schema_migrations (version, description)
VALUES ('0032', 'Expand character avatar storage for compressed JPEG data URLs')
ON CONFLICT (version) DO NOTHING;
