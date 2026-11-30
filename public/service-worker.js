"use strict";

const CACHE_NAME = "niyya-shell-v113";
const SHELL_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.webmanifest",
  "/icons/niyya-icon.svg",
  "/styles/main.css?v=niyya-workspace-nav-v3-20261129",
  "/styles/components.css?v=niyya-workspace-nav-v3-20261129",
  "/styles/responsive.css?v=responsive-safe-area-v1-20261127",
  "/scripts/i18n.js?v=niyya-languages-v3-20261130",
  "/scripts/api.js?v=character-delete-api-v1-20261129",
  "/scripts/analytics.js?v=site-traffic-v1-20261127",
  "/scripts/onboarding.js?v=niyya-languages-v3-20261130",
  "/scripts/navigation.js?v=niyya-workspace-nav-v1-20261128",
  "/scripts/app.js?v=conversation-avatar-v2-20261130",
  "/styles/community.css?v=community-character-announcement-v3-20261129",
  "/styles/home.css?v=black-minimal-v3-20261126",
  "/styles/experience.css?v=niyya-workspace-nav-v1-20261128",
  "/styles/comfort.css?v=niyya-editorial-v6-20261129",
  "/scripts/community.js?v=community-navigation-v4-20261130",
  "/scripts/pwa.js?v=niyya-pwa-v77-20261130"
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
    await Promise.all(keys.filter(key => key.startsWith("niyya-shell-") && key !== CACHE_NAME)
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
    // Open the cached NIYYA shell immediately while Render wakes in the background.
    // Refresh it for the next launch; never cache API data or personal content.
    const refresh = fetch(request, { cache: "no-store" }).then(async response => {
      if (response.ok && response.type === "basic") {
        const contentType = response.headers.get("content-type") || "";
        const html = contentType.includes("text/html") ? await response.clone().text() : "";
        // Do not replace the saved app shell with a hosting-provider splash or error page.
        if (html.includes("<title>NIYYA.ai") && html.includes('class="app-shell"')) {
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
