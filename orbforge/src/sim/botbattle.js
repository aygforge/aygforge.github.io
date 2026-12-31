import { stepBattle } from './combat.js';
export function runBattleObj(B) { let g = 0; while (!B.result && g++ < 6000) stepBattle(B); return B; }
