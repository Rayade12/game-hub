// PROTOTYPE - NOT FOR PRODUCTION
// The pictures of the five skills: sprite sheets of pixelfx (assets/fx, js/fxsheets.js) played over the
// hunt. Drawing only; js/hunt.js decides what a skill does.
'use strict';
for (const k of Object.keys(FX_SHEETS)) { const im = new Image(); im.src = `assets/fx/${k}.webp`; ART['fx-' + k] = im; }
/** Where the middle of a blow lies in its sheet: to the right of the anchor and above it. */
const FX_MID = { spark: [0, 24], twin: [30, 25], pierce: [0, 24], zap: [0, 0], claw: [30, 22], blunt: [0, 20], poof: [0, 22] };
const SKILLFX = {
  list: [], waits: [],
  clear() { this.list = []; this.waits = []; },
  /** Plays a sheet at (x, y). o: back (behind the units), wait, size (times fx_size), life (seconds, repeats the sheet), to {x, y} (flies there), on (a cat it moves with), rate, fade, alpha */
  play(k, x, y, o = {}) { this.list.push({ k, x, y, t: -(o.wait || 0), size: 1, rate: 1, fade: 0.2, ...o, life: o.life || FX_SHEETS[k].n / FX_FPS / (o.rate || 1) }); },
  /** Plays a blow's sheet with its middle on m. */
  hit(k, m, size, o = {}) { const [cx, cy] = FX_MID[k], s = tune.fx_size * size, f = o.flip ? -1 : 1; this.play(k, m.x - cx * s * f, m.y + cy * s, { size, ...o }); },
  /** Runs something later, in the time of the fight. */
  after(s, fn) { this.waits.push({ s, fn }); },
  update(dt) {
    for (const e of this.list) e.t += dt; this.list = this.list.filter(e => e.t < e.life);
    const due = []; this.waits = this.waits.filter(w => (w.s -= dt) > 0 || (due.push(w), false)); for (const w of due) w.fn();
  },
  draw(back) {
    ctx.save(); ctx.imageSmoothingEnabled = false;
    for (const e of this.list) {
      if (e.t < 0 || !!e.back !== back || !artReady(ART['fx-' + e.k])) continue;
      const S = FX_SHEETS[e.k], i = Math.floor(e.t * e.rate * FX_FPS) % S.n, s = tune.fx_size * e.size, p = e.to ? Math.min(1, e.t / e.life) : 0;
      ctx.globalAlpha = Math.min(1, (e.life - e.t) / e.fade) * (e.alpha || 1);
      ctx.save(); if (e.on) ctx.translate(...HUNT.dashAt(e.on)); ctx.translate(e.x + (e.to ? (e.to.x - e.x) * p : 0), e.y + (e.to ? (e.to.y - e.y) * p : 0)); if (e.flip) ctx.scale(-1, 1); if (e.to) ctx.rotate(Math.atan2(e.to.y - e.y, e.to.x - e.x));
      ctx.drawImage(ART['fx-' + e.k], (i % S.cols) * S.w, Math.floor(i / S.cols) * S.h, S.w, S.h, -S.ox * s, -S.oy * s, S.w * s, S.h * s); ctx.restore();
    }
    ctx.restore();
  },
  /** A cat uses its skill. */
  cast(u, f) {
    const p = HUNT.at(u), pals = f.cats.filter(c => c.hp > 0);
    if (u.cls === 'knight') { const wait = ATTACK.guard(u); SKILLFX.after(wait, () => HITSFX.play('guard')); for (const c of pals) { const q = HUNT.at(c); this.play('shield', q.x, q.y - 4, { life: tune.fx_shield, size: 0.87, fade: 0.4, on: c, wait }); } }
    else if (u.cls === 'archer') { // the arrows go up at 50 degrees and come down on the enemies (strike)
      const wait = ATTACK.volley(u), r = tune.sk_aim * Math.PI / 180; this.play('leaf', p.x, p.y + 8, { size: 0.8, wait, back: wait > 0 });
      if (wait) this.after(wait, () => { HITSFX.play('bow'); const a = ATTACK.tip(u); for (let i = 0; i < 6; i++) this.play('arrow', a.x, a.y, { wait: i * 0.05, life: 0.3, to: { x: a.x + Math.cos(r + (i % 3 - 1) * 0.09) * 760, y: a.y - Math.sin(r + (i % 3 - 1) * 0.09) * 760 }, size: 0.8, fade: 0.01 }); }); else HITSFX.play('bow');
    }
    else if (u.cls === 'mage') { const wait = ATTACK.spell(u); this.play('rune', p.x, p.y, { back: true, size: 1.25 }); this.play('stars', 975, 515, { rate: 1.5, size: 1.1, wait }); }
    else if (u.cls === 'priest') { const d = ATTACK.pray(u, pals); this.play('heal', 312, 480, { back: true, rate: 1.4, wait: d ? tune.st_heal * 0.42 : 0 }); return d; }
    else { const wait = ATTACK.ambush(u); if (!wait) HUNT.look(u).dash = 1; else this.play('slam', p.x + 20, p.y + 6, { back: true, wait, size: 0.42, rate: 1.3, on: u }); }
  },
  /** Seconds until the blow of a skill is seen: number i of the skill of cat u. */
  delay(u, i) { const cls = u.cls; return cls === 'archer' ? (ATTACK.film(u, 'skill', 0) ? tune.st_volley * 0.4 + 0.5 + i * 0.08 : 0.12 + i * 0.09) : cls === 'mage' ? 0.4 + (ATTACK.film(u, 'skill', 0) ? tune.st_spell * 0.34 : 0) : cls === 'assassin' ? (ATTACK.film(u, 'skill', 0) ? tune.st_ambush * 0.5 : 0.42) : 0; },
  /** What flies to the target before that. */
  strike(e, m, i) {
    const a = HUNT.mid(e.by), p = HUNT.at(e.u), d = this.delay(e.by, i);
    if (e.by.cls === 'archer' && ATTACK.film(e.by, 'skill', 0)) { const t = 0.2, r = tune.sk_aim * Math.PI / 180; this.play('arrow', m.x - Math.cos(r) * 560, m.y - Math.sin(r) * 560, { wait: d - t, life: t, to: m, size: 0.8, fade: 0.01 }); this.play('spark', m.x, m.y + 75, { wait: d, size: 0.9 }); }
    else if (e.by.cls === 'archer') { const y = a.y + (i % 3 - 1) * 14, t = 0.2; this.play('arrow', a.x + 40, y, { wait: Math.max(0, d - t), life: t, to: m, size: 0.8, fade: 0.01 }); this.play('spark', m.x, m.y + 75, { wait: d, size: 0.9 }); }
    else if (e.by.cls === 'assassin') { this.play('flurry', p.x - (e.u.boss ? 150 : 125), p.y - (e.u.boss ? 30 : 0), { rate: 1.3, size: e.u.boss ? 1.15 : 0.9, wait: Math.max(0, d - 0.42) }); this.play('crit', m.x, m.y + 30, { wait: d, size: 0.75 }); }
  },
};
