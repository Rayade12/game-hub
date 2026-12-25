// PROTOTYPE - NOT FOR PRODUCTION
// The hub's four tabs: 사냥 (grounds), 고양이 (cards, team, merge), 뽑기 (draw) and 게임 (the five games).
'use strict';
const GAME_INFO = {
  deck: { name: '별의 탑', kind: '덱빌딩', desc: '고양이 3 · 카드 덱 · 4층' },
  auto: { name: '진형 전투', kind: '오토배틀', desc: '배치 · 자동 전투 · 5라운드' },
  match3: { name: '크리스탈 퍼즐', kind: '매치3', desc: '보석 3개 · 연쇄 · 3단계' },
  duel: { name: '결투장', kind: '카드 대전', desc: 'AI 상대 3명' },
  fest: { name: '고양이 축제', kind: '미니게임', desc: '경기 4종 · 봇 3명' },
};
const TABS = [['hunt', '사냥'], ['cats', '고양이'], ['draw', '뽑기'], ['games', '게임']];
const HUB = {
  tab: 'hunt', ground: 0, cat: 'orange', sel: 2, diff: 0, resetArm: 0, chain: false, note: '', noteOk: true, show: null,
  reset() { this.resetArm = 0; this.show = null; this.ground = save.open; },
  update(dt) {
    this.resetArm = Math.max(0, this.resetArm - dt);
    if (this.show) { this.updateShow(dt); clicks = []; return; }
    TABS.forEach(([id], i) => { if (btnClicked('tab-' + id) || pressed('Digit' + (i + 1))) { this.tab = id; this.note = ''; sfx.click(); } });
    this[this.tab + 'Update']();
  },
  draw() {
    text('영웅 아카데미', 24, 37, 27, '#ffe08a', 'left', { stroke: '#3b1166', lw: 6 });
    TABS.forEach(([id, label], i) => {
      const x = 262 + i * 160; button('tab-' + id, x, 12, 150, 50, label, { size: 23, selected: this.tab === id, color: this.tab === id ? '#7a3cff' : '#33235c' });
      if ((id === 'cats' && CATS.some(c => anyMerge(c.id))) || (id === 'draw' && save.gold >= tune.drawCost11)) dot(x + 142, 17);
    });
    if (ACCOUNT && ACCOUNT.info) cloudIcon(921, 38, 12, ACCOUNT.info.status);
    panel(950, 14, 240, 46, { r: 23 }); coinIcon(978, 37, 15); text(save.gold.toLocaleString(), 1172, 38, 25, '#ffd76a', 'right');
    this[this.tab + 'Draw']();
    if (this.show) { buttons = buttons.filter(b => b.id === 'full'); this.drawShow(); }
  },

  // ---- 사냥 --------------------------------------------------------------------------
  huntUpdate() {
    const k = (pressed('ArrowRight') ? 1 : 0) - (pressed('ArrowLeft') ? 1 : 0) + (pressed('ArrowDown') ? 5 : 0) - (pressed('ArrowUp') ? 5 : 0);
    if (k && this.ground + k >= 0 && this.ground + k <= save.open) { this.ground += k; sfx.click(); }
    GROUNDS.forEach((_, i) => { if (btnClicked('g-' + i)) { this.ground = i; sfx.click(); } });
    HEROES.forEach(h => { if (btnClicked('team-' + h.id)) { this.cat = save.team[h.id]; this.tab = 'cats'; sfx.click(); } });
    if (btnClicked('hunt-go') || pressed('Enter')) { sfx.click(); HUNT.start(this.ground); }
  },
  huntDraw() {
    HEROES.forEach((h, i) => {
      const id = save.team[h.id], x = 40 + i * 172, w = 150, ch = drawHeroCard(id, x, 80, w); buttons.push({ id: 'team-' + h.id, x, y: 80, w, h: ch + 28 });
      text(`${h.cls}  Lv ${levelOf(id)}`, x + w / 2, 80 + ch + 16, 18, h.color);
    });
    const need = groundPower(this.ground), mine = teamPower(), ok = mine >= need;
    panel(910, 80, 330, 246);
    text(`${this.ground + 1}. ${GROUNDS[this.ground].name}`, 1075, 112, 26, '#ffe08a');
    text('권장 전투력', 934, 154, 18, '#cdbbf0', 'left'); text(need.toLocaleString(), 1216, 154, 22, '#fff', 'right');
    text('우리 팀', 934, 188, 18, '#cdbbf0', 'left'); text(mine.toLocaleString(), 1216, 188, 26, ok ? '#8dffa8' : '#ff9a8a', 'right');
    coinIcon(946, 224, 12); text(groundGold(this.ground).toLocaleString(), 966, 225, 22, '#ffd76a', 'left');
    text('EXP', 1090, 225, 18, '#9fd6ff', 'left'); text(groundXp(this.ground).toLocaleString(), 1216, 225, 22, '#9fd6ff', 'right');
    button('hunt-go', 934, 250, 282, 62, '사냥 시작', { color: ok ? '#2e8a4a' : '#a87a10', size: 27 });
    GROUNDS.forEach((G, i) => {
      const x = 40 + (i % 5) * 242, y = 354 + Math.floor(i / 5) * 172, w = 230, h = 160, lock = i > save.open, sel = i === this.ground;
      ctx.save(); rr(x, y, w, h, 14); ctx.clip(); drawField(i, x, y, w, h); drawMonster(G.boss, x + w / 2, y + 122, G.boss === 'dragon' ? 102 : 94, state.t); 
      ctx.fillStyle = 'rgba(12,6,30,0.72)'; ctx.fillRect(x, y + h - 34, w, 34); if (lock) { ctx.fillStyle = 'rgba(8,4,24,0.72)'; ctx.fillRect(x, y, w, h); } ctx.restore();
      rr(x, y, w, h, 14); ctx.lineWidth = sel ? 5 : 2; ctx.strokeStyle = sel ? '#ffd76a' : '#6a5a90'; ctx.stroke();
      text(`${i + 1}. ${G.name}`, x + 12, y + h - 16, 18, lock ? '#8d86a0' : '#fff', 'left');
      if (lock) lockIcon(x + w / 2, y + 64, 20); else { text(groundPower(i).toLocaleString(), x + w - 12, y + h - 16, 17, mine >= groundPower(i) ? '#8dffa8' : '#ff9a8a', 'right'); if (save.wins[i]) starIcon(x + w - 20, y + 20, 12); buttons.push({ id: 'g-' + i, x, y, w, h }); }
    });
  },

  // ---- 고양이: cards, team, merge -------------------------------------------------------
  catsUpdate() {
    CATS.forEach(c => { if (btnClicked('cat-' + c.id)) { this.cat = c.id; this.note = ''; sfx.click(); } });
    const c = CAT[this.cat], has = gradeOf(this.cat);
    if (has && btnClicked('to-team')) { save.team[c.cls] = c.id; writeSave(); sfx.up(); }
    if (btnClicked('chain')) { this.chain = !this.chain; sfx.click(); }
    for (let g = 1; g < TOP; g++) for (const n of [3, 5]) if (btnClicked(`m-${g}-${n}`)) this.merge(g, n);
    if (btnClicked('reset')) { if (this.resetArm > 0) { save = freshSave(); writeSave(); this.reset(); this.cat = 'orange'; } else this.resetArm = 3; }
  },
  merge(g, n) {
    let ok = 0, bad = 0; const before = gradeOf(this.cat);
    do { const r = mergeCards(this.cat, g, n); if (r === null) break; r ? ok++ : bad++; } while (this.chain);
    if (!ok && !bad) return;
    events.push({ type: 'merge', cat: this.cat, g, n, ok, bad });
    this.show = { kind: 'merge', cat: this.cat, g: ok ? g + 1 : g, ok, lost: bad * tune.mergeLose, first: gradeOf(this.cat) > before, t: 0 };
    if (ok) { sfx.up(); shake(0.5); burst(W / 2, 330, GRADES[g + 1].color, 60, 420, 6); burst(W / 2, 330, '#ffd76a', 30, 320, 5); fx.flash = 0.25; fx.flashColor = GRADES[g + 1].color; } else sfx.lose();
  },
  catsDraw() {
    CATS.forEach((c, i) => {
      const x = 30 + (i % 5) * 152, y = 78 + Math.floor(i / 5) * 292, w = 142, g = gradeOf(c.id), on = c.id === this.cat;
      const ch = drawHeroCard(c.id, x, y, w, Math.max(1, g), { glow: on ? '#ffd76a' : null, dim: g ? 0 : 0.72 }); buttons.push({ id: 'cat-' + c.id, x, y, w, h: ch + 34 });
      if (g) text('Lv ' + levelOf(c.id), x + w / 2, y + ch + 18, 20, on ? '#ffe08a' : '#fff'); else lockIcon(x + w / 2, y + ch / 2, 20);
      if (save.team[c.cls] === c.id) { rr(x + 8, y + ch + 6, 34, 24, 8); ctx.fillStyle = '#2e8a4a'; ctx.fill(); text('팀', x + 25, y + ch + 19, 16, '#fff'); }
      if (anyMerge(c.id)) dot(x + w - 6, y + 14);
    });
    button('reset', 30, 668, 170, 34, this.resetArm ? '한 번 더 = 초기화' : '처음부터', { color: this.resetArm ? '#a0303a' : '#3a2448', size: 15 });
    const id = this.cat, c = CAT[id], h = HERO[c.cls], g = gradeOf(id), k = save.cats[id], x = 806, lv = levelOf(id), cap = levelCap(g);
    panel(x, 78, 446, 624);
    drawPortrait(id, x + 20, 98, 96, 96, Math.max(1, g), { dim: g ? 0 : 0.6 });
    text(c.name, x + 134, 114, 28, '#fff', 'left'); text(`${h.cls} · ${c.type === 'hp' ? '체력형' : '공격형'}`, x + 134, 146, 18, h.color, 'left');
    text(g ? GRADES[g].name : '없음', x + 426, 114, 22, g ? GRADES[g].color : '#8d86a0', 'right');
    text('스킬  ' + h.role, x + 134, 176, 17, '#cdbbf0', 'left');
    if (g) {
      text(`Lv ${lv}`, x + 20, 220, 24, '#fff', 'left'); text(`/ ${cap}`, x + 92, 221, 18, '#a99ccc', 'left');
      bar(x + 146, 210, 280, 20, lv >= cap ? 1 : k.xp / xpNeed(k.lv), lv >= cap ? '#ffcf3a' : '#5ab0ff', lv >= cap ? '최고' : `${k.xp} / ${xpNeed(k.lv)}`);
      icon('sword', x + 32, 258, 13); text(shortNum(tune['atk_' + c.cls] * huntPower(id) * (c.type === 'atk' ? 1 + tune.typeBonus : 1)), x + 54, 259, 21, '#fff', 'left');
      icon('heart', x + 142, 258, 12); text(shortNum(tune['hp_' + c.cls] * huntPower(id) * (c.type === 'hp' ? 1 + tune.typeBonus : 1)), x + 164, 259, 21, '#fff', 'left');
      const inTeam = save.team[c.cls] === id; button('to-team', x + 286, 238, 140, 42, inTeam ? '팀에 있음' : '팀에 넣기', { enabled: !inTeam, color: '#2e8a4a', size: 18 });
    }
    text('합성', x + 20, 310, 21, '#ffe08a', 'left');
    button('chain', x + 286, 292, 140, 36, '연속 합성', { selected: this.chain, color: this.chain ? '#2e8a4a' : '#4a3a6a', size: 17 });
    for (let q = 1; q <= TOP; q++) {
      const y = 340 + (q - 1) * 58, n = k.n[q - 1]; rr(x + 14, y, 418, 52, 10); ctx.fillStyle = n ? 'rgba(90,60,150,0.45)' : 'rgba(40,26,74,0.45)'; ctx.fill();
      ctx.fillStyle = GRADES[q].color; rr(x + 14, y, 8, 52, 4); ctx.fill(); text(GRADES[q].name, x + 34, y + 27, 20, GRADES[q].color, 'left');
      text('×' + n, x + 172, y + 27, 23, n ? '#fff' : '#77708a', 'right');
      if (q === TOP) { text('최고 등급', x + 306, y + 27, 18, '#a99ccc'); continue; }
      button(`m-${q}-3`, x + 188, y + 4, 116, 44, '3장', { subSize: 17, sub: Math.round(mergeChance(q, 3) * 100) + '%', enabled: n >= 3, color: '#a87a10', size: 18 });
      button(`m-${q}-5`, x + 312, y + 4, 114, 44, '5장', { subSize: 17, sub: '100%', enabled: n >= 5, color: '#2e8a4a', size: 18 });
    }
  },

  // ---- 뽑기 --------------------------------------------------------------------------
  drawUpdate() {
    CATS.forEach(c => { if (btnClicked('wish-' + c.id)) { save.wish = save.wish === c.id ? null : c.id; writeSave(); sfx.click(); } });
    if (btnClicked('buy-1')) this.buy(1); else if (btnClicked('buy-11') || pressed('Enter')) this.buy(11);
  },
  buy(n) {
    const got = buyCards(n); if (!got) { sfx.hurt(); this.show = null; floatText('골드 부족', W / 2, 520, '#ff9a9a', 30); return; }
    events.push({ type: 'draw', n, best: Math.max(...got.map(c => c.g)) }); this.show = { kind: 'cards', got, n, t: 0, seen: 0 }; sfx.click();
  },
  drawDraw() {
    panel(40, 84, 1200, 270); text('찜', 74, 118, 26, '#ff8ab0', 'left'); icon('heart', 122, 117, 13);
    text(`나올 몫 ${Math.round((tune.wishShare + (1 - tune.wishShare) / 10) * 100)}%`, 150, 119, 18, '#cdbbf0', 'left');
    CATS.forEach((c, i) => {
      const x = 66 + i * 116, y = 146, on = save.wish === c.id, g = gradeOf(c.id); buttons.push({ id: 'wish-' + c.id, x, y, w: 104, h: 180 });
      drawPortrait(c.id, x, y, 104, 104, Math.max(1, g), { border: on ? '#ff5f8a' : null, lw: on ? 6 : 3 }); if (on) icon('heart', x + 90, y + 14, 16);
      text(c.name, x + 52, y + 126, 20, on ? '#ff9abc' : '#fff'); text(HERO[c.cls].cls, x + 52, y + 152, 17, HERO[c.cls].color);
    });
    panel(40, 374, 1200, 92); text('확률', 74, 421, 24, '#ffe08a', 'left');
    for (let g = 1; g <= TOP; g++) { const x = 230 + (g - 1) * 178; text(GRADES[g].name, x, 404, 21, GRADES[g].color); text(g < TOP ? tune['rate_' + g] + '%' : '합성', x, 436, 23, '#fff'); }
    for (const [n, x] of [[1, 270], [11, 660]]) {
      const cost = drawPrice(n), can = save.gold >= cost; button('buy-' + n, x, 500, 350, 130, '', { color: can ? (n > 1 ? '#7a3cff' : '#5b2bb5') : '#3a2c58', enabled: true });
      text(`${n}장 뽑기`, x + 175, 545, 34, '#fff'); coinIcon(x + 120, 594, 15); text(cost.toLocaleString(), x + 145, 595, 28, can ? '#ffd76a' : '#ff9a8a', 'left');
    }
  },

  // ---- What a draw or a merge gave ---------------------------------------------------------
  updateShow(dt) {
    const s = this.show; s.t += dt;
    const tap = clicks.length || pressed('Enter') || pressed('Space');
    if (s.kind === 'merge') { if (tap && s.t > 0.35) { this.show = null; } return; }
    const now = Math.min(s.got.length, Math.floor((s.t - 0.2) / 0.16));
    while (s.seen < now) { const c = s.got[s.seen], p = this.cardAt(s, s.seen); s.seen++; if (c.g >= 3) { burst(p.x + 70, p.y + 100, GRADES[c.g].color, 20 + c.g * 8, 320, 5); shake(0.1 * c.g); sfx.up(); if (c.g >= 4) { fx.flash = 0.25; fx.flashColor = GRADES[c.g].color; } } else sfx.hit(s.seen); }
    if (s.seen < s.got.length) { if (tap) s.t = 0.2 + s.got.length * 0.16; return; }
    if (s.t < 0.2 + s.got.length * 0.16 + 0.25) return;
    if (btnClicked('show-more')) { if (save.gold >= drawPrice(s.n)) this.buy(s.n); else sfx.hurt(); } else if (btnClicked('show-ok') || pressed('Enter')) { this.show = null; sfx.click(); }
  },
  cardAt(s, i) { if (s.got.length === 1) return { x: W / 2 - 70, y: 220 }; const row = i < 6 ? 0 : 1, n = row ? 5 : 6; return { x: W / 2 - (n * 164 - 24) / 2 + (row ? i - 6 : i) * 164, y: 70 + row * 262 }; },
  drawShow() {
    const s = this.show; ctx.fillStyle = 'rgba(8,4,24,0.86)'; ctx.fillRect(-20, -20, W + 40, H + 40);
    if (s.kind === 'merge') {
      const w = 250 * Math.min(1, 0.6 + s.t * 2), G = GRADES[s.g], wob = s.ok ? 0 : Math.sin(s.t * 50) * Math.max(0, 8 - s.t * 16);
      if (s.ok) { ctx.save(); ctx.translate(W / 2, 330); ctx.rotate(s.t * 0.4); for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.globalAlpha = 0.16; ctx.fillStyle = G.color; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, -420); ctx.lineTo(46, -420); ctx.fill(); } ctx.restore(); }
      drawHeroCard(s.cat, W / 2 - w / 2 + wob, 330 - w * 0.745, w, s.g, { glow: s.ok ? G.color : null, dim: s.ok ? 0 : 0.5 });
      text(s.ok ? `${G.name} ×${s.ok}` : '합성 실패', W / 2, 84, 52, s.ok ? G.color : '#ff8a8a', 'center', { stroke: OUT, lw: 8 });
      if (s.first) text(`등급 상승 · 최고 레벨 ${levelCap(s.g)}`, W / 2, 566, 28, '#9fffb0', 'center', { stroke: OUT });
      if (s.lost) text(`${GRADES[s.ok ? s.g - 1 : s.g].name} ${s.lost}장 잃음`, W / 2, 606, 24, '#ff9a9a', 'center', { stroke: OUT });
      if (s.t > 0.35) text('확인', W / 2, 664, 26, '#fff'); return;
    }
    s.got.forEach((c, i) => {
      const p = this.cardAt(s, i), a = Math.max(0, Math.min(1, (s.t - 0.2 - i * 0.16) / 0.16 + 1)), flip = i < s.seen ? 1 : a, w = 140; if (i > s.seen) { cardBack(p.x, p.y, w); return; }
      const pop = i < s.seen ? Math.max(0, 1 - (s.t - 0.36 - i * 0.16) * 4) * 0.12 : 0;
      ctx.save(); ctx.translate(p.x + w / 2, p.y + 104); ctx.scale(Math.max(0.05, flip) * (1 + pop), 1 + pop); drawHeroCard(c.id, -w / 2, -104, w, c.g, { glow: c.g >= 2 ? GRADES[c.g].color : null }); ctx.restore();
      if (i < s.seen) { text(GRADES[c.g].name, p.x + w / 2, p.y + 224, 19, GRADES[c.g].color); if (c.isNew) text('NEW', p.x + w - 16, p.y + 10, 20, '#ff6a8a', 'center', { stroke: '#fff', lw: 4 }); }
    });
    if (s.seen >= s.got.length) { const can = save.gold >= drawPrice(s.n); button('show-ok', W / 2 - 250, 632, 240, 62, '확인', { color: '#4a3a6a', size: 24 }); button('show-more', W / 2 + 10, 632, 240, 62, '한 번 더', { color: '#7a3cff', size: 24, enabled: can, subSize: 16, sub: drawPrice(s.n).toLocaleString() + ' 골드' }); }
  },

  // ---- 게임 다섯 ------------------------------------------------------------------------
  gamesUpdate() {
    if (pressed('ArrowLeft')) { this.sel = (this.sel + 4) % 5; sfx.click(); }
    if (pressed('ArrowRight')) { this.sel = (this.sel + 1) % 5; sfx.click(); }
    if (pressed('ArrowUp')) { this.diff = (this.diff + 2) % 3; sfx.click(); }
    if (pressed('ArrowDown')) { this.diff = (this.diff + 1) % 3; sfx.click(); }
    GAME_IDS.forEach((g, i) => { if (btnClicked('game-' + g)) { this.sel = i; sfx.click(); } });
    DIFFS.forEach((d, i) => { if (btnClicked('diff-' + d)) { this.diff = i; sfx.click(); } });
    if (pressed('Enter') || btnClicked('start')) { sfx.click(); startGame(GAME_IDS[this.sel], DIFFS[this.diff]); }
  },
  gamesDraw() {
    GAME_IDS.forEach((g, i) => {
      const x = 40 + i * 242, y = 100, w = 230, h = 300, info = GAME_INFO[g], sel = i === this.sel; buttons.push({ id: 'game-' + g, x, y, w, h });
      panel(x, y, w, h, { glow: sel ? '#ffd76a' : null, fill: sel ? 'rgba(60,30,110,0.95)' : 'rgba(24,12,56,0.88)', border: sel ? '#ffd76a' : null });
      text(info.name, x + w / 2, y + 36, 25, sel ? '#ffe08a' : '#fff'); text(info.kind, x + w / 2, y + 66, 17, '#cdbbf0');
      drawEmblem(g, x + w / 2, y + 146); text(info.desc, x + w / 2, y + 226, 16, '#e8dcff');
      DIFFS.forEach((d, j) => { const cx = x + w / 2 - 40 + j * 40, done = save.clears[g][d] > 0; starIcon(cx, y + 266, 11, done); if (done) { ellipse(cx, y + 266, 15, 15); ctx.lineWidth = 2.5; ctx.strokeStyle = DIFF_COLOR[d]; ctx.stroke(); } });
    });
    DIFFS.forEach((d, i) => button('diff-' + d, 210 + i * 292, 432, 276, 84, DIFF_LABEL[d], { color: ['#2e8a4a', '#a87a10', '#a0303a'][i], selected: i === this.diff, size: 28, subSize: 18, sub: `골드 ×${tune['rewardMult_' + d]} · 적 ×${enemyMult(d)}` }));
    button('start', W / 2 - 200, 556, 400, 90, `${GAME_INFO[GAME_IDS[this.sel]].name} 시작`, { color: '#7a3cff', size: 30 });
  },
};
function dot(x, y) { ellipse(x, y, 8, 8); ctx.fillStyle = '#ff4a5a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
/** Saved under the hub ID; orange when sending failed. */
function cloudIcon(x, y, r, status) {
  ctx.fillStyle = status === 'err' ? '#ff9f43' : status === 'sync' ? '#9fc4e8' : '#ffffff';
  for (const [dx, dy, k] of [[-0.9, 0.2, 0.7], [0, -0.3, 0.95], [0.9, 0.2, 0.7]]) { ellipse(x + dx * r, y + dy * r, r * k, r * k); ctx.fill(); } ctx.fillRect(x - r * 0.9, y + r * 0.1, r * 1.8, r * 0.8);
}
function lockIcon(x, y, r) {
  ctx.beginPath(); ctx.arc(x, y - r * 0.4, r * 0.55, Math.PI, 0); ctx.lineWidth = r * 0.3; ctx.strokeStyle = '#d8cfe8'; ctx.stroke();
  rr(x - r * 0.85, y - r * 0.4, r * 1.7, r * 1.3, r * 0.25); ctx.fillStyle = '#d8cfe8'; ctx.fill(); ellipse(x, y + r * 0.2, r * 0.18, r * 0.26); ctx.fillStyle = '#3a2c58'; ctx.fill();
}
function cardBack(x, y, w) {
  const h = w * ART_H / ART_W; rr(x + 4, y + 6, w - 8, h - 12, 12); const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#5b2bb5'); g.addColorStop(1, '#2a1260'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
  coinIcon(x + w / 2, y + h / 2, 30);
}
function drawEmblem(g, cx, cy) {
  const t = clock.now();
  if (g === 'deck') {
    ['knight', 'mage', 'assassin'].forEach((id, i) => {
      ctx.save(); ctx.translate(cx + (i - 1) * 30, cy + 10); ctx.rotate((i - 1) * 0.28);
      rr(-24, -40, 48, 66, 6); ctx.fillStyle = '#2a1652'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
      ctx.restore();
      drawPortrait(id, cx + (i - 1) * 30 - 18, cy - 22, 36, 36, starsOf(id), { lw: 2 });
    });
  } else if (g === 'auto') {
    drawPortrait('knight', cx - 78, cy - 26, 40, 40); drawPortrait('archer', cx - 34, cy - 26, 40, 40);
    drawMonster('goblin', cx + 50, cy + 26, 58, t, { flip: true });
    icon('sword', cx + 12, cy - 4, 12);
  } else if (g === 'match3') {
    [2, 0, 4, 1, 3].forEach((tp, i) => drawGem(tp, cx - 72 + i * 36, cy + (i % 2 ? 8 : -8), 34, i === 2 ? 1 : 0, t));
  } else if (g === 'duel') {
    drawPortrait('mage', cx - 70, cy - 24, 44, 44);
    icon('sword', cx - 6, cy, 14); ctx.save(); ctx.translate(cx + 6, cy); ctx.scale(-1, 1); icon('sword', 0, 0, 14); ctx.restore();
    drawMonster('lich', cx + 56, cy + 30, 62, t);
  } else if (g === 'fest') {
    drawTarget(cx, cy, 26);
    drawPortrait('archer', cx - 82, cy - 20, 38, 38); drawPortrait('priest', cx + 44, cy - 20, 38, 38);
  }
}
/** A wooden archery target on a stand (festival + emblem). */
function drawTarget(x, y, r) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.6); ctx.lineTo(-r * 0.8, r * 1.4); ctx.moveTo(r * 0.5, r * 0.6); ctx.lineTo(r * 0.8, r * 1.4);
  ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a2a'; ctx.stroke();
  const rings = ['#f5efe0', '#3a3a4a', '#4a8cff', '#ff4a4a', '#ffd23a'];
  rings.forEach((c, i) => { ctx.beginPath(); ctx.arc(0, 0, r * (1 - i * 0.19), 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke(); });
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = '#6a3a10'; ctx.stroke();
  ctx.restore();
}
