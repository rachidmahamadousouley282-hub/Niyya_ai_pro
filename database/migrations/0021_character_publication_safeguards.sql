-- NIYYA.ai V2 — 0021: character publication safeguards and creator feedback.
-- Additive only. Existing users, characters and notifications are preserved.
BEGIN;
CREATE TABLE IF NOT EXISTS public.character_submission_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
 submitted_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS character_submission_events_user_time_idx ON public.character_submission_events(user_id,submitted_at DESC);
CREATE INDEX IF NOT EXISTS character_submission_events_character_idx ON public.character_submission_events(character_id,submitted_at DESC);
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS moderation_reason varchar(500);
ALTER TABLE public.community_notifications ADD COLUMN IF NOT EXISTS character_id uuid REFERENCES public.characters(id) ON DELETE CASCADE;
ALTER TABLE public.community_notifications DROP CONSTRAINT IF EXISTS community_notifications_event_type_check;
ALTER TABLE public.community_notifications ADD CONSTRAINT community_notifications_event_type_check
 CHECK(event_type IN ('follow','like','comment','char_approved','char_rejected'));
CREATE INDEX IF NOT EXISTS community_notifications_character_idx ON public.community_notifications(character_id) WHERE character_id IS NOT NULL;
INSERT INTO public.schema_migrations(version,description) VALUES('0021','Character submission limits, moderation reasons and creator notifications') ON CONFLICT(version) DO NOTHING;
COMMIT;
