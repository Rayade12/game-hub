// PROTOTYPE - NOT FOR PRODUCTION
// 사냥: the team of five fights five waves on its own. makeHunt() is the fight alone (tools/sim.js
// runs it without a screen); HUNT shows it.
'use strict';
const GROUNDS = [
  { name: '풀숲', mobs: ['slime'], boss: 'slime', sky: ['#5fb4e8', '#c8ecd0'], far: '#5aa870', land: '#4a9a4e' },
  { name: '박쥐 동굴', mobs: ['bat', 'slime'], boss: 'bat', sky: ['#241a44', '#51407e'], far: '#33285c', land: '#4a3d70' },
  { name: '고블린 마을', mobs: ['goblin', 'bat'], boss: 'goblin', sky: ['#e8995a', '#ffe0a0'], far: '#b0703a', land: '#a8803e' },
  { name: '해골 무덤', mobs: ['skeleton', 'bat'], boss: 'skeleton', sky: ['#1e2a3e', '#5a7280'], far: '#2e4048', land: '#4c5c50' },
  { name: '서리 숲', mobs: ['wolf', 'slime'], boss: 'wolf', sky: ['#6aa0d8', '#e4f4ff'], far: '#88b4d4', land: '#cfe4f2' },
  { name: '룬 유적', mobs: ['golem', 'goblin'], boss: 'golem', sky: ['#1c4a58', '#6ac0a8'], far: '#2a6a68', land: '#4a8070' },
  { name: '흑기사 성', mobs: ['skeleton', 'wolf'], boss: 'darkknight', sky: ['#2a1a30', '#a04a4a'], far: '#40263c', land: '#5a3c44' },
  { name: '저주의 탑', mobs: ['skeleton', 'golem'], boss: 'lich', sky: ['#160c34', '#5a2a90'], far: '#2a1656', land: '#40286a' },
  { name: '심연', mobs: ['darkknight', 'wolf'], boss: 'kraken', sky: ['#04081c', '#1a3a70'], far: '#0c1c40', land: '#1c2c54' },
  { name: '드래곤 둥지', mobs: ['darkknight', 'lich'], boss: 'dragon', sky: ['#300808', '#e0602a'], far: '#5a1a12', land: '#6a2c1c' },
];
const WAVES = [3, 3, 4, 4, 2]; // ordinary monsters per wave; the last wave adds the boss
const groundMult = i => Math.pow(tune.htGrowth, i);
const groundGold = i => Math.round(tune.htGold * Math.pow(tune.htGoldGrowth, i));
const groundXp = i => Math.round(tune.htXp * Math.pow(tune.htXpGrowth, i));
const groundPower = i => Math.round(500 * groundMult(i) / 10) * 10;
const CAT_SLOTS = { knight: [500, 440], assassin: [410, 535], mage: [300, 425], archer: [235, 535], priest: [125, 450] };
const MOB_SLOTS = [[760, 450], [860, 545], [960, 440], [1060, 540], [1125, 455], [985, 505]];

/** One fight, on a ground or (floor > 0) in the tower. step(dt) moves it on; log collects what happened for the screen; over: null, 'win' or 'lose'. */
function makeHunt(gi, rand, floor = 0, raid = null) { // raid: { power, hp } = one boss for several teams
  const waves = raid ? [0] : floor ? TOWER_WAVES : WAVES, end = waves.length - 1, f = { gi, floor, waves, limit: raid ? tune.rdLimit : floor ? tune.twLimit : tune.htLimit, t: 0, wave: -1, gap: 0.6, cats: [], mobs: [], log: [], over: null, earned: 0, dealt: 0, auto: true };
  const total = waves.reduce((a, b) => a + b, 0) + tune.htBossShare;
  f.cats = HEROES.map((h, i) => {
    const id = save.team[h.id], c = CAT[id], p = huntPower(id), s = 1 + tune.typeBonus, w = gearOf(h.id);
    const max = tune['hp_' + h.id] * p * (c.type === 'hp' ? s : 1) * w.hp;
    return { cat: true, cls: h.id, id, max, hp: max, atk: tune['atk_' + h.id] * p * (c.type === 'atk' ? s : 1) * w.atk, haste: 1 + w.skill, guard: w.guard, every: tune['every_' + h.id], cd: 0.4 + i * 0.12, sk: 0.3 + i * 0.1, shield: 0, taunt: 0, want: false };
  });
  const alive = l => l.filter(u => u.hp > 0);
  function next() {
    f.wave++; const m = floor ? floorPower(floor) / 500 * tune.twHard : groundMult(gi), w = 1 + tune.htWaveGrowth * f.wave, G = GROUNDS[gi];
    const mob = (kind, boss, i) => ({ kind, boss, slot: i, max: tune.htHp * m * w * (boss ? tune.htBossHp : 1), atk: tune.htAtk * m * w * (boss ? tune.htBossAtk : 1), every: boss ? 1.5 : 1.3 + rand() * 0.4, cd: 1 + rand() * 0.8, hits: 0 });
    if (raid) { const a = tune.htAtk * raid.power / 500 * tune.rdAtk; f.mobs = [{ kind: GUARDS[gi][0], boss: true, big: true, slot: 5, max: raid.hp, hp: raid.hp, atk: a, every: 1.5, cd: 2, hits: 0 }]; f.log.push({ k: 'wave', n: 0, last: true }); return; }
    f.mobs = Array.from({ length: waves[f.wave] }, (_, i) => mob(G.mobs[Math.floor(rand() * G.mobs.length)], false, f.wave === end ? i * 2 + 1 : i));
    if (f.wave === end) f.mobs.push(mob(floor ? guardOf(floor) : G.boss, true, 2));
    f.mobs.forEach(u => { u.hp = u.max; }); f.log.push({ k: 'wave', n: f.wave, last: f.wave === end });
  }
  function hurt(u, n, by, big, sk) { // sk: which blow of a skill (from 1)
    n *= (0.9 + rand() * 0.2) * (1 - (u.guard || 0));
    if (u.shield > 0) { const s = Math.min(u.shield, n); u.shield -= s; n -= s; }
    if (!u.cat) f.dealt += Math.min(n, u.hp); u.hp = Math.max(0, u.hp - n); f.log.push({ k: 'hit', u, by, n: Math.max(1, Math.round(n)), big, sk });
    if (u.hp <= 0) { f.log.push({ k: 'die', u }); if (!u.cat) f.earned += (u.boss ? tune.htBossShare : 1) / total; }
  }
  function skill(u) {
    const foes = alive(f.mobs), pals = alive(f.cats); u.sk = 0; u.want = false; f.log.push({ k: 'skill', u });
    if (u.cls === 'knight') { u.taunt = tune.sk_taunt; pals.forEach(p => { p.shield = u.max * tune.sk_knight; }); }
    else if (u.cls === 'mage') foes.forEach(e => hurt(e, u.atk * tune.sk_mage, u, true, 1));
    else if (u.cls === 'archer') for (let i = 0; i < 6; i++) { const l = alive(f.mobs); if (l.length) hurt(l[Math.floor(rand() * l.length)], u.atk * tune.sk_archer, u, false, i + 1); }
    else if (u.cls === 'assassin') { const e = foes.sort((a, b) => b.hp - a.hp)[0]; hurt(e, u.atk * tune.sk_assassin, u, true, 1); }
    else pals.forEach(p => { const n = Math.min(p.max - p.hp, u.atk * tune.sk_priest); p.hp += n; if (n > 0) f.log.push({ k: 'heal', u: p, n: Math.round(n) }); });
  }
  /** A blow on the boss by another team. */
  f.assist = (n, ally) => { const u = f.mobs[0]; if (!u || u.hp <= 0 || f.over) return; u.hp = Math.max(0, u.hp - n); f.log.push({ k: 'ally', u, n: Math.max(1, Math.round(n)), ally }); if (u.hp <= 0) { f.log.push({ k: 'die', u }); f.earned = 1; } };
  f.step = dt => {
    if (f.over) return;
    f.t += dt;
    if (!alive(f.mobs).length) { if (f.wave === end) { f.over = 'win'; return; } f.gap -= dt; if (f.gap <= 0) { f.gap = tune.htGap; next(); } return; }
    if (f.t > f.limit) { f.over = 'lose'; f.late = true; return; }
    for (const u of f.cats) {
      if (u.hp <= 0) continue;
      u.taunt = Math.max(0, u.taunt - dt); u.sk = Math.min(1, u.sk + dt * u.haste / tune.sk_time); u.cd -= dt;
      const foes = alive(f.mobs); if (!foes.length) break;
      const useful = u.cls !== 'priest' || f.cats.some(p => p.hp > 0 && p.hp < p.max * 0.75);
      if (u.sk >= 1 && (u.want || (f.auto && useful))) skill(u);
      else if (u.cd <= 0) { u.cd = u.every; hurt(foes[0], u.atk, u, false); }
    }
    for (const e of alive(f.mobs)) {
      e.cd -= dt; if (e.cd > 0) continue;
      const pals = alive(f.cats); if (!pals.length) break;
      e.cd = e.every; e.hits++;
      if (e.boss && e.hits % 3 === 0) { f.log.push({ k: 'smash', u: e }); pals.forEach(p => hurt(p, e.atk * tune.htSmash, e, true)); continue; }
      const k = pals.find(p => p.cls === 'knight'); // the knight stands in front
      hurt(k && (k.taunt > 0 || rand() < tune.htKnightAim) ? k : pals[Math.floor(rand() * pals.length)], e.atk, e, false);
    }
    if (!raid && !alive(f.cats).length) f.over = 'lose'; // with others the fight goes on without them
  };
  return f;
}
/** Pays a finished (or left) fight: gold and experience by what was beaten, and a bonus for clearing. */
function payHunt(f) {
  applyIncoming();
  const win = f.over === 'win', k = Math.min(1, f.earned) * (win ? 1 : tune.htLoseKeep), gold = Math.round(groundGold(f.gi) * k * goldBonus()), xp = Math.round(groundXp(f.gi) * k);
  let opened = false; save.gold += gold;
  const ups = HEROES.map(h => { const up = gainXp(h.id, xp); return { id: save.team[h.id], up, full: levelOf(h.id) >= levelCap(gradeOf(h.id)) }; });
  if (win) { if (bestGround() < 0) save.idleAt = Date.now(); save.wins[f.gi]++; tally('hunt'); if (save.open === f.gi && f.gi < 9) { save.open++; opened = true; } }
  const drop = win ? rollDrop(f.gi) : null, mats = win ? rollMats(f.gi) : null;
  writeSave(); return { win, gold, xp, ups, opened, drop, mats, late: f.late };
}
