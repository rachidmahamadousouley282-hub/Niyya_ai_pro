-- 0028: Notify administrators when a member completes onboarding.
ALTER TABLE public.community_notifications
  DROP CONSTRAINT IF EXISTS community_notifications_event_type_check;

ALTER TABLE public.community_notifications
  ADD CONSTRAINT community_notifications_event_type_check
  CHECK (event_type IN (
    'follow', 'like', 'comment',
    'char_approved', 'char_rejected',
    'account_approved', 'account_rejected',
    'moderation_removed', 'image_approved', 'image_rejected',
    'new_member'
  ));
