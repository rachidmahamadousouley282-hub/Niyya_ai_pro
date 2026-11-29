"use strict";

const { query } = require("../config/database");
const { hasTeamPermission } = require("../utils/team-permissions");

function requireTeamPermission(permission) {
 return async function teamPermissionGuard(req, res, next) {
  try {
   if (req.user && req.user.role === "admin") { req.teamRole = "founder"; return next(); }
   const result = await query("SELECT team_role FROM public.team_members WHERE user_id = $1 LIMIT 1", [req.user.id]);
   const teamRole = result.rows[0] ? result.rows[0].team_role : null;
   if (!hasTeamPermission(teamRole, permission)) return res.status(403).json({ error: "Ton rôle d’équipe ne permet pas cette action." });
   req.teamRole = teamRole;
   return next();
  } catch (error) {
   console.error("Vérification des permissions d’équipe :", error.message);
   return res.status(500).json({ error: "Impossible de vérifier les permissions de l’équipe." });
  }
 };
}

module.exports = { requireTeamPermission };
