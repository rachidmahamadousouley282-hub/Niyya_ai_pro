"use strict";

const express = require("express");
const crypto = require("crypto");
const quotaService = require("../services/quota.service");

const router = express.Router();
const UNITY_CALLBACK_KEYS = new Set(["sid", "oid", "hmac"]);

function buildUnitySignatureInput(parameters) {
  return Object.keys(parameters)
    .filter(key => key !== "hmac")
    .sort()
    .map(key => {
      const value = parameters[key];
      if (typeof value !== "string") throw new Error("Paramètre Unity Ads invalide.");
      return key + "=" + value;
    })
    .join(",");
}

function verifyUnitySignature(parameters, secret) {
  const supplied = parameters.hmac;
  if (typeof supplied !== "string" || !/^[a-f0-9]{32}$/i.test(supplied)) return false;
  const expected = crypto.createHmac("md5", secret)
    .update(buildUnitySignatureInput(parameters))
    .digest("hex");
  const left = Buffer.from(supplied.toLowerCase(), "hex");
  const right = Buffer.from(expected, "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

router.get("/unity/s2s", async (req, res) => {
  // Do not cache signed callbacks or expose callback data to intermediary caches.
  res.set("Cache-Control", "no-store");

  const secret = String(process.env.UNITYADS_S2S_SECRET || "").trim();
  if (!secret) return res.status(503).send("Unity Ads reward callback is not configured.");

  const parameters = Object.create(null);
  const entries = Object.entries(req.query || {});

  // This endpoint is configured with sid, oid and hmac only. Reject duplicate,
  // array-valued, oversized, or unexpected parameters instead of silently
  // accepting ambiguous input that might be interpreted differently upstream.
  if (entries.length !== UNITY_CALLBACK_KEYS.size) {
    return res.status(400).send("Invalid callback parameters.");
  }

  for (const [key, value] of entries) {
    if (!UNITY_CALLBACK_KEYS.has(key) ||
        typeof value !== "string" ||
        key.length > 80 ||
        value.length > 500) {
      return res.status(400).send("Invalid callback parameters.");
    }
    parameters[key] = value;
  }

  if (!parameters.sid || !parameters.oid || !parameters.hmac ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(parameters.sid) ||
      !/^[a-f0-9]{32}$/i.test(parameters.hmac)) {
    return res.status(400).send("Invalid reward identity.");
  }

  try {
    if (!verifyUnitySignature(parameters, secret)) {
      return res.status(403).send("Unity Ads signature mismatch.");
    }

    const reward = await quotaService.grantRewardedVideoAfterVerification({
      userId: parameters.sid,
      provider: "unity",
      providerEventId: parameters.oid
    });

    if (reward.granted === true || reward.reason === "duplicate") {
      return res.status(200).type("text/plain").send("1");
    }
    return res.status(400).send("Reward not granted: " + String(reward.reason || "unknown"));
  } catch (error) {
    console.error("Unity Ads S2S callback failed:", error.message);
    return res.status(500).send("Reward processing failed.");
  }
});

module.exports = router;
