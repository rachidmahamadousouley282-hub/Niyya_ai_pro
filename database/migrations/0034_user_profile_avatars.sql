-- Store a compact JPEG data URL for each account profile photo.
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS profile_avatar_url TEXT;
