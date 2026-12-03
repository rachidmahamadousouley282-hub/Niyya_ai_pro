"use strict";

const express = require("express");
const { query } = require("../config/database");
const providerEngine = require("../engines/provider.engine");
const { sendAccountApprovalEmail } = require("../services/email.service");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.patch("/official-profile-avatar", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const body = req.body || {};
  const hasAvatar = Object.prototype.hasOwnProperty.call(body, "profileAvatarData");
  const removeAvatar = body.removeProfileAvatar === true;
  if (hasAvatar === removeAvatar) return res.status(400).json({ error: "Choisis une photo ou sa suppression." });
  if (hasAvatar && (typeof body.profileAvatarData !== "string" || body.profileAvatarData.length > 84000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(body.profileAvatarData))) {
    return res.status(400).json({ error: "La photo doit être un JPEG compressé de 60 Ko maximum." });
  }
  try {
    const result = await query(
      "UPDATE public.users SET profile_avatar_url = CASE WHEN $1::boolean THEN NULL ELSE $2::text END, updated_at = NOW() WHERE is_official = TRUE RETURNING id, pseudonym, profile_avatar_url",
      [removeAvatar, hasAvatar ? body.profileAvatarData : null]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Le compte officiel CHARIT.AI est introuvable." });
    return res.status(200).json({ success: true, account: result.rows[0] });
  } catch (error) {
    console.error("Erreur de photo du compte officiel :", error.message);
    return res.status(500).json({ error: "Impossible de modifier la photo du compte officiel." });
  }
});

const SYSTEM_CHARACTER_CATEGORIES = new Set(["original", "anime", "fantasy", "mystery", "comedy", "friendship", "adventure", "science-fiction"]);
router.get("/system-characters", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  try {
    const result = await query(`SELECT id, name, tagline, category, avatar_url, created_at, updated_at FROM public.characters WHERE is_system = TRUE AND status = 'active' ORDER BY category ASC, name ASC`);
    return res.status(200).json({ success: true, characters: result.rows });
  } catch (error) {
    console.error("Erreur chargement catalogue système :", error.message);
    return res.status(500).json({ error: "Impossible de charger les créations CHARIT.AI." });
  }
});
router.patch("/system-characters/:id", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const id = req.params.id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return res.status(400).json({ error: "Identifiant de personnage invalide." });
  const category = req.body?.category, avatarData = req.body?.avatarData, removeAvatar = req.body?.removeAvatar === true;
  if (!SYSTEM_CHARACTER_CATEGORIES.has(category)) return res.status(400).json({ error: "Catégorie non prise en charge." });
  if (avatarData !== undefined && avatarData !== null && (typeof avatarData !== "string" || avatarData.length > 280000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(avatarData))) {
    return res.status(400).json({ error: "La photo doit être un JPEG compressé de 200 Ko maximum." });
  }
  try {
    const result = await query(`UPDATE public.characters SET category=$2, avatar_url=CASE WHEN $4::boolean THEN NULL WHEN $3::text IS NOT NULL THEN $3 ELSE avatar_url END, avatar_status=CASE WHEN $4::boolean THEN 'none' WHEN $3::text IS NOT NULL THEN 'approved' ELSE avatar_status END, updated_at=NOW() WHERE id=$1 AND is_system=TRUE AND status='active' RETURNING id,name,tagline,category,avatar_url,updated_at`, [id, category, avatarData || null, removeAvatar]);
    if (!result.rows.length) return res.status(404).json({ error: "Création CHARIT.AI introuvable." });
    return res.status(200).json({ success: true, character: result.rows[0] });
  } catch (error) {
    console.error("Erreur modification création CHARIT.AI :", error.message);
    return res.status(500).json({ error: "Impossible d’enregistrer cette création." });
  }
});



router.get("/character-analytics", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  }

  const requestedDays = Number(req.query.days || 30);
  const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;

  try {
    const summary = await query(
      `SELECT
         (SELECT COUNT(*)::bigint FROM public.character_view_events
          WHERE view_date >= CURRENT_DATE - ($1::integer - 1)) AS views,
         (SELECT COUNT(*)::bigint FROM public.user_favorite_characters f
          JOIN public.characters c ON c.id = f.character_id
          WHERE f.created_at >= NOW() - ($1::integer * INTERVAL '1 day')
            AND c.status = 'active'
            AND (c.is_system = TRUE OR (c.visibility = 'public' AND c.publication_status = 'approved'))) AS likes,
         (SELECT COUNT(*)::bigint FROM public.conversations conv
          JOIN public.characters c ON c.id = conv.character_id
          WHERE conv.created_at >= NOW() - ($1::integer * INTERVAL '1 day')
            AND c.status = 'active'
            AND (c.is_system = TRUE OR (c.visibility = 'public' AND c.publication_status = 'approved'))) AS conversations_started,
         (SELECT COUNT(*)::bigint FROM public.characters c
          WHERE c.status = 'active'
            AND (c.is_system = TRUE OR (c.visibility = 'public' AND c.publication_status = 'approved'))) AS public_characters`,
      [days]
    );

    const topCharacters = await query(
      `SELECT c.id, c.name, c.category,
         (SELECT COUNT(*)::bigint FROM public.character_view_events v
          WHERE v.character_id = c.id
            AND v.view_date >= CURRENT_DATE - ($1::integer - 1)) AS views,
         (SELECT COUNT(*)::bigint FROM public.user_favorite_characters f
          WHERE f.character_id = c.id
            AND f.created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS likes,
         (SELECT COUNT(*)::bigint FROM public.conversations conv
          WHERE conv.character_id = c.id
            AND conv.created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS conversations_started
       FROM public.characters c
       WHERE c.status = 'active'
         AND (c.is_system = TRUE OR (c.visibility = 'public' AND c.publication_status = 'approved'))
       ORDER BY views DESC, likes DESC, conversations_started DESC, c.name ASC
       LIMIT 25`,
      [days]
    );

    const dailyViews = await query(
      `SELECT view_date AS day, COUNT(*)::bigint AS count
       FROM public.character_view_events
       WHERE view_date >= CURRENT_DATE - ($1::integer - 1)
       GROUP BY view_date ORDER BY view_date ASC`,
      [days]
    );

    const dailyLikes = await query(
      `SELECT f.created_at::date AS day, COUNT(*)::bigint AS count
       FROM public.user_favorite_characters f
       JOIN public.characters c ON c.id = f.character_id
       WHERE f.created_at >= NOW() - ($1::integer * INTERVAL '1 day')
         AND c.status = 'active'
         AND (c.is_system = TRUE OR (c.visibility = 'public' AND c.publication_status = 'approved'))
       GROUP BY f.created_at::date ORDER BY f.created_at::date ASC`,
      [days]
    );

    const dailyConversations = await query(
      `SELECT conv.created_at::date AS day, COUNT(*)::bigint AS count
       FROM public.conversations conv
       JOIN public.characters c ON c.id = conv.character_id
       WHERE conv.created_at >= NOW() - ($1::integer * INTERVAL '1 day')
         AND c.status = 'active'
         AND (c.is_system = TRUE OR (c.visibility = 'public' AND c.publication_status = 'approved'))
       GROUP BY conv.created_at::date ORDER BY conv.created_at::date ASC`,
      [days]
    );

    return res.status(200).json({
      success: true,
      periodDays: days,
      summary: summary.rows[0] || {},
      topCharacters: topCharacters.rows,
      daily: {
        views: dailyViews.rows,
        likes: dailyLikes.rows,
        conversations: dailyConversations.rows
      }
    });
  } catch (error) {
    console.error("Erreur des statistiques personnages :", error.message);
    return res.status(500).json({ error: "Impossible de charger les statistiques des personnages." });
  }
});

router.get("/platform-analytics", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const requestedDays = Number(req.query.days || 30);
  const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
  try {
    const result = await query(`
      WITH active_users AS (
        SELECT conv.user_id FROM public.conversations conv
        WHERE conv.created_at >= NOW() - ($1::integer * INTERVAL '1 day')
        UNION
        SELECT conv.user_id FROM public.messages m
        JOIN public.conversations conv ON conv.id = m.conversation_id
        WHERE m.created_at >= NOW() - ($1::integer * INTERVAL '1 day') AND m.role = 'user'
        UNION
        SELECT p.author_user_id FROM public.community_posts p
        WHERE p.created_at >= NOW() - ($1::integer * INTERVAL '1 day') AND p.status = 'published'
        UNION
        SELECT c.author_user_id FROM public.community_comments c
        WHERE c.created_at >= NOW() - ($1::integer * INTERVAL '1 day') AND c.status = 'published'
        UNION
        SELECT l.user_id FROM public.community_post_likes l
        WHERE l.created_at >= NOW() - ($1::integer * INTERVAL '1 day')
      )
      SELECT
        (SELECT COUNT(*)::bigint FROM public.users WHERE is_guest = FALSE) AS members_total,
        (SELECT COUNT(*)::bigint FROM public.users WHERE is_guest = FALSE AND created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS new_members_period,
        (SELECT COUNT(DISTINCT a.user_id)::bigint FROM active_users a JOIN public.users u ON u.id = a.user_id WHERE u.is_guest = FALSE) AS active_members,
        (SELECT COUNT(DISTINCT a.user_id)::bigint FROM active_users a JOIN public.users u ON u.id = a.user_id WHERE u.is_guest = FALSE AND u.created_at < NOW() - ($1::integer * INTERVAL '1 day')) AS returning_members_period,
        (SELECT COUNT(*)::bigint FROM public.conversations) AS conversations_total,
        (SELECT COUNT(*)::bigint FROM public.conversations WHERE created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS conversations_period,
        (SELECT COUNT(*)::bigint FROM public.messages) AS messages_total,
        (SELECT COUNT(*)::bigint FROM public.messages m JOIN public.conversations conv ON conv.id = m.conversation_id JOIN public.users u ON u.id = conv.user_id WHERE u.is_guest = FALSE AND m.created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS messages_period,
        (SELECT COUNT(*)::bigint FROM public.community_posts WHERE status = 'published') AS posts_total,
        (SELECT COUNT(*)::bigint FROM public.community_posts WHERE status = 'published' AND created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS posts_period,
        (SELECT COUNT(*)::bigint FROM public.community_comments WHERE status = 'published') AS comments_total,
        (SELECT COUNT(*)::bigint FROM public.community_comments WHERE status = 'published' AND created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS comments_period,
        (SELECT COUNT(*)::bigint FROM public.community_post_likes) AS likes_total,
        (SELECT COUNT(*)::bigint FROM public.community_post_likes WHERE created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS likes_period,
        (SELECT COUNT(*)::bigint FROM public.community_follows WHERE created_at >= NOW() - ($1::integer * INTERVAL '1 day')) AS follows_period,
        (SELECT COUNT(*)::bigint FROM public.community_follows) AS follows_total,
        (SELECT COUNT(*)::bigint FROM public.character_view_events) AS character_views_total
    `, [days]);
    const [dailyMembers, dailyMessages, dailyPosts, dailyComments, dailyLikes, dailyFollows, dailyConversations, dailyActiveMembers] = await Promise.all([
      query("SELECT created_at::date AS day, COUNT(*)::bigint AS count FROM public.users WHERE is_guest = FALSE AND created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY created_at::date ORDER BY created_at::date ASC", [days]),
      query("SELECT m.created_at::date AS day, COUNT(*)::bigint AS count FROM public.messages m JOIN public.conversations conv ON conv.id = m.conversation_id JOIN public.users u ON u.id = conv.user_id WHERE u.is_guest = FALSE AND m.created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY m.created_at::date ORDER BY m.created_at::date ASC", [days]),
      query("SELECT created_at::date AS day, COUNT(*)::bigint AS count FROM public.community_posts WHERE status = 'published' AND created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY created_at::date ORDER BY created_at::date ASC", [days]),
      query("SELECT created_at::date AS day, COUNT(*)::bigint AS count FROM public.community_comments WHERE status = 'published' AND created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY created_at::date ORDER BY created_at::date ASC", [days]),
      query("SELECT created_at::date AS day, COUNT(*)::bigint AS count FROM public.community_post_likes WHERE created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY created_at::date ORDER BY created_at::date ASC", [days]),
      query("SELECT created_at::date AS day, COUNT(*)::bigint AS count FROM public.community_follows WHERE created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY created_at::date ORDER BY created_at::date ASC", [days]),
      query("SELECT created_at::date AS day, COUNT(*)::bigint AS count FROM public.conversations WHERE created_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY created_at::date ORDER BY created_at::date ASC", [days]),
      query(`WITH actions AS (
        SELECT conv.user_id, conv.created_at::date AS day FROM public.conversations conv WHERE conv.created_at >= CURRENT_DATE - ($1::integer - 1)
        UNION ALL
        SELECT conv.user_id, m.created_at::date AS day FROM public.messages m JOIN public.conversations conv ON conv.id = m.conversation_id WHERE m.role = 'user' AND m.created_at >= CURRENT_DATE - ($1::integer - 1)
        UNION ALL
        SELECT p.author_user_id, p.created_at::date FROM public.community_posts p WHERE p.status = 'published' AND p.created_at >= CURRENT_DATE - ($1::integer - 1)
        UNION ALL
        SELECT c.author_user_id, c.created_at::date FROM public.community_comments c WHERE c.status = 'published' AND c.created_at >= CURRENT_DATE - ($1::integer - 1)
        UNION ALL
        SELECT l.user_id, l.created_at::date FROM public.community_post_likes l WHERE l.created_at >= CURRENT_DATE - ($1::integer - 1)
      )
      SELECT actions.day, COUNT(DISTINCT actions.user_id)::bigint AS count
      FROM actions JOIN public.users u ON u.id = actions.user_id
      WHERE u.is_guest = FALSE GROUP BY actions.day ORDER BY actions.day ASC`, [days])
    ]);
    return res.status(200).json({
      success: true,
      periodDays: days,
      totals: result.rows[0] || {},
      daily: {
        registrations: dailyMembers.rows, messages: dailyMessages.rows, posts: dailyPosts.rows,
        comments: dailyComments.rows, likes: dailyLikes.rows, follows: dailyFollows.rows,
        conversations: dailyConversations.rows, activeMembers: dailyActiveMembers.rows
      },
      measurement: { siteVisits: false, timeSpent: false }
    });
  } catch (error) {
    console.error("Erreur des statistiques globales :", error.message);
    return res.status(500).json({ error: "Impossible de charger les statistiques globales." });
  }
});

router.get("/site-traffic", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const requestedDays = Number(req.query.days || 30);
  const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
  try {
    const [current, previous, daily, pages] = await Promise.all([
      query("SELECT COUNT(*)::bigint AS page_views, COUNT(DISTINCT visitor_key_hash)::bigint AS unique_visitors FROM public.site_analytics_events WHERE occurred_at >= NOW() - ($1::integer * INTERVAL '1 day')", [days]),
      query("SELECT COUNT(*)::bigint AS page_views, COUNT(DISTINCT visitor_key_hash)::bigint AS unique_visitors FROM public.site_analytics_events WHERE occurred_at >= NOW() - (($1::integer * 2) * INTERVAL '1 day') AND occurred_at < NOW() - ($1::integer * INTERVAL '1 day')", [days]),
      query("SELECT occurred_at::date AS day, COUNT(*)::bigint AS page_views, COUNT(DISTINCT visitor_key_hash)::bigint AS unique_visitors FROM public.site_analytics_events WHERE occurred_at >= CURRENT_DATE - ($1::integer - 1) GROUP BY occurred_at::date ORDER BY occurred_at::date ASC", [days]),
      query("SELECT page_path, COUNT(*)::bigint AS page_views, COUNT(DISTINCT visitor_key_hash)::bigint AS unique_visitors FROM public.site_analytics_events WHERE occurred_at >= NOW() - ($1::integer * INTERVAL '1 day') GROUP BY page_path ORDER BY page_views DESC, page_path ASC LIMIT 15", [days])
    ]);
    const now = current.rows[0] || {}, before = previous.rows[0] || {};
    const percent = (a, b) => Number(b || 0) === 0
      ? (Number(a || 0) > 0 ? null : 0)
      : Math.round(((Number(a || 0) - Number(b || 0)) / Number(b)) * 1000) / 10;
    return res.status(200).json({
      success: true, periodDays: days, current: now, previous: before,
      growth: { pageViewsPercent: percent(now.page_views, before.page_views), uniqueVisitorsPercent: percent(now.unique_visitors, before.unique_visitors) },
      daily: daily.rows, pages: pages.rows,
      tracking: { startedAt: "after-deployment", storesIp: false, storesUserAgent: false }
    });
  } catch (error) {
    console.error("Erreur des statistiques de fréquentation :", error.message);
    return res.status(500).json({ error: "Impossible de charger les statistiques de fréquentation." });
  }
});

router.get("/official/announcements", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à l'équipe CHARIT.AI." });
  }
  try {
    const result = await query(
      "SELECT p.id, p.body, (p.media_data IS NOT NULL) AS has_image, p.media_mime, p.created_at FROM public.community_posts p " +
      "JOIN public.users u ON u.id = p.author_user_id " +
      "WHERE u.is_official = TRUE AND p.status = 'published' " +
      "ORDER BY p.created_at DESC LIMIT 30"
    );
    return res.status(200).json({ success: true, announcements: result.rows });
  } catch (error) {
    console.error("Erreur de lecture des annonces officielles :", error.message);
    return res.status(500).json({ error: "Impossible de charger les annonces officielles." });
  }
});

router.post("/official/announcements", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à l'équipe CHARIT.AI." });
  }
  const origin = req.get("origin");
  const host = req.get("host");
  try {
    if (!origin || !host || new URL(origin).host !== host) {
      return res.status(403).json({ error: "Origine de requête non autorisée." });
    }
  } catch {
    return res.status(403).json({ error: "Origine de requête invalide." });
  }
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  let image = null;
  if (req.body && req.body.image) {
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(req.body.image);
    if (!match) return res.status(400).json({ error: "Image invalide. Formats acceptés : JPG, PNG ou WebP." });
    const imageBytes = Buffer.from(match[2], "base64");
    if (!imageBytes.length || imageBytes.length > 1500000) return res.status(413).json({ error: "L'image doit faire 1,5 Mo maximum après compression." });
    const signatures = {
      "image/jpeg": imageBytes[0] === 0xff && imageBytes[1] === 0xd8,
      "image/png": imageBytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),
      "image/webp": imageBytes.toString("ascii",0,4) === "RIFF" && imageBytes.toString("ascii",8,12) === "WEBP"
    };
    if (!signatures[match[1]]) return res.status(400).json({ error: "Le fichier ne correspond pas à son format déclaré." });
    image = { data: imageBytes, mime: match[1] };
  }
  if ((body.length < 2 && !image) || body.length > 600) {
    return res.status(400).json({ error: "Ajoute un texte (2 à 600 caractères) ou une image à l'annonce." });
  }
  try {
    const result = await query(
      "INSERT INTO public.community_posts (author_user_id, body, visibility, media_data, media_mime, status) " +
      "SELECT id, $1, 'public', $2, $3, 'published' FROM public.users WHERE is_official = TRUE " +
      "RETURNING id, body, visibility, status, (media_data IS NOT NULL) AS has_image, media_mime, created_at",
      [body, image ? image.data : null, image ? image.mime : null]
    );
    if (!result.rows.length) return res.status(503).json({ error: "Le compte officiel n'est pas disponible." });
    return res.status(201).json({ success: true, post: result.rows[0] });
  } catch (error) {
    console.error("Erreur de publication officielle :", error.message);
    return res.status(500).json({ error: "Impossible de publier l'annonce." });
  }
});



router.get("/registrations", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  }
  try {
    const result = await query(
      `SELECT id, email, email_verified_at, pseudonym, age_band, country_code,
              language_code, created_at, onboarded_at, verification_status
       FROM public.users
       WHERE is_guest = FALSE AND role = 'user'
         AND is_verified = FALSE AND verification_status IN ('none', 'pending')
       ORDER BY created_at ASC
       LIMIT 100`
    );
    return res.status(200).json({ success: true, registrations: result.rows });
  } catch (error) {
    console.error("Erreur de lecture de la file d’inscription :", error.message);
    return res.status(500).json({ error: "Impossible de charger les profils à examiner." });
  }
});

router.patch("/registrations/:id", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  }
  const origin = req.get("origin");
  const host = req.get("host");
  try {
    if (!origin || !host || new URL(origin).host !== host) {
      return res.status(403).json({ error: "Origine de requête non autorisée." });
    }
  } catch {
    return res.status(403).json({ error: "Origine de requête invalide." });
  }
  const id = String(req.params.id || "");
  const decision = req.body?.decision;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({ error: "Identifiant de profil invalide." });
  }
  if (!["approved", "rejected"].includes(decision)) {
    return res.status(400).json({ error: "Choisis une décision valide." });
  }
  try {
    const result = await query(
      `WITH updated AS (
         UPDATE public.users
         SET verification_status = $2, updated_at = NOW()
         WHERE id = $1 AND is_guest = FALSE AND role = 'user' AND onboarded_at IS NOT NULL
         RETURNING id, email, pseudonym, verification_status, is_verified
       ), notified AS (
         INSERT INTO public.community_notifications (recipient_user_id, actor_user_id, event_type)
         SELECT id, $3, $4 FROM updated
         RETURNING recipient_user_id
       )
       SELECT updated.* FROM updated LEFT JOIN notified ON notified.recipient_user_id = updated.id`,
      [id, decision, req.user.id, decision === "approved" ? "account_approved" : "account_rejected"]
    );
    if (!result.rows.length) {
      return res.status(404).json({ error: "Ce profil est introuvable ou ne peut pas être examiné." });
    }
    let emailResult = { sent: false, reason: "not_applicable" };
    if (decision === "approved" && result.rows[0].email) {
      try {
        emailResult = await sendAccountApprovalEmail({
          email: result.rows[0].email,
          pseudonym: result.rows[0].pseudonym
        });
      } catch (emailError) {
        console.error("E-mail d'approbation non envoyé :", emailError.message);
        emailResult = { sent: false, reason: "send_failed" };
      }
    }
    return res.status(200).json({
      success: true,
      registration: result.rows[0],
      emailSent: emailResult.sent,
      emailReason: emailResult.reason
    });
  } catch (error) {
    console.error("Erreur de décision d’inscription :", error.message);
    return res.status(500).json({ error: "Impossible d’enregistrer cette décision." });
  }
});


router.get("/member-badges", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const search = String(req.query.search || "").trim().replace(/^@/, "");
  if (search.length < 2 || search.length > 30) return res.status(400).json({ error: "Saisis au moins 2 caractères du pseudo." });
  try {
    const result = await query(
      "SELECT u.id,u.pseudonym,(b.user_id IS NOT NULL AND b.revoked_at IS NULL AND (b.expires_at IS NULL OR b.expires_at>NOW())) AS has_badge,b.expires_at,b.granted_at " +
      "FROM public.users u LEFT JOIN public.community_member_badges b ON b.user_id=u.id " +
      "WHERE u.is_guest=FALSE AND u.role='user' AND u.onboarded_at IS NOT NULL AND u.pseudonym ILIKE $1 " +
      "ORDER BY CASE WHEN lower(u.pseudonym)=lower($2) THEN 0 ELSE 1 END,u.pseudonym ASC LIMIT 20",
      ["%" + search + "%", search]
    );
    return res.status(200).json({ success:true, members:result.rows });
  } catch (error) {
    console.error("Erreur recherche badges :", error.message);
    return res.status(500).json({ error:"Impossible de rechercher les membres." });
  }
});

router.get("/member-badges/:id/history", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const id=String(req.params.id||"");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return res.status(400).json({error:"Identifiant de membre invalide."});
  try {
    const result=await query("SELECT h.action,h.duration_label,h.expires_at,h.created_at,actor.pseudonym AS actor_name FROM public.community_member_badge_history h LEFT JOIN public.users actor ON actor.id=h.actor_user_id WHERE h.user_id=$1 ORDER BY h.created_at DESC LIMIT 50",[id]);
    return res.status(200).json({success:true,history:result.rows});
  } catch(error) {
    console.error("Erreur historique badges :",error.message);
    return res.status(500).json({error:"Impossible de charger l'historique des badges."});
  }
});

router.post("/member-badges/:id", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  const origin=req.get("origin"),host=req.get("host");
  try { if(!origin||!host||new URL(origin).host!==host) return res.status(403).json({error:"Origine de requête non autorisée."}); }
  catch { return res.status(403).json({error:"Origine de requête invalide."}); }
  const id=String(req.params.id||""), action=req.body?.action;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return res.status(400).json({error:"Identifiant de membre invalide."});
  if(!["grant","revoke"].includes(action)) return res.status(400).json({error:"Action de badge invalide."});
  try {
    const member=await query("SELECT id FROM public.users WHERE id=$1 AND is_guest=FALSE AND role='user' AND onboarded_at IS NOT NULL LIMIT 1",[id]);
    if(!member.rows.length) return res.status(404).json({error:"Membre introuvable."});
    if(action==="revoke") {
      const result=await query(
        "WITH revoked AS (UPDATE public.community_member_badges SET revoked_at=NOW() WHERE user_id=$1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>NOW()) RETURNING user_id, badge_key, expires_at), history AS (INSERT INTO public.community_member_badge_history(user_id,badge_key,action,duration_label,expires_at,actor_user_id) SELECT user_id,badge_key,'revoked','Retrait manuel',expires_at,$2 FROM revoked RETURNING id) SELECT (SELECT COUNT(*)::int FROM revoked) AS revoked",
        [id,req.user.id]
      );
      if(!result.rows[0].revoked) return res.status(409).json({error:"Ce membre n'a pas de badge actif à retirer."});
      return res.status(200).json({success:true,action:"revoked"});
    }
    const duration=req.body?.duration;
    let expiresAt=null, label="À vie";
    if(duration==="30d"){expiresAt=new Date(Date.now()+30*86400000).toISOString();label="30 jours";}
    else if(duration==="365d"){expiresAt=new Date(Date.now()+365*86400000).toISOString();label="365 jours";}
    else if(duration==="custom"){
      const date=String(req.body?.expiresOn||"");
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({error:"Choisis une date de fin valide."});
      expiresAt=new Date(date+"T23:59:59.000Z");
      if(!Number.isFinite(expiresAt.getTime())||expiresAt.getTime()<=Date.now()) return res.status(400).json({error:"La date de fin doit être dans le futur."});
      expiresAt=expiresAt.toISOString();label="Date personnalisée";
    } else if(duration!=="lifetime") return res.status(400).json({error:"Choisis une durée valide."});
    const result=await query(
      "WITH granted AS (INSERT INTO public.community_member_badges(user_id,badge_key,granted_by,granted_at,expires_at,revoked_at) VALUES($1,'special',$2,NOW(),$3,NULL) ON CONFLICT(user_id) DO UPDATE SET badge_key='special',granted_by=EXCLUDED.granted_by,granted_at=NOW(),expires_at=EXCLUDED.expires_at,revoked_at=NULL RETURNING user_id,badge_key,expires_at), history AS (INSERT INTO public.community_member_badge_history(user_id,badge_key,action,duration_label,expires_at,actor_user_id) SELECT user_id,badge_key,'granted',$4,expires_at,$2 FROM granted RETURNING id) SELECT user_id,expires_at FROM granted",
      [id,req.user.id,expiresAt,label]
    );
    return res.status(200).json({success:true,action:"granted",badge:result.rows[0]});
  } catch(error) {
    console.error("Erreur attribution badge :",error.message);
    return res.status(500).json({error:"Impossible de modifier le badge de ce membre."});
  }
});

module.exports = router;


router.get("/system-status", requireAuth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à la direction CHARIT.AI." });
  }
  try {
    const activeName = String(process.env.AI_PROVIDER || providerEngine.DEFAULT_PROVIDER).trim().toLowerCase();
    const available = providerEngine.getAvailableProviders();
    const selected = available.find(item => item.name === activeName);
    return res.status(200).json({
      success: true,
      ai: {
        provider: selected ? selected.name : "unknown",
        configured: Boolean(selected && selected.configured),
        mode: selected ? selected.mode : "disabled"
      }
    });
  } catch (error) {
    console.error("Erreur de diagnostic IA :", error.message);
    return res.status(500).json({ error: "Impossible de vérifier la configuration IA." });
  }
});
