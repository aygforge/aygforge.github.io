// Görüntüleyici adları: oyun metninde karşılığı olmayan varlıklar için TR|EN
import { raw, hasKey } from '../i18n/index.js';
const X = `
bar|Servis barı|Service bar
pantry|Kiler dolabı|Pantry cupboard
bed|Yatak|Bed
wardrobe|Gardırop|Wardrobe
bedside|Komodin|Bedside table
door_sign|Kapı tabelası|Door sign
window_in|İç pencere|Inner window
shelf_in|Duvar rafı|Wall shelf
tree_oak|Meşe|Oak
tree_birch|Huş|Birch
tree_maple|Akçaağaç|Maple
tree_pine|Çam|Pine
palm|Palmiye|Palm
stump|Kütük|Stump
sapling|Fidan|Sapling
bush|Çalı|Bush
bush_flower|Çiçekli çalı|Flowering bush
tall_grass|Uzun ot|Tall grass
flowers_a|Kır çiçeği A|Wildflowers A
flowers_b|Kır çiçeği B|Wildflowers B
reeds|Sazlık|Reeds
lily|Nilüfer|Water lily
rock|Taş|Rock
rock_big|Büyük kaya|Boulder
fence_h|Yatay çit|Fence, horizontal
fence_v|Dikey çit|Fence, vertical
fence_post|Çit direği|Fence post
lamp_post|Sokak feneri|Lamp post
bench|Bank|Bench
cart|Araba|Cart
hay|Saman balyası|Hay bale
scarecrow|Korkuluk|Scarecrow
sawhorse|Testere sehpası|Sawhorse
woodpile|Odun yığını|Woodpile
beehive|Arı kovanı|Beehive
signpost|Yön tabelası|Signpost
flower_bed|Çiçek tarhı|Flower bed
mailbox|Posta kutusu|Mailbox
delivery_crate|Teslimat sandığı|Delivery crate
branch_pile|Dal yığını|Branch pile
open_sign|Açık/kapalı tabelası|Open/closed sign
notice_board|İlan panosu|Notice board
crate_stack|Sandık yığını|Crate stack
barrel_prop|Fıçı|Barrel
picnic|Piknik örtüsü|Picnic blanket
log|Devrik kütük|Fallen log
boat|Yelkenli|Sailboat
net_rack|Ağ askısı|Net rack
anchor|Çapa|Anchor
parasol|Şemsiye|Parasol
stone_lantern|Taş fener|Stone lantern
driftwood|Sahil odunu|Driftwood
starfish|Denizyıldızı|Starfish
mooring|İskele babası|Mooring post
banner|Mevsim flaması|Season banner
mushroom_spot|Mantar öbeği|Mushroom patch
berry_spot|Böğürtlen çalısı|Berry bush
apple_spot|Elma ağacı|Apple tree
mint_spot|Nane öbeği|Mint patch
tea_spot|Çay öbeği|Tea patch
well|Kuyu|Well
fountain|Çeşme|Fountain
house_a|Köy evi A|Village house A
house_b|Köy evi B|Village house B
house_c|Köy evi C|Village house C
atelier|Marangoz atölyesi|Carpenter’s atelier
hut|Balıkçı kulübesi|Fishing hut
stall_food|Gıda tezgâhı|Food stall
fish_market|Balık hali|Fish market
lighthouse|Deniz feneri|Lighthouse
stage|Festival sahnesi|Festival stage
restaurant.0|Restoran: başlangıç|Restaurant: start
restaurant.1|Restoran: batı kanadı|Restaurant: west wing
restaurant.2|Restoran: doğu kanadı|Restaurant: east wing
restaurant.3|Restoran: veranda|Restaurant: veranda
restaurant.4|Restoran: büyük salon|Restaurant: grand hall
player|Oyuncu|Player
gold|Altın|Gold
rep|İtibar|Reputation
clock|Saat|Clock
pause|Duraklat|Pause
play|Oynat|Play
close|Kapat|Close
back|Geri|Back
action|Eylem|Action
bag|Çanta|Bag
tray|Tepsi|Tray
box_hands|Elde kap|Carried pot
orders|Sipariş|Orders
customers|Misafirler|Guests
chair|Koltuk|Seat
table|Masa|Table
open|Açık|Open
closed|Kapalı|Closed
lock|Kilit|Lock
check|Onay|Check
warn|Uyarı|Warning
info|Bilgi|Info
plus|Artı|Plus
minus|Eksi|Minus
trash|Sil|Delete
edit|Düzenle|Edit
exportf|Dışa aktar|Export
importf|İçe aktar|Import
restore|Geri yükle|Restore
up|Yukarı|Up
down|Aşağı|Down
left|Sol|Left
right|Sağ|Right
rotate|Döndür|Rotate
undo|Geri al|Undo
tag|Etiket|Tag
zoom|Yakınlaştır|Zoom
expand|Taşı|Move
quests|İlanlar|Notices
goals|Hedefler|Goals
recipes|Tarifler|Recipes
book|Defter|Notebook
collection|Koleksiyon|Collection
staff|Çalışanlar|Staff
upgrades|Yatırımlar|Upgrades
furniture|Mobilya|Furniture
map|Harita|Map
road|Yol|Road
settings|Ayarlar|Settings
shop|Dükkân|Shop
cart|Sepet|Cart
menu|Menü|Menu
sleep|Uyku|Sleep
save|Kayıt|Save
home|Ev|Home
exit|Çıkış|Exit
language|Dil|Language
sound|Ses|Sound
music|Müzik|Music
leafy|Yaprak|Leaf
ambience|Ambiyans|Ambience
tip|Bahşiş|Tip
broom|Süpürge|Broom
pay|Hesap|Bill
hearts|Kalp|Heart
special|Günün önerisi|Daily special
basket|Sepet örgü|Basket
hoe|Çapa aleti|Hoe
seedbag|Tohum kesesi|Seed pouch
water|Su kovası|Watering can
sickle|Orak|Sickle
axe|Balta|Axe
rod|Olta|Fishing rod
pick|Al|Pick up
talk|Sohbet|Talk
door|Kapı|Door
cook|Pişir|Cook
fuel|Odun ateşi|Fire wood
mail|Posta|Mail
crate|Sandık|Crate
seat|Oturt|Seat guest
bell|Zil|Bell
hammer|Çekiç|Hammer
chapter|Bölüm|Chapter
sparkle|Işıltı|Sparkle
patience|Bekleme|Waiting
upg_expansion|Genişleme|Expansion
upg_bar|Bar yükseltmesi|Bar upgrade
upg_garden|Bahçe yükseltmesi|Garden upgrade
upg_tray|Tepsi yükseltmesi|Tray upgrade
upg_rod|Olta yükseltmesi|Rod upgrade
wood|Ahşap çerçeve|Wood frame
paper|Kâğıt panel|Paper panel
inset|İç panel|Inset panel
btn|Kehribar düğme|Amber button
btn_green|Yeşil düğme|Green button
btn_red|Kırmızı düğme|Red button
btn_dim|Pasif düğme|Disabled button
btn_blue|Mavi düğme|Blue button
dark|Koyu panel|Dark panel
slot|Envanter gözü|Inventory slot
tab|Sekme|Tab
bubble|Konuşma balonu|Speech bubble
steam|Buhar|Steam
smoke|Duman|Smoke
splash|Su sıçraması|Splash
puff|Toz bulutu|Dust puff
chips|Yonga|Wood chips
heart|Kalp efekti|Heart effect
coin|Para efekti|Coin effect
leaf|Düşen yaprak|Falling leaf
petal|Taç yaprağı|Petal
rain|Yağmur damlası|Raindrop
snow|Kar tanesi|Snowflake
ripple|Su halkası|Ripple
firefly|Ateşböceği|Firefly
bobber|Olta mantarı|Bobber
crumb|Kırıntı|Crumb
arrow|Hedef oku|Target arrow
grass|Çim|Grass
meadow|Çayır|Meadow
dirt|Toprak yol|Dirt path
plaza|Taş meydan|Stone plaza
sand|Kum|Sand
pier|İskele|Pier
bridge|Köprü|Bridge
parquet|Salon parkesi|Dining parquet
kitchen_tile|Mutfak karosu|Kitchen tile
bedroom_floor|Yatak odası zemini|Bedroom floor
veranda_deck|Veranda döşemesi|Veranda deck
wall_face|Duvar yüzü|Wall face
wall_cap|Duvar üstü|Wall cap
soil_dry|Kuru toprak|Dry soil
soil_wet|Sulu toprak|Wet soil
water_glint|Su parıltısı|Water glint
tr|Logo (Türkçe)|Logo (Turkish)
en|Logo (İngilizce)|Logo (English)
sample|Örnek tepsi|Sample tray
`;
const N = new Map(X.trim().split('\n').map((l) => { const [k, a, b] = l.split('|'); return [k, [a, b]]; }));
const SUF = { plate: [' (tabak)', ' (plate)'], batch: [' (parti kabı)', ' (batch pot)'], portrait: [' (portre)', ' (portrait)'], fish: [' (yan görünüş)', ' (side view)'] };
const two = (k) => (hasKey(k) ? [raw('tr', k), raw('en', k)] : null);
export const lacking = [];
export function nameOf(id) {
  const i = id.indexOf('.'), pre = id.slice(0, i), rest = id.slice(i + 1); let n = null;
  const seed = /^(.+)_seed$/.exec(rest); if (pre === 'item' && seed) { const q = two('item.' + seed[1]); if (q) return [q[0] + ' tohumu', q[1] + ' seeds']; }
  if (pre === 'crop') { const [c, s] = rest.split('.'), q = two('item.' + c) || two('crop.' + c); if (q) return [`${q[0]}, ${+s + 1}. evre`, `${q[1]}, stage ${+s + 1}`]; }
  if (pre === 'item' || pre === 'fish') n = two('item.' + rest); else if (['dish', 'plate', 'batch'].includes(pre)) n = two('recipe.' + rest); else if (pre === 'furn') n = two('furn.' + rest); else if (id === 'station.pot') n = two('furn.pot');
  else if (pre === 'char' || pre === 'portrait') n = two('regular.' + rest) || two('staff.' + rest) || two('profile.' + rest); else if (pre === 'ui') { const q = /^(event|cup|quest|ach|badge)_(.+)$/.exec(rest); if (q) n = q[1] === 'badge' ? two(q[2] + '.n') : two(({ cup: 'fest', event: 'event', quest: 'quest', ach: 'ach' })[q[1]] + '.' + q[2]); else if (/^[ws]_/.test(rest)) n = two((rest[0] === 'w' ? 'weather.' : 'season.') + rest.slice(2)); }
  if (!n) n = N.get(rest) || null; if (!n) { lacking.push(id); n = [rest, rest]; }
  const s = SUF[pre]; return s && !N.has(rest) ? [n[0] + s[0], n[1] + s[1]] : [...n];
}
