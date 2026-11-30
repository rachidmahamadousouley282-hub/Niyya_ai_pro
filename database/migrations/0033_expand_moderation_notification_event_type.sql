-- 0033: Allow longer moderation notification event names.
-- Additive only: preserve all existing notifications and constraints.
BEGIN;
ALTER TABLE public.community_notifications
  ALTER COLUMN event_type TYPE varchar(40);
INSERT INTO public.schema_migrations(version, description)
VALUES ('0033', 'Expand moderation notification event type capacity')
ON CONFLICT (version) DO NOTHING;
COMMIT;
