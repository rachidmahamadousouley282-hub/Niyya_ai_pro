-- Reconstructed additive migration for NIYYA V2.
-- Adds a soft-delete lifecycle and a linked community announcement for approved characters.
-- Extends public-character edit protection so every public-facing field returns to moderation.

ALTER TABLE public.characters
  DROP CONSTRAINT IF EXISTS characters_status_check;

ALTER TABLE public.characters
  ADD CONSTRAINT characters_status_check
  CHECK (status IN ('active', 'suspended', 'deleted'));

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE public.community_posts
  ADD COLUMN IF NOT EXISTS character_id uuid;

ALTER TABLE public.community_posts
  ADD COLUMN IF NOT EXISTS post_type varchar(24) NOT NULL DEFAULT 'member';

ALTER TABLE public.community_posts
  DROP CONSTRAINT IF EXISTS community_posts_character_id_fkey;

ALTER TABLE public.community_posts
  ADD CONSTRAINT community_posts_character_id_fkey
  FOREIGN KEY (character_id) REFERENCES public.characters(id) ON DELETE CASCADE;

ALTER TABLE public.community_posts
  DROP CONSTRAINT IF EXISTS community_posts_post_type_check;

ALTER TABLE public.community_posts
  ADD CONSTRAINT community_posts_post_type_check
  CHECK (post_type IN ('member', 'character_created', 'character_updated'));

ALTER TABLE public.community_posts
  DROP CONSTRAINT IF EXISTS community_posts_character_type_check;

ALTER TABLE public.community_posts
  ADD CONSTRAINT community_posts_character_type_check
  CHECK (
    (post_type = 'member' AND character_id IS NULL)
    OR (post_type IN ('character_created', 'character_updated') AND character_id IS NOT NULL)
  );

CREATE UNIQUE INDEX IF NOT EXISTS community_posts_character_id_uidx
  ON public.community_posts(character_id)
  WHERE character_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS community_posts_character_type_idx
  ON public.community_posts(post_type, created_at DESC)
  WHERE character_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.characters_republish_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'pg_catalog'
AS $function$
BEGIN
  IF OLD.visibility = 'public'
     AND OLD.publication_status = 'approved'
     AND (
       NEW.name IS DISTINCT FROM OLD.name
       OR NEW.slug IS DISTINCT FROM OLD.slug
       OR NEW.tagline IS DISTINCT FROM OLD.tagline
       OR NEW.short_bio IS DISTINCT FROM OLD.short_bio
       OR NEW.backstory IS DISTINCT FROM OLD.backstory
       OR NEW.personality_prompt IS DISTINCT FROM OLD.personality_prompt
       OR NEW.scenario IS DISTINCT FROM OLD.scenario
       OR NEW.greeting IS DISTINCT FROM OLD.greeting
       OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.personality_traits IS DISTINCT FROM OLD.personality_traits
       OR NEW.tags IS DISTINCT FROM OLD.tags
       OR NEW.profile_i18n IS DISTINCT FROM OLD.profile_i18n
       OR NEW.avatar_url IS DISTINCT FROM OLD.avatar_url
     ) THEN
    NEW.visibility := 'private';
    NEW.publication_status := 'pending';
    NEW.published_at := NULL;
    NEW.moderation_reason := NULL;
  END IF;
  RETURN NEW;
END;
$function$;

INSERT INTO public.schema_migrations(version, description)
VALUES (
  '0029',
  'Character lifecycle, community launch posts, and complete public-edit review'
)
ON CONFLICT (version) DO NOTHING;
