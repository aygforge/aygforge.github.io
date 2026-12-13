# V1.4 AdMob privacy release notes

Source now includes native Google Mobile Ads SDK (Legacy) 25.5.0 and Google UMP 4.0.0. No Android build was verified in this delivery. Prior V1.3 privacy language stating no advertising SDK must not be reused unchanged for a V1.4 build. Even test ads use an SDK. Gameplay saves are still local. No new account, server, billing or Firebase integration was added.

- Verify actual data collection/sharing and declarations against Google's SDK disclosure documentation: https://developers.google.com/admob/android/privacy/play-data-disclosure
- The advertising SDK may process device identifiers, IP address (approximate location), app interactions and diagnostic information. Update public privacy policy before distribution, including advertising, Google privacy link, privacy options and contact.
- Create appropriate UMP messages in AdMob and test actual consent flow and options on a device. Check target audience/Families, applicable age flags, and advertising settings; do not assume the audience from game genre.
- Update Play Data safety, contains ads, and advertising ID declarations to match the actual shipped build; confirm app-ads.txt and readiness.
- For testing only: default demo IDs, do not earn revenue or click actual ads. Production is opt-in at build time.
