-- NIYYA.ai V2 — 0020: indexes for recent trend aggregation.
-- Additive performance-only migration; no rows or existing indexes are removed.
BEGIN;
CREATE INDEX IF NOT EXISTS user_favorite_characters_character_recent_idx
  ON public.user_favorite_characters(character_id,created_at DESC);
CREATE INDEX IF NOT EXISTS character_view_events_created_character_idx
  ON public.character_view_events(created_at DESC,character_id);
INSERT INTO public.schema_migrations(version,description)
VALUES('0020','Recent activity indexes for character trends')
ON CONFLICT(version) DO NOTHING;
COMMIT;
