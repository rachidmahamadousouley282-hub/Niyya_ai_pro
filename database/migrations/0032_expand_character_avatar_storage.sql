-- NIYYA.ai V2 — 0032: allow compressed JPEG character avatars.
-- The application accepts JPEG data URLs up to 280,000 characters.
-- The original varchar(500) column prevented uploads from being saved.
-- Recreate dependent trigger and view with the widened TEXT column.
DROP VIEW IF EXISTS public.public_characters;
DROP TRIGGER IF EXISTS trg_characters_republish_guard ON public.characters;

ALTER TABLE public.characters
  ALTER COLUMN avatar_url TYPE TEXT;

CREATE TRIGGER trg_characters_republish_guard
BEFORE UPDATE OF name, tagline, personality_prompt, scenario, avatar_url
ON public.characters
FOR EACH ROW
EXECUTE FUNCTION public.characters_republish_guard();

CREATE VIEW public.public_characters AS
SELECT c.id, c.name, c.tagline,
       CASE WHEN c.avatar_status::text = 'approved'::text
            THEN c.avatar_url ELSE NULL::text END AS avatar_url,
       u.pseudonym AS creator_pseudonym, c.published_at
FROM public.characters c
JOIN public.users u ON u.id = c.owner_user_id
WHERE c.visibility::text = 'public'::text
  AND c.status::text = 'active'::text
  AND u.pseudonym IS NOT NULL;

ALTER VIEW public.public_characters OWNER TO niyya_owner;
GRANT SELECT ON public.public_characters TO niyya_app;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0032', 'Expand character avatar storage for compressed JPEG data URLs')
ON CONFLICT (version) DO NOTHING;
