package com.charitai.unityads;

import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.unity3d.ads.InitializationConfiguration;
import com.unity3d.ads.InitializationListener;
import com.unity3d.ads.LoadConfiguration;
import com.unity3d.ads.RewardedAd;
import com.unity3d.ads.RewardedShowListener;
import com.unity3d.ads.ShowConfiguration;
import com.unity3d.ads.ShowFinishState;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsError;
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

        InitializationConfiguration configuration =
            new InitializationConfiguration.Builder(gameId.trim())
                .withContext(getContext())
                .withTestMode(testMode)
                .build();

        InitializationListener listener = error -> {
            if (error == null) {
                if (nonBehavioral) UnityAds.setNonBehavioral(true);
                JSObject result = new JSObject();
                result.put("initialized", true);
                result.put("testMode", testMode);
                call.resolve(result);
            } else {
                Log.e(TAG, "Initialization failed: " + error.getMessage());
                call.reject("Impossible d'initialiser Unity Ads : " + error.getMessage());
            }
        };

        UnityAds.initialize(configuration, listener);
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

        LoadConfiguration loadConfiguration = new LoadConfiguration.Builder(placement).build();
        RewardedAd.load(loadConfiguration, (rewardedAd, loadError) -> {
            if (rewardedAd == null) {
                adInProgress.set(false);
                String message = loadError == null ? "Aucune publicité disponible." : loadError.getMessage();
                Log.e(TAG, "Rewarded placement " + placement + " load failed: " + message);
                call.reject("Aucune publicité disponible pour le moment. Diagnostic Unity : " + message);
                return;
            }

            AtomicBoolean rewardCallbackReceived = new AtomicBoolean(false);
            ShowConfiguration showConfiguration = new ShowConfiguration.Builder().build();
            rewardedAd.show(getActivity(), showConfiguration, new RewardedShowListener() {
                @Override
                public void onStarted(RewardedAd ad) { }

                @Override
                public void onClicked(RewardedAd ad) { }

                @Override
                public void onRewarded(RewardedAd ad) {
                    // The app waits for Unity's signed server callback before granting messages.
                    rewardCallbackReceived.set(true);
                }

                @Override
                public void onCompleted(RewardedAd ad, ShowFinishState state) {
                    adInProgress.set(false);
                    boolean completed = state == ShowFinishState.COMPLETED && rewardCallbackReceived.get();
                    JSObject result = new JSObject();
                    result.put("completed", completed);
                    result.put("rewardPendingServerVerification", completed);
                    call.resolve(result);
                }

                @Override
                public void onFailed(RewardedAd ad, UnityAdsError showError) {
                    adInProgress.set(false);
                    String message = showError == null ? "Unity Ads show failed." : showError.getMessage();
                    Log.e(TAG, "Rewarded ad show failed: " + message);
                    call.reject("La publicité n'a pas pu être affichée.");
                }
            });
        });
    }
}
