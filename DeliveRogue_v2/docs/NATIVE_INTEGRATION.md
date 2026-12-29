# Native integration

**Status: contract only.** The game contains the JavaScript side of the bridge and tests it against a labelled test host. No AdMob, Google Play Billing or StoreKit SDK has been integrated, no receipt has been validated and nothing has been run on a physical phone.

## 1. What ships today

| File | Bridge behaviour |
|---|---|
| `DeliveRogue_Standalone.html` | Reads `window.DeliveRogueNative` once at start. If it is missing, every advertisement and purchase is reported as unavailable and the UI hides or disables it. |
| `DeliveRogue_Dev.html` (built with `--dev`, not a deliverable) | Uses `src/platform/devStub.js`. Its actions are labelled `[TEST]`. |

The HTML has the policy `default-src 'none'` with a script hash. It makes no network request, so all SDK traffic must happen in native code.

## 2. Shell

| Topic | Android | iOS |
|---|---|---|
| Container | `WebView`, JavaScript on, DOM storage on, file and universal file access off | `WKWebView` with the default persistent data store |
| Load | `WebViewAssetLoader`, `https://appassets.androidplatform.net/assets/DeliveRogue_Standalone.html` | `WKURLSchemeHandler` or `loadFileURL` |
| Orientation | `android:screenOrientation="portrait"` | portrait only in `Info.plist` |
| Safe area | Edge-to-edge; the page uses `env(safe-area-inset-*)` | `viewport-fit=cover`; the same variables |
| Sound | `mediaPlaybackRequiresUserGesture` may stay on; audio starts after the first touch | `mediaTypesRequiringUserActionForPlayback` may stay on |
| Links | Block all navigation away from the page | the same |

Keep the origin and scheme fixed after release: `localStorage` belongs to the origin, and changing it hides existing saves.

## 3. Bridge object

Inject before the page script runs (`addDocumentStartJavaScript` / `WKUserScript` at document start).

```ts
interface DeliveRogueNative {
  capabilities: { rewarded: boolean; interstitial: boolean; purchases: boolean };
  showRewarded(q: { requestId: string; placement: Placement; runId: string }): Promise<RewardReply>;
  showInterstitial(q: { requestId: string }): Promise<{ status: 'shown' | 'unavailable' }>;
  getProducts(q: {}): Promise<{ sku: string; price: string }[]>;
  purchase(q: { sku: string; requestId: string }): Promise<PurchaseReply>;
  restore(q: {}): Promise<{ status: 'verified' | 'error'; skus: string[] }>;
}
type Placement = 'revive' | 'double_tips' | 'reroll' | 'daily_case';
type Status = 'verified' | 'canceled' | 'unavailable' | 'error' | 'timeout' | 'duplicate' | 'malformed';
type RewardReply   = { status: Status; requestId?: string; placement?: Placement; runId?: string; token?: string };
type PurchaseReply = { status: Status; sku?: string; transactionId?: string };
```

Do not set a `test` property in production; it switches on the `[TEST]` labels.

Rules enforced by `src/platform/adapters.js`:

- A capability counts only when it is exactly `true`.
- Each call has a 45 s limit, `purchase` about 10 min because store sheets stay open. A later reply is ignored.
- A rewarded reply must be `verified`, repeat the same `requestId`, `placement` and `runId`, and carry a unique `token` of at least 8 characters. Anything else grants nothing.
- Used tokens (the last 300) and all purchase transaction ids are stored in the save, so a repeated callback cannot pay twice.
- Prices are displayed exactly as `getProducts` returns them. The game contains no prices.

If a purchase completes after that limit, the game has granted nothing. Keep the transaction unacknowledged and deliver it through `restore` (non-consumables) or a new purchase call (consumables).

## 4. Rewarded advertisements (AdMob)

1. Preload in native code; set `rewarded` to `true` only when the SDK is initialised and consent is settled.
2. Resolve `verified` only from the earned-reward callback, never from open or close. Closing early is `canceled`.
3. Use server-side verification and take `token` from its transaction id. Without a server, use a random id created in native code, and accept that a modified client can forge it.
4. Collect consent (UMP; ATT on iOS) before the first request.

Interstitials are requested only when a result is dismissed, and only if all of these hold: at least 15 min of play, more than 3 finished runs, at least 2 runs and 180 s since the last one, no rewarded view in that run, no ad-free entitlement.

## 5. Purchases (Play Billing, StoreKit 2)

1. The SKUs are in `PRODUCTS` in `src/content/meta.js`. Create the same ids in both consoles.
2. Validate on a server you control: the Play Developer API for a purchase token, or the signed JWS / App Store Server API for a transaction. Resolve `verified` only after that.
3. Grant first, then acknowledge or consume (Android) or call `finish()` (iOS).
4. `restore` returns only non-consumable SKUs the store reports as owned.
5. **Refunds:** the contract has no revoke message yet. Add one before selling anything permanent.

## 6. Lifecycle and save

| Event | Native action | Game reaction |
|---|---|---|
| Background, incoming call | `webView.onPause()` / default | `visibilitychange`: releases input, pauses the run, suspends audio, saves |
| Return | `onResume()` | Stays paused until the player continues |
| Process killed | none | The run resumes from the last wave-boundary checkpoint |
| Android back | Send an `Escape` key event | Opens or closes the pause screen |

The save lives in `localStorage` as two checksummed slots, `deliverogue.v2.A` and `.B`, with the pointer `deliverogue.v2.ptr`. A write goes to the inactive slot, is read back and only then becomes active. Local data can be edited by the user; it is not a security boundary. A native mirror is recommended because iOS may clear web storage; no such call exists in the contract yet. Players can export and import their save as text in Settings.

## 7. Tests still to do on devices

- [ ] Frame rate, heat and battery over 30 min on low-, mid- and high-end phones
- [ ] Touch latency, two-finger input, gesture navigation at the screen edges
- [ ] Notches, punch holes, tablets, split screen, large system font
- [ ] Calls, alarms, Bluetooth audio changes, silent switch
- [ ] Process death during a run and during a save; full storage; app update keeps the save
- [ ] Rewarded: finished, closed early, no fill, offline, app killed during the advertisement, duplicate callback
- [ ] Purchase: success, cancel, pending, refund, reinstall and restore, family sharing, sheet open for more than 10 min
- [ ] Consent refused; aeroplane mode from the first start
- [ ] Haptics (`navigator.vibrate` does not exist on iOS; a native call would be needed)
