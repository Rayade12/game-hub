/* 냥냥 선반 - 게임 규칙 (브라우저와 테스트에서 함께 씀).
   선반은 고양이 색 번호 배열입니다. 앞이 아래, 끝이 맨 위입니다. */
(function (root) {
  'use strict';

  /** 레벨 번호로 난이도(색 수, 선반 수, 칸 수)를 계산합니다. */
  function levelConfig(level, t) {
    var L = Math.max(1, Math.floor(level) || 1);
    var colors = Math.min(t.maxColors, t.palette.length, t.startColors + Math.floor((L - 1) / t.levelsPerColor));
    var empty = t.emptyShelves + (t.extraEmptyFromLevel && L >= t.extraEmptyFromLevel ? (t.extraEmptyShelves || 0) : 0);
    return { level: L, colors: colors, empty: empty, shelves: colors + empty, capacity: t.capacity };
  }

  /** 같은 씨앗이면 같은 수열을 내는 난수기 (mulberry32). */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var x = a;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function top(shelf) { return shelf.length ? shelf[shelf.length - 1] : -1; }

  /** 맨 위에 같은 색이 몇 마리 연달아 있는지. */
  function topRun(shelf) {
    if (!shelf.length) return 0;
    var c = top(shelf), n = 0;
    for (var i = shelf.length - 1; i >= 0 && shelf[i] === c; i--) n++;
    return n;
  }

  function isDone(shelf, cap) {
    if (!shelf.length) return true;
    return shelf.length === cap && topRun(shelf) === cap;
  }

  /** from 선반에서 to 선반으로 옮길 수 있는 고양이 수 (0 이면 못 옮김). */
  function movable(shelves, from, to, cap) {
    if (from === to) return 0;
    var a = shelves[from], b = shelves[to];
    if (!a || !b || !a.length || b.length >= cap) return 0;
    if (b.length && top(b) !== top(a)) return 0;
    return Math.min(topRun(a), cap - b.length);
  }

  /** 옮기기. 새 선반 배열을 돌려주고, 못 옮기면 null. 원래 배열은 바꾸지 않습니다. */
  function move(shelves, from, to, cap) {
    var n = movable(shelves, from, to, cap);
    if (!n) return null;
    var next = shelves.map(function (s) { return s.slice(); });
    for (var i = 0; i < n; i++) next[to].push(next[from].pop());
    return { shelves: next, count: n };
  }

  function isWon(shelves, cap) {
    return shelves.every(function (s) { return isDone(s, cap); });
  }

  function key(shelves) {
    return shelves.map(function (s) { return s.join(','); }).sort().join('|');
  }

  /** 풀이 찾기 (깊이 우선 탐색). path 는 풀이 수순 또는 null, limited 는 상태가 너무 많아 끝까지 못 살폈는지. */
  function search(shelves, cap, nodeLimit) {
    var seen = new Set(), nodes = 0, path = [];
    function dfs(st) {
      if (isWon(st, cap)) return true;
      if (++nodes > nodeLimit) return false;
      var k = key(st);
      if (seen.has(k)) return false;
      seen.add(k);
      for (var f = 0; f < st.length; f++) {
        var a = st[f];
        if (!a.length || isDone(a, cap)) continue;
        var run = topRun(a), usedEmpty = false;
        for (var t = 0; t < st.length; t++) {
          if (t === f) continue;
          var b = st[t];
          if (!b.length) {
            if (usedEmpty || run === a.length) continue; // 빈 선반은 하나만 시도, 한 색만 남은 선반을 빈 곳으로 옮기는 건 헛수
            usedEmpty = true;
          }
          var r = move(st, f, t, cap);
          if (!r) continue;
          path.push([f, t]);
          if (dfs(r.shelves)) return true;
          path.pop();
          if (nodes > nodeLimit) return false;
        }
      }
      return false;
    }
    var ok = dfs(shelves);
    return { path: ok ? path.slice() : null, limited: !ok && nodes > nodeLimit };
  }

  /** 풀이 수순을 돌려주고, 못 찾으면 null. */
  function solve(shelves, cap, nodeLimit) { return search(shelves, cap, nodeLimit).path; }

  /** 더는 풀 수 없는 배치인지. 끝까지 살펴 확실할 때만 true (다 못 살폈으면 false). */
  function isStuck(shelves, cap, nodeLimit) {
    var r = search(shelves, cap, nodeLimit);
    return !r.path && !r.limited;
  }

  /** 힌트 한 수. 찾은 풀이를 plan 으로 돌려주니 다음 힌트 때 다시 넘기면 같은 풀이를 끝까지 이어 갑니다.
      (매번 새로 풀면 방금 옮긴 수를 되돌리는 풀이가 나와 끝없이 오갈 수 있음)
      돌려주는 값: { plan, step: [from, to] }. 다 풀렸으면 step 이 null, 막혔으면 전체가 null. */
  function hint(shelves, cap, nodeLimit, plan) {
    var i = plan ? plan.states.indexOf(JSON.stringify(shelves)) : -1;
    if (i < 0) {
      var path = solve(shelves, cap, nodeLimit), st = shelves;
      if (!path) return null;
      plan = { path: path, states: path.map(function (p) {
        var k = JSON.stringify(st);
        st = move(st, p[0], p[1], cap).shelves;
        return k;
      }) };
      i = 0;
    }
    return { plan: plan, step: plan.path[i] || null };
  }

  /** 레벨 퍼즐 만들기. 같은 레벨이면 늘 같은 배치가 나오고, 반드시 풀 수 있습니다.
      layoutPick 에 레벨별로 골라 둔 배치 번호가 있으면 그 배치부터 씁니다. */
  function generate(level, t) {
    var cfg = levelConfig(level, t), cap = cfg.capacity;
    var first = (t.layoutPick && t.layoutPick[cfg.level - 1]) || 0;
    for (var attempt = first; attempt < first + t.maxGenerateTries; attempt++) {
      var rand = rng(cfg.level * 7919 + attempt * 104729 + 17);
      var bag = [];
      for (var c = 0; c < cfg.colors; c++) for (var i = 0; i < cap; i++) bag.push(c);
      for (var j = bag.length - 1; j > 0; j--) {
        var k = Math.floor(rand() * (j + 1)), tmp = bag[j]; bag[j] = bag[k]; bag[k] = tmp;
      }
      var shelves = [];
      for (var s = 0; s < cfg.shelves; s++) shelves.push(s < cfg.colors ? bag.slice(s * cap, s * cap + cap) : []);
      var preSolved = shelves.some(function (sh) { return sh.length && isDone(sh, cap); });
      if (preSolved) continue;
      if (solve(shelves, cap, t.solverNodeLimit)) return { config: cfg, shelves: shelves, attempt: attempt };
    }
    throw new Error('레벨 ' + level + ' 퍼즐을 만들지 못했습니다');
  }

  /** 별 3개·2개를 받는 이동 수 상한. 기준을 재 두지 않은 레벨이면 null. */
  function starLimits(level, t) {
    var par = t.parMoves && t.parMoves[level - 1];
    if (!par) return null;
    function limit(rule) { return par + Math.max(rule.atLeast, Math.round(par * rule.extra)); }
    return { three: limit(t.star3), two: limit(t.star2) };
  }

  /** 이 이동 수로 풀면 받는 별 (1~3). 못 풀었거나 기준이 없는 레벨이면 0. */
  function stars(level, moves, t) {
    var lim = starLimits(level, t);
    if (!lim || !(moves > 0)) return 0;
    return moves <= lim.three ? 3 : moves <= lim.two ? 2 : 1;
  }

  /** 진행 기록 다듬기. best = { 레벨: 가장 적게 푼 이동 수 }. 이상한 값은 버립니다. */
  function cleanProgress(p) {
    p = p || {};
    var best = {}, from = p.best && typeof p.best === 'object' ? p.best : {};
    Object.keys(from).forEach(function (k) {
      var lv = Number(k), n = Math.floor(Number(from[k]));
      if (lv >= 1 && lv % 1 === 0 && n >= 1 && isFinite(n)) best[lv] = n;
    });
    return { level: Math.max(1, p.level | 0), cleared: p.cleared | 0, moves: p.moves | 0, best: best };
  }

  /** 두 기록 합치기: 레벨·깬 수·이동 수는 큰 쪽, 레벨별 기록은 적은 쪽. */
  function mergeProgress(a, b) {
    a = cleanProgress(a); b = cleanProgress(b);
    var best = Object.assign({}, a.best);
    Object.keys(b.best).forEach(function (k) { best[k] = best[k] ? Math.min(best[k], b.best[k]) : b.best[k]; });
    return { level: Math.max(a.level, b.level), cleared: Math.max(a.cleared, b.cleared), moves: Math.max(a.moves, b.moves), best: best };
  }

  function sameProgress(a, b) {
    if (!a || !b) return false;
    a = cleanProgress(a); b = cleanProgress(b);
    var ka = Object.keys(a.best);
    return a.level === b.level && a.cleared === b.cleared && a.moves === b.moves &&
      ka.length === Object.keys(b.best).length && ka.every(function (k) { return a.best[k] === b.best[k]; });
  }

  var api = { levelConfig: levelConfig, rng: rng, top: top, topRun: topRun, isDone: isDone,
    movable: movable, move: move, isWon: isWon, solve: solve, isStuck: isStuck, hint: hint, generate: generate,
    starLimits: starLimits, stars: stars, cleanProgress: cleanProgress, mergeProgress: mergeProgress, sameProgress: sameProgress };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CatLogic = api;
})(this);
