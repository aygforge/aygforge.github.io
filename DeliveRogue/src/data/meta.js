// data/meta.js — Phase 11 Meta Progression catalog (Master Prompt §14). Exact counts:
// career 100 levels / 7 ranks · daily 30 templates (3 per day) · weekly 25 templates (5 per week) · Delivery Board
// 12 contracts × 5 tiers = 60 · 60 milestones (19 legacy ids kept) · Courier Book 216 · 12 special events · 36 trophies.
// Every task / contract / milestone reads the canonical telemetry (`save.tele`, written once per settled run by
// systems/Meta.js) or real save state — never UI counters. Values without a master-prompt number are NEW DESIGN.
import { CHAPTERS, EPISODE_ORDER, EPISODE_KEY } from './chapters.js';
import { TIME_TRIALS } from './modes.js';

/* ------------------------------ helpers over a save ------------------------------ */
const T = (s, k) => (s.tele && s.tele[k]) || 0;
export const epDoneS = (s, k) => k <= 0 || !!s.bossClears[EPISODE_ORDER[k - 1]];
const pkgOpen = (s, id) => CHAPTERS.some(c => c.n <= s.unlocked && c.pkg === id);
const sum = a => a.reduce((x, y) => x + y, 0);
export const totalStars = s => sum(s.stars) + (s.nm ? sum(s.nm.stars) : 0);
export const totalMastery = s => Object.keys(s.mastery2).length + (s.nm ? Object.keys(s.nm.mastery2).length : 0);
export const evoCount = s => Object.keys((s.meta && s.meta.codex.evo) || {}).length;
export const skillCount = s => Object.keys((s.meta && s.meta.codex.skill) || {}).length;
export const garageTotal = s => sum(Object.values(s.garage));

/* ------------------------------ Courier Career ------------------------------ */
export const CAREER_MAX = 100;
/** 7 ranks (§14). */
export const RANKS = [
  { id: 'rookie', from: 1 }, { id: 'street', from: 10 }, { id: 'express', from: 20 }, { id: 'elite', from: 35 },
  { id: 'master', from: 50 }, { id: 'legendary', from: 75 }, { id: 'grandmaster', from: 100 },
];
export const rankOf = lvl => RANKS.reduce((r, x) => (lvl >= x.from ? x : r), RANKS[0]);
/** Level-up reward (auto-granted once per level, ledger `lvl:<n>`): 5 × level coins, +300 on a new rank. NEW DESIGN. */
export const levelReward = lvl => 5 * lvl + (RANKS.some(r => r.from === lvl && lvl > 1) ? 300 : 0);

/* ------------------------------ Daily (30) / Weekly (25) templates ------------------------------ */
// metric = telemetry key; avail(s) = content open, so no impossible task is ever assigned.
const multiOpen = s => s.unlocked >= 7; // local chapter 7 is the first multi-drop route
const always = () => true, boss1 = s => epDoneS(s, 1) || s.unlocked >= 12, mode = (k, ep) => s => epDoneS(s, ep);
export const DAILY_TEMPLATES = [
  { id: 'd_del3', m: 'del', n: 3, r: 200, avail: always },
  { id: 'd_del5', m: 'del', n: 5, r: 300, avail: always },
  { id: 'd_kill40', m: 'kill', n: 40, r: 250, avail: always },
  { id: 'd_kill80', m: 'kill', n: 80, r: 300, avail: s => s.unlocked >= 4 },
  { id: 'd_elite3', m: 'elite', n: 3, r: 250, avail: s => s.unlocked >= 7 },
  { id: 'd_pkg90', m: 'pkg90', n: 2, r: 250, avail: always },
  { id: 'd_pkg70', m: 'pkg70', n: 3, r: 200, avail: always },
  { id: 'd_fast', m: 'fast', n: 2, r: 250, avail: always },
  { id: 'd_star', m: 'star', n: 2, r: 300, avail: s => totalStars(s) < (s.nm && epDoneS(s, 10) ? 720 : 360) - 2 },
  { id: 'd_boss', m: 'boss', n: 1, r: 300, avail: boss1 },
  { id: 'd_hazard', m: 'hazardClear', n: 2, r: 250, avail: s => s.unlocked >= 3 },
  { id: 'd_nodmg', m: 'nodmg', n: 1, r: 300, avail: always },
  { id: 'd_hot', m: 'del:pkg:HOT_ORDER', n: 1, r: 250, avail: s => pkgOpen(s, 'HOT_ORDER') },
  { id: 'd_frozen', m: 'del:pkg:FROZEN_ORDER', n: 1, r: 250, avail: s => pkgOpen(s, 'FROZEN_ORDER') },
  { id: 'd_fragile', m: 'del:pkg:FRAGILE_ORDER', n: 1, r: 200, avail: s => pkgOpen(s, 'FRAGILE_ORDER') },
  { id: 'd_heavy', m: 'del:pkg:HEAVY_PACKAGE', n: 1, r: 200, avail: s => pkgOpen(s, 'HEAVY_PACKAGE') },
  { id: 'd_multi', m: 'multi', n: 1, r: 250, avail: multiOpen },
  { id: 'd_risky', m: 'risky', n: 2, r: 250, avail: always },
  { id: 'd_skills', m: 'skillPick', n: 6, r: 200, avail: always },
  { id: 'd_upgrade', m: 'upgrade', n: 1, r: 200, avail: s => garageTotal(s) < 160 },
  { id: 'd_endless', m: 'del:mode:endless', n: 3, r: 300, avail: mode('endless', 3) },
  { id: 'd_ta', m: 'del:mode:timeAttack', n: 1, r: 250, avail: mode('timeAttack', 1) },
  { id: 'd_daily', m: 'del:mode:daily', n: 1, r: 250, avail: mode('daily', 1) },
  { id: 'd_rush', m: 'rushStep', n: 1, r: 300, avail: mode('bossRush', 3) },
  { id: 'd_nm', m: 'del:mode:nightmare', n: 1, r: 300, avail: mode('nightmare', 10) },
  { id: 'd_coins', m: 'coinsRun', n: 500, r: 200, avail: always },
  { id: 'd_drops', m: 'drops', n: 4, r: 200, avail: always },
  { id: 'd_mastery', m: 'mastery', n: 1, r: 300, avail: s => s.stars.some(x => x >= 3) && totalMastery(s) < 480 },
  { id: 'd_vip', m: 'del:pkg:VIP_ORDER', n: 1, r: 250, avail: s => pkgOpen(s, 'VIP_ORDER') },
  { id: 'd_mystery', m: 'del:pkg:MYSTERY_ORDER', n: 1, r: 250, avail: s => pkgOpen(s, 'MYSTERY_ORDER') },
];
export const WEEKLY_TEMPLATES = [
  { id: 'w_del25', m: 'del', n: 25, r: 1000, avail: always },
  { id: 'w_del40', m: 'del', n: 40, r: 1500, avail: s => s.unlocked >= 6 },
  { id: 'w_kill400', m: 'kill', n: 400, r: 1200, avail: always },
  { id: 'w_elite20', m: 'elite', n: 20, r: 1200, avail: s => s.unlocked >= 7 },
  { id: 'w_boss3', m: 'boss', n: 3, r: 1500, avail: boss1 },
  { id: 'w_star10', m: 'star', n: 10, r: 1500, avail: s => totalStars(s) < (epDoneS(s, 10) ? 720 : 360) - 10 },
  { id: 'w_pkg90', m: 'pkg90', n: 10, r: 1000, avail: always },
  { id: 'w_fast', m: 'fast', n: 10, r: 1000, avail: always },
  { id: 'w_hazard', m: 'hazardClear', n: 10, r: 1000, avail: s => s.unlocked >= 3 },
  { id: 'w_nodmg', m: 'nodmg', n: 5, r: 1200, avail: always },
  { id: 'w_endless', m: 'del:mode:endless', n: 10, r: 1500, avail: mode('endless', 3) },
  { id: 'w_ta', m: 'del:mode:timeAttack', n: 3, r: 1000, avail: mode('timeAttack', 1) },
  { id: 'w_daily', m: 'del:mode:daily', n: 3, r: 1000, avail: mode('daily', 1) },
  { id: 'w_rush', m: 'rushStep', n: 3, r: 1200, avail: mode('bossRush', 3) },
  { id: 'w_nm', m: 'del:mode:nightmare', n: 5, r: 1500, avail: mode('nightmare', 10) },
  { id: 'w_mastery', m: 'mastery', n: 3, r: 1200, avail: s => s.stars.some(x => x >= 3) && totalMastery(s) < 477 },
  { id: 'w_upgrade', m: 'upgrade', n: 3, r: 800, avail: s => garageTotal(s) <= 157 },
  { id: 'w_coins', m: 'coinsRun', n: 3000, r: 1000, avail: always },
  { id: 'w_multi', m: 'multi', n: 5, r: 1000, avail: multiOpen },
  { id: 'w_skills', m: 'skillPick', n: 40, r: 800, avail: always },
  { id: 'w_risky', m: 'risky', n: 8, r: 1000, avail: always },
  { id: 'w_drops', m: 'drops', n: 20, r: 800, avail: always },
  { id: 'w_evo', m: 'evoGot', n: 2, r: 1200, avail: s => s.unlocked >= 4 },
  { id: 'w_pkgmix', m: 'del:pkg:STANDARD_ORDER', n: 5, r: 800, avail: s => pkgOpen(s, 'STANDARD_ORDER') },
  { id: 'w_hot', m: 'del:pkg:HOT_ORDER', n: 4, r: 1000, avail: s => pkgOpen(s, 'HOT_ORDER') },
];
export const DAILY_SET_BONUS = 250, WEEKLY_SET_BONUS = 1000, DAILY_XP = 20, WEEKLY_XP = 60;

/* ------------------------------ Delivery Board: 12 contracts × 5 tiers ------------------------------ */
const R1 = [250, 500, 1000, 2000, 4000];
const scaleR = f => R1.map(x => Math.round(x * f / 10) * 10);
export const CONTRACTS = [
  { id: 'pro', t: [10, 25, 50, 100, 250], r: R1, v: s => T(s, 'del') },
  { id: 'monster', t: [100, 250, 500, 1000, 2500], r: scaleR(0.9), v: s => Math.max(0, T(s, 'kill') - T(s, 'elite') - T(s, 'boss')) },
  { id: 'elite', t: [5, 15, 30, 75, 150], r: scaleR(0.9), v: s => T(s, 'elite') },
  { id: 'boss', t: [3, 10, 25, 50, 100], r: scaleR(1.2), v: s => T(s, 'boss') },
  { id: 'guardian', t: [5, 15, 30, 60, 100], r: scaleR(0.8), v: s => T(s, 'pkg90') },
  { id: 'speed', t: [5, 15, 30, 60, 100], r: scaleR(0.8), v: s => T(s, 'fast') },
  { id: 'hazard', t: [5, 15, 30, 60, 100], r: scaleR(0.8), v: s => T(s, 'hazardClear') },
  { id: 'stars', t: [12, 36, 120, 360, 720], r: scaleR(1), v: totalStars },
  { id: 'evo', t: [1, 5, 10, 15, 20], r: scaleR(1), v: evoCount },
  { id: 'endless', t: [5, 15, 30, 60, 100], r: scaleR(1), v: s => T(s, 'del:mode:endless') },
  { id: 'garage', t: [10, 30, 60, 100, 160], r: scaleR(0.8), v: garageTotal },
  { id: 'mastery', t: [5, 20, 60, 120, 480], r: scaleR(1.2), v: totalMastery },
];

/* ------------------------------ Special events (12, weekly calendar rotation) ------------------------------ */
// bonus: extra run coins (paid once with the run, ledger `evb:<runSeq>`) for runs matching `match`; task: 3 tiers.
// open(s): the event's content is reachable — otherwise the rotation moves on to the next open event.
const del = r => r.success;
export const EVENTS = [
  { id: 'coffeeFestival', bonus: 0.25, match: r => del(r) && r.ch.ep === 'COF', m: 'del:ep:COF', t: [3, 6, 10], open: always },
  { id: 'burgerMadness', bonus: 0.25, match: r => del(r) && r.ch.ep === 'BRG', m: 'del:ep:BRG', t: [3, 6, 10], open: s => epDoneS(s, 1) },
  { id: 'sushiWeek', bonus: 0.25, match: r => del(r) && r.ch.ep === 'SUS', m: 'del:ep:SUS', t: [3, 6, 10], open: s => epDoneS(s, 2) },
  { id: 'expressWeekend', bonus: 0.3, match: r => del(r) && r.stats.time <= r.ch.fast, m: 'fast', t: [3, 6, 10], open: always },
  { id: 'goldenDelivery', bonus: 0.2, match: del, m: 'coinsRun', t: [1000, 2500, 5000], open: always },
  { id: 'bossHunting', bonus: 0.5, match: r => del(r) && r.stats.bossKill, m: 'boss', t: [1, 3, 5], open: boss1 },
  { id: 'elementalMadness', bonus: 0.25, match: r => del(r) && hasElement(r), m: 'elemRun', t: [3, 6, 10], open: always },
  { id: 'perfectCourier', bonus: 0.25, match: r => del(r) && r.stats.pkgPct >= 0.9, m: 'pkg90', t: [3, 6, 10], open: always },
  { id: 'endlessMarathon', bonus: 0.5, match: r => del(r) && r.mode === 'endless', m: 'del:mode:endless', t: [5, 10, 20], open: s => epDoneS(s, 3) },
  { id: 'eliteInvasion', bonus: 0.25, match: r => del(r) && r.stats.eliteKills > 0, m: 'elite', t: [5, 12, 25], open: s => s.unlocked >= 7 },
  { id: 'mysteryFestival', bonus: 0.4, match: r => del(r) && !!(r.pkg && r.pkg.shownAs), m: 'del:pkg:MYSTERY_ORDER', t: [1, 3, 5], open: s => pkgOpen(s, 'MYSTERY_ORDER') },
  { id: 'nightmareWeek', bonus: 0.25, match: r => del(r) && r.mode === 'nightmare', m: 'del:mode:nightmare', t: [2, 5, 10], open: s => epDoneS(s, 10) },
];
export const EVENT_REWARDS = [400, 800, 1500];
export const ELEMENT_SKILLS = ['electric_card', 'frozen_payment', 'burning_receipt', 'toxic_payment'];
export function hasElement(r) { return (r.skills || []).some(k => ELEMENT_SKILLS.includes(k)); }

/* ------------------------------ Milestones (60 = 10 delivery, 10 combat, 10 boss, 8 garage/economy, 8 skill/evo, 8 endgame, 6 hidden) ------------------------------ */
// The 19 earlier ids (m_*) keep their id, name, reward and check (claim state carries over unchanged).
const EP_NAMES = { COF: ['m_coffee', 'Coffee District Fatihi', '🏆', 400], BRG: ['m_burger', 'Burger Fatihi', '🍔', 500], SUS: ['m_sushi', 'Suşi Ustası', '🍣', 600], DON: ['m_doner', 'Döner Efsanesi', '🥙', 700],
  DES: ['m_dessert', 'Şeker Kraliçesi', '🧁', 800], PIZ: ['m_pizza', 'Fırın Ustası', '🍕', 900], VEG: ['m_veg', 'Sera Bekçisi', '🥗', 1000], FSH: ['m_fish', 'Derin Deniz', '🐟', 1100], KUM: ['m_kumpir', 'Patates Generali', '🥔', 1200], TAC: ['m_taco', 'Kasırga Avcısı', '🌮', 1500] };
const EP_TEXT = { COF: 'Coffee District\'i tamamla', BRG: 'MegaBoyBurger\'ı tamamla', SUS: 'Asabi Sushi\'yi tamamla', DON: 'Dönerse Senindir\'i tamamla', DES: 'Çok Şeker Patisserie\'yi tamamla', PIZ: 'Ekşimaya\'yı tamamla', VEG: 'Fazla Yeşil\'i tamamla', FSH: 'Dümen Restoran\'ı tamamla', KUM: 'Kumpir Komutanlığı\'nı tamamla', TAC: 'Taco Tornado\'yu tamamla' };
const ms = (cat, id, name, text, icon, reward, check, hidden = false) => ({ cat, id, name, text, icon, reward, check, hidden });
export const MILESTONES = [
  // delivery 10
  ms('delivery', 'm_first', 'İlk Teslimat', 'İlk başarılı teslimatı yap', '📦', 50, s => s.stats.deliveries >= 1),
  ms('delivery', 'm_five', 'Mahallenin Kuryesi', '5 başarılı teslimat', '🛵', 100, s => s.stats.deliveries >= 5),
  ms('delivery', 'm_ten', 'Usta Kurye', '10 başarılı teslimat', '🏅', 200, s => s.stats.deliveries >= 10),
  ms('delivery', 'm_3star', 'Kusursuz Servis', 'İlk 3 yıldızlı bölüm', '⭐', 100, s => s.stars.some(x => x >= 3)),
  ms('delivery', 'm_ch7', 'Kahve Molası', '7. bölümün kilidini aç', '☕', 150, s => s.unlocked >= 7),
  ms('delivery', 'm_18', 'Yıldız Toplayıcı', 'Toplam 18 yıldıza ulaş', '🌟', 200, s => sum(s.stars) >= 18),
  ms('delivery', 'm_36', 'Kahve Efsanesi', 'Toplam 36 yıldıza ulaş', '👑', 500, s => sum(s.stars) >= 36),
  ms('delivery', 'd_50', 'Yolların Hakimi', 'Her modda toplam 50 teslimat', '🗺️', 400, s => T(s, 'del') >= 50),
  ms('delivery', 'd_250', 'Şehrin Kuryesi', 'Her modda toplam 250 teslimat', '🏙️', 1200, s => T(s, 'del') >= 250),
  ms('delivery', 'd_perfect', 'Sıfır Çizik', '10 paketi %100 sağlam teslim et', '🎁', 500, s => T(s, 'pkg100') >= 10),
  // combat 10
  ms('combat', 'm_elite', 'Elit Avcı', 'İlk elit düşmanı yen', '⚔️', 120, s => s.stats.eliteKills >= 1),
  ms('combat', 'c_kill100', 'Mutfak Temizliği', '100 düşman yen', '🧹', 150, s => T(s, 'kill') >= 100),
  ms('combat', 'c_kill500', 'Bölge Bekçisi', '500 düşman yen', '🛡️', 400, s => T(s, 'kill') >= 500),
  ms('combat', 'c_kill2000', 'Canavar Kabusu', '2000 düşman yen', '💥', 1200, s => T(s, 'kill') >= 2000),
  ms('combat', 'c_elite25', 'Elit Kıyıcı', '25 elit düşman yen', '🗡️', 500, s => T(s, 'elite') >= 25),
  ms('combat', 'c_elite100', 'Elit Efsanesi', '100 elit düşman yen', '🏹', 1200, s => T(s, 'elite') >= 100),
  ms('combat', 'c_untouch', 'Dokunulmaz', 'Hiç hasar almadan bir teslimat yap', '✨', 300, s => T(s, 'nodmg') >= 1),
  ms('combat', 'c_untouch10', 'Gölge Kurye', 'Hasar almadan 10 teslimat', '🌫️', 800, s => T(s, 'nodmg') >= 10),
  ms('combat', 'c_run30', 'Tek Kişilik Ordu', 'Tek koşuda 30 düşman yen', '🔥', 400, s => ((s.meta && s.meta.runMax.kills) || 0) >= 30),
  ms('combat', 'c_hazard25', 'Buhar Ustası', '25 tehlikeli rotayı bitir', '♨️', 500, s => T(s, 'hazardClear') >= 25),
  // boss 10 (each unique boss: district boss + delivery)
  ...EPISODE_ORDER.map(ep => { const [id, name, icon, reward] = EP_NAMES[ep]; return ms('boss', id, name, EP_TEXT[ep], icon, reward, s => !!s.episodes[EPISODE_KEY[ep]]); }),
  // garage / economy 8
  ms('garage', 'g_first', 'İlk Ayar', 'İlk garaj yükseltmesi', '🔧', 50, s => garageTotal(s) >= 1),
  ms('garage', 'g_10', 'Garaj Çırağı', '10 garaj seviyesi', '🛠️', 200, s => garageTotal(s) >= 10),
  ms('garage', 'g_50', 'Garaj Ustası', '50 garaj seviyesi', '⚙️', 600, s => garageTotal(s) >= 50),
  ms('garage', 'g_max1', 'Uzman Parça', 'Bir yükseltmeyi 20. seviyeye çıkar', '🔩', 500, s => Object.values(s.garage).some(v => v >= 20)),
  ms('garage', 'g_full', 'Full Garaj', 'Tüm garajı 160 seviyeye çıkar', '🏎️', 3000, s => garageTotal(s) >= 160),
  ms('garage', 'g_skin', 'Yeni Kıyafet', 'Bir görünüm satın al', '👕', 100, s => s.cosmetics.owned.length >= 2),
  ms('garage', 'g_fashion', 'Moda Kuryesi', '6 görünümün hepsi', '🕶️', 1000, s => s.cosmetics.owned.length >= 6),
  ms('garage', 'g_coins', 'Kumbara', 'Koşulardan toplam 10.000 jeton kazan', '💰', 500, s => T(s, 'coinsRun') >= 10000),
  // skill / evolution 8
  ms('skill', 's_evo1', 'İlk Evrim', 'Bir koşuda ilk evrimi al', '🧬', 150, s => evoCount(s) >= 1),
  ms('skill', 's_evo5', 'Evrimci', '5 farklı evrim keşfet', '🔬', 500, s => evoCount(s) >= 5),
  ms('skill', 's_evo10', 'Evrim Uzmanı', '10 farklı evrim keşfet', '🧪', 1000, s => evoCount(s) >= 10),
  ms('skill', 's_evo20', 'Evrim Ustası', '20 evrimin hepsini keşfet', '🌌', 2500, s => evoCount(s) >= 20),
  ms('skill', 's_sk20', 'Meraklı', '20 farklı yetenek seç', '📘', 200, s => skillCount(s) >= 20),
  ms('skill', 's_sk40', 'Bilge', '40 farklı yetenek seç', '📗', 500, s => skillCount(s) >= 40),
  ms('skill', 's_sk60', 'Ansiklopedi', '60 yeteneğin hepsini seç', '📚', 1500, s => skillCount(s) >= 60),
  ms('skill', 's_picks', 'Kararlı', 'Toplam 200 yetenek seçimi', '🎴', 400, s => T(s, 'skillPick') >= 200),
  // endgame 8
  ms('endgame', 'm_campaign', 'Efsane Kurye', '10 bölgenin tamamını bitir', '👑', 2500, s => EPISODE_ORDER.every(ep => !!s.episodes[EPISODE_KEY[ep]])),
  ms('endgame', 'e_endless10', 'Uzun Mesai', 'Tek Sonsuz zincirde 10 teslimat', '♾️', 800, s => !!s.modes && s.modes.endless.best.deliveries >= 10),
  ms('endgame', 'e_endless50', 'Sonsuz Efsanesi', 'Tek Sonsuz zincirde 50 teslimat', '🌀', 3000, s => !!s.modes && s.modes.endless.best.deliveries >= 50),
  ms('endgame', 'e_taGold', 'Kronometre', 'Zamana Karşı\'da bir Altın derece', '⏱️', 500, s => !!s.modes && Object.values(s.modes.ta.grades).some(g => g <= 1)),
  ms('endgame', 'e_rushGrand', 'Boss Maratonu', 'Büyük Boss Rush\'ı bitir', '🥊', 2500, s => !!s.modes && !!s.modes.rush.clears.grand),
  ms('endgame', 'e_nm', 'Kâbus Fatihi', 'Kâbus\'ta 10 bossun hepsini yen', '☠️', 3000, s => !!s.nm && EPISODE_ORDER.every(ep => s.nm.bossClears[ep])),
  ms('endgame', 'e_720', 'Mükemmeliyetçi', '720 yıldızın hepsi', '💫', 5000, s => totalStars(s) >= 720),
  ms('endgame', 'e_480', 'Gerçek Grandmaster', '480 ustalık hedefinin hepsi', '🎖️', 5000, s => totalMastery(s) >= 480),
  // hidden 6 (condition hidden until earned; never blocks progress)
  ms('hidden', 'h_clutch', 'Son Saniye', 'Süre bitmeden 3 sn içinde teslim et', '⌛', 300, s => T(s, 'clutch') >= 1, true),
  ms('hidden', 'h_lasthp', 'Kıl Payı', 'Canın %10 altındayken teslim et', '❤️‍🩹', 300, s => T(s, 'lastHp') >= 1, true),
  ms('hidden', 'h_naked', 'Çıplak Motor', 'Garajsız (0 seviye) bir bossu yen', '🛵', 600, s => T(s, 'nakedBoss') >= 1, true),
  ms('hidden', 'h_stubborn', 'İnatçı', '10 başarısız koşu', '🪨', 200, s => T(s, 'fail') >= 10, true),
  ms('hidden', 'h_pacifist', 'Barışçıl Kurye', '4. bölümden sonra hiç düşman yenmeden teslim et', '🕊️', 400, s => T(s, 'pacifist4') >= 1, true),
  ms('hidden', 'h_book', 'Arşivci', 'Kurye Kitabı\'nın 216 kaydının hepsi', '📜', 3000, s => !!s.meta && s.meta.bookFull === true, true),
];

/* ------------------------------ Trophy Room (36) ------------------------------ */
// 10 Restaurant Champions (normal boss + delivery), 10 Episode Grandmasters (36★ + 24 mastery; the 36-star reward badge
// shows on this slot), 10 Nightmare Champions, 6 endgame. Visual only, no stats, derived from real state (no extra state).
export const TROPHIES = [
  ...EPISODE_ORDER.map(ep => ({ id: 'champ_' + ep, cat: 'champion', ep, ok: s => !!s.bossClears[ep] })),
  ...EPISODE_ORDER.map(ep => ({ id: 'gm_' + ep, cat: 'grandmaster', ep, ok: s => !!s.grandmaster[ep], badge: s => !!s.starClaims[ep + ':36'] })),
  ...EPISODE_ORDER.map(ep => ({ id: 'nm_' + ep, cat: 'nightmare', ep, ok: s => !!(s.nm && s.nm.bossClears[ep]) })),
  { id: 'end_endless25', cat: 'endgame', ok: s => s.modes.endless.best.deliveries >= 25 },
  { id: 'end_endless50', cat: 'endgame', ok: s => s.modes.endless.best.deliveries >= 50 },
  { id: 'end_taGold', cat: 'endgame', ok: s => TIME_TRIALS.every(t => s.modes.ta.grades[t.id] != null && s.modes.ta.grades[t.id] <= 1) },
  { id: 'end_daily7', cat: 'endgame', ok: s => T(s, 'dailyClear') >= 7 },
  { id: 'end_rushGrand', cat: 'endgame', ok: s => !!s.modes.rush.clears.grand },
  { id: 'end_nmAll', cat: 'endgame', ok: s => !!s.nm && s.nm.completed.every(Boolean) },
];

/* ------------------------------ Courier Book: 216 entries ------------------------------ */
export const BOOK_PARTS = { district: 10, monster: 100, upgrade: 8, skill: 60, evo: 20, package: 12, skin: 6 };

/* ------------------------------ save state (defaults + validation, used by SaveManager) ------------------------------ */
const period = () => ({ key: '', ids: [], base: {}, claimed: {}, set: false });
export function metaDefaults() {
  return { seq: 0, ids: [], hw: { stars: 0, mastery: 0 }, runMax: { kills: 0 }, codex: { skill: {}, evo: {}, pkg: {}, bossBest: {} }, contracts: {},
    daily: period(), weekly: period(), event: { key: '', id: '', base: 0, claimed: 0 }, pending: [], bookFull: false };
}
const TELE_KEY = /^[a-z][A-Za-z0-9:_]{0,40}$/;
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const nonNeg = (v, max = 1e12) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0);
/** Telemetry counters; a save from before Phase 11 is seeded from its lifetime stats so contracts keep earlier progress. */
export function validateTele(r, stats) {
  const t = {};
  if (isObj(r.tele)) { let n = 0; for (const k in r.tele) if (TELE_KEY.test(k) && n++ < 300) { const v = nonNeg(r.tele[k]); if (v) t[k] = v; } return t; }
  const seed = { del: stats.deliveries, kill: stats.kills, elite: stats.eliteKills, fail: stats.failures, boss: stats.bossKills, upgrade: stats.upgrades, pkg70: stats.pkg70,
    run: stats.runs, 'del:pkg:FRAGILE_ORDER': stats.fragileDone, 'del:pkg:HEAVY_PACKAGE': stats.heavyDone, 'del:mode:campaign': stats.deliveries };
  for (const k in seed) if (nonNeg(seed[k])) t[k] = nonNeg(seed[k]);
  return t;
}
const ID = /^[A-Za-z0-9_:.-]{1,64}$/;
function vPeriod(r, list) {
  const p = period(), ids = new Set(list.map(x => x.id)); if (!isObj(r)) return p;
  p.key = typeof r.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.key) ? r.key : '';
  p.ids = Array.isArray(r.ids) ? [...new Set(r.ids.filter(x => ids.has(x)))].slice(0, 5) : [];
  if (isObj(r.base)) for (const k in r.base) if (TELE_KEY.test(k)) p.base[k] = nonNeg(r.base[k]);
  if (isObj(r.claimed)) p.ids.forEach(id => { if (r.claimed[id] === true) p.claimed[id] = true; });
  p.set = r.set === true; if (!p.key) { p.ids = []; p.base = {}; p.claimed = {}; p.set = false; }
  return p;
}
/** Phase 11 meta namespace. Damaged parts fall back to defaults (a damaged period is simply re-rolled; rewards stay ledger-guarded). */
export function validateMetaState(raw, d, known) {
  const m = metaDefaults(), r = isObj(raw) ? raw : {};
  m.seq = nonNeg(r.seq); m.ids = Array.isArray(r.ids) ? r.ids.filter(x => typeof x === 'string' && x.length < 40).slice(-40) : [];
  const hw = isObj(r.hw) ? r.hw : null;
  m.hw = hw ? { stars: nonNeg(hw.stars, 720), mastery: nonNeg(hw.mastery, 480) } : { stars: totalStars(d), mastery: totalMastery(d) };
  m.runMax.kills = nonNeg(isObj(r.runMax) ? r.runMax.kills : 0, 1e6);
  const c = isObj(r.codex) ? r.codex : {};
  for (const [k, set] of [['skill', known.skill], ['evo', known.evo], ['pkg', known.pkg]]) if (isObj(c[k])) for (const id in c[k]) if (set.has(id) && c[k][id]) m.codex[k][id] = 1;
  if (isObj(c.bossBest)) for (const id in c.bossBest) if (ID.test(id)) { const v = c.bossBest[id]; if (typeof v === 'number' && v > 0 && v < 1e4) m.codex.bossBest[id] = Math.round(v * 10) / 10; }
  if (isObj(r.contracts)) CONTRACTS.forEach(x => { const v = nonNeg(r.contracts[x.id], 5); if (v) m.contracts[x.id] = v; });
  m.daily = vPeriod(r.daily, DAILY_TEMPLATES); m.weekly = vPeriod(r.weekly, WEEKLY_TEMPLATES);
  const e = isObj(r.event) ? r.event : {};
  if (typeof e.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.key) && EVENTS.some(x => x.id === e.id)) m.event = { key: e.key, id: e.id, base: nonNeg(e.base), claimed: nonNeg(e.claimed, 3) };
  if (Array.isArray(r.pending)) m.pending = r.pending.filter(x => isObj(x) && typeof x.k === 'string' && /^[a-z]+:[A-Za-z0-9_:#.-]+$/.test(x.k) && d.ledger.grants[x.k] == null)
    .slice(0, 40).map(x => ({ k: x.k, r: nonNeg(x.r, 1e5), xp: nonNeg(x.xp, 1e3), t: typeof x.t === 'string' ? x.t.slice(0, 40) : '' }));
  m.bookFull = r.bookFull === true;
  return m;
}
