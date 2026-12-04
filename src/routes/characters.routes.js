"use strict";

const express = require("express");
const { query } = require("../config/database");
const { requireAuth, optionalAuth } = require("../middleware/auth.middleware");
const safetyEngine = require("../engines/safety.engine");
const { publishCommunityEvent } = require("../services/community-events.service");
const { requireTeamPermission } = require("../middleware/team-permissions.middleware");
const { isSupportedUniverse } = require("../universes/registry");

const router = express.Router();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CATEGORIES = new Set(["original", "anime", "fantasy", "mystery", "comedy", "friendship", "adventure", "science-fiction"]);

const PUBLIC_CHARACTER_FIELDS = [
  "id", "slug", "universe_key", "name", "tagline", "avatar_url", "short_bio", "view_count", "like_count",
  "backstory", "profile_i18n", "personality_traits", "greeting",
  "category", "tags", "creator_pseudonym", "published_at", "created_at", "message_count"
];

function publicCharacter(character) {
  if (!character) return null;
  const result = {};
  for (const field of PUBLIC_CHARACTER_FIELDS) {
    if (character[field] !== undefined) result[field] = character[field];
  }
  return result;
}

function parsePagination(value, fallback, maximum) {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return null;
  return Math.min(parsed, maximum);
}

function cleanText(value, maxLength, field, minLength = 0) {
  if (typeof value !== "string") throw new Error(`Le champ ${field} est invalide.`);
  const cleaned = safetyEngine.sanitizeText(value, maxLength);
  if (cleaned.length < minLength || cleaned.length > maxLength) {
    throw new Error(`Le champ ${field} doit contenir entre ${minLength} et ${maxLength} caractères.`);
  }
  const risk = safetyEngine.detectCommunityRisk(cleaned);
  if (risk.action !== "allow") {
    throw new Error("Ce contenu contient des informations personnelles ou un élément qui nécessite une vérification. Modifie-le avant de continuer.");
  }
  return cleaned;
}

function cleanAvatarData(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 280000 ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    throw new Error("La photo doit être un JPEG compressé de 200 Ko maximum.");
  }
  return value;
}

function cleanList(value, maxItems, maxLength, field) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new Error(`La liste ${field} est invalide.`);
  }
  const unique = [...new Set(value.map(item => cleanText(item, maxLength, field, 1)))];
  return unique;
}

function requireNotPending(req, res, next) {
  if (["pending", "rejected"].includes(req.user?.verificationStatus)) {
    const rejected = req.user.verificationStatus === "rejected";
    return res.status(403).json({
      error: rejected
        ? "Ta demande d’accès à CHARIT.AI n’a pas été acceptée."
        : "Ton inscription est en attente de validation par l’équipe CHARIT.AI.",
      code: rejected ? "account_rejected" : "account_pending"
    });
  }
  return next();
}

function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  const host = req.get("host");
  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return res.status(403).json({ error: "Requête inter-origine refusée." });
  }
  if (!origin || !host) return res.status(403).json({ error: "Origine de requête non vérifiée." });
  try {
    const parsed = new URL(origin);
    if (parsed.host !== host || (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")) {
      return res.status(403).json({ error: "Origine de requête non autorisée." });
    }
  } catch {
    return res.status(403).json({ error: "Origine de requête invalide." });
  }
  return next();
}

async function requireCreatorReviewAccess(userId) {
  const result = await query(
    `SELECT onboarded_at, terms_accepted_at, pseudonym, age_band
     FROM public.users WHERE id = $1 LIMIT 1`,
    [userId]
  );
  const user = result.rows[0];
  return Boolean(user && user.onboarded_at && user.terms_accepted_at && user.pseudonym && user.age_band);
}

async function requireCreatorDraftAccess(userId) {
  const result = await query(
    `SELECT onboarded_at, terms_accepted_at, pseudonym, age_band
     FROM public.users WHERE id = $1 LIMIT 1`,
    [userId]
  );
  const user = result.rows[0];
  return Boolean(user && user.onboarded_at && user.terms_accepted_at && user.pseudonym && user.age_band);
}

function ownCharacter(character) {
  return {
    id: character.id,
    universe_key: character.universe_key || "characters",
    name: character.name,
    tagline: character.tagline,
    short_bio: character.short_bio,
    backstory: character.backstory,
    personality_prompt: character.personality_prompt,
    scenario: character.scenario,
    greeting: character.greeting,
    category: character.category,
    personality_traits: character.personality_traits,
    tags: character.tags,
    avatar_url: character.avatar_url,
    visibility: character.visibility,
    publication_status: character.publication_status,
    moderation_reason: character.moderation_reason || null,
    message_count: Number(character.message_count || 0),
    deletion_status: character.deletion_status || "none",
    deletion_requested_at: character.deletion_requested_at || null,
    deletion_decision_reason: character.deletion_decision_reason || null,
    created_at: character.created_at,
    updated_at: character.updated_at
  };
}

// GET /api/characters — personnages publics et système.
router.get("/", optionalAuth, requireNotPending, async (req, res) => {
  try {
    const limit = parsePagination(req.query.limit, 20, 50);
    const offset = parsePagination(req.query.offset, 0, 10000);
    if (limit === null || offset === null) {
      return res.status(400).json({ error: "Paramètres de pagination invalides." });
    }
    const result = await query(
      `SELECT * FROM (
         SELECT c.id, c.slug, c.universe_key, c.name, c.tagline, c.avatar_url, c.short_bio,
                (SELECT COUNT(*)::bigint FROM public.character_view_events v WHERE v.character_id = c.id) AS view_count,
                (SELECT COUNT(*)::bigint FROM public.user_favorite_characters f WHERE f.character_id = c.id) AS like_count,
                (SELECT COUNT(*)::bigint FROM public.conversations cv JOIN public.messages m ON m.conversation_id=cv.id AND m.role='user' WHERE cv.character_id=c.id) AS message_count,
                c.backstory, c.profile_i18n, c.personality_traits, c.greeting,
                c.category, c.tags, 'CHARIT.AI'::varchar AS creator_pseudonym,
                c.published_at, c.created_at
         FROM public.characters c
         WHERE c.is_system = TRUE AND c.status = 'active'
         UNION ALL
         SELECT c.id, c.slug, c.universe_key, c.name, c.tagline,
                CASE WHEN c.avatar_status = 'approved' THEN c.avatar_url ELSE NULL END AS avatar_url,
                c.short_bio,
                (SELECT COUNT(*)::bigint FROM public.character_view_events v WHERE v.character_id = c.id) AS view_count,
                (SELECT COUNT(*)::bigint FROM public.user_favorite_characters f WHERE f.character_id = c.id) AS like_count,
                (SELECT COUNT(*)::bigint FROM public.conversations cv JOIN public.messages m ON m.conversation_id=cv.id AND m.role='user' WHERE cv.character_id=c.id) AS message_count,
                c.backstory, c.profile_i18n, c.personality_traits,
                c.greeting, c.category, c.tags, u.pseudonym AS creator_pseudonym,
                c.published_at, c.created_at
         FROM public.characters c
         JOIN public.users u ON u.id = c.owner_user_id
         WHERE c.visibility = 'public' AND c.publication_status = 'approved'
           AND c.status = 'active' AND u.pseudonym IS NOT NULL
       ) AS discoverable
       ORDER BY published_at DESC NULLS LAST, name ASC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return res.status(200).json({ success: true, characters: result.rows.map(publicCharacter) });
  } catch (error) {
    console.error("Erreur de découverte des personnages :", error.message);
    return res.status(500).json({ error: "Impossible de charger les personnages." });
  }
});

// GET /api/characters/mine — brouillons et créations de l'utilisateur.
router.get("/mine", requireAuth, requireNotPending, async (req, res) => {
  try {
    const result = await query(
      `SELECT c.id, c.universe_key, c.name, c.tagline, c.short_bio, c.backstory, c.personality_prompt,
              c.scenario, c.greeting, c.category, c.personality_traits, c.tags, c.avatar_url,
              c.visibility, c.publication_status, c.moderation_reason, c.deletion_status, c.deletion_requested_at, c.deletion_decision_reason, c.created_at, c.updated_at,
              (SELECT COUNT(*)::bigint FROM public.conversations cv
               JOIN public.messages m ON m.conversation_id = cv.id AND m.role = 'user'
               WHERE cv.character_id = c.id) AS message_count
       FROM public.characters c
       WHERE c.owner_user_id = $1 AND c.is_system = FALSE AND c.status <> 'deleted'
       ORDER BY c.updated_at DESC LIMIT 50`,
      [req.user.id]
    );
    return res.status(200).json({ success: true, characters: result.rows.map(ownCharacter) });
  } catch (error) {
    console.error("Erreur de chargement des créations :", error.message);
    return res.status(500).json({ error: "Impossible de charger tes créations." });
  }
});

// GET /api/characters/submission-status — quota personnel sur 24 heures.
router.get("/submission-status",requireAuth,requireNotPending,async(req,res)=>{
  try{
    const result=await query(`SELECT COUNT(*)::integer AS used,MIN(submitted_at)+INTERVAL '24 hours' AS retry_at
      FROM public.character_submission_events WHERE user_id=$1 AND submitted_at>=NOW()-INTERVAL '24 hours'`,[req.user.id]);
    const used=Number(result.rows[0]?.used||0);
    return res.status(200).json({success:true,limit:2,used,remaining:Math.max(0,2-used),retryAt:used>=2?result.rows[0].retry_at:null,windowHours:24});
  }catch(error){console.error("Erreur du quota de publication :",error.message);return res.status(500).json({error:"Impossible de vérifier tes demandes de publication."});}
});


// POST /api/characters — crée un brouillon privé.
router.post("/", requireAuth, requireNotPending, requireSameOrigin, async (req, res) => {
  try {
    if (!await requireCreatorDraftAccess(req.user.id)) {
      return res.status(403).json({
        error: "Pour créer un personnage, termine d’abord ton profil : choisis un pseudonyme, indique ta tranche d’âge et accepte les conditions de CHARIT.AI.",
        code: "creator_onboarding_required"
      });
    }
    const body = req.body || {};
    const universeKey = body.universeKey === undefined ? "characters" : body.universeKey;
    if (!isSupportedUniverse(universeKey)) {
      return res.status(400).json({ error: "Univers invalide.", code: "invalid_universe" });
    }
    const name = cleanText(body.name, 40, "nom", 2);
    const tagline = cleanText(body.tagline, 100, "description courte", 3);
    const shortBio = cleanText(body.shortBio, 500, "présentation", 10);
    const backstory = cleanText(body.backstory, 3000, "histoire", 10);
    const personalityPrompt = cleanText(body.personalityPrompt, 4000, "personnalité", 10);
    const scenario = cleanText(body.scenario || "Un univers fictif et bienveillant.", 1000, "scénario", 5);
    const greeting = cleanText(body.greeting, 800, "message d'accueil", 2);
    const category = typeof body.category === "string" && CATEGORIES.has(body.category)
      ? body.category : "original";
    const traits = cleanList(body.traits, 8, 32, "traits de personnalité");
    const tags = cleanList(body.tags, 8, 24, "mots-clés");
    const avatarData = cleanAvatarData(body.avatarData);
    const result = await query(
      `INSERT INTO public.characters
        (owner_user_id, is_system, name, tagline, personality_prompt, scenario,
         visibility, publication_status, avatar_status, avatar_url, short_bio, backstory,
         personality_traits, greeting, category, tags, profile_i18n, universe_key)
       VALUES ($1, FALSE, $2, $3, $4, $5, 'private', 'none',
               CASE WHEN $12::text IS NULL THEN 'none' ELSE 'pending' END, $12,
               $6, $7, $8::text[], $9, $10, $11::text[], '{}'::jsonb, $13)
       RETURNING id, universe_key, name, tagline, short_bio, backstory, personality_prompt,
                 scenario, greeting, category, personality_traits, tags, avatar_url,
                 visibility, publication_status, created_at, updated_at`,
      [req.user.id, name, tagline, personalityPrompt, scenario, shortBio,
       backstory, traits, greeting, category, tags, avatarData, universeKey]
    );
    return res.status(201).json({
      success: true,
      character: ownCharacter(result.rows[0]),
      canSubmit: await requireCreatorReviewAccess(req.user.id)
    });
  } catch (error) {
    if (/champ|liste|contenu|caractères|photo/i.test(error.message || "")) {
      return res.status(400).json({ error: error.message });
    }
    console.error("Erreur de création de personnage :", error.message);
    return res.status(500).json({ error: "Impossible d'enregistrer ce personnage." });
  }
});

// PATCH /api/characters/:characterId — modifie un brouillon privé ou refusé.
router.patch("/:characterId", requireAuth, requireNotPending, requireSameOrigin, async (req, res) => {
  const { characterId } = req.params;
  if (!UUID_REGEX.test(characterId)) {
    return res.status(400).json({ error: "Identifiant de personnage invalide." });
  }
  try {
    if (!await requireCreatorDraftAccess(req.user.id)) {
      return res.status(403).json({
        error: "Termine ton inscription avant de modifier un personnage.",
        code: "creator_onboarding_required"
      });
    }
    const body = req.body || {};
    const name = cleanText(body.name, 40, "nom", 2);
    const tagline = cleanText(body.tagline, 100, "description courte", 3);
    const shortBio = cleanText(body.shortBio, 500, "présentation", 10);
    const backstory = cleanText(body.backstory, 3000, "histoire", 10);
    const personalityPrompt = cleanText(body.personalityPrompt, 4000, "personnalité", 10);
    const scenario = cleanText(body.scenario || "Un univers fictif et bienveillant.", 1000, "scénario", 5);
    const greeting = cleanText(body.greeting, 800, "message d'accueil", 2);
    const category = typeof body.category === "string" && CATEGORIES.has(body.category)
      ? body.category : "original";
    const traits = cleanList(body.traits, 8, 32, "traits de personnalité");
    const tags = cleanList(body.tags, 8, 24, "mots-clés");
    const avatarData = cleanAvatarData(body.avatarData);
    const result = await query(
      `WITH locked_user AS MATERIALIZED (
         SELECT id FROM public.users WHERE id=$2 FOR UPDATE
       ), usage AS MATERIALIZED (
         SELECT COUNT(e.id)::integer AS submission_count
         FROM locked_user lu LEFT JOIN public.character_submission_events e
           ON e.user_id=lu.id AND e.submitted_at>=NOW()-INTERVAL '24 hours'
       ), eligible AS MATERIALIZED (
         SELECT id,visibility AS previous_visibility,publication_status AS previous_publication_status
         FROM public.characters
         WHERE id=$1 AND owner_user_id=$2 AND is_system=FALSE AND status='active'
         FOR UPDATE
       ), updated AS (
         UPDATE public.characters c
         SET name = $3, tagline = $4, short_bio = $5, backstory = $6,
             personality_prompt = $7, scenario = $8, greeting = $9,
             category = $10, personality_traits = $11::text[], tags = $12::text[],
             avatar_url = CASE WHEN $14::boolean THEN NULL WHEN $13::text IS NOT NULL THEN $13 ELSE c.avatar_url END,
             avatar_status = CASE WHEN $14::boolean THEN 'none' WHEN $13::text IS NULL THEN c.avatar_status ELSE 'pending' END,
             visibility = CASE WHEN c.visibility='public' AND c.publication_status='approved' THEN 'private' ELSE c.visibility END,
             publication_status = CASE WHEN c.visibility='public' AND c.publication_status='approved' THEN 'pending' ELSE c.publication_status END,
             published_at = CASE WHEN c.visibility='public' AND c.publication_status='approved' THEN NULL ELSE c.published_at END,
             moderation_reason = NULL,
             updated_at = NOW()
         FROM locked_user lu, usage u, eligible e
         WHERE c.id=e.id AND c.owner_user_id=lu.id AND c.is_system=FALSE AND c.status='active' AND c.deletion_status <> 'pending'
           AND (
             (c.visibility='private' AND c.publication_status IN ('none','rejected'))
             OR (c.visibility='private' AND c.publication_status='pending' AND c.avatar_status='rejected')
             OR (c.visibility='public' AND c.publication_status='approved' AND u.submission_count<2)
           )
         RETURNING c.id,c.name,c.tagline,c.short_bio,c.backstory,c.personality_prompt,
                   c.scenario,c.greeting,c.category,c.personality_traits,c.tags,c.avatar_url,
                   c.visibility,c.publication_status,c.created_at,c.updated_at,
                   e.previous_visibility,e.previous_publication_status
       ), hidden_posts AS (
         UPDATE public.community_posts SET status='hidden',updated_at=NOW()
         WHERE character_id IN (SELECT id FROM updated WHERE publication_status='pending' AND visibility='private')
           AND status='published'
         RETURNING id
       ), recorded AS (
         INSERT INTO public.character_submission_events(user_id,character_id)
         SELECT $2,id FROM updated WHERE previous_visibility='public' AND previous_publication_status='approved'
         RETURNING character_id
       )
       SELECT * FROM updated`,
      [characterId, req.user.id, name, tagline, shortBio, backstory,
       personalityPrompt, scenario, greeting, category, traits, tags, avatarData, Boolean(body.removeAvatar)]
    );
    if (!result.rows.length) {
      const quota = await query(
        `SELECT COUNT(*)::integer AS used, MIN(submitted_at)+INTERVAL '24 hours' AS retry_at
         FROM public.character_submission_events
         WHERE user_id=$2 AND submitted_at>=NOW()-INTERVAL '24 hours'
           AND EXISTS (SELECT 1 FROM public.characters WHERE id=$1 AND owner_user_id=$2 AND visibility='public' AND publication_status='approved')`,
        [characterId, req.user.id]
      );
      if (Number(quota.rows[0]?.used || 0) >= 2) {
        return res.status(429).json({
          error: "Tu as déjà envoyé deux demandes en vérification sur les dernières 24 heures. Réessaie après la date indiquée.",
          code: "character_submission_daily_limit",
          retryAt: quota.rows[0].retry_at
        });
      }
      return res.status(409).json({
        error: "Ce personnage n'est pas modifiable : il est peut-être déjà en vérification ou inaccessible."
      });
    }
    return res.status(200).json({
      success: true,
      character: ownCharacter(result.rows[0]),
      canSubmit: await requireCreatorReviewAccess(req.user.id)
    });
  } catch (error) {
    if (/champ|liste|contenu|caractères|photo/i.test(error.message || "")) {
      return res.status(400).json({ error: error.message });
    }
    console.error("Erreur de modification de personnage :", error.message);
    return res.status(500).json({ error: "Impossible de modifier ce personnage." });
  }
});

// POST /api/characters/:characterId/submit — demande une validation avant publication.
router.post("/:characterId/submit", requireAuth, requireNotPending, requireSameOrigin, async (req, res) => {
  const { characterId } = req.params;
  if (!UUID_REGEX.test(characterId)) return res.status(400).json({ error: "Identifiant de personnage invalide." });
  try {
    if (!await requireCreatorReviewAccess(req.user.id)) {
      return res.status(403).json({ error: "Termine le parcours d'inscription autorisé avant de publier.", code: "creator_onboarding_required" });
    }
    const result = await query(
      `WITH locked_user AS MATERIALIZED (SELECT id FROM public.users WHERE id=$2 FOR UPDATE),
       usage AS MATERIALIZED (
         SELECT COUNT(e.id)::integer AS submission_count, MIN(e.submitted_at) AS oldest_submission
         FROM locked_user lu LEFT JOIN public.character_submission_events e
           ON e.user_id=lu.id AND e.submitted_at>=NOW()-INTERVAL '24 hours'
       ),
       updated AS (
         UPDATE public.characters c SET publication_status='pending',visibility='private',
           moderation_reason=NULL,updated_at=NOW()
         FROM locked_user lu,usage u
         WHERE c.id=$1 AND c.owner_user_id=lu.id AND c.is_system=FALSE
           AND c.status='active' AND c.deletion_status <> 'pending' AND c.publication_status IN ('none','rejected')
           AND u.submission_count<2
         RETURNING c.id,c.name,c.publication_status,c.visibility,c.updated_at
       ),
       recorded AS (INSERT INTO public.character_submission_events(user_id,character_id)
         SELECT $2,id FROM updated RETURNING character_id)
       SELECT 'submitted'::text AS outcome,u.id,u.name,u.publication_status,u.visibility,u.updated_at,
         NULL::timestamptz AS retry_at FROM updated u JOIN recorded r ON r.character_id=u.id
       UNION ALL
       SELECT 'daily_limit',NULL::uuid,NULL::varchar,NULL::varchar,NULL::varchar,NULL::timestamptz,
         oldest_submission+INTERVAL '24 hours' FROM usage WHERE submission_count>=2
       UNION ALL
       SELECT 'not_submittable',NULL::uuid,NULL::varchar,NULL::varchar,NULL::varchar,NULL::timestamptz,NULL::timestamptz
         FROM usage WHERE submission_count<2 AND NOT EXISTS(SELECT 1 FROM updated)`,
      [characterId,req.user.id]
    );
    const outcome=result.rows[0];
    if(!outcome||outcome.outcome==="not_submittable")return res.status(409).json({error:"Ce personnage est introuvable, déjà en cours de validation ou ne peut pas être soumis."});
    if(outcome.outcome==="daily_limit")return res.status(429).json({
      error:"Tu as déjà envoyé deux personnages en vérification sur les dernières 24 heures. Réessaie après la date indiquée.",
      code:"character_submission_daily_limit",retryAt:outcome.retry_at
    });
    return res.status(200).json({
      success:true,character:{id:outcome.id,name:outcome.name,publication_status:outcome.publication_status,visibility:outcome.visibility,updated_at:outcome.updated_at},
      message:"Demande envoyée. Le personnage restera privé pendant sa vérification.",submissionsPer24Hours:2
    });
  } catch (error) {
    console.error("Erreur de soumission du personnage :", error.message);
    return res.status(500).json({ error: "Impossible d'envoyer ce personnage en validation." });
  }
});

// GET /api/characters/moderation/pending — réservé à l'administration.
router.get("/moderation/pending", requireAuth, requireTeamPermission("characters.review"), async (req, res) => {
  try {
    const result = await query(
      `SELECT c.id,c.name,c.tagline,c.short_bio,c.backstory,c.personality_prompt,c.scenario,c.greeting,c.category,
              c.personality_traits,c.tags,c.created_at,c.avatar_status,
              CASE WHEN c.avatar_status='pending' THEN c.avatar_url ELSE NULL END AS avatar_url,
              (c.avatar_url IS NOT NULL) AS has_avatar,c.moderation_reason,u.pseudonym AS creator_pseudonym
       FROM public.characters c JOIN public.users u ON u.id = c.owner_user_id
       WHERE c.is_system = FALSE AND c.visibility = 'private'
         AND c.publication_status = 'pending' AND c.status = 'active' AND c.deletion_status <> 'pending'
       ORDER BY c.updated_at ASC LIMIT 100`
    );
    return res.status(200).json({ success: true, characters: result.rows });
  } catch (error) {
    console.error("Erreur de file de modération :", error.message);
    return res.status(500).json({ error: "Impossible de charger la file de modération." });
  }
});

// GET /api/characters/moderation/deletions — demandes de suppression à examiner.
router.get("/moderation/deletions", requireAuth, requireTeamPermission("characters.review"), async (req, res) => {
  try {
    const result = await query(
      `SELECT c.id,c.name,c.tagline,c.short_bio,c.category,c.created_at,c.deletion_requested_at,
              c.deletion_previous_visibility,u.pseudonym AS creator_pseudonym,
              (SELECT COUNT(*)::bigint FROM public.conversations cv JOIN public.messages m ON m.conversation_id=cv.id AND m.role='user' WHERE cv.character_id=c.id) AS message_count
       FROM public.characters c JOIN public.users u ON u.id=c.owner_user_id
       WHERE c.is_system=FALSE AND c.status='active' AND c.deletion_status='pending'
       ORDER BY c.deletion_requested_at ASC LIMIT 100`
    );
    return res.json({ success: true, characters: result.rows });
  } catch (error) {
    console.error("Erreur file de suppressions :", error.message);
    return res.status(500).json({ error: "Impossible de charger les demandes de suppression." });
  }
});

// PATCH /api/characters/:characterId/deletion-moderation — décision de l’équipe CHARIT.AI.
router.patch("/:characterId/deletion-moderation", requireAuth, requireTeamPermission("characters.review"), requireSameOrigin, async (req, res) => {
  const { characterId } = req.params;
  const decision = req.body && req.body.decision;
  const reason = typeof (req.body && req.body.reason) === "string" ? safetyEngine.sanitizeText(req.body.reason, 500).trim() : "";
  if (!UUID_REGEX.test(characterId) || !["approve", "reject"].includes(decision)) return res.status(400).json({ error: "Décision de suppression invalide." });
  if (decision === "reject" && (reason.length < 5 || reason.length > 500)) return res.status(400).json({ error: "Un motif de 5 à 500 caractères est obligatoire pour refuser la suppression." });
  try {
    const status = decision === "approve" ? "approved" : "rejected";
    const result = await query(
      `WITH decided AS (
         UPDATE public.characters SET
           deletion_status=$2::text, deletion_decided_at=NOW(), deletion_decided_by=$3, deletion_decision_reason=$4,
           status=CASE WHEN $2::text='approved' THEN 'deleted' ELSE 'active' END,
           deleted_at=CASE WHEN $2::text='approved' THEN NOW() ELSE NULL END,
           visibility=CASE WHEN $2::text='approved' THEN 'private' ELSE COALESCE(deletion_previous_visibility,'private') END,
           publication_status=CASE WHEN $2::text='approved' THEN 'none' ELSE publication_status END,
           published_at=CASE WHEN $2::text='approved' THEN NULL ELSE deletion_previous_published_at END,
           avatar_url=CASE WHEN $2::text='approved' THEN NULL ELSE avatar_url END,
           avatar_status=CASE WHEN $2::text='approved' THEN 'none' ELSE avatar_status END, updated_at=NOW()
         WHERE id=$1 AND deletion_status='pending' AND status='active'
         RETURNING id,owner_user_id,publication_status,deletion_previous_visibility
       ), updated_posts AS (
         UPDATE public.community_posts SET
           status=CASE WHEN $2::text='approved' THEN 'deleted'
             WHEN (SELECT deletion_previous_visibility FROM decided)='public'
               AND (SELECT publication_status FROM decided)='approved' THEN 'published'
             ELSE 'hidden' END, updated_at=NOW()
         WHERE character_id IN (SELECT id FROM decided)
           AND author_user_id=(SELECT owner_user_id FROM decided)
           AND status IN ('published','hidden','pending_review')
         RETURNING id
       ), notified AS (
         INSERT INTO public.community_notifications(recipient_user_id,actor_user_id,event_type,character_id,moderator_user_id)
         SELECT owner_user_id,$3,CASE WHEN $2::text='approved' THEN 'char_deletion_approved' ELSE 'char_deletion_rejected' END,id,$3 FROM decided
         RETURNING id
       )
       SELECT id,owner_user_id,publication_status FROM decided`,
      [characterId, status, req.user.id, reason || null]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Demande introuvable ou déjà traitée." });
    await publishCommunityEvent(null, "character_moderation");
    return res.json({ success: true, characterId, deletion_status: status });
  } catch (error) {
    console.error("Erreur décision suppression personnage :", error.message);
    return res.status(500).json({ error: "Impossible d’enregistrer cette décision." });
  }
});

// PATCH /api/characters/:characterId/avatar-moderation — validation séparée de la photo.
router.patch("/:characterId/avatar-moderation", requireAuth, requireTeamPermission("characters.review"), requireSameOrigin, async (req, res) => {
  const { characterId } = req.params;
  const decision = req.body && req.body.decision;
  if (!UUID_REGEX.test(characterId) || !["approve", "reject"].includes(decision)) {
    return res.status(400).json({ error: "Décision de photo invalide." });
  }
  try {
    const approved = decision === "approve";
    const result = approved
      ? await query(
          `WITH decided AS (
            UPDATE public.characters SET avatar_status='approved',updated_at=NOW()
            WHERE id=$1 AND is_system=FALSE AND status='active'
              AND visibility='private' AND publication_status='pending'
              AND avatar_status='pending' AND avatar_url IS NOT NULL AND deletion_status <> 'pending'
            RETURNING id,owner_user_id
          ), notified AS (
            INSERT INTO public.community_notifications(recipient_user_id,actor_user_id,moderator_user_id,event_type,character_id)
            SELECT owner_user_id,'00000000-0000-4000-8000-000000000015'::uuid,$2,'image_approved',id
            FROM decided RETURNING id
          )
          SELECT id FROM decided`,
          [characterId, req.user.id]
        )
      : await query(
          `WITH decided AS (
            UPDATE public.characters SET avatar_url=NULL,avatar_status='rejected',updated_at=NOW()
            WHERE id=$1 AND is_system=FALSE AND status='active'
              AND visibility='private' AND publication_status='pending'
              AND avatar_status='pending' AND avatar_url IS NOT NULL AND deletion_status <> 'pending'
            RETURNING id,owner_user_id
          ), notified AS (
            INSERT INTO public.community_notifications(recipient_user_id,actor_user_id,moderator_user_id,event_type,character_id)
            SELECT owner_user_id,'00000000-0000-4000-8000-000000000015'::uuid,$2,'image_rejected',id
            FROM decided RETURNING id
          )
          SELECT id FROM decided`,
          [characterId, req.user.id]
        );
    if (!result.rows.length) return res.status(404).json({ error: "Photo introuvable ou déjà traitée." });
    await publishCommunityEvent(null, "character_moderation");
    return res.status(200).json({ success: true, characterId, avatar_status: approved ? "approved" : "rejected" });
  } catch (error) {
    console.error("Erreur de validation de la photo du personnage :", error.message);
    return res.status(500).json({ error: "Impossible d'enregistrer cette décision sur la photo." });
  }
});

// PATCH /api/characters/:characterId/moderation — décision d'un administrateur.
router.patch("/:characterId/moderation", requireAuth, requireTeamPermission("characters.review"), requireSameOrigin, async (req, res) => {
  const { characterId } = req.params;
  const decision=req.body&&req.body.decision;
  const reason=typeof(req.body&&req.body.reason)==="string"?safetyEngine.sanitizeText(req.body.reason,500).trim():"";
  if(!UUID_REGEX.test(characterId)||!["approve","reject"].includes(decision))return res.status(400).json({error:"Décision de modération invalide."});
  if(decision==="reject"&&(reason.length<5||reason.length>500))return res.status(400).json({error:"Explique le refus en 5 à 500 caractères pour aider le créateur à corriger son personnage."});
  try{
    const approved=decision==="approve";
    // Use separate fixed SQL branches: publication_status may be an enum while
    // published_at logic previously forced PostgreSQL to infer one parameter
    // as both enum and text, causing "inconsistent types deduced for parameter $2".
    const result=approved
      ? await query(
          `WITH decided AS (
            UPDATE public.characters SET publication_status='approved',visibility='public',
              published_at=NOW(),moderation_reason=NULL,updated_at=NOW()
            WHERE id=$1 AND is_system=FALSE AND visibility='private'
              AND publication_status='pending' AND status='active' AND deletion_status <> 'pending' AND avatar_status <> 'pending'
            RETURNING id,owner_user_id,name,publication_status,visibility,published_at
          ), announced AS (
            INSERT INTO public.community_posts(author_user_id,body,visibility,status,post_type,character_id)
            SELECT owner_user_id,name,'public','published','character_created',id FROM decided
            ON CONFLICT (character_id) WHERE character_id IS NOT NULL
            DO UPDATE SET author_user_id=EXCLUDED.author_user_id,body=EXCLUDED.body,
              visibility='public',status='published',post_type='character_updated',
              created_at=NOW(),updated_at=NOW()
            RETURNING id
          ), notified AS (
            INSERT INTO public.community_notifications(recipient_user_id,actor_user_id,moderator_user_id,event_type,character_id)
            SELECT owner_user_id,'00000000-0000-4000-8000-000000000015'::uuid,$2,'char_approved',id FROM decided RETURNING id
          )
          SELECT d.id,d.owner_user_id,d.name,d.publication_status,d.visibility,d.published_at
          FROM decided d LEFT JOIN notified n ON TRUE`,
          [characterId,req.user.id]
        )
      : await query(
          `WITH decided AS (
            UPDATE public.characters SET publication_status='rejected',visibility='private',
              published_at=NULL,moderation_reason=$2,
              avatar_url=CASE WHEN avatar_status='pending' THEN NULL ELSE avatar_url END,
              avatar_status=CASE WHEN avatar_status='pending' THEN 'rejected' ELSE avatar_status END,
              updated_at=NOW()
            WHERE id=$1 AND is_system=FALSE AND visibility='private'
              AND publication_status='pending' AND status='active' AND deletion_status <> 'pending'
            RETURNING id,owner_user_id,name,publication_status,visibility,published_at
          ), hidden_posts AS (
            UPDATE public.community_posts SET status='hidden',updated_at=NOW()
            WHERE character_id IN (SELECT id FROM decided) AND status='published'
            RETURNING id
          ), notified AS (
            INSERT INTO public.community_notifications(recipient_user_id,actor_user_id,moderator_user_id,event_type,character_id)
            SELECT owner_user_id,'00000000-0000-4000-8000-000000000015'::uuid,$3,'char_rejected',id FROM decided RETURNING id
          )
          SELECT d.id,d.owner_user_id,d.name,d.publication_status,d.visibility,d.published_at
          FROM decided d LEFT JOIN notified n ON TRUE`,
          [characterId,reason,req.user.id]
        );
    if(!result.rows.length){
      if(approved){
        const pendingAvatar=await query("SELECT id FROM public.characters WHERE id=$1 AND is_system=FALSE AND status='active' AND publication_status='pending' AND avatar_status='pending' LIMIT 1",[characterId]);
        if(pendingAvatar.rows.length)return res.status(409).json({error:"La photo du personnage doit être vérifiée séparément avant sa publication."});
      }
      return res.status(404).json({error:"Demande introuvable ou déjà traitée."});
    }
    await publishCommunityEvent(null,"character_moderation");
    const {owner_user_id,...character}=result.rows[0];
    return res.status(200).json({success:true,character});
  } catch (error) {
    console.error("Erreur de décision de modération :", error.message);
    return res.status(500).json({ error: "Impossible d'enregistrer cette décision." });
  }
});

// POST /api/characters/:characterId/view — comptabilise une consultation unique par utilisateur et par jour.
router.post("/:characterId/view", requireAuth, requireNotPending, requireSameOrigin, async (req, res) => {
  const { characterId } = req.params;
  if (!UUID_REGEX.test(characterId)) {
    return res.status(400).json({ error: "Identifiant de personnage invalide." });
  }
  try {
    const result = await query(
      `INSERT INTO public.character_view_events (user_id, character_id)
       SELECT $1, c.id
       FROM public.characters c
       WHERE c.id = $2 AND c.status = 'active'
         AND (c.is_system = TRUE OR
              (c.visibility = 'public' AND c.publication_status = 'approved'))
       ON CONFLICT (user_id, character_id, view_date) DO NOTHING
       RETURNING character_id`,
      [req.user.id, characterId]
    );
    if (!result.rows.length) {
      const accessible = await query(
        `SELECT id FROM public.characters
         WHERE id = $1 AND status = 'active'
           AND (is_system = TRUE OR (visibility = 'public' AND publication_status = 'approved')) LIMIT 1`,
        [characterId]
      );
      if (!accessible.rows.length) {
        return res.status(404).json({ error: "Personnage public introuvable." });
      }
    }
    return res.status(200).json({ success: true, counted: Boolean(result.rows.length) });
  } catch (error) {
    console.error("Erreur de comptage de consultation :", error.message);
    return res.status(500).json({ error: "Impossible d'enregistrer cette consultation." });
  }
});

// GET /api/characters/trending — classement multi-signal sur les 7 derniers jours.
router.get("/trending",optionalAuth,requireNotPending,async(req,res)=>{
  try{
    const result=await query(
      `WITH eligible AS (
        SELECT c.id,c.slug,c.universe_key,c.name,c.tagline,
          CASE WHEN c.is_system OR c.avatar_status='approved' THEN c.avatar_url ELSE NULL END AS avatar_url,
          c.short_bio,c.category,c.tags,c.is_system,c.published_at,
          CASE WHEN c.is_system THEN 'CHARIT.AI'::varchar ELSE u.pseudonym END AS creator_pseudonym
        FROM public.characters c LEFT JOIN public.users u ON u.id=c.owner_user_id
        WHERE c.status='active' AND c.deletion_status <> 'pending' AND (c.is_system=TRUE OR (c.visibility='public' AND c.publication_status='approved'))
      ), message_activity AS (
        SELECT cv.character_id,
          COUNT(m.id) FILTER(WHERE m.created_at>=NOW()-INTERVAL '7 days')::integer AS messages_7d,
          COUNT(DISTINCT cv.id) FILTER(WHERE m.created_at>=NOW()-INTERVAL '7 days')::integer AS conversations_7d,
          COUNT(DISTINCT cv.user_id) FILTER(WHERE m.created_at>=NOW()-INTERVAL '7 days')::integer AS users_7d,
          COUNT(DISTINCT cv.user_id)::integer AS total_users,
          COUNT(m.id) FILTER(WHERE m.created_at>=NOW()-INTERVAL '14 days' AND m.created_at<NOW()-INTERVAL '7 days')::integer AS messages_previous_7d,
          COUNT(m.id)::bigint AS message_count
        FROM public.conversations cv JOIN public.messages m ON m.conversation_id=cv.id
          AND m.role='user' GROUP BY cv.character_id
      ), view_activity AS (
        SELECT character_id,COUNT(*)::integer AS views_7d,COUNT(DISTINCT user_id)::integer AS unique_viewers_7d
        FROM public.character_view_events WHERE created_at>=NOW()-INTERVAL '7 days' GROUP BY character_id
      ), favorite_activity AS (
        SELECT character_id,COUNT(*)::integer AS favorites_7d FROM public.user_favorite_characters
        WHERE created_at>=NOW()-INTERVAL '7 days' GROUP BY character_id
      ), community_activity AS (
        SELECT p.character_id,
          COUNT(DISTINCT p.id) FILTER(WHERE p.created_at>=NOW()-INTERVAL '7 days')::integer AS community_posts_7d,
          COUNT(DISTINCT (l.user_id,l.post_id)) FILTER(WHERE l.created_at>=NOW()-INTERVAL '7 days')::integer AS community_likes_7d,
          COUNT(DISTINCT cm.id) FILTER(WHERE cm.created_at>=NOW()-INTERVAL '7 days')::integer AS community_comments_7d,
          COUNT(DISTINCT se.id) FILTER(WHERE se.created_at>=NOW()-INTERVAL '7 days')::integer AS community_shares_7d
        FROM public.community_posts p
        LEFT JOIN public.community_post_likes l ON l.post_id=p.id
        LEFT JOIN public.community_comments cm ON cm.post_id=p.id AND cm.status='published'
        LEFT JOIN public.community_post_share_events se ON se.post_id=p.id
        WHERE p.character_id IS NOT NULL AND p.status='published'
        GROUP BY p.character_id
      ), scored AS (
        SELECT e.*,COALESCE(m.messages_7d,0) AS messages_7d,COALESCE(m.conversations_7d,0) AS conversations_7d,
          COALESCE(m.users_7d,0) AS users_7d,COALESCE(m.total_users,0) AS total_users,
          COALESCE(m.messages_previous_7d,0) AS messages_previous_7d,
          COALESCE(m.message_count,0)::bigint AS message_count,
          COALESCE(v.views_7d,0) AS views_7d,COALESCE(v.unique_viewers_7d,0) AS unique_viewers_7d,
          COALESCE(f.favorites_7d,0) AS favorites_7d,
          COALESCE(ca.community_posts_7d,0) AS community_posts_7d,
          COALESCE(ca.community_likes_7d,0) AS community_likes_7d,
          COALESCE(ca.community_comments_7d,0) AS community_comments_7d,
          COALESCE(ca.community_shares_7d,0) AS community_shares_7d,
          (LEAST(COALESCE(m.messages_7d,0),100)*0.25
           +LEAST(COALESCE(m.conversations_7d,0),20)*4
           +LEAST(COALESCE(m.users_7d,0),50)*5
           +LEAST(COALESCE(v.views_7d,0),200)*0.15
           +LEAST(COALESCE(v.unique_viewers_7d,0),100)*2
           +LEAST(COALESCE(f.favorites_7d,0),50)*5
           +LEAST(COALESCE(ca.community_posts_7d,0),20)*2
           +LEAST(COALESCE(ca.community_likes_7d,0),100)*0.8
           +LEAST(COALESCE(ca.community_comments_7d,0),50)*1.2
           +LEAST(COALESCE(ca.community_shares_7d,0),50)*1.5
           +LEAST(GREATEST(COALESCE(m.messages_7d,0)-COALESCE(m.messages_previous_7d,0),0),100)*0.5)::numeric AS trend_score,
          CASE WHEN COALESCE(m.messages_previous_7d,0)=0 THEN NULL
            ELSE ROUND(((COALESCE(m.messages_7d,0)-m.messages_previous_7d)::numeric/m.messages_previous_7d::numeric)*100,1) END AS growth_pct
        FROM eligible e LEFT JOIN message_activity m ON m.character_id=e.id
          LEFT JOIN view_activity v ON v.character_id=e.id LEFT JOIN favorite_activity f ON f.character_id=e.id LEFT JOIN community_activity ca ON ca.character_id=e.id
      )
      SELECT * FROM (
        SELECT scored.*,ROW_NUMBER() OVER(PARTITION BY is_system ORDER BY trend_score DESC,users_7d DESC,favorites_7d DESC,published_at DESC NULLS LAST,name ASC) AS rank
        FROM scored
      ) ranked WHERE rank<=8 ORDER BY is_system DESC,rank ASC`
    );
    const map = row => ({
      ...publicCharacter(row),
      message_count:Number(row.message_count||0),messages_7d:Number(row.messages_7d||0),conversations_7d:Number(row.conversations_7d||0),
      users_7d:Number(row.users_7d||0),total_users:Number(row.total_users||0),views_7d:Number(row.views_7d||0),
      unique_viewers_7d:Number(row.unique_viewers_7d||0),favorites_7d:Number(row.favorites_7d||0),
      community_posts_7d:Number(row.community_posts_7d||0),community_likes_7d:Number(row.community_likes_7d||0),community_comments_7d:Number(row.community_comments_7d||0),community_shares_7d:Number(row.community_shares_7d||0),
      trend_score:Number(row.trend_score||0),growth_pct:row.growth_pct===null?null:Number(row.growth_pct),
      rank: Number(row.rank)
    });
    return res.status(200).json({
      success: true, period_days: 7, updated_at: new Date().toISOString(),
      trending: result.rows.filter(row => !row.is_system).map(map),
      official: result.rows.filter(row => row.is_system).map(map)
    });
  } catch (error) {
    console.error("Erreur de classement des tendances :", error.message);
    return res.status(500).json({ error: "Impossible de charger les tendances pour le moment." });
  }
});

// DELETE /api/characters/:characterId — suppression logique d'un personnage créé par l'utilisateur.
router.delete("/:characterId", requireAuth, requireNotPending, requireSameOrigin, async (req, res) => {
  try {
    const { characterId } = req.params;
    if (!UUID_REGEX.test(characterId)) return res.status(400).json({ error: "Identifiant de personnage invalide." });
    const result = await query(
      `WITH requested AS (
         UPDATE public.characters
         SET deletion_status='pending',deletion_requested_at=NOW(),deletion_decided_at=NULL,
             deletion_decided_by=NULL,deletion_decision_reason=NULL,
             deletion_previous_visibility=visibility,deletion_previous_published_at=published_at,
             visibility='private',published_at=NULL,updated_at=NOW()
         WHERE id=$1 AND owner_user_id=$2 AND is_system=FALSE AND status='active'
           AND deletion_status IN ('none','rejected')
         RETURNING id
       ), hidden_posts AS (
         UPDATE public.community_posts SET status='hidden',updated_at=NOW()
         WHERE character_id IN (SELECT id FROM requested) AND author_user_id=$2 AND status='published'
         RETURNING id
       ) SELECT id FROM requested`,
      [characterId, req.user.id]
    );
    if (!result.rows.length) {
      const existing = await query("SELECT deletion_status FROM public.characters WHERE id=$1 AND owner_user_id=$2 AND status='active' LIMIT 1", [characterId, req.user.id]);
      if (existing.rows[0]?.deletion_status === "pending") return res.json({ success: true, characterId, status: "pending", alreadyRequested: true });
      return res.status(404).json({ error: "Personnage introuvable ou déjà supprimé." });
    }
    await publishCommunityEvent(null, "character_moderation");
    return res.status(202).json({ success: true, characterId, status: "pending", message: "Ta demande a été envoyée à l’équipe CHARIT.AI pour vérification." });
  } catch (error) {
    console.error("Erreur de demande de suppression du personnage :", error.message);
    return res.status(500).json({ error: "Impossible d’envoyer cette demande pour le moment." });
  }
});
// GET /api/characters/:characterId — fiche publique ou personnage appartenant à l'utilisateur.
router.get("/:characterId", optionalAuth, requireNotPending, async (req, res) => {
  try {
    const { characterId } = req.params;
    if (!UUID_REGEX.test(characterId)) return res.status(400).json({ error: "Identifiant de personnage invalide." });
    const result = await query(
      `SELECT c.id, c.slug, c.universe_key, c.name, c.tagline,
              CASE WHEN c.is_system OR c.avatar_status = 'approved' THEN c.avatar_url ELSE NULL END AS avatar_url,
              c.short_bio,
              (SELECT COUNT(*)::bigint FROM public.character_view_events v WHERE v.character_id = c.id) AS view_count,
              (SELECT COUNT(*)::bigint FROM public.user_favorite_characters f WHERE f.character_id = c.id) AS like_count,
              (SELECT COUNT(*)::bigint FROM public.conversations cv JOIN public.messages m ON m.conversation_id=cv.id AND m.role='user' WHERE cv.character_id=c.id) AS message_count,
              c.backstory, c.profile_i18n, c.personality_traits,
              c.greeting, c.category, c.tags,
              CASE WHEN c.is_system THEN 'CHARIT.AI'::varchar ELSE u.pseudonym END AS creator_pseudonym,
              c.published_at, c.created_at
       FROM public.characters c LEFT JOIN public.users u ON u.id = c.owner_user_id
       WHERE c.id = $1 AND c.status = 'active' AND c.deletion_status <> 'pending'
         AND (c.is_system = TRUE
           OR (c.visibility = 'public' AND c.publication_status = 'approved')
           OR c.owner_user_id = $2)
       LIMIT 1`,
      [characterId, req.user ? req.user.id : null]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Personnage introuvable ou inaccessible." });
    return res.status(200).json({ success: true, character: publicCharacter(result.rows[0]) });
  } catch (error) {
    console.error("Erreur de consultation du personnage :", error.message);
    return res.status(500).json({ error: "Impossible de charger ce personnage." });
  }
});

module.exports = router;
