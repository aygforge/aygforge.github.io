package com.aygforge.cozfis;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;
import android.view.HapticFeedbackConstants;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * CozFis titreşim eklentisi (v0.4.4).
 * Capacitor Haptics titreşimi "kullanım türü" belirtmeden gönderir; Android 13+ ve bazı üreticiler (sessiz mod, kapalı
 * dokunma titreşimi) bunları bastırabilir. Burada titreşim açıkça oyun/medya türünde gönderilir:
 *   API 33+  VibrationAttributes.USAGE_MEDIA · API 26–32  AudioAttributes.USAGE_GAME · daha eski  eski desen API'si.
 * Desen biçimi navigator.vibrate ile aynıdır: [titre, bekle, titre, …] (ms). Titreşim motoru yoksa dokunma geri bildirimi.
 * Her çağrı logcat'e yazılır (etiket: CozFisHaptics) — gerçek cihazda hata ayıklamak için.
 */
@CapacitorPlugin(name = "CozFisHaptics")
public class CozFisHapticsPlugin extends Plugin {
    private static final String TAG = "CozFisHaptics";
    private Vibrator vibrator;

    @Override
    public void load() {
        vibrator = obtain(getContext());
        Log.i(TAG, "load: hasVibrator=" + (vibrator != null && vibrator.hasVibrator()) + " sdk=" + Build.VERSION.SDK_INT);
    }

    @SuppressWarnings("deprecation")
    static Vibrator obtain(Context c) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
    }

    /** navigator.vibrate deseni → Android dalga biçimi: zamanlar [0, t0, t1, …], genlikler [0, amp, 0, amp, …]. */
    static long[] toTimings(long[] pattern) {
        long[] t = new long[pattern.length + 1];
        t[0] = 0;
        for (int i = 0; i < pattern.length; i++) t[i + 1] = Math.max(0, pattern[i]);
        return t;
    }

    static int[] toAmplitudes(long[] pattern, int amplitude) {
        int a = Math.max(1, Math.min(255, amplitude));
        int[] r = new int[pattern.length + 1];
        r[0] = 0;
        for (int i = 0; i < pattern.length; i++) r[i + 1] = (i % 2 == 0 && pattern[i] > 0) ? a : 0;
        return r;
    }

    static long total(long[] pattern) {
        long s = 0;
        for (long v : pattern) s += Math.max(0, v);
        return s;
    }

    @PluginMethod
    public void pattern(PluginCall call) {
        JSArray arr = call.getArray("pattern");
        int amplitude = call.getInt("amplitude", 255);
        long[] p;
        try {
            p = new long[arr.length()];
            for (int i = 0; i < arr.length(); i++) p[i] = arr.getLong(i);
        } catch (Exception e) {
            call.reject("pattern");
            return;
        }
        JSObject r = new JSObject();
        r.put("mode", play(p, amplitude));
        call.resolve(r);
    }

    @SuppressWarnings("deprecation")
    String play(long[] p, int amplitude) {
        if (p.length == 0 || total(p) == 0) return "empty";
        if (vibrator == null || !vibrator.hasVibrator()) {
            // titreşim motoru yok → dokunma geri bildirimi (sistem ayarına bağlıdır)
            getActivity().runOnUiThread(() -> getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.LONG_PRESS));
            Log.d(TAG, "no vibrator → view haptic");
            return "view";
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                VibrationEffect effect = vibrator.hasAmplitudeControl()
                        ? VibrationEffect.createWaveform(toTimings(p), toAmplitudes(p, amplitude), -1)
                        : VibrationEffect.createWaveform(toTimings(p), -1);
                if (Build.VERSION.SDK_INT >= 33) {
                    vibrator.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA));
                } else {
                    vibrator.vibrate(effect, new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                }
            } else {
                vibrator.vibrate(toTimings(p), -1);
            }
            Log.d(TAG, "vibrate total=" + total(p) + "ms amp=" + amplitude);
            return "vibrator";
        } catch (Exception e) {
            Log.w(TAG, "vibrate failed", e);
            return "error:" + e.getClass().getSimpleName();
        }
    }

    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("hasVibrator", vibrator != null && vibrator.hasVibrator());
        r.put("amplitudeControl", vibrator != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && vibrator.hasAmplitudeControl());
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        r.put("ringerMode", am != null ? am.getRingerMode() : -1);   // 0 sessiz, 1 titreşim, 2 normal
        call.resolve(r);
    }
}
