// Interface text. One line per key: key | Turkish | English. "~" stands for a list separator inside a text.
const T = `
u.h|sa|h
u.m|dk|m
u.s|sn|s
u.lv|Sv.|Lv.
u.level|Seviye|Level
u.edition|Baskı|Edition
u.power|Güç|Power
u.max|En üst|Max
u.gold|Altın|Gold
u.dust|Arşiv Tozu|Archive Dust
u.elite|Elit|Elite
u.mini|Ara boss|Mini boss
u.boss|Bölge bossu|Region boss
u.weak|Zayıf|Weak
u.resist|Dirençli|Resists
u.close|Kapat|Close
u.cancel|Vazgeç|Cancel
u.back|Geri|Back
u.skip|Geç|Skip
u.continue|Devam|Continue
u.all|Tümü|All
u.pause|Duraklat|Pause
u.resume|Sürdür|Resume
u.speed|Oyun hızı|Game speed
u.leave|Çekil, kulübeye dön|Leave and return to the hut
u.zoomIn|Yakınlaştır|Zoom in
u.zoomOut|Uzaklaştır|Zoom out
u.emptySlot|Boş yuva|Empty slot
u.hpPots|HP iksirleri|HP potions
u.mpPots|MP iksirleri|MP potions
u.arrows|Oklar|Arrows
u.arrow|ok|arrow(s)
a.stage|Savaş sahnesi|Battle scene
a.battle|Savaş|Battle
a.dock|Beceriler ve savaş denetimi|Skills and battle controls
a.log|Savaş kaydı|Battle log
a.nav|Ana menü|Main menu
nav.hub|Kulübe|Hut
nav.map|Harita|Map
nav.gear|Ekipman|Gear
nav.grim|Grimoire|Grimoire
nav.jour|Günlük|Journal
sub.items|Çanta|Bag
sub.supply|Sarf|Supplies
sub.shop|Tüccar|Merchant
sub.inbox|Gelen|Inbox
sub.pages|Sayfalar|Pages
sub.tree|Bilgi Ağacı|Knowledge Tree
sub.skills|Beceriler|Skills
sub.mast|Ustalık|Mastery
sub.quests|Görevler|Quests
sub.best|Yaratıklar|Bestiary
sub.coll|Koleksiyon|Collection
sub.ach|Başarımlar|Achievements
sub.edition|Baskı|Edition
style.blade|Savaş Kılıcı|Warblade
style.bow|Büyü Yayı|Spellbow
style.staff|Gizem Ustası|Arcanist
style.any|Her silah|Any weapon
style.blade.d|Yakın dövüş. Kalkanla dayanır, ST harcar.|Close combat. Holds the line with a shield and spends ST.
style.bow.d|Uzaktan keskin atışlar. Ok ve ST harcar.|Precise shots from afar. Spends arrows and ST.
style.staff.d|Güçlü büyüler, ince zırh. MP harcar.|Strong spells, thin armour. Spends MP.
el.phys|Fiziksel|Physical
el.fire|Ateş|Fire
el.frost|Ayaz|Frost
el.shock|Şok|Shock
el.venom|Zehir|Venom
el.arcane|Gizem|Arcane
fam.beast|Canavar|Beast
fam.human|İnsan|Human
fam.construct|Yapı|Construct
fam.arcane|Gizemli|Arcane
fam.undead|Ölümsüz|Undead
sp.basic|Vuruş|Strike
sp.multi|Seri vuruş|Flurry
sp.heavy|Ağır darbe|Heavy blow
sp.leap|Sıçrayış|Leap
sp.guard|Savunma|Guard
sp.nova|Patlama|Nova
sp.heal|İyileşme|Heal
sp.ward|Koruma kalkanı|Ward
sp.silence|Susturma|Silence
sp.reflect|Yansıtma|Reflect
sp.pulse|Dalga|Pulse
st.bleed|Kanama|Bleed
st.bleed.d|Zamanla fiziksel hasar verir, 3 kata kadar birikir.|Physical damage over time, stacks up to 3.
st.burn|Yanık|Burn
st.burn.d|Zamanla ateş hasarı verir, 3 kata kadar birikir.|Fire damage over time, stacks up to 3.
st.poison|Zehir|Poison
st.poison.d|Uzun sürer, 4 kata kadar birikir. Panzehir siler.|Lasts long, stacks up to 4. An Antidote removes it.
st.slow|Yavaşlama|Slow
st.slow.d|Saldırı hazırlığını uzatır.|Attacks take longer to charge.
st.shock|Şok|Shock
st.shock.d|Hedefin alacağı sonraki 2 vuruş %15 fazla hasar verir.|The next 2 hits on the target deal 15% more.
st.curse|Lanet|Curse
st.curse.d|Hedef %15 daha az hasar verir.|The target deals 15% less damage.
st.stun|Sersemleme|Stun
st.ward|Koruma kalkanı|Ward
st.ward.d|Hasarı canından önce karşılar.|Absorbs damage before health does.
st.evade|Kaçınma|Evasion
st.evade.d|Vuruşları tümüyle boşa çıkarma şansı.|A chance to avoid a hit completely.
st.haste|Hız|Haste
st.haste.d|Saldırılar daha çabuk hazırlanır.|Attacks charge faster.
st.guard|Savunma|Guard
st.guard.d|Düşman kısa süre daha az hasar alır.|The enemy takes less damage for a short time.
st.reflect|Yansıtma|Reflect
st.reflect.d|Verdiğin hasarın bir kısmı sana döner.|Part of the damage you deal comes back to you.
w.crit|KRİTİK|CRIT
w.weak|ZAYIF|WEAK
w.block|BLOK|BLOCK
w.miss|ISKA|MISS
w.dodge|KAÇTI|DODGE
w.broken|KESİLDİ|BROKEN
w.delayed|GECİKTİ|DELAYED
w.stagger|SERSEM|STAGGER
w.unbroken|YIKILMAZ|UNBROKEN
w.level|SEVİYE!|LEVEL UP
w.mastery|USTALIK|MASTERY
dg.0|Rahat|Easy
dg.1|Dengeli|Fair
dg.2|Zorlu|Hard
dg.3|Tehlikeli|Deadly
stat.wp|Silah gücü|Weapon power
stat.pow|POW|POW
stat.aim|AIM|AIM
stat.arc|ARC|ARC
stat.hp|HP|HP
stat.mp|MP|MP
stat.def|DEF|DEF
stat.res|RES|RES
stat.block|Blok|Block
stat.crit|Kritik|Critical
stat.critDmg|Kritik hasar|Crit damage
stat.potency|Büyü etkisi|Potency
stat.move|Hareket|Movement
stat.evade|Kaçınma|Evasion
stat.haste|Hız|Haste
stat.dmg|Hasar bonusu|Damage bonus
stats.time|Savaş süresi|Time in combat
slot.main|Silah|Weapon
slot.off|Yan el|Off hand
slot.head|Baş|Head
slot.body|Gövde|Body
slot.legs|Bacak|Legs
slot.boots|Ayak|Boots
slot.charm|Tılsım|Charm
slot.ring|Yüzük|Ring
type.blade|Kılıç|Blade
type.bow|Yay|Bow
type.staff|Asa|Staff
type.shield|Kalkan|Shield
type.focus|Odak|Focus
type.head|Başlık|Headgear
type.body|Zırh|Armour
type.legs|Bacaklık|Legwear
type.boots|Çizme|Boots
type.charm|Tılsım|Charm
type.ring|Yüzük|Ring
q.0|Yaygın|Common
q.1|Sıra dışı|Uncommon
q.2|Nadir|Rare
q.3|Destansı|Epic
q.4|Efsanevi|Legendary
q.weapon|silah|weapon
sort.new|En yeni|Newest
sort.power|Güç|Power
sort.rarity|Nadirlik|Rarity
sort.tier|Kademe|Tier
ban.paused|Duraklatıldı|Paused
ban.dead|Toparlanıyorsun|Recovering
ban.rest|Dinleniyorsun|Resting
ban.losses|Üst üste 3 yenilgi. Çırak durdu.|Three defeats in a row. The apprentice stopped.
ban.bag|Çanta ve gelen kutusu dolu. Çırak durdu.|Bag and inbox are full. The apprentice stopped.
ban.again|Yeniden dene|Try again
leave.boss.t|Dövüşten çekil|Leave the fight
leave.boss.d|Bu boss dövüşü yarıda kalır. Bir şey kaybetmezsin ama ilerlemen sayılmaz.|This boss fight ends here. You lose nothing, but the attempt will not count.
leave.go|Çekil|Leave
hub.now|Şu an|Now
hub.farm|{w} galibiyet, {l} yenilgi|{w} wins, {l} losses
hub.bossrun|Boss dövüşü|Boss fight
hub.watch|İzle|Watch
hub.next|Sıradaki durak|Next stop
hub.story|Hikâye|Story
hub.fin|Archivist yenildi. İstediğinde kitabı yeniden yazabilir ya da bu baskıda kalabilirsin.|The Archivist is defeated. You may rewrite the book whenever you like, or stay in this edition.
hub.fin4|Kitap kapandı. Sınavlar açık, yollar hâlâ senin.|The book is closed. The trials are open and the roads are still yours.
hub.b.study|Çalışma Seferi|Study Expedition
hub.b.shop|Tüccar|Merchant
hub.b.letter|Edrin’in Notları|Edrin’s Notes
hub.b.chal|Sınavlar|Trials
hub.b.help|Yardım|Help
hub.b.settings|Ayarlar|Settings
tut.head|İlk adımlar|First steps
tut.go|Göster|Show me
tut.all|İlk adımlar|First steps
tut.replay|İlk adımları yeniden göster|Show the first steps again
tut.replayed|İlk adımlar kulübede yeniden göründü.|The first steps are back in the hut.
tut.map|Haritaya bak|Open the map
tut.map.d|Kırık Kapı’ya giden yol Eski Yol’dan başlıyor. Haritayı aç.|The way to the Broken Gate starts on the Old Road. Open the map.
tut.fight|İlk dövüş|First fight
tut.fight.d|Bir durak seçip savaşı başlat. Çırak kendi başına dövüşür.|Pick a stop and start fighting. Your apprentice fights on their own.
tut.equip|Donan|Gear up
tut.equip.d|Çantadan bir parça seçip kuşan. Yeşil ok, daha güçlü olduğunu gösterir.|Pick something from your bag and equip it. A green arrow means it is stronger.
tut.skill|Bilgi edin|Learn something
tut.skill.d|Seviye atladıkça SP kazanırsın. Bilgi Ağacı’ndan ilk düğümünü aç.|Levels give you SP. Open your first node in the Knowledge Tree.
tut.page|İlk sayfa|The first page
tut.page.d|Eski Yol’daki ara bossu yen, sonra bulduğun sayfayı Grimoire’da oku.|Defeat the mini boss on the Old Road, then read the page you found in the Grimoire.
tut.study|Sefere çık|Go on an expedition
tut.study.d|Çalışma Seferi ile oyun kapalıyken de savaşırsın. Kulübeden başlat.|With a Study Expedition you keep fighting while the game is closed. Start it from the hut.
map.start|Savaşı başlat|Start fighting
map.boss|Bossa meydan oku|Challenge the boss
map.again|Yeniden dövüş|Fight again
map.setTarget|Hedefi ayarla|Set target
map.details|Ayrıntı|Details
map.cleared|Temiz|Cleared
map.open|Açık|Open
map.locked|Henüz kapalı|Not open yet
map.here|Buradasın|You are here
map.kills|{n}/{m} galibiyet|{n}/{m} wins
map.lv|Seviye {a}–{b}|Levels {a}–{b}
map.reclv|Önerilen Sv. {n}|Suggested Lv. {n}
map.pick|Bir tür seçersen dövüşlerin yarısından fazlası ona karşı olur.|Pick a kind and more than half of your fights will be against it.
map.anyd|Duraktaki doğal karışım|The natural mix of this stop
map.unknown|Henüz karşılaşmadın. Yalnızca izlerini gördün.|You have not met it yet. You have only seen its tracks.
map.needs|Önce şunları temizle:|Clear these first:
map.regLocked|Buraya geçmek için önce {x} yenilmeli.|Defeat {x} first to pass.
map.pageReward|İlk zaferde kesin ödül: {x} sayfası.|Guaranteed on the first win: the page “{x}”.
map.rematch|Tekrar dövüşlerde ganimet düşer, XP ve altın azalır.|Rematches still drop loot, with less XP and gold.
study.t|Çalışma Seferi|Study Expedition
study.d|Oyun kapalıyken ya da arka plandayken çırak aynı kurallarla savaşmayı sürdürür. En çok {h} saat birikir.|While the game is closed or in the background, your apprentice keeps fighting by the same rules. Up to {h} hours are counted.
study.node|Durak|Stop
study.target|Hedef|Target
study.any|Karışık|Mixed
study.mode|Rapor odağı|Report focus
study.m.xp|XP|XP
study.m.gold|Altın|Gold
study.m.research|Araştırma|Research
study.m.loot|Ganimet|Loot
study.modeNote|Odak yalnızca neyi takip ettiğini gösterir, ödülleri değiştirmez.|The focus only marks what you care about. It does not change rewards.
study.fallback|Yenilince geçilecek durak|Stop to fall back to after a defeat
study.nofb|Yok|None
study.rules|İksir ve oklar gerçekten harcanır. Üst üste 3 yenilgide sefer durur. Bosslar yalnızca oyun açıkken dövüşülür. Duraklatırsan sefer ilerlemez.|Potions and arrows are really used up. Three defeats in a row stop the expedition. Bosses are only fought while the game is open. Nothing happens while the game is paused.
study.risk|Son dövüşler kaybedildi|Recent fights were lost
study.go|Sefere çık|Set out
study.apply|Uygula|Apply
study.on|Sefer başladı. Oyunu kapatabilirsin, {h} saate kadar sürer.|The expedition has begun. You can close the game; it runs for up to {h} hours.
study.locked|Eski Yol’daki ara bossu yenince açılır.|Opens after you defeat the mini boss on the Old Road.
rep.ready|Sefer raporu hazır|Your expedition report is ready
rep.open|Raporu aç|Open report
rep.t|Sefer raporu|Expedition report
rep.time|Geçen süre {a}. Sefer {b} sürdü. Sınır {c}.|Away for {a}. The expedition ran for {b}. The limit is {c}.
rep.clock.back|Cihaz saati geri alınmış görünüyor. Kaydın güvende, ama bu aralık sayılmadı.|The device clock seems to have moved back. Your save is safe, but this period was not counted.
rep.clock.bad|Cihaz saati okunamadı, bu aralık sayılmadı.|The device clock could not be read, so this period was not counted.
rep.clock.far|Çok uzun süre uzaktaydın. Yalnızca sınır kadarı sayıldı.|You were away for a very long time. Only the limit was counted.
rep.fights|Dövüş|Fights
rep.wl|Galibiyet / yenilgi|Wins / losses
rep.found|Bulunanlar|Found
rep.spent|Harcananlar|Used up
rep.gear|Ekipman|Gear
rep.sold|Satılan|Sold
rep.kills|Araştırma|Research
rep.why.time|Sen dönene kadar savaştı.|Fought until you came back.
rep.why.cap|Süre sınırına ulaşınca dinlendi.|Rested after reaching the time limit.
rep.why.losses|Üst üste 3 yenilgiden sonra durdu.|Stopped after three defeats in a row.
rep.why.bag|Çanta ve gelen kutusu dolduğu için durdu.|Stopped because the bag and inbox were full.
clock.back|Cihaz saati geri alınmış görünüyor. Kaydın güvende, bu aralık sayılmadı.|The device clock seems to have moved back. Your save is safe; this period was not counted.
off.t|Sefer günlüğü yazılıyor|Writing the expedition log
off.d|Çırağın yokluğunda olanlar tek tek hesaplanıyor.|Working out everything that happened while you were away.
off.cancel|Sonra, başlığa dön|Later, back to title
res.win|Zafer|Victory
res.lose|Yenilgi|Defeat
res.left|Düşmanın kalan canı|Enemy health left
res.time|Dayanma süren|You lasted
res.dealt|Verdiğin hasar|Damage dealt
res.taken|Aldığın hasar|Damage taken
res.by|Son darbe: {x}, {d} hasar.|Final blow: {x}, {d} damage.
res.tips|Bir dahaki sefere|Next time
res.again|Yeniden dene|Try again
res.map|Haritaya dön|Back to map
res.farm|Son durağa dön|Back to last stop
tip.weak|{n} şuna zayıf: {x}.|{n} is weak to: {x}.
tip.sp|Harcanmamış {n} SP var. Bilgi Ağacı’na uğra.|You have {n} unspent SP. Visit the Knowledge Tree.
tip.pots|HP iksirin az. Tüccardan stokla.|You are low on HP potions. Stock up at the merchant.
tip.res|Hasarı büyüsel. RES veren ekipman ve Koruma Toniği işe yarar.|Its damage is magical. Gear with RES and Ward Tonics help.
tip.shield|Hasarı fiziksel. Yan ele kalkan tak, bloklarsın.|Its damage is physical. Equip a shield to block.
tip.heal|Kendini iyileştiriyor. O sırada güçlü bir beceri büyüsünü kesebilir.|It heals itself. A strong skill during the cast can break it.
tip.farm|Birkaç seviye ve parça yükseltmesi büyük fark yaratır.|A few levels and gear upgrades will make a big difference.
tip.close|Çok yaklaştın. Bir yükseltme ya da birkaç iksir yetebilir.|That was close. One upgrade or a few potions may be enough.
gear.bag|Çanta|Bag
gear.stats|Tüm özellikler|All stats
gear.none|boş|empty
gear.nothing|Bu süzgece uyan parça yok.|Nothing matches this filter.
gear.worn|Kuşanıldı|Equipped
gear.tier|Kademe|Tier
gear.reclv|Sv. {n} bölgesi|Lv. {n} region
gear.vs|Karşılaştırılan: {x}|Compared with: {x}
gear.upg|Yükselt|Upgrade
gear.upgd|Ana özellikler her kademede %6 artar.|Main stats rise by 6% per rank.
gear.upgrade|Yükselt|Upgrade
gear.max|En üst yükseltme kademesinde.|Fully upgraded.
gear.lock|Kilitle|Lock
gear.unlock|Kilidi aç|Unlock
gear.sell|Sat|Sell
gear.take|Çantaya al|Move to bag
gear.off|Çıkar|Unequip
gear.equip|Kuşan|Equip
gear.sellAsk|{x} ({q}) satılsın mı? Tüccardan iki katına geri alabilirsin.|Sell {x} ({q})? You can buy it back from the merchant for twice the price.
gear.sellJunk|Zayıfları sat ({n})|Sell weak items ({n})
gear.sellJunkT|Zayıf parçaları sat|Sell weak items
gear.sellJunkD|Kuşandığından güçlü olmayan, kilitsiz {n} yaygın ve sıra dışı parça {p} altına satılacak.|{n} unlocked common and uncommon items that are no better than what you wear will be sold for {p} gold.
inbox.d|Çanta doluyken gelen ganimet burada bekler. En çok {n} parça.|Loot that does not fit in your bag waits here. Up to {n} items.
inbox.empty|Gelen kutusu boş.|The inbox is empty.
inbox.pending|{n} parça yer açılmasını bekliyor. Hiçbiri kaybolmaz.|{n} item(s) are waiting for room. None will be lost.
inbox.try|Yerleştir|Place
sup.cons|Sarf malzemeleri|Consumables
sup.mats|Malzemeler|Materials
sup.use|Kullan|Use
sup.left|Etkin: {x} kaldı|Active: {x} left
sup.cd|Bekleme: {x}|Cooldown: {x}
pol.t|Savaş alışkanlıkları|Battle habits
pol.d|Çırak bunlara göre kendi başına karar verir. Çevrimdışı seferlerde de geçerlidir.|Your apprentice decides by these rules, including on offline expeditions.
pol.thr|İksir içme eşiği|Drink potions below
pol.hp|HP iksirlerini kullan|Use HP potions
pol.mp|MP iksirlerini kullan|Use MP potions
pol.cure|Panzehir kullan|Use Antidotes
pol.ward|Bosslarda Koruma Toniği iç|Drink Ward Tonics at bosses
pol.big|Önce büyük iksirleri iç|Drink the strongest potions first
pol.steady|Dengeli eşik: gerekirse biraz daha erken iç|Steady threshold: drink a little earlier when needed
pol.rest|Dövüş arası dinlenme|Rest between fights until
pol.norest|Dinlenme|Never rest
pol.sell|Kendiliğinden sat|Sell automatically
pol.sell0|Hiçbirini|Nothing
pol.sell1|Yaygın|Common
pol.sell2|Yaygın ve sıra dışı|Common and uncommon
pol.auto|Yola çıkarken stoğu tamamla|Restock when setting out
pol.reserve|Dokunulmayacak altın|Gold to keep
shop.hi|“Edrin borcunu hep çayla öderdi. Senden altın alırım.”|“Edrin always paid me in tea. From you, I will take gold.”
shop.have|Sende {n}|You have {n}
shop.lock|{x} bossunu yenince gelir.|Arrives after the {x} boss falls.
shop.gear|Ekipman|Gear
shop.common|Tüccar yalnızca yaygın parça satar.|The merchant only sells common items.
shop.back|Geri al|Buy back
grim.count|{n}/16 sayfa geri döndü|{n}/16 pages recovered
grim.missing|Kayıp sayfa|Missing page
grim.where|Bekçisi: {x}|Guarded by: {x}
grim.sure|Bekçisini ilk yendiğinde sayfa kesin olarak senindir.|The page is yours for certain the first time you defeat its guardian.
grim.wasOwned|Önceki bir baskıda okudun. Etkisi için bu baskıda yeniden bul.|You read it in an earlier edition. Find it again in this one for its effect.
grim.sp|{n} SP hazır (toplam {m})|{n} SP ready ({m} in total)
grim.cost|Bedel: {n} SP|Cost: {n} SP
grim.learn|Öğren ({n} SP)|Learn ({n} SP)
grim.unlocks|Açtığı beceriler|Unlocks these skills
grim.needCh|{x}. bölümün sayfası da gerekir|Also needs the page of chapter {x}
grim.treeHint|Kesikli altın çizgiler başka bir dala köprüdür.|Dashed gold lines are bridges from another branch.
grim.respec|Ağacı sıfırla|Reset tree
grim.respecD|Bütün SP geri döner. Bedel: {c}.|All SP is returned. Price: {c}.
grim.free|ücretsiz|free
ns.own|Öğrenildi|Learned
ns.open|Açılabilir|Available
ns.pre|Önkoşul eksik|Needs a prerequisite
ns.bridge|Köprü eksik|Needs a bridge
ns.page|Sayfa eksik|Needs a page
ns.edition|Sonraki baskıda|Later edition
ns.sp|SP yetersiz|Not enough SP
ns.pre.d|Önce şunu öğren: {x}|Learn first: {x}
ns.bridge.d|Şu köprülerden biri gerekir: {x}|Needs one of these bridges: {x}
ns.page.d|Şu sayfa gerekir: {x}|Needs this page: {x}
ns.edition.d|Baskı {x} ile açılır|Opens in Edition {x}
ns.sp.d|{n} SP gerekir|Needs {n} SP
sk.bar|Beceri yuvaları|Skill slots
sk.barD|Çırak hazır olan ilk beceriyi kullanır. Soldaki yuva önceliklidir.|Your apprentice uses the first skill that is ready. The left slot has priority.
sk.slot|{n}. yuva|Slot {n}
sk.put|{n}. yuva|Slot {n}
sk.clear|Yuvayı boşalt|Clear slot
sk.wrongStyle|Bu silahla çalışmaz|Not usable with this weapon
sk.basic.blade|Temel saldırı: kılıç darbesi, ST harcar.|Basic attack: a sword strike that spends ST.
sk.basic.bow|Temel saldırı: ok atışı, ok ve ST harcar.|Basic attack: a bow shot that spends an arrow and ST.
sk.basic.staff|Temel saldırı: Güç Patlaması, MP harcar.|Basic attack: Power Blast, which spends MP.
sk.dmg|Hasar {x}|Damage {x}
sk.heal|İyileşme {x}|Heals {x}
sk.ward|Kalkan {x}|Ward {x}
sk.evade|Kaçınma +{x} ({s} sn)|Evasion +{x} ({s}s)
sk.leech|Can çalma {x}|Leech {x}
sk.delay|Büyüyü {s} sn geciktirir|Delays casts by {s}s
sk.vsWard|Kalkana ×{x}|×{x} against wards
sk.needCh|{x}. bölümün sayfası gerekir|Needs the page of chapter {x}
sk.needNode|Bilgi Ağacı’nda {x} düğümü gerekir ({b})|Needs the {x} node in the Knowledge Tree ({b})
sk.toNode|Düğümü göster|Show node
mast.d|Her başarılı saldırı, kullandığın silahın ustalığını artırır. Ders notları kendiliğinden etkinleşir.|Every successful attack trains the weapon you use. Training notes activate on their own.
mast.bonus|Hasar +{x}|Damage +{x}
mast.rec|En yüksek: {n}|Best: {n}
q.main|Hikâye|Story
q.side|Yan görevler|Side quests
q.log|Tamamlananlar|Completed
q.claim|Ödülü al|Claim
q.take|Üstlen|Accept
q.goto|Yerini aç|Show place
q.none|Şimdilik yeni yan görev yok. Yeni bölgeler yenilerini getirir.|No side quests right now. New regions bring new ones.
q.mainDone|Bu baskının hikâyesi tamam.|The story of this edition is complete.
q.toClaim|{n} ödül hazır|{n} reward(s) ready
best.d|Karşılaştığın her tür buraya yazılır. Araştırma baskılar arasında korunur.|Everything you meet is written here. Research is kept between editions.
best.unk|Henüz karşılaşmadın.|You have not met it yet.
best.res|Araştırma|Research
best.kills|Yenilen|Defeated
best.dmg|Araştırma hasarı|Research damage
best.drops|Hedef eşya|Target item
best.hidden|Zayıflıklar {n} araştırmada açılır|Weaknesses appear at {n} research
best.hunt|Bunu avla|Hunt this
best.pity|Eşyasız {n} galibiyet. Şimdiki şans {c}, 100. galibiyette kesin.|{n} wins without the item. Current chance {c}, guaranteed on the 100th win.
best.pityB|Eşyasız {n} zafer. En geç 10. zaferde kesin düşer.|{n} victories without a drop. Guaranteed by the 10th.
best.n0|Zayıflık ve dirençler açılır|Weaknesses and resistances revealed
best.n1|Hedef eşya açılır|Target item revealed
best.n2|Yaşam öyküsü tamamlanır|Life story completed
best.n3|Bu türe +%5 hasar|+5% damage to this kind
best.b0|Karşılaşma kaydı|Encounter recorded
best.b1|Eşyaları açılır|Items revealed
best.b2|Büyü sırası çözülür|Casting order understood
best.b3|Bu bossa +%5 hasar|+5% damage to this boss
coll.gear|Ekipman|Gear
coll.imp|İzler|Imprints
coll.pages|Sayfalar|Pages
coll.best|Türler ve bosslar|Kinds and bosses
coll.forms|Archivist’in ek yüzleri|Extra faces of the Archivist
coll.ed|Tamamlanan baskı|Editions completed
coll.unk|Keşfedilmedi|Undiscovered
coll.on|Şunlarda bulunur: {x}|Found on: {x}
coll.notes|Bölüm kayıtları|Chapter records
ach.count|{n}/40 başarım|{n}/40 achievements
ed.1|Edrin’in defterinin ilk hâli.|The first draft of Edrin’s notebook.
ed.2|Yollar seni hatırlıyor: bölgeler daha kısa, bazı düşmanlar değişime uğramış. Son sayfada Kırık Archivist bekliyor.|The roads remember you: regions are shorter and some enemies are mutated. The Fractured Archivist waits on the last page.
ed.3|Üçüncü beceri yuvası, 12 saatlik sefer ve elit düşmanlar. Yasak izler artık bulunabilir.|A third skill slot, 12-hour expeditions and elite enemies. Forbidden imprints can now be found.
ed.4|Son baskı. Archivist zincirsiz, sınavlar açık, gerçek son burada.|The last edition. The Archivist is unbound, the trials are open, and the true ending is here.
ed.5|Dördüncü baskının koşulları yeniden. Yeni hikâye yok, yalnızca yol var.|The terms of the fourth edition again. No new story, only the road.
ed.hp|Düşman canı|Enemy health
ed.atk|Düşman saldırısı|Enemy attack
ed.need|Gereken galibiyet|Wins needed
ed.mut|Mutasyon|Mutation
ed.elite|Elit (D durağı)|Elite (stop D)
rev.gate|Kitap yeniden yazılmak istiyor|The book wants to be rewritten
rev.ready|Son sayfa boş. Hazır olduğunda yeni baskıya başlayabilirsin. Acele etmene gerek yok.|The last page is blank. Begin a new edition when you are ready. There is no hurry.
rev.need|Yeni baskı için Kayıp Arşiv’in son bossunu yen.|Defeat the final boss of the Lost Archive to begin a new edition.
rev.open|Yeni baskıya bak: {x}|Look at Edition {x}
rev.fight|Önce süren dövüşü bitir.|Finish the current fight first.
rev.t|Yeni Baskı: {x}|New Edition: {x}
rev.reset|Sıfırlanır|Reset
rev.keep|Kalır|Kept
rev.resetL|Seviye, SP ve Bilgi Ağacı~Bu baskının sayfaları ve görevleri~Altın, ekipman, malzeme ve iksirler~Harita ilerlemesi, silah ustalığı seviyeleri|Level, SP and Knowledge Tree~This edition’s pages and quests~Gold, gear, materials and potions~Map progress and weapon mastery levels
rev.keepL|Yaratık araştırması ve bonusları~Koleksiyon ve başarımlar~Arşiv Tozu ve Hafıza Dizini~En yüksek ustalık kayıtları, Edrin’in notları|Bestiary research and its bonuses~Collection and achievements~Archive Dust and the Memory Index~Best mastery records and Edrin’s notes
rev.dust|Bu onayla +{n} Arşiv Tozu alırsın (şimdi {m}).|You receive +{n} Archive Dust when you confirm (now {m}).
rev.unclaimed|Alınmamış {n} görev ödülün var. Yeni baskıda kaybolur.|You have {n} unclaimed quest reward(s). They are lost in the new edition.
rev.pick|Başlangıç silahın|Your starting weapon
rev.stay|Bu baskıda kal|Stay in this edition
rev.go|Yeni baskıya başla: {x}|Begin Edition {x}
rev.sureT|Emin misin?|Are you sure?
rev.sure|Seviyen, ekipmanın ve harita ilerlemen sıfırlanacak, Baskı {x} başlayacak. Bu geri alınamaz.|Your level, gear and map progress will be reset and Edition {x} will begin. This cannot be undone.
mem.t|Hafıza Dizini|Memory Index
mem.d|Arşiv Tozu ile alınır, hiçbir baskıda kaybolmaz. Dallar yukarıdan aşağı açılır.|Bought with Archive Dust and never lost between editions. Each branch opens from top to bottom.
ms.own|Hatırlandı|Remembered
ms.open|Alınabilir|Available
ms.dust|Toz yetersiz|Not enough dust
ms.pre|Önceki anı gerekir|Needs the previous memory
ms.edition|Sonraki baskıda|Later edition
ms.dust.d|{n} Arşiv Tozu daha gerekir.|Needs {n} more Archive Dust.
ms.pre.d|Önce bu daldaki önceki anıyı al.|Get the previous memory of this branch first.
ms.edition.d|Baskı {x} ile açılır.|Opens in Edition {x}.
ms.buy|Hatırla|Remember
chal.t|Sınavlar|Trials
chal.d|Üç eski düşman, üç zorluk. Süren ve silahın kaydedilir. Her baskının ilk zaferi 4, sonraki her 5 zafer 1 Arşiv Tozu verir.|Three old enemies, three difficulties. Your time and weapon are recorded. The first win in each edition gives 4 Archive Dust, then 1 for every 5 wins.
chal.locked|Sınavlar Baskı IV ile açılır.|Trials open in Edition IV.
chal.node|Önce {x} durağının bossunu yen.|Defeat the boss at {x} first.
chal.d0|I|I
chal.d1|II|II
chal.d2|III|III
chal.time|Süre|Time
phase|{n}. evre|Phase {n}
log.meet|{x} yolunu kesti.|{x} blocks the way.
log.hit|{x}: {d} hasar.|{x}: {d} damage.
log.took|{x} sana {d} hasar verdi.|{x} hit you for {d}.
log.potion|{x} içildi.|Drank {x}.
log.lost|{x} seni yendi.|{x} defeated you.
log.lostT|{x} seni yendi. Kalan canı: %{p}.|{x} defeated you with {p}% health left.
got.first|Yeni keşif: {x}|New discovery: {x}
got.item|{q}: {x}|{q}: {x}
got.inbox|Çanta dolu. Ganimet gelen kutusuna gitti.|Your bag is full. Loot went to the inbox.
got.pending|Yer kalmadı. Ganimet bekliyor, savaş durdu.|No room left. Your loot is waiting and fighting has stopped.
got.level|Seviye {n}! +1 SP|Level {n}! +1 SP
got.mastery|{x}: {n}. derece|{x} reached rank {n}
got.research|{x}: {n} araştırma|{x}: {n} research
got.clear|{x} temizlendi. Yol açıldı.|{x} is cleared. The way is open.
got.ach|Başarım: {x}|Achievement: {x}
why.boss|Boss dövüşü sürerken yapılamaz.|Not possible during a boss fight.
why.fight|Dövüş sırasında yapılamaz. Önce çekil.|Not possible while fighting. Leave first.
why.hub|Bunun için kulübede olmalısın. Önce çekil.|You must be at the hut for this. Leave the fight first.
why.gold|Altın yetersiz.|Not enough gold.
why.mat|Malzeme yetersiz.|Not enough materials.
why.bag|Çantada yer yok. Önce yer aç.|Your bag is full. Make room first.
why.stack|Bundan daha fazla taşıyamazsın.|You cannot carry any more of these.
why.empty|Bundan kalmadı.|You have none left.
why.locked|Henüz açık değil.|Not open yet.
why.slot|Bu yuva henüz açık değil.|This slot is not open yet.
why.missing|Bulunamadı.|Not found.
why.main|Silahsız gezemezsin.|You cannot go without a weapon.
why.equipped|Önce üzerinden çıkar.|Unequip it first.
why.max|En üst kademede.|Already at the highest rank.
why.cd|Biraz beklemen gerekiyor.|You need to wait a little.
why.auto|Bu kendiliğinden kullanılır.|This is used automatically.
why.target|Bu hedef burada yaşamıyor.|That target does not live here.
why.diff|Önce bir önceki zorluğu geç.|Clear the previous difficulty first.
why.none|Süren bir savaş yok.|There is no battle right now.
why.dup|Zaten yapıldı.|Already done.
why.pre|Önkoşul eksik.|A prerequisite is missing.
why.bridge|Köprü düğümü eksik.|A bridge node is missing.
why.page|Gereken sayfa eksik.|The required page is missing.
why.edition|Daha sonraki bir baskıda açılır.|Opens in a later edition.
why.sp|SP yetersiz.|Not enough SP.
why.dust|Arşiv Tozu yetersiz.|Not enough Archive Dust.
why.final|Önce bu baskının son bossunu yen.|Defeat this edition’s final boss first.
title.sub|Dağılan kitabın son çırağı|The last apprentice of a scattered book
title.go|Devam et|Continue
title.new|Yeni oyun|New game
title.offline|Çevrimdışı oynanır|Plays offline
slot.n|Kayıt {n}|Save {n}
slot.empty|Boş kayıt|Empty save
slot.new|Yeni bir çırak başlat|Start a new apprentice
slot.brokenT|Hasarlı kayıt|Damaged save
slot.broken|Bu kayıt okunamadı. Silip yeniden başlayabilirsin.|This save could not be read. You can delete it and start again.
slot.backup|Yedekten okundu|Read from backup
slot.recovered|Son kayıt hasarlıydı. Önceki sağlam kayıt yüklendi.|The latest save was damaged. The previous good one was loaded.
slot.del|Kaydı sil|Delete save
slot.del1|“{x}” kaydı bütün ilerlemesiyle silinecek.|The save “{x}” and all of its progress will be deleted.
slot.delGo|Silmeye geç|Go on
slot.del2T|Son kez soruyorum|One last check
slot.del2|Bu işlem geri alınamaz. Yedekler de silinir.|This cannot be undone. The backups are deleted too.
slot.delYes|Kalıcı olarak sil|Delete for good
slot.gone|Kayıt silindi.|Save deleted.
intro.name|Çırağın adı|Apprentice’s name
intro.nameph|Adını yaz|Type a name
intro.defname|Çırak|Apprentice
intro.start|Yola çık|Set out
boot.load|Yükleniyor|Loading
boot.store|Kayıtlar açılıyor|Opening saves
boot.art|Dünya çiziliyor|Drawing the world
boot.fail|Oyun açılamadı.|The game could not start.
boot.failD|Kaydın silinmedi. Tekrar dene; olmazsa sayfayı kapatıp yeniden aç.|Your save was not deleted. Try again; if that fails, close the page and open it again.
boot.retry|Tekrar dene|Try again
lock.t|Bu kayıt başka bir sekmede açık|This save is open in another tab
lock.d|Aynı çırak iki yerde birden savaşamaz. Burada sürdürürsen öteki sekme durur, son kayıttan devam edilir.|One apprentice cannot fight in two places. If you continue here, the other tab stops and play resumes from the latest save.
lock.take|Burada sürdür|Continue here
lock.leave|Başlığa dön|Back to title
set.lang|Dil|Language
set.audio|Ses|Sound
set.sfx|Efektler|Effects
set.music|Müzik|Music
set.amb|Ortam|Ambience
set.video|Görüntü|Display
set.q.low|Düşük|Low
set.q.medium|Orta|Medium
set.q.high|Yüksek|High
set.reduce|Hareketi azalt (sarsıntı ve parlama yok)|Reduce motion (no shake or flashes)
set.numbers|Hasar sayılarını göster|Show damage numbers
set.full|Tam ekran|Full screen
set.nofull|Tam ekran burada açılamadı.|Full screen is not available here.
set.save|Kayıt|Save
set.saveD|Oyun kendiliğinden kaydeder ve önceki sağlam kaydı yedek tutar. Kayıt yalnızca bu cihazdaki bu tarayıcıdadır; site verilerini silersen o da silinir.|The game saves on its own and keeps the previous good save as a backup. Saves live only in this browser on this device; clearing site data removes them.
set.store|Kayıt yeri|Stored in
set.saved|Son kayıt: {x}|Last saved: {x}
set.now|Şimdi kaydet|Save now
set.ok|Kaydedildi.|Saved.
set.fail|Kaydedilemedi. Tarayıcı depolamaya izin vermiyor olabilir.|Could not save. The browser may be blocking storage.
set.title|Başlığa dön|Back to title
set.danger|Kalıcı işlemler|Permanent actions
store.indexedDB|Tarayıcı veritabanı|Browser database
store.localStorage|Tarayıcı depolaması|Browser storage
store.memory|Yalnızca bellek: sayfa kapanınca kaybolur|Memory only: lost when the page closes
credits.t|Emeği geçenler|Credits
credits.end|Oynadığın için teşekkürler.|Thank you for playing.
help.loop|Oyun nasıl ilerler?|How does the game work?
help.loop.d|Haritadan bir durak seç. Çırak kendi başına yürür, dövüşür ve ganimet toplar.~Yeterince galibiyet alınca sıradaki durak açılır. Her bölgenin ara bossu ve bölge bossu Grimoire’ın bir sayfasını korur.~Sen neyi kuşanacağına, hangi bilgiyi açacağına ve nerede savaşacağına karar verirsin.|Pick a stop on the map. Your apprentice walks, fights and gathers loot on their own.~Enough wins open the next stop. In every region a mini boss and a region boss each guard a page of the Grimoire.~You decide what to wear, what to learn and where to fight.
help.weapon|Silahlar|Weapons
help.weapon.d|Kılıç ST harcar ve kalkan taşıyabilir. Yay uzaktan vurur, ok ve ST harcar. Asa MP harcar, yan ele odak alır.~Silahını dilediğin zaman değiştir. Değişiklik bir sonraki dövüşte geçerli olur, boss dövüşünde kilitlidir.|The blade spends ST and can carry a shield. The bow strikes from afar and spends arrows and ST. The staff spends MP and takes a focus in the off hand.~Switch weapons whenever you like. Changes apply from the next fight and are locked during boss fights.
help.dmg|Hasar ve zayıflıklar|Damage and weaknesses
help.dmg.d|Kılıç POW, yay AIM, asa ARC ile güçlenir. DEF fiziksel, RES büyüsel hasarı azaltır.~Düşmanın zayıf olduğu tür %25 fazla, dirençli olduğu tür %25 az hasar verir.~Düşman güçlü bir saldırı hazırlarken adının altında bir çubuk dolar. İyi zamanlanan güçlü beceriler onu geciktirir ya da keser.|Blades grow with POW, bows with AIM and staves with ARC. DEF reduces physical damage, RES reduces magical damage.~A type the enemy is weak to deals 25% more, one it resists 25% less.~When an enemy prepares a strong attack, a bar fills under its name. A well-timed strong skill can delay or break it.
help.res|HP, MP ve ST|HP, MP and ST
help.res.d|Üçü de zamanla yenilenir. İksirler 8 saniyede bir, belirlediğin eşikte kendiliğinden içilir.~Yenilgide bir şey kaybetmezsin: çırak toparlanır ve sürdürür. Üst üste 3 yenilgide durur.|All three recover over time. Potions are drunk automatically at the threshold you set, once every 8 seconds.~You lose nothing in defeat: your apprentice recovers and carries on, and stops after three defeats in a row.
help.pages|Sayfalar|Pages
help.pages.d|16 sayfa, 16 bekçi. Bekçiyi ilk yendiğinde sayfa kesin düşer; şans yoktur.~Bölüm sayfaları yeni becerileri, parçalar yeni düğümleri açar.|16 pages, 16 guardians. The page always drops on the first win; there is no luck involved.~Chapter pages open new skills, fragments open new nodes.
help.tree|Bilgi Ağacı|Knowledge Tree
help.tree.d|Her seviye 1 SP, her bölge bossu 1 SP daha verir. Dokuz dal, doksan düğüm vardır.~Ağacı ilk sıfırlama ücretsizdir. Sonrakiler altın ister.|Each level gives 1 SP and each region boss one more. There are nine branches and ninety nodes.~The first reset is free. Later ones cost gold.
help.gear|Ekipman|Gear
help.gear.d|Her türün bir hedef eşyası vardır. Türü hedef seçersen daha sık düşer, 100. galibiyette kesinleşir.~Parçalar altın ve malzemeyle 5 kademe yükselir. Nadir ve üstü parçalar bir iz taşıyabilir.|Every kind has a target item. Choose that kind as your target to see it more often; it is guaranteed by the 100th win.~Items can be upgraded five ranks with gold and materials. Rare and better items can carry an imprint.
help.study|Çevrimdışı ilerleme|Offline progress
help.study.d|Çalışma Seferi, oyun kapalıyken aynı savaş kurallarını işletir ve dönüşte rapor verir.~Başlangıçta 8 saat birikir. Sonraki baskılar ve Hafıza Dizini bunu uzatır.|A Study Expedition runs the same battle rules while the game is closed and reports when you return.~It counts up to 8 hours at first. Later editions and the Memory Index extend it.
help.rev|Yeni baskı|New edition
help.rev.d|Archivist yenilince Revision açılır: baştan başlar, ama araştırmayı, koleksiyonu ve Arşiv Tozu’nu korursun.~Dört baskı vardır. Gerçek son dördüncüdedir. Geçmek hiçbir zaman zorunlu değildir.|Defeating the Archivist opens a Revision: you start over but keep your research, collection and Archive Dust.~There are four editions, and the true ending is in the fourth. Moving on is never required.
help.icons|Simgeler|Icons
help.terms|Terimler|Terms
help.keys|Klavye|Keyboard
help.keysD|1–5: bölümler. P: duraklat. Esc: kapat ya da kulübeye dön. Tab ve Enter ile her düğmeye ulaşılır.|1–5: sections. P: pause. Esc: close or return to the hut. Tab and Enter reach every button.
term.pow|POW|POW
term.pow.d|Güç. Kılıç hasarı.|Power. Blade damage.
term.aim|AIM|AIM
term.aim.d|Nişan. Yay hasarı.|Aim. Bow damage.
term.arc|ARC|ARC
term.arc.d|Gizem. Asa ve büyü hasarı.|Arcane. Staff and spell damage.
term.def|DEF|DEF
term.def.d|Fiziksel savunma.|Physical defence.
term.res|RES|RES
term.res.d|Büyüsel direnç.|Magical resistance.
term.ward|Koruma kalkanı|Ward
term.ward.d|HP’den önce tükenen geçici kalkan.|A temporary shield spent before HP.
term.edition|Baskı (Edition)|Edition
term.edition.d|Oyunun baştan yazılan her turu.|Each rewritten run of the game.
term.dust|Arşiv Tozu|Archive Dust
term.dust.d|Hafıza Dizini’nde harcanan kalıcı kaynak.|A permanent resource spent in the Memory Index.
`;
export const LOC_UI = {};
for (const l of T.trim().split('\n')) { const i = l.indexOf('|'), r = l.slice(i + 1), p = r.split('|'); LOC_UI[l.slice(0, i)] = p.map(x => x.replace(/~/g, '|')); }
