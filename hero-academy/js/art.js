// PROTOTYPE - NOT FOR PRODUCTION
// Shared look: the cats' card art, drawn monsters, gems, icons and UI widgets.
// Every figure is drawn in code or comes from the user's cat art; no emoji, no plain circles.
'use strict';
window.GAMES = {};

/** A queue that resolves effects one at a time, each followed by its delay (card games). */
function makeQueue() {
  return {
    items: [], t: 0,
    push(fn, delay = 0.18) { this.items.push({ fn, delay }); },
    update(dt) {
      if (this.t > 0) { this.t -= dt; if (this.t > 0) return; }
      while (this.items.length) { const it = this.items.shift(); it.fn(); this.t = it.delay; if (this.t > 0) return; }
    },
    get busy() { return this.items.length > 0 || this.t > 0; },
    clear() { this.items = []; this.t = 0; },
  };
}

// ---- Cat card art ----------------------------------------------------------------------
// assets/cats: <cat>-<grade>.webp, every cat on the same 480x470 canvas (head centre x 240, feet
// y 455), and frame-<grade>.webp, the empty card (400x610).
const ART = {};
for (let g = 1; g <= TOP; g++) for (const n of ['frame', ...CATS.map(c => c.id)]) { const im = new Image(); im.src = `assets/cats/${n}-${g}.webp`; ART[n + g] = im; }
// assets/cats/side: the same cats turned to the right, for scenes where they face monsters
for (let g = 1; g <= TOP; g++) for (const c of CATS) { const im = new Image(); im.src = `assets/cats/side/${c.id}-${g}.webp`; ART['side-' + c.id + g] = im; }
const artReady = im => im && im.complete && im.naturalWidth > 0;
const ART_W = 720, ART_H = 1073;

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** A cat's card at a grade; id: a cat, or a class for the cat on the team. x, y: top left. Returns the height. */
function drawHeroCard(id, x, y, w, star = starsOf(id), opts = {}) {
  id = catId(id);
  const h = w * ART_H / ART_W, fr = ART['frame' + star], im = ART[id + star], k = w / 400, kc = k * 0.9;
  ctx.save();
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 24; }
  if (artReady(fr)) ctx.drawImage(fr, x, y, w, h);
  else { rr(x, y, w, h, 10); ctx.fillStyle = '#2a1652'; ctx.fill(); }
  ctx.shadowBlur = 0;
  if (artReady(im)) ctx.drawImage(im, x + w / 2 - 240 * kc, y + h * 0.805 - 455 * kc, 480 * kc, 470 * kc);
  if (w >= 90) text(CAT[id].name, x + w / 2, y + h * 0.89, Math.max(12, w * 0.11), '#4a2c1a');
  ctx.restore();
  if (opts.dim) { rr(x, y, w, h, w * 0.05); ctx.fillStyle = `rgba(10,5,25,${opts.dim})`; ctx.fill(); }
  return h;
}
/** The cat alone, standing with its feet at (x, y), h px tall. opts.side: turned right, to the monsters. opts.pose: an attack (ATTACK.pose). */
function drawCat(id, star, x, y, h, opts = {}) {
  const key = catId(id) + star, still = opts.side && filmArt(key, 'attack'), side = opts.side && ART['side-' + key], im = artReady(side) ? side : ART[key], k = h / 400; if (!artReady(im)) return;
  ctx.save(); ctx.translate(x, y);
  ellipse(0, 0, h * 0.34, h * 0.06); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.rot) ctx.rotate(opts.rot);
  const pose = opts.pose; if (pose) { ctx.translate(pose.back, -(pose.lift || 0)); ctx.rotate(pose.lean); if (pose.tall) ctx.scale(2 - pose.tall, pose.tall); }
  if (opts.flash) ctx.filter = `brightness(${1 + opts.flash * 1.5})`;
  const film = pose && pose.film || (!pose && still ? { im: still, i: FILMS[CAT[catId(id)].cls].rest || 0, ox: FILMS[CAT[catId(id)].cls].ox } : null); // it stands in the clothes it fights in
  if (film) { ctx.drawImage(film.im, film.i * 600, 0, 600, 500, -film.ox * k, -480 * k, 600 * k, 500 * k); ctx.restore(); return; }
  const cut = pose && pose.hand && im === side && ATTACK.parts(key);
  ctx.drawImage(cut ? cut.body : im, -240 * k, -455 * k, 480 * k, 470 * k);
  if (cut) { ctx.translate((cut.x - 240 + pose.hand[0]) * k, (cut.y - 455 + pose.hand[1]) * k); ctx.rotate(pose.turn); ctx.drawImage(cut.arm, -cut.x * k, -cut.y * k, 480 * k, 470 * k); }
  ctx.restore();
}
/** The cat's face in a framed window, on its grade's colour. */
function drawPortrait(id, x, y, w, h, star = starsOf(id), opts = {}) {
  const im = ART[catId(id) + star], color = GRADES[star].color;
  ctx.save();
  rr(x, y, w, h, Math.min(w, h) * 0.16); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#1c1040'); g.addColorStop(1, color); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  if (artReady(im)) {
    const s = Math.max(w / 260, h / 260);
    ctx.drawImage(im, x + w / 2 - 240 * s, y + h / 2 - 160 * s, 480 * s, 470 * s);
  }
  if (opts.dim) { ctx.fillStyle = `rgba(10,5,25,${opts.dim})`; ctx.fillRect(x, y, w, h); }
  if (opts.flash) { ctx.fillStyle = `rgba(255,80,80,${opts.flash})`; ctx.fillRect(x, y, w, h); }
  ctx.restore();
  rr(x, y, w, h, Math.min(w, h) * 0.16);
  ctx.lineWidth = opts.lw || 3; ctx.strokeStyle = opts.border || color; ctx.stroke();
}
function coinIcon(x, y, r) {
  ellipse(x, y, r, r); ctx.fillStyle = '#ffc93a'; ctx.fill(); ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.strokeStyle = '#8a5200'; ctx.stroke();
  ellipse(x, y, r * 0.7, r * 0.7); ctx.lineWidth = Math.max(1, r * 0.1); ctx.strokeStyle = '#fff0b0'; ctx.stroke();
  ctx.fillStyle = '#a86400'; ellipse(x, y + r * 0.2, r * 0.27, r * 0.2); ctx.fill(); // a paw
  for (const [dx, dy] of [[-0.32, -0.08], [-0.11, -0.3], [0.11, -0.3], [0.32, -0.08]]) { ellipse(x + dx * r, y + dy * r, r * 0.1, r * 0.13); ctx.fill(); }
}
function drawStars(x, y, n, r = 7, max = 6, align = 'center') {
  const total = (max - 1) * r * 2.3, x0 = align === 'center' ? x - total / 2 : x;
  for (let i = 0; i < max; i++) starIcon(x0 + i * r * 2.3, y, r, i < n);
}

// ---- Background --------------------------------------------------------------------------
const SKY = (() => { let s = 99; const r = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; return Array.from({ length: 140 }, () => ({ x: r() * 1280, y: r() * 720, s: 0.5 + r() * 1.8, p: r() * 6 })); })();
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#08051c'); g.addColorStop(0.55, '#1a0d42'); g.addColorStop(1, '#2d1257');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const t = clock.now();
  for (const st of SKY) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.5 + st.p);
    ctx.fillStyle = st.p > 4.5 ? '#ffd9a0' : '#d9ccff';
    ctx.fillRect(st.x, st.y, st.s, st.s);
  }
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2;
  ctx.save(); ctx.translate(W / 2, H * 0.55); ctx.rotate(t * 0.05);
  for (const r of [300, 260, 180]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) { const a = i * Math.PI * 4 / 6; ctx.lineTo(Math.cos(a) * 260, Math.sin(a) * 260); }
  ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
}

// ---- UI widgets -------------------------------------------------------------------------
let buttons = [];
function panel(x, y, w, h, opts = {}) {
  ctx.save();
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 22; }
  rr(x, y, w, h, opts.r || 14); ctx.fillStyle = opts.fill || 'rgba(24,12,56,0.9)'; ctx.fill();
  ctx.restore();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#ffe39a'); g.addColorStop(0.5, '#b07a2a'); g.addColorStop(1, '#ffe39a');
  rr(x, y, w, h, opts.r || 14); ctx.lineWidth = 2.5; ctx.strokeStyle = opts.border || g; ctx.stroke();
  rr(x + 5, y + 5, w - 10, h - 10, Math.max(2, (opts.r || 14) - 4)); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,220,150,0.25)'; ctx.stroke();
}
/** A clickable button; it registers itself while drawn and btnClicked(id) reads it next step. */
function button(id, x, y, w, h, label, opts = {}) {
  const enabled = opts.enabled !== false, hov = enabled && hover(x, y, w, h);
  if (enabled) buttons.push({ id, x, y, w, h });
  const base = opts.color || '#5b2bb5';
  ctx.save();
  if (hov || opts.selected) { ctx.shadowColor = opts.selected ? '#ffd76a' : base; ctx.shadowBlur = 16; }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, enabled ? lighten(base, hov ? 0.35 : 0.18) : '#3b3550'); g.addColorStop(1, enabled ? base : '#2a2538');
  rr(x, y, w, h, Math.min(12, h / 2)); ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  rr(x, y, w, h, Math.min(12, h / 2)); ctx.lineWidth = opts.selected ? 3 : 1.5;
  ctx.strokeStyle = opts.selected ? '#ffd76a' : enabled ? 'rgba(255,230,170,0.7)' : 'rgba(150,140,170,0.4)'; ctx.stroke();
  text(label, x + w / 2 + (opts.dx || 0), y + h / 2 + (opts.sub ? (h > 60 ? -h * 0.15 : -8) : 0), opts.size || Math.min(22, h * 0.42), enabled ? '#fff' : '#8d86a0');
  if (opts.sub) text(opts.sub, x + w / 2, y + h / 2 + (h > 60 ? h * 0.24 : 13), opts.subSize || 14, enabled ? '#ffe7a8' : '#77708a');
}
function btnClicked(id) {
  const b = buttons.find(b => b.id === id); if (!b) return false;
  return !!clickIn(b.x, b.y, b.w, b.h);
}
function lighten(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = c => Math.round(c + (255 - c) * k);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function bar(x, y, w, h, frac, color, label, opts = {}) {
  frac = Math.max(0, Math.min(1, frac));
  rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  if (frac > 0) { rr(x, y, Math.max(h, w * frac), h, h / 2); ctx.fillStyle = color; ctx.fill(); }
  if (opts.shield) { rr(x, y - 3, w, h + 6, h / 2 + 3); ctx.lineWidth = 3; ctx.strokeStyle = '#9fd6ff'; ctx.stroke(); }
  rr(x, y, w, h, h / 2); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,230,170,0.6)'; ctx.stroke();
  if (label) text(label, x + w / 2, y + h / 2 + 1, Math.max(12, h * 0.75), '#fff', 'center', { stroke: '#000', lw: 3 });
}
function starIcon(x, y, r, filled = true) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffcf3a' : 'rgba(80,70,110,0.7)'; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = filled ? '#8a5200' : '#2a2240'; ctx.stroke();
}
function crystalIcon(x, y, r) {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#f3d9ff'); g.addColorStop(0.5, '#b26bff'); g.addColorStop(1, '#5a1fb0');
  ctx.beginPath(); ctx.moveTo(0, -r * 1.25); ctx.lineTo(r * 0.7, -r * 0.2); ctx.lineTo(0, r * 1.25); ctx.lineTo(-r * 0.7, -r * 0.2); ctx.closePath();
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd76a'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.2); ctx.lineTo(r * 0.7, -r * 0.2); ctx.moveTo(0, -r * 1.25); ctx.lineTo(0, r * 1.25);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
  ctx.restore();
}
/** Small drawn icons for intents and stats: sword, shield, up, heart, bolt, skull, heal. */
function icon(kind, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const o = '#1a0b2e';
  if (kind === 'sword') {
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = color || '#e9eef7'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.18, -s * 0.75); ctx.lineTo(s * 0.18, s * 0.35); ctx.lineTo(-s * 0.18, s * 0.35); ctx.lineTo(-s * 0.18, -s * 0.75); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
    ctx.fillStyle = '#d9a03a'; ctx.fillRect(-s * 0.45, s * 0.33, s * 0.9, s * 0.16); ctx.strokeRect(-s * 0.45, s * 0.33, s * 0.9, s * 0.16);
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(-s * 0.1, s * 0.49, s * 0.2, s * 0.42);
  } else if (kind === 'shield') {
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, -s * 0.65); ctx.quadraticCurveTo(s * 0.8, s * 0.5, 0, s); ctx.quadraticCurveTo(-s * 0.8, s * 0.5, -s * 0.8, -s * 0.65); ctx.closePath();
    ctx.fillStyle = color || '#7fc4ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.7); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke();
  } else if (kind === 'up') {
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, 0); ctx.lineTo(s * 0.3, 0); ctx.lineTo(s * 0.3, s); ctx.lineTo(-s * 0.3, s); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.8, 0); ctx.closePath();
    ctx.fillStyle = color || '#ff9a3a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
  } else if (kind === 'heart') {
    ctx.beginPath(); ctx.moveTo(0, s * 0.9); ctx.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.4); ctx.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.3, -s * 0.1, 0, s * 0.9);
    ctx.fillStyle = color || '#ff4a6a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
  } else if (kind === 'bolt') {
    ctx.beginPath(); ctx.moveTo(s * 0.2, -s); ctx.lineTo(-s * 0.6, s * 0.1); ctx.lineTo(-s * 0.05, s * 0.1); ctx.lineTo(-s * 0.25, s); ctx.lineTo(s * 0.6, -s * 0.15); ctx.lineTo(s * 0.05, -s * 0.15); ctx.closePath();
    ctx.fillStyle = color || '#ffe04a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
  } else if (kind === 'heal') {
    ctx.fillStyle = color || '#6fe08a';
    ctx.beginPath(); ctx.moveTo(-s * 0.3, -s); ctx.lineTo(s * 0.3, -s); ctx.lineTo(s * 0.3, -s * 0.3); ctx.lineTo(s, -s * 0.3); ctx.lineTo(s, s * 0.3); ctx.lineTo(s * 0.3, s * 0.3); ctx.lineTo(s * 0.3, s); ctx.lineTo(-s * 0.3, s); ctx.lineTo(-s * 0.3, s * 0.3); ctx.lineTo(-s, s * 0.3); ctx.lineTo(-s, -s * 0.3); ctx.lineTo(-s * 0.3, -s * 0.3); ctx.closePath();
    ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
  } else if (kind === 'mana') {
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.75, 0); ctx.closePath();
    const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, '#bfe6ff'); g.addColorStop(1, '#2a6bff');
    ctx.fillStyle = color || g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = o; ctx.stroke();
  }
  ctx.restore();
}

// ---- Monsters: each kind its own silhouette, drawn bottom-centre at (x, y), s px tall -----
const MONSTERS = {
  slime: { name: '슬라임' }, bat: { name: '그림자 박쥐' }, goblin: { name: '고블린' },
  skeleton: { name: '해골 궁수' }, wolf: { name: '서리 늑대' }, golem: { name: '룬 골렘' },
  darkknight: { name: '흑기사 (엘리트)' }, lich: { name: '해골 군주' }, kraken: { name: '심연 크라켄' }, dragon: { name: '드래곤 (보스)' },
};
const MONSTER_KINDS = Object.keys(MONSTERS);
const OUT = '#1a0b2e';
function stroke(w = 3) { ctx.lineWidth = w; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke(); }
function fillStroke(c, w = 3) { ctx.fillStyle = c; ctx.fill(); stroke(w); }
function ellipse(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function eye(x, y, r, c = '#fff', pupil = '#1a0b2e') { ellipse(x, y, r, r * 1.15); fillStroke(c, 1.5); ellipse(x + r * 0.15, y + r * 0.1, r * 0.45, r * 0.55); ctx.fillStyle = pupil; ctx.fill(); }
function glowEye(x, y, r, c) { ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 10; ellipse(x, y, r * 1.3, r * 0.7); ctx.fillStyle = c; ctx.fill(); ctx.restore(); }

// The user's monster pictures (assets/monsters), all facing left; size: height for s = 1, up: how far it floats.
const MONSTER_ART = { slime: { size: 0.92 }, bat: { size: 0.86, up: 0.16 }, goblin: { size: 1.05 }, skeleton: { size: 1.08 }, wolf: { size: 1 }, golem: { size: 1.08 },
  darkknight: { size: 1.14 }, lich: { size: 1.2 }, kraken: { size: 1.1 }, dragon: { size: 1.2 },
  treant: { size: 1.25 }, spider: { size: 0.95 }, orc: { size: 1.25 }, mummy: { size: 1.18 }, yeti: { size: 1.15 }, // the tower's guardians
  clockwork: { size: 1.12 }, vampire: { size: 1.18 }, witch: { size: 1.2, up: 0.1 }, serpent: { size: 1.2 }, lion: { size: 1.2 } };
for (const k in MONSTER_ART) { const im = new Image(); im.src = `assets/monsters/${k}.webp`; ART['mon-' + k] = im; }
// The user's gear pictures (assets/gear): one for two grades; which kinds have which tiers is in js/gear.js.
for (let t = 1; t <= 3; t++) for (let k = 0; k < 15; k++) if (tierOf({ k, g: t * 2 }) === t) { const im = new Image(); im.src = `assets/gear/${k}-${t}.webp`; ART[`gear-${k}-${t}`] = im; }
/** An item in a square of its grade's colour, with its strength step. */
function drawGear(it, x, y, s, opts = {}) {
  const G = GRADES[it.g], im = ART[`gear-${it.k}-${tierOf(it)}`]; ctx.save();
  rr(x, y, s, s, s * 0.16); const g = ctx.createRadialGradient(x + s / 2, y + s / 2, s * 0.1, x + s / 2, y + s / 2, s * 0.75); g.addColorStop(0, '#5a4690'); g.addColorStop(1, '#1c1040'); ctx.fillStyle = g; ctx.fill();
  ctx.globalAlpha = 0.28; ctx.fillStyle = G.color; ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = opts.on ? 5 : 3; ctx.strokeStyle = opts.on ? '#ffffff' : G.color; ctx.stroke();
  if (artReady(im)) { // a long upright weapon lies across the square, so it is not a thin line
    const iw = im.naturalWidth, ih = im.naturalHeight, long = ih > iw * 1.7, k = s * (long ? 1 : 0.84) / Math.max(iw, ih), w = iw * k, h = ih * k;
    ctx.save(); ctx.translate(x + s / 2, y + s / 2); if (long) ctx.rotate(it.k === 0 ? Math.PI * 1.25 : Math.PI / 4); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
  }
  if (it.l) text('+' + it.l, x + s - 6, y + 14, Math.max(14, s * 0.22), '#ffe08a', 'right', { stroke: OUT, lw: 4 });
  ctx.restore();
}
/** The strengthening helpers: 강화석 (a star crystal), 행운 부적 (a clover), 보호 주문서 (a scroll with a shield). */
function matIcon(k, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 20, r / 20); ctx.lineJoin = 'round'; ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
  const poly = (c, ...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
  if (k === 'stone') {
    poly('#3f8dff', 0, -19, 13, -6, 9, 16, -9, 16, -13, -6); ctx.stroke(); poly('#9fe0ff', 0, -19, -13, -6, -3, -3); poly('#6fc2ff', 0, -19, 13, -6, -3, -3); poly('#2a62d8', 13, -6, 9, 16, 0, 16, -3, -3); poly('#ffffff', -7, -7, -4, -11, -3, -5);
  } else if (k === 'luck') {
    ctx.strokeStyle = '#1f6b35'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(2, 13, 8, 18); ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT;
    for (const [dx, dy] of [[-7, -9], [7, -9], [-7, 5], [7, 5]]) { ellipse(dx, dy, 8, 8); ctx.stroke(); } for (const [dx, dy] of [[-7, -9], [7, -9], [-7, 5], [7, 5]]) { ellipse(dx, dy, 7.5, 7.5); ctx.fillStyle = '#4fd06c'; ctx.fill(); ellipse(dx - 2, dy - 2.5, 3, 2.4); ctx.fillStyle = '#b4f7bd'; ctx.fill(); } ellipse(0, -2, 3, 3); ctx.fillStyle = '#ffe08a'; ctx.fill();
  } else {
    rr(-12, -15, 24, 30, 3); ctx.fillStyle = '#f3dfb0'; ctx.fill(); ctx.stroke(); for (const d of [-16, 11]) { rr(-16, d, 32, 7, 3.5); ctx.fillStyle = '#c98f4a'; ctx.fill(); ctx.stroke(); }
    poly('#5a86ff', 0, -8, 7, -5, 6, 3, 0, 8, -6, 3, -7, -5); ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
}
/** A monster standing at (x, y), about s px tall, facing left (opts.right: mirrored). Until its picture is loaded, the drawn shape. */
function drawMonster(kind, x, y, s, t = 0, opts = {}) {
  const im = ART['mon-' + kind], A = MONSTER_ART[kind];
  if (artReady(im)) {
    const wave = Math.sin(t * 3 + x * 0.01), h = s * A.size, w = h * im.naturalWidth / im.naturalHeight;
    ctx.save(); ctx.translate(x, y);
    ellipse(0, 0, s * (A.up ? 0.26 : 0.4), s * 0.065); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    if (opts.right) ctx.scale(-1, 1);
    if (A.up) ctx.translate(0, -s * A.up + wave * s * 0.05); else ctx.scale(1 - wave * 0.012, 1 + wave * 0.018); // it breathes; the bat hovers
    if (opts.flash) ctx.filter = `brightness(${1 + opts.flash * 1.5})`;
    ctx.drawImage(im, -w / 2, -h * 0.985, w, h); ctx.restore(); return;
  }
  ctx.save(); ctx.translate(x, y); const k = s / 100; ctx.scale(opts.flip ? -k : k, k);
  const bob = Math.sin(t * 3 + x * 0.01) * 2.5;
  // shadow on the ground
  ellipse(0, 0, 40, 7); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  ctx.translate(0, bob * 0.5);
  (MONSTER_DRAW[kind] || MONSTER_DRAW.slime)(t);
  ctx.restore();
  if (opts.flash) {
    ctx.save(); ctx.globalAlpha = opts.flash; ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y); ctx.scale(opts.flip ? -k : k, k); ctx.translate(0, bob * 0.5);
    ctx.filter = 'brightness(3)'; (MONSTER_DRAW[kind] || MONSTER_DRAW.slime)(t); ctx.restore();
  }
}
const MONSTER_DRAW = {
  slime(t) {
    const sq = Math.sin(t * 4) * 3;
    const g = ctx.createLinearGradient(0, -70, 0, 0); g.addColorStop(0, '#9ff7d8'); g.addColorStop(1, '#1fa58a');
    ctx.beginPath(); ctx.moveTo(-46 - sq, 0); ctx.bezierCurveTo(-50 - sq, -40 + sq, -22, -72 + sq, 0, -72 + sq);
    ctx.bezierCurveTo(22, -72 + sq, 50 + sq, -40 + sq, 46 + sq, 0); ctx.quadraticCurveTo(30, 6, 18, -2); ctx.quadraticCurveTo(6, 8, -8, -2); ctx.quadraticCurveTo(-26, 7, -46 - sq, 0); ctx.closePath();
    fillStroke(g);
    ellipse(-18, -52 + sq, 9, 5); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    eye(-14, -34 + sq, 7); eye(14, -34 + sq, 7);
    ctx.beginPath(); ctx.arc(0, -22 + sq, 7, 0.2, Math.PI - 0.2); stroke(2.5);
    ctx.beginPath(); ctx.moveTo(-6, -68 + sq); ctx.lineTo(0, -82 + sq); ctx.lineTo(6, -68 + sq); fillStroke('#ffd76a', 2); // little crown gem
  },
  bat(t) {
    const f = Math.sin(t * 12) * 14;
    ctx.translate(0, -58);
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 10, -4);
      ctx.lineTo(sd * 40, -26 - f); ctx.lineTo(sd * 58, -10 - f * 0.6); ctx.lineTo(sd * 48, 2 - f * 0.3);
      ctx.lineTo(sd * 38, -4); ctx.lineTo(sd * 28, 8); ctx.lineTo(sd * 18, 2); ctx.lineTo(sd * 10, 10); ctx.closePath();
      fillStroke('#5b2a8c');
    }
    ellipse(0, 2, 15, 18); fillStroke('#3a1a5e');
    ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(-13, -28); ctx.lineTo(-3, -16); ctx.moveTo(10, -12); ctx.lineTo(13, -28); ctx.lineTo(3, -16); fillStroke('#3a1a5e', 2);
    glowEye(-6, -2, 3.5, '#ff4a7a'); glowEye(6, -2, 3.5, '#ff4a7a');
    ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(-2, 13); ctx.lineTo(0, 8); ctx.lineTo(2, 13); ctx.lineTo(4, 8); ctx.fillStyle = '#fff'; ctx.fill();
  },
  goblin(t) {
    const sw = Math.sin(t * 5) * 0.2;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-12, -24); ctx.lineTo(-4, -24); ctx.lineTo(-5, 0); ctx.closePath(); fillStroke('#4a6b2a');
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(12, -24); ctx.lineTo(4, -24); ctx.lineTo(5, 0); ctx.closePath(); fillStroke('#4a6b2a');
    ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(-16, -52); ctx.lineTo(16, -52); ctx.lineTo(20, -20); ctx.closePath(); fillStroke('#8a5a2a');
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-20, -30, 40, 5);
    ctx.save(); ctx.translate(20, -40); ctx.rotate(-0.6 + sw);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -30); ctx.lineTo(8, 0); ctx.closePath(); fillStroke('#cfd6e0', 2); ctx.fillStyle = '#6a3a10'; ctx.fillRect(1, 0, 6, 9); ctx.restore();
    ellipse(0, -68, 20, 18); fillStroke('#7fb03a');
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 16, -74); ctx.lineTo(sd * 44, -84); ctx.lineTo(sd * 18, -62); ctx.closePath(); fillStroke('#7fb03a'); }
    glowEye(-8, -70, 4, '#ffe04a'); glowEye(8, -70, 4, '#ffe04a');
    ctx.beginPath(); ctx.moveTo(-8, -58); ctx.lineTo(8, -58); stroke(2);
    ctx.beginPath(); ctx.moveTo(-5, -58); ctx.lineTo(-3, -54); ctx.lineTo(-1, -58); ctx.fillStyle = '#fff'; ctx.fill();
  },
  skeleton(t) {
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-7, -28); ctx.moveTo(10, 0); ctx.lineTo(7, -28);
    ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#efe8d6'; ctx.stroke();
    ellipse(0, -30, 12, 6); fillStroke('#efe8d6', 2);
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -66); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#efe8d6'; ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, -42 - i * 6, 14 - i, 3, 0, Math.PI, 0); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#efe8d6'; ctx.stroke(); }
    // bow
    ctx.save(); ctx.translate(-22, -48);
    ctx.beginPath(); ctx.arc(0, 0, 24, -1.2, 1.2); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a2a'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(Math.cos(-1.2) * 24, Math.sin(-1.2) * 24); ctx.lineTo(Math.cos(1.2) * 24, Math.sin(1.2) * 24); ctx.lineWidth = 1; ctx.strokeStyle = '#ddd'; ctx.stroke();
    ctx.restore();
    ellipse(0, -80, 15, 14); fillStroke('#f5efe0');
    ctx.fillStyle = '#efe8d6'; ctx.fillRect(-8, -70, 16, 7); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(-8, -70, 16, 7);
    ellipse(-6, -82, 4.5, 5); ctx.fillStyle = OUT; ctx.fill(); ellipse(6, -82, 4.5, 5); ctx.fill();
    glowEye(-6, -82, 1.8, '#7affd9'); glowEye(6, -82, 1.8, '#7affd9');
  },
  wolf(t) {
    const run = Math.sin(t * 8) * 4;
    ctx.translate(0, -4);
    ctx.beginPath(); ctx.moveTo(-36, -30); ctx.quadraticCurveTo(-60, -40 - run, -58, -60); ctx.quadraticCurveTo(-46, -44, -34, -40); fillStroke('#8fb4d8');
    for (const [lx, ph] of [[-26, 0], [-14, 1], [16, 1], [28, 0]]) { ctx.beginPath(); ctx.moveTo(lx - 4, -26); ctx.lineTo(lx - 3 + (ph ? run : -run), 0); ctx.lineTo(lx + 4 + (ph ? run : -run), 0); ctx.lineTo(lx + 5, -26); ctx.closePath(); fillStroke('#6f92b8', 2.5); }
    ellipse(0, -36, 38, 16); fillStroke('#a9c8e6');
    ctx.beginPath(); ctx.moveTo(-10, -48); ctx.lineTo(-4, -56); ctx.lineTo(4, -48); ctx.lineTo(10, -56); ctx.lineTo(16, -48); ctx.fillStyle = '#e6f2ff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -44); ctx.lineTo(40, -66); ctx.lineTo(58, -56); ctx.lineTo(66, -46); ctx.lineTo(50, -38); ctx.lineTo(32, -32); ctx.closePath(); fillStroke('#a9c8e6');
    ctx.beginPath(); ctx.moveTo(38, -62); ctx.lineTo(40, -80); ctx.lineTo(48, -62); ctx.closePath(); fillStroke('#8fb4d8', 2);
    glowEye(48, -54, 3, '#5ad8ff');
    ctx.beginPath(); ctx.moveTo(56, -42); ctx.lineTo(58, -38); ctx.lineTo(60, -42); ctx.fillStyle = '#fff'; ctx.fill();
  },
  golem(t) {
    const glow = 0.6 + 0.4 * Math.sin(t * 3);
    rr(-30, -26, 22, 26, 5); fillStroke('#6b6f86'); rr(8, -26, 22, 26, 5); fillStroke('#6b6f86');
    ctx.beginPath(); ctx.moveTo(-40, -24); ctx.lineTo(-46, -76); ctx.lineTo(-20, -88); ctx.lineTo(20, -88); ctx.lineTo(46, -76); ctx.lineTo(40, -24); ctx.closePath(); fillStroke('#8a8fa8');
    rr(-64, -84, 22, 52, 8); fillStroke('#767b94'); rr(42, -84, 22, 52, 8); fillStroke('#767b94');
    rr(-68, -38, 30, 22, 7); fillStroke('#6b6f86'); rr(38, -38, 30, 22, 7); fillStroke('#6b6f86');
    rr(-14, -108, 28, 24, 6); fillStroke('#9a9fb8');
    ctx.save(); ctx.shadowColor = '#5affe0'; ctx.shadowBlur = 12; ctx.strokeStyle = `rgba(110,255,230,${glow})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, -70); ctx.lineTo(0, -58); ctx.lineTo(14, -70); ctx.moveTo(0, -58); ctx.lineTo(0, -40); ctx.moveTo(-24, -50); ctx.lineTo(-10, -44); ctx.moveTo(24, -50); ctx.lineTo(10, -44); ctx.stroke();
    ctx.fillStyle = `rgba(110,255,230,${glow})`; ctx.fillRect(-9, -100, 6, 4); ctx.fillRect(3, -100, 6, 4); ctx.restore();
  },
  darkknight(t) {
    const sw = Math.sin(t * 2) * 0.08;
    ctx.beginPath(); ctx.moveTo(-26, -84); ctx.quadraticCurveTo(-46, -40, -34, 0); ctx.lineTo(34, 0); ctx.quadraticCurveTo(46, -40, 26, -84); ctx.closePath(); fillStroke('#6a1028');
    rr(-20, -30, 16, 30, 4); fillStroke('#3a3f55'); rr(4, -30, 16, 30, 4); fillStroke('#3a3f55');
    ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(-30, -78); ctx.lineTo(30, -78); ctx.lineTo(26, -30); ctx.closePath(); fillStroke('#4a5068');
    ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, -34); ctx.strokeStyle = '#c33a5a'; ctx.lineWidth = 2; ctx.stroke();
    ellipse(-32, -76, 13, 9); fillStroke('#5a6080'); ellipse(32, -76, 13, 9); fillStroke('#5a6080');
    ctx.save(); ctx.translate(34, -56); ctx.rotate(-0.25 + sw);
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-6, -64); ctx.lineTo(0, -74); ctx.lineTo(6, -64); ctx.lineTo(5, 0); ctx.closePath(); fillStroke('#c7cde0', 2.5);
    ctx.beginPath(); ctx.moveTo(-1, -60); ctx.lineTo(-1, -4); ctx.strokeStyle = '#ff4a6a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#2a2a3a'; ctx.fillRect(-14, 0, 28, 6); ctx.fillRect(-3, 6, 6, 14); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-17, -84); ctx.lineTo(-18, -108); ctx.quadraticCurveTo(0, -118, 18, -108); ctx.lineTo(17, -84); ctx.closePath(); fillStroke('#3a3f55');
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 16, -104); ctx.quadraticCurveTo(sd * 34, -110, sd * 32, -128); ctx.quadraticCurveTo(sd * 26, -114, sd * 14, -110); ctx.closePath(); fillStroke('#d8d0c0', 2); }
    ctx.fillStyle = OUT; ctx.fillRect(-12, -99, 24, 5);
    glowEye(-6, -97, 3, '#ff3a3a'); glowEye(6, -97, 3, '#ff3a3a');
  },
  lich(t) {
    const fl = Math.sin(t * 2.5) * 4;
    ctx.translate(0, fl - 6);
    ctx.beginPath(); ctx.moveTo(-18, -96); ctx.quadraticCurveTo(-44, -40, -40, 0); ctx.lineTo(-24, -8); ctx.lineTo(-12, 2); ctx.lineTo(0, -8); ctx.lineTo(12, 2); ctx.lineTo(24, -8); ctx.lineTo(40, 0); ctx.quadraticCurveTo(44, -40, 18, -96); ctx.closePath();
    const g = ctx.createLinearGradient(0, -96, 0, 0); g.addColorStop(0, '#4a2a7a'); g.addColorStop(1, '#1e0f38'); fillStroke(g);
    ctx.beginPath(); ctx.moveTo(-6, -90); ctx.lineTo(-6, -10); ctx.moveTo(6, -90); ctx.lineTo(6, -10); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(-38, -40);
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, -66); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#6a4a2a'; ctx.stroke();
    ctx.save(); ctx.shadowColor = '#7aff7a'; ctx.shadowBlur = 16; ellipse(0, -74, 9, 9); fillStroke('#9aff7a', 2); ctx.restore();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(-24, -90); ctx.quadraticCurveTo(0, -140, 24, -90); ctx.quadraticCurveTo(0, -78, -24, -90); fillStroke('#2e1a52');
    ellipse(0, -96, 11, 12); fillStroke('#e6e0d0', 2);
    ellipse(-4, -98, 3, 3.5); ctx.fillStyle = OUT; ctx.fill(); ellipse(4, -98, 3, 3.5); ctx.fill();
    glowEye(-4, -98, 1.8, '#9aff7a'); glowEye(4, -98, 1.8, '#9aff7a');
    ctx.beginPath(); ctx.moveTo(-14, -114); ctx.lineTo(-12, -126); ctx.lineTo(-6, -118); ctx.lineTo(0, -130); ctx.lineTo(6, -118); ctx.lineTo(12, -126); ctx.lineTo(14, -114); ctx.closePath(); fillStroke('#ffcf3a', 2);
  },
  dragon(t) {
    const wf = Math.sin(t * 2.4) * 10, br = Math.sin(t * 1.6) * 2;
    for (const sd of [-1, 1]) { // wings
      ctx.beginPath(); ctx.moveTo(sd * 14, -70);
      ctx.lineTo(sd * 60, -118 - wf); ctx.lineTo(sd * 92, -96 - wf); ctx.lineTo(sd * 80, -78 - wf * 0.6); ctx.lineTo(sd * 86, -60 - wf * 0.3);
      ctx.lineTo(sd * 66, -60); ctx.lineTo(sd * 62, -44); ctx.lineTo(sd * 40, -52); ctx.closePath();
      fillStroke('#7a1a2a');
      ctx.beginPath(); ctx.moveTo(sd * 14, -70); ctx.lineTo(sd * 80, -78 - wf * 0.6); ctx.moveTo(sd * 14, -70); ctx.lineTo(sd * 66, -60); ctx.strokeStyle = 'rgba(255,170,120,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(20, -14); ctx.quadraticCurveTo(70, -4, 84, -30); ctx.lineTo(92, -22); ctx.quadraticCurveTo(76, 6, 18, 0); ctx.closePath(); fillStroke('#b8243a'); // tail
    ellipse(0, -40, 34, 38 + br); fillStroke('#c62a42');
    ellipse(0, -34, 20, 28); fillStroke('#ffcf7a', 2);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-16, -50 + i * 11); ctx.lineTo(16, -50 + i * 11); ctx.strokeStyle = 'rgba(160,90,20,0.6)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    rr(-30, -14, 18, 16, 5); fillStroke('#a8203a'); rr(12, -14, 18, 16, 5); fillStroke('#a8203a');
    ctx.beginPath(); ctx.moveTo(-14, -70); ctx.quadraticCurveTo(-10, -100, 0, -104); ctx.quadraticCurveTo(10, -100, 14, -70); ctx.closePath(); fillStroke('#c62a42'); // neck
    ctx.beginPath(); ctx.moveTo(-22, -108); ctx.lineTo(-4, -124); ctx.lineTo(24, -118); ctx.lineTo(34, -104); ctx.lineTo(10, -96); ctx.lineTo(-16, -96); ctx.closePath(); fillStroke('#d8344c'); // head
    for (const [hx, hy] of [[-14, -116], [0, -122]]) { ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx - 14, hy - 18, hx - 22, hy - 16); ctx.lineTo(hx + 6, hy + 2); ctx.closePath(); fillStroke('#f2e6c8', 2); }
    glowEye(10, -112, 4, '#ffe04a');
    ctx.beginPath(); ctx.moveTo(14, -100); ctx.lineTo(16, -95); ctx.lineTo(19, -100); ctx.lineTo(22, -95); ctx.lineTo(25, -101); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6); ctx.fillStyle = '#ff9a3a'; ellipse(34, -100, 4, 3); ctx.fill(); ctx.restore();
  },
};

// ---- Gems for the match game: five hero cuts, each its own outline ------------------------
const GEM_SHAPES = ['shield', 'arrow', 'hex', 'sun', 'moon'];
const GEM_COLORS = [['#ffd08a', '#e07a20', '#7a3a08'], ['#b8ffb0', '#34b84a', '#0c5a1a'], ['#f0c8ff', '#9a3cff', '#3e0c8a'], ['#fff7c0', '#ffc92a', '#8a6200'], ['#cfe6ff', '#3a8cff', '#0c2e7a']];
function gemPath(shape, r) {
  ctx.beginPath();
  if (shape === 'shield') { ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, -r * 0.62); ctx.quadraticCurveTo(r * 0.85, r * 0.45, 0, r); ctx.quadraticCurveTo(-r * 0.85, r * 0.45, -r * 0.85, -r * 0.62); }
  else if (shape === 'arrow') { ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, r * 0.55); ctx.lineTo(r * 0.3, r * 0.35); ctx.lineTo(0, r * 0.95); ctx.lineTo(-r * 0.3, r * 0.35); ctx.lineTo(-r * 0.85, r * 0.55); }
  else if (shape === 'hex') { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); } }
  else if (shape === 'sun') { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rad = i % 2 ? r * 0.72 : r; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } }
  else if (shape === 'moon') { ctx.arc(0, 0, r * 0.92, Math.PI * 0.3, Math.PI * 1.7, false); ctx.arc(r * 0.38, -r * 0.05, r * 0.66, Math.PI * 1.45, Math.PI * 0.55, true); }
  ctx.closePath();
}
/** A gem of a hero type at (x, y), size px across. special: 0 none, 1 row, 2 column, 3 star burst. */
function drawGem(type, x, y, size, special = 0, t = 0, alpha = 1) {
  const r = size / 2, [hi, mid, lo] = GEM_COLORS[type], shape = GEM_SHAPES[type];
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha;
  if (special === 3) {
    ctx.save(); ctx.rotate(t * 2); ctx.shadowColor = '#fff'; ctx.shadowBlur = 18;
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillStyle = ['#ff6a6a', '#ffd76a', '#6fe08a', '#5aa8ff'][i % 4]; ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.lineTo(r * 0.22, -r * 0.3); ctx.lineTo(-r * 0.22, -r * 0.3); ctx.fill(); }
    ctx.restore();
  }
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, hi); g.addColorStop(0.5, mid); g.addColorStop(1, lo);
  gemPath(shape, r * 0.86); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = lo; ctx.stroke();
  ctx.save(); gemPath(shape, r * 0.86); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r * 0.2, -r); ctx.lineTo(-r, r * 0.1); ctx.fill();
  ctx.restore();
  gemPath(shape, r * 0.45); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
  ellipse(-r * 0.28, -r * 0.34, r * 0.13, r * 0.08); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
  if (special === 1 || special === 2) {
    ctx.save(); if (special === 2) ctx.rotate(Math.PI / 2);
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 10; ctx.fillStyle = '#fff';
    ctx.fillRect(-r * 0.75, -r * 0.09, r * 1.5, r * 0.18);
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * r * 0.95, 0); ctx.lineTo(sd * r * 0.62, -r * 0.24); ctx.lineTo(sd * r * 0.62, r * 0.24); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}
