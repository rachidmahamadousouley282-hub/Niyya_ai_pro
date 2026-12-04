BEGIN;

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS universe_key TEXT NOT NULL DEFAULT 'characters';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'characters_universe_key_check'
      AND conrelid = 'public.characters'::regclass
  ) THEN
    ALTER TABLE public.characters
      ADD CONSTRAINT characters_universe_key_check
      CHECK (universe_key IN ('characters', 'football', 'cinema', 'gaming', 'life'));
  END IF;
END
$$;

UPDATE public.characters
SET universe_key = 'life',
    persona_profile = COALESCE(persona_profile, '{}'::jsonb) || jsonb_build_object('universe', 'life')
WHERE slug = 'clara'
  AND is_system = TRUE;

INSERT INTO public.schema_migrations (version, description)
SELECT '0038', 'Extensible CHARIT.AI universe registry'
WHERE NOT EXISTS (
  SELECT 1 FROM public.schema_migrations WHERE version = '0038'
);

COMMIT;
