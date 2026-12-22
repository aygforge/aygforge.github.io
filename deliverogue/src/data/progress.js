import { CHAPTERS } from "./chapters.js";
import { EPISODES, EP_SLUG } from "./world.js";
import { Lt } from "./orders.js";

export const Yr = { BB: 1, SS: 2, LI: 3, BG: 4, DC: 5, CD: 6, GK: 7, MM: 8, SJ: 10, LD: 12 };
const Xa = (e, a = 1) => (e * 100).toFixed(a).replace(/\.?0+$/, "");
export const EQUIP = {
    motor: { id: "motor", base: 110, per: 0.0075, fmt: (e) => "+" + Xa(e, 2) + "% hız" },
    helmet: { id: "helmet", base: 100, per: 0.02, fmt: (e) => "+" + Xa(e) + "% HP" },
    jacket: { id: "jacket", base: 120, per: 0.01, fmt: (e) => (e > 0 ? "-" : "") + Xa(e) + "% hasar" },
    pos: { id: "pos", base: 150, per: 0.025, fmt: (e) => "+" + Xa(e) + "% kart hasarı" },
    bag: { id: "bag", base: 130, per: 0.02, fmt: (e) => "+" + Xa(e) + "% paket HP" },
    tires: { id: "tires", base: 110, per: 0.02, fmt: (e) => (e > 0 ? "-" : "") + Xa(e) + "% kayma" },
    brakes: { id: "brakes", base: 100, per: 0.02, fmt: (e) => (e > 0 ? "-" : "") + Xa(e) + "% çarpma hasarı" },
    battery: { id: "battery", base: 150, per: 0.015, fmt: (e) => "+" + Xa(e) + "% atış sıklığı" },
  };
export const EQUIP_IDS = ["motor", "helmet", "jacket", "pos", "bag", "tires", "brakes", "battery"];
export const ma = 20;
const Vr = 1.2;
export const ms = (e, a) => Math.round(EQUIP[e].base * Math.pow(Vr, a));
const We = (e, a) => (e.tele && e.tele[a]) || 0;
export const ja = (e, a) => a <= 0 || !!e.bossClears[EPISODES[a - 1]];
const Ya = (e, a) => CHAPTERS.some((s) => s.n <= e.unlocked && s.pkg === a);
const ai = (e) => e.reduce((a, s) => a + s, 0);
export const St = (e) => ai(e.stars) + (e.nm ? ai(e.nm.stars) : 0);
export const bt = (e) => Object.keys(e.mastery2).length + (e.nm ? Object.keys(e.nm.mastery2).length : 0);
export const Tt = (e) => Object.keys((e.meta && e.meta.codex.evo) || {}).length;
export const mi = (e) => Object.keys((e.meta && e.meta.codex.skill) || {}).length;
export const Wa = (e) => ai(Object.values(e.garage));
export const _t = 100;
export const Nt = [
    { id: "rookie", from: 1 },
    { id: "street", from: 10 },
    { id: "express", from: 20 },
    { id: "elite", from: 35 },
    { id: "master", from: 50 },
    { id: "legendary", from: 75 },
    { id: "grandmaster", from: 100 },
  ];
export const rankIndex = (e) => Nt.reduce((a, s) => (e >= s.from ? s : a), Nt[0]);
export const nr = (e) => 5 * e + (Nt.some((a) => a.from === e && e > 1) ? 300 : 0);
const or = (e) => e.unlocked >= 7;
const Je = () => !0;
const ps = (e) => ja(e, 1) || e.unlocked >= 12;
const Ha = (e, a) => (s) => ja(s, a);
export const Ot = [
    { id: "d_del3", m: "del", n: 3, r: 200, avail: Je },
    { id: "d_del5", m: "del", n: 5, r: 300, avail: Je },
    { id: "d_kill40", m: "kill", n: 40, r: 250, avail: Je },
    { id: "d_kill80", m: "kill", n: 80, r: 300, avail: (e) => e.unlocked >= 4 },
    { id: "d_elite3", m: "elite", n: 3, r: 250, avail: (e) => e.unlocked >= 7 },
    { id: "d_pkg90", m: "pkg90", n: 2, r: 250, avail: Je },
    { id: "d_pkg70", m: "pkg70", n: 3, r: 200, avail: Je },
    { id: "d_fast", m: "fast", n: 2, r: 250, avail: Je },
    { id: "d_star", m: "star", n: 2, r: 300, avail: (e) => St(e) < (e.nm && ja(e, 10) ? 720 : 360) - 2 },
    { id: "d_boss", m: "boss", n: 1, r: 300, avail: ps },
    { id: "d_hazard", m: "hazardClear", n: 2, r: 250, avail: (e) => e.unlocked >= 3 },
    { id: "d_nodmg", m: "nodmg", n: 1, r: 300, avail: Je },
    { id: "d_hot", m: "del:pkg:HOT_ORDER", n: 1, r: 250, avail: (e) => Ya(e, "HOT_ORDER") },
    { id: "d_frozen", m: "del:pkg:FROZEN_ORDER", n: 1, r: 250, avail: (e) => Ya(e, "FROZEN_ORDER") },
    { id: "d_fragile", m: "del:pkg:FRAGILE_ORDER", n: 1, r: 200, avail: (e) => Ya(e, "FRAGILE_ORDER") },
    { id: "d_heavy", m: "del:pkg:HEAVY_PACKAGE", n: 1, r: 200, avail: (e) => Ya(e, "HEAVY_PACKAGE") },
    { id: "d_multi", m: "multi", n: 1, r: 250, avail: or },
    { id: "d_risky", m: "risky", n: 2, r: 250, avail: Je },
    { id: "d_skills", m: "skillPick", n: 6, r: 200, avail: Je },
    { id: "d_upgrade", m: "upgrade", n: 1, r: 200, avail: (e) => Wa(e) < 160 },
    { id: "d_endless", m: "del:mode:endless", n: 3, r: 300, avail: Ha("endless", 3) },
    { id: "d_ta", m: "del:mode:timeAttack", n: 1, r: 250, avail: Ha("timeAttack", 1) },
    { id: "d_daily", m: "del:mode:daily", n: 1, r: 250, avail: Ha("daily", 1) },
    { id: "d_rush", m: "rushStep", n: 1, r: 300, avail: Ha("bossRush", 3) },
    { id: "d_nm", m: "del:mode:nightmare", n: 1, r: 300, avail: Ha("nightmare", 10) },
    { id: "d_coins", m: "coinsRun", n: 500, r: 200, avail: Je },
    { id: "d_drops", m: "drops", n: 4, r: 200, avail: Je },
    { id: "d_mastery", m: "mastery", n: 1, r: 300, avail: (e) => e.stars.some((a) => a >= 3) && bt(e) < 480 },
    { id: "d_vip", m: "del:pkg:VIP_ORDER", n: 1, r: 250, avail: (e) => Ya(e, "VIP_ORDER") },
    { id: "d_mystery", m: "del:pkg:MYSTERY_ORDER", n: 1, r: 250, avail: (e) => Ya(e, "MYSTERY_ORDER") },
  ];
export const Di = [
    { id: "w_del25", m: "del", n: 25, r: 1e3, avail: Je },
    { id: "w_del40", m: "del", n: 40, r: 1500, avail: (e) => e.unlocked >= 6 },
    { id: "w_kill400", m: "kill", n: 400, r: 1200, avail: Je },
    { id: "w_elite20", m: "elite", n: 20, r: 1200, avail: (e) => e.unlocked >= 7 },
    { id: "w_boss3", m: "boss", n: 3, r: 1500, avail: ps },
    { id: "w_star10", m: "star", n: 10, r: 1500, avail: (e) => St(e) < (ja(e, 10) ? 720 : 360) - 10 },
    { id: "w_pkg90", m: "pkg90", n: 10, r: 1e3, avail: Je },
    { id: "w_fast", m: "fast", n: 10, r: 1e3, avail: Je },
    { id: "w_hazard", m: "hazardClear", n: 10, r: 1e3, avail: (e) => e.unlocked >= 3 },
    { id: "w_nodmg", m: "nodmg", n: 5, r: 1200, avail: Je },
    { id: "w_endless", m: "del:mode:endless", n: 10, r: 1500, avail: Ha("endless", 3) },
    { id: "w_ta", m: "del:mode:timeAttack", n: 3, r: 1e3, avail: Ha("timeAttack", 1) },
    { id: "w_daily", m: "del:mode:daily", n: 3, r: 1e3, avail: Ha("daily", 1) },
    { id: "w_rush", m: "rushStep", n: 3, r: 1200, avail: Ha("bossRush", 3) },
    { id: "w_nm", m: "del:mode:nightmare", n: 5, r: 1500, avail: Ha("nightmare", 10) },
    { id: "w_mastery", m: "mastery", n: 3, r: 1200, avail: (e) => e.stars.some((a) => a >= 3) && bt(e) < 477 },
    { id: "w_upgrade", m: "upgrade", n: 3, r: 800, avail: (e) => Wa(e) <= 157 },
    { id: "w_coins", m: "coinsRun", n: 3e3, r: 1e3, avail: Je },
    { id: "w_multi", m: "multi", n: 5, r: 1e3, avail: or },
    { id: "w_skills", m: "skillPick", n: 40, r: 800, avail: Je },
    { id: "w_risky", m: "risky", n: 8, r: 1e3, avail: Je },
    { id: "w_drops", m: "drops", n: 20, r: 800, avail: Je },
    { id: "w_evo", m: "evoGot", n: 2, r: 1200, avail: (e) => e.unlocked >= 4 },
    { id: "w_pkgmix", m: "del:pkg:STANDARD_ORDER", n: 5, r: 800, avail: (e) => Ya(e, "STANDARD_ORDER") },
    { id: "w_hot", m: "del:pkg:HOT_ORDER", n: 4, r: 1e3, avail: (e) => Ya(e, "HOT_ORDER") },
  ];
export const cr = 250;
export const dr = 1e3;
export const fr = 20;
export const ur = 60;
const mr = [250, 500, 1e3, 2e3, 4e3];
const Ma = (e) => mr.map((a) => Math.round((a * e) / 10) * 10);
export const Ti = [
    { id: "pro", t: [10, 25, 50, 100, 250], r: mr, v: (e) => We(e, "del") },
    { id: "monster", t: [100, 250, 500, 1e3, 2500], r: Ma(0.9), v: (e) => Math.max(0, We(e, "kill") - We(e, "elite") - We(e, "boss")) },
    { id: "elite", t: [5, 15, 30, 75, 150], r: Ma(0.9), v: (e) => We(e, "elite") },
    { id: "boss", t: [3, 10, 25, 50, 100], r: Ma(1.2), v: (e) => We(e, "boss") },
    { id: "guardian", t: [5, 15, 30, 60, 100], r: Ma(0.8), v: (e) => We(e, "pkg90") },
    { id: "speed", t: [5, 15, 30, 60, 100], r: Ma(0.8), v: (e) => We(e, "fast") },
    { id: "hazard", t: [5, 15, 30, 60, 100], r: Ma(0.8), v: (e) => We(e, "hazardClear") },
    { id: "stars", t: [12, 36, 120, 360, 720], r: Ma(1), v: St },
    { id: "evo", t: [1, 5, 10, 15, 20], r: Ma(1), v: Tt },
    { id: "endless", t: [5, 15, 30, 60, 100], r: Ma(1), v: (e) => We(e, "del:mode:endless") },
    { id: "garage", t: [10, 30, 60, 100, 160], r: Ma(0.8), v: Wa },
    { id: "mastery", t: [5, 20, 60, 120, 480], r: Ma(1.2), v: bt },
  ];
const va = (e) => e.success;
export const Ba = [
    { id: "coffeeFestival", bonus: 0.25, match: (e) => va(e) && e.ch.ep === "COF", m: "del:ep:COF", t: [3, 6, 10], open: Je },
    { id: "burgerMadness", bonus: 0.25, match: (e) => va(e) && e.ch.ep === "BRG", m: "del:ep:BRG", t: [3, 6, 10], open: (e) => ja(e, 1) },
    { id: "sushiWeek", bonus: 0.25, match: (e) => va(e) && e.ch.ep === "SUS", m: "del:ep:SUS", t: [3, 6, 10], open: (e) => ja(e, 2) },
    { id: "expressWeekend", bonus: 0.3, match: (e) => va(e) && e.stats.time <= e.ch.fast, m: "fast", t: [3, 6, 10], open: Je },
    { id: "goldenDelivery", bonus: 0.2, match: va, m: "coinsRun", t: [1e3, 2500, 5e3], open: Je },
    { id: "bossHunting", bonus: 0.5, match: (e) => va(e) && e.stats.bossKill, m: "boss", t: [1, 3, 5], open: ps },
    { id: "elementalMadness", bonus: 0.25, match: (e) => va(e) && hs(e), m: "elemRun", t: [3, 6, 10], open: Je },
    { id: "perfectCourier", bonus: 0.25, match: (e) => va(e) && e.stats.pkgPct >= 0.9, m: "pkg90", t: [3, 6, 10], open: Je },
    { id: "endlessMarathon", bonus: 0.5, match: (e) => va(e) && e.mode === "endless", m: "del:mode:endless", t: [5, 10, 20], open: (e) => ja(e, 3) },
    { id: "eliteInvasion", bonus: 0.25, match: (e) => va(e) && e.stats.eliteKills > 0, m: "elite", t: [5, 12, 25], open: (e) => e.unlocked >= 7 },
    {
      id: "mysteryFestival",
      bonus: 0.4,
      match: (e) => va(e) && !!(e.pkg && e.pkg.shownAs),
      m: "del:pkg:MYSTERY_ORDER",
      t: [1, 3, 5],
      open: (e) => Ya(e, "MYSTERY_ORDER"),
    },
    { id: "nightmareWeek", bonus: 0.25, match: (e) => va(e) && e.mode === "nightmare", m: "del:mode:nightmare", t: [2, 5, 10], open: (e) => ja(e, 10) },
  ];
export const pi = [400, 800, 1500];
export const pr = ["electric_card", "frozen_payment", "burning_receipt", "toxic_payment"];
export function hs(e) {
  return (e.skills || []).some((a) => pr.includes(a));
}
const jr = {
    COF: ["m_coffee", "Coffee District Fatihi", "cup_COF", 400],
    BRG: ["m_burger", "Burger Fatihi", "cup_BRG", 500],
    SUS: ["m_sushi", "Suşi Ustası", "cup_SUS", 600],
    DON: ["m_doner", "Döner Efsanesi", "cup_DON", 700],
    DES: ["m_dessert", "Şeker Kraliçesi", "cup_DES", 800],
    PIZ: ["m_pizza", "Fırın Ustası", "cup_PIZ", 900],
    VEG: ["m_veg", "Sera Bekçisi", "cup_VEG", 1e3],
    FSH: ["m_fish", "Derin Deniz", "cup_FSH", 1100],
    KUM: ["m_kumpir", "Patates Generali", "cup_KUM", 1200],
    TAC: ["m_taco", "Kasırga Avcısı", "cup_TAC", 1500],
  };
const Wr = {
    COF: "Coffee District'i tamamla",
    BRG: "MegaBoyBurger'ı tamamla",
    SUS: "Asabi Sushi'yi tamamla",
    DON: "Dönerse Senindir'i tamamla",
    DES: "Çok Şeker Patisserie'yi tamamla",
    PIZ: "Ekşimaya'yı tamamla",
    VEG: "Fazla Yeşil'i tamamla",
    FSH: "Dümen Restoran'ı tamamla",
    KUM: "Kumpir Komutanlığı'nı tamamla",
    TAC: "Taco Tornado'yu tamamla",
  };
const De = (e, a, s, i, o, d, m, R = !1) => ({ cat: e, id: a, name: s, text: i, icon: o, reward: d, check: m, hidden: R });
export const MILESTONES = [
    De("delivery", "m_first", "İlk Teslimat", "İlk başarılı teslimatı yap", "first", 50, (e) => e.stats.deliveries >= 1),
    De("delivery", "m_five", "Mahallenin Kuryesi", "5 başarılı teslimat", "d5", 100, (e) => e.stats.deliveries >= 5),
    De("delivery", "m_ten", "Usta Kurye", "10 başarılı teslimat", "d10", 200, (e) => e.stats.deliveries >= 10),
    De("delivery", "m_3star", "Kusursuz Servis", "İlk 3 yıldızlı bölüm", "star3", 100, (e) => e.stars.some((a) => a >= 3)),
    De("delivery", "m_ch7", "Kahve Molası", "7. bölümün kilidini aç", "ep_COF", 150, (e) => e.unlocked >= 7),
    De("delivery", "m_18", "Yıldız Toplayıcı", "Toplam 18 yıldıza ulaş", "stars18", 200, (e) => ai(e.stars) >= 18),
    De("delivery", "m_36", "Kahve Efsanesi", "Toplam 36 yıldıza ulaş", "crown36", 500, (e) => ai(e.stars) >= 36),
    De("delivery", "d_50", "Yolların Hakimi", "Her modda toplam 50 teslimat", "map50", 400, (e) => We(e, "del") >= 50),
    De("delivery", "d_250", "Şehrin Kuryesi", "Her modda toplam 250 teslimat", "city250", 1200, (e) => We(e, "del") >= 250),
    De("delivery", "d_perfect", "Sıfır Çizik", "10 paketi %100 sağlam teslim et", "intact", 500, (e) => We(e, "pkg100") >= 10),
    De("combat", "m_elite", "Elit Avcı", "İlk elit düşmanı yen", "elite1", 120, (e) => e.stats.eliteKills >= 1),
    De("combat", "c_kill100", "Mutfak Temizliği", "100 düşman yen", "kill100", 150, (e) => We(e, "kill") >= 100),
    De("combat", "c_kill500", "Bölge Bekçisi", "500 düşman yen", "kill500", 400, (e) => We(e, "kill") >= 500),
    De("combat", "c_kill2000", "Canavar Kabusu", "2000 düşman yen", "kill2000", 1200, (e) => We(e, "kill") >= 2e3),
    De("combat", "c_elite25", "Elit Kıyıcı", "25 elit düşman yen", "elite25", 500, (e) => We(e, "elite") >= 25),
    De("combat", "c_elite100", "Elit Efsanesi", "100 elit düşman yen", "elite100", 1200, (e) => We(e, "elite") >= 100),
    De("combat", "c_untouch", "Dokunulmaz", "Hiç hasar almadan bir teslimat yap", "flawless", 300, (e) => We(e, "nodmg") >= 1),
    De("combat", "c_untouch10", "Gölge Kurye", "Hasar almadan 10 teslimat", "shadow", 800, (e) => We(e, "nodmg") >= 10),
    De("combat", "c_run30", "Tek Kişilik Ordu", "Tek koşuda 30 düşman yen", "army", 400, (e) => ((e.meta && e.meta.runMax.kills) || 0) >= 30),
    De("combat", "c_hazard25", "Buhar Ustası", "25 tehlikeli rotayı bitir", "steam25", 500, (e) => We(e, "hazardClear") >= 25),
    ...EPISODES.map((e) => {
      const [a, s, i, o] = jr[e];
      return De("boss", a, s, Wr[e], i, o, (d) => !!d.episodes[EP_SLUG[e]]);
    }),
    De("garage", "g_first", "İlk Ayar", "İlk garaj yükseltmesi", "g_first", 50, (e) => Wa(e) >= 1),
    De("garage", "g_10", "Garaj Çırağı", "10 garaj seviyesi", "g_10", 200, (e) => Wa(e) >= 10),
    De("garage", "g_50", "Garaj Ustası", "50 garaj seviyesi", "g_50", 600, (e) => Wa(e) >= 50),
    De("garage", "g_max1", "Uzman Parça", "Bir yükseltmeyi 20. seviyeye çıkar", "g_part", 500, (e) => Object.values(e.garage).some((a) => a >= 20)),
    De("garage", "g_full", "Full Garaj", "Tüm garajı 160 seviyeye çıkar", "g_full", 3e3, (e) => Wa(e) >= 160),
    De("garage", "g_skin", "Yeni Kıyafet", "Bir görünüm satın al", "skin1", 100, (e) => e.cosmetics.owned.length >= 2),
    De("garage", "g_fashion", "Moda Kuryesi", "6 görünümün hepsi", "skins6", 1e3, (e) => e.cosmetics.owned.length >= 6),
    De("garage", "g_coins", "Kumbara", "Koşulardan toplam 10.000 jeton kazan", "rich", 500, (e) => We(e, "coinsRun") >= 1e4),
    De("skill", "s_evo1", "İlk Evrim", "Bir koşuda ilk evrimi al", "evo1", 150, (e) => Tt(e) >= 1),
    De("skill", "s_evo5", "Evrimci", "5 farklı evrim keşfet", "evo5", 500, (e) => Tt(e) >= 5),
    De("skill", "s_evo10", "Evrim Uzmanı", "10 farklı evrim keşfet", "evo10", 1e3, (e) => Tt(e) >= 10),
    De("skill", "s_evo20", "Evrim Ustası", "20 evrimin hepsini keşfet", "evo20", 2500, (e) => Tt(e) >= 20),
    De("skill", "s_sk20", "Meraklı", "20 farklı yetenek seç", "sk20", 200, (e) => mi(e) >= 20),
    De("skill", "s_sk40", "Bilge", "40 farklı yetenek seç", "sk40", 500, (e) => mi(e) >= 40),
    De("skill", "s_sk60", "Ansiklopedi", "60 yeteneğin hepsini seç", "sk60", 1500, (e) => mi(e) >= 60),
    De("skill", "s_picks", "Kararlı", "Toplam 200 yetenek seçimi", "picks200", 400, (e) => We(e, "skillPick") >= 200),
    De("endgame", "m_campaign", "Efsane Kurye", "10 bölgenin tamamını bitir", "allDistricts", 2500, (e) => EPISODES.every((a) => !!e.episodes[EP_SLUG[a]])),
    De("endgame", "e_endless10", "Uzun Mesai", "Tek Sonsuz zincirde 10 teslimat", "endless10", 800, (e) => !!e.modes && e.modes.endless.best.deliveries >= 10),
    De("endgame", "e_endless50", "Sonsuz Efsanesi", "Tek Sonsuz zincirde 50 teslimat", "endless50", 3e3, (e) => !!e.modes && e.modes.endless.best.deliveries >= 50),
    De(
      "endgame",
      "e_taGold",
      "Kronometre",
      "Zamana Karşı'da bir Altın derece",
      "time",
      500,
      (e) => !!e.modes && Object.values(e.modes.ta.grades).some((a) => a <= 1),
    ),
    De("endgame", "e_rushGrand", "Boss Maratonu", "Büyük Boss Rush'ı bitir", "rush", 2500, (e) => !!e.modes && !!e.modes.rush.clears.grand),
    De("endgame", "e_nm", "Kâbus Fatihi", "Kâbus'ta 10 bossun hepsini yen", "nightmare", 3e3, (e) => !!e.nm && EPISODES.every((a) => e.nm.bossClears[a])),
    De("endgame", "e_720", "Mükemmeliyetçi", "720 yıldızın hepsi", "perfect720", 5e3, (e) => St(e) >= 720),
    De("endgame", "e_480", "Gerçek Grandmaster", "480 ustalık hedefinin hepsi", "grandmaster", 5e3, (e) => bt(e) >= 480),
    De("hidden", "h_clutch", "Son Saniye", "Süre bitmeden 3 sn içinde teslim et", "clutch", 300, (e) => We(e, "clutch") >= 1, !0),
    De("hidden", "h_lasthp", "Kıl Payı", "Canın %10 altındayken teslim et", "lastHeart", 300, (e) => We(e, "lastHp") >= 1, !0),
    De("hidden", "h_naked", "Çıplak Motor", "Garajsız (0 seviye) bir bossu yen", "naked", 600, (e) => We(e, "nakedBoss") >= 1, !0),
    De("hidden", "h_stubborn", "İnatçı", "10 başarısız koşu", "stubborn", 200, (e) => We(e, "fail") >= 10, !0),
    De("hidden", "h_pacifist", "Barışçıl Kurye", "4. bölümden sonra hiç düşman yenmeden teslim et", "pacifist", 400, (e) => We(e, "pacifist4") >= 1, !0),
    De("hidden", "h_book", "Arşivci", "Kurye Kitabı'nın 216 kaydının hepsi", "book216", 3e3, (e) => !!e.meta && e.meta.bookFull === !0, !0),
  ];
export const hr = [
    ...EPISODES.map((e) => ({ id: "champ_" + e, cat: "champion", ep: e, ok: (a) => !!a.bossClears[e] })),
    ...EPISODES.map((e) => ({ id: "gm_" + e, cat: "grandmaster", ep: e, ok: (a) => !!a.grandmaster[e], badge: (a) => !!a.starClaims[e + ":36"] })),
    ...EPISODES.map((e) => ({ id: "nm_" + e, cat: "nightmare", ep: e, ok: (a) => !!(a.nm && a.nm.bossClears[e]) })),
    { id: "end_endless25", cat: "endgame", ok: (e) => e.modes.endless.best.deliveries >= 25 },
    { id: "end_endless50", cat: "endgame", ok: (e) => e.modes.endless.best.deliveries >= 50 },
    { id: "end_taGold", cat: "endgame", ok: (e) => Lt.every((a) => e.modes.ta.grades[a.id] != null && e.modes.ta.grades[a.id] <= 1) },
    { id: "end_daily7", cat: "endgame", ok: (e) => We(e, "dailyClear") >= 7 },
    { id: "end_rushGrand", cat: "endgame", ok: (e) => !!e.modes.rush.clears.grand },
    { id: "end_nmAll", cat: "endgame", ok: (e) => !!e.nm && e.nm.completed.every(Boolean) },
  ];
export const qt = { district: 10, monster: 100, upgrade: 8, skill: 60, evo: 20, package: 12, skin: 6 };
const ji = () => ({ key: "", ids: [], base: {}, claimed: {}, set: !1 });
export function Ni() {
  return {
    seq: 0,
    ids: [],
    hw: { stars: 0, mastery: 0 },
    runMax: { kills: 0 },
    codex: { skill: {}, evo: {}, pkg: {}, bossBest: {} },
    contracts: {},
    daily: ji(),
    weekly: ji(),
    event: { key: "", id: "", base: 0, claimed: 0 },
    pending: [],
    bookFull: !1,
  };
}
const kr = /^[a-z][A-Za-z0-9:_]{0,40}$/;
const ya = (e) => e && typeof e == "object" && !Array.isArray(e);
const Sa = (e, a = 1e12) => (typeof e == "number" && isFinite(e) && e >= 0 ? Math.min(a, Math.floor(e)) : 0);
export function yr(e, a) {
  const s = {};
  if (ya(e.tele)) {
    let o = 0;
    for (const d in e.tele)
      if (kr.test(d) && o++ < 300) {
        const m = Sa(e.tele[d]);
        m && (s[d] = m);
      }
    return s;
  }
  const i = {
    del: a.deliveries,
    kill: a.kills,
    elite: a.eliteKills,
    fail: a.failures,
    boss: a.bossKills,
    upgrade: a.upgrades,
    pkg70: a.pkg70,
    run: a.runs,
    "del:pkg:FRAGILE_ORDER": a.fragileDone,
    "del:pkg:HEAVY_PACKAGE": a.heavyDone,
    "del:mode:campaign": a.deliveries,
  };
  for (const o in i) Sa(i[o]) && (s[o] = Sa(i[o]));
  return s;
}
const qr = /^[A-Za-z0-9_:.-]{1,64}$/;
function Ts(e, a) {
  const s = ji(),
    i = new Set(a.map((o) => o.id));
  if (!ya(e)) return s;
  if (
    ((s.key = typeof e.key == "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.key) ? e.key : ""),
    (s.ids = Array.isArray(e.ids) ? [...new Set(e.ids.filter((o) => i.has(o)))].slice(0, 5) : []),
    ya(e.base))
  )
    for (const o in e.base) kr.test(o) && (s.base[o] = Sa(e.base[o]));
  return (
    ya(e.claimed) &&
      s.ids.forEach((o) => {
        e.claimed[o] === !0 && (s.claimed[o] = !0);
      }),
    (s.set = e.set === !0),
    s.key || ((s.ids = []), (s.base = {}), (s.claimed = {}), (s.set = !1)),
    s
  );
}
export function Sr(e, a, s) {
  const i = Ni(),
    o = ya(e) ? e : {};
  ((i.seq = Sa(o.seq)), (i.ids = Array.isArray(o.ids) ? o.ids.filter((v) => typeof v == "string" && v.length < 40).slice(-40) : []));
  const d = ya(o.hw) ? o.hw : null;
  ((i.hw = d ? { stars: Sa(d.stars, 720), mastery: Sa(d.mastery, 480) } : { stars: St(a), mastery: bt(a) }),
    (i.runMax.kills = Sa(ya(o.runMax) ? o.runMax.kills : 0, 1e6)));
  const m = ya(o.codex) ? o.codex : {};
  for (const [v, f] of [
    ["skill", s.skill],
    ["evo", s.evo],
    ["pkg", s.pkg],
  ])
    if (ya(m[v])) for (const S in m[v]) f.has(S) && m[v][S] && (i.codex[v][S] = 1);
  if (ya(m.bossBest)) {
    for (const v in m.bossBest)
      if (qr.test(v)) {
        const f = m.bossBest[v];
        typeof f == "number" && f > 0 && f < 1e4 && (i.codex.bossBest[v] = Math.round(f * 10) / 10);
      }
  }
  (ya(o.contracts) &&
    Ti.forEach((v) => {
      const f = Sa(o.contracts[v.id], 5);
      f && (i.contracts[v.id] = f);
    }),
    (i.daily = Ts(o.daily, Ot)),
    (i.weekly = Ts(o.weekly, Di)));
  const R = ya(o.event) ? o.event : {};
  return (
    typeof R.key == "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(R.key) &&
      Ba.some((v) => v.id === R.id) &&
      (i.event = { key: R.key, id: R.id, base: Sa(R.base), claimed: Sa(R.claimed, 3) }),
    Array.isArray(o.pending) &&
      (i.pending = o.pending
        .filter((v) => ya(v) && typeof v.k == "string" && /^[a-z]+:[A-Za-z0-9_:#.-]+$/.test(v.k) && a.ledger.grants[v.k] == null)
        .slice(0, 40)
        .map((v) => ({ k: v.k, r: Sa(v.r, 1e5), xp: Sa(v.xp, 1e3), t: typeof v.t == "string" ? v.t.slice(0, 40) : "" }))),
    (i.bookFull = o.bookFull === !0),
    i
  );
}
