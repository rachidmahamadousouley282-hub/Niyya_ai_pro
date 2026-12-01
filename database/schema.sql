-- Reconstructed schema snapshot from the Neon baseline branch after migrations 0001-0004.

-- IMPORTANT: Neon retained the applied versions and resulting schema, not the original migration SQL bodies.

-- This is a reproducible baseline snapshot, not a byte-for-byte copy of the historical scripts.

CREATE SCHEMA IF NOT EXISTS public;

CREATE TABLE IF NOT EXISTS public."ad_reward_events" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "provider" character varying(50) NOT NULL,
  "provider_event_id" character varying(200) NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."character_reports" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "character_id" uuid NOT NULL,
  "reporter_user_id" uuid,
  "reason" character varying(20) NOT NULL,
  "details" character varying(1000),
  "status" character varying(10) DEFAULT 'open'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."characters" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "owner_user_id" uuid,
  "is_system" boolean DEFAULT false NOT NULL,
  "slug" character varying(50),
  "name" character varying(60) NOT NULL,
  "tagline" character varying(200) DEFAULT ''::character varying NOT NULL,
  "personality_prompt" text NOT NULL,
  "avatar_url" character varying(500),
  "status" character varying(20) DEFAULT 'active'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "scenario" text DEFAULT ''::text NOT NULL,
  "visibility" character varying(10) DEFAULT 'private'::character varying NOT NULL,
  "publication_status" character varying(10) DEFAULT 'none'::character varying NOT NULL,
  "published_at" timestamp with time zone,
  "avatar_status" character varying(10) DEFAULT 'none'::character varying NOT NULL
);

CREATE TABLE IF NOT EXISTS public."conversations" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "title" character varying(255) DEFAULT 'Nouvelle conversation'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "character_id" uuid
);

CREATE TABLE IF NOT EXISTS public."login_codes" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "email" character varying(255) NOT NULL,
  "code_hash" character varying(128) NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."messages" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "conversation_id" uuid NOT NULL,
  "role" character varying(20) NOT NULL,
  "content" text NOT NULL,
  "tokens_used" bigint DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."payments" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid,
  "provider" character varying(30) NOT NULL,
  "provider_payment_id" character varying(200) NOT NULL,
  "plan" character varying(10) NOT NULL,
  "amount_minor" bigint NOT NULL,
  "currency" character varying(3) NOT NULL,
  "status" character varying(10) DEFAULT 'succeeded'::character varying NOT NULL,
  "country_code" character varying(2),
  "period_start" timestamp with time zone NOT NULL,
  "period_end" timestamp with time zone NOT NULL,
  "paid_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."pseudonym_blocklist" (
  "term" character varying(30) NOT NULL,
  "match_type" character varying(10) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."schema_migrations" (
  "version" character varying(20) NOT NULL,
  "description" text NOT NULL,
  "applied_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."support_tickets" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid,
  "category" character varying(20) DEFAULT 'bug'::character varying NOT NULL,
  "subject" character varying(150) NOT NULL,
  "message" text NOT NULL,
  "contact_email" character varying(255),
  "client_info" character varying(500),
  "status" character varying(20) DEFAULT 'open'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."supported_languages" (
  "code" character varying(10) NOT NULL,
  "english_name" character varying(60) NOT NULL,
  "native_name" character varying(60) NOT NULL,
  "is_rtl" boolean DEFAULT false NOT NULL,
  "ui_available" boolean DEFAULT false NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "sort_order" integer DEFAULT 100 NOT NULL
);

CREATE TABLE IF NOT EXISTS public."token_reservations" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "estimated_tokens" bigint NOT NULL,
  "actual_tokens" bigint,
  "reservation_month" integer NOT NULL,
  "reservation_year" integer NOT NULL,
  "status" character varying(20) DEFAULT 'pending'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."user_memories" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "fact_text" text NOT NULL,
  "category" character varying(50) DEFAULT 'general'::character varying NOT NULL,
  "created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."user_sessions" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "refresh_token_hash" character varying(255) NOT NULL
);

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_created_at_not_null";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_id_not_null";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_id_not_null" NOT NULL id;

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_pkey";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_pkey" PRIMARY KEY (id);

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_provider_check";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_provider_check" CHECK ((btrim((provider)::text) <> ''::text));

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_provider_event_id_check";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_provider_event_id_check" CHECK ((btrim((provider_event_id)::text) <> ''::text));

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_provider_event_id_not_null";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_provider_event_id_not_null" NOT NULL provider_event_id;

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_provider_not_null";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_provider_not_null" NOT NULL provider;

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_user_id_fkey";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "ad_reward_events_user_id_not_null";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "ad_reward_events_user_id_not_null" NOT NULL user_id;

ALTER TABLE public."ad_reward_events" DROP CONSTRAINT IF EXISTS "uq_ad_reward_event";

ALTER TABLE public."ad_reward_events" ADD CONSTRAINT "uq_ad_reward_event" UNIQUE (provider, provider_event_id);

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_character_id_fkey";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_character_id_fkey" FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE;

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_character_id_not_null";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_character_id_not_null" NOT NULL character_id;

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_created_at_not_null";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_id_not_null";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_id_not_null" NOT NULL id;

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_pkey";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_pkey" PRIMARY KEY (id);

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_reason_check";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_reason_check" CHECK (((reason)::text = ANY ((ARRAY['sexual'::character varying, 'minor'::character varying, 'real_person'::character varying, 'hate'::character varying, 'violence'::character varying, 'copyright'::character varying, 'spam'::character varying, 'other'::character varying])::text[])));

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_reason_not_null";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_reason_not_null" NOT NULL reason;

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_reporter_user_id_fkey";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_reporter_user_id_fkey" FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_status_check";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_status_check" CHECK (((status)::text = ANY ((ARRAY['open'::character varying, 'reviewed'::character varying, 'dismissed'::character varying])::text[])));

ALTER TABLE public."character_reports" DROP CONSTRAINT IF EXISTS "character_reports_status_not_null";

ALTER TABLE public."character_reports" ADD CONSTRAINT "character_reports_status_not_null" NOT NULL status;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_avatar_status_check";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_avatar_status_check" CHECK (((avatar_status)::text = ANY ((ARRAY['none'::character varying, 'pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_avatar_status_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_avatar_status_not_null" NOT NULL avatar_status;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_created_at_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_id_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_id_not_null" NOT NULL id;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_is_system_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_is_system_not_null" NOT NULL is_system;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_name_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_name_not_null" NOT NULL name;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_owner_user_id_fkey";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_owner_user_id_fkey" FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_personality_prompt_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_personality_prompt_not_null" NOT NULL personality_prompt;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_pkey";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_pkey" PRIMARY KEY (id);

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_publication_status_check";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_publication_status_check" CHECK (((publication_status)::text = ANY ((ARRAY['none'::character varying, 'pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_publication_status_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_publication_status_not_null" NOT NULL publication_status;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_scenario_check";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_scenario_check" CHECK ((length(scenario) <= 1000));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_scenario_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_scenario_not_null" NOT NULL scenario;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_status_check";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_status_check" CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'suspended'::character varying])::text[])));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_status_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_status_not_null" NOT NULL status;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_tagline_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_tagline_not_null" NOT NULL tagline;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_updated_at_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_updated_at_not_null" NOT NULL updated_at;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_visibility_check";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_visibility_check" CHECK (((visibility)::text = ANY ((ARRAY['private'::character varying, 'public'::character varying])::text[])));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "characters_visibility_not_null";

ALTER TABLE public."characters" ADD CONSTRAINT "characters_visibility_not_null" NOT NULL visibility;

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_avatar";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_avatar" CHECK (((avatar_url IS NULL) OR ((avatar_url)::text ~ '^https://'::text)));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_avatar_status";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_avatar_status" CHECK ((((avatar_url IS NULL) AND ((avatar_status)::text = ANY ((ARRAY['none'::character varying, 'rejected'::character varying])::text[]))) OR ((avatar_url IS NOT NULL) AND ((avatar_status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying])::text[])))));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_name";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_name" CHECK ((btrim((name)::text) <> ''::text));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_owner_system";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_owner_system" CHECK (((is_system AND (owner_user_id IS NULL)) OR ((NOT is_system) AND (owner_user_id IS NOT NULL))));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_prompt";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_prompt" CHECK (((btrim(personality_prompt) <> ''::text) AND (length(personality_prompt) <= 4000)));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_public_approved";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_public_approved" CHECK ((((visibility)::text = 'private'::text) OR ((publication_status)::text = 'approved'::text)));

ALTER TABLE public."characters" DROP CONSTRAINT IF EXISTS "chk_character_slug";

ALTER TABLE public."characters" ADD CONSTRAINT "chk_character_slug" CHECK (((is_system AND (slug IS NOT NULL)) OR ((NOT is_system) AND (slug IS NULL))));

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_character_id_fkey";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_character_id_fkey" FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE;

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_created_at_not_null";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_id_not_null";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_id_not_null" NOT NULL id;

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_pkey";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_pkey" PRIMARY KEY (id);

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_title_check";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_title_check" CHECK ((btrim((title)::text) <> ''::text));

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_title_not_null";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_title_not_null" NOT NULL title;

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_updated_at_not_null";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_updated_at_not_null" NOT NULL updated_at;

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_user_id_fkey";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE public."conversations" DROP CONSTRAINT IF EXISTS "conversations_user_id_not_null";

ALTER TABLE public."conversations" ADD CONSTRAINT "conversations_user_id_not_null" NOT NULL user_id;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "chk_login_codes_email";

ALTER TABLE public."login_codes" ADD CONSTRAINT "chk_login_codes_email" CHECK ((((email)::text = lower(btrim((email)::text))) AND ((email)::text <> ''::text)));

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_attempts_check";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_attempts_check" CHECK (((attempts >= 0) AND (attempts <= 10)));

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_attempts_not_null";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_attempts_not_null" NOT NULL attempts;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_code_hash_check";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_code_hash_check" CHECK (((length((code_hash)::text) >= 32) AND (length((code_hash)::text) <= 128)));

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_code_hash_not_null";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_code_hash_not_null" NOT NULL code_hash;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_created_at_not_null";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_email_not_null";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_email_not_null" NOT NULL email;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_expires_at_not_null";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_expires_at_not_null" NOT NULL expires_at;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_id_not_null";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_id_not_null" NOT NULL id;

ALTER TABLE public."login_codes" DROP CONSTRAINT IF EXISTS "login_codes_pkey";

ALTER TABLE public."login_codes" ADD CONSTRAINT "login_codes_pkey" PRIMARY KEY (id);

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_content_not_null";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_content_not_null" NOT NULL content;

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_conversation_id_fkey";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE;

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_conversation_id_not_null";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_conversation_id_not_null" NOT NULL conversation_id;

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_created_at_not_null";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_id_not_null";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_id_not_null" NOT NULL id;

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_pkey";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_pkey" PRIMARY KEY (id);

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_role_check";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_role_check" CHECK (((role)::text = ANY ((ARRAY['user'::character varying, 'assistant'::character varying, 'system'::character varying])::text[])));

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_role_not_null";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_role_not_null" NOT NULL role;

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_tokens_used_check";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_tokens_used_check" CHECK ((tokens_used >= 0));

ALTER TABLE public."messages" DROP CONSTRAINT IF EXISTS "messages_tokens_used_not_null";

ALTER TABLE public."messages" ADD CONSTRAINT "messages_tokens_used_not_null" NOT NULL tokens_used;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_amount_minor_check";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_amount_minor_check" CHECK ((amount_minor >= 0));

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_amount_minor_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_amount_minor_not_null" NOT NULL amount_minor;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_created_at_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_created_at_not_null" NOT NULL created_at;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_currency_check";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_currency_check" CHECK (((currency)::text ~ '^[A-Z]{3}$'::text));

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_currency_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_currency_not_null" NOT NULL currency;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_id_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_id_not_null" NOT NULL id;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_paid_at_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_paid_at_not_null" NOT NULL paid_at;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_period_end_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_period_end_not_null" NOT NULL period_end;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_period_start_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_period_start_not_null" NOT NULL period_start;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_pkey";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_pkey" PRIMARY KEY (id);

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_plan_check";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_plan_check" CHECK (((plan)::text = ANY ((ARRAY['monthly'::character varying, 'annual'::character varying])::text[])));

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_plan_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_plan_not_null" NOT NULL plan;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_provider_check";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_provider_check" CHECK ((btrim((provider)::text) <> ''::text));

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_provider_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_provider_not_null" NOT NULL provider;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_provider_payment_id_check";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_provider_payment_id_check" CHECK ((btrim((provider_payment_id)::text) <> ''::text));

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_provider_payment_id_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_provider_payment_id_not_null" NOT NULL provider_payment_id;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_status_check";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_status_check" CHECK (((status)::text = ANY ((ARRAY['succeeded'::character varying, 'refunded'::character varying])::text[])));

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_status_not_null";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_status_not_null" NOT NULL status;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "payments_user_id_fkey";

ALTER TABLE public."payments" ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE public."payments" DROP CONSTRAINT IF EXISTS "uq_payment_provider_id";

ALTER TABLE public."payments" ADD CONSTRAINT "uq_payment_provider_id" UNIQUE (provider, provider_payment_id);

ALTER TABLE public."pseudonym_blocklist" DROP CONSTRAINT IF EXISTS "pseudonym_blocklist_match_type_check";

ALTER TABLE public."pseudonym_blocklist" ADD CONSTRAINT "pseudonym_blocklist_match_type_check" CHECK (((match_type)::text = ANY ((ARRAY['exact'::character varying, 'contains'::character varying])::text[])));

ALTER TABLE public."pseudonym_blocklist" DROP CONSTRAINT IF EXISTS "pseudonym_blocklist_match_type_not_null";

ALTER TABLE public."pseudonym_blocklist" ADD CONSTRAINT "pseudonym_blocklist_match_type_not_null" NOT NULL match_type;

ALTER TABLE public."pseudonym_blocklist" DROP CONSTRAINT IF EXISTS "pseudonym_blocklist_pkey";

ALTER TABLE public."pseudonym_blocklist" ADD CONSTRAINT "pseudonym_blocklist_pkey" PRIMARY KEY (term);

ALTER TABLE public."pseudonym_blocklist" DROP CONSTRAINT IF EXISTS "pseudonym_blocklist_term_check";

ALTER TABLE public."pseudonym_blocklist" ADD CONSTRAINT "pseudonym_blocklist_term_check" CHECK ((((term)::text = lower((term)::text)) AND ((term)::text <> ''::text)));

ALTER TABLE public."pseudonym_blocklist" DROP CONSTRAINT IF EXISTS "pseudonym_blocklist_term_not_null";

ALTER TABLE public."pseudonym_blocklist" ADD CONSTRAINT "pseudonym_blocklist_term_not_null" NOT NULL term;

CREATE INDEX IF NOT EXISTS idx_ad_reward_events_user ON public.ad_reward_events USING btree (user_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_character_reports_open_unique ON public.character_reports USING btree (character_id, reporter_user_id) WHERE (((status)::text = 'open'::text) AND (reporter_user_id IS NOT NULL));

CREATE INDEX IF NOT EXISTS idx_character_reports_status ON public.character_reports USING btree (status, created_at);

CREATE INDEX IF NOT EXISTS idx_characters_owner ON public.characters USING btree (owner_user_id) WHERE (owner_user_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_characters_pending ON public.characters USING btree (created_at) WHERE (((publication_status)::text = 'pending'::text) OR ((avatar_status)::text = 'pending'::text));

CREATE INDEX IF NOT EXISTS idx_characters_public ON public.characters USING btree (published_at DESC) WHERE (((visibility)::text = 'public'::text) AND ((status)::text = 'active'::text));

CREATE UNIQUE INDEX IF NOT EXISTS idx_characters_slug ON public.characters USING btree (slug) WHERE (slug IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_conversations_character ON public.conversations USING btree (character_id);

CREATE INDEX IF NOT EXISTS idx_conversations_user_updated ON public.conversations USING btree (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_login_codes_email ON public.login_codes USING btree (email, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON public.messages USING btree (conversation_id, created_at);

CREATE INDEX IF NOT EXISTS idx_payments_country ON public.payments USING btree (country_code, currency);

CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payments USING btree (user_id);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets USING btree (status, created_at);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON public.support_tickets USING btree (user_id) WHERE (user_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_token_reservations_pending_created ON public.token_reservations USING btree (created_at) WHERE ((status)::text = 'pending'::text);

CREATE INDEX IF NOT EXISTS idx_token_reservations_status ON public.token_reservations USING btree (user_id, status);

CREATE INDEX IF NOT EXISTS idx_user_memories_user_cat ON public.user_memories USING btree (user_id, category);

CREATE INDEX IF NOT EXISTS idx_user_sessions_family ON public.user_sessions USING btree (family_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_lookup ON public.user_sessions USING btree (user_id, is_revoked, expires_at);

CREATE INDEX IF NOT EXISTS idx_user_sessions_parent ON public.user_sessions USING btree (parent_token_hash);

CREATE INDEX IF NOT EXISTS idx_users_country ON public.users USING btree (country_code);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON public.users USING btree (email);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_pseudonym_lower ON public.users USING btree (lower((pseudonym)::text)) WHERE (pseudonym IS NOT NULL);

CREATE OR REPLACE FUNCTION public.characters_protect_system()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
    IF OLD.is_system AND current_user = 'niyya_app' THEN
        RAISE EXCEPTION
            'Intégrité personnage : les personnages système sont en lecture seule pour l''application.';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.characters_republish_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
    IF OLD.visibility = 'public'
       AND (NEW.name IS DISTINCT FROM OLD.name
            OR NEW.tagline IS DISTINCT FROM OLD.tagline
            OR NEW.personality_prompt IS DISTINCT FROM OLD.personality_prompt
            OR NEW.scenario IS DISTINCT FROM OLD.scenario
            OR NEW.avatar_url IS DISTINCT FROM OLD.avatar_url) THEN
        NEW.visibility := 'private';
        NEW.publication_status := 'pending';
        NEW.published_at := NULL;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_and_consume_quota(p_user_id uuid, p_estimated_tokens bigint)
 RETURNS TABLE(allowed boolean, reservation_id uuid, current_consumed bigint, quota_limit bigint, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_user RECORD;

    v_now TIMESTAMPTZ;
    v_now_utc TIMESTAMP WITHOUT TIME ZONE;

    v_new_res_id UUID;

    v_curr_month INT;
    v_curr_year INT;

    v_calc_consumed NUMERIC;
    v_calc_requests NUMERIC;

    v_max_bigint NUMERIC := 9223372036854775807;
BEGIN
    IF p_user_id IS NULL THEN
        RETURN QUERY
        SELECT FALSE, NULL::UUID, 0::BIGINT, 0::BIGINT,
               'Identifiant utilisateur invalide'::TEXT;
        RETURN;
    END IF;

    IF p_estimated_tokens IS NULL OR p_estimated_tokens <= 0 THEN
        RETURN QUERY
        SELECT FALSE, NULL::UUID, 0::BIGINT, 0::BIGINT,
               'Estimation de tokens invalide (doit être supérieure à 0)'::TEXT;
        RETURN;
    END IF;

    -- Le verrou de ligne sérialise les appels concurrents d'un même
    -- utilisateur : pas de double réservation possible.
    SELECT *
    INTO v_user
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY
        SELECT FALSE, NULL::UUID, 0::BIGINT, 0::BIGINT,
               'Utilisateur non trouvé'::TEXT;
        RETURN;
    END IF;

    -- Heure capturée après obtention du verrou.
    v_now := clock_timestamp();
    v_now_utc := v_now AT TIME ZONE 'UTC';

    v_curr_month := EXTRACT(MONTH FROM v_now_utc)::INT;
    v_curr_year := EXTRACT(YEAR FROM v_now_utc)::INT;

    -- Réinitialisation du quota au changement de mois UTC.
    IF v_curr_month <> EXTRACT(
        MONTH FROM (v_user.last_quota_reset AT TIME ZONE 'UTC')
    )::INT
    OR v_curr_year <> EXTRACT(
        YEAR FROM (v_user.last_quota_reset AT TIME ZONE 'UTC')
    )::INT THEN

        UPDATE public.users
        SET tokens_consumed = 0,
            requests_count = 0,
            last_quota_reset = v_now
        WHERE id = p_user_id;

        v_user.tokens_consumed := 0;
        v_user.requests_count := 0;
    END IF;

    -- Calculs intermédiaires en NUMERIC pour éviter les débordements.
    v_calc_consumed :=
        v_user.tokens_consumed::NUMERIC
        + p_estimated_tokens::NUMERIC;

    IF v_calc_consumed > v_max_bigint THEN
        RAISE EXCEPTION
            'Dépassement arithmétique : tokens_consumed dépasse BIGINT.';
    END IF;

    v_calc_requests := v_user.requests_count::NUMERIC + 1;

    IF v_calc_requests > v_max_bigint THEN
        RAISE EXCEPTION
            'Dépassement arithmétique : requests_count dépasse BIGINT.';
    END IF;

    IF v_calc_consumed > v_user.quota_limit_tokens::NUMERIC THEN
        RETURN QUERY
        SELECT FALSE,
               NULL::UUID,
               v_user.tokens_consumed,
               v_user.quota_limit_tokens,
               'Quota mensuel calendaire dépassé'::TEXT;
        RETURN;
    END IF;

    UPDATE public.users
    SET tokens_consumed = v_calc_consumed::BIGINT,
        requests_count = v_calc_requests::BIGINT
    WHERE id = p_user_id;

    INSERT INTO public.token_reservations (
        user_id,
        estimated_tokens,
        reservation_month,
        reservation_year,
        status
    )
    VALUES (
        p_user_id,
        p_estimated_tokens,
        v_curr_month,
        v_curr_year,
        'pending'
    )
    RETURNING id INTO v_new_res_id;

    RETURN QUERY
    SELECT TRUE,
           v_new_res_id,
           v_calc_consumed::BIGINT,
           v_user.quota_limit_tokens,
           'Autorisé'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cleanup_expired_login_codes()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_count INT;
BEGIN
    DELETE FROM public.login_codes
    WHERE created_at < clock_timestamp() - INTERVAL '1 day';

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cleanup_expired_user_sessions(p_user_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_deleted_count INT;
    v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION
            'p_user_id est obligatoire pour le nettoyage individuel.';
    END IF;

    DELETE FROM public.user_sessions
    WHERE user_id = p_user_id
      AND (
          (
              expires_at < v_now
              AND is_revoked = FALSE
              AND is_compromised = FALSE
          )
          OR
          (
              (is_revoked = TRUE OR is_compromised = TRUE)
              AND updated_at < v_now - INTERVAL '7 days'
          )
      );

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cleanup_expired_user_sessions_all()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_deleted_count INT;
    v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
    DELETE FROM public.user_sessions
    WHERE (
        expires_at < v_now
        AND is_revoked = FALSE
        AND is_compromised = FALSE
    )
    OR (
        (is_revoked = TRUE OR is_compromised = TRUE)
        AND updated_at < v_now - INTERVAL '7 days'
    );

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN v_deleted_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cleanup_inactive_guests(p_max_age interval DEFAULT '90 days'::interval)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_count INT;
BEGIN
    IF p_max_age IS NULL OR p_max_age < INTERVAL '7 days' THEN
        RAISE EXCEPTION 'p_max_age doit être d''au moins 7 jours.';
    END IF;

    DELETE FROM public.users
    WHERE is_guest
      AND updated_at < clock_timestamp() - p_max_age;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_onboarding(p_user_id uuid, p_language text, p_country text, p_pseudonym text, p_adult_confirmed boolean, p_terms_version text)
 RETURNS TABLE(ok boolean, message text, messages_granted integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_user RECORD;
    v_err TEXT;
    v_now TIMESTAMPTZ;
    v_welcome CONSTANT INT := 25;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    SELECT id, onboarded_at
    INTO v_user
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    IF v_user.onboarded_at IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, 'Profil déjà créé.'::TEXT, 0;
        RETURN;
    END IF;

    IF p_adult_confirmed IS DISTINCT FROM TRUE THEN
        RETURN QUERY SELECT FALSE,
            'La confirmation de majorité (18 ans et plus) est obligatoire.'::TEXT, 0;
        RETURN;
    END IF;

    IF p_terms_version IS NULL OR BTRIM(p_terms_version) = ''
       OR LENGTH(p_terms_version) > 20 THEN
        RETURN QUERY SELECT FALSE, 'Version des conditions invalide.'::TEXT, 0;
        RETURN;
    END IF;

    IF p_language IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.supported_languages
        WHERE code = p_language AND enabled
    ) THEN
        RETURN QUERY SELECT FALSE, 'Langue non disponible.'::TEXT, 0;
        RETURN;
    END IF;

    IF p_country IS NULL OR p_country !~ '^[A-Z]{2}$' THEN
        RETURN QUERY SELECT FALSE, 'Pays invalide.'::TEXT, 0;
        RETURN;
    END IF;

    v_err := public.validate_pseudonym(p_pseudonym);
    IF v_err IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, v_err, 0;
        RETURN;
    END IF;

    v_now := clock_timestamp();

    BEGIN
        UPDATE public.users
        SET language_code = p_language,
            country_code = p_country,
            pseudonym = p_pseudonym,
            adult_confirmed_at = v_now,
            terms_accepted_at = v_now,
            terms_version = BTRIM(p_terms_version),
            onboarded_at = v_now,
            messages_balance = messages_balance + v_welcome
        WHERE id = p_user_id;
    EXCEPTION
        WHEN unique_violation THEN
            RETURN QUERY SELECT FALSE, 'Ce pseudo est déjà pris.'::TEXT, 0;
            RETURN;
    END;

    RETURN QUERY SELECT TRUE, 'Profil créé.'::TEXT, v_welcome;
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_message(p_user_id uuid)
 RETURNS TABLE(allowed boolean, reason text, remaining integer, tier text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_u RECORD;
    v_now TIMESTAMPTZ;
    v_month DATE;
    v_vip_limit CONSTANT INT := 2000;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    SELECT onboarded_at, vip_until, vip_messages_used,
           vip_period_start, messages_balance
    INTO v_u
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    IF v_u.onboarded_at IS NULL THEN
        RETURN QUERY SELECT FALSE, 'not_onboarded'::TEXT, 0, 'none'::TEXT;
        RETURN;
    END IF;

    v_now := clock_timestamp();

    IF v_u.vip_until IS NOT NULL AND v_u.vip_until > v_now THEN
        v_month := DATE_TRUNC('month', v_now AT TIME ZONE 'UTC')::DATE;

        IF v_u.vip_period_start IS DISTINCT FROM v_month THEN
            v_u.vip_messages_used := 0;
            UPDATE public.users
            SET vip_messages_used = 0,
                vip_period_start = v_month
            WHERE id = p_user_id;
        END IF;

        IF v_u.vip_messages_used >= v_vip_limit THEN
            RETURN QUERY SELECT FALSE, 'vip_limit'::TEXT, 0, 'vip'::TEXT;
            RETURN;
        END IF;

        UPDATE public.users
        SET vip_messages_used = vip_messages_used + 1
        WHERE id = p_user_id;

        RETURN QUERY SELECT TRUE, 'ok'::TEXT,
            v_vip_limit - v_u.vip_messages_used - 1, 'vip'::TEXT;
        RETURN;
    END IF;

    IF v_u.messages_balance <= 0 THEN
        RETURN QUERY SELECT FALSE, 'no_balance'::TEXT, 0, 'free'::TEXT;
        RETURN;
    END IF;

    UPDATE public.users
    SET messages_balance = messages_balance - 1
    WHERE id = p_user_id;

    RETURN QUERY SELECT TRUE, 'ok'::TEXT, v_u.messages_balance - 1, 'free'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.conversations_character_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_char RECORD;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.user_id IS DISTINCT FROM OLD.user_id
           OR NEW.character_id IS DISTINCT FROM OLD.character_id THEN
            RAISE EXCEPTION
                'Intégrité conversation : user_id et character_id sont immuables.';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.character_id IS NOT NULL THEN
        SELECT c.is_system, c.owner_user_id, c.status, c.visibility
        INTO v_char
        FROM public.characters c
        WHERE c.id = NEW.character_id
        FOR SHARE;

        -- Personnage absent : la clé étrangère produira l'erreur.
        IF FOUND THEN
            IF v_char.status <> 'active' THEN
                RAISE EXCEPTION
                    'Intégrité conversation : personnage indisponible.';
            END IF;

            IF NOT v_char.is_system
               AND v_char.visibility <> 'public'
               AND v_char.owner_user_id IS DISTINCT FROM NEW.user_id THEN
                RAISE EXCEPTION
                    'Intégrité conversation : ce personnage n''appartient pas à cet utilisateur.';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_character(p_user_id uuid, p_name text, p_tagline text, p_personality_prompt text, p_scenario text DEFAULT ''::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_u RECORD;
    v_count INT;
    v_limit INT;
    v_new_id UUID;
    v_free_limit CONSTANT INT := 3;
    v_vip_limit CONSTANT INT := 20;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    SELECT onboarded_at, vip_until
    INTO v_u
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    IF v_u.onboarded_at IS NULL THEN
        RAISE EXCEPTION 'Profil incomplet : terminez l''onboarding.';
    END IF;

    v_limit := CASE
        WHEN v_u.vip_until IS NOT NULL AND v_u.vip_until > clock_timestamp()
        THEN v_vip_limit ELSE v_free_limit END;

    SELECT COUNT(*) INTO v_count
    FROM public.characters
    WHERE owner_user_id = p_user_id;

    IF v_count >= v_limit THEN
        RAISE EXCEPTION 'Limite de personnages atteinte (%).', v_limit;
    END IF;

    INSERT INTO public.characters (
        owner_user_id, is_system, name, tagline,
        personality_prompt, scenario
    )
    VALUES (
        p_user_id, FALSE, BTRIM(p_name), COALESCE(BTRIM(p_tagline), ''),
        p_personality_prompt, COALESCE(p_scenario, '')
    )
    RETURNING id INTO v_new_id;

    RETURN v_new_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_guest_user()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_id UUID;
BEGIN
    INSERT INTO public.users (is_guest)
    VALUES (TRUE)
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.grant_rewarded_video(p_user_id uuid, p_provider text, p_provider_event_id text)
 RETURNS TABLE(granted boolean, messages_added integer, balance integer, reason text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_u RECORD;
    v_today DATE;
    v_inserted INT;
    v_reward CONSTANT INT := 5;
    v_cap CONSTANT INT := 5;
BEGIN
    IF p_user_id IS NULL
       OR p_provider IS NULL OR BTRIM(p_provider) = ''
       OR p_provider_event_id IS NULL OR BTRIM(p_provider_event_id) = '' THEN
        RAISE EXCEPTION 'Paramètres de récompense invalides.';
    END IF;

    SELECT vip_until, messages_balance, rewarded_videos_today, rewarded_videos_day
    INTO v_u
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    IF v_u.vip_until IS NOT NULL AND v_u.vip_until > clock_timestamp() THEN
        RETURN QUERY SELECT FALSE, 0, v_u.messages_balance, 'vip_no_ads'::TEXT;
        RETURN;
    END IF;

    v_today := (clock_timestamp() AT TIME ZONE 'UTC')::DATE;

    IF v_u.rewarded_videos_day IS DISTINCT FROM v_today THEN
        v_u.rewarded_videos_today := 0;
        UPDATE public.users
        SET rewarded_videos_today = 0,
            rewarded_videos_day = v_today
        WHERE id = p_user_id;
    END IF;

    IF v_u.rewarded_videos_today >= v_cap THEN
        RETURN QUERY SELECT FALSE, 0, v_u.messages_balance, 'daily_cap'::TEXT;
        RETURN;
    END IF;

    INSERT INTO public.ad_reward_events (user_id, provider, provider_event_id)
    VALUES (p_user_id, BTRIM(p_provider), BTRIM(p_provider_event_id))
    ON CONFLICT ON CONSTRAINT uq_ad_reward_event DO NOTHING;

    GET DIAGNOSTICS v_inserted = ROW_COUNT;

    IF v_inserted = 0 THEN
        RETURN QUERY SELECT FALSE, 0, v_u.messages_balance, 'duplicate'::TEXT;
        RETURN;
    END IF;

    UPDATE public.users
    SET rewarded_videos_today = rewarded_videos_today + 1,
        messages_balance = messages_balance + v_reward
    WHERE id = p_user_id;

    RETURN QUERY SELECT TRUE, v_reward, v_u.messages_balance + v_reward, 'ok'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_pseudonym_available(p_pseudonym text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    IF public.validate_pseudonym(p_pseudonym) IS NOT NULL THEN
        RETURN FALSE;
    END IF;

    RETURN NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE pseudonym IS NOT NULL
          AND LOWER(pseudonym) = LOWER(p_pseudonym)
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.messages_character_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v RECORD;
BEGIN
    SELECT c.user_id AS conv_user,
           ch.id AS char_id,
           ch.is_system,
           ch.owner_user_id,
           ch.visibility,
           ch.status
    INTO v
    FROM public.conversations c
    LEFT JOIN public.characters ch ON ch.id = c.character_id
    WHERE c.id = NEW.conversation_id;

    IF FOUND AND v.char_id IS NOT NULL THEN
        IF v.status <> 'active'
           OR NOT (v.is_system
                   OR v.visibility = 'public'
                   OR v.owner_user_id IS NOT DISTINCT FROM v.conv_user) THEN
            RAISE EXCEPTION
                'Intégrité message : conversation en lecture seule (personnage indisponible).';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reconcile_token_usage(p_reservation_id uuid, p_user_id uuid, p_actual_tokens bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_res RECORD;
    v_user RECORD;

    v_difference NUMERIC;
    v_new_consumed NUMERIC;

    v_max_bigint NUMERIC := 9223372036854775807;

    v_now TIMESTAMPTZ;
    v_now_utc TIMESTAMP WITHOUT TIME ZONE;

    v_curr_month INT;
    v_curr_year INT;
BEGIN
    IF p_reservation_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant de réservation invalide.';
    END IF;

    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    IF p_actual_tokens IS NULL THEN
        RAISE EXCEPTION
            'actual_tokens ne peut pas être NULL pour la réconciliation.';
    END IF;

    IF p_actual_tokens < 0 THEN
        RAISE EXCEPTION
            'actual_tokens ne peut pas être négatif.';
    END IF;

    -- Ordre de verrouillage : réservation, puis utilisateur.
    SELECT *
    INTO v_res
    FROM public.token_reservations
    WHERE id = p_reservation_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Réservation introuvable pour cet utilisateur (ID: %).',
            p_reservation_id;
    END IF;

    IF v_res.status <> 'pending' THEN
        RAISE EXCEPTION
            'Réconciliation multiple interdite (statut actuel: %).',
            v_res.status;
    END IF;

    SELECT *
    INTO v_user
    FROM public.users
    WHERE id = v_res.user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Utilisateur associé à la réservation introuvable.';
    END IF;

    v_now := clock_timestamp();
    v_now_utc := v_now AT TIME ZONE 'UTC';

    v_curr_month := EXTRACT(MONTH FROM v_now_utc)::INT;
    v_curr_year := EXTRACT(YEAR FROM v_now_utc)::INT;

    IF v_res.reservation_month = v_curr_month
       AND v_res.reservation_year = v_curr_year THEN

        v_difference :=
            p_actual_tokens::NUMERIC
            - v_res.estimated_tokens::NUMERIC;

        v_new_consumed :=
            v_user.tokens_consumed::NUMERIC + v_difference;

        IF v_new_consumed > v_max_bigint
           OR v_new_consumed < 0 THEN
            RAISE EXCEPTION
                'Solde de tokens hors des bornes BIGINT : %.',
                v_new_consumed;
        END IF;

        UPDATE public.users
        SET tokens_consumed = v_new_consumed::BIGINT
        WHERE id = v_res.user_id;

    ELSE
        RAISE NOTICE
            'Réservation ancienne (%/%). Historique mis à jour sans modifier le compteur actif.',
            v_res.reservation_month,
            v_res.reservation_year;
    END IF;

    UPDATE public.token_reservations
    SET actual_tokens = p_actual_tokens,
        status = 'reconciled'
    WHERE id = p_reservation_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_payment_success(p_user_id uuid, p_provider text, p_provider_payment_id text, p_plan text, p_amount_minor bigint, p_currency text, p_paid_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(recorded boolean, new_vip_until timestamp with time zone, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_u RECORD;
    v_now TIMESTAMPTZ;
    v_start TIMESTAMPTZ;
    v_end TIMESTAMPTZ;
    v_inserted INT;
BEGIN
    IF p_user_id IS NULL
       OR p_provider IS NULL OR BTRIM(p_provider) = ''
       OR p_provider_payment_id IS NULL OR BTRIM(p_provider_payment_id) = '' THEN
        RAISE EXCEPTION 'Paramètres de paiement invalides.';
    END IF;

    IF p_plan IS NULL OR p_plan NOT IN ('monthly', 'annual') THEN
        RAISE EXCEPTION 'Type de plan invalide.';
    END IF;

    IF p_amount_minor IS NULL OR p_amount_minor < 0 THEN
        RAISE EXCEPTION 'Montant invalide.';
    END IF;

    IF p_currency IS NULL OR p_currency !~ '^[A-Z]{3}$' THEN
        RAISE EXCEPTION 'Devise invalide.';
    END IF;

    v_now := clock_timestamp();

    IF p_paid_at IS NOT NULL AND p_paid_at > v_now + INTERVAL '1 day' THEN
        RAISE EXCEPTION 'Date de paiement invalide.';
    END IF;

    SELECT vip_until, country_code
    INTO v_u
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    v_start := GREATEST(v_now, COALESCE(v_u.vip_until, v_now));
    v_end := v_start + CASE p_plan
                           WHEN 'monthly' THEN INTERVAL '1 month'
                           ELSE INTERVAL '1 year'
                       END;

    INSERT INTO public.payments (
        user_id, provider, provider_payment_id, plan, amount_minor,
        currency, country_code, period_start, period_end, paid_at
    )
    VALUES (
        p_user_id, BTRIM(p_provider), BTRIM(p_provider_payment_id), p_plan,
        p_amount_minor, p_currency, v_u.country_code, v_start, v_end,
        COALESCE(p_paid_at, v_now)
    )
    ON CONFLICT ON CONSTRAINT uq_payment_provider_id DO NOTHING;

    GET DIAGNOSTICS v_inserted = ROW_COUNT;

    IF v_inserted = 0 THEN
        RETURN QUERY SELECT FALSE, v_u.vip_until, 'Paiement déjà enregistré.'::TEXT;
        RETURN;
    END IF;

    UPDATE public.users
    SET vip_until = v_end,
        first_vip_at = COALESCE(first_vip_at, v_now)
    WHERE id = p_user_id;

    RETURN QUERY SELECT TRUE, v_end, 'Pass VIP prolongé.'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.refund_message(p_user_id uuid, p_tier text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    IF p_tier = 'vip' THEN
        UPDATE public.users
        SET vip_messages_used = GREATEST(vip_messages_used - 1, 0)
        WHERE id = p_user_id;
    ELSIF p_tier = 'free' THEN
        UPDATE public.users
        SET messages_balance = messages_balance + 1
        WHERE id = p_user_id;
    ELSE
        RAISE EXCEPTION 'Niveau de remboursement invalide.';
    END IF;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.refund_stale_token_reservations(p_max_age interval DEFAULT '00:15:00'::interval)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_row RECORD;
    v_count INT := 0;
BEGIN
    IF p_max_age IS NULL OR p_max_age < INTERVAL '1 minute' THEN
        RAISE EXCEPTION
            'p_max_age doit être d''au moins 1 minute.';
    END IF;

    -- Les lignes sont verrouillées au fil de la boucle ; SKIP LOCKED
    -- ignore celles qu'une autre transaction est en train de traiter.
    FOR v_row IN
        SELECT id, user_id
        FROM public.token_reservations
        WHERE status = 'pending'
          AND created_at < clock_timestamp() - p_max_age
        ORDER BY created_at
        FOR UPDATE SKIP LOCKED
    LOOP
        PERFORM public.refund_token_reservation(v_row.id, v_row.user_id);
        v_count := v_count + 1;
    END LOOP;

    RETURN v_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.refund_token_reservation(p_reservation_id uuid, p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_res RECORD;
    v_user RECORD;

    v_new_consumed NUMERIC;

    v_now TIMESTAMPTZ;
    v_now_utc TIMESTAMP WITHOUT TIME ZONE;

    v_curr_month INT;
    v_curr_year INT;
BEGIN
    IF p_reservation_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant de réservation invalide.';
    END IF;

    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    SELECT *
    INTO v_res
    FROM public.token_reservations
    WHERE id = p_reservation_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Réservation introuvable pour cet utilisateur (ID: %).',
            p_reservation_id;
    END IF;

    IF v_res.status <> 'pending' THEN
        RAISE EXCEPTION
            'Impossible de rembourser une réservation déjà traitée.';
    END IF;

    SELECT *
    INTO v_user
    FROM public.users
    WHERE id = v_res.user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Utilisateur associé à la réservation introuvable.';
    END IF;

    v_now := clock_timestamp();
    v_now_utc := v_now AT TIME ZONE 'UTC';

    v_curr_month := EXTRACT(MONTH FROM v_now_utc)::INT;
    v_curr_year := EXTRACT(YEAR FROM v_now_utc)::INT;

    IF v_res.reservation_month = v_curr_month
       AND v_res.reservation_year = v_curr_year THEN

        v_new_consumed :=
            v_user.tokens_consumed::NUMERIC
            - v_res.estimated_tokens::NUMERIC;

        v_new_consumed := GREATEST(0::NUMERIC, v_new_consumed);

        UPDATE public.users
        SET tokens_consumed = v_new_consumed::BIGINT
        WHERE id = v_res.user_id;

    ELSE
        RAISE NOTICE
            'Remboursement d''une réservation ancienne (%/%). Compteur actif inchangé.',
            v_res.reservation_month,
            v_res.reservation_year;
    END IF;

    UPDATE public.token_reservations
    SET actual_tokens = 0,
        status = 'refunded'
    WHERE id = p_reservation_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.report_character(p_reporter_user_id uuid, p_character_id uuid, p_reason text, p_details text DEFAULT NULL::text)
 RETURNS TABLE(ok boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_char RECORD;
    v_recent INT;
    v_open_reporters INT;
    v_inserted INT;
    v_suspend_threshold CONSTANT INT := 5;
    v_daily_limit CONSTANT INT := 20;
BEGIN
    IF p_reporter_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    IF p_reason IS NULL OR p_reason NOT IN
       ('sexual', 'minor', 'real_person', 'hate', 'violence',
        'copyright', 'spam', 'other') THEN
        RAISE EXCEPTION 'Motif de signalement invalide.';
    END IF;

    IF p_details IS NOT NULL AND LENGTH(p_details) > 1000 THEN
        RAISE EXCEPTION 'Détails trop longs (1000 caractères maximum).';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE id = p_reporter_user_id AND onboarded_at IS NOT NULL
    ) THEN
        RETURN QUERY SELECT FALSE, 'Profil incomplet.'::TEXT;
        RETURN;
    END IF;

    SELECT owner_user_id, visibility, status
    INTO v_char
    FROM public.characters
    WHERE id = p_character_id
    FOR UPDATE;

    IF NOT FOUND OR v_char.visibility <> 'public' OR v_char.status <> 'active' THEN
        RETURN QUERY SELECT FALSE, 'Personnage indisponible.'::TEXT;
        RETURN;
    END IF;

    IF v_char.owner_user_id = p_reporter_user_id THEN
        RETURN QUERY SELECT FALSE,
            'Tu ne peux pas signaler ton propre personnage.'::TEXT;
        RETURN;
    END IF;

    SELECT COUNT(*) INTO v_recent
    FROM public.character_reports
    WHERE reporter_user_id = p_reporter_user_id
      AND created_at > clock_timestamp() - INTERVAL '1 day';

    IF v_recent >= v_daily_limit THEN
        RETURN QUERY SELECT FALSE, 'Trop de signalements aujourd''hui.'::TEXT;
        RETURN;
    END IF;

    INSERT INTO public.character_reports
        (character_id, reporter_user_id, reason, details)
    VALUES (p_character_id, p_reporter_user_id, p_reason, p_details)
    ON CONFLICT (character_id, reporter_user_id)
        WHERE status = 'open' AND reporter_user_id IS NOT NULL
    DO NOTHING;

    GET DIAGNOSTICS v_inserted = ROW_COUNT;

    IF v_inserted = 0 THEN
        RETURN QUERY SELECT FALSE, 'Tu as déjà signalé ce personnage.'::TEXT;
        RETURN;
    END IF;

    SELECT COUNT(DISTINCT reporter_user_id) INTO v_open_reporters
    FROM public.character_reports
    WHERE character_id = p_character_id AND status = 'open';

    IF v_open_reporters >= v_suspend_threshold THEN
        UPDATE public.characters
        SET status = 'suspended'
        WHERE id = p_character_id AND status = 'active';
    END IF;

    RETURN QUERY SELECT TRUE, 'Signalement enregistré. Merci.'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.request_login_code(p_email text, p_code_hash text)
 RETURNS TABLE(allowed boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_now TIMESTAMPTZ;
    v_recent INT;
    v_max_per_hour CONSTANT INT := 5;
BEGIN
    IF p_email IS NULL
       OR p_email <> LOWER(BTRIM(p_email))
       OR LENGTH(p_email) > 255
       OR p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        RAISE EXCEPTION 'Adresse e-mail invalide (normalisation requise).';
    END IF;

    IF p_code_hash IS NULL OR LENGTH(p_code_hash) NOT BETWEEN 32 AND 128 THEN
        RAISE EXCEPTION 'Empreinte de code invalide.';
    END IF;

    -- Sérialise les opérations concernant une même adresse.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(p_email, 0)
    );

    v_now := clock_timestamp();

    SELECT COUNT(*)
    INTO v_recent
    FROM public.login_codes
    WHERE email = p_email
      AND created_at > v_now - INTERVAL '1 hour';

    IF v_recent >= v_max_per_hour THEN
        RETURN QUERY
        SELECT FALSE, 'Trop de demandes de code. Réessayez plus tard.'::TEXT;
        RETURN;
    END IF;

    -- Un nouveau code invalide les précédents encore valides.
    UPDATE public.login_codes
    SET expires_at = v_now
    WHERE email = p_email
      AND consumed_at IS NULL
      AND expires_at > v_now;

    INSERT INTO public.login_codes (email, code_hash, expires_at)
    VALUES (p_email, p_code_hash, v_now + INTERVAL '10 minutes');

    RETURN QUERY SELECT TRUE, 'Code enregistré.'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.request_publication(p_user_id uuid, p_character_id uuid)
 RETURNS TABLE(ok boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_c RECORD;
    v_u RECORD;
BEGIN
    SELECT c.status, c.visibility, c.publication_status, c.avatar_status
    INTO v_c
    FROM public.characters c
    WHERE c.id = p_character_id
      AND c.owner_user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Personnage introuvable pour cet utilisateur.';
    END IF;

    SELECT is_guest, email_verified_at, pseudonym, adult_confirmed_at
    INTO v_u
    FROM public.users
    WHERE id = p_user_id;

    IF v_c.status <> 'active' THEN
        RETURN QUERY SELECT FALSE, 'Ce personnage est suspendu.'::TEXT;
        RETURN;
    END IF;

    IF v_u.is_guest OR v_u.email_verified_at IS NULL THEN
        RETURN QUERY SELECT FALSE,
            'Relie et vérifie ton e-mail pour publier un personnage.'::TEXT;
        RETURN;
    END IF;

    IF v_u.pseudonym IS NULL OR v_u.adult_confirmed_at IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Profil incomplet.'::TEXT;
        RETURN;
    END IF;

    IF v_c.avatar_status = 'rejected' THEN
        RETURN QUERY SELECT FALSE,
            'Ta photo a été refusée : change-la ou retire-la.'::TEXT;
        RETURN;
    END IF;

    IF v_c.visibility = 'public' THEN
        RETURN QUERY SELECT TRUE, 'Ce personnage est déjà public.'::TEXT;
        RETURN;
    END IF;

    IF v_c.publication_status = 'pending' THEN
        RETURN QUERY SELECT TRUE, 'Vérification déjà en cours.'::TEXT;
        RETURN;
    END IF;

    UPDATE public.characters
    SET publication_status = 'pending'
    WHERE id = p_character_id;

    RETURN QUERY SELECT TRUE, 'Demande envoyée : vérification en cours.'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.resolve_character_avatar(p_character_id uuid, p_approved boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    IF p_approved IS NULL THEN
        RAISE EXCEPTION 'Décision de modération invalide.';
    END IF;

    IF p_approved THEN
        UPDATE public.characters
        SET avatar_status = 'approved'
        WHERE id = p_character_id AND avatar_status = 'pending';
    ELSE
        UPDATE public.characters
        SET avatar_url = NULL,
            avatar_status = 'rejected'
        WHERE id = p_character_id AND avatar_status = 'pending';
    END IF;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Aucune photo en attente de modération.';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.resolve_publication(p_character_id uuid, p_approved boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_c RECORD;
BEGIN
    IF p_approved IS NULL THEN
        RAISE EXCEPTION 'Décision de modération invalide.';
    END IF;

    SELECT status, publication_status, avatar_status
    INTO v_c
    FROM public.characters
    WHERE id = p_character_id
    FOR UPDATE;

    IF NOT FOUND OR v_c.publication_status <> 'pending' THEN
        RAISE EXCEPTION 'Aucune demande de publication en attente.';
    END IF;

    IF v_c.status <> 'active' THEN
        RAISE EXCEPTION 'Ce personnage est suspendu.';
    END IF;

    IF p_approved THEN
        IF v_c.avatar_status = 'pending' THEN
            RAISE EXCEPTION 'La photo n''a pas encore été modérée.';
        END IF;

        UPDATE public.characters
        SET visibility = 'public',
            publication_status = 'approved',
            published_at = clock_timestamp()
        WHERE id = p_character_id;
    ELSE
        UPDATE public.characters
        SET publication_status = 'rejected'
        WHERE id = p_character_id;
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_character_avatar(p_character_id uuid, p_user_id uuid, p_avatar_url text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    UPDATE public.characters
    SET avatar_url = p_avatar_url,
        avatar_status = CASE WHEN p_avatar_url IS NULL THEN 'none' ELSE 'pending' END
    WHERE id = p_character_id
      AND owner_user_id = p_user_id
      AND NOT is_system;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Personnage introuvable pour cet utilisateur.';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_pseudonym(p_user_id uuid, p_pseudonym text)
 RETURNS TABLE(ok boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_user RECORD;
    v_err TEXT;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    SELECT onboarded_at, pseudonym, pseudonym_changed_at
    INTO v_user
    FROM public.users
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    IF v_user.onboarded_at IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Profil incomplet.'::TEXT;
        RETURN;
    END IF;

    IF p_pseudonym IS NOT DISTINCT FROM v_user.pseudonym THEN
        RETURN QUERY SELECT TRUE, 'Pseudo inchangé.'::TEXT;
        RETURN;
    END IF;

    IF v_user.pseudonym_changed_at IS NOT NULL
       AND v_user.pseudonym_changed_at > clock_timestamp() - INTERVAL '30 days' THEN
        RETURN QUERY SELECT FALSE,
            'Le pseudo ne peut être modifié qu''une fois tous les 30 jours.'::TEXT;
        RETURN;
    END IF;

    v_err := public.validate_pseudonym(p_pseudonym);
    IF v_err IS NOT NULL THEN
        RETURN QUERY SELECT FALSE, v_err;
        RETURN;
    END IF;

    BEGIN
        UPDATE public.users
        SET pseudonym = p_pseudonym,
            pseudonym_changed_at = clock_timestamp()
        WHERE id = p_user_id;
    EXCEPTION
        WHEN unique_violation THEN
            RETURN QUERY SELECT FALSE, 'Ce pseudo est déjà pris.'::TEXT;
            RETURN;
    END;

    RETURN QUERY SELECT TRUE, 'Pseudo modifié.'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_vip_until(p_user_id uuid, p_vip_until timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    IF p_vip_until IS NOT NULL
       AND p_vip_until > clock_timestamp() + INTERVAL '5 years' THEN
        RAISE EXCEPTION
            'vip_until dépasse 5 ans : date refusée.';
    END IF;

    UPDATE public.users
    SET vip_until = p_vip_until
    WHERE id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.unpublish_character(p_user_id uuid, p_character_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    UPDATE public.characters
    SET visibility = 'private',
        publication_status = 'none',
        published_at = NULL
    WHERE id = p_character_id
      AND owner_user_id = p_user_id
      AND NOT is_system;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Personnage introuvable pour cet utilisateur.';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_chat_prefs(p_user_id uuid, p_response_length text, p_thinking_pause boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    IF p_response_length IS NOT NULL
       AND p_response_length NOT IN ('short', 'normal', 'long') THEN
        RAISE EXCEPTION 'Longueur de réponse invalide.';
    END IF;

    UPDATE public.users
    SET response_length = COALESCE(p_response_length, response_length),
        thinking_pause = COALESCE(p_thinking_pause, thinking_pause)
    WHERE id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_locale(p_user_id uuid, p_language text, p_country text)
 RETURNS TABLE(ok boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_onboarded TIMESTAMPTZ;
BEGIN
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Identifiant utilisateur invalide.';
    END IF;

    SELECT onboarded_at INTO v_onboarded
    FROM public.users WHERE id = p_user_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Utilisateur introuvable.';
    END IF;

    IF v_onboarded IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Profil incomplet.'::TEXT;
        RETURN;
    END IF;

    IF p_language IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.supported_languages
        WHERE code = p_language AND enabled
    ) THEN
        RETURN QUERY SELECT FALSE, 'Langue non disponible.'::TEXT;
        RETURN;
    END IF;

    IF p_country IS NOT NULL AND p_country !~ '^[A-Z]{2}$' THEN
        RETURN QUERY SELECT FALSE, 'Pays invalide.'::TEXT;
        RETURN;
    END IF;

    UPDATE public.users
    SET language_code = COALESCE(p_language, language_code),
        country_code = COALESCE(p_country, country_code)
    WHERE id = p_user_id;

    RETURN QUERY SELECT TRUE, 'Préférences enregistrées.'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_sessions_before_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_parent RECORD;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.parent_token_hash IS NOT NULL THEN
            SELECT s.user_id, s.family_id
            INTO v_parent
            FROM public.user_sessions s
            WHERE s.refresh_token_hash = NEW.parent_token_hash
            FOR SHARE;

            -- Parent absent : la clé étrangère produira l'erreur.
            IF FOUND AND (
                v_parent.user_id <> NEW.user_id
                OR v_parent.family_id <> NEW.family_id
            ) THEN
                RAISE EXCEPTION
                    'Intégrité session : le parent doit appartenir au même utilisateur et à la même famille.';
            END IF;
        END IF;

        RETURN NEW;
    END IF;

    -- TG_OP = 'UPDATE'
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.family_id IS DISTINCT FROM OLD.family_id
       OR NEW.refresh_token_hash IS DISTINCT FROM OLD.refresh_token_hash THEN
        RAISE EXCEPTION
            'Intégrité session : id, user_id, family_id et refresh_token_hash sont immuables.';
    END IF;

    IF (OLD.is_revoked AND NOT NEW.is_revoked)
       OR (OLD.is_compromised AND NOT NEW.is_compromised) THEN
        RAISE EXCEPTION
            'Intégrité session : une session révoquée ou compromise ne peut pas être réactivée.';
    END IF;

    IF NEW.parent_token_hash IS DISTINCT FROM OLD.parent_token_hash
       AND NEW.parent_token_hash IS NOT NULL THEN
        RAISE EXCEPTION
            'Intégrité session : parent_token_hash ne peut être que mis à NULL.';
    END IF;

    IF NEW.parent_token_hash IS NULL
       AND OLD.parent_token_hash IS NOT NULL
       AND NEW.is_revoked = OLD.is_revoked
       AND NEW.is_compromised = OLD.is_compromised
       AND NEW.expires_at = OLD.expires_at THEN
        NEW.updated_at := OLD.updated_at;
        RETURN NEW;
    END IF;

    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.users_reset_email_verification()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
    IF NEW.email IS DISTINCT FROM OLD.email THEN
        NEW.email_verified_at := NULL;
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_pseudonym(p_pseudonym text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_lower TEXT;
BEGIN
    IF p_pseudonym IS NULL OR p_pseudonym !~ '^[A-Za-z0-9_]{3,20}$' THEN
        RETURN 'Le pseudo doit contenir de 3 à 20 caractères : lettres, chiffres ou tiret bas.';
    END IF;

    IF p_pseudonym ~ '^[0-9_]+$' THEN
        RETURN 'Le pseudo doit contenir au moins une lettre.';
    END IF;

    v_lower := LOWER(p_pseudonym);

    IF EXISTS (
        SELECT 1
        FROM public.pseudonym_blocklist b
        WHERE (b.match_type = 'exact' AND b.term = v_lower)
           OR (b.match_type = 'contains' AND POSITION(b.term IN v_lower) > 0)
    ) THEN
        RETURN 'Ce pseudo n''est pas disponible.';
    END IF;

    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.verify_login_code(p_email text, p_code_hash text, p_guest_user_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(success boolean, result_user_id uuid, is_new_account boolean, upgraded_guest boolean, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
    v_now TIMESTAMPTZ;
    v_code RECORD;
    v_existing UUID;
    v_guest UUID;
    v_new UUID;
    v_max_attempts CONSTANT INT := 5;
BEGIN
    IF p_email IS NULL
       OR p_email <> LOWER(BTRIM(p_email))
       OR LENGTH(p_email) > 255
       OR p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        RAISE EXCEPTION 'Adresse e-mail invalide (normalisation requise).';
    END IF;

    IF p_code_hash IS NULL OR LENGTH(p_code_hash) NOT BETWEEN 32 AND 128 THEN
        RAISE EXCEPTION 'Empreinte de code invalide.';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(p_email, 0)
    );

    v_now := clock_timestamp();

    SELECT *
    INTO v_code
    FROM public.login_codes
    WHERE email = p_email
      AND consumed_at IS NULL
      AND expires_at > v_now
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY
        SELECT FALSE, NULL::UUID, FALSE, FALSE, 'Code invalide ou expiré.'::TEXT;
        RETURN;
    END IF;

    IF v_code.attempts >= v_max_attempts THEN
        RETURN QUERY
        SELECT FALSE, NULL::UUID, FALSE, FALSE,
               'Trop de tentatives. Demandez un nouveau code.'::TEXT;
        RETURN;
    END IF;

    IF v_code.code_hash <> p_code_hash THEN
        UPDATE public.login_codes
        SET attempts = attempts + 1
        WHERE id = v_code.id;

        RETURN QUERY
        SELECT FALSE, NULL::UUID, FALSE, FALSE, 'Code invalide ou expiré.'::TEXT;
        RETURN;
    END IF;

    -- Code correct : usage unique.
    UPDATE public.login_codes
    SET consumed_at = v_now
    WHERE id = v_code.id;

    -- Compte existant pour cette adresse : connexion.
    SELECT id
    INTO v_existing
    FROM public.users
    WHERE email = p_email
    FOR UPDATE;

    IF FOUND THEN
        UPDATE public.users
        SET email_verified_at = COALESCE(email_verified_at, v_now)
        WHERE id = v_existing;

        RETURN QUERY
        SELECT TRUE, v_existing, FALSE, FALSE, 'Connexion réussie.'::TEXT;
        RETURN;
    END IF;

    -- Promotion d'un invité.
    IF p_guest_user_id IS NOT NULL THEN
        SELECT id
        INTO v_guest
        FROM public.users
        WHERE id = p_guest_user_id
          AND is_guest
        FOR UPDATE;

        IF FOUND THEN
            -- Premier UPDATE : adresse et statut. Le déclencheur de
            -- changement d'adresse remet email_verified_at à NULL, d'où le
            -- second UPDATE.
            UPDATE public.users
            SET email = p_email,
                is_guest = FALSE,
                quota_limit_tokens = DEFAULT
            WHERE id = v_guest;

            UPDATE public.users
            SET email_verified_at = v_now
            WHERE id = v_guest;

            RETURN QUERY
            SELECT TRUE, v_guest, FALSE, TRUE, 'Compte invité relié à l''adresse.'::TEXT;
            RETURN;
        END IF;
    END IF;

    -- Nouveau compte.
    INSERT INTO public.users (email, is_guest, email_verified_at)
    VALUES (p_email, FALSE, v_now)
    RETURNING id INTO v_new;

    RETURN QUERY
    SELECT TRUE, v_new, TRUE, FALSE, 'Compte créé.'::TEXT;
END;
$function$;

CREATE OR REPLACE VIEW public."admin_revenue_by_country" AS
 SELECT COALESCE(country_code, '??'::character varying) AS country_code,
    currency,
    count(*) AS payments_count,
    count(DISTINCT user_id) AS paying_users,
    sum(amount_minor) AS revenue_minor
   FROM payments
  WHERE status::text = 'succeeded'::text
  GROUP BY (COALESCE(country_code, '??'::character varying)), currency;;

CREATE OR REPLACE VIEW public."admin_stats_by_country" AS
 SELECT COALESCE(country_code, '??'::character varying) AS country_code,
    count(*) AS users_total,
    count(*) FILTER (WHERE is_guest) AS guest_accounts,
    count(*) FILTER (WHERE NOT is_guest) AS linked_accounts,
    count(*) FILTER (WHERE onboarded_at IS NOT NULL) AS onboarded,
    count(*) FILTER (WHERE vip_until IS NOT NULL AND vip_until > clock_timestamp()) AS vip_active,
    count(*) FILTER (WHERE first_vip_at IS NOT NULL) AS ever_paid,
    round(100.0 * count(*) FILTER (WHERE first_vip_at IS NOT NULL)::numeric / NULLIF(count(*) FILTER (WHERE onboarded_at IS NOT NULL), 0)::numeric, 2) AS conversion_pct,
    count(*) FILTER (WHERE created_at > (clock_timestamp() - '30 days'::interval)) AS signups_30d
   FROM users
  GROUP BY (COALESCE(country_code, '??'::character varying));;

CREATE OR REPLACE VIEW public."admin_stats_by_language" AS
 SELECT COALESCE(language_code, '??'::character varying) AS language_code,
    count(*) AS users_total,
    count(*) FILTER (WHERE first_vip_at IS NOT NULL) AS ever_paid
   FROM users
  GROUP BY (COALESCE(language_code, '??'::character varying));;

CREATE OR REPLACE VIEW public."admin_usage_by_country" AS
 SELECT COALESCE(country_code, '??'::character varying) AS country_code,
    count(*) AS users_total,
    sum(requests_count) AS requests_this_month,
    sum(tokens_consumed) AS tokens_this_month
   FROM users
  GROUP BY (COALESCE(country_code, '??'::character varying));;

CREATE OR REPLACE VIEW public."public_characters" AS
 SELECT c.id,
    c.name,
    c.tagline,
        CASE
            WHEN c.avatar_status::text = 'approved'::text THEN c.avatar_url
            ELSE NULL::character varying
        END AS avatar_url,
    u.pseudonym AS creator_pseudonym,
    c.published_at
   FROM characters c
     JOIN users u ON u.id = c.owner_user_id
  WHERE c.visibility::text = 'public'::text AND c.status::text = 'active'::text AND u.pseudonym IS NOT NULL;;

DROP TRIGGER IF EXISTS "trg_characters_protect_system" ON public."characters";

CREATE TRIGGER trg_characters_protect_system BEFORE DELETE OR UPDATE ON characters FOR EACH ROW EXECUTE FUNCTION characters_protect_system();

DROP TRIGGER IF EXISTS "trg_characters_republish_guard" ON public."characters";

CREATE TRIGGER trg_characters_republish_guard BEFORE UPDATE OF name, tagline, personality_prompt, scenario, avatar_url ON characters FOR EACH ROW EXECUTE FUNCTION characters_republish_guard();

DROP TRIGGER IF EXISTS "trg_characters_updated_at" ON public."characters";

CREATE TRIGGER trg_characters_updated_at BEFORE UPDATE ON characters FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS "trg_conversations_character_guard" ON public."conversations";

CREATE TRIGGER trg_conversations_character_guard BEFORE INSERT OR UPDATE OF user_id, character_id ON conversations FOR EACH ROW EXECUTE FUNCTION conversations_character_guard();

DROP TRIGGER IF EXISTS "trg_conversations_updated_at" ON public."conversations";

CREATE TRIGGER trg_conversations_updated_at BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS "trg_messages_character_guard" ON public."messages";

CREATE TRIGGER trg_messages_character_guard BEFORE INSERT ON messages FOR EACH ROW EXECUTE FUNCTION messages_character_guard();

DROP TRIGGER IF EXISTS "trg_support_tickets_updated_at" ON public."support_tickets";

CREATE TRIGGER trg_support_tickets_updated_at BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS "trg_token_reservations_updated_at" ON public."token_reservations";

CREATE TRIGGER trg_token_reservations_updated_at BEFORE UPDATE ON token_reservations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS "trg_user_memories_updated_at" ON public."user_memories";

CREATE TRIGGER trg_user_memories_updated_at BEFORE UPDATE ON user_memories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS "trg_user_sessions_before_write" ON public."user_sessions";

CREATE TRIGGER trg_user_sessions_before_write BEFORE INSERT OR UPDATE ON user_sessions FOR EACH ROW EXECUTE FUNCTION user_sessions_before_write();

DROP TRIGGER IF EXISTS "trg_users_email_verification" ON public."users";

CREATE TRIGGER trg_users_email_verification BEFORE UPDATE OF email ON users FOR EACH ROW EXECUTE FUNCTION users_reset_email_verification();

DROP TRIGGER IF EXISTS "trg_users_updated_at" ON public."users";

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

INSERT INTO public.schema_migrations(version,description) VALUES ('0001','Schéma initial (database/schema.sql)') ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_migrations(version,description) VALUES ('0002','Personnages, VIP / crédits publicitaires, support') ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_migrations(version,description) VALUES ('0003','Comptes invités et connexion par code e-mail') ON CONFLICT (version) DO NOTHING;

INSERT INTO public.schema_migrations(version,description) VALUES ('0004','Onboarding, quotas en messages, VIP et paiements, personnages publics, statistiques pays') ON CONFLICT (version) DO NOTHING;


-- Manual community member badges (separate from account verification and VIP).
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


-- Successful share events used by the rolling community trend score.
CREATE TABLE IF NOT EXISTS public.community_post_share_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS community_post_share_events_post_created_idx
  ON public.community_post_share_events(post_id, created_at DESC);
