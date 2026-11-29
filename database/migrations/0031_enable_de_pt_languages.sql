-- 0031: Enable the German and Portuguese interface packs and profile preferences.
UPDATE public.supported_languages SET ui_available=TRUE
WHERE code IN ('fr','en','es','ar','de','pt') AND enabled=TRUE;
INSERT INTO public.schema_migrations(version,description)
VALUES ('0031','Enable German and Portuguese UI language packs')
ON CONFLICT (version) DO NOTHING;
