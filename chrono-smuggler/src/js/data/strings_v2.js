/* V2 UI strings: sellers, crystal-per-pull rifts, ads and the store. Loaded after strings.js;
 * keys defined here replace the 1.x wording where the mechanic changed. */
(function (G) {
  'use strict';
  const CS = G.CS;
  CS.i18n.pairs({
    // HUD / tags
    'day.sellerTag': ['Selling to you', 'Sana satıyor'], 'day.buyerTag': ['Buying', 'Alıcı'],
    'inv.empty': ['Your shelves are empty. Buy from sellers or open a rift tonight!', 'Rafların boş. Satıcılardan al ya da bu gece bir yarık aç!'],

    // seller panel
    'sell.ask': ['Asking', 'İstenen'], 'sell.yourOffer': ['Your offer', 'Senin teklifin'], 'sell.accept': ['Pay {p}', '{p} öde'],
    'sell.offer': ['Make offer', 'Teklif ver'], 'sell.pass': ['Pass', 'Geç'], 'sell.report': ['Report', 'Bildir'],
    'sell.inspect.cond': ['Check condition', 'Kondisyona bak'], 'sell.inspect.fake': ['Check authenticity', 'Orijinalliğe bak'], 'sell.inspect.hot': ['Check provenance', 'Menşeye bak'],
    'sell.inspectCost': ['−1 patience', '−1 sabır'], 'sell.inspectLocked': ['Better tools at shop level {n}', 'Daha iyi aletler dükkân seviyesi {n}\'de'],
    'sell.inspectDone': ['All checks done', 'Tüm kontroller yapıldı'], 'sell.noPatience': ['Too impatient for more checks', 'Daha fazla kontrole sabrı yok'],
    'sell.claimed': ['claimed', 'iddia'], 'sell.verified': ['verified', 'doğrulandı'], 'sell.unknown': ['?', '?'],
    'sell.genuine': ['Genuine', 'Orijinal'], 'sell.replica': ['REPLICA', 'KOPYA'], 'sell.clean': ['Clean history', 'Temiz geçmiş'], 'sell.hotTag': ['Doubtful origin', 'Kaynağı şüpheli'],
    'sell.authenticity': ['Authenticity', 'Orijinallik'], 'sell.provenance': ['Provenance', 'Menşe'],
    'sell.est': ['Est. resale', 'Tahmini satış'], 'sell.bought': ['Bought for {p}', '{p} coine alındı'], 'sell.passed': ['You passed on the offer.', 'Teklifi geçtin.'],
    'sell.reported': ['Reported to the constable. (+1 reputation)', 'Zabıtaya bildirildi. (+1 itibar)'], 'sell.left': ['The seller walked out.', 'Satıcı çekip gitti.'],
    'sell.help': ['Offers far below their price cost 2 patience. Inspecting reveals the truth — and lowers their price if they exaggerated.', 'Fiyatlarının çok altındaki teklifler 2 sabır yer. İncelemek gerçeği gösterir — abartmışlarsa fiyatları düşer.'],
    'sell.hotWarn': ['Buying it knowingly costs 1 reputation, and it may be confiscated.', 'Bilerek almak 1 itibar kaybettirir ve el konulabilir.'],
    'sell.wallet': ['You have {c}', 'Kasanda {c} var'],
    'sell.hint.firm': ['This is their lowest price.', 'Bu en düşük fiyatı.'], 'sell.hint.room': ['They might come down a bit.', 'Biraz inebilirler.'],
    'sell.hint.start': ['Opening price. Sellers usually leave room.', 'Açılış fiyatı. Satıcılar genelde pay bırakır.'],

    // buyer side of replicas / profits
    'day.profit': ['Profit {p}', 'Kâr {p}'], 'day.loss': ['Loss {p}', 'Zarar {p}'],
    'inv.paid': ['Paid {p}', '{p} ödendi'], 'inv.replica': ['Replica — worth little', 'Kopya — değeri düşük'], 'inv.hot': ['Doubtful origin: may be confiscated', 'Kaynağı şüpheli: el konulabilir'],
    'svc.restoreFake': ['Replicas cannot be restored.', 'Kopyalar restore edilemez.'],
    'svc.desc': ['Restore and clear out stock from the inventory.', 'Envanterden restorasyon ve toptancıya satış yapabilirsin.'],

    // day close
    'close.bought': ['Bought', 'Alınan'], 'close.spent': ['Spent on stock', 'Stoka harcanan'], 'close.net': ['Net today', 'Bugün net'],

    // shop / claw upgrades
    'up.shop.fx': ['{a}–{b} visitors/day · tolerance +{t} · restore up to {r}% ({n}/day) · orders {o} · {i} inspection checks', 'Günde {a}–{b} ziyaretçi · tolerans +{t} · %{r}e kadar restorasyon (günde {n}) · {o} sipariş · {i} inceleme'],
    'up.shop.fx0': ['{a}–{b} visitors/day · tolerance +{t} · no restoration · orders {o} · {i} inspection check', 'Günde {a}–{b} ziyaretçi · tolerans +{t} · restorasyon yok · {o} sipariş · {i} inceleme'],
    'up.claw.fx': ['Green zone +{g} · slip risk ×{s} · bonus find {e}%', 'Yeşil alan +{g} · kayma riski ×{s} · bonus buluntu %{e}'],

    // night prep
    'night.open': ['Open rift', 'Yarığı aç'],
    'night.pullInfo': ['Opening is free. Every pull costs 1 crystal — even a miss. You have {n}.', 'Açmak bedava. Her çekiş 1 kristal — kaçsa bile. Sende {n} var.'],
    'night.green': ['Green {g}', 'Yeşil {g}'],
    'night.lockedType.unstable': ['Needs claw level 2 and 5 rifts ({n}/5).', 'Pençe seviyesi 2 ve 5 yarık gerekir ({n}/5).'],
    'type.stable.d': ['Wide green zone, mostly everyday finds.', 'Geniş yeşil alan, çoğunlukla sıradan buluntular.'],
    'type.standard.d': ['Balanced odds; Rares and Artifacts turn up more often.', 'Dengeli şans; Rare ve Artifact daha sık çıkar.'],
    'type.unstable.d': ['Narrow green, 1–2 anomalies, Artifacts likely — and paradox risk.', 'Dar yeşil, 1–2 anomali, Artifact ihtimali yüksek — ve paradoks riski.'],
    'night.noCrystal': ['No crystals left. Free crystals arrive every morning while you hold fewer than {c}.', 'Kristalin kalmadı. {c}\'dan az kristalin varken her sabah ücretsiz kristal gelir.'],
    'night.forecastV2': ['Rift forecast · sync speed ×{m}', 'Yarık tahmini · senkron hızı ×{m}'],

    // rift
    'rift.abort': ['Leave rift', 'Yarıktan çık'],
    'rift.abortConfirm': ['Close the rift? You keep everything you grabbed, and unused crystals stay with you.', 'Yarık kapansın mı? Yakaladıkların sende kalır, kullanmadığın kristaller de.'],
    'rift.leave': ['Leave', 'Çık'], 'rift.out': ['Out of crystals', 'Kristal bitti'],
    'rift.outBody': ['Watch an ad for one more pull, or close the rift and keep your loot.', 'Bir çekiş daha için reklam izle ya da yarığı kapatıp ganimetini al.'],
    'rift.allDone': ['Nothing left to grab.', 'Yakalanacak bir şey kalmadı.'], 'rift.free': ['FREE', 'BEDAVA'],
    'rift.slip': ['Slipped from the claw!', 'Pençeden kaydı!'], 'rift.refund': ['Crystal refunded', 'Kristal iade'], 'rift.bonus': ['Bonus find!', 'Bonus buluntu!'],
    'rift.hintSelect': ['Pick an object worth a crystal. Click / tap to aim.', 'Bir kristale değecek nesneyi seç. Nişan için tıkla / dokun.'],
    'rift.hintSync': ['Press Space or GRAB in the green! (1 crystal) · Esc to cancel', 'Yeşildeyken Boşluk ya da YAKALA! (1 kristal) · Vazgeçmek için Esc'],
    'rift.cancel': ['Cancel', 'Vazgeç'],

    // night summary
    'sum.pulls': ['Pulls', 'Çekiş'], 'sum.pullsV': ['{n} · {c} crystals', '{n} · {c} kristal'],
    'sum.stats': ['{g} perfect · {y} damaged · {r} missed', '{g} kusursuz · {y} hasarlı · {r} kaçan'],
    'sum.extra': ['Bonus finds: {n}', 'Bonus buluntu: {n}'],

    // morning toasts
    't.gift': ['+{n} free crystals this morning', 'Bu sabah +{n} ücretsiz kristal'], 't.giftGold': ['+{n} Gold Pass crystals', '+{n} Gold Pass kristali'],
    't.capped': ['You hold {c}+ crystals: no free crystals today.', '{c}+ kristalin var: bugün ücretsiz kristal yok.'],
    't.confiscated': ['The constable took {n} item(s) of doubtful origin. (−2 reputation)', 'Zabıta kaynağı şüpheli {n} eşyaya el koydu. (−2 itibar)'],
    't.purchase': ['Bought {item} for {p}', '{item} {p} coine alındı'],

    // ads
    'ad.watch': ['Watch ad · +1 crystal ({n} left today)', 'Reklam izle · +1 kristal (bugün {n} hak)'], 'ad.none': ['No more ad crystals today.', 'Bugünlük reklam kristali bitti.'],
    'ad.fail': ['The ad could not be shown. Try again later.', 'Reklam gösterilemedi. Daha sonra tekrar dene.'], 'ad.cancel': ['Ad closed early — no reward.', 'Reklam erken kapandı — ödül yok.'],
    'ad.ok': ['+1 crystal!', '+1 kristal!'], 'ad.test': ['TEST AD', 'TEST REKLAMI'],
    'ad.testBody': ['Placeholder for a rewarded video. In the mobile app a real ad plays here.', 'Ödüllü video yer tutucusu. Mobil uygulamada burada gerçek bir reklam oynar.'],
    'ad.wait': ['Reward in {s}s', 'Ödül {s} sn sonra'], 'ad.claim': ['Claim +1 crystal', '+1 kristali al'], 'ad.close': ['Close (no reward)', 'Kapat (ödülsüz)'],
    'ad.inter': ['Advertisement', 'Reklam'], 'ad.interBody': ['Placeholder for the end-of-day ad (every {n} days). "Remove Ads" in the store turns these off.', 'Gün sonu reklamının yer tutucusu ({n} günde bir). Mağazadaki "Reklamları Kaldır" bunları kapatır.'],
    'ad.continue': ['Continue', 'Devam'],

    // store
    'store.title': ['Store', 'Mağaza'], 'store.btn': ['Store', 'Mağaza'],
    'store.cs_remove_ads': ['Remove Ads', 'Reklamları Kaldır'], 'store.cs_remove_ads.d': ['Removes end-of-day ads for good. Optional reward ads stay available.', 'Gün sonu reklamlarını kalıcı olarak kaldırır. İsteğe bağlı ödüllü reklamlar kalır.'],
    'store.cs_gold_pass_30': ['Gold Pass · 30 days', 'Gold Pass · 30 gün'], 'store.cs_gold_pass_30.d': ['+2 crystals every in-game morning for 30 days. One-time purchase, does not renew.', '30 gün boyunca her oyun sabahı +2 kristal. Tek seferlik, yenilenmez.'],
    'store.cs_crystals_10': ['Pouch of crystals', 'Kristal kesesi'], 'store.cs_crystals_35': ['Box of crystals', 'Kristal kutusu'], 'store.cs_crystals_80': ['Chest of crystals', 'Kristal sandığı'],
    'store.crystals.d': ['{n} crystals = {n} rift pulls.', '{n} kristal = {n} yarık çekişi.'],
    'store.goldActive': ['Active · {n} days left', 'Aktif · {n} gün kaldı'], 'store.tag.popular': ['Popular', 'Popüler'], 'store.tag.best': ['Best value', 'En avantajlı'],
    'store.owned': ['Owned', 'Sahipsin'], 'store.buy': ['Buy · {p}', 'Satın al · {p}'],
    'store.webNote': ['Purchases are available in the mobile app.', 'Satın almalar mobil uygulamada kullanılabilir.'], 'store.testNote': ['Test mode: no real payment is taken.', 'Test modu: gerçek ödeme alınmaz.'],
    'store.ok': ['Purchase complete!', 'Satın alma tamamlandı!'], 'store.fail': ['Purchase cancelled or failed.', 'Satın alma iptal edildi veya başarısız oldu.'],
    'store.restore': ['Restore purchases', 'Satın almaları geri yükle'], 'store.restored': ['Purchases restored.', 'Satın almalar geri yüklendi.'],
    'store.free': ['Every morning: +{d} free crystals while you hold fewer than {c}.', 'Her sabah: {c}\'dan az kristalin varken +{d} ücretsiz kristal.'],
    'store.ads': ['Reward ads: up to {n} extra crystals per day.', 'Ödüllü reklam: günde {n} ek kristale kadar.'],
    'store.confirm': ['Test purchase: "{n}". No money is charged.', 'Test satın alma: "{n}". Para çekilmez.'],

    // tutorial
    'tut.night': ['This is your lab. Pick an era and a rift type. Opening is free; every pull of the claw costs 1 crystal.', 'Burası laboratuvarın. Bir dönem ve yarık türü seç. Açmak bedava; pençenin her çekişi 1 kristal.'],
    'tut.rift': ['Choose wisely: you cannot afford everything. Click an object, then press Space or GRAB in the GREEN zone. Yellow damages, red misses — and the crystal is spent either way.', 'Akıllı seç: hepsine kristalin yetmez. Bir nesneye tıkla, sonra YEŞİL alanda Boşluk ya da YAKALA\'ya bas. Sarı hasar verir, kırmızı kaçırır — kristal her durumda harcanır.'],
    'tut.seller': ['This visitor wants to SELL. Inspect the item, haggle the price down and resell it for a profit. Watch out for replicas and goods of doubtful origin!', 'Bu ziyaretçi SATMAK istiyor. Eşyayı incele, fiyatı pazarlıkla indir ve kârla geri sat. Kopyalara ve kaynağı şüpheli mallara dikkat!'],
    'tut.summary': ['Your loot is in stock now. Tomorrow you get 2 free crystals — buy cheap, sell dear, and grow the shop.', 'Ganimetin artık stokta. Yarın 2 ücretsiz kristal gelir — ucuza al, pahalıya sat ve dükkânı büyüt.'],
  });
})(typeof window !== 'undefined' ? window : globalThis);
