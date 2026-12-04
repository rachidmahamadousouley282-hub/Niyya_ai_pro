BEGIN;

ALTER TABLE public.conversation_summaries
  ADD COLUMN IF NOT EXISTS summary_covered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS summary_covered_message_id UUID,
  ADD COLUMN IF NOT EXISTS summary_schema_version INTEGER NOT NULL DEFAULT 1
    CHECK (summary_schema_version >= 1);

INSERT INTO public.schema_migrations (version, description)
SELECT '0039', 'Incremental conversation summary coverage cursors'
WHERE NOT EXISTS (
  SELECT 1 FROM public.schema_migrations WHERE version = '0039'
);

COMMIT;
