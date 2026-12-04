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

test("conversation offers a voluntary rewarded video when the 30 free messages are used", () => {
  assert.match(app, /async function appendRewardedAdPrompt\(messages, input, send\)/);
  assert.match(app, /Tu as utilisé tes 30 messages gratuits/);
  assert.match(app, /Regarder une pub · \+10/);
  assert.match(app, /if \(Number\(quotaAfterReply\?\.remaining\) === 0\)[\s\S]*appendRewardedAdPrompt/);
  assert.match(app, /if \(Number\(latestQuota\?\.remaining\) === 0\)[\s\S]*appendRewardedAdPrompt/);
});

test("reward is granted only after Unity reports completion and the server quota confirms it", () => {
  assert.match(app, /if \(!outcome\?\.completed\)[\s\S]*Aucun message bonus n’a été ajouté/);
  assert.match(app, /Number\(latest\.bonusMessages \|\| 0\) > Number\(before\.bonusMessages \|\| 0\)/);
  assert.match(app, /grantRewardedAd\w*|runRewardedAd/);
});
