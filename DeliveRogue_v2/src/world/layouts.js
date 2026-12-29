// 40 hand-authored base layouts. Grid is 15x22 tiles of 24px; playable cells are x1..13, y2..20.
// Each entry: obstacles "prop x y" (footprint comes from PROPS), hazard sockets "kind x y w h [dir]", optional sockets (toggled per variant).
import { RESTAURANTS } from '../content/restaurants.js';
export const TILE = 24, COLS = 15, ROWS = 22, W = COLS * TILE, H = ROWS * TILE;
export const BOUNDS = { x0: TILE, y0: TILE * 2, x1: W - TILE, y1: H - TILE };
// Footprints (tiles). The art for every id lives in art/props.js. First nine per restaurant are solid, last three are wall decor.
export const PROPS = {
  r01: { booth: [2, 1], grill: [2, 1], fryer: [1, 1], soda_machine: [1, 1], freezer: [2, 1], bun_crate: [1, 1], counter: [3, 1], ketchup_barrel: [1, 1], round_table: [1, 1], d_neon: 0, d_menu: 0, d_lamp: 0 },
  r02: { cloth_table: [2, 1], brick_oven: [2, 2], flour_rack: [2, 1], dough_counter: [3, 1], wine_barrel: [1, 1], tomato_crate: [1, 1], cheese_wheel: [1, 1], oil_amphora: [1, 1], wood_stack: [1, 1], d_peel: 0, d_garlic: 0, d_lantern: 0 },
  r03: { cafe_booth: [2, 1], espresso_bar: [2, 1], bean_sack: [1, 1], roaster: [2, 2], pastry_case: [2, 1], cup_stack: [1, 1], ficus: [1, 1], grinder: [1, 1], bistro_table: [1, 1], d_chalk: 0, d_bulbs: 0, d_clock: 0 },
  r04: { sushi_counter: [3, 1], low_table: [2, 1], rice_cooker: [1, 1], prep_station: [2, 1], rice_bale: [1, 1], fish_tank: [2, 1], bamboo_pot: [1, 1], sake_barrel: [1, 1], stone_lantern: [1, 1], d_noren: 0, d_paperlamp: 0, d_wave: 0 },
  r05: { copper_table: [1, 1], doner_spit: [1, 1], coal_bin: [1, 1], mangal: [2, 1], tandoor: [1, 1], cushion_bench: [2, 1], spice_shelf: [2, 1], onion_crate: [1, 1], hearth: [2, 2], d_kilim: 0, d_mosaic: 0, d_plates: 0 },
  r06: { pastel_booth: [2, 1], cooler: [2, 1], scoop_display: [3, 1], cone_tower: [1, 1], freezer_crate: [1, 1], sundae_statue: [1, 1], topping_bar: [2, 1], ice_block: [1, 1], milk_can: [1, 1], d_conesign: 0, d_pennant: 0, d_vent: 0 },
  r07: { pastry_shelf: [2, 1], knead_table: [3, 1], flour_sacks: [1, 1], stone_oven: [2, 2], stand_mixer: [1, 1], bread_rack: [2, 1], egg_basket: [1, 1], cake_stand: [1, 1], roll_table: [2, 1], d_wheat: 0, d_woodsign: 0, d_loaves: 0 },
  r08: { fiesta_table: [2, 1], salsa_bar: [2, 1], corn_sack: [1, 1], cactus: [1, 1], taco_cart: [3, 1], chili_basket: [1, 1], comal: [1, 1], agua_barrel: [1, 1], clay_pot: [1, 1], d_papel: 0, d_sun: 0, d_string: 0 },
  r09: { lacquer_table: [1, 1], wok_stove: [2, 1], bamboo_stack: [1, 1], steamer_tower: [1, 1], soy_vat: [1, 1], folding_screen: [3, 1], guardian_statue: [1, 1], tea_cabinet: [2, 1], rice_barrel: [1, 1], d_redlamp: 0, d_scroll: 0, d_fan: 0 },
  r10: { robot_dock: [1, 1], steel_counter: [3, 1], assembly_unit: [2, 1], cold_storage: [2, 2], server_rack: [1, 1], food_cart: [1, 1], holo_table: [2, 1], barrier: [2, 1], coolant_drum: [1, 1], d_screen: 0, d_exhaust: 0, d_beacon: 0 },
};
const L = (solid, hazards, optional = '') => ({ solid, hazards, optional });
const RAW = {
  r01: [
    L('booth 2 5,booth 2 9,booth 2 13,booth 11 5,booth 11 9,booth 11 13,round_table 7 7,round_table 7 12', 'oil 6 9 3 2,grill 1 16 2 2', 'bun_crate 5 16,bun_crate 9 16,soda_machine 1 3'),
    L('grill 4 6,grill 9 6,grill 4 12,grill 9 12,counter 6 9,fryer 1 4,fryer 13 4', 'grill 6 6 3 1,grill 6 12 3 1,oil 2 16 3 2', 'ketchup_barrel 2 9,ketchup_barrel 12 9'),
    L('freezer 2 4,freezer 11 4,freezer 6 8,bun_crate 3 9,bun_crate 11 9,freezer 2 13,freezer 11 13,bun_crate 7 13', 'oil 4 10 2 2,oil 9 10 2 2', 'ketchup_barrel 5 5,ketchup_barrel 9 5,bun_crate 7 17'),
    L('grill 2 4,grill 11 4,fryer 2 17,fryer 12 17', 'grill 1 10 2 2,grill 12 10 2 2,oil 6 17 3 2', 'ketchup_barrel 1 7,ketchup_barrel 13 7')],
  r02: [
    L('cloth_table 2 5,cloth_table 6 5,cloth_table 11 5,cloth_table 4 10,cloth_table 9 10,cloth_table 2 15,cloth_table 11 15', 'flame 1 7 13 1,belt 6 12 3 2 r', 'wine_barrel 1 3,oil_amphora 13 12,oil_amphora 1 12'),
    L('brick_oven 2 4,brick_oven 11 4,dough_counter 6 8,brick_oven 2 13,brick_oven 11 13', 'flame 7 3 1 4,flame 4 10 7 1,belt 5 16 5 2 l', 'wood_stack 5 5,wood_stack 9 5'),
    L('flour_rack 3 5,flour_rack 10 5,flour_rack 3 9,flour_rack 10 9,flour_rack 3 13,flour_rack 10 13,cheese_wheel 7 11', 'belt 6 4 3 6 d,flame 1 15 13 1', 'tomato_crate 1 7,tomato_crate 13 7,wine_barrel 7 17'),
    L('wood_stack 2 4,wood_stack 12 4,wine_barrel 2 17,wine_barrel 12 17', 'flame 4 3 1 16,flame 10 3 1 16,belt 5 18 5 1 r', 'cheese_wheel 1 10,cheese_wheel 13 10')],
  r03: [
    L('cafe_booth 1 5,cafe_booth 5 7,cafe_booth 9 5,cafe_booth 3 11,cafe_booth 8 13,cafe_booth 11 10,ficus 1 15', 'steam 7 10 2 2,boost 1 17 13 1 r', 'bistro_table 13 15,cup_stack 5 15'),
    L('espresso_bar 3 6,espresso_bar 6 6,espresso_bar 9 6,espresso_bar 2 12,espresso_bar 11 12,grinder 7 12', 'steam 5 9 2 2,steam 8 9 2 2,boost 1 4 1 14 u', 'pastry_case 6 15,ficus 13 3'),
    L('bean_sack 3 4,bean_sack 4 4,bean_sack 10 7,bean_sack 11 7,bean_sack 3 10,bean_sack 4 10,bean_sack 10 13,bean_sack 11 13,cup_stack 7 9', 'boost 6 3 1 15 u,steam 8 5 2 2,steam 4 14 2 2', 'grinder 1 7,grinder 13 10'),
    L('roaster 1 4,roaster 12 4,grinder 2 17,grinder 12 17', 'steam 2 9 2 2,steam 11 9 2 2,steam 6 15 3 2', 'bean_sack 1 13,bean_sack 13 13')],
  r04: [
    L('sushi_counter 6 5,low_table 2 8,low_table 11 8,low_table 2 12,low_table 11 12,sake_barrel 5 15,sake_barrel 9 15', 'belt 4 7 7 1 r,belt 4 13 7 1 l,wet 6 9 3 3', 'stone_lantern 1 4,stone_lantern 13 4'),
    L('prep_station 2 5,prep_station 11 5,prep_station 4 9,prep_station 9 9,rice_cooker 7 7,prep_station 2 14,prep_station 11 14', 'wet 6 11 3 3,belt 1 11 5 1 r,belt 9 11 5 1 l', 'fish_tank 6 4,bamboo_pot 7 16'),
    L('rice_bale 3 5,rice_bale 5 6,rice_bale 9 6,rice_bale 11 5,rice_bale 3 12,rice_bale 5 11,rice_bale 9 11,rice_bale 11 12,fish_tank 6 14', 'belt 7 3 1 10 d,wet 1 8 3 2,wet 11 8 3 2', 'sake_barrel 1 15,sake_barrel 13 15'),
    L('stone_lantern 2 4,stone_lantern 12 4,bamboo_pot 1 18,bamboo_pot 13 18', 'belt 1 8 13 1 r,belt 1 15 13 1 l,wet 6 17 3 2', 'sake_barrel 1 11,sake_barrel 13 11')],
  r05: [
    L('cushion_bench 1 6,copper_table 4 6,cushion_bench 12 6,copper_table 10 6,cushion_bench 1 12,copper_table 4 12,cushion_bench 12 12,copper_table 10 12,copper_table 7 9', 'ember 6 5 3 2,ember 6 13 3 2', 'onion_crate 7 16,spice_shelf 6 3'),
    L('mangal 2 5,mangal 11 5,doner_spit 5 8,doner_spit 9 8,mangal 2 12,mangal 11 12,tandoor 7 14', 'skewer 7 10 1 1,ember 5 16 5 1', 'spice_shelf 6 5'),
    L('coal_bin 2 5,coal_bin 3 5,coal_bin 11 5,coal_bin 12 5,coal_bin 6 8,coal_bin 8 8,coal_bin 2 11,coal_bin 12 11,coal_bin 6 14,coal_bin 8 14', 'ember 4 7 2 2,ember 9 11 2 2,skewer 7 11 1 1', 'onion_crate 4 14,onion_crate 10 14'),
    L('tandoor 2 4,tandoor 12 4,coal_bin 1 17,coal_bin 13 17', 'ember 2 8 2 2,ember 11 8 2 2,ember 2 14 2 2,ember 11 14 2 2', 'doner_spit 1 11,doner_spit 13 11')],
  r06: [
    L('pastel_booth 2 5,pastel_booth 11 5,pastel_booth 6 8,pastel_booth 2 11,pastel_booth 11 11,pastel_booth 6 14', 'ice 4 9 7 4,freeze 1 15 3 3', 'sundae_statue 7 4,cone_tower 1 8,cone_tower 13 8'),
    L('cooler 3 5,cooler 6 5,cooler 9 5,topping_bar 1 10,topping_bar 12 10,cooler 4 14,cooler 8 14', 'ice 4 7 7 5,freeze 6 9 3 2', 'milk_can 1 5,milk_can 13 5'),
    L('freezer_crate 3 4,freezer_crate 4 4,freezer_crate 10 4,freezer_crate 11 4,freezer_crate 6 7,freezer_crate 8 7,freezer_crate 3 11,freezer_crate 11 11,freezer_crate 6 14,freezer_crate 8 14', 'freeze 1 7 3 3,freeze 11 7 3 3,ice 5 9 5 4', 'ice_block 1 14,ice_block 13 14'),
    L('ice_block 2 4,ice_block 12 4,cone_tower 1 18,cone_tower 13 18', 'ice 3 8 9 6,freeze 1 15 3 2,freeze 11 15 3 2', 'milk_can 1 11,milk_can 13 11')],
  r07: [
    L('pastry_shelf 2 4,pastry_shelf 11 4,cake_stand 4 8,cake_stand 10 8,roll_table 6 6,pastry_shelf 2 12,pastry_shelf 11 12,cake_stand 7 11', 'powder 5 9 5 1,dough 3 15 3 2,dough 9 15 3 2', 'egg_basket 7 16'),
    L('knead_table 2 6,knead_table 10 6,stand_mixer 7 8,knead_table 2 13,knead_table 10 13,stand_mixer 7 15', 'dough 6 4 3 2,dough 6 11 3 2,powder 1 9 4 2', 'egg_basket 1 4,egg_basket 13 4'),
    L('flour_sacks 3 5,flour_sacks 7 5,flour_sacks 11 5,flour_sacks 5 9,flour_sacks 9 9,flour_sacks 3 13,flour_sacks 7 13,flour_sacks 11 13,bread_rack 6 10', 'powder 6 7 3 2,powder 2 10 3 2,powder 10 10 3 2', 'egg_basket 1 8,egg_basket 13 8'),
    L('stone_oven 1 4,stone_oven 12 4,flour_sacks 2 17,flour_sacks 12 17', 'dough 2 9 2 3,dough 11 9 2 3,powder 5 16 5 2', 'stand_mixer 1 13,stand_mixer 13 13')],
  r08: [
    L('fiesta_table 2 6,fiesta_table 6 4,fiesta_table 11 6,fiesta_table 4 10,fiesta_table 9 10,fiesta_table 2 14,fiesta_table 11 14', 'salsa 6 7 3 2,whirl 7 13 1 1', 'cactus 1 3,cactus 13 3,clay_pot 7 17'),
    L('salsa_bar 2 5,salsa_bar 11 5,comal 5 8,comal 9 8,taco_cart 6 11,salsa_bar 2 14,salsa_bar 11 14', 'salsa 1 8 3 2,salsa 11 8 3 2,salsa 6 14 3 1', 'chili_basket 7 5'),
    L('corn_sack 3 5,corn_sack 4 6,corn_sack 11 5,corn_sack 10 6,corn_sack 7 9,corn_sack 3 12,corn_sack 4 11,corn_sack 11 12,corn_sack 10 11,agua_barrel 7 15', 'whirl 7 6 1 1,salsa 6 11 3 2', 'chili_basket 1 9,chili_basket 13 9'),
    L('cactus 2 4,cactus 12 4,clay_pot 1 18,clay_pot 13 18', 'whirl 4 12 1 1,whirl 10 12 1 1,salsa 6 17 3 2', 'agua_barrel 1 9,agua_barrel 13 9')],
  r09: [
    L('lacquer_table 3 6,lacquer_table 7 6,lacquer_table 11 6,folding_screen 2 10,folding_screen 10 10,lacquer_table 3 14,lacquer_table 7 14,lacquer_table 11 14', 'heat 5 8 5 2,steam 7 11 2 2', 'guardian_statue 1 3,guardian_statue 13 3'),
    L('wok_stove 2 5,wok_stove 6 5,wok_stove 11 5,wok_stove 2 11,wok_stove 6 11,wok_stove 11 11,soy_vat 5 15,soy_vat 9 15', 'steam 4 7 2 2,steam 9 7 2 2,heat 4 13 7 1', 'steamer_tower 1 8,steamer_tower 13 8'),
    L('bamboo_stack 3 4,bamboo_stack 3 5,bamboo_stack 11 4,bamboo_stack 11 5,bamboo_stack 7 8,bamboo_stack 3 11,bamboo_stack 3 12,bamboo_stack 11 11,bamboo_stack 11 12,tea_cabinet 6 14', 'heat 5 5 5 2,steam 1 8 2 2,steam 12 8 2 2', 'rice_barrel 7 11'),
    L('guardian_statue 2 4,guardian_statue 12 4,steamer_tower 1 17,steamer_tower 13 17', 'steam 2 8 2 2,steam 11 8 2 2,heat 3 14 9 2', 'soy_vat 1 12,soy_vat 13 12')],
  r10: [
    L('holo_table 2 5,holo_table 11 5,barrier 4 9,barrier 9 9,food_cart 7 6,holo_table 2 13,holo_table 11 13', 'laser 1 7 13 1,belt 6 11 3 4 u', 'robot_dock 1 3,robot_dock 13 3,food_cart 7 17'),
    L('steel_counter 2 6,steel_counter 10 6,assembly_unit 6 9,steel_counter 2 13,steel_counter 10 13', 'belt 1 9 5 1 r,belt 9 9 5 1 l,laser 7 11 1 7,grill 6 4 3 1', 'coolant_drum 1 4,coolant_drum 13 4'),
    L('cold_storage 2 4,cold_storage 11 4,cold_storage 6 9,cold_storage 2 14,cold_storage 11 14', 'freeze 5 5 5 2,laser 1 12 13 1,ice 5 14 5 2', 'server_rack 1 9,server_rack 13 9'),
    L('server_rack 2 3,server_rack 12 3,robot_dock 1 18,robot_dock 13 18', 'laser 1 9 13 1,steam 2 14 2 2,steam 11 14 2 2,belt 5 18 5 1 r', 'coolant_drum 1 12,coolant_drum 13 12')],
};
const parse = s => s ? s.split(',').map(t => { const p = t.trim().split(' '); return p; }) : [];
export const LAYOUTS = [];
for (const r of RESTAURANTS) RAW[r.id].forEach((l, i) => LAYOUTS.push({
  id: r.id + '_' + ['salon', 'kitchen', 'storage', 'boss'][i], restaurant: r.id, kind: i,
  solid: parse(l.solid).map(([p, x, y]) => ({ prop: p, x: +x, y: +y })),
  optional: parse(l.optional).map(([p, x, y]) => ({ prop: p, x: +x, y: +y })),
  hazards: parse(l.hazards).map(([k, x, y, w, h, dir]) => ({ kind: k, x: +x, y: +y, w: +w, h: +h, dir })),
}));
export const layoutFor = (rid, kind) => LAYOUTS.find(l => l.restaurant === rid && l.kind === kind);
