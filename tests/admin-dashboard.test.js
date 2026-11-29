"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public/admin.html"), "utf8");
const script = fs.readFileSync(path.join(root, "public/scripts/admin.js"), "utf8");
const route = fs.readFileSync(path.join(root, "src/routes/admin.routes.js"), "utf8");

test("Admin dashboard exposes a private AI configuration diagnostic", () => {
  assert.match(html, /id="ai-provider-status"/);
  assert.match(script, /\/api\/admin\/system-status/);
  assert.match(route, /router\.get\("\/system-status"/);
  assert.match(route, /req\.user\.role !== "admin"/);
});

test("Admin dashboard automatically reconciles current moderation and analytics data", () => {
  assert.doesNotMatch(script,/refreshDashboardOnReturn/);
  assert.doesNotMatch(script,/addEventListener\("visibilitychange",refreshDashboardOnReturn/);
  assert.doesNotMatch(script,/setInterval\([\s\S]*?120000/);
  assert.match(script,/loadOfficialAnnouncements\(\)/);
});
test("Admin dashboard provides community report review actions", () => {
  assert.match(html, /id="community-reports"/);
  assert.match(html, /id="pending-characters"/);
  assert.match(script, /loadPendingCharacters/);
  assert.match(script, /\/api\/characters\/.*\/moderation/);
  assert.match(script, /\/api\/community\/moderation\/reports/);
  assert.match(script, /decision\s*\}\)/);
});

test("Official announcement form cannot navigate away and binds its handler before dashboard setup", () => {
  assert.ok(html.includes('id="official-announcement-form" class="admin-announcement-form" onsubmit="return false"'));
  assert.ok(html.includes("admin-character-avatar-review-v1-20261129"));
  assert.ok(script.includes('announcementForm?.addEventListener("submit", publishOfficialAnnouncement)'));
  assert.ok(script.indexOf("announcementForm?.addEventListener") < script.indexOf("async function load(days"));
});

test("Official account announcements can be composed and recent posts reviewed", () => {
  assert.match(html, /id="official-announcement-form"/);
  assert.match(html, /id="official-announcement-body"[^>]*maxlength="600"/);
  assert.match(script, /\/api\/admin\/official\/announcements/);
  assert.match(route, /router\.get\("\/official\/announcements"/);
  assert.match(route, /router\.post\("\/official\/announcements"/);
});


test("Platform analytics separates period activity from lifetime totals", () => {
  assert.match(route, /AS new_members_period/);
  assert.match(route, /AS active_members/);
  assert.match(route, /AS returning_members_period/);
  assert.match(route, /dailyActiveMembers/);
  assert.match(route, /dailyComments/);
  assert.match(route, /AS comments_period/);
  assert.match(route, /AS likes_period/);
  assert.match(route, /AS follows_period/);
  assert.match(route, /m\.role = 'user'/);
  assert.match(route, /AS messages_period/);
  assert.match(route, /AS posts_period/);
  assert.match(route, /registrations: dailyMembers\.rows/);
  assert.match(route, /siteVisits: false/);
  assert.match(html, /id="global-new-members"/);
  assert.match(html, /id="global-period-messages"/);
  assert.match(html, /id="global-returning-members"/);
  assert.match(html, /id="global-period-comments"/);
  assert.match(html, /id="global-period-likes"/);
  assert.match(html, /id="global-period-follows"/);
  assert.match(html, /visites globales du site et le temps passé ne sont pas encore collectés/i);
  assert.match(script, /platform\.daily\?\.registrations/);
  assert.match(script, /platform\.daily\?\.activeMembers/);
  assert.match(script, /platform\.daily\?\.comments/);
  assert.match(script, /platform\.daily\?\.follows/);
});


test("Admin dashboard reports daily site visits, unique visitors, and growth", () => {
  const analyticsRoute = fs.readFileSync(path.join(root, "src/routes/analytics.routes.js"), "utf8");
  assert.match(route, /router\.get\("\/site-traffic"/);
  assert.match(route, /pageViewsPercent/);
  assert.match(route, /uniqueVisitorsPercent/);
  assert.match(analyticsRoute, /router\.post\("\/pageview"/);
  assert.match(analyticsRoute, /createHash\("sha256"\)/);
  assert.doesNotMatch(analyticsRoute, /req\.ip|user-agent/i);
  assert.match(html, /id="traffic-page-views"/);
  assert.match(html, /id="traffic-unique-visitors"/);
  assert.match(script, /renderTraffic\(data\)/);
  assert.match(script, /Pages vues du site/);
});


test("Traffic measurement is disclosed in the privacy notice and public pages", () => {
  const privacy = fs.readFileSync(path.join(root, "public/privacy.html"), "utf8");
  for (const page of ["support.html", "privacy.html", "terms.html"]) {
    const content = fs.readFileSync(path.join(root, "public", page), "utf8");
    assert.match(content, /analytics\.js\?v=site-traffic-v1-20261127/);
  }
  assert.match(privacy, /identifiant aléatoire pseudonymisé/i);
  assert.match(privacy, /ni l’adresse IP ni l’agent utilisateur/i);
  assert.match(html, /Navigateurs uniques estimés/);
});


test("Admin dashboard appears before secondary panels finish loading and offers retry on access failure", () => {
  assert.match(script, /dashboard\.hidden = false/);
  assert.match(script, /const characterRequest = requestJson/);
  assert.match(script, /const platformRequest = requestJson/);
  assert.match(script, /const trafficRequest = requestJson/);
  assert.match(script, /Promise\.allSettled\(\[platformRequest, trafficRequest\]\)/);
  assert.match(script, /Le serveur met trop de temps à répondre/);
  assert.match(script, /button\.textContent = "Réessayer"/);
  assert.match(html, /admin\.js\?v=admin-character-avatar-review-v1-20261129/);
});


test("Official NIYYA announcements support validated images and render their media", () => {
  assert.match(html, /id="official-announcement-image"[^>]*type="file"/);
  assert.match(html, /id="official-announcement-image-preview"/);
  assert.match(script, /compressAnnouncementImage/);
  assert.match(script, /\/api\/community\/posts\/.*\/media/);
  assert.match(script, /image: announcementImageData/);
  assert.ok(route.includes("(p.media_data IS NOT NULL) AS has_image"));
  assert.ok(route.includes("imageBytes.length > 1500000"));
  assert.ok(route.includes("INSERT INTO public.community_posts (author_user_id, body, visibility, media_data, media_mime, status)"));
  assert.ok(route.includes('"image/png"'));
});

test("Admin dashboard starts with the responsive 7-day view and avoids repeated full analytics polling", () => {
  assert.match(html, /data-days="7" class="active"/);
  assert.match(html, /data-days="30">30 jours/);
  assert.match(script, /let currentDays = 7/);
  const loadStart = script.indexOf("async function load(days = currentDays)");
  const pendingLoaderStart = script.indexOf("async function loadPendingCharacters()");
  const pendingRendererStart = script.indexOf("function renderPendingCharacters(items)");
  assert.ok(pendingLoaderStart >= 0 && pendingLoaderStart < loadStart, "pending loader must be top-level");
  assert.ok(pendingRendererStart >= 0 && pendingRendererStart < loadStart, "pending renderer must be top-level");
  assert.match(script, /async function requestJson\(url, timeoutMs = 20000\)/);
  assert.doesNotMatch(script, /setInterval\([\s\S]*?load\(currentDays\)/);
  const submitStart = script.indexOf("async function publishOfficialAnnouncement(event)");
  const submitEnd = script.indexOf("// Bind publication before analytics", submitStart);
  const submitHandler = script.slice(submitStart, submitEnd);
  assert.match(submitHandler, /event\.stopPropagation\(\)/);
  assert.match(submitHandler, /loadOfficialAnnouncements\(\)/);
  assert.doesNotMatch(submitHandler, /load\(currentDays\)/);
});


test("Admin registration queue is protected and supports explicit approve or reject decisions", () => {
  assert.match(html, /id="registration-review"/);
  assert.match(html, /id="registration-queue"/);
  assert.match(script, /\/api\/admin\/registrations/);
  assert.match(script, /decision\s*\}\)/);
  assert.match(route, /router\.get\("\/registrations"/);
  assert.match(route, /router\.patch\("\/registrations\/:id"/);
  assert.match(route, /req\.user\.role !== "admin"/);
  assert.match(route, /SET verification_status = \$2, updated_at = NOW\(\)/);
  assert.doesNotMatch(route, /SET verification_status = \$2, is_verified/);
  assert.match(route, /email_verified_at/);
});


test("Admin dashboard includes a dedicated image moderation queue", () => {
  assert.match(html, /id="image-post-review"/);
  assert.match(html, /id="image-post-queue"/);
  assert.match(script, /\/api\/community\/moderation\/image-posts/);
  assert.match(script, /\/api\/community\/moderation\/image-posts\//);
  assert.match(script, /loadImagePostQueue\(\);/);
  assert.match(script, /reload-image-posts/);
});

test("Cloudflare AI status does not promise unlimited free usage",()=>{
  assert.match(script,/quota et la facturation dépendent de ton offre Cloudflare/);
  const provider=fs.readFileSync(path.join(root,"src/engines/provider.engine.js"),"utf8");
  assert.match(provider,/mode: "cloudflare-workers-ai"/);
  assert.doesNotMatch(provider,/cloudflare-free-tier/);
});
