// PROTOTYPE - NOT FOR PRODUCTION
// 용뱀 대전: 저장, 입력, 소리, 화면, 함께 하기, 반복. 규칙은 rules.js, 그림은 draw.js.
'use strict';

const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 }; // 시험할 때 바꿔 넣는 시계
const events = [];
let scene, T = 0;

// ---- 저장: 이 브라우저, 그리고 허브 아이디 (account.js) --------------------------------------------------
const SAVE_KEY = 'snake-dragon-save';
const SAVE_BASE = { gold: 0, own: ['grass'], pick: 'grass', spd: 0, siz: 0, games: 0, wins: 0, best: 0, theme: 'night', diff: 'easy', mute: false, t: 0 };
const save = { ...SAVE_BASE };
const ACCOUNT = params.get('manual') === '1' ? null : window.NyangAccount || null;
let incoming = null; // 아이디 기록: 판이 끝나기를 기다립니다
function takeSave(d) {
  const n = (v, lo, hi) => clamp(Math.floor(Number(v)) || 0, lo, hi);
  Object.assign(save, SAVE_BASE, d);
  save.gold = n(save.gold, 0, 1e9); save.spd = n(save.spd, 0, 5); save.siz = n(save.siz, 0, 5); save.games = n(save.games, 0, 1e9); save.wins = n(save.wins, 0, 1e9); save.best = n(save.best, 0, 1e9);
  save.own = SNAKES.map(s => s.id).filter(id => id === 'grass' || (Array.isArray(save.own) && save.own.includes(id)));
  if (!save.own.includes(save.pick)) save.pick = 'grass';
  if (!THEMES[save.theme]) save.theme = 'night';
  if (save.diff !== 'hard') save.diff = 'easy';
  theme = save.theme;
}
try { takeSave(JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { takeSave({}); }
function writeSave() {
  save.t = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 비공개 창 */ }
  if (ACCOUNT && !incoming) ACCOUNT.push({ ...save, own: save.own.slice() });
}
let goldHere = 0, gamesHere = 0, winsHere = 0; // 아이디 기록이 온 뒤 이 판에서 얻은 것
function applyIncoming() {
  if (!incoming) return;
  const d = incoming, keep = { theme: save.theme, diff: save.diff, mute: save.mute, best: Math.max(save.best, d.best || 0) }; incoming = null; ACCOUNT.took(d);
  takeSave({ ...d, ...keep, gold: (d.gold || 0) + goldHere, games: (d.games || 0) + gamesHere, wins: (d.wins || 0) + winsHere }); writeSave();
}
function startAccount() {
  if (!ACCOUNT) return;
  ACCOUNT.start({
    getState: () => ({ ...save, own: save.own.slice() }),
    setState: s => { incoming = s; goldHere = gamesHere = winsHere = 0; if (scene === 'title' || scene === 'shop') applyIncoming(); },
    fresh: () => ({ ...SAVE_BASE, own: ['grass'] }),
    played: s => !!(s && (s.gold > 0 || s.games > 0 || (s.own || []).length > 1)),
  });
}
function setTheme(k) { theme = save.theme = k; writeSave(); }

// ---- 소리: 모두 여기서 만듭니다 -----------------------------------------------------------------------------
let audio = null, muted = !!save.mute;
function startAudio() {
  if (!audio) { const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume; out.connect(ac.destination); audio = { ac, out }; }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
function setMuted(m) { muted = save.mute = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; writeSave(); }
function glide(f0, f1, dur, type, vol, delay = 0) {
  if (!audio || muted) return;
  const t = audio.ac.currentTime + delay, o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.out); o.start(t); o.stop(t + dur + 0.02);
}
let eatN = 0, eatT = 0;
const sfx = {
  tap() { glide(420, 620, 0.08, 'sine', 0.22); },
  eat() { eatN = eatT > 0 ? Math.min(12, eatN + 1) : 0; eatT = 0.7; glide(440 * Math.pow(1.06, eatN), 620 * Math.pow(1.06, eatN), 0.07, 'sine', 0.13); },
  bite() { glide(240, 70, 0.16, 'square', 0.2); glide(900, 1500, 0.2, 'triangle', 0.25, 0.04); },
  hurt() { glide(520, 120, 0.35, 'sawtooth', 0.2); },
  out() { glide(300, 45, 0.6, 'sawtooth', 0.24); glide(160, 40, 0.6, 'square', 0.14, 0.05); },
  skill() { glide(360, 1250, 0.26, 'triangle', 0.26); },
  block() { glide(1300, 1900, 0.3, 'triangle', 0.25); },
  buy() { [660, 880, 1320].forEach((f, i) => glide(f, f * 1.01, 0.16, 'triangle', 0.26, i * 0.08)); },
  no() { glide(200, 150, 0.14, 'square', 0.12); },
  tick() { glide(780, 780, 0.07, 'sine', 0.2); },
  go() { glide(520, 1040, 0.35, 'triangle', 0.28); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => glide(f, f, 0.3, 'triangle', 0.3, i * 0.11)); },
  end() { [440, 392, 330].forEach((f, i) => glide(f, f * 0.97, 0.3, 'triangle', 0.24, i * 0.16)); },
};
function buzz(p) { if (!muted && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(p); } catch (e) { /* 허락 없음 */ } }

// ---- 일어난 일 → 화면과 소리 --------------------------------------------------------------------------------------
onEvent = (k, e) => {
  if (k !== 'eat') events.push({ k, t: state.t, who: e.s ? e.s.i : -1, by: e.by ? e.by.i : -1 }); if (events.length > 400) events.shift();
  const me = state.snakes[state.me];
  if (k === 'eat') {
    if (Math.hypot(e.x - cam.x, e.y - cam.y) < 900 && e.by) addFx('gulp', e.x, e.y, { d: 0.16, to: e.by, pic: e.big ? dropSprite(theme, e.by.id) : foodSprite(theme, e.tint % 5) });
    if (e.by === me) sfx.eat();
  } else if (k === 'cut' || k === 'out') {
    const s = e.s, c = snakeOf(s.id).color, p = { x: 0, y: 0 };
    for (let d = e.from; d < s.len; d += Math.max(30, (s.len - e.from) / 26)) { bodyAt(s, d, p); addFx('burst', p.x, p.y, { c, r: s.r, d: 0.45 }); }
    bodyAt(s, e.from, p); addFx('ring', p.x, p.y, { c: '#ffffff', r: 110, d: 0.35 });
    if (e.by === me) { sfx.bite(); buzz(25); cam.shake = 7; addFx('word', p.x, p.y - 30, { s: k === 'out' ? '처치' : `-${Math.round((s.len - e.from) / 10)}`, c: '#ffe27a', d: 0.9, size: 40 }); }
    if (s === me) { if (k === 'out') { sfx.out(); buzz([60, 40, 90]); cam.shake = 16; } else { sfx.hurt(); buzz(50); cam.shake = 10; addFx('word', me.x, me.y - 60, { s: `-${Math.round((s.len - e.from) / 10)}`, c: '#ff8c7a', d: 0.9, size: 36 }); } }
  } else if (k === 'skill') {
    const s = e.s, near = Math.hypot(s.x - me.x, s.y - me.y) < 700;
    if (s.skill === 'rattle') for (let i = 0; i < 3; i++) addFx('ring', s.x, s.y, { c: '#ffb25c', r: tune.rattleRange * (1 - i * 0.2), d: 0.6 });
    if (s.skill === 'frost') addFx('frost', s.x, s.y, { a: s.a, r: tune.frostRange, d: 0.8 });
    if (s.skill === 'dash') addFx('ring', s.x, s.y, { c: '#d9b3ff', r: 130, d: 0.4 });
    if (near) sfx.skill();
  } else if (k === 'block') { addFx('ring', e.s.x, e.s.y, { c: '#ffd257', r: 160, d: 0.5 }); addFx('word', e.s.x, e.s.y - 60, { s: '방어', c: '#ffd257', d: 0.8 }); sfx.block(); }
  else if (k === 'end') { addFx('ring', e.s.x, e.s.y, { c: '#ffd257', r: 240, d: 0.6 }); addFx('word', e.s.x, e.s.y - 90, { s: `마무리 +${Math.round(tune.finish / 10)}`, c: '#ffd257', d: 1.3, size: e.s === me ? 46 : 28 }); if (e.s === me) { sfx.buy(); buzz([30, 30, 60]); cam.shake = 12; } }
  else if (k === 'finish') endMatch();
};

// ---- 판의 시작과 끝 -------------------------------------------------------------------------------------------------
const AI_KINDS = ['hunter', 'greedy', 'careful', 'hunter', 'greedy', 'hunter', 'careful', 'greedy', 'hunter'];
/** 사람들 뒤에 AI 를 채워 한 판의 자리를 만듭니다. easy: 업그레이드 없는 AI (혼자 하기의 쉬움만). */
function makeInfo(people, me, easy = false) {
  const seats = people.map(p => ({ s: p.s, c: p.c })), sd = Math.floor(NET ? NET.now() : Date.now()) % 1000000007;
  for (let i = 0; seats.length < tune.fill; i++) seats.push({ c: packSeat(SNAKES[(i * 3 + sd) % SNAKES.length].id, easy ? 0 : 1 + (i + sd) % 3, easy ? 0 : 1 + (i * 2 + sd) % 3), k: AI_KINDS[i % AI_KINDS.length] });
  return easy ? { host: me, seats, seed: sd, easy } : { host: me, seats, seed: sd };
}
const mySeat = () => packSeat(save.pick, save.spd, save.siz);
let paid = false, results = null;
function begin(info, sid, solo) {
  newMatch({ seats: info.seats, me: info.seats.findIndex(q => q.s === sid), seed: info.seed, easy: solo && !!info.easy });
  Object.assign(net, { role: solo || info.host === sid ? 'host' : 'guest', sid, host: info.host, solo, logN: 0, sendT: 0, fullT: 1, quiet: 0, n: 0, tried: 0, beat: 0 });
  judge = net.role === 'host'; const me = state.snakes[state.me]; cam.x = me.x; cam.y = me.y; cam.shake = 0; fx = []; stick = null; boostPad = null; mouse.on = false; paid = false; results = null; hintT = 9;
  scene = 'play'; sfx.go();
}
function soloMatch() {
  leaveMatch(); const info = makeInfo([{ s: 'me', c: mySeat() }], 'me', save.diff === 'easy');
  if (params.get('seed')) info.seed = Number(params.get('seed')); else if (params.get('manual') === '1') info.seed = CONFIG.seed;
  begin(info, 'me', true);
}
function endMatch() {
  if (paid) return; paid = true;
  const me = state.snakes[state.me], place0 = state.order.indexOf(state.me), g = prize(place0);
  results = state.order.map(i => ({ i, len: power(state.snakes[i]), out: state.snakes[i].out > 0 }));
  save.gold += g; save.games++; goldHere += g; gamesHere++; if (place0 === 0) { save.wins++; winsHere++; } save.best = Math.max(save.best, Math.round(me.best / 10)); writeSave();
  if (net.role === 'host' && !net.solo) { NET.send('snap', packSnap()); net.endT = 1; }
  T = 0; scene = 'results'; if (place0 < PAID) sfx.win(); else sfx.end();
}
function goTitle() { leaveMatch(); applyIncoming(); scene = 'title'; T = 0; }

// ---- 함께 하기: 한 기기(방장)가 심판, 나머지는 자기 머리 자리를 보냅니다 ----------------------------------------------------
const NET = window.NyangNet || null;
const net = { role: 'host', sid: '', host: '', solo: true, logN: 0, sendT: 0, fullT: 1, quiet: 0, n: 0, tried: 0, beat: 0, endT: 0 };
let lobby = null;
function goLobby() {
  leaveMatch(); applyIncoming(); scene = 'lobby'; T = 0;
  NET.join(mySeat(), {
    seats: tune.seats, wait: tune.mpWait * 1000, pickCat: want => want, makeInfo,
    lobby: v => { if (lobby && v.seats.length > lobby.seats.length) sfx.go(); lobby = v; }, info: begin,
    host: sid => { net.host = sid; net.quiet = 0; net.tried = 0; if (sid === net.sid) becomeHost(); else if (net.role === 'host') { net.role = 'guest'; judge = false; net.logN = state.evId; } },
    snap: takeSnap, land: takeFull, pos: takePos,
  });
}
function leaveMatch() { if (NET) NET.leave(); lobby = null; net.role = 'host'; net.solo = true; judge = true; }
const t10 = v => Math.round(Math.max(0, v) * 10);
function packSnap() {
  return JSON.stringify({ h: net.sid, n: ++net.n, t: Math.round(state.t * 10), o: state.over ? state.order : 0, e: state.log.map(l => l.ev),
    c: state.snakes.map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.a * 100), Math.round(s.len), t10(s.out), (s.boost ? 1 : 0) + (s.bot ? 2 : 0), s.ep, t10(s.cd), t10(s.slow), t10(s.safe)]) });
}
function takeSnap(v) {
  if (net.role !== 'guest' || !state) return;
  const d = JSON.parse(v); if (d.h !== net.host || d.n <= net.n) return;
  net.n = d.n; net.quiet = 0; net.tried = 0; if (Math.abs(state.t - d.t / 10) > 0.3) state.t = d.t / 10;
  for (const ev of d.e) if (ev[0] > net.logN) { net.logN = ev[0]; state.evId = ev[0]; apply(ev); }
  d.c.forEach(([x, y, a, len, out, bits, ep, cd, slow, safe], i) => {
    const s = state.snakes[i], mine = i === state.me; a /= 100;
    if (ep !== s.ep) { s.ep = ep; place(s, x, y, a, len); s.tx = x; s.ty = y; s.ta = a; }
    s.len = len; s.out = out / 10; s.slow = slow / 10; s.safe = safe / 10; s.bot = !!(bits & 2);
    if (!mine || !(net.used > 0)) s.cd = cd / 10;
    if (!mine) { s.tx = x; s.ty = y; s.ta = a; s.boost = !!(bits & 1); }
  });
  if (d.o) finish(d.o);
}
/** 먹이 전체: 놓친 것이 있어도 몇 초마다 똑같아집니다. */
const packFull = () => JSON.stringify({ h: net.sid, l: state.evId, i: state.dropId, g: state.gen, d: [...state.drops].map(([id, f]) => [id, f.x, f.y, f.v, Math.round(f.t * 10), SNAKES.findIndex(s => s.id === f.who)]) });
function takeFull(v) {
  if (net.role !== 'guest' || !state) return;
  const d = JSON.parse(v); if (d.h !== net.host || d.l < net.logN) return;
  if (d.g.length === state.gen.length) state.gen = d.g; state.dropId = d.i;
  state.drops = new Map((d.d || []).map(([id, x, y, val, t, w]) => [id, { x, y, v: val, t: t / 10, who: SNAKES[w].id }]));
}
function takePos(all) {
  if (net.role !== 'host' || net.solo || !state) return;
  for (const s of state.snakes) {
    const v = s.human && s.i !== state.me && all[s.s]; if (!v || v === s.last) continue;
    s.last = v; const [x, y, a, ep, boost, uses] = v.split(',').map(Number); s.heard = 0; s.bot = false;
    if (ep !== s.ep || !Number.isFinite(x + y + a) || Math.hypot(x, y) > state.R + 5) continue;
    const use = s.heardUses !== undefined && uses > s.heardUses; s.heardUses = uses;
    s.path.push({ x, y, a, boost: !!boost, use });
  }
}
/** 심판 쪽: 다른 사람의 뱀이 그 사람이 보낸 길을 따라갑니다. */
function follow(s, dt) {
  s.heard += dt;
  if (s.heard > tune.mpLost) { s.bot = true; s.path = []; s.ep++; return; } // 말이 없으면 AI 가 이어서
  const p0 = s.path[0]; if (!p0) return;
  if (Math.hypot(p0.x - s.x, p0.y - s.y) > 420) { s.path = []; s.ep++; return; } // 걸어서 갈 수 없는 거리: 제자리로
  s.boost = p0.boost; let left = speedOf(s) * dt * (s.path.length > 3 ? 1.9 : 1.12);
  while (s.path.length && left > 0) {
    const p = s.path[0], d = Math.hypot(p.x - s.x, p.y - s.y), go = Math.min(d, left); s.a = p.a; s.want = p.a;
    if (d > 0.01) moveHead(s, s.x + (p.x - s.x) / d * go, s.y + (p.y - s.y) / d * go);
    left -= go; if (go >= d - 0.01) { s.path.shift(); if (p.use) cast(s); } else break;
  }
}
/** 다른 기기의 화면: 심판이 마지막으로 알려 준 자리로 미끄러져 갑니다. */
function glideTo(s, dt) {
  if (s.out > 0 || s.tx === undefined) return;
  s.tx += Math.cos(s.ta) * speedOf(s) * dt * 0.9; s.ty += Math.sin(s.ta) * speedOf(s) * dt * 0.9; // 다음 소식까지 가던 쪽으로
  const k = 1 - Math.exp(-10 * dt); moveHead(s, s.x + (s.tx - s.x) * k, s.y + (s.ty - s.y) * k); s.a = turnTo(s.a, s.ta, 10 * dt);
}
function becomeHost() {
  if (net.role === 'host' || !state) return;
  net.role = 'host'; judge = true; net.sendT = 0; net.fullT = 0; state.log = [];
  for (const s of state.snakes) { s.heard = 0; s.path = []; s.last = ''; s.heardUses = undefined; s.think = 0; s.want = s.a; }
}
function netStep(dt) {
  if (net.solo) return;
  net.sendT -= dt; net.fullT -= dt; net.used = Math.max(0, (net.used || 0) - dt);
  if (net.role === 'host') {
    if (net.sendT <= 0) { net.sendT = tune.mpSend; NET.send('snap', packSnap()); if (net.fullT <= 0) { net.fullT = tune.mpFull; NET.send('land', packFull()); } }
    return;
  }
  net.quiet += dt; const me = state.snakes[state.me];
  if (net.sendT <= 0) { net.sendT = tune.mpSend; NET.send('pos', [me.x.toFixed(1), me.y.toFixed(1), me.a.toFixed(2), me.ep, me.boost ? 1 : 0, me.uses, ++net.beat].join(',')); }
  const order = state.snakes.filter(o => o.human && !o.bot && o.s !== net.host).findIndex(o => o.i === state.me);
  if (net.quiet > tune.mpLost + Math.max(0, order) * 2 && net.quiet - net.tried > 3) { net.tried = net.quiet; NET.takeOver(net.host); }
}

// ---- 입력 ---------------------------------------------------------------------------------------------------------------
const down = new Set(), hit = new Set(); const pressed = c => hit.has(c);
addEventListener('keydown', e => { startAudio(); if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code));
addEventListener('blur', () => { down.clear(); mouse.held = false; });
let stick = null, boostPad = null, btns = [], hintT = 0; const mouse = { x: 0, y: 0, on: false, held: false };
const spot = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
canvas.addEventListener('pointerdown', e => {
  startAudio(); const p = spot(e); if (e.button === 2) { hit.add('KeyE'); return; }
  for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { if (b.hold) { boostPad = e.pointerId; } else { if (!b.quiet) sfx.tap(); b.fn(); } return; } }
  if (scene !== 'play') return;
  if (e.pointerType === 'mouse') { mouse.on = true; mouse.held = true; mouse.x = p.x; mouse.y = p.y; } else if (!stick) stick = { id: e.pointerId, x: p.x, y: p.y, dx: 0, dy: 0 };
  try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* 만든 포인터 */ }
});
canvas.addEventListener('pointermove', e => {
  const p = spot(e); if (e.pointerType === 'mouse') { mouse.x = p.x; mouse.y = p.y; mouse.on = true; }
  if (!stick || e.pointerId !== stick.id) return;
  stick.dx = p.x - stick.x; stick.dy = p.y - stick.y; const d = Math.hypot(stick.dx, stick.dy), m = 70;
  if (d > m) { const k = 1 - m / d; stick.x += stick.dx * k; stick.y += stick.dy * k; stick.dx *= m / d; stick.dy *= m / d; }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (stick && e.pointerId === stick.id) stick = null; if (e.pointerId === boostPad) boostPad = null; if (e.pointerType === 'mouse') mouse.held = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'play' && net.solo) scene = 'pause'; if (!document.hidden) net.quiet = 0; });
// 전체 화면 (Android, PC). iPhone Safari 는 페이지 전체 화면이 없어 버튼을 그리지 않습니다.
const canFull = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
function toggleFull() {
  const go = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {});
  // 손가락은 뗄 때, 마우스는 누를 때 브라우저가 누른 것으로 봅니다
  if (navigator.userActivation && !navigator.userActivation.isActive) addEventListener('pointerup', go, { once: true }); else go();
}
document.addEventListener('fullscreenchange', () => setTimeout(fit, 50));
/** 내 뱀의 방향·가속·능력. */
function control(me) {
  const kx = (down.has('ArrowRight') || down.has('KeyD') ? 1 : 0) - (down.has('ArrowLeft') || down.has('KeyA') ? 1 : 0), ky = (down.has('ArrowDown') || down.has('KeyS') ? 1 : 0) - (down.has('ArrowUp') || down.has('KeyW') ? 1 : 0);
  if (kx || ky) { me.want = Math.atan2(ky, kx); mouse.on = false; }
  else if (stick) { if (Math.hypot(stick.dx, stick.dy) > 10) me.want = Math.atan2(stick.dy, stick.dx); }
  else if (mouse.on) { const dx = mouse.x - W / 2 - (me.x - cam.x) * cam.z, dy = mouse.y - H / 2 - (me.y - cam.y) * cam.z; if (Math.hypot(dx, dy) > 18) me.want = Math.atan2(dy, dx); }
  me.boost = (down.has('Space') || boostPad !== null || (mouse.on && mouse.held)) && canBoost(me);
  if (pressed('KeyE')) useSkill();
}
function useSkill() {
  const me = state.snakes[state.me]; if (me.cd > 0 || me.out > 0) { sfx.no(); return; }
  if (judge) cast(me); else { me.uses++; me.cd = tune[me.skill + 'Wait']; net.used = 1; } // 방장이 듣고 모두에게 알립니다
}

// ---- 화면 조각 --------------------------------------------------------------------------------------------------------------
function button(x, y, w, h, s, fn, o = {}) {
  const L = look(); box(ctx, x, y + 4, w, h, 14, 'rgba(0,0,0,.28)'); box(ctx, x, y, w, h, 14, o.fill || L.button, o.line || L.edge, 2.5);
  if (s) label(s, x + w / 2 + (o.dx || 0), y + h / 2 + 1, o.size || 26, o.text || L.buttonText); btns.push({ x, y, w, h, fn, quiet: o.quiet });
}
/** 혼자 하기의 난이도 전환. */
function levels(x, y, w, h, size) {
  const L = look(); box(ctx, x, y, w * 2, h, 14, L.panel, L.edge, 2.5);
  for (const [i, k, s] of [[0, 'easy', '쉬움'], [1, 'hard', '어려움']]) {
    const on = save.diff === k; if (on) box(ctx, x + i * w + 4, y + 4, w - 8, h - 8, 10, L.accent);
    label(s, x + i * w + w / 2, y + h / 2 + 1, size, on ? (theme === 'night' ? '#1c1512' : '#fff') : L.sub); btns.push({ x: x + i * w, y, w, h, fn: () => { save.diff = k; writeSave(); } });
  }
}
/** 왼쪽 위: 밤 정원 / 밝은 만화풍 전환. 그 옆에 소리, 전체 화면(과 일시정지). */
function topLeft(pause) {
  const L = look(), x = 16, y = 16, w = 58, h = 52; box(ctx, x, y, w * 2, h, 14, L.panel, L.edge, 2.5);
  for (const [i, k] of [[0, 'night'], [1, 'day']]) {
    const on = theme === k; if (on) box(ctx, x + i * w + 4, y + 4, w - 8, h - 8, 10, L.accent);
    const c = on ? (theme === 'night' ? '#1c1512' : '#fff') : L.sub; (k === 'night' ? moon : sun)(ctx, x + i * w + w / 2, y + h / 2, k === 'night' ? 14 : 15, c);
    btns.push({ x: x + i * w, y, w, h, fn: () => setTheme(k) });
  }
  const small = (n, draw, fn) => { const bx = x + w * 2 + 10 + n * 60; box(ctx, bx, y, 52, h, 14, L.panel, L.edge, 2.5); draw(bx + 26, y + h / 2); btns.push({ x: bx, y, w: 52, h, fn }); };
  small(0, (a, b) => speaker(ctx, a, b, 14, L.text, muted), () => setMuted(!muted));
  if (canFull) small(1, (a, b) => { // 네 모서리: 켜져 있으면 안쪽을 봅니다
    const on = !!document.fullscreenElement, d = on ? 5 : 12, l = on ? 8 : -8; ctx.strokeStyle = L.text; ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(a + sx * (d + l), b + sy * d); ctx.lineTo(a + sx * d, b + sy * d); ctx.lineTo(a + sx * d, b + sy * (d + l)); } ctx.stroke();
  }, toggleFull);
  if (pause) small(canFull ? 2 : 1, (a, b) => { ctx.fillStyle = L.text; ctx.fillRect(a - 10, b - 12, 7, 24); ctx.fillRect(a + 3, b - 12, 7, 24); }, () => { scene = 'pause'; });
}
function purse(xr, y) {
  const L = look(), s = save.gold.toLocaleString('ko-KR'); ctx.font = `800 26px ${FONT}`; const w = ctx.measureText(s).width + 66; box(ctx, xr - w, y, w, 52, 14, L.panel, L.edge, 2.5); coin(ctx, xr - w + 28, y + 26, 14); label(s, xr - 16, y + 27, 26, L.text, 'right');
  const a = ACCOUNT && ACCOUNT.info; if (a) cloud(ctx, xr - w - 30, y + 26, a.status === 'err' ? '#ff9f43' : a.status === 'sync' ? '#a9cbe0' : '#ffffff');
}
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function hud() {
  const L = look(), me = state.snakes[state.me], left = Math.max(0, tune.matchTime - state.t), rank = ranking(), mine = rank.indexOf(me);
  topLeft(net.solo);
  // 남은 시간
  const tx = tall() ? (canFull && net.solo ? 379 : 322) : W / 2, hot = left < 20; box(ctx, tx - 54, 16, 108, 52, 14, L.panel, hot ? '#ff6b5a' : L.edge, 2.5); label(mmss(Math.ceil(left)), tx, 43, 30, hot ? (theme === 'night' ? '#ff8c7a' : '#c22f1d') : L.text);
  // 순위: 5등까지와 나
  const rows = rank.slice(0, 5); if (mine > 4) rows.push(me); const F = tall() ? 25 : 19, rh = F * 1.62, w = F * 10.4, x = W - w - 16; box(ctx, x, 16, w, rows.length * rh + 14, 14, L.panel, L.edge, 2);
  rows.forEach((s, i) => { const y = 23 + rh * (i + 0.5), me2 = s === me, n = rank.indexOf(s) + 1; if (me2) box(ctx, x + 5, y - rh / 2 + 1, w - 10, rh - 2, 8, theme === 'night' ? '#2c5f55' : '#ffe2a0');
    label(n, x + F * 1.1, y, F, n <= PAID ? L.accent : L.sub); blob(ctx, x + F * 2.3, y, F * 0.42, L.line); blob(ctx, x + F * 2.3, y, F * 0.32, snakeOf(s.id).color); label(me2 ? '나' : s.name, x + F * 3.1, y, F, L.text, 'left', null, 700); label(s.out > 0 ? '-' : power(s), x + w - 14, y, F, L.text, 'right'); });
  // 작은 지도
  const mr = 58, mx = 16 + mr, my = 84 + mr; ctx.globalAlpha = 0.85; blob(ctx, mx, my, mr, theme === 'night' ? '#0a1f22' : '#e4f5cf'); ctx.globalAlpha = 1; ctx.strokeStyle = L.edge; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.stroke();
  const q = mr / state.R, p = { x: 0, y: 0 }; for (const s of state.snakes) if (!(s.out > 0)) { ctx.strokeStyle = s === me ? (theme === 'night' ? '#ffffff' : '#2a1a12') : snakeOf(s.id).color; ctx.lineWidth = s === me ? 4 : 2.5; ctx.lineCap = 'round'; ctx.beginPath(); for (let d = 0; d <= s.len; d += 90) { bodyAt(s, d, p); d ? ctx.lineTo(mx + p.x * q, my + p.y * q) : ctx.moveTo(mx + p.x * q, my + p.y * q); } ctx.stroke(); }
  // 오른쪽 아래: 가속과 능력
  const R1 = 62, R2 = 54, ax = W - R1 - 26, ay = H - R1 - 30, ex = ax - R1 - R2 - 14, ey = ay + 6, full = tune[me.skill + 'Wait'], k = clamp(1 - me.cd / full, 0, 1);
  blob(ctx, ax, ay, R1, me.boost ? L.accent : L.panel); ctx.strokeStyle = L.edge; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ax, ay, R1, 0, TAU); ctx.stroke();
  for (const i of [0, 1]) shape(ctx, [[ax - 22 + i * 22, ay - 24], [ax + i * 22, ay - 6], [ax - 22 + i * 22, ay + 12], [ax - 14 + i * 22, ay - 6]], canBoost(me) ? (me.boost && theme === 'night' ? '#1c1512' : me.boost ? '#fff' : L.text) : L.sub); label('가속·물기', ax, ay + 34, 18, me.boost ? (theme === 'night' ? '#1c1512' : '#fff') : L.text);
  btns.push({ x: ax - R1, y: ay - R1, w: R1 * 2, h: R1 * 2, hold: true });
  blob(ctx, ex, ey, R2, L.panel); ctx.strokeStyle = L.edge; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ex, ey, R2, 0, TAU); ctx.stroke(); ctx.strokeStyle = k >= 1 ? L.accent : L.sub; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(ex, ey, R2, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  ctx.globalAlpha = k >= 1 ? 1 : 0.4; skillIcon(ctx, me.skill, ex, ey - 8, k >= 1 ? 27 + Math.sin(T * 5) * 2 : 25); ctx.globalAlpha = 1; label(k >= 1 ? SKILLS[me.skill].name : Math.ceil(me.cd), ex, ey + 34, 17, L.text); btns.push({ x: ex - R2, y: ey - R2, w: R2 * 2, h: R2 * 2, fn: useSkill, quiet: true });
  if (stick) { ctx.globalAlpha = 0.5; ctx.strokeStyle = L.text; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(stick.x, stick.y, 70, 0, TAU); ctx.stroke(); blob(ctx, stick.x + stick.dx, stick.y + stick.dy, 28, L.text); ctx.globalAlpha = 1; }
  // 처음 몇 초의 짧은 안내
  if (hintT > 0 && !(me.out > 0)) { const s = hintT > 6 ? '먹이 → 파워 UP' : hintT > 3 ? '가속해서 몸 물기 → 절단' : '약점 표시 → 머리로 마무리'; ctx.globalAlpha = Math.min(1, hintT); label(s, W / 2, H * (tall() ? 0.27 : 0.24), 32, '#ffffff', 'center', '#1a1210'); ctx.globalAlpha = 1; }
  if (me.out > 0) { label('탈락', W / 2, H * 0.4, 64, '#ff8c7a', 'center', '#1a1210'); label(Math.ceil(me.out), W / 2, H * 0.4 + 76, 72, '#ffffff', 'center', '#1a1210'); }
}
function backdrop() { // 메뉴 뒤로 천천히 흐르는 바닥
  if (!state) newMatch({ seats: [{ s: 'me', c: mySeat() }], me: 0, seed: 1 }); drawGround(Math.sin(T * 0.05) * 300, Math.cos(T * 0.04) * 300, 0.9); ctx.restore();
}
function title() {
  const L = look(); backdrop(); const mid = W / 2, t = tall(); topLeft(false); purse(W - 16, 16);
  const ly = t ? H * 0.17 : 130; 
  const sy = t ? H * 0.38 : 288, big = pose(save.pick, mid + 270, sy, 600, 32, T * 1.6, 0, 0.62); drawSnake(ctx, big, { glow: snakeOf(save.pick).color });
  label('용뱀 대전', mid, ly, t ? 104 : 88, theme === 'night' ? '#ffe9a6' : '#fff6da', 'center', theme === 'night' ? '#0a2a26' : '#5b3b2e', 900);
  const s = snakeOf(save.pick), cy = t ? H * 0.52 : 408; ctx.font = `800 24px ${FONT}`; box(ctx, mid - 200, cy - 26, 400, 52, 14, L.panel, L.edge, 2); skillIcon(ctx, s.skill, mid - 170, cy, 16); label(s.name, mid - 142, cy + 1, 24, L.text, 'left'); label(`${SKILLS[s.skill].name} · ${SKILLS[s.skill].hint}`, mid + 184, cy + 1, 19, L.sub, 'right', null, 700);
  if (t) { const y = H * 0.6; button(mid - 230, y, 460, 96, '함께 하기', goLobby, { size: 38, fill: L.accent, text: theme === 'night' ? '#1c1512' : '#fff' }); button(mid - 230, y + 118, 226, 80, '혼자 하기', soloMatch, { size: 32 }); levels(mid + 6, y + 118, 112, 80, 26); button(mid - 230, y + 218, 460, 80, '상점', () => { scene = 'shop'; }, { size: 32 }); }
  else { const y = 464; button(mid - 410, y, 260, 84, '혼자 하기', soloMatch, { size: 30 }); levels(mid - 410, y + 92, 130, 38, 20); button(mid - 134, y, 268, 84, '함께 하기', goLobby, { size: 32, fill: L.accent, text: theme === 'night' ? '#1c1512' : '#fff' }); button(mid + 150, y, 260, 84, '상점', () => { scene = 'shop'; }, { size: 30 }); }
  const ky = t ? H - 100 : H - 112, keys = 'ontouchstart' in window ? ['끌기 방향', '버튼 가속·물기 / 능력'] : ['마우스 · 화살표 방향', '클릭 · 스페이스 가속·물기', '우클릭 · E 능력'];
  const pay = easy => [0, 1, 2].map(i => prize(i, easy)).join('·'), pays = `쉬움 ${pay(true)}    어려움·함께 ${pay(false)}`;
  if (t) { box(ctx, mid - 340, ky - 46, 680, 130, 14, L.panel); label(keys.join('   '), mid, ky - 14, keys.length > 2 ? 23 : 27, L.text, 'center', null, 700); coin(ctx, mid - 306, ky + 42, 14); label(pays, mid + 18, ky + 43, 23, L.accent, 'center', null, 700); }
  else { box(ctx, mid - 400, ky - 8, 800, 84, 14, L.panel); label(keys.join('    '), mid, ky + 18, 20, L.text, 'center', null, 700); coin(ctx, mid - 290, ky + 51, 11); label(pays, mid + 10, ky + 52, 20, L.accent, 'center', null, 700); }
}
let shopNote = 0;
function buy(cost, fn) { if (save.gold < cost) { sfx.no(); shopNote = 1; return; } save.gold -= cost; fn(); writeSave(); sfx.buy(); }
function shop() {
  const L = look(); backdrop(); topLeft(false); purse(W - 16, 16); label('상점', W / 2 + (tall() ? 10 : 0), 42, 34, theme === 'night' ? '#ffe9a6' : '#fff6da', 'center', L.line);
  const cols = tall() ? 2 : 4, gap = 12, cw = Math.min(330, (W - 32 - gap * (cols - 1)) / cols), ch = tall() ? Math.min(228, (H - 460) / 4) : 232, x0 = (W - cw * cols - gap * (cols - 1)) / 2, y0 = 84;
  SNAKES.forEach((s, i) => {
    const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap), own = save.own.includes(s.id), on = save.pick === s.id, cost = priceOf(s), can = save.gold >= cost;
    box(ctx, x, y, cw, ch, 16, L.panel, on ? L.accent : L.edge, on ? 5 : 2); ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 16); ctx.clip();
    drawSnake(ctx, pose(s.id, x + cw * 0.78, y + ch * 0.27, cw * 0.62, ART[s.id].dragon ? 16 : 17, T * 1.4 + i, 0, 0.32), { glow: theme === 'night' ? s.color : null }); ctx.restore();
    const ny = y + ch * 0.56; label(s.name, x + 14, ny, 24, L.text, 'left'); skillIcon(ctx, s.skill, x + cw - 112, ny, 13); label(SKILLS[s.skill].name, x + cw - 14, ny, 18, L.text, 'right', null, 700);
    const by = y + ch - 54, act = () => { if (on) return; if (own) { save.pick = s.id; writeSave(); } else buy(cost, () => { save.own.push(s.id); save.pick = s.id; }); };
    if (on) { label('사용 중', x + cw / 2, by + 22, 22, L.accent); btns.push({ x, y, w: cw, h: ch, fn: act, quiet: true }); }
    else { ctx.globalAlpha = own || can ? 1 : 0.6; button(x + 12, by, cw - 24, 42, own ? '선택' : cost.toLocaleString('ko-KR'), act, { size: 22, dx: own ? 0 : 14, quiet: !own }); if (!own) coin(ctx, x + cw / 2 - 30, by + 21, 11); ctx.globalAlpha = 1; }
  });
  const rows = Math.ceil(SNAKES.length / cols), uy = y0 + rows * (ch + gap) + 4, uw = tall() ? W - 32 : (W - 32 - gap - 190) / 2;
  [['spd', '속도', tune.speedUp], ['siz', '시작 크기', tune.sizeUp]].forEach(([k, n, step], i) => {
    const x = 16 + (tall() ? 0 : i * (uw + gap)), y = uy + (tall() ? i * 104 : 0), lv = save[k], cost = lv < 5 ? tune['up' + (lv + 1)] : 0;
    box(ctx, x, y, uw, 92, 16, L.panel, L.edge, 2); label(n, x + 18, y + 30, 24, L.text, 'left'); label(`+${Math.round(lv * step * 100)}%`, x + 18, y + 64, 22, L.accent, 'left');
    const px = x + (tall() ? 190 : 134), pw = tall() ? 50 : Math.min(40, (uw - 330) / 5); for (let j = 0; j < 5; j++) box(ctx, px + j * (pw + 6), y + 34, pw, 24, 7, j < lv ? L.accent : theme === 'night' ? '#17393a' : '#ead9b8', L.edge, 1.5);
    if (lv < 5) { ctx.globalAlpha = save.gold >= cost ? 1 : 0.6; button(x + uw - 144, y + 20, 128, 52, String(cost), () => buy(cost, () => { save[k]++; }), { size: 24, dx: 14, quiet: true }); coin(ctx, x + uw - 116, y + 46, 12); ctx.globalAlpha = 1; } else label('최대', x + uw - 80, y + 46, 24, L.accent);
  });
  if (tall()) button(W / 2 - 150, Math.min(H - 92, uy + 222), 300, 74, '확인', goTitle, { size: 30 }); else button(W - 16 - 178, uy + 8, 178, 76, '확인', goTitle, { size: 28 });
  if (shopNote > 0) label('골드 부족', W / 2, H * 0.5, 54, '#ff8c7a', 'center', '#1a1210');
}
function lobbyScreen() {
  const L = look(), v = lobby, mid = W / 2; backdrop(); topLeft(false); label('대기실', mid, tall() ? 120 : 46, 42, theme === 'night' ? '#ffe9a6' : '#fff6da', 'center', L.line); if (!v) return;
  const cols = tall() ? 2 : 5, gap = 12, cw = Math.min(330, (W - 32 - gap * (cols - 1)) / cols), ch = tall() ? Math.min(130, (H - 420) / 5 - gap) : 150, x0 = (W - cw * cols - gap * (cols - 1)) / 2, y0 = tall() ? 176 : 92;
  for (let i = 0; i < tune.seats; i++) {
    const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap), q = v.seats[i], me = q && q.s === v.me; box(ctx, x, y, cw, ch, 16, L.panel, me ? L.accent : L.edge, me ? 4 : 2);
    if (q) { const p = readSeat(q.c); drawSnake(ctx, pose(p.id, x + cw * 0.78, y + ch * 0.38, cw * 0.6, 14, T * 1.5 + i, 0, 0.32), {}); label(me ? '나' : snakeOf(p.id).name, x + cw / 2, y + ch - 24, 22, me ? L.accent : L.text); } else label(i < tune.fill ? 'AI' : '빈자리', x + cw / 2, y + ch / 2, i < tune.fill ? 30 : 22, L.sub);
  }
  const y = y0 + Math.ceil(tune.seats / cols) * (ch + gap) + 14, left = v.startAt ? Math.max(0, (v.startAt - NET.now()) / 1000) : 0;
  if (v.startAt) label(Math.ceil(left), mid, y + 56, 96, '#ffffff', 'center', '#1a1210');
  else { label(v.online ? `접속 ${v.seats.length} / ${tune.seats}` : v.why === 'login' ? '로그인 → 온라인' : v.why === 'offline' ? '연결 안 됨 · AI 대결' : '연결 중', mid, y + 14, 26, '#ffffff', 'center', '#1a1210'); button(mid - 170, y + 46, 340, 88, '시작', () => NET.start(), { size: 38, fill: L.accent, text: theme === 'night' ? '#1c1512' : '#fff' }); }
  button(tall() ? 24 : 24, H - 88, 150, 64, '나가기', goTitle, { size: 26 });
  loginSpot = !v.startAt && v.why === 'login' ? { x: mid, y: Math.min(H - 60, y + 180) } : null;
}
function resultsScreen() {
  const L = look(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H); const w = Math.min(W - 32, 620), rh = tall() ? 62 : 44, x = (W - w) / 2, top = tall() ? H * 0.12 : 22, my = results.findIndex(r => r.i === state.me);
  box(ctx, x, top, w, 112 + rh * results.length, 20, L.panel, L.edge, 3); label(`${my + 1}등`, x + 30, top + 48, 54, L.accent, 'left', null, 900); coin(ctx, x + w - 170, top + 48, 20); label(state.easy ? '쉬움' : '어려움', x + 150, top + 52, 24, L.sub, 'left', null, 700); label(`+${prize(my)}`, x + w - 30, top + 50, 46, L.text, 'right', null, 900);
  results.forEach((r, i) => { const s = state.snakes[r.i], y = top + 100 + i * rh + rh / 2, me = r.i === state.me; if (me) box(ctx, x + 10, y - rh / 2 + 2, w - 20, rh - 4, 10, theme === 'night' ? '#2c5f55' : '#ffe2a0'); label(i + 1, x + 40, y, 24, i < PAID ? L.accent : L.sub); blob(ctx, x + 80, y, 12, L.line); blob(ctx, x + 80, y, 9, snakeOf(s.id).color);
    label(me ? '나' : s.name, x + 104, y, 23, L.text, 'left', null, 700); label(snakeOf(s.id).name, x + 210, y, 19, L.sub, 'left', null, 700); label(r.out ? '-' : r.len, x + w - 180, y, 24, L.text, 'right'); if (i < PAID) { coin(ctx, x + w - 112, y, 11); label(prize(i), x + w - 30, y, 23, L.text, 'right'); } });
  const by = top + 112 + rh * results.length + 18, again = net.solo && !lobby ? soloMatch : goLobby; if (T > 0.6) { button(x, by, w / 2 - 8, 74, '다시', again, { size: 30, fill: L.accent, text: theme === 'night' ? '#1c1512' : '#fff' }); button(x + w / 2 + 8, by, w / 2 - 8, 74, '처음으로', goTitle, { size: 28 }); }
}
function figures() {
  const L = look(); ctx.fillStyle = theme === 'night' ? '#10292a' : '#bfe39a'; ctx.fillRect(0, 0, W, H);
  SNAKES.forEach((s, i) => { const x = W * (0.25 * (i % 4) + 0.125), y = H * (i < 4 ? 0.24 : 0.7); drawSnake(ctx, pose(s.id, x + 90, y, 250, 22, 1 + i, 0, 0.4), {}); skillIcon(ctx, s.skill, x - 74, y + 124, 18); label(`${s.name} · ${SKILLS[s.skill].name}`, x - 44, y + 124, 22, L.text, 'left'); });
}

// ---- 장면 ------------------------------------------------------------------------------------------------------------------------
function playStep(dt) {
  const me = state.snakes[state.me]; if (me && !(me.out > 0)) control(me); hintT = Math.max(0, hintT - dt); const was = tune.matchTime - state.t;
  if (judge) judgeStep(dt, follow);
  else {
    state.t += dt;
    for (const s of state.snakes) { if (s === me) { if (!(s.out > 0)) steer(s, dt); } else glideTo(s, dt); }
    if (!(me.out > 0)) for (let k = 0; k < state.gen.length; k++) { foodAt(k, fp); if (Math.hypot(fp.x - me.x, fp.y - me.y) < me.r + tune.reach * 0.6) state.gone[k] = state.t + 0.5; } // 방장의 답을 기다리는 동안 먼저 숨김
    timers(dt);
  }
  netStep(dt); if (scene !== 'play') return;
  const now = tune.matchTime - state.t; if (now < 10 && now > 0 && Math.ceil(now) !== Math.ceil(was)) sfx.tick();
  if (!(me.out > 0)) { const k = 1 - Math.exp(-9 * dt); cam.x += (me.x + Math.cos(me.a) * 60 - cam.x) * k; cam.y += (me.y + Math.sin(me.a) * 60 - cam.y) * k; }
  cam.z = mix(cam.z, clamp((tall() ? 0.98 : 0.92) - (me.r - 20) * 0.014, 0.62, 1), 0.03); state.score = power(me); stepFx(dt); eatT = Math.max(0, eatT - dt);
}
const scenes = {
  title: { update() { if (pressed('Enter') || pressed('Space')) soloMatch(); }, draw: title },
  shop: { update(dt) { shopNote = Math.max(0, shopNote - dt); if (pressed('Escape')) goTitle(); }, draw: shop },
  lobby: { update() { if (pressed('Escape')) goTitle(); else if (pressed('Enter')) NET.start(); }, draw: lobbyScreen },
  play: { update(dt) { if ((pressed('KeyP') || pressed('Escape')) && net.solo) { scene = 'pause'; return; } playStep(dt); }, draw() { drawWorld(T); hud(); } },
  pause: {
    update() { if (pressed('KeyP') || pressed('Escape')) scene = 'play'; },
    draw() { drawWorld(T); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H); topLeft(false); label('일시정지', W / 2, H * 0.32, 60, '#fff'); button(W / 2 - 170, H * 0.32 + 70, 340, 84, '계속', () => { scene = 'play'; }, { size: 32 }); button(W / 2 - 170, H * 0.32 + 172, 340, 74, '처음으로', goTitle, { size: 28 }); },
  },
  results: { update(dt) { stepFx(dt); if (net.endT > 0) { net.endT -= dt; if (Math.floor(net.endT * 4) !== Math.floor((net.endT + dt) * 4) && net.role === 'host' && !net.solo) NET.send('snap', packSnap()); } if (T > 0.6 && (pressed('Enter') || pressed('KeyR'))) (net.solo && !lobby ? soloMatch : goLobby)(); else if (pressed('Escape')) goTitle(); }, draw() { drawWorld(T); resultsScreen(); } },
  figures: { update() {}, draw: figures },
};

// ---- 구글 로그인 버튼 (대기실에서 로그인이 필요할 때만) ------------------------------------------------------------------------------------
let loginSpot = null, loginDrawn = false; const loginEl = document.getElementById('login');
function placeLogin() {
  const on = scene === 'lobby' && loginSpot && ACCOUNT && ACCOUNT.login === 'out'; loginEl.hidden = !on; if (!on) return;
  if (!loginDrawn) { loginDrawn = true; ACCOUNT.loginButton(loginEl); }
  const r = canvas.getBoundingClientRect(); loginEl.style.left = r.left + loginSpot.x / W * r.width + 'px'; loginEl.style.top = r.top + loginSpot.y / H * r.height + 'px';
}

// ---- 반복: 정해진 걸음 ----------------------------------------------------------------------------------------------------------------------
function step() { if (pressed('KeyM')) setMuted(!muted); T += STEP; scenes[scene].update(STEP); hit.clear(); }
let last = clock.now(), acc = 0;
function drawFrame() { btns = []; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); scenes[scene].draw(); placeLogin(); }
function tick() { const now = clock.now(); acc += Math.min(now - last, 0.25); last = now; while (acc >= STEP) { step(); acc -= STEP; } drawFrame(); }
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

/** 시험이 읽고 움직이는 곳 (?manual=1 이면 반복을 멈춥니다). */
window.game = {
  get scene() { return scene; }, get state() { return state; }, get events() { return events; }, get save() { return save; }, get net() { return net; }, get picLeft() { return picLeft; },
  press(c) { hit.add(c); }, hold(c, on) { on ? down.add(c) : down.delete(c); },
  step(n = 1, draw = true) { for (let i = 0; i < n; i++) step(); if (draw) drawFrame(); },
};
newMatch({ seats: makeInfo([{ s: 'me', c: mySeat() }], 'me').seats, me: 0, seed: Number(params.get('seed')) || CONFIG.seed });
scene = scenes[params.get('scene')] ? params.get('scene') : 'title';
if (params.get('theme') && THEMES[params.get('theme')]) theme = params.get('theme');
if (scene === 'play') soloMatch();
startAccount();
if (params.get('manual') === '1') { drawFrame(); const w = setInterval(() => { if (!picLeft) { clearInterval(w); drawFrame(); } }, 50); } else { requestAnimationFrame(frame); setInterval(timer, 50); }
