// Phase 07 localization (EN/TR) for Assembly Floor content + UI. Merges into data/loc/{en,tr}.json
// (existing keys are overwritten only when listed here). Re-runnable.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const K = {
  'biome.assembly_floor.name': ['Assembly Floor', 'Montaj Katı'],
  'biome.prototype_wing.name': ['Prototype Wing', 'Prototip Kanadı'],
  'biome.making_room.name': ['The Making Room', 'Yapım Odası'],
  // ---- decor
  'decor.af_industrial_lantern': ['Industrial Lantern', 'Endüstriyel Fener'],
  'decor.af_conveyor': ['Conveyor Belt', 'Konveyör Bant'],
  'decor.af_broken_conveyor': ['Broken Conveyor', 'Bozuk Konveyör'],
  'decor.af_assembly_table': ['Assembly Table', 'Montaj Masası'],
  'decor.af_body_rack': ['Toy Body Rack', 'Oyuncak Gövde Rafı'],
  'decor.af_press': ['Press Machine', 'Pres Makinesi'],
  'decor.af_broken_press': ['Broken Press', 'Kırık Pres'],
  'decor.af_steam_pipe': ['Steam Pipes', 'Buhar Boruları'],
  'decor.af_pressure_valve': ['Pressure Valve', 'Basınç Vanası'],
  'decor.af_tool_cabinet': ['Tool Cabinet', 'Alet Dolabı'],
  'decor.af_component_tray': ['Component Trays', 'Parça Tepsileri'],
  'decor.af_wood_figure': ['Unfinished Wooden Figure', 'Bitmemiş Ahşap Figür'],
  'decor.af_tin_figure': ['Unfinished Tin Figure', 'Bitmemiş Teneke Figür'],
  'decor.af_safety_gate': ['Safety Gate', 'Güvenlik Kapısı'],
  'decor.af_maintenance_hatch': ['Maintenance Hatch', 'Bakım Kapağı'],
  'decor.af_mould': ['Toy Mould', 'Oyuncak Kalıbı'],
  'decor.af_gear_rack': ['Gear Rack', 'Dişli Rafı'],
  'decor.af_gear_assembly': ['Rotating Gear Assembly', 'Dönen Dişli Düzeneği'],
  'decor.af_spring_bin': ['Spring Container', 'Yay Kasası'],
  'decor.af_key_crate': ['Winding Key Crate', 'Kurma Anahtarı Sandığı'],
  'decor.af_scrap_bin': ['Scrap Container', 'Hurda Kabı'],
  'decor.af_copper_boiler': ['Copper Boiler', 'Bakır Kazan'],
  'decor.af_gearbox': ['Gearbox', 'Dişli Kutusu'],
  'decor.af_hanging_shells': ['Hanging Toy Shells', 'Asılı Oyuncak Kabukları'],
  'decor.af_mech_arm': ['Mechanical Arm', 'Mekanik Kol'],
  // ---- normal enemies
  'enemy.cogwheel_scout.name': ['Cogwheel Scout', 'Dişli Gözcü'],
  'move.gear_rush': ['Gear Rush', 'Dişli Hücumu'], 'move.quick_nip': ['Quick Nip', 'Çabuk Isırık'], 'move.spin_up': ['Spin Up', 'Devir Al'],
  'mech.cogwheel_drive.name': ['Cogwheel Drive', 'Dişli Tahrik'], 'mech.cogwheel_drive.desc': ['Its wheels: Disrupted = one hit less on Gear Rush; Disabled = no Spin Up, weaker nips.', 'Tekerlekleri: Bozuk = Dişli Hücumu bir vuruş eksik; Devre dışı = Devir Al yok, ısırıklar zayıf.'],
  'enemy.rivet_soldier.name': ['Rivet Soldier', 'Perçin Asker'],
  'move.rivet_brace': ['Rivet Brace', 'Perçin Siper'], 'move.rivet_bash': ['Rivet Bash', 'Perçin Darbesi'], 'move.plate_charge': ['Plate Charge', 'Plaka Hücumu'], 'move.shoulder_check': ['Shoulder Check', 'Omuz Vuruşu'],
  'mech.rivet_plating.name': ['Rivet Plating', 'Perçin Kaplama'], 'mech.rivet_plating.desc': ['Riveted plates: Disrupted = much less Block; Disabled = no Rivet Brace.', 'Perçinli plakalar: Bozuk = çok daha az Blok; Devre dışı = Perçin Siper yok.'],
  'enemy.spring_hopper.name': ['Spring Hopper', 'Yaylı Zıpzıp'],
  'move.coil_down': ['Coil Down', 'Yay Kur'], 'move.spring_pounce': ['Spring Pounce', 'Yaylı Atılış'], 'move.double_hop': ['Double Hop', 'Çifte Sıçrayış'], 'move.skip_kick': ['Skip Kick', 'Sekme Tekmesi'],
  'mech.compression_spring.name': ['Compression Spring', 'Baskı Yayı'], 'mech.compression_spring.desc': ['Disrupted = the pounce hits for half; Disabled = it can no longer coil or pounce.', 'Bozuk = atılış yarı hasar; Devre dışı = artık yay kuramaz, atılamaz.'],
  'enemy.stitching_automaton.name': ['Stitching Automaton', 'Dikiş Otomatı'],
  'move.needle_stitch': ['Needle Stitch', 'İğne Dikişi'], 'move.mend_ally': ['Mend Ally', 'Müttefiki Onar'], 'move.self_restitch': ['Re-stitch', 'Yeniden Dik'], 'move.seam_guard': ['Seam Guard', 'Dikiş Siperi'], 'move.loose_thread': ['Loose Thread', 'Gevşek İplik'],
  'mech.sewing_assembly.name': ['Sewing Assembly', 'Dikiş Ünitesi'], 'mech.sewing_assembly.desc': ['Disrupted = weaker mends, no Slack; Disabled = it can no longer heal (healing has a cooldown).', 'Bozuk = zayıf onarım, Gevşek yok; Devre dışı = artık iyileştiremez (iyileştirmenin bekleme süresi var).'],
  'enemy.conveyor_crawler.name': ['Conveyor Crawler', 'Konveyör Sürüngen'],
  'move.belt_grind': ['Belt Grind', 'Bant Öğütme'], 'move.roll_over': ['Roll Over', 'Ezip Geç'], 'move.feed_line': ['Feed Line', 'Hattı Besle'], 'move.crawl_bite': ['Crawl Bite', 'Sürünen Isırık'],
  'mech.belt_transmission.name': ['Belt Transmission', 'Kayış Aktarması'], 'mech.belt_transmission.desc': ['Disrupted = one hit less on Belt Grind; Disabled = two hits less, no Taut.', 'Bozuk = Bant Öğütme bir vuruş eksik; Devre dışı = iki vuruş eksik, Gergin yok.'],
  'enemy.pressure_doll.name': ['Pressure Doll', 'Basınç Bebeği'],
  'move.pump_pressure': ['Pump Pressure', 'Basınç Pompala'], 'move.vent_blast': ['Vent Blast', 'Tahliye Patlaması'], 'move.porcelain_slap': ['Porcelain Slap', 'Porselen Tokat'], 'move.hiss': ['Hiss', 'Tıslama'],
  'mech.pressure_valve.name': ['Pressure Valve', 'Basınç Vanası'], 'mech.pressure_valve.desc': ['Disrupted = no pressure gained, weaker blast; Disabled = no Vent Blast at all.', 'Bozuk = basınç kazanamaz, patlama zayıf; Devre dışı = Tahliye Patlaması yok.'],
  'enemy.gear_technician.name': ['Gear Technician', 'Dişli Teknisyeni'],
  'move.patch_ally': ['Patch Ally', 'Müttefiki Yamala'], 'move.brace_ally': ['Brace Ally', 'Müttefiki Destekle'], 'move.wrench_tap': ['Wrench Tap', 'Anahtar Darbesi'], 'move.spanner_swing': ['Spanner Swing', 'İngiliz Anahtarı Savuruşu'],
  'mech.repair_toolkit.name': ['Repair Toolkit', 'Tamir Çantası'], 'mech.repair_toolkit.desc': ['Disrupted = smaller patches and braces; Disabled = it can no longer help its allies.', 'Bozuk = küçük yama ve destek; Devre dışı = artık müttefiklerine yardım edemez.'],
  'enemy.assembly_claw.name': ['Assembly Claw', 'Montaj Pençesi'],
  'move.clamp_grip': ['Clamp Grip', 'Mengene Kavrayış'], 'move.raise_claw': ['Raise Claw', 'Pençeyi Kaldır'], 'move.crushing_grip': ['Crushing Grip', 'Ezen Kavrayış'], 'move.claw_swipe': ['Claw Swipe', 'Pençe Savuruşu'], 'move.claw_tap': ['Claw Tap', 'Pençe Dokunuşu'],
  'mech.hydraulic_joint.name': ['Hydraulic Joint', 'Hidrolik Eklem'], 'mech.hydraulic_joint.desc': ['Disrupted = a much weaker crush; Disabled = it can no longer raise the claw.', 'Bozuk = çok daha zayıf ezme; Devre dışı = pençeyi artık kaldıramaz.'],
  'enemy.clockwork_twins.name': ['Clockwork Twins', 'Kurmalı İkizler'],
  'move.twin_strike': ['Twin Strike', 'İkiz Vuruş'], 'move.twin_guard': ['Twin Guard', 'İkiz Siper'], 'move.synchronized_lunge': ['Synchronized Lunge', 'Eşzamanlı Hamle'], 'move.lone_jab': ['Lone Jab', 'Tek Dürtme'],
  'mech.synchronization_gear.name': ['Synchronization Gear', 'Eşzamanlama Dişlisi'], 'mech.synchronization_gear.desc': ['One target, two toys. Disrupted = weaker lunge and guard; Disabled = no Synchronized Lunge.', 'Tek hedef, iki oyuncak. Bozuk = zayıf hamle ve siper; Devre dışı = Eşzamanlı Hamle yok.'],
  'enemy.heavy_press_guardian.name': ['Heavy Press Guardian', 'Ağır Pres Muhafızı'],
  'move.press_ready': ['Press Ready', 'Pres Hazır'], 'move.press_down': ['Press Down', 'Pres İnişi'], 'move.iron_stamp': ['Iron Stamp', 'Demir Damga'], 'move.grind_plate': ['Grind Plate', 'Öğütme Plakası'], 'move.light_stamp': ['Light Stamp', 'Hafif Damga'],
  'mech.press_motor.name': ['Press Motor', 'Pres Motoru'], 'mech.press_motor.desc': ['Disrupted = the press lands for much less; Disabled = it can no longer prime the press.', 'Bozuk = pres çok daha az vurur; Devre dışı = presi artık hazırlayamaz.'],
  // ---- supports
  'enemy.rivet_drone.name': ['Rivet Drone', 'Perçin Dronu'], 'move.rivet_shot': ['Rivet Shot', 'Perçin Atışı'], 'move.drone_rattle': ['Rattle', 'Takırtı'],
  'enemy.repair_drone.name': ['Repair Drone', 'Tamir Dronu'], 'move.drone_patch': ['Patch Owner', 'Sahibini Yamala'], 'move.drone_zap': ['Zap', 'Çarpma'],
  'enemy.gear_guard.name': ['Gear Guard', 'Dişli Muhafız'], 'move.guard_ally': ['Guard Owner', 'Sahibini Koru'], 'move.gear_bump': ['Gear Bump', 'Dişli Tosu'],
  'enemy.spring_runner.name': ['Spring Runner', 'Yaylı Koşucu'], 'move.runner_dash': ['Dash', 'Atılma'], 'move.runner_rally': ['Rally', 'Gaz Ver'],
  // ---- elites
  'enemy.line_supervisor.name': ['The Line Supervisor', 'Hat Şefi'],
  'move.call_the_line': ['Call the Line', 'Hattı Çağır'], 'move.line_command': ['Line Command', 'Hat Komutu'], 'move.heavy_baton': ['Heavy Baton', 'Ağır Cop'], 'move.supervisor_stance': ['Supervisor Stance', 'Şef Duruşu'], 'move.baton_tap': ['Baton Tap', 'Cop Dokunuşu'],
  'mech.command_gear.name': ['Command Gear', 'Komuta Dişlisi'], 'mech.command_gear.desc': ['Disrupted = weaker command, slower reinforcements; Disabled = no commands, no reinforcements.', 'Bozuk = zayıf komut, yavaş takviye; Devre dışı = komut ve takviye yok.'],
  'mech.reinforced_frame.name': ['Reinforced Frame', 'Takviyeli Gövde'], 'mech.reinforced_frame.desc': ['Disrupted = weaker baton and stance; Disabled = no Supervisor Stance.', 'Bozuk = zayıf cop ve duruş; Devre dışı = Şef Duruşu yok.'],
  'enemy.press_warden.name': ['The Press Warden', 'Pres Gardiyanı'],
  'move.hydraulic_pump': ['Hydraulic Pump', 'Hidrolik Pompa'], 'move.warden_slam': ['Warden Slam', 'Gardiyan Ezmesi'], 'move.jaw_lock': ['Jaw Lock', 'Çene Kilidi'], 'move.jaw_bite': ['Jaw Bite', 'Çene Isırığı'], 'move.warden_shove': ['Warden Shove', 'Gardiyan İtişi'],
  'mech.hydraulic_pump_unit.name': ['Hydraulic Pump', 'Hidrolik Pompa'], 'mech.hydraulic_pump_unit.desc': ['Disrupted = no pressure gained, weaker slam; Disabled = no Warden Slam.', 'Bozuk = basınç kazanamaz, zayıf ezme; Devre dışı = Gardiyan Ezmesi yok.'],
  'mech.locking_jaw.name': ['Locking Jaw', 'Kilitli Çene'], 'mech.locking_jaw.desc': ['Disrupted = less Block, weaker bite; Disabled = no Jaw Lock, the bite no longer frays.', 'Bozuk = az Blok, zayıf ısırık; Devre dışı = Çene Kilidi yok, ısırık artık Yıpratmaz.'],
  // ---- boss
  'enemy.assembly_foreman.name': ['The Assembly Foreman', 'Montaj Ustabaşı'],
  'move.assembly_strike': ['Assembly Strike', 'Montaj Darbesi'], 'move.mechanical_slam': ['Mechanical Slam', 'Mekanik Ezme'], 'move.schedule_support': ['Schedule: Support', 'Sıraya Al: Destek'], 'move.support_assembly': ['Support Assembly', 'Destek Montajı'],
  'move.schedule_press': ['Schedule: Press', 'Sıraya Al: Pres'], 'move.heavy_press': ['Heavy Press', 'Ağır Pres'], 'move.pressure_build': ['Pressure Build', 'Basınç Yükselt'], 'move.steam_burst': ['Steam Burst', 'Buhar Patlaması'],
  'move.order_coordination': ['Order: Coordinate', 'Emir: Eşgüdüm'], 'move.coordinated_strike': ['Coordinated Strike', 'Eşgüdümlü Saldırı'], 'move.mechanical_recovery': ['Mechanical Recovery', 'Mekanik Toparlanma'],
  'move.overdrive_slam': ['Overdrive Slam', 'Aşırı Devir Ezmesi'], 'move.emergency_vent': ['Emergency Vent', 'Acil Tahliye'], 'move.foreman_shove': ['Foreman Shove', 'Ustabaşı İtişi'], 'move.foreman_sweep': ['Foreman Sweep', 'Ustabaşı Süpürmesi'], 'move.emergency_flail': ['Emergency Flail', 'Acil Savruluş'],
  'mech.assembly_arm.name': ['Assembly Arm', 'Montaj Kolu'], 'mech.assembly_arm.desc': ['Weapon. Disrupted = weaker strikes and slams; Disabled (from phase 2) = no Assembly Strike or Overdrive Slam.', 'Silah. Bozuk = zayıf darbe ve ezme; Devre dışı (2. evreden) = Montaj Darbesi ve Aşırı Devir Ezmesi yok.'],
  'mech.production_conveyor.name': ['Production Conveyor', 'Üretim Konveyörü'], 'mech.production_conveyor.desc': ['Disrupted = a queued Support Assembly is held, scheduling slows; Disabled (from phase 2) = the queued support is cancelled, no more support production.', 'Bozuk = sıradaki Destek Montajı bekletilir, planlama yavaşlar; Devre dışı (2. evreden) = sıradaki destek iptal, destek üretimi yok.'],
  'mech.pressure_chamber.name': ['Pressure Chamber', 'Basınç Odası'], 'mech.pressure_chamber.desc': ['Core. Disrupted = a queued Heavy Press is held and weakened, no pressure gained; Disabled (from phase 2) = the queued press is cancelled, no Steam Burst.', 'Çekirdek. Bozuk = sıradaki Ağır Pres bekletilir ve zayıflar, basınç kazanılmaz; Devre dışı (2. evreden) = sıradaki pres iptal, Buhar Patlaması yok.'],
  'mech.command_console.name': ['Command Console', 'Komuta Konsolu'], 'mech.command_console.desc': ['Command. Disrupted = a queued Coordinated Strike is held and weakened; Disabled (from phase 2) = no coordination, no Mechanical Recovery.', 'Komuta. Bozuk = sıradaki Eşgüdümlü Saldırı bekletilir ve zayıflar; Devre dışı (2. evreden) = eşgüdüm yok, Mekanik Toparlanma yok.'],
  'boss.foreman.phase2': ['Phase 2 · Production Push', 'Evre 2 · Üretim Baskısı'],
  'boss.foreman.phase3': ['Phase 3 · Emergency Overdrive', 'Evre 3 · Acil Aşırı Devir'],
  // ---- encounters
  'encounter.af_e01.name': ['Gear Scout', 'Dişli Gözcü'], 'encounter.af_e02.name': ['Riveted Post', 'Perçinli Nöbet'], 'encounter.af_e03.name': ['Hopper Pen', 'Zıpzıp Ağılı'],
  'encounter.af_e04.name': ['Pit Crew', 'Bakım Ekibi'], 'encounter.af_e05.name': ['Loose Belt', 'Gevşek Bant'], 'encounter.af_e06.name': ['Rising Pressure', 'Yükselen Basınç'],
  'encounter.af_m01.name': ['Shield and Scout', 'Kalkan ve Gözcü'], 'encounter.af_m02.name': ['Stitch and Spring', 'Dikiş ve Yay'], 'encounter.af_m03.name': ['Maintenance Line', 'Bakım Hattı'],
  'encounter.af_m04.name': ['Double Charge', 'Çifte Yükleme'], 'encounter.af_m05.name': ['The Claw', 'Pençe'], 'encounter.af_m06.name': ['Twin Shift', 'İkiz Vardiya'],
  'encounter.af_m07.name': ['Pounce Maintenance', 'Sıçrayan Bakım'], 'encounter.af_m08.name': ['Stitched Wall', 'Dikişli Duvar'],
  'encounter.af_l01.name': ['Press Room', 'Pres Odası'], 'encounter.af_l02.name': ['Claw Maintenance', 'Pençe Bakımı'], 'encounter.af_l03.name': ['Coordinated Wall', 'Eşgüdümlü Duvar'],
  'encounter.af_l04.name': ['Escorted Press', 'Refakatli Pres'], 'encounter.af_l05.name': ['Pressure Line', 'Basınç Hattı'], 'encounter.af_l06.name': ['Two Heavies', 'İki Ağırsiklet'],
  'encounter.af_elite_supervisor.name': ['The Line Supervisor', 'Hat Şefi'], 'encounter.af_elite_warden.name': ['The Press Warden', 'Pres Gardiyanı'], 'encounter.af_boss_foreman.name': ['The Assembly Foreman', 'Montaj Ustabaşı'],
};

export function mergeLoc(keys) {
  for (const [i, lang] of [[0, 'en'], [1, 'tr']]) {
    const f = path.join(root, `data/loc/${lang}.json`);
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    let n = 0;
    for (const [k, v] of Object.entries(keys)) { if (d[k] !== v[i]) n++; d[k] = v[i]; }
    fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
    console.log(`${lang}: ${n} keys written`);
  }
}
if (process.argv[1] === new URL(import.meta.url).pathname) mergeLoc(K);
