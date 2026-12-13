package com.aygforge.kepceustasi;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * V1.2.1 game vibration. A plain Vibrator.vibrate(effect) has no usage and is often dropped on Android 13+ and on
 * MIUI / HyperOS / One UI (touch-haptics off, Do Not Disturb, battery saver). Game feedback is tagged as MEDIA
 * (API 33+) or GAME audio usage (API 26–32), which follows the system "media vibration" setting instead.
 */
@CapacitorPlugin(name = "GameHaptics")
public class GameHapticsPlugin extends Plugin {

    private Vibrator vibrator() {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return vm != null ? vm.getDefaultVibrator() : null;
        }
        return (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
    }

    @PluginMethod
    public void vibrate(PluginCall call) {
        int ms = Math.max(1, Math.min(500, call.getInt("duration", 30)));
        int amp = call.getInt("amplitude", -1);
        JSObject ret = new JSObject();
        Vibrator v = vibrator();
        if (v == null || !v.hasVibrator()) {
            ret.put("ok", false);
            ret.put("reason", "no_vibrator");
            call.resolve(ret);
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                int a = amp > 0 && v.hasAmplitudeControl() ? Math.min(255, amp) : VibrationEffect.DEFAULT_AMPLITUDE;
                VibrationEffect effect = VibrationEffect.createOneShot(ms, a);
                if (Build.VERSION.SDK_INT >= 33) {
                    v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA));
                } else {
                    AudioAttributes aa = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build();
                    v.vibrate(effect, aa);
                }
            } else {
                v.vibrate(ms);
            }
            ret.put("ok", true);
        } catch (Exception e) {
            ret.put("ok", false);
            ret.put("reason", e.getClass().getSimpleName());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void info(PluginCall call) {
        Vibrator v = vibrator();
        JSObject ret = new JSObject();
        ret.put("hasVibrator", v != null && v.hasVibrator());
        ret.put("amplitudeControl", v != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && v.hasAmplitudeControl());
        ret.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }
}
