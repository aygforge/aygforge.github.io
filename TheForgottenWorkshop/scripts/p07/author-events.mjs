// Phase 07: Assembly Floor events (EV-AF01..08), cache table and their EN/TR texts.
// Rules: exactly-once per room, atomic material cost (option disabled with a reason if unaffordable),
// nonlethal HP cost (never below 1), deterministic per (seed, room), no new currency.
import fs from 'node:fs';
import { mergeLoc } from './author-loc.mjs';

const M = (material, qty) => ({ material, qty });
const events = [
  { id: 'ev_af_stalled_conveyor', code: 'EV-AF01', art: 'event_af_conveyor', sfx: 'press_thump', weight: 1, options: [
    { id: 'clear', effects: { hpLoss: 5, materials: [M('cloth', 2), M('metal', 1)] } },
    { id: 'strip', effects: { materials: [M('mechanism', 2), M('cloth', 1)], curse: 'cu_bent_key' } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_parts_exchange', code: 'EV-AF02', art: 'event_af_exchange', sfx: 'mech_repair', weight: 1, options: [
    { id: 'springs_for_cloth', effects: { cost: [M('mechanism', 2)], materials: [M('cloth', 3)] } },
    { id: 'springs_for_plate', effects: { cost: [M('mechanism', 2)], materials: [M('metal', 2), M('stuffing', 1)] } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_inspection_bench', code: 'EV-AF03', art: 'event_af_inspection', sfx: 'workshop_tools', weight: 1, options: [
    { id: 'inspect', effects: { cost: [M('mechanism', 2)], upgradeCard: true } },
    { id: 'tools', effects: { materials: [M('wood', 1), M('metal', 1)] } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_blueprint_cabinet', code: 'EV-AF04', art: 'event_af_cabinet', sfx: 'blueprint_found', weight: 1, options: [
    { id: 'pick_lock', effects: { hpLoss: 6, blueprint: 'eventFind' } },
    { id: 'brass', effects: { materials: [M('ornament', 1), M('cloth', 1)] } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_steam_vent', code: 'EV-AF05', art: 'event_af_steam', sfx: 'steam_hiss', weight: 1, options: [
    { id: 'warm', effects: { healPct: 0.15, healMin: 4 } },
    { id: 'bleed', effects: { hpLoss: 4, materials: [M('mechanism', 1), M('ornament', 1)] } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_mannequin_line', code: 'EV-AF06', art: 'event_af_mannequins', sfx: 'event_sewing_kit', weight: 1, options: [
    { id: 'salvage', effects: { materials: [M('cloth', 3), M('stuffing', 2)], curse: 'cu_moth_eaten' } },
    { id: 'study', effects: { card: true } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_foreman_ledger', code: 'EV-AF07', art: 'event_af_ledger', sfx: 'event_pattern', weight: 1, options: [
    { id: 'copy_schedule', effects: { cost: [M('ornament', 1)], blueprint: 'eventFind' } },
    { id: 'skim', effects: { materials: [M('cloth', 1), M('wood', 1)] } },
    { id: 'leave', effects: {} } ] },
  { id: 'ev_af_broken_arm', code: 'EV-AF08', art: 'event_af_arm', sfx: 'mech_jam', weight: 1, options: [
    { id: 'repair', effects: { cost: [M('wood', 2)], materials: [M('metal', 2), M('ornament', 1)] } },
    { id: 'wrench', effects: { hpLoss: 7, materials: [M('metal', 2), M('cloth', 2)] } },
    { id: 'leave', effects: {} } ] },
];
const doc = {
  biome: 'assembly_floor',
  safeRoom: { healPct: 0.2, min: 1, uses: 1, note: 'Same Safe Room rule as Storage Halls (floor(MaxHP x 0.20), min 1, one use, not consumed at full HP).' },
  events,
};
fs.writeFileSync(new URL('../../data/events/assembly_floor.json', import.meta.url), JSON.stringify(doc, null, 1) + '\n');

const cache = {
  id: 'assembly_floor_cache', biome: 'assembly_floor', picks: 2,
  entries: [M('cloth', 2), M('stuffing', 2), M('wood', 2), M('metal', 2), M('mechanism', 1), M('ornament', 1)].map((e, i) => ({ ...e, weight: [4, 2, 2, 3, 1, 2][i] })),
  note: 'Phase 07: weights total 14 like Storage Halls; Cloth weighted up and Mechanism kept at 1 (the 06.1 economy had Cloth scarce and Mechanism in surplus).',
};
fs.writeFileSync(new URL('../../data/loot/assembly_floor_cache.json', import.meta.url), JSON.stringify(cache, null, 1) + '\n');

const L = {
  'event.cost.materials': ['Pay: {list}', 'Öde: {list}'],
  'event.gain.blueprint': ['A Blueprint you do not know yet', 'Henüz bilmediğin bir Plan'],
  'event.gain.upgrade': ['Upgrade: {card}', 'Geliştir: {card}'],
  'event.disabled.need_materials': ['Not enough materials ({list})', 'Yeterli malzeme yok ({list})'],
  'event.disabled.no_blueprint': ['You already know every Blueprint this could hold', 'Burada çıkabilecek tüm Planları zaten biliyorsun'],
  'event.disabled.no_upgradable_card': ['No card in your deck can be upgraded', 'Destende geliştirilebilir kart yok'],
  'event.ev_af_stalled_conveyor.title': ['Stalled Conveyor', 'Durmuş Konveyör'],
  'event.ev_af_stalled_conveyor.text': ['A conveyor has jammed mid-shift. Bolts of cloth and half-built limbs are wedged under the rollers.', 'Bir konveyör vardiya ortasında sıkışmış. Kumaş topları ve yarım uzuvlar silindirlerin altına kıstırılmış.'],
  'event.ev_af_stalled_conveyor.clear': ['Free the rollers by hand', 'Silindirleri elle kurtar'],
  'event.ev_af_stalled_conveyor.strip': ['Strip the drive gears', 'Tahrik dişlilerini sök'],
  'event.ev_af_stalled_conveyor.leave': ['Leave it', 'Bırak'],
  'event.ev_af_parts_exchange.title': ['Parts Exchange Rack', 'Parça Takas Rafı'],
  'event.ev_af_parts_exchange.text': ['A rack labelled in a careful hand: "Take one, leave one." Spring slots gape empty.', 'Özenli bir el yazısıyla etiketlenmiş bir raf: "Birini al, birini bırak." Yay yuvaları boş duruyor.'],
  'event.ev_af_parts_exchange.springs_for_cloth': ['Leave springs, take cloth', 'Yay bırak, kumaş al'],
  'event.ev_af_parts_exchange.springs_for_plate': ['Leave springs, take plate', 'Yay bırak, levha al'],
  'event.ev_af_parts_exchange.leave': ['Walk on', 'Yoluna devam et'],
  'event.ev_af_inspection_bench.title': ['Inspection Bench', 'Kalite Kontrol Tezgâhı'],
  'event.ev_af_inspection_bench.text': ['A magnifier on a brass arm still hums over an empty tray. It wants something to inspect.', 'Pirinç bir kola takılı büyüteç boş bir tepsinin üstünde hâlâ vızıldıyor. İncelenecek bir şey bekliyor.'],
  'event.ev_af_inspection_bench.inspect': ['Feed it springs and a card', 'Ona yay ve bir kart ver'],
  'event.ev_af_inspection_bench.tools': ['Take the loose tools', 'Gevşek aletleri al'],
  'event.ev_af_inspection_bench.leave': ['Leave', 'Ayrıl'],
  'event.ev_af_blueprint_cabinet.title': ['Locked Plan Cabinet', 'Kilitli Plan Dolabı'],
  'event.ev_af_blueprint_cabinet.text': ['Rolled schematics peek through a riveted cabinet. The lock is a little press with sharp teeth.', 'Perçinli bir dolaptan rulo planlar görünüyor. Kilit, keskin dişli küçük bir pres.'],
  'event.ev_af_blueprint_cabinet.pick_lock': ['Work the press lock', 'Pres kilidi zorla'],
  'event.ev_af_blueprint_cabinet.brass': ['Pry off the brass fittings', 'Pirinç bağlantıları sök'],
  'event.ev_af_blueprint_cabinet.leave': ['Leave it shut', 'Kapalı bırak'],
  'event.ev_af_steam_vent.title': ['Warm Steam Vent', 'Ilık Buhar Vanası'],
  'event.ev_af_steam_vent.text': ['A valve sighs warm steam into the cold hall. The gauge needle trembles near the red.', 'Bir vana soğuk salona ılık buhar üflüyor. Gösterge iğnesi kırmızıya yakın titriyor.'],
  'event.ev_af_steam_vent.warm': ['Rest in the warmth', 'Sıcakta dinlen'],
  'event.ev_af_steam_vent.bleed': ['Bleed the valve for parts', 'Parça için vanayı boşalt'],
  'event.ev_af_steam_vent.leave': ['Move on', 'Devam et'],
  'event.ev_af_mannequin_line.title': ['Mannequin Line', 'Manken Hattı'],
  'event.ev_af_mannequin_line.text': ['Faceless mannequins hang from a still line, half dressed. One sleeve is pinned with a perfect seam.', 'Yüzsüz mankenler duran bir hatta yarı giyinik asılı. Bir kolda kusursuz bir dikiş iğnelenmiş.'],
  'event.ev_af_mannequin_line.salvage': ['Strip the fabric', 'Kumaşları sök'],
  'event.ev_af_mannequin_line.study': ['Study the seam', 'Dikişi incele'],
  'event.ev_af_mannequin_line.leave': ['Leave them hanging', 'Asılı bırak'],
  'event.ev_af_foreman_ledger.title': ["Foreman's Ledger", 'Ustabaşı Defteri'],
  'event.ev_af_foreman_ledger.text': ['A thick ledger lies open on a lectern: quotas, schedules and, in the margins, little drawings of machines.', 'Bir kürsüde kalın bir defter açık duruyor: kotalar, programlar ve kenarlarda küçük makine çizimleri.'],
  'event.ev_af_foreman_ledger.copy_schedule': ['Trade a brass seal for a page', 'Bir pirinç mühre karşılık sayfa al'],
  'event.ev_af_foreman_ledger.skim': ['Take the bookmarks and binding', 'Ayraçları ve cildi al'],
  'event.ev_af_foreman_ledger.leave': ['Close the ledger', 'Defteri kapat'],
  'event.ev_af_broken_arm.title': ['Broken Assembly Arm', 'Kırık Montaj Kolu'],
  'event.ev_af_broken_arm.text': ['An assembly arm hangs from its rail, twitching. Its joint is cracked but the plating is good.', 'Bir montaj kolu rayından sarkıyor, seğiriyor. Eklemi çatlak ama kaplaması sağlam.'],
  'event.ev_af_broken_arm.repair': ['Splint the joint with wood', 'Eklemi tahtayla sabitle'],
  'event.ev_af_broken_arm.wrench': ['Wrench the plating off', 'Kaplamayı zorla sök'],
  'event.ev_af_broken_arm.leave': ['Leave it twitching', 'Seğirirken bırak'],
};
mergeLoc(L);
console.log(`${events.length} events, cache table, ${Object.keys(L).length} loc keys`);
