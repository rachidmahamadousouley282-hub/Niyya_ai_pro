-- NIYYA.ai V2 — 0023: team workspace, role-scoped access and invitations.
-- Additive only. Existing accounts and content remain unchanged.
BEGIN;
CREATE TABLE IF NOT EXISTS public.team_members (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  team_role varchar(20) NOT NULL CHECK (team_role IN ('founder','moderator','support','content')),
  invited_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  joined_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS team_members_role_idx ON public.team_members(team_role);
INSERT INTO public.team_members(user_id,team_role,joined_at)
SELECT id,'founder',NOW() FROM public.users WHERE role='admin'
ON CONFLICT(user_id) DO UPDATE SET team_role='founder',updated_at=NOW();

CREATE TABLE IF NOT EXISTS public.team_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invited_email varchar(254) NOT NULL,
  team_role varchar(20) NOT NULL CHECK (team_role IN ('moderator','support','content')),
  token_hash varchar(64) NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  accepted_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS team_invitations_pending_idx
  ON public.team_invitations(created_at DESC) WHERE accepted_at IS NULL AND revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS public.team_audit_log (
  id bigserial PRIMARY KEY,
  actor_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  target_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  action varchar(40) NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS team_audit_log_created_idx ON public.team_audit_log(created_at DESC);
INSERT INTO public.schema_migrations(version,description)
VALUES ('0023','Team workspace, role-scoped access, invitations and audit log')
ON CONFLICT(version) DO NOTHING;
COMMIT;
