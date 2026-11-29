"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {hasTeamPermission}=require("../src/utils/team-permissions");
test("Founder has all team permissions",()=>{for(const p of ["characters.review","community.reports","community.images","support.tickets","future.permission"])assert.equal(hasTeamPermission("founder",p),true);});
test("Moderator has only character review and community reports",()=>{assert.equal(hasTeamPermission("moderator","characters.review"),true);assert.equal(hasTeamPermission("moderator","community.reports"),true);assert.equal(hasTeamPermission("moderator","community.images"),false);assert.equal(hasTeamPermission("moderator","support.tickets"),false);});
test("Content staff has only character review and image moderation",()=>{assert.equal(hasTeamPermission("content","characters.review"),true);assert.equal(hasTeamPermission("content","community.images"),true);assert.equal(hasTeamPermission("content","community.reports"),false);assert.equal(hasTeamPermission("content","support.tickets"),false);});
test("Support staff can manage support tickets only",()=>{assert.equal(hasTeamPermission("support","support.tickets"),true);assert.equal(hasTeamPermission("support","characters.review"),false);assert.equal(hasTeamPermission("support","community.images"),false);});
test("Unknown roles and permissions are denied",()=>{assert.equal(hasTeamPermission("user","characters.review"),false);assert.equal(hasTeamPermission("moderator","admin.analytics"),false);});
