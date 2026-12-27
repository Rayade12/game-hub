// PROTOTYPE - NOT FOR PRODUCTION
// 용뱀 대전: 규칙과 AI. 화면이나 입력은 모릅니다. 숫자는 모두 config.js 에 있습니다.
// 판정은 심판(혼자 할 때는 이 기기, 함께 할 때는 방장)만 하고, 일어난 일은 emit() 으로 기록해
// 모든 기기가 같은 apply() 로 반영합니다.
'use strict';

const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const STEP = 1 / 60;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a + (b - a) * k;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const turnTo = (a, b, m) => a + clamp(angDiff(a, b), -m, m);

let seed = 1;
/** 규칙에 쓰는 모든 무작위는 여기서 나옵니다 (mulberry32). */
function rng() {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** 뱀 8종. price: config.js 의 이름, skill: 능력, color: 표시 색. */
const SNAKES = [
  { id: 'grass', name: '풀뱀', price: '', skill: 'molt', color: '#7ed348' },
  { id: 'cobra', name: '코브라', price: 'priceCobra', skill: 'dash', color: '#b57be0' },
  { id: 'rattle', name: '방울뱀', price: 'priceRattle', skill: 'rattle', color: '#f0a04a' },
  { id: 'python', name: '구렁이', price: 'pricePython', skill: 'gulp', color: '#4fb3a4' },
  { id: 'bone', name: '해골뱀', price: 'priceBone', skill: 'ghost', color: '#e8dcc0' },
  { id: 'ice', name: '빙룡', price: 'priceIce', skill: 'frost', color: '#9fdcf5' },
  { id: 'fire', name: '화룡', price: 'priceFire', skill: 'fire', color: '#f2603c' },
  { id: 'gold', name: '황금용', price: 'priceGold', skill: 'shield', color: '#f2c33c' },
];
const SKILLS = {
  molt: { name: '허물 벽', hint: '뒤에 벽 남김' }, dash: { name: '돌진', hint: '순간 질주' },
  rattle: { name: '방울', hint: '주변 밀어냄' }, gulp: { name: '삼키기', hint: '먹이 끌어옴' },
  ghost: { name: '유령', hint: '안 물림' }, frost: { name: '얼음 숨결', hint: '앞쪽 느려짐' },
  fire: { name: '불길', hint: '지나간 자리 불' }, shield: { name: '비늘 방패', hint: '한 번 막음' },
};
const LASTS = { molt: 0, dash: 'dashTime', rattle: 0, gulp: 'gulpTime', ghost: 'ghostTime', frost: 0, fire: 'fireTime', shield: 'shieldTime' };
const snakeOf = id => SNAKES.find(s => s.id === id) || SNAKES[0];
const priceOf = s => (s.price ? tune[s.price] : 0);
const NICKS = ['번개', '구름', '도토리', '별똥', '후추', '감자', '이슬', '천둥', '콩떡', '바람'];
/** 자리 하나를 짧은 글자로: 뱀.속도단계.크기단계 */
const packSeat = (id, spd, siz) => `${id}.${spd}.${siz}`;
function readSeat(c) { const [id, a, b] = String(c).split('.'); return { id: snakeOf(id).id, spd: clamp(a | 0, 0, 5), siz: clamp(b | 0, 0, 5) }; }

const SP = 6; // 몸이 지나온 길에 점을 남기는 간격
const PAID = 3; // 골드를 받는 등수
const prize = (i, easy = state.easy) => (i < PAID ? tune[(easy ? 'gold' : 'hard') + (i + 1)] : 0);
/** 이 판의 난이도에 맞는 AI 값: ai('Speed') → easySpeed 또는 aiSpeed. */
const ai = k => tune[(state.easy ? 'easy' : 'ai') + k];
const thickOf = len => Math.min(tune.thickCap, tune.thick + Math.sqrt(len) * tune.thickUp);
const power = s => Math.round(s.len / 10);

let state;
let judge = true;      // 이 기기가 심판인가
let onEvent = () => {}; // 화면과 소리가 일어난 일을 듣는 곳

/**
 * 한 판을 새로 만듭니다.
 * @param {{ seats: {s?: string, c: string, k?: string}[], me: number, seed: number, easy?: boolean }} m k 가 있으면 AI
 */
function newMatch(m) {
  seed = m.seed; const share = m.seats.length / 10;
  state = {
    t: 0, me: m.me, seed: m.seed, easy: !!m.easy, R: Math.round(tune.arena * Math.sqrt(share)), snakes: [], gen: new Array(Math.round(tune.food * share)).fill(0), gone: {}, drops: new Map(), dropId: 1,
    walls: [], flames: [], log: [], evId: 0, over: false, order: [], score: 0, gained: 0, bites: 0, cuts: 0, outs: 0, ends: 0,
  };
  m.seats.forEach((q, i) => {
    const p = readSeat(q.c), a = i / m.seats.length * TAU + 0.4, d = state.R * 0.62;
    const s = {
      i, s: q.s || '', id: p.id, spd: p.spd, siz: p.siz, human: !q.k, bot: !!q.k, kind: q.k || 'greedy', skill: snakeOf(p.id).skill,
      name: NICKS[i % NICKS.length], x: 0, y: 0, a: 0, want: 0, len: 0, r: 0, out: 0, boost: false, ep: 0, safe: 0, cd: 0, act: 0, slow: 0,
      push: 0, pushA: 0, uses: 0, px: [], py: [], think: 0, goal: null, path: [], heard: 0, burn: 0, best: 0, bites: 0, flameT: 0, show: 0, weak: 0, weakBy: -1,
    };
    state.snakes.push(s);
    s.cd = tune[s.skill + 'Wait'] * 0.4;
    place(s, Math.cos(a) * d, Math.sin(a) * d, a + Math.PI + 0.5);
  });
}
const startLen = s => tune.startLen * (1 + s.siz * tune.sizeUp) * (s.human ? 1 : ai('Start'));
/** 뱀을 새 자리에 놓습니다: 몸은 뒤로 곧게 뻗은 채 시작합니다. */
function place(s, x, y, a, len = startLen(s)) {
  s.x = x; s.y = y; s.a = s.want = a; s.len = s.show = len; s.r = thickOf(len); s.out = 0; s.safe = tune.safeTime; s.act = 0; s.slow = 0; s.push = 0; s.weak = 0; s.boost = false; s.path = [];
  s.px = []; s.py = [];
  for (let d = Math.ceil(len / SP) + 2; d > 0; d--) { s.px.push(x - Math.cos(a) * d * SP); s.py.push(y - Math.sin(a) * d * SP); }
}

// ---- 몸: 머리가 지나온 길 --------------------------------------------------------------------
/** 머리에서 d 만큼 뒤의 자리. out 에 써서 돌려줍니다. */
function bodyAt(s, d, out) {
  const n = s.px.length;
  if (!n) { out.x = s.x; out.y = s.y; return out; }
  const lx = s.px[n - 1], ly = s.py[n - 1], rem = Math.hypot(s.x - lx, s.y - ly);
  if (d <= rem) { const k = rem ? d / rem : 0; out.x = mix(s.x, lx, k); out.y = mix(s.y, ly, k); return out; }
  const j = (d - rem) / SP, f = Math.floor(j), k = j - f, i = n - 1 - f;
  if (i < 1) { out.x = s.px[0]; out.y = s.py[0]; return out; }
  out.x = mix(s.px[i], s.px[i - 1], k); out.y = mix(s.py[i], s.py[i - 1], k); return out;
}
/** 머리를 옮기고 길에 점을 남깁니다. */
function moveHead(s, x, y) {
  s.x = x; s.y = y;
  for (let guard = 0; guard < 60; guard++) {
    const n = s.px.length, lx = s.px[n - 1], ly = s.py[n - 1], d = Math.hypot(x - lx, y - ly);
    if (d < SP) break;
    s.px.push(lx + (x - lx) / d * SP); s.py.push(ly + (y - ly) / d * SP);
  }
  const keep = Math.ceil(s.len / SP) + 60;
  if (s.px.length > keep + 80) { s.px.splice(0, s.px.length - keep); s.py.splice(0, s.py.length - keep); }
}
const dashing = s => s.skill === 'dash' && s.act > 0;
const ghostly = s => s.safe > 0 || (s.skill === 'ghost' && s.act > 0);
const canBoost = s => s.len > tune.minLen * 1.3;
/** 물 수 있는 상태: 가속 중이거나 돌진 중. */
const ramming = s => !(s.push > 0) && (dashing(s) || (s.boost && canBoost(s)));
function speedOf(s) {
  let v = tune.speed * (1 + s.spd * tune.speedUp) * (s.bot ? ai('Speed') : 1);
  if (s.slow > 0) v *= tune.slowTo;
  if (s.push > 0) v *= 1.5; else if (dashing(s)) v *= tune.dashSpeed; else if (s.boost && canBoost(s)) v *= tune.boost;
  return v;
}
/** 바라는 쪽으로 돌면서 나아갑니다. 담장에서는 담장을 따라 미끄러집니다. */
function steer(s, dt) {
  const want = s.push > 0 ? s.pushA : s.want;
  s.a = turnTo(s.a, want, tune.turn * (s.push > 0 ? 3 : 1) * (1 - (s.r - tune.thick) / 90) * dt);
  let x = s.x + Math.cos(s.a) * speedOf(s) * dt, y = s.y + Math.sin(s.a) * speedOf(s) * dt;
  const d = Math.hypot(x, y), lim = state.R - s.r;
  if (d > lim) {
    x *= lim / d; y *= lim / d;
    const out = Math.atan2(y, x), side = Math.sin(s.a - out) >= 0 ? 1 : -1;
    if (Math.cos(s.a - out) > 0) s.a = turnTo(s.a, out + side * (Math.PI / 2 + 0.12), 9 * dt);
  }
  moveHead(s, x, y);
}

// ---- 먹이 -------------------------------------------------------------------------------------
/** 기본 먹이 k 번 자리는 판의 씨앗과 몇 번째인지로 정해져, 어느 기기에서나 같습니다. */
function foodAt(k, out) {
  const g = state.gen[k], a = hash(k + 1, g * 7 + state.seed % 997) * TAU, d = Math.sqrt(hash(k + 401, g * 13 + state.seed % 991)) * (state.R - 40);
  out.x = Math.cos(a) * d; out.y = Math.sin(a) * d; return out;
}
const fp = { x: 0, y: 0 };
function eat(s) {
  const grow = state.easy && s.bot ? tune.easyGrow : 1, gulp = s.skill === 'gulp' && s.act > 0, reach = gulp ? tune.gulpRange : s.r + tune.reach;
  for (let k = 0; k < state.gen.length; k++) {
    foodAt(k, fp); const dx = fp.x - s.x, dy = fp.y - s.y;
    if (dx * dx + dy * dy < reach * reach) { s.len += tune.foodLen * grow; emit('f', k, s.i); }
  }
  for (const [id, f] of state.drops) {
    const dx = f.x - s.x, dy = f.y - s.y;
    if (f.t > 0.25 && dx * dx + dy * dy < reach * reach) { s.len += f.v * grow; emit('d', id, s.i); }
  }
}

// ---- 일어난 일 -----------------------------------------------------------------------------------
/** 심판이 일어난 일을 기록하고 바로 반영합니다. */
function emit(...e) { const ev = [++state.evId, ...e]; state.log.push({ t: state.t, ev }); apply(ev); }
/** 일어난 일 하나를 이 기기의 판에 반영합니다. */
function apply(ev) {
  const [, k, a, b, c, d] = ev, S = state.snakes;
  if (k === 'f') { foodAt(a, fp); onEvent('eat', { x: fp.x, y: fp.y, by: S[b], big: false, tint: a }); state.gen[a]++; }
  else if (k === 'd') { const f = state.drops.get(a); if (f) onEvent('eat', { x: f.x, y: f.y, by: S[b], big: true, tint: a }); state.drops.delete(a); }
  else if (k === 'c' || k === 'k') { // c: 잘림, k: 탈락. [누가, 누구에게, 첫 먹이 번호, 먹이 하나의 길이, 자리들, 남은 길이]
    const s = S[a], by = S[b], v = d, pts = ev[6];
    onEvent(k === 'c' ? 'cut' : 'out', { s, by, x: s.x, y: s.y, from: k === 'c' ? ev[7] : 0 });
    for (let i = 0; i < pts.length; i += 2) state.drops.set(c + i / 2, { x: pts[i], y: pts[i + 1], v, t: 0, who: s.id });
    if (k === 'c') { s.len = ev[7]; s.safe = 0; s.hurt = tune.cutSafe; s.weak = tune.weakTime; s.weakBy = b; if (a === state.me) state.cuts++; if (b === state.me) { state.bites++; } if (by) by.bites++; }
    else { s.out = tune.respawn; s.act = 0; if (a === state.me) state.outs++; if (b === state.me) state.bites++; if (by) by.bites++; }
  } else if (k === 's') { castShow(S[a]); }
  else if (k === 'w') { const w = S[a]; w.len += tune.finish; if (a === state.me) state.ends++; onEvent('end', { s: w }); } // 약점 마무리: 길이를 얻음
  else if (k === 'p') { S[a].push = c || tune.pushTime; S[a].pushA = b / 100; onEvent('push', { s: S[a] }); }
  else if (k === 'b') { S[a].act = 0; onEvent('block', { s: S[a] }); }
}
/** 능력이 모든 기기에서 하는 일. 상대에게 미치는 일은 심판이 cast() 에서 따로 기록합니다. */
function castShow(s) {
  s.act = LASTS[s.skill] ? tune[LASTS[s.skill]] : 0; s.cd = tune[s.skill + 'Wait'];
  if (s.skill === 'molt') {
    const pts = [], p = { x: 0, y: 0 };
    for (let d = s.r * 2.5; d < s.len; d += s.r * 1.1) { bodyAt(s, d, p); pts.push({ x: p.x, y: p.y }); }
    state.walls.push({ pts, r: s.r, t: tune.moltTime, who: s.i, id: s.id });
  }
  onEvent('skill', { s });
}
/** 심판이 능력을 씁니다. */
function cast(s) {
  if (s.cd > 0 || s.out > 0) return false;
  emit('s', s.i);
  if (s.skill === 'rattle' || s.skill === 'frost') for (const o of state.snakes) {
    if (o === s || o.out > 0 || ghostly(o)) continue;
    const a = Math.atan2(o.y - s.y, o.x - s.x), d = Math.hypot(o.y - s.y, o.x - s.x);
    if (s.skill === 'rattle' && d < tune.rattleRange) emit('p', o.i, Math.round(a * 100));
    if (s.skill === 'frost' && d < tune.frostRange && (Math.abs(angDiff(s.a, a)) < 0.75 || d < s.r * 4)) o.slow = tune.frostTime;
  }
  return true;
}
/** s 의 몸 [from, 끝] 을 먹이로 바꿀 자리들. */
function spill(s, from) {
  const lost = s.len - from, n = clamp(Math.round(lost / 34), 3, tune.dropMax), pts = [], p = { x: 0, y: 0 };
  for (let i = 0; i < n; i++) {
    bodyAt(s, from + (i + 0.5) / n * lost, p); const a = rng() * TAU, w = rng() * s.r * 1.3;
    pts.push(Math.round(p.x + Math.cos(a) * w), Math.round(p.y + Math.sin(a) * w));
  }
  const v = Math.round(lost * tune.dropKeep / n * 10) / 10, id = state.dropId; state.dropId += n;
  return [id, v, pts];
}
/** 방패가 있으면 막고 true. */
function blocked(s) { if (s.skill === 'shield' && s.act > 0) { emit('b', s.i); s.safe = Math.max(s.safe, 0.6); return true; } return false; }
function kill(s, by) { const [id, v, pts] = spill(s, 0); emit('k', s.i, by ? by.i : -1, id, v, pts); }
/** by 의 머리가 s 의 몸에 닿았습니다: 닿은 곳부터 꼬리까지 터집니다. d = 머리부터 닿은 곳까지의 길이. */
function bite(s, by, d) {
  if (!ramming(by) || state.easy && by.bot && !(by.goal && by.goal.on === s)) { // 가속하지 않으면 물지 못하고 몸을 따라 미끄러집니다 (쉬움의 AI 는 노린 것일 때만 뭅니다)
    if (!(by.push > 0)) { bodyAt(s, d, bp); const off = Math.atan2(by.y - bp.y, by.x - bp.x); emit('p', by.i, Math.round((off + clamp(angDiff(off, by.a), -1.1, 1.1)) * 100), tune.slipTime); }
    return;
  }
  if (blocked(s)) { emit('p', by.i, Math.round((by.a + Math.PI * 0.75) * 100)); return; }
  const left = Math.max(0, d - s.r);
  if (left < tune.minLen) { kill(s, by); return; }
  const [id, v, pts] = spill(s, left); emit('c', s.i, by.i, id, v, pts, Math.round(left));
}
/** 머리끼리: 파워(머리부터 꼬리까지 남은 길이)가 높은 쪽이 이깁니다. */
function clash(a, b) {
  const away = (s, o) => emit('p', s.i, Math.round(Math.atan2(s.y - o.y, s.x - o.x) * 100));
  if (Math.abs(a.len - b.len) < Math.max(a.len, b.len) * tune.tie) { away(a, b); away(b, a); return; }
  const lose = a.len < b.len ? a : b, win = lose === a ? b : a;
  if (blocked(lose)) { away(lose, win); away(win, lose); return; }
  const end = lose.weak > 0 && lose.weakBy === win.i; kill(lose, win); if (end) emit('w', win.i);
}

const bp = { x: 0, y: 0 };
/** 머리가 닿은 것들을 판정합니다. */
function collide() {
  const S = state.snakes, live = s => !(s.out > 0);
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], b = S[j]; if (!live(a) || !live(b) || ghostly(a) || ghostly(b) || (a.push > 0 && b.push > 0)) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.8) clash(a, b);
  }
  for (const a of S) for (const b of S) {
    if (a === b || !live(a) || !live(b) || ghostly(a) || ghostly(b) || b.hurt > 0 || a.push > 0) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) > b.len + 80) continue;
    const hx = a.x + Math.cos(a.a) * a.r * 0.7, hy = a.y + Math.sin(a.a) * a.r * 0.7, reach = a.r * 0.45 + b.r * 0.85;
    for (let d = b.r * 2.4; d < b.len; d += b.r * 0.6) {
      bodyAt(b, d, bp); const dx = bp.x - hx, dy = bp.y - hy;
      if (dx * dx + dy * dy < reach * reach) { bite(b, a, d); break; }
    }
  }
  for (const s of S) {
    if (!live(s) || ghostly(s)) continue;
    for (const w of state.walls) if (w.who !== s.i && !(s.push > 0)) for (const p of w.pts) {
      if (Math.hypot(p.x - s.x, p.y - s.y) < w.r + s.r * 0.8) { emit('p', s.i, Math.round(Math.atan2(s.y - p.y, s.x - p.x) * 100)); break; }
    }
    s.burn = 0;
    for (const f of state.flames) if (f.who !== s.i && Math.hypot(f.x - s.x, f.y - s.y) < f.r + s.r * 0.6) { s.burn = 0.2; break; }
  }
}

/** 사람이 없는 곳을 골라 다시 태어납니다. */
function rebirth(s) {
  let best = null;
  for (let n = 0; n < 14; n++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * state.R * 0.8, x = Math.cos(a) * d, y = Math.sin(a) * d; let near = 1e9;
    for (const o of state.snakes) if (o !== s && !(o.out > 0)) for (let q = 0; q < o.len; q += 160) { bodyAt(o, q, bp); near = Math.min(near, Math.hypot(bp.x - x, bp.y - y)); }
    if (!best || near > best.near) best = { x, y, near };
  }
  s.ep++; place(s, best.x, best.y, Math.atan2(-best.y, -best.x) + (rng() - 0.5)); s.cd = Math.max(s.cd, 2);
}

/** 모든 기기에서 똑같이 흐르는 시간들. */
function timers(dt) {
  for (const s of state.snakes) {
    s.safe = Math.max(0, s.safe - dt); s.hurt = Math.max(0, (s.hurt || 0) - dt); s.weak = Math.max(0, s.weak - dt); s.act = Math.max(0, s.act - dt); s.cd = Math.max(0, s.cd - dt);
    s.slow = Math.max(0, s.slow - dt); s.push = Math.max(0, s.push - dt); s.r = mix(s.r, thickOf(s.len), 0.08); s.best = Math.max(s.best, s.len);
    s.show = mix(s.show, s.len, 0.15);
    if (s.skill === 'fire' && s.act > 0 && !(s.out > 0) && (s.flameT -= dt) <= 0) { s.flameT = 0.1; bodyAt(s, s.r * 2, bp); state.flames.push({ x: bp.x, y: bp.y, r: s.r * 1.1, t: tune.flameLife, who: s.i }); }
  }
  for (const f of state.flames) f.t -= dt; state.flames = state.flames.filter(f => f.t > 0);
  for (const w of state.walls) w.t -= dt; state.walls = state.walls.filter(w => w.t > 0);
  for (const [id, f] of state.drops) { f.t += dt; if (f.t > tune.dropTime) state.drops.delete(id); }
}
/** 심판의 한 걸음. follow: 다른 사람의 뱀을 그 사람이 보낸 길로 움직이는 함수 (main.js). */
function judgeStep(dt, follow) {
  state.t += dt;
  for (const s of state.snakes) {
    if (s.out > 0) { s.out -= dt; if (s.out <= 0) { s.out = 0; rebirth(s); } continue; }
    if (s.human && s.i !== state.me && !s.bot) follow(s, dt);
    else { if (s.bot) brain(s, dt); steer(s, dt); }
    if (s.boost && canBoost(s) && !dashing(s)) s.len -= tune.boostCost * dt;
    if (s.burn > 0) s.len = Math.max(tune.minLen, s.len * (1 - tune.flameBurn * dt));
    eat(s);
  }
  collide(); timers(dt);
  while (state.log.length && state.log[0].t < state.t - 1.5) state.log.shift();
  if (state.t >= tune.matchTime) finish(ranking().map(s => s.i));
}
/** 지금 순위: 긴 순서. */
function ranking() { return state.snakes.slice().sort((a, b) => (b.out > 0 ? 0 : b.len) - (a.out > 0 ? 0 : a.len) || a.i - b.i); }
function finish(order) { if (state.over) return; state.over = true; state.order = order; state.gained = prize(order.indexOf(state.me)); onEvent('finish', {}); }

// ---- AI ---------------------------------------------------------------------------------------------
// hunter: 옆구리를 노림, greedy: 먹이가 많은 곳, careful: 센 뱀을 멀리함
const ap = { x: 0, y: 0 };
function brain(s, dt) {
  s.think -= dt;
  if (s.think <= 0) { s.think = ai('Think') * (0.8 + rng() * 0.4); decide(s); }
  if (s.goal) {
    const g = s.goal, o = g.on; // 몸을 노릴 때는 그 자리가 뱀과 함께 움직이지 않으므로 지금 자리를 다시 봅니다
    if (o && !(o.out > 0) && g.d < o.len) { bodyAt(o, g.d, ap); g.x = ap.x; g.y = ap.y; }
    s.want = Math.atan2(g.y - s.y, g.x - s.x);
  }
  if (Math.hypot(s.x, s.y) > state.R - 130 && Math.cos(Math.atan2(s.y, s.x) - s.want) > 0) s.want = Math.atan2(-s.y, -s.x);
}
function decide(s) {
  const sight = ai('Sight'), S = state.snakes, attack = !state.easy || rng() < tune.easyAttack; let danger = null, near = 1e9, prey = null, gain = 0, end = null; s.boost = false;
  for (const o of S) {
    if (o === s || o.out > 0) continue;
    const d = Math.hypot(o.x - s.x, o.y - s.y);
    if (d < sight && !ghostly(o)) near = Math.min(near, d);
    // 나보다 센 머리가 가까이 오면 피합니다
    const fear = ai('Fear') * (s.weak > 0 && o.i === s.weakBy ? 1.6 : s.kind === 'careful' ? 1.4 : s.kind === 'hunter' ? 0.8 : 1);
    const facing = Math.abs(angDiff(s.a, Math.atan2(o.y - s.y, o.x - s.x))) < 0.9;
    if (!ghostly(o) && (d < fear && o.len > s.len * 1.02 || d < tune.aiClash && facing && o.len > s.len * 0.8)) { if (!danger || d < danger.d) danger = { o, d }; }
    if (o.weak > 0 && o.weakBy === s.i && !ghostly(o) && d < tune.aiChase && s.len > o.len * 1.06) end = { x: o.x, y: o.y, on: o, d: 0, e: d }; // 내가 문 상대: 머리로 마무리
    if (ghostly(o) || o.hurt > 0 || s.kind === 'careful' && rng() < 0.5) continue;
    // 물 수 있는 몸: 가깝고, 많이 잘려 나갈수록 좋습니다
    if (d > sight + o.len) continue;
    for (let q = Math.max(o.r * 6, o.len * 0.25); q < o.len - o.r; q += Math.max(40, o.len / 14)) {
      bodyAt(o, q, ap); const e = Math.hypot(ap.x - s.x, ap.y - s.y); if (e > sight) continue;
      const g = (o.len - q) * (s.kind === 'hunter' ? 1.5 : s.kind === 'greedy' ? 0.8 : 0.5) / (e + 150);
      if (g > gain) { gain = g; prey = { x: ap.x, y: ap.y, on: o, d: q, e }; }
    }
  }
  const ready = s.cd <= 0 && rng() < ai('Skill');
  if (danger) {
    const a = Math.atan2(s.y - danger.o.y, s.x - danger.o.x) + (hash(s.i, state.snakes.length) - 0.5) * 0.8;
    s.goal = { x: s.x + Math.cos(a) * 400, y: s.y + Math.sin(a) * 400 }; s.boost = danger.d < ai('Fear') * 0.7;
    if (ready && ['molt', 'dash', 'rattle', 'ghost', 'frost', 'fire', 'shield'].includes(s.skill)) cast(s);
    return;
  }
  if (end && (attack || s.goal && s.goal.on === end.on)) {
    s.goal = end; s.boost = canBoost(s); if (ready && ['dash', 'frost'].includes(s.skill) && end.e < 380) cast(s);
    return;
  }
  if (attack && s.len > tune.minLen * 1.8 && prey && gain > tune.aiHunt * (s.kind === 'hunter' ? 0.7 : 1.2)) {
    s.goal = prey; s.boost = prey.e < 330 && canBoost(s);
    if (ready && ['dash', 'frost', 'ghost', 'shield'].includes(s.skill) && prey.e < 380) { s.want = Math.atan2(prey.y - s.y, prey.x - s.x); if (Math.abs(angDiff(s.a, s.want)) < 0.4) cast(s); }
    return;
  }
  // 먹이가 몰린 곳
  let best = null, top = 0;
  const look = (x, y, v) => { const d = Math.hypot(x - s.x, y - s.y); if (d > sight) return; const w = v / (d + 60) * (1 + 0.6 * Math.cos(Math.atan2(y - s.y, x - s.x) - s.a)); if (w > top) { top = w; best = { x, y }; } };
  for (const f of state.drops.values()) look(f.x, f.y, f.v * 2.2);
  for (let k = 0; k < state.gen.length; k++) { foodAt(k, ap); look(ap.x, ap.y, tune.foodLen); }
  s.goal = best || { x: 0, y: 0 };
  if (ready && near < 420 && ['fire', 'molt', 'shield', 'rattle'].includes(s.skill)) cast(s);
  if (ready && s.skill === 'gulp' && state.drops.size > 5) cast(s);
}
