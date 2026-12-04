"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Community admin review tab is built after the session role is resolved", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /const visibleTabs = isAdmin\s*\?/);
  assert.match(source, /visibleTabs\.forEach/);
  assert.ok(source.indexOf('isAdmin=session?.user?.role==="admin"') < source.indexOf('setTab("all")'));
});

test("Image-only posts are accepted by the database constraint, text-only posts keep their minimum", () => {
  const migration = fs.readFileSync(path.join(__dirname, "../database/migrations/0013_image_only_posts.sql"), "utf8");
  assert.match(migration, /media_data IS NOT NULL AND char_length\(btrim\(body\)\) BETWEEN 0 AND 600/);
  assert.match(migration, /media_data IS NULL AND char_length\(btrim\(body\)\) BETWEEN 2 AND 600/);
});


test("Community member discovery includes a directory, search, profile and follow actions", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /\["search","Découvrir"\]/);
  assert.match(source, /api\("\/members\?limit=20&offset="\+offset\)/);
  assert.match(source, /api\("\/search\?q="/);
  assert.match(source, /showProfile\(member\.id\)/);
  assert.ok(source.includes('api("/profiles/"+encodeURIComponent(member.id)+"/follow"'));
});

test("Member discovery supports loading additional pages without replacing current results", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /api\("\/members\?limit=20&offset="\+offset\)/);
  assert.match(source, /data\.hasMore&&members\.length/);
  assert.match(source, /Charger plus de membres/);
  assert.match(source, /loadMembers\("",true\)/);
});

test("Community sync uses authenticated server-sent events and a slow fallback", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /new EventSource\("\/api\/community\/events"\)/);
  assert.match(source, /addEventListener\("feed_changed"/);
  assert.match(source, /addEventListener\("activity"/);
  assert.match(source, /120000/);
  assert.match(source, /document\.addEventListener\("visibilitychange"/);
  assert.match(source, /window\.addEventListener\("focus"/);
  assert.doesNotMatch(source, /location\.reload\(/);
});
test("Community event service uses PostgreSQL notifications and user-scoped streams", () => {
  const service = fs.readFileSync(path.join(__dirname, "../src/services/community-events.service.js"), "utf8");
  const routes = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(service, /LISTEN/);
  assert.match(service, /pg_notify/);
  assert.match(service, /subscribersByUser/);
  assert.match(routes, /router\.get\("\/events", requireAuth/);
  assert.match(routes, /subscribeCommunityUser\(req\.user\.id, res\)/);
});


test("Official and verified badges stay beside names across feed, profiles and member discovery", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /const verifiedBadge = \(isOfficial, isVerified\)/);
  assert.ok(source.includes("appendNameWithBadge(nameWrap, post.author_name, post.is_official, post.is_verified, post.is_founder, post.author_is_admin, post.author_special_badge)"));
  assert.ok(source.includes("appendNameWithBadge(profileName, p.pseudonym, p.is_official, p.is_verified, p.is_founder, p.is_admin, p.special_badge)"));
  assert.ok(source.includes("appendNameWithBadge(details, member.pseudonym, member.is_official, member.is_verified, member.is_founder, member.is_admin, member.special_badge)"));
  assert.match(source, /Administrateur CHARIT.AI/);
  assert.match(source, /Badge CHARIT.AI attribué par la direction/);
  assert.match(source, /shape.setAttribute\("fill", "#2588F5"\)/);
  assert.match(source, /M12 1\.8 14\.7 4/);




});

test("Member profile photos appear before opening profiles across discovery, feed, activity and comments", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  const routes = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(source, /const createMemberAvatar = \(name, photoUrl, className = "community-avatar"\)/);
  assert.ok(source.includes("createMemberAvatar(member.pseudonym,member.profile_avatar_url)"));
  assert.ok(source.includes("createMemberAvatar(post.author_name,post.author_avatar_url)"));
  assert.ok(source.includes("item.actor_profile_avatar_url"));
  assert.ok(source.includes("comment.author_avatar_url"));
  assert.match(routes, /u\.profile_avatar_url/);
  assert.match(routes, /actor_profile_avatar_url/);
});

test("Following feed distinguishes no followed accounts from followed accounts without posts", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /data\.followedCount > 0/);
  assert.match(source, /Tu suis déjà /);
});


test("Verification badge stays on the same unwrapped line as account name", () => {
  const styles = fs.readFileSync(path.join(__dirname, "../public/styles/community.css"), "utf8");
  assert.match(styles, /\.community-name-line\{[^}]*flex-wrap:nowrap/);
  assert.match(styles, /\.community-name-line strong\{[^}]*white-space:nowrap/);
  assert.match(styles, /\.community-name-line \.community-verified-badge\{[^}]*flex:0 0 16px/);
});

test("Admin marker stays distinct and granting a member badge never changes their role", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  const routes = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.match(source, /const adminBadge = isAdmin =>/);
  assert.match(source, /aria-label", "Administrateur CHARIT.AI"/);
  assert.match(source, /shape\.setAttribute\("fill", "#596579"\)/);
  assert.match(source, /const specialMemberBadge = badgeKey =>/);
  assert.match(source, /community-special-member-badge/);
  assert.match(routes, /\(u\.role = 'admin'\) AS is_admin/);
  assert.match(routes, /is_admin: user\.is_admin/);
  assert.match(source, /appendNameWithBadge\(author,comment\.author_name,false,false,comment\.is_founder,comment\.is_admin,comment\.special_badge\)/);
  const adminRoutes = fs.readFileSync(path.join(__dirname, "../src/routes/admin.routes.js"), "utf8");
  const grantRoute = adminRoutes.slice(adminRoutes.indexOf('router.post("/member-badges/:id"'));
  assert.match(grantRoute, /if \(req\.user\.role !== "admin"\)/);
  assert.match(grantRoute, /role='user'/);
  assert.match(grantRoute, /community_member_badges/);
  assert.doesNotMatch(grantRoute, /UPDATE public\.users SET role|SET is_verified/);
});

test("Community feed becomes the landing view after account initialization", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(source, /Promise\.resolve\(window\.NiyyaAccessReady\)\.then\(openCommunity\)/);
  assert.match(app, /window\.NiyyaAccessReady = accessReady/);
  assert.match(source, /Ton fil d’actualité/);
});

test("Personal account opens as a full-screen page without a close button",()=>{const app=fs.readFileSync(path.join(__dirname,"../public/scripts/app.js"),"utf8");assert.match(app,/element\("div", "niyya-account-page"\)/);const start=app.indexOf("async function openAccount()"),end=app.indexOf("async function openAccountSettings");assert.doesNotMatch(app.slice(start,end),/modal-close/);assert.match(app,/document\.querySelector\("\.niyya-account-page"\)\?\.remove\(\)/);});
test("Member profile is full-screen and notification state uses a discreet dot",()=>{const community=fs.readFileSync(path.join(__dirname,"../public/scripts/community.js"),"utf8"),navigation=fs.readFileSync(path.join(__dirname,"../public/scripts/navigation.js"),"utf8"),app=fs.readFileSync(path.join(__dirname,"../public/scripts/app.js"),"utf8");assert.match(community,/el\("section","community-profile-view"\)/);assert.match(community,/hideSubpageClose\(\)/);assert.match(navigation,/dot\.dataset\.navDot = "community"/);assert.match(app,/data-nav-dot="community"/);assert.match(app,/\/api\/community\/badges/);assert.match(community,/api\("\/notifications"\)/);assert.doesNotMatch(app,/9\+/);});

test("Personal account profile displays the founder and NIYYA recognition badges beside the username", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const start = app.indexOf("async function openAccount()");
  const end = app.indexOf("async function openAccountSettings");
  const profile = app.slice(start, end);
  assert.match(profile, /accountNameWithBadges/);
  assert.match(profile, /community-founder-badge/);
  assert.match(profile, /community-admin-badge/);
  assert.match(profile, /account\?\.special_badge === "special"/);
  assert.match(profile, /account\?\.special_badge === "special"/);
  assert.match(profile, /"#2588F5"/);
  assert.match(profile, /Créateur de CHARIT\.AI/);
  assert.match(profile, /Identité vérifiée/);
  assert.match(profile, /identityName\.replaceWith\(accountNameWithBadges\(profile\)\)/);
});

test("Personal profile has no close control and is styled as a full-screen page", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../public/styles/main.css"), "utf8");
  const start = app.indexOf("async function openAccount()");
  const end = app.indexOf("async function openAccountSettings");
  assert.doesNotMatch(app.slice(start, end), /modal-close/);
  assert.match(css, /\.niyya-account-page\s*\{[\s\S]*position:\s*fixed/);
});
test("Navigation uses a discreet notification dot, not a numeric badge", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const nav = fs.readFileSync(path.join(__dirname, "../public/scripts/navigation.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../public/styles/main.css"), "utf8");
  assert.match(nav, /nav-notification-dot/);
  assert.match(nav, /dot\.dataset\.navDot = "community"/);
  assert.match(app, /data-nav-dot="community"/);
  assert.doesNotMatch(app, /9\+/);
  assert.match(css, /\.nav-notification-dot/);
});
test("Public member profile has an in-page return button and remains full-screen", () => {
  const community = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../public/styles/community.css"), "utf8");
  assert.match(community, /community-profile-back/);
  assert.match(community, /setTab\(currentMode\)/);
  assert.match(css, /\.community-profile-back/);
  assert.match(css, /\.community-profile-view\s*\{[\s\S]*position:\s*fixed/);
});


test("Official account is no longer a separate banner; its publications use the normal feed", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.doesNotMatch(source, /community-official-card/);
  assert.match(source, /Official account posts appear naturally in the chronological feed/);
});

test("Messages open as a full-screen page with no close control and keep the bottom navigation", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../public/styles/main.css"), "utf8");
  const start = app.indexOf("async function openConversationHistory()");
  const end = app.indexOf("async function refreshQuota()", start);
  assert.match(app.slice(start, end), /niyya-messages-page/);
  assert.doesNotMatch(app.slice(start, end), /modal-close/);
  assert.match(css, /\.niyya-messages-page\s*\{[^}]*position:fixed/);
  assert.match(app, /target === "messages"[\s\S]*openConversationHistory\(\)/);
});

test("Conversation history refreshes in place and cleans up its refresh timer", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const start = app.indexOf("async function openConversationHistory()");
  const end = app.indexOf("async function refreshQuota()", start);
  const history = app.slice(start, end);
  assert.match(history, /setInterval\(refreshHistory, 30000\)/);
  assert.match(history, /clearInterval\(refreshTimer\)/);
  assert.match(history, /visibilitychange/);
  assert.doesNotMatch(history, /location\.reload\(/);
});


test("Opening a saved conversation preserves its ID and the bottom navigation replaces the chat view", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(app, /openChat\(result\.character, null, conversation\.id\)/);
  assert.match(app, /function openChatShell\(character\)/);
  assert.match(app, /bottom-nav.*addEventListener\("click",[\s\S]*?chat-fullscreen-modal[\s\S]*?\}, true\)/);
  assert.match(app, /if \(target === "messages"\) \{\s*window\.location\.hash = "messages";\s*openConversationHistory\(\)/);
});


test("Home, character discovery and trends are delegated to the community navigation controller", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const community = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(app, /if \(!\["create", "messages", "profile"\]\.includes\(target\)\) \{/);
  assert.match(app, /bottomNavigation\?\.addEventListener\("click"/);
  assert.match(community, /href === "#discover"\) showStandaloneView\("characters"\)/);
  assert.match(community, /href === "#trending"\) showStandaloneView\("trending"\)/);
  assert.match(community, /navLink\.addEventListener\("click"/);
});


test("Community composer starts compact and expands only when the member chooses to write", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /community-composer-trigger/);
  assert.match(source, /form\.hidden = true/);
  assert.match(source, /trigger\.setAttribute\("aria-expanded","false"\)/);
  assert.match(source, /card\.classList\.add\("is-composing"\)/);
  assert.match(source, /community-cancel/);
});

test("Create menu fully blacks out the landing page and blocks background scrolling", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../public/styles/comfort.css"), "utf8");
  assert.match(app, /niyya-create-menu-open/);
  assert.match(app, /document\.body\.classList\.remove\("niyya-create-menu-open"\)/);
  assert.match(css, /\.niyya-create-menu-backdrop\s*\{[\s\S]*background:\s*#000000\s*!important/);
  assert.match(css, /backdrop-filter:\s*none\s*!important/);
  assert.match(css, /body\.niyya-create-menu-open[\s\S]*overflow:\s*hidden/);
});
test("Comfort stylesheet is loaded and precached with the app shell", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const worker = fs.readFileSync(path.join(__dirname, "../public/service-worker.js"), "utf8");
  assert.match(html, /comfort\.css\?v=niyya-editorial-v7-20261130/);
  assert.match(worker, /comfort\.css\?v=niyya-editorial-v7-20261130/);
  assert.match(worker, /charit-ai-shell-v15/);
});


test("Community feed supports the selected interface language and can be refreshed manually", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /const communityTranslations = \{/);
  assert.match(source, /en: \{/);
  assert.match(source, /es: \{/);
  assert.match(source, /ar: \{/);
  assert.match(source, /localizeCommunityText\(value\)/);
  assert.match(source, /toLocaleDateString\(locale/);
  assert.match(source, /community-refresh/);
  assert.match(source, /niyya:language-changed/);
});


test("Guest publication actions open the account or onboarding flow instead of showing a dead-end toast", () => {
  const community = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(community, /community-auth-action/);
  assert.match(community, /niyya:request-account/);
  assert.match(app, /niyya:request-account/);
  assert.match(app, /niyya:community-ready/);
  assert.ok(app.includes('window.addEventListener("niyya:community-ready"'));
  assert.ok(!app.includes('showToast("Connecte-toi pour publier dans la communauté.")'));
});


test("Personal profile badge flags are returned after a pseudonym change", () => {
  const routes = fs.readFileSync(path.join(__dirname, "../src/routes/community.routes.js"), "utf8");
  assert.ok(routes.includes("RETURNING id,pseudonym,bio,profile_avatar_url,created_at,pseudonym_changed_at,(pseudonym_changed_at+INTERVAL '30 days') AS next_pseudonym_change_at,is_official,is_verified,is_founder,(role='admin') AS is_admin"));
});


test("Personal profile post cards include a confirmed delete action", () => {
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const start = app.indexOf("async function openAccount()");
  const end = app.indexOf("async function openAccountSettings", start);
  const profile = app.slice(start, end);
  assert.match(profile, /niyya-profile-delete-post/);
  assert.match(profile, /window\.confirm\("Supprimer définitivement cette publication \?"\)/);
  assert.match(profile, /method: "DELETE"/);
  assert.match(profile, /\/api\/community\/posts\/" \+ encodeURIComponent\(post\.id\)/);
  assert.match(profile, /card\.remove\(\)/);
});


test("Community post cards display public views and count a post when it enters the viewport", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  assert.match(source, /post\.view_count\|\|0/);
  assert.doesNotMatch(source, /👁/);
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /\/posts\/"\+encodeURIComponent\(post\.id\)\+"\/view/);
});
test("Personal profile displays the view count for each own publication", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(source, /post\.view_count \|\| 0\) \+ " vues"/);
  assert.doesNotMatch(source, /👁/);
});


test("Community home uses a refined editorial interface without decorative glyphs", () => {
  const styles = fs.readFileSync(path.join(__dirname, "../public/styles/comfort.css"), "utf8");
  assert.match(styles, /considered editorial interface/);
  assert.match(styles, /\.community-heading::after\s*\{\s*content:none/);
  assert.match(styles, /\.community-post[^}]*border-radius:13px/);
  assert.match(styles, /\.community-tab\.active/);
  assert.match(styles, /@media\(max-width:600px\)/);
});
test("Home no longer renders the recent-character companion carousel", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.doesNotMatch(html, /id="active-companions"/);
  assert.doesNotMatch(html, /id="companion-rail"/);
  assert.doesNotMatch(app, /renderActiveCompanions/);
});


test("Home and character catalog sections stay hidden until their navigation view is selected", () => {
  const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
  const community = fs.readFileSync(path.join(__dirname, "../public/scripts/community.js"), "utf8");
  const worker = fs.readFileSync(path.join(__dirname, "../public/service-worker.js"), "utf8");
  assert.match(html, /class="hero home-hero" hidden/);
  assert.match(html, /id="trending" hidden/);
  assert.match(html, /id="discover" aria-label="Catalogue des personnages" hidden/);
  assert.match(html, /id="character-categories"[\s\S]*id="character-grid"/);
  assert.match(html, /id="character-categories"[\s\S]*id="character-grid"/);
  assert.match(html, /id="creator-studio" hidden/);
  assert.match(community, /visibleIds = view === "characters"[\s\S]*new Set\(\["discover", "creator-studio"\]\)/);
  assert.match(community, /else \{\s*selectNav\(item\);\s*openCommunity\(\);\s*\}/);
  assert.match(worker, /charit-ai-shell-v14/);
});
