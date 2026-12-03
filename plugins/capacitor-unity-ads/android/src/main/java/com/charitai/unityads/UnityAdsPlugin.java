package com.charitai.unityads;

import android.app.Activity;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.IUnityAdsLoadListener;
import com.unity3d.ads.IUnityAdsShowListener;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsShowOptions;
import com.unity3d.ads.metadata.PlayerMetaData;

import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "UnityAds")
public class UnityAdsPlugin extends Plugin {
    private static final String TAG = "CharitUnityAds";
    private final AtomicBoolean adInProgress = new AtomicBoolean(false);

    @PluginMethod
    public void initialize(PluginCall call) {
        String gameId = call.getString("gameId");
        boolean testMode = call.getBoolean("testMode", true);
        boolean nonBehavioral = call.getBoolean("nonBehavioral", false);

        if (gameId == null || gameId.trim().isEmpty()) {
            call.reject("Unity Ads Game ID manquant.");
            return;
        }

        if (UnityAds.isInitialized()) {
            if (nonBehavioral) UnityAds.setNonBehavioral(true);
            JSObject result = new JSObject();
            result.put("initialized", true);
            result.put("testMode", testMode);
            call.resolve(result);
            return;
        }

        UnityAds.initialize(getContext(), gameId.trim(), testMode, new IUnityAdsInitializationListener() {
            @Override
            public void onInitializationComplete() {
                if (nonBehavioral) UnityAds.setNonBehavioral(true);
                JSObject result = new JSObject();
                result.put("initialized", true);
                result.put("testMode", testMode);
                call.resolve(result);
            }

            @Override
            public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
                Log.e(TAG, "Initialization failed: " + error + " · " + message);
                call.reject("Impossible d'initialiser Unity Ads : " + message);
            }
        });
    }

    @PluginMethod
    public void showRewarded(PluginCall call) {
        String adUnitId = call.getString("adUnitId");
        String userId = call.getString("userId");

        if (!UnityAds.isInitialized()) {
            call.reject("Unity Ads n'est pas initialisé.");
            return;
        }
        if (adUnitId == null || adUnitId.trim().isEmpty() ||
            userId == null || !userId.matches("(?i)[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")) {
            call.reject("Paramètres de publicité invalides.");
            return;
        }
        if (!adInProgress.compareAndSet(false, true)) {
            call.reject("Une publicité est déjà en cours.");
            return;
        }

        final String placement = adUnitId.trim();
        try {
            PlayerMetaData playerMetaData = new PlayerMetaData(getContext());
            playerMetaData.setServerId(userId);
            playerMetaData.commit();
        } catch (Exception error) {
            adInProgress.set(false);
            call.reject("Impossible de préparer la vérification de la récompense.");
            return;
        }

        UnityAds.load(placement, new IUnityAdsLoadListener() {
            @Override
            public void onUnityAdsAdLoaded(String loadedPlacement) {
                Activity activity = getActivity();
                if (activity == null) {
                    adInProgress.set(false);
                    call.reject("Écran Android indisponible.");
                    return;
                }
                activity.runOnUiThread(() ->
                    UnityAds.show(activity, placement, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
                        @Override
                        public void onUnityAdsShowFailure(String failedPlacement, UnityAds.UnityAdsShowError error, String message) {
                            adInProgress.set(false);
                            Log.e(TAG, "Show failed: " + error + " · " + message);
                            call.reject("La publicité n'a pas pu être affichée.");
                        }

                        @Override
                        public void onUnityAdsShowStart(String shownPlacement) { }

                        @Override
                        public void onUnityAdsShowClick(String clickedPlacement) { }

                        @Override
                        public void onUnityAdsShowComplete(String completedPlacement, UnityAds.UnityAdsShowCompletionState state) {
                            adInProgress.set(false);
                            JSObject result = new JSObject();
                            result.put("completed", state == UnityAds.UnityAdsShowCompletionState.COMPLETED);
                            result.put("rewardPendingServerVerification", state == UnityAds.UnityAdsShowCompletionState.COMPLETED);
                            call.resolve(result);
                        }
                    })
                );
            }

            @Override
            public void onUnityAdsFailedToLoad(String failedPlacement, UnityAds.UnityAdsLoadError error, String message) {
                adInProgress.set(false);
                Log.e(TAG, "Load failed: " + error + " · " + message);
                call.reject("Aucune publicité disponible pour le moment.");
            }
        });
    }
}
