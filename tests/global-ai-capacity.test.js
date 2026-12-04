"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const migration = fs.readFileSync(path.join(root, "database/migrations/0036_global_ai_daily_limit.sql"), "utf8");
const auth = fs.readFileSync(path.join(root, "src/routes/auth.routes.js"), "utf8");
const chat = fs.readFileSync(path.join(root, "src/routes/chat.routes.js"), "utf8");
const app = fs.readFileSync(path.join(root, "public/scripts/app.js"), "utf8");

test("The database enforces a concurrency-safe global ceiling of 10,000 AI replies per UTC day", () => {
  assert.match(migration, /responses_used < 10000/);
  assert.match(migration, /global_daily_limit/);
  assert.match(migration, /AT TIME ZONE 'UTC'/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS public\.ai_daily_response_usage/);
});

test("Failed generations release their reserved place in the global ceiling", () => {
  assert.match(migration, /UPDATE public\.ai_daily_response_usage[\s\S]*?responses_used = GREATEST\(responses_used - 1, 0\)/);
});

test("New registrations are queued when the daily AI ceiling has been reached", () => {
  assert.match(auth, /ai_daily_response_usage/);
  assert.match(auth, /verification_status = CASE WHEN \$4::boolean THEN 'pending'/);
  assert.match(auth, /pendingApproval: waitingForCapacity/);
});

test("Pending accounts cannot start or send AI conversations", () => {
  assert.match(chat, /function requireApprovedAccount/);
  assert.match(chat, /requireAuth, requireApprovedAccount/);
  assert.match(migration, /verification_status IN \('pending', 'rejected'\)/);
});

test("The app displays a waiting state and requires the profile to be completed", () => {
  assert.match(app, /showRegistrationPending/);
  assert.match(app, /registerAccount\(\{ email: email\.value, password: password\.value \}\)/);
  assert.match(app, /window\.location\.reload\(\)/);
  assert.match(app, /\["pending", "rejected"\]\.includes\(session\.user\?\.verificationStatus\)/);
});

test("Pending accounts cannot receive rewarded-ad bonuses", () => {
  assert.match(migration, /SELECT onboarded_at, vip_until, verification_status/);
  assert.match(migration, /IF v_u\.verification_status IN \('pending', 'rejected'\) THEN[\s\S]*?'account_pending'/);
});

test("Pending accounts cannot browse characters, favorites, or saved conversations", () => {
  const characters = fs.readFileSync(path.join(root, "src/routes/characters.routes.js"), "utf8");
  const favorites = fs.readFileSync(path.join(root, "src/routes/favorites.routes.js"), "utf8");
  assert.match(characters, /router\.get\("\/", optionalAuth, requireNotPending/);
  assert.match(characters, /router\.get\("\/trending",optionalAuth,requireNotPending/);
  assert.match(favorites, /router\.get\("\/", requireAuth, requireNotPending/);
  assert.match(chat, /router\.get\("\/conversations", requireAuth, requireApprovedAccount/);
  assert.match(chat, /router\.get\("\/:conversationId\/messages", requireAuth, requireApprovedAccount/);
  assert.match(app, /Ton accès aux personnages sera disponible après validation/);
});

test("Rejected accounts cannot use the AI or receive rewarded-ad messages", () => {
  assert.match(migration, /verification_status IN \('pending', 'rejected'\)/);
  assert.match(migration, /account_rejected/);
  assert.match(chat, /\["pending", "rejected"\]/);
  const characters = fs.readFileSync(path.join(root, "src/routes/characters.routes.js"), "utf8");
  const favorites = fs.readFileSync(path.join(root, "src/routes/favorites.routes.js"), "utf8");
  assert.match(characters, /\["pending", "rejected"\]/);
  assert.match(favorites, /\["pending", "rejected"\]/);
  assert.match(app, /Demande non acceptée/);
});
