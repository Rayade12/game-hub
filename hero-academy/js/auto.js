// PROTOTYPE - NOT FOR PRODUCTION
// ② 진형 전투: buy heroes with gold, place them front or back, three of a kind merge into a
// stronger one, then watch the fight. Quick kills chain into a combo.
'use strict';
GAMES.auto = (() => {
  const UNIT = {
    knight: { hp: 70, atk: 6, cd: 1.1, skill: '방패 태세' },
    archer: { hp: 36, atk: 8, cd: 0.9, ranged: true, skill: '화살비' },
    mage: { hp: 32, atk: 7, cd: 1.3, ranged: true, skill: '유성 폭발' },
    priest: { hp: 38, atk: 4, cd: 1.2, ranged: true, skill: '치유의 기도' },
    assassin: { hp: 40, atk: 10, cd: 0.85, skill: '그림자 일격' },
  };
  const MON = {
    slime: { hp: 40, atk: 5, cd: 1.2 }, goblin: { hp: 46, atk: 7, cd: 1.0 }, bat: { hp: 30, atk: 5, cd: 0.7 },
    skeleton: { hp: 34, atk: 7, cd: 1.1, ranged: true }, wolf: { hp: 52, atk: 8, cd: 0.9 },
    golem: { hp: 150, atk: 10, cd: 1.6 }, darkknight: { hp: 115, atk: 12, cd: 1.2 }, dragon: { hp: 380, atk: 14, cd: 1.4, breath: true },
  };
  // enemy teams: [kind, col (1 front, 0 back), row]
  const ROUNDS = [
    [['slime', 1, 0], ['slime', 1, 2]],
    [['goblin', 1, 0], ['goblin', 1, 1], ['bat', 0, 2]],
    [['goblin', 1, 0], ['wolf', 1, 2], ['skeleton', 0, 0], ['skeleton', 0, 1]],
    [['golem', 1, 1], ['wolf', 1, 0], ['skeleton', 0, 0], ['skeleton', 0, 2]],
    [['dragon', 1, 1], ['darkknight', 1, 0], ['skeleton', 0, 0], ['skeleton', 0, 2]],
  ];
  const PX = [430, 590], EX = [950, 790], RY = [215, 335, 455];
  const BENCH = 5, BX = 290, BY = 548, SX = 760, SY = 520;
  let g = null;

  function start(diff) {
    g = { diff, round: 0, lives: tune.abLives, gold: tune.abStartGold, board: Array(6).fill(null), bench: Array(BENCH).fill(null),
      shop: [], sel: null, phase: 'plan', units: [], shots: [], timer: 0, combo: 0, lastKill: -9, clock: 0, outcome: null };
    rollShop();
  }
  function rollShop() { g.shop = Array.from({ length: 4 }, () => HEROES[rint(0, 4)].id); }
  const slotPos = i => ({ x: PX[Math.floor(i / 3)], y: RY[i % 3] }); // board index = col*3 + row; col 0 back, 1 front
  const benchPos = i => ({ x: BX + i * 82 + 36, y: BY + 40 });
  function getAt(sel) { return sel.area === 'board' ? g.board[sel.i] : g.bench[sel.i]; }
  function setAt(sel, v) { if (sel.area === 'board') g.board[sel.i] = v; else g.bench[sel.i] = v; }

  function buy(k) {
    const id = g.shop[k]; if (!id) return;
    if (g.gold < tune.abUnitCost) { floatText('골드 부족', SX + 240, SY - 10, '#ff9a9a', 22); sfx.hurt(); return; }
    let spot = g.bench.findIndex(v => !v) >= 0 ? { area: 'bench', i: g.bench.findIndex(v => !v) } : g.board.findIndex(v => !v) >= 0 ? { area: 'board', i: g.board.findIndex(v => !v) } : null;
    if (!spot) { floatText('빈자리 없음', SX + 240, SY - 10, '#ff9a9a', 22); sfx.hurt(); return; }
    g.gold -= tune.abUnitCost; g.shop[k] = null; setAt(spot, { hero: id, star: 1 }); sfx.coin();
    merge(id, 1);
  }
  function merge(id, star) {
    const spots = [];
    g.board.forEach((v, i) => v && v.hero === id && v.star === star && spots.push({ area: 'board', i }));
    g.bench.forEach((v, i) => v && v.hero === id && v.star === star && spots.push({ area: 'bench', i }));
    if (spots.length < 3 || star >= 3) return;
    spots.slice(0, 3).forEach(s => setAt(s, null));
    setAt(spots[0], { hero: id, star: star + 1 });
    const p = spots[0].area === 'board' ? slotPos(spots[0].i) : benchPos(spots[0].i);
    burst(p.x, p.y, '#ffd76a', 40, 300, 5); sfx.up(); comboBanner(star + 1, '합체! 별');
    floatText(`${HERO[id].short} ${star + 1}단계!`, p.x, p.y - 50, '#ffe08a', 26);
    merge(id, star + 1);
  }
  function clickSlot(sel) {
    if (!g.sel) { if (getAt(sel)) { g.sel = sel; sfx.click(); } return; }
    if (g.sel.area === sel.area && g.sel.i === sel.i) { g.sel = null; return; }
    const a = getAt(g.sel), b = getAt(sel); setAt(g.sel, b); setAt(sel, a); g.sel = null; sfx.click();
  }
  function sell() {
    if (!g.sel) return; const u = getAt(g.sel); if (!u) return;
    const v = (tune.abUnitCost - 1) * Math.pow(3, u.star - 1); g.gold += v; setAt(g.sel, null); g.sel = null; sfx.coin();
    floatText(`+${v} 골드`, 135, 300, '#ffd76a', 22);
  }

  // ---- battle ----
  function makeUnit(side, kind, isHero, star, col, row) {
    const d = isHero ? UNIT[kind] : MON[kind];
    const m = isHero ? heroPower(kind) * Math.pow(tune.abMergeMult, star - 1) : enemyMult(g.diff) * (1 + g.round * tune.abRoundGrowth);
    const pos = side === 'p' ? { x: PX[col], y: RY[row] } : { x: EX[col], y: RY[row] };
    return { side, kind, isHero, star, col, row, hp: Math.round(d.hp * m), max: Math.round(d.hp * m), atk: d.atk * m, cd: d.cd * (0.5 + rng() * 0.6), rate: d.cd,
      ranged: !!d.ranged, mana: 0, shield: 0, taunt: 0, x: pos.x, y: pos.y, hx: pos.x, hy: pos.y, flash: 0, lunge: 0, attacks: 0, breath: !!d.breath, cast: 0 };
  }
  function startBattle() {
    if (!g.board.some(Boolean)) { floatText('고양이 배치 먼저', 760, 330, '#ff9a9a', 24); sfx.hurt(); return; }
    g.sel = null; g.units = []; g.shots = []; g.combo = 0; g.lastKill = -9; g.clock = 0;
    g.board.forEach((v, i) => v && g.units.push(makeUnit('p', v.hero, true, v.star, Math.floor(i / 3), i % 3)));
    ROUNDS[g.round].forEach(([k, col, row]) => g.units.push(makeUnit('e', k, false, 1, col, row)));
    for (const u of g.units) if (u.kind === 'assassin') { u.hx = EX[0] + 70; u.hy = u.y; u.x = u.hx; floatText('그림자 이동!', u.x, u.y - 70, '#5aa8ff', 18); }
    g.phase = 'battle'; sfx.click();
    events.push({ type: 'battle', round: g.round + 1 });
  }
  const foes = u => g.units.filter(v => v.side !== u.side && v.hp > 0);
  const allies = u => g.units.filter(v => v.side === u.side && v.hp > 0);
  function pickTarget(u) {
    const f = foes(u); if (!f.length) return null;
    const taunt = f.filter(v => v.taunt > 0); if (taunt.length) return taunt[0];
    const front = f.filter(v => v.col === 1), back = f.filter(v => v.col === 0);
    let pool = u.kind === 'assassin' ? (back.length ? back : front) : (front.length ? front : back);
    return pool.reduce((a, b) => (Math.abs(b.row - u.row) < Math.abs(a.row - u.row) ? b : a));
  }
  function damage(src, t, amt) {
    amt = Math.round(amt);
    const sh = Math.min(t.shield, amt); t.shield -= sh; amt -= sh;
    t.hp = Math.max(0, t.hp - amt); t.flash = 0.25; t.mana = Math.min(100, t.mana + 8);
    floatText(`${amt}`, t.x + (vr() - 0.5) * 30, t.y - 60, src.side === 'p' ? '#fff' : '#ff9a9a', 20);
    if (t.hp <= 0) {
      burst(t.x, t.y - 30, t.side === 'e' ? '#ffd76a' : '#ff6a6a', 22, 260, 4);
      if (src.side === 'p') {
        g.combo = g.clock - g.lastKill < tune.abComboWindow ? g.combo + 1 : 1; g.lastKill = g.clock;
        if (g.combo >= 2) comboBanner(g.combo, '연속 처치');
        sfx.hit(g.combo * 3);
      }
    }
  }
  function shot(a, t, kind, color) { g.shots.push({ x: a.x, y: a.y - 35, tx: t.x, ty: t.y - 35, t: 0, d: 0.25, kind, color }); }
  function castSkill(u) {
    u.mana = 0; u.cast = 0.6;
    const name = u.isHero ? UNIT[u.kind].skill : '';
    if (name) floatText(name, u.x, u.y - 88, HERO[u.kind].color, 22);
    if (u.kind === 'knight') { u.shield += Math.round(u.max * 0.35); u.taunt = 3; burst(u.x, u.y - 30, '#9fd6ff', 20, 200, 4); }
    if (u.kind === 'archer') for (let i = 0; i < 3; i++) { const f = foes(u); if (!f.length) break; const t = f[rint(0, f.length - 1)]; shot(u, t, 'arrow', '#b8ffb0'); damage(u, t, u.atk * 1.3); }
    if (u.kind === 'mage') { foes(u).forEach(t => { burst(t.x, t.y - 30, '#c58cff', 14, 240, 4); damage(u, t, u.atk * 1.5); }); shake(0.45); }
    if (u.kind === 'priest') { allies(u).forEach(a => { const v = Math.round(18 * heroPower('priest') * Math.pow(tune.abMergeMult, u.star - 1)); a.hp = Math.min(a.max, a.hp + v); floatText(`+${v}`, a.x, a.y - 70, '#6fe08a', 18); burst(a.x, a.y - 30, '#6fe08a', 8, 140, 3); }); sfx.heal(); }
    if (u.kind === 'assassin') { const f = foes(u); if (f.length) { const t = f.reduce((a, b) => (b.hp < a.hp ? b : a)); u.x = t.x + (t.side === 'e' ? 50 : -50); damage(u, t, u.atk * 3); burst(t.x, t.y - 30, '#5aa8ff', 24, 300, 4); shake(0.3); } }
    sfx.combo(2);
  }
  function battleStep(dt) {
    g.clock += dt;
    for (const s of g.shots) s.t += dt;
    g.shots = g.shots.filter(s => s.t < s.d);
    for (const u of g.units) {
      u.flash = Math.max(0, u.flash - dt); u.lunge = Math.max(0, u.lunge - dt); u.taunt = Math.max(0, u.taunt - dt); u.cast = Math.max(0, u.cast - dt);
      if (u.hp <= 0) continue;
      u.cd -= dt; if (u.cd > 0) continue;
      u.cd = u.rate;
      if (u.kind === 'priest') { // heals the most hurt ally first
        const hurt = allies(u).filter(a => a.hp < a.max * 0.85).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (hurt) { const v = Math.round(u.atk * 2.2); hurt.hp = Math.min(hurt.max, hurt.hp + v); floatText(`+${v}`, hurt.x, hurt.y - 70, '#6fe08a', 18); shot(u, hurt, 'heal', '#6fe08a'); u.mana += tune.abManaPerHit; if (u.mana >= 100) castSkill(u); continue; }
      }
      const t = pickTarget(u); if (!t) continue;
      u.attacks++;
      if (u.breath && u.attacks % 4 === 0) {
        floatText('불꽃 숨결!', u.x, u.y - 150, '#ff8a3a', 28); shake(0.6);
        foes(u).forEach(v => { burst(v.x, v.y - 30, '#ff7a2a', 14, 240, 4); damage(u, v, u.atk * 0.9); });
        continue;
      }
      if (u.ranged) shot(u, t, u.kind === 'mage' ? 'orb' : 'arrow', u.kind === 'mage' ? '#c58cff' : '#f0e0b0'); else u.lunge = 0.25;
      damage(u, t, u.atk);
      u.mana += tune.abManaPerHit;
      if (u.isHero && u.mana >= 100) castSkill(u);
    }
    if (g.phase !== 'battle') return;
    const pAlive = g.units.some(u => u.side === 'p' && u.hp > 0), eAlive = g.units.some(u => u.side === 'e' && u.hp > 0);
    if (!pAlive || !eAlive || g.clock > tune.abBattleLimit) {
      g.outcome = eAlive ? 'lose' : 'win'; g.phase = 'after'; g.timer = 1.8;
      if (g.outcome === 'win') { sfx.win(); award(tune.abRoundShards * (g.round + 1), 760, 160); } else { sfx.lose(); shake(0.5); }
    }
  }
  function afterBattle() {
    if (g.outcome === 'win') {
      g.round++;
      if (g.round >= ROUNDS.length) { g.phase = 'done'; endRun(true, `남은 생명 ${g.lives}`); return; }
    } else {
      g.lives--;
      if (g.lives <= 0) { g.phase = 'done'; endRun(false, `${g.round + 1}라운드에서 탈락`); return; }
    }
    g.gold += tune.abRoundGold; rollShop(); g.phase = 'plan'; g.units = [];
  }
  function update(dt) {
    if (g.phase === 'battle') { battleStep(dt); return; }
    if (g.phase === 'after') { g.timer -= dt; battleStep(0); if (g.timer <= 0) afterBattle(); return; }
    if (g.phase !== 'plan') return;
    for (let i = 0; i < 6; i++) { const p = slotPos(i); if (clickIn(p.x - 50, p.y - 90, 100, 110)) { clickSlot({ area: 'board', i }); return; } }
    for (let i = 0; i < BENCH; i++) { const p = benchPos(i); if (clickIn(p.x - 38, p.y - 40, 76, 84)) { clickSlot({ area: 'bench', i }); return; } }
    for (let k = 0; k < 4; k++) if (btnClicked('shop-' + k)) { buy(k); return; }
    for (let k = 0; k < 4; k++) if (pressed('Digit' + (k + 1))) { buy(k); return; }
    if (btnClicked('reroll') || pressed('KeyR')) {
      if (g.gold >= tune.abRerollCost) { g.gold -= tune.abRerollCost; rollShop(); sfx.coin(); } else sfx.hurt();
    }
    if (btnClicked('sell')) sell();
    if (btnClicked('fight') || pressed('Enter') || pressed('Space')) {
      if (pressed('Enter') || pressed('Space')) autoPlace();
      startBattle();
    }
  }
  /** Keyboard play: bench heroes move into empty board slots, front row first. */
  function autoPlace() {
    for (let b = 0; b < BENCH; b++) {
      if (!g.bench[b]) continue;
      const order = [3, 4, 5, 0, 1, 2], i = order.find(k => !g.board[k]);
      if (i === undefined) return;
      g.board[i] = g.bench[b]; g.bench[b] = null;
    }
  }

  // ---- draw ----
  function drawUnitFig(kind, isHero, star, x, y, t, opts = {}) {
    if (isHero) {
      drawPortrait(kind, x - 36, y - 76, 72, 72, starsOf(kind), { flash: opts.flash, lw: opts.sel ? 4 : 3, border: opts.sel ? '#ffd76a' : null });
      for (let s = 0; s < star; s++) starIcon(x - (star - 1) * 9 + s * 18, y - 80, 8, true);
    } else drawMonster(kind, x, y, kind === 'dragon' ? 150 : kind === 'golem' ? 112 : 92, t, { flash: opts.flash, flip: true });
  }
  function draw() {
    const t = clock.now();
    text(`진형 전투 · ${DIFF_LABEL[g.diff]}`, W / 2, 28, 24, '#ffe08a', 'center', { stroke: '#3b1166' });
    text(g.phase === 'plan' ? '상점 구매 → 앞줄·뒷줄 배치 · 같은 고양이 3 = 합체 · 클릭 = 자리 바꾸기' : '자동 전투 중',
      W / 2, 54, 14, '#cdbbf0');
    coinIcon(30, 30, 11); text(`${Math.round(run.raw * tune['rewardMult_' + run.diff] * tune.goldRate)}`, 46, 31, 18, '#ffd76a', 'left');
    // side panel
    panel(18, 76, 240, 410);
    text(`라운드 ${Math.min(g.round + 1, ROUNDS.length)} / ${ROUNDS.length}`, 138, 104, 22, '#ffe08a');
    for (let i = 0; i < tune.abLives; i++) icon('heart', 70 + i * 34, 142, 12, i < g.lives ? '#ff4a6a' : '#3a2a4a');
    drawCoin(56, 186, 13); text(`${g.gold} 골드`, 78, 187, 22, '#ffd76a', 'left');
    if (g.phase === 'plan') {
      button('reroll', 38, 220, 200, 44, `상점 새로고침 (${tune.abRerollCost})`, { color: '#5b2bb5', size: 16, sub: 'R' });
      const su = g.sel && getAt(g.sel);
      button('sell', 38, 274, 200, 44, su ? `판매 +${(tune.abUnitCost - 1) * Math.pow(3, su.star - 1)}` : '판매 (먼저 선택)', { enabled: !!su, color: '#8a2a3a', size: 16 });
      button('fight', 38, 400, 200, 66, '전투 시작', { color: '#b0701a', size: 24, sub: 'Enter' });
      text('다음 상대', 138, 336, 15, '#cdbbf0');
      ROUNDS[g.round].forEach(([k], i) => drawMonster(k, 62 + i * 46, 386, 38, t));
    } else {
      text(`연속 처치 ${g.combo}`, 138, 240, 20, '#ffd76a');
      text(`${Math.max(0, Math.ceil(tune.abBattleLimit - g.clock))}초`, 138, 280, 28, '#fff');
    }
    // field
    panel(280, 76, 980, 420, { fill: 'rgba(20,10,48,0.75)' });
    ctx.beginPath(); ctx.moveTo(690, 96); ctx.lineTo(690, 476); ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255,215,106,0.25)'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    text('뒷줄', PX[0], 96, 14, '#a99ccc'); text('앞줄', PX[1], 96, 14, '#a99ccc'); text('적 앞줄', EX[1], 96, 14, '#a99ccc'); text('적 뒷줄', EX[0], 96, 14, '#a99ccc');
    if (g.phase === 'plan') {
      for (let i = 0; i < 6; i++) {
        const p = slotPos(i), v = g.board[i], sel = g.sel && g.sel.area === 'board' && g.sel.i === i;
        ellipse(p.x, p.y + 4, 44, 12); ctx.fillStyle = sel ? 'rgba(255,215,106,0.35)' : hover(p.x - 50, p.y - 90, 100, 110) ? 'rgba(197,140,255,0.3)' : 'rgba(197,140,255,0.12)'; ctx.fill();
        if (v) drawUnitFig(v.hero, true, v.star, p.x, p.y, t, { sel });
      }
      ROUNDS[g.round].forEach(([k, col, row]) => { ctx.globalAlpha = 0.55; drawMonster(k, EX[col], RY[row], k === 'dragon' ? 150 : k === 'golem' ? 112 : 92, t, { flip: true }); ctx.globalAlpha = 1; });
    } else {
      for (const u of g.units) {
        if (u.hp <= 0) continue;
        const lx = u.lunge > 0 ? Math.sin(u.lunge / 0.25 * Math.PI) * (u.side === 'p' ? 30 : -30) : 0;
        if (u.cast > 0) { ctx.save(); ctx.globalAlpha = u.cast; ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 30; ellipse(u.x, u.y - 35, 48, 48); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
        drawUnitFig(u.kind, u.isHero, u.star, u.x + lx, u.y, t, { flash: u.flash });
        bar(u.x - 38, u.y + 8, 76, 9, u.hp / u.max, u.side === 'p' ? '#4adf7a' : '#ff4a5a', null, { shield: u.shield > 0 });
        if (u.isHero) bar(u.x - 38, u.y + 20, 76, 5, u.mana / 100, '#5ab0ff');
        if (u.taunt > 0) icon('shield', u.x + 34, u.y - 70, 9);
      }
      for (const s of g.shots) {
        const k = s.t / s.d, x = s.x + (s.tx - s.x) * k, y = s.y + (s.ty - s.y) * k - Math.sin(k * Math.PI) * 30;
        ctx.save(); ctx.translate(x, y);
        if (s.kind === 'arrow') { ctx.rotate(Math.atan2(s.ty - s.y, s.tx - s.x)); ctx.strokeStyle = s.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(10, 0); ctx.stroke(); ctx.fillStyle = s.color; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(6, -5); ctx.lineTo(6, 5); ctx.fill(); }
        else { ctx.shadowColor = s.color; ctx.shadowBlur = 14; icon(s.kind === 'heal' ? 'heal' : 'mana', 0, 0, 8, s.color); }
        ctx.restore();
      }
      if (g.phase === 'after') text(g.outcome === 'win' ? '라운드 승리!' : '라운드 패배... 생명 -1', 690, 280, 44, g.outcome === 'win' ? '#ffd76a' : '#ff8080', 'center', { stroke: '#2a0c46', lw: 7 });
    }
    // bench + shop
    panel(276, 508, 434, 196);
    text('대기석 (전투에 나가지 않음)', 493, 530, 15, '#cdbbf0');
    for (let i = 0; i < BENCH; i++) {
      const p = benchPos(i), v = g.bench[i], sel = g.sel && g.sel.area === 'bench' && g.sel.i === i;
      rr(p.x - 38, p.y - 40, 76, 84, 10); ctx.fillStyle = sel ? 'rgba(255,215,106,0.3)' : 'rgba(0,0,0,0.3)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (v) drawUnitFig(v.hero, true, v.star, p.x, p.y + 42, t, { sel });
    }
    text('같은 고양이·같은 단계 3 = 합체', 493, 690, 13, '#a99ccc');
    panel(SX - 30, 508, 530, 196);
    text(`상점 (한 명 ${tune.abUnitCost} 골드 · 숫자 1~4)`, SX + 235, 530, 15, '#cdbbf0');
    g.shop.forEach((id, k) => {
      const x = SX - 12 + k * 126, y = SY + 26;
      if (!id) { rr(x, y, 114, 150, 10); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill(); return; }
      const ok = g.phase === 'plan' && g.gold >= tune.abUnitCost;
      if (g.phase === 'plan') buttons.push({ id: 'shop-' + k, x, y, w: 114, h: 150 });
      const hov = hover(x, y, 114, 150);
      rr(x, y - (hov ? 4 : 0), 114, 150, 10); ctx.fillStyle = hov ? 'rgba(80,40,140,0.9)' : 'rgba(40,20,80,0.9)'; ctx.fill(); ctx.strokeStyle = HERO[id].color; ctx.lineWidth = 2.5; ctx.stroke();
      drawPortrait(id, x + 17, y + 10 - (hov ? 4 : 0), 80, 80, starsOf(id), { dim: ok ? 0 : 0.5 });
      text(HERO[id].short, x + 57, y + 104, 16, '#fff');
      text(UNIT[id].skill, x + 57, y + 124, 12, HERO[id].color);
      drawCoin(x + 44, y + 141, 6); text(`${tune.abUnitCost}`, x + 54, y + 142, 13, '#ffd76a', 'left');
    });
  }
  function drawCoin(x, y, r) {
    ellipse(x, y, r, r); ctx.fillStyle = '#ffcf3a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#8a5200'; ctx.stroke();
    ellipse(x, y, r * 0.6, r * 0.6); ctx.lineWidth = 1.2; ctx.strokeStyle = '#b07a10'; ctx.stroke();
  }
  return { name: '진형 전투', start, update, draw, get g() { return g; } };
})();
