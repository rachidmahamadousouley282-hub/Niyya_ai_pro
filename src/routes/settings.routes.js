"use strict";

const express = require("express");
const { query } = require("../config/database");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();
const LANGUAGES = new Set(["fr", "en", "es", "ar", "de", "pt"]);
const RESPONSE_LENGTHS = new Set(["short", "normal", "long"]);

function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  const host = req.get("host");
  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return res.status(403).json({ error: "Requête inter-origine refusée." });
  }
  if (!origin || !host) return res.status(403).json({ error: "Origine non vérifiée." });
  try {
    const parsed = new URL(origin);
    if (parsed.host !== host || (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")) {
      return res.status(403).json({ error: "Origine non autorisée." });
    }
  } catch {
    return res.status(403).json({ error: "Origine invalide." });
  }
  return next();
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const result = await query(
      "SELECT language_code, response_length, thinking_pause, memory_enabled FROM public.users WHERE id = $1 LIMIT 1",
      [req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Compte introuvable." });
    const row = result.rows[0];
    return res.status(200).json({
      success: true,
      settings: {
        language: LANGUAGES.has(row.language_code) ? row.language_code : "en",
        responseLength: RESPONSE_LENGTHS.has(row.response_length) ? row.response_length : "normal",
        thinkingPause: row.thinking_pause !== false,
        memoryEnabled: row.memory_enabled !== false
      }
    });
  } catch (error) {
    console.error("Erreur lecture paramètres :", error.message);
    return res.status(500).json({ error: "Impossible de charger les paramètres." });
  }
});

router.patch("/", requireAuth, requireSameOrigin, async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const updates = [];
  const values = [];
  const add = (column, value) => {
    values.push(value);
    updates.push(column + " = $" + values.length);
  };

  if (Object.prototype.hasOwnProperty.call(body, "language")) {
    if (!LANGUAGES.has(body.language)) return res.status(400).json({ error: "Langue non prise en charge." });
    add("language_code", body.language);
  }
  if (Object.prototype.hasOwnProperty.call(body, "responseLength")) {
    if (!RESPONSE_LENGTHS.has(body.responseLength)) return res.status(400).json({ error: "Longueur de réponse invalide." });
    add("response_length", body.responseLength);
  }
  if (Object.prototype.hasOwnProperty.call(body, "memoryEnabled")) {
    if (typeof body.memoryEnabled !== "boolean") return res.status(400).json({ error: "Préférence mémoire invalide." });
    add("memory_enabled", body.memoryEnabled);
  }
  if (Object.prototype.hasOwnProperty.call(body, "thinkingPause")) {
    if (typeof body.thinkingPause !== "boolean") return res.status(400).json({ error: "Préférence de pause invalide." });
    add("thinking_pause", body.thinkingPause);
  }
  if (!updates.length) return res.status(400).json({ error: "Aucun paramètre valide à enregistrer." });

  values.push(req.user.id);
  try {
    const result = await query(
      "UPDATE public.users SET " + updates.join(", ") + ", updated_at = NOW() WHERE id = $" + values.length +
      " RETURNING language_code, response_length, thinking_pause, memory_enabled",
      values
    );
    if (!result.rows.length) return res.status(404).json({ error: "Compte introuvable." });
    const row = result.rows[0];
    return res.status(200).json({
      success: true,
      settings: {
        language: LANGUAGES.has(row.language_code) ? row.language_code : "en",
        responseLength: RESPONSE_LENGTHS.has(row.response_length) ? row.response_length : "normal",
        thinkingPause: row.thinking_pause !== false
      }
    });
  } catch (error) {
    console.error("Erreur enregistrement paramètres :", error.message);
    return res.status(500).json({ error: "Impossible d'enregistrer les paramètres." });
  }
});


// Memory controls: review, pause, resume and delete stored memories.
router.get("/memory", requireAuth, async (req, res) => {
  try {
    const [userResult, personalResult, characterResult, summaryResult] = await Promise.all([
      query("SELECT memory_enabled FROM public.users WHERE id = $1 LIMIT 1", [req.user.id]),
      query(
        "SELECT id, fact_text, category, created_at, updated_at FROM public.user_memories WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 100",
        [req.user.id]
      ),
      query(
        `SELECT m.id, m.character_id, c.name AS character_name, m.memory_type,
                m.content, m.importance, m.confidence, m.created_at, m.updated_at
         FROM public.character_memories m
         JOIN public.characters c ON c.id = m.character_id
         WHERE m.user_id = $1
         ORDER BY m.updated_at DESC
         LIMIT 100`,
        [req.user.id]
      ),
      query(
        `SELECT s.conversation_id, s.character_id, c.name AS character_name,
                s.summary, s.messages_count, s.last_summarized_at
         FROM public.conversation_summaries s
         JOIN public.characters c ON c.id = s.character_id
         WHERE s.user_id = $1
         ORDER BY s.last_summarized_at DESC NULLS LAST
         LIMIT 100`,
        [req.user.id]
      )
    ]);

    if (!userResult.rows.length) return res.status(404).json({ error: "Compte introuvable." });
    return res.status(200).json({
      success: true,
      memoryEnabled: userResult.rows[0].memory_enabled !== false,
      personalMemories: personalResult.rows,
      characterMemories: characterResult.rows,
      conversationSummaries: summaryResult.rows
    });
  } catch (error) {
    console.error("Erreur lecture mémoire :", error.message);
    return res.status(500).json({ error: "Impossible de charger les données mémoire." });
  }
});

router.patch("/memory", requireAuth, requireSameOrigin, async (req, res) => {
  const enabled = req.body?.memoryEnabled;
  if (typeof enabled !== "boolean") {
    return res.status(400).json({ error: "La préférence memoryEnabled doit être booléenne." });
  }
  try {
    const result = await query(
      "UPDATE public.users SET memory_enabled = $1, updated_at = NOW() WHERE id = $2 RETURNING memory_enabled",
      [enabled, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Compte introuvable." });
    return res.status(200).json({ success: true, memoryEnabled: result.rows[0].memory_enabled !== false });
  } catch (error) {
    console.error("Erreur préférence mémoire :", error.message);
    return res.status(500).json({ error: "Impossible d'enregistrer la préférence mémoire." });
  }
});

router.delete("/memory/:memoryId", requireAuth, requireSameOrigin, async (req, res) => {
  const memoryId = req.params.memoryId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memoryId)) {
    return res.status(400).json({ error: "Identifiant mémoire invalide." });
  }
  try {
    const personal = await query(
      "DELETE FROM public.user_memories WHERE id = $1 AND user_id = $2 RETURNING id",
      [memoryId, req.user.id]
    );
    if (personal.rowCount > 0) {
      return res.status(200).json({ success: true, deleted: true, type: "personal" });
    }
    const character = await query(
      "DELETE FROM public.character_memories WHERE id = $1 AND user_id = $2 RETURNING id",
      [memoryId, req.user.id]
    );
    if (character.rowCount > 0) {
      return res.status(200).json({ success: true, deleted: true, type: "character" });
    }
    return res.status(404).json({ error: "Souvenir introuvable." });
  } catch (error) {
    console.error("Erreur suppression mémoire :", error.message);
    return res.status(500).json({ error: "Impossible de supprimer ce souvenir." });
  }
});

router.delete("/memory/summaries/:conversationId", requireAuth, requireSameOrigin, async (req, res) => {
  const conversationId = req.params.conversationId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)) {
    return res.status(400).json({ error: "Identifiant de conversation invalide." });
  }
  try {
    const result = await query(
      "DELETE FROM public.conversation_summaries WHERE conversation_id = $1 AND user_id = $2 RETURNING conversation_id",
      [conversationId, req.user.id]
    );
    return result.rowCount > 0
      ? res.status(200).json({ success: true, deleted: true })
      : res.status(404).json({ error: "Résumé introuvable." });
  } catch (error) {
    console.error("Erreur suppression résumé :", error.message);
    return res.status(500).json({ error: "Impossible de supprimer ce résumé." });
  }
});

router.delete("/memory", requireAuth, requireSameOrigin, async (req, res) => {
  try {
    const result = await query(
      `WITH deleted_personal AS (
         DELETE FROM public.user_memories WHERE user_id = $1 RETURNING id
       ), deleted_relationships AS (
         DELETE FROM public.character_relationships WHERE user_id = $1 RETURNING id
       ), reset_conversations AS (
         UPDATE public.conversations SET conversation_state = '{}'::jsonb, updated_at = NOW()
         WHERE user_id = $1 RETURNING id
       ), disabled AS (
         UPDATE public.users SET memory_enabled = FALSE, updated_at = NOW()
         WHERE id = $1 RETURNING memory_enabled
       )
       SELECT
         (SELECT COUNT(*)::integer FROM deleted_personal) AS personal_memories_deleted,
         (SELECT COUNT(*)::integer FROM deleted_relationships) AS character_relationships_deleted,
         (SELECT COUNT(*)::integer FROM reset_conversations) AS conversations_reset,
         (SELECT memory_enabled FROM disabled) AS memory_enabled`,
      [req.user.id]
    );
    const row = result.rows[0] || {};
    return res.status(200).json({
      success: true,
      memoryEnabled: row.memory_enabled === true,
      personalMemoriesDeleted: Number(row.personal_memories_deleted || 0),
      characterRelationshipsDeleted: Number(row.character_relationships_deleted || 0)
    });
  } catch (error) {
    console.error("Erreur effacement mémoire :", error.message);
    return res.status(500).json({ error: "Impossible d'effacer les données mémoire." });
  }
});

module.exports = router;
