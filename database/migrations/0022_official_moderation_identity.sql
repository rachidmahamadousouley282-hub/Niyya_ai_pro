-- NIYYA.ai V2 — 0022: separate official moderation identity from the staff member.
-- Additive only: preserves existing notifications and records who made each decision.
BEGIN;
ALTER TABLE public.community_notifications
  ADD COLUMN IF NOT EXISTS moderator_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS community_notifications_moderator_idx
  ON public.community_notifications(moderator_user_id)
  WHERE moderator_user_id IS NOT NULL;
INSERT INTO public.schema_migrations(version, description)
VALUES ('0022', 'Official moderation actor with private staff audit attribution')
ON CONFLICT (version) DO NOTHING;
COMMIT;
