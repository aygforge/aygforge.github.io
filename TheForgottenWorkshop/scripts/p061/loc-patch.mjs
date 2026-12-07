// Phase 06.1 localization patch (idempotent): adds the Smart Salvage / mechanism / Belt / branch /
// category keys in EN + TR and removes the legacy part / quality / Satchel / module / repair keys.
// Run: node scripts/p061/loc-patch.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const F = (n) => path.join(root, 'data/loc', n);
const read = (n) => JSON.parse(fs.readFileSync(F(n), 'utf8'));
const write = (n, d) => fs.writeFileSync(F(n), JSON.stringify(d, null, n.startsWith('workshop') ? 1 : 2) + '\n');

// ------------------------------------------------------------------ core (en.json / tr.json)
const CORE = {
  'fx.disrupt': ['Disrupt a mechanism (1 enemy action).', 'Bir mekanizmayı boz (1 düşman hamlesi).'],
  'fx.disrupt_n': ['Disrupt a mechanism ({n} enemy actions).', 'Bir mekanizmayı boz ({n} düşman hamlesi).'],
  'fx.disrupt_on_hit': ['If it lost HP: {text}', 'Can kaybettiyse: {text}'],
  'fx.salvage': ['Salvage {n}.', 'Kurtar {n}.'],
  'fx.salvage_one': ['Salvage 1.', 'Kurtar 1.'],
  'fx.salvage_from': ['Salvage {n} per {src}.', 'Her {src} için Kurtar {n}.'],
  'fx.salvage_from_add': ['Salvage {add}, +{n} per {src}.', 'Kurtar {add}, her {src} için +{n}.'],
  'fx.restore_mechanism': ['Restores one of its mechanisms.', 'Mekanizmalarından birini onarır.'],
  'fx.mark_enemy': ['Carve {n} Mark on the enemy.', 'Düşmana {n} Oyma İşareti koy.'],
  'fx.cond.impaired': ['If the enemy has a disrupted or disabled mechanism', 'Düşmanın bozuk ya da devre dışı bir mekanizması varsa'],
  'fx.cond.marked': ['If the enemy is Marked', 'Düşman İşaretliyse'],
  'fx.cond.unmarked': ['If the enemy is not Marked', 'Düşman İşaretli değilse'],
  'kw.salvage': ['Salvage: earns bonus loot from this enemy at victory (capped per enemy).', 'Kurtar: zaferde bu düşmandan ek ganimet kazandırır (düşman başına sınırlı).'],
  'kw.disrupt': ['Disrupt: weakens one enemy mechanism for a while; disrupting it again disables it.', 'Boz: düşmanın bir mekanizmasını bir süre zayıflatır; tekrar bozmak onu devre dışı bırakır.'],
  'mechstate.active': ['Active', 'Etkin'],
  'mechstate.disrupted': ['Disrupted', 'Bozuk'],
  'mechstate.disabled': ['Disabled', 'Devre dışı'],
  'mechstate.guarded': ['Guarded', 'Korumalı'],
  'mechfamily.guard': ['Guard', 'Savunma'],
  'mechfamily.weapon': ['Weapon', 'Silah'],
  'mechfamily.spring': ['Spring', 'Yay'],
  'mechfamily.stitch': ['Stitching', 'Dikiş'],
  'mechfamily.command': ['Command', 'Komuta'],
  'mechfamily.core': ['Core', 'Çekirdek'],
  'preview.no_mechanism': ['No mechanism left to disrupt', 'Bozulacak mekanizma kalmadı'],
  'preview.blocked_no_hit': ['Blocked: no HP loss, no disruption', 'Engellendi: can kaybı yok, bozulma yok'],
  'preview.salvage': ['Salvage +{n} ({total}/{cap})', 'Kurtarma +{n} ({total}/{cap})'],
  'preview.salvage_full': ['Salvage full ({cap}/{cap})', 'Kurtarma dolu ({cap}/{cap})'],
  'preview.mech_to': ['{mech}: {state}', '{mech}: {state}'],
  'preview.lethal': ['Lethal', 'Öldürücü'],
  'preview.block_absorb': ['Block absorbs {n}', 'Blok {n} emer'],
  'preview.hp_loss': ['−{n} HP', '−{n} Can'],
  'preview.marks': ['Mark +{n}', 'İşaret +{n}'],
  'preview.consequence.disabled': ['{move} can no longer be used', '{move} artık kullanılamaz'],
  'preview.consequence.damage': ['{move}: {from} → {to} damage', '{move}: {from} → {to} hasar'],
  'preview.consequence.hits': ['{move}: {from} → {to} hits', '{move}: {from} → {to} vuruş'],
  'preview.consequence.block': ['{move}: {from} → {to} Block', '{move}: {from} → {to} Blok'],
  'preview.consequence.loseStatus': ['Loses {status}', '{status} kaybeder'],
  'preview.consequence.vulnerable': ['Takes ×{value} damage', '×{value} hasar alır'],
  'preview.consequence.interrupt': ['Interrupts its prepared move', 'Hazırladığı hamle kesilir'],
  'salvage.label': ['Salvage', 'Kurtarma'],
  'salvage.points': ['Salvage {n}/{cap}', 'Kurtarma {n}/{cap}'],
  'salvage.none': ['No salvage on this enemy', 'Bu düşmandan kurtarma yok'],
  'reward.base_materials': ['Materials', 'Materyaller'],
  'reward.salvage_bonus': ['Smart Salvage bonus', 'Akıllı Kurtarma bonusu'],
  'reward.blueprint_found': ['Blueprint found: {name}', 'Şema bulundu: {name}'],
  'reward.blueprint_known': ['Known blueprint → {items}', 'Bilinen şema → {items}'],
  'reward.boss_heal': ['Recovered {n} HP (30% of missing)', '{n} Can toparlandı (eksiğin %30’u)'],
  'reward.elite_bonus': ['Elite bonus', 'Seçkin bonusu'],
  'reward.boss_bonus': ['Boss bonus', 'Boss bonusu'],
  'belt.title': ['Mechanism Belt', 'Mekanizma Kemeri'],
  'belt.empty': ['Empty', 'Boş'],
  'belt.cost': ['{n} Energy', '{n} Enerji'],
  'belt.pick_enemy': ['Drag onto an enemy', 'Bir düşmana sürükle'],
  'belt.no_energy': ['Not enough Energy', 'Enerji yetersiz'],
  'cat.main_tool': ['Main Tool', 'Ana Alet'],
  'cat.protection': ['Protection', 'Koruma'],
  'cat.mechanism': ['Mechanism', 'Mekanizma'],
  'mats.title': ['Materials', 'Materyaller'],
  'mats.none': ['No materials yet', 'Henüz materyal yok'],
  'compat.schema7.title': ['Save updated', 'Kayıt güncellendi'],
  'compat.schema7.text': ['Your expedition was converted to the simplified rules: materials were merged into six piles at full value, equipment was sorted into Main Tool / Protection / Mechanism and old modules became upgrade branches or were refunded.', 'Seferin sadeleştirilmiş kurallara dönüştürüldü: materyaller tam değerle altı yığında birleştirildi, ekipman Ana Alet / Koruma / Mekanizma olarak ayrıldı, eski modüller yükseltme dalına dönüştü ya da iade edildi.'],
  'compat.schema7.combat': ['The fight in progress continues; enemy parts are now mechanisms.', 'Süren savaş devam ediyor; düşman parçaları artık mekanizma.'],
  'compat.schema7.refunds': ['{n} item(s) did not fit and were recycled for materials.', '{n} eşya sığmadı ve materyale dönüştürüldü.'],
  'boss.transition.title': ['The Keeper falls', 'Bekçi düştü'],
  'boss.transition.text': ['The Storage Halls are quiet. Assembly Floor is not open yet in this build — your progress is saved.', 'Depo Salonları sessiz. Montaj Katı bu sürümde henüz açık değil — ilerlemen kaydedildi.'],
  'boss.transition.workshop': ['Prepare at the Workshop', 'Atölyede hazırlan'],
  'boss.transition.continue': ['Continue', 'Devam'],
  'tut2.title': ['How to fight', 'Nasıl dövüşülür'],
  'tut2.drag': ['Drag a card onto an enemy (or tap the card, then the enemy).', 'Bir kartı düşmanın üstüne sürükle (ya da karta, sonra düşmana dokun).'],
  'tut2.damage': ['Attacks deal damage. Block absorbs it first.', 'Saldırılar hasar verir. Önce Blok emer.'],
  'tut2.disrupt': ['Disrupt weakens one enemy mechanism — the preview shows what changes.', 'Boz, düşmanın bir mekanizmasını zayıflatır — önizleme neyin değiştiğini gösterir.'],
  'tut2.salvage': ['Salvage adds bonus loot from that enemy when you win.', 'Kurtar, kazandığında o düşmandan ek ganimet ekler.'],
  'tut2.workshop': ['Workshop: Craft, Upgrade or Recycle. One item per equipment category, three Belt slots.', 'Atölye: Üret, Yükselt ya da Geri Dönüştür. Her ekipman kategorisinde bir eşya, üç Kemer yuvası.'],
  'tut2.skip': ['Skip', 'Geç'],
  'tut2.next': ['Next', 'İleri'],
  'tut2.done': ['Got it', 'Anladım'],
  'settings.replay_tutorial': ['Replay tutorial', 'Eğitimi tekrar oynat'],
};

const MECH = {
  rabbit_stuffing: [['Stuffing Seam', 'Dolgu Dikişi'], ['Disrupted: Fluff Up gives less Block. Disabled: no Fluff Up; Hop Flurry hits once less.', 'Bozuk: Kabar daha az Blok verir. Devre dışı: Kabar yok; Zıplama Yağmuru bir kez eksik vurur.']],
  sentry_shield: [['Plank Shield', 'Tahta Kalkan'], ['Disrupted: Brace gives less Block. Disabled: no Brace and its Splinters fall off.', 'Bozuk: Siper daha az Blok verir. Devre dışı: Siper yok ve Kıymıkları düşer.']],
  mouse_windup: [['Wind-Up Key', 'Kurma Anahtarı'], ['Disrupted: fewer Scurry hits, weaker Gnaw. Disabled: no Squeak and every attack is weaker.', 'Bozuk: Koşuşturma daha az vurur, Kemirme zayıflar. Devre dışı: Ciyaklama yok, tüm saldırılar zayıflar.']],
  doll_stitcher: [['Thread Spool', 'İplik Makarası'], ['Disrupted: weaker stitching and self-mending. Disabled: no Stitch Shut and no Mend Self.', 'Bozuk: dikiş ve kendini onarma zayıflar. Devre dışı: Dikip Kapat ve Kendini Onar yok.']],
  cat_segments: [['Segment Ring', 'Halka Zinciri'], ['Disrupted: Segment Roll hits once less, Curl Up weaker. Disabled: no Curl Up and it takes ×1.25 damage.', 'Bozuk: Halka Yuvarlanması bir kez eksik vurur, Kıvrılma zayıflar. Devre dışı: Kıvrılma yok ve ×1,25 hasar alır.']],
  duck_key: [['Winding Key', 'Kurma Anahtarı'], ['Disrupted: interrupts a wound Release and weakens it. Disabled: it can no longer wind up or release.', 'Bozuk: kurulmuş Salıverme kesilir ve zayıflar. Devre dışı: artık kurulamaz, salıveremez.']],
  bear_heart: [['Stitched Heart', 'Dikişli Kalp'], ['Disrupted: cannot Restuff. Disabled: no Restuff, weaker Bear Hug and Soft Guard.', 'Bozuk: Yeniden Doldurma yapamaz. Devre dışı: Doldurma yok, Ayı Kucağı ve Yumuşak Siper zayıflar.']],
  mimic_spring: [['Spring Tongue', 'Yaylı Dil'], ['Disrupted: interrupts an open lid, weaker Spring Bite. Disabled: no Spring Bite and weaker Snap Shut.', 'Bozuk: açık kapak kesilir, Yaylı Isırık zayıflar. Devre dışı: Yaylı Isırık yok, Çat Kapan zayıflar.']],
  captain_command: [['Command Drum', 'Komuta Davulu'], ['Disrupted: Command is weaker. Disabled: it can no longer give commands.', 'Bozuk: Komuta zayıflar. Devre dışı: artık komut veremez.']],
  captain_gear: [['Tin Sword', 'Teneke Kılıç'], ['Disrupted: weaker Saber Slash and Parade Guard. Disabled: no Saber Slash; Parade Guard loses its Taut.', 'Bozuk: Kılıç Darbesi ve Tören Siperi zayıflar. Devre dışı: Kılıç Darbesi yok; Tören Siperi Gergin vermez.']],
  keeper_claw: [['Sorting Claw', 'Ayıklama Kıskacı'], ['Disrupted: Sorting Claw is weaker. Disabled (phase 2+): no Sorting Claw.', 'Bozuk: Ayıklama Kıskacı zayıflar. Devre dışı (2. evre+): Ayıklama Kıskacı yok.']],
  keeper_drawer: [['Collection Drawer', 'Koleksiyon Çekmecesi'], ['Disrupted: collects less. Disabled (phase 2+): no collecting and a smaller collection.', 'Bozuk: daha az toplar. Devre dışı (2. evre+): toplama yok, koleksiyon küçülür.']],
  keeper_bell: [['Bell Collar', 'Çanlı Tasma'], ['Disrupted: summoning is delayed. Disabled (phase 2+): no more summons.', 'Bozuk: çağırma gecikir. Devre dışı (2. evre+): artık çağırma yok.']],
  keeper_core: [['Making Core', 'Yapım Çekirdeği'], ['Disrupted: Perfect Order hits for 16. Disabled (phase 2+): Perfect Order is cancelled.', 'Bozuk: Kusursuz Düzen 16 vurur. Devre dışı (2. evre+): Kusursuz Düzen iptal olur.']],
};
for (const [id, [n, d]] of Object.entries(MECH)) { CORE[`mech.${id}.name`] = n; CORE[`mech.${id}.desc`] = d; }

// ------------------------------------------------------------------ workshop (workshop.*.json)
const WS = {
  'ws.fx.disruptedDamageBonus': ['+{n} damage to hits on an impaired enemy', 'Bozulmuş düşmana vuruşlarda +{n} hasar'],
  'ws.fx.salvageBonus': ['+{n} Salvage per salvage effect', 'Her kurtarma etkisinde +{n} Kurtarma'],
  'ws.fx.startDisrupt': ['The front enemy starts with a disrupted mechanism ({n})', 'Öndeki düşman bozuk bir mekanizmayla başlar ({n})'],
  'ws.use.damage': ['Deal {n} damage', '{n} hasar ver'],
  'ws.use.disrupt': ['Disrupt a mechanism ({n} actions)', 'Bir mekanizmayı boz ({n} hamle)'],
  'ws.use.salvage': ['Salvage {n}', 'Kurtar {n}'],
  'ws.use.markEnemy': ['Carve {n} Marks on the enemy', 'Düşmana {n} Oyma İşareti koy'],
  'ws.tab.craft': ['Craft', 'Üret'],
  'ws.tab.upgrade': ['Upgrade', 'Yükselt'],
  'ws.tab.recycle': ['Recycle', 'Geri Dönüştür'],
  'ws.op.craft': ['Craft', 'Üret'],
  'ws.op.upgrade': ['Upgrade', 'Yükselt'],
  'ws.op.recycle': ['Recycle', 'Geri Dönüştür'],
  'ws.op.replace': ['Replace', 'Değiştir'],
  'ws.op.cancel': ['Cancel', 'Vazgeç'],
  'ws.equipment': ['Equipment', 'Ekipman'],
  'ws.belt': ['Mechanism Belt', 'Mekanizma Kemeri'],
  'ws.kind.belt': ['Belt item', 'Kemer eşyası'],
  'ws.level_n': ['Level {n}', 'Seviye {n}'],
  'ws.level_max': ['Max level', 'En yüksek seviye'],
  'ws.choose_branch': ['Choose a specialization', 'Bir uzmanlık seç'],
  'ws.branch_label': ['Specialization: {name}', 'Uzmanlık: {name}'],
  'ws.current_effect': ['Now', 'Şimdi'],
  'ws.new_effect': ['After', 'Sonra'],
  'ws.missing': ['Missing: {items}', 'Eksik: {items}'],
  'ws.cost_label': ['Cost: {items}', 'Maliyet: {items}'],
  'ws.bound_unchanged': ['Bound Card: unchanged', 'Bağlı Kart: değişmez'],
  'ws.bound_gain': ['Adds Bound Card: {card}', 'Bağlı Kart ekler: {card}'],
  'ws.bound_lose': ['Removes Bound Card: {card}', 'Bağlı Kartı kaldırır: {card}'],
  'ws.replace_title': ['Replace {old}?', '{old} değiştirilsin mi?'],
  'ws.replace_text': ['{new} takes the {cat} slot. {old} is recycled: you get back {items}.', '{new}, {cat} yuvasını alır. {old} geri dönüştürülür: {items} geri alırsın.'],
  'ws.replace_belt_title': ['Belt is full', 'Kemer dolu'],
  'ws.replace_belt_text': ['Pick a Belt item to recycle for {new}, or cancel.', '{new} için geri dönüştürülecek bir Kemer eşyası seç ya da vazgeç.'],
  'ws.recycle_title': ['Recycle {name}?', '{name} geri dönüştürülsün mü?'],
  'ws.recycle_text': ['You get back {items} (half of what you put in).', '{items} geri alırsın (yatırdığının yarısı).'],
  'ws.recycle_nothing': ['Nothing to recycle', 'Geri dönüştürülecek bir şey yok'],
  'ws.slot_empty': ['Empty', 'Boş'],
  'ws.card_upgrades': ['Card upgrades', 'Kart yükseltmeleri'],
  'ws.reason.needs_replace_confirm': ['That slot is taken — confirm the replacement', 'Yuva dolu — değiştirmeyi onayla'],
  'ws.reason.belt_full': ['Belt is full', 'Kemer dolu'],
  'ws.reason.choose_branch': ['Choose a specialization first', 'Önce bir uzmanlık seç'],
  'ws.reason.needs_confirm': ['Confirm first', 'Önce onayla'],
  'ws.reason.not_owned': ['Not owned', 'Sahip değilsin'],
  'ws.reason.max_level': ['Already at max level', 'Zaten en yüksek seviyede'],
  'ws.reason.not_upgradeable': ['Cannot be upgraded', 'Yükseltilemez'],
  'ws.reason.insufficient': ['Not enough materials', 'Materyal yetersiz'],
  'ws.reason.unknown_blueprint': ['Blueprint not known', 'Şema bilinmiyor'],
  'ws.reason.in_combat': ['Not during combat', 'Savaş sırasında olmaz'],
  'ws.reason.not_in_workshop': ['Only at a Workshop', 'Yalnızca Atölyede'],
  'ws.reason.duplicate_tx': ['Already done', 'Zaten yapıldı'],
  'ws.reason.no_energy': ['Not enough Energy', 'Enerji yetersiz'],
  'ws.reason.no_effect': ['No valid effect on that target', 'Bu hedefte geçerli etki yok'],
  'ws.done.recycle': ['Recycled {name}', '{name} geri dönüştürüldü'],
  'ws.done.replace': ['{name} replaced {old}', '{name}, {old} yerine geçti'],
};

const legacyCore = /^(part\.|partstate\.|quality\.|inv\.|fx\.(damage_part|damage_any|dismantle|expose|loosen|secure|repair_part|mark_part|cond\.exposed)|target\.part|loot\.(claim|leave|left|pending|full|discard))/;
const legacyWs = /^(md\.|ws\.(sockets|fits|unique|durability|wears|planned_note|socket_plus|modules_owned|no_modules|module_recipes|uninstall|install_into|install|no_compatible|dismantle|returns|returns_none|modules_back|loses|bound_lost|slot\.|loadout|rack|swap|equip|unequip|satchel_cap|expand|repair|repairable|no_repairable|convert|equipment_slots|consumable_slots|rack_empty|fx\.(partDamageBonus|weakHitBonus|dismantleBonus|startLoosen)|use\.(exposePart|loosenPart|markPart)|tab\.(modules|loadout|repair|convert|dismantle|satchel|products)|done\.(craft_module|install|uninstall|dismantle|repair|convert|expand|equip|unequip)|reason\.(no_free_socket|module_slots_full|already_installed|not_installed|inventory_full|not_repairable)))|^inv\.|^loot\.(claim|leave|left|pending|full)/;

function patch(enFile, trFile, table, legacy, keepLegacy) {
  const en = read(enFile), tr = read(trFile);
  let added = 0, removed = 0;
  for (const [k, [e, t]] of Object.entries(table)) { if (en[k] !== e || tr[k] !== t) added++; en[k] = e; tr[k] = t; }
  if (!keepLegacy) for (const d of [en, tr]) for (const k of Object.keys(d)) if (legacy.test(k) && !(k in table)) { delete d[k]; removed++; }
  write(enFile, en); write(trFile, tr);
  return { added, removed };
}
const keep = process.argv.includes('--keep-legacy');
// Branch names: the specialization keeps the name of the module it replaces.
const wen = read('workshop.en.json'), wtr = read('workshop.tr.json');
const conv = JSON.parse(fs.readFileSync(path.join(root, 'data/workshop/module_conversion.json'), 'utf8')).modules;
for (const m of conv) { const k = `md.${m.module.slice(3)}.name`; if (wen[k]) WS[`ws.branch.${m.branch}`] = [wen[k], wtr[k]]; }
console.log('core', patch('en.json', 'tr.json', CORE, legacyCore, keep));
console.log('workshop', patch('workshop.en.json', 'workshop.tr.json', WS, legacyWs, keep));
