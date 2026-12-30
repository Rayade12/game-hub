// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2026-12-30
// The course: a centre line (curvature, height) and everything standing along it.
// Everything on the road lives in track coordinates: s metres along, x metres right of centre.
'use strict';

/** Seeded numbers for looks only (where a tree stands); play never reads these. */
function lookRng(a) {
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const TRACK = (() => {
  const LANE = 3.5, HALF = 8.9, FINISH = 6000, S0 = -160, S1 = 6640, DS = 4;
  // [length, radius (+ right, - left, 0 straight), climb in m, zone]
  const SEGS = [
    [160 + 340, 0, 0, 'city'], [260, 700, 0, 'city'], [120, 0, 0, 'city'], [260, -560, 1, 'city'], [220, 0, 1, 'city'], [300, 460, 0, 'city'],
    [200, 0, 0, 'deck'], [200, -380, 0, 'deck'], [200, 0, 0, 'deck'],
    [120, 0, -1, 'tunnel'], [330, 480, -3, 'tunnel'], [200, 0, 4, 'tunnel'],
    [100, 0, 3, 'bridge'], [350, 0, 10, 'bridge'], [350, 0, -4, 'bridge'], [100, 0, 0, 'bridge'],
    [140, 0, 3, 'hill'], [170, -190, 6, 'hill'], [60, 0, 2, 'hill'], [150, 125, 5, 'hill'], [90, 0, 3, 'hill'], [140, -105, 5, 'hill'],
    [70, 0, 2, 'hill'], [170, 150, 3, 'hill'], [120, 0, 0, 'hill'], [130, -92, -4, 'hill'], [60, 0, -2, 'hill'], [140, 100, -6, 'hill'],
    [100, 0, -5, 'hill'], [160, -165, -8, 'hill'], [100, 0, -5, 'hill'],
    [200, 420, -5, 'goal'], [350, 0, -2, 'goal'], [640, 0, 0, 'goal'],
  ];
  const N = Math.floor((S1 - S0) / DS) + 1;
  const px = new Float64Array(N), py = new Float64Array(N), pz = new Float64Array(N), th = new Float64Array(N), kk = new Float64Array(N), gr = new Float64Array(N);
  const zoneOf = new Array(N), raw = new Float64Array(N), rawG = new Float64Array(N);
  { let s = S0, i = 0;
    for (const [len, R, up, z] of SEGS) { const e = s + len; while (i < N && S0 + i * DS < e) { raw[i] = R ? 1 / R : 0; rawG[i] = up / len; zoneOf[i] = z; i++; } s = e; }
    while (i < N) { zoneOf[i++] = 'goal'; } }
  const smooth = (src, dst, w) => { for (let i = 0; i < N; i++) { let a = 0, n = 0; for (let j = -w; j <= w; j++) { const q = i + j; if (q >= 0 && q < N) { a += src[q]; n++; } } dst[i] = a / n; } };
  smooth(raw, kk, 7); smooth(rawG, gr, 12); // bends ease in over ~56 m, slopes over ~100 m
  for (let i = 1; i < N; i++) {
    th[i] = th[i - 1] + (kk[i] + kk[i - 1]) / 2 * DS;
    const m = (th[i] + th[i - 1]) / 2;
    px[i] = px[i - 1] + Math.sin(m) * DS; pz[i] = pz[i - 1] - Math.cos(m) * DS; py[i] = py[i - 1] + (gr[i] + gr[i - 1]) / 2 * DS;
  }
  const idx = s => { const f = Math.max(0, Math.min(N - 1.001, (s - S0) / DS)); return f; };
  const at = (arr, s) => { const f = idx(s), i = f | 0, t = f - i; return arr[i] + (arr[i + 1] - arr[i]) * t; };
  /** The centre line at s: position, heading th, slope gr, curvature k (+ bends right). */
  const frame = (s, o = {}) => { o.x = at(px, s); o.y = at(py, s); o.z = at(pz, s); o.th = at(th, s); o.gr = at(gr, s); o.k = at(kk, s); return o; };
  const tmp = {};
  /** World position of (s, x) at height h over the road, written into v. */
  const point = (s, x, h, v) => { const f = frame(s, tmp); v.x = f.x + Math.cos(f.th) * x; v.y = f.y + h; v.z = f.z + Math.sin(f.th) * x; return v; };
  const zone = s => zoneOf[idx(s) | 0];
  const span = name => { let a = null, b = 0; for (let i = 0; i < N; i++) if (zoneOf[i] === name) { if (a === null) a = S0 + i * DS; b = S0 + i * DS; } return [a, b]; };
  const lanes = [-1.5, -0.5, 0.5, 1.5].map(n => n * LANE);
  // Bends worth a warning: where the curvature peaks above 1/260.
  const bends = [];
  for (let i = 1; i < N - 1; i++) {
    if (Math.abs(kk[i]) > 1 / 260 && Math.abs(kk[i - 1]) <= 1 / 260) {
      let j = i, m = 0; while (j < N && Math.abs(kk[j]) > 1 / 260) { if (Math.abs(kk[j]) > Math.abs(m)) m = kk[j]; j++; }
      bends.push({ s: S0 + i * DS, end: S0 + j * DS, k: m });
    }
  }
  return { LANE, HALF, FINISH, S0, S1, DS, lanes, frame, point, zone, span, bends, k: s => at(kk, s) };
})();

/** Collects coloured triangles; one builder becomes one mesh, so one draw call. */
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  tri(a, b, c, col, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); }
    if (uv) this.u.push(...uv); else this.u.push(0, 0, 0, 0, 0, 0);
  }
  /** Corners in order around the face; the front is where they run anticlockwise. */
  quad(a, b, c, d, col, uv) {
    this.tri(a, b, c, col, uv && [...uv[0], ...uv[1], ...uv[2]]); this.tri(a, c, d, col, uv && [...uv[0], ...uv[2], ...uv[3]]);
  }
  /** tip: the colour at the shape's top, blending down to col (snow on a branch). */
  geo(g, m, col, tip) {
    const P = g.attributes.position, Q = g.attributes.normal, nm = Builder.nm.getNormalMatrix(m), v = Builder.v;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Q, i).applyNormalMatrix(nm); this.n.push(v.x, v.y, v.z);
      const t = tip ? Math.max(0, Math.min(1, (P.getY(i) + 0.5) / (g === SHAPE.ball ? 1.1 : 1))) : 0; if (tip) this.c.push(col.r + (tip.r - col.r) * t, col.g + (tip.g - col.g) * t, col.b + (tip.b - col.b) * t); else this.c.push(col.r, col.g, col.b); this.u.push(0, 0);
    }
  }
  get empty() { return this.p.length === 0; }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2));
    return g;
  }
}
Builder.nm = new THREE.Matrix3(); Builder.v = new THREE.Vector3();
const COL = (() => { const m = new Map(); return h => { let c = m.get(h); if (!c) m.set(h, c = new THREE.Color(h)); return c; }; })();
const SHAPE = {
  box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed(),
  cone: new THREE.ConeGeometry(1, 1, 7).toNonIndexed(),
  twig: new THREE.CylinderGeometry(0.55, 1, 1, 3, 1, true).toNonIndexed(),
  ball: new THREE.IcosahedronGeometry(1, 1),
};

/** Builds the whole course into `scene`; returns what the game animates. */
function buildWorld(scene, lookSeed) {
  const T = TRACK, R = lookRng(lookSeed), CH = 240, chunks = new Map();
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.color.setScalar(3.2);
  const flat = snowy(new THREE.MeshLambertMaterial({ vertexColors: true })), lampSpots = [];
  const chunk = (s, kind) => { const k = kind + Math.floor((s - T.S0) / CH); let b = chunks.get(k); if (!b) { b = new Builder(); b.kind = kind; chunks.set(k, b); } return b; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), fr = {};
  /** A shape standing on (s, x), its base h over the road, turned with the road plus yaw. */
  const put = (shape, s, x, h, sx, sy, sz, col, o = {}) => {
    T.frame(s, fr); P.set(fr.x + Math.cos(fr.th) * x, (o.abs ? 0 : fr.y) + h + (o.mid ? 0 : sy / 2), fr.z + Math.sin(fr.th) * x);
    E.set(o.pitch || 0, -(fr.th + (o.yaw || 0)), o.roll || 0, 'YXZ'); Q.setFromEuler(E); S.set(sx, sy, sz); M.compose(P, Q, S);
    chunk(s, o.kind || 'flat').geo(SHAPE[shape], M, COL(col), o.tip ? COL(o.tip) : null);
  };
  const pt = (s, x, h) => { const v = T.point(s, x, h, P); return [v.x, v.y, v.z]; };
  /** A beam between two points in track coordinates. */
  const beam = (a, b, w, col, s) => {
    const p = new THREE.Vector3(...pt(...a)), q = new THREE.Vector3(...pt(...b)), d = q.clone().sub(p), l = d.length();
    Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); M.compose(p.add(q).multiplyScalar(0.5), Q, S.set(w, l, w)); chunk(s, 'flat').geo(SHAPE.box, M, COL(col));
  };
  /** Strips along the road from a cross-section [[x, h], ...] listed left to right (seen from above). */
  const strip = (s0, s1, prof, cols, o = {}) => {
    const d = o.step || T.DS * 2;
    for (let s = s0; s < s1 - 0.01; s += d) {
      const e = Math.min(s1, s + d), A = typeof prof === 'function' ? prof(s) : prof, B = typeof prof === 'function' ? prof(e) : prof, b = chunk(s, o.kind || 'flat');
      const C = typeof cols === 'function' ? cols(s) : cols;
      for (let i = 0; i < A.length - 1; i++) {
        const c = COL(Array.isArray(C) ? C[i % C.length] : C);
        b.quad(pt(s, ...A[i]), pt(s, ...A[i + 1]), pt(e, ...B[i + 1]), pt(e, ...B[i]), c);
      }
    }
  };

  // ---- Road surface -----------------------------------------------------------------------
  const roadTex = roadTexture(lookRng(5)), roads = [], roadMat = wetRoad(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, metalness: 0, envMapIntensity: 0.3 }), [[T.span('tunnel')[0] - 6, T.span('tunnel')[1] + 8, 8]]);
  const ribbon = (x0, x1, h, tex, vLen, u0, u1) => {
    const g = new THREE.Group(), mat = roadMat;
    for (let c = T.S0; c < T.S1; c += 320) {
      const p = [], n = [], u = [], ix = []; let k = 0;
      for (let s = c; s <= Math.min(T.S1, c + 320); s += T.DS) {
        const a = pt(s, x0, h), b = pt(s, x1, h); p.push(...a, ...b); n.push(0, 1, 0, 0, 1, 0); u.push(u0, s / vLen, u1, s / vLen);
        if (k) ix.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); k += 2;
      }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); const m = new THREE.Mesh(G, mat); m.receiveShadow = true; g.add(m);
    }
    scene.add(g); roads.push(g);
  };
  ribbon(-9.1, 9.1, 0, roadTex, 20, 0, 1);
  const [tun0, tun1] = T.span('tunnel'), [br0, br1] = T.span('bridge'), [hill0, hill1] = T.span('hill'), [deck0, deck1] = T.span('deck');
  ribbon(-28.2, -10, -0.02, roadTex, 20, 1, 0);

  // ---- Land on both sides: profiles blend from zone to zone -----------------------------------
  const RIGHT = {
    city: [[9.1, 0], [13, -0.3], [21, -4.5], [34, -9], [50, -12], [80, -14]], deck: [[9.1, 0], [13, -0.3], [21, -4.5], [34, -9], [50, -12], [80, -14]],
    tunnel: [[9.7, -0.1], [10.6, 8.5], [20, 17], [42, 30], [70, 34], [110, 20]], bridge: [[9.7, -0.1], [9.9, -1.6], [10, -30], [11, -30], [12, -30], [13, -30]],
    hill: [[9.1, 0], [12, -0.4], [19, -5], [33, -14], [54, -26], [80, -50]], goal: [[9.1, 0], [14, -0.1], [30, 0], [60, 0.5], [130, 1], [320, 1]],
  };
  const LEFT = {
    city: [[-28.2, -0.05], [-32, 0.1], [-60, 0.2], [-110, 0.3], [-200, 1], [-340, 2]], deck: [[-28.2, -0.05], [-32, 0.1], [-60, 0.2], [-110, 2], [-200, 12], [-300, 20]],
    tunnel: [[-9.7, -0.1], [-10.6, 8.5], [-20, 17], [-42, 30], [-70, 34], [-130, 26]], bridge: [[-28.2, -0.1], [-28.4, -1.6], [-28.5, -30], [-29, -30], [-30, -30], [-31, -30]],
    hill: [[-28.2, -0.05], [-31, 0.6], [-36, 9], [-46, 19], [-60, 27], [-78, 30]], goal: [[-28.2, -0.05], [-32, 0], [-50, 0], [-80, 0.5], [-150, 1], [-320, 1]],
  };
  const SNOW = SCENE.land.snow, ROCK = SCENE.land.rock, [PA, PB] = SCENE.land.pavement, [BA, BB] = SCENE.land.bank;
  const CR = { city: [SNOW[1], SNOW[0], SNOW[2], BA, BB], deck: [SNOW[1], SNOW[0], SNOW[2], BA, BB], tunnel: [0x6d6a70, ...SNOW], bridge: [0x8f969b, 0x6f767d, 0x6f767d, 0x6f767d, 0x6f767d], hill: [SNOW[0], ...SNOW], goal: [SNOW[0], ...SNOW] };
  const CL = { city: [PA, PB, SNOW[1], SNOW[2], SNOW[3]], deck: [PA, SNOW[1], SNOW[1], SNOW[2], SNOW[3]], tunnel: CR.tunnel, bridge: CR.bridge, hill: [SNOW[0], ROCK, SNOW[2], SNOW[1], SNOW[3]], goal: CR.goal };
  const HARD = new Set(['tunnel', 'bridge']); // these start and end at a wall, not a slope
  const blend = (tab, s) => {
    const a = tab[T.zone(s)], w = 44, zb = T.zone(s + w), za = T.zone(s);
    if (za === zb || HARD.has(za) || HARD.has(zb)) return a;
    let d = 0; while (d < w && T.zone(s + d) === za) d += 4; const t = 1 - d / w, b = tab[zb];
    return a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
  };
  for (const [z0, z1] of [[T.S0, tun0], [tun0, tun1], [tun1 + T.DS, br1 + T.DS], [br1 + T.DS, T.S1 - 8]]) {
    strip(z0, z1, s => blend(RIGHT, Math.min(s, z1 - 0.5)), s => CR[T.zone(s)]);
    strip(z0, z1, s => blend(LEFT, Math.min(s, z1 - 0.5)).slice().reverse(), s => CL[T.zone(s)].slice().reverse());
  }

  const cone = (s, x, h) => { // the lamp's light in the air
    const b = chunk(s, 'beam'), n = 12, c0 = [0.34, 0.24, 0.13], o = pt(s, x, h), g = pt(s, x + 0.6, 0.1);
    for (let i = 0; i < n; i++) { const A = i / n * Math.PI * 2, B = (i + 1) / n * Math.PI * 2, P1 = [A, B].map(a => [o[0] + Math.cos(a) * 0.3, o[1], o[2] + Math.sin(a) * 0.3]), P2 = [A, B].map(a => [g[0] + Math.cos(a) * 3.6, g[1], g[2] + Math.sin(a) * 3.6]);
      for (const [v, a, k] of [[P1[0], A, 1], [P2[0], A, 0], [P2[1], B, 0], [P1[0], A, 1], [P2[1], B, 0], [P1[1], B, 1]]) { b.p.push(...v); b.n.push(Math.cos(a), 0.3, Math.sin(a)); b.c.push(c0[0] * k, c0[1] * k, c0[2] * k); b.u.push(0, 0); } }
  };
  // ---- Barriers, lamps ------------------------------------------------------------------------
  const inTun = s => s >= tun0 - 1 && s <= tun1 + 1, inBr = s => s >= br0 && s <= br1 + 4, inHill = s => s > hill0 && s < hill1;
  const wall = [[-9.75, 0], [-9.6, 0.35], [-9.45, 0.95], [-9.2, 0.95], [-9.02, 0.35], [-8.95, 0]];
  strip(T.S0, tun0, wall, [0xb4b7b6, 0xc3c6c5, 0xd4d7d5, 0xc3c6c5, 0xb4b7b6]); strip(tun1 + 4, T.S1 - 8, wall, [0xb4b7b6, 0xc3c6c5, 0xd4d7d5, 0xc3c6c5, 0xb4b7b6]);
  // Snow lying on the median and ploughed up behind the rail
  for (const [a, b] of [[T.S0, tun0], [tun1 + 8, T.S1 - 8]]) strip(a, b, s => { const h = 0.1 + 0.07 * Math.sin(s * 0.31) + 0.04 * Math.sin(s * 0.83); return [[-9.47, 0.94], [-9.4, 0.96 + h], [-9.25, 0.96 + h], [-9.18, 0.94]]; }, 0xe9eef7);
  for (const [a, b] of [[T.S0, tun0 - 8], [br1 + 6, T.S1 - 8]]) strip(a, b, s => { const h = 0.62 + 0.2 * Math.sin(s * 0.17) + 0.1 * Math.sin(s * 0.53); return [[9.16, 0.02], [9.5, h], [10.4, h * 0.9], [12.6, -0.35]]; }, SCENE.land.kerbSnow);
  const rail = (a, b) => { // two-wave steel rail
    strip(a, b, [[9.0, 0.42], [8.94, 0.52], [9.0, 0.6], [8.94, 0.7], [9.0, 0.8], [9.06, 0.8]], [0xc9d0d4, 0xaab3b9, 0xd5dbde, 0xaab3b9, 0xe2e6e8], { step: 4 });
    for (let s = a; s < b; s += 4) put('box', s, 9.12, 0, 0.12, 0.8, 0.12, 0x8d969c);
  };
  rail(T.S0, tun0); rail(tun1 + 4, br0); rail(br1 + 4, T.S1 - 8);
  strip(br0, br1 + 4, [[8.95, 0], [9.02, 0.4], [9.2, 0.7], [9.45, 0.7], [9.6, 0]], [0xc3c6c5, 0xd4d7d5, 0xdde0de, 0xb4b7b6]);
  for (let s = br0; s < br1; s += 3) put('box', s, 9.35, 0.7, 0.07, 0.7, 0.07, 0x6fa0b4);
  strip(br0, br1 + 4, [[9.28, 1.36], [9.35, 1.44], [9.42, 1.36]], [0x7fb2c6, 0x6fa0b4], { step: 4 });
  // River fence in the city, as on a riverside road
  for (let s = T.S0; s < tun0 - 30; s += 6) { put('box', s, 9.7, 0, 0.08, 2.5, 0.08, 0x59646b); beam([s, 9.7, 2.4], [s + 6, 9.7, 2.4], 0.05, 0x59646b, s); beam([s, 9.7, 1.6], [s + 6, 9.7, 1.6], 0.035, 0x6b767d, s); beam([s, 9.7, 1.0], [s + 6, 9.7, 2.4], 0.03, 0x7b868d, s); }
  for (let s = T.S0 + 20; s < T.S1 - 20; s += 38) {
    if (inTun(s) || inTun(s + 20) || (s > deck0 - 10 && s < deck1 + 10)) continue;
    const dark = 0x6a747b, H = 9.6;
    put('cyl', s, -9.33, 0.9, 0.1, H - 0.9, 0.1, dark);
    for (const k of [-1, 1]) { beam([s, -9.33, H - 0.15], [s, -9.33 + k * 3.3, H + 0.45], 0.1, dark, s); put('box', s, -9.33 + k * 3.7, H + 0.4, 1.1, 0.12, 0.34, 0x59646b); put('box', s, -9.33 + k * 3.7, H + 0.36, 0.9, 0.05, 0.28, 0xffd9a0, { kind: 'glow' }); lampSpots.push(new THREE.Vector3(...pt(s, -9.33 + k * 3.75, H + 0.3))); if (k > 0) cone(s, -9.33 + k * 3.75, H + 0.3); }
  }

  // ---- City ------------------------------------------------------------------------------------
  const facades = [facadeTexture('flat', R), facadeTexture('glass', R)].map(([map, lit]) => new THREE.MeshLambertMaterial({ map, vertexColors: true, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0.6 }));
  const block = (s, x, w, d, h, col, tex, base = 0) => { // a building: windows on four sides, a plain roof
    T.frame(s, fr); const c = Math.cos(fr.th), n = Math.sin(fr.th), ox = fr.x + c * x, oz = fr.z + n * x, y0 = base, y1 = base + h;
    const q = (a, b) => [ox + c * a + n * b, oz + n * a - c * b]; // a right, b ahead
    const k = [q(-w / 2, -d / 2), q(w / 2, -d / 2), q(w / 2, d / 2), q(-w / 2, d / 2)], b = chunk(s, 'face' + tex), v = h / 25.6, u0 = Math.floor(R() * 8) / 8, v0 = Math.floor(R() * 8) / 8;
    for (let i = 0; i < 4; i++) { const p = k[i], r = k[(i + 1) % 4], u = Math.max(0.5, Math.round((i % 2 ? d : w) / 3.2) / 8); b.quad([p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], COL(col), [[u0 + i / 4, v0], [u0 + i / 4 + u, v0], [u0 + i / 4 + u, v0 + v], [u0 + i / 4, v0 + v]]); }
    chunk(s, 'flat').quad([k[0][0], y1, k[0][1]], [k[1][0], y1, k[1][1]], [k[2][0], y1, k[2][1]], [k[3][0], y1, k[3][1]], COL(0xe6ebf5));
    put('box', s, x, y1, w * 0.3, 3, d * 0.35, 0xa9adae, { abs: true });
  };
  const APT = SCENE.city.walls, OFF = SCENE.city.glass, neon = neonTexture(), neonMat = new THREE.MeshBasicMaterial({ map: neon }); neonMat.color.setScalar(2.6);
  const neonAt = (s, x, h, k) => { const i = (R() * 8) | 0, g = new THREE.PlaneGeometry(1.5 * k, 4.4 * k), U = g.attributes.uv; for (let j = 0; j < 4; j++) U.setXY(j, (i + U.getX(j)) / 8, U.getY(j)); const m = new THREE.Mesh(g, neonMat); T.frame(s, fr); T.point(s, x, h, P); m.position.copy(P); m.rotation.y = -fr.th; scene.add(m); };
  let num = 0; const numbers = numberTexture(), numMat = new THREE.MeshLambertMaterial({ map: numbers, transparent: true, side: THREE.DoubleSide });
  for (let s = T.S0 + 10; s < deck1 - 60; s += 34 + R() * 18) {
    if (R() < 0.55) { // apartment blocks, a number high on the end wall
      const h = 38 + R() * 34, x = -52 - R() * 10; block(s, x, 13, 27, h, APT[(R() * APT.length) | 0], 0);
      T.frame(s, fr); const g = new THREE.PlaneGeometry(7, 5), i = num++ % 8, U = g.attributes.uv; for (let j = 0; j < 4; j++) U.setXY(j, (i % 4 + U.getX(j)) / 4, 1 - ((i >> 2) + 1 - U.getY(j)) / 2);
      const m = new THREE.Mesh(g, numMat); T.point(s - 13.65, x, 0, P); m.position.set(P.x, h - 6, P.z); m.rotation.y = -fr.th; scene.add(m);
    } else { const near = -40 - R() * 4; for (let i = 0; i < 3; i++) if (R() < 0.8) neonAt(s - 12.5 - i * 0.05, near + 3.4 - i * 3.2, 7 + R() * 5, 1.7); block(s, near - 9, 16, 20 + R() * 8, 16 + R() * 30, OFF[(R() * OFF.length) | 0], 1); }
    block(s + 12, -100 - R() * 30, 24, 26, 45 + R() * 55, R() < 0.5 ? APT[(R() * APT.length) | 0] : OFF[(R() * OFF.length) | 0], R() < 0.5 ? 0 : 1);
  }
  for (let s = T.S0; s < br1; s += 46 + R() * 30) { if (s > tun0 - 60 && s < br0) continue; block(s, 250 + R() * 60, 22, 30, 24 + R() * 60, APT[(R() * APT.length) | 0], R() < 0.6 ? 0 : 1, -7); }
  const card = (s, x, h, k) => { // a picture of a tree on two crossed boards (SCENE.images.trees)
    const b = chunk(s, 'tree'), o = pt(s, x, h), w = k * 0.45, a = R() * 3, u0 = Math.floor(R() * 4) / 4, f = R() < 0.5; for (const q of [a, a + Math.PI / 2]) { const c = Math.cos(q) * w, d = Math.sin(q) * w, u = f ? [u0 + 0.25, u0] : [u0, u0 + 0.25]; b.quad([o[0] - c, o[1], o[2] - d], [o[0] + c, o[1], o[2] + d], [o[0] + c, o[1] + k, o[2] + d], [o[0] - c, o[1] + k, o[2] - d], COL(0xffffff), [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]]); } };
  const leafy = (s, x, h, k) => { // a bare tree, every branch white with frost
    const b = chunk(s, 'flat'), UP = new THREE.Vector3(0, 1, 0), bark = COL(SCENE.trees.bark), frost = COL(SCENE.trees.frost); if (SCENE.images.trees) { card(s, x, h, 5.5 * k); return; }
    const limb = (p, d, l, r, n) => { const e = p.clone().addScaledVector(d, l); Q.setFromUnitVectors(UP, d); M.compose(p.clone().add(e).multiplyScalar(0.5), Q, S.set(r, l * 1.06, r)); b.geo(SHAPE.twig, M, n > 1 ? bark : frost, n > 2 ? null : frost); if (!n) return;
      const m = n === 3 ? 4 : 3, a0 = R() * 6; for (let i = 0; i < m; i++) { const a = a0 + i / m * Math.PI * 2 + R() * 0.8, w = 0.5 + R() * 0.45, q = d.clone().add(new THREE.Vector3(Math.cos(a) * w, 0.12, Math.sin(a) * w)).normalize(); limb(p.clone().addScaledVector(d, l * (n === 3 ? 0.72 + 0.28 * i / m : 0.55 + 0.45 * i / m)), q, l * (n === 3 ? 0.62 : 0.68), r * 0.55, n - 1); } };
    limb(T.point(s, x, h, new THREE.Vector3()), new THREE.Vector3((R() - 0.5) * 0.12, 1, (R() - 0.5) * 0.12).normalize(), 2.7 * k, 0.15 * k, 3); };
  const pine = (s, x, h, k) => { if (SCENE.images.trees) { card(s, x, h, 6.5 * k); return; } put('cyl', s, x, h, 0.17 * k, 1.5 * k, 0.17 * k, 0x3a3038); const c = SCENE.trees.pines[(R() * 3) | 0]; for (let i = 0; i < 4; i++) put('cone', s, x, h + (0.9 + i * 1.25) * k, (1.95 - i * 0.4) * k, 2.1 * k, (1.95 - i * 0.4) * k, c, { yaw: R() * 6, tip: SCENE.trees.pineSnow }); };
  const landH = (tab, s, x) => { const p = blend(tab, s); for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if ((x - a[0]) * (x - b[0]) <= 0) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); } return p[p.length - 1][1]; };
  for (let s = T.S0 + 5; s < tun0 - 20; s += 11 + R() * 7) { leafy(s, -31 - R() * 2, 0, 0.9 + R() * 0.4); if (R() < 0.6) leafy(s + 3, 12.5 + R() * 5, landH(RIGHT, s, 14) - 0.4, 0.8 + R() * 0.5); }

  // ---- Overpasses and sign gantries --------------------------------------------------------------
  const overpass = (s, yaw, label) => {
    put('box', s, -8, 7.0, 74, 1.5, 11, 0xb7bab8, { yaw }); put('box', s - 5.4, -8, 8.4, 74, 1.0, 0.35, 0xc8cbc9, { yaw }); put('box', s + 5.4, -8, 8.4, 74, 1.0, 0.35, 0xc8cbc9, { yaw });
    put('box', s, -8, 6.5, 72, 0.6, 7, 0x8f9391, { yaw });
    for (const x of [11.6, -9.4, -30.5]) { put('box', s, x, x > 0 ? -4 : 0, 1.5, x > 0 ? 10.6 : 6.6, 5, 0xa8acaa); }
    if (label) sign(s - 5.75, 0, 7.05, 6.6, 1.35, label, 0x1f6b45);
  };
  const signMats = [];
  function sign(s, x, h, w, ht, label, bg) { // a road sign facing the driver
    const c = document.createElement('canvas'), k = 512 / w; c.width = 512; c.height = Math.round(ht * k); const g = c.getContext('2d');
    g.fillStyle = '#' + bg.toString(16).padStart(6, '0'); g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, c.width - 20, c.height - 20);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = label.split('\n'); let f = Math.floor((c.height - 30) / L.length * 0.82); g.font = `bold ${f}px 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
    const wide = Math.max(...L.map(q => g.measureText(q).width)); if (wide > c.width - 60) { f = Math.floor(f * (c.width - 60) / wide); g.font = `bold ${f}px 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`; }
    L.forEach((q, i) => g.fillText(q, c.width / 2, c.height * (i + 0.5) / L.length + (L.length > 1 ? (i ? -8 : 8) : 4)));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, ht), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 })); signMats.push(m);
    T.frame(s, fr); T.point(s, x, h + ht / 2, P); m.position.copy(P); m.rotation.y = -fr.th; scene.add(m);
    put('box', s + 0.12, x, h - 0.05, w + 0.1, ht + 0.1, 0.12, 0x8d969c);
  }
  const gantry = (s, list) => {
    for (const x of [9.75, -9.33]) put('cyl', s + 0.4, x, 0, 0.17, 7.9, 0.17, 0x8d969c);
    for (const h of [6.4, 7.5]) put('box', s + 0.4, 0.2, h, 19.2, 0.14, 0.14, 0x8d969c);
    for (let x = -9; x < 9; x += 1.8) beam([s + 0.4, x, 6.45], [s + 0.4, x + 1.8, 7.55], 0.07, 0x8d969c, s);
    for (const [x, w, label, bg] of list) sign(s, x, 5.7, w, 2.3, label, bg || 0x1f6b45);
  };
  const SG = SCENE.signs; overpass(430, 0.12, SG.overpass[0]); overpass(1010, -0.16, SG.overpass[1]); overpass(1420, 0.1, SG.overpass[2]);
  gantry(230, [[-4.6, 7, SG.first[0]], [4.2, 7, SG.first[1]]]); gantry(1240, [[-4.6, 7, SG.second[0]], [4.2, 7, SG.second[1]]]);
  gantry(deck1 + 16, [[0, 8, SG.beforeTunnel]]); gantry(br0 + 30, [[0, 8, SG.bridge]]); gantry(hill0 - 24, [[-4.6, 7, SG.hill[0], 0xb5651d], [4.2, 7, SG.hill[1]]]);

  // ---- Raised road over the median -----------------------------------------------------------------
  strip(deck0 + 10, deck1 - 8, [[-21, 7.6], [-3.4, 7.6]].reverse(), 0x878c8a, { step: 8 }); // underside
  strip(deck0 + 10, deck1 - 8, [[-21, 7.6], [-21, 9.8]], 0xb7bab8); strip(deck0 + 10, deck1 - 8, [[-3.4, 9.8], [-3.4, 7.6]], 0xc4c7c5); strip(deck0 + 10, deck1 - 8, [[-21, 9.8], [-3.4, 9.8]], 0x9aa0a0);
  strip(deck0 + 10, deck1 - 8, [[-3.4, 7.6], [-3.4, 9.8]], 0xc4c7c5);
  put('box', deck0 + 10, -12.2, 7.6, 17.6, 2.2, 0.5, 0xb0b3b1); put('box', deck1 - 8, -12.2, 7.6, 17.6, 2.2, 0.5, 0xb0b3b1);
  for (let s = deck0 + 16; s < deck1 - 14; s += 30) { put('box', s, -9.33, 0, 0.75, 6.4, 2.2, 0xa8acaa); put('box', s, -12.2, 6.2, 15.5, 1.4, 2.4, 0xb0b3b1); put('box', s, -9.33, 0.95, 0.85, 1.1, 2.3, 0xe2b13c); }

  // ---- Tunnel ----------------------------------------------------------------------------------------
  const arch = [[-9.7, 0], [-9.7, 1.1], [-9.7, 3.9], [-8.3, 6.0], [-4.6, 7.5], [0, 8.0], [4.6, 7.5], [8.3, 6.0], [9.7, 3.9], [9.7, 1.1], [9.7, 0]];
  strip(tun0 - 6, tun1 + 8, arch.slice().reverse(), [0x9d9685, 0xd8d0ba, 0xa69f8e, 0x8d8779, 0x7d786c, 0x7d786c, 0x8d8779, 0xa69f8e, 0xd8d0ba, 0x9d9685]);
  strip(tun0 - 6, tun1 + 8, [[-9.7, 0.9], [-9.05, 0.7], [-9.05, 0]], [0xc8cbc9, 0xb4b7b6]); strip(tun0 - 6, tun1 + 8, [[9.05, 0], [9.05, 0.7], [9.7, 0.9]], [0xb4b7b6, 0xc8cbc9]);
  for (let s = tun0; s < tun1; s += 9) for (const x of [-5.4, 5.4]) put('box', s, x, 6.85, 0.5, 0.12, 3.6, 0xffe2a6, { kind: 'glow' });
  for (let s = tun0 + 30; s < tun1; s += 60) put('box', s, 9.6, 1.9, 0.12, 0.6, 1.5, 0x36c06f, { kind: 'glow' });
  for (const [s, dir] of [[tun0 - 6, 1], [tun1 + 8, -1]]) { // portal: a concrete face with the arch cut out, and the hole for the other road
    const b = chunk(s, 'flat'), top = 13.5, c = COL(0xb5b1a5), face = a => (dir > 0 ? b.quad(...a, c) : b.quad(a[3], a[2], a[1], a[0], c));
    const A = arch.slice(1, -1);
    for (let i = 0; i < A.length - 1; i++) face([pt(s, ...A[i]), pt(s, ...A[i + 1]), pt(s, A[i + 1][0], top), pt(s, A[i][0], top)]);
    face([pt(s, 9.7, 0), pt(s, 26, 0), pt(s, 26, top), pt(s, 9.7, top)]); face([pt(s, -9.7, 0), pt(s, -9.7, top), pt(s, -30, top), pt(s, -30, 0)]);
    put('box', s, -2, top, 58, 1.1, 1.4, 0xc8c4b8); put('box', s - dir * 0.15, -18.9, 0, 16, 6.8, 0.3, 0x2b2c2c); put('box', s - dir * 0.12, -18.9, 6.8, 11, 1.2, 0.3, 0x2b2c2c);
    // a slope over the portal, so the hill reads as one mass
    const g = COL(0xdfe6f2), y = [[-30, 13], [-20, 20], [0, 26], [16, 21], [26, 13]], z = s + dir * 14;
    for (let i = 0; i < y.length - 1; i++) { const q = [pt(s, y[i][0], 14.4), pt(s, y[i + 1][0], 14.4), pt(z, y[i + 1][0], y[i + 1][1] + 2), pt(z, y[i][0], y[i][1] + 2)]; dir > 0 ? b.quad(...q, g) : b.quad(q[3], q[2], q[1], q[0], g); }
  }
  sign(tun0 - 6.4, 0, 9.4, 9, 2.4, SG.tunnel, 0x4a5257);
  strip(tun0 + 8, tun1 - 6, [[-20, 21], [-8, 27], [8, 27], [20, 21]], 0xdfe6f2); strip(tun0 + 8, tun1 - 6, [[-20, 17], [-20, 21]], 0xd5deee);
  for (let s = tun0 + 10; s < tun1; s += 9) { pine(s, -20 - R() * 40, 20 + R() * 8, 1.4); pine(s + 4, 20 + R() * 36, 18 + R() * 8, 1.4); }
  for (let s = tun0 - 90; s < tun0 - 10; s += 7) { pine(s, 13 + R() * 6, -1.2, 1 + R() * 0.4); pine(s, -32 - R() * 24, 0, 1.2 + R() * 0.5); }

  // ---- Bridge ------------------------------------------------------------------------------------------
  strip(br0, br1 + 4, [[-28.4, -1.7], [9.9, -1.7]].reverse(), 0x7b8388);
  for (const s of [br0 + 230, br1 - 230]) {
    const top = 58, C = 0xe9ecec;
    for (const x of [-30.4, 11.9]) { put('box', s, x, -30, 2.3, 30 + top, 3.2, C); }
    for (const h of [9.4, 34, top - 5]) put('box', s, -9.3, h, 40, 2.3, 2.4, C);
    for (let i = 1; i <= 13; i++) for (const k of [-1, 1]) for (const x of [-29.6, 11.1]) { const e = s + k * i * 16; if (e > br0 && e < br1) beam([s, x * 0.98, top - 1.5 - (13 - i) * 1.3], [e, x < 0 ? -28.6 : 9.75, 0.2], 0.13, 0xf4f6f6, (s + e) / 2); }
  }

  for (let s = br0; s < br1; s += 4) for (const x of [9.35, -28.3]) put('box', s, x, 1.45, 0.07, 0.07, 1.6, SCENE.city.bridgeLights[0], { kind: 'glow' });
  for (const s of [br0 + 230, br1 - 230]) for (const x of [-30.4, 11.9]) for (let h = 2; h < 56; h += 3) put('box', s - 1.65, x, h, 0.22, 2, 0.08, SCENE.city.bridgeLights[h > 28 ? 1 : 0], { kind: 'glow' });

  // ---- Hills ---------------------------------------------------------------------------------------------
  for (let s = hill0 + 4; s < hill1; s += 5) {
    if (R() < 0.8) { const x = 12.5 + R() * 9; pine(s, x, landH(RIGHT, s, x) - 0.5, 0.9 + R() * 0.6); }
    const y = 24 + R() * 40; pine(s, y, landH(RIGHT, s, y) - 0.6, 1.2 + R() * 0.8);
    const z = -33 - R() * 12; (R() < 0.8 ? pine : leafy)(s, z, landH(LEFT, s, z) - 0.5, 1 + R() * 0.7); if (R() < 0.7) pine(s + 2, -50 - R() * 25, 21 + R() * 5, 1.5);
  }
  for (const b of T.bends) for (let s = b.s - 10; s < b.end; s += 9) { // chevrons on the outside of each sharp bend
    if (Math.abs(b.k) < 1 / 220) continue; const x = b.k > 0 ? -9.33 : 9.55; put('box', s, x, 0.9, 0.1, 0.5, 0.1, 0x6a747b); chevron(s, x, 1.3, b.k > 0);
  }
  function chevron(s, x, h, right) {
    const b = chunk(s, 'flat'), q = (u, v, d) => pt(s - d, x + u, h + v), k = right ? 1 : -1; put('box', s, x, h, 1.15, 1.25, 0.08, 0xf2c230);
    const A = [[-0.35, 0.08], [0.0, 0.08], [0.42, 0.62], [0.05, 0.62]], B = [[0.05, 0.62], [0.42, 0.62], [0.0, 1.16], [-0.35, 1.16]];
    for (const Z of [A, B]) { const c = Z.map(p => q(p[0] * k, p[1], 0.06)); k > 0 ? b.quad(c[0], c[1], c[2], c[3], COL(0x1d2023)) : b.quad(c[3], c[2], c[1], c[0], COL(0x1d2023)); }
  }

  // ---- Start and finish -------------------------------------------------------------------------------------
  const checker = (s, rows) => { for (let r = 0; r < rows; r++) for (let i = 0; i < 24; i++) { const a = -8.6 + i * 17.2 / 24, w = 17.2 / 24, y = 0.012; chunk(s, 'flat').quad(pt(s + r * w, a, y), pt(s + r * w, a + w, y), pt(s + (r + 1) * w, a + w, y), pt(s + (r + 1) * w, a, y), COL((i + r) % 2 ? 0x16181a : 0xf6f7f7)); } };
  checker(6, 2); checker(T.FINISH, 5);
  const arches = (s, label, col) => {
    for (const x of [-9.33, 9.9]) put('box', s, x, 0, 1.1, 8.6, 1.1, col); put('box', s, 0.28, 6.9, 20.4, 2.2, 1.3, col); sign(s - 0.7, 0.28, 7.05, 12, 1.9, label, col);
    for (let i = 0; i < 28; i++) for (let r = 0; r < 2; r++) if ((i + r) % 2) put('box', s - 0.02, -9.5 + i * 0.72, 6.18 + r * 0.36, 0.72, 0.36, 1.3, 0x16181a); else put('box', s - 0.02, -9.5 + i * 0.72, 6.18 + r * 0.36, 0.72, 0.36, 1.3, 0xf6f7f7);
  };
  arches(T.FINISH + 2, '결승', 0xc8242b);
  for (let i = 1; i <= 3; i++) sign(T.FINISH - i * 500, 11.2, 2.0, 2.6, 1.5, `결승\n${i * 500}m`, 0xc8242b);
  for (const side of [1, -1]) for (let s = T.FINISH - 130; s < T.FINISH + 90; s += 22) { // stands full of people, flags on top
    const x0 = side > 0 ? 12.5 : -33; for (let r = 0; r < 6; r++) { put('box', s, x0 + side * r * 1.5, 0, 1.5, 1 + r * 0.75, 20, r % 2 ? 0xb9bec2 : 0xa9afb3); for (let i = 0; i < 17; i++) if (R() < 0.8) { const c = [0xd6453d, 0x3b7fc4, 0xf0c040, 0xf4f4f0, 0x4a9a5b, 0x8a5bb0][(R() * 6) | 0], z = s - 9.2 + i * 1.12; put('box', z, x0 + side * r * 1.5, 1 + r * 0.75, 0.42, 0.62, 0.45, c); put('box', z, x0 + side * r * 1.5, 1.6 + r * 0.75, 0.24, 0.3, 0.24, 0xe7b48f); } }
    put('cyl', s - 10, x0 + side * 9, 0, 0.07, 10, 0.07, 0xdfe4e6); put('box', s - 9, x0 + side * 9, 8.4, 0.06, 1.4, 2, [0xc8242b, 0x2a6fb5, 0xf0c040][(R() * 3) | 0]);
  }
  for (let s = hill1; s < T.S1 - 40; s += 9 + R() * 8) { leafy(s, -36 - R() * 60, 0.2, 1.1 + R() * 0.8); if (s < T.FINISH - 150 || s > T.FINISH + 110) leafy(s + 3, 13 + R() * 60, 0, 1 + R() * 0.8); }

  // ---- Into the scene ----------------------------------------------------------------------------------------
  const treeMat = new THREE.MeshLambertMaterial({ alphaTest: 0.45, side: THREE.DoubleSide, visible: false }); scenePicture('trees', i => { treeMat.map = pictureTexture(i); treeMat.visible = true; treeMat.needsUpdate = true; });
  scenePicture('buildings', i => { const t = pictureTexture(i); for (const f of facades) { f.map = f.emissiveMap = t; f.needsUpdate = true; } });
  const beams = [], mats = { flat, glow: glowMat, beam: beamMaterial(), tree: treeMat, face0: facades[0], face1: facades[1] };
  for (const b of chunks.values()) { if (b.empty) continue; const m = new THREE.Mesh(b.build(), mats[b.kind]); if (b.kind === 'beam') { beams.push(m); m.renderOrder = 4; } else if (b.kind !== 'glow') { m.castShadow = true; m.receiveShadow = true; } scene.add(m); }

  const water = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: SCENE.land.water, roughness: 0.16, metalness: 0.55, envMapIntensity: 1 }));
  water.position.y = -7; scene.add(water);
  const sky = skies(); scene.add(sky.dome);
  const lamps = new Glows(lampSpots.length); for (const v of lampSpots) lamps.add(v, 1.9, 1.35, 0.72, 0.9, 4.2); lamps.end(); scene.add(lamps.mesh);
  return { water, sky, roads, beams, lamps, facades, signMats, tunnel: [tun0 - 6, tun1 + 8] };
}

function pictureTexture(i) { const t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }
/** Eight upright shop signs, letters one above the other. */
function neonTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 384; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  SCENE.city.neon.forEach(([s, col], i) => { const x = i * 128; g.fillStyle = '#12101c'; g.fillRect(x, 0, 128, 384); g.strokeStyle = col; g.lineWidth = 8; g.strokeRect(x + 10, 10, 108, 364); g.fillStyle = col; const L = [...(s === 'PC방' ? ['PC', '방'] : s === '24시' ? ['24', '시'] : s)]; L.forEach((q, j) => { g.font = `bold ${q.length > 1 ? 66 : 88}px 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`; g.fillText(q, x + 64, 384 * (j + 0.5) / L.length * 0.92 + 18); }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Asphalt with four lanes: 17.x m across, 20 m long. */
function roadTexture(R) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), X = x => (x + 9.1) / 18.2 * 1024;
  const L = SCENE.road; g.fillStyle = L.asphalt; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60000; i++) { const v = R(); g.fillStyle = v < 0.55 ? 'rgba(30,34,38,.13)' : 'rgba(215,222,228,.08)'; g.fillRect(R() * 1024, R() * 1024, 1 + R(), 1 + R() * 2); }
  for (const l of [-5.25, -1.75, 1.75, 5.25]) for (const k of [-0.8, 0.8]) { const a = X(l + k - 0.42), b = X(l + k + 0.42), q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, 'rgba(35,39,44,0)'); q.addColorStop(0.5, 'rgba(35,39,44,.2)'); q.addColorStop(1, 'rgba(35,39,44,0)'); g.fillStyle = q; g.fillRect(a, 0, b - a, 1024); }
  g.strokeStyle = 'rgba(40,44,48,.35)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); let x = R() * 1024, y = R() * 1024; g.moveTo(x, y); for (let j = 0; j < 7; j++) g.lineTo(x += (R() - 0.5) * 60, y += R() * 50); g.stroke(); }
  g.fillStyle = 'rgba(48,53,58,.1)'; g.fillRect(X(2.2), 620, X(4.9) - X(2.2), 190);
  const lines = () => { g.fillStyle = L.line; for (const x of [-3.5, 0, 3.5]) g.fillRect(X(x) - 4, 200, 8, 460); g.fillRect(X(7.35) - 4.5, 0, 9, 1024); g.fillStyle = L.centre; g.fillRect(X(-7.35) - 4.5, 0, 9, 1024); }; lines(); // 9 m dashes; painted over any picture, so the lanes always fit
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; scenePicture('road', i => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) g.drawImage(i, x * 512, y * 512, 512, 512); lines(); t.needsUpdate = true; }); return t;
}
/** Building walls and their lit windows, as two pictures. One tile is 25.6 m square, eight floors. */
function facadeTexture(kind, R) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 512; return [c, c.getContext('2d')]; }, [c, g] = mk(), [e, l] = mk(); g.fillStyle = kind === 'flat' ? '#d9d4d6' : '#8d9bb0'; g.fillRect(0, 0, 512, 512); l.fillStyle = '#000'; l.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const X = x * 64, Y = y * 64, on = R() < (SCENE.city.lit[kind === 'flat' ? 0 : 1]), warm = SCENE.city.windows[(R() * SCENE.city.windows.length) | 0], b = kind === 'flat' ? [X + 7, Y + 14, 50, 30] : [X + 3, Y + 9, 58, 44];
    g.fillStyle = ['#2c3a50', '#34435a', '#26344a'][(R() * 3) | 0]; g.fillRect(...b); if (on) { l.globalAlpha = 0.45 + R() * 0.55; l.fillStyle = warm; l.fillRect(...b); l.globalAlpha = 1; l.fillStyle = 'rgba(0,0,0,.55)'; if (R() < 0.6) l.fillRect(b[0] + b[2] * (0.2 + R() * 0.5), b[1], b[2] * 0.3, b[3]); }
    if (kind === 'flat') { g.fillStyle = '#eceaf0'; g.fillRect(X + 30, Y + 14, 3, 30); l.fillStyle = '#000'; l.fillRect(X + 30, Y + 14, 3, 30); g.fillStyle = 'rgba(70,72,90,.6)'; g.fillRect(X + 4, Y + 44, 56, 9); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X, Y + 60, 64, 4); }
  }
  return [c, e].map(q => { const t = new THREE.CanvasTexture(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
}
function numberTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#4b6472'; g.font = "bold 62px 'Malgun Gothic', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) g.fillText(String(101 + i), 64 + (i % 4) * 128, 48 + (i >> 2) * 96); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
