package com.aygforge.kepceustasi;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.util.UUID;

/** Native Google Mobile Ads bridge. Debug and default release use Google demo ad units. */
@CapacitorPlugin(name = "GameAds")
public class GameAdsPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private ConsentInformation consent;
    private boolean consentUpdated, sdkReady, busy;
    private PluginCall active;
    private Runnable loadTimeout;

    private String adUnit(String kind) {
        String production;
        switch (kind) {
            case "rewarded_continue": production = "ca-app-pub-4335865220444326/3340521659"; break;
            case "rewarded_tip_bonus": production = "ca-app-pub-4335865220444326/9714358311"; break;
            case "rewarded_reroll": production = "ca-app-pub-4335865220444326/3666603525"; break;
            case "rewarded_energy_refill": production = "ca-app-pub-4335865220444326/7414276849"; break;
            case "interstitial": production = "ca-app-pub-4335865220444326/8769263101"; break;
            case "rewarded_patrol_double": production = "ca-app-pub-4335865220444326/9680295182"; break;
            case "rewarded_quick_patrol": production = "ca-app-pub-4335865220444326/2508061375"; break;
            case "rewarded_daily_gift_double": production = "ca-app-pub-4335865220444326/7054131844"; break;
            case "rewarded_dungeon_entry": production = "ca-app-pub-4335865220444326/5741050171"; break;
            case "rewarded_boss_entry": production = "ca-app-pub-4335865220444326/1558921721"; break;
            default: return null;
        }
        if (BuildConfig.PRODUCTION_ADS && !BuildConfig.DEBUG) return production;
        return "interstitial".equals(kind) ? "ca-app-pub-3940256099942544/1033173712" : "ca-app-pub-3940256099942544/5224354917";
    }
    private boolean validActivity() {
        Activity a = getActivity();
        return a != null && !a.isFinishing() && !a.isDestroyed();
    }
    private JSObject status(String status) {
        JSObject r = new JSObject();
        r.put("status", status);
        r.put("privacyRequired", consent != null && consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
        return r;
    }
    private void finish(PluginCall call, String result, boolean earned) {
        if (active != call) return;
        if (loadTimeout != null) main.removeCallbacks(loadTimeout);
        loadTimeout = null;
        active = null;
        busy = false;
        JSObject r = status(result);
        if (earned) { r.put("rewarded", true); r.put("rewardId", UUID.randomUUID().toString()); }
        call.resolve(r);
    }
    private boolean begin(PluginCall call) {
        if (busy || !validActivity()) { call.resolve(status("unavailable")); return false; }
        busy = true; active = call;
        return true;
    }
    @PluginMethod public void initialize(PluginCall call) {
        main.post(() -> {
            if (!begin(call)) return;
            if (consentUpdated && sdkReady && consent.canRequestAds()) { finish(call,"ready",false); return; }
            consent = UserMessagingPlatform.getConsentInformation(getContext());
            try {
                consent.requestConsentInfoUpdate(getActivity(), new ConsentRequestParameters.Builder().build(),
                    () -> {
                        consentUpdated = true;
                        if (!validActivity()) { finish(call,"unavailable",false); return; }
                        UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(), error -> initSdk(call));
                    }, error -> {
                        // Retry consent next time when there is no prior valid decision.
                        consentUpdated = consent.canRequestAds();
                        initSdk(call);
                    });
            } catch (Exception e) { finish(call,"failed",false); }
        });
    }
    private void initSdk(PluginCall call) {
        if (active != call) return;
        if (!validActivity() || !consent.canRequestAds()) { finish(call,"unavailable",false); return; }
        if (sdkReady) { finish(call,"ready",false); return; }
        try {
            MobileAds.initialize(getContext(), result -> main.post(() -> {
                sdkReady = true;
                finish(call,"ready",false);
            }));
        } catch (Exception e) { finish(call,"failed",false); }
    }
    @PluginMethod public void privacyOptions(PluginCall call) {
        main.post(() -> {
            if (!begin(call)) return;
            if (consent == null || consent.getPrivacyOptionsRequirementStatus() != ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
                finish(call,"unavailable",false); return;
            }
            try {
                UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), error -> finish(call, error == null ? "closed" : "failed", false));
            } catch (Exception e) { finish(call,"failed",false); }
        });
    }
    @PluginMethod public void show(PluginCall call) {
        main.post(() -> {
            String kind = call.getString("kind", "");
            String unit = adUnit(kind);
            if (!sdkReady || consent == null || !consent.canRequestAds() || unit == null) { call.resolve(status("unavailable")); return; }
            if (!begin(call)) return;
            // Limit only loading, never the time a person spends in a full-screen ad.
            loadTimeout = () -> finish(call,"failed",false);
            main.postDelayed(loadTimeout, 15000);
            try {
                AdRequest req = new AdRequest.Builder().build();
                if ("interstitial".equals(kind)) {
                    InterstitialAd.load(getContext(), unit, req, new InterstitialAdLoadCallback() {
                        @Override public void onAdFailedToLoad(LoadAdError error) { finish(call,"failed",false); }
                        @Override public void onAdLoaded(InterstitialAd ad) {
                            if (active != call) return;
                            main.removeCallbacks(loadTimeout);
                            if (!validActivity() || !consent.canRequestAds()) { finish(call,"unavailable",false); return; }
                            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                                @Override public void onAdDismissedFullScreenContent() { finish(call,"shown",false); }
                                @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(call,"failed",false); }
                            });
                            try { ad.show(getActivity()); } catch (Exception e) { finish(call,"failed",false); }
                        }
                    });
                } else {
                    RewardedAd.load(getContext(), unit, req, new RewardedAdLoadCallback() {
                        @Override public void onAdFailedToLoad(LoadAdError error) { finish(call,"failed",false); }
                        @Override public void onAdLoaded(RewardedAd ad) {
                            if (active != call) return;
                            main.removeCallbacks(loadTimeout);
                            if (!validActivity() || !consent.canRequestAds()) { finish(call,"unavailable",false); return; }
                            final boolean[] earned = {false};
                            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                                @Override public void onAdDismissedFullScreenContent() { finish(call,earned[0] ? "rewarded" : "cancelled",earned[0]); }
                                @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(call,"failed",false); }
                            });
                            try { ad.show(getActivity(), reward -> earned[0] = true); } catch (Exception e) { finish(call,"failed",false); }
                        }
                    });
                }
            } catch (Exception e) { finish(call,"failed",false); }
        });
    }
}
