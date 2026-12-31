// GDD v2.0 tablolarının tek otoriter veri karşılığı. ID'ler sabittir.
const rows = (txt) => txt.trim().split('\n').map((l) => l.trim().split(/\s+/));
const ing = (s) => s.split(',').map((p) => { const [i, q] = p.split(':'); return { itemId: i, qty: +q }; });

// ---- Malzemeler (37) ----
export const ITEMS = {};
for (const [id, price, rank, cat] of rows(`
potato 3 0 veg
carrot 3 0 veg
onion 2 0 veg
tomato 4 0 veg
cabbage 4 0 veg
pumpkin 5 0 veg
pepper 5 0 veg
eggplant 5 0 veg
corn 4 0 veg
broccoli 5 0 veg
chicken 10 0 meat
beef 14 0 meat
wood 2 0 fuel
wheat 3 1 pantry
milk 5 1 pantry
egg 4 1 pantry
butter 5 1 pantry
honey 6 1 pantry
sugar 3 1 pantry
cheese 7 1 pantry
strawberry 5 1 fruit
mint 3 1 herb
tea 4 1 herb
basil 3 1 herb
apple 4 2 fruit
berry 5 2 fruit
mushroom 5 2 forest
lemon 5 2 fruit
cocoa 7 2 pantry
trout 10 3 fish
perch 8 3 fish
carp 9 3 fish
catfish 12 3 fish
sardine 7 3 fish
sea_bass 14 3 fish
mackerel 11 3 fish
mullet 9 3 fish`)) {
  ITEMS[id] = { id, category: cat, buyPrice: +price, stackLimit: 99, unlockRank: +rank, assetId: 'item.' + id, nameKey: 'item.' + id, descKey: 'item.' + id + '.d' };
}
export const BASE_ITEM_IDS = Object.keys(ITEMS);

// ---- Ürünler (15) + tohumlar ----
export const CROPS = {};
for (const [id, price, nights, yld, season, rank] of rows(`
potato 2 2 3 spring 0
carrot 2 2 3 spring 0
tomato 3 3 3 summer 0
onion 2 2 3 spring 1
cabbage 3 3 3 winter 1
pumpkin 4 4 4 autumn 1
pepper 4 3 3 summer 1
eggplant 4 3 3 summer 1
corn 3 3 4 summer 1
broccoli 4 3 3 winter 1
wheat 2 2 4 autumn 1
strawberry 4 3 4 spring 1
mint 2 2 3 summer 1
tea 3 3 4 autumn 1
basil 2 2 3 spring 1`)) {
  const seedId = id + '_seed';
  CROPS[id] = {
    id, seedId, harvestItemId: id, seedPrice: +price, wateredNights: +nights, yield: +yld, seasonBonus: season, unlockRank: +rank,
    stageAssets: [0, 1, 2, 3].map((s) => `crop.${id}.${s}`),
  };
  ITEMS[seedId] = { id: seedId, category: 'seed', buyPrice: +price, stackLimit: 99, unlockRank: +rank, assetId: 'item.' + seedId, nameKey: 'item.' + seedId, descKey: 'item.seed.d', cropId: id };
}
export const SEED_IDS = Object.values(CROPS).map((c) => c.seedId);

// ---- Balıklar (8) ----
export const FISH = {};
for (const [id, loc, w] of rows(`
trout riverbank 30
perch riverbank 35
carp riverbank 25
catfish riverbank 10
sardine harbor 35
sea_bass harbor 15
mackerel harbor 25
mullet harbor 25`)) {
  FISH[id] = { id, locationId: loc, weight: +w, price: ITEMS[id].buyPrice, assetId: 'fish.' + id, unlockRank: 3 };
}
export const RAIN_FISH = ['catfish', 'sea_bass'];

// ---- Tarifler (48) ----
// id role group station girdiler odun sn porsiyon rank minPaid sabitFiyat hava etiketler kap
export const RECIPES = {};
for (const [id, role, group, station, ings, wood, sec, por, rank, minPaid, fixed, weather, tags, vessel] of rows(`
vegetable_soup meal hearth pot potato:1,carrot:1,onion:1 1 12 4 0 0 6 warm soup,vegetable bowl
tomato_soup meal hearth pot tomato:2,onion:1 1 12 4 0 0 7 warm soup,vegetable bowl
pumpkin_soup meal hearth pot pumpkin:2,onion:1 1 14 4 0 8 8 warm soup,vegetable bowl
chicken_stew meal hearth pot chicken:1,potato:1,carrot:1 2 20 4 0 8 11 warm stew,hearty clay
beef_stew meal hearth pot beef:1,onion:1,pepper:1 2 24 4 0 20 13 warm stew,hearty clay
country_vegetables meal hearth pot cabbage:1,eggplant:1,corn:1,broccoli:1 1 16 4 0 20 9 neutral vegetable,light plate
mushroom_pot meal hearth pot mushroom:2,onion:1,milk:1 1 18 4 2 0 - warm stew,mushroom,vegetable clay
hearth_feast meal hearth pot beef:1,chicken:1,potato:2,mushroom:1 3 26 6 5 0 - warm hearty,mushroom platter
garden_salad meal main prep tomato:1,cabbage:1,carrot:1 0 8 4 1 0 - fresh vegetable,light bowl
pepper_salad meal main prep pepper:1,tomato:1,basil:1 0 9 4 1 0 - fresh vegetable,light plate
corn_cheese_bowl meal main pot corn:2,cheese:1 1 14 4 1 0 - warm vegetable bowl
herb_chicken meal main pot chicken:1,basil:1,butter:1 2 18 4 1 0 - warm hearty plate
stuffed_peppers meal main oven pepper:2,wheat:1,beef:1 2 22 4 2 0 - warm hearty,vegetable plate
eggplant_bake meal main oven eggplant:2,tomato:1,cheese:1 2 20 4 2 0 - warm vegetable dish
mushroom_roast meal main oven beef:1,mushroom:2,onion:1 2 24 4 2 0 - warm hearty,mushroom plate
road_platter meal main grill chicken:1,beef:1,broccoli:1,cheese:1 2 24 4 4 0 - neutral hearty platter
cheese_bites meal dough prep cheese:1,wheat:1 0 8 4 1 0 - neutral dough,light board
herb_flatbread meal dough oven wheat:2,basil:1,butter:1 1 17 4 2 0 - neutral dough,light board
corn_loaf meal dough oven corn:1,wheat:2,milk:1 1 18 4 2 0 - neutral dough,light board
onion_tart meal dough oven onion:2,wheat:1,egg:1 1 20 4 2 0 - warm dough,vegetable dish
garden_pie meal dough oven wheat:2,carrot:1,cabbage:1 2 21 4 2 0 - warm dough,vegetable dish
chicken_pie meal dough oven wheat:2,chicken:1,egg:1 2 24 4 3 0 - warm dough,hearty dish
mushroom_toast meal dough grill wheat:1,mushroom:1,cheese:1 1 14 4 3 0 - warm dough,mushroom board
hearth_breadbasket meal dough oven wheat:3,butter:2,honey:1 2 24 6 4 0 - warm dough,light basket
grilled_trout meal coast grill trout:1,lemon:1,basil:1 2 19 4 3 0 - warm fish plate
perch_soup meal coast pot perch:1,carrot:1,onion:1 1 17 4 3 0 - warm fish,soup bowl
carp_stew meal coast pot carp:1,potato:1,tomato:1 2 20 4 3 0 - warm fish,stew clay
catfish_roast meal coast oven catfish:1,butter:1,pepper:1 2 22 4 3 0 - warm fish,hearty dish
sardine_toasts meal coast grill sardine:1,wheat:1,lemon:1 1 14 4 3 0 - neutral fish,dough board
bass_citrus meal coast grill sea_bass:1,lemon:2,butter:1 2 22 4 4 0 - fresh fish plate
mackerel_plate meal coast grill mackerel:1,tomato:1,mint:1 2 20 4 4 0 - fresh fish plate
mullet_lighthouse meal coast grill mullet:1,potato:1,basil:1 2 21 4 4 0 - warm fish plate
mint_tea drink drink drinks mint:1,tea:1 1 8 4 1 0 - warm tea cup
warm_milk drink drink drinks milk:2,honey:1 1 10 4 1 0 - warm sweet mug
strawberry_cooler drink drink drinks strawberry:2,sugar:1 0 8 4 1 0 - fresh fruit glass
lemon_sherbet drink drink drinks lemon:2,sugar:1,mint:1 0 8 4 2 0 - fresh fruit glass
apple_cider_zero drink drink drinks apple:2,honey:1 0 9 4 2 0 - fresh fruit mug
berry_cup drink drink drinks berry:2,milk:1 0 9 4 2 0 - fresh fruit glass
cocoa_mug drink drink drinks cocoa:1,milk:2,sugar:1 1 10 4 2 0 - warm sweet mug
travelers_blend drink drink drinks tea:2,lemon:1,honey:1 1 12 6 4 0 - warm tea cup
berry_yogurt dessert sweet prep strawberry:1,milk:2,honey:1 0 10 4 1 0 - fresh fruit coupe
honey_pudding dessert sweet pot milk:2,egg:1,honey:1 1 14 4 1 0 - warm sweet coupe
apple_crumble dessert sweet oven apple:2,wheat:1,butter:1 1 18 4 2 0 - warm fruit dish
pumpkin_cake dessert sweet oven pumpkin:1,wheat:2,egg:1 1 20 4 2 0 - neutral sweet cake
berry_tart dessert sweet oven berry:2,wheat:1,sugar:1 1 20 4 2 0 - neutral fruit cake
cocoa_cookies dessert sweet oven cocoa:1,wheat:2,butter:1 1 18 4 2 0 - neutral sweet board
coastal_lemon_cake dessert sweet oven lemon:2,wheat:2,egg:1 1 22 4 3 0 - fresh fruit cake
festival_honey_cake dessert sweet oven honey:2,wheat:2,milk:1,egg:1 2 24 6 5 0 - neutral sweet cake`)) {
  const ingredients = ing(ings), fuelUnits = +wood, portions = +por;
  const C = ingredients.reduce((s, i) => s + ITEMS[i.itemId].buyPrice * i.qty, 0) + fuelUnits * 2;
  RECIPES[id] = {
    id, role, group, stationId: station, ingredients, fuelUnits, cookSec: +sec, cookTicks: +sec * 20, portions,
    unlock: { rank: +rank, minPaid: +minPaid }, fixedPrice: fixed === '-' ? null : +fixed, cost: C,
    price: fixed === '-' ? Math.max(4, Math.ceil((2.15 * C) / portions - 1e-9)) : +fixed,
    weather, tags: [role, weather, ...tags.split(','), group], vessel,
    assetId: 'dish.' + id, nameKey: 'recipe.' + id, descKey: 'recipe.' + id + '.d',
  };
}
export const RECIPE_IDS = Object.keys(RECIPES);
export const RECIPE_GROUPS = ['hearth', 'main', 'dough', 'coast', 'drink', 'sweet'];

// ---- Mobilya (36) ----
// id fiyat craftOdun/sn w h rank mount tür
export const FURNITURE = {};
for (const [id, price, craft, w, h, rank, mount, kind] of rows(`
table_small 36 8/8 2 2 1 floor table
stool 8 2/4 1 1 1 floor seat
workbench 40 - 2 1 1 floor work
prep 65 - 2 1 1 floor station
drinks 75 - 2 1 1 floor station
oven 130 - 2 2 2 floor station
table_long 70 14/14 3 2 2 floor table
chair 14 3/5 1 1 2 floor seat
grill 185 - 2 2 3 floor station
patio_table 56 12/12 2 2 3 floor table
advanced_pot 240 - 2 2 4 floor station
service_shelf 45 8/8 2 1 2 floor shelf
plant 8 - 1 1 1 floor decor
picture 10 - 1 1 1 wall decor
candle 6 - 1 1 1 surface decor
rug 12 - 2 2 1 rug decor
shelf_ornament 8 - 1 1 1 wall decor
lamp 14 - 1 1 1 floor decor
hearth 48 - 2 1 2 floor decor
bookcase 28 - 2 1 2 floor decor
clock 18 - 1 1 2 wall decor
vase 15 - 1 1 1 surface decor
curtain 16 - 1 1 1 wall decor
woven_basket 12 - 1 1 1 floor decor
barrel 18 - 1 1 2 floor decor
menu_board 20 - 1 1 2 wall decor
lantern 24 - 1 1 3 floor decor
oar 22 - 1 1 3 wall decor
shell 16 - 1 1 3 surface decor
ship_model 32 - 1 1 3 surface decor
spring_wreath 22 - 1 1 1 wall decor
summer_fan 24 - 1 1 1 wall decor
harvest_bundle 24 - 1 1 2 floor decor
winter_garland 22 - 1 1 2 wall decor
wind_chime 25 - 1 1 3 wall decor
golden_lantern 0 - 1 1 5 surface decor`)) {
  const [cw, cs] = craft === '-' ? [0, 0] : craft.split('/').map(Number);
  FURNITURE[id] = {
    id, price: +price, craft: cw ? { wood: cw, sec: cs } : null, w: +w, h: +h, unlockRank: +rank, mount, kind,
    solid: mount === 'floor', rotations: (+w !== +h && kind === 'table') ? 2 : (kind === 'seat' ? 4 : 1),
    rewardOnly: id === 'golden_lantern', assetId: 'furn.' + id, nameKey: 'furn.' + id, descKey: 'furn.' + id + '.d',
  };
}
FURNITURE.table_small.seatAnchors = FURNITURE.patio_table.seatAnchors = [[-1, 0], [-1, 1], [2, 0], [2, 1]];
FURNITURE.table_long.seatAnchors = [[-1, 0], [-1, 1], [3, 0], [3, 1], [1, -1], [1, 2]];
FURNITURE.table_long.seatAnchorsR = [[-1, 0], [-1, 1], [-1, 2], [2, 0], [2, 1], [2, 2]];
export const FURNITURE_IDS = Object.keys(FURNITURE);
export const DECOR_IDS = FURNITURE_IDS.filter((f) => FURNITURE[f].kind === 'decor');
export const FUNCTIONAL_IDS = FURNITURE_IDS.filter((f) => FURNITURE[f].kind !== 'decor');
export const SEASON_DECOR = {
  spring: ['spring_wreath', 'plant'], summer: ['summer_fan', 'vase'],
  autumn: ['harvest_bundle', 'woven_basket'], winter: ['winter_garland', 'candle'],
};
// İstasyon tanımları: hazne ve hız. "pot" başlangıçta sabit yerleşiktir.
export const STATIONS = {
  pot: { type: 'pot', fuelCap: 12, speed: 1, assetId: 'station.pot' },
  advanced_pot: { type: 'pot', fuelCap: 20, speed: 0.8, assetId: 'furn.advanced_pot' },
  prep: { type: 'prep', fuelCap: 0, speed: 1, assetId: 'furn.prep' },
  oven: { type: 'oven', fuelCap: 12, speed: 1, assetId: 'furn.oven' },
  grill: { type: 'grill', fuelCap: 12, speed: 1, assetId: 'furn.grill' },
  drinks: { type: 'drinks', fuelCap: 12, speed: 1, assetId: 'furn.drinks' },
};
export const STATION_TYPES = ['pot', 'prep', 'oven', 'grill', 'drinks'];

// ---- İtibar basamakları ve yükseltmeler ----
export const RANKS = [
  { id: 'r0', paid: 0, seats: 4, bag: 24, queue: 2, interval: [18, 28] },
  { id: 'r1', paid: 12, seats: 8, bag: 24, queue: 2, interval: [16, 25] },
  { id: 'r2', paid: 70, seats: 12, bag: 30, queue: 4, interval: [14, 22] },
  { id: 'r3', paid: 140, seats: 16, bag: 30, queue: 4, interval: [12, 20] },
  { id: 'r4', paid: 260, seats: 24, bag: 36, queue: 6, interval: [10, 18] },
  { id: 'r5', paid: 420, seats: 24, bag: 36, queue: 6, interval: [8, 16] },
];
export const EXPANSION_SEATS = [4, 8, 12, 16, 24];
export const UPGRADES = {};
for (const [id, price, rank, needs, kind, value, wait] of rows(`
exp1 100 1 - expansion 1 1
exp2 230 2 exp1 expansion 2 1
exp3 420 3 exp2 expansion 3 1
exp4 760 4 exp3 expansion 4 1
bar1 100 2 - bar 1 0
bar2 220 4 bar1 bar 2 0
garden1 85 2 - garden 1 1
garden2 165 4 garden1 garden 2 1
tray3 70 3 - tray 3 0
tray4 110 5 tray3 tray 4 0
rod2 90 4 - rod 1 0`)) {
  UPGRADES[id] = { id, price: +price, unlockRank: +rank, needs: needs === '-' ? null : needs, kind, value: +value, nextDay: wait === '1', nameKey: 'upg.' + id, descKey: 'upg.' + id + '.d', assetId: 'ui.upg_' + kind };
}
export const BAR_LEVELS = [{ slots: 4, cap: 20 }, { slots: 6, cap: 30 }, { slots: 8, cap: 40 }];
export const GARDEN_LEVELS = [12, 24, 36];

// ---- 12 müşteri profili ----
export const PROFILES = {};
for (const [id, prefs, time, minRank] of rows(`
farmer vegetable morning 0
courier soup morning,noon 0
merchant variety noon 0
lumberer hearty,stew noon 0
fisher fish,fruit coast 0
sailor fish coast,evening 0
artisan dough noon 0
scholar tea,light evening 0
traveler special evening 0
gardener fresh,vegetable morning 0
musician dessert,drink evening 0
villager - all 0`)) {
  PROFILES[id] = { id, preferences: prefs === '-' ? [] : prefs.split(','), time: time.split(','), minRank: +minRank, assetId: 'char.' + id, nameKey: 'profile.' + id };
}

// ---- 10 müdavim ----
export const REGULARS = {};
for (const [id, rank, fav] of rows(`
ada 0 warm
cem 0 soup
miray 1 vegetable
boran 1 hearty
iris 1 fresh
nuri 2 stew
sela 2 tea,light
rami 3 fish
deniz 3 fish,hearty
vera 4 dessert,meal`)) {
  REGULARS[id] = { id, rank: +rank, favorite: fav.split(','), storyAt: [1, 3, 6], storyNodes: [1, 2, 3].map((n) => `story.${id}.${n}`), portrait: 'portrait.' + id, spriteId: 'char.' + id, nameKey: 'regular.' + id };
}
export const STORY_REWARD = 25;

// ---- 4 çalışan ----
export const STAFF = {
  mina_host: { id: 'mina_host', role: 'host', rank: 2, hire: 85, wage: 8 },
  oren_server: { id: 'oren_server', role: 'server', rank: 2, hire: 110, wage: 10 },
  lale_cashier: { id: 'lale_cashier', role: 'cashier', rank: 3, hire: 120, wage: 10 },
  teo_cook: { id: 'teo_cook', role: 'cook', rank: 4, hire: 180, wage: 14 },
};
for (const s of Object.values(STAFF)) { s.assetId = 'char.' + s.id; s.portrait = 'portrait.' + s.id; s.nameKey = 'staff.' + s.id; s.descKey = 'staff.' + s.id + '.d'; }

// ---- Hedef koşulları (olay/festival/görev ortak motoru) ----
// t: customers | portions | distinct | batches | orders | wood | decor | quick | regulars | harvest | tables | dayCustomers
const c = (t, n, f = {}) => ({ t, n, ...f });

export const EVENTS = {
  potato_cart: { rank: 1, gift: { potato: 2 }, goal: [c('portions', 3, { tag: ['vegetable'] })], gold: 12 },
  rainy_wayfarers: { rank: 1, tagBoost: 'warm', goal: [c('portions', 4, { tag: ['warm'] })], gold: 16 },
  early_mail: { rank: 1, profiles: ['courier'], goal: [c('customers', 2, { profile: ['courier'] })], gold: 12 },
  caravan_day: { rank: 1, profiles: ['merchant', 'traveler'], demand: -0.15, goal: [c('customers', 6)], gold: 22 },
  garden_walk: { rank: 1, tagBoost: 'fresh', goal: [c('portions', 3, { tag: ['fresh'] })], gold: 15, needTag: 'fresh' },
  wood_gift: { rank: 1, gift: { wood: 3 }, goal: [c('batches', 2, { wood: 1 })], gold: 12 },
  artisan_lunch: { rank: 1, profiles: ['artisan'], goal: [c('portions', 3, { role: ['meal'] })], gold: 15 },
  sweet_tooth: { rank: 2, dessertBonus: 0.15, goal: [c('portions', 3, { role: ['dessert'] })], gold: 18, needRole: 'dessert' },
  tea_break: { rank: 2, drinkBonus: 0.15, goal: [c('portions', 3, { role: ['drink'] })], gold: 18, needRole: 'drink' },
  forest_basket: { rank: 2, gift: { berry: 2, mushroom: 1 }, goal: [c('portions', 2, { tag: ['mushroom', 'fruit'] })], gold: 20 },
  travelers_note: { rank: 1, specialBoost: 2, goal: [c('portions', 3, { special: true })], gold: 16 },
  lantern_evening: { rank: 1, tagBoost: 'warm', goal: [c('customers', 3, { after: 1080 })], gold: 20 },
  fishing_story: { rank: 3, profiles: ['fisher'], goal: [c('portions', 3, { tag: ['fish'] })], gold: 22 },
  coastal_market: { rank: 3, gift: { sardine: 1 }, goal: [c('portions', 3, { tag: ['coast'] })], gold: 20 },
  craft_fair: { rank: 1, goal: [{ any: [c('decor', 1, { anyPlaced: true }), c('customers', 6)] }], gold: 16 },
  cozy_table: { rank: 1, needAmbience: 35, goal: [c('customers', 4, { ambience: 35 })], gold: 20 },
};
for (const [id, e] of Object.entries(EVENTS)) { e.id = id; e.nameKey = 'event.' + id; e.descKey = 'event.' + id + '.d'; e.assetId = 'ui.event_' + id; }

export const FESTIVALS = {
  spring_table: { season: 'spring', day: 7, goal: [c('customers', 6), c('distinct', 2, { role: ['meal'] })], gold: 40 },
  flower_road: { season: 'spring', day: 14, goal: [c('customers', 8), c('portions', 2, { tag: ['fresh'] })], gold: 50 },
  cool_breeze: { season: 'summer', day: 7, goal: [c('customers', 8), { any: [c('portions', 3, { role: ['drink'] }), c('distinct', 2, { tag: ['fresh'] })] }], gold: 50 },
  traveler_fair: { season: 'summer', day: 14, goal: [c('customers', 10), c('distinct', 3, { role: ['meal'] })], gold: 60 },
  harvest_table: { season: 'autumn', day: 7, goal: [c('customers', 8), c('portions', 4, { tag: ['vegetable'] })], gold: 55 },
  long_table: { season: 'autumn', day: 14, goal: [c('customers', 12), c('distinct', 3, { role: ['meal'] })], gold: 70 },
  warm_hearth: { season: 'winter', day: 7, goal: [c('customers', 8), c('portions', 4, { tag: ['warm'] })], gold: 60 },
  lantern_night: { season: 'winter', day: 14, goal: [c('customers', 12), c('portions', 6, { tag: ['warm'] })], gold: 90 },
};
for (const [id, f] of Object.entries(FESTIVALS)) { f.id = id; f.nameKey = 'fest.' + id; f.descKey = 'fest.' + id + '.d'; f.assetId = 'ui.cup_' + id; }

export const QUESTS = {
  serve4: { rank: 1, goal: [c('customers', 4)], gold: 14 },
  serve8: { rank: 1, goal: [c('customers', 8)], gold: 24 },
  serve12: { rank: 2, goal: [c('customers', 12)], gold: 36 },
  soup6: { rank: 1, goal: [c('portions', 6, { tag: ['soup', 'stew'] })], gold: 20 },
  veggie6: { rank: 1, goal: [c('portions', 6, { tag: ['vegetable'] })], gold: 20 },
  hearty6: { rank: 1, goal: [c('portions', 6, { tag: ['hearty'] })], gold: 26 },
  variety4: { rank: 1, goal: [c('distinct', 4, { role: ['meal'] })], gold: 28 },
  early_orders: { rank: 1, goal: [c('orders', 3)], gold: 18 },
  home_cook: { rank: 1, goal: [c('batches', 4)], gold: 18 },
  wood16: { rank: 1, goal: [c('wood', 16)], gold: 16 },
  new_decor: { rank: 1, goal: [c('decor', 1)], gold: 16 },
  efficient: { rank: 1, goal: [c('quick', 5)], gold: 22 },
  locals: { rank: 1, goal: [c('regulars', 3)], gold: 25 },
  harvest6: { rank: 1, goal: [c('harvest', 6)], gold: 18 },
  oven3: { rank: 2, goal: [c('batches', 3, { station: 'oven' })], gold: 22, needStation: 'oven' },
  sweet4: { rank: 2, goal: [c('portions', 4, { role: ['dessert'] })], gold: 24, needRole: 'dessert' },
  drinks4: { rank: 2, goal: [c('portions', 4, { role: ['drink'] })], gold: 22, needStation: 'drinks' },
  cozy35: { rank: 2, goal: [c('customers', 5, { ambience: 35 })], gold: 26 },
  forest_meal: { rank: 2, goal: [c('portions', 3, { tag: ['mushroom', 'fruit'] })], gold: 24 },
  fish6: { rank: 3, goal: [c('portions', 6, { tag: ['fish'] })], gold: 32 },
  coastal3: { rank: 3, goal: [c('distinct', 3, { tag: ['coast'] })], gold: 32 },
  big_table: { rank: 3, goal: [c('customers', 8), c('tables', 2)], gold: 28, needTables: 2 },
  full_day: { rank: 4, goal: [c('dayCustomers', 16)], gold: 40 },
  warm_night: { rank: 4, goal: [c('portions', 6, { tag: ['warm'], after: 1080 })], gold: 34 },
};
for (const [id, q] of Object.entries(QUESTS)) { q.id = id; q.nameKey = 'quest.' + id; q.descKey = 'quest.' + id + '.d'; q.assetId = 'ui.quest_' + id; }

// ---- 5 ana bölüm ----
export const CHAPTERS = [
  { id: 'ch1', gold: 25, reqs: ['firstPay', 'firstOrder', 'secondDay'] },
  { id: 'ch2', gold: 50, reqs: ['rank1', 'exp1', 'sold4'] },
  { id: 'ch3', gold: 90, reqs: ['rank2', 'seats8', 'sold10'] },
  { id: 'ch4', gold: 140, reqs: ['rank3', 'seats12', 'coast50', 'coastOrWarm'] },
  { id: 'ch5', gold: 350, reqs: ['rank5', 'exp4', 'seats16', 'sold24', 'chains3'] },
];
for (const ch of CHAPTERS) { ch.nameKey = ch.id + '.n'; ch.descKey = ch.id + '.d'; ch.assetId = 'ui.badge_' + ch.id; }

// ---- 36 başarı ----
export const ACHIEVEMENTS = {};
const ach = (g, metric, list) => list.forEach((n, i) => {
  const id = g + (i + 1);
  const [m, v] = Array.isArray(n) ? n : [metric, n];
  ACHIEVEMENTS[id] = { id, group: g, metric: m, threshold: v, onceReward: 'badge', nameKey: 'ach.' + id, descKey: 'ach.' + id + '.d', assetId: 'ui.ach_' + id };
});
ach('C', 'paid', [1, 12, 70, 140, 260, 420]);
ach('K', 'cookedKinds', [1, 6, 12, 24, 36, 48]);
ach('M', '', [['decorKinds', 1], ['decorKinds', 6], ['seats', 8], ['seats', 12], ['seats', 16], ['seats', 24]]);
ach('F', '', [['watered', 1], ['harvested', 1], ['harvestKinds', 5], ['harvestKinds', 15], ['caught', 1], ['caughtKinds', 8]]);
ach('S', '', [['stories', 1], ['chains', 1], ['chains', 3], ['chains', 6], ['chains', 10], ['festivals', 8]]);
ach('E', '', [['orders', 1], ['orders', 5], ['shifts', 1], ['reports', 10], ['questKinds', 10], ['final', 1]]);

// ---- Hava ----
export const WEATHERS = ['sunny', 'cloudy', 'rain', 'fog', 'snow'];
export const WEATHER_WEIGHTS = { spring: [45, 25, 25, 5, 0], summer: [65, 20, 10, 5, 0], autumn: [35, 25, 30, 10, 0], winter: [30, 20, 5, 10, 35] };

// ---- Alanlar ----
export const MAP_IDS = ['inn', 'homestead', 'village', 'woodland', 'riverbank', 'harbor'];
export const MAP_RANK = { inn: 0, homestead: 0, village: 1, woodland: 2, riverbank: 3, harbor: 3 };
export const PORTAL_LINKS = [['inn', 'homestead'], ['homestead', 'village'], ['homestead', 'woodland'], ['village', 'riverbank'], ['village', 'harbor']];

export const START = { gold: 120, crate: { potato: 2, carrot: 2, onion: 3, tomato: 2, wood: 6 } };
export const RELIEF = { potato: 1, carrot: 1, onion: 1, wood: 1 };
export const SHOP_MARKUP = 1.15;
export const SHOP_DAILY = 10;
export const EXPECTED = {
  recipes: 48, crops: 15, fish: 8, baseItems: 37, seeds: 15, furniture: 36, functional: 12, decor: 24, profiles: 12, regulars: 10,
  stories: 30, quests: 24, events: 16, festivals: 8, achievements: 36, maps: 6, ranks: 6, chapters: 5, staff: 4,
};
