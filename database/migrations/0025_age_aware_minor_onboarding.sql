-- 0025: Keep the onboarding constraint consistent with age-aware confirmation.
-- Adult confirmation is required only for the 18+ age band. Minors are not asked
-- to make an adult confirmation, and no birth date or identity document is stored.
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS chk_users_onboarded_complete;
ALTER TABLE public.users ADD CONSTRAINT chk_users_onboarded_complete CHECK (
  onboarded_at IS NULL OR (
    pseudonym IS NOT NULL AND language_code IS NOT NULL AND country_code IS NOT NULL
    AND terms_accepted_at IS NOT NULL
    AND (
      (age_band IS NULL AND adult_confirmed_at IS NOT NULL)
      OR (age_band = '18_plus' AND adult_confirmed_at IS NOT NULL)
      OR (age_band IN ('13_15', '16_17') AND adult_confirmed_at IS NULL)
    )
  )
);
