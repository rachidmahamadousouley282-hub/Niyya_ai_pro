"use strict";

const express = require("express");
const crypto = require("crypto");
const { pool, query } = require("../config/database");
const { requireAuth } = require("../middleware/auth.middleware");
const { processMessage } = require("../engines/conversation.engine");
const safetyEngine = require("../engines/safety.engine");
const quotaService = require("../services/quota.service");
const characterEngine = require("../engines/character.engine");
const memoryEngine = require("../engines/memory.engine");
const { maybeSummarizeConversation } = require("../engines/conversation-summary.engine");

const router = express.Router();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validUUID(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  const host = req.get("host");
  const fetchSite = req.get("sec-fetch-site");

  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return res.status(403).json({ error: "Requête inter-origine refusée." });
  }
  if (!origin || !host) {
    return res.status(403).json({ error: "Origine de requête non vérifiée." });
  }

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

function requireApprovedAccount(req, res, next) {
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

function isMissingQuotaMigration(error) {
  return error && (
    error.code === "42883" ||
    (error.code === "42P01" && /message_quota_consumptions/i.test(error.message || ""))
  );
}

router.get("/conversations", requireAuth, requireApprovedAccount, async (req, res) => {
  try {
    const result = await query(
      `WITH ranked AS (
         SELECT c.id, c.title, c.character_id, c.created_at, c.updated_at,
                ch.name AS character_name, ch.avatar_url AS character_avatar,
                ROW_NUMBER() OVER (
                  PARTITION BY COALESCE(c.character_id, c.id)
                  ORDER BY c.updated_at DESC, c.created_at ASC, c.id ASC
                ) AS character_rank
         FROM public.conversations c
         LEFT JOIN public.characters ch ON ch.id = c.character_id
         WHERE c.user_id = $1
       )
       SELECT id, title, character_id, created_at, updated_at,
              character_name, character_avatar
       FROM ranked
       WHERE character_rank = 1
       ORDER BY updated_at DESC
       LIMIT 100`,
      [req.user.id]
    );
    return res.status(200).json({ success: true, conversations: result.rows });
  } catch (error) {
    console.error("Erreur de liste des conversations :", error.message);
    return res.status(500).json({ error: "Impossible de charger les conversations." });
  }
});

router.post("/conversations", requireAuth, requireApprovedAccount, requireSameOrigin, async (req, res) => {
  const characterId = req.body && req.body.characterId;
  if (!validUUID(characterId)) {
    return res.status(400).json({ error: "Identifiant de personnage invalide." });
  }

  const client = await pool.connect();
  try {
    const character = await characterEngine.getCharacterForConversation({
      characterId,
      userId: req.user.id
    });
    if (!character) {
      return res.status(404).json({ error: "Personnage introuvable ou inaccessible." });
    }

    await client.query("BEGIN");
    // Serialize creation for this account so quick repeated taps cannot
    // create multiple permanent threads for the same character.
    await client.query(
      "SELECT id FROM public.users WHERE id = $1 FOR UPDATE",
      [req.user.id]
    );

    const existing = await client.query(
      `SELECT id, title, character_id, created_at, updated_at
       FROM public.conversations
       WHERE user_id = $1 AND character_id = $2
       ORDER BY created_at ASC, id ASC
       FOR UPDATE`,
      [req.user.id, characterId]
    );

    if (existing.rows.length) {
      const canonical = existing.rows[0];
      const duplicateIds = existing.rows.slice(1).map(row => row.id);

      if (duplicateIds.length) {
        // Preserve every message ID and original timestamp while moving
        // legacy dated threads into the oldest permanent conversation.
        await client.query(
          "UPDATE public.messages SET conversation_id = $1 WHERE conversation_id = ANY($2::uuid[])",
          [canonical.id, duplicateIds]
        );

        await client.query(
          "UPDATE public.character_memories SET source_conversation_id = $1 WHERE source_conversation_id = ANY($2::uuid[]) AND user_id = $3 AND character_id = $4",
          [canonical.id, duplicateIds, req.user.id, characterId]
        );

        // Fold old summaries into the permanent thread before removing
        // the now-empty duplicate conversation containers.
        await client.query(
          `INSERT INTO public.conversation_summaries
             (conversation_id, user_id, character_id, summary, messages_count, last_summarized_at, created_at, updated_at)
           SELECT $1, $2, $3,
                  LEFT(STRING_AGG(summary, E'\n\n' ORDER BY created_at), 12000),
                  SUM(messages_count)::integer,
                  MAX(last_summarized_at),
                  MIN(created_at),
                  NOW()
           FROM public.conversation_summaries
           WHERE conversation_id = ANY($4::uuid[])
           HAVING COUNT(*) > 0
           ON CONFLICT (conversation_id) DO UPDATE SET
             summary = LEFT(
               COALESCE(NULLIF(public.conversation_summaries.summary, ''), '') ||
               CASE WHEN COALESCE(public.conversation_summaries.summary, '') = '' THEN '' ELSE E'\n\n' END ||
               EXCLUDED.summary,
               12000
             ),
             messages_count = public.conversation_summaries.messages_count + EXCLUDED.messages_count,
             last_summarized_at = GREATEST(
               public.conversation_summaries.last_summarized_at,
               EXCLUDED.last_summarized_at
             ),
             updated_at = NOW()`,
          [canonical.id, req.user.id, characterId, duplicateIds]
        );

        await client.query(
          `UPDATE public.conversations
           SET title = $4,
               updated_at = GREATEST(
                 updated_at,
                 COALESCE(
                   (SELECT MAX(updated_at) FROM public.conversations WHERE id = ANY($2::uuid[])),
                   updated_at
                 )
               )
           WHERE id = $1 AND user_id = $3`,
          [canonical.id, duplicateIds, req.user.id, character.name.slice(0, 120)]
        );

        await client.query(
          "DELETE FROM public.conversations WHERE id = ANY($1::uuid[]) AND user_id = $2",
          [duplicateIds, req.user.id]
        );
      } else {
        await client.query(
          "UPDATE public.conversations SET title = $3 WHERE id = $1 AND user_id = $2",
          [canonical.id, req.user.id, character.name.slice(0, 120)]
        );
      }

      const refreshed = await client.query(
        "SELECT id, title, character_id, created_at, updated_at FROM public.conversations WHERE id = $1 AND user_id = $2",
        [canonical.id, req.user.id]
      );
      await client.query("COMMIT");
      return res.status(200).json({
        success: true,
        reused: true,
        conversation: refreshed.rows[0]
      });
    }

    const result = await client.query(
      `INSERT INTO public.conversations (user_id, character_id, title)
       VALUES ($1, $2, $3)
       RETURNING id, title, character_id, created_at, updated_at`,
      [req.user.id, characterId, character.name.slice(0, 120)]
    );
    await client.query("COMMIT");
    return res.status(201).json({ success: true, reused: false, conversation: result.rows[0] });
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    console.error("Erreur de reprise de conversation :", error.message);
    return res.status(500).json({ error: "Impossible d'ouvrir la conversation." });
  } finally {
    client.release();
  }
});

router.get("/:conversationId/messages", requireAuth, requireApprovedAccount, async (req, res) => {
  const { conversationId } = req.params;
  if (!validUUID(conversationId)) {
    return res.status(400).json({ error: "Identifiant de conversation invalide." });
  }

  try {
    const owner = await query(
      "SELECT id FROM public.conversations WHERE id = $1 AND user_id = $2 LIMIT 1",
      [conversationId, req.user.id]
    );
    if (!owner.rows.length) {
      return res.status(404).json({ error: "Conversation introuvable." });
    }

    const result = await query(
      `SELECT id, role, content, created_at
       FROM public.messages
       WHERE conversation_id = $1 AND role IN ('user', 'assistant')
       ORDER BY created_at ASC, CASE role WHEN 'user' THEN 0 WHEN 'assistant' THEN 1 ELSE 2 END ASC, id ASC
       LIMIT 500`,
      [conversationId]
    );
    return res.status(200).json({ success: true, messages: result.rows });
  } catch (error) {
    console.error("Erreur de chargement des messages :", error.message);
    return res.status(500).json({ error: "Impossible de charger les messages." });
  }
});

router.post("/:conversationId/messages", requireAuth, requireApprovedAccount, requireSameOrigin, async (req, res) => {
  const { conversationId } = req.params;
  const message = req.body && req.body.message;
  const { resolveConversationLanguage } = require("../services/conversation-language.service");
  const requestedLanguage = req.body && req.body.language;
  const supportedLanguages = ["fr", "en", "es", "ar", "de", "pt"];
  const interfaceLanguage = supportedLanguages.includes(requestedLanguage)
    ? requestedLanguage
    : "en";
  // Honor a language switch immediately, even when the interface itself uses another language.
  let responseLanguage = resolveConversationLanguage(message, [], interfaceLanguage);

  if (!validUUID(conversationId)) {
    return res.status(400).json({ error: "Identifiant de conversation invalide." });
  }
  const validation = safetyEngine.validateMessage(message);
  if (!validation.allowed) {
    return res.status(400).json({ error: "Message invalide ou trop long." });
  }

  const risk = safetyEngine.detectRisk(message);
  if (risk.action === "block" || risk.action === "review") {
    return res.status(200).json({
      success: true,
      reply: safetyEngine.getSafeResponse(risk, responseLanguage),
      safetyIntervention: true,
      remaining: null
    });
  }

  let requestId = null;
  let quotaConsumed = false;
  let memorySaved = false;
  const explicitMemory = memoryEngine.extractExplicitMemoryRequest(message);

  try {
    const conversationResult = await query(
      `SELECT c.id, c.character_id
       FROM public.conversations c
       WHERE c.id = $1 AND c.user_id = $2
       LIMIT 1`,
      [conversationId, req.user.id]
    );
    if (!conversationResult.rows.length || !conversationResult.rows[0].character_id) {
      return res.status(404).json({ error: "Conversation introuvable." });
    }

    const characterId = conversationResult.rows[0].character_id;
    const historyResult = await query(
      `SELECT role, content FROM public.messages
       WHERE conversation_id = $1 AND role IN ('user', 'assistant')
       ORDER BY created_at DESC, CASE role WHEN 'assistant' THEN 0 WHEN 'user' THEN 1 ELSE 2 END ASC, id DESC LIMIT 30`,
      [conversationId]
    );
    const history = historyResult.rows.reverse();
    // Keep the latest explicit language choice for the rest of this conversation.
    responseLanguage = resolveConversationLanguage(message, history, interfaceLanguage);

    requestId = crypto.randomUUID();
    const quota = await quotaService.consumeMessage(req.user.id, requestId);
    if (!quota.allowed) {
      return res.status(429).json({
        error: quota.reason === "not_onboarded"
          ? "Termine ton inscription avant de discuter."
          : quota.reason === "global_daily_limit"
            ? "La capacité quotidienne de CHARIT.AI est atteinte. Réessaie demain."
            : quota.reason === "account_pending"
              ? "Ton inscription est en attente de validation par l’équipe CHARIT.AI."
              : "Ton quota de messages est épuisé.",
        code: quota.reason,
        remaining: quota.remaining
      });
    }
    quotaConsumed = true;

    const generated = await processMessage({
      userId: req.user.id,
      characterId,
      conversationId,
      message: message.trim(),
      history,
      language: responseLanguage
    });
    const safety = safetyEngine.evaluateConversation({
      userMessage: message,
      aiReply: generated.reply
    });
    if (!safety.allowed) {
      throw new Error("La réponse générée n'a pas passé le contrôle de sécurité.");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const ownership = await client.query(
        "SELECT id FROM public.conversations WHERE id = $1 AND user_id = $2 FOR UPDATE",
        [conversationId, req.user.id]
      );
      if (!ownership.rows.length) throw new Error("Conversation ownership changed.");

      await client.query(
        "INSERT INTO public.messages (conversation_id, role, content) VALUES ($1, 'user', $2), ($1, 'assistant', $3)",
        [conversationId, message.trim(), safety.response]
      );
      await client.query(
        "UPDATE public.conversations SET updated_at = NOW() WHERE id = $1 AND user_id = $2",
        [conversationId, req.user.id]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    if (explicitMemory && generated.memoryEnabled !== false) {
      try {
        const existingMemories = await memoryEngine.retrieveCharacterMemories({
          userId: req.user.id,
          characterId,
          message: explicitMemory.content,
          limit: 10
        });
        const duplicate = existingMemories.some(memory =>
          String(memory.content || "").trim().toLowerCase() === explicitMemory.content.toLowerCase()
        );
        if (!duplicate) {
          await memoryEngine.saveCharacterMemory({
            userId: req.user.id,
            characterId,
            memoryType: explicitMemory.memoryType,
            content: explicitMemory.content,
            importance: 4,
            confidence: 1,
            sourceConversationId: conversationId,
            metadata: { source: "explicit_user_request" }
          });
        }
        memorySaved = true;
      } catch (memoryError) {
        console.warn("Enregistrement du souvenir différé :", memoryError.message);
      }
    }

    if (generated.memoryEnabled !== false) try {
      await memoryEngine.updateRelationship({
        userId: req.user.id,
        characterId,
        familiarityDelta: 1,
        rapportDelta: 1
      });
    } catch (relationshipError) {
      console.warn("Mise à jour relationnelle différée :", relationshipError.message);
    }

    if (generated.memoryEnabled !== false && history.length >= 18) {
      try {
        const summaryResult = await maybeSummarizeConversation({
          userId: req.user.id,
          characterId,
          conversationId,
          language: responseLanguage
        });
        if (summaryResult.status === "saved") {
          console.info("[CHARIT.AI] Conversation summary updated.", {
            messagesSummarized: summaryResult.messagesSummarized,
            provider: summaryResult.provider,
            model: summaryResult.model,
            totalTokens: summaryResult.usage?.total_tokens || null
          });
        }
      } catch (summaryError) {
        // Summary maintenance must never fail an otherwise successful chat turn.
        console.warn("[CHARIT.AI] Incremental summary deferred:", summaryError.message);
      }
    }

    return res.status(200).json({
      success: true,
      conversationId,
      userMessage: message.trim(),
      reply: safety.response,
      memorySaved,
      remaining: quota.remaining,
      tier: quota.tier,
      provider: generated.provider,
      model: generated.model
    });
  } catch (error) {
    if (quotaConsumed && requestId) {
      try {
        await quotaService.refundMessage(req.user.id, requestId);
      } catch (refundError) {
        console.error("Échec du remboursement de quota :", refundError.message);
      }
    }
    if (isMissingQuotaMigration(error)) {
      return res.status(503).json({
        error: "Le système de quota V2 n'est pas encore activé sur cette base.",
        code: "quota_migration_required"
      });
    }
    console.error("Erreur d'envoi du message :", error.message);
    return res.status(500).json({ error: "Impossible de traiter ce message pour le moment." });
  }
});

module.exports = router;
