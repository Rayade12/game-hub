// PROTOTYPE - NOT FOR PRODUCTION
// ⑤ 영웅 축제: four short contests against three monster bots. Each contest gets faster as it
// runs; streaks of good hits build a combo; whoever trails overall gets a small boost.
'use strict';
GAMES.fest = (() => {
  const EVENTS = [
    { id: 'target', hero: 'archer', name: '과녁 맞히기', how: '과녁 누르기 · 가운데 = 높은 점수 · 놓침 = 콤보 끝', par: 40 },
    { id: 'block', hero: 'knight', name: '방패 막기', how: '공격 방향으로 방패 · ← → 또는 화면 왼쪽·오른쪽', par: 30 },
    { id: 'shadow', hero: 'assassin', name: '그림자 타이밍', how: '표시가 그림자 칸에 있을 때 누르기 · Space', par: 26 },
    { id: 'heal', hero: 'priest', name: '빠른 치유', how: '다친 동료 누르기 · 숫자 1~4 · 위험할 때 = 높은 점수', par: 42 },
  ];
  const BOTS = [{ name: '슬라임 퐁', mon: 'slime', color: '#ff6a8a' }, { name: '고블린 깍', mon: 'goblin', color: '#5ab0ff' }, { name: '박쥐 쉭', mon: 'bat', color: '#6fe08a' }];
  const AX = 30, AY = 86, AW = 990, AH = 610; // the contest area
  let g = null;

  function start(diff) {
    g = { diff, ev: 0, phase: 'intro', timer: 2.6, players: [{ name: '나', color: '#ffd76a', total: 0, score: 0, boost: 0 }, ...BOTS.map(b => ({ ...b, total: 0, score: 0, boost: 0, rate: 0 }))], combo: 0, e: null, places: null };
    setupEvent();
  }
  function setupEvent() {
    g.phase = 'intro'; g.timer = 2.6; g.combo = 0; g.t = 0;
    const skill = tune['feBotSkill_' + g.diff], ev = EVENTS[g.ev];
    g.players.forEach((p, i) => { p.score = 0; if (i > 0) p.rate = ev.par * skill * (0.85 + rng() * 0.3) / tune.feRoundTime; });
    // whoever trails overall gets a boost this contest
    const minT = Math.min(...g.players.map(p => p.total));
    g.players.forEach(p => { p.boost = g.ev > 0 && p.total === minT ? tune.feTrailBonus : 0; });
    const speedUp = 1 + g.ev * 0.06;
    if (ev.id === 'target') g.e = { targets: [], spawn: 0.4, arrows: [], speedUp };
    if (ev.id === 'block') g.e = { shots: [], spawn: 1.0, stun: 0, swing: 0, swingSide: 0, speedUp };
    if (ev.id === 'shadow') g.e = { pos: 0, dir: 1, speed: 330 * speedUp, zone: 300, zw: 150, pause: 0, slash: 0, speedUp };
    if (ev.id === 'heal') g.e = { allies: ['knight', 'archer', 'mage', 'assassin'].map(id => ({ id, hp: 100, rate: 6, down: 0, glow: 0 })), speedUp };
  }
  function gain(pts, x, y) {
    const me = g.players[0], v = Math.max(1, Math.round(pts * (1 + me.boost)));
    me.score += v; g.combo++;
    floatText(`+${v}`, x, y, g.combo >= 3 ? '#ffd76a' : '#fff', 24 + Math.min(g.combo, 10) * 2);
    sfx.hit(Math.min(g.combo, 16));
    if (g.combo >= 3) comboBanner(g.combo, 'COMBO', true);
  }
  function miss(x, y, msg = '놓침') {
    if (g.combo >= 3) floatText(`콤보 ${g.combo} 끊김`, x, y - 30, '#ff9a9a', 20);
    g.combo = 0; floatText(msg, x, y, '#ff9a9a', 20); sfx.hurt();
  }
  function finishEvent() {
    const order = g.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.score - a.p.score || a.i - b.i);
    g.places = order.map(o => o.i);
    order.forEach((o, rank) => { o.p.total += 4 - rank; o.p.lastPts = 4 - rank; });
    const myRank = g.places.indexOf(0);
    if (myRank < 3) award(tune.fePlaceShards * (3 - myRank), 1150, 120);
    if (myRank === 0) { sfx.win(); burst(AX + AW / 2, 300, '#ffd76a', 40, 360, 5); }
    g.phase = 'result'; g.timer = 3;
    events.push({ type: 'fest-event', ev: EVENTS[g.ev].id, rank: myRank + 1 });
  }
  function update(dt) {
    if (g.phase === 'intro') { g.timer -= dt; if (g.timer <= 0 || (g.timer < 1.8 && (pressed('Enter') || clicks.length))) { g.phase = 'play'; g.timer = tune.feRoundTime; clicks = []; } return; }
    if (g.phase === 'result') {
      g.timer -= dt;
      if (g.timer <= 0 || (g.timer < 2 && (pressed('Enter') || btnClicked('fest-next')))) {
        g.ev++;
        if (g.ev >= EVENTS.length) {
          const best = Math.max(...g.players.slice(1).map(p => p.total)), me = g.players[0].total;
          g.phase = 'done'; endRun(me >= best, me >= best ? `종합 1위! ${me}점` : `종합 ${1 + g.players.filter(p => p.total > me).length}위 (${me}점)`);
        } else setupEvent();
      }
      return;
    }
    if (g.phase !== 'play') return;
    g.timer -= dt; g.t += dt;
    g.players.forEach((p, i) => { if (i > 0 && rng() < dt * 3) p.score += Math.round(p.rate / 3 * (1 + p.boost) * (0.4 + rng() * 1.2) * 10) / 10; });
    const ramp = (1 + g.t / tune.feRoundTime * 0.8) * g.e.speedUp, ev = EVENTS[g.ev].id;
    if (ev === 'target') updTarget(dt, ramp);
    if (ev === 'block') updBlock(dt, ramp);
    if (ev === 'shadow') updShadow(dt);
    if (ev === 'heal') updHeal(dt, ramp);
    if (g.timer <= 0) { g.players.forEach((p, i) => { if (i > 0) p.score = Math.round(p.score); }); finishEvent(); }
  }
  // ---- contests ----
  function updTarget(dt, ramp) {
    const e = g.e;
    e.spawn -= dt;
    if (e.spawn <= 0 && e.targets.length < 4) {
      e.spawn = 0.95 / ramp;
      e.targets.push({ x: AX + 220 + rng() * (AW - 320), y: AY + 90 + rng() * (AH - 280), vx: (rng() < 0.5 ? -1 : 1) * (40 + rng() * 80) * ramp, r: 40, life: 0, max: 2.2 / Math.sqrt(ramp) });
    }
    for (const t of e.targets) { t.life += dt; t.x += t.vx * dt; if (t.x < AX + 200 || t.x > AX + AW - 60) t.vx *= -1; }
    e.targets = e.targets.filter(t => { if (t.life > t.max) { miss(t.x, t.y, '사라짐'); return false; } return true; });
    for (const a of e.arrows) a.t += dt; e.arrows = e.arrows.filter(a => a.t < 0.15);
    const shoot = p => {
      e.arrows.push({ x: p.x, y: p.y, t: 0 });
      const hitT = e.targets.find(t => Math.hypot(p.x - t.x, p.y - t.y) < t.r * (1 - t.life / t.max * 0.3));
      if (!hitT) { miss(p.x, p.y); return; }
      const d = Math.hypot(p.x - hitT.x, p.y - hitT.y) / hitT.r;
      const pts = d < 0.3 ? 3 : d < 0.65 ? 2 : 1;
      burst(hitT.x, hitT.y, pts === 3 ? '#ffd76a' : '#fff', 12 + pts * 4, 240, 4);
      gain(pts + Math.floor(g.combo / 4), hitT.x, hitT.y - 40);
      e.targets.splice(e.targets.indexOf(hitT), 1);
    };
    for (const p of clicks) if (inRect(p, AX, AY, AW, AH)) shoot(p);
    if (pressed('Space') && e.targets.length) shoot({ x: e.targets[0].x + e.targets[0].r * 0.5, y: e.targets[0].y });
  }
  function updBlock(dt, ramp) {
    const e = g.e, kx = AX + AW / 2, ky = AY + 360;
    e.stun = Math.max(0, e.stun - dt); e.swing = Math.max(0, e.swing - dt);
    e.spawn -= dt;
    if (e.spawn <= 0) {
      e.spawn = (0.85 + rng() * 0.5) / ramp;
      const side = rng() < 0.5 ? -1 : 1;
      e.shots.push({ side, x: kx + side * (AW / 2 - 20), kind: rint(0, 2), v: (230 + rng() * 80) * ramp });
    }
    let side = 0;
    if (pressed('ArrowLeft') || pressed('KeyA')) side = -1;
    if (pressed('ArrowRight') || pressed('KeyD')) side = 1;
    for (const p of clicks) if (inRect(p, AX, AY, AW, AH)) side = p.x < kx ? -1 : 1;
    if (side && !e.stun) {
      e.swing = 0.18; e.swingSide = side;
      const inZone = e.shots.filter(s => s.side === side && Math.abs(s.x - kx) < 170 && Math.abs(s.x - kx) > 45).sort((a, b) => Math.abs(a.x - kx) - Math.abs(b.x - kx))[0];
      if (inZone) {
        const d = Math.abs(inZone.x - kx), pts = d < 110 ? 2 : 1;
        burst(inZone.x, ky - 30, pts === 2 ? '#ffd76a' : '#9fd6ff', 16, 260, 4);
        gain(pts, inZone.x, ky - 90); e.shots.splice(e.shots.indexOf(inZone), 1);
        if (pts === 2) floatText('완벽!', kx, ky - 150, '#ffd76a', 22);
      } else { e.stun = 0.3; miss(kx + side * 120, ky - 90, '헛방패'); }
    }
    for (const s of e.shots) s.x -= s.side * s.v * dt;
    e.shots = e.shots.filter(s => {
      if (Math.abs(s.x - kx) < 40) { miss(kx, ky - 120, '맞았다!'); e.stun = 0.5; shake(0.3); burst(kx, ky - 30, '#ff6a6a', 14, 200, 4); return false; }
      return true;
    });
  }
  function updShadow(dt) {
    const e = g.e, bx = AX + 120, bw = AW - 240;
    e.slash = Math.max(0, e.slash - dt);
    if (e.pause > 0) { e.pause -= dt; return; }
    e.pos += e.dir * e.speed * dt;
    if (e.pos < 0) { e.pos = 0; e.dir = 1; } if (e.pos > bw) { e.pos = bw; e.dir = -1; }
    const go = pressed('Space') || pressed('Enter') || clicks.some(p => inRect(p, AX, AY, AW, AH));
    if (!go) return;
    const c = e.zone + e.zw / 2, d = Math.abs(e.pos - c) / (e.zw / 2);
    if (d <= 1) {
      const pts = d < 0.3 ? 3 : d < 0.7 ? 2 : 1;
      gain(pts, bx + e.pos, AY + 300);
      if (pts === 3) floatText('급소!', bx + e.pos, AY + 250, '#ffd76a', 24);
      e.slash = 0.5; burst(bx + e.pos, AY + 360, '#5aa8ff', 18, 280, 4);
      e.zw = Math.max(46, e.zw * 0.9); e.speed *= 1.07;
      e.zone = rng() * (bw - e.zw);
    } else { miss(bx + e.pos, AY + 300, '들켰다!'); e.pause = 0.5; }
  }
  function updHeal(dt, ramp) {
    const e = g.e;
    e.allies.forEach((a, i) => {
      a.glow = Math.max(0, a.glow - dt);
      if (a.down > 0) { a.down -= dt; if (a.down <= 0) a.hp = 50; return; }
      a.hp -= (a.rate + rng() * 10) * ramp * dt * (1 + (i % 2) * 0.3);
      if (a.hp <= 0) { a.hp = 0; a.down = 1.4; g.players[0].score = Math.max(0, g.players[0].score - 2); miss(allyX(i), AY + 200, `${HERO[a.id].short} 쓰러짐 -2`); }
    });
    const heal = i => {
      const a = e.allies[i]; if (!a || a.down > 0) return;
      const before = a.hp; a.hp = Math.min(100, a.hp + 45); a.glow = 0.4; sfx.heal();
      burst(allyX(i), AY + 330, '#6fe08a', 12, 200, 4);
      if (before < 25) gain(3, allyX(i), AY + 180); else if (before < 50) gain(2, allyX(i), AY + 180);
      else if (before < 80) gain(1, allyX(i), AY + 180); else { floatText('회복 필요 없음', allyX(i), AY + 180, '#cdbbf0', 18); g.combo = 0; }
    };
    for (const p of clicks) e.allies.forEach((a, i) => { if (inRect(p, allyX(i) - 90, AY + 150, 180, 330)) heal(i); });
    for (let i = 0; i < 4; i++) if (pressed('Digit' + (i + 1))) heal(i);
  }
  const allyX = i => AX + 160 + i * 225;

  // ---- draw ----
  function draw() {
    const t = clock.now(), ev = EVENTS[Math.min(g.ev, EVENTS.length - 1)];
    text(`고양이 축제 · ${DIFF_LABEL[g.diff]} · 경기 ${Math.min(g.ev + 1, 4)} / 4`, W / 2, 28, 22, '#ffe08a', 'center', { stroke: '#3b1166' });
    coinIcon(30, 30, 11); text(`${Math.round(run.raw * tune['rewardMult_' + run.diff] * tune.goldRate)}`, 46, 31, 18, '#ffd76a', 'left');
    text(ev.how, W / 2 - 110, 56, 14, '#cdbbf0');
    panel(AX, AY, AW, AH, { fill: 'rgba(20,10,48,0.8)' });
    if (g.phase === 'play' || g.phase === 'intro' || g.phase === 'result') {
      const id = ev.id;
      if (id === 'target') drawTargetEv(t);
      if (id === 'block') drawBlockEv(t);
      if (id === 'shadow') drawShadowEv(t);
      if (id === 'heal') drawHealEv(t);
    }
    // timer + combo
    if (g.phase === 'play') {
      bar(AX + 20, AY + 14, 300, 18, g.timer / tune.feRoundTime, g.timer < 5 ? '#ff6a6a' : '#ffd76a', `${Math.ceil(g.timer)}초`);
      if (g.combo >= 2) text(`콤보 ${g.combo}`, AX + AW - 90, AY + 26, 26, '#ffd76a', 'center', { stroke: '#3b1166' });
      if (g.players[0].boost) text(`응원 보너스 +${Math.round(g.players[0].boost * 100)}%`, AX + AW / 2, AY + 24, 16, '#9fffb0');
    }
    // scoreboard
    panel(1036, AY, 226, AH);
    text('점수판', 1149, AY + 26, 20, '#ffe08a');
    text('이번 경기 · 종합', 1149, AY + 52, 13, '#a99ccc');
    const order = g.players.map((p, i) => i).sort((a, b) => g.players[b].total - g.players[a].total || g.players[b].score - g.players[a].score);
    g.players.forEach((p, i) => {
      const y = AY + 80 + order.indexOf(i) * 120;
      rr(1050, y, 198, 108, 12); ctx.fillStyle = i === 0 ? 'rgba(255,215,106,0.14)' : 'rgba(0,0,0,0.25)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = p.color; ctx.stroke();
      if (i === 0) drawPortrait(ev.hero, 1060, y + 10, 56, 56); else { ctx.save(); rr(1060, y + 10, 56, 56, 9); ctx.clip(); ctx.fillStyle = '#20102e'; ctx.fillRect(1060, y + 10, 56, 56); drawMonster(p.mon, 1088, y + 62, 48, t); ctx.restore(); rr(1060, y + 10, 56, 56, 9); ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.stroke(); }
      text(p.name, 1124, y + 24, 16, p.color, 'left');
      text(`${Math.floor(p.score)}점`, 1124, y + 50, 20, '#fff', 'left');
      text(`종합 ${p.total}`, 1124, y + 80, 15, '#e8dcff', 'left');
      if (p.boost) text('응원+', 1060, y + 86, 12, '#9fffb0', 'left');
    });
    // overlays
    if (g.phase === 'intro') {
      ctx.fillStyle = 'rgba(8,4,24,0.7)'; ctx.fillRect(AX, AY + 180, AW, 230);
      drawPortrait(ev.hero, AX + 70, AY + 210, 160, 160);
      text(`경기 ${g.ev + 1}`, AX + 600, AY + 230, 26, '#cdbbf0');
      text(ev.name, AX + 600, AY + 280, 40, '#ffe08a', 'center', { stroke: '#3b1166', lw: 7 });
      textBox(ev.how, AX + 600, AY + 330, 600, 18, '#fff', 24);
      text(g.timer < 1.8 ? '클릭 또는 Enter로 바로 시작' : '준비...', AX + 600, AY + 390, 16, '#a99ccc');
    }
    if (g.phase === 'result' && g.places) {
      ctx.fillStyle = 'rgba(8,4,24,0.78)'; ctx.fillRect(AX, AY, AW, AH);
      text(`${ev.name} 결과`, AX + AW / 2, AY + 70, 34, '#ffe08a', 'center', { stroke: '#3b1166' });
      g.places.forEach((pi, rank) => {
        const p = g.players[pi], y = AY + 150 + rank * 80;
        text(`${rank + 1}위`, AX + 300, y, 30, rank === 0 ? '#ffd76a' : '#fff');
        text(p.name, AX + 420, y, 26, p.color, 'left');
        text(`${Math.floor(p.score)}점 · +${p.lastPts}`, AX + 700, y, 22, '#e8dcff', 'left');
      });
      button('fest-next', AX + AW / 2 - 120, AY + AH - 90, 240, 52, g.ev >= 3 ? '최종 결과 (Enter)' : '다음 경기 (Enter)', { color: '#7a3cff', enabled: g.timer < 2 });
    }
  }
  function drawTargetEv(t) {
    const e = g.e;
    drawPortrait('archer', AX + 30, AY + AH - 150, 120, 120);
    for (const tg of e.targets) { const k = 1 - tg.life / tg.max * 0.3; drawTarget(tg.x, tg.y, tg.r * k); if (tg.life > tg.max - 0.6) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 30); ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r * k + 6, 0, Math.PI * 2); ctx.strokeStyle = '#ff6a6a'; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; } }
    for (const a of e.arrows) {
      const sx = AX + 150, sy = AY + AH - 100, k = a.t / 0.15, x = sx + (a.x - sx) * k, y = sy + (a.y - sy) * k;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(a.y - sy, a.x - sx));
      ctx.strokeStyle = '#f0e0b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.fillStyle = '#d0d8e0'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(6, -6); ctx.lineTo(6, 6); ctx.fill(); ctx.restore();
    }
  }
  function drawBlockEv(t) {
    const e = g.e, kx = AX + AW / 2, ky = AY + 360;
    for (const sd of [-1, 1]) { ctx.save(); ctx.globalAlpha = 0.18; rr(kx + (sd < 0 ? -170 : 45), ky - 110, 125, 150, 12); ctx.fillStyle = '#9fd6ff'; ctx.fill(); ctx.restore(); }
    text('막는 구역', kx - 108, ky + 60, 13, '#9fd6ff'); text('막는 구역', kx + 108, ky + 60, 13, '#9fd6ff');
    drawHeroCard('knight', kx - 70, ky - 150 + (e.stun ? Math.sin(t * 40) * 3 : 0), 140, starsOf('knight'), e.stun ? { glow: '#ff5a5a' } : {});
    if (e.swing > 0) { ctx.save(); ctx.translate(kx + e.swingSide * 90, ky - 40); ctx.scale(1.6, 1.6); icon('shield', 0, 0, 22, '#ffd76a'); ctx.restore(); }
    for (const s of e.shots) {
      const y = ky - 40;
      ctx.save(); ctx.translate(s.x, y); if (s.side > 0) ctx.scale(-1, 1);
      if (s.kind === 0) { ctx.strokeStyle = '#f0e0b0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(14, 0); ctx.stroke(); ctx.fillStyle = '#d0d8e0'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(10, -8); ctx.lineTo(10, 8); ctx.fill(); ctx.fillStyle = '#c33'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-38, -7); ctx.lineTo(-24, 0); ctx.lineTo(-38, 7); ctx.fill(); }
      else if (s.kind === 1) { ctx.shadowColor = '#ff7a2a'; ctx.shadowBlur = 18; ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.quadraticCurveTo(0, -16, -34, -4 + Math.sin(t * 30) * 3); ctx.quadraticCurveTo(-20, 0, -34, 6); ctx.quadraticCurveTo(0, 16, 18, 0); ctx.fill(); ctx.fillStyle = '#fff2a0'; ellipse(8, 0, 7, 6); ctx.fill(); }
      else { ctx.rotate(t * 8); ctx.fillStyle = '#8a7a6a'; ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(4, -13); ctx.lineTo(14, -2); ctx.lineTo(8, 11); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.restore();
    }
    drawMonster('goblin', AX + 60, ky + 40, 90, t, { right: true }); drawMonster('skeleton', AX + AW - 60, ky + 40, 100, t, { flip: true });
  }
  function drawShadowEv(t) {
    const e = g.e, bx = AX + 120, bw = AW - 240, by = AY + 430;
    drawMonster('darkknight', AX + AW / 2 + 160, AY + 330, 170, t, { flip: true, flash: e.slash });
    const ax = e.slash > 0 ? AX + AW / 2 + 60 : AX + AW / 2 - 300;
    drawPortrait('assassin', ax, AY + 190, 130, 130, starsOf('assassin'), { border: e.slash > 0 ? '#ffd76a' : null });
    if (e.slash > 0) { ctx.save(); ctx.globalAlpha = e.slash * 2; ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(AX + AW / 2 + 100, AY + 160); ctx.lineTo(AX + AW / 2 + 240, AY + 320); ctx.stroke(); ctx.restore(); }
    rr(bx, by, bw, 40, 20); ctx.fillStyle = 'rgba(255,240,200,0.18)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    rr(bx + e.zone, by, e.zw, 40, 14); ctx.fillStyle = '#1a1040'; ctx.fill(); ctx.strokeStyle = '#5aa8ff'; ctx.lineWidth = 2; ctx.stroke();
    rr(bx + e.zone + e.zw * 0.35, by + 6, e.zw * 0.3, 28, 8); ctx.fillStyle = 'rgba(90,168,255,0.45)'; ctx.fill();
    const mx = bx + e.pos;
    ctx.beginPath(); ctx.moveTo(mx, by - 6); ctx.lineTo(mx - 10, by - 22); ctx.lineTo(mx + 10, by - 22); ctx.closePath(); ctx.fillStyle = '#ffd76a'; ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(mx - 2, by - 4, 4, 48);
    text('그림자', bx + e.zone + e.zw / 2, by + 62, 14, '#9fc8ff');
  }
  function drawHealEv(t) {
    const e = g.e;
    drawPortrait('priest', AX + AW / 2 - 50, AY + 500, 100, 90);
    e.allies.forEach((a, i) => {
      const x = allyX(i), y = AY + 150;
      if (a.glow) { ctx.save(); ctx.globalAlpha = a.glow * 2; ctx.shadowColor = '#6fe08a'; ctx.shadowBlur = 30; rr(x - 80, y, 160, 238, 12); ctx.strokeStyle = '#6fe08a'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
      drawHeroCard(a.id, x - 80, y, 160, starsOf(a.id), { dim: a.down > 0 ? 0.65 : 0 });
      const c = a.hp < 25 ? '#ff4a4a' : a.hp < 50 ? '#ffb03a' : '#4adf7a';
      bar(x - 80, y + 250, 160, 22, a.hp / 100, c, a.down > 0 ? '쓰러짐' : `${Math.ceil(a.hp)}`);
      text(`${i + 1}`, x, y + 290, 16, '#a99ccc');
      if (a.hp < 25 && a.down <= 0) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 16); text('위험!', x, y - 14, 20, '#ff6a6a', 'center', { stroke: '#2a0c16' }); ctx.globalAlpha = 1; }
    });
  }
  return { name: '고양이 축제', start, update, draw, get g() { return g; } };
})();
