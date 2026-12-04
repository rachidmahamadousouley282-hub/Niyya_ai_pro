"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

process.env.DATABASE_URL ||= "postgres://niyya_test:niyya_test@127.0.0.1:5432/niyya_test";

const database = require("../src/config/database");
let queryResult = { rows: [] };
let lastQuery = null;
const queryCalls = [];
database.query = async (sql, params) => {
  lastQuery = { sql, params };
  queryCalls.push(lastQuery);
  return queryResult;
};

const router = require("../src/routes/characters.routes");
const profileLayer = router.stack.find(layer =>
  layer.route &&
  layer.route.path === "/:characterId" &&
  layer.route.methods.get
);
assert.ok(profileLayer, "La route de fiche personnage doit exister");

const [optionalAuth, requireNotPending, profileHandler] = profileLayer.route.stack.map(layer => layer.handle);
const CHARACTER_ID = "123e4567-e89b-42d3-a456-426614174000";

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test("Un visiteur anonyme peut consulter une fiche publique", async () => {
  queryResult = {
    rows: [{
      id: CHARACTER_ID,
      name: "Mira",
      tagline: "Exploratrice",
      creator_pseudonym: "Auteur"
    }]
  };
  lastQuery = null;

  const req = {
    headers: {},
    params: { characterId: CHARACTER_ID }
  };
  const res = createResponse();
  let nextCalled = false;

  await optionalAuth(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  await requireNotPending(req, res, () => { nextCalled = true; });
  await profileHandler(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.character.name, "Mira");
  assert.deepEqual(lastQuery.params, [CHARACTER_ID, null]);
});

test("Un visiteur anonyme ne peut pas consulter un brouillon privé", async () => {
  queryResult = { rows: [] };
  lastQuery = null;

  const req = {
    headers: {},
    params: { characterId: CHARACTER_ID }
  };
  const res = createResponse();

  await optionalAuth(req, res, () => {});
  await requireNotPending(req, res, () => {});
  await profileHandler(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable ou inaccessible.");
  assert.deepEqual(lastQuery.params, [CHARACTER_ID, null]);
});

test("Le propriétaire authentifié transmet son propre identifiant à la vérification d'accès", async () => {
  const ownerId = "owner-user-id";
  queryResult = {
    rows: [{
      id: CHARACTER_ID,
      name: "Mon brouillon",
      tagline: "Privé",
      creator_pseudonym: "Créateur"
    }]
  };
  lastQuery = null;

  const req = {
    headers: {},
    params: { characterId: CHARACTER_ID },
    user: { id: ownerId, role: "user" }
  };
  const res = createResponse();

  await requireNotPending(req, res, () => {});
  await profileHandler(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.character.name, "Mon brouillon");
  assert.deepEqual(lastQuery.params, [CHARACTER_ID, ownerId]);
});

test("Un identifiant de personnage invalide est refusé avant toute requête SQL", async () => {
  lastQuery = null;
  const req = {
    headers: {},
    params: { characterId: "pas-un-uuid" },
    user: null
  };
  const res = createResponse();

  await requireNotPending(req, res, () => {});
  await profileHandler(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(lastQuery, null);
});


test("La route de modification des brouillons existe et est protégée", () => {
  const layer = router.stack.find(item =>
    item.route && item.route.path === "/:characterId" && item.route.methods.patch
  );
  assert.ok(layer, "La route PATCH /:characterId doit exister");
  assert.equal(layer.route.stack.length, 4, "La modification doit passer par authentification, contrôle de statut et contrôle d'origine");
});


const moderationLayer = router.stack.find(layer =>
  layer.route &&
  layer.route.path === "/:characterId/moderation" &&
  layer.route.methods.patch
);
assert.ok(moderationLayer, "La route de décision de modération doit exister");
const moderationHandler = moderationLayer.route.stack.at(-1).handle;

test("Le refus utilise des statuts SQL littéraux, conserve le personnage privé et enregistre le motif", async () => {
  queryResult = { rows: [{
    id: CHARACTER_ID, owner_user_id: "creator-id", name: "Mira",
    publication_status: "rejected", visibility: "private", published_at: null
  }] };
  lastQuery = null;
  queryCalls.length = 0;
  const req = {
    params: { characterId: CHARACTER_ID },
    body: { decision: "reject", reason: "Contenu à retravailler." },
    user: { id: "admin-id", role: "admin" }
  };
  const res = createResponse();
  await moderationHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  const decisionQuery = queryCalls[0];
  assert.match(decisionQuery.sql, /publication_status='rejected'/);
  assert.match(decisionQuery.sql, /visibility='private'/);
  assert.match(decisionQuery.sql, /published_at=NULL/);
  assert.match(decisionQuery.sql, /moderation_reason=\$2/);
  assert.doesNotMatch(decisionQuery.sql, /publication_status=\$2/);
  assert.match(decisionQuery.sql, /moderator_user_id/);
  assert.match(decisionQuery.sql, /00000000-0000-4000-8000-000000000015/);
  assert.deepEqual(decisionQuery.params, [CHARACTER_ID, "Contenu à retravailler.", "admin-id"]);
});

test("L'approbation utilise des statuts SQL littéraux et rend le personnage public", async () => {
  queryResult = { rows: [{
    id: CHARACTER_ID, owner_user_id: "creator-id", name: "Mira",
    publication_status: "approved", visibility: "public", published_at: new Date()
  }] };
  lastQuery = null;
  queryCalls.length = 0;
  const req = {
    params: { characterId: CHARACTER_ID },
    body: { decision: "approve", reason: "" },
    user: { id: "admin-id", role: "admin" }
  };
  const res = createResponse();
  await moderationHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  const decisionQuery = queryCalls[0];
  assert.match(decisionQuery.sql, /publication_status='approved'/);
  assert.match(decisionQuery.sql, /visibility='public'/);
  assert.match(decisionQuery.sql, /published_at=NOW\(\)/);
  assert.doesNotMatch(decisionQuery.sql, /publication_status=\$2/);
  assert.match(decisionQuery.sql, /moderator_user_id/);
  assert.match(decisionQuery.sql, /00000000-0000-4000-8000-000000000015/);
  assert.deepEqual(decisionQuery.params, [CHARACTER_ID, "admin-id"]);
});

test("Un compte en attente ne peut pas consulter une fiche personnage", async () => {
  queryResult = { rows: [] };
  lastQuery = null;
  const req = {
    headers: {},
    params: { characterId: CHARACTER_ID },
    user: { id: "pending-user", verificationStatus: "pending" }
  };
  const res = createResponse();
  let nextCalled = false;
  await requireNotPending(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.code, "account_pending");
  assert.equal(lastQuery, null);
});
