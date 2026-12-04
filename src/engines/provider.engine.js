"use strict";

/**
 * CHARIT.AI V2
 * Provider Engine
 *
 * Le mode mock est réservé au développement.
 * En production, aucun faux message ne doit être renvoyé à l'utilisateur.
 * Aucun fournisseur payant de secours n'est appelé automatiquement.
 */

const SUPPORTED_PROVIDERS = Object.freeze([
  "mock",
  "cloudflare",
  "openai",
  "anthropic",
  "google"
]);

const DEFAULT_PROVIDER = "mock";
const CLOUDFLARE_DEFAULT_MODEL = "@cf/zai-org/glm-4.7-flash";

function normalizeProvider(provider) {
  if (typeof provider !== "string" || !provider.trim()) {
    return DEFAULT_PROVIDER;
  }

  const normalized = provider.trim().toLowerCase();

  if (!SUPPORTED_PROVIDERS.includes(normalized)) {
    throw new Error("Fournisseur IA non pris en charge.");
  }

  return normalized;
}

/**
 * État opérationnel non sensible, utilisable par le health check.
 * Ne retourne jamais de clé, jeton, identifiant secret ou URL privée.
 */
function getProviderStatus() {
  const provider = normalizeProvider(
    process.env.AI_PROVIDER || DEFAULT_PROVIDER
  );
  const production = process.env.NODE_ENV === "production";

  if (provider === "mock") {
    return {
      provider,
      model: "niyya-mock-v1",
      configured: true,
      ready: !production,
      mode: "development-only",
      blocked: production,
      reason: production
        ? "Le fournisseur mock est interdit en production."
        : null
    };
  }

  if (provider === "cloudflare") {
    const configured = Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID &&
      process.env.CLOUDFLARE_API_TOKEN
    );

    return {
      provider,
      model: process.env.CLOUDFLARE_MODEL || CLOUDFLARE_DEFAULT_MODEL,
      configured,
      ready: configured,
      mode: "cloudflare-workers-ai",
      blocked: false,
      reason: configured
        ? null
        : "Cloudflare Workers AI n'est pas entièrement configuré."
    };
  }

  return {
    provider,
    model: null,
    configured: false,
    ready: false,
    mode: "disabled",
    blocked: true,
    reason: "Cet adaptateur IA n'est pas activé."
  };
}

function getProviderConfig() {
  const provider = normalizeProvider(
    process.env.AI_PROVIDER || DEFAULT_PROVIDER
  );

  if (provider === "mock") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Le fournisseur mock est interdit en production. Configure un fournisseur IA réel."
      );
    }

    return {
      provider: "mock",
      model: "niyya-mock-v1",
      mode: "free",
      apiKey: null
    };
  }

  if (provider === "cloudflare") {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiKey = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !apiKey) {
      throw new Error(
        "Cloudflare Workers AI n'est pas configuré : identifiant de compte ou jeton manquant."
      );
    }

    return {
      provider: "cloudflare",
      model: process.env.CLOUDFLARE_MODEL || CLOUDFLARE_DEFAULT_MODEL,
      mode: "cloudflare-workers-ai",
      accountId,
      apiKey
    };
  }

  // Les autres fournisseurs restent désactivés : aucun fallback payant.
  throw new Error(
    "Cet adaptateur IA n'est pas activé. Aucun fournisseur de secours ne sera appelé."
  );
}

function getAvailableProviders() {
  return SUPPORTED_PROVIDERS.map(provider => {
    if (provider === "mock") {
      return {
        name: "mock",
        configured: true,
        mode: "development-only"
      };
    }

    if (provider === "cloudflare") {
      return {
        name: "cloudflare",
        configured: Boolean(
          process.env.CLOUDFLARE_ACCOUNT_ID &&
          process.env.CLOUDFLARE_API_TOKEN
        ),
        mode: "explicit-opt-in"
      };
    }

    return {
      name: provider,
      configured: false,
      mode: "disabled"
    };
  });
}

module.exports = {
  SUPPORTED_PROVIDERS,
  DEFAULT_PROVIDER,
  normalizeProvider,
  getProviderConfig,
  getProviderStatus,
  getAvailableProviders
};
