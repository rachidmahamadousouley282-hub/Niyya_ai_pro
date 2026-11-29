"use strict";

const ROLE_PERMISSIONS = Object.freeze({
 founder: Object.freeze(["*"]),
 moderator: Object.freeze(["characters.review", "community.reports"]),
 content: Object.freeze(["characters.review", "community.images"]),
 support: Object.freeze(["support.tickets"])
});

function hasTeamPermission(role, permission) {
 const permissions = ROLE_PERMISSIONS[role];
 return Boolean(permissions && (permissions.includes("*") || permissions.includes(permission)));
}

module.exports = { ROLE_PERMISSIONS, hasTeamPermission };
