// PROTOTYPE - NOT FOR PRODUCTION
// ① 별의 탑: pick three heroes, their cards join a small deck, climb a four-floor tower.
// Every card played in a turn raises the combo, and the combo multiplies damage.
'use strict';
GAMES.deck = (() => {
  const CARDS = {
    strike: { name: '일격', cost: 1, dmg: 6, kind: 'atk' },
    guard: { name: '방어', cost: 1, block: 5, kind: 'def' },
    tactic: { name: '작전 회의', cost: 0, draw: 2, kind: 'skill' },
    k_bash: { name: '방패 강타', owner: 'knight', cost: 1, dmg: 5, block: 5 },
    k_wall: { name: '철벽', owner: 'knight', cost: 2, block: 14 },
    k_charge: { name: '돌격', owner: 'knight', cost: 2, dmg: 12, block: 4 },
    a_volley: { name: '연사', owner: 'archer', cost: 1, dmg: 3, hits: 3 },
    a_pierce: { name: '관통 화살', owner: 'archer', cost: 1, dmg: 10 },
    a_rain: { name: '화살비', owner: 'archer', cost: 2, dmg: 4, hits: 2, aoe: true },
    m_meteor: { name: '유성우', owner: 'mage', cost: 2, dmg: 9, aoe: true },
    m_chain: { name: '연쇄 번개', owner: 'mage', cost: 1, dmg: 3, aoe: true, comboAdd: 2 },
    m_focus: { name: '마력 집중', owner: 'mage', cost: 0, energy: 1, draw: 1 },
    p_heal: { name: '치유의 빛', owner: 'priest', cost: 1, heal: 6, block: 3 },
    p_bless: { name: '축복', owner: 'priest', cost: 1, str: 3, draw: 1 },
    p_smite: { name: '심판', owner: 'priest', cost: 1, dmg: 7, heal: 3 },
    s_stab: { name: '급소 찌르기', owner: 'assassin', cost: 0, dmg: 4 },
    s_flurry: { name: '그림자 연격', owner: 'assassin', cost: 1, dmg: 2, hitsCombo: true },
    s_vanish: { name: '연막', owner: 'assassin', cost: 1, block: 7, draw: 1 },
  };
  const FIRST = { knight: 'k_bash', archer: 'a_volley', mage: 'm_meteor', priest: 'p_heal', assassin: 's_stab' };
  const ENEMIES = {
    slime: { hp: 16, size: 120, pattern: [{ a: 5 }, { a: 3, b: 4 }] },
    bat: { hp: 11, size: 110, pattern: [{ a: 3, n: 2 }, { a: 5 }] },
    goblin: { hp: 22, size: 130, pattern: [{ a: 7 }, { b: 6, a: 3 }, { a: 9 }] },
    skeleton: { hp: 18, size: 140, pattern: [{ a: 3, n: 3 }, { a: 6 }] },
    wolf: { hp: 20, size: 120, pattern: [{ a: 4, n: 2 }, { a: 8 }] },
    darkknight: { hp: 62, size: 190, pattern: [{ buff: 3, b: 8 }, { a: 12 }, { a: 7, n: 2 }] },
    dragon: { hp: 130, size: 250, pattern: [{ a: 9 }, { b: 14, buff: 2 }, { a: 5, n: 3 }, { a: 18, name: '불꽃 숨결' }] },
  };
  const MAP = [
    [{ type: 'fight', enemies: ['slime', 'slime'], label: '슬라임 무리' }, { type: 'fight', enemies: ['goblin', 'bat'], label: '고블린과 박쥐' }],
    [{ type: 'elite', enemies: ['darkknight'], label: '흑기사 (엘리트)' }, { type: 'rest', label: '모닥불 휴식' }],
    [{ type: 'fight', enemies: ['skeleton', 'wolf'], label: '해골과 늑대' }, { type: 'fight', enemies: ['goblin', 'goblin', 'bat'], label: '고블린 부대' }],
    [{ type: 'boss', enemies: ['dragon'], label: '심연의 드래곤' }],
  ];
  const CW = 118, CH = 166;
  let g = null;
  const q = makeQueue();

  function start(diff) {
    g = { diff, phase: 'pick', picked: [], floor: 0, deck: [], hp: 0, maxHp: 0, f: null, rewards: [], restMode: null, t: 0 };
    q.clear();
  }
  function beginClimb() {
    const sum = g.picked.reduce((a, id) => a + starsOf(id), 0);
    g.maxHp = g.hp = Math.round(tune.dkPlayerHp + tune.dkHpPerStar * sum);
    g.deck = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', ...g.picked.map(id => FIRST[id])];
    g.phase = 'map'; g.floor = 0;
  }
  const party = () => g.picked;
  const powerOf = owner => owner ? heroPower(owner) : party().reduce((a, id) => a + heroPower(id), 0) / 3;
  const living = () => g.f.enemies.filter(e => e.hp > 0);
  const comboMult = c => 1 + tune.dkComboBonus * (c - 1);
  /** Damage per hit if played now (combo counts this card). */
  function hitDmg(c, combo = g.f ? g.f.combo + 1 : 1) {
    const base = c.dmg + (c.comboAdd ? c.comboAdd * (combo - 1) : 0) + (g.f ? g.f.str : 0);
    return Math.round(base * powerOf(c.owner) * comboMult(combo));
  }
  function hitsOf(c, combo = g.f ? g.f.combo + 1 : 1) { return c.hitsCombo ? combo : c.hits || 1; }
  function desc(id) {
    const c = CARDS[id], p = powerOf(c.owner), parts = [];
    if (c.dmg) { const h = hitsOf(c); parts.push(`${c.aoe ? '모든 적에게 ' : ''}피해 ${hitDmg(c)}${h > 1 ? ` × ${h}회` : ''}`); }
    if (c.hitsCombo) parts.push('(콤보 수만큼 공격)');
    if (c.comboAdd) parts.push(`(콤보마다 +${c.comboAdd})`);
    if (c.block) parts.push(`방어도 ${Math.round(c.block * p)}`);
    if (c.heal) parts.push(`회복 ${Math.round(c.heal * p)}`);
    if (c.str) parts.push(`이번 턴 공격 +${c.str}`);
    if (c.energy) parts.push(`에너지 +${c.energy}`);
    if (c.draw) parts.push(`카드 ${c.draw}장 뽑기`);
    return parts.join(', ');
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---- fights ----
  function startFight(node) {
    const m = enemyMult(g.diff) * (1 + g.floor * tune.dkFloorGrowth);
    const n = node.enemies.length;
    g.f = {
      node, turn: 'player', energy: 0, combo: 0, str: 0, block: 0, hand: [], draw: shuffle([...g.deck]), discard: [], sel: -1, hover: -1,
      enemies: node.enemies.map((k, i) => {
        const d = ENEMIES[k], hp = Math.round(d.hp * m);
        return { kind: k, hp, max: hp, block: 0, buff: 0, pi: 0, x: n === 1 ? 960 : 760 + i * (400 / (n - 1)), y: 450, size: d.size, flash: 0, lunge: 0, mult: m };
      }),
      flash: 0, banner: node.label, bannerT: 1.4,
    };
    g.phase = 'fight';
    startTurn();
  }
  function intentOf(e) { return ENEMIES[e.kind].pattern[e.pi % ENEMIES[e.kind].pattern.length]; }
  function intentDmg(e, it) { return Math.round((it.a + e.buff) * e.mult); }
  function drawCards(n) {
    const f = g.f;
    for (let i = 0; i < n; i++) {
      if (!f.draw.length) { if (!f.discard.length) return; f.draw = shuffle(f.discard); f.discard = []; }
      if (f.hand.length >= 10) return;
      f.hand.push(f.draw.pop());
    }
  }
  function startTurn() {
    const f = g.f;
    f.turn = 'player'; f.energy = tune.dkEnergy; f.combo = 0; f.str = 0; f.block = 0; f.sel = -1;
    drawCards(tune.dkHand);
  }
  function playCard(i, target) {
    const f = g.f, id = f.hand[i], c = CARDS[id];
    if (c.cost > f.energy) { floatText('에너지 부족', W / 2, 500, '#ff9a9a', 22); sfx.hurt(); return; }
    f.energy -= c.cost; f.hand.splice(i, 1); f.sel = -1; f.combo++;
    const combo = f.combo, p = powerOf(c.owner);
    events.push({ type: 'card', id, combo });
    floatText(c.name, 330, 160, c.owner ? HERO[c.owner].color : '#fff', 26);
    if (c.dmg) {
      const hits = hitsOf(c, combo), dmg = hitDmg(c, combo);
      for (let h = 0; h < hits; h++) {
        q.push(() => {
          const targets = c.aoe ? living() : [target && target.hp > 0 ? target : living()[0]].filter(Boolean);
          targets.forEach(e => hurtEnemy(e, dmg, combo + h));
        }, 0.13);
      }
    }
    q.push(() => {
      if (c.block) { f.block += Math.round(c.block * p); floatText(`방어도 +${Math.round(c.block * p)}`, 230, 330, '#9fd6ff', 22); }
      if (c.heal) { const v = Math.round(c.heal * p); g.hp = Math.min(g.maxHp, g.hp + v); floatText(`+${v}`, 230, 300, '#6fe08a', 26); sfx.heal(); }
      if (c.str) f.str += c.str;
      if (c.energy) f.energy += c.energy;
      if (c.draw) drawCards(c.draw);
      f.discard.push(id);
      if (combo >= 2) comboBanner(combo);
      if (!living().length) q.push(winFight, 0.7);
    }, 0.12);
  }
  function hurtEnemy(e, dmg, n) {
    const blocked = Math.min(e.block, dmg); e.block -= blocked; const d = dmg - blocked;
    e.hp = Math.max(0, e.hp - d); e.flash = 0.4;
    floatText(blocked && !d ? '막음' : `${d}`, e.x + (vr() - 0.5) * 40, e.y - e.size - 10, n >= 3 ? '#ffd76a' : '#fff', 28 + Math.min(n, 8) * 3);
    burst(e.x, e.y - e.size / 2, n >= 3 ? '#ffd76a' : '#ffffff', 8 + n * 2, 220, 4);
    sfx.hit(n * 2); shake(0.12 + Math.min(n, 6) * 0.04);
    if (e.hp <= 0) { burst(e.x, e.y - e.size / 2, '#c58cff', 30, 320, 5); }
  }
  function endTurn() {
    const f = g.f; f.turn = 'enemy';
    f.discard.push(...f.hand); f.hand = [];
    for (const e of living()) {
      q.push(() => { e.block = 0; e.lunge = 0.35; }, 0.18);
      const it = intentOf(e);
      q.push(() => {
        if (e.hp <= 0) return;
        if (it.b) { e.block += Math.round(it.b * e.mult); floatText(`방어 ${Math.round(it.b * e.mult)}`, e.x, e.y - e.size - 30, '#9fd6ff', 22); }
        if (it.buff) { e.buff += it.buff; floatText(`공격 +${it.buff}`, e.x, e.y - e.size - 54, '#ffae5a', 22); }
        if (it.name) floatText(it.name, e.x, e.y - e.size - 80, '#ff8a5a', 30);
      }, 0.15);
      for (let h = 0; h < (it.a ? it.n || 1 : 0); h++) q.push(() => { if (e.hp > 0) hurtPlayer(intentDmg(e, it)); }, 0.2);
      q.push(() => { e.pi++; }, 0.1);
    }
    q.push(() => { if (g.hp > 0) startTurn(); }, 0.1);
  }
  function hurtPlayer(dmg) {
    const f = g.f, blocked = Math.min(f.block, dmg); f.block -= blocked; const d = dmg - blocked;
    g.hp = Math.max(0, g.hp - d); f.flash = 0.4; shake(0.35); sfx.hurt();
    floatText(d ? `-${d}` : '막음!', 230, 300, d ? '#ff6a6a' : '#9fd6ff', 30);
    if (g.hp <= 0) { q.clear(); g.phase = 'done'; endRun(false, `${g.floor + 1}층에서 탈락`); }
  }
  function winFight() {
    const t = g.f.node.type, mult = t === 'boss' ? 4 : t === 'elite' ? 2 : 1;
    award(tune.dkFightShards * mult, 960, 200);
    if (t === 'boss') { g.phase = 'done'; endRun(true, `남은 체력 ${g.hp} / ${g.maxHp}`); return; }
    const pool = Object.keys(CARDS).filter(id => !CARDS[id].owner ? id === 'tactic' : party().includes(CARDS[id].owner));
    g.rewards = shuffle(pool).slice(0, 3);
    g.phase = 'reward';
  }
  function nextFloor() { g.floor++; g.phase = 'map'; g.f = null; }

  // ---- update ----
  function update(dt) {
    g.t += dt;
    if (g.phase === 'pick') {
      HEROES.forEach((h, i) => {
        if (btnClicked('pick-' + h.id)) {
          const k = g.picked.indexOf(h.id);
          if (k >= 0) g.picked.splice(k, 1); else if (g.picked.length < 3) g.picked.push(h.id);
          sfx.click();
        }
      });
      if (pressed('Enter') || pressed('Space')) { // keyboard: take the three strongest
        g.picked = [...HEROES].sort((a, b) => starsOf(b.id) - starsOf(a.id)).slice(0, 3).map(h => h.id); beginClimb(); return;
      }
      if (btnClicked('climb') && g.picked.length === 3) { sfx.click(); beginClimb(); }
      return;
    }
    if (g.phase === 'map') {
      MAP[g.floor].forEach((node, i) => {
        if (btnClicked('node-' + i) || (pressed('Digit' + (i + 1))) || (i === 0 && (pressed('Enter') || pressed('Space')))) {
          sfx.click();
          if (node.type === 'rest') { g.phase = 'rest'; g.restMode = null; } else startFight(node);
        }
      });
      return;
    }
    if (g.phase === 'reward') {
      g.rewards.forEach((id, i) => { if (btnClicked('rw-' + i)) { g.deck.push(id); sfx.up(); floatText(`${CARDS[id].name} 획득`, W / 2, 200, '#ffd76a', 28); nextFloor(); } });
      if (btnClicked('rw-skip')) { sfx.click(); nextFloor(); }
      return;
    }
    if (g.phase === 'rest') {
      if (g.restMode === 'remove') {
        g.deck.forEach((id, i) => { if (btnClicked('rm-' + i)) { floatText(`${CARDS[id].name} 제거`, W / 2, 160, '#ffae5a', 26); g.deck.splice(i, 1); sfx.click(); nextFloor(); } });
        if (btnClicked('rm-back')) g.restMode = null;
        return;
      }
      if (btnClicked('rest-heal')) { const v = Math.round(g.maxHp * tune.dkRestHeal); g.hp = Math.min(g.maxHp, g.hp + v); sfx.heal(); floatText(`+${v}`, W / 2, 300, '#6fe08a', 34); nextFloor(); }
      if (btnClicked('rest-remove')) { g.restMode = 'remove'; sfx.click(); }
      return;
    }
    if (g.phase !== 'fight') return;
    const f = g.f;
    f.flash = Math.max(0, f.flash - dt); f.bannerT = Math.max(0, f.bannerT - dt);
    for (const e of f.enemies) { e.flash = Math.max(0, e.flash - dt); e.lunge = Math.max(0, e.lunge - dt); }
    q.update(dt);
    if (q.busy || f.turn !== 'player' || g.phase !== 'fight') return;
    // hover + clicks on cards and enemies
    const lay = handLayout();
    f.hover = -1;
    for (let i = lay.length - 1; i >= 0; i--) if (hover(lay[i].x, lay[i].y - 30, CW, CH + 30)) { f.hover = i; break; }
    if (f.sel >= 0) {
      for (const e of living()) if (clickIn(e.x - 75, e.y - e.size, 150, e.size + 30)) { playCard(f.sel, e); return; }
    }
    for (let i = lay.length - 1; i >= 0; i--) {
      if (clickIn(lay[i].x, lay[i].y - (i === f.hover ? 30 : 0), CW, CH)) { pickCard(i); return; }
    }
    for (let i = 0; i < 9; i++) if (pressed('Digit' + (i + 1)) && i < f.hand.length) { pickCard(i); return; }
    if (btnClicked('end') || pressed('KeyE')) { sfx.click(); endTurn(); return; }
    if (clicks.length) f.sel = -1;
  }
  function pickCard(i) {
    const f = g.f, c = CARDS[f.hand[i]];
    if (c.cost > f.energy) { floatText('에너지 부족', W / 2, 500, '#ff9a9a', 22); sfx.hurt(); return; }
    if (c.dmg && !c.aoe && living().length > 1) { f.sel = f.sel === i ? -1 : i; sfx.click(); return; }
    playCard(i, living()[0]);
  }
  function handLayout() {
    const n = g.f.hand.length, gap = Math.min(CW + 10, 760 / Math.max(1, n));
    const x0 = W / 2 - ((n - 1) * gap + CW) / 2;
    return g.f.hand.map((_, i) => ({ x: x0 + i * gap, y: 540, rot: (i - (n - 1) / 2) * 0.04 }));
  }

  // ---- draw ----
  function drawCard(id, x, y, opts = {}) {
    const c = CARDS[id], col = c.owner ? HERO[c.owner].color : '#b9a8e0';
    ctx.save();
    if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 20; }
    rr(x, y, CW, CH, 10);
    const g2 = ctx.createLinearGradient(x, y, x, y + CH); g2.addColorStop(0, '#3a1f6e'); g2.addColorStop(1, '#170b33');
    ctx.fillStyle = g2; ctx.fill(); ctx.restore();
    rr(x, y, CW, CH, 10); ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.stroke();
    if (c.owner) drawPortrait(c.owner, x + 12, y + 26, CW - 24, 58, starsOf(c.owner), { lw: 2 });
    else { rr(x + 12, y + 26, CW - 24, 58, 9); ctx.fillStyle = '#24124a'; ctx.fill(); icon(c.dmg ? 'sword' : c.block ? 'shield' : 'bolt', x + CW / 2, y + 55, 20); }
    text(c.name, x + CW / 2 + 8, y + 14, c.name.length > 4 ? 13 : 15, '#fff');
    icon('mana', x + 14, y + 14, 13); text(`${c.cost}`, x + 14, y + 15, 14, '#fff', 'center', { stroke: '#0c2e7a', lw: 3 });
    textBox(desc(id), x + CW / 2, y + 100, CW - 14, 13, '#f0e8ff', 15);
    if (c.owner) text(HERO[c.owner].short, x + CW / 2, y + CH - 12, 12, col);
    if (opts.dim) { rr(x, y, CW, CH, 10); ctx.fillStyle = 'rgba(10,5,25,0.55)'; ctx.fill(); }
  }
  function header(sub) {
    text(`별의 탑 · ${DIFF_LABEL[g.diff]}`, W / 2, 30, 24, '#ffe08a', 'center', { stroke: '#3b1166' });
    if (sub) text(sub, W / 2, 58, 15, '#cdbbf0');
    coinIcon(30, 32, 11); text(`${Math.round(run.raw * tune['rewardMult_' + run.diff] * tune.goldRate)}`, 46, 33, 18, '#ffd76a', 'left');
  }
  function drawParty(x, y) {
    party().forEach((id, i) => drawPortrait(id, x + i * 64, y, 58, 58, starsOf(id), g.f && g.f.flash ? { flash: g.f.flash } : {}));
    bar(x, y + 66, 186, 20, g.hp / g.maxHp, '#4adf7a', `${g.hp} / ${g.maxHp}`, { shield: g.f && g.f.block > 0 });
  }
  function draw() {
    const t = clock.now();
    if (g.phase === 'pick') {
      header('고양이 3마리 선택 · Enter = 강한 순서');
      HEROES.forEach((h, i) => {
        const x = 90 + i * 225, y = 100, on = g.picked.includes(h.id);
        buttons.push({ id: 'pick-' + h.id, x, y, w: 180, h: 268 });
        drawHeroCard(h.id, x, y - (on ? 10 : 0), 180, starsOf(h.id), on ? { glow: '#ffd76a' } : { dim: g.picked.length >= 3 ? 0.5 : 0 });
        drawCard(FIRST[h.id], x + 31, y + 290, { glow: on ? '#ffd76a' : null });
      });
      button('climb', W / 2 - 150, 640, 300, 56, `탑에 오르기 (${g.picked.length}/3)`, { enabled: g.picked.length === 3, color: '#7a3cff' });
      return;
    }
    if (g.phase === 'map') {
      header('다음 층 선택');
      drawParty(40, 90);
      text(`덱 ${g.deck.length}장`, 133, 200, 16, '#e8dcff');
      for (let fl = MAP.length - 1; fl >= 0; fl--) {
        const y = 600 - fl * 140, nodes = MAP[fl];
        text(`${fl + 1}층`, 330, y, 18, fl === g.floor ? '#ffe08a' : '#8d86a0');
        nodes.forEach((node, i) => {
          const x = W / 2 - (nodes.length - 1) * 170 + i * 340 - 140;
          if (fl < MAP.length - 1) MAP[fl + 1].forEach((_, j) => {
            const nx = W / 2 - (MAP[fl + 1].length - 1) * 170 + j * 340;
            ctx.beginPath(); ctx.moveTo(x + 140, y - 30); ctx.lineTo(nx, y - 110); ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,215,106,0.3)'; ctx.stroke(); ctx.setLineDash([]);
          });
          const cur = fl === g.floor, done = fl < g.floor;
          const lbl = { fight: '전투', elite: '엘리트', rest: '휴식', boss: '보스' }[node.type];
          button('node-' + i, x, y - 30, 280, 60, `${lbl}: ${node.label}`, { enabled: cur, color: node.type === 'elite' ? '#a0303a' : node.type === 'rest' ? '#2e8a4a' : node.type === 'boss' ? '#b0701a' : '#5b2bb5', size: 17, sub: cur ? (node.type === 'elite' ? '보상 2배 · 위험' : node.type === 'rest' ? '회복 또는 카드 제거' : node.type === 'boss' ? '마지막 층' : `숫자 ${i + 1}`) : done ? '지나옴' : '' });
          if (node.enemies && cur) node.enemies.forEach((k, j) => drawMonster(k, x + 300 + j * 34, y + 26, 44, t));
        });
      }
      return;
    }
    if (g.phase === 'reward') {
      header('보상 · 카드 1장 또는 건너뛰기');
      g.rewards.forEach((id, i) => {
        const x = W / 2 - 220 + i * 160 - CW / 2 + 60, y = 220;
        buttons.push({ id: 'rw-' + i, x, y, w: CW, h: CH });
        drawCard(id, x, y - (hover(x, y, CW, CH) ? 12 : 0), { glow: hover(x, y, CW, CH) ? '#ffd76a' : null });
      });
      button('rw-skip', W / 2 - 100, 470, 200, 50, '건너뛰기', { color: '#4a3a6a' });
      return;
    }
    if (g.phase === 'rest') {
      header('모닥불 · 회복 또는 카드 1장 버리기');
      drawParty(W / 2 - 93, 100);
      if (g.restMode === 'remove') {
        g.deck.forEach((id, i) => {
          const x = 60 + (i % 9) * 130, y = 240 + Math.floor(i / 9) * 180;
          buttons.push({ id: 'rm-' + i, x, y, w: CW, h: CH });
          drawCard(id, x, y, { glow: hover(x, y, CW, CH) ? '#ff8a5a' : null });
        });
        button('rm-back', W - 200, 650, 160, 46, '뒤로', { color: '#4a3a6a' });
      } else {
        drawFire(W / 2, 400, t);
        button('rest-heal', W / 2 - 320, 520, 280, 70, `회복하기 (+${Math.round(g.maxHp * tune.dkRestHeal)})`, { color: '#2e8a4a' });
        button('rest-remove', W / 2 + 40, 520, 280, 70, '카드 1장 제거', { color: '#a0303a' });
      }
      return;
    }
    if (g.phase === 'fight' || g.phase === 'done') {
      const f = g.f; if (!f) return;
      header(`${g.floor + 1}층 · ${f.node.label}`);
      // party
      party().forEach((id, i) => drawHeroCard(id, 40 + i * 118, 120 + (i % 2) * 16, 110, starsOf(id), f.flash ? { glow: '#ff5a5a' } : {}));
      bar(50, 330, 330, 24, g.hp / g.maxHp, '#4adf7a', `${g.hp} / ${g.maxHp}`, { shield: f.block > 0 });
      if (f.block) { icon('shield', 60, 372, 13); text(`방어도 ${f.block}`, 80, 373, 18, '#9fd6ff', 'left'); }
      if (f.str) { icon('up', 230, 372, 11); text(`공격 +${f.str}`, 248, 373, 18, '#ffae5a', 'left'); }
      // combo meter
      if (f.combo > 0) { text(`콤보 ${f.combo}`, 215, 420, 30, '#ffd76a', 'center', { stroke: '#3b1166' }); text(`피해 ×${comboMult(f.combo + 1).toFixed(2)} (다음 카드)`, 215, 450, 15, '#e8dcff'); }
      // enemies
      for (const e of f.enemies) {
        if (e.hp <= 0) continue;
        const sel = f.sel >= 0 && hover(e.x - 75, e.y - e.size, 150, e.size + 30);
        if (f.sel >= 0) { ctx.save(); ctx.globalAlpha = sel ? 0.4 : 0.15; ellipse(e.x, e.y, 80, 16); ctx.fillStyle = '#ffd76a'; ctx.fill(); ctx.restore(); }
        drawMonster(e.kind, e.x - (e.lunge > 0 ? Math.sin(e.lunge / 0.35 * Math.PI) * 40 : 0), e.y, e.size, t, { flash: e.flash, flip: true });
        bar(e.x - 70, e.y + 14, 140, 16, e.hp / e.max, '#ff4a5a', `${e.hp}/${e.max}`, { shield: e.block > 0 });
        if (e.block) text(`방어 ${e.block}`, e.x, e.y + 44, 14, '#9fd6ff');
        // intent
        const it = intentOf(e), iy = e.y - e.size - 28;
        let ix = e.x - (it.a && (it.b || it.buff) ? 26 : 0);
        if (it.a) { icon('sword', ix, iy, 14, '#ff8080'); text(`${intentDmg(e, it)}${it.n > 1 ? '×' + it.n : ''}`, ix + 20, iy, 20, '#ff9a9a', 'left', { stroke: '#2a0c16' }); ix += 62; }
        if (it.b) { icon('shield', ix, iy, 12); ix += 26; }
        if (it.buff) icon('up', ix, iy, 11);
      }
      if (f.sel >= 0) text('공격 대상 선택', 960, 140, 20, '#ffd76a', 'center', { stroke: '#3b1166' });
      // piles, energy, end turn
      ctx.save(); ctx.shadowColor = '#5ab0ff'; ctx.shadowBlur = 18; icon('mana', 90, 610, 38); ctx.restore();
      text(`${f.energy}/${tune.dkEnergy}`, 90, 612, 24, '#fff', 'center', { stroke: '#0c2e7a' });
      text(`뽑을 카드 ${f.draw.length}`, 90, 668, 14, '#cdbbf0');
      text(`버린 카드 ${f.discard.length}`, 90, 690, 14, '#cdbbf0');
      button('end', W - 210, 620, 180, 56, '턴 종료 (E)', { color: '#b0701a', enabled: f.turn === 'player' && !q.busy });
      // hand
      const lay = handLayout();
      f.hand.forEach((id, i) => {
        if (i === f.hover || i === f.sel) return;
        const L = lay[i]; ctx.save(); ctx.translate(L.x + CW / 2, L.y + CH / 2); ctx.rotate(L.rot); drawCard(id, -CW / 2, -CH / 2, { dim: CARDS[id].cost > f.energy }); ctx.restore();
      });
      for (const i of [f.hover, f.sel]) if (i >= 0 && i < f.hand.length && !(i === f.sel && i === f.hover && i !== f.sel)) {
        const L = lay[i]; drawCard(f.hand[i], L.x, L.y - 40, { glow: i === f.sel ? '#ffd76a' : '#c58cff', dim: CARDS[f.hand[i]].cost > f.energy });
      }
      if (f.turn === 'enemy') text('적의 차례', W / 2, 500, 28, '#ff9a9a', 'center', { stroke: '#2a0c16' });
      if (f.bannerT > 0) { ctx.globalAlpha = Math.min(1, f.bannerT); text(f.node.label, W / 2, 250, 48, '#fff', 'center', { stroke: '#3b1166', lw: 8 }); ctx.globalAlpha = 1; }
    }
  }
  function drawFire(x, y, t) {
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(x - 30 + i * 30, y + 30); ctx.rotate(-0.5 + i * 0.5); ctx.fillStyle = '#6a3a10'; ctx.fillRect(-40, -6, 80, 12); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(-40, -6, 80, 12); ctx.restore(); }
    for (const [c, s] of [['#ff5a2a', 1], ['#ffb03a', 0.7], ['#fff2a0', 0.4]]) {
      const fl = Math.sin(t * 9) * 6 * s;
      ctx.beginPath(); ctx.moveTo(x - 46 * s, y + 24); ctx.quadraticCurveTo(x - 50 * s, y - 40 * s, x + fl, y - 110 * s); ctx.quadraticCurveTo(x + 50 * s, y - 40 * s, x + 46 * s, y + 24); ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
    }
  }
  return { name: '별의 탑', start, update, draw, forfeit() { q.clear(); }, get g() { return g; } };
})();
