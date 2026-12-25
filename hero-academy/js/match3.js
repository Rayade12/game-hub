// PROTOTYPE - NOT FOR PRODUCTION
// ③ 크리스탈 퍼즐: swap two gems; three or more of a hero's gem make that hero act.
// Cascades multiply damage (the combo); four in a row makes a line gem, five a star gem.
'use strict';
GAMES.match3 = (() => {
  const N = 8, CELL = 62, BX = 392, BY = 118, MX = 1085, MY = 470;
  const STAGES = ['slime', 'golem', 'dragon'];
  const EFFECT = ['피해 + 방어막(다음 공격까지)','강한 피해', '피해', '회복 + 약한 피해', '피해, 가끔 치명타'];
  let g = null;
  const cx = c => BX + c * CELL + CELL / 2, cy = r => BY + r * CELL + CELL / 2;
  const at = (r, c) => (r >= 0 && r < N && c >= 0 && c < N ? g.grid[r][c] : null);
  const gem = t => ({ t, sp: 0, dy: 0, vy: 0, clearing: 0 });

  function start(diff) {
    const sum = HEROES.reduce((a, h) => a + starsOf(h.id), 0);
    g = { diff, stage: 0, maxHp: Math.round(tune.m3PartyHp + tune.m3HpPerStar * (sum - 5)), shield: 0,
      phase: 'intro', timer: 1.4, sel: null, drag: null, cursor: { r: 3, c: 3 }, kbSel: false, cascade: 0, turnDmg: 0, shownDmg: 0,
      swapA: null, swapB: null, anim: 0, clearSet: null, spawns: [], heroFlash: [0, 0, 0, 0, 0], partyFlash: 0,
      mFlash: 0, lunge: 0, orbs: [], moves: 0, monster: null };
    g.hp = g.maxHp;
    fill(); setupStage();
  }
  function setupStage() {
    const s = g.stage, m = enemyMult(g.diff);
    const maxHp = Math.round(tune.m3MonsterHp * Math.pow(tune.m3HpGrowth, s) * m);
    const every = Math.max(1, tune.m3AttackEvery - (s === 2 ? 1 : 0));
    g.monster = { kind: STAGES[s], maxHp, hp: maxHp, atk: Math.round((tune.m3MonsterAtk + s * tune.m3AtkStep) * m), every, count: every };
    g.moves = tune.m3Moves + s * tune.m3MovesStep;
    g.phase = 'intro'; g.timer = 1.4; g.turnDmg = 0; g.shownDmg = 0;
  }
  function fill() {
    g.grid = [];
    for (let r = 0; r < N; r++) {
      g.grid.push([]);
      for (let c = 0; c < N; c++) {
        let t;
        do { t = rint(0, 4); } while ((c >= 2 && g.grid[r][c - 1].t === t && g.grid[r][c - 2].t === t) || (r >= 2 && g.grid[r - 1][c].t === t && g.grid[r - 2][c].t === t));
        g.grid[r].push(gem(t));
      }
    }
    if (!hasMove()) fill();
  }
  function findRuns() {
    const runs = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
      const t = g.grid[r][c] && g.grid[r][c].t; let e = c;
      while (e + 1 < N && g.grid[r][e + 1] && g.grid[r][e + 1].t === t) e++;
      if (t !== undefined && e - c >= 2) runs.push({ dir: 'h', cells: Array.from({ length: e - c + 1 }, (_, i) => [r, c + i]) });
      c = e + 1;
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
      const t = g.grid[r][c] && g.grid[r][c].t; let e = r;
      while (e + 1 < N && g.grid[e + 1][c] && g.grid[e + 1][c].t === t) e++;
      if (t !== undefined && e - r >= 2) runs.push({ dir: 'v', cells: Array.from({ length: e - r + 1 }, (_, i) => [r + i, c]) });
      r = e + 1;
    }
    return runs;
  }
  function swapCells(a, b) { const t = g.grid[a.r][a.c]; g.grid[a.r][a.c] = g.grid[b.r][b.c]; g.grid[b.r][b.c] = t; }
  function hasMove() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (g.grid[r][c].sp === 3) return true;
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const b = { r: r + dr, c: c + dc }; if (b.r >= N || b.c >= N) continue;
        swapCells({ r, c }, b); const ok = findRuns().length > 0; swapCells({ r, c }, b);
        if (ok) return true;
      }
    }
    return false;
  }
  function trySwap(a, b) {
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return;
    g.swapA = a; g.swapB = b; g.phase = 'swap'; g.anim = 0; g.sel = null; g.kbSel = false; sfx.click();
  }
  const key = (r, c) => r * N + c;
  /** Marks runs (and any specials they hit) for clearing; makes line and star gems from long runs. */
  function resolve(runs, starType = -1, starCell = null) {
    const set = new Set(); g.spawns = [];
    for (const run of runs) {
      run.cells.forEach(([r, c]) => set.add(key(r, c)));
      if (run.cells.length >= 4) {
        let piv = run.cells.find(([r, c]) => [g.swapA, g.swapB].some(s => s && s.r === r && s.c === c)) || run.cells[Math.floor(run.cells.length / 2)];
        const t = g.grid[piv[0]][piv[1]].t;
        g.spawns.push({ r: piv[0], c: piv[1], t, sp: run.cells.length >= 5 ? 3 : run.dir === 'h' ? 1 : 2 });
      }
    }
    if (starType >= 0) {
      set.add(key(starCell.r, starCell.c));
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g.grid[r][c].t === starType) set.add(key(r, c));
    }
    // specials caught in the clear go off too, until nothing new is added
    let grew = true; const fired = new Set();
    while (grew) {
      grew = false;
      for (const k of [...set]) {
        if (fired.has(k)) continue;
        const r = Math.floor(k / N), c = k % N, s = g.grid[r][c].sp; if (!s) continue;
        fired.add(k); const before = set.size;
        if (s === 1) for (let i = 0; i < N; i++) set.add(key(r, i));
        if (s === 2) for (let i = 0; i < N; i++) set.add(key(i, c));
        if (s === 3) { const t = g.grid[r][c].t; for (let rr2 = 0; rr2 < N; rr2++) for (let cc = 0; cc < N; cc++) if (g.grid[rr2][cc].t === t) set.add(key(rr2, cc)); }
        if (s) { burst(cx(c), cy(r), '#ffffff', 20, 300, 4); shake(0.3); }
        if (set.size > before) grew = true;
      }
    }
    g.spawns = g.spawns.filter(sp => !fired.has(key(sp.r, sp.c)) || true);
    g.clearSet = set;
    applyEffects(set);
    for (const k of set) g.grid[Math.floor(k / N)][k % N].clearing = 0.001;
    g.phase = 'clear'; g.anim = 0;
  }
  function applyEffects(set) {
    const counts = [0, 0, 0, 0, 0];
    for (const k of set) {
      const r = Math.floor(k / N), c = k % N, t = g.grid[r][c].t; counts[t]++;
      g.orbs.push({ x: cx(c), y: cy(r), t: 0, type: t, d: 0.25 + vr() * 0.2 });
      burst(cx(c), cy(r), GEM_COLORS[t][1], 5, 160, 3);
    }
    const mult = 1 + tune.m3CascadeBonus * (g.cascade - 1), base = tune.m3GemDamage;
    const p = HEROES.map(h => heroPower(h.id));
    let dmg = 0;
    counts.forEach((n, t) => {
      if (!n) return; g.heroFlash[t] = 0.5;
      if (t === 0) { dmg += n * base * 0.7 * p[0]; g.shield += Math.round(n * 2 * p[0]); }
      if (t === 1) dmg += n * base * 1.25 * p[1];
      if (t === 2) dmg += n * base * (n >= 4 ? 1.3 : 1.0) * p[2];
      if (t === 3) { const heal = Math.round(n * 2.5 * p[3]); g.hp = Math.min(g.maxHp, g.hp + heal); dmg += n * base * 0.4 * p[3]; floatText(`+${heal}`, 190, 104, '#6fe08a', 24); sfx.heal(); }
      if (t === 4) { let d = n * base * p[4]; if (rng() < 0.3) { d *= 2; floatText('치명타!', MX + 60, MY - 220, '#ff7aa8', 28); } dmg += d; }
    });
    dmg = Math.round(dmg * mult);
    if (dmg > 0) {
      g.monster.hp = Math.max(0, g.monster.hp - dmg); g.turnDmg += dmg; g.mFlash = 0.5;
      floatText(`${dmg}`, MX + (vr() - 0.5) * 80, MY - 140 - g.cascade * 14, g.cascade >= 2 ? '#ffd76a' : '#fff', 30 + Math.min(g.cascade, 8) * 4);
      sfx.hit(g.cascade * 2);
    }
    if (g.cascade >= 2) comboBanner(g.cascade);
  }
  function afterClear() {
    for (const k of g.clearSet) g.grid[Math.floor(k / N)][k % N] = null;
    for (const s of g.spawns) { const ng = gem(s.t); ng.sp = s.sp; g.grid[s.r][s.c] = ng; }
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        const it = g.grid[r][c]; if (!it) continue;
        if (write !== r) { g.grid[write][c] = it; g.grid[r][c] = null; it.dy = (r - write) * CELL; it.vy = 0; }
        write--;
      }
      for (let r = write, k = 1; r >= 0; r--, k++) { const ng = gem(rint(0, 4)); ng.dy = -(write + 1) * CELL - k * 8; g.grid[r][c] = ng; }
    }
    g.phase = 'fall';
  }
  function endMove() {
    const m = g.monster;
    if (m.hp <= 0) {
      award(tune.m3StageShards * (g.stage + 1), MX, MY - 260);
      burst(MX, MY - 80, '#ffd76a', 50, 380, 6); sfx.win();
      g.phase = 'stageclear'; g.timer = 1.8; return;
    }
    g.moves--; m.count--;
    if (m.count <= 0) { g.phase = 'enemy'; g.timer = 0.8; g.lunge = 0.8; m.count = m.every; return; }
    afterTurn();
  }
  function afterTurn() {
    if (g.hp <= 0) { endRun(false, `${g.stage + 1}단계에서 탈락`); g.phase = 'done'; return; }
    if (g.moves <= 0) { endRun(false, `${g.stage + 1}단계 · 이동 횟수 끝`); g.phase = 'done'; return; }
    if (!hasMove()) { fill(); floatText('다시 섞기', BX + N * CELL / 2, BY + N * CELL / 2, '#fff', 26); }
    g.phase = 'idle'; g.cascade = 0;
  }
  function cellAt(p) {
    const c = Math.floor((p.x - BX) / CELL), r = Math.floor((p.y - BY) / CELL);
    return r >= 0 && r < N && c >= 0 && c < N ? { r, c } : null;
  }
  function update(dt) {
    g.heroFlash = g.heroFlash.map(v => Math.max(0, v - dt));
    g.partyFlash = Math.max(0, g.partyFlash - dt); g.mFlash = Math.max(0, g.mFlash - dt * 2); g.lunge = Math.max(0, g.lunge - dt);
    for (const o of g.orbs) o.t += dt;
    g.orbs = g.orbs.filter(o => { if (o.t >= o.d) { burst(MX + (vr() - 0.5) * 60, MY - 90 + (vr() - 0.5) * 60, GEM_COLORS[o.type][0], 3, 120, 3); return false; } return true; });
    g.shownDmg += (g.turnDmg - g.shownDmg) * Math.min(1, dt * 8);
    if (g.phase === 'intro') { g.timer -= dt; if (g.timer <= 0) { g.phase = 'idle'; g.cascade = 0; } return; }
    if (g.phase === 'idle') return inputIdle();
    if (g.phase === 'swap' || g.phase === 'swapback') {
      g.anim += dt;
      if (g.anim >= 0.16) {
        swapCells(g.swapA, g.swapB);
        if (g.phase === 'swapback') { g.phase = 'idle'; return; }
        const A = at(g.swapA.r, g.swapA.c), B = at(g.swapB.r, g.swapB.c);
        g.turnDmg = 0; g.shownDmg = 0; g.cascade = 1;
        if (A.sp === 3 || B.sp === 3) {
          const star = A.sp === 3 ? g.swapA : g.swapB, other = A.sp === 3 ? B : A;
          comboBanner(3, 'STAR'); resolve(findRuns(), other.t, star); return;
        }
        const runs = findRuns();
        if (!runs.length) { g.phase = 'swapback'; g.anim = 0; sfx.hurt(); return; }
        resolve(runs);
      }
      return;
    }
    if (g.phase === 'clear') {
      g.anim += dt;
      for (const k of g.clearSet) { const it = g.grid[Math.floor(k / N)][k % N]; if (it) it.clearing = g.anim; }
      if (g.anim >= 0.26) afterClear();
      return;
    }
    if (g.phase === 'fall') {
      let moving = false;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const it = g.grid[r][c]; if (!it || it.dy === 0) continue;
        if (it.dy < 0) { it.vy += 2600 * dt; it.dy = Math.min(0, it.dy + it.vy * dt); } else { it.dy = 0; }
        if (it.dy < 0) moving = true; else it.vy = 0;
      }
      if (!moving) {
        const runs = findRuns();
        if (runs.length) { g.cascade++; g.swapA = g.swapB = null; resolve(runs); } else endMove();
      }
      return;
    }
    if (g.phase === 'enemy') {
      const before = g.timer; g.timer -= dt;
      if (before > 0.45 && g.timer <= 0.45) {
        const m = g.monster, blocked = Math.min(g.shield, m.atk), dmg = m.atk - blocked;
        g.shield = 0; g.hp = Math.max(0, g.hp - dmg); g.partyFlash = 0.5; shake(0.5); sfx.hurt();
        floatText(dmg ? `-${dmg}` : '막음!', 190, 104, dmg ? '#ff6a6a' : '#9fd6ff', 30);
        if (blocked) floatText(`방어막 ${blocked}`, 190, 140, '#9fd6ff', 18);
      }
      if (g.timer <= 0) afterTurn();
      return;
    }
    if (g.phase === 'stageclear') {
      g.timer -= dt;
      if (g.timer <= 0) {
        if (g.stage >= STAGES.length - 1) { g.phase = 'done'; endRun(true, `${g.maxHp - g.hp > 0 ? '남은 체력 ' + g.hp : '무피해 클리어!'}`); }
        else { g.stage++; setupStage(); }
      }
    }
  }
  function inputIdle() {
    // keyboard: arrows move the cursor; Space picks a gem, then an arrow swaps it that way
    const dirs = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    for (const k in dirs) if (pressed(k)) {
      const [dr, dc] = dirs[k], to = { r: g.cursor.r + dr, c: g.cursor.c + dc };
      if (to.r < 0 || to.r >= N || to.c < 0 || to.c >= N) continue;
      if (g.kbSel) { trySwap({ ...g.cursor }, to); g.cursor = to; return; }
      g.cursor = to;
    }
    if (pressed('Space') || pressed('Enter')) { g.kbSel = !g.kbSel; sfx.click(); }
    for (const p of clicks) {
      const cell = cellAt(p); if (!cell) continue;
      g.cursor = { ...cell };
      if (g.sel && Math.abs(g.sel.r - cell.r) + Math.abs(g.sel.c - cell.c) === 1) { trySwap(g.sel, cell); g.drag = null; return; }
      g.sel = cell; g.drag = { ...cell, x: p.x, y: p.y }; sfx.click();
    }
    if (g.drag && mouse.down) {
      const dx = mouse.x - g.drag.x, dy = mouse.y - g.drag.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > CELL * 0.4) {
        const to = Math.abs(dx) > Math.abs(dy) ? { r: g.drag.r, c: g.drag.c + Math.sign(dx) } : { r: g.drag.r + Math.sign(dy), c: g.drag.c };
        const from = { r: g.drag.r, c: g.drag.c }; g.drag = null;
        if (to.r >= 0 && to.r < N && to.c >= 0 && to.c < N) trySwap(from, to);
      }
    }
    if (ups.length) g.drag = null;
  }
  function draw() {
    const t = clock.now(), m = g.monster;
    // party panel
    panel(18, 70, 352, 560);
    text('파티', 194, 92, 20, '#ffe08a');
    bar(40, 112, 308, 22, g.hp / g.maxHp, g.partyFlash ? '#ff6a6a' : '#4adf7a', `${g.hp} / ${g.maxHp}`, { shield: g.shield > 0 });
    if (g.shield > 0) { icon('shield', 40, 150, 11); text(`방어막 ${g.shield}`, 58, 151, 15, '#9fd6ff', 'left'); }
    HEROES.forEach((h, i) => {
      const y = 172 + i * 88, f = g.heroFlash[i];
      if (f) { rr(30, y - 4, 328, 80, 12); ctx.fillStyle = `rgba(255,215,106,${f * 0.5})`; ctx.fill(); }
      drawPortrait(h.id, 36 + (f ? -4 : 0), y + (f ? -4 : 0), 70, 70);
      drawGem(i, 132, y + 35, 40, 0, t);
      text(h.name, 160, y + 20, 17, '#fff', 'left');
      drawStars(160, y + 42, starsOf(h.id), 5, 6, 'left');
      text(EFFECT[i], 160, y + 62, 13, '#cdbbf0', 'left');
    });
    // board
    panel(BX - 14, BY - 14, N * CELL + 28, N * CELL + 28, { fill: 'rgba(14,8,36,0.92)' });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      rr(BX + c * CELL + 2, BY + r * CELL + 2, CELL - 4, CELL - 4, 8);
      ctx.fillStyle = (r + c) % 2 ? 'rgba(90,60,160,0.22)' : 'rgba(60,40,120,0.22)'; ctx.fill();
    }
    const showSel = g.sel || (g.kbSel ? g.cursor : null);
    if (showSel) { rr(BX + showSel.c * CELL, BY + showSel.r * CELL, CELL, CELL, 10); ctx.save(); ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 14; ctx.lineWidth = 3; ctx.strokeStyle = '#ffd76a'; ctx.stroke(); ctx.restore(); }
    rr(BX + g.cursor.c * CELL + 3, BY + g.cursor.r * CELL + 3, CELL - 6, CELL - 6, 8); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(BX - 4, BY - 4, N * CELL + 8, N * CELL + 8); ctx.clip();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const it = g.grid[r][c]; if (!it) continue;
      let x = cx(c), y = cy(r) + it.dy;
      if ((g.phase === 'swap' || g.phase === 'swapback') && g.swapA) {
        const k = Math.min(1, g.anim / 0.16);
        const isA = r === g.swapA.r && c === g.swapA.c, isB = r === g.swapB.r && c === g.swapB.c;
        if (isA) { x += (cx(g.swapB.c) - cx(c)) * k; y += (cy(g.swapB.r) - cy(r)) * k; }
        if (isB) { x += (cx(g.swapA.c) - cx(c)) * k; y += (cy(g.swapA.r) - cy(r)) * k; }
      }
      const sc = it.clearing ? Math.max(0, 1 - it.clearing / 0.26) * (1 + it.clearing) : 1;
      if (sc <= 0.02) continue;
      drawGem(it.t, x, y, (CELL - 8) * sc, it.sp, t, it.clearing ? 0.6 + sc * 0.4 : 1);
    }
    ctx.restore();
    // orbs flying to the monster
    for (const o of g.orbs) {
      const k = o.t / o.d, e = k * k, x = o.x + (MX - o.x) * e, y = o.y + (MY - 90 - o.y) * e - Math.sin(k * Math.PI) * 60;
      drawGem(o.type, x, y, 18, 0, t);
    }
    // monster panel
    panel(910, 70, 352, 560);
    text(`${g.stage + 1} / 3 단계`, 1086, 94, 18, '#cdbbf0');
    text(MONSTERS[m.kind].name, 1086, 122, 24, '#ffd0d0');
    bar(940, 140, 292, 22, m.hp / m.maxHp, '#ff4a5a', `${m.hp} / ${m.maxHp}`);
    const lx = g.lunge > 0.45 ? -(0.8 - g.lunge) * 120 : -g.lunge * 50;
    drawMonster(m.kind, MX + lx, MY, m.kind === 'dragon' ? 210 : m.kind === 'golem' ? 200 : 170, t, { flash: g.mFlash, flip: true });
    icon('sword', 948, 530, 13);
    text(`${m.count}턴 뒤 공격 ${m.atk}`, 968, 531, 18, m.count === 1 ? '#ff7a7a' : '#ffd0d0', 'left');
    text('남은 이동', 1000, 576, 16, '#cdbbf0');
    text(`${g.moves}`, 1000, 606, 34, g.moves <= 3 ? '#ff7a7a' : '#fff');
    if (g.turnDmg > 0) { text('이번 턴 피해', 1170, 576, 16, '#cdbbf0'); text(`${Math.round(g.shownDmg)}`, 1170, 606, 34, '#ffd76a'); }
    // header
    text(`크리스탈 퍼즐 · ${DIFF_LABEL[g.diff]}`, W / 2, 34, 24, '#ffe08a', 'center', { stroke: '#3b1166' });
    text('끌기 = 자리 바꾸기 · 연쇄 = 피해 증가 · 4개 = 줄 보석 · 5개 = 별 보석', W / 2, 62, 14, '#cdbbf0');
    coinIcon(30, 36, 11); text(`${Math.round(run.raw * tune['rewardMult_' + run.diff] * tune.goldRate)}`, 46, 37, 18, '#ffd76a', 'left');
    if (g.phase === 'intro') {
      ctx.fillStyle = 'rgba(8,4,24,0.55)'; ctx.fillRect(BX - 14, BY + 180, N * CELL + 28, 130);
      text(`${g.stage + 1}단계`, BX + N * CELL / 2, BY + 225, 40, '#ffe08a', 'center', { stroke: '#3b1166' });
      text(`${MONSTERS[m.kind].name} · 이동 ${g.moves}번`, BX + N * CELL / 2, BY + 272, 20, '#fff');
    }
    if (g.phase === 'stageclear') text('단계 클리어!', BX + N * CELL / 2, BY + 240, 48, '#ffd76a', 'center', { stroke: '#3b1166', lw: 8 });
  }
  return { name: '크리스탈 퍼즐', start, update, draw, get g() { return g; } };
})();
