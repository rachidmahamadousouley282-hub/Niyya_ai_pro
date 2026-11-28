-- 0026: Match language availability metadata to the four complete UI packs.
-- Other enabled languages remain hidden from the interface until their translations are complete.
UPDATE public.supported_languages
SET ui_available = TRUE
WHERE code IN ('fr', 'en', 'es', 'ar');

UPDATE public.supported_languages
SET ui_available = FALSE
WHERE code NOT IN ('fr', 'en', 'es', 'ar');
