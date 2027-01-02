// PROTOTYPE - NOT FOR PRODUCTION
// The hub's four tabs: 마을 (고양이 = cards, team, merge, awakening, 장비 = gear, 뽑기 = draw), 전투 (사냥 = grounds, 탑 = the tower, 협동 보스 = the boss with others), 게임 (the five
// games) and 보상 (while away, attendance, missions).
'use strict';
const GAME_INFO = {
  deck: { name: '별의 탑', kind: '덱빌딩', desc: '고양이 3 · 카드 덱 · 4층' },
  auto: { name: '진형 전투', kind: '오토배틀', desc: '배치 · 자동 전투 · 5라운드' },
  match3: { name: '크리스탈 퍼즐', kind: '매치3', desc: '보석 3개 · 연쇄 · 3단계' },
  duel: { name: '결투장', kind: '카드 대전', desc: 'AI 상대 3명' },
  fest: { name: '고양이 축제', kind: '미니게임', desc: '경기 4종 · 봇 3명' },
};
const TABS = [['town', '마을'], ['battle', '전투'], ['games', '게임'], ['gift', '보상']];
/** What is behind the 마을 and the 전투 tab; each has a screen of its own. */
const INSIDE = { town: [['cats', '고양이'], ['gear', '장비'], ['draw', '뽑기']], battle: [['hunt', '사냥'], ['tower', '탑'], ['raid', '협동 보스']] };
const HUB = {
  tab: 'battle', ground: 0, cat: 'orange', sel: 2, diff: 0, chain: false, gc: 0, gs: 0, item: null, weakArm: 0, breakArm: null, forge: false, up: null, use: { luck: false, ward: false }, dk: 'cat', note: '', noteOk: true, show: null,
  reset() { this.item = this.up = null; this.forge = false; this.weakArm = 0; this.show = null; this.ground = save.open; },
  update(dt) {
    this.weakArm = Math.max(0, this.weakArm - dt);
    if (this.show) { this.updateShow(dt); clicks = []; return; }
    if (RAID.on && this.tab !== 'raid') RAID.leave();
    TABS.forEach(([id], i) => { if (btnClicked('tab-' + id) || pressed('Digit' + (i + 1))) { this.tab = id; this.note = ''; sfx.click(); } });
    this[this.tab + 'Update'](dt);
  },
  /** Something can be done behind this button: a red dot. */
  news(id) {
    if (id === 'cats') return CATS.some(c => anyMerge(c.id) || (save.team[c.cls] === c.id && canAwaken(c.id)));
    return id === 'gift' ? giftReady() : id === 'gear' ? bestGear(true) : id === 'draw' ? save.gold >= tune.drawCost11 : false;
  },
  draw() {
    text('영웅 아카데미', 24, 37, 27, '#ffe08a', 'left', { stroke: '#3b1166', lw: 6 });
    TABS.forEach(([id, label], i) => {
      const x = 214 + i * 150, on = this.tab === id || !!(INSIDE[id] && INSIDE[id].some(f => f[0] === this.tab)); button('tab-' + id, x, 12, 138, 50, label, { size: 21, selected: on, color: on ? '#7a3cff' : '#33235c' });
      if (id === 'town' ? INSIDE.town.some(f => this.news(f[0])) : this.news(id)) dot(x + 131, 17);
    });
    if (ACCOUNT && ACCOUNT.info) cloudIcon(921, 38, 12, ACCOUNT.info.status);
    panel(950, 14, 240, 46, { r: 23 }); coinIcon(978, 37, 15); text(save.gold.toLocaleString(), 1172, 38, 25, '#ffd76a', 'right');
    this[this.tab + 'Draw']();
    if (this.show) { buttons = buttons.filter(b => b.id === 'full'); this.drawShow(); }
  },

  // ---- 마을 and 전투: what is behind them -------------------------------------------------------
  battleUpdate() { this.pick('battle'); },
  townUpdate() { this.pick('town'); },
  pick(at) { INSIDE[at].forEach(([id]) => { if (btnClicked('go-' + id)) { this.tab = id; this.note = ''; sfx.click(); } }); },
  /** Three tall picture buttons. paint(id, x, y, w, h, floor) draws the scene, info: two lines each. */
  doors(at, info, paint) {
    INSIDE[at].forEach(([id, label], i) => {
      const x = 40 + i * 406, y = 90, w = 388, h = 604, hov = hover(x, y, w, h); buttons.push({ id: 'go-' + id, x, y, w, h });
      ctx.save(); rr(x, y, w, h, 20); ctx.clip(); paint(id, x, y, w, h, y + 400); ctx.fillStyle = 'rgba(12,6,30,0.82)'; ctx.fillRect(x, y + h - 150, w, 150); ctx.restore();
      rr(x, y, w, h, 20); ctx.lineWidth = hov ? 6 : 3; ctx.strokeStyle = hov ? '#ffd76a' : '#7a68a8'; ctx.stroke();
      text(label, x + w / 2, y + h - 112, 42, '#ffe08a', 'center', { stroke: '#3b1166', lw: 7 }); text(info[id][0], x + w / 2, y + h - 66, 23, '#fff'); text(info[id][1], x + w / 2, y + h - 32, 18, '#cdbbf0');
      if (this.news(id) || (id === 'raid' && raidLeft())) dot(x + w - 18, y + 18);
    });
  },
  battleDraw() {
    const z = raidZone(), n = save.tower + 1, info = { hunt: [`${save.open + 1}. ${GROUNDS[save.open].name}`, '골드 · 경험치 · 강화석'], tower: [`${n}층`, '첫 돌파 · 카드 · 장비'], raid: [GUARDS[z][1], `오늘 보상 ${raidLeft()} / ${tune.rdDaily}`] };
    this.doors('battle', info, (id, x, y, w, h, fl) => {
      if (id === 'tower') drawHall(n, x, y, w, h); else drawField(id === 'hunt' ? save.open : z, x, y, w, h);
      const [k, dx, s] = id === 'hunt' ? [GROUNDS[save.open].boss, 284, 150] : id === 'tower' ? [guardOf(n), 280, 165] : [GUARDS[z][0], 262, 265]; drawMonster(k, x + dx, fl, s, state.t);
      const cats = id === 'raid' ? HEROES : HEROES.slice(0, id === 'hunt' ? 3 : 2); cats.forEach((q, c) => drawCat(save.team[q.id], starsOf(q.id), x + (id === 'raid' ? 46 + c % 2 * 52 + Math.floor(c / 2) * 26 : 56 + c * 62), fl + (c % 2) * 40 - 20 + (id === 'raid' ? c * 14 - 20 : 0), id === 'raid' ? 92 : 112, { side: true }));
    });
  },
  townDraw() {
    const has = CATS.filter(c => gradeOf(c.id)).length, worn = save.gear.filter(it => it.on), info = { cats: [`${has} / ${CATS.length}마리`, '팀 · 합성 · 각성'], gear: [`장착 ${worn.length} / 15`, '장착 · 강화 · 분해'], draw: ['고양이 · 장비', '1회 · 11회'] };
    this.doors('town', info, (id, x, y, w, h, fl) => {
      if (id === 'cats') { drawField(0, x, y, w, h); [[1, 92, -62], [2, 292, -62], [3, 62, 20], [4, 326, 20], [0, 194, 12]].forEach(([c, dx, dy]) => { const q = HEROES[c]; drawCat(save.team[q.id], starsOf(q.id), x + dx, fl + dy + Math.sin(state.t * 2 + c) * 3, c ? 118 : 150); }); return; }
      if (id === 'gear') {
        drawHall(45, x, y, w, h); const best = [0, 1, 2].map(s => worn.filter(it => slotOf(it) === s).sort((a, b) => worth(b) - worth(a))[0] || { k: [0, 5, 11][s], g: 1, l: 0 });
        best.forEach((it, i) => drawGear(it, x + [134, 34, 234][i], y + [64, 196, 196][i] + Math.sin(state.t * 2 + i * 2) * 5, 120)); drawAnvil(x + w / 2, fl - 12); return;
      }
      drawHall(75, x, y, w, h); for (const [a, dx, c] of [[-0.24, 126, 1], [0.24, 262, 1], [0, 194, 0]]) { ctx.save(); ctx.translate(x + dx, y + 236 + c * 14 + Math.sin(state.t * 2 + dx) * 4); ctx.rotate(a); cardBack(-72, -107, 144); ctx.restore(); }
      [[11, 2], [0, 3], [10, 4]].forEach(([k, g], i) => drawGear({ k, g, l: 0 }, x + 50 + i * 100, fl - 46, 88));
    });
  },

  // ---- 협동 보스: the waiting room --------------------------------------------------------
  raidUpdate() {
    if (!RAID.on) RAID.join(); if (RAID.go) { RAID.begin(); return; }
    if (!RAID.view.startAt && (btnClicked('raid-go') || pressed('Enter'))) { sfx.click(); RAID.net().start(); }
  },
  raidDraw() {
    const z = raidZone(), v = RAID.view || { seats: [], startAt: 0 }, left = raidLeft(), p = raidPrize();
    panel(40, 84, 560, 618); ctx.save(); rr(54, 98, 532, 590, 12); ctx.clip(); drawField(z, 54, 98, 532, 590); drawMonster(GUARDS[z][0], 320, 560, 360, state.t); ctx.fillStyle = 'rgba(12,6,30,0.78)'; ctx.fillRect(54, 606, 532, 82); ctx.restore();
    text('오늘의 보스', 78, 124, 20, '#fff', 'left', { stroke: OUT }); text(GUARDS[z][1], 320, 648, 38, '#ffe08a', 'center', { stroke: '#3b1166', lw: 7 });
    panel(620, 84, 620, 618); text('협동 보스', 644, 118, 28, '#ffe08a', 'left'); const on = v.online; rr(1060, 100, 158, 36, 18); ctx.fillStyle = on ? '#1f6b3a' : '#4a3a6a'; ctx.fill(); ellipse(1084, 118, 6, 6); ctx.fillStyle = on ? '#8dffa8' : '#a99ccc'; ctx.fill(); text(on ? '온라인' : v.why === 'login' ? '로그인 전' : 'AI와 함께', 1146, 119, 17, '#fff');
    for (let i = 0; i < tune.rdSeats; i++) {
      const x = 644 + i * 146, s = v.seats[i], me = s && s.s === v.me, c = s && CAT[s.c && s.c.id] ? s.c : null;
      if (c) { drawPortrait(c.id, x, 156, 136, 136, c.g); if (me) { rr(x - 4, 152, 144, 144, 18); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd76a'; ctx.stroke(); } text(me ? '나' : '동료', x + 68, 312, 19, me ? '#ffe08a' : '#8dffa8'); text(Math.round(c.p).toLocaleString(), x + 68, 338, 18, '#fff'); }
      else { rr(x, 156, 136, 136, 16); ctx.fillStyle = 'rgba(30,18,60,0.8)'; ctx.fill(); ctx.setLineDash([7, 6]); ctx.lineWidth = 2; ctx.strokeStyle = '#7a68a8'; ctx.stroke(); ctx.setLineDash([]); text('AI', x + 68, 226, 32, '#8d7ab8'); text('빈자리', x + 68, 312, 17, '#8d86a0'); }
    }
    ctx.fillStyle = 'rgba(160,130,220,0.25)'; ctx.fillRect(644, 366, 572, 2);
    text('처치 보상', 644, 396, 21, '#cdbbf0', 'left'); text(`오늘 ${left} / ${tune.rdDaily}`, 1216, 396, 21, left ? '#8dffa8' : '#ff9a8a', 'right');
    coinIcon(660, 440, 15); text('+' + p.gold.toLocaleString(), 684, 441, 25, '#ffd76a', 'left'); text('EXP', 850, 441, 19, '#9fd6ff', 'left'); text('+' + p.xp.toLocaleString(), 896, 441, 25, '#9fd6ff', 'left');
    [['stone', p.stone], ['luck', p.luck], ['ward', p.ward]].forEach(([k, n], i) => { const x = 644 + i * 194; rr(x, 474, 184, 52, 12); ctx.fillStyle = 'rgba(90,60,150,0.4)'; ctx.fill(); matIcon(k, x + 28, 500, 16); text(MATS[k], x + 52, 501, 17, '#fff', 'left'); text('+' + n, x + 174, 501, 18, '#9fffb0', 'right'); });
    text('장비', 660, 558, 20, '#cdbbf0', 'left'); text(GRADES[p.grade].name, 712, 558, 21, GRADES[p.grade].color, 'left'); text('제한 시간', 1120, 558, 19, '#cdbbf0', 'right'); text(tune.rdLimit + '초', 1216, 558, 21, '#fff', 'right');
    const t = v.startAt ? Math.max(0, Math.ceil((v.startAt - RAID.net().now()) / 1000)) : 0; button('raid-go', 644, 594, 572, 84, v.startAt ? (t ? String(t) : '출발') : '시작', { enabled: !v.startAt, color: '#2e8a4a', size: 34 });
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
      text(`${h.cls}  Lv ${levelOf(id)}`, x + w / 2, 80 + ch + 16, 18, h.color); awBadge(id, x + w - 16, 98);
    });
    const need = groundPower(this.ground), mine = teamPower(), ok = mine >= need;
    panel(910, 80, 330, 246);
    text(`${this.ground + 1}. ${GROUNDS[this.ground].name}`, 1075, 106, 25, '#ffe08a');
    text('권장 전투력', 934, 138, 18, '#cdbbf0', 'left'); text(need.toLocaleString(), 1216, 138, 22, '#fff', 'right');
    text('우리 팀', 934, 167, 18, '#cdbbf0', 'left'); text(mine.toLocaleString(), 1216, 167, 25, ok ? '#8dffa8' : '#ff9a8a', 'right');
    coinIcon(946, 196, 12); text(Math.round(groundGold(this.ground) * goldBonus()).toLocaleString(), 966, 197, 22, '#ffd76a', 'left');
    text('EXP', 1090, 197, 18, '#9fd6ff', 'left'); text(groundXp(this.ground).toLocaleString(), 1216, 197, 22, '#9fd6ff', 'right');
    const dg = dropGrades(this.ground); text(`장비 ${Math.round(tune.gearDrop * 100)}%`, 934, 228, 18, '#cdbbf0', 'left'); text('~', 1140, 228, 18, '#cdbbf0'); text(GRADES[dg[0]].name, 1128, 228, 18, GRADES[dg[0]].color, 'right'); text(GRADES[dg[2]].name, 1216, 228, 18, GRADES[dg[2]].color, 'right');
    button('hunt-go', 934, 252, 282, 60, '사냥 시작', { color: ok ? '#2e8a4a' : '#a87a10', size: 27 });
    GROUNDS.forEach((G, i) => {
      const x = 40 + (i % 5) * 242, y = 354 + Math.floor(i / 5) * 172, w = 230, h = 160, lock = i > save.open, sel = i === this.ground;
      ctx.save(); rr(x, y, w, h, 14); ctx.clip(); drawField(i, x, y, w, h); drawMonster(G.boss, x + w / 2, y + 122, G.boss === 'dragon' ? 102 : 94, state.t); 
      ctx.fillStyle = 'rgba(12,6,30,0.72)'; ctx.fillRect(x, y + h - 34, w, 34); if (lock) { ctx.fillStyle = 'rgba(8,4,24,0.72)'; ctx.fillRect(x, y, w, h); } ctx.restore();
      rr(x, y, w, h, 14); ctx.lineWidth = sel ? 5 : 2; ctx.strokeStyle = sel ? '#ffd76a' : '#6a5a90'; ctx.stroke();
      text(`${i + 1}. ${G.name}`, x + 12, y + h - 16, 18, lock ? '#8d86a0' : '#fff', 'left');
      if (lock) lockIcon(x + w / 2, y + 64, 20); else { text(groundPower(i).toLocaleString(), x + w - 12, y + h - 16, 17, mine >= groundPower(i) ? '#8dffa8' : '#ff9a8a', 'right'); if (save.wins[i]) starIcon(x + w - 20, y + 20, 12); buttons.push({ id: 'g-' + i, x, y, w, h }); }
    });
  },

  // ---- 탑 ------------------------------------------------------------------------------
  towerUpdate() { if (btnClicked('tower-go') || pressed('Enter')) { const n = save.tower + 1; sfx.click(); HUNT.start(zoneOf(n), n); } },
  towerDraw() {
    const n = save.tower + 1, need = floorPower(n), mine = teamPower(), ok = mine >= need, low = Math.max(1, n - 1);
    panel(40, 84, 470, 618); ctx.save(); rr(52, 96, 446, 594, 12); ctx.clip();
    for (let r = 0; r < 6; r++) { // the floors: the one below, this one, and those above
      const k = low + 5 - r, y = 96 + r * 99, now = k === n, big = floorCard(k); drawHall(k, 52, y, 446, 99);
      ctx.fillStyle = now ? 'rgba(12,6,30,0.15)' : k < n ? 'rgba(8,30,20,0.6)' : 'rgba(8,4,24,0.62)'; ctx.fillRect(52, y, 446, 99); drawMonster(guardOf(k), 400, y + 90, bigFloor(k) ? 74 : 68, state.t); if (!now) { ctx.fillStyle = k < n ? 'rgba(8,30,20,0.45)' : 'rgba(8,4,24,0.5)'; ctx.fillRect(330, y, 168, 99); }
      ctx.fillStyle = '#160c30'; ctx.fillRect(52, y + 95, 446, 5); text(k + '층', 74, y + 50, now ? 38 : 28, now ? '#ffe08a' : k < n ? '#9fd8b0' : '#b8accf', 'left', { stroke: OUT, lw: 5 });
      if (k < n) checkIcon(210, y + 50, 26); else if (big) { cardBack(196, y + 14, 48); text(GRADES[big].name, 256, y + 50, 20, GRADES[big].color, 'left', { stroke: OUT, lw: 4 }); }
      if (now) { rr(55, y + 3, 440, 92, 10); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd76a'; ctx.stroke(); }
    }
    ctx.restore();
    panel(530, 84, 710, 618); ctx.save(); rr(552, 106, 666, 236, 14); ctx.clip(); drawHall(n, 552, 106, 666, 236); const b = GROUNDS[zoneOf(n)];
    HEROES.forEach((h, i) => drawCat(save.team[h.id], starsOf(h.id), 600 + i * 58, 306 + (i % 2) * 22, 104, { side: true })); drawMonster(b.mobs[0], 960, 304, 70, state.t); drawMonster(guardOf(n), 1100, 322, 150, state.t); ctx.restore();
    text(`${n}층`, 552, 376, 34, '#ffe08a', 'left'); if (bigFloor(n)) text(GUARDS[zoneOf(n)][1], 674, 377, 24, '#fff', 'left'); text(`최고 ${save.tower}층`, 1218, 376, 21, '#cdbbf0', 'right');
    text('권장 전투력', 552, 428, 21, '#cdbbf0', 'left'); text(need.toLocaleString(), 868, 428, 27, '#fff', 'right'); text('우리 팀', 552, 470, 21, '#cdbbf0', 'left'); text(mine.toLocaleString(), 868, 470, 30, ok ? '#8dffa8' : '#ff9a8a', 'right');
    text('첫 돌파', 912, 428, 21, '#cdbbf0', 'left'); coinIcon(1110, 427, 13); text(floorGold(n).toLocaleString(), 1218, 428, 27, '#ffd76a', 'right'); const c = nextCardFloor(n), g = floorCard(c); text(`${c}층`, 912, 470, 21, '#cdbbf0', 'left'); text(GRADES[g].name + ' 카드·장비', 1152, 470, 19, GRADES[g].color, 'right'); matIcon('luck', 1174, 469, 13); matIcon('ward', 1206, 469, 13);
    HEROES.forEach((h, i) => { const id = save.team[h.id], x = 552 + i * 136; drawPortrait(id, x, 504, 62, 62, starsOf(id)); text(h.cls, x + 72, 522, 17, h.color, 'left'); text('Lv ' + levelOf(id), x + 72, 548, 17, '#fff', 'left'); });
    button('tower-go', 552, 604, 666, 76, `${n}층 도전`, { color: ok ? '#2e8a4a' : '#a87a10', size: 32 });
  },

  // ---- 고양이: cards, team, merge -------------------------------------------------------
  catsUpdate() {
    CATS.forEach(c => { if (btnClicked('cat-' + c.id)) { this.cat = c.id; this.note = ''; sfx.click(); } });
    const c = CAT[this.cat], has = gradeOf(this.cat);
    if (has && btnClicked('to-team')) { save.team[c.cls] = c.id; writeSave(); sfx.up(); }
    if (btnClicked('chain')) { this.chain = !this.chain; sfx.click(); }
    for (let g = 1; g < TOP; g++) for (const n of [3, 5]) if (btnClicked(`m-${g}-${n}`)) this.merge(g, n);
    if (btnClicked('awaken')) { const n = awaken(this.cat); if (n) { this.show = { kind: 'awaken', cat: this.cat, n, t: 0 }; events.push({ type: 'awaken', cat: this.cat, n }); sfx.up(); shake(0.5); burst(W / 2, 330, GRADES[TOP].color, 70, 440, 6); burst(W / 2, 330, '#ffd76a', 30, 320, 5); fx.flash = 0.25; fx.flashColor = GRADES[TOP].color; } }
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
      awBadge(c.id, x + w - 16, y + 18);
      if (anyMerge(c.id) || (save.team[c.cls] === c.id && canAwaken(c.id))) dot(x + w - 6, y + ch - 4);
    });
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
      if (q === TOP) { if (g < TOP) { text('최고 등급', x + 306, y + 27, 18, '#a99ccc'); continue; }
        const aw = awOf(id), food = awFood(id), full = aw >= tune.awMax;
        if (!full) { if (food) { drawPortrait(food, x + 188, y + 5, 42, 42, TOP, { lw: 2 }); text('−1', x + 246, y + 27, 18, '#ff9a9a'); } else { rr(x + 188, y + 5, 42, 42, 8); ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = '#8d7ab8'; ctx.stroke(); ctx.setLineDash([]); text('+1', x + 209, y + 27, 17, '#a99ccc'); } }
        text('+' + aw, x + 284, y + 27, 23, '#ffe08a');
        button('awaken', x + 312, y + 4, 114, 44, '각성', { subSize: 15, sub: full ? '최고' : awCost(id).toLocaleString() + 'G', enabled: canAwaken(id), color: '#7a3cff', size: 18 }); continue; }
      button(`m-${q}-3`, x + 188, y + 4, 116, 44, '3장', { subSize: 17, sub: Math.round(mergeChance(q, 3) * 100) + '%', enabled: n >= 3, color: '#a87a10', size: 18 });
      button(`m-${q}-5`, x + 312, y + 4, 114, 44, '5장', { subSize: 17, sub: '100%', enabled: n >= 5, color: '#2e8a4a', size: 18 });
    }
  },

  // ---- 장비: what each class wears, and the bag -------------------------------------------------
  bag() { return save.gear.filter(it => slotOf(it) === this.gs && fits(it, this.gc)).sort((a, b) => (b.on === this.gc + 1) - (a.on === this.gc + 1) || worth(b) - worth(a) || a.k - b.k).slice(0, 32); },
  gearUpdate(dt) {
    if (this.up) { this.upTick(dt); return; } // the hammer is at work
    for (let c = 0; c < 5; c++) for (let s = 0; s < 3; s++) if (btnClicked(`slot-${c}-${s}`)) { this.gc = c; this.gs = s; this.item = wornBy(c, s); sfx.click(); }
    if (!this.forge || !this.item) this.bag().forEach((it, i) => { if (btnClicked('item-' + i)) { this.item = it; sfx.click(); } });
    if (btnClicked('gear-best')) { if (bestGear()) { sfx.up(); this.item = wornBy(this.gc, this.gs); } }
    if (btnClicked('gear-weak')) { if (this.weakArm > 0) { const w = weakGear(); if (w.includes(this.item)) this.item = null; this.paid(breakGear(w), 180, ''); this.weakArm = 0; } else { this.weakArm = 3; sfx.click(); } }
    const it = this.item; if (!it || !save.gear.includes(it)) { this.item = null; this.forge = false; return; }
    if (this.forge) {
      for (const k of ['luck', 'ward']) { if (btnClicked('use-' + k)) { this.use[k] = !this.use[k]; sfx.click(); } if (!save.mats[k]) this.use[k] = false; }
      if (btnClicked('forge-go') && canUp(it, this.use)) { this.up = { it, t: 0, hit: 0, use: { ...this.use } }; this.breakArm = null; return; }
    }
    if (btnClicked('gear-wear')) { if (it.on === this.gc + 1) takeOff(it); else wear(it, this.gc); sfx.up(); }
    if (btnClicked('gear-up')) { this.forge = !this.forge; sfx.click(); }
    if (this.breakArm && (this.breakArm.it !== it || (this.breakArm.t -= 1 / 60) <= 0)) this.breakArm = null;
    if (btnClicked('gear-break')) { if (this.breakArm) { this.item = this.breakArm = null; this.paid(breakGear([it]), 900, ''); } else { this.breakArm = { it, t: 3 }; sfx.click(); } }
  },
  /** The hammer falls three times; the try is paid and decided with the last blow. Leaving before that costs nothing. */
  upTick(dt) {
    const u = this.up, T = tune.upTime; u.t += dt;
    while (u.hit < 3 && u.t >= T * (0.3 + u.hit * 0.35)) { u.hit++; HITSFX.play('guard'); shake(0.06 * u.hit); burst(676, 420, '#ffcf6a', 6 + u.hit * 4, 260, 4); }
    if (u.t < T) return; this.up = null; const g = u.it.g, out = strengthen(u.it, u.use); if (!out) return;
    events.push({ type: 'strengthen', out, l: u.it.l }); for (const k of ['luck', 'ward']) if (!save.mats[k]) this.use[k] = false;
    const say = { ok: ['성공 +' + u.it.l, '#ffe08a'], keep: ['실패', '#cdbbf0'], down: ['하락 +' + u.it.l, '#ff9a8a'], lost: ['파괴', '#ff5a5a'] }[out]; floatText(say[0], 676, 320, say[1], 44);
    if (out === 'ok') { sfx.up(); shake(u.it.l > 10 ? 0.5 : 0.2); burst(676, 400, GRADES[g].color, 30 + u.it.l * 3, 380, 5); burst(676, 400, '#ffd76a', 20, 300, 5); fx.flash = 0.12 + u.it.l * 0.01; fx.flashColor = GRADES[g].color; }
    else if (out === 'lost') { HITSFX.play('boom'); sfx.lose(); shake(0.8); burst(676, 400, GRADES[g].color, 50, 480, 7); burst(676, 400, '#8d86a0', 30, 300, 6); fx.flash = 0.3; fx.flashColor = '#ff3a3a'; this.item = null; this.forge = false; }
    else { HITSFX.play('thump'); sfx.hurt(); shake(out === 'down' ? 0.25 : 0.1); burst(676, 400, '#8d86a0', 14, 200, 4); }
  },
  /** The strengthening table under the chosen item: the anvil, the chances, what it costs, the two helpers. */
  forgeDraw(it) {
    const full = it.l >= tune.gearMax, u = this.up; text(`강화 +${it.l}`, 562, 288, 21, '#ffe08a', 'left');
    // the anvil
    drawAnvil(676, 508);
    const jolt = u ? Math.sin(u.t * 90) * u.hit * 1.2 : 0; drawGear(it, 606 + jolt, 318, 140);
    if (u) { const k = u.t / tune.upTime, n = Math.min(2, Math.floor((k + 0.05) / 0.35)), q = Math.min(1, Math.max(0, (k + 0.05) / 0.35 - n)), a = -1.15 + 1.25 * q * q; // three swings
      ctx.save(); ctx.translate(800, 440); ctx.rotate(a); rr(-96, -7, 104, 13, 5); ctx.fillStyle = '#9a6236'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); rr(-122, -32, 42, 62, 8); ctx.fillStyle = '#c9d6ea'; ctx.fill(); ctx.stroke(); ctx.restore(); }
    if (full) { text('최고 강화', 1012, 400, 34, '#ffe08a'); return; }
    const c = upChance(it, this.use), rows = [['성공', c.ok, '#5fe07a'], ['유지', c.keep, '#9fb0d4'], ['하락', c.down, '#ffb04a'], ['파괴', c.lost, '#ff5a5a']];
    rows.forEach(([n, v, col], i) => { const y = 318 + i * 38; ctx.globalAlpha = v > 0.0001 ? 1 : 0.35; text(n, 836, y + 10, 19, col, 'left'); bar(892, y, 236, 20, v, col, ''); text((v * 100).toFixed(v * 100 % 1 > 0.05 ? 1 : 0) + '%', 1218, y + 10, 21, col, 'right'); ctx.globalAlpha = 1; });
    if (c.pity > 0) text(`끈기 +${Math.round(c.pity * 100)}%`, 836, 481, 18, '#9fffb0', 'left');
    const cost = upCost(it), need = upStone(it), has = (ok) => ok ? '#fff' : '#ff8080';
    coinIcon(978, 480, 12); text(cost.toLocaleString(), 996, 481, 20, has(save.gold >= cost), 'left'); matIcon('stone', 1112, 480, 13); text(`${save.mats.stone} / ${need}`, 1130, 481, 20, has(save.mats.stone >= need), 'left');
    [['luck', `성공 +${Math.round(tune.upLuck * 100)}%`], ['ward', '파괴 막기']].forEach(([k, t], i) => {
      const x = 562 + i * 333, on = this.use[k], n = save.mats[k]; button('use-' + k, x, 528, 323, 66, '', { enabled: n > 0 && !u, selected: on, color: on ? '#2e8a4a' : '#33235c' });
      matIcon(k, x + 36, 561, 20); text(MATS[k], x + 68, 550, 19, n ? '#fff' : '#8d86a0', 'left'); text(t, x + 68, 575, 16, n ? '#9fffb0' : '#77708a', 'left'); text('×' + n, x + 306, 561, 24, n ? '#ffe08a' : '#77708a', 'right');
    });
    button('forge-go', 562, 610, 656, 76, `+${it.l + 1} 강화`, { enabled: !u && canUp(it, this.use), color: c.lost > 0 ? '#a0303a' : '#a87a10', size: 31 });
  },
  gearDraw() {
    panel(40, 84, 480, 618);
    HEROES.forEach((h, c) => {
      const y = 98 + c * 102, id = save.team[h.id]; if (c) { ctx.fillStyle = 'rgba(160,130,220,0.18)'; ctx.fillRect(56, y - 5, 448, 2); }
      drawPortrait(id, 58, y + 6, 76, 76, starsOf(id)); text(h.cls, 146, y + 26, 19, h.color, 'left'); text('+' + Math.round((gearPower(h.id) - 1) * 100) + '%', 146, y + 58, 22, '#8dffa8', 'left');
      for (let s = 0; s < 3; s++) {
        const x = 244 + s * 90, it = wornBy(c, s), on = this.gc === c && this.gs === s; buttons.push({ id: `slot-${c}-${s}`, x, y: y + 3, w: 82, h: 82 });
        if (it) drawGear(it, x, y + 3, 82); else { rr(x, y + 3, 82, 82, 13); ctx.fillStyle = 'rgba(30,18,60,0.8)'; ctx.fill(); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = '#7a68a8'; ctx.stroke(); ctx.setLineDash([]); text(SLOTS[s], x + 41, y + 45, 17, '#a99ccc'); }
        if (on) { rr(x - 4, y - 1, 90, 90, 16); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd76a'; ctx.stroke(); }
      }
    });
    const weak = weakGear(), wg = weak.reduce((a, it) => a + breakGold(it), 0);
    button('gear-best', 58, 620, 214, 66, '자동 장착', { enabled: bestGear(true), color: '#2e8a4a', size: 23 });
    button('gear-weak', 286, 620, 216, 66, this.weakArm ? '한 번 더 = 분해' : '약한 장비 분해', { enabled: weak.length > 0, color: this.weakArm ? '#a0303a' : '#5b4a8a', size: 20, subSize: 16, sub: `${weak.length}개 · +${wg.toLocaleString()}G` });

    panel(540, 84, 700, 618); const it = this.item, h = HEROES[this.gc];
    if (it) {
      drawGear(it, 562, 104, 140); text(gearName(it), 724, 126, 27, '#fff', 'left'); text(GRADES[it.g].name, 1218, 126, 22, GRADES[it.g].color, 'right');
      text(gearText(it), 724, 168, 24, '#8dffa8', 'left'); if (it.l < tune.gearMax && this.forge) { text('▶ ' + gearText({ ...it, l: it.l + 1 }).split(' ').pop(), 960, 168, 20, '#9fd6ff', 'left'); }
      text(it.on ? HEROES[it.on - 1].cls + ' 장착 중' : '가방', 1218, 168, 18, it.on ? HEROES[it.on - 1].color : '#a99ccc', 'right');
      const mine = it.on === this.gc + 1, full = it.l >= tune.gearMax; button('gear-wear', 724, 196, 156, 50, mine ? '빼기' : h.cls + ' 장착', { color: mine ? '#4a3a6a' : '#2e8a4a', size: 19 });
      button('gear-up', 892, 196, 176, 50, this.forge ? '가방' : full ? '강화 최고' : '강화', { enabled: this.forge || !full, color: this.forge ? '#4a3a6a' : '#a87a10', size: 21 });
      button('gear-break', 1080, 196, 138, 50, this.breakArm ? '한 번 더' : '분해', { enabled: !it.on, color: this.breakArm ? '#c0303a' : '#8a3040', size: 19, subSize: 15, sub: `${breakGold(it).toLocaleString()}G · 석 ${breakStone(it)}` });
    } else { text(`${h.cls} · ${SLOTS[this.gs]}`, 890, 150, 28, h.color); text('사냥터 우두머리 · 탑 10층마다 획득', 890, 198, 19, '#cdbbf0'); }
    ctx.fillStyle = 'rgba(160,130,220,0.25)'; ctx.fillRect(562, 262, 656, 2); if (it && this.forge) { this.forgeDraw(it); return; }
    ['stone', 'luck', 'ward'].forEach((k, i) => { matIcon(k, 790 + i * 92, 288, 12); text(String(save.mats[k]), 808 + i * 92, 289, 18, '#fff', 'left'); }); text(`${h.cls} · ${SLOTS[this.gs]}`, 562, 288, 20, h.color, 'left'); text(`가방 ${save.gear.length} / ${tune.gearBag}`, 1218, 288, 18, '#cdbbf0', 'right');
    const list = this.bag(); if (!list.length) text('없음', 890, 470, 26, '#8d86a0');
    list.forEach((o, i) => {
      const x = 562 + i % 8 * 83, y = 308 + Math.floor(i / 8) * 95; buttons.push({ id: 'item-' + i, x, y, w: 76, h: 90 }); drawGear(o, x, y, 74, { on: o === it });
      text(gearText(o).split(' ').pop(), x + 37, y + 84, 15, '#cfe8d6'); if (o.on) { rr(x + 3, y + 3, 24, 22, 6); ctx.fillStyle = HEROES[o.on - 1].color; ctx.fill(); text(HEROES[o.on - 1].cls[0], x + 15, y + 15, 14, '#1a0b2e'); }
    });
  },

  // ---- 뽑기 --------------------------------------------------------------------------
  drawUpdate() {
    for (const k of ['cat', 'gear']) if (btnClicked('dk-' + k)) { this.dk = k; sfx.click(); }
    if (this.dk === 'cat') CATS.forEach(c => { if (btnClicked('wish-' + c.id)) { save.wish = save.wish === c.id ? null : c.id; writeSave(); sfx.click(); } });
    if (btnClicked('buy-1')) this.buy(1); else if (btnClicked('buy-11') || pressed('Enter')) this.buy(11);
  },
  price(n) { return this.dk === 'gear' ? gearPrice(n) : drawPrice(n); },
  buy(n) {
    const gear = this.dk === 'gear', got = gear ? buyGear(n) : buyCards(n); if (!got) { sfx.hurt(); this.show = null; floatText('골드 부족', W / 2, 520, '#ff9a9a', 30); return; }
    const list = gear ? got.map(d => ({ it: d.it, g: d.it.g })) : got, sold = gear ? got.reduce((a, d) => a + d.sold, 0) : 0;
    events.push({ type: gear ? 'drawGear' : 'draw', n, best: Math.max(...list.map(c => c.g)) }); this.show = { kind: 'cards', gear, got: list, sold, n, t: 0, seen: 0 }; sfx.click();
  },
  drawDraw() {
    const gear = this.dk === 'gear'; [['cat', '고양이 뽑기'], ['gear', '장비 뽑기']].forEach(([k, t], i) => button('dk-' + k, 40 + i * 605, 80, 595, 54, t, { size: 25, selected: this.dk === k, color: this.dk === k ? '#7a3cff' : '#33235c' }));
    panel(40, 146, 1200, 252);
    if (gear) SLOTS.forEach((name, s) => {
      const x = 64 + s * 388; text(name, x + 182, 176, 23, '#ffe08a'); text(s < 2 ? '직업별 5종' : '공용 5종', x + 182, 372, 18, '#cdbbf0');
      for (let i = 0; i < 5; i++) { const g = 1 + (i + s) % 5; drawGear({ k: s * 5 + i, g, l: 0 }, x + (i < 3 ? i * 124 + 12 : 74 + (i - 3) * 124), i < 3 ? 196 : 280, 76); }
      if (s) { ctx.fillStyle = 'rgba(160,130,220,0.25)'; ctx.fillRect(x - 14, 166, 2, 212); }
    });
    else {
      text('찜', 74, 174, 25, '#ff8ab0', 'left'); icon('heart', 122, 173, 13); text(`나올 몫 ${Math.round((tune.wishShare + (1 - tune.wishShare) / 10) * 100)}%`, 150, 175, 18, '#cdbbf0', 'left');
      CATS.forEach((c, i) => {
        const x = 66 + i * 116, y = 198, on = save.wish === c.id, g = gradeOf(c.id); buttons.push({ id: 'wish-' + c.id, x, y, w: 104, h: 180 });
        drawPortrait(c.id, x, y, 104, 104, Math.max(1, g), { border: on ? '#ff5f8a' : null, lw: on ? 6 : 3 }); if (on) icon('heart', x + 90, y + 14, 16);
        text(c.name, x + 52, y + 126, 20, on ? '#ff9abc' : '#fff'); text(HERO[c.cls].cls, x + 52, y + 152, 17, HERO[c.cls].color);
      });
    }
    panel(40, 412, 1200, 92); text('확률', 74, 459, 24, '#ffe08a', 'left');
    for (let g = 1; g <= TOP; g++) { const x = 230 + (g - 1) * 178; text(GRADES[g].name, x, 442, 21, GRADES[g].color); text(g < TOP ? tune['rate_' + g] + '%' : gear ? '사냥·탑' : '합성', x, 474, 23, '#fff'); }
    for (const [n, x] of [[1, 270], [11, 660]]) {
      const cost = this.price(n), can = save.gold >= cost; button('buy-' + n, x, 530, 350, 130, '', { color: can ? (n > 1 ? '#7a3cff' : '#5b2bb5') : '#3a2c58', enabled: true });
      text(`${n}${gear ? '개' : '장'} 뽑기`, x + 175, 575, 34, '#fff'); coinIcon(x + 120, 624, 15); text(cost.toLocaleString(), x + 145, 625, 28, can ? '#ffd76a' : '#ff9a8a', 'left');
    }
    if (gear) text(`가방 ${save.gear.length} / ${tune.gearBag}`, 1216, 682, 18, save.gear.length >= tune.gearBag ? '#ff9a8a' : '#cdbbf0', 'right');
  },

  // ---- What a draw or a merge gave ---------------------------------------------------------
  updateShow(dt) {
    const s = this.show; s.t += dt;
    const tap = clicks.length || pressed('Enter') || pressed('Space');
    if (s.kind === 'merge' || s.kind === 'awaken') { if (tap && s.t > 0.35) { this.show = null; } return; }
    const now = Math.min(s.got.length, Math.floor((s.t - 0.2) / 0.16));
    while (s.seen < now) { const c = s.got[s.seen], p = this.cardAt(s, s.seen); s.seen++; if (c.g >= 3) { burst(p.x + 70, p.y + 100, GRADES[c.g].color, 20 + c.g * 8, 320, 5); shake(0.1 * c.g); sfx.up(); if (c.g >= 4) { fx.flash = 0.25; fx.flashColor = GRADES[c.g].color; } } else sfx.hit(s.seen); }
    if (s.seen < s.got.length) { if (tap) s.t = 0.2 + s.got.length * 0.16; return; }
    if (s.t < 0.2 + s.got.length * 0.16 + 0.25) return;
    if (btnClicked('show-more')) { if (save.gold >= this.price(s.n)) this.buy(s.n); else sfx.hurt(); } else if (btnClicked('show-ok') || pressed('Enter')) { this.show = null; sfx.click(); }
  },
  cardAt(s, i) { if (s.got.length === 1) return { x: W / 2 - 70, y: 220 }; const row = i < 6 ? 0 : 1, n = row ? 5 : 6; return { x: W / 2 - (n * 164 - 24) / 2 + (row ? i - 6 : i) * 164, y: 70 + row * 262 }; },
  drawShow() {
    const s = this.show; ctx.fillStyle = 'rgba(8,4,24,0.86)'; ctx.fillRect(-20, -20, W + 40, H + 40);
    if (s.kind === 'awaken') {
      const w = 250 * Math.min(1, 0.6 + s.t * 2), col = GRADES[TOP].color;
      ctx.save(); ctx.translate(W / 2, 330); ctx.rotate(s.t * 0.4); for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.globalAlpha = 0.16; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, -420); ctx.lineTo(46, -420); ctx.fill(); } ctx.restore();
      drawHeroCard(s.cat, W / 2 - w / 2, 330 - w * 0.745, w, TOP, { glow: col }); text(`각성 +${s.n}`, W / 2, 84, 52, '#ffe08a', 'center', { stroke: OUT, lw: 8 });
      text(`사냥 능력치 +${Math.round(tune.awPower * s.n * 100)}%`, W / 2, 576, 28, '#9fffb0', 'center', { stroke: OUT }); if (s.t > 0.35) text('확인', W / 2, 664, 26, '#fff'); return;
    }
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
      if (s.gear) {
        const p = this.cardAt(s, i), y = p.y + 24; if (i >= s.seen) { rr(p.x, y, 140, 140, 22); ctx.fillStyle = '#2a1a50'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#7a68a8'; ctx.stroke(); text('?', p.x + 70, y + 74, 60, '#8d7ab8'); return; }
        const pop = 1 + Math.max(0, 1 - (s.t - 0.36 - i * 0.16) * 4) * 0.14; ctx.save(); ctx.translate(p.x + 70, y + 70); ctx.scale(pop, pop); if (c.g >= 2) { ctx.shadowColor = GRADES[c.g].color; ctx.shadowBlur = 18; } drawGear(c.it, -70, -70, 140); ctx.restore();
        text(gearName(c.it), p.x + 70, y + 160, 18, '#fff'); text(GRADES[c.g].name, p.x + 70, y + 183, 17, GRADES[c.g].color); text(gearText(c.it), p.x + 70, y + 205, 15, '#8dffa8'); return;
      }
      const p = this.cardAt(s, i), a = Math.max(0, Math.min(1, (s.t - 0.2 - i * 0.16) / 0.16 + 1)), flip = i < s.seen ? 1 : a, w = 140; if (i > s.seen) { cardBack(p.x, p.y, w); return; }
      const pop = i < s.seen ? Math.max(0, 1 - (s.t - 0.36 - i * 0.16) * 4) * 0.12 : 0;
      ctx.save(); ctx.translate(p.x + w / 2, p.y + 104); ctx.scale(Math.max(0.05, flip) * (1 + pop), 1 + pop); drawHeroCard(c.id, -w / 2, -104, w, c.g, { glow: c.g >= 2 ? GRADES[c.g].color : null }); ctx.restore();
      if (i < s.seen) { text(GRADES[c.g].name, p.x + w / 2, p.y + 224, 19, GRADES[c.g].color); if (c.isNew) text('NEW', p.x + w - 16, p.y + 10, 20, '#ff6a8a', 'center', { stroke: '#fff', lw: 4 }); }
    });
    if (s.seen >= s.got.length) { if (s.free) { button('show-ok', W / 2 - 120, 632, 240, 62, '확인', { color: '#7a3cff', size: 24 }); return; } const can = save.gold >= this.price(s.n); if (s.sold) text(`가방 가득 · 분해 +${s.sold.toLocaleString()}G`, W / 2, 610, 19, '#ffd76a'); button('show-ok', W / 2 - 250, 632, 240, 62, '확인', { color: '#4a3a6a', size: 24 }); button('show-more', W / 2 + 10, 632, 240, 62, '한 번 더', { color: '#7a3cff', size: 24, enabled: can, subSize: 16, sub: this.price(s.n).toLocaleString() + ' 골드' }); }
  },

  // ---- 보상: while away, attendance, missions ------------------------------------------------
  giftUpdate() {
    if (btnClicked('idle')) { const r = claimIdle(); if (r) this.paid(r.gold, 230, r.up ? '레벨 +' + r.up : ''); }
    if (btnClicked('att')) this.gift(claimAtt(), 640);
    for (const id of [...MISSIONS.map(m => m.id), 'all']) if (btnClicked('ms-' + id)) this.gift(claimMission(id), 1050);
  },
  gift(r, x) { if (!r) return; if (r.card) { this.show = { kind: 'cards', got: [r.card], n: 1, free: true, t: 0, seen: 0 }; sfx.click(); } else this.paid(r.gold, x, ''); },
  paid(gold, x, more) { sfx.coin(); burst(x, 610, '#ffd76a', 30, 320, 5); floatText('+' + gold.toLocaleString(), x, 600, '#ffd76a', 34); if (more) floatText(more, x, 560, '#9fffb0', 26); },
  giftDraw() {
    const g = bestGround(), r = idleNow(), hm = ms => `${Math.floor(ms / HOUR)}시간 ${Math.floor(ms % HOUR / 60000)}분`;
    panel(40, 84, 380, 618); text('방치 보상', 230, 118, 26, '#ffe08a');
    ctx.save(); rr(62, 146, 336, 210, 14); ctx.clip(); drawField(Math.max(0, g), 62, 146, 336, 210);
    if (g >= 0) { drawMonster(GROUNDS[g].boss, 322, 306, 96, state.t); HEROES.slice(0, 3).forEach((h, i) => drawCat(save.team[h.id], starsOf(h.id), 106 + i * 62, 308 + (i % 2) * 14, 92, { side: true })); } else { ctx.fillStyle = 'rgba(8,4,24,0.6)'; ctx.fillRect(62, 146, 336, 210); lockIcon(230, 246, 30); }
    ctx.fillStyle = 'rgba(12,6,30,0.72)'; ctx.fillRect(62, 324, 336, 32); ctx.restore(); text(g < 0 ? '1. 풀숲 클리어 필요' : `${g + 1}. ${GROUNDS[g].name}`, 230, 341, 18, '#fff');
    bar(62, 380, 336, 26, r.frac, r.frac >= 1 ? '#ffcf3a' : '#5ab0ff', r.frac >= 1 ? '가득 참' : `${hm(r.ms)} / ${tune.idCap}시간`);
    coinIcon(96, 456, 18); text(r.gold.toLocaleString(), 376, 457, 32, '#ffd76a', 'right'); text('EXP', 80, 508, 22, '#9fd6ff', 'left'); text(r.xp.toLocaleString(), 376, 508, 28, '#9fd6ff', 'right');
    button('idle', 62, 612, 336, 68, '받기', { enabled: r.gold > 0, color: '#2e8a4a', size: 28 });

    panel(440, 84, 400, 618); text('출석', 640, 118, 26, '#ffe08a'); const n = attTicked(Date.now()), ready = attReady();
    for (let i = 0; i < 7; i++) {
      const wide = i === 6, x = 462 + (wide ? 0 : i % 3) * 121, y = 146 + (wide ? 2 : Math.floor(i / 3)) * 148, w = wide ? 356 : 114, h = 138, on = ready && i === n, done = i < n;
      rr(x, y, w, h, 12); ctx.fillStyle = on ? 'rgba(120,70,200,0.7)' : 'rgba(60,40,110,0.55)'; ctx.fill(); ctx.lineWidth = on ? 4 : 2; ctx.strokeStyle = on ? '#ffd76a' : '#6a5a90'; ctx.stroke(); ctx.save(); if (done) ctx.globalAlpha = 0.35;
      if (wide) { cardBack(x + 40, y + 12, 78); text('7일', x + 236, y + 40, 22, '#fff'); text(GRADES[tune.atCard].name + ' 카드 1장', x + 236, y + 84, 24, GRADES[tune.atCard].color); }
      else { text(i + 1 + '일', x + w / 2, y + 24, 19, '#fff'); coinIcon(x + w / 2, y + 66, 21); text(attGold(i).toLocaleString(), x + w / 2, y + 112, 21, '#ffd76a'); } ctx.restore(); if (done) checkIcon(x + w / 2, y + h / 2, 30);
    }
    button('att', 462, 612, 356, 68, ready ? '출석' : '오늘 완료', { enabled: ready, color: '#2e8a4a', size: 28 });

    panel(860, 84, 380, 618); text('오늘의 임무', 882, 118, 26, '#ffe08a', 'left'); text(hm(dayLeft(Date.now())) + ' 남음', 1218, 119, 17, '#cdbbf0', 'right'); const d = today();
    MISSIONS.forEach((m, i) => {
      const y = 146 + i * 108, k = d.n[m.id] || 0, goal = goalOf(m.id), got = gotOf(m.id); rr(882, y, 336, 98, 12); ctx.fillStyle = got ? 'rgba(40,26,74,0.45)' : 'rgba(60,40,110,0.55)'; ctx.fill();
      text(m.name, 898, y + 27, 21, got ? '#8d86a0' : '#fff', 'left'); coinIcon(1050, y + 27, 11); text(huntsGold(tune.msHunts).toLocaleString(), 1068, y + 28, 19, '#ffd76a', 'left');
      bar(898, y + 56, 208, 24, k / goal, k >= goal ? '#5fd17a' : '#5ab0ff', `${k} / ${goal}`); if (got) checkIcon(1166, y + 50, 24); else button('ms-' + m.id, 1124, y + 42, 84, 46, '받기', { enabled: k >= goal, color: '#2e8a4a', size: 19 });
    });
    const all = gotOf('all'); rr(882, 582, 336, 98, 12); ctx.fillStyle = 'rgba(120,80,20,0.45)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = GRADES[tune.msCard].color; ctx.stroke(); cardBack(894, 588, 57);
    text('모두 완료', 966, 612, 20, '#fff', 'left'); text(GRADES[tune.msCard].name + ' 카드', 966, 648, 21, GRADES[tune.msCard].color, 'left'); if (all) checkIcon(1166, 631, 24); else button('ms-all', 1124, 608, 84, 46, '받기', { enabled: allReady(), color: '#a87a10', size: 19 });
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
/** The awakening step on a card's corner. */
function awBadge(id, x, y) { const n = awOf(id); if (!n) return; ellipse(x, y, 19, 19); ctx.fillStyle = '#7a3cff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffe08a'; ctx.stroke(); text('+' + n, x, y + 1, 17, '#fff'); }
function checkIcon(x, y, r) { for (const [w, c] of [[r * 0.5, OUT], [r * 0.3, '#7dff9a']]) { ctx.beginPath(); ctx.moveTo(x - r * 0.6, y); ctx.lineTo(x - r * 0.15, y + r * 0.45); ctx.lineTo(x + r * 0.65, y - r * 0.5); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.stroke(); } }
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
/** The smithy's anvil, its foot at (x, y). */
function drawAnvil(x, y) {
  ellipse(x, y, 96, 14); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath();
  for (const [dx, dy] of [[-90, -46], [90, -46], [72, -28], [28, -24], [26, -12], [52, 0], [-52, 0], [-26, -12], [-28, -24], [-70, -28]]) ctx.lineTo(x + dx, y + dy);
  ctx.closePath(); ctx.fillStyle = '#5d6a8a'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9fb0d4'; ctx.fillRect(x - 84, y - 44, 168, 5);
}
function cardBack(x, y, w) {
  const h = w * ART_H / ART_W; rr(x + 4, y + 6, w - 8, h - 12, 12); const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#5b2bb5'); g.addColorStop(1, '#2a1260'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
  coinIcon(x + w / 2, y + h / 2, w * 0.215);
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
