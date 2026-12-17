/* UI strings, EN / TR. Every visible interface string lives here. */
(function (G) {
  'use strict';
  const CS = G.CS;
  CS.i18n.pairs({
    // general
    'ui.title': ['Chrono Smuggler', 'Chrono Smuggler'],
    'ui.studio': ['AygForge Studios', 'AygForge Studios'],
    'ui.tagline': ['An antique shop by day. A time smuggler by night.', 'Gündüz antikacı. Gece zaman kaçakçısı.'],
    'ui.continue': ['Continue', 'Devam Et'], 'ui.newGame': ['New Career', 'Yeni Kariyer'], 'ui.settings': ['Settings', 'Ayarlar'],
    'ui.credits': ['Credits', 'Emeği Geçenler'], 'ui.back': ['Back', 'Geri'], 'ui.close': ['Close', 'Kapat'], 'ui.ok': ['OK', 'Tamam'],
    'ui.yes': ['Yes', 'Evet'], 'ui.no': ['No', 'Hayır'], 'ui.cancel': ['Cancel', 'Vazgeç'], 'ui.confirm': ['Confirm', 'Onayla'],
    'ui.resume': ['Resume', 'Devam'], 'ui.pause': ['Paused', 'Duraklatıldı'], 'ui.mainMenu': ['Main Menu', 'Ana Menü'],
    'ui.day': ['Day {n}', '{n}. Gün'], 'ui.coin': ['Coin', 'Coin'], 'ui.crystal': ['Crystals', 'Kristal'], 'ui.rep': ['Reputation', 'İtibar'],
    'ui.coins': ['{n} coins', '{n} coin'], 'ui.crystals': ['{n} crystals', '{n} kristal'], 'ui.crystal1': ['{n} crystal', '{n} kristal'], 'ui.free': ['Free', 'Ücretsiz'],
    'ui.locked': ['Locked', 'Kilitli'], 'ui.max': ['MAX', 'MAKS'], 'ui.level': ['Level {n}', 'Seviye {n}'], 'ui.lv': ['Lv {n}', 'Sv {n}'],
    'ui.newGameWarn': ['Start a new career? Your current save will be replaced.', 'Yeni kariyer başlatılsın mı? Mevcut kayıt silinecek.'],
    'ui.loading': ['Winding the clocks…', 'Saatler kuruluyor…'],
    'ui.saveFail': ['Saving failed — progress may not be kept. ({e})', 'Kayıt başarısız — ilerleme korunmayabilir. ({e})'],
    'ui.noStorage': ['This browser blocks local storage (private mode?). You can play, but progress is lost when the tab closes.', 'Bu tarayıcı yerel depolamayı engelliyor (gizli mod?). Oynayabilirsiniz ama sekme kapanınca ilerleme kaybolur.'], 'ui.recovered': ['A damaged save slot was skipped; the newest valid save was loaded.', 'Bozuk bir kayıt yuvası atlandı; en yeni geçerli kayıt yüklendi.'],
    'ui.riftRecovered': ['The rift was interrupted; your capture in progress was completed safely.', 'Yarık yarıda kesildi; süren yakalaman güvenle tamamlandı.'],
    'ui.portrait': ['Please rotate your device to landscape.', 'Lütfen cihazını yatay çevir.'],
    'ui.credits.body': ['Design, code, pixel art, music and sound: generated procedurally for AygForge Studios.\nNo external assets, fonts or samples are used. Every sprite is drawn by code at runtime.\nThanks for playing!', 'Tasarım, kod, piksel sanat, müzik ve ses: AygForge Studios için prosedürel olarak üretildi.\nHiçbir harici asset, font ya da örnek kullanılmadı. Her sprite çalışma anında kodla çizilir.\nOynadığın için teşekkürler!'],
    'ui.version': ['Version {v}', 'Sürüm {v}'],
    'ui.notEnoughCoin': ['Not enough coins.', 'Yeterli coin yok.'], 'ui.notEnoughCrystal': ['Not enough crystals.', 'Yeterli kristal yok.'],
    'ui.cantNow': ['That isn\'t possible right now.', 'Bu şu an mümkün değil.'],
    'ui.esc': ['Esc', 'Esc'], 'ui.space': ['Space', 'Boşluk'],

    // phases
    'phase.day': ['Shop open', 'Dükkân açık'], 'phase.dayClose': ['Closing time', 'Kapanış'], 'phase.night': ['Night prep', 'Gece hazırlığı'],
    'phase.rift': ['Rift active', 'Yarık aktif'], 'phase.riftSummary': ['Night report', 'Gece raporu'],

    // eras & rarities
    'era.ww': ['Wild West', 'Vahşi Batı'], 'era.rome': ['Ancient Rome', 'Antik Roma'], 'era.viking': ['Viking Age', 'Viking Çağı'],
    'era.egypt': ['Ancient Egypt', 'Antik Mısır'], 'era.japan': ['Feudal Japan', 'Feodal Japonya'], 'era.future': ['Far Future', 'Uzak Gelecek'], 'era.egg': ['Easter Eggs', 'Easter Egg'], 'era.any': ['Any era', 'Her dönem'],
    'era.ww.fx': ['Dusty gusts push objects sideways.', 'Tozlu rüzgârlar nesneleri yana iter.'],
    'era.rome.fx': ['Heavy relics: slower drift, slower retract.', 'Ağır kalıntılar: yavaş sürüklenme, yavaş geri çekme.'],
    'era.viking.fx': ['Icy currents make objects slide.', 'Buzlu akıntılar nesneleri kaydırır.'],
    'era.egypt.fx': ['Fragile sand-worn goods: yellow grabs lose a little more.', 'Kumdan aşınmış kırılgan eşyalar: sarı yakalama biraz daha kaybettirir.'],
    'era.japan.fx': ['Gentle waves ripple everything up and down.', 'Hafif dalgalar her şeyi yukarı aşağı sallar.'],
    'era.future.fx': ['Glitches make objects blink to new spots.', 'Glitch\'ler nesneleri yeni noktalara ışınlar.'],
    'rar.C': ['Common', 'Common'], 'rar.U': ['Uncommon', 'Uncommon'], 'rar.R': ['Rare', 'Rare'], 'rar.A': ['Artifact', 'Artifact'], 'rar.E': ['Easter Egg', 'Easter Egg'],
    'rar.short.C': ['C', 'C'], 'rar.short.U': ['U', 'U'], 'rar.short.R': ['R', 'R'], 'rar.short.A': ['A', 'A'], 'rar.short.E': ['E', 'E'],

    // shop & claw levels
    'shopLv.1': ['Dusty Corner', 'Tozlu Köşe'], 'shopLv.2': ['Neat Little Shop', 'Derli Toplu Dükkân'], 'shopLv.3': ['Curiosity House', 'Merak Evi'],
    'shopLv.4': ['Collector\'s Gallery', 'Koleksiyoncu Galerisi'], 'shopLv.5': ['Grand Emporium', 'Büyük Mağaza'], 'shopLv.6': ['The Chrono Exchange', 'Krono Borsası'],
    'clawLv.1': ['Rusty Grabber', 'Paslı Kapıcı'], 'clawLv.2': ['Brass Hook', 'Pirinç Kanca'], 'clawLv.3': ['Steel Gripper', 'Çelik Kavrayıcı'],
    'clawLv.4': ['Chrome Talon', 'Krom Pençe'], 'clawLv.5': ['Golden Grasp', 'Altın Kavrayış'], 'clawLv.6': ['Eternity Claw', 'Eternity Claw'],
    'up.shop': ['Shop', 'Dükkân'], 'up.claw': ['Temporal Claw', 'Zaman Pençesi'],
    'up.shop.fx': ['{a}–{b} customers/day · tolerance +{t} · restore up to {r}% ({n}/day) · orders {o}', 'Günde {a}–{b} müşteri · tolerans +{t} · %{r}e kadar restorasyon (günde {n}) · {o} sipariş'],
    'up.shop.fx0': ['{a}–{b} customers/day · tolerance +{t} · no restoration · orders {o}', 'Günde {a}–{b} müşteri · tolerans +{t} · restorasyon yok · {o} sipariş'],
    'up.claw.fx': ['Rift time +{s}s · green zone +{g} · motor +{m}%', 'Yarık süresi +{s}sn · yeşil alan +{g} · motor +%{m}'],
    'up.buy': ['Upgrade · {c}', 'Geliştir · {c}'], 'up.next': ['Next:', 'Sonraki:'], 'up.now': ['Now:', 'Şimdi:'],
    'up.done': ['{name} upgraded to level {n}!', '{name} seviye {n} oldu!'],

    // reputation titles
    'repTitle.0': ['Unknown Dealer', 'Tanınmayan Satıcı'], 'repTitle.1': ['Local Curiosity', 'Mahallenin Merakı'], 'repTitle.2': ['Trusted Trader', 'Güvenilir Tüccar'],
    'repTitle.3': ['Renowned Antiquarian', 'Ünlü Antikacı'], 'repTitle.4': ['Master of Provenance', 'Menşe Ustası'], 'repTitle.5': ['Legend of the Street', 'Çarşının Efsanesi'],

    // archetypes
    'arch.collector': ['Collector', 'Koleksiyoncu'], 'arch.historian': ['Historian', 'Tarihçi'], 'arch.haggler': ['Haggler', 'Pazarlıkçı'], 'arch.wealthy': ['Wealthy Patron', 'Varlıklı Müşteri'],
    'arch.techie': ['Tech Enthusiast', 'Teknoloji Meraklısı'], 'arch.mystery': ['Mysterious Buyer', 'Gizemli Alıcı'], 'arch.hasty': ['In a Hurry', 'Aceleci'], 'arch.nostalgic': ['Nostalgic', 'Nostaljik'],
    'arch.special': ['Special Customer', 'Özel Müşteri'], 'arch.rival': ['Rival', 'Rakip'],

    // day / negotiation
    'day.next': ['Ring in next customer', 'Sıradaki müşteriyi çağır'], 'day.waiting': ['{n} customers waiting', '{n} müşteri bekliyor'], 'day.noneLeft': ['No more customers today.', 'Bugün başka müşteri yok.'],
    'day.close': ['Close shop', 'Dükkânı kapat'], 'day.closeEarly': ['Close early', 'Erken kapat'], 'day.closeConfirm': ['Close the shop now? Waiting customers will leave.', 'Dükkân şimdi kapansın mı? Bekleyen müşteriler gidecek.'],
    'day.done': ['Next', 'Devam'], 'day.wants': ['Wants', 'İstiyor'], 'day.offer': ['Offer', 'Teklif'], 'day.yourPrice': ['Your price', 'Senin fiyatın'],
    'day.accept': ['Accept', 'Kabul et'], 'day.counter': ['Counter', 'Karşı teklif'], 'day.suggest': ['Suggest another', 'Başka öner'], 'day.reject': ['Decline', 'Reddet'],
    'day.patience': ['Patience', 'Sabır'], 'day.catalog': ['Catalog', 'Katalog'], 'day.market': ['Market', 'Piyasa'], 'day.cond': ['Condition', 'Kondisyon'],
    'day.hint.keen': ['Seems keen — there\'s room to haggle.', 'Hevesli görünüyor — pazarlık payı var.'], 'day.hint.open': ['Interested, but watching the price.', 'İlgili ama fiyatı izliyor.'],
    'day.hint.tight': ['Close to their limit.', 'Sınırına yakın.'], 'day.hint.final': ['This is their final offer.', 'Bu son teklifi.'], 'day.hint.none': ['Hard to tell what they are thinking.', 'Ne düşündüğünü kestirmek zor.'],
    'day.pickAlt': ['Suggest which item?', 'Hangi eşyayı önereceksin?'], 'day.noAlt': ['Nothing else to suggest.', 'Önerecek başka bir şey yok.'],
    'day.sold': ['Sold for {p}!', '{p} coine satıldı!'], 'day.left': ['The customer left.', 'Müşteri gitti.'], 'day.leftAngry': ['The customer stormed out. (-1 reputation)', 'Müşteri öfkeyle çıktı. (-1 itibar)'],
    'day.returning': ['Returning customer', 'Tekrar gelen müşteri'], 'day.browse': ['Just browsing', 'Sadece bakıyor'],
    'day.counterHelp': ['Above their limit they raise the offer and lose patience; far above, they get annoyed.', 'Sınırlarının üstünde teklifi yükseltir ve sabırları azalır; çok üstünde sinirlenirler.'],
    'day.story.deliver': ['Give {item}', '{item} ver'], 'day.story.later': ['Not yet', 'Henüz değil'], 'day.story.need': ['Needs: {req}', 'İhtiyaç: {req}'],
    'day.story.reward': ['Reward: {r}', 'Ödül: {r}'], 'day.story.done': ['Story chapter complete!', 'Hikâye bölümü tamamlandı!'], 'day.story.stage': ['Chapter {n}/3', 'Bölüm {n}/3'],
    'req.none': ['a friendly chat', 'samimi bir sohbet'], 'req.era': ['any {era} item ({min}+)', 'herhangi bir {era} eşyası ({min}+)'], 'req.item': ['{item}', '{item}'],
    'req.rarity': ['any {rar} item', 'herhangi bir {rar} eşya'], 'req.cond': ['a {era} item in 95%+ condition', '%95+ kondisyonda bir {era} eşyası'],
    'req.artifact': ['an Artifact', 'bir Artifact'], 'req.artifactEra': ['a {era} Artifact', 'bir {era} Artifact\'ı'], 'req.egg': ['an Easter Egg', 'bir Easter Egg'],
    'day.basil.ok': ['See him out', 'Uğurla'],
    'svc.title': ['Services', 'Hizmetler'], 'svc.restore': ['Restore', 'Restore et'], 'svc.restoreDesc': ['Restore to {c}% for {p} coins ({n} left today)', '{p} coine %{c}e restore et (bugün {n} hak)'],
    'svc.restoreNone': ['Restoration unlocks at shop level 2.', 'Restorasyon dükkân seviyesi 2\'de açılır.'], 'svc.restoreCap': ['Already at your workshop\'s limit ({c}%).', 'Zaten atölyenin sınırında (%{c}).'],
    'svc.restoreLimit': ['No restorations left today.', 'Bugünlük restorasyon hakkı bitti.'],
    'svc.crystal': ['Crystal exchange', 'Kristal borsası'], 'svc.crystalBuy': ['Buy 1 crystal · {p}', '1 kristal al · {p}'], 'svc.crystalDesc': ['Price rises by 5 with each purchase today.', 'Fiyat bugünkü her alımda 5 artar.'],
    'svc.clearance': ['Clearance dealer', 'Toptancı'], 'svc.clearanceDesc': ['Sell instantly for {p} ({n} left today).', 'Anında {p} coine sat (bugün {n} hak).'], 'svc.clearanceBtn': ['Sell to dealer · {p}', 'Toptancıya sat · {p}'],
    'inv.title': ['Inventory', 'Envanter'], 'inv.empty': ['Your shelves are empty. Open a rift tonight!', 'Rafların boş. Bu gece bir yarık aç!'], 'inv.value': ['Stock value: {v}', 'Stok değeri: {v}'],
    'inv.count': ['{n} items', '{n} eşya'], 'inv.sort': ['Sort', 'Sırala'], 'inv.sort.val': ['Value', 'Değer'], 'inv.sort.era': ['Era', 'Dönem'], 'inv.sort.new': ['Newest', 'En yeni'],
    'inv.acquired': ['Acquired day {d}', '{d}. gün edinildi'], 'inv.lore': ['Lore', 'Hikâye'],
    'item.weight': ['Weight', 'Ağırlık'], 'item.fragility': ['Fragility', 'Kırılganlık'], 'item.instability': ['Instability', 'Dengesizlik'],
    'lvl.0': ['Low', 'Düşük'], 'lvl.1': ['Medium', 'Orta'], 'lvl.2': ['High', 'Yüksek'], 'lvl.3': ['Very high', 'Çok yüksek'],

    // day close
    'close.title': ['Closing Time', 'Kapanış Vakti'], 'close.revenue': ['Revenue', 'Gelir'], 'close.sales': ['Sales', 'Satış'], 'close.served': ['Customers served', 'Hizmet verilen müşteri'],
    'close.rep': ['Reputation', 'İtibar'], 'close.toNight': ['Head down to the lab', 'Laboratuvara in'],

    // night prep
    'night.title': ['Night Prep', 'Gece Hazırlığı'], 'night.tab.rift': ['Rift', 'Yarık'], 'night.tab.up': ['Upgrades', 'Geliştirmeler'], 'night.tab.research': ['Research', 'Araştırma'],
    'night.tab.inv': ['Stock', 'Stok'], 'night.chooseEra': ['Destination era', 'Hedef dönem'], 'night.chooseType': ['Rift type', 'Yarık türü'],
    'night.open': ['Open rift · {c}', 'Yarığı aç · {c}'], 'night.skip': ['Skip tonight', 'Bu geceyi atla'], 'night.skipConfirm': ['Skip tonight\'s rift and start the next day?', 'Bu gecenin yarığını atlayıp yeni güne başlansın mı?'],
    'night.forecast': ['Rift forecast', 'Yarık tahmini'], 'night.mods': ['Anomalies', 'Anomaliler'], 'night.noMods': ['Calm timeline — no anomalies.', 'Sakin zaman çizgisi — anomali yok.'],
    'night.time': ['{s}s', '{s}sn'], 'night.targets': ['{a}–{b} objects', '{a}–{b} nesne'], 'night.artChance': ['Artifact {p}%', 'Artifact %{p}'], 'night.paradox': ['Paradox {p}%', 'Paradoks %{p}'],
    'night.speed': ['Sync speed ×{m}', 'Senkron hızı ×{m}'], 'night.emergency': ['Emergency rift (free)', 'Acil yarık (ücretsiz)'],
    'night.emergencyDesc': ['Out of crystals? A short, free Wild West rift: 5 Commons and 1 Uncommon.', 'Kristal kalmadı mı? Kısa, ücretsiz bir Vahşi Batı yarığı: 5 Common ve 1 Uncommon.'],
    'night.lockedType.standard': ['Unlocks after your first rift.', 'İlk yarığından sonra açılır.'], 'night.lockedType.unstable': ['Needs claw level 3 and 10 rifts ({n}/10).', 'Pençe seviyesi 3 ve 10 yarık gerekir ({n}/10).'],
    'night.eraLocked': ['Research this era first.', 'Önce bu dönemi araştır.'], 'night.discovered': ['{n}/40 discovered', '{n}/40 keşfedildi'],
    'night.done': ['The rift is closed for tonight.', 'Yarık bu gece için kapandı.'], 'night.startDay': ['Start next day', 'Yeni güne başla'],
    'type.stable': ['Stable', 'Stable'], 'type.standard': ['Standard', 'Standard'], 'type.unstable': ['Unstable', 'Unstable'], 'type.emergency': ['Emergency', 'Acil'],
    'type.stable.d': ['Calm and forgiving. Long window, slow sync.', 'Sakin ve affedici. Uzun süre, yavaş senkron.'],
    'type.standard.d': ['A balanced run with better odds of treasures.', 'Daha iyi hazine şansıyla dengeli bir sefer.'],
    'type.unstable.d': ['Double cost, fast sync, 1–2 anomalies — and the best loot.', 'Çift maliyet, hızlı senkron, 1–2 anomali — ve en iyi ganimet.'],
    'type.emergency.d': ['Free lifeline when you are out of crystals.', 'Kristalin bittiğinde ücretsiz can simidi.'],
    'mod.kind.good': ['Boon', 'Lütuf'], 'mod.kind.hard': ['Hazard', 'Tehlike'], 'mod.kind.risk': ['Gamble', 'Kumar'],
    'res.title': ['Temporal Research Terminal', 'Zamansal Araştırma Terminali'], 'res.btn': ['Research · {c}', 'Araştır · {c}'], 'res.done': ['Unlocked', 'Açıldı'],
    'res.prev': ['Previous era unlocked', 'Önceki dönem açık'], 'res.shop': ['Shop level {n}', 'Dükkân seviyesi {n}'], 'res.claw': ['Claw level {n}', 'Pençe seviyesi {n}'],
    'res.disc': ['{n}/{m} {era} items discovered', '{n}/{m} {era} eşyası keşfedildi'], 'res.coin': ['{c} coins', '{c} coin'], 'res.unlocked': ['{era} is now reachable!', '{era} artık erişilebilir!'],
    'res.costRift': ['Rift cost: {a} / {b} crystals', 'Yarık maliyeti: {a} / {b} kristal'],

    // rift
    'rift.time': ['Time', 'Süre'], 'rift.loot': ['Loot', 'Ganimet'], 'rift.grab': ['GRAB', 'YAKALA'],
    'rift.hintSelect': ['Click / tap an object to aim the claw.', 'Pençeyi yöneltmek için bir nesneye tıkla / dokun.'],
    'rift.hintSync': ['Press Space or GRAB when the marker is in the green!', 'İşaret yeşildeyken Boşluk ya da YAKALA\'ya bas!'],
    'rift.perfect': ['Perfect!', 'Kusursuz!'], 'rift.damaged': ['Damaged ({c}%)', 'Hasarlı (%{c})'], 'rift.failed': ['Slipped!', 'Kaçtı!'], 'rift.new': ['NEW', 'YENİ'],
    'rift.crystal': ['+1 crystal', '+1 kristal'], 'rift.event': ['Rift event: {n}', 'Yarık olayı: {n}'], 'rift.ending': ['Rift collapsing…', 'Yarık kapanıyor…'],
    'rift.recover': ['Recovering…', 'Toparlanıyor…'], 'rift.abort': ['End rift now', 'Yarığı şimdi bitir'], 'rift.abortConfirm': ['Close the rift early? You keep everything you grabbed.', 'Yarık erken kapansın mı? Yakaladığın her şey sende kalır.'],

    // rift summary
    'sum.title': ['Night Report', 'Gece Raporu'], 'sum.loot': ['Loot', 'Ganimet'], 'sum.value': ['Loot value', 'Ganimet değeri'], 'sum.bonus': ['Anomaly bonus', 'Anomali bonusu'],
    'sum.crystals': ['Crystals found', 'Bulunan kristal'], 'sum.stats': ['{g} perfect · {y} damaged · {r} slipped', '{g} kusursuz · {y} hasarlı · {r} kaçan'],
    'sum.new': ['New discoveries: {n}', 'Yeni keşif: {n}'], 'sum.paradox': ['Something feels… different. Read tomorrow\'s paper.', 'Bir şeyler… farklı. Yarınki gazeteyi oku.'],
    'sum.artifactEvent': ['An Artifact has left its home era. History will notice.', 'Bir Artifact kendi döneminden ayrıldı. Tarih bunu fark edecek.'],
    'sum.perfect': ['Flawless run!', 'Kusursuz sefer!'], 'sum.nothing': ['The claw came back empty tonight.', 'Pençe bu gece eli boş döndü.'], 'sum.next': ['Start day {n}', '{n}. güne başla'],

    // news
    'news.title': ['The Chrono Times', 'The Chrono Times'], 'news.edition': ['Day {n} edition', '{n}. gün baskısı'], 'news.market': ['Market Watch', 'Piyasa Gözlemi'],
    'news.rival': ['From Across the Street', 'Karşı Kaldırımdan'], 'news.rivalBy': ['— Basil Crowe, Crowe\'s Curiosities', '— Basil Crowe, Crowe\'s Curiosities'],
    'news.contest': ['Weekly Contest — Week {w}', 'Haftalık Yarışma — {w}. Hafta'], 'news.contestWin': ['You won {p}–{r}! Reward: {c} coins + {k} crystal.', '{p}–{r} kazandın! Ödül: {c} coin + {k} kristal.'],
    'news.contestWinNoReward': ['You won {p}–{r}!', '{p}–{r} kazandın!'],
    'news.contestLose': ['Crowe\'s Curiosities won {r}–{p}. No penalty — next week is yours.', 'Crowe\'s Curiosities {r}–{p} kazandı. Ceza yok — gelecek hafta senin.'],
    'news.forecast': ['Tomorrow\'s Forecast', 'Yarının Tahmini'], 'news.forecastCalm': ['Calm markets expected.', 'Sakin piyasalar bekleniyor.'], 'news.forecastEv': ['Watch for: "{h}"', 'Dikkat: "{h}"'],
    'news.forecastBroken': ['Yesterday\'s forecast was wrong — someone changed history!', 'Dünkü tahmin tutmadı — biri tarihi değiştirdi!'],
    'news.hint': ['Spotted in town', 'Kasabada görüldü'], 'news.hintBody': ['{n} was seen near your street.', '{n} sokağının yakınında görüldü.'],
    'news.misc': ['In Other News', 'Diğer Haberler'], 'news.read': ['Open the shop', 'Dükkânı aç'], 'news.archive': ['Newspaper archive', 'Gazete arşivi'],
    'news.leveled': ['Crowe\'s Curiosities has grown to level {n}.', 'Crowe\'s Curiosities seviye {n} oldu.'], 'news.strategy': ['Strategy: {s}', 'Strateji: {s}'],
    'news.effect': ['{era} {d}% for {n} day(s)', '{era} %{d} · {n} gün'], 'news.effectAll': ['All eras', 'Tüm dönemler'],
    'rival.strat.price_war': ['Price War', 'Fiyat Savaşı'], 'rival.strat.collector_hunt': ['Collector Hunt', 'Koleksiyoncu Avı'], 'rival.strat.advertisement': ['Advertising Blitz', 'Reklam Bombardımanı'],
    'rival.strat.luxury_focus': ['Luxury Focus', 'Lüks Odak'], 'rival.strat.budget_deals': ['Budget Deals', 'Ucuzluk Fırsatları'], 'rival.strat.research_investment': ['Research Investment', 'Araştırma Yatırımı'],
    'rival.strat.false_history': ['"Creative" History', '"Yaratıcı" Tarih'], 'rival.strat.friendly_truce': ['Friendly Truce', 'Dostane Ateşkes'],

    // ledger
    'led.title': ['Ledger', 'Defter'], 'led.orders': ['Orders', 'Siparişler'], 'led.goals': ['Daily Goals', 'Günlük Hedefler'], 'led.rival': ['Rivalry', 'Rekabet'], 'led.milestones': ['Milestones', 'Kilometre Taşları'],
    'led.noOrders': ['No open orders. New requests arrive in the morning.', 'Açık sipariş yok. Yeni talepler sabah gelir.'], 'led.deliver': ['Deliver · {c}', 'Teslim et · {c}'],
    'led.dueIn': ['Due in {n} day(s)', '{n} gün içinde'], 'led.dueToday': ['Due today', 'Bugün son gün'], 'led.missing': ['Missing items', 'Eksik eşya'],
    'led.claim': ['Claim', 'Al'], 'led.claimed': ['Claimed', 'Alındı'], 'led.reward': ['+{c}', '+{c}'],
    'led.week': ['Week {w} so far', '{w}. hafta şu ana kadar'], 'led.you': ['You', 'Sen'], 'led.basil': ['Basil', 'Basil'], 'led.revenue': ['Sales revenue (50)', 'Satış geliri (50)'],
    'led.ordersCat': ['Orders delivered (25)', 'Teslim edilen sipariş (25)'], 'led.repCat': ['Reputation (25)', 'İtibar (25)'], 'led.nextContest': ['Next contest on day {d}.', 'Sonraki yarışma {d}. gün.'],
    'led.record': ['Record: {w} wins · {l} losses', 'Skor: {w} galibiyet · {l} mağlubiyet'], 'led.history': ['Recent contests', 'Son yarışmalar'],
    'ord.specific': ['{c} wants: {item}', '{c} istiyor: {item}'], 'ord.collection': ['{c} wants 3 different {era} items', '{c}, 3 farklı {era} eşyası istiyor'],
    'ord.rarity': ['{c} wants any {rar} item', '{c} herhangi bir {rar} eşya istiyor'], 'ord.perfect': ['{c} wants a perfect (100%) {era} item', '{c} kusursuz (%100) bir {era} eşyası istiyor'],
    'ord.bulk': ['{c} wants {n} {era} Commons', '{c}, {n} adet {era} Common istiyor'], 'ord.mystery': ['{c} wants "something special" from {era} (Uncommon+)', '{c}, {era} döneminden "özel bir şey" istiyor (Uncommon+)'],
    'ord.bonus': ['+{b}% over value', 'Değerin +%{b} üstü'], 'ord.done': ['Order delivered! +{c}', 'Sipariş teslim edildi! +{c}'], 'ord.expired': ['An order expired: {c} found it elsewhere.', 'Bir siparişin süresi doldu: {c} başka yerde buldu.'],
    'ms.era': ['{era}: {n} discoveries', '{era}: {n} keşif'], 'ms.art': ['{n} Artifacts', '{n} Artifact'], 'ms.egg': ['{n} Easter Eggs', '{n} Easter Egg'], 'ms.ev': ['{n} world events', '{n} dünya olayı'],
    'ms.reached': ['Milestone reached: {m}', 'Kilometre taşı: {m}'],

    // chronopedia
    'cp.title': ['Chronopedia', 'Chronopedia'], 'cp.items': ['Collection', 'Koleksiyon'], 'cp.events': ['Paradox Archive', 'Paradoks Arşivi'], 'cp.customers': ['Customers', 'Müşteriler'],
    'cp.news': ['Newspapers', 'Gazeteler'], 'cp.ach': ['Achievements', 'Başarımlar'], 'cp.stats': ['Statistics', 'İstatistikler'],
    'cp.all': ['All', 'Tümü'], 'cp.search': ['Search…', 'Ara…'], 'cp.owned': ['Owned', 'Sahip olunan'], 'cp.disc': ['Discovered', 'Keşfedilen'], 'cp.undisc': ['Undiscovered', 'Keşfedilmemiş'],
    'cp.unknown': ['???', '???'], 'cp.firstDay': ['First found: day {d}', 'İlk bulunuş: {d}. gün'], 'cp.captured': ['Captured {n}× · perfect {p}×', '{n}× yakalandı · {p}× kusursuz'],
    'cp.best': ['Best sale: {p}', 'En iyi satış: {p}'], 'cp.linked': ['Linked event: {e}', 'Bağlı olay: {e}'], 'cp.progress': ['{n}/{m} discovered', '{n}/{m} keşfedildi'],
    'cp.evLocked': ['Not yet witnessed.', 'Henüz tanık olunmadı.'], 'cp.evSeen': ['Witnessed on day {d}', '{d}. gün tanık olundu'],
    'cp.custLocked': ['Not met yet.', 'Henüz tanışılmadı.'], 'cp.visits': ['Visits: {n} · good deals: {g}', 'Ziyaret: {n} · iyi anlaşma: {g}'], 'cp.story': ['Story: chapter {n}/3', 'Hikâye: bölüm {n}/3'],
    'cp.storyDone': ['Story complete', 'Hikâye tamamlandı'], 'cp.noNews': ['No newspapers yet.', 'Henüz gazete yok.'], 'cp.achProg': ['{n}/48 unlocked', '{n}/48 açıldı'],
    'cp.achCat.eco': ['Economy', 'Ekonomi'], 'cp.achCat.claw': ['Claw', 'Pençe'], 'cp.achCat.col': ['Collection', 'Koleksiyon'], 'cp.achCat.cust': ['Customers', 'Müşteriler'],
    'cp.achCat.par': ['Paradox', 'Paradoks'], 'cp.achCat.car': ['Career & Rivalry', 'Kariyer & Rekabet'],
    'cp.evType.artifact': ['Artifact paradox', 'Artifact paradoksu'], 'cp.evType.anomaly': ['Temporal anomaly', 'Zamansal anomali'], 'cp.evType.market': ['Market', 'Piyasa'],
    'cp.evType.rival': ['Rival', 'Rakip'], 'cp.evType.story': ['Story', 'Hikâye'],
    'st.days': ['Days played', 'Oynanan gün'], 'st.sold': ['Items sold', 'Satılan eşya'], 'st.revenue': ['Sales revenue', 'Satış geliri'], 'st.best': ['Best sale', 'En iyi satış'],
    'st.served': ['Customers served', 'Hizmet verilen müşteri'], 'st.rifts': ['Rifts opened', 'Açılan yarık'], 'st.captures': ['Objects grabbed', 'Yakalanan nesne'],
    'st.green': ['Perfect grabs', 'Kusursuz yakalama'], 'st.streak': ['Best green streak', 'En iyi yeşil seri'], 'st.orders': ['Orders delivered', 'Teslim edilen sipariş'],
    'st.stories': ['Story chapters', 'Hikâye bölümleri'], 'st.paradoxes': ['World events', 'Dünya olayları'], 'st.rival': ['Contests won', 'Kazanılan yarışma'], 'st.earned': ['Total coins earned', 'Toplam kazanılan coin'],

    // toasts
    't.discover': ['New discovery: {n}', 'Yeni keşif: {n}'], 't.ach': ['Achievement: {n}', 'Başarım: {n}'], 't.goal': ['Goal complete: {n}', 'Hedef tamamlandı: {n}'],
    't.endgame': ['Career milestone! Your shop is now known as The Chrono Exchange. The career continues — endlessly.', 'Kariyer dönüm noktası! Dükkânın artık Krono Borsası olarak biliniyor. Kariyer sonsuza dek sürüyor.'],
    't.crystal': ['+1 crystal (daily delivery)', '+1 kristal (günlük teslimat)'], 't.saved': ['Saved', 'Kaydedildi'], 't.rep': ['Reputation {d}', 'İtibar {d}'],

    // settings
    'set.title': ['Settings', 'Ayarlar'], 'set.lang': ['Language', 'Dil'], 'set.master': ['Master volume', 'Ana ses'], 'set.music': ['Music', 'Müzik'], 'set.sfx': ['Sound effects', 'Ses efektleri'],
    'set.mute': ['Mute all', 'Tümünü sustur'], 'set.reduce': ['Reduce effects (particles, motion)', 'Efektleri azalt (parçacık, hareket)'], 'set.shake': ['Screen shake', 'Ekran sarsıntısı'],
    'set.flash': ['Flashes', 'Parlamalar'], 'set.readable': ['Larger, more readable text', 'Daha büyük, okunaklı metin'], 'set.cb': ['Colour-blind rarity symbols', 'Renk körlüğü nadirlik sembolleri'],
    'set.fs': ['Fullscreen', 'Tam ekran'], 'set.tut': ['Tutorial tips', 'Eğitim ipuçları'], 'set.tutReplay': ['Replay tutorial', 'Eğitimi tekrar oynat'],
    'set.save': ['Save data', 'Kayıt verisi'], 'set.export': ['Export save', 'Kaydı dışa aktar'], 'set.import': ['Import save', 'Kaydı içe aktar'], 'set.wipe': ['Delete save', 'Kaydı sil'],
    'set.wipeConfirm': ['Delete your career permanently?', 'Kariyerin kalıcı olarak silinsin mi?'], 'set.importPrompt': ['Paste your save code:', 'Kayıt kodunu yapıştır:'],
    'set.importOk': ['Save imported.', 'Kayıt içe aktarıldı.'], 'set.importBad': ['That save code is not valid.', 'Bu kayıt kodu geçerli değil.'], 'set.exportDone': ['Save code copied below.', 'Kayıt kodu aşağıda.'],
    'set.on': ['On', 'Açık'], 'set.off': ['Off', 'Kapalı'],

    // tutorial
    'tut.skip': ['Skip tutorial', 'Eğitimi atla'], 'tut.next': ['Got it', 'Anladım'],
    'tut.welcome': ['Welcome to your shop! By day you sell antiques. By night you smuggle new ones out of history. Start by reading the morning paper.', 'Dükkânına hoş geldin! Gündüz antika satarsın. Gece tarihten yenilerini kaçırırsın. Sabah gazetesini okuyarak başla.'],
    'tut.next_cust': ['Ring in your first customer. There is no clock — take your time.', 'İlk müşterini çağır. Saat yok — acele etme.'],
    'tut.offer': ['Customers pick an item and make an offer. Accept, counter with your own price, suggest another item, or decline. Watch their patience!', 'Müşteriler bir eşya seçip teklif verir. Kabul et, kendi fiyatınla karşı teklif ver, başka bir eşya öner ya da reddet. Sabırlarını izle!'],
    'tut.close': ['When you\'re done for the day, close the shop. You can close early at any time.', 'Gün bitince dükkânı kapat. İstediğin zaman erken kapatabilirsin.'],
    'tut.night': ['This is your lab. Pick an era and a rift type, then open the rift. Crystals are only spent when you confirm.', 'Burası laboratuvarın. Bir dönem ve yarık türü seç, sonra yarığı aç. Kristal yalnızca onayladığında harcanır.'],
    'tut.rift': ['Click an object to aim the claw. When the marker slides into the GREEN zone, press Space or GRAB. Yellow damages the item; red misses.', 'Pençeyi yöneltmek için bir nesneye tıkla. İşaret YEŞİL alana girince Boşluk ya da YAKALA\'ya bas. Sarı eşyaya hasar verir; kırmızı ıskalar.'],
    'tut.summary': ['Your loot is now in stock. Start the next day when you\'re ready — upgrades and research wait in the lab.', 'Ganimetin artık stokta. Hazır olduğunda yeni güne başla — geliştirmeler ve araştırma laboratuvarda seni bekliyor.'],

    // misc labels
    'lbl.value': ['Value', 'Değer'], 'lbl.era': ['Era', 'Dönem'], 'lbl.rarity': ['Rarity', 'Nadirlik'], 'lbl.cost': ['Cost', 'Maliyet'], 'lbl.time': ['Time', 'Süre'],
    'lbl.objects': ['Objects', 'Nesneler'], 'lbl.reward': ['Reward', 'Ödül'], 'lbl.status': ['Status', 'Durum'], 'lbl.week': ['Week', 'Hafta'],
  });
})(typeof window !== 'undefined' ? window : globalThis);
