BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS memory_enabled BOOLEAN NOT NULL DEFAULT TRUE;

INSERT INTO public.schema_migrations (version, description)
SELECT '0040', 'User-controlled memory preferences and deletion'
WHERE NOT EXISTS (
  SELECT 1 FROM public.schema_migrations WHERE version = '0040'
);

COMMIT;
