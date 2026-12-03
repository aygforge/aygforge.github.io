package com.aygforge.cozfis;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** navigator.vibrate desenini Android dalga biçimine çeviren saf mantığın birim testi (JVM'de çalışır). */
public class CozFisHapticsPatternTest {
    @Test
    public void singlePulse() {
        long[] p = { 80 };
        assertArrayEquals(new long[] { 0, 80 }, CozFisHapticsPlugin.toTimings(p));
        assertArrayEquals(new int[] { 0, 255 }, CozFisHapticsPlugin.toAmplitudes(p, 255));
    }

    @Test
    public void onOffPattern() {
        long[] p = { 45, 35, 70 };
        assertArrayEquals(new long[] { 0, 45, 35, 70 }, CozFisHapticsPlugin.toTimings(p));
        assertArrayEquals(new int[] { 0, 200, 0, 200 }, CozFisHapticsPlugin.toAmplitudes(p, 200));
        assertEquals(150, CozFisHapticsPlugin.total(p));
    }

    @Test
    public void clampsAmplitudeAndNegatives() {
        long[] p = { 20, -5, 0 };
        assertArrayEquals(new long[] { 0, 20, 0, 0 }, CozFisHapticsPlugin.toTimings(p));
        assertArrayEquals(new int[] { 0, 255, 0, 0 }, CozFisHapticsPlugin.toAmplitudes(p, 999));
        assertArrayEquals(new int[] { 0, 1, 0, 0 }, CozFisHapticsPlugin.toAmplitudes(p, 0));
    }
}
