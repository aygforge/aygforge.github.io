'use strict';
/* =====================================================================
   Winter Fest 2027 — SAHNELER ve mevcut sistemlere bağlantılar
     • WinterTown  : ayrı Yılbaşı Kasabası (winter_town_2027) — mevcut kasabaya hiçbir görsel değişiklik yapılmaz
     • WinterBay   : Kar Tanesi Koyu (3 nokta) — mevcut olta mini oyunu (Fishing) aynen kullanılır, mode 'event'
     • Kasaba      : liman rampası, festival ve mağaza evreleri
     • Balıkçılık  : etkinlik noktalarında tür seçimi, hediye/gizli balık zarı, yakalama kaydı (normal noktalara etkisi yok)
     • Kozmetik    : şapka/portre çizimi, şeker kamışı olta görünümü
   ===================================================================== */
(() => {
  const W = WinterFest, SE = SeasonalEvents, CFG = W.CFG, A = WF27_ASSETS, ET = CFG.eventTown;
  const evSpot = pc => !!(pc && W.isSpot(pc.spotId));

  /* ================= balıkçılık bağlantıları ================= */
  const F = Fishing;
  { const _w = Selector.weights.bind(Selector);
    Selector.weights = function (spotId, o) {
      const sp = SPOTS[spotId]; if (!sp || !sp.event) return _w(spotId, o); o = o || {};
      if (o.auto) return { list: [], total: 0, baseTotal: 0 };   // otomatik olta etkinlik noktalarında çalışmaz
      const list = [];
      for (const fid in sp.weights) { const f = FISH[fid]; if (o.rodPower != null && f.power > o.rodPower + 1) continue;
        const fac = { band: !o.band ? 1 : (f.preferred_cast_band === o.band ? BAND_MATCH : ((f.preferred_cast_band === 'mid' || o.band === 'mid') ? 1 : BAND_MISS)) };
        list.push({ id: fid, base: sp.weights[fid], fac, w: sp.weights[fid] * fac.band }); }
      const total = sum(list.map(x => x.w)); list.forEach(x => x.p = total > 0 ? x.w / total : 0);
      return { list, total, baseTotal: sum(Object.values(sp.weights)) };
    }; }
  { const _tr = Trophy.roll.bind(Trophy); Trophy.roll = function (pc) { return evSpot(pc) ? null : _tr.apply(this, arguments); };
    const _oc = Opp.consume.bind(Opp); Opp.consume = function (pc) { return evSpot(pc) ? null : _oc.apply(this, arguments); };
    const _or = Opp.roll.bind(Opp); Opp.roll = function (pc) { if (evSpot(pc)) return; return _or.apply(this, arguments); }; }
  { const _cc = F.canCast.bind(F);
    F.canCast = function (atRelease) { if (this.ctx && W.isSpot(this.ctx.spotId()) && !W.earning()) return { ok: false, code: 'closed', msg: _t('wf27.closed') }; return _cc(atRelease); }; }
  /* etkinlik noktaları "ziyaret edilen av noktası/bölge" başarımlarına sayılmaz */
  let castGuard = null;
  { const _rel = F.releaseCast.bind(F);
    F.releaseCast = function () {
      const sid = this.ctx && this.ctx.spotId(); if (!W.isSpot(sid)) return _rel();
      const before = S.pendingCast; castGuard = { had: !!S.stats.regionsVisited.sakin_liman };
      try { _rel(); } finally { delete S.stats.spotsVisited[sid]; if (!castGuard.had) delete S.stats.regionsVisited.sakin_liman; castGuard = null; }
      if (S.pendingCast && S.pendingCast !== before) { W.Quests.visit(sid); Save.soon(); }
    };
    const _ach = Ach.check.bind(Ach);
    Ach.check = function () { if (S && S.stats) { for (const id of W.SPOT_IDS) delete S.stats.spotsVisited[id]; if (castGuard && !castGuard.had) delete S.stats.regionsVisited.sakin_liman; } return _ach.apply(this, arguments); }; }
  { const _hook = F.hook.bind(F); F.hook = function () { const pc = S.pendingCast; if (evSpot(pc)) W.Fish.onBite(pc); return _hook(); }; }
  { const _succ = F.success.bind(F);
    F.success = function () {
      const pc = S.pendingCast; if (!evSpot(pc)) return _succ();
      const fid = pc.fish, size = pc.size; let res = null;
      Tx.run('wf27Catch', () => {
        if (fid === W.GIFT) { W.Gifts.caught(); res = { gift: true }; }
        else { const ev = W.Fish.record(fid, size, pc.spotId); const rec = { isNew: ev.isNew, isRecord: ev.isRecord }; const where = Inv.place(Inv.manualOrder(), fid); res = { fid, size, rec, where, ev }; if (!where) S.pendingCatch = { fid, size, rec, wf27: ev }; }
        S.pendingCast = null; return { ok: true };
      });
      this.v4 = null; this.holding = false; this.lastOutcome = 'catch';
      if (!res) { this.phase = 'READY'; return; }
      const fp = this.fishPos || { x: this.bob ? this.bob.tx : 300, y: this.ctx.surf + 10 };
      this.splash(fp.x, this.ctx.surf, 18); this.ripple(fp.x);
      if (res.gift) {
        this.phase = 'OUTCOME'; this.t = 0; this.fishPos = null; Sound.sfx('record');
        this.say(_t('wf27.gift_caught', [W.st().gifts.held]), 2.8); this.pop(_t('wf27.gift_pop'), '#ffe070', 1.8);
        if (navigator.vibrate) try { navigator.vibrate([40, 40, 40]); } catch (e) { }
        return;
      }
      const tip = this.ctx.tip();
      this.jump = { t: 0, x0: fp.x, y0: fp.y, x1: tip[0] - 8, y1: tip[1] - 6, fid };
      this.phase = res.where ? 'CATCH_RESULT' : 'STORAGE_DECISION'; this.t = 0;
      Sound.sfx(res.rec.isNew || res.ev.secretFirst ? 'record' : 'catch');
      const c = { fid, size, rec: res.rec, where: res.where, wf27: res.ev };
      const big = !res.where || res.rec.isNew || res.ev.secretFirst || size.cls === 'exceptional' || Tempo.cur() === 'classic';
      this.resQ = { token: ++this.resTok, c, storage: !res.where, big, shown: false };
      if (res.ev.pts) this.pop(_t('wf27.gain', [res.ev.pts, res.ev.sf, res.ev.orn]), '#bfe8ff', 2);
      if (res.ev.secretFirst) Bus.toast(_t('wf27.santa_found'), 'ach', 'wf27_star');
    }; }

  /* ================= kozmetik çizim kancaları ================= */
  { const _dh = drawHat; drawHat = function (pb, id, ox, oy) { const f = A.HAT_FN[id]; if (f) return f((x, y, c) => pb.set(ox + x, oy + y, c)); return _dh(pb, id, ox, oy); }; }
  { const _pp = portraitPB; portraitPB = function (look) { const pb = _pp(look); const f = A.HAT_PORTRAIT_FN[look.hat]; if (f) f(pb); return pb; }; }
  let playerDraw = false;
  { const _dp = drawPerson; drawPerson = function (g, look) { playerDraw = !!(S && look === S.player); return _dp.apply(this, arguments); }; }
  { const _dr = drawRod;
    drawRod = function (g, hx, hy, pose, tension, rodId, flip) {
      if (!playerDraw || flip || !S || !S.cosmetics || !S.cosmetics.wf27Rod) return _dr.apply(this, arguments);
      const i = Math.max(0, RODS.findIndex(r => r.id === rodId)); const keep = HARBOUR_RODS[i]; HARBOUR_RODS[i] = A.ROD_SKINS.wf27_candy_cane_rod;
      try { return _dr.apply(this, arguments); } finally { HARBOUR_RODS[i] = keep; }
    }; }

  // The same 34 px proximity test as all Town doors. No remote boarding.
  const T = Game.scenes.Town;
  const SHIP = { ...ET.berth, get name(){return _t(W.earning()?'wf27.ship.go':'wf27.ship.shop')},set name(v){},icon:'wf27_hub' };
  W.nearShip=()=>Game.sceneName==='Town' && T.p && Math.abs(T.p.x-SHIP.x)<20;
  W.drawShip=(g,cam,t)=>{if(TOWN_DOORS.includes(SHIP)) PartyShip.draw(g,cam,t)};
  function syncShip(){
    const i=TOWN_DOORS.indexOf(SHIP);
    if(W.visible()){if(i<0)TOWN_DOORS.push(SHIP)}
    else {
      if(i>=0)TOWN_DOORS.splice(i,1);
      if(T.near===SHIP)T.near=null;
      PartyShip.release();
    }
  }
  const enter=T.enter.bind(T), interact=T.interact.bind(T);
  T.enter=function(prm){
    syncShip();this.move=0;
    if(S.scene==='WinterTown'||S.scene==='WinterBay'){S.scene='Town';S.townX=SHIP.x}
    enter(prm);
  };
  T.interact=function(d){
    d=d||this.near;
    if(d!==SHIP)return interact(d);
    if(!W.nearShip()||!W.visible())return;
    this.input(0);this.target=this.onArrive=null;
    Sound.sfx('door');UI.openPanel(W.earning()?'ShipTravel':'WF27Shop');
  };
  W.returnToPort=()=>{
    S.townX=SHIP.x;go('Town',{});Save.now()
  };
  W.findShip=()=>{
    if(Game.sceneName!=='Town'||!W.visible())return;
    UI.closePanel();T.input(0);
    if(W.nearShip())T.interact(SHIP);
    else T.walkTo(SHIP.x,()=>T.interact(SHIP));
  };

  /* ================= Yılbaşı Kasabası ================= */
  const PTS = ET.points;
  const BLD={winter_return_gate:'gate',winter_quest_board:'board',winter_shop_2027:'shop',
    winter_tournament_board:'tournament',winter_lost_gift_office:'office',winter_snowflake_bay:'dock'};
  const signs={
    gate:[44,108,'#753345'],board:[33,112,'#235750'],shop:[41,153,'#753345'],
    tournament:[33,130,'#253955'],office:[41,156,'#225552'],dock:[22,134,'#20465b']
  };
  function plaque(g,id,kind,x,top){
    const [dy,w,c]=signs[kind];
    const plate=Atlas.get('wf27:board:'+id+':'+I18N.lang,()=>{
      const p=new PB(w,22),str=_t('wf27.pt.'+id),sc=textWidth(str,2)<=w-12?2:1;
      Waterfront.box(p,0,0,w,21,c,'#272238',2);
      p.rect(3,2,w-6,1,light(c,.43));p.rect(3,18,w-6,1,dark(c,.34));
      for(const u of [3,w-5])p.rect(u,9,2,2,'#ffc667');
      drawText(p,str,Math.round((w-textWidth(str,sc))/2),sc===2?5:8,'#fff3ce',sc);return p;
    });
    g.drawImage(plate,Math.round(x-w/2),top+dy);
  }
  Game.scenes.WinterTown = {
    p: null, cam: 0, target: null, onArrive: null, near: null, move: 0, W: ET.width, G: ET.ground, PTS,
    enter(prm) {
      const pt = prm.at ? PTS.find(q => q.id === prm.at || q.action === prm.at) : null;
      this.p = { x: pt ? pt.x : PTS[0].x + 60, dir: 1, walkT: 0, moving: false }; this.target = null; this.onArrive = null; this.near = null; this.move = 0;
      Sound.setScene('town', 'sunny'); W.Quests.refresh(); W.st().visitedTown = (W.st().visitedTown || 0) + 1; UI.wf27TownBar(this);
    },
    exit() { },
    walkTo(x, cb) { this.target = clamp(x, 20, this.W - 20); this.onArrive = cb || null; },
    input(dir) { this.move = dir; if (dir) { this.target = null; this.onArrive = null; } },
    nearPt(x) { let best = null, bd = 1e9; for (const q of PTS) { const d = Math.abs(x - q.x); if (d < q.r && d < bd) { bd = d; best = q; } } return best; },
    update(dt) {
      const p = this.p; let v = 0;
      if (this.move) v = this.move * 96;
      else if (this.target != null) { const d = this.target - p.x; if (Math.abs(d) < 3) { this.target = null; const cb = this.onArrive; this.onArrive = null; p.x = Math.round(p.x); if (cb) cb(); } else v = Math.sign(d) * 110; }
      if (UI.modalOpen()) v = 0;
      p.moving = v !== 0; if (v) { p.dir = Math.sign(v); p.x = clamp(p.x + v * dt, 20, this.W - 20); p.walkT += dt; if (Math.floor(p.walkT * 8) !== Math.floor((p.walkT - dt) * 8) && Math.floor(p.walkT * 8) % 2 === 0) Sound.sfx('step'); }
      this.cam = clamp(Math.round(p.x - 300), 0, this.W - LW);
      const near = this.nearPt(p.x); if (near !== this.near) { this.near = near; UI.wf27TownBar(this); }
    },
    interact(pt) { pt = pt || this.near; if (!pt) return; Sound.sfx('door'); WF27UI.action(pt.action); },
    tap(x, y) { const wx = x + this.cam; const pt = this.nearPt(wx); if (pt) this.walkTo(pt.x, () => this.interact(pt)); else this.walkTo(wx); },
    render(g, dt) {
      // V5 yanlardan taşmadan ekranı kaplarken alttaki eylem alanını boş bırak.
      const frame=V5.view,cam=this.cam,G=Math.min(this.G,Math.floor(frame.y1-54)),t=Game.t;
      A.nightSky(g, LW, LH, t); A.aurora(g, LW, 40, t);
      g.drawImage(A.get('wf27_town_far'),-Math.round(cam*.2),G-210);
      A.street(g,cam,G);
      for(const pt of PTS){
        const x=pt.x-cam;
        if(x < -120 || x > LW+120)continue;
        const kind=BLD[pt.id],tree=pt.id==='winter_square';
        const spr=A.get(tree?'wf27_tree_s'+W.Tree.stage():'wf27_bld_'+kind);
        const h=tree?Math.min(spr.height,Math.floor(G-frame.y0-32)):spr.height;
        const w=tree?Math.round(h*spr.width/spr.height/2)*2:spr.width;
        const y=G-h+(kind==='dock'?26:2);
        g.drawImage(spr,x-w/2,y,w,h);
        if(!tree)plaque(g,pt.id,kind,x-(kind==='dock'?32:0),y);
        else {
          if(W.Tree.stage()===4){
            g.globalAlpha=.18+.12*Math.sin(t*2);g.fillStyle='#fffbc9';
            const sy=y+Math.round(17*h/spr.height);g.fillRect(x-1,sy-14,2,30);g.fillRect(x-15,sy,30,2);g.globalAlpha=1;
          }
          if(W.st().tree.celebrate)for(let i=0;i<14;i++){
            g.fillStyle=i%2?'#ffc65a':'#8effe1';g.fillRect(Math.round(x+Math.cos(t+i)*79),Math.round(y+120+Math.sin(t*1.3+i)*51),2,2);
          }
        }
      }
      for(const lx of [157,329,525,754,927,1134,1384])if(lx-cam>-14&&lx-cam<LW+14)g.drawImage(A.get('wf27_lamp'),lx-cam-10,G-84);
      for(const lx of [567,1169])if(lx-cam>-25&&lx-cam<LW+25)g.drawImage(A.get('wf27_snowman_big'),lx-cam-21,G-55);
      /* oyuncu */
      const p = this.p; const pose = p.moving ? 'walk' + (Math.floor(p.walkT * 8) % 4) : (Math.floor(t * 1.2) % 2 ? 'idle0' : 'idle1');
      drawPerson(g, S.player, pose, p.x - cam, G + 4, p.dir < 0);
      if(this.near) Waterfront.badge(g,this.near.x-cam,G-80+Math.round(Math.sin(t*3)*2),this.near.icon);
      A.snowfall(g, LW, LH, t);
    }
  };

  /* ================= Kar Tanesi Koyu ================= */
  const BAY_SURF = 236, STAND_X = 200, STAND_Y = BAY_SURF - 14;
  Game.scenes.WinterBay = {
    idx: 0, trans: 0, transDir: 0, tipPt: [0, 0], lastIdx: 0,
    enter(prm) {
      this.idx = prm.spot != null ? clamp(prm.spot | 0, 0, 2) : this.lastIdx; this.trans = 0; Sound.setScene('pier', 'sunny'); const self = this;
      Fishing.attach({ mode: 'event', surf: BAY_SURF, minCast: 40, maxCast: 320, spotId: () => W.SPOT_IDS[self.idx], tip: () => self.tipPt, moving: () => self.trans > 0 });
      UI.fishBar(this);
    },
    exit() { this.lastIdx = this.idx; },
    spotId() { return W.SPOT_IDS[this.idx]; },
    input(dir) { if (Fishing.phase === 'REELING') { Fishing.setTilt(dir); return; } Fishing.setTilt(0); if (dir) this.switchSpot(dir); },
    switchSpot(dir) { if (Fishing.phase !== 'READY' || this.trans > 0) return; const n = this.idx + dir; if (n < 0 || n > 2) return; this.trans = 1; this.transDir = dir; },
    update(dt) {
      if (this.trans > 0) { this.trans += dt; if (this.trans > 1.4 && this.trans - dt <= 1.4) { this.idx += this.transDir; this.lastIdx = this.idx; UI.fishBar(this); } if (this.trans > 2.2) this.trans = 0; }
      Fishing.update(dt);
    },
    render(g, dt) {
      const t = Game.t; A.nightSky(g, LW, BAY_SURF, t); A.aurora(g, LW, 30 + this.idx * 6, t);
      g.drawImage(A.get('wf27_bay_far'), -this.idx * 60, BAY_SURF - 140);
      A.bayLand(g,this.idx,t);
      A.iceWater(g, LW, BAY_SURF, LH, t,this.idx);
      g.drawImage(A.get('wf27_bay_spot' + this.idx), 0, STAND_Y - 140);
      // Aynı geçiş süresi ve konum değişimi. Karakter kıyı sınırında kalır.
      let sx=STAND_X;
      if(this.trans>0){
        const step=this.trans<1.4?(this.trans-1)/.4:(2.2-this.trans)/.8;
        sx+=Math.round(this.transDir*34*clamp(step,0,1));
      }
      const pose = this.trans > 0 ? 'walk' + (Math.floor(t * 8) % 4) : fishingPose(Fishing.phase, Fishing.t);
      drawPerson(g, S.player, pose, sx, STAND_Y, this.trans > 0 && (this.trans<1.4 ? this.transDir<0 : this.transDir>0));
      if (this.trans === 0) { const h = handPt(S.player, pose, sx, STAND_Y); this.tipPt = drawRod(g, h[0], h[1], pose, Fishing.rodBend(), S.gear.rod); }
      Fishing.render(g, 0);
      // Yalnızca hediye doğrudan OUTCOME'a geçer. Mevcut süre içinde suyun üstünde belirir.
      if(Fishing.phase==='OUTCOME'&&Fishing.lastOutcome==='catch'){
        const u=clamp(Fishing.t,0,1),x=Math.round(Fishing.bob?.tx??340);
        g.globalAlpha=Math.min(1,(1-u)*4);
        g.drawImage(A.get('wf27_lost_gift'),x-12,BAY_SURF-24-Math.round(28*Math.sin(u*2.15)));
        g.globalAlpha=1;
      }
      A.snowfall(g, LW, LH, t);
      if (this.trans > 0) { const a = this.trans < 1.4 ? clamp((this.trans - 0.9) / 0.5, 0, 1) : clamp(1 - (this.trans - 1.4) / 0.8, 0, 1); g.globalAlpha = a; g.fillStyle = '#0c1430'; g.fillRect(0, 0, LW, LH); g.globalAlpha = 1; }
      const sp = SPOTS[this.spotId()]; if (typeof V5 !== 'undefined' && V5.Loc) V5.Loc.set([REGION[CFG.fishingRegion.id].name, sp.name, _t('wf27.diff.' + sp.difficulty)].join(' · '));
      Fishing.renderHUD(g);
    }
  };
  /* konum etiketi (v5) koyda da görünsün */
  if (typeof V5 !== 'undefined' && V5.Loc) { const L = V5.Loc, _show = L.show.bind(L); L.show = function () { _show(); if (Game.sceneName === 'WinterBay' && this.el && this.text && !Game.photo && performance.now() - this.at < 1500) { this.el.style.display = ''; $('frame').classList.add('v5hasloc'); } }; }

  /* ================= etkinlik sonu ve kapı eşitlemesi ================= */
  let lastVis = null;
  function tick() {
    if (!S || (typeof QA !== 'undefined' && QA.silent)) return;
    try {
      syncShip(); const n = Game.sceneName;
      if ((n === 'WinterTown' || n === 'WinterBay') && !W.earning() && !Fishing.locked() && !UI.modal) { W.returnToPort(); UI.toastNow(_t('wf27.ended_return'), 'info', 'wf27_hub'); }
      const vis = SE.status(W.ID); if (vis !== lastVis) {
        lastVis = vis;
        if(UI.panel==='ShipTravel'&&!W.earning()){UI.closePanel();UI.toastNow(_t('wf27.closed'),'info')}
        else if(UI.panel==='WF27Shop'||UI.panel==='WinterFest')UI.renderPanel(true);
         if (Game.sceneName === 'Town' && Game.scene) UI.townBar(Game.scene); }
      if (W.earning()) W.Quests.refresh();
    } catch (e) { console.error('[WinterFest] tick', e); }
  }
  setInterval(tick, 1000);
  W.tick = tick; W.syncShip = syncShip; W.SHIP = SHIP; W.BAY_SURF = BAY_SURF;
})();
