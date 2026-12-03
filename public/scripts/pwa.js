"use strict";

(() => {
  const isNativeApp = window.Capacitor?.isNativePlatform?.() === true ||
    (location.protocol === "https:" && location.hostname === "localhost");
  if (isNativeApp || !("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js?v=charit-ai-pwa-v1-20261201", { scope: "/" })
      .catch(error => {
        console.warn("CHARIT.AI offline support could not be enabled:", error.message);
      });
  });
})();
