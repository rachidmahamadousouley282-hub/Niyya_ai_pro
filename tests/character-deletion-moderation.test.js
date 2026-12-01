"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const route = fs.readFileSync(path.join(__dirname, "../src/routes/characters.routes.js"), "utf8");
const migration = fs.readFileSync(path.join(__dirname, "../database/migrations/0030_character_deletion_moderation.sql"), "utf8");
const admin = fs.readFileSync(path.join(__dirname, "../public/scripts/admin.js"), "utf8");
const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
const notifications = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");

test("Character deletion is a pending review request, not an immediate deletion", () => {
  const start = route.indexOf('router.delete("/:characterId"');
  const end = route.indexOf("// GET /api/characters/:characterId", start);
  const deletion = route.slice(start, end);
  assert.ok(deletion.includes("deletion_status='pending'"));
  assert.ok(deletion.includes("visibility='private'"));
  assert.ok(!deletion.includes("status='deleted'"));
});

test("Characters awaiting deletion are excluded from community trends", () => {
  const start = route.indexOf('router.get("/trending"');
  const end = route.indexOf('router.delete("/:characterId"', start);
  const trending = route.slice(start, end);
  assert.ok(trending.includes("c.deletion_status <> 'pending'"));
});

test("Deletion decisions are exposed to the protected moderation queue", () => {
  assert.ok(route.includes('router.get("/moderation/deletions"'));
  assert.ok(route.includes('router.patch("/:characterId/deletion-moderation"'));
  assert.ok(admin.includes("/api/characters/moderation/deletions"));
  assert.ok(admin.includes("/deletion-moderation"));
});

test("Deletion notifications and additive schema migration are registered", () => {
  assert.ok(migration.includes("deletion_status"));
  assert.ok(migration.includes("char_deletion_approved"));
  assert.ok(migration.includes("char_deletion_rejected"));
  assert.ok(app.includes("Suppression en attente de vérification"));
  assert.ok(notifications.includes("char_deletion_approved"));
  assert.ok(notifications.includes("Équipe CHARIT.AI"));
});

test("Deletion moderation query pins the decision parameter to explicit SQL types", () => {
  const start = route.indexOf('router.patch("/:characterId/deletion-moderation"');
  const end = route.indexOf("// PATCH /api/characters/:characterId/avatar-moderation", start);
  const decision = route.slice(start, end);
  assert.ok(decision.includes("deletion_status=$2::text"));
  assert.ok(decision.includes("$2::text='approved'"));
  assert.ok(!/\\$2(?!::)/.test(decision));
});
