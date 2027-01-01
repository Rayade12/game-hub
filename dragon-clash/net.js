// PROTOTYPE - NOT FOR PRODUCTION
// 용의 결투 — 온라인 1:1 연결 (Firebase Realtime Database). 승패 규칙은 index.html 에 있고, 여기는 짝짓기와 전달만 합니다.
// - 대기: clashLobby = { rid, s: 접속 번호, u: uid, d: 용 번호, at }. 한 명만 기다리고, 다음 사람이 가져가며 방을 만듭니다.
// - 방: clashRooms/{rid} = { a: {u, d}, b: {u, d}, at, r/{턴}/{a|b}: {c, p, k}, gone/{a|b}: true, end: {w} }
//   먼저 c(선택과 비밀값을 섞은 암호)만 보내고, 둘 다 c 를 보낸 뒤에 p(선택)와 k(비밀값)를 공개합니다.
//   그래서 상대가 고르기 전에는 내 선택을 아무도 알 수 없고, 나중에 바꿀 수도 없습니다.
// - 구글 이름은 보내지 않습니다 (용으로만 구분).
(function () {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var DB_URL = 'https://circle-link-ab58a-default-rtdb.asia-southeast1.firebasedatabase.app';
  var CONNECT_WAIT = 7000, RETRY = 5000, LOST_LOBBY = 3000, OLD_LOBBY = 600000;

  /** 데이터베이스 다리. 시험할 때는 window.CLASH_DB 로 가짜를 넣습니다. */
  var ready = null;
  function driver() {
    if (window.CLASH_DB) return Promise.resolve(window.CLASH_DB);
    var fb = window.ClashAccount && window.ClashAccount.fb;
    if (!fb) return Promise.reject(new Error('login'));
    if (!ready) ready = import(SDK + 'firebase-database.js').then(function (D) {
      var db = D.getDatabase(fb.app, DB_URL), offset = 0, r = function (p) { return D.ref(db, p); };
      D.onValue(r('.info/serverTimeOffset'), function (s) { offset = s.val() || 0; });
      return new Promise(function (ok, no) {
        var t = setTimeout(function () { no(new Error('offline')); }, CONNECT_WAIT);
        D.onValue(r('.info/connected'), function (s) { if (s.val()) { clearTimeout(t); ok(); } });
      }).then(function () {
        return {
          now: function () { return Date.now() + offset; },
          on: function (p, cb, bad) { return D.onValue(r(p), function (s) { cb(s.val()); }, bad); },
          set: function (p, v) { return D.set(r(p), v); },
          tx: function (p, fn) { return D.runTransaction(r(p), fn, { applyLocally: false }).then(function (x) { return { ok: x.committed, val: x.snapshot.val() }; }); },
          later: function (p, v) { return D.onDisconnect(r(p)).set(v); }, // 끊기면 서버가 대신 적음
          stay: function (p) { return D.onDisconnect(r(p)).cancel(); },
        };
      });
    }).catch(function (e) { ready = null; throw e; });
    return ready.then(function (d) { d.uid = window.ClashAccount.fb ? window.ClashAccount.fb.uid : fb.uid; return d; });
  }

  function rnd(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function quiet(p) { if (p && p.catch) p.catch(function (e) { console.warn('온라인 전달 실패:', e.code || e.message); }); }
  function seal(rid, n, side, pick, key) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode([rid, n, side, pick, key].join('|')))
      .then(function (b) { return Array.from(new Uint8Array(b), function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); });
  }

  var x = null; // 지금 찾는 중이거나 들어가 있는 방

  function off(q) { q.offs.forEach(function (f) { f(); }); q.offs = []; }
  function status(q, v) { q.status = v; }

  /** 로그인 상태를 보다가, 되는 대로 상대를 찾습니다. */
  function watch(q) {
    if (q.dead || q.busy || q.rid || Date.now() < q.retryAt || document.visibilityState === 'hidden') return;
    var acc = window.ClashAccount, login = window.CLASH_DB || (acc && acc.fb) ? 'in' : acc ? acc.login : 'fail';
    if (login !== 'in') { status(q, login === 'out' ? 'login' : login === 'wait' ? 'wait' : 'offline'); return; }
    if (q.status !== 'offline') status(q, 'wait');
    q.busy = true;
    driver().then(function (d) { q.d = d; if (!q.dead) return sit(q); })
      .catch(function (e) { fail(q, e); }).then(function () { q.busy = false; });
  }
  function fail(q, e) {
    console.warn('온라인 연결 실패:', (e && (e.code || e.message)) || e);
    if (q.side) return; // 대결 중에는 끊김 처리(claim)가 맡습니다
    off(q); q.rid = null; q.retryAt = Date.now() + RETRY; status(q, 'offline');
  }

  /** 기다리는 사람이 있으면 짝이 되고, 없으면 내가 기다립니다. */
  function sit(q) {
    var d = q.d, mine = { rid: rnd(8), s: rnd(6), u: d.uid, d: q.dragon }, other = null;
    return d.tx('clashLobby', function (cur) {
      other = null;
      if (cur && cur.rid && cur.at > d.now() - OLD_LOBBY) { other = cur; return null; }
      return { rid: mine.rid, s: mine.s, u: mine.u, d: mine.d, at: d.now() };
    }).then(function (r) {
      if (!r.ok) { q.retryAt = Date.now() + 800; return; }
      if (other) {
        if (q.dead) return; // 막 취소함: 기다리던 사람은 잠시 뒤 스스로 다시 줄을 섭니다
        q.rid = other.rid;
        return d.set('clashRooms/' + other.rid, { a: { u: other.u, d: other.d }, b: { u: mine.u, d: mine.d }, at: d.now() })
          .then(function () { if (!q.dead) enter(q, 'b'); else quiet(d.set('clashRooms/' + other.rid + '/gone/b', true)); });
      }
      if (q.dead) { dropLobby(d, mine.rid); return; }
      q.rid = mine.rid; q.waiting = true; status(q, 'search'); quiet(d.later('clashLobby', null));
      q.offs.push(d.on('clashRooms/' + mine.rid, function (v) { if (v && v.b && q.waiting && !q.dead) { q.waiting = false; quiet(d.stay('clashLobby')); enter(q, 'a'); } }, function (e) { fail(q, e); }));
      q.offs.push(d.on('clashLobby', function (v) { // 내 자리가 사라졌는데 방도 안 생기면 다시 줄을 섭니다
        clearTimeout(q.lost);
        if (q.waiting && (!v || v.rid !== mine.rid)) q.lost = setTimeout(function () { if (q.waiting && !q.dead) { quiet(d.stay('clashLobby')); off(q); q.waiting = false; q.rid = null; } }, LOST_LOBBY);
      }, function (e) { fail(q, e); }));
    });
  }
  function dropLobby(d, rid) { quiet(d.tx('clashLobby', function (cur) { return !cur ? cur : cur.rid === rid ? null : undefined; })); quiet(d.stay('clashLobby')); }

  function enter(q, side) {
    var d = q.d, room = 'clashRooms/' + q.rid;
    off(q); q.side = side; q.foe = side === 'a' ? 'b' : 'a'; q.room = room; q.keys = {}; q.theirs = {}; q.val = null; status(q, 'found');
    quiet(d.later(room + '/gone/' + side, true));
    q.offs.push(d.on(room, function (v) {
      if (q.dead || !v || !v.a || !v.b) return;
      var first = !q.val; q.val = v;
      if (v.gone && v.gone[side]) { quiet(d.set(room + '/gone/' + side, null)); quiet(d.later(room + '/gone/' + side, true)); } // 잠깐 끊겼다 돌아옴
      if (v.gone && v.gone[q.foe]) q.goneAt = q.goneAt || Date.now(); else q.goneAt = 0;
      for (var n in v.r || {}) exchange(q, n, v.r[n]);
      if (first) q.found(v[q.foe].d | 0);
    }, function (e) { fail(q, e); }));
  }
  function exchange(q, n, r) {
    var me = r[q.side], foe = r[q.foe], k = q.keys[n];
    if (k && me && foe && foe.c && !k.open) { // 둘 다 골랐음: 내 선택 공개
      k.open = true; quiet(q.d.set(q.room + '/r/' + n + '/' + q.side, { c: k.c, p: k.p, k: k.k }));
    }
    if (k && foe && foe.k && !(n in q.theirs)) { // 상대 공개: 처음 보낸 암호와 맞는지 확인
      q.theirs[n] = undefined;
      seal(q.rid, n, q.foe, foe.p, foe.k).then(function (c) { q.theirs[n] = c === foe.c && /^(fire|shield|sword)$/.test(foe.p) ? foe.p : null; });
    }
  }
  function leave() {
    var q = x; x = null; if (!q) return;
    q.dead = true; clearInterval(q.poll); clearTimeout(q.lost); off(q);
    if (!q.d || !q.rid) return;
    if (q.waiting) { dropLobby(q.d, q.rid); return; }
    if (!q.side) return;
    quiet(q.d.stay(q.room + '/gone/' + q.side));
    quiet(q.d.set(q.room + '/gone/' + q.side, true).then(function () { // 둘 다 나갔으면 방을 지움
      var stop = null, done = false;
      stop = q.d.on(q.room + '/gone', function (v) {
        if (done) return; done = true; if (stop) stop();
        if (v && v[q.foe]) quiet(q.d.set(q.room, null));
      }, function () {});
      if (done) stop();
    }));
  }

  document.addEventListener('visibilitychange', function () { // 화면을 떠난 사람과 짝지어지지 않도록 줄에서 빠짐
    if (document.visibilityState !== 'hidden' || !x || !x.waiting) return;
    var q = x; dropLobby(q.d, q.rid); off(q); clearTimeout(q.lost); q.waiting = false; q.rid = null; status(q, 'wait');
  });

  window.ClashNet = {
    /** 상대를 찾습니다. 찾으면 found(상대 용 번호)를 한 번 부릅니다. */
    join: function (dragon, found) {
      leave();
      var q = x = { dragon: dragon, found: found, offs: [], retryAt: 0, status: 'wait', dead: false };
      q.poll = setInterval(function () { watch(q); }, 200); watch(q);
    },
    /** 찾는 상태: wait 확인 중 | login 로그인 필요 | search 찾는 중 | offline 연결 안 됨 | found */
    get status() { return x ? x.status : ''; },
    /** 이번 턴의 선택을 보냅니다. 시간 초과는 null. */
    commit: function (n, pick) {
      var q = x; if (!q || !q.side || q.keys[n]) return;
      var k = q.keys[n] = { p: pick || '', k: rnd(16) };
      seal(q.rid, n, q.side, k.p, k.k).then(function (c) {
        k.c = c; if (!q.dead) quiet(q.d.set(q.room + '/r/' + n + '/' + q.side, { c: c }));
      });
    },
    /** 이번 턴에 상대가 어디까지 왔는지: { chosen, open, pick, gone(초), won: true|false|null } */
    view: function (n) {
      var q = x; if (!q || !q.val) return { chosen: false, open: false, pick: null, gone: 0, won: null };
      var r = q.val.r && q.val.r[n], foe = r && r[q.foe], t = q.theirs[n];
      return { chosen: !!(foe && foe.c), open: t !== undefined, pick: t || null, gone: q.goneAt ? (Date.now() - q.goneAt) / 1000 : 0, won: q.val.end ? q.val.end.w === q.side : null };
    },
    /** 상대가 사라졌음: 먼저 적은 쪽이 이깁니다. */
    claim: function () {
      var q = x; if (!q || !q.side || q.claimed) return; q.claimed = true;
      quiet(q.d.tx(q.room + '/end', function (cur) { return cur ? undefined : { w: q.side }; }));
    },
    leave: leave,
  };
})();
