/* =================================
   CHARIT.AI V2 — API CLIENT
================================= */

(() => {
  "use strict";

  // Capacitor Android serves the bundled interface from https://localhost.
  // The website continues using its same-origin /api routes.
  const isNativeApp = window.Capacitor?.isNativePlatform?.() === true ||
    (location.protocol === "https:" && location.hostname === "localhost");
  const API_BASE = isNativeApp
    ? "https://charit-ai.onrender.com/api"
    : "/api";

  async function request(endpoint, options = {}) {
    const config = {
      method: options.method || "GET",
      credentials: "include",
      cache: options.cache || "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body ? {
          "Content-Type": "application/json"
        } : {}),
        ...options.headers
      }
    };

    if (options.body) {
      config.body = JSON.stringify(options.body);
    }

    let response;
    try {
      response = await fetch(`${API_BASE}${endpoint}`, config);
    } catch (error) {
      if (error && error.name === "AbortError") {
        throw new Error("La connexion a expiré. Vérifie Internet puis réessaie.");
      }
      if (error instanceof TypeError) {
        throw new Error("Connexion au serveur impossible. Vérifie ta connexion Internet puis réessaie.");
      }
      throw new Error("La connexion a été interrompue. Réessaie dans un instant.");
    }

    let data = {};

    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const error = new Error(data.error || data.message || "Une erreur est survenue.");
      error.status = response.status;
      error.code = data.code || null;
      error.retryAt = data.retryAt || data.nextChangeAt || null;
      throw error;
    }
    if (config.method !== "GET") {
      const resource = endpoint.startsWith("/characters/") && endpoint.endsWith("/view") ? "analytics" :
        endpoint.startsWith("/characters") ? "characters" : endpoint.startsWith("/favorites") ? "favorites" :
        endpoint.startsWith("/chat") ? "chat" : endpoint.startsWith("/community") ? "community" : "all";
      window.dispatchEvent(new CustomEvent("niyya:data-changed", { detail: { resource, method: config.method, endpoint } }));
    }
    return data;
  }

  const api = {
    health() { return request("/health"); },
    getSession() { return request("/auth/session"); },
    createGuest() { return request("/auth/guest", { method: "POST" }); },
    registerAccount(data) { return request("/auth/register", { method: "POST", body: data }); },
    login(data) { return request("/auth/login", { method: "POST", body: data }); },
    logout() { return request("/auth/logout", { method: "POST" }); },
    changePassword(data) { return request("/auth/password", { method: "POST", body: data }); },
    completeOnboarding(data) { return request("/auth/onboarding", { method: "POST", body: data }); },
    getTrendingCharacters() { return request("/characters/trending"); },
    getCharacters(params = {}) {
      const query = new URLSearchParams(params);
      const suffix = query.toString() ? `?${query.toString()}` : "";
      return request(`/characters${suffix}`);
    },
    getCharacter(id) { return request(`/characters/${encodeURIComponent(id)}`); },
    recordCharacterView(id) { return request(`/characters/${encodeURIComponent(id)}/view`, { method: "POST" }); },
    getMyCharacters() { return request("/characters/mine"); },
    getCharacterSubmissionStatus() { return request("/characters/submission-status"); },
    createCharacter(character) { return request("/characters", { method: "POST", body: character }); },
    updateCharacter(characterId, character) {
      return request(`/characters/${encodeURIComponent(characterId)}`, { method: "PATCH", body: character });
    },
    deleteCharacter(characterId) { return request(`/characters/${encodeURIComponent(characterId)}`, { method: "DELETE" }); },
    submitCharacter(characterId) { return request(`/characters/${encodeURIComponent(characterId)}/submit`, { method: "POST" }); },
    getQuota() { return request("/quota"); },
    getSettings() { return request("/settings"); },
    updateSettings(data) { return request("/settings", { method: "PATCH", body: data }); },
    getFavorites() { return request("/favorites"); },
    addFavorite(characterId) { return request(`/favorites/${encodeURIComponent(characterId)}`, { method: "POST" }); },
    removeFavorite(characterId) { return request(`/favorites/${encodeURIComponent(characterId)}`, { method: "DELETE" }); },
    getConversations() { return request("/chat/conversations"); },
    createConversation(characterId) { return request("/chat/conversations", { method: "POST", body: { characterId } }); },
    getMessages(conversationId) { return request(`/chat/${encodeURIComponent(conversationId)}/messages`); },
    sendMessage(conversationId, message, language = "fr") {
      return request(`/chat/${encodeURIComponent(conversationId)}/messages`, {
        method: "POST", body: { message, language }
      });
    }
  };

  window.NiyyaAPI = Object.freeze(api);
})();
