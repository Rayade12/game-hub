// PROTOTYPE - NOT FOR PRODUCTION
// ④ 결투장: a lane duel against three AI duelists in a row. Units strike straight across their
// lane at the end of their owner's turn; the AI's attacks are shown before you end your turn.
'use strict';
GAMES.duel = (() => {
  const DC = {
    knight: { hero: 'knight', cost: 2, atk: 2, hp: 6, text: '튼튼한 방패' },
    archer: { hero: 'archer', cost: 2, atk: 3, hp: 2, ranged: true, text: '원거리: 가장 약한 적 유닛을 쏨' },
    mage: { hero: 'mage', cost: 4, atk: 2, hp: 3, onPlay: 'aoe', v: 2, text: '등장: 적 유닛 모두에게 2 (+콤보)' },
    priest: { hero: 'priest', cost: 3, atk: 1, hp: 4, endHeal: 2, text: '턴 끝: 아군 모두 2 회복' },
    assassin: { hero: 'assassin', cost: 3, atk: 4, hp: 2, onPlay: 'snipe', v: 3, text: '등장: 가장 약한 적 유닛에게 3' },
    recruit: { name: '견습 병사', cost: 1, atk: 1, hp: 2, text: '' },
    fireball: { name: '화염구', cost: 3, spell: 'enemy', dmg: 5, text: '적 하나(유닛 또는 결투사)에게 5 (+콤보)' },
    bless: { name: '축복', cost: 1, spell: 'ally', buff: 2, text: '아군 유닛 하나 +2/+2' },
    starlight: { name: '별빛', cost: 2, spell: 'none', draw: 2, text: '카드 2장 뽑기' },
    chain: { name: '연쇄 번개', cost: 4, spell: 'none', aoe: 2, text: '적 유닛 모두에게 2 (+콤보)' },
    // the AI's cards
    m_goblin: { mon: 'goblin', cost: 1, atk: 2, hp: 1 }, m_bat: { mon: 'bat', cost: 2, atk: 2, hp: 2, flying: true, text: '비행: 항상 결투사를 공격' },
    m_slime: { mon: 'slime', cost: 2, atk: 1, hp: 4 }, m_wolf: { mon: 'wolf', cost: 3, atk: 4, hp: 2 },
    m_skeleton: { mon: 'skeleton', cost: 2, atk: 2, hp: 3, ranged: true, text: '원거리' }, m_golem: { mon: 'golem', cost: 5, atk: 4, hp: 9 },
    m_dk: { mon: 'darkknight', cost: 4, atk: 5, hp: 5 },
    rock: { name: '돌팔매', cost: 2, spell: 'enemy', dmg: 3, text: '3 피해' }, curse: { name: '저주', cost: 3, spell: 'enemy', dmg: 4, text: '4 피해' },
    breath: { name: '불꽃 숨결', cost: 5, spell: 'none', aoe: 3, face: 3, text: '적 유닛 모두와 결투사에게 3' },
  };
  const PLAYER_DECK = ['knight', 'knight', 'archer', 'archer', 'mage', 'mage', 'priest', 'priest', 'assassin', 'assassin', 'recruit', 'recruit', 'fireball', 'fireball', 'bless', 'bless', 'starlight', 'starlight', 'chain', 'chain'];
  const OPP = [
    { name: '고블린 두목', mon: 'goblin', deck: { m_goblin: 6, m_bat: 4, m_slime: 4, m_wolf: 4, rock: 2 } },
    { name: '해골 군주', mon: 'lich', deck: { m_skeleton: 6, m_wolf: 3, m_slime: 4, m_golem: 3, curse: 4 } },
    { name: '심연의 드래곤', mon: 'dragon', deck: { m_dk: 4, m_golem: 3, m_skeleton: 4, m_wolf: 4, breath: 3, curse: 2 } },
  ];
  const LX = i => 345 + i * 150, AY = 150, PY = 330, UW = 116, UH = 140, CW = 112, CH = 154;
  const q = makeQueue();
  let g = null;
  const nameOf = id => DC[id].name || (DC[id].hero ? HERO[DC[id].hero].name : MONSTERS[DC[id].mon].name.replace(/ \(.*\)/, ''));

  function start(diff) { g = { diff, opp: 0, phase: 'intro', timer: 1.6 }; q.clear(); startMatch(); }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function startMatch() {
    const o = OPP[g.opp], aiDeck = [];
    for (const k in o.deck) for (let i = 0; i < o.deck[k]; i++) aiDeck.push(k);
    Object.assign(g, {
      phase: 'intro', timer: 1.6, turn: 'player', turnNo: 1, life: g.opp === 0 ? tune.duLife : g.life, maxLife: tune.duLife,
      aiLife: Math.round((tune.duAiLife + g.opp * tune.duAiLifeStep) * enemyMult(g.diff)), deck: shuffle([...PLAYER_DECK]), aiDeck: shuffle(aiDeck),
      hand: [], aiHand: [], pUnits: Array(5).fill(null), aUnits: Array(5).fill(null), mana: 0, maxMana: 0, aiMana: 0, combo: 0, sel: -1, show: null, faceFlash: 0, aiFlash: 0, swings: [],
    });
    g.aiMax = g.aiLife;
    if (g.opp > 0) g.life = Math.min(tune.duLife, g.life + 8);
    for (let i = 0; i < tune.duStartHand; i++) drawFrom('p');
    for (let i = 0; i < tune.duStartHand + 1; i++) drawFrom('a'); // the second seat starts with one more card
  }
  function drawFrom(side) {
    const d = side === 'p' ? g.deck : g.aiDeck, h = side === 'p' ? g.hand : g.aiHand;
    if (d.length && h.length < 9) h.push(d.pop());
  }
  function makeUnit(id, side) {
    const c = DC[id]; let atk = c.atk, hp = c.hp;
    if (c.hero) { const s = starsOf(c.hero) - 1; atk += Math.floor(s * 0.6); hp += s; }
    if (side === 'a') { hp = Math.max(1, Math.round(hp * enemyMult(g.diff))); atk += g.diff === 'hard' ? 1 : 0; }
    return { id, atk, hp, max: hp, sleep: true, flash: 0, ranged: !!c.ranged, flying: !!c.flying, endHeal: c.endHeal || 0, lunge: 0 };
  }
  const units = side => (side === 'p' ? g.pUnits : g.aUnits);
  function startPlayerTurn() {
    g.turn = 'player'; g.maxMana = Math.min(tune.duMaxMana, g.turnNo); g.mana = g.maxMana; g.combo = 0;
    g.pUnits.forEach(u => u && (u.sleep = false));
    drawFrom('p');
  }
  function hurtUnit(side, i, n, big) {
    const u = units(side)[i]; if (!u) return;
    u.hp -= n; u.flash = 0.35;
    floatText(`-${n}`, LX(i), (side === 'p' ? PY : AY) - 10, big ? '#ffd76a' : '#ff9a9a', big ? 30 : 24);
    burst(LX(i), side === 'p' ? PY : AY, big ? '#ffd76a' : '#ff8a8a', 10, 200, 4);
    if (u.hp <= 0) { units(side)[i] = null; burst(LX(i), side === 'p' ? PY : AY, '#c58cff', 24, 300, 5); }
  }
  function hurtFace(side, n) {
    if (side === 'p') { g.life -= n; g.faceFlash = 0.4; floatText(`-${n}`, 130, 470, '#ff6a6a', 32); shake(0.35); sfx.hurt(); }
    else { g.aiLife -= n; g.aiFlash = 0.4; floatText(`-${n}`, 130, 150, '#ffd76a', 32); shake(0.25); sfx.hit(5); }
    checkEnd();
  }
  function checkEnd() {
    if (g.phase !== 'play') return;
    if (g.aiLife <= 0) {
      q.clear(); g.phase = 'won'; g.timer = 1.8; sfx.win();
      award(tune.duWinShards * (g.opp + 1), 130, 120); burst(130, 150, '#ffd76a', 50, 380, 6);
    } else if (g.life <= 0) { q.clear(); g.phase = 'done'; endRun(false, `${OPP[g.opp].name}에게 패배`); }
  }
  const weakest = side => { let best = -1; units(side).forEach((u, i) => { if (u && (best < 0 || u.hp < units(side)[best].hp)) best = i; }); return best; };
  /** The attack a unit makes at its owner's turn end: a lane index of the foe, or -1 for the face. */
  function targetOf(side, i) {
    const u = units(side)[i], foe = side === 'p' ? 'a' : 'p';
    if (u.flying) return -1;
    if (u.ranged) { const w = weakest(foe); return w; }
    return units(foe)[i] ? i : -1;
  }
  function attackPhase(side) {
    for (let i = 0; i < 5; i++) {
      q.push(() => {
        const u = units(side)[i]; if (!u || u.sleep || g.phase !== 'play') return;
        const t = targetOf(side, i), foe = side === 'p' ? 'a' : 'p';
        u.lunge = 0.3; g.swings.push({ from: i, side, to: t, t: 0 });
        if (t >= 0) hurtUnit(foe, t, u.atk); else hurtFace(foe, u.atk);
        sfx.hit(i * 2);
      }, units(side)[i] && !units(side)[i].sleep ? 0.38 : 0);
    }
    q.push(() => {
      units(side).forEach(u => {
        if (!u || !u.endHeal) return;
        units(side).forEach((a, j) => { if (a && a.hp < a.max) { a.hp = Math.min(a.max, a.hp + u.endHeal); floatText(`+${u.endHeal}`, LX(j), (side === 'p' ? PY : AY) - 40, '#6fe08a', 20); } });
        sfx.heal();
      });
    }, 0.2);
  }
  function play(side, hi, target) {
    const hand = side === 'p' ? g.hand : g.aiHand, id = hand[hi], c = DC[id];
    hand.splice(hi, 1);
    if (side === 'p') { g.mana -= c.cost; g.combo++; g.sel = -1; } else g.aiMana -= c.cost;
    const combo = side === 'p' ? g.combo : 1, bonus = combo - 1, foe = side === 'p' ? 'a' : 'p';
    g.show = { id, side, t: 0 };
    events.push({ type: 'duel-card', side, id, combo });
    if (!c.spell) {
      units(side)[target.lane] = makeUnit(id, side);
      burst(LX(target.lane), side === 'p' ? PY : AY, c.hero ? HERO[c.hero].color : '#9a8ac0', 16, 200, 4);
      if (c.onPlay === 'aoe') q.push(() => units(foe).forEach((u, i) => u && hurtUnit(foe, i, c.v + bonus, bonus > 0)), 0.3);
      if (c.onPlay === 'snipe') q.push(() => { const w = weakest(foe); if (w >= 0) hurtUnit(foe, w, c.v, false); }, 0.3);
    } else {
      if (c.dmg) q.push(() => { const d = c.dmg + (side === 'p' ? bonus : 0); if (target.face) hurtFace(foe, d); else hurtUnit(foe, target.lane, d, bonus > 0); }, 0.3);
      if (c.buff) q.push(() => { const u = units(side)[target.lane]; if (u) { u.atk += c.buff; u.hp += c.buff; u.max += c.buff; floatText(`+${c.buff}/+${c.buff}`, LX(target.lane), PY - 50, '#ffd76a', 24); sfx.heal(); } }, 0.25);
      if (c.draw) { for (let i = 0; i < c.draw; i++) drawFrom(side); }
      if (c.aoe) q.push(() => { units(foe).forEach((u, i) => u && hurtUnit(foe, i, c.aoe + (side === 'p' ? bonus : 0), bonus > 0)); if (c.face) hurtFace(foe, c.face); shake(0.4); }, 0.35);
    }
    if (side === 'p' && combo >= 2) q.push(() => comboBanner(combo), 0.05);
    q.push(() => checkEnd(), 0.05);
  }
  function endTurn() {
    g.turn = 'busy'; g.sel = -1;
    attackPhase('p');
    q.push(() => { if (g.phase === 'play') aiTurn(); }, 0.3);
  }
  function aiTurn() {
    g.turn = 'ai';
    g.aiMana = Math.min(tune.duMaxMana, g.turnNo); drawFrom('a');
    g.aUnits.forEach(u => u && (u.sleep = false));
    // play the dearest card it can afford, again and again
    const plan = () => {
      const opts = g.aiHand.map((id, i) => ({ id, i })).filter(o => DC[o.id].cost <= g.aiMana).sort((a, b) => DC[b.id].cost - DC[a.id].cost);
      for (const o of opts) {
        const c = DC[o.id];
        if (!c.spell) {
          const empty = [0, 1, 2, 3, 4].filter(i => !g.aUnits[i]); if (!empty.length) continue;
          const threat = empty.slice().sort((a, b) => ((g.pUnits[b] && g.pUnits[b].atk) || 0) - ((g.pUnits[a] && g.pUnits[a].atk) || 0));
          return { o, target: { lane: (g.pUnits[threat[0]] ? threat[0] : empty[rint(0, empty.length - 1)]) } };
        }
        if (c.spell === 'enemy') {
          let best = -1; g.pUnits.forEach((u, i) => { if (u && (best < 0 || u.atk > g.pUnits[best].atk)) best = i; });
          return { o, target: best >= 0 && (g.pUnits[best].hp <= c.dmg || g.life > c.dmg + 4) ? { lane: best } : { face: true } };
        }
        if (c.spell === 'none') return { o, target: {} };
      }
      return null;
    };
    const step = () => {
      if (g.phase !== 'play') return;
      const p = plan();
      if (p) { play('a', p.o.i, p.target); q.push(step, 0.75); return; }
      attackPhase('a');
      q.push(() => { if (g.phase === 'play') { g.turnNo++; startPlayerTurn(); } }, 0.2);
    };
    q.push(step, 0.5);
  }
  function needsLane(c) { return !c.spell; }
  function update(dt) {
    if (g.phase === 'intro') { g.timer -= dt; if (g.timer <= 0) { g.phase = 'play'; startPlayerTurn(); } return; }
    if (g.phase === 'won') {
      g.timer -= dt;
      if (g.timer <= 0) { if (g.opp >= OPP.length - 1) { g.phase = 'done'; endRun(true, `남은 생명력 ${g.life}`); } else { g.opp++; startMatch(); } }
      return;
    }
    if (g.phase !== 'play') return;
    g.faceFlash = Math.max(0, g.faceFlash - dt); g.aiFlash = Math.max(0, g.aiFlash - dt);
    if (g.show) { g.show.t += dt; if (g.show.t > 0.9) g.show = null; }
    for (const s of g.swings) s.t += dt; g.swings = g.swings.filter(s => s.t < 0.3);
    [...g.pUnits, ...g.aUnits].forEach(u => u && (u.flash = Math.max(0, u.flash - dt), u.lunge = Math.max(0, u.lunge - dt)));
    q.update(dt);
    if (q.busy || g.turn !== 'player') return;
    // targets for a selected card
    if (g.sel >= 0) {
      const c = DC[g.hand[g.sel]];
      for (let i = 0; i < 5; i++) {
        if (needsLane(c) && !g.pUnits[i] && clickIn(LX(i) - UW / 2, PY - UH / 2, UW, UH)) { play('p', g.sel, { lane: i }); return; }
        if (c.spell === 'ally' && g.pUnits[i] && clickIn(LX(i) - UW / 2, PY - UH / 2, UW, UH)) { play('p', g.sel, { lane: i }); return; }
        if (c.spell === 'enemy' && g.aUnits[i] && clickIn(LX(i) - UW / 2, AY - UH / 2, UW, UH)) { play('p', g.sel, { lane: i }); return; }
      }
      if (c.spell === 'enemy' && clickIn(40, 70, 180, 170)) { play('p', g.sel, { face: true }); return; }
    }
    const lay = handLayout();
    for (let i = lay.length - 1; i >= 0; i--) if (clickIn(lay[i].x, lay[i].y - 20, CW, CH + 20)) { pick(i); return; }
    for (let i = 0; i < 9; i++) if (pressed('Digit' + (i + 1)) && i < g.hand.length) { pick(i); if (g.sel >= 0) autoTarget(); return; }
    if (btnClicked('end') || pressed('KeyE') || pressed('Enter')) { sfx.click(); endTurn(); return; }
    if (clicks.length) g.sel = -1;
  }
  /** Keyboard play: the selected card goes to the first sensible target. */
  function autoTarget() {
    const c = DC[g.hand[g.sel]];
    if (needsLane(c)) { const i = g.pUnits.findIndex(u => !u); if (i >= 0) play('p', g.sel, { lane: i }); }
    else if (c.spell === 'ally') { const i = g.pUnits.findIndex(u => u); if (i >= 0) play('p', g.sel, { lane: i }); }
    else if (c.spell === 'enemy') { const i = g.aUnits.findIndex(u => u); play('p', g.sel, i >= 0 ? { lane: i } : { face: true }); }
  }
  function pick(i) {
    const c = DC[g.hand[i]];
    if (c.cost > g.mana) { floatText('마나 부족', W / 2, 520, '#ff9a9a', 22); sfx.hurt(); return; }
    if (c.spell === 'none') { play('p', i, {}); sfx.click(); return; }
    if (needsLane(c) && g.pUnits.every(Boolean)) { floatText('빈 칸 없음', W / 2, 520, '#ff9a9a', 22); return; }
    if (c.spell === 'ally' && !g.pUnits.some(Boolean)) { floatText('아군 없음', W / 2, 520, '#ff9a9a', 22); return; }
    g.sel = g.sel === i ? -1 : i; sfx.click();
  }
  function handLayout() {
    const n = g.hand.length, gap = Math.min(CW + 8, 700 / Math.max(1, n)), x0 = 660 - ((n - 1) * gap + CW) / 2;
    return g.hand.map((_, i) => ({ x: x0 + i * gap, y: 548 }));
  }
  // ---- draw ----
  function drawCardFace(id, x, y, w, h, opts = {}) {
    const c = DC[id], col = c.hero ? HERO[c.hero].color : c.mon ? '#ff8a8a' : '#b9a8e0';
    ctx.save(); if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 20; }
    rr(x, y, w, h, 10); const gr = ctx.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, c.mon ? '#4a1a2a' : '#3a1f6e'); gr.addColorStop(1, '#140a2c'); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
    rr(x, y, w, h, 10); ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.stroke();
    const k = w / CW;
    if (c.hero) drawPortrait(c.hero, x + 10 * k, y + 24 * k, w - 20 * k, 62 * k, starsOf(c.hero), { lw: 2 });
    else if (c.mon) { rr(x + 10 * k, y + 24 * k, w - 20 * k, 62 * k, 8); ctx.fillStyle = '#20102e'; ctx.fill(); ctx.save(); rr(x + 10 * k, y + 24 * k, w - 20 * k, 62 * k, 8); ctx.clip(); drawMonster(c.mon, x + w / 2, y + 84 * k, 58 * k, clock.now()); ctx.restore(); }
    else { rr(x + 10 * k, y + 24 * k, w - 20 * k, 62 * k, 8); ctx.fillStyle = '#24124a'; ctx.fill(); icon(c.dmg || c.aoe ? 'bolt' : c.buff ? 'up' : 'mana', x + w / 2, y + 55 * k, 20 * k); }
    text(nameOf(id), x + w / 2, y + 13 * k, 13 * k, '#fff');
    icon('mana', x + 13 * k, y + 13 * k, 12 * k); text(`${c.cost}`, x + 13 * k, y + 14 * k, 13 * k, '#fff', 'center', { stroke: '#0c2e7a', lw: 3 });
    const words = opts.unit ? (c.text || '').split(':')[0] : c.text; // on the field there is room for one line
    if (words && (!opts.unit || words.length <= 9)) textBox(words, x + w / 2, y + 100 * k, w - 12 * k, 12 * k, '#f0e8ff', 14 * k);
    if (!c.spell) {
      const u = opts.unit, atk = u ? u.atk : c.atk + (c.hero ? Math.floor((starsOf(c.hero) - 1) * 0.6) : 0), hp = u ? u.hp : c.hp + (c.hero ? starsOf(c.hero) - 1 : 0);
      icon('sword', x + 18 * k, y + h - 16 * k, 11 * k); text(`${atk}`, x + 36 * k, y + h - 15 * k, 17 * k, '#fff', 'center', { stroke: '#000', lw: 3 });
      icon('heart', x + w - 36 * k, y + h - 16 * k, 10 * k); text(`${hp}`, x + w - 16 * k, y + h - 15 * k, 17 * k, u && u.hp < u.max ? '#ff9a9a' : '#fff', 'center', { stroke: '#000', lw: 3 });
    }
    if (opts.dim) { rr(x, y, w, h, 10); ctx.fillStyle = 'rgba(10,5,25,0.55)'; ctx.fill(); }
  }
  function drawUnit(u, side, i) {
    const x = LX(i), y = side === 'p' ? PY : AY, ly = u.lunge > 0 ? Math.sin(u.lunge / 0.3 * Math.PI) * (side === 'p' ? -24 : 24) : 0;
    ctx.save(); if (u.flash) { ctx.translate((vr() - 0.5) * 6, 0); }
    drawCardFace(u.id, x - UW / 2, y - UH / 2 + ly, UW, UH, { unit: u, glow: u.flash ? '#ff5a5a' : null });
    if (u.sleep) { ctx.globalAlpha = 0.8; text('대기', x, y - UH / 2 - 10 + ly, 13, '#a99ccc'); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function draw() {
    const t = clock.now(), o = OPP[g.opp];
    text(`결투장 · ${DIFF_LABEL[g.diff]} · 상대 ${g.opp + 1} / ${OPP.length}`, W / 2, 26, 22, '#ffe08a', 'center', { stroke: '#3b1166' });
    text('카드 → 칸·대상 선택 · 턴 종료 = 정면 공격 · 정면이 비면 결투사 공격', W / 2, 52, 14, '#cdbbf0');
    coinIcon(30, 28, 11); text(`${Math.round(run.raw * tune['rewardMult_' + run.diff] * tune.goldRate)}`, 46, 29, 18, '#ffd76a', 'left');
    // AI duelist
    panel(30, 66, 200, 180, { glow: g.aiFlash ? '#ff5a5a' : (g.sel >= 0 && DC[g.hand[g.sel]] && DC[g.hand[g.sel]].spell === 'enemy' ? '#ffd76a' : null) });
    drawMonster(o.mon, 130, 196, o.mon === 'dragon' ? 120 : 100, t, { flip: true, flash: g.aiFlash });
    text(o.name, 130, 88, 18, '#ffd0d0');
    icon('heart', 92, 222, 12); text(`${Math.max(0, g.aiLife)} / ${g.aiMax}`, 145, 223, 20, '#fff');
    text(`손패 ${g.aiHand.length}`, 130, 260, 14, '#a99ccc');
    // player
    panel(30, 390, 200, 140, { glow: g.faceFlash ? '#ff5a5a' : null });
    ['knight', 'mage', 'assassin'].forEach((id, i) => drawPortrait(id, 50 + i * 56, 404, 50, 50));
    text('고양이단', 130, 470, 18, '#e8dcff');
    icon('heart', 92, 500, 12); text(`${Math.max(0, g.life)} / ${g.maxLife}`, 145, 501, 20, '#fff');
    // lanes
    for (let i = 0; i < 5; i++) {
      const x = LX(i);
      rr(x - UW / 2 - 4, AY - UH / 2 - 4, UW + 8, UH + 8, 12); ctx.fillStyle = 'rgba(120,30,60,0.15)'; ctx.fill();
      rr(x - UW / 2 - 4, PY - UH / 2 - 4, UW + 8, UH + 8, 12);
      const placeable = g.sel >= 0 && g.hand[g.sel] && needsLane(DC[g.hand[g.sel]]) && !g.pUnits[i];
      ctx.fillStyle = placeable ? (hover(x - UW / 2, PY - UH / 2, UW, UH) ? 'rgba(255,215,106,0.35)' : 'rgba(255,215,106,0.15)') : 'rgba(90,60,160,0.15)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,106,0.2)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    g.aUnits.forEach((u, i) => u && drawUnit(u, 'a', i));
    g.pUnits.forEach((u, i) => u && drawUnit(u, 'p', i));
    // telegraph: what each AI unit will hit at the end of its turn
    if (g.turn === 'player' && g.phase === 'play') {
      g.aUnits.forEach((u, i) => {
        if (!u) return;
        const tgt = targetOf('a', i), x0 = LX(i), y0 = AY + UH / 2 + 2;
        const x1 = tgt >= 0 ? LX(tgt) : 230, y1 = tgt >= 0 ? PY - UH / 2 - 4 : 450;
        ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = '#ff6a6a'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
        const a = Math.atan2(y1 - y0, x1 - x0); ctx.fillStyle = '#ff6a6a';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(a - 0.4) * 12, y1 - Math.sin(a - 0.4) * 12); ctx.lineTo(x1 - Math.cos(a + 0.4) * 12, y1 - Math.sin(a + 0.4) * 12); ctx.fill();
        ctx.restore();
        text(`${u.atk}`, (x0 + x1) / 2 + 12, (y0 + y1) / 2, 16, '#ff9a9a', 'center', { stroke: '#2a0c16' });
      });
    }
    // mana + end turn
    for (let i = 0; i < g.maxMana; i++) icon('mana', 1032 + (i % 5) * 46, 584 + Math.floor(i / 5) * 32, 12, i < g.mana ? null : '#2a2a4a');
    text(`마나 ${g.mana} / ${g.maxMana}`, 1135, 554, 20, '#bfe6ff');
    if (g.combo > 0) text(`콤보 ${g.combo}`, 1135, 96, 30, '#ffd76a', 'center', { stroke: '#3b1166' });
    if (g.combo > 0) text('주문 피해 +' + (g.combo), 1135, 126, 14, '#e8dcff');
    button('end', 1020, 460, 230, 60, '턴 종료 (E)', { color: '#b0701a', enabled: g.turn === 'player' && !q.busy && g.phase === 'play' });
    if (g.turn !== 'player' && g.phase === 'play') text(g.turn === 'ai' ? '상대의 차례' : '공격 중...', 1135, 430, 22, '#ff9a9a');
    text(`내 덱 ${g.deck.length}`, 1135, 680, 14, '#a99ccc');
    // hand
    const lay = handLayout();
    g.hand.forEach((id, i) => {
      const L = lay[i], hov = hover(L.x, L.y, CW, CH) && g.turn === 'player', sel = i === g.sel;
      drawCardFace(id, L.x, L.y - (hov || sel ? 26 : 0), CW, CH, { glow: sel ? '#ffd76a' : hov ? '#c58cff' : null, dim: DC[id].cost > g.mana });
    });
    if (g.sel >= 0 && g.hand[g.sel]) { const c = DC[g.hand[g.sel]]; text(needsLane(c) ? '내 빈 칸을 클릭해 배치' : c.spell === 'ally' ? '강화할 아군 유닛을 클릭' : '대상(적 유닛 또는 결투사)을 클릭', 660, 520, 18, '#ffd76a', 'center', { stroke: '#3b1166' }); }
    // a card just played shows large
    if (g.show) {
      const k = Math.min(1, g.show.t / 0.12), a = g.show.t > 0.7 ? (0.9 - g.show.t) / 0.2 : 1;
      ctx.save(); ctx.globalAlpha = Math.max(0, a); drawCardFace(g.show.id, 1060, 150, CW * 1.4 * k, CH * 1.4 * k, { glow: g.show.side === 'p' ? '#ffd76a' : '#ff5a5a' }); ctx.restore();
    }
    if (g.phase === 'intro') { ctx.fillStyle = 'rgba(8,4,24,0.6)'; ctx.fillRect(0, 280, W, 150); text(`상대 ${g.opp + 1}: ${o.name}`, W / 2, 335, 44, '#ffe08a', 'center', { stroke: '#3b1166', lw: 8 }); text(g.opp > 0 ? '생명력 +8 · 다음 결투' : '선공', W / 2, 385, 20, '#fff'); }
    if (g.phase === 'won') text(`${o.name} 격파!`, W / 2, 300, 50, '#ffd76a', 'center', { stroke: '#3b1166', lw: 8 });
  }
  return { name: '결투장', DC, start, update, draw, forfeit() { q.clear(); }, get g() { return g; } };
})();
