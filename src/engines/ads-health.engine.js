"use strict";

function getUnityAdsHealth(secret) {
  const configured = typeof secret === "string" && secret.trim().length > 0;
  return {
    status: configured ? "configured" : "not_configured",
    provider: "unity",
    s2sCallbackConfigured: configured,
    secretConfigured: configured
  };
}

module.exports = { getUnityAdsHealth };
