"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {hasTeamPermission}=require("../src/utils/team-permissions");
test("Founder has all team permissions",()=>{for(const p of ["characters.review","community.reports","community.images","support.tickets","future.permission"])assert.equal(hasTeamPermission("founder",p),true);});
test("Moderator has only character review and community reports",()=>{assert.equal(hasTeamPermission("moderator","characters.review"),true);assert.equal(hasTeamPermission("moderator","community.reports"),true);assert.equal(hasTeamPermission("moderator","community.images"),false);assert.equal(hasTeamPermission("moderator","support.tickets"),false);});
test("Content staff has only character review and image moderation",()=>{assert.equal(hasTeamPermission("content","characters.review"),true);assert.equal(hasTeamPermission("content","community.images"),true);assert.equal(hasTeamPermission("content","community.reports"),false);assert.equal(hasTeamPermission("content","support.tickets"),false);});
test("Support staff can manage support tickets only",()=>{assert.equal(hasTeamPermission("support","support.tickets"),true);assert.equal(hasTeamPermission("support","characters.review"),false);assert.equal(hasTeamPermission("support","community.images"),false);});
test("Unknown roles and permissions are denied",()=>{assert.equal(hasTeamPermission("user","characters.review"),false);assert.equal(hasTeamPermission("moderator","admin.analytics"),false);});

test("Moderation and support routes are guarded by their assigned team permissions",()=>{
 const fs=require("node:fs");const path=require("node:path");const root=path.join(__dirname,"..");
 const characters=fs.readFileSync(path.join(root,"src/routes/characters.routes.js"),"utf8");
 const community=fs.readFileSync(path.join(root,"src/routes/community.routes.js"),"utf8");
 const support=fs.readFileSync(path.join(root,"src/routes/support-admin.routes.js"),"utf8");
 assert.match(characters,/requireTeamPermission\("characters.review"\)/);
 assert.match(community,/requireTeamPermission\("community.reports"\)/);
 assert.match(community,/requireTeamPermission\("community.images"\)/);
 assert.match(support,/requireTeamPermission\("support.tickets"\)/);
 assert.doesNotMatch(characters,/req\.user\.role !== "admin"/);
 assert.doesNotMatch(community,/req\.user\.role !== "admin"/);
});

test("Character and avatar moderation cannot override an open deletion request",()=>{
 const fs=require("node:fs");const path=require("node:path");
 const source=fs.readFileSync(path.join(__dirname,"../src/routes/characters.routes.js"),"utf8");
 assert.match(source,/publication_status='pending' AND status='active' AND deletion_status <> 'pending'/);
 assert.match(source,/avatar_status='pending' AND avatar_url IS NOT NULL AND deletion_status <> 'pending'/);
 assert.doesNotMatch(source,/deletion_status <> 'pending' AND deletion_status <> 'pending'/);
});
