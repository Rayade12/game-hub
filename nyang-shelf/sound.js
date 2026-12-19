/* 냥냥 선반 - 아기 고양이 소리.
   녹음 파일 없이 브라우저(Web Audio)에서 바로 만듭니다.
   목소리 원리: 높은 음(아기 고양이 860~1355Hz)이 "미-야-우"처럼 올라갔다 내려가고,
   입 모양에 해당하는 공명(포먼트)이 "이 → 아 → 우" 쪽으로 옮겨 갑니다. */
(function (root) {
  'use strict';
  var KEY = 'nyang-shelf-sound';
  var ctx = null, master = null, noiseBuf = null;
  // 기준값은 tuning.js 의 sound 에 있습니다. 없으면 아래 기본값.
  var S = (root.TUNING && root.TUNING.sound) || { volume: 0.32, pitchLow: 860, pitchStep: 45, pickVol: 0.26, pickDur: [0.55, 0.7],
    dropVol: 0.16, dropDur: [0.32, 0.4], dropPitchRatio: 1.15, colorJitter: 0.02, happy: [1180, 1340], no: 700, win: [1060, 1200, 1100, 1380] };
  var DEFAULT_YAONG = { vol: 0.4, dur: [0.62, 0.74], vibratoHz: 7, vibratoDepth: 0.035,
    pitch: [[0, 0.88], [0.1, 1.12], [0.32, 1.1], [0.46, 1.16], [0.75, 0.92], [1, 0.8]],
    mouth: [[0, 2700], [0.12, 1750], [0.34, 1650], [0.55, 950], [1, 720]] };
  var on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  /** 첫 터치 때 오디오를 켭니다 (브라우저는 사용자가 누르기 전에는 소리를 막음). */
  function audio() {
    if (!on) return null;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createDynamicsCompressor();
      var vol = ctx.createGain(); vol.gain.value = S.volume; // 전체 크기
      master.connect(vol).connect(ctx.destination);
      // 숨소리용 잡음
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  /** 야옹 한 번. pitch: 기본 음 높이(Hz), dur: 길이(초), vol: 크기, at: 몇 초 뒤에 */
  function mew(opt) {
    var c = audio(); if (!c) return;
    opt = opt || {};
    var t = c.currentTime + (opt.at || 0);
    var dur = opt.dur || rand(S.pickDur[0], S.pickDur[1]);
    var jit = opt.jitter == null ? 0.06 : opt.jitter;   // 누를 때마다 조금씩 다른 음높이
    var f0 = (opt.pitch || 980) * rand(1 - jit, 1 + jit);
    var vol = opt.vol == null ? 0.32 : opt.vol;

    // 성대: 톱니파(배음이 많음) + 삼각파(부드러움)
    var saw = c.createOscillator(); saw.type = 'sawtooth';
    var tri = c.createOscillator(); tri.type = 'triangle';
    [saw, tri].forEach(function (o) {
      o.frequency.setValueAtTime(f0 * 0.82, t);
      o.frequency.linearRampToValueAtTime(f0 * 1.15, t + dur * 0.28);   // "미-" 올라감
      o.frequency.linearRampToValueAtTime(f0 * 1.05, t + dur * 0.55);   // "야-"
      o.frequency.exponentialRampToValueAtTime(f0 * 0.72, t + dur);     // "우" 내려감
    });
    // 떨림(비브라토)
    var lfo = c.createOscillator(); lfo.frequency.value = rand(22, 30);
    var lfoG = c.createGain(); lfoG.gain.value = f0 * 0.018;
    lfo.connect(lfoG); lfoG.connect(saw.frequency); lfoG.connect(tri.frequency);

    var sawG = c.createGain(); sawG.gain.value = 0.35;
    var triG = c.createGain(); triG.gain.value = 0.9;
    saw.connect(sawG); tri.connect(triG);

    // 입 모양(포먼트): 이 → 아 → 우
    var f1 = c.createBiquadFilter(); f1.type = 'peaking'; f1.Q.value = 3; f1.gain.value = 14;
    f1.frequency.setValueAtTime(2300, t);
    f1.frequency.linearRampToValueAtTime(1500, t + dur * 0.45);
    f1.frequency.linearRampToValueAtTime(950, t + dur);
    var f2 = c.createBiquadFilter(); f2.type = 'peaking'; f2.Q.value = 5; f2.gain.value = 8; f2.frequency.value = 3400;
    var soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.Q.value = 0.7;
    soft.frequency.setValueAtTime(5200, t);
    soft.frequency.linearRampToValueAtTime(2600, t + dur);             // 끝으로 갈수록 입을 다무는 느낌
    var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 380;
    sawG.connect(f1); triG.connect(f1);
    f1.connect(f2); f2.connect(soft); soft.connect(hp);

    // 크기 변화: 살짝 늦게 커졌다가 부드럽게 사라짐
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.07);              // 부드럽게 시작
    env.gain.linearRampToValueAtTime(vol * 0.8, t + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    hp.connect(env); env.connect(master);

    // 숨소리 조금
    var nz = c.createBufferSource(); nz.buffer = noiseBuf;
    var nzF = c.createBiquadFilter(); nzF.type = 'bandpass'; nzF.frequency.value = 3800; nzF.Q.value = 1.2;
    var nzG = c.createGain();
    nzG.gain.setValueAtTime(0.0001, t);
    nzG.gain.exponentialRampToValueAtTime(vol * 0.12, t + 0.03);
    nzG.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.8);
    nz.connect(nzF); nzF.connect(nzG); nzG.connect(master);

    var end = t + dur + 0.05;
    [saw, tri, lfo, nz].forEach(function (s) { s.start(t); s.stop(end); });
  }

  /** 값 곡선: pts = [[시간비율, 값], ...] 을 AudioParam 에 이어 붙입니다. */
  function curve(param, t, dur, pts, scale) {
    param.setValueAtTime(pts[0][1] * scale, t);
    for (var i = 1; i < pts.length; i++) param.linearRampToValueAtTime(pts[i][1] * scale, t + dur * pts[i][0]);
  }

  /** 고양이 들 때 "야-옹~". 두 마디: "야"(밝게 올라감) → "옹~"(동그랗게 내려가며 끝이 살랑 떨림).
      곡선 모양은 tuning.js 의 sound.yaong 에서 고칩니다. */
  function yaong(opt) {
    var c = audio(); if (!c) return;
    var Y = S.yaong || DEFAULT_YAONG;
    var t = c.currentTime + (opt.at || 0);
    var dur = rand(Y.dur[0], Y.dur[1]);
    var jit = opt.jitter == null ? 0.02 : opt.jitter;
    var f0 = opt.pitch * rand(1 - jit, 1 + jit);
    var vol = opt.vol * (Y.vol == null ? 0.4 : Y.vol); // 예전 "미야~" 와 비슷한 크기로

    var saw = c.createOscillator(); saw.type = 'sawtooth';
    var tri = c.createOscillator(); tri.type = 'triangle';
    [saw, tri].forEach(function (o) { curve(o.frequency, t, dur, Y.pitch, f0); });
    // 거친 떨림(목소리 결) + 끝에서 커지는 느린 떨림("~")
    var rough = c.createOscillator(); rough.frequency.value = rand(24, 30);
    var roughG = c.createGain(); roughG.gain.value = f0 * 0.012;
    var vib = c.createOscillator(); vib.frequency.value = Y.vibratoHz;
    var vibG = c.createGain();
    vibG.gain.setValueAtTime(0, t);
    vibG.gain.setValueAtTime(0, t + dur * 0.5);
    vibG.gain.linearRampToValueAtTime(f0 * Y.vibratoDepth, t + dur * 0.9);
    rough.connect(roughG); vib.connect(vibG);
    [roughG, vibG].forEach(function (g) { g.connect(saw.frequency); g.connect(tri.frequency); });

    var sawG = c.createGain(); sawG.gain.value = 0.3;
    var triG = c.createGain(); triG.gain.value = 0.95;
    saw.connect(sawG); tri.connect(triG);

    // 입 모양: "이(y)" → "아" → "오" → "ㅇ(콧소리)"
    var f1 = c.createBiquadFilter(); f1.type = 'peaking'; f1.Q.value = 3.2; f1.gain.value = 15;
    curve(f1.frequency, t, dur, Y.mouth, 1);
    var f2 = c.createBiquadFilter(); f2.type = 'peaking'; f2.Q.value = 4; f2.gain.value = 7;
    curve(f2.frequency, t, dur, [[0, 3600], [0.35, 3000], [1, 2200]], 1);
    var soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.Q.value = 0.7;
    curve(soft.frequency, t, dur, [[0, 6500], [0.38, 5000], [0.7, 2800], [1, 1800]], 1);
    var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 360;
    sawG.connect(f1); triG.connect(f1); f1.connect(f2); f2.connect(soft); soft.connect(hp);

    // 크기: "야"에서 확 커지고, 마디 사이 살짝 줄었다가 "옹"에서 다시 부풀고 사라짐
    var env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.045);
    env.gain.linearRampToValueAtTime(vol * 0.72, t + dur * 0.36);
    env.gain.linearRampToValueAtTime(vol * 0.92, t + dur * 0.5);
    env.gain.linearRampToValueAtTime(vol * 0.55, t + dur * 0.82);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    hp.connect(env); env.connect(master);

    // "야" 첫머리 숨소리
    var nz = c.createBufferSource(); nz.buffer = noiseBuf;
    var nzF = c.createBiquadFilter(); nzF.type = 'bandpass'; nzF.frequency.value = 4200; nzF.Q.value = 1.3;
    var nzG = c.createGain();
    nzG.gain.setValueAtTime(0.0001, t);
    nzG.gain.exponentialRampToValueAtTime(vol * 0.1, t + 0.02);
    nzG.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.3);
    nz.connect(nzF); nzF.connect(nzG); nzG.connect(master);

    var end = t + dur + 0.05;
    [saw, tri, rough, vib, nz].forEach(function (s) { s.start(t); s.stop(end); });
  }

  /* ---------- 녹음된 야옹 소리 (sounds/*.mp3) ----------
     파일마다 앞뒤 조용한 부분이 길고, 한 파일에 여러 번 우는 것도 있어서
     불러올 때 "소리가 나는 구간"만 잘라 야옹 하나하나(clip)로 나눕니다. */
  var clips = [];            // { buf, start, end, gain }
  var clipsReady = false;
  function findClips(buf) {
    var d = buf.getChannelData(0), sr = buf.sampleRate, w = Math.floor(sr * 0.01), env = [], peak = 0;
    for (var i = 0; i < d.length; i += w) {
      var m = 0;
      for (var k = i; k < Math.min(i + w, d.length); k++) { var v = d[k] < 0 ? -d[k] : d[k]; if (v > m) m = v; }
      env.push(m); if (m > peak) peak = m;
    }
    var thr = peak * 0.06, out = [], s = -1, last = -1;
    for (var j = 0; j <= env.length; j++) {
      var on = j < env.length && env[j] > thr;
      if (on) { if (s < 0) s = j; last = j; }
      else if (s >= 0 && (j - last) * 0.01 > 0.2) { out.push([s, last]); s = -1; }   // 0.2초 넘게 조용하면 끊음
    }
    if (s >= 0) out.push([s, last]);
    return out.filter(function (r) { return (r[1] - r[0]) * 0.01 >= 0.15; }).map(function (r) {
      var segPeak = 0;
      for (var q = r[0]; q <= r[1]; q++) if (env[q] > segPeak) segPeak = env[q];
      return { buf: buf, start: Math.max(0, r[0] * 0.01 - 0.02), end: Math.min(buf.duration, r[1] * 0.01 + 0.1), gain: 0.7 / (segPeak || 1) };
    });
  }
  function loadClips() {
    var F = S.files;
    if (!F || !F.length || !root.fetch) return;
    var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    if (!OAC) return;
    var dec = new OAC(1, 1, 44100);
    Promise.all(F.map(function (url) {
      return fetch(url).then(function (r) { return r.arrayBuffer(); })
        .then(function (ab) { return new Promise(function (ok, no) { dec.decodeAudioData(ab, ok, no); }); })
        .then(findClips).catch(function () { return []; });
    })).then(function (lists) {
      clips = [].concat.apply([], lists);
      clipsReady = clips.length > 0;
    });
  }
  loadClips();

  /** 잘라 둔 야옹 하나 재생. n: 몇 번째 야옹, rate: 빠르기(높을수록 음이 높고 짧음), vol: 크기, maxDur: 이 길이에서 끊음 */
  function playClip(n, rate, vol, at, maxDur) {
    var c = audio(); if (!c || !clipsReady) return false;
    var cl = clips[((n % clips.length) + clips.length) % clips.length];
    var t = c.currentTime + (at || 0);
    var len = cl.end - cl.start, dur = Math.min(len, maxDur || len) / rate;
    var src = c.createBufferSource(); src.buffer = cl.buf; src.playbackRate.value = rate;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * cl.gain, t + 0.015);
    g.gain.setValueAtTime(vol * cl.gain, t + Math.max(0.02, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g); g.connect(master);
    src.start(t, cl.start, len); src.stop(t + dur + 0.02);
    return true;
  }
  /** 색마다 정해진 야옹과 높이. 같은 색은 늘 같은 고양이 목소리. */
  function colorRate(color) { return S.clipRate[0] + ((color | 0) % 12) * S.clipRate[1]; }
  function clipJit() { var j = S.colorJitter || 0; return rand(1 - j, 1 + j); }

  /** 색마다 다른 목소리 높이. 12색이 모두 다르게 pitchLow 부터 pitchStep 씩 올라갑니다. */
  function colorPitch(color) { return S.pitchLow + ((color | 0) % 12) * S.pitchStep; }

  var api = {
    /** 고양이를 들 때: 귀여운 "야-옹~" */
    pick: function (color) {
      if (playClip(color, colorRate(color) * clipJit(), S.clipVol.pick)) return;
      yaong({ pitch: colorPitch(color), vol: S.pickVol, jitter: S.colorJitter });   // 녹음을 아직 못 불러왔으면 만든 소리
    },
    /** 만든 "야-옹~" (미리듣기 비교용) */
    pickSynth: function (color) { yaong({ pitch: colorPitch(color), vol: S.pickVol, jitter: S.colorJitter }); },
    /** 예전 들기 소리 "미야~" (미리듣기 비교용) */
    pickOld: function (color) { mew({ pitch: colorPitch(color), vol: S.pickVol, jitter: S.colorJitter }); },
    /** 내려놓을 때: 작은 "냐앙" (든 소리보다 조금 높게) */
    drop: function (color) {
      if (playClip(color + 3, colorRate(color) * S.dropRate * clipJit(), S.clipVol.drop, 0, S.dropMaxDur)) return;
      mew({ pitch: colorPitch(color) * S.dropPitchRatio, dur: rand(S.dropDur[0], S.dropDur[1]), vol: S.dropVol, jitter: S.colorJitter });
    },
    colorPitch: colorPitch,
    /** 선반 하나 완성: 기쁜 두 번 */
    happy: function () {
      if (playClip(1, 1.15, S.clipVol.happy) && playClip(5, 1.25, S.clipVol.happy, 0.32)) return;
      mew({ pitch: S.happy[0], dur: 0.38, vol: 0.2 }); mew({ pitch: S.happy[1], dur: 0.5, vol: 0.22, at: 0.34 });
    },
    /** 못 놓는 곳: 조금 낮은 불만 */
    no: function () {
      if (playClip(2, 0.82, S.clipVol.no, 0, 0.35)) return;
      mew({ pitch: S.no, dur: 0.32, vol: 0.13 });
    },
    /** 레벨 클리어: 여러 마리가 차례로 */
    win: function () {
      if (clipsReady && audio()) { [0, 4, 6, 8].forEach(function (n, i) { playClip(n, 1.05 + i * 0.07, S.clipVol.win, i * 0.28); }); return; }
      S.win.forEach(function (p, i) { mew({ pitch: p, dur: 0.46, vol: 0.19, at: i * 0.3 }); });
    },
    isOn: function () { return on; },
    setOn: function (v) {
      on = !!v;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
      if (on) audio();
    },
    /** 잘라 둔 야옹 수 (미리듣기용) */
    clipCount: function () { return clips.length; },
    playClip: function (n, rate) { return playClip(n, rate || 1, S.clipVol.pick); },
    _mew: mew
  };
  root.CatSound = api;
})(this);
