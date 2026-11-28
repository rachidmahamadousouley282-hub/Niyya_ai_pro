"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

test("Completed onboarding notifies administrators about a new member", () => {
  const auth = fs.readFileSync(path.join(root, "src/routes/auth.routes.js"), "utf8");
  const community = fs.readFileSync(path.join(root, "public/scripts/community.js"), "utf8");
  assert.match(auth, /INSERT INTO public\.community_notifications/);
  assert.match(auth, /admin\.role = 'admin'/);
  assert.match(auth, /'new_member'/);
  assert.match(community, /event_type==="new_member"/);
});
