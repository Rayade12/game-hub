// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2027-01-01
// The garage: coins, six parts, rival grades, the day's goals. Rules only, no drawing.
// Every number is in config.js; a garage (g) is plain data that goes into the save as it is.
'use strict';
window.Garage = (function () {
  const val = k => CONFIG[k].value;
  const LEVELS = 10, GRADES = ['C', 'B', 'A', 'S', 'SS'];
  // gain: the config key with the share gained at the top level. on: which driving values it multiplies, and how
  // (1: grows by the gain, -1: shrinks by it, other numbers: that part of it).
  const PARTS = [
    { id: 'engine', name: '엔진', what: '출력', icon: 'engine', gain: 'upEngine', on: { power: 1 } },
    { id: 'tyre', name: '바퀴', what: '접지력', icon: 'tyre', gain: 'upTyre', on: { gripFront: 1, gripRear: 1 } },
    { id: 'spring', name: '서스펜션', what: '안정감', icon: 'spring', gain: 'upSpring', on: { steady: 1, bodyRoll: -1, gripFront: 0.12, gripRear: 0.12 } },
    { id: 'wheel', name: '핸들', what: '반응', icon: 'steer', gain: 'upWheel', on: { steerInRate: 1, steerOutRate: 1, steerFollow: 1 } },
    { id: 'brake', name: '브레이크', what: '제동력', icon: 'disc', gain: 'upBrake', on: { brakePower: 1 } },
    { id: 'body', name: '차체', what: '손상 감소', icon: 'shield', gain: 'upBody', on: { hitDamage: -1, wallDamage: -1, hitCap: -1, mendRate: 1 } },
  ];
  // The day's goals: three of these, picked by the date. `of` reads one race.
  const GOALS = [
    { id: 'finish', name: '완주', need: 3, unit: '회', of: r => (r.crossed ? 1 : 0) },
    { id: 'podium', name: '3위 안', need: 2, unit: '회', of: r => (r.good ? 1 : 0) },
    { id: 'miss', name: '아슬', need: 15, unit: '회', of: r => r.misses },
    { id: 'pass', name: '라이벌 추월', need: 8, unit: '회', of: r => r.passes },
    { id: 'clean', name: '사고 2번 이하', need: 1, unit: '회', of: r => (r.crossed && r.hits <= 2 ? 1 : 0) },
    { id: 'road', name: '달린 거리', need: 15, unit: 'km', of: r => r.km },
  ];
  const fresh = () => ({ coins: 0, earned: 0, spent: 0, parts: {}, open: 0, grade: 0, day: null });
  const level = (g, id) => Math.max(0, Math.min(LEVELS, g.parts[id] || 0));
  /** Price of the next level, or 0 at the top. */
  const price = (g, id) => { const n = level(g, id); return n >= LEVELS ? 0 : Math.round(val('partPrice') * val('partGrow') ** n / 10) * 10; };
  /** Share gained at level n, 0.12 = 12 %. */
  const gain = (part, n) => val(part.gain) * n / LEVELS;
  /** Buys one level. False when it is the top level or the coins are short. */
  function buy(g, id) { const p = price(g, id); if (!p || g.coins < p) return false; g.coins -= p; g.spent += p; g.parts[id] = level(g, id) + 1; return true; }
  /** What the parts do: a multiplier for each driving value they touch. */
  function effects(g) {
    const up = {}; for (const p of PARTS) { const a = gain(p, level(g, p.id)); for (const k in p.on) up[k] = (up[k] || 1) * (1 + a * p.on[k]); } return up;
  }
  const gradePay = n => 1 + val('gradePay') * n;

  /** Today's page: made new when the date (YYYY-MM-DD) changes. */
  function today(g, date) {
    if (!g.day || g.day.date !== date) {
      let h = 7; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0; const pool = GOALS.map(q => q.id), ids = []; while (ids.length < 3) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; ids.push(pool.splice((h >>> 8) % pool.length, 1)[0]); }
      g.day = { date, first: true, ids, have: [0, 0, 0], done: [false, false, false] };
    }
    return g.day;
  }
  const goals = d => d.ids.map((id, i) => { const q = GOALS.find(o => o.id === id); return { ...q, have: Math.min(q.need, d.have[i]), done: d.done[i] }; });

  /**
   * Pays for one race and moves the day's goals on.
   * run: { crossed, good, place, km, misses, passes, hits, grade }. Returns { total, lines: [[label, coins]], opened }.
   */
  function pay(g, run, date) {
    const lines = [], k = gradePay(run.grade), add = (name, n) => { n = Math.round(n); if (n > 0) lines.push([name, n]); };
    if (run.crossed) add(`${run.place}위`, val('payPlace') * val('payFall') ** (run.place - 1) * k);
    add('거리', val('payKm') * run.km * k); add('아슬', val('payMiss') * Math.min(val('missMax'), run.misses) * k);
    if (run.crossed && !run.hits) add('무사고', val('payClean') * k);
    const d = today(g, date); if (d.first && run.crossed) { d.first = false; add('오늘 첫 완주', val('payDay')); }
    goals(d).forEach((q, i) => { if (d.done[i]) return; d.have[i] = Math.round((d.have[i] + q.of(run)) * 10) / 10; if (d.have[i] >= q.need) { d.done[i] = true; add(`목표 ${q.name}`, val('payGoal')); if (d.done.every(Boolean)) add('목표 전부', val('payGoals')); } });
    const total = lines.reduce((a, l) => a + l[1], 0); g.coins += total; g.earned += total;
    let opened = null; if (run.good && run.grade === g.open && g.open < GRADES.length - 1) { g.open++; opened = GRADES[g.open]; }
    return { total, lines, opened };
  }
  /** Of two copies of one garage, the one that got further (so coins are never doubled). */
  const further = (a, b) => (!a ? b : !b ? a : a.earned !== b.earned ? (a.earned > b.earned ? a : b) : a.spent > b.spent ? a : b);
  /** A garage read from a save: missing or odd fields made good. */
  function mend(g) {
    const o = Object.assign(fresh(), g && typeof g === 'object' ? g : {}), num = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0); for (const k of ['coins', 'earned', 'spent']) o[k] = num(o[k]);
    const src = o.parts || {}; o.parts = {}; for (const p of PARTS) o.parts[p.id] = Math.min(LEVELS, num(src[p.id])); o.open = Math.min(GRADES.length - 1, num(o.open)); o.grade = Math.min(o.open, num(o.grade));
    if (o.day && !(Array.isArray(o.day.ids) && o.day.ids.length === 3 && o.day.ids.every(id => GOALS.some(q => q.id === id)) && Array.isArray(o.day.have) && Array.isArray(o.day.done))) o.day = null; return o;
  }
  return { LEVELS, GRADES, PARTS, fresh, level, price, gain, buy, effects, gradePay, today, goals, pay, further, mend };
})();
