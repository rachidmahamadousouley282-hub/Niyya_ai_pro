-- 0030: Character deletion requests and team moderation decisions.
-- Additive only: existing characters, conversations and messages are preserved.
BEGIN;
ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS deletion_status varchar(16) NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS deletion_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS deletion_previous_visibility varchar(10),
  ADD COLUMN IF NOT EXISTS deletion_previous_published_at timestamptz,
  ADD COLUMN IF NOT EXISTS deletion_decided_at timestamptz,
  ADD COLUMN IF NOT EXISTS deletion_decided_by uuid,
  ADD COLUMN IF NOT EXISTS deletion_decision_reason varchar(500);
ALTER TABLE public.characters DROP CONSTRAINT IF EXISTS characters_deletion_status_check;
ALTER TABLE public.characters ADD CONSTRAINT characters_deletion_status_check
  CHECK (deletion_status IN ('none','pending','rejected','approved'));
ALTER TABLE public.characters DROP CONSTRAINT IF EXISTS characters_deletion_decided_by_fkey;
ALTER TABLE public.characters ADD CONSTRAINT characters_deletion_decided_by_fkey
  FOREIGN KEY (deletion_decided_by) REFERENCES public.users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS characters_deletion_pending_idx
  ON public.characters(deletion_requested_at ASC)
  WHERE deletion_status='pending' AND status='active';
ALTER TABLE public.community_notifications DROP CONSTRAINT IF EXISTS community_notifications_event_type_check;
ALTER TABLE public.community_notifications ADD CONSTRAINT community_notifications_event_type_check
  CHECK (event_type IN (
    'follow','like','comment','char_approved','char_rejected','account_approved','account_rejected',
    'moderation_removed','image_approved','image_rejected','new_member','char_deletion_approved','char_deletion_rejected'
  ));
INSERT INTO public.schema_migrations(version,description)
VALUES('0030','Character deletion requests and moderation decisions')
ON CONFLICT(version) DO NOTHING;
COMMIT;
