// data/quests.js — migrated verbatim from DeliveRogue.html (Phase 01 Core Migration).

/** Starter tasks (the 8 original Delivery Board tasks, kept with their claim state) — measured from cumulative save.stats. */
export const QUESTS = [
  { id: 'q_3del', text: '3 teslimat tamamla', stat: 'deliveries', target: 3, reward: 100 },
  { id: 'q_pkg70', text: 'Paketi en az %70 sağlam teslim et', stat: 'pkg70', target: 1, reward: 80 },
  { id: 'q_kills50', text: '50 düşman yen', stat: 'kills', target: 50, reward: 120 },
  { id: 'q_fragile', text: 'Bir Kırılgan Sipariş teslim et', stat: 'fragileDone', target: 1, reward: 100 },
  { id: 'q_3star', text: 'Bir bölümü 3 yıldızla bitir', stat: 'threeStarRuns', target: 1, reward: 120 },
  { id: 'q_heavy', text: 'Bir Ağır Sipariş teslim et', stat: 'heavyDone', target: 1, reward: 100 },
  { id: 'q_kills200', text: '200 düşman yen', stat: 'kills', target: 200, reward: 250 },
  { id: 'q_10del', text: '10 teslimat tamamla', stat: 'deliveries', target: 10, reward: 200 },
];
/** Milestones — Phase 11: 60 milestones in data/meta.js (the 19 earlier ids keep id / name / reward / check). */
export { MILESTONES } from './meta.js';
export const xpToNext = lvl => 100 + 60 * (lvl - 1);
