package com.aygforge.cozfis;

import android.app.Activity;
import android.content.SharedPreferences;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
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
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Google Play Billing (one-time, non-consumable products only):
 *   cozfis_remove_ads          — removes the end-of-day interstitials (rewarded ads stay optional)
 *   cozfis_wf27_cosmetic_pack  — Winter Fest 2027 cosmetic pack (the 10 event-shop cosmetics)
 * Ownership is cached in SharedPreferences so it works offline and survives new saves; Play stays the source of truth
 * (a successful purchases query that no longer lists a product — refund/revoke — clears the cache).
 * Purchases are acknowledged (Play refunds unacknowledged purchases after 3 days); pending payments are not granted.
 */
@CapacitorPlugin(name = "CozFisBilling")
public class CozFisBillingPlugin extends Plugin {
    static final String PREFS = "cozfis_billing_v1";
    static final String REMOVE_ADS = "cozfis_remove_ads";
    static final String WF27_PACK = "cozfis_wf27_cosmetic_pack";
    private static final List<String> PRODUCTS = java.util.Arrays.asList(REMOVE_ADS, WF27_PACK);

    private SharedPreferences prefs;
    private BillingClient client;
    private boolean connecting, connected, queried, detailsLoaded;
    private final Map<String, ProductDetails> details = new HashMap<>();
    private final Set<String> pending = new HashSet<>();
    private final List<Runnable> whenReady = new ArrayList<>();
    private PluginCall buyCall;
    private String buyProduct;

    @Override public void load() {
        prefs = getContext().getSharedPreferences(PREFS, 0);
        client = BillingClient.newBuilder(getContext())
            .setListener(this::onPurchasesUpdated)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
        connect(null);
    }

    private void connect(Runnable then) {
        if (then != null) synchronized (whenReady) { whenReady.add(then); }
        if (connected && client.isReady()) { flush(); return; }
        if (connecting) return;
        connecting = true;
        try {
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult r) {
                    connecting = false;
                    connected = r.getResponseCode() == BillingClient.BillingResponseCode.OK;
                    if (connected) { loadDetails(); queryPurchases(null); }
                    flush();
                }
                @Override public void onBillingServiceDisconnected() { connecting = false; connected = false; }
            });
        } catch (Exception e) { connecting = false; flush(); }
    }
    private void flush() {
        List<Runnable> list;
        synchronized (whenReady) { list = new ArrayList<>(whenReady); whenReady.clear(); }
        for (Runnable r : list) r.run();
    }

    private void loadDetails() {
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        for (String id : PRODUCTS) list.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(), (r, res) -> {
            if (r.getResponseCode() == BillingClient.BillingResponseCode.OK && res != null) {
                for (ProductDetails d : res.getProductDetailsList()) details.put(d.getProductId(), d);
                detailsLoaded = true;
            }
        });
    }

    private interface Done { void run(boolean ok); }
    private void queryPurchases(Done done) {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r, purchases) -> {
            boolean ok = r.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null;
            if (ok) {
                Set<String> seen = new HashSet<>();
                pending.clear();
                for (Purchase p : purchases) { handle(p); for (String id : p.getProducts()) seen.add(id); }
                SharedPreferences.Editor e = prefs.edit();
                for (String id : PRODUCTS) if (!seen.contains(id)) e.remove("owned." + id);   // refunded / revoked
                e.apply();
                queried = true;
            }
            if (done != null) done.run(ok);
        });
    }

    /** Grant on PURCHASED (cached locally), then acknowledge; PENDING is reported but never granted. */
    private boolean handle(Purchase p) {
        boolean ours = false;
        for (String id : p.getProducts()) if (PRODUCTS.contains(id)) ours = true;
        if (!ours) return false;
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
            SharedPreferences.Editor e = prefs.edit();
            for (String id : p.getProducts()) { e.putBoolean("owned." + id, true); pending.remove(id); }
            e.commit();
            if (!p.isAcknowledged()) {
                client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> { });
            }
            return true;
        }
        if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) pending.addAll(p.getProducts());
        return false;
    }

    private void onPurchasesUpdated(BillingResult r, List<Purchase> purchases) {
        int code = r.getResponseCode();
        String status;
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            boolean granted = false, isPending = false;
            for (Purchase p : purchases) {
                if (handle(p)) granted = true;
                else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) isPending = true;
            }
            status = granted ? "purchased" : isPending ? "pending" : "error";
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) status = "cancelled";
        else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            status = "owned";
            queryPurchases(null);
        } else status = "error";
        PluginCall call = buyCall; buyCall = null;
        if (call != null) {
            JSObject out = snapshot(); out.put("status", status); out.put("productId", buyProduct); out.put("code", code);
            call.resolve(out);
        }
    }

    private JSObject snapshot() {
        JSObject out = new JSObject();
        out.put("available", connected && client.isReady());
        out.put("queried", queried);
        JSObject products = new JSObject();
        for (String id : PRODUCTS) {
            ProductDetails d = details.get(id);
            if (d == null || d.getOneTimePurchaseOfferDetails() == null) continue;
            JSObject p = new JSObject();
            p.put("price", d.getOneTimePurchaseOfferDetails().getFormattedPrice());
            products.put(id, p);
        }
        out.put("products", products);
        JSArray owned = new JSArray(), pend = new JSArray();
        for (String id : PRODUCTS) if (prefs.getBoolean("owned." + id, false)) owned.put(id);
        for (String id : pending) pend.put(id);
        out.put("owned", owned); out.put("pending", pend);
        return out;
    }

    @PluginMethod public void status(PluginCall call) {
        connect(() -> {
            if (connected && !detailsLoaded) loadDetails();
            call.resolve(snapshot());
        });
    }

    @PluginMethod public void restore(PluginCall call) {
        connect(() -> {
            if (!connected) { JSObject o = snapshot(); o.put("ok", false); call.resolve(o); return; }
            queryPurchases(ok -> { JSObject o = snapshot(); o.put("ok", ok); call.resolve(o); });
        });
    }

    @PluginMethod public void buy(PluginCall call) {
        String id = call.getString("productId", "");
        if (!PRODUCTS.contains(id)) { call.reject("unknown product"); return; }
        if (buyCall != null) { JSObject o = snapshot(); o.put("status", "busy"); call.resolve(o); return; }
        connect(() -> {
            ProductDetails d = details.get(id);
            Activity a = getActivity();
            if (!connected || d == null || d.getOneTimePurchaseOfferDetails() == null || a == null) {
                if (connected && d == null) loadDetails();
                JSObject o = snapshot(); o.put("status", "unavailable"); call.resolve(o); return;
            }
            BillingFlowParams.ProductDetailsParams pp = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(d).setOfferToken(d.getOneTimePurchaseOfferDetails().getOfferToken()).build();
            BillingFlowParams params = BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(pp)).build();
            buyCall = call; buyProduct = id;
            a.runOnUiThread(() -> {
                BillingResult r = client.launchBillingFlow(a, params);
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) onPurchasesUpdated(r, null);
            });
        });
    }

    @Override protected void handleOnDestroy() {
        try { if (client != null) client.endConnection(); } catch (Exception ignored) { }
    }
}
