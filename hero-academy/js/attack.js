// PROTOTYPE - NOT FOR PRODUCTION
// The plain attacks on the screen, each cat in the way of its job: the knight and the assassin run up and
// swing, the archer draws and shoots an arrow, the mage and the priest send light from the staff.
// Drawing and sound only; js/hunt.js decides who hits whom and how hard.
'use strict';
/** The weapon in the side pictures (assets/cats/side, 480 x 470): its outline and the hand it turns around. */
const WEAPONS = {
  orange1: ['105,124 95,166 135,272 113,278 115,292 128,292 126,318 145,335 168,326 176,300 170,278 180,268 178,257 160,262 135,152', 150, 305],
  orange2: ['125,99 113,145 114,170 140,282 126,297 134,314 162,312 160,330 177,348 203,335 207,306 215,292 228,284 226,266 202,262 197,238 164,148', 182, 325],
  orange3: ['117,123 110,164 152,280 141,300 152,313 172,310 170,328 188,340 210,330 212,305 215,285 234,270 230,257 198,266 150,150', 190, 316],
  orange4: ['99,138 92,184 134,290 120,306 128,318 145,312 142,328 163,348 186,338 188,304 192,290 208,284 206,268 172,274 134,166', 165, 325],
  orange5: ['66,85 58,131 100,268 88,280 94,297 113,294 111,318 134,335 156,328 162,296 156,278 168,266 163,255 141,256 102,120', 136, 308],
  orange6: ['94,87 84,142 118,264 103,270 115,289 131,286 128,308 150,327 172,316 174,282 178,270 188,256 184,244 165,244 132,127', 151, 303],
  bengal1: ['100,118 90,165 131,268 110,270 113,286 128,282 125,305 148,323 170,316 174,292 170,272 178,262 176,248 157,254 131,148', 148, 298],
  bengal2: ['123,95 112,143 139,277 124,289 132,307 158,302 155,325 176,345 206,332 208,300 216,284 230,276 226,258 200,252 194,240 160,137', 180, 318],
  bengal3: ['89,134 83,177 122,290 112,306 122,321 146,316 143,335 165,350 188,340 190,306 186,294 203,285 200,272 171,276 124,160', 166, 325],
  bengal4: ['97,139 90,185 131,292 118,309 128,321 144,314 140,330 163,349 186,340 188,304 192,290 200,284 198,272 170,278 134,174', 164, 326],
  bengal5: ['80,132 73,177 113,288 100,304 110,319 127,313 123,333 145,349 166,340 170,306 164,292 180,282 176,270 153,272 114,158', 146, 325],
  bengal6: ['95,85 84,143 117,268 103,277 113,293 131,290 128,312 151,331 173,320 175,286 178,272 187,262 184,249 164,250 132,127', 152, 306],
  black1: ['387,220 363,245 346,288 338,282 332,292 334,302 325,310 324,330 320,345 334,354 342,342 358,336 364,314 372,318 377,304 364,296 393,252', 344, 318],
  black2: ['379,255 351,285 337,328 324,324 322,336 316,350 322,366 347,371 362,358 366,344 387,290', 338, 352],
  black3: ['385,210 372,250 343,284 332,310 328,300 318,300 316,318 322,334 312,346 314,364 334,374 352,360 354,348 362,350 371,334 366,326 378,304 392,240', 332, 350],
  black4: ['407,188 366,235 350,270 338,272 334,284 330,300 330,314 334,328 320,352 334,363 344,360 350,338 362,336 374,320 374,310 384,308 391,296 382,292 404,240', 352, 314],
  black5: ['376,232 347,280 332,314 324,310 317,318 318,336 308,350 310,364 328,371 344,362 356,355 365,344 360,334 372,305 383,262', 328, 352],
  black6: ['405,153 375,188 351,254 334,253 330,264 346,278 342,290 340,318 330,334 344,345 354,326 366,324 376,310 374,290 388,292 393,278 382,270 408,202', 360, 305],
  choco4: ['396,231 358,270 334,314 322,312 318,330 318,346 314,360 330,376 346,370 352,358 368,346 363,334 392,285', 332, 355],
  choco5: ['368,220 343,273 330,308 324,302 317,310 318,330 308,345 310,364 328,371 344,360 354,350 365,338 356,328 364,302 378,258', 328, 348],
};
for (const g of [1, 2, 3, 6]) WEAPONS['choco' + g] = WEAPONS['black' + g];

/** Motions drawn in six moments (assets/cats/move/<cat>-<grade>-<motion>.webp, tools/cut-motion-sheet.py; frames of 600 x 500, feet at
 * 205, 480): the part of the motion at which each moment begins, and the staff's head in it. */
const FILMS = {
 priest: { ox: 205,
  attack: { at: [0, 0.07, 0.2, 0.4, 0.48, 0.76], head: [[342, 189], [342, 128], [279, 60], [410, 188], [513, 274], [384, 152]] },
  heal: { at: [0, 0.14, 0.25, 0.38, 0.72, 0.87], head: [[395, 310], [357, 142], [353, 94], [355, 103], [345, 159], [348, 180]] },
 },
 mage: { ox: 205, // the same poses as the priest's
  attack: { at: [0, 0.07, 0.2, 0.4, 0.48, 0.76], head: [[342, 189], [342, 128], [279, 60], [410, 188], [513, 274], [384, 152]] },
  skill: { at: [0, 0.1, 0.2, 0.34, 0.74, 0.88], head: [[389, 315], [356, 150], [347, 104], [350, 112], [341, 165], [342, 189]] },
 },
 archer: { ox: 250, // head: where the arrow leaves the bow (tools/cut-archer-sheet.py)
  attack: { at: [0, 0.1, 0.24, 0.36, 0.48, 0.78], head: Array(6).fill([440, 276]) },
  skill: { at: [0, 0.12, 0.24, 0.4, 0.6, 0.84], head: Array(6).fill([345, 130]) },
 },
 knight: { ox: 270, // the sword needs room behind the cat
  attack: { at: [0, 0.05, 0.16, 0.31, 0.37, 0.66] },
  guard: { at: [0, 0.12, 0.24, 0.4, 0.6, 0.86] },
 },
 assassin: { ox: 278, rest: 5, // daggers on both sides (tools/cut-assassin-sheet.py); rest: the moment it waits in
  attack: { at: [0, 0.07, 0.24, 0.36, 0.48, 0.72] },
  skill: { at: [0, 0.12, 0.25, 0.4, 0.5, 0.78] },
 },
};
const FILMED = { white: '123456', mint: '123456', orange: '123456', bengal: '123456', blue: '123456', siamese: '123456', grey: '123456', calico: '123456', black: '123456', choco: '123456' }; // the grades of a cat that have its motions, or { motion: grades }
/** The strip of a motion for a cat's key (white3), loaded with the cat's other motions the first time it is asked for; null until all are there. */
function filmArt(key, name) {
  const id = key.slice(0, -1), g = key.slice(-1); if (!FILMED[id]) return null;
  const own = Object.keys(FILMS[CAT[id].cls]).filter(k => FILMS[CAT[id].cls][k].at && (FILMED[id][k] ?? FILMED[id]).includes(g)); if (!own.includes(name)) return null;
  for (const k of own) if (!ART[`film-${key}-${k}`]) { const im = new Image(); im.src = `assets/cats/move/${id}-${g}-${k}.webp`; ART[`film-${key}-${k}`] = im; }
  return own.every(k => artReady(ART[`film-${key}-${k}`])) ? ART[`film-${key}-${name}`] : null;
}

/** Sounds of the fight, made on the spot. The same one is not repeated within 60 ms. */
const HITSFX = {
  last: {}, buf: null,
  /** A breath of noise through a filter that slides from f0 to f1 Hz. */
  noise(dur, f0, f1, vol, q = 1, type = 'bandpass', wait = 0) {
    if (!audio || muted) return; const ac = audio.ac, t = ac.currentTime + wait;
    if (!this.buf) { this.buf = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate); const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = vr() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.buf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol * tune.at_vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(audio.out); s.start(t); s.stop(t + dur);
  },
  tone(f, dur, type, vol, slide) { tone(f, dur, type, vol * tune.at_vol, slide); },
  play(k) {
    const now = performance.now(); if (now - (this.last[k] || -1e9) < 60) return; this.last[k] = now; this.made[k].call(this, 0.95 + vr() * 0.1);
  },
  made: {
    swing(p) { this.noise(0.2, 500 * p, 2600 * p, 0.5, 1.2); },                                                                        // 큰 칼
    slash(p) { this.noise(0.1, 1800 * p, 5200 * p, 0.35, 1.5); this.noise(0.1, 2200 * p, 6000 * p, 0.35, 1.5, 'bandpass', 0.07); },     // 단검 두 번
    blade(p) { this.noise(0.09, 2600, 700, 0.5, 0.8); this.tone(1850 * p, 0.14, 'triangle', 0.1, 0.8); this.tone(2790 * p, 0.1, 'sine', 0.07, 0.9); this.tone(150, 0.1, 'sine', 0.3, 0.5); },
    stab(p) { this.noise(0.06, 4200, 1500, 0.4, 0.9); this.tone(2400 * p, 0.07, 'triangle', 0.07, 0.7); },
    draw(p) { this.noise(0.12, 380 * p, 760 * p, 0.12, 4); },                                                                           // 시위 당김
    bow(p) { this.tone(310 * p, 0.16, 'triangle', 0.3, 0.45); this.noise(0.14, 1500, 4200, 0.22, 1.4); },                               // 시위 놓음
    arrow(p) { this.noise(0.05, 1400, 420, 0.5, 0.9); this.tone(190 * p, 0.09, 'sine', 0.35, 0.45); },
    magic(p) { this.tone(520 * p, 0.22, 'sine', 0.16, 1.9); this.tone(780 * p, 0.2, 'triangle', 0.06, 1.7); },
    spell(p) { this.noise(0.2, 1300, 260, 0.3, 0.7); this.tone(360 * p, 0.22, 'sine', 0.2, 0.4); },
    holy(p) { this.tone(1046 * p, 0.24, 'sine', 0.13); this.tone(1568 * p, 0.3, 'sine', 0.07); },
    light(p) { this.tone(1318 * p, 0.2, 'sine', 0.12, 1.2); this.noise(0.1, 5000, 7500, 0.08, 2); },
    guard() { this.tone(620, 0.3, 'triangle', 0.2, 0.9); this.tone(1480, 0.35, 'sine', 0.1); this.noise(0.12, 3200, 1400, 0.25, 1); },  // 기사 스킬
    thump(p) { this.tone(120 * p, 0.12, 'sine', 0.35, 0.5); this.noise(0.06, 700, 260, 0.2, 0.8); },                                    // 몬스터
  },
};
/** Per job: sound of the move and of the blow, where the shot leaves the cat (from its feet), colour. */
const STYLE = {
  knight: { near: true, go: 'swing', hit: 'blade', color: '#bfe4ff' },
  assassin: { near: true, go: 'slash', hit: 'stab', color: '#ff9ad0' },
  archer: { go: 'bow', hit: 'arrow', from: [42, -57], color: '#ffe9b0' },
  mage: { go: 'magic', hit: 'spell', from: [51, -122], color: '#7fb4ff' },
  priest: { go: 'holy', hit: 'light', from: [48, -109], color: '#ffe27a' },
};
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

const ATTACK = {
  shots: [], marks: [], rays: [], cut: {},
  clear() { this.shots = []; this.marks = []; this.rays = []; },
  /** The moment of a drawn motion at k (0..1), or null for a cat without the drawings. */
  film(u, name, k) {
    const im = filmArt(u.id + starsOf(u.id), name), f = im && FILMS[u.cls][name]; if (!im) return null;
    let i = 5; while (i > 0 && k < f.at[i]) i--; return { im, i, ox: FILMS[u.cls].ox, head: f.head && f.head[i], k: k - f.at[i] };
  },
  /** The cat lifts its staff and prays; returns the seconds until the light leaves it, 0 for a cat without the motion. */
  pray(u, pals) {
    if (!this.film(u, 'heal', 0)) return 0; const v = HUNT.look(u), T = tune.st_heal; v.act = { t: 0, T, heal: true, turn: false };
    const wait = T * 0.42; this.rays.push({ u, t: -wait, T: T * 0.45 });
    SKILLFX.after(wait, () => { const a = this.tip(u); for (const p of pals) { const q = HUNT.at(p); this.shots.push({ cls: 'priest', soft: true, a, b: { x: q.x, y: q.y - 70 }, t: 0, wait: 0, fly: tune.st_heal_fly, color: '#a8ffb8' }); } });
    return wait + tune.st_heal_fly;
  },
  /** The mage floats and calls the stars; returns the seconds until they fall, 0 for a cat without the motion. */
  spell(u) {
    if (!this.film(u, 'skill', 0)) return 0; const T = tune.st_spell, wait = T * 0.34; HUNT.look(u).act = { t: 0, T, heal: true, name: 'skill', turn: false }; this.rays.push({ u, t: -wait, T: T * 0.45, blue: true }); return wait;
  },
  /** The archer leaps and shoots at the sky; returns the seconds until the arrows leave the bow, 0 for a cat without the motion. */
  volley(u) {
    if (!this.film(u, 'skill', 0)) return 0; const T = tune.st_volley; HUNT.look(u).act = { t: 0, T, heal: true, name: 'skill', turn: false }; return T * 0.4;
  },
  /** The knight sets its shield before the team; returns the seconds until the shields stand, 0 for a cat without the motion. */
  guard(u) {
    if (!this.film(u, 'guard', 0)) return 0; const T = tune.st_guard; HUNT.look(u).act = { t: 0, T, guard: true, turn: false }; return T * 0.4;
  },
  /** The assassin leaps onto its foe and back (HUNT.look(u).foe, set by the blow); returns the seconds until it strikes, 0 for a cat without the motion. */
  ambush(u) {
    if (!this.film(u, 'skill', 0)) return 0; const T = tune.st_ambush, v = HUNT.look(u); v.foe = null; v.act = { t: 0, T, heal: true, name: 'skill', turn: false };
    SKILLFX.after(T * 0.42, () => HITSFX.play('slash')); return T * 0.5;
  },
  /** Where the head of the staff is now. */
  tip(u) {
    const p = HUNT.at(u), q = this.pose(u) || { film: this.film(u, 'attack', 0), lean: 0, back: 0, lift: 0, tall: 1 }, k = 150 / 400; if (!q.film) return { x: p.x + 48, y: p.y - 109 };
    const x = (q.film.head[0] - q.film.ox) * k * (2 - q.tall), y = (q.film.head[1] - 480) * k * q.tall, a = Math.cos(q.lean), b = Math.sin(q.lean);
    return { x: p.x + q.back + x * a - y * b, y: p.y - q.lift + x * b + y * a };
  },
  /** A cat begins its attack on foe; returns the seconds until the blow is seen. */
  start(u, foe) {
    const s = STYLE[u.cls], v = HUNT.look(u), drawn = !s.near && !!this.film(u, 'attack', 0), T = drawn ? tune.st_time : tune.at_time;
    if (drawn) {
      const busy = v.act && v.act.heal, wait = busy ? T * 0.2 : T * 0.5, b = HUNT.mid(foe); if (!busy) { v.act = { t: 0, T, foe, turn: false }; if (u.cls === 'archer') HITSFX.play('draw'); } // a prayer is not broken off
      SKILLFX.after(wait, () => { if (u.hp > 0 || v.hold > 0) HITSFX.play(s.go); });
      this.shots.push({ cls: u.cls, u, a: this.tip(u), b, t: -wait, wait, fly: tune.at_fly, color: s.color }); return wait + tune.at_fly;
    }
    const busy = v.act && (v.act.guard || v.act.name === 'skill');
    if (busy) { // the guard is held, or the leap ends, before the cat runs
      const wait = Math.max(0, v.act.T * (v.act.guard ? 0.7 : 0.97) - v.act.t); SKILLFX.after(wait, () => { if ((u.hp > 0 || v.hold > 0) && !(v.act && v.act.name === 'skill' && v.act.t < v.act.T * 0.9)) v.act = { t: 0, T, foe, turn: false }; }); SKILLFX.after(wait + T * 0.26, () => HITSFX.play(s.go)); return wait + T * 0.4;
    }
    v.act = { t: 0, T, foe, turn: v.act ? !v.act.turn : false };
    if (s.near) { SKILLFX.after(T * 0.26, () => HITSFX.play(s.go)); return T * 0.4; }
    const p = HUNT.at(u), a = { x: p.x + s.from[0], y: p.y + s.from[1] }, b = HUNT.mid(foe), wait = T * 0.3, fly = tune.at_fly;
    if (u.cls === 'archer') HITSFX.play('draw');
    SKILLFX.after(wait, () => { if (u.hp > 0 || v.hold > 0) HITSFX.play(s.go); });
    this.shots.push({ cls: u.cls, a, b, t: -wait, wait, fly, color: s.color }); return wait + fly;
  },
  /** The blow lands at m. */
  land(cls, m, big) {
    HITSFX.play(STYLE[cls].hit); this.marks.push({ cls, x: m.x, y: m.y, t: 0, big, r: vr() * 0.5 - 0.25 });
    if (cls === 'knight') burst(m.x, m.y, '#ffe9b0', 5, 240, 3); else if (cls === 'mage') burst(m.x, m.y, '#8fc0ff', 7, 170, 4); else if (cls === 'priest') burst(m.x, m.y, '#fff0a8', 6, 130, 3);
  },
  update(dt) {
    for (const [, v] of HUNT.seen) if (v.act && (v.act.t += dt) >= v.act.T) { v.last = v.act.turn; v.act = null; }
    for (const s of this.shots) { if (s.u && s.t < 0) s.a = this.tip(s.u); s.t += dt; }
    for (const r of this.rays) r.t += dt; this.rays = this.rays.filter(r => r.t < r.T && r.u.hp > 0); this.shots = this.shots.filter(s => s.t < s.fly);
    for (const m of this.marks) m.t += dt; this.marks = this.marks.filter(m => m.t < 0.26);
  },
  /** How far a cat that fights with a blade has run from its place. */
  runAt(u) {
    const a = HUNT.look(u).act;
    if (a && a.name === 'skill' && u.cls === 'assassin') { // over in the leap, down on the foe, and back
      const e = HUNT.look(u).foe; if (!e) return [0, 0]; const p = HUNT.at(u), q = HUNT.at(e), k = a.t / a.T, w = ease((k - 0.12) / 0.36) * (1 - ease((k - 0.78) / 0.22)); return [(q.x - (e.boss ? 150 : 105) - p.x) * w, (q.y + 6 - p.y) * w];
    }
    if (!a || !a.foe || !STYLE[u.cls].near) return [0, 0];
    const p = HUNT.at(u), q = HUNT.at(a.foe), k = a.t / a.T, w = k < 0.6 ? ease(k / 0.28) : 1 - ease((k - 0.6) / 0.4), low = u.cls === 'assassin';
    return [(q.x - (a.foe.boss ? 140 : 92) - (low ? 14 : 0) - p.x) * w, (q.y + (low ? 16 : -4) - p.y) * w];
  },
  /** Pose of a cat: lean (radians), and for a blade its turn and how far the hand has moved. */
  pose(u) {
    const a = HUNT.look(u).act; if (!a || (u.hp <= 0 && !HUNT.look(u).hold)) return null; const k = a.t / a.T;
    const film = this.film(u, a.name || (a.heal ? 'heal' : a.guard ? 'guard' : 'attack'), k);
    if (film && u.cls === 'knight') {
      const give = 0.04 * Math.max(0, 1 - film.k * a.T / 0.09), low = film.i === 0 || film.i > 2;
      if (a.guard) return { film, lean: 0, back: 9 * ease((k - 0.38) / 0.06) * (1 - ease((k - 0.8) / 0.18)), lift: 7 * ease((k - 0.2) / 0.1) * (1 - ease((k - 0.36) / 0.05)), tall: 1 + (low ? -give : give) };
      return { film, lean: 0.05 * ease((k - 0.05) / 0.1) * (1 - ease((k - 0.5) / 0.2)), back: 0, lift: 0, tall: 1 + (low ? -give : give), arc: k > 0.28 && k < 0.6 ? (k - 0.28) / 0.32 : -1 };
    }
    if (film && u.cls === 'assassin') {
      const give = 0.04 * Math.max(0, 1 - film.k * a.T / 0.08), low = a.heal ? film.i === 0 || film.i > 3 : film.i !== 1;
      return { film, lean: 0, back: 0, lift: a.heal ? 95 * ease((k - 0.1) / 0.2) * (1 - ease((k - 0.38) / 0.12)) : 0, tall: 1 + (low ? -give : give), arc: !a.heal && k > 0.28 && k < 0.6 ? (k - 0.28) / 0.32 : -1 };
    }
    if (film) { // the drawings hold the pose; the code adds the float, the push and a small give as each one comes
      const give = 0.035 * Math.max(0, 1 - film.k * a.T / 0.09), up = a.heal ? ease((k - 0.22) / 0.16) * (1 - ease((k - 0.72) / 0.15)) : 0, hit = a.heal ? 0 : ease((k - 0.4) / 0.1) * (1 - ease((k - 0.7) / 0.28));
      if (a.heal && u.cls === 'archer') return { film, lean: 0, back: 0, lift: 34 * ease((k - 0.1) / 0.18) * (1 - ease((k - 0.66) / 0.18)), tall: 1 + (film.i === 0 || film.i === 5 ? -give : give) };
      return { film, lean: a.heal ? 0 : -0.03 * ease(k / 0.25) * (1 - ease((k - 0.38) / 0.08)), back: 12 * hit, lift: 18 * up + Math.sin(k * 16) * 2 * up, tall: 1 + (film.i === 0 || film.i === 4 ? -give : give) };
    }
    if (!STYLE[u.cls].near) { const d = u.cls === 'archer' ? -0.09 : -0.05; return { lean: k < 0.3 ? d * ease(k / 0.3) : -d * 1.2 * (1 - ease((k - 0.3) / 0.4)), back: k < 0.3 ? -5 * ease(k / 0.3) : 6 * (1 - ease((k - 0.3) / 0.4)) }; }
    const up = ease(k / 0.26), go = ease((k - 0.26) / 0.18), home = ease((k - 0.62) / 0.38), kn = u.cls === 'knight';
    return { lean: (-0.1 * up + 0.28 * go) * (1 - home), back: 0, turn: (kn ? -0.5 * up + 3.2 * go : -1.1 * up + 2.7 * go) * (1 - home), hand: kn ? [95 * go * (1 - home), -20 * go * (1 - home)] : [14 * go * (1 - home), 0], arc: k > 0.28 && k < 0.6 ? (k - 0.28) / 0.32 : -1 };
  },
  /** The side picture in two parts, cat and weapon, cut once. */
  parts(key) {
    if (this.cut[key] || !WEAPONS[key]) return this.cut[key]; const im = ART['side-' + key]; if (!artReady(im)) return null;
    const pts = WEAPONS[key][0].split(' ').map(p => p.split(',').map(Number)), make = (op, edge = 0) => {
      const c = document.createElement('canvas'); c.width = 480; c.height = 470; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 480, 470);
      g.globalCompositeOperation = op; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); if (edge) { g.lineWidth = edge; g.lineJoin = 'round'; g.stroke(); } return c; // the edge takes the outline that was left standing
    };
    return (this.cut[key] = { body: make('destination-out', 12), arm: make('destination-in'), x: WEAPONS[key][1], y: WEAPONS[key][2] });
  },
  /** The bright path of a blade in front of a cat with its feet at (x, y). */
  drawArc(u, x, y, k) {
    const kn = u.cls === 'knight', col = STYLE[u.cls].color, one = (cx, cy, r, a0, a1, w) => {
      const s = a0 + (a1 - a0) * Math.max(0, k * 1.6 - 0.6), e = a0 + (a1 - a0) * Math.min(1, k * 1.9), n = 16; if (Math.abs(e - s) < 0.05) return;
      for (const [ww, c, al] of [[w, col, 0.55], [w * 0.5, '#fff', 0.95]]) {
        ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = s + (e - s) * i / n; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
        for (let i = n; i >= 0; i--) { const a = s + (e - s) * i / n, q = r - ww * Math.sin(Math.PI * Math.pow(i / n, 1.6)); ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
        ctx.closePath(); ctx.fillStyle = c; ctx.globalAlpha = al * Math.min(1, (1 - k) * 2.5); ctx.fill();
      }
    };
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 14;
    if (kn) one(x + 12, y - 62, 92, -2.2, 0.95, 34);
    else { one(x + 34, y - 58, 66, -1.7, 0.9, 22); one(x + 34, y - 52, 66, 1.5, -1.0, 18); }
    ctx.restore();
  },
  arrowAt(x, y, r, a = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.globalAlpha = a; ctx.lineCap = 'round';
    ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-4, 0); ctx.stroke(); ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#2a1608';
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fillStyle = '#eef4ff'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-46, -7); ctx.lineTo(-54, -7); ctx.lineTo(-47, 0); ctx.lineTo(-54, 7); ctx.lineTo(-46, 7); ctx.closePath(); ctx.fillStyle = '#ff6a5a'; ctx.fill(); ctx.stroke(); ctx.restore();
  },
  draw() {
    for (const r of this.rays) { // the light of a prayer, round the head of the staff
      const p = this.tip(r.u), on = r.t < 0 ? ease(1 + r.t / 0.3) : 1 - ease((r.t / r.T - 0.5) / 0.5); if (on <= 0) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, `rgba(${r.blue ? '205,225,255' : '255,246,190'},${0.7 * on})`); g.addColorStop(0.4, `rgba(${r.blue ? '140,175,255' : '190,255,190'},${0.2 * on})`); g.addColorStop(1, r.blue ? 'rgba(130,160,255,0)' : 'rgba(160,255,190,0)'); ctx.fillStyle = g; ctx.fillRect(-74, -74, 148, 148);
      ctx.fillStyle = `rgba(${r.blue ? '215,230,255' : '255,250,210'},${0.34 * on})`; for (let i = 0; i < 8; i++) { const a = state.t * 0.9 + i * Math.PI / 4, R = (i % 2 ? 46 : 70) * (0.7 + 0.3 * on); ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.09) * 14, Math.sin(a - 0.09) * 14); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a + 0.09) * 14, Math.sin(a + 0.09) * 14); ctx.closePath(); ctx.fill(); }
      if (r.t > 0) { const w = Math.min(1, r.t / 0.4); ctx.globalAlpha = 1 - w; ctx.strokeStyle = r.blue ? '#d8e6ff' : '#eaffd8'; ctx.lineWidth = 7 * (1 - w) + 1; ellipse(0, 0, 18 + 70 * w, 18 + 70 * w); ctx.stroke(); }
      ctx.restore();
    }
    for (const s of this.shots) {
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, rise = s.cls === 'archer' ? 26 : 34, at = k => ({ x: s.a.x + dx * k, y: s.a.y + dy * k - Math.sin(k * Math.PI) * rise }), k = Math.max(0, s.t / s.fly), p = at(k), ch = s.t < 0 ? 1 + s.t / s.wait : 1;
      if (s.cls === 'archer') {
        if (s.t < 0 && s.u) continue; // the drawing holds the arrow
        if (s.t < 0) { this.arrowAt(p.x + 14 - ch * 16, p.y, Math.atan2(dy - rise * 3, dx) * 0.6, Math.min(1, ch * 3)); continue; }
        const q = at(Math.max(0, k - 0.12)), g = ctx.createLinearGradient(q.x, q.y, p.x, p.y); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,240,200,0.75)');
        ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
        const n = at(Math.min(1, k + 0.02)), o = at(Math.min(1, k + 0.02) - 0.02); this.arrowAt(p.x, p.y, Math.atan2(n.y - o.y, n.x - o.x)); continue;
      }
      ctx.save(); ctx.shadowColor = s.color; ctx.shadowBlur = 16;
      if (s.soft) { for (let i = 5; i >= 0; i--) { const q = at(Math.max(0, k - i * 0.05)); ctx.globalAlpha = 0.9 - i * 0.15; this.star(q.x, q.y, 15 - i * 2, state.t * 5 + i, i ? s.color : '#fff'); } ctx.restore(); continue; }
      if (s.t < 0) { ctx.globalAlpha = ch; ellipse(p.x, p.y, 4 + 9 * ch, 4 + 9 * ch); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = s.color; ellipse(p.x, p.y, 30 - 16 * ch, 30 - 16 * ch); ctx.stroke(); ctx.restore(); continue; }
      for (let i = 6; i > 0; i--) { const q = at(Math.max(0, k - i * 0.035)); ctx.globalAlpha = 0.5 - i * 0.07; ellipse(q.x, q.y, 12 - i * 1.4, 12 - i * 1.4); ctx.fillStyle = s.color; ctx.fill(); }
      ctx.globalAlpha = 1; if (s.cls === 'priest') this.star(p.x, p.y, 17, state.t * 6, s.color); else { ellipse(p.x, p.y, 14, 14); ctx.fillStyle = s.color; ctx.fill(); }
      ellipse(p.x, p.y, 8, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    }
    for (const m of this.marks) {
      const k = m.t / 0.26, s = m.big ? 1.4 : 1; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(m.x, m.y); ctx.shadowColor = STYLE[m.cls].color; ctx.shadowBlur = 12; ctx.lineCap = 'round';
      if (m.cls === 'knight' || m.cls === 'assassin') for (const r of m.cls === 'knight' ? [0.75] : [0.7, -0.7]) { ctx.save(); ctx.rotate(r + m.r); const L = 62 * s * ease(k * 3), w = (m.cls === 'knight' ? 8 : 5) * (1 - k); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -w); ctx.lineTo(L, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
      else if (m.cls === 'archer') { ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i * 1.047 + m.r, r0 = 10 + 20 * k, r1 = 18 + 34 * k; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); } }
      else { ctx.strokeStyle = STYLE[m.cls].color; ctx.lineWidth = 6 * (1 - k) + 1; ellipse(0, 0, 14 + 40 * k * s, 14 + 40 * k * s); ctx.stroke(); if (m.cls === 'priest') this.star(0, 0, 30 * (1 - k * 0.5), m.r, '#fff6c8'); }
      ctx.restore();
    }
  },
  star(x, y, r, a, color) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.38 : r, b = a + i * Math.PI / 4; ctx.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } ctx.closePath(); ctx.fillStyle = color; ctx.fill(); },
};
