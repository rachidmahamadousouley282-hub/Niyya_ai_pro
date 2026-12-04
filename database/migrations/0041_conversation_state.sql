BEGIN;

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS conversation_state JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'conversations_state_object_check'
      AND conrelid = 'public.conversations'::regclass
  ) THEN
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_state_object_check
      CHECK (jsonb_typeof(conversation_state) = 'object');
  END IF;
END
$$;

INSERT INTO public.schema_migrations (version, description)
SELECT '0041', 'Structured conversation state tracking'
WHERE NOT EXISTS (
  SELECT 1 FROM public.schema_migrations WHERE version = '0041'
);

COMMIT;
