package com.aygforge.kepceustasi;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONException;

/**
 * V1.5 Phase 06: Google Play Billing bridge (in-app products only, no subscriptions).
 * The game grants contents in JS once per purchase token, saves, and only then calls finish() to
 * acknowledge (non-consumable) or consume (consumable). Pending purchases are reported, never granted.
 * Purchases that were not finished (app closed) come back from queryPurchases() at the next start.
 */
@CapacitorPlugin(name = "GameBilling")
public class GameBillingPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private BillingClient client;
    private final Map<String, ProductDetails> details = new HashMap<>();
    private PluginCall activePurchase;
    private String activeProduct;

    private boolean validActivity() {
        Activity a = getActivity();
        return a != null && !a.isFinishing() && !a.isDestroyed();
    }
    private static JSObject status(String s) {
        JSObject r = new JSObject();
        r.put("status", s);
        return r;
    }
    private static String stateOf(Purchase p) {
        switch (p.getPurchaseState()) {
            case Purchase.PurchaseState.PURCHASED: return "purchased";
            case Purchase.PurchaseState.PENDING: return "pending";
            default: return "unknown";
        }
    }
    private static JSObject toJs(Purchase p, String productId) {
        JSObject o = new JSObject();
        o.put("productId", productId);
        o.put("token", p.getPurchaseToken());
        o.put("orderId", p.getOrderId());
        o.put("state", stateOf(p));
        o.put("acknowledged", p.isAcknowledged());
        return o;
    }
    private static JSArray toJsList(List<Purchase> list) {
        JSArray a = new JSArray();
        if (list == null) return a;
        for (Purchase p : list) for (String id : p.getProducts()) a.put(toJs(p, id));
        return a;
    }

    private void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        main.post(() -> {
            int code = result.getResponseCode();
            PluginCall call = activePurchase;
            String product = activeProduct;
            activePurchase = null;
            activeProduct = null;
            if (call != null) {
                JSObject r = new JSObject();
                r.put("productId", product);
                if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
                    Purchase match = null;
                    for (Purchase p : purchases) if (p.getProducts().contains(product)) match = p;
                    if (match != null) {
                        r.put("state", stateOf(match));
                        r.put("token", match.getPurchaseToken());
                        r.put("orderId", match.getOrderId());
                    } else r.put("state", "failed");
                } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) r.put("state", "cancelled");
                else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) r.put("state", "owned");
                else r.put("state", "failed");
                call.resolve(r);
            }
            // Later state changes (e.g. a pending payment completing) also reach the game while it runs.
            if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
                JSObject ev = new JSObject();
                ev.put("purchases", toJsList(purchases));
                notifyListeners("purchasesUpdated", ev);
            }
        });
    }

    private void connected(PluginCall call, Runnable then) {
        if (client == null) {
            client = BillingClient.newBuilder(getContext())
                .setListener(this::onPurchasesUpdated)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .build();
        }
        if (client.isReady()) { then.run(); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                main.post(() -> {
                    if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) then.run();
                    else call.resolve(status("unavailable"));
                });
            }
            @Override public void onBillingServiceDisconnected() { /* reconnect on the next call */ }
        });
    }

    @PluginMethod public void initialize(PluginCall call) {
        main.post(() -> connected(call, () -> call.resolve(status("ready"))));
    }

    @PluginMethod public void getProducts(PluginCall call) {
        JSArray ids = call.getArray("ids");
        main.post(() -> connected(call, () -> {
            List<QueryProductDetailsParams.Product> list = new ArrayList<>();
            try {
                for (int i = 0; ids != null && i < ids.length(); i++) {
                    list.add(QueryProductDetailsParams.Product.newBuilder().setProductId(ids.getString(i)).setProductType(BillingClient.ProductType.INAPP).build());
                }
            } catch (JSONException e) { call.resolve(status("failed")); return; }
            if (list.isEmpty()) { JSObject r = status("ok"); r.put("products", new JSArray()); call.resolve(r); return; }
            client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(), (result, res) -> main.post(() -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.resolve(status("failed")); return; }
                JSArray out = new JSArray();
                for (ProductDetails d : res.getProductDetailsList()) {
                    ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
                    if (o == null) continue;
                    details.put(d.getProductId(), d);
                    JSObject p = new JSObject();
                    p.put("id", d.getProductId());
                    p.put("price", o.getFormattedPrice());
                    p.put("currency", o.getPriceCurrencyCode());
                    p.put("micros", o.getPriceAmountMicros());
                    out.put(p);
                }
                JSObject r = status("ok");
                r.put("products", out);
                call.resolve(r);
            }));
        }));
    }

    @PluginMethod public void purchase(PluginCall call) {
        String id = call.getString("productId", "");
        main.post(() -> connected(call, () -> {
            ProductDetails d = details.get(id);
            JSObject fail = new JSObject();
            fail.put("productId", id);
            fail.put("state", "failed");
            if (d == null || activePurchase != null || !validActivity()) { call.resolve(fail); return; }
            List<BillingFlowParams.ProductDetailsParams> params = new ArrayList<>();
            params.add(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build());
            activePurchase = call;
            activeProduct = id;
            BillingResult r = client.launchBillingFlow(getActivity(), BillingFlowParams.newBuilder().setProductDetailsParamsList(params).build());
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                activePurchase = null;
                activeProduct = null;
                if (r.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) fail.put("state", "owned");
                call.resolve(fail);
            }
        }));
    }

    // Called by the game only after it has granted the contents and saved: acknowledge or consume.
    @PluginMethod public void finish(PluginCall call) {
        String token = call.getString("token", "");
        boolean consumable = Boolean.TRUE.equals(call.getBoolean("consumable", false));
        main.post(() -> connected(call, () -> {
            if (token.isEmpty()) { call.resolve(status("failed")); return; }
            if (consumable) {
                client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(),
                    (result, t) -> main.post(() -> call.resolve(status(result.getResponseCode() == BillingClient.BillingResponseCode.OK ? "ok" : "failed"))));
            } else {
                client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(),
                    result -> main.post(() -> call.resolve(status(result.getResponseCode() == BillingClient.BillingResponseCode.OK ? "ok" : "failed"))));
            }
        }));
    }

    // Current purchases (owned non-consumables, unconsumed consumables, pending ones) for restore / reconciliation.
    @PluginMethod public void queryPurchases(PluginCall call) {
        main.post(() -> connected(call, () -> client.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (result, list) -> main.post(() -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.resolve(status("failed")); return; }
                JSObject r = status("ok");
                r.put("purchases", toJsList(list));
                call.resolve(r);
            }))));
    }
}
