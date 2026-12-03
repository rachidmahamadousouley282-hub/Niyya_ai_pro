(() => {
  "use strict";

  const GAME_ID_ANDROID = "800484890";
  const REWARDED_AD_UNIT_ID = "e76a17e4-0673-4d65-babb-bf58aacba5cc";
  const TEST_MODE = true;

  let cachedPlugin = null;
  function nativePlugin() {
    if (cachedPlugin) return cachedPlugin;
    const capacitor = window.Capacitor;
    if (!capacitor || !capacitor.isNativePlatform?.() || capacitor.getPlatform?.() !== "android") return null;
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
