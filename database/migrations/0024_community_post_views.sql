-- NIYYA.ai V2 — 0024: public community post view counts.
-- One view per authenticated member (including guest accounts), per post, per day.
-- No IP address, user-agent, or external analytics service is stored.
BEGIN;
CREATE TABLE IF NOT EXISTS public.community_post_view_events (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  view_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id, view_date)
);
CREATE INDEX IF NOT EXISTS community_post_view_events_post_date_idx
  ON public.community_post_view_events (post_id, view_date DESC);
CREATE INDEX IF NOT EXISTS community_post_view_events_user_date_idx
  ON public.community_post_view_events (user_id, view_date DESC);
INSERT INTO public.schema_migrations(version, description)
VALUES ('0024', 'Public community post views, deduplicated per member and day')
ON CONFLICT (version) DO NOTHING;
COMMIT;
