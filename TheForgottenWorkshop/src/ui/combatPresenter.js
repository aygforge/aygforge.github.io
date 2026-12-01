// CombatPresenter: replays committed domain events as a timed presentation (cards, numbers,
// lunges, hit flashes, banners, audio). It never decides outcomes: the display model is advanced
// from event payloads and re-synced to the authoritative RunState at the end of every batch.
import { t } from '../localization/i18n.js';
import { intentPreview } from '../combat/combatService.js';
import { energyCost } from '../cards/cardRegistry.js';
import { stacks } from '../combat/statusRules.js';
import { getEnemyDef } from '../enemies/enemyRegistry.js';

export function displayFromRun(run) {
  const c = run.combat;
  const inst = (uid) => { const i = c.cards[uid]; return { uid, defId: i.defId, upgrade: i.upgrade || 0, cost: energyCost(i) }; };
  return {
    turn: c.turn,
    phase: c.status === 'active' ? c.phase : 'ended',
    status: c.status,
    player: { hp: run.player.hp, maxHp: run.player.maxHp, block: c.player.block, energy: c.player.energy, maxEnergy: c.player.maxEnergy, thread: c.player.thread, threadMax: c.rules.threadMax, statuses: { ...c.player.statuses } },
    piles: { draw: c.piles.draw.length, discard: c.piles.discard.length, exhaust: c.piles.exhaust.length },
    hand: c.piles.hand.map(inst),
    enemies: c.enemies.map((e) => ({ uid: e.uid, defId: e.defId, hp: e.hp, maxHp: e.maxHp, block: e.block, alive: e.alive, statuses: { ...e.statuses }, intent: intentPreview(run, e.uid) })),
    helpers: c.helpers.map((x) => ({ uid: x.uid, defId: x.defId, hp: x.hp, maxHp: x.maxHp, alive: x.alive })),
    mods: { attackBonus: stacks(c.player.statuses, 'taut'), attackMult: stacks(c.player.statuses, 'slack') ? 0.75 : 1 },
  };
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
      if (this.log.length > 200) this.log.shift();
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
          d.turn = ev.turn; d.phase = 'player'; d.player.energy = ev.energy; d.player.block = 0;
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
            this.stage.hit(ev.target, Math.min(1, ev.amount / 10));
            if (ev.dmgType === 'cut' && ev.source === 'player') this.hud.slash(ev.target);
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
          if (attacks) { this.stage.lunge(ev.enemy, true); this.audio.play('enemy_whoosh'); }
          await this.#wait(attacks ? 300 : 380);
          break;
        }
        case 'enemy:defeated': {
          const e = d.enemies.find((x) => x.uid === ev.target);
          if (e) { e.alive = false; e.hp = 0; e.intent = null; }
          this.stage.defeat(ev.target);
          this.audio.play('enemy_defeat');
          this.hud.renderEnemies();
          await this.#wait(450);
          break;
        }
        case 'healed': { const a = actorOf(ev.target); if (a) a.hp = ev.hpAfter; this.hud.renderPlayer(); break; }
        case 'hp:lost': { const a = actorOf(ev.target); if (a) a.hp = ev.hpAfter; const p = this.hud.screenOf(ev.target); this.hud.float(p.x, p.y, `-${ev.amount}`, 'player'); this.hud.renderPlayer(); await this.#wait(220); break; }
        case 'hand:discarded':
          d.hand = [];
          d.piles.discard += ev.discarded.length;
          d.piles.exhaust += ev.exhausted.length;
          this.hud.renderHand(); this.hud.renderPiles();
          this.audio.play('card_discard');
          await this.#wait(250);
          break;
        case 'card:created':
          d.piles[ev.pile] = (d.piles[ev.pile] || 0) + 1;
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
