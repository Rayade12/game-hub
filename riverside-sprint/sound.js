// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2026-12-30
// All sound is made here with Web Audio: engine, wind, tyres, passing cars, crashes.
'use strict';

class CarSound {
  /** ac: the audio context; out: the gain everything goes through (mute and volume). */
  constructor(ac, out) {
    this.ac = ac; this.out = out; const R = lookRng(99);
    const n = this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
    const loop = to => { const s = ac.createBufferSource(); s.buffer = n; s.loop = true; s.connect(to); s.start(); return s; };
    const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    // Tunnel echo: two short delays feeding back, opened only inside
    this.echo = gain(0, out); for (const t of [0.061, 0.097]) { const dl = ac.createDelay(0.5), fb = ac.createGain(); dl.delayTime.value = t; fb.gain.value = 0.55; dl.connect(fb).connect(dl); dl.connect(this.echo); (this.sends ||= []).push(dl); }
    this.bus = gain(1, out); for (const s of this.sends) this.bus.connect(s);
    // Engine: firing note, its half and a rough upper note, driven into a soft clip, opened by the throttle
    this.eng = gain(0, this.bus); this.engLow = filt('lowpass', 500, 0.8, this.eng);
    const sh = ac.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.6); sh.curve = cv; sh.connect(this.engLow);
    this.osc = [['sawtooth', 1, 0.42], ['square', 0.5, 0.3], ['sawtooth', 1.505, 0.16], ['triangle', 0.25, 0.4]].map(([type, k, v]) => { const o = ac.createOscillator(); o.type = type; o.connect(gain(v, sh)); o.start(); return { o, k }; });
    this.breath = gain(0, sh); loop(filt('bandpass', 420, 0.7, this.breath));
    // A second engine for whichever rival is closest
    this.riv = gain(0, this.bus); const rl = filt('lowpass', 900, 0.7, this.riv); this.rosc = [1, 0.5].map(k => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.connect(gain(0.35, rl)); o.start(); return { o, k }; });
    this.wind = gain(0, this.bus); this.windF = filt('bandpass', 500, 0.5, this.wind); loop(this.windF);
    this.road = gain(0, this.bus); loop(filt('lowpass', 190, 0.6, this.road));
    this.sq = gain(0, this.bus); this.sqF = filt('bandpass', 1050, 7, this.sq); loop(this.sqF); this.sqO = ac.createOscillator(); this.sqO.type = 'triangle'; this.sqO.connect(gain(0.05, this.sq)); this.sqO.start();
    this.scr = gain(0, this.bus); loop(filt('bandpass', 2300, 2.2, this.scr));
    this.tow = gain(0, this.bus); this.towF = filt('bandpass', 260, 1.6, this.tow); loop(this.towF);
  }
  /** Follows the car each frame. v: { rpm, thr, speed, slip, scrape, tow, tunnel, rival: {gap, rpm} | null, on } */
  update(v) {
    const t = this.ac.currentTime, set = (p, x, k = 0.05) => p.setTargetAtTime(x, t, k), on = v.on ? 1 : 0, f = v.rpm / 60 * 3;
    for (const { o, k } of this.osc) set(o.frequency, f * k, 0.02);
    set(this.engLow.frequency, 260 + v.rpm * 0.16 + v.thr * (900 + v.rpm * 0.32), 0.04); set(this.eng.gain, on * (0.11 + 0.17 * v.thr), 0.05); set(this.breath.gain, on * v.thr * 0.25);
    const s = Math.min(1.2, v.speed / 70); set(this.wind.gain, on * s * s * 0.34); set(this.windF.frequency, 350 + s * 900); set(this.road.gain, on * Math.min(1, v.speed / 30) * 0.42);
    const q = Math.max(0, Math.min(1, v.slip)); set(this.sq.gain, on * q * 0.5, 0.04); set(this.sqF.frequency, 800 + q * 420); set(this.sqO.frequency, 700 + q * 260);
    set(this.scr.gain, on * (v.scrape ? 0.45 : 0), 0.03); set(this.tow.gain, on * v.tow * 0.55, 0.12); set(this.towF.frequency, 200 + v.tow * 260); set(this.echo.gain, on * v.tunnel * 0.5, 0.1);
    const r = v.rival; set(this.riv.gain, on && r ? 0.16 * Math.max(0, 1 - Math.abs(r.gap) / 45) : 0, 0.1); if (r) for (const { o, k } of this.rosc) set(o.frequency, r.rpm / 60 * 3 * k * (r.gap > 0 ? 0.98 : 1.04), 0.05);
  }
  hush() { this.update({ rpm: 900, thr: 0, speed: 0, slip: 0, scrape: 0, tow: 0, tunnel: 0, rival: null, on: false }); }
  burst(type, f0, f1, q, vol, dur, pan = 0, at = 0) {
    const ac = this.ac, t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.06, dur * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan;
    s.connect(b).connect(g).connect(p).connect(this.bus); s.start(t, (f0 * 7 % 13) / 10); s.stop(t + dur + 0.02);
  }
  note(f, dur, type, vol, pan = 0, f1 = f, at = 0) {
    const ac = this.ac, t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); p.pan.value = pan;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(p).connect(this.bus); o.start(t); o.stop(t + dur + 0.02);
  }
  whoosh(pan, big) { this.burst('bandpass', big ? 520 : 900, big ? 150 : 260, 0.9, big ? 0.9 : 0.55, big ? 0.6 : 0.4, pan); }
  horn(pan, big) { for (const f of big ? [220, 277] : [410, 515]) this.note(f, 0.42, 'square', 0.07, pan, f * 0.9); }
  crash(k) { k = Math.max(0.15, Math.min(1, k)); this.burst('lowpass', 1800 * k + 500, 120, 0.7, 1.1 * k, 0.28 + k * 0.5); this.burst('highpass', 3200, 1500, 0.8, 0.4 * k, 0.25 + k * 0.5, 0, 0.03); this.note(95, 0.22, 'sine', 0.8 * k, 0, 38); if (k > 0.5) for (let i = 0; i < 5; i++) this.note(2100 + i * 430, 0.07, 'triangle', 0.05, 0, 1500, 0.12 + i * 0.07); }
  shift() { this.burst('lowpass', 700, 180, 1, 0.3, 0.09); }
  beep(go) { this.note(go ? 1040 : 520, go ? 0.7 : 0.22, 'square', 0.12); }
  chime(good) { (good ? [523, 659, 784, 1047] : [392, 330, 262]).forEach((f, i) => this.note(f, 0.32, 'triangle', 0.3, 0, f, i * 0.12)); }
  tick() { this.note(880, 0.06, 'triangle', 0.2); }
}
