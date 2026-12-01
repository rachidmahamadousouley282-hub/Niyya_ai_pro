-- Manual, time-limited community badges are independent from account verification and VIP.
CREATE TABLE IF NOT EXISTS public.community_member_badges (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  badge_key VARCHAR(32) NOT NULL DEFAULT 'special',
  granted_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS public.community_member_badge_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  badge_key VARCHAR(32) NOT NULL DEFAULT 'special',
  action VARCHAR(16) NOT NULL CHECK (action IN ('granted','revoked')),
  duration_label VARCHAR(32),
  expires_at TIMESTAMPTZ,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS community_member_badge_history_user_created_idx
  ON public.community_member_badge_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS community_member_badges_active_idx
  ON public.community_member_badges(expires_at) WHERE revoked_at IS NULL;


-- Record successful community post shares so trend scores include sharing activity.
CREATE TABLE IF NOT EXISTS public.community_post_share_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS community_post_share_events_post_created_idx
  ON public.community_post_share_events(post_id, created_at DESC);
