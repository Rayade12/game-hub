// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2026-12-30
// The look: dusk to night over a wet, snowy road. Noise, normal map, sky, planar reflection,
// snow that scatters light, light cones, snowfall, bloom, motion blur and the colour grade.
'use strict';

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .55 + vn(p * 2.3 + 7.1) * .3 + vn(p * 5.1 + 3.7) * .15; }
`;
/** Values the shaders share; the game sets them once a frame. */
const LIGHT = {
  night: { value: 0 }, refl: { value: null }, reflM: { value: new THREE.Matrix4() }, wet: { value: 1 }, reflOn: { value: 0 },
  scatter: { value: new THREE.Color(0xffffff) }, air: { value: new THREE.Color(0xffffff) }, k: { value: 1 }, time: { value: 0 }, eye: { value: new THREE.Vector3() },
};

/** Small bumps for the asphalt, made from noise. */
function asphaltNormals() {
  const n = 256, R = lookRng(3), h = new Float32Array(n * n); for (let i = 0; i < h.length; i++) h[i] = R();
  const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)], s = (x, y) => at(x, y) * 0.5 + (at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) * 0.125;
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = (s(x - 1, y) - s(x + 1, y)) * 1.4, b = (s(x, y - 1) - s(x, y + 1)) * 1.4, l = Math.hypot(a, b, 1); d.data[i] = (a / l * 0.5 + 0.5) * 255; d.data[i + 1] = (b / l * 0.5 + 0.5) * 255; d.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 10); t.anisotropy = 8; return t;
}

/** Wet asphalt: slush where tyres do not run, puddles that mirror, warm pools under the lamps. */
function wetRoad(mat, dark) {
  mat.normalMap = asphaltNormals(); mat.normalScale = new THREE.Vector2(0.4, 0.4);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uNight: LIGHT.night, uRefl: LIGHT.refl, uReflM: LIGHT.reflM, uWet: LIGHT.wet, uOn: LIGHT.reflOn });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vR; uniform mat4 uReflM;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp4 = modelMatrix * vec4(transformed, 1.); vW = wp4.xyz; vR = uReflM * wp4;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec4 vR; uniform sampler2D uRefl; uniform float uNight, uWet, uOn; float gWet, gSlush;\n${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float rx = (vMapUv.x - .5) * 18.2, rs = vMapUv.y * 20.; float under = clamp(${dark.map(([a, b, w]) => `smoothstep(${a.toFixed(1)}, ${(a + w).toFixed(1)}, rs) * smoothstep(${b.toFixed(1)}, ${(b - w).toFixed(1)}, rs)`).join(' + ')}, 0., 1.); // m under a roof, dry
        float lane = abs(fract((rx + 7.) / 3.5) - .5) * 3.5;                       // m from the middle of the lane
        float n1 = fbm(vec2(rx * 1.5, rs * .16)), n2 = fbm(vec2(rx * .55 + 9., rs * .06)), n3 = fbm(vec2(rx * 3.5, rs * 1.6));
        float edge = smoothstep(7.1, 8.8, abs(rx)), track = 1. - smoothstep(.2, .55, abs(lane - .8));
        gSlush = (1. - under) * clamp(smoothstep(.62, .86, n1 * .62 + n3 * .3 + edge * .8 - track * .3 + smoothstep(1.2, 1.7, lane) * .1), 0., 1.);
        gWet = mix(clamp(.5 + .5 * smoothstep(.36, .62, n2) + track * .25, 0., 1.) * (1. - gSlush * .9), .35, under) * uWet;
        diffuseColor.rgb *= mix(1., .42, gWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .77, .86) * (.72 + .5 * n3), gSlush * .88);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.86, .3, gWet);')
      .replace('#include <opaque_fragment>', `
        if (uOn > .5) { // the mirrored scene, smeared towards the viewer as a wet road does
          vec2 q = vR.xy / vR.w; vec2 j = normal.xy * .012 + (vec2(n3, n1) - .5) * vec2(.02, .05); float far = clamp(vR.w / 60., 0., 1.); vec3 r = vec3(0.); float w = 0.;
          for (int i = 0; i < 8; i++) { float f = float(i) / 7.; float k = 1. - f * .75; vec2 u = clamp(q + j * (1. + f) + vec2((h21(gl_FragCoord.xy + f) - .5) * .008, f * .11 * (1. - far * .7)), .002, .998); r += min(texture2D(uRefl, u).rgb, vec3(6.)) * k; w += k; }
          float fr = .32 + .68 * pow(1. - clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0., 1.), 3.); outgoingLight = mix(outgoingLight, r / w, clamp(gWet * fr * .92, 0., .85));
        }
        if (under < 1.) { float ls = abs(fract((rs + ${(-TRACK.S0 - 20).toFixed(1)}) / 38. + .5) - .5) * 38.; float d2 = ls * ls * .55 + (rx + 5.4) * (rx + 5.4); outgoingLight += vec3(1., .74, .42) * uNight * (1. - under) * (exp(-d2 / 26.) * .42 + exp(-d2 / 110.) * .13) * (.35 + diffuseColor.rgb * 2.2); }
        #include <opaque_fragment>`);
  };
  return mat;
}

/** Land, walls and trees: anything pale is snow, so it gets grain and lets light seep through. */
function snowy(mat) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uScatter: LIGHT.scatter });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform vec3 uScatter; float gSnow;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gSnow = smoothstep(.55, .78, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); vec2 sp = vW.xz + vW.y * vec2(.7, .4); float sn = fbm(sp * .35), sg = vn(sp * 9.);
        diffuseColor.rgb *= mix(1., .7 + .42 * sn + .14 * sg, gSnow);`)
      .replace('#include <opaque_fragment>', `outgoingLight += gSnow * uScatter * (.32 + .3 * max(0., vWN.y) + .5 * smoothstep(.45, .8, sn)) ;
        outgoingLight += gSnow * uScatter * 3. * step(.985, h21(floor(sp * 14.))) * smoothstep(40., 5., length(vViewPosition));
        #include <opaque_fragment>`);
  };
  return mat;
}

/** Two painted skies on one dome: a burning dusk, then a deep blue night. */
function skies() {
  const paint = (stops, cloud, ridges, R, extra) => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([p, k]) => q.addColorStop(p, k)); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024); extra(g, R);
    for (let i = 0; i < 46; i++) { // long lit cloud banks: bright belly, dark back
      const y = 210 + R() * 270, w = 120 + R() * 330, x = R() * 2048, th = 5 + (y - 200) * 0.03 + R() * 14, near = Math.exp(-(((x - 1475 + 3072) % 2048 - 1024) ** 2) / 260000);
      for (let j = 0; j < 26; j++) { const a = x + (R() - 0.5) * w * 1.6, b = y + (R() - 0.5) * th, r = th * (0.8 + R() * 1.6); for (const o of [-2048, 0, 2048]) for (const [dy, col, al] of [[-r * 0.3, cloud[0], 0.2], [r * 0.25, near > 0.35 ? cloud[2] : cloud[1], 0.13 + 0.2 * near]]) { g.save(); g.translate(a + o, b + dy); g.scale(3.4, 1); const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, `rgba(${col},${al})`); s.addColorStop(1, `rgba(${col},0)`); g.fillStyle = s; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } }
    }
    ridges.forEach(([base, amp, col, k]) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 560); for (let x = 0; x <= 2048; x += 4) { const t = x / 2048 * Math.PI * 2; g.lineTo(x, base - amp * (0.5 + 0.28 * Math.sin(t * k) + 0.16 * Math.sin(t * k * 2 + 1) + 0.1 * Math.sin(t * k * 5 + 2)) - Math.abs(Math.sin(x * 0.9 + k)) * 2.2); } g.lineTo(2048, 560); g.fill(); });
    g.fillStyle = ridges[ridges.length - 1][2]; g.fillRect(0, 512, 2048, 512); return c;
  };
  const glow = (g, x, y, r, col) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${col},.95)`); s.addColorStop(0.35, `rgba(${col},.45)`); s.addColorStop(1, `rgba(${col},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const dusk = paint([[0, '#232250'], [0.35, '#4f3c80'], [0.62, '#a04f8c'], [0.82, '#e87a90'], [0.94, '#fb9a88'], [1, '#ffbfa0']], ['96,44,112', '240,112,150', '255,176,146'], [[512, 44, '#8a5a94', 5], [516, 28, '#5f4478', 8], [521, 16, '#43345f', 13]], lookRng(21), g => { glow(g, 1475, 500, 400, '255,138,104'); glow(g, 1475, 505, 110, '255,214,176'); });
  const night = paint([[0, '#050b1f'], [0.45, '#0d2350'], [0.75, '#1c4684'], [0.93, '#3a6aa6'], [1, '#5b84b4']], ['8,20,48', '46,84,140', '88,112,158'], [[512, 44, '#1d3a66', 5], [516, 28, '#142b50', 8], [521, 16, '#0e203e', 13]], lookRng(22), (g, R) => { for (let i = 0; i < 420; i++) { const r = R(); g.fillStyle = `rgba(225,236,255,${0.25 + r * 0.7})`; const z = r > 0.93 ? 2.6 : 1.3; g.fillRect(R() * 2048, R() * 400, z, z); } glow(g, 600, 505, 340, '110,130,180'); glow(g, 1500, 505, 380, '120,140,185'); });
  { const g = night.getContext('2d'), R = lookRng(40); for (let i = 0; i < 620; i++) { g.fillStyle = ['rgba(255,206,130,.9)', 'rgba(255,240,205,.85)', 'rgba(150,200,255,.7)'][(R() * 3) | 0]; g.fillRect(R() * 2048, 497 + R() * 15, 1.6, 1.6); } }
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, a = tex(dusk), b = tex(night);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: a }, b: { value: b }, m: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D a, b; uniform float m; void main(){ gl_FragColor = vec4(mix(texture2D(a, u).rgb * 1.15, texture2D(b, u).rgb * 1.1, m), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 24), mat); dome.renderOrder = -10; dome.frustumCulled = false; return { dome, a, b, mat };
}

const GLOW_VERT = 'attribute vec4 tint; attribute float size; varying vec4 v; uniform float k; void main(){ v = tint; vec4 m = modelViewMatrix * vec4(position,1.); v.a *= smoothstep(.6, 3., -m.z) * smoothstep(900., 250., -m.z); gl_Position = projectionMatrix * m; gl_Position.z -= .0004 * gl_Position.w; gl_PointSize = clamp(size * k / max(.4, -m.z), 0., 700.); }';
const GLOW_FRAG = 'varying vec4 v; void main(){ float d = length(gl_PointCoord - .5) * 2.; float g = pow(max(0., 1. - d), 2.6) + .7 * smoothstep(.16, .0, d); gl_FragColor = vec4(v.rgb * v.a * g, 1.);\n#include <colorspace_fragment>\n}';
/** Points of light (lamps, head and tail lights): one draw call. */
class Glows {
  constructor(n) { this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.c = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.s = new THREE.BufferAttribute(new Float32Array(n), 1); g.setAttribute('position', this.p); g.setAttribute('tint', this.c); g.setAttribute('size', this.s);
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: LIGHT.k }, vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; }
  start() { this.i = 0; }
  add(v, r, g, b, a, size) { if (this.i >= this.n) return; this.p.setXYZ(this.i, v.x, v.y, v.z); this.c.setXYZW(this.i, r, g, b, a); this.s.setX(this.i++, size); }
  end() { this.g.setDrawRange(0, this.i); this.p.needsUpdate = this.c.needsUpdate = this.s.needsUpdate = true; }
}
/** Light made visible in the cold air: cones that fade out at their edges and towards the ground. */
function beamMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { night: LIGHT.night, time: LIGHT.time },
    vertexShader: 'attribute vec3 color; varying vec3 c, n, e, w; void main(){ c = color; vec4 m = modelViewMatrix * vec4(position,1.); w = (modelMatrix * vec4(position,1.)).xyz; n = normalMatrix * normal; e = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 c, n, e, w; uniform float night, time; ${NOISE} void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.7); float d = length(e); gl_FragColor = vec4(c * f * night * (.65 + .7 * vn(w.xz * .5 + vec2(w.y * .6 - time, time * .4))) * smoothstep(.8, 6., d) * smoothstep(330., 120., d), 1.);\n#include <colorspace_fragment>\n}` });
}
/** Snow in the air: flakes in a box that travels with the camera. */
function snowfall(n) {
  const R = lookRng(77), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([R(), R(), R()], i * 3); s[i] = 0.02 + R() * 0.035; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('size', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: LIGHT.k, time: LIGHT.time, eye: LIGHT.eye, air: LIGHT.air, amount: { value: 1 } },
    vertexShader: 'attribute float size; uniform float k, time; uniform vec3 eye; varying float a; void main(){ vec3 b = vec3(34., 16., 34.); vec3 q = position * b + vec3(sin(time * .7 + position.y * 20.) * .6 + time * .8, -time * 2.4, cos(time * .6 + position.x * 20.) * .6); q = mod(q - eye + b * .5, b) - b * .5 + eye; vec4 m = viewMatrix * vec4(q, 1.); a = smoothstep(.5, 2.5, -m.z) * smoothstep(17., 9., -m.z); gl_Position = projectionMatrix * m; gl_PointSize = min(26., size * k / max(.3, -m.z)); }',
    fragmentShader: 'varying float a; uniform vec3 air; uniform float amount; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(air * 1.5, a * amount * .8 * smoothstep(1., .2, d));\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 7; return m;
}

/** Renders the world: mirror image, scene, bloom, then blur and grade on the way to the screen. */
class Picture {
  constructor(renderer, scene, camera) {
    Object.assign(this, { r: renderer, scene, camera, hidden: [], skip: 0, detail: 2, first: true }); const T = THREE.HalfFloatType, rt = o => new THREE.WebGLRenderTarget(4, 4, { type: T, depthBuffer: false, ...o });
    this.main = rt({ depthBuffer: true, samples: 4 }); this.mirror = rt({ depthBuffer: true }); this.b = [rt(), rt(), rt(), rt()]; LIGHT.refl.value = this.mirror.texture; this.virt = new THREE.PerspectiveCamera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', sm = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: 'varying vec2 u; ' + fs, depthTest: false, depthWrite: false, toneMapped: false });
    this.bright = sm({ t: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++){ vec2 o = vec2(i % 2, i / 2) * 2. - 1.; vec3 q = min(texture2D(t, u + o * px).rgb, vec3(8.)); float l = max(q.r, max(q.g, q.b)); c += q * smoothstep(.85, 1.9, l); } gl_FragColor = vec4(c * .25, 1.); }');
    this.soft = sm({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, u).rgb * .2; for (int i = 1; i < 6; i++){ float f = float(i), w = .2 * exp(-f * f / 9.); c += (texture2D(t, u + d * f * 1.4).rgb + texture2D(t, u - d * f * 1.4).rgb) * w; } gl_FragColor = vec4(c * .62, 1.); }');
    this.out = sm({ t: { value: this.main.texture }, b1: { value: this.b[0].texture }, b2: { value: this.b[2].texture }, vp: { value: new THREE.Vector2(0.5, 0.6) }, car: { value: new THREE.Vector4(0.5, 0.35, 0.3, 0.2) }, blur: { value: 0 }, asp: { value: 1 }, bloom: { value: 1 }, grade: { value: 1 }, expo: { value: 1 }, night: LIGHT.night, time: LIGHT.time },
      `uniform sampler2D t, b1, b2; uniform vec2 vp; uniform vec4 car; uniform float blur, asp, bloom, grade, expo, night, time; ${NOISE}
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){
        vec2 d = u - vp; float r = length(d * vec2(asp, 1.)), keep = smoothstep(.85, 1.3, length((u - car.xy) / car.zw)), amt = blur * smoothstep(.1, .62, r) * keep; vec3 c = vec3(0.); float j = h21(gl_FragCoord.xy + fract(time) * 61.);
        if (amt > .002) { for (int i = 0; i < 12; i++) c += min(texture2D(t, vp + d * (1. - amt * (float(i) + j) / 12.)).rgb, vec3(12.)); c /= 12.; } else c = texture2D(t, u).rgb;
        c += (texture2D(b1, u).rgb * .55 + texture2D(b2, u).rgb * .75) * bloom; c *= expo;
        vec3 raw = aces(c * .9); float l = dot(c, vec3(.2126, .7152, .0722)), sh = smoothstep(.55, .0, l);
        c *= mix(vec3(1.), mix(vec3(1., .95, 1.08), vec3(.9, .99, 1.12), night), sh); c = mix(c, c * vec3(1.1, 1.0, .88), smoothstep(.5, 1.6, l)); // cool shadows, warm lights
        c = aces(c * .9); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, .96); c = mix(c, c * c * (3. - 2. * c), .3); c *= 1. - .42 * smoothstep(.45, 1.05, length((u - .5) * vec2(min(asp, 1.) + .25, 1.) * 1.25));
        c = clamp(mix(raw, c, grade), 0., 1.); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)) + (j - .5) * .025, 1.);
      }`);
  }
  size(w, h) { // in real pixels
    w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h)); this.w = w; this.h = h; this.main.setSize(w, h); const m = this.detail > 1 ? 0.5 : 0.34; this.mirror.setSize(Math.max(4, w * m | 0), Math.max(4, h * m | 0));
    [[4, 0], [4, 1], [10, 2], [10, 3]].forEach(([k, i]) => this.b[i].setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)));
  }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  /** The scene as the road mirrors it: the camera flipped through the road's plane (p, n). */
  reflect(p, n) {
    const c = this.camera, v = this.virt, a = new THREE.Vector3(), t = new THREE.Vector3(), rot = new THREE.Matrix4().extractRotation(c.matrixWorld); a.subVectors(p, c.position); if (a.dot(n) > 0) return; a.reflect(n).negate().add(p);
    t.set(0, 0, -1).applyMatrix4(rot).add(c.position); t.subVectors(p, t).reflect(n).negate().add(p); v.position.copy(a); v.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); v.lookAt(t); v.near = c.near; v.far = 420; v.fov = c.fov; v.aspect = c.aspect; v.updateProjectionMatrix(); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    LIGHT.reflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p).applyMatrix4(v.matrixWorldInverse), q = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements, s = new THREE.Vector4((Math.sign(q.x) + e[8]) / e[0], (Math.sign(q.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); q.multiplyScalar(2 / q.dot(s)); e[2] = q.x; e[6] = q.y; e[10] = q.z + 1 - 0.003; e[14] = q.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); // nothing under the road
    const was = this.hidden.map(o => o.visible), k = LIGHT.k.value; this.hidden.forEach(o => { o.visible = false; }); LIGHT.reflOn.value = 0; LIGHT.k.value = k * this.mirror.height / this.h; const au = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(this.mirror); this.r.clear(); this.r.render(this.scene, v); this.r.shadowMap.autoUpdate = au; LIGHT.k.value = k; this.hidden.forEach((o, i) => { o.visible = was[i]; });
  }
  draw(p, n) {
    LIGHT.reflOn.value = 0; if (!this.first && (this.detail > 0 || (this.skip ^= 1))) this.reflect(p, n); this.first = false; LIGHT.reflOn.value = 1;
    this.r.setRenderTarget(this.main); this.r.clear(); this.r.render(this.scene, this.camera);
    const B = this.b, u = this.soft.uniforms, blur = (from, to, x, y) => { u.t.value = from.texture; u.d.value.set(x / from.width, y / from.height); this.pass(this.soft, to); };
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, B[0]); blur(B[0], B[1], 1, 0); blur(B[1], B[0], 0, 1); blur(B[0], B[3], 1, 0); blur(B[3], B[2], 0, 1); blur(B[2], B[3], 1.6, 0); blur(B[3], B[2], 0, 1.6);
    this.pass(this.out, null);
  }
}
