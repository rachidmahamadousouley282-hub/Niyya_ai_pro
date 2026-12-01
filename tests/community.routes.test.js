"use strict";
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
process.env.DATABASE_URL ||= "postgres://niyya_test:niyya_test@127.0.0.1:5432/niyya_test";
const router = require("../src/routes/community.routes");
const routes = router.stack.filter(layer => layer.route).map(layer => ({
  path: layer.route.path,
  methods: Object.keys(layer.route.methods).filter(method => layer.route.methods[method])
}));
test("Community API exposes feed, profiles, posts, comments, follows and reports", () => {
  const has = (method, path) => routes.some(route => route.path === path && route.methods.includes(method));
  assert.equal(has("get", "/feed"), true);
  assert.equal(has("get", "/events"), true);
  assert.equal(has("get", "/members"), true);
  assert.equal(has("get", "/search"), true);
  assert.equal(has("get", "/profiles/me"), true);
  assert.equal(has("patch", "/profiles/me"), true);
  assert.equal(has("post", "/posts"), true);
  assert.equal(has("post", "/profiles/:userId/follow"), true);
  assert.equal(has("post", "/posts/:postId/like"), true);
  assert.equal(has("post", "/posts/:postId/view"), true);
  assert.equal(has("get", "/posts/:postId/comments"), true);
  assert.equal(has("post", "/posts/:postId/comments"), true);
  assert.equal(has("post", "/posts/:postId/report"), true);
  assert.equal(has("get", "/moderation/reports"), true);
  assert.equal(has("patch", "/moderation/reports/:reportId"), true);
});


test("Community API registers each method and path only once", () => {
  const keys = routes.map(route => route.methods.map(method => method + " " + route.path));
  const flattened = keys.flat();
  assert.equal(new Set(flattened).size, flattened.length, "Duplicate route handlers make API behavior ambiguous");
});

test("Community API exposes profile relations, blocking, media and notifications", () => {
  const has = (method, path) => routes.some(route => route.path === path && route.methods.includes(method));
  assert.equal(has("get", "/profiles/:userId/relations"), true);
  assert.equal(has("post", "/profiles/:userId/block"), true);
  assert.equal(has("get", "/posts/:postId/media"), true);
  assert.equal(has("get", "/profiles/:userId/posts"), true);
  assert.equal(has("get", "/profiles/:userId/characters"), true);
  assert.equal(has("get", "/notifications"), true);
  assert.equal(has("post", "/comments/:commentId/report"), true);
});


test("Public image posts require pre-publication review by authorized content staff", () => {
  const has = (method, path) => routes.some(route => route.path === path && route.methods.includes(method));
  assert.equal(has("get", "/moderation/image-posts"), true);
  assert.equal(has("patch", "/moderation/image-posts/:postId"), true);
  const migration = fs.readFileSync(path.join(__dirname, "../database/migrations/0012_image_post_review.sql"), "utf8");
  const source = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(migration, /pending_review/);
  assert.match(source, /image\s*&&\s*visibility\s*===\s*"public"\s*\?\s*"pending_review"\s*:\s*"published"/);
  assert.match(source, /requireTeamPermission\("community\.images"\)/);
  assert.match(source, /hasTeamPermission\(team\.rows\[0\]\?\.team_role,\s*"community\.images"\)/);
  assert.match(source, /p\.visibility = 'public'/);
  assert.match(source, /visibility = 'public' AND media_data IS NOT NULL RETURNING/);
  assert.match(source, /item\.status\s*===\s*"pending_review"[\s\S]{0,100}canReviewImages/);
});


test("Official NIYYA account API and admin announcement route are protected", () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  const admin = fs.readFileSync(path.join(__dirname, "../src/routes/admin.routes.js"), "utf8");
  assert.match(source, /router\.get\("\/official", optionalAuth/);
  assert.match(source, /u\.is_official = TRUE/);
  assert.match(admin, /router\.post\("\/official\/announcements", requireAuth/);
  assert.match(admin, /req\.user\.role !== "admin"/);
  assert.match(admin, /INSERT INTO public\.community_posts \(author_user_id, body, visibility, media_data, media_mime, status\)/);
});


test("Community feed and member discovery include official verification flags", () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(source, /u\.is_official, u\.is_verified/);
  assert.match(source, /followedCount/);
  assert.match(source, /SELECT u\.id,u\.pseudonym,u\.bio,u\.profile_avatar_url,u\.is_official,u\.is_verified/);
});


test("Profile PATCH returns identity flags needed to preserve badges immediately", () => {
  const source = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.ok(source.includes("RETURNING id,pseudonym,bio,profile_avatar_url,created_at,pseudonym_changed_at,(pseudonym_changed_at+INTERVAL '30 days') AS next_pseudonym_change_at,is_official,is_verified,is_founder,(role='admin') AS is_admin"));
  assert.ok(source.includes("Ce pseudo est déjà utilisé. Choisis-en un autre."));
  assert.match(source,/pseudonym_changed_at<=NOW\(\)-INTERVAL '30 days'/);
  assert.match(source,/pseudonym_change_cooldown/);
  assert.match(source,/next_pseudonym_change_at/);
});


test("Community post view counts are deduplicated per member and day", () => {
  const migration = fs.readFileSync(path.join(__dirname, "../database/migrations/0024_community_post_views.sql"), "utf8");
  const source = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(migration, /PRIMARY KEY \(user_id, post_id, view_date\)/);
  assert.match(source, /ON CONFLICT \(user_id, post_id, view_date\) DO NOTHING/);
  assert.match(source, /author_user_id !== req\.user\.id/);
  assert.match(source, /AS view_count/);
});


test("Community API exposes badge counts and moderation decisions create member notifications", () => {
  const has = (method, path) => routes.some(route => route.path === path && route.methods.includes(method));
  assert.equal(has("get", "/badges"), true);
  const source = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(source, /'moderation_removed'/);
  assert.match(source, /"image_approved"/);
  assert.match(source, /"image_rejected"/);
});
