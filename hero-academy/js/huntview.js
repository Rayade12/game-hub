// PROTOTYPE - NOT FOR PRODUCTION
// 사냥, on the screen: the field, the cats and monsters, the five skill buttons and the result.
'use strict';
const HUNT = {
  f: null, pay: null, gi: 0, floor: 0, speed: 1, auto: true, again: false, seen: null,
  /** Starts a ground, or a floor of the tower (then the ground gives the monsters). */
  start(gi, floor = 0, raid = null) {
    this.gi = gi; this.floor = floor; this.raid = raid; this.f = makeHunt(gi, rng, floor, raid); this.pay = null; this.payT = 0; this.freeze = this.calm = 0; this.seen = new Map(); ATTACK.clear(); SKILLFX.clear();
    fx.parts = []; fx.floats = []; fx.banner = null; state.mode = 'hunt'; events.push({ type: 'hunt', ground: gi, floor });
  },
  /** What the screen remembers of a unit: lunge, flash, how long it is down. */
  look(u) { if (!this.seen.has(u)) this.seen.set(u, { lunge: 0, flash: 0, gone: 0, glow: 0, inT: 0 }); return this.seen.get(u); },
  at(u) { const [x, y] = u.cat ? CAT_SLOTS[u.cls] : MOB_SLOTS[u.slot]; return { x, y }; },
  mid(u) { const p = this.at(u), [dx, dy] = u.cat ? this.dashAt(u) : [0, 0]; return { x: p.x + dx, y: p.y + dy - (u.big ? 150 : u.boss ? 105 : 60) }; },
  /** How far a cat is from its place: the assassin's skill, or a run up to swing. */
  dashAt(u) {
    const v = this.look(u); if (!(v.dash > 0) || !v.foe) return ATTACK.runAt(u);
    const p = this.at(u), q = this.at(v.foe), k = Math.min(1, (1 - v.dash) * 8, v.dash * 6); return [(q.x - (v.foe.big ? 195 : v.foe.boss ? 150 : 105) - p.x) * k, (q.y - p.y) * k];
  },
  leave() { if (!this.pay) { this.f.over = 'lose'; this.finish(); } },
  finish() {
    this.pay = this.raid ? payRaid(this.f) : this.floor ? payTower(this.f) : payHunt(this.f); this.payT = 0; fx.floats = []; SKILLFX.waits = []; for (const [, v] of this.seen) v.owed = 0; const p = this.pay;
    events.push({ type: 'huntEnd', win: p.win, gold: p.gold }); p.win ? sfx.win() : sfx.lose();
    if (p.win) { burst(W / 2, 260, '#ffd76a', 60, 420, 6); fx.flash = 0.2; fx.flashColor = '#fff3c0'; }
  },
  update(dt) {
    const f = this.f;
    if (this.pay) {
      this.payT += dt; SKILLFX.update(dt);
      if (this.payT < 0.5) return;
      const p = this.pay, more = p.win && this.gi < 9;
      if (this.raid) { if (btnClicked('hunt-back') || pressed('Enter') || pressed('Backspace')) { sfx.click(); RAID.leave(); backToHub(); } return; }
      if (this.floor) {
        const go = p.win ? p.floor + 1 : p.floor;
        if (btnClicked('hunt-back') || pressed('Backspace')) { sfx.click(); backToHub(); }
        else if (btnClicked('hunt-next') || pressed('Enter')) { sfx.click(); this.start(zoneOf(go), go); }
        else if (this.again && p.win && this.payT > (p.card ? 3 : 1.5)) this.start(zoneOf(go), go);
        return;
      }
      if (btnClicked('hunt-back') || pressed('Backspace')) { sfx.click(); backToHub(); }
      else if (more && btnClicked('hunt-next')) { sfx.click(); HUB.ground = this.gi + 1; this.start(this.gi + 1); }
      else if (btnClicked('hunt-again') || pressed('Enter')) { sfx.click(); this.start(this.gi); }
      else if (this.again && p.win && this.payT > 2.5) this.start(this.gi);
      return;
    }
    const speed = this.raid ? 1 : this.speed; // others fight along: one pace for all
    if (btnClicked('hunt-speed')) { this.speed = this.speed % 3 + 1; sfx.click(); }
    if (btnClicked('hunt-auto')) { this.auto = !this.auto; sfx.click(); }
    if (btnClicked('hunt-loop')) { this.again = !this.again; sfx.click(); }
    f.cats.forEach((u, i) => { if ((btnClicked('sk-' + i) || pressed('Digit' + (i + 1))) && u.hp > 0 && u.sk >= 1) u.want = true; });
    f.auto = this.auto; this.calm = Math.max(0, (this.calm || 0) - dt);
    if (this.freeze > 0) { this.freeze -= dt * speed; return; } // the heavy blow: everything holds its breath
    if (this.raid) RAID.update(dt); for (let i = 0; i < speed; i++) f.step(dt);
    for (const [, v] of this.seen) { v.lunge = Math.max(0, v.lunge - dt * 4); v.flash = Math.max(0, v.flash - dt * 5); v.glow = Math.max(0, v.glow - dt * 1.5); v.push = Math.max(0, (v.push || 0) - dt * 4.5); v.inT += dt; }
    for (const u of [...f.cats, ...f.mobs]) { const v = this.look(u); v.hold = Math.max(0, (v.hold || 0) - dt * speed); if (u.hp <= 0 && !v.hold) v.gone += dt; }
    for (const u of f.cats) { const v = this.look(u); v.dash = Math.max(0, (v.dash || 0) - dt * speed * 1.4); } SKILLFX.update(dt * speed); ATTACK.update(dt * speed);
    for (const e of f.log.splice(0)) this.show(e);
    if (f.over && !SKILLFX.waits.length && (this.endT = (this.endT || 0) + dt) > 0.7) { this.endT = 0; this.finish(); }
  },
  show(e) {
    if (e.k === 'wave') { fx.banner = null; this.waveT = state.t; this.f.mobs.forEach(m => this.look(m)); if (e.last) { shake(0.4); sfx.hurt(); } return; }
    const m = this.mid(e.u), v = this.look(e.u);
    if (e.k === 'ally') { v.flash = Math.max(v.flash, 0.6); v.push = Math.max(v.push || 0, 0.6); const q = { x: m.x + (vr() - 0.5) * 120, y: m.y + (vr() - 0.5) * 110 }; ATTACK.land(CAT[e.ally.c.id].cls, q, false); floatText(shortNum(e.n), q.x, q.y - 30, '#9fd6ff', 20); return; }
    if (e.k === 'hit' && e.sk && !e.seen) { // a skill's blow: its picture first, then the number
      SKILLFX.strike(e, m, e.sk - 1); e.seen = true; if (e.by.cls === 'assassin') this.look(e.by).foe = e.u;
      this.wait(e, v, SKILLFX.delay(e.by, e.sk - 1)); return;
    }
    if (e.k === 'hit' && e.by.cat && !e.seen) { e.seen = true; this.wait(e, v, ATTACK.start(e.by, e.u)); return; } // a plain attack: the move first
    if (e.k === 'die' && v.hold > 0 && !e.seen) { e.seen = true; SKILLFX.after(v.hold, () => this.show(e)); return; } // it falls when the blow is seen
    if (e.k === 'hit') {
      if (!e.by.cat || (e.sk && e.by.cls === 'archer' && !ATTACK.film(e.by, 'skill', 0))) this.look(e.by).lunge = 1; v.flash = 1; if (e.by.cat) v.due = Math.max(0, (v.due || 0) - e.n);
      floatText(shortNum(e.n), m.x + (vr() - 0.5) * 50, m.y - 10, e.u.cat ? '#ff8a8a' : e.big ? '#ffd76a' : '#fff', e.big ? 32 : 22);
      v.push = 1; if (e.by.cat && STYLE[e.by.cls].near) this.look(e.by).stick = tune.hit_stick;
      if (e.big && e.by.cls === 'assassin') this.heavy(0.45); else if (e.big) shake(0.12 * tune.hit_shake);
      if (!e.by.cat && !e.big) { const q = this.at(e.u); SKILLFX.hit(e.by.boss ? 'blunt' : 'claw', { x: q.x, y: q.y - 60 }, e.by.boss ? 0.9 : 0.7, { flip: true, on: e.u }); if (e.by.boss) shake(0.14 * tune.hit_shake); }
      if (!e.by.cat) HITSFX.play('thump'); else if (e.sk) HITSFX.play(STYLE[e.by.cls].hit); else ATTACK.land(e.by.cls, m, e.u.boss);
    } else if (e.k === 'heal' && !e.seen && this.prayT > 0) { // the number and the bar wait for the light
      e.seen = true; v.owed = (v.owed || 0) + e.n; SKILLFX.after(this.prayT, () => { v.owed = Math.max(0, v.owed - e.n); this.show(e); });
    } else if (e.k === 'heal') { floatText('+' + shortNum(e.n), m.x, m.y - 20, '#8dffa8', 24); const p = this.at(e.u); SKILLFX.play('bless', p.x, p.y + 6, { size: 0.75, rate: 1.4, alpha: 0.85, fade: 0.4 }); }
    else if (e.k === 'skill') { v.glow = 0.5; v.act = null; this.prayT = SKILLFX.cast(e.u, this.f) || 0; if (e.u.cls === 'priest') { if (this.prayT) { HITSFX.play('holy'); SKILLFX.after(tune.st_heal * 0.42, () => sfx.heal()); } else sfx.heal(); } else if (e.u.cls !== 'knight' && e.u.cls !== 'archer' && !(e.u.cls === 'assassin' && v.act)) HITSFX.play({ mage: 'magic', assassin: 'slash' }[e.u.cls]); }
    else if (e.k === 'smash') { v.lunge = 1; SKILLFX.play('slam', 312, 500, { back: true, size: 1.2 }); this.heavy(0.5); }
    else if (e.k === 'die') { if (e.u.cat) burst(m.x, m.y, '#8d86a0', 14, 280, 5); else SKILLFX.hit('poof', m, e.u.boss ? 1.9 : 0.95); if (e.u.boss) { this.calm = 0; this.heavy(0.6, 2); } if (!e.u.cat) sfx.coin(); else sfx.hurt(); }
  },
  /** A heavy blow: the screen shakes and the fight stops for a blink, at most twice a second. */
  heavy(s, n = 1) { shake(s * tune.hit_shake); HITSFX.play('boom'); if (this.calm > 0) return; this.calm = 0.5; if (!this.raid) this.freeze = tune.hit_stop * n; },
  /** Shows a blow d seconds later; until then the bar keeps what it will take. */
  wait(e, v, d) { v.hold = Math.max(v.hold || 0, d); v.due = (v.due || 0) + e.n; SKILLFX.after(d, () => this.show(e)); },
  draw() {
    const f = this.f, G = GROUNDS[this.gi]; if (this.floor) drawHall(this.floor); else drawField(this.gi); SKILLFX.draw(true);
    const foot = u => this.at(u).y + (u.cat ? this.dashAt(u)[1] : 0);
    if (this.raid) for (const a of RAID.allies) { const [x, y] = a.slot; drawCat(a.c.id, a.c.g, x + Math.sin(a.lunge * Math.PI) * 30, y + Math.sin(state.t * 3 + x) * 2, 112, { side: true }); }
    const units = [...f.cats, ...f.mobs].sort((a, b) => foot(a) - foot(b));
    for (const u of units) {
      const p = this.at(u), v = this.look(u), dead = u.hp <= 0 && !v.hold; if (dead && v.gone > 0.5) continue;
      const a = dead ? 1 - v.gone * 2 : 1, step = Math.sin(v.lunge * Math.PI) * 26, hit = (v.push || 0) ** 2, push = hit * tune.hit_push * (u.boss ? 0.5 : 1);
      if (u.cat) {
        const walk = f.mobs.some(m => m.hp > 0) ? 0 : Math.abs(Math.sin(state.t * 9 + p.x)) * 10;
        if (v.glow > 0) { ctx.save(); ctx.globalAlpha = v.glow * 0.6; ellipse(p.x, p.y - 60, 80, 90); ctx.fillStyle = HERO[u.cls].color; ctx.fill(); ctx.restore(); }
        // the assassin's skill: over to the enemy and back
        const [dx, dy] = this.dashAt(u), pose = v.dash > 0 ? null : ATTACK.pose(u);
        drawCat(u.id, starsOf(u.id), p.x + step + dx - push * 0.7, p.y + dy - walk + Math.sin(state.t * 3 + p.x) * 2, 150, { side: true, alpha: a, flash: v.flash * 0.6, rot: dead ? -v.gone : 0, pose });
        if (!dead && u.shield > 0) { ellipse(p.x + dx, p.y - 68 + dy, 74, 82); ctx.fillStyle = 'rgba(159,214,255,0.14)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(159,214,255,0.7)'; ctx.stroke(); }
      } else {
        const come = Math.max(0, 1 - v.inT * 2) * 260, s = u.big ? 300 : u.boss ? 210 : 112;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x - step + come + push, p.y); ctx.scale(1 - hit * 0.12, 1 + hit * 0.07); drawMonster(u.kind, 0, 0, s, state.t + p.x * 0.0033, { flash: v.flash * 0.5 }); ctx.restore();
        if (!dead && !u.big) bar(p.x + come - (u.boss ? 75 : 40), p.y + 12, u.boss ? 150 : 80, u.boss ? 13 : 9, Math.min(1, (u.hp + (v.due || 0)) / u.max), '#ff5a5a', '');
      }
    }
    for (const u of f.cats) if (u.hp > 0) { const p = this.at(u), [dx, dy] = this.dashAt(u); const hp = Math.max(0.02, (u.hp - (this.look(u).owed || 0)) / u.max); bar(p.x - 46 + dx, p.y + 12 + dy, 92, 10, hp, hp < 0.3 ? '#ff5a5a' : '#5fe07a', ''); }
    ATTACK.draw();
    SKILLFX.draw(false);
    // top: the ground, the waves, the time
    panel(20, 12, 300, 52, { r: 24 }); text(this.raid ? '협동 보스' : this.floor ? `탑 ${this.floor}층` : `${this.gi + 1}. ${G.name}`, 170, 39, 25, '#ffe08a');
    const end = f.waves.length - 1; if (this.raid) this.drawRaid(); else for (let i = 0; i <= end; i++) { const x = W / 2 - 100 + i * 50, on = i <= f.wave; if (i < end) { ctx.fillStyle = i < f.wave ? '#ffcf3a' : 'rgba(20,10,40,0.6)'; ctx.fillRect(x + 12, 34, 26, 8); } ellipse(x, 38, 12, 12); if (i < end || !on) { ctx.fillStyle = on ? '#ffcf3a' : '#3a2c58'; ctx.fill(); } else { ctx.fillStyle = '#ff5a5a'; ctx.fill(); } ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); }
    text(`${Math.max(0, Math.ceil(f.limit - f.t))}초`, 470, 39, 25, '#fff', 'center', { stroke: OUT });
    if (!this.raid) button('hunt-loop', 770, 14, 118, 48, this.floor ? '연속' : '반복', { size: 21, selected: this.again, color: this.again ? '#2e8a4a' : '#4a3a6a' });
    button('hunt-auto', 898, 14, 118, 48, '자동', { size: 21, selected: this.auto, color: this.auto ? '#2e8a4a' : '#4a3a6a' });
    if (!this.raid) button('hunt-speed', 1026, 14, 100, 48, '×' + this.speed, { size: 24, color: '#7a3cff' });
    // bottom: the five skills
    f.cats.forEach((u, i) => {
      const x = 190 + i * 185, y = 594, ready = u.sk >= 1 && u.hp > 0, h = HERO[u.cls];
      if (ready) buttons.push({ id: 'sk-' + i, x, y, w: 165, h: 112 });
      panel(x, y, 165, 112, { glow: ready ? h.color : null, border: ready ? h.color : '#5a4a78' });
      drawPortrait(u.id, x + 10, y + 12, 66, 66, starsOf(u.id), { dim: u.hp <= 0 ? 0.7 : 0 });
      text(CAT[u.id].name, x + 120, y + 28, 18, '#fff'); text(h.role, x + 120, y + 56, h.role.length > 4 ? 14 : 16, h.color);
      bar(x + 10, y + 88, 145, 14, u.sk, ready ? '#ffcf3a' : '#8a5cff', '');
    });
    if (state.t - this.waveT < 1.1) { const last = f.wave === end; text(last ? (this.raid ? GUARDS[this.gi][1] : this.floor ? (bigFloor(this.floor) ? GUARDS[this.gi][1] : '수호자!') : '우두머리!') : `${f.wave + 1} / ${end + 1}`, W / 2, 170, last ? 60 : 46, last ? '#ff7a6a' : '#fff', 'center', { stroke: OUT, lw: 9 }); }
    if (this.pay) this.drawPay();
  },
  /** The strengthening helpers a fight left, side by side from x. */
  drawMats(m, x, y) { for (const k of ['stone', 'luck', 'ward']) if (m && m[k]) { matIcon(k, x, y, 17); text('+' + m[k], x + 23, y + 1, 26, k === 'stone' ? '#9fd6ff' : k === 'luck' ? '#9fffb0' : '#ffe0b0', 'left'); x += m[k] > 9 ? 108 : 88; } },
  drawDrop(d, x, y, s) { drawGear(d.it, x, y, s); text(`${GRADES[d.it.g].name} ${gearName(d.it)}`, x + s + 12, y + s / 2 - 9, 20, GRADES[d.it.g].color, 'left'); text(gearFor(d.it) + ' · ' + gearText(d.it), x + s + 12, y + s / 2 + 14, 17, '#e8dcff', 'left'); },
  drawTowerPay() {
    const p = this.pay, y = 130; ctx.fillStyle = 'rgba(8,4,24,0.72)'; ctx.fillRect(-20, -20, W + 40, H + 40); panel(W / 2 - 320, y, 640, 450, { glow: p.win ? '#ffd76a' : '#ff6a6a' });
    text(p.win ? `${p.floor}층 돌파` : p.late ? '시간 초과' : `${p.floor}층 실패`, W / 2, y + 58, 50, p.win ? '#ffd76a' : '#ff8080', 'center', { stroke: '#2a0c46', lw: 7 });
    const go = p.win ? p.floor + 1 : p.floor;
    if (p.card) { drawHeroCard(p.card.id, W / 2 - 190, y + 100, 140, p.card.g, { glow: GRADES[p.card.g].color }); text(GRADES[p.card.g].name + ' 카드', W / 2 + 90, y + 160, 28, GRADES[p.card.g].color); coinIcon(W / 2 + 40, y + 222, 19); text('+' + p.gold.toLocaleString(), W / 2 + 68, y + 223, 32, '#ffd76a', 'left'); if (p.drop) this.drawDrop(p.drop, W / 2 + 10, y + 268, 60); this.drawMats(p.mats, W / 2 - 170, y + 338); }
    else if (p.win) { coinIcon(W / 2 - 50, y + 180, 26); text('+' + p.gold.toLocaleString(), W / 2 - 14, y + 181, 42, '#ffd76a', 'left'); }
    else { text('권장 전투력', W / 2 - 150, y + 160, 22, '#cdbbf0', 'left'); text(floorPower(p.floor).toLocaleString(), W / 2 + 150, y + 160, 26, '#fff', 'right'); text('우리 팀', W / 2 - 150, y + 204, 22, '#cdbbf0', 'left'); text(teamPower().toLocaleString(), W / 2 + 150, y + 204, 28, teamPower() >= floorPower(p.floor) ? '#8dffa8' : '#ff9a8a', 'right'); }
    button('hunt-back', W / 2 - 230, y + 366, 220, 60, '돌아가기', { color: '#4a3a6a', size: 23 }); const left = Math.max(0, Math.ceil((p.card ? 3 : 1.5) - this.payT));
    button('hunt-next', W / 2 + 10, y + 366, 220, 60, p.win ? `${go}층` + (this.again ? ` (${left})` : '') : '다시', { color: p.win ? '#2e8a4a' : '#7a3cff', size: 23 });
  },
  /** Over a co-op fight: the boss's health, and what every team has done. */
  drawRaid() {
    const f = this.f, u = f.mobs[0], hp = u ? Math.min(1, (u.hp + (this.look(u).due || 0)) / u.max) : 1; text(GUARDS[this.gi][1], 276, 92, 22, '#ffb0a0', 'left', { stroke: OUT });
    bar(440, 80, 620, 26, hp, '#ff5a5a', ''); text((hp > 0 ? Math.max(1, Math.round(hp * 100)) : 0) + '%', 750, 94, 19, '#fff', 'center', { stroke: OUT });
    const mine = HEROES.map(h => save.team[h.id]).sort((a, b) => huntPower(b) - huntPower(a))[0], rows = [{ me: true, c: { id: mine, g: starsOf(mine) }, d: f.dealt }, ...RAID.allies], most = Math.max(1, ...rows.map(r => r.d));
    rows.forEach((r, i) => { const y = 76 + i * 47; rr(16, y, 190, 43, 10); ctx.fillStyle = 'rgba(24,12,56,0.82)'; ctx.fill(); if (r.me) { ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd76a'; ctx.stroke(); }
      drawPortrait(r.c.id, 20, y + 3, 37, 37, r.c.g, { lw: 2 }); text(r.me ? '나' : r.ai ? 'AI' : '동료', 66, y + 14, 15, r.me ? '#ffe08a' : r.ai ? '#a99ccc' : '#8dffa8', 'left'); text(shortNum(r.d), 198, y + 14, 16, '#fff', 'right'); bar(66, y + 27, 132, 9, r.d / most, r.me ? '#ffcf3a' : '#5ab0ff', ''); });
  },
  drawRaidPay() {
    const p = this.pay, y = 130; ctx.fillStyle = 'rgba(8,4,24,0.72)'; ctx.fillRect(-20, -20, W + 40, H + 40); panel(W / 2 - 320, y, 640, 450, { glow: p.win ? '#ffd76a' : '#ff6a6a' });
    text(p.win ? '보스 처치' : p.late ? '시간 초과' : '보스 실패', W / 2, y + 58, 50, p.win ? '#ffd76a' : '#ff8080', 'center', { stroke: '#2a0c46', lw: 7 });
    if (p.gold) { coinIcon(W / 2 - 200, y + 138, 21); text('+' + p.gold.toLocaleString(), W / 2 - 168, y + 139, 34, '#ffd76a', 'left'); text('EXP', W / 2 + 30, y + 139, 22, '#9fd6ff', 'left'); text('+' + p.xp.toLocaleString(), W / 2 + 88, y + 139, 34, '#9fd6ff', 'left'); this.drawMats(p.mats, W / 2 - 120, y + 200); if (p.drop) this.drawDrop(p.drop, W / 2 - 150, y + 240, 66); }
    else drawMonster(GUARDS[this.gi][0], W / 2, y + 300, 180, state.t);
    text(`오늘 보상 ${p.left} / ${tune.rdDaily}`, W / 2, y + 340, 20, '#cdbbf0'); button('hunt-back', W / 2 - 130, y + 370, 260, 60, '돌아가기', { color: '#7a3cff', size: 24 });
  },
  drawPay() {
    if (this.raid) { this.drawRaidPay(); return; }
    if (this.floor) { this.drawTowerPay(); return; }
    const p = this.pay, y = 120; ctx.fillStyle = 'rgba(8,4,24,0.72)'; ctx.fillRect(-20, -20, W + 40, H + 40);
    panel(W / 2 - 400, y, 800, 470, { glow: p.win ? '#ffd76a' : '#ff6a6a' });
    text(p.win ? '사냥 성공' : p.late ? '시간 초과' : '사냥 실패', W / 2, y + 54, 48, p.win ? '#ffd76a' : '#ff8080', 'center', { stroke: '#2a0c46', lw: 7 });
    this.drawMats(p.mats, W / 2 + 130, y + 118); coinIcon(W / 2 - 330, y + 118, 19); text('+' + p.gold.toLocaleString(), W / 2 - 302, y + 119, 32, '#ffd76a', 'left');
    text('EXP', W / 2 - 110, y + 119, 22, '#9fd6ff', 'left'); text('+' + p.xp.toLocaleString(), W / 2 - 54, y + 119, 32, '#9fd6ff', 'left');
    p.ups.forEach((u, i) => {
      const x = W / 2 - 350 + i * 145, c = save.cats[u.id]; drawPortrait(u.id, x, y + 160, 120, 120, starsOf(u.id));
      text('Lv ' + levelOf(u.id), x + 60, y + 302, 22, u.up ? '#9fffb0' : '#fff'); if (u.up) text('▲' + u.up, x + 60, y + 178, 22, '#9fffb0', 'center', { stroke: OUT });
      bar(x, y + 320, 120, 16, u.full ? 1 : c.xp / xpNeed(c.lv), u.full ? '#ffcf3a' : '#5ab0ff', u.full ? '최고' : '');
    });
    if (p.opened) text('새 사냥터 열림 · ' + GROUNDS[this.gi + 1].name, p.drop ? W / 2 - 190 : W / 2, y + 366, 22, '#9fffb0');
    if (p.drop) this.drawDrop(p.drop, p.opened ? W / 2 + 60 : W / 2 - 130, y + 341, 48);
    const more = p.win && this.gi < 9, n = more ? 3 : 2, w = 220, x0 = W / 2 - (n * w + (n - 1) * 20) / 2;
    button('hunt-back', x0, y + 394, w, 58, '돌아가기', { color: '#4a3a6a', size: 22 });
    button('hunt-again', x0 + w + 20, y + 394, w, 58, this.again && p.win ? `다시 ${Math.max(0, Math.ceil(2.5 - this.payT))}` : '다시', { color: '#7a3cff', size: 22 });
    if (more) button('hunt-next', x0 + 2 * (w + 20), y + 394, w, 58, '다음 사냥터', { color: '#2e8a4a', size: 22 });
  },
};
const shortNum = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n));
/** A hunting ground's scenery: sky, two rows of far shapes, and the land the units stand on. */
function drawField(gi, x = 0, y = 0, w = W, h = H) {
  const G = GROUNDS[gi]; ctx.save(); ctx.beginPath(); ctx.rect(x - (w === W ? 20 : 0), y - (w === W ? 20 : 0), w + (w === W ? 40 : 0), h + (w === W ? 40 : 0)); ctx.clip();
  ctx.translate(x, y); ctx.scale(w / W, w / W); const hh = h * W / w, hz = hh * 0.48;
  const s = ctx.createLinearGradient(0, 0, 0, hz); s.addColorStop(0, G.sky[0]); s.addColorStop(1, G.sky[1]); ctx.fillStyle = s; ctx.fillRect(-20, -20, W + 40, hh + 40);
  ellipse(980, hz * 0.4, 52, 52); ctx.fillStyle = 'rgba(255,250,215,0.75)'; ctx.fill();
  const sharp = [1, 3, 5, 6, 7, 8, 9].includes(gi);
  for (const [k, dy, al] of [[0, -60, 0.45], [1, 0, 1]]) {
    ctx.globalAlpha = al; ctx.fillStyle = G.far; ctx.beginPath(); ctx.moveTo(-20, hz + 30);
    for (let i = 0; i <= 14; i++) { const px = i * 100 - 60 + k * 45, top = hz + dy - 30 - ((i * 53 + k * 31 + gi * 17) % 70); if (sharp) { ctx.lineTo(px, hz + dy + 10); ctx.lineTo(px + 50, top); } else ctx.quadraticCurveTo(px, top - 20, px + 50, hz + dy); }
    ctx.lineTo(W + 20, hz + 30); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1; const l = ctx.createLinearGradient(0, hz, 0, hh); l.addColorStop(0, G.land); l.addColorStop(1, '#140a24'); ctx.fillStyle = l; ctx.fillRect(-20, hz + 10, W + 40, hh);
  ctx.fillStyle = 'rgba(255,255,255,0.09)'; for (let i = 0; i < 46; i++) { const px = (i * 197 + gi * 61) % 1300, py = hz + 30 + (i * 83) % Math.max(40, hh * 0.35); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 5, py - 13); ctx.lineTo(px + 10, py); ctx.lineTo(px + 17, py - 9); ctx.lineTo(px + 21, py); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
