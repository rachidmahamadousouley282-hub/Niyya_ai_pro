"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const auth=fs.readFileSync(path.join(__dirname,"../src/routes/auth.routes.js"),"utf8");
const cookies=fs.readFileSync(path.join(__dirname,"../src/utils/cookies.js"),"utf8");
const server=fs.readFileSync(path.join(__dirname,"../src/server.js"),"utf8");
const db=fs.readFileSync(path.join(__dirname,"../src/config/database.js"),"utf8");
test("Guest session creation enforces same-origin requests",()=>{
 assert.match(auth,/router\.post\("\/guest", requireSameOrigin, async/);
});
test("Session cookies default to secure outside explicit local development and tests",()=>{
 assert.match(cookies,/process\.env\.NODE_ENV !== "development" && process\.env\.NODE_ENV !== "test"/);
 assert.match(cookies,/httpOnly: true/);
 assert.match(cookies,/sameSite: "lax"/);
});
test("Startup reports database migration level and AI provider readiness without secrets",()=>{
 assert.match(db,/MAX\(version\).*latest_migration/);
 assert.match(server,/Dernière migration/);
 assert.match(server,/Fournisseur IA/);
 assert.doesNotMatch(server,/API_KEY|DATABASE_URL/);
});
