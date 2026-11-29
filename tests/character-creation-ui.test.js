"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("L'atelier demande uniquement un nom, une description et un premier message", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const fields = source.slice(source.indexOf('const fields = ['), source.indexOf('const controls = {};'));
  assert.match(fields, /\["name", "Nom du personnage"/);
  assert.match(fields, /\["description", "Description du personnage"/);
  assert.match(fields, /\["greeting", "Premier message"/);
  assert.doesNotMatch(fields, /tagline|shortBio|backstory|personalityPrompt|scenario|traits|tags/);
  assert.match(source, /shortBio: description\.slice\(0, 500\)/);
  assert.match(source, /scenario: existingCharacter\?\.scenario \|\|/);
  assert.match(source, /Array\.isArray\(existingCharacter\?\.personality_traits\)/);
  assert.match(source, /backstory: existingCharacter && !descriptionChanged \? \(existingCharacter\.backstory \|\| description\) : description/);
  assert.match(source, /personalityPrompt: existingCharacter && !descriptionChanged \? \(existingCharacter\.personality_prompt \|\| description\) : description/);
});

test("La modification retrouve un identifiant canonique si le formulaire reçoit un identifiant incomplet", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(source, /let editCharacterId = existingCharacter\?\.id/);
  assert.match(source, /const owned = await window\.NiyyaAPI\.getMyCharacters\(\)/);
  assert.match(source, /updateCharacter\(editCharacterId, payload\)/);
  assert.match(source, /Discuter avec mon personnage/);
});

test("La validation des identifiants accepte tout UUID PostgreSQL canonique", () => {
  const route = fs.readFileSync(path.join(__dirname, "../src/routes/characters.routes.js"), "utf8");
  assert.match(route, /const UUID_REGEX = \/\^\[0-9a-f\]\{8\}-\[0-9a-f\]\{4\}-\[0-9a-f\]\{4\}-\[0-9a-f\]\{4\}-\[0-9a-f\]\{12\}\$\/i/);
});

test("Le formulaire n'affiche plus le conseil de sécurité sous les champs", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.doesNotMatch(source, /Conseil : n'inclus pas de coordonnées personnelles/);
  assert.match(source, /form\.append\(status, submit\)/);
});


test("Le bouton de création ouvre toujours un formulaire de création, sans transmettre l'événement comme personnage", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(source, /getElementById\("create-character"\)\.addEventListener\("click", \(\) => openCreator\(\)\)/);
  assert.match(source, /existingCharacter \? "Enregistrer les modifications" : "Créer mon personnage"/);
});

test("La résolution d'identifiant de brouillon est limitée au parcours de modification", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.match(source, /if \(existingCharacter && !editUuidPattern\.test/);
  assert.match(source, /existingCharacter\s*\?\s*await window\.NiyyaAPI\.updateCharacter\(editCharacterId, payload\)\s*:\s*await window\.NiyyaAPI\.createCharacter\(payload\)/);
});


test("La création ne dépend pas du badge quota côté navigateur et les champs appliquent les longueurs minimales du serveur", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.doesNotMatch(source, /const access = await window\.NiyyaAPI\.getQuota\(\);[\s\S]{0,180}if \(!access\.onboarded\)/);
  assert.match(source, /control\.minLength = min \|\| 0/);
  assert.match(source, /\["name", "Nom du personnage"[^\n]+, 2\]/);
  assert.match(source, /\["description", "Description du personnage"[^\n]+, 10\]/);
  assert.match(source, /\["greeting", "Premier message"[^\n]+, 2\]/);
});

test("La création propose une photo facultative, un aperçu et une compression JPEG", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  assert.ok(source.includes("Photo du personnage (facultatif)"));
  assert.ok(source.includes('avatarPicker.accept = "image/*"'));
  assert.ok(source.includes("canvas.toBlob"));
  assert.ok(source.includes("avatarData: avatarData || undefined"));
  assert.ok(source.includes("removeAvatar"));
});


test("Character creation shows private/public choices and only submits after explicit public-review selection", () => {
  const source = fs.readFileSync(path.join(__dirname, "../public/scripts/app.js"), "utf8");
  const route = fs.readFileSync(path.join(__dirname, "../src/routes/characters.routes.js"), "utf8");
  assert.match(source, /Garder mon personnage privé/);
  assert.match(source, /Demander la vérification publique/);
  assert.match(source, /La vérification est ouverte aux comptes ayant terminé leur inscription/);
  assert.match(source, /await window.NiyyaAPI.submitCharacter\(savedCharacter.id\)/);
  assert.match(source, /DEMANDE ENVOYÉE/);
  assert.match(route, /async function requireCreatorReviewAccess/);
  assert.match(route, /age_band/);
  assert.doesNotMatch(route, /requireCreatorAccess|adult_confirmed_at/);
  const savePosition = source.indexOf("const result = existingCharacter");
  const choicePosition = source.indexOf("Demander la vérification publique", savePosition);
  const submitPosition = source.indexOf("submitCharacter(savedCharacter.id)", savePosition);
  assert.ok(choicePosition >= 0 && submitPosition > choicePosition);
});
