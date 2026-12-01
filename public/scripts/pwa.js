"use strict";

(() => {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js?v=charit-ai-pwa-v1-20261201", { scope: "/" })
      .catch(error => {
        // Offline support is optional; the online app must keep working if registration fails.
        console.warn("CHARIT.AI offline support could not be enabled:", error.message);
      });
  });
})();
