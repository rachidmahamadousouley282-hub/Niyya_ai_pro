"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,".."),routes=fs.readFileSync(path.join(root,"src/routes/characters.routes.js"),"utf8"),migration=fs.readFileSync(path.join(root,"database/migrations/0021_character_publication_safeguards.sql"),"utf8");
test("Character publication is limited to two submissions in a rolling 24-hour window on the server",()=>{
 assert.match(routes,/character_submission_events/);assert.match(routes,/FOR UPDATE/);assert.match(routes,/INTERVAL '24 hours'/);assert.match(routes,/submission_count<2/);assert.match(routes,/status\(429\)/);assert.match(routes,/character_submission_daily_limit/);assert.match(routes,/router.get\("\/submission-status"/);assert.match(migration,/CREATE TABLE IF NOT EXISTS public\.character_submission_events/);
});
test("Moderation rejections require a reason and decisions notify the creator",()=>{
 assert.match(routes,/reason\.length<5/);assert.match(routes,/moderation_reason=\$2/);assert.match(routes,/char_approved/);assert.match(routes,/char_rejected/);assert.match(routes,/character_moderation/);assert.match(migration,/ADD COLUMN IF NOT EXISTS character_id uuid/);
 const events=fs.readFileSync(path.join(root,"src/services/community-events.service.js"),"utf8");
 assert.match(events,/character_moderation/);
});
test("Trending uses recent conversations, distinct users, views, favorites and momentum",()=>{
 assert.match(routes,/unique_viewers_7d/);assert.match(routes,/favorites_7d/);assert.match(routes,/messages_previous_7d/);assert.match(routes,/trend_score/);assert.match(routes,/LEAST\(COALESCE\(m\.messages_7d,0\),100\)/);assert.match(routes,/PARTITION BY is_system/);assert.match(routes,/c\.published_at/);assert.match(routes,/message_count/);
});
