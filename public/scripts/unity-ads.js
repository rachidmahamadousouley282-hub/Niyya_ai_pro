(() => {
  "use strict";

  const GAME_ID_ANDROID = "800484890";
  // Unity dashboard: Monetization > Placements > BP_Rewarded_Android.
  // The app UUID is not the rewarded Ad Unit ID.
  const REWARDED_AD_UNIT_ID = "BP_Rewarded_Android";
  const TEST_MODE = false;

  let cachedPlugin = null;
  function nativePlugin() {
    if (cachedPlugin) return cachedPlugin;
    const capacitor = window.Capacitor;
    if (!capacitor || !capacitor.isNativePlatform?.() || capacitor.getPlatform?.() !== "android") return null;
    // registerPlugin() always returns a JS proxy, even when the native plugin
    // is missing. Check the bridge first so the UI never offers a dead button.
    const registered = typeof capacitor.isPluginAvailable === "function"
      ? capacitor.isPluginAvailable("UnityAds")
      : Boolean(capacitor.Plugins?.UnityAds);
    if (!registered) return null;
    if (typeof capacitor.registerPlugin === "function") {
      cachedPlugin = capacitor.registerPlugin("UnityAds");
      return cachedPlugin;
    }
    cachedPlugin = capacitor.Plugins?.UnityAds || null;
    return cachedPlugin;
  }

  window.CharitUnityAds = Object.freeze({
    isAvailable() {
      return Boolean(nativePlugin());
    },
    async initialize(user) {
      const plugin = nativePlugin();
      if (!plugin) return { available: false };
      const result = await plugin.initialize({
        gameId: GAME_ID_ANDROID,
        testMode: TEST_MODE,
        nonBehavioral: user?.ageBand !== "18_plus"
      });
      return { available: true, ...result };
    },
    async showRewarded(userId) {
      const plugin = nativePlugin();
      if (!plugin) throw new Error("Les publicités récompensées sont disponibles uniquement dans l'application Android.");
      if (!userId) throw new Error("Connecte-toi pour regarder une publicité.");
      return plugin.showRewarded({
        adUnitId: REWARDED_AD_UNIT_ID,
        userId
      });
    },
    getTestMode() {
      return TEST_MODE;
    }
  });
})();