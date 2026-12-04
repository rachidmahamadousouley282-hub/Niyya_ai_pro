"use strict";

const CACHE_NAME = "charit-ai-shell-v17";
const SHELL_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.webmanifest",
  "/icons/charit-ai-icon.svg",
  "/styles/main.css?v=niyya-workspace-nav-v3-20261129",
  "/styles/components.css?v=niyya-workspace-nav-v3-20261129",
  "/styles/responsive.css?v=responsive-safe-area-v1-20261127",
  "/scripts/i18n.js?v=theme-engine-v1-20261204",
  "/scripts/api.js?v=android-bundled-api-v1-20261203",
  "/scripts/unity-ads.js?v=unity-rewarded-android-test-v1",
  "/scripts/unity-ads.js?v=unity-rewarded-android-test-v1",
  "/scripts/analytics.js?v=android-api-origin-v1-20261203",
  "/scripts/onboarding.js?v=charit-ai-onboarding-v1-20261201",
  "/scripts/navigation.js?v=charit-ai-nav-v1-20261201",
  "/scripts/app.js?v=discovery-order-rotation-v2-20261204",
  "/styles/community.css?v=charit-blue-member-badge-v2",
  "/styles/home.css?v=charit-discovery-order-v2-20261204",
  "/styles/experience.css?v=niyya-workspace-nav-v1-20261128",
  "/styles/comfort.css?v=niyya-editorial-v7-20261130",
  "/styles/theme.css?v=charit-theme-system-v1-20261204",
  "/scripts/community.js?v=community-i18n-v4",
  "/scripts/pwa.js?v=android-disable-pwa-v1-20261203"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(SHELL_URLS.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => (key.startsWith("niyya-shell-") || key.startsWith("charit-ai-shell-")) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Never cache API responses, account data, messages, or private conversations.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    // Dedicated pages must load their own HTML, never the cached home shell.
    if (url.pathname !== "/" && url.pathname !== "/index.html") {
      event.respondWith(fetch(request, { cache: "no-store" }).catch(() => new Response(
        "Cette page nécessite une connexion Internet. Réessaie lorsque le réseau est disponible.",
        { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
      )));
      return;
    }

    // Open the cached CHARIT.AI shell immediately while Render wakes in the background.
    // Refresh it for the next launch; never cache API data or personal content.
    const refresh = fetch(request, { cache: "no-store" }).then(async response => {
      if (response.ok && response.type === "basic") {
        const contentType = response.headers.get("content-type") || "";
        const html = contentType.includes("text/html") ? await response.clone().text() : "";
        // Do not replace the saved app shell with a hosting-provider splash or error page.
        if (html.includes("<title>CHARIT.AI") && html.includes('class="app-shell"')) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("/index.html", response.clone());
          await cache.put("/", response.clone());
        }
      }
      return response;
    });

    event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match("/index.html") || await cache.match("/");
      if (cached) return cached;
      try {
        return await refresh;
      } catch {
        return (await cache.match("/offline.html")) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});
