import test from 'node:test'; import assert from 'node:assert/strict'; import { Bot, Game } from '../bot.mjs'; import { at } from '../helpers.mjs'; import { staffOnDuty } from '../../src/domain/staff.js';
test('oyuncu yalnız kapıyı açıp uyursa çalışanların geliri kilerle sınırlıdır; stok bitince durur', () => {
  const G = Game.create(77, 'idle'), b = new Bot(G, { staff: true }), S = G.S; while (S.rank < 5) b.runDays(1); const days = []; let opened = 0;
  for (let d = 0; d < 12; d++) {
    const g = S.gold; at(G, 'door_sign'); for (const id of Object.keys(S.staff)) if (S.staff[id] && !staffOnDuty(S, id)) G.cmd('shift', { id, on: true });
    if (G.cmd('setOpen', { open: true }).ok) opened++; for (let i = 0; i < 9000 && S.open; i++) G.tick(); at(G, 'bed'); const day = S.day; for (let i = 0; i < 6000 && S.day === day; i++) { if (i % 20 === 0) G.cmd('sleep'); G.tick(); }
    assert.equal(S.day, day + 1, 'gün biter'); days.push(S.gold - g);
  }
  console.log(`açılan gün ${opened}, kasa farkı ${days.join(',')}`); assert.ok(opened >= 1, 'en az bir gün gerçekten açıldı'); assert.ok(days.slice(-5).every((x) => x <= 0), 'gelir durur: ' + days);
});
