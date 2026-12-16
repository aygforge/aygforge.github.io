package com.aygforge.cozfis;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.SystemClock;

import androidx.annotation.NonNull;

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

/** Opt-in rewarded ads and sparse natural-break interstitials; never a dependency for gameplay. */
@CapacitorPlugin(name = "CozFisAds")
public class CozFisAdsPlugin extends Plugin {
    private static final long MIN_SESSION_MS = 10 * 60_000L;
    private static final long INTERVAL_MS = 8 * 60_000L;
    private static final long FULLSCREEN_GAP_MS = 90_000L;
    private static final long AD_LIFETIME_MS = 55 * 60_000L;
    private static final long RETRY_MS = 30_000L;
    private static final long DAY_MS = 86_400_000L;
    private static final int MAX_REWARD = 2, MAX_INTERSTITIAL = 3;
    private final long sessionStart = SystemClock.elapsedRealtime();
    private SharedPreferences prefs;
    private ConsentInformation consent;
    private boolean consentStarted, consentSettled, initializing, initialized, showing, privacyShowing;
    private boolean rLoading, iLoading;
    private int consentEpoch;
    private long rewardLoaded, interLoaded, retryReward, retryInter;
    private long lastFullscreen = Long.MIN_VALUE / 2;
    private RewardedAd reward;
    private InterstitialAd inter;

    @Override public void load() {
        prefs = getContext().getSharedPreferences("cozfis_ads_v1", 0);
        consent = UserMessagingPlatform.getConsentInformation(getContext());
    }

    private void ui(Runnable runnable) {
        Activity a = getActivity();
        if (a != null) a.runOnUiThread(runnable);
    }

    private boolean enabled() { return BuildConfig.COZFIS_ADS_ENABLED; }
    private boolean canRequest() {
        // Only debug uses the demo units; production must have an affirmative UMP state.
        return enabled() && consentSettled && (consent.canRequestAds() || BuildConfig.DEBUG);
    }
    private boolean focused() {
        Activity a = getActivity();
        return a != null && !a.isFinishing() && !a.isDestroyed() && a.hasWindowFocus();
    }

    private void beginConsent() {
        if (!enabled() || consentStarted || !focused()) return;
        consentStarted = true;
        consent.requestConsentInfoUpdate(getActivity(), new ConsentRequestParameters.Builder().build(),
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(), error -> finishConsent()),
            error -> finishConsent());
    }
    private void finishConsent() {
        consentSettled = true;
        initializeIfAllowed();
    }
    private void initializeIfAllowed() {
        if (!canRequest() || initializing || initialized) return;
        initializing = true;
        new Thread(() -> {
            try {
                MobileAds.initialize(getContext(), status -> ui(() -> {
                    initializing = false; initialized = true; preload();
                }));
            } catch (Exception e) { ui(() -> initializing = false); }
        }, "CozFisAdsInit").start();
    }
    private void preload() {
        if (!canRequest() || !initialized || showing || privacyShowing) return;
        long t = SystemClock.elapsedRealtime();
        if (reward != null && t - rewardLoaded >= AD_LIFETIME_MS) reward = null;
        if (inter != null && t - interLoaded >= AD_LIFETIME_MS) inter = null;
        if (reward == null && !rLoading && t >= retryReward && rewardCount() < MAX_REWARD) {
            rLoading = true;
            final int epoch = consentEpoch;
            RewardedAd.load(getContext(), BuildConfig.COZFIS_REWARDED_ID, new AdRequest.Builder().build(),
                new RewardedAdLoadCallback() {
                    @Override public void onAdLoaded(@NonNull RewardedAd ad) {
                        rLoading = false;
                        if (canRequest() && epoch == consentEpoch) { reward = ad; rewardLoaded = SystemClock.elapsedRealtime(); }
                    }
                    @Override public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        rLoading = false; retryReward = SystemClock.elapsedRealtime() + RETRY_MS;
                    }
                });
        }
        if (inter == null && !iLoading && t >= retryInter && interCount() < MAX_INTERSTITIAL) {
            iLoading = true;
            final int epoch = consentEpoch;
            InterstitialAd.load(getContext(), BuildConfig.COZFIS_INTERSTITIAL_ID, new AdRequest.Builder().build(),
                new InterstitialAdLoadCallback() {
                    @Override public void onAdLoaded(@NonNull InterstitialAd ad) {
                        iLoading = false;
                        if (canRequest() && epoch == consentEpoch) { inter = ad; interLoaded = SystemClock.elapsedRealtime(); }
                    }
                    @Override public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        iLoading = false; retryInter = SystemClock.elapsedRealtime() + RETRY_MS;
                    }
                });
        }
    }

    // Persistent local limits (TR midnight). Clock rollback cannot reset the counters.
    private long guardedWall() {
        long t = System.currentTimeMillis();
        long old = prefs.getLong("maxWall", 0);
        long now = Math.max(old, t);
        if (now != old) prefs.edit().putLong("maxWall", now).apply();
        return now;
    }
    private void resetDayIfNeeded() {
        long day = (guardedWall() + 180L * 60_000L) / DAY_MS;
        if (day > prefs.getLong("day", -1)) {
            prefs.edit().putLong("day", day).putInt("rewards", 0).putInt("interstitials", 0).apply();
        }
    }
    private int rewardCount() { resetDayIfNeeded(); return prefs.getInt("rewards", 0); }
    private int interCount() { resetDayIfNeeded(); return prefs.getInt("interstitials", 0); }
    private String validSaveId(PluginCall call) {
        String id = call.getString("saveId", "");
        return id != null && id.matches("[a-zA-Z0-9_-]{1,100}") ? id : "";
    }
    private String receipt(String saveId) { return saveId.isEmpty() ? "" : prefs.getString("receipt." + saveId, ""); }
    private boolean freeForFullscreen() {
        return canRequest() && initialized && focused() && !showing && !privacyShowing;
    }
    private boolean interAllowed() {
        long t = SystemClock.elapsedRealtime();
        return t - sessionStart >= MIN_SESSION_MS && t - lastFullscreen >= FULLSCREEN_GAP_MS
            && guardedWall() - prefs.getLong("lastInter", 0) >= INTERVAL_MS
            && interCount() < MAX_INTERSTITIAL;
    }
    private boolean privacyRequired() {
        return enabled() && consent.getPrivacyOptionsRequirementStatus()
            == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }
    private JSObject result(String key, boolean value) {
        JSObject out = new JSObject(); out.put(key, value); return out;
    }

    @PluginMethod public void status(PluginCall call) {
        ui(() -> {
            if (enabled()) { beginConsent(); initializeIfAllowed(); preload(); }
            String id = validSaveId(call), pending = receipt(id);
            JSObject r = new JSObject();
            r.put("enabled", enabled()); r.put("test", BuildConfig.DEBUG);
            r.put("privacyRequired", privacyRequired()); r.put("busy", showing || privacyShowing);
            r.put("rewardReady", freeForFullscreen() && reward != null && rewardCount() < MAX_REWARD && pending.isEmpty());
            r.put("interReady", freeForFullscreen() && inter != null && interAllowed());
            r.put("rewardRemaining", Math.max(0, MAX_REWARD - rewardCount()));
            r.put("receipt", pending);
            call.resolve(r);
        });
    }

    @PluginMethod public void showRewarded(PluginCall call) {
        ui(() -> {
            String id = validSaveId(call);
            preload();
            if (id.isEmpty() || !receipt(id).isEmpty() || !freeForFullscreen() || reward == null || rewardCount() >= MAX_REWARD) {
                call.resolve(result("earned", false)); return;
            }
            RewardedAd ad = reward; reward = null; showing = true;
            final boolean[] earned = {false}, completed = {false};
            final String[] receiptId = {""};
            Runnable finish = () -> {
                if (completed[0]) return;
                completed[0] = true; showing = false; lastFullscreen = SystemClock.elapsedRealtime();
                JSObject r = result("earned", earned[0]); r.put("receipt", receiptId[0]); call.resolve(r);
                preload();
            };
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() { finish.run(); }
                @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError error) { finish.run(); }
            });
            try {
                ad.show(getActivity(), item -> {
                    if (earned[0]) return;
                    // Persist a unique receipt before returning the result to JS; recover it after a restart.
                    String token = UUID.randomUUID().toString();
                    int count = rewardCount();
                    boolean stored = prefs.edit().putString("receipt." + id, token)
                        .putInt("rewards", count + 1).commit();
                    if (stored) { earned[0] = true; receiptId[0] = token; }
                });
            } catch (Exception e) { finish.run(); }
        });
    }

    @PluginMethod public void ackReward(PluginCall call) {
        ui(() -> {
            String id = validSaveId(call), token = call.getString("receipt", "");
            boolean match = !id.isEmpty() && token != null && !token.isEmpty() && token.equals(receipt(id));
            if (match) prefs.edit().remove("receipt." + id).commit();
            call.resolve(result("ok", match));
        });
    }

    @PluginMethod public void showInterstitial(PluginCall call) {
        ui(() -> {
            preload();
            if (!freeForFullscreen() || inter == null || !interAllowed()) {
                call.resolve(result("shown", false)); return;
            }
            InterstitialAd ad = inter; inter = null; showing = true;
            final boolean[] shown = {false}, completed = {false};
            Runnable finish = () -> {
                if (completed[0]) return;
                completed[0] = true; showing = false; lastFullscreen = SystemClock.elapsedRealtime();
                call.resolve(result("shown", shown[0])); preload();
            };
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdShowedFullScreenContent() {
                    if (shown[0]) return; shown[0] = true;
                    int n = interCount();
                    prefs.edit().putInt("interstitials", n + 1).putLong("lastInter", guardedWall()).apply();
                }
                @Override public void onAdDismissedFullScreenContent() { finish.run(); }
                @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError error) { finish.run(); }
            });
            try { ad.show(getActivity()); } catch (Exception e) { finish.run(); }
        });
    }

    @PluginMethod public void privacyOptions(PluginCall call) {
        ui(() -> {
            if (!privacyRequired() || showing || privacyShowing || !focused()) {
                call.resolve(result("ok", false)); return;
            }
            privacyShowing = true; consentEpoch++; reward = null; inter = null;
            UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), error -> {
                privacyShowing = false;
                reward = null; inter = null;
                initializeIfAllowed(); preload();
                call.resolve(result("ok", error == null));
            });
        });
    }
}
