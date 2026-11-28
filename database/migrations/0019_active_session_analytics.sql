-- NIYYA.ai V2 — 0019: privacy-conscious active session duration and engagement analytics.
-- Visitor and session identifiers are hashed; no IP address or user-agent is stored.
BEGIN;
CREATE TABLE IF NOT EXISTS public.site_analytics_engagement_events (
  event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_key_hash char(64) NOT NULL CHECK (visitor_key_hash ~ '^[a-f0-9]{64}$'),
  session_key_hash char(64) NOT NULL CHECK (session_key_hash ~ '^[a-f0-9]{64}$'),
  active_seconds smallint NOT NULL CHECK (active_seconds BETWEEN 1 AND 30),
  page_path varchar(140) NOT NULL CHECK (page_path ~ '^/[a-zA-Z0-9/_-]*(#[a-zA-Z0-9_-]{1,40})?$'),
  occurred_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS site_analytics_engagement_occurred_idx
  ON public.site_analytics_engagement_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS site_analytics_engagement_visitor_idx
  ON public.site_analytics_engagement_events (visitor_key_hash, occurred_at DESC);
INSERT INTO public.schema_migrations(version, description)
VALUES ('0019', 'Privacy-conscious active session duration and engagement analytics')
ON CONFLICT (version) DO NOTHING;
COMMIT;
