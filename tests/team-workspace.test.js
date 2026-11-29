"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"public/team.html"),"utf8");
const js=fs.readFileSync(path.join(root,"public/scripts/team.js"),"utf8");
const route=fs.readFileSync(path.join(root,"src/routes/team.routes.js"),"utf8");
const migration=fs.readFileSync(path.join(root,"database/migrations/0023_team_workspace.sql"),"utf8");
test("Team workspace has a desktop-first team and invitation interface",()=>{
 assert.match(html,/Espace de travail privé/i);assert.match(html,/Gestion de l'équipe/);assert.match(html,/team-invite-form/);
 assert.ok(js.includes("/api/team/invitations"));assert.match(js,/navigator.clipboard/);
});
test("Team invitations are hashed, time-limited and bound to the invited account email",()=>{
 assert.ok(route.includes("randomBytes(32)"));assert.ok(route.includes('createHash("sha256")'));assert.match(route,/INTERVAL '7 days'/);
 assert.match(route,/req.user.email.*invited_email/);assert.match(route,/accepted_at IS NULL/);
});
test("Only founders can manage team members, roles and invitations",()=>{
 assert.match(route,/requireFounder/);assert.match(route,/Cette action est réservée au fondateur/);
 assert.match(route,/team_role<>'founder'/);assert.match(route,/member_removed/);
});
test("Team migration preserves user accounts and records administrative audit",()=>{
 assert.match(migration,/CREATE TABLE IF NOT EXISTS public.team_members/);
 assert.match(migration,/CREATE TABLE IF NOT EXISTS public.team_invitations/);
 assert.match(migration,/CREATE TABLE IF NOT EXISTS public.team_audit_log/);
 assert.match(migration,/SELECT id,'founder'.*role='admin'/s);
 assert.doesNotMatch(migration,/DROP TABLE|DELETE FROM public.users/i);
});

test("Team roles receive operational moderation, image and support workspaces",()=>{
 assert.match(html,/team-character-moderation/);assert.match(html,/team-report-moderation/);
 assert.match(html,/team-image-moderation/);assert.match(html,/team-support-workspace/);
 assert.match(js,/activateRoleWorkspace/);assert.match(js,/role==="moderator"/);
 assert.match(js,/role==="content"/);assert.match(js,/role==="support"/);
 assert.match(js,/\/api\/characters\/moderation\/pending/);
 assert.match(js,/\/api\/community\/moderation\/reports/);
 assert.match(js,/\/api\/community\/moderation\/image-posts/);
 assert.match(js,/\/api\/admin\/support\/tickets/);
});
test("Pending community image previews respect the content team permission",()=>{
 const community=fs.readFileSync(path.join(root,"src/routes/community.routes.js"),"utf8");
 assert.match(community,/hasTeamPermission\(team\.rows\[0\]\?\.team_role,\s*"community\.images"\)/);
 assert.match(community,/item\.status\s*!==\s*"published"[\s\S]*canReviewImages/);
});
