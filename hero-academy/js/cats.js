// PROTOTYPE - NOT FOR PRODUCTION
// The ten cats: their classes, grades, levels, the draw and the merge. Rules only, no drawing,
// so tools/sim.js can play them without a screen.
'use strict';
const HEROES = [ // the five classes; every game asks for these ids and gets the cat on the team
  { id: 'knight', cls: '기사', color: '#f0a040', role: '방어' },
  { id: 'archer', cls: '궁수', color: '#5fd17a', role: '연속 공격' },
  { id: 'mage', cls: '마법사', color: '#c07cff', role: '전체 공격' },
  { id: 'priest', cls: '사제', color: '#ffe27a', role: '회복' },
  { id: 'assassin', cls: '암살자', color: '#5aa8ff', role: '한 방' },
];
const HERO = Object.fromEntries(HEROES.map(h => [h.id, h]));
const CATS = [ // two per class: one with more life, one with more attack
  { id: 'orange', cls: 'knight', name: '치즈', type: 'hp' }, { id: 'blue', cls: 'mage', name: '러블', type: 'hp' },
  { id: 'grey', cls: 'archer', name: '회색', type: 'hp' }, { id: 'black', cls: 'assassin', name: '턱시도', type: 'atk' },
  { id: 'white', cls: 'priest', name: '흰둥이', type: 'hp' }, { id: 'bengal', cls: 'knight', name: '벵갈', type: 'atk' },
  { id: 'siamese', cls: 'mage', name: '샴', type: 'atk' }, { id: 'calico', cls: 'archer', name: '삼색이', type: 'atk' },
  { id: 'choco', cls: 'assassin', name: '초코', type: 'hp' }, { id: 'mint', cls: 'priest', name: '민트', type: 'atk' },
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const GRADES = [null, { name: '브론즈', color: '#e08a4a' }, { name: '실버', color: '#c9d6ea' }, { name: '골드', color: '#ffcf3a' },
  { name: '다이아', color: '#6fdcff' }, { name: '레전드', color: '#ff5fa0' }, { name: '미스틱', color: '#d9a8ff' }];
const TOP = 6;
for (const h of HEROES) Object.defineProperties(h, { short: { get: () => CAT[save.team[h.id]].name }, name: { get: () => `${h.cls} ${h.short}` } });

const GAME_IDS = ['deck', 'auto', 'match3', 'duel', 'fest'];
const SAVE_KEY = 'heroAcademy.v2'; // v1 held the five heroes' stars; it is left as it was
const MATS = { stone: '강화석', luck: '행운 부적', ward: '보호 주문서' };
/** Stored helpers made safe; a save from before gets a new player's. */
const readMats = m => Object.fromEntries(Object.keys(MATS).map(k => [k, m && Number.isFinite(m[k]) ? Math.min(1e6, Math.max(0, Math.floor(m[k]))) : k === 'stone' ? tune.matStart : 0]));
function freshSave() {
  const cats = Object.fromEntries(CATS.map((c, i) => [c.id, { n: [i < 5 ? 1 : 0, 0, 0, 0, 0, 0], lv: 1, xp: 0, aw: 0 }]));
  return { gold: tune.startGold, cats, team: { knight: 'orange', mage: 'blue', archer: 'grey', assassin: 'black', priest: 'white' },
    wish: null, open: 0, wins: Array(10).fill(0), draws: 0, luck: newLuck(), t: 0,
    tower: 0, gear: [], mats: readMats(), raid: { n: 0, day: 0 }, idleAt: Date.now(), att: { n: 0, day: 0 }, daily: { day: 0, n: {}, got: [] },
    clears: Object.fromEntries(GAME_IDS.map(g => [g, { easy: 0, normal: 0, hard: 0 }])) };
}
/** Where a new player's luck starts: the address's seed for a check, else the time. */
function newLuck() { return (Number(params.get('seed')) || Date.now()) >>> 0; }
/** A stored save made safe to play: missing or broken parts are taken from a new one. */
function readSave(s) {
  const f = freshSave(), num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : d;
  if (!s || typeof s !== 'object' || !s.cats) return f;
  f.gold = num(s.gold, 0, 1e12, f.gold); f.open = num(s.open, 0, 9, 0); f.draws = num(s.draws, 0, 1e9, 0); f.t = num(s.t, 0, 1e14, 0); f.luck = num(s.luck, 0, 4294967295, f.luck);
  for (const c of CATS) { const o = s.cats[c.id]; if (!o || !Array.isArray(o.n)) continue; const k = f.cats[c.id]; k.n = k.n.map((_, i) => num(o.n[i], 0, 1e6, 0)); k.lv = num(o.lv, 1, 999, 1); k.xp = num(o.xp, 0, 1e9, 0); k.aw = num(o.aw, 0, 30, 0); }
  f.gear = readGear(s.gear); f.mats = readMats(s.mats);
  f.tower = num(s.tower, 0, 1e5, 0);
  f.idleAt = num(s.idleAt, 0, f.idleAt, f.idleAt); // a save from before, or from a clock ahead, starts gathering now
  if (s.raid) f.raid = { n: num(s.raid.n, 0, 1e3, 0), day: num(s.raid.day, 0, 1e6, 0) };
  if (s.att) f.att = { n: num(s.att.n, 0, 1e6, 0), day: num(s.att.day, 0, 1e6, 0) };
  if (s.daily) f.daily = { day: num(s.daily.day, 0, 1e6, 0), n: Object.fromEntries(MISSIONS.map(m => [m.id, num(s.daily.n && s.daily.n[m.id], 0, 1e6, 0)])), got: [...MISSIONS.map(m => m.id), 'all'].filter(k => Array.isArray(s.daily.got) && s.daily.got.includes(k)) };
  for (const h of HEROES) {
    const id = s.team && s.team[h.id];
    if (CAT[id] && CAT[id].cls === h.id) f.team[h.id] = id;
    if (!f.cats[f.team[h.id]].n.some(Boolean)) { const own = CATS.find(c => c.cls === h.id && f.cats[c.id].n.some(Boolean)); if (own) f.team[h.id] = own.id; else f.cats[f.team[h.id]].n[0] = 1; }
  }
  if (CAT[s.wish]) f.wish = s.wish;
  if (Array.isArray(s.wins)) f.wins = f.wins.map((_, i) => num(s.wins[i], 0, 1e9, 0));
  for (const g of GAME_IDS) for (const d of ['easy', 'normal', 'hard']) f.clears[g][d] = num(s.clears && s.clears[g] && s.clears[g][d], 0, 1e9, 0);
  return f;
}
let save = freshSave();
function loadSave() { try { save = readSave(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { /* no storage: play without saving */ } }
function writeSave() {
  save.t = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* no storage */ }
  if (ACCOUNT && !incoming) ACCOUNT.push(JSON.parse(JSON.stringify(save))); // never over an ID save still waiting to be taken
}

// ---- The save under the hub ID (account.js, Firebase) -----------------------------------------
const ACCOUNT = params.get('manual') === '1' ? null : window.HeroAccount || null;
let incoming = null; // the ID's save, waiting for the fight or game under way to end
/** Takes the waiting ID save. A fight or game calls it before paying, so its reward lands on that save. */
function applyIncoming() {
  if (!incoming) return;
  const d = incoming; incoming = null; ACCOUNT.took(d); save = readSave(d); writeSave(); HUB.reset();
}
function startAccount() {
  if (!ACCOUNT) return;
  ACCOUNT.start({
    getState: () => JSON.parse(JSON.stringify(save)),
    setState: s => { incoming = s; if (state.mode === 'hub') applyIncoming(); },
    fresh: freshSave,
    played: s => !!(s && (s.draws > 0 || (s.wins || []).some(Boolean) || Object.values(s.clears || {}).some(c => c.easy || c.normal || c.hard))),
  });
}

/** The draw's and the merge's own luck, kept in the save: reloading the page never re-rolls a result. */
function luck() {
  save.luck = (save.luck + 0x6D2B79F5) >>> 0;
  let t = Math.imul(save.luck ^ (save.luck >>> 15), save.luck | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- Grade, level, strength ---------------------------------------------------------------
/** A class id gives the cat on the team; a cat id gives itself. */
const catId = id => CAT[id] ? id : save.team[id];
/** The highest grade owned, 0 when the cat is not owned. */
function gradeOf(id) { const n = save.cats[catId(id)].n; for (let g = TOP; g > 0; g--) if (n[g - 1]) return g; return 0; }
const starsOf = id => Math.max(1, gradeOf(id));
const levelCap = g => tune.capBase + tune.capStep * (Math.max(1, g) - 1);
const levelOf = id => Math.min(save.cats[catId(id)].lv, levelCap(gradeOf(id)));
const xpNeed = lv => Math.round(tune.xpBase * Math.pow(lv, tune.xpGrowth));
/** Strength in the hunt: grade, level and awakening multiply. */
const huntPower = id => Math.pow(tune.gradePower, starsOf(id) - 1) * (1 + tune.levelPower * (levelOf(id) - 1)) * (1 + tune.awPower * awOf(id));
/** Strength in the five games: a gentler scale, x1 to about x2.5, and a little from awakening. */
const heroPower = id => (1 + tune.awShare * awOf(id)) * (1 + tune.starPower * (starsOf(id) - 1 + tune.levelShare * (levelOf(id) - 1) / (levelCap(starsOf(id)) - 1)));
const teamPower = () => Math.round(HEROES.reduce((a, h) => a + huntPower(h.id) * gearPower(h.id) * 100, 0));
/** Hunting experience for one cat; it stops at the grade's top level. Returns the levels gained. */
function gainXp(id, xp) {
  const c = save.cats[catId(id)], cap = levelCap(gradeOf(id)); let up = 0;
  if (c.lv >= cap) return 0;
  c.xp += Math.round(xp);
  while (c.lv < cap && c.xp >= xpNeed(c.lv)) { c.xp -= xpNeed(c.lv); c.lv++; up++; }
  if (c.lv >= cap) c.xp = 0;
  return up;
}

// ---- Draw and merge ---------------------------------------------------------------------
/** A grade by the draw's chances. */
function drawGrade() { let r = luck() * 100; for (let k = 5; k > 1; k--) { if (r < tune['rate_' + k]) return k; r -= tune['rate_' + k]; } return 1; }
/** Draws one card (the caller has paid): { id, g, isNew }. */
function drawCard() {
  const g = drawGrade();
  const wished = luck() < tune.wishShare, any = CATS[Math.floor(luck() * CATS.length)].id;
  const id = save.wish && wished ? save.wish : any, isNew = !gradeOf(id);
  save.cats[id].n[g - 1]++; save.draws++;
  return { id, g, isNew };
}
const drawPrice = n => n > 1 ? tune.drawCost11 : tune.drawCost;
/** Pays for and draws 1 or 11 cards; null when the gold is short. */
function buyCards(n) {
  if (save.gold < drawPrice(n)) return null;
  save.gold -= drawPrice(n); const got = Array.from({ length: n }, drawCard); tally('draw', n); writeSave(); return got;
}
const mergeChance = (g, count) => count >= 5 ? 1 : tune['merge3_' + g];
const canMerge = (id, g, count = 3) => g < TOP && save.cats[id].n[g - 1] >= count;
const anyMerge = id => save.cats[id].n.some((k, i) => i < TOP - 1 && k >= 3);
/** Merges 3 cards (a chance; failing loses some) or 5 (always works). Returns true, false or null when short. */
function mergeCards(id, g, count) {
  if (!canMerge(id, g, count)) return null;
  const n = save.cats[id].n, ok = count >= 5 || luck() < mergeChance(g, count);
  if (ok) { n[g - 1] -= count; n[g]++; } else n[g - 1] -= tune.mergeLose;
  tally('merge');
  writeSave(); return ok;
}
