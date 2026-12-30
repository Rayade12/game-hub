// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2026-12-30
// Every vehicle, modelled in code: smooth bodies lofted along their length, details in boxes.
// Models stand on y = 0, nose towards -z. In the tables, z runs from the tail (0) to the nose (1).
'use strict';

/** Smooth reading of a table [[z, value], ...]. */
function curve(tab) {
  return z => { let i = 0; while (i < tab.length - 2 && z > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1]; let t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); t = t * t * (3 - 2 * t) * 0.6 + t * 0.4; return a[1] + (b[1] - a[1]) * t; };
}
/** Joins cross-sections into one skin: smooth normals, one flat colour per panel. */
function loft(b, rows, paint, caps) {
  const n = rows.length, m = rows[0].length, N = rows.map(r => r.map(() => [0, 0, 0]));
  const face = (a, c, d) => { const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
    const f = face(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1]), g = face(rows[i][j], rows[i + 1][j + 1], rows[i + 1][j]);
    for (const [p, q] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) for (let k = 0; k < 3; k++) N[p][q][k] += f[k] + g[k];
  }
  for (const r of N) for (const v of r) { const l = Math.hypot(...v) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }
  const put = (i, j, c) => { b.p.push(...rows[i][j]); b.n.push(...N[i][j]); b.c.push(c.r, c.g, c.b); b.u.push(0, 0); };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const c = COL(paint(i / (n - 1), j)); put(i, j, c); put(i, j + 1, c); put(i + 1, j + 1, c); put(i, j, c); put(i + 1, j + 1, c); put(i + 1, j, c); }
  if (caps) for (const [r, flip, col] of [[rows[0], true, caps[0]], [rows[n - 1], false, caps[1]]]) { // flat ends
    const y = r.reduce((s, p) => s + p[1], 0) / m, o = [0, y, r[0][2]];
    for (let j = 0; j < m - 1; j++) flip ? b.tri(o, r[j + 1], r[j], COL(col)) : b.tri(o, r[j], r[j + 1], COL(col));
  }
}
const carM = new THREE.Matrix4(), carQ = new THREE.Quaternion(), carE = new THREE.Euler();
function part(b, shape, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) { // centre x, y, z
  carM.compose(new THREE.Vector3(x, y, z), carQ.setFromEuler(carE.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); b.geo(SHAPE[shape], carM, COL(col));
}

const TRIM = 0x17191c, GLASS = 0x11171c, WHEEL_R = 0.34;
/** A car body from its tables: w half width, top deck height, shoulder, cabin. */
function carBody(b, c) {
  const L = c.len, w = curve(c.w), top = curve(c.top), sh = curve(c.shoulder), rows = [], n = 64;
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = L / 2 - t * L; let yb = c.base;
    for (const a of c.axles) { const d = Math.abs(z - a); if (d < c.arch) yb = Math.max(yb, WHEEL_R + Math.sqrt(c.arch * c.arch - d * d)); }
    const W = w(t), S = Math.max(sh(t), yb + 0.05), Y = Math.max(top(t), S + 0.03), q = c.square || 0;
    const half = [[0, yb], [W * 0.88, yb], [W * 0.985, Math.min(S, yb + 0.02)], [W, yb + (S - yb) * 0.35], [W, yb + (S - yb) * 0.8], [W * (0.985 + q * 0.01), S], [W * (0.93 + q * 0.04), S + (Y - S) * 0.6], [W * (0.8 + q * 0.12), Y - 0.012], [W * 0.45, Y + c.crown * 0.75], [0, Y + c.crown]];
    const r = []; for (const [x, y] of half) r.push([-x, y, z]); for (let k = half.length - 2; k >= 0; k--) r.push([half[k][0], half[k][1], z]); rows.push(r.reverse());
  }
  const m = rows[0].length - 1, side = j => Math.min(j, m - 1 - j);
  loft(b, rows, (t, j) => (side(j) <= 1 ? TRIM : c.stripe && side(j) >= 8 ? c.stripe : c.sill && side(j) === 2 ? c.sill : c.paint), [c.tailCap || c.paint, c.paint]);
  const k = c.cabin, cw = curve(k.w), ch = curve(k.h), cr = [], cn = 34, z0 = L / 2 - k.from * L, z1 = L / 2 - k.to * L;
  for (let i = 0; i <= cn; i++) {
    const t = i / cn, z = z0 + (z1 - z0) * t, tt = k.from + (k.to - k.from) * t, y0 = top(tt) - 0.05, h = Math.max(0.055, ch(t)), W = cw(t), q = c.square ? 0.06 : 0;
    const half = [[W, y0], [W * (0.975), y0 + h * 0.3], [W * (0.9 + q), y0 + h * 0.68], [W * (0.8 + q * 1.5), y0 + h * 0.9], [W * (0.68 + q * 2), y0 + h * 0.985], [W * 0.36, y0 + h * 1.02], [0, y0 + h * 1.03]];
    const r = []; for (const [x, y] of half) r.push([-x, y, z]); for (let e = half.length - 2; e >= 0; e--) r.push([half[e][0], half[e][1], z]); cr.push(r.reverse());
  }
  const cm = cr[0].length - 1;
  loft(b, cr, (t, j) => { const s = Math.min(j, cm - 1 - j); if (c.topCap) return s >= 3 && t > 0.1 && t < 0.42 && s >= 4 ? GLASS : t < 0.66 && (s >= 3 || t < 0.4) ? c.topCap : GLASS; if (s >= 3 && t > k.roof[0] && t < k.roof[1]) return c.stripe && s >= 5 ? c.stripe : (c.roof || c.paint); if (k.pillar && s < 3 && Math.abs(t - k.pillar) < 0.035) return c.paint; return s === 0 ? (c.roof && !c.square ? TRIM : c.paint) : GLASS; }, [GLASS, GLASS]);
}
/** Four wheels, merged (traffic) or one to be spun (the racers). */
function wheel(b, x, y, z, w, r = WHEEL_R, rim = 0xaeb6bc) {
  const o = Math.sign(x) || 1; part(b, 'tyre', x, y, z, r, w, r, 0x1b1d1f, 0, 0, Math.PI / 2); part(b, 'tyre', x + o * w * 0.42, y, z, r * 0.68, w * 0.2, r * 0.68, 0x3a3f43, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; part(b, 'box', x + o * w * 0.52, y + Math.cos(a) * r * 0.34, z + Math.sin(a) * r * 0.34, 0.03, r * 0.66, r * 0.17, rim, a); }
  part(b, 'tyre', x + o * w * 0.53, y, z, r * 0.17, 0.04, r * 0.17, rim, 0, 0, Math.PI / 2);
}
SHAPE.tyre = new THREE.CylinderGeometry(1, 1, 1, 20).toNonIndexed();

// ---- The kinds --------------------------------------------------------------------------------------
const SPORT = {
  len: 4.5, wid: 1.96, mass: 1380, base: 0.17, arch: 0.4, crown: 0.02, axles: [1.36, -1.32], track: 0.84,
  w: [[0, 0.9], [0.06, 0.965], [0.2, 0.99], [0.42, 0.93], [0.6, 0.92], [0.8, 0.97], [0.93, 0.9], [1, 0.66]],
  top: [[0, 0.83], [0.05, 0.86], [0.2, 0.87], [0.4, 0.84], [0.62, 0.8], [0.8, 0.7], [0.93, 0.56], [1, 0.42]],
  shoulder: [[0, 0.7], [0.2, 0.78], [0.42, 0.66], [0.62, 0.65], [0.8, 0.64], [0.93, 0.48], [1, 0.33]],
  cabin: { from: 0.1, to: 0.735, w: [[0, 0.6], [0.3, 0.74], [0.6, 0.78], [1, 0.7]], h: [[0, 0.05], [0.18, 0.21], [0.42, 0.42], [0.6, 0.445], [0.76, 0.36], [1, 0.02]], roof: [0.4, 0.68] },
};
const KINDS = {
  player: { ...SPORT, name: '내 차', paint: 0xb80610, tail: 'bar', lip: true, topCap: 0x141518, crown: 0.03,
    w: [[0, 0.74], [0.02, 0.85], [0.05, 0.92], [0.1, 0.965], [0.2, 0.99], [0.42, 0.92], [0.6, 0.91], [0.8, 0.965], [0.92, 0.88], [0.97, 0.76], [1, 0.58]],
    top: [[0, 0.76], [0.02, 0.83], [0.06, 0.875], [0.2, 0.87], [0.4, 0.84], [0.62, 0.8], [0.8, 0.7], [0.93, 0.56], [1, 0.42]],
    shoulder: [[0, 0.64], [0.03, 0.7], [0.2, 0.79], [0.42, 0.65], [0.62, 0.65], [0.8, 0.66], [0.93, 0.48], [1, 0.33]],
    cabin: { from: 0.15, to: 0.72, w: [[0, 0.5], [0.12, 0.66], [0.35, 0.75], [0.6, 0.78], [1, 0.7]], h: [[0, 0.03], [0.14, 0.2], [0.36, 0.41], [0.55, 0.45], [0.72, 0.39], [1, 0.02]], roof: [0.0, 0.66] } },
  // five rivals, five outlines
  wedge: { ...SPORT, name: '라이벌: 쐐기', paint: 0xf2b705, stripe: 0x1b1d1f, wing: 0.46, tail: 'dots', len: 4.55, wid: 2.0,
    top: [[0, 0.8], [0.1, 0.84], [0.35, 0.86], [0.6, 0.74], [0.85, 0.52], [1, 0.34]], shoulder: [[0, 0.68], [0.3, 0.72], [0.6, 0.6], [0.85, 0.44], [1, 0.28]],
    cabin: { from: 0.2, to: 0.84, w: [[0, 0.5], [0.4, 0.76], [1, 0.62]], h: [[0, 0.03], [0.3, 0.26], [0.5, 0.36], [0.62, 0.34], [1, 0.02]], roof: [0.34, 0.58] } },
  coupe: { ...SPORT, name: '라이벌: 쿠페', paint: 0x1f5fbf, stripe: 0xf4f6f7, tail: 'pair', len: 4.7, wid: 1.9, mass: 1500, duck: true, square: 0.5,
    top: [[0, 0.96], [0.12, 0.98], [0.3, 0.95], [0.6, 0.93], [0.85, 0.86], [0.96, 0.72], [1, 0.62]], shoulder: [[0, 0.82], [0.2, 0.84], [0.5, 0.76], [0.85, 0.72], [1, 0.52]],
    cabin: { from: 0.12, to: 0.62, w: [[0, 0.64], [0.4, 0.77], [1, 0.74]], h: [[0, 0.02], [0.3, 0.34], [0.5, 0.42], [0.7, 0.39], [1, 0.02]], roof: [0.34, 0.72] } },
  hatch: { ...SPORT, name: '라이벌: 해치', paint: 0x25a05a, stripe: 0, roof: 0x1b1d1f, tail: 'tall', len: 4.0, wid: 1.82, mass: 1250, axles: [1.25, -1.25], square: 0.8, hatchWing: true,
    w: [[0, 0.84], [0.1, 0.91], [0.5, 0.89], [0.85, 0.9], [1, 0.68]],
    top: [[0, 0.98], [0.3, 0.98], [0.6, 0.95], [0.85, 0.84], [1, 0.62]], shoulder: [[0, 0.84], [0.5, 0.8], [0.85, 0.7], [1, 0.5]],
    cabin: { from: 0.015, to: 0.7, w: [[0, 0.72], [0.5, 0.79], [1, 0.74]], h: [[0, 0.3], [0.12, 0.44], [0.45, 0.5], [0.66, 0.46], [1, 0.02]], roof: [0.1, 0.7] } },
  gt: { ...SPORT, name: '라이벌: 롱노즈', paint: 0xe9ecee, stripe: 0xc8242b, tail: 'round', len: 4.75, wid: 1.94, mass: 1550,
    top: [[0, 0.78], [0.1, 0.86], [0.3, 0.9], [0.55, 0.88], [0.85, 0.76], [1, 0.48]], shoulder: [[0, 0.64], [0.2, 0.78], [0.5, 0.7], [0.85, 0.62], [1, 0.38]],
    cabin: { from: 0.08, to: 0.52, w: [[0, 0.52], [0.4, 0.74], [1, 0.72]], h: [[0, 0.03], [0.4, 0.33], [0.6, 0.4], [0.75, 0.37], [1, 0.02]], roof: [0.42, 0.76] } },
  muscle: { ...SPORT, name: '라이벌: 머슬', paint: 0x7a2fa0, stripe: 0x1b1d1f, tail: 'six', len: 4.85, wid: 2.0, mass: 1650, wing: 0.24, square: 1, scoop: true,
    w: [[0, 0.95], [0.1, 0.99], [0.5, 0.94], [0.85, 0.97], [1, 0.86]],
    top: [[0, 1.0], [0.2, 1.02], [0.5, 0.98], [0.9, 0.92], [1, 0.82]], shoulder: [[0, 0.88], [0.2, 0.9], [0.5, 0.82], [0.9, 0.8], [1, 0.68]],
    cabin: { from: 0.18, to: 0.62, w: [[0, 0.68], [0.5, 0.78], [1, 0.76]], h: [[0, 0.02], [0.3, 0.3], [0.45, 0.38], [0.7, 0.36], [1, 0.02]], roof: [0.32, 0.74] } },
};
const SEDAN = { len: 4.7, wid: 1.84, mass: 1500, base: 0.2, arch: 0.39, crown: 0.015, square: 0.9, axles: [1.42, -1.4], track: 0.78,
  w: [[0, 0.84], [0.08, 0.91], [0.5, 0.92], [0.88, 0.9], [1, 0.72]], top: [[0, 1.0], [0.2, 1.02], [0.5, 0.97], [0.85, 0.9], [1, 0.72]], shoulder: [[0, 0.86], [0.5, 0.84], [0.85, 0.76], [1, 0.56]],
  cabin: { from: 0.13, to: 0.73, w: [[0, 0.7], [0.5, 0.8], [1, 0.75]], h: [[0, 0.02], [0.24, 0.42], [0.45, 0.5], [0.68, 0.45], [1, 0.02]], roof: [0.22, 0.7], pillar: 0.45 } };
Object.assign(KINDS, {
  sedan: { ...SEDAN, name: '승용차', paints: [0xd9dde0, 0x3a4046, 0x6c7f92, 0x8d2f33, 0xf4f5f5], tail: 'pair' },
  taxi: { ...SEDAN, name: '택시', paints: [0xee7d1a], tail: 'pair', taxi: true },
  van: { ...SEDAN, name: '승합차', len: 5.1, wid: 1.96, mass: 2200, paints: [0xf0f1ef, 0x9aa7b0, 0x2c3338], tail: 'tall', axles: [1.6, -1.55],
    w: [[0, 0.93], [0.06, 0.97], [0.5, 0.98], [0.88, 0.96], [1, 0.8]], top: [[0, 1.12], [0.6, 1.1], [0.85, 1.02], [1, 0.8]], shoulder: [[0, 0.94], [0.6, 0.92], [0.85, 0.84], [1, 0.6]],
    cabin: { from: 0.01, to: 0.86, w: [[0, 0.88], [0.5, 0.91], [1, 0.82]], h: [[0, 0.72], [0.1, 0.86], [0.6, 0.86], [0.74, 0.74], [1, 0.02]], roof: [0.03, 0.72], pillar: 0.36 } },
  truck: { name: '트럭', len: 9.6, wid: 2.5, mass: 9000, paints: [0x2f62ad, 0x3f8f6b, 0xb8bec3], big: true },
  bus: { name: '버스', len: 11.2, wid: 2.52, mass: 11000, paints: [0x2a70c0, 0x3f9a4e, 0xd23a34], big: true },
});

/** A point on the rounded tail, x from -1 to 1 of the car's width: [x, z, turn]. */
function tailAt(c, x) {
  const w = curve(c.w), L = c.len, px = x * c.wid / 2, z = q => { let t = 0; while (t < 0.16 && w(t) < Math.abs(q)) t += 0.002; return L / 2 - t * L; }, e = 0.03, s = Math.sign(px) || 1; return [px, z(px), Math.abs(px) < w(0) ? 0 : s * Math.atan2(z(px - s * e) - z(px), e)];
}
function lamps(b, c, L) { // tail lamps by style; built as its own mesh so braking can light it
  const z = L / 2 + 0.012, w = c.wid / 2, on = 0xffffff, y = c.big ? 0.95 : curve(c.shoulder)(0) - 0.02;
  if (c.tail === 'bar') { // a thin line of light wrapped round the tail, a hook at each corner
    for (let i = -17; i <= 17; i++) { const x = i / 17.5, [px, pz, a] = tailAt(c, x * 0.965); part(b, 'box', px, y + 0.02 + 0.03 * x * x, pz + 0.012, 0.062, 0.03 + 0.022 * Math.abs(x), 0.03, on, 0, a); if (Math.abs(i) > 9 && Math.abs(i) < 17) part(b, 'box', px, y - 0.052 + 0.03 * x * x, pz + 0.012, 0.062, 0.02, 0.03, on, 0, a); }
  }
  else if (c.tail === 'dots') for (const k of [-1, 1]) for (let i = 0; i < 3; i++) part(b, 'tyre', k * (w * 0.82 - i * 0.16), y, z, 0.06, 0.03, 0.06, on, Math.PI / 2);
  else if (c.tail === 'round') for (const k of [-1, 1]) for (let i = 0; i < 2; i++) part(b, 'tyre', k * (w * 0.76 - i * 0.24), y, z, 0.095, 0.03, 0.095, on, Math.PI / 2);
  else if (c.tail === 'six') for (const k of [-1, 1]) for (let i = 0; i < 3; i++) part(b, 'box', k * (w * 0.84 - i * 0.15), y - 0.02, z, 0.1, 0.18, 0.03, on);
  else if (c.tail === 'tall') for (const k of [-1, 1]) part(b, 'box', k * w * 0.86, y + 0.02, z - 0.01, 0.15, 0.34, 0.05, on);
  else if (c.big) for (const k of [-1, 1]) part(b, 'box', k * (w - 0.24), y - 0.32, z, 0.34, 0.16, 0.05, on);
  else for (const k of [-1, 1]) part(b, 'box', k * w * 0.72, y, z, 0.4, 0.13, 0.04, on);
  if (!c.big && c.cabin) part(b, 'box', 0, curve(c.top)(0) + 0.012, L / 2 - 0.1, 0.4, 0.02, 0.05, on);
}

const plateTex = new Map();
function plate(text, dark) {
  const k = text + dark; if (plateTex.has(k)) return plateTex.get(k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = dark ? '#f2c230' : '#f7f8f8'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#22262a'; g.lineWidth = 5; g.strokeRect(4, 4, 248, 56);
  g.fillStyle = '#16181a'; g.font = "bold 44px 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshLambertMaterial({ map: t }); plateTex.set(k, m); return m;
}

const carGeo = new Map();
const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.12, envMapIntensity: 0.9, side: THREE.DoubleSide });
const playerMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.15, side: THREE.DoubleSide });
const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.5 });
const hot = (r, g, b) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); return m; }; // brighter than white, so it blooms
const LAMP = { mine: hot(3.2, 0.06, 0.03), mineOn: hot(9, 0.5, 0.3), off: hot(1.5, 0.04, 0.03), on: hot(6, 0.25, 0.18), amber: hot(5, 2.0, 0.15) };

/** One vehicle: { group, body (leans), tail, left, right (indicators), wheels }. */
function makeCar(kind, paintIndex = 0) {
  const c0 = KINDS[kind], c = { ...c0, paint: c0.paints ? c0.paints[paintIndex % c0.paints.length] : c0.paint }, key = kind + c.paint, L = c.len;
  if (!carGeo.has(key)) {
    const b = new Builder(), t = new Builder(), l = new Builder(), r = new Builder(), ws = [];
    if (c.big) (kind === 'truck' ? truckBody : busBody)(b, c, ws); else {
      carBody(b, c); for (const z of c.axles) for (const k of [-1, 1]) ws.push([k * c.track, WHEEL_R, z, 0.26, WHEEL_R]);
      const y = curve(c.shoulder)(0), w = c.wid / 2, z = L / 2, W = curve(c.w)(0);
      if (c.tail !== 'bar') part(b, 'box', 0, c.base + 0.13, z - 0.02, W * 1.72, 0.24, 0.1, TRIM); // bumper base
      if (c.tail === 'bar') {
        for (let i = -14; i <= 14; i++) { const [px, pz, a] = tailAt(c, i / 14.6 * 0.96); part(b, 'box', px, y - 0.02 + 0.03 * (i / 14.6) ** 2, pz - 0.004, 0.09, 0.15, 0.02, 0x0f1114, 0, a); part(b, 'box', px * 0.93, c.base + 0.1, pz - 0.015, 0.1, 0.22, 0.06, TRIM, 0, a); }
        for (let i = -2; i <= 2; i++) part(b, 'box', i * 0.24 + 0.0, c.base + 0.1, z - 0.02, 0.02, 0.12, 0.05, 0x2a2d31); part(b, 'box', 0, c.base + 0.33, z + 0.004, 0.62, 0.17, 0.02, 0x3a0509);
        for (const k of [-1, 1]) part(b, 'box', k * 0.62, c.base + 0.24, z - 0.012, 0.16, 0.025, 0.02, 0x7a0a10);
      } else if (c.tail === 'dots') { part(b, 'box', 0, y - 0.01, z - 0.01, W * 1.8, 0.21, 0.03, 0x14161a); for (let i = -2; i <= 2; i++) part(b, 'box', i * 0.22, c.base + 0.07, z + 0.02, 0.025, 0.17, 0.2, 0x26292d); part(b, 'box', 0, c.base + 0.02, z + 0.02, W * 1.5, 0.025, 0.22, 0x26292d); }
      else part(b, 'box', 0, y, z - 0.008, W * 1.5, 0.13, 0.02, 0x1c1f23);
      for (const k of c.tail === 'bar' ? [-0.17, 0.17] : [-0.55, 0.55]) { part(b, 'tyre', k, c.base + 0.13, z + 0.04, 0.062, 0.12, 0.062, 0xb9c0c5, Math.PI / 2); part(b, 'tyre', k, c.base + 0.13, z + 0.045, 0.045, 0.125, 0.045, 0x08090a, Math.PI / 2); }
      for (const k of [-1, 1]) { // mirrors, head lamps
        const mz = L / 2 - (c.cabin.to - 0.075) * L, my = curve(c.top)(c.cabin.to - 0.05) + 0.13; part(b, 'box', k * (w - 0.02), my, mz, 0.18, 0.1, 0.09, c.paint, 0, k * 0.2); part(b, 'box', k * (w - 0.12), my - 0.06, mz, 0.16, 0.03, 0.05, TRIM);
        part(b, 'box', k * w * 0.62, curve(c.top)(0.95) - 0.1, -L / 2 + 0.16, 0.36, 0.08, 0.2, 0xf4f8fa, 0.3, -k * 0.5);
      }
      if (c.lip) part(b, 'box', 0, curve(c.top)(0.045) + 0.035, z - 0.17, 1.3, 0.022, 0.13, c.paint, 0.28);
      if (c.lip) for (let i = 0; i < 5; i++) part(b, 'box', 0, curve(c.top)(0.1 + i * 0.022) + 0.035 + i * 0.002, z - (0.07 + i * 0.018) * L, 0.8 - i * 0.03, 0.012, 0.03, 0x25282c, 0.1); // engine louvres
      if (c.lip) for (const k of [-1, 1]) part(b, 'box', k * (w - 0.066), 0.6, z - 0.37 * L, 0.05, 0.13, 0.34, 0x14161a, -0.25, k * 0.1); // side intakes
      if (c.duck) part(b, 'box', 0, curve(c.top)(0) + 0.05, z - 0.06, W * 1.7, 0.04, 0.2, c.paint, 0.35);
      if (c.wing) { const h = curve(c.top)(0.03) + c.wing; part(b, 'box', 0, h, z - 0.12, c.wid * 0.92, 0.04, 0.34, 0x1b1d1f, 0.12); for (const k of [-1, 1]) { part(b, 'box', k * c.wid * 0.46, h - 0.03, z - 0.12, 0.03, 0.18, 0.4, c.paint); part(b, 'box', k * 0.5, h - c.wing / 2, z - 0.16, 0.04, c.wing, 0.14, 0x1b1d1f); } }
      if (c.hatchWing) part(b, 'box', 0, 1.41, z - 0.06, 1.3, 0.05, 0.34, 0x1b1d1f, 0.1);
      if (c.scoop) part(b, 'box', 0, 1.02, -L * 0.24, 0.6, 0.12, 0.7, 0x1b1d1f, -0.06);
      if (c.taxi) { part(b, 'box', 0, 1.55, 0.1, 0.62, 0.17, 0.24, 0xf7f4e6); part(b, 'box', 0, 1.47, 0.1, 0.68, 0.04, 0.28, TRIM); }
      if (kind === 'van') { part(b, 'box', 0, 1.02, z + 0.005, 1.5, 0.03, 0.02, 0x8d969c); part(b, 'box', 0, 2.0, z - 0.8, 1.5, 0.03, 0.04, 0x6b767d); part(b, 'box', 0, 2.0, z - 2.2, 1.5, 0.03, 0.04, 0x6b767d); }
    }
    lamps(t, c, L); const y = c.big ? 0.95 : curve(c.shoulder)(0) - 0.12, bw = c.big ? c.wid / 2 - 0.55 : c.wid * 0.36;
    for (const [q, k] of [[l, -1], [r, 1]]) { part(q, 'box', k * bw, c.big ? y - 0.32 : y, L / 2 + 0.03, 0.2, 0.09, 0.04, 0xffffff); part(q, 'box', k * (c.wid / 2 - (c.big ? 0 : 0.05)), 0.75, -L / 2 + 0.9, 0.05, 0.09, 0.2, 0xffffff); }
    const all = new Builder(); for (const q of ws) wheel(all, ...q); const one = new Builder(); if (!c.big) { wheel(one, 0.001, 0, 0, 0.26); }
    carGeo.set(key, { body: b.build(), tail: t.build(), left: l.build(), right: r.build(), wheels: all.build(), one: one.build(), at: ws });
  }
  const g = carGeo.get(key), group = new THREE.Group(), body = new THREE.Group(); group.add(body); group.rotation.order = 'YXZ';
  const add = (geo, mat, to = body) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; };
  const skin = add(g.body, kind === 'player' ? playerMat : paintMat); skin.castShadow = true; skin.receiveShadow = kind !== 'player';
  const car = { kind, cfg: c, group, body, tail: add(g.tail, LAMP.off), left: add(g.left, LAMP.amber), right: add(g.right, LAMP.amber), wheels: [] }; car.left.visible = car.right.visible = false;
  if (c.paints) { const m = add(g.wheels, wheelMat, group); m.castShadow = true; } else for (const [x, y, z] of g.at) { const hub = new THREE.Group(); hub.position.set(x, y, z); if (x < 0) hub.rotation.y = Math.PI; group.add(hub); const m = add(g.one, wheelMat, hub); m.castShadow = true; car.wheels.push({ hub, spin: m, front: z < 0, side: Math.sign(x) }); }
  const p = add(new THREE.PlaneGeometry(0.52, 0.13), plate(kind === 'player' ? '강변 1' : ['솔 27', '한 81', '물 34', '별 56'][paintIndex % 4], c.big || c.taxi)); p.position.set(0, c.big ? 0.62 : c.base + (c.tail === 'bar' ? 0.335 : 0.3), L / 2 + 0.045);
  if (c.taxi) { const s = add(new THREE.PlaneGeometry(0.56, 0.14), plate('택시', false)); s.position.set(0, 1.55, 0.225); }
  return car;
}

function truckBody(b, c, ws) { // cab, box, stripes on the doors
  const L = c.len, z = L / 2;
  part(b, 'box', 0, 2.2, z - 3.45, 2.5, 2.7, 6.9, c.paint); part(b, 'box', 0, 3.58, z - 3.45, 2.54, 0.08, 6.94, 0xdfe4e6); part(b, 'box', 0, 0.86, z - 3.45, 2.5, 0.12, 6.94, 0x9aa3a9);
  for (const k of [-1, 1]) { part(b, 'box', k * 1.235, 2.2, z + 0.01, 0.07, 2.74, 0.05, 0xdfe4e6); part(b, 'box', k * 0.62, 2.2, z + 0.015, 1.12, 2.5, 0.03, c.paint); for (const h of [0.25, 0.9]) part(b, 'box', k * h, 2.2, z + 0.045, 0.045, 2.5, 0.04, 0xcfd5d9); for (let i = 0; i < 3; i++) part(b, 'box', k * 1.2, 1.3 + i * 0.9, z + 0.04, 0.16, 0.12, 0.05, 0xcfd5d9);
    for (let i = 0; i < 7; i++) part(b, 'box', k * 1.256, 2.2, z - 0.5 - i * 0.98, 0.02, 2.5, 0.06, 0xdfe4e6); }
  part(b, 'box', 0, 2.2, z + 0.035, 0.05, 2.6, 0.03, 0x20262c);
  for (let i = 0; i < 8; i++) part(b, 'box', -1.05 + i * 0.3, 0.8, z + 0.03, 0.3, 0.13, 0.04, i % 2 ? 0xf4f5f5 : 0xd0232a);
  part(b, 'box', 0, 0.48, z - 0.12, 2.3, 0.14, 0.1, 0x59646b); part(b, 'box', 0, 0.7, 0.2, 0.9, 0.24, L - 0.8, 0x2b3035);
  part(b, 'box', 0, 1.5, -z + 1.1, 2.35, 1.9, 2.1, 0xf0f2f2); part(b, 'box', 0, 2.05, -z + 0.12, 2.15, 0.8, 0.2, GLASS); part(b, 'box', 0, 2.52, -z + 1.25, 2.25, 0.2, 1.7, 0xe2e6e8); part(b, 'box', 0, 0.62, -z + 0.12, 2.35, 0.36, 0.24, 0x59646b);
  for (const k of [-1, 1]) { part(b, 'box', k * 1.18, 1.95, -z + 0.9, 0.03, 0.6, 1.0, GLASS); part(b, 'box', k * 1.42, 1.9, -z + 0.2, 0.22, 0.5, 0.1, 0x22272b); part(b, 'box', k * 1.1, 0.62, 0.4, 0.06, 0.4, 3.2, 0x9aa3a9); }
  for (const a of [z - 1.5, z - 2.65, -z + 1.35]) for (const k of [-1, 1]) ws.push([k * 1.02, 0.5, a, 0.42, 0.5]);
}
function busBody(b, c, ws) { // a city bus: big rear window, vents, roof units
  const L = c.len, z = L / 2, P = c.paint;
  part(b, 'box', 0, 1.75, 0, 2.5, 2.6, L, P); part(b, 'box', 0, 0.62, 0, 2.52, 0.5, L + 0.02, 0xe8ebec); part(b, 'box', 0, 3.1, 0, 2.3, 0.14, L - 0.3, 0xf0f2f2); part(b, 'box', 0, 3.27, -1.6, 1.7, 0.26, 2.6, 0xdde2e4); part(b, 'box', 0, 3.27, 2.4, 1.7, 0.26, 2.0, 0xdde2e4);
  part(b, 'box', 0, 2.3, z + 0.01, 2.1, 0.95, 0.04, GLASS); part(b, 'box', 0, 2.92, z + 0.02, 1.7, 0.2, 0.04, 0x15181b); part(b, 'box', 0, 2.92, z + 0.045, 0.8, 0.12, 0.02, 0xffb02e);
  for (let i = 0; i < 6; i++) part(b, 'box', 0, 1.12 + i * 0.09, z + 0.015, 1.5, 0.04, 0.04, 0x23282c); part(b, 'box', 0, 0.42, z, 2.4, 0.2, 0.14, 0x3a4147); part(b, 'box', 0, 1.8, -z, 2.3, 1.7, 0.06, GLASS);
  for (const k of [-1, 1]) for (let i = 0; i < 7; i++) part(b, 'box', k * 1.255, 2.25, z - 1.1 - i * 1.5, 0.02, 0.95, 1.32, GLASS);
  for (const a of [z - 2.6, -z + 2.5]) for (const k of [-1, 1]) ws.push([k * 1.06, 0.48, a, 0.4, 0.48]);
}
