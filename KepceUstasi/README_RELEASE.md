> **CURRENT V1.8.0 VC21 production AdMob source update (2026-12-13):** See `V1.8_VC21_PRODUCTION_ADS_REPORT.md` for the authoritative current build commands, verification status and remaining release tasks. All 10 production IDs are configured in source. Earlier version-specific instructions below are historical.

# Ladle Master / Kepçe Ustası V1.4 — AdMob integration (source delivery)

Status: source integration only. The Android SDK / Gradle / npm dependencies were not available in the editing environment; no APK or AAB was built or signed here. Nine targeted JS tests passed using an injected mock native adapter. Full unit, native compilation, consent and Android device tests are required before release.

> **V1.5.0 release candidate (Phase 07):** applicationId `com.aygforge.ladlemaster`, **versionName `1.5.0`, versionCode `19`**
> (highest published so far: VC18 = V1.4.9). The RC bundle in `release/` is **UNSIGNED**: sign it yourself with the
> existing upload key (`jarsigner` or Android Studio *Generate Signed Bundle*) before uploading; never commit or zip the
> keystore. Build: `npm ci && npx vite build && npx cap sync android && cd android && ./gradlew bundleRelease -PproductionAds=true`.
> Store upload is a separate, user-approved step.

## Release identity

- applicationId `com.aygforge.ladlemaster`; versionName `1.4`; versionCode `6`.
- compileSdk / targetSdk 36, minSdk 24, JDK 21, Gradle wrapper 8.14.3.
- Use the existing `LadleMaster_Upload_Key.jks` and its existing alias/password; never generate a new upload key for an update.
- The default debug and release builds use Google's demo ad units. Real ad unit IDs are stored in the native `GameAdsPlugin.java` and mirrored in the JS config. The real app ID is in the Android manifest for UMP.
- Keep V1.4 test-only until the closed test, privacy/data safety disclosures and AdMob review are ready. To publish a production-ad update AFTER uploading versionCode 6, increase versionCode (e.g. 7) first. Debug never uses real units.

## Build on Windows (PowerShell)

Install Node.js, JDK 21 and Android SDK (platforms;android-36, build-tools;36.0.0). Set JAVA_HOME and ANDROID_HOME or android/local.properties. Internet access is needed for npm and Maven/Gradle dependencies.

```powershell
npm ci
npm test
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab` (unsigned, **demo ads**) and `android/app/build/outputs/apk/debug/app-debug.apk` (debug signed; separate `.debug` package). On macOS/Linux use `./gradlew`.

Sign the unsigned bundle using your **existing** upload key (passwords entered at prompt):

```powershell
jarsigner -keystore "<path>\LadleMaster_Upload_Key.jks" -sigalg SHA256withRSA -digestalg SHA-256 -signedjar LadleMaster_V1.4_TEST_SIGNED.aab app/build/outputs/bundle/release/app-release.aab <existing-alias>
jarsigner -verify -verbose -certs LadleMaster_V1.4_TEST_SIGNED.aab
```

Compare upload certificate fingerprints against the previous V1.3 signed AAB and verify the bundle with bundletool before uploading. Do not commit credentials or the keystore.

Production (only once reviewed, with a new versionCode if needed): `.\gradlew.bat bundleRelease -PproductionAds=true` in PowerShell. Sign again with the same key. Never click live ads on your own phone; confirm the Test Ad label on your registered test device before testing. Demo IDs generate no revenue.

## Existing reward design preserved

- Revive: 2 HP, once per run.
- DoubleReward ad unit: existing +40% tip bonus once per run (not 2x); rename in AdMob if desired.
- Reroll: one extra reroll after free reroll, once per run.
- Shop ad unit: existing full energy refill, at most twice per UTC day; rename in AdMob if desired. No reward while energy is full.
- Interstitial: existing pacing (after first two completed runs, at least two runs between ads and at least five minutes since the last displayed interstitial), only on result-to-menu. A rewarded ad suppresses an interstitial for three minutes within the current web session. Failed loads do not count as impressions.
- No banners, app-open ads, chest feature or purchases added.
- Reward verification is client SDK callback only, not server-side verification. No fake rewards on web, error or early close. Native requests serialized; JS blocks duplicate requests.

## AdMob and Play setup / manual verification

1. Publish appropriate privacy messages under AdMob Privacy & messaging; confirm intended audience configuration and applicable consent requirements. UMP checks canRequestAds; when required the settings screen shows an ad privacy button. See https://developers.google.com/admob/android/privacy .
2. Test all five placements with demo ads; verify rewards once, closing before completion, failure/no network, double tap, going to background, language and save persistence; test UMP accept/decline and privacy options. Verify result-to-menu after rewarded and interstitial pacing. Test no ads during battle and no revenue during demo tests.
3. Update public privacy policy, Google Play Data safety / contains ads and advertising ID declarations based on actual SDK configuration. See https://developers.google.com/admob/android/privacy/play-data-disclosure . Verify app-ads.txt and app readiness in AdMob. Review target age/Families policies before enabling production.
4. After production switch, test on AdMob-registered device only when ad has Test Ad label: https://developers.google.com/admob/android/test-ads .

## Web
`npm ci`, `npm run build`; no native plugin = ad unavailable, no fake reward. No billing on web: no price, no purchase.

## Google Play Billing (V1.5 Phase 06)

- Native bridge `GameBillingPlugin.java` (Play Billing Library 8.0.0, in-app products only, no subscriptions).
- Create the in-app products in Play Console with exactly the ids in `src/data/v15/store_p06.json` (list and candidate
  prices in `PHASE_06_REPORT.md`). The game shows only the price returned by Google Play.
- Grant once per purchase token, save, then acknowledge (non-consumable) / consume (consumable). Pending, cancelled
  and failed results grant nothing. Purchases finished while the app was closed are delivered at the next start.
- No server-side receipt verification and no refund revocation (needs a backend + Voided Purchases API).
- Test with license testers on an internal testing track; real purchases are never made by the developer tools.
