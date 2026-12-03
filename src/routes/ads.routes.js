"use strict";

const express = require("express");
const crypto = require("crypto");
const quotaService = require("../services/quota.service");

const router = express.Router();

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
  const secret = String(process.env.UNITYADS_S2S_SECRET || "").trim();
  if (!secret) return res.status(503).send("Unity Ads reward callback is not configured.");

  const parameters = {};
  for (const [key, value] of Object.entries(req.query || {})) {
    if (typeof value !== "string" || key.length > 80 || value.length > 500) {
      return res.status(400).send("Invalid callback parameters.");
    }
    parameters[key] = value;
  }

  const userId = parameters.sid;
  const offerId = parameters.oid;
  if (!userId || !offerId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return res.status(400).send("Invalid reward identity.");
  }

  try {
    if (!verifyUnitySignature(parameters, secret)) {
      return res.status(403).send("Unity Ads signature mismatch.");
    }

    const reward = await quotaService.grantRewardedVideoAfterVerification({
      userId,
      provider: "unity",
      providerEventId: offerId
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
