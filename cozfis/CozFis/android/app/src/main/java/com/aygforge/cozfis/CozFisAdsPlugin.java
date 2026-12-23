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

import java.util.TimeZone;
import java.util.UUID;

/** Opt-in rewarded ads (energy, gift chest, fish rescue, lucky bait, fleet return) and return-to-town interstitials;
 *  never a dependency for gameplay. Interstitial pacing (casts, active minutes) is decided by the game.
 *  The Premium ("remove ads") purchase (CozFisBillingPlugin prefs) disables interstitials entirely. */
@CapacitorPlugin(name = "CozFisAds")
public class CozFisAdsPlugin extends Plugin {
    private static final long AD_LIFETIME_MS = 55 * 60_000L;
    private static final long RETRY_MS = 30_000L;
    private static final long DAY_MS = 86_400_000L;
    /** Rewarded kinds and their caps per local calendar day (same values as CAP in monetization.js). */
    private static final String[] KINDS = {"energy", "chest", "rescue", "lucky", "fleet"};
    private static final int[] KIND_MAX = {5, 1, 3, 2, 2};
    private SharedPreferences prefs, billing;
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
        billing = getContext().getSharedPreferences(CozFisBillingPlugin.PREFS, 0);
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
        if (reward == null && !rLoading && t >= retryReward) {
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
        if (inter == null && !iLoading && t >= retryInter && !adsRemoved()) {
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

    // Persistent local limits (local midnight). Clock rollback cannot reset the counters.
    private long guardedWall() {
        long t = System.currentTimeMillis();
        long old = prefs.getLong("maxWall", 0);
        long now = Math.max(old, t);
        if (now != old) prefs.edit().putLong("maxWall", now).apply();
        return now;
    }
    private void resetDayIfNeeded() {
        long wall = guardedWall();
        long day = (wall + TimeZone.getDefault().getOffset(wall)) / DAY_MS;
        if (day > prefs.getLong("day", -1)) {
            SharedPreferences.Editor e = prefs.edit().putLong("day", day).putInt("rewards", 0).putInt("interstitials", 0);
            for (String k : KINDS) e.putInt("rewards." + k, 0);
            e.apply();
        }
    }
    private int kindIndex(String kind) { for (int i = 0; i < KINDS.length; i++) if (KINDS[i].equals(kind)) return i; return -1; }
    private int kindCount(String kind) { resetDayIfNeeded(); return prefs.getInt("rewards." + kind, 0); }
    private int kindLeft(String kind) { int i = kindIndex(kind); return i < 0 ? 0 : Math.max(0, KIND_MAX[i] - kindCount(kind)); }
    private boolean adsRemoved() { return billing.getBoolean("owned." + CozFisBillingPlugin.REMOVE_ADS, false); }
    private String validSaveId(PluginCall call) {
        String id = call.getString("saveId", "");
        return id != null && id.matches("[a-zA-Z0-9_-]{1,100}") ? id : "";
    }
    private String receipt(String saveId) { return saveId.isEmpty() ? "" : prefs.getString("receipt." + saveId, ""); }
    private boolean freeForFullscreen() {
        return canRequest() && initialized && focused() && !showing && !privacyShowing;
    }
    private boolean interAllowed() { return !adsRemoved(); }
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
            r.put("rewardReady", freeForFullscreen() && reward != null && pending.isEmpty());
            r.put("interReady", freeForFullscreen() && inter != null && interAllowed());
            r.put("adsRemoved", adsRemoved());
            JSObject left = new JSObject();
            for (String k : KINDS) left.put(k, kindLeft(k));
            r.put("remaining", left);
            r.put("rewardRemaining", kindLeft("energy"));   // v0.5.2 compatibility
            r.put("receipt", pending);
            r.put("receiptKind", pending.isEmpty() ? "" : prefs.getString("receiptKind." + id, "energy"));
            r.put("receiptCtx", pending.isEmpty() ? "" : prefs.getString("receiptCtx." + id, ""));
            call.resolve(r);
        });
    }

    @PluginMethod public void showRewarded(PluginCall call) {
        ui(() -> {
            String id = validSaveId(call);
            String kind = call.getString("kind", "energy");
            String ctx = call.getString("ctx", "");
            if (ctx == null || !ctx.matches("[a-zA-Z0-9:_.-]{0,120}")) ctx = "";
            final String fKind = kind, fCtx = ctx;
            preload();
            if (id.isEmpty() || kindIndex(kind) < 0 || kindLeft(kind) < 1 || !receipt(id).isEmpty() || !freeForFullscreen() || reward == null) {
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
                    int count = kindCount(fKind);
                    boolean stored = prefs.edit().putString("receipt." + id, token)
                        .putString("receiptKind." + id, fKind).putString("receiptCtx." + id, fCtx)
                        .putInt("rewards." + fKind, count + 1).commit();
                    if (stored) { earned[0] = true; receiptId[0] = token; }
                });
            } catch (Exception e) { finish.run(); }
        });
    }

    @PluginMethod public void ackReward(PluginCall call) {
        ui(() -> {
            String id = validSaveId(call), token = call.getString("receipt", "");
            boolean match = !id.isEmpty() && token != null && !token.isEmpty() && token.equals(receipt(id));
            if (match) prefs.edit().remove("receipt." + id).remove("receiptKind." + id).remove("receiptCtx." + id).commit();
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
                    prefs.edit().putLong("lastInter", guardedWall()).apply();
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
