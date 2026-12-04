"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"public/index.html"),"utf8");
const i18n=fs.readFileSync(path.join(root,"public/scripts/i18n.js"),"utf8");
const themeCss=fs.readFileSync(path.join(root,"public/styles/theme.css"),"utf8");

test("Saved theme is applied before stylesheets to avoid a light-mode flash",()=>{
  const bootstrap=html.indexOf('localStorage.getItem("niyya-theme")');
  const firstStylesheet=html.indexOf('<link rel="stylesheet"');
  assert.ok(bootstrap>=0);
  assert.ok(firstStylesheet>bootstrap);
  assert.match(html,/meta name="theme-color"/);
  assert.match(html,/documentElement\.dataset\.theme = theme/);
});

test("The settings theme selector persists dark and light choices safely",()=>{
  assert.match(i18n,/const THEME_STORAGE_KEY = "niyya-theme"/);
  assert.match(i18n,/window\.NiyyaTheme = Object\.freeze\(\{ get: getTheme, apply: applyTheme \}\)/);
  assert.match(i18n,/themeSelect\.addEventListener\("change", \(\) => applyTheme\(themeSelect\.value\)\)/);
  assert.match(i18n,/\["dark","Dark"\],\["light","Light"\]/);
  assert.match(i18n,/\["dark","Sombre"\],\["light","Clair"\]/);
  assert.match(i18n,/renderThemeOptions\(\);/);
  assert.match(i18n,/niyya:theme-changed/);
  assert.match(i18n,/themeColor\.content = selected === "light" \? "#f4f5f8" : "#080808"/);
});

test("The light palette covers the main app, chat, navigation, forms, community and dialogs",()=>{
  for(const selector of [
    'html[data-theme="light"] body','html[data-theme="light"] .topbar',
    'html[data-theme="light"] .bottom-nav','html[data-theme="light"] .chat-messages',
    'html[data-theme="light"] .chat-message.assistant','html[data-theme="light"] .chat-message.user',
    'html[data-theme="light"] .chat-composer','html[data-theme="light"] .community-post',
    'html[data-theme="light"] .community-composer','html[data-theme="light"] .niyya-modal .modal-panel',
    'html[data-theme="light"] .niyya-account-page','html[data-theme="light"] .niyya-messages-page',
    'html[data-theme="light"] .community-profile-view','html[data-theme="light"] .niyya-profile-activity-card',
    'html[data-theme="light"] input'
  ]) assert.ok(themeCss.includes(selector),"Missing light-mode coverage: "+selector);
  assert.match(themeCss,/color-scheme:light/);
  assert.match(themeCss,/--theme-accent:#e52b43/);
});

test("Dark mode remains the default without a saved light preference",()=>{
  assert.match(i18n,/return localStorage\.getItem\(THEME_STORAGE_KEY\) === "light" \? "light" : "dark"/);
  assert.match(html,/theme = localStorage\.getItem\("niyya-theme"\) === "light" \? "light" : "dark"/);
});
