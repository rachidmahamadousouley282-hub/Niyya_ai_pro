"use strict";

const express = require("express");
const crypto = require("crypto");
const { pool, query } = require("../config/database");
const { requireAuth } = require("../middleware/auth.middleware");
const { isValidEmail } = require("../utils/validation");

const router = express.Router();
const STAFF_ROLES = new Set(["moderator", "support", "content"]);

function sameOrigin(req, res, next) {
  try {
    const origin = req.get("origin");
    const host = req.get("host");
    if (!origin || !host || new URL(origin).host !== host) {
      return res.status(403).json({ error: "Origine de requête non autorisée." });
    }
    if (process.env.NODE_ENV === "production" && new URL(origin).protocol !== "https:") {
      return res.status(403).json({ error: "Connexion sécurisée requise." });
    }
    return next();
  } catch {
    return res.status(403).json({ error: "Origine de requête invalide." });
  }
}

async function getMembership(userId) {
  const result = await query(
    "SELECT user_id,team_role,joined_at FROM public.team_members WHERE user_id=$1 LIMIT 1",
    [userId]
  );
  return result.rows[0] || null;
}

async function requireFounder(req, res, next) {
  try {
    const member = await getMembership(req.user.id);
    if (member?.team_role === "founder" || req.user.role === "admin") {
      req.teamRole = "founder";
      return next();
    }
    return res.status(403).json({ error: "Cette action est réservée au fondateur de CHARIT.AI." });
  } catch (error) {
    console.error("Vérification équipe CHARIT.AI:", error.message);
    return res.status(500).json({ error: "Impossible de vérifier les autorisations de l'équipe." });
  }
}

router.get("/me", requireAuth, async (req, res) => {
  try {
    const member = await getMembership(req.user.id);
    const teamRole = req.user.role === "admin" ? "founder" : member?.team_role || null;
    if (!teamRole) return res.status(403).json({ error: "Ce compte ne fait pas partie de l'équipe CHARIT.AI." });
    return res.json({
      success: true,
      member: { id: req.user.id, email: req.user.email || null, role: teamRole },
      canManageTeam: teamRole === "founder"
    });
  } catch (error) {
    console.error("Espace équipe CHARIT.AI:", error.message);
    return res.status(500).json({ error: "Impossible de charger ton espace équipe." });
  }
});

router.get("/members", requireAuth, requireFounder, async (req, res) => {
  try {
    const result = await query(
      `SELECT tm.user_id,u.email,u.pseudonym,tm.team_role,tm.joined_at
       FROM public.team_members tm JOIN public.users u ON u.id=tm.user_id
       ORDER BY CASE tm.team_role WHEN 'founder' THEN 0 ELSE 1 END,tm.joined_at ASC`
    );
    return res.json({ success: true, members: result.rows });
  } catch (error) {
    console.error("Liste équipe CHARIT.AI:", error.message);
    return res.status(500).json({ error: "Impossible de charger les membres de l'équipe." });
  }
});

router.get("/invitations", requireAuth, requireFounder, async (req, res) => {
  try {
    const result = await query(
      `SELECT i.id,i.invited_email,i.team_role,i.expires_at,i.created_at,u.pseudonym AS invited_by_name
       FROM public.team_invitations i LEFT JOIN public.users u ON u.id=i.invited_by
       WHERE i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>NOW()
       ORDER BY i.created_at DESC LIMIT 100`
    );
    return res.json({ success: true, invitations: result.rows });
  } catch (error) {
    console.error("Invitations équipe CHARIT.AI:", error.message);
    return res.status(500).json({ error: "Impossible de charger les invitations." });
  }
});

router.post("/invitations", requireAuth, requireFounder, sameOrigin, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const role = req.body?.role;
  if (!isValidEmail(email)) return res.status(400).json({ error: "Adresse e-mail invalide." });
  if (!STAFF_ROLES.has(role)) return res.status(400).json({ error: "Choisis un rôle d'équipe valide." });
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  try {
    const existing = await query(
      "SELECT 1 FROM public.users u JOIN public.team_members tm ON tm.user_id=u.id WHERE lower(u.email)=$1 LIMIT 1",
      [email]
    );
    if (existing.rows.length) return res.status(409).json({ error: "Cette adresse appartient déjà à un membre de l'équipe." });
    await query(
      "UPDATE public.team_invitations SET revoked_at=NOW() WHERE lower(invited_email)=$1 AND accepted_at IS NULL AND revoked_at IS NULL",
      [email]
    );
    const result = await query(
      `INSERT INTO public.team_invitations(invited_email,team_role,token_hash,invited_by,expires_at)
       VALUES($1,$2,$3,$4,NOW()+INTERVAL '7 days')
       RETURNING id,invited_email,team_role,expires_at`,
      [email, role, tokenHash, req.user.id]
    );
    await query(
      "INSERT INTO public.team_audit_log(actor_user_id,action,details) VALUES($1,'invitation_created',$2::jsonb)",
      [req.user.id, JSON.stringify({ email, role })]
    );
    const inviteUrl = new URL("/team.html?invite=" + token, req.protocol + "://" + req.get("host")).toString();
    return res.status(201).json({ success: true, invitation: result.rows[0], inviteUrl });
  } catch (error) {
    console.error("Création invitation équipe:", error.message);
    return res.status(500).json({ error: "Impossible de créer l'invitation." });
  }
});

router.post("/invitations/accept", requireAuth, sameOrigin, async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  if (!/^[a-f0-9]{64}$/i.test(token)) return res.status(400).json({ error: "Lien d'invitation invalide." });
  if (req.user.isGuest || !req.user.email) return res.status(403).json({ error: "Crée d'abord un compte personnel avec l'adresse invitée, puis reconnecte-toi." });
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const invitation = await client.query(
      "SELECT * FROM public.team_invitations WHERE token_hash=$1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>NOW() FOR UPDATE",
      [tokenHash]
    );
    if (!invitation.rows.length) {
      await client.query("ROLLBACK");
      return res.status(410).json({ error: "Cette invitation est expirée, déjà utilisée ou révoquée." });
    }
    const invite = invitation.rows[0];
    if (String(req.user.email).toLowerCase() !== String(invite.invited_email).toLowerCase()) {
      await client.query("ROLLBACK");
      return res.status(403).json({ error: "Connecte-toi avec l'adresse e-mail qui a reçu cette invitation." });
    }
    const existing = await client.query("SELECT 1 FROM public.team_members WHERE user_id=$1", [req.user.id]);
    if (existing.rows.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "Ce compte fait déjà partie de l'équipe." });
    }
    await client.query(
      "INSERT INTO public.team_members(user_id,team_role,invited_by) VALUES($1,$2,$3)",
      [req.user.id, invite.team_role, invite.invited_by]
    );
    await client.query(
      "UPDATE public.team_invitations SET accepted_at=NOW(),accepted_by=$2 WHERE id=$1",
      [invite.id, req.user.id]
    );
    await client.query(
      "INSERT INTO public.team_audit_log(actor_user_id,target_user_id,action,details) VALUES($1,$2,'invitation_accepted',$3::jsonb)",
      [req.user.id, req.user.id, JSON.stringify({ role: invite.team_role })]
    );
    await client.query("COMMIT");
    return res.status(200).json({ success: true, role: invite.team_role, message: "Bienvenue dans l'équipe CHARIT.AI." });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Acceptation invitation équipe:", error.message);
    return res.status(500).json({ error: "Impossible d'accepter cette invitation." });
  } finally {
    client.release();
  }
});

router.delete("/invitations/:id", requireAuth, requireFounder, sameOrigin, async (req, res) => {
  try {
    const result = await query(
      "UPDATE public.team_invitations SET revoked_at=NOW() WHERE id=$1 AND accepted_at IS NULL AND revoked_at IS NULL RETURNING id,invited_email",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Invitation introuvable." });
    await query(
      "INSERT INTO public.team_audit_log(actor_user_id,action,details) VALUES($1,'invitation_revoked',$2::jsonb)",
      [req.user.id, JSON.stringify({ email: result.rows[0].invited_email })]
    );
    return res.json({ success: true });
  } catch (error) {
    console.error("Révocation invitation équipe:", error.message);
    return res.status(500).json({ error: "Impossible d'annuler cette invitation." });
  }
});

router.patch("/members/:id", requireAuth, requireFounder, sameOrigin, async (req, res) => {
  const role = req.body?.role;
  if (!STAFF_ROLES.has(role)) return res.status(400).json({ error: "Rôle invalide." });
  try {
    const result = await query(
      "UPDATE public.team_members SET team_role=$1,updated_at=NOW() WHERE user_id=$2 AND team_role<>'founder' RETURNING user_id,team_role",
      [role, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Membre introuvable ou rôle protégé." });
    await query(
      "INSERT INTO public.team_audit_log(actor_user_id,target_user_id,action,details) VALUES($1,$2,'role_changed',$3::jsonb)",
      [req.user.id, req.params.id, JSON.stringify({ role })]
    );
    return res.json({ success: true, member: result.rows[0] });
  } catch (error) {
    console.error("Modification rôle équipe:", error.message);
    return res.status(500).json({ error: "Impossible de modifier le rôle." });
  }
});

router.delete("/members/:id", requireAuth, requireFounder, sameOrigin, async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: "Tu ne peux pas retirer ton propre accès depuis cet écran." });
  try {
    const result = await query(
      "DELETE FROM public.team_members WHERE user_id=$1 AND team_role<>'founder' RETURNING user_id",
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Membre introuvable ou rôle protégé." });
    await query(
      "INSERT INTO public.team_audit_log(actor_user_id,target_user_id,action) VALUES($1,$2,'member_removed')",
      [req.user.id, req.params.id]
    );
    return res.json({ success: true });
  } catch (error) {
    console.error("Retrait membre équipe:", error.message);
    return res.status(500).json({ error: "Impossible de retirer ce membre." });
  }
});

module.exports = router;
