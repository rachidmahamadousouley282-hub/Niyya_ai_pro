"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");

test("Community interface has shared translations for all five non-French languages", () => {
  const source = fs.readFileSync(path.join(root, "public/scripts/community.js"), "utf8");
  const start = source.indexOf("const communitySharedTranslations =");
  const end = source.indexOf("const localizeCommunityText", start);
  assert.ok(start >= 0 && end > start, "Shared community translations must exist");
  const dictionary = source.slice(start, end);
  for (const language of ["en", "es", "ar", "de", "pt"]) {
    assert.match(dictionary, new RegExp("\\b" + language + ":\\s*\\{"));
  }
  for (const label of ["Créer un compte ou se connecter", "Personnages publics", "Images en attente de validation", "Approuver", "Refuser", "Charger plus de membres"]) {
    assert.ok(dictionary.includes(JSON.stringify(label)), "Missing shared community label: " + label);
  }
  assert.match(source, /de:"de-DE",pt:"pt-PT"/);
});

test("Offline fallback screen follows the selected interface language", () => {
  const offline = fs.readFileSync(path.join(root, "public/offline.html"), "utf8");
  for (const language of ["fr", "en", "es", "ar", "de", "pt"]) {
    assert.ok(offline.includes(language + ":["), "Missing offline translation: " + language);
  }
  assert.match(offline, /document\.documentElement\.dir=lang==="ar"\?"rtl":"ltr"/);
});

test("Settings retain German and Portuguese response-length labels after changing language", () => {
  const i18n = fs.readFileSync(path.join(root, "public/scripts/i18n.js"), "utf8");
  assert.match(i18n, /current === "de" \? "Antwortlänge"/);
  assert.match(i18n, /current === "pt" \? "Tamanho das respostas"/);
  assert.match(i18n, /\["short","Kurz"\].*\["normal","Ausgewogen"\]/s);
  assert.match(i18n, /\["short","Curtas"\].*\["normal","Equilibradas"\]/s);
});
