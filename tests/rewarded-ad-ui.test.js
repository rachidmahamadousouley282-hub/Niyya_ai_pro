"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const app = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");

test("rewarded video stays hidden until the free message quota is exhausted", () => {
  assert.match(app, /rewardedButton\.hidden = data\.tier === "vip"[\s\S]*Number\(data\.remaining \?\? 1\) > 0/);
  assert.match(app, /button\.hidden = Number\(quota\?\.remaining \?\? 1\) > 0/);
});

test("conversation offers a voluntary rewarded video when the 10 free messages are used", () => {
  assert.match(app, /async function appendRewardedAdPrompt\(messages, input, send\)/);
  assert.match(app, /Tu as utilisé tes 10 messages gratuits/);
  assert.match(app, /Regarder une pub · \+10/);
  assert.match(app, /quotaExhausted = Number\(quotaAfterReply\?\.remaining\) === 0;[\s\S]*if \(quotaExhausted\)[\s\S]*appendRewardedAdPrompt/);
  assert.match(app, /quotaExhausted = Number\(latestQuota\?\.remaining\) === 0;[\s\S]*if \(quotaExhausted\)[\s\S]*appendRewardedAdPrompt/);
});

test("reward is granted only after Unity reports completion and the server quota confirms it", () => {
  assert.match(app, /if \(!outcome\?\.completed\)[\s\S]*Aucun message bonus n’a été ajouté/);
  assert.match(app, /Number\(latest\.bonusMessages \|\| 0\) > Number\(before\.bonusMessages \|\| 0\)/);
  assert.match(app, /grantRewardedAd\w*|runRewardedAd/);
});


test("rewarded CTA checks native plugin availability and server reward configuration", () => {
  const ads = fs.readFileSync(path.join(__dirname, "../public/scripts/unity-ads.js"), "utf8");
  const api = fs.readFileSync(path.join(__dirname, "../public/scripts/api.js"), "utf8");
  assert.match(ads, /isPluginAvailable\("UnityAds"\)/);
  assert.match(api, /getAdsHealth\(\)/);
  assert.match(app, /adsHealth\.configured === true/);
  assert.match(app, /Publicité momentanément indisponible/);
});


test("10 free messages are enforced by the API and database migration", () => {
  const quota = fs.readFileSync(path.join(__dirname, "../src/routes/quota.routes.js"), "utf8");
  const migration = fs.readFileSync(path.join(__dirname, "../database/migrations/0043_free_quota_10.sql"), "utf8");
  assert.match(quota, /Math\\.max\\(10 \\+ bonus - used, 0\\)/);
  assert.match(quota, /dailyBase: 10/);
  assert.match(migration, /v_limit := 10 \\+ v_u.daily_bonus_messages/);
  assert.match(migration, /GREATEST\\(10 \\+ v_bonus \\+ 10 - v_used, 0\\)/);
  assert.doesNotMatch(migration, /30 \+/);
});


test("Android build registers the Unity Ads Java plugin in MainActivity", () => {
  const script = fs.readFileSync(path.join(__dirname, "../scripts/register-android-unity-plugin.js"), "utf8");
  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  const buildWorkflow = fs.readFileSync(path.join(__dirname, "../.github/workflows/android-build.yml"), "utf8");
  const releaseWorkflow = fs.readFileSync(path.join(__dirname, "../.github/workflows/android-release.yml"), "utf8");
  assert.equal(packageJson.scripts["android:register-plugins"], "node scripts/register-android-unity-plugin.js");
  assert.match(script, /registerPlugin\(UnityAdsPlugin\.class\)/);
  assert.match(buildWorkflow, /npx cap add android[\s\S]*npm run android:register-plugins[\s\S]*npx cap sync android/);
  assert.match(releaseWorkflow, /npx cap add android[\s\S]*npm run android:register-plugins[\s\S]*npx cap sync android/);
});


test("rewarded offer does not steal chat focus or force a message-list jump", () => {
  assert.match(app, /let quotaExhausted = false/);
  assert.match(app, /!ui\.input\.disabled && !quotaExhausted\) ui\.input\.focus\(\)/);
  assert.match(app, /if \(quotaExhausted\) \{\s*ui\.input\.disabled = true;\s*ui\.send\.disabled = true;/);
  const rewardedClick = app.slice(app.indexOf("const granted = await runRewardedAd"), app.indexOf("});\n      }", app.indexOf("const granted = await runRewardedAd")));
  assert.doesNotMatch(rewardedClick, /input\.focus\(\)/);
  const prompt = app.slice(app.indexOf("async function appendRewardedAdPrompt"), app.indexOf("async function initializeRewardedAds"));
  assert.doesNotMatch(prompt, /messages\.scrollTop\s*=\s*messages\.scrollHeight/);
});

test("bottom navigation remains above the full-screen chat without changing its viewport height", () => {
  const css = fs.readFileSync(path.join(__dirname, "../public/styles/components.css"), "utf8");
  assert.match(css, /\.bottom-nav\s*\{\s*z-index:\s*400\s*!important/);
  assert.match(css, /chat-fullscreen-panel\s*\{\s*padding-bottom:\s*calc\(88px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /\.chat-rewarded-ad-prompt\s*\{/);
});
