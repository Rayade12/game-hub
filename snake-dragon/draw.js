// PROTOTYPE - NOT FOR PRODUCTION
// 용뱀 대전: 그리기. 뱀 그림은 유저의 시트에서 자른 조각(assets/)이고, 바닥·먹이·아이콘은 여기서 그립니다.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const FONT = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
const CHEAP = params.get('render') === 'cheap';
let W = 1280, H = 720, DPR = 1; // 논리 크기: 짧은 쪽이 720
/** 창을 꽉 채웁니다. 세로 폰은 폭이 720, 가로 화면은 높이가 720 입니다. */
function fit() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  if (w < h) { W = 720; H = Math.round(clamp(720 * h / w, 1000, 1700)); } else { H = 720; W = Math.round(clamp(720 * w / h, 1000, 1700)); }
  const k = Math.min(w / W, h / H); DPR = Math.min(2, devicePixelRatio || 1) * k;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  canvas.style.width = Math.round(W * k) + 'px'; canvas.style.height = Math.round(H * k) + 'px';
  canvas.style.marginTop = Math.max(0, Math.floor((h - H * k) / 2)) + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', fit); fit();
const tall = () => H > W;

// ---- 두 가지 분위기 ------------------------------------------------------------------------------
const THEMES = {
  night: { name: '밤 정원', out: '#071315', line: '#06100f', panel: 'rgba(9,24,28,.86)', edge: '#2f6a63', text: '#f2fbf4', sub: '#a5cfc4', accent: '#ffd257', button: '#1d5a53', buttonText: '#f4fff8', shadow: 'rgba(0,0,0,.42)', food: ['#ffd84d', '#5ff0d0', '#ff86b4', '#93c4ff', '#ffa45c'] },
  day: { name: '밝은 만화풍', out: '#7fb765', line: '#5b3b2e', panel: 'rgba(255,250,235,.93)', edge: '#c79a68', text: '#4a2e22', sub: '#7d5b45', accent: '#c65312', button: '#ffcf70', buttonText: '#4a2e22', shadow: 'rgba(70,60,30,.26)', food: ['#ff6b6b', '#ffb52e', '#a874e0', '#ff8fb8', '#5fb7ea'] },
};
let theme = 'night';
const look = () => THEMES[theme];

function blob(g, x, y, r, c, sy = 1, rot = 0) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * sy, rot, 0, TAU); g.fill(); }
function shape(g, pts, fill, line, w = 3) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }
function box(g, x, y, w, h, r, fill, line, lw = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } }
function label(s, x, y, size, fill, align = 'center', edge = null, weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (edge) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size * 0.2); ctx.strokeStyle = edge; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

// ---- 바닥 --------------------------------------------------------------------------------------------
const TILE = 768, groundPic = {}, groundImg = {};
for (const k of ['night', 'day']) if (CONFIG.ground[k]) { const im = new Image(); im.onload = () => { groundPic[k] = null; }; im.src = CONFIG.ground[k]; groundImg[k] = im; }
/** 이어 붙여도 이음매가 없는 바닥 한 장. 유저의 바닥 그림이 있으면 그것을 씁니다. */
function groundTile(k) {
  if (groundPic[k]) return groundPic[k];
  const cv = document.createElement('canvas'); cv.width = cv.height = TILE; const g = cv.getContext('2d'), im = groundImg[k];
  if (im && im.complete && im.width) { g.drawImage(im, 0, 0, TILE, TILE); return (groundPic[k] = cv); }
  const night = k === 'night', around = (x, y, r, f) => { for (const i of [-TILE, 0, TILE]) for (const j of [-TILE, 0, TILE]) if (x + i > -r && x + i < TILE + r && y + j > -r && y + j < TILE + r) { g.save(); g.translate(x + i, y + j); f(); g.restore(); } };
  g.fillStyle = night ? '#10292a' : '#bfe39a'; g.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < 34; i++) { const x = hash(i, 1) * TILE, y = hash(i, 2) * TILE, r = 50 + hash(i, 3) * 80; around(x, y, 140, () => blob(g, 0, 0, r, (night ? ['#133032', '#0e2526', '#15352f'] : ['#b5dc8e', '#c9eaa8', '#afd887'])[i % 3], 0.7, hash(i, 4) * 3)); }
  for (let i = 0; i < 9; i++) { // 드러난 흙
    const x = hash(i, 11) * TILE, y = hash(i, 12) * TILE, r = 26 + hash(i, 13) * 30;
    around(x, y, 90, () => { blob(g, 0, 0, r, night ? '#1f2c26' : '#dcc692', 0.62, i); blob(g, 2, -2, r * 0.75, night ? '#26352c' : '#e8d6a8', 0.6, i); for (let p = 0; p < 5; p++) blob(g, Math.cos(p * 2.1) * r * 0.6, Math.sin(p * 2.1) * r * 0.35, 3 + p % 3, night ? '#3b4a42' : '#c7ae78', 0.8); });
  }
  const blades = night ? ['#17403a', '#1b4a3f', '#153833', '#205446'] : ['#93c96c', '#a3d47c', '#86bd60', '#d3efb0'];
  for (let i = 0; i < 330; i++) { // 위에서 본 풀 포기: 가운데에서 사방으로 퍼진 잎
    const x = hash(i, 21) * TILE, y = hash(i, 22) * TILE, r = 8 + hash(i, 23) * 13, n = 3 + (i % 3), a0 = hash(i, 24) * TAU;
    around(x, y, 30, () => { g.strokeStyle = blades[i % 4]; g.lineCap = 'round'; for (let q = 0; q < n; q++) { const a = a0 + (q - n / 2) * 0.42; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r); g.stroke(); } });
  }
  for (let i = 0; i < 30; i++) { // 납작한 꽃과 잎
    const x = hash(i, 31) * TILE, y = hash(i, 32) * TILE, s = 4 + hash(i, 33) * 3, c = (night ? ['#24464f', '#2f3f58', '#1f4c46'] : ['#ffffff', '#ffd3e2', '#fff0a8'])[i % 3];
    around(x, y, 24, () => { for (let q = 0; q < 5; q++) blob(g, Math.cos(q * 1.257 + i) * s * 1.25, Math.sin(q * 1.257 + i) * s * 1.25, s, c); blob(g, 0, 0, s * 0.7, night ? '#4d7a70' : '#ffc23d'); });
  }
  return (groundPic[k] = cv);
}
function drawGround(cx, cy, z) {
  const L = look(), T = tune.groundSize, tile = groundTile(theme);
  ctx.fillStyle = L.out; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
  const hw = W / 2 / z, hh = H / 2 / z, R = state.R;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
  for (let y = Math.floor((cy - hh) / T); y * T < cy + hh; y++) for (let x = Math.floor((cx - hw) / T); x * T < cx + hw; x++) ctx.drawImage(tile, x * T, y * T, T + 1, T + 1);
  ctx.restore();
  if (Math.hypot(cx, cy) + Math.hypot(hw, hh) > R - 40) { // 마당 끝의 울타리 덤불
    const n = Math.round(R * TAU / 62), cs = theme === 'night' ? ['#0b2220', '#17443a', '#21604c'] : ['#5b3b2e', '#6cae52', '#8ccc6c'];
    ctx.strokeStyle = cs[0]; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, R + 4, 0, TAU); ctx.stroke();
    for (const [r, c, o] of [[44, cs[0], 0], [38, cs[1], 0], [24, cs[2], -7]]) for (let i = 0; i < n; i++) {
      const a = i / n * TAU, x = Math.cos(a) * (R + 30), y = Math.sin(a) * (R + 30);
      if (Math.abs(x - cx) < hw + 60 && Math.abs(y - cy) < hh + 60) blob(ctx, x + o, y + o, r * (0.9 + 0.2 * hash(i, 5)), c);
    }
  }
}

// ---- 뱀: 머리, 반복되는 몸통, 꼬리 -----------------------------------------------------------------------
// w: 몸통 그림에서 굵기로 치는 폭, crop: 머리 그림에서 쓰는 높이, pivot: 코끝에서 판정 자리까지
const ART = {
  grass: { w: 78, crop: 172, pivot: 88 }, cobra: { w: 78, crop: 238, pivot: 88 }, rattle: { w: 78, crop: 172, pivot: 88 }, python: { w: 78, crop: 172, pivot: 88 },
  bone: { w: 100, crop: 190, pivot: 92, head: 1.05 }, ice: { w: 106, crop: 280, pivot: 128, dragon: true }, fire: { w: 106, crop: 284, pivot: 128, dragon: true }, gold: { w: 106, crop: 298, pivot: 138, dragon: true },
};
const PIC = {};
let picLeft = 0;
for (const s of SNAKES) for (const part of ['head', 'body', 'tail']) {
  const im = new Image(), key = `${s.id}-${part}`; picLeft++;
  im.onload = () => {
    if (part === 'body') { // 세 번 이어 둔 몸통: 조각이 이음매를 넘어가도 비지 않습니다
      const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height * 3; const g = cv.getContext('2d');
      for (let i = 0; i < 3; i++) g.drawImage(im, 0, i * im.height); cv.unit = im.height; PIC[key] = cv;
    } else PIC[key] = im;
    picLeft--;
  };
  im.src = `assets/${key}.png`;
}
const qa = { x: 0, y: 0 }, qb = { x: 0, y: 0 };
/**
 * 뱀 한 마리를 그립니다 (이미 월드 좌표로 옮겨진 g 에).
 * @param {{ glow?: string, alpha?: number, seen?: (x: number, y: number, r: number) => boolean }} o
 */
function drawSnake(g, s, o = {}) {
  const A = ART[s.id], head = PIC[s.id + '-head'], body = PIC[s.id + '-body'], tail = PIC[s.id + '-tail']; if (!head || !body || !tail) return;
  const r = s.r, k = 2 * r / A.w, hk = k * (A.head || 1.1), seen = o.seen || (() => true), len = Math.max(s.show || s.len, r * 4);
  const tl = Math.min(tail.height * k, len * 0.55), d0 = A.dragon ? 0 : (A.crop - A.pivot) * hk - r * 0.5, d1 = len - tl, step = Math.max(4, r * 0.34);
  g.save(); g.globalAlpha = o.alpha ?? 1; g.lineCap = g.lineJoin = 'round';
  // 바닥 그림자와, 어디서나 또렷하게 보이게 하는 테두리 빛
  const trace = (dx, dy, wide) => { // 몸을 따라가다 꼬리에서 가늘어지는 띠
    const L = [], R = []; let px = null, py = null;
    for (let d = 0; d <= len; d += r * 0.6) {
      bodyAt(s, d, qa); const x = qa.x, y = qa.y; if (!seen(x, y, r * 4)) { if (L.length > 1) band(L, R); L.length = R.length = 0; px = null; continue; }
      if (px !== null) { const m = Math.hypot(px - x, py - y) || 1, nx = -(py - y) / m, ny = (px - x) / m, w = (d < d1 ? r : r * Math.max(0.12, 1 - (d - d1) / tl)) + wide; L.push([x + dx + nx * w, y + dy + ny * w]); R.push([x + dx - nx * w, y + dy - ny * w]); }
      px = x; py = y;
    }
    if (L.length > 1) band(L, R);
  };
  const band = (L, R) => { g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath(); g.fill('nonzero'); };
  g.fillStyle = look().shadow; trace(r * 0.25, r * 0.5, 0);
  if (o.glow) { g.globalAlpha = (o.alpha ?? 1) * 0.5; g.fillStyle = o.glow; trace(0, 0, 4); g.globalAlpha = o.alpha ?? 1; }
  const slice = (im, v, sv, d, dd) => { // 머리 쪽이 위인 그림의 가로줄 하나를 길 위에
    bodyAt(s, d, qa); if (!seen(qa.x, qa.y, r * 3)) return;
    bodyAt(s, Math.max(0, d - r * 0.7), qb); let ax = qb.x, ay = qb.y; bodyAt(s, d + r * 0.7, qb);
    const a = Math.atan2(ay - qb.y, ax - qb.x), w = im.width * k;
    g.save(); g.translate(qa.x, qa.y); g.rotate(a + Math.PI / 2); g.drawImage(im, 0, v, im.width, Math.min(sv, im.height - v), -w / 2, 0, w, dd); g.restore();
  };
  for (let n = Math.ceil(tl / step) - 1; n >= 0; n--) { const d = n * step, v = d / tl * tail.height; if (v < tail.height - 1) slice(tail, v, step / tl * tail.height * 1.6, d1 + d, step * 1.6); }
  const unit = body.unit * k, per = Math.max(1, Math.round(unit / step)), ds = unit / per; // 꼬리에서 거꾸로 세어 무늬가 꼬리에 붙어 자랍니다
  for (let n = 1; d1 - n * ds > d0 - ds; n++) { const d = Math.max(0, d1 - n * ds), m = (per - (n % per)) % per; slice(body, m / per * body.unit, body.unit / per * 1.7, d, ds * 1.7); }
  if (seen(s.x, s.y, r * 7)) { // 머리: 목이 도는 쪽으로 살짝 따라갑니다
    bodyAt(s, (A.crop - A.pivot) * hk * 0.8, qb); const a = Math.atan2(s.y - qb.y, s.x - qb.x), w = head.width * hk, h = Math.min(A.crop, head.height);
    g.translate(s.x, s.y); g.rotate(a + Math.PI / 2); g.drawImage(head, 0, 0, head.width, h, -w / 2, -A.pivot * hk, w, h * hk);
  }
  g.restore();
}
/** 가게와 첫 화면의 뱀: S 자로 꿈틀거리는 가짜 몸. */
function pose(id, x, y, len, r, t, a = 0, bend = 0.75) {
  const s = { id, x, y, len, show: len, r, px: [], py: [] }, pts = []; let px = x, py = y;
  for (let d = 0; d < len + 30; d += SP) { const w = a + bend * Math.sin(d / r * 0.3 + t); px -= Math.cos(w) * SP; py -= Math.sin(w) * SP; pts.push([px, py]); }
  for (const p of pts.reverse()) { s.px.push(p[0]); s.py.push(p[1]); }
  return s;
}

// ---- 먹이 -----------------------------------------------------------------------------------------------
const foodPic = {};
/** 밤: 빛나는 꽃봉오리, 낮: 과일. 색마다 한 번만 그려 둡니다. */
function foodSprite(k, i) {
  const key = k + i; if (foodPic[key]) return foodPic[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'), c = THEMES[k].food[i], ink = THEMES[k].line; g.translate(48, 48); g.lineJoin = g.lineCap = 'round';
  if (k === 'night') {
    for (const [r, a] of [[44, 0.1], [33, 0.16], [24, 0.26]]) { g.globalAlpha = a; blob(g, 0, 0, r, c); } g.globalAlpha = 1;
    for (let q = 0; q < 5; q++) { g.save(); g.rotate(q * TAU / 5 + i); g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(9, -8, 0, -19); g.quadraticCurveTo(-9, -8, 0, 2); g.fillStyle = c; g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.stroke(); g.restore(); }
    blob(g, 0, 0, 6.5, '#ffffff');
  } else {
    g.strokeStyle = ink; g.lineWidth = 4;
    if (i % 2) { for (const [x, y] of [[-8, 5], [8, 5], [0, -7]]) { g.beginPath(); g.arc(x, y, 9.5, 0, TAU); g.fillStyle = c; g.fill(); g.stroke(); } for (const [x, y] of [[-10, 2], [6, 2], [-2, -10]]) blob(g, x, y, 2.6, '#fff'); }
    else { g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(17, -20, 22, 6, 6, 17); g.quadraticCurveTo(0, 14, -6, 17); g.bezierCurveTo(-22, 6, -17, -20, 0, -10); g.fillStyle = c; g.fill(); g.stroke(); blob(g, -8, -4, 4, '#fff', 1.4, 0.5); }
    g.beginPath(); g.moveTo(1, -14); g.quadraticCurveTo(6, -27, 17, -22); g.quadraticCurveTo(14, -12, 1, -14); g.fillStyle = '#69b34c'; g.fill(); g.lineWidth = 3; g.stroke();
  }
  return (foodPic[key] = cv);
}
/** 터져 나온 살점 대신, 그 뱀 색으로 빛나는 구슬 비늘. */
function dropSprite(k, id) {
  const key = 'd' + k + id; if (foodPic[key]) return foodPic[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'), c = snakeOf(id).color; g.translate(48, 48); g.lineJoin = 'round';
  if (k === 'night') { for (const [r, a] of [[46, 0.12], [35, 0.2]]) { g.globalAlpha = a; blob(g, 0, 0, r, c); } g.globalAlpha = 1; }
  g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(23, -12, 17, 9); g.quadraticCurveTo(11, 22, 0, 26); g.quadraticCurveTo(-11, 22, -17, 9); g.quadraticCurveTo(-23, -12, 0, -24); g.fillStyle = c; g.fill(); g.strokeStyle = THEMES[k].line; g.lineWidth = 4; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -6); g.quadraticCurveTo(-10, 4, -5, 12); g.stroke();
  return (foodPic[key] = cv);
}

// ---- 능력 표시 -------------------------------------------------------------------------------------------
/** 능력 그림. s = 반지름. */
function skillIcon(g, k, x, y, s) {
  const ink = '#1c1512'; g.save(); g.translate(x, y); g.scale(s / 20, s / 20); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = 3;
  const stroke2 = (c, f) => { g.strokeStyle = ink; g.lineWidth = 9; f(); g.stroke(); g.strokeStyle = c; g.lineWidth = 4.5; f(); g.stroke(); };
  if (k === 'molt') for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(-17 + i * 12, -13 + (i % 2) * 5, 10, 22, 5); g.fillStyle = '#d6efb0'; g.fill(); g.stroke(); }
  if (k === 'dash') { shape(g, [[18, 0], [0, -14], [2, -5], [-8, -5], [-8, 5], [2, 5], [0, 14]], '#ff8a5c', ink); for (const y of [-7, 0, 7]) stroke2('#fff', () => { g.beginPath(); g.moveTo(-18, y); g.lineTo(-13, y); }); }
  if (k === 'rattle') for (const r of [6, 12, 18]) stroke2(r === 6 ? '#ffd257' : '#ffb25c', () => { g.beginPath(); g.arc(0, 0, r, -0.9, 0.9); g.moveTo(Math.cos(Math.PI - 0.9) * r, Math.sin(Math.PI - 0.9) * r); g.arc(0, 0, r, Math.PI - 0.9, Math.PI + 0.9); });
  if (k === 'gulp') { stroke2('#7be0cf', () => { g.beginPath(); for (let a = 0; a < 11; a += 0.4) { const r = 2 + a * 1.55; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }); }
  if (k === 'ghost') { g.beginPath(); g.arc(0, -4, 13, Math.PI, 0); g.lineTo(13, 15); g.lineTo(6.5, 9); g.lineTo(0, 15); g.lineTo(-6.5, 9); g.lineTo(-13, 15); g.closePath(); g.fillStyle = '#eefaf6'; g.fill(); g.stroke(); blob(g, -5, -4, 3, ink); blob(g, 5, -4, 3, ink); }
  if (k === 'frost') stroke2('#a9e6ff', () => { g.beginPath(); for (let i = 0; i < 6; i++) { const c = Math.cos(i * TAU / 6), n = Math.sin(i * TAU / 6); g.moveTo(0, 0); g.lineTo(c * 18, n * 18); g.moveTo(c * 10 - n * 6 + c * 4, n * 10 + c * 6 + n * 4); g.lineTo(c * 10, n * 10); g.lineTo(c * 10 + n * 6 + c * 4, n * 10 - c * 6 + n * 4); } });
  if (k === 'fire') { g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-20, 16, -15, -4, -5, -8); g.bezierCurveTo(-6, -2, -1, -2, 0, -19); g.bezierCurveTo(14, -10, 20, 14, 0, 18); g.fillStyle = '#ff6a3a'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(-9, 13, -6, 2, 1, -3); g.bezierCurveTo(9, 4, 8, 14, 0, 15); g.fillStyle = '#ffd257'; g.fill(); }
  if (k === 'shield') { g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(10, -12, 16, -12); g.quadraticCurveTo(17, 10, 0, 19); g.quadraticCurveTo(-17, 10, -16, -12); g.quadraticCurveTo(-10, -12, 0, -18); g.fillStyle = '#ffd257'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 0); g.lineTo(0, 9); g.lineTo(-6, 0); g.closePath(); g.fillStyle = '#fff3c4'; g.fill(); }
  g.restore();
}
function coin(g, x, y, s) { blob(g, x, y, s, '#8a5a12'); blob(g, x, y, s * 0.86, '#ffcf45'); g.save(); g.translate(x, y); g.rotate(-0.3); g.strokeStyle = '#b97d17'; g.lineWidth = s * 0.17; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.35, -s * 0.32); g.quadraticCurveTo(-s * 0.45, -s * 0.5, -s * 0.05, 0); g.quadraticCurveTo(s * 0.45, s * 0.4, -s * 0.35, s * 0.34); g.stroke(); g.restore(); }
function cloud(g, x, y, c) { for (const [i, j, r] of [[-12, 3, 9], [0, -4, 12], [12, 3, 9]]) blob(g, x + i, y + j, r, c); g.fillStyle = c; g.fillRect(x - 12, y + 3, 24, 9); }
function moon(g, x, y, s, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, s, 0.9, 5.1); g.quadraticCurveTo(x - s * 0.55, y - s * 0.1, x + Math.cos(0.9) * s, y + Math.sin(0.9) * s); g.fill(); }
function sun(g, x, y, s, c) { blob(g, x, y, s * 0.6, c); g.strokeStyle = c; g.lineWidth = s * 0.2; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.85); g.lineTo(x + Math.cos(a) * s * 1.12, y + Math.sin(a) * s * 1.12); g.stroke(); } }
function speaker(g, x, y, s, c, off) { shape(g, [[x - s, y - s * 0.35], [x - s * 0.5, y - s * 0.35], [x, y - s * 0.8], [x, y + s * 0.8], [x - s * 0.5, y + s * 0.35], [x - s, y + s * 0.35]], c); g.strokeStyle = c; g.lineWidth = s * 0.2; g.lineCap = 'round'; g.beginPath(); if (off) { g.moveTo(x + s * 0.35, y - s * 0.35); g.lineTo(x + s, y + s * 0.35); g.moveTo(x + s, y - s * 0.35); g.lineTo(x + s * 0.35, y + s * 0.35); } else { g.arc(x, y, s * 0.55, -0.8, 0.8); g.moveTo(x + Math.cos(-0.8) * s, y + Math.sin(-0.8) * s); g.arc(x, y, s, -0.8, 0.8); } g.stroke(); }

// ---- 판 ----------------------------------------------------------------------------------------------------
const cam = { x: 0, y: 0, z: 0.9, shake: 0 };
let fx = [];
/** 마당과 그 위의 모든 것. */
function drawWorld(t) {
  const me = state.snakes[state.me], L = look();
  const sx = cam.shake ? Math.sin(t * 91) * cam.shake : 0, sy = cam.shake ? Math.cos(t * 77) * cam.shake : 0, cx = cam.x + sx, cy = cam.y + sy;
  drawGround(cx, cy, cam.z); // 월드 좌표가 켜진 채로 돌아옵니다
  const hw = W / 2 / cam.z, hh = H / 2 / cam.z, seen = (x, y, r) => Math.abs(x - cx) < hw + r && Math.abs(y - cy) < hh + r;
  for (const f of state.flames) if (seen(f.x, f.y, 60)) { const k = Math.min(1, f.t * 1.5), w = f.r * (1 + 0.18 * Math.sin(t * 13 + f.x)); ctx.globalAlpha = 0.3 * k; blob(ctx, f.x, f.y, w * 1.6, '#ff5a1f'); ctx.globalAlpha = k; skillIcon(ctx, 'fire', f.x, f.y, w); ctx.globalAlpha = 1; }
  for (const w of state.walls) { ctx.globalAlpha = Math.min(0.85, w.t); for (const p of w.pts) if (seen(p.x, p.y, 60)) { blob(ctx, p.x, p.y, w.r + 3, L.line); blob(ctx, p.x, p.y, w.r, '#e4f2c4'); blob(ctx, p.x - w.r * 0.2, p.y - w.r * 0.2, w.r * 0.55, '#f6fbe6'); } ctx.globalAlpha = 1; }
  for (let k = 0; k < state.gen.length; k++) {
    if (state.gone[k] > state.t) continue; foodAt(k, fp); if (!seen(fp.x, fp.y, 40)) continue;
    const z = (theme === 'day' ? 54 : 42) + 4 * Math.sin(t * 3 + k); ctx.drawImage(foodSprite(theme, (k + state.gen[k]) % 5), fp.x - z / 2, fp.y - z / 2, z, z);
  }
  for (const [id, f] of state.drops) if (seen(f.x, f.y, 50)) { const p = Math.min(1, f.t * 4), z = (34 + Math.min(30, f.v * 0.55)) * (0.4 + 0.6 * p) + 3 * Math.sin(t * 5 + id); ctx.globalAlpha = Math.min(1, (tune.dropTime - f.t) / 2); ctx.drawImage(dropSprite(theme, f.who), f.x - z / 2, f.y - z / 2, z, z); ctx.globalAlpha = 1; }
  for (const s of state.snakes.slice().sort((a, b) => (a === me) - (b === me) || a.len - b.len)) {
    if (s.out > 0) continue;
    const ghost = s.skill === 'ghost' && s.act > 0, blink = s.safe > 0 && !ghost ? 0.65 + 0.3 * Math.sin(t * 16) : 1;
    drawSnake(ctx, s, { alpha: ghost ? 0.4 : blink, glow: s === me ? '#fff6c0' : theme === 'night' ? snakeOf(s.id).color : null, seen });
    if (!seen(s.x, s.y, 120)) continue;
    if (s.skill === 'shield' && s.act > 0) { ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 5; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 9); ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * TAU / 8 + t; ctx.lineTo(s.x + Math.cos(a) * s.r * 3.1, s.y + Math.sin(a) * s.r * 3.1); } ctx.stroke(); ctx.globalAlpha = 1; }
    if (s.slow > 0) { ctx.globalAlpha = 0.8; for (let i = 0; i < 3; i++) skillIcon(ctx, 'frost', s.x + Math.cos(t * 2 + i * 2.1) * s.r * 2, s.y + Math.sin(t * 2 + i * 2.1) * s.r * 2, 10); ctx.globalAlpha = 1; }
    if (s.skill === 'gulp' && s.act > 0) { ctx.strokeStyle = '#7be0cf'; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { const k = 1 - ((t * 1.4 + i / 3) % 1); ctx.globalAlpha = 0.5 * (1 - k); ctx.beginPath(); ctx.arc(s.x, s.y, tune.gulpRange * k, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
  }
  for (const s of state.snakes) { // 약점: 문 쪽에게는 크고 빨간 과녁, 물린 나에게는 조심할 상대
    if (!(s.weak > 0) || s.out > 0 || !seen(s.x, s.y, 120) || !(s.weakBy === state.me || s === me)) continue;
    const mine = s.weakBy === state.me, r = s.r * 3.2 + 5 * Math.sin(t * 9), c = mine ? '#ff4b3a' : '#ffb03a', q = s.weak / tune.weakTime;
    for (const [w, col] of [[11, 'rgba(20,10,8,.75)'], [6, c]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(s.x, s.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * q); ctx.stroke(); if (mine) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(a) * (r - 12), s.y + Math.sin(a) * (r - 12)); ctx.lineTo(s.x + Math.cos(a) * (r + 14), s.y + Math.sin(a) * (r + 14)); ctx.stroke(); } }
    label('약점', s.x, s.y + r + 24, 24, c, 'center', '#1a1210', 900);
  }
  for (const f of fx) drawFx(f, seen);
  for (const s of state.snakes) { // 이름과 파워: 나보다 세면 빨강, 약하면 초록
    if (s.out > 0 || !seen(s.x, s.y, 60)) continue;
    const up = s.r * (ART[s.id].dragon ? 3.4 : 2.6) + 20, c = s === me ? '#fff6c0' : s.len > me.len ? '#ff8c7a' : '#a6f08a';
    label(`${power(s)}`, s.x, s.y - up, 27, c, 'center', '#1a1210');
    if (s !== me) label(s.name, s.x, s.y - up - 25, 18, '#ffffff', 'center', '#1a1210');
  }
  ctx.restore();
}
function addFx(k, x, y, o = {}) { fx.push({ k, x, y, t: 0, d: 0.5, ...o }); if (fx.length > 160) fx.shift(); }
function stepFx(dt) { for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d); cam.shake = Math.max(0, cam.shake - dt * 30); }
function drawFx(f, seen) {
  if (!seen(f.x, f.y, 500)) return; const p = f.t / f.d, q = 1 - p; ctx.save(); ctx.globalAlpha = q;
  if (f.k === 'gulp') { const x = mix(f.x, f.to.x, p * p), y = mix(f.y, f.to.y, p * p), z = 30 * q + 8; ctx.globalAlpha = 1; ctx.drawImage(f.pic, x - z / 2, y - z / 2, z, z); }
  if (f.k === 'burst') for (let i = 0; i < 9; i++) { const a = i * 0.698 + f.x, d = f.r * (0.4 + p * 2.6); ctx.save(); ctx.translate(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d); ctx.rotate(a); shape(ctx, [[9 * q, 0], [-5 * q, -6 * q], [-5 * q, 6 * q]], f.c, look().line, 2); ctx.restore(); }
  if (f.k === 'ring') { ctx.strokeStyle = f.c; ctx.lineWidth = 10 * q + 2; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.2 + 0.8 * Math.sqrt(p)), 0, TAU); ctx.stroke(); }
  if (f.k === 'frost') { ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalAlpha = q * 0.45; ctx.fillStyle = '#c5f0ff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, f.r * Math.sqrt(p), -0.75, 0.75); ctx.fill(); ctx.globalAlpha = q; for (let i = 0; i < 7; i++) { const a = -0.65 + i * 0.217, d = f.r * Math.sqrt(p) * (0.6 + 0.35 * hash(i, 2)); skillIcon(ctx, 'frost', Math.cos(a) * d, Math.sin(a) * d, 14); } }
  if (f.k === 'word') { ctx.globalAlpha = Math.min(1, q * 2); label(f.s, f.x, f.y - 50 * p, f.size || 34, f.c, 'center', '#1a1210'); }
  ctx.restore();
}
