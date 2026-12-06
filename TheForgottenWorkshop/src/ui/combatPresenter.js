// CombatPresenter: replays committed domain events as a timed presentation (cards, numbers,
// lunges, hit flashes, banners, audio). It never decides outcomes: the display model is advanced
// from event payloads and re-synced to the authoritative RunState at the end of every batch.
import { t } from '../localization/i18n.js';
import { intentPreview } from '../combat/combatService.js';
import { energyCost } from '../cards/cardRegistry.js';
import { stacks } from '../combat/statusRules.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';
import { partDef } from '../salvage/partRules.js';
import { resourceMax } from '../combat/actorRules.js';

export function enemyView(run, e) {
  const def = getEnemyDef(e.defId);
  const resources = Object.fromEntries(Object.entries(e.resources || {}).map(([id, r]) => [id, { value: r.value, max: resourceMax(e, id) }]));
  return { uid: e.uid, defId: e.defId, role: e.role || def.role || 'normal', primary: e.primary !== false, hp: e.hp, maxHp: e.maxHp, block: e.block, alive: e.alive, statuses: { ...e.statuses }, intent: intentPreview(run, e.uid), parts: (e.parts || []).map((p) => partView(e, p)), resources, phase: e.phase || 1, phases: (def.phases || []).length + 1, flags: { ...(e.flags || {}) }, interceptor: e.interceptor ? e.interceptor.by : null };
}
const partView = (e, p) => { const pd = partDef(e.defId, p.partId); return { pid: p.pid, partId: p.partId, layer: pd.layer, hitRegion: pd.hitRegion, weak: pd.weak, state: p.state, durability: p.durability, maxDurability: p.maxDurability, progress: p.progress, resistance: p.resistance, exposed: !!p.exposed, loose: p.loose || 0, secured: !!p.secured, marks: stacks(p.statuses, 'carve_mark') }; };

/** Phase 06: the character's own HUD state (resource, Program Queue, Main Mechanism). */
export function characterView(run) {
  const c = run.combat;
  const res = c.rules.resource || 'thread';
  return {
    character: run.character || 'tailor', res, resValue: c.player[res] || 0, resMax: c.rules[`${res}Max`] ?? 0,
    program: (c.player.program || []).map((e) => ({ id: e.id, defId: e.defId, delay: e.delay, trigger: e.trigger, seq: e.seq, target: e.target })).sort((a, b) => a.delay - b.delay || a.seq - b.seq),
    mechanism: c.player.mechanism ? { ...c.player.mechanism } : null,
    turnPlays: c.player.turnPlays || 0,
  };
}

export function displayFromRun(run) {
  const c = run.combat;
  const inst = (uid) => { const i = c.cards[uid]; return { uid, defId: i.defId, upgrade: i.upgrade || 0, cost: energyCost(i) }; };
  return {
    turn: c.turn,
    phase: c.status === 'active' ? c.phase : 'ended',
    status: c.status,
    player: { hp: run.player.hp, maxHp: run.player.maxHp, block: c.player.block, energy: c.player.energy, maxEnergy: c.player.maxEnergy, thread: c.player.thread || 0, threadMax: c.rules.threadMax || 0, statuses: { ...c.player.statuses }, nextTurn: { ...(c.player.nextTurn || { draw: 0, energy: 0 }) }, ...characterView(run) },
    piles: { draw: c.piles.draw.length, discard: c.piles.discard.length, exhaust: c.piles.exhaust.length },
    hand: c.piles.hand.map(inst),
    enemies: c.enemies.map((e) => enemyView(run, e)),
    context: c.context || 'normal',
    helpers: c.helpers.map((x) => ({ uid: x.uid, defId: x.defId, hp: x.hp, maxHp: x.maxHp, alive: x.alive })),
    mods: { attackBonus: stacks(c.player.statuses, 'taut'), attackMult: stacks(c.player.statuses, 'slack') ? 0.75 : 1 },
  };
}

function partOf(d, pid) {
  for (const e of d.enemies) { const p = (e.parts || []).find((x) => x.pid === pid); if (p) return { e, p }; }
  return { e: null, p: null };
}

export class CombatPresenter {
  constructor({ hud, stage, audio, hands, getRun, settings, onShake }) {
    Object.assign(this, { hud, stage, audio, hands, getRun, settings, onShake });
    this.busy = false;
    this.queue = Promise.resolve();
    this.log = [];
  }

  #wait(ms) {
    const s = this.settings().animSpeed || 1;
    return new Promise((r) => setTimeout(r, ms / s));
  }

  sync() {
    const run = this.getRun();
    if (!run?.combat) return null;
    const d = displayFromRun(run);
    this.hud.setDisplay(d);
    return d;
  }

  /** Queue a batch; resolves when its presentation finished. */
  play(events, meta = {}) {
    const job = this.queue.then(() => this.#run(events, meta));
    this.queue = job.catch((e) => { console.error(e); this.busy = false; });
    return job;
  }

  async #run(events, meta) {
    this.busy = true;
    const d = this.hud.d || displayFromRun(this.getRun());
    const run = this.getRun();
    const actorOf = (id) => (id === 'player' ? d.player : d.enemies.find((e) => e.uid === id) || d.helpers.find((x) => x.uid === id));
    let dealt = [];
    const flushDeal = () => { if (dealt.length) { this.hud.renderHand({ deal: dealt }); dealt = []; } };
    for (const ev of events) {
      this.log.push(ev.type);
      if (this.log.length > 2000) this.log.shift(); // QA trace of presented events (bounded)
      switch (ev.type) {
        case 'combat:started': {
          const names = ev.enemies.map((e) => t(getEnemyDef(e.defId).locName));
          this.hud.banner(t('combat.encounter', { enemies: [...new Set(names)].join(', ') }));
          this.audio.play('combat_start');
          await this.#wait(650);
          break;
        }
        case 'turn:player':
          flushDeal();
          d.turn = ev.turn; d.phase = 'player'; d.player.energy = ev.energy; d.player.block = 0; d.player.nextTurn = { draw: 0, energy: 0 };
          this.hud.setDisplay(d);
          if (ev.turn > 1 || meta.cause !== 'start') { this.hud.banner(t('combat.your_turn')); this.audio.play('turn_bell'); await this.#wait(520); }
          break;
        case 'turn:enemy':
          d.phase = 'enemy';
          this.hud.setDisplay(d);
          this.hud.banner(t('combat.enemy_turn'), 'enemy');
          await this.#wait(600);
          break;
        case 'cards:drawn':
          for (const uid of ev.uids) {
            const i = run.combat?.cards[uid];
            if (!i) continue;
            d.hand.push({ uid, defId: i.defId, upgrade: i.upgrade || 0, cost: energyCost(i) });
            dealt.push(uid);
          }
          d.piles.draw = ev.draw;
          this.audio.play('card_draw');
          flushDeal();
          this.hud.renderPiles();
          await this.#wait(120 + ev.uids.length * 60);
          break;
        case 'pile:reshuffled':
          d.piles.draw = ev.count; d.piles.discard = 0;
          this.hud.renderPiles();
          this.audio.play('card_shuffle');
          await this.#wait(200);
          break;
        case 'card:played':
          d.hand = d.hand.filter((c) => c.uid !== ev.uid);
          d.player.energy = ev.energy; d.player.thread = ev.thread;
          this.hud.renderPlayer();
          this.audio.play('card_play');
          this.hands?.recoil(ev.cardType === 'attack' ? 'attack' : 'cast');
          await this.#wait(220);
          this.hud.renderHand();
          break;
        case 'card:moved':
          if (ev.to === 'discard' || ev.to === 'exhaust') d.piles[ev.to]++;
          this.hud.renderPiles();
          if (ev.to === 'exhaust' || ev.to === 'discard') this.hud.pulsePile(ev.to);
          if (ev.to === 'exhaust') this.audio.play('card_exhaust');
          break;
        case 'damage': {
          const tgt = actorOf(ev.target);
          if (tgt) { tgt.hp = ev.hpAfter; tgt.block = ev.blockAfter; }
          if (ev.sharedBy) { const hl = d.helpers.find((x) => x.uid === ev.sharedBy); if (hl) hl.hp = Math.max(0, hl.hp - ev.shared); }
          const pos = this.hud.screenOf(ev.target);
          if (ev.target === 'player') {
            this.hud.hurt();
            if (ev.hpLoss > 0) { this.hands?.recoil('hit'); this.onShake?.(0.8); }
            if (ev.blocked) this.hud.float(pos.x - 60, pos.y, `🛡${ev.blocked}`, 'block');
            this.hud.float(pos.x + (ev.blocked ? 30 : 0), pos.y, ev.hpLoss ? `-${ev.hpLoss}` : '0', 'player');
            if (ev.shared) this.hud.float(pos.x - 140, pos.y + 40, t('combat.helper_shared', { n: ev.shared }), 'status');
            this.audio.play(ev.hpLoss ? 'player_hurt' : 'block_hit');
          } else {
            const absorbed = !ev.hpLoss && ev.blocked > 0;
            this.stage.hit(ev.target, Math.min(1, ev.amount / 10), { type: ev.dmgType, blocked: absorbed, hits: ev.hits });
            if (absorbed) this.hud.typeFx(ev.target, 'absorb');
            else if (ev.source === 'player' || ev.dmgType) this.hud.typeFx(ev.target, ev.dmgType || 'neutral', { multi: ev.hits > 1 });
            if (ev.blocked) this.hud.float(pos.x - 30, pos.y - 20, `🛡${ev.blocked}`, 'block');
            this.hud.float(pos.x + 10, pos.y, ev.hpLoss ? String(ev.hpLoss) : '0');
            this.audio.play(ev.dmgType === 'cut' ? 'slash_cut' : ev.dmgType === 'thorns' ? 'thorns' : 'hit_impact');
          }
          this.hud.renderPlayer();
          this.hud.renderEnemies();
          await this.#wait(ev.hits > 1 ? 180 : 260);
          break;
        }
        case 'block:gained': {
          const a = actorOf(ev.target);
          if (a) a.block = ev.blockAfter;
          const p = this.hud.screenOf(ev.target);
          this.hud.float(p.x, p.y, `+${ev.amount}🛡`, 'block');
          this.audio.play('block_gain');
          this.hud.renderPlayer(); this.hud.renderEnemies();
          await this.#wait(200);
          break;
        }
        case 'block:cleared': { const a = actorOf(ev.target); if (a) a.block = 0; this.hud.renderEnemies(); break; }
        case 'status:applied': {
          const a = actorOf(ev.target);
          if (a) a.statuses[ev.status] = ev.total;
          const p = this.hud.screenOf(ev.target);
          this.hud.float(p.x, p.y - 30, `${t(`status.${ev.status}.name`)} ${ev.stacks > 0 ? '+' : ''}${ev.stacks}`, 'status');
          if (ev.status === 'taut' && ev.target === 'player') d.mods.attackBonus = ev.total;
          if (ev.status === 'slack' && ev.target === 'player') d.mods.attackMult = 0.75;
          this.audio.play(ev.kind === 'debuff' ? 'status_debuff' : 'status_buff');
          this.hud.renderPlayer(); this.hud.renderEnemies();
          await this.#wait(220);
          break;
        }
        case 'status:decayed': {
          const a = actorOf(ev.target);
          if (a) for (const ch of ev.changes) { if (ch.stacks > 0) a.statuses[ch.id] = ch.stacks; else delete a.statuses[ch.id]; }
          break;
        }
        case 'thread:changed': d.player.thread = ev.thread; this.hud.renderPlayer(); if (ev.delta > 0) this.audio.play('thread_gain'); break;
        case 'player:resource': {
          d.player.resValue = ev.value; d.player.resMax = ev.max;
          if (ev.res === 'thread') d.player.thread = ev.value;
          this.hud.renderPlayer();
          if (ev.res === 'windup' && ev.delta > 0) this.audio.play('wind_tick');
          if (ev.res === 'sharpness') this.audio.play(ev.delta > 0 ? 'sharpen' : 'dull');
          if (ev.overflow) { const p = this.hud.screenOf('player'); this.hud.float(p.x, p.y - 30, `+${ev.overflow} ✕`, 'status'); }
          break;
        }
        case 'program:added': {
          d.player.program = [...(d.player.program || []), { id: ev.entry.id, defId: ev.entry.defId, delay: ev.entry.delay, trigger: ev.entry.trigger, seq: ev.entry.seq, target: ev.entry.target }].sort((a, b) => a.delay - b.delay || a.seq - b.seq);
          this.hud.renderPlayer(); { const pp = this.hud.screenOf(ev.entry.target?.part || ev.entry.target?.enemy || 'player'); this.hud.float(pp.x, pp.y - 40, t('toast.program_set', { n: ev.entry.delay }), 'status'); }
          this.audio.play('program_set'); await this.#wait(160); break;
        }
        case 'program:ticked': {
          const m = new Map(ev.queue.map((x) => [x.id, x.delay]));
          for (const e of d.player.program || []) if (m.has(e.id)) e.delay = m.get(e.id);
          this.hud.renderPlayer(); break;
        }
        case 'program:executed': case 'program:fizzled': case 'program:cancelled': {
          d.player.program = (d.player.program || []).filter((x) => x.id !== ev.id);
          this.hud.renderPlayer();
          const p = this.hud.screenOf(ev.target || ev.part || 'player');
          const key = ev.type === 'program:executed' ? 'toast.program_fired' : ev.type === 'program:fizzled' ? 'toast.program_fizzled' : 'toast.program_cancelled';
          this.hud.float(p.x, p.y - 50, t(key), 'status');
          this.audio.play(ev.type === 'program:executed' ? 'program_fire' : 'program_fizzle');
          await this.#wait(ev.type === 'program:executed' ? 260 : 200); break;
        }
        case 'mechanism:changed': case 'mechanism:guarded': {
          if (ev.type === 'mechanism:changed' && d.player.mechanism) { d.player.mechanism.state = ev.state; d.player.mechanism.jams = ev.jams; }
          this.hud.renderPlayer();
          const p = this.hud.screenOf('player');
          this.hud.float(p.x, p.y - 40, t(ev.type === 'mechanism:guarded' ? 'toast.mech_guarded' : ev.state === 'jammed' ? 'toast.mech_jammed' : 'toast.mech_running'), ev.state === 'jammed' ? 'player' : 'status');
          this.audio.play(ev.state === 'jammed' ? 'mech_jam' : 'mech_repair');
          if (ev.state === 'jammed') this.onShake?.(0.25);
          await this.#wait(280); break;
        }
        case 'part:marked': case 'part:marks_cleared': {
          const { p } = partOf(d, ev.pid);
          if (p) p.marks = ev.type === 'part:marked' ? ev.marks : 0;
          const pos = this.hud.screenOf(ev.pid);
          if (ev.type === 'part:marked' && ev.added) { this.hud.float(pos.x, pos.y - 20, t('toast.marked', { n: ev.marks }), 'status'); this.audio.play('mark_carve'); }
          else if (ev.type === 'part:marks_cleared') this.hud.float(pos.x, pos.y - 20, t('toast.marks_cleared'), 'status');
          this.hud.renderEnemies(); await this.#wait(200); break;
        }
        case 'energy:changed': d.player.energy = ev.energy; this.hud.renderPlayer(); break;
        case 'helper:summoned': {
          d.helpers.push({ uid: ev.helper, defId: ev.defId, hp: ev.hp, maxHp: ev.hp, alive: true });
          this.stage.showHelper(ev.helper, ev.defId, 'helper_stitch_doll', run.pose);
          this.audio.play('helper_summon');
          this.hud.renderEnemies();
          await this.#wait(450);
          break;
        }
        case 'helper:repaired': { const hl = d.helpers.find((x) => x.uid === ev.helper); if (hl) hl.hp = ev.hpAfter; const p = this.hud.screenOf(ev.helper); this.hud.float(p.x, p.y, `+${ev.amount}`, 'heal'); this.audio.play('heal'); this.hud.renderEnemies(); await this.#wait(220); break; }
        case 'helper:acts': this.stage.lunge(ev.helper, false); this.audio.play('helper_snip'); await this.#wait(200); break;
        case 'helper:destroyed': { const hl = d.helpers.find((x) => x.uid === ev.helper); if (hl) hl.alive = false; this.stage.defeat(ev.helper); this.audio.play('helper_break'); this.hud.renderEnemies(); await this.#wait(300); break; }
        case 'enemy:acts': {
          const e = d.enemies.find((x) => x.uid === ev.enemy);
          this.hud.moveLabel(ev.enemy, t(`move.${ev.moveId}`));
          const attacks = e?.intent?.damage > 0;
          if (e) e.intent = null;
          this.hud.renderEnemies();
          if (attacks) { this.stage.lunge(ev.enemy, true); this.audio.play(this.audio.has?.(`atk_${getEnemyDef(e.defId).sfx}`) ? `atk_${getEnemyDef(e.defId).sfx}` : 'enemy_whoosh'); }
          if (ev.moveId === 'reassemble') { this.audio.play('reassemble'); this.hud.banner(t('boss.reassemble'), 'part'); }
          await this.#wait(attacks ? 300 : 380);
          break;
        }
        case 'enemy:defeated': {
          const e = d.enemies.find((x) => x.uid === ev.target);
          if (e) { e.alive = false; e.hp = 0; e.intent = null; }
          this.stage.defeat(ev.target);
          this.audio.play(e && getEnemyDef(e.defId).role === 'boss' ? 'boss_defeat' : 'enemy_defeat');
          this.hud.renderEnemies();
          await this.#wait(450);
          break;
        }
        case 'healed': { const a = actorOf(ev.target); if (a) a.hp = ev.hpAfter; this.hud.renderPlayer(); break; }
        case 'hp:lost': { const a = actorOf(ev.target); if (a) a.hp = ev.hpAfter; const p = this.hud.screenOf(ev.target); this.hud.float(p.x, p.y, `-${ev.amount}`, 'player'); this.hud.renderPlayer(); await this.#wait(220); break; }
        case 'hand:discarded': {
          const kept = ev.retained || [];
          this.hud.animateToPile(ev.discarded, 'discard');
          if (ev.exhausted.length) { this.hud.animateToPile(ev.exhausted, 'exhaust'); this.audio.play('card_exhaust'); }
          d.hand = d.hand.filter((c) => kept.includes(c.uid));
          d.piles.discard += ev.discarded.length;
          d.piles.exhaust += ev.exhausted.length;
          this.hud.renderHand(); this.hud.renderPiles();
          if (kept.length) { this.hud.markRetained(kept); this.audio.play('card_retain'); }
          if (ev.discarded.length) this.audio.play('card_discard');
          await this.#wait(kept.length ? 420 : 300);
          break;
        }
        case 'cards:discarded':
          this.hud.animateToPile(ev.uids, 'discard');
          d.hand = d.hand.filter((c) => !ev.uids.includes(c.uid));
          d.piles.discard += ev.uids.length;
          this.hud.renderHand(); this.hud.renderPiles();
          this.audio.play('card_discard');
          await this.#wait(300);
          break;
        case 'card:cost_changed': { const c = d.hand.find((x) => x.uid === ev.uid); if (c) c.cost = ev.cost; this.hud.renderHand(); break; }
        case 'modifier:next_turn': d.player.nextTurn = { draw: ev.draw, energy: ev.energy }; this.hud.renderPlayer(); break;
        case 'status:removed': { const a = actorOf(ev.target); if (a) delete a.statuses[ev.status]; const p = this.hud.screenOf(ev.target); this.hud.float(p.x, p.y - 30, `${t(`status.${ev.status}.name`)} ✕`, 'status'); this.hud.renderEnemies(); break; }
        case 'intent:revalidated': case 'intent:updated': {
          const e = d.enemies.find((x) => x.uid === ev.enemy);
          if (e && run.combat) { e.intent = intentPreview(run, ev.enemy); this.hud.renderEnemies(); }
          if (ev.type === 'intent:revalidated') { const p = this.hud.screenOf(ev.enemy); this.hud.float(p.x, p.y - 50, t('part.toast.intent_changed'), 'status'); await this.#wait(260); }
          break;
        }
        // ---------------------------------------------------------- Phase 04 generic contracts
        case 'enemy:summoned': {
          const e = run.combat?.enemies.find((x) => x.uid === ev.enemy);
          if (e && !d.enemies.some((x) => x.uid === ev.enemy)) d.enemies.push(enemyView(run, e));
          this.stage.addCombatActor?.(e, getEnemyDef(ev.defId), ev.by);
          this.hud.banner(t(getEnemyDef(ev.by ? run.combat.enemies.find((x) => x.uid === ev.by).defId : ev.defId).role === 'boss' ? 'boss.summon' : 'elite.recruit', { name: t(getEnemyDef(ev.defId).locName) }), 'part');
          this.audio.play(getEnemyDef(ev.defId).id === 'tin_recruit' ? 'recruit_summon' : 'bell_summon');
          this.hud.renderEnemies();
          await this.#wait(560);
          break;
        }
        case 'command:issued':
          this.hud.banner(t('elite.command'), 'enemy');
          this.audio.play('captain_command');
          this.stage.lunge(ev.by, true);
          await this.#wait(420);
          break;
        case 'ally:immediate':
          this.stage.lunge(ev.ally, true);
          this.hud.moveLabel(ev.ally, t(`move.${ev.moveId}`));
          await this.#wait(260);
          break;
        case 'support:dismissed': { const e = d.enemies.find((x) => x.uid === ev.target); if (e) { e.alive = false; e.intent = null; } this.stage.defeat(ev.target); this.hud.renderEnemies(); break; }
        case 'resource:changed': case 'resource:max': {
          const e = d.enemies.find((x) => x.uid === ev.actor);
          if (e) e.resources[ev.resource] = { value: ev.value, max: ev.max };
          if (ev.type === 'resource:changed' && ev.delta) { const p = this.hud.screenOf(ev.actor); this.hud.float(p.x + 40, p.y - 40, `${ev.delta > 0 ? '+' : ''}${ev.delta} ${t(`combat.${ev.resource}`)}`, 'status'); this.audio.play('collection_gain'); }
          this.hud.renderEnemies();
          if (ev.type === 'resource:changed') await this.#wait(220);
          break;
        }
        case 'boss:phase': {
          const e = d.enemies.find((x) => x.uid === ev.actor);
          if (e) e.phase = ev.phase;
          this.stage.setPhase?.(ev.actor, ev.phase, getEnemyDef(run.combat.enemies.find((x) => x.uid === ev.actor).defId).overlayByPhase || {});
          this.hud.banner(t('boss.phase2'), 'victory');
          this.audio.play('boss_phase');
          this.onShake?.(1);
          this.hud.renderEnemies();
          await this.#wait(900);
          break;
        }
        case 'flag:set': case 'flag:cleared': {
          const e = d.enemies.find((x) => x.uid === ev.actor);
          if (e) { if (ev.type === 'flag:set') e.flags[ev.flag] = true; else delete e.flags[ev.flag]; }
          if (ev.flag === 'perfect_order') { this.hud.banner(t(ev.type === 'flag:set' ? 'boss.perfect_order' : ev.reason === 'part' ? 'boss.perfect_cancelled' : 'move.perfect_order_execute'), 'enemy'); this.audio.play(ev.type === 'flag:set' ? 'perfect_prepare' : 'perfect_execute'); await this.#wait(500); }
          this.hud.renderEnemies();
          break;
        }
        case 'interceptor:set': { const e = d.enemies.find((x) => x.uid === ev.actor); if (e) e.interceptor = ev.by; this.audio.play('support_absorb'); this.hud.renderEnemies(); break; }
        case 'interceptor:absorbed': {
          const e = d.enemies.find((x) => x.uid === ev.actor); if (e) e.interceptor = null;
          const p = this.hud.screenOf(ev.by);
          this.hud.float(p.x, p.y - 30, t('boss.absorb', { name: t(getEnemyDef(run.combat.enemies.find((x) => x.uid === ev.by).defId).locName) }), 'status');
          this.audio.play('support_absorb');
          this.hud.renderEnemies();
          await this.#wait(260);
          break;
        }
        case 'interceptor:expired': { const e = d.enemies.find((x) => x.uid === ev.actor); if (e) e.interceptor = null; this.hud.renderEnemies(); break; }
        case 'block:reduced': { const a = actorOf(ev.target); if (a) a.block = ev.blockAfter; const p = this.hud.screenOf(ev.target); this.hud.float(p.x - 40, p.y, `🛡−${ev.amount}`, 'block'); this.audio.play('guard_break'); this.hud.renderPlayer(); await this.#wait(220); break; }
        case 'defeat:trigger': { const p = this.hud.screenOf(ev.actor); this.hud.float(p.x, p.y - 20, '♥', 'heal'); await this.#wait(200); break; }
        case 'part:repair_none': break;
        case 'part:damaged': {
          const { e, p } = partOf(d, ev.pid);
          if (p) { p.durability = ev.durability; }
          const pos = this.hud.screenOf(ev.pid);
          // part-only hit: localized mask flash + nudge, never the body HP flash
          if (p) this.stage.hitPart?.(ev.enemy, p.layer, { weak: ev.weak, type: ev.dmgType });
          this.hud.typeFx(ev.pid, ev.dmgType, { weak: ev.weak, part: true });
          this.hud.float(pos.x + 10, pos.y, ev.amount ? `⚙${ev.amount}` : '0', `part${ev.weak ? ' weak' : ''}`);
          if (ev.weak) this.hud.float(pos.x - 40, pos.y - 26, t('preview.weak'), 'status');
          this.audio.play(ev.dmgType === 'mechanical' ? 'hit_mechanical' : ev.dmgType === 'cut' ? 'slash_cut' : 'hit_impact');
          if (ev.amount) this.audio.play('part_damaged');
          void e;
          this.hud.renderEnemies();
          await this.#wait(240);
          break;
        }
        case 'part:broken': {
          const { e, p } = partOf(d, ev.pid);
          if (p) { p.state = 'broken'; p.durability = 0; p.secured = false; this.stage.setPartState(ev.enemy, p.layer, 'broken', { animate: true }); this.stage.breakChips?.(ev.enemy, p.layer); }
          this.hud.partBurst(ev.pid, 'broken');
          this.hud.banner(t('part.toast.broken', { part: t(`part.${ev.partId}.name`) }), 'part');
          this.audio.play('part_broken');
          this.onShake?.(0.4);
          void e;
          this.hud.renderEnemies();
          await this.#wait(520);
          break;
        }
        case 'part:dismantled': {
          const { p } = partOf(d, ev.pid);
          if (p) { p.progress = ev.progress; p.exposed = false; }
          const pos = this.hud.screenOf(ev.pid);
          this.hud.float(pos.x, pos.y, `🔧${ev.progress}/${ev.resistance}`, 'dismantle');
          this.audio.play('hit_mechanical');
          this.hud.renderEnemies();
          await this.#wait(240);
          break;
        }
        case 'part:removed': {
          const { p } = partOf(d, ev.pid);
          if (p) { p.state = 'removed'; p.exposed = false; p.secured = false; this.stage.setPartState(ev.enemy, p.layer, 'removed', { animate: true }); }
          this.hud.partBurst(ev.pid, 'removed');
          this.hud.banner(t(ev.pristine ? 'part.toast.removed_pristine' : 'part.toast.removed', { part: t(`part.${ev.partId}.name`) }), 'part');
          this.audio.play('part_removed');
          this.hud.renderEnemies();
          await this.#wait(600);
          break;
        }
        case 'part:exposed': case 'part:loosened': case 'part:secured': case 'part:secure_blocked': case 'part:repaired': {
          const { p } = partOf(d, ev.pid);
          if (p) {
            if (ev.type === 'part:exposed') p.exposed = true;
            if (ev.type === 'part:loosened') p.loose = ev.loose;
            if (ev.type === 'part:secured') p.secured = true;
            if (ev.type === 'part:secure_blocked') p.secured = false;
            if (ev.type === 'part:repaired') p.durability = ev.durability;
          }
          const pos = this.hud.screenOf(ev.pid);
          const key = { 'part:exposed': 'exposed', 'part:loosened': 'loosened', 'part:secured': 'secured', 'part:secure_blocked': 'secure_blocked', 'part:repaired': 'repaired' }[ev.type];
          this.hud.float(pos.x, pos.y - 20, t(`part.toast.${key}`), 'status');
          this.audio.play(ev.type === 'part:secure_blocked' || ev.type === 'part:secured' ? 'block_gain' : 'status_debuff');
          this.hud.renderEnemies();
          await this.#wait(240);
          break;
        }
        case 'card:created':
          if (ev.pile === 'hand') { const i = run.combat?.cards[ev.uid]; if (i) { d.hand.push({ uid: ev.uid, defId: i.defId, upgrade: i.upgrade || 0, cost: energyCost(i) }); dealt.push(ev.uid); flushDeal(); } }
          else d.piles[ev.pile] = (d.piles[ev.pile] || 0) + 1;
          this.hud.float(this.hud.root.clientWidth * 0.12, this.hud.root.clientHeight * 0.45, `+${t(`card.${ev.defId}.name`)}`, 'status');
          this.hud.renderPiles();
          await this.#wait(240);
          break;
        case 'combat:victory':
          d.phase = 'ended';
          await this.#wait(300);
          this.hud.banner(t('combat.victory'), 'victory');
          this.audio.play('victory');
          await this.#wait(1300);
          break;
        case 'combat:defeat':
          d.phase = 'ended';
          this.audio.play('defeat');
          this.hud.banner(t('combat.defeat'), 'enemy');
          await this.#wait(1200);
          break;
        default: break; // intent:planned, turn:end, draw:capped, reward:offered, run:defeated handled by sync/app
      }
    }
    flushDeal();
    this.sync();
    this.busy = false;
  }
}
