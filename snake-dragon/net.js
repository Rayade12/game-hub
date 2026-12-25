// PROTOTYPE - NOT FOR PRODUCTION
// 용뱀 대전 — 멀티플레이 연결 (Firebase Realtime Database). 게임 규칙은 index.html 에 있고, 여기는 대기실과 전달만 합니다.
// - 대기실은 하나: snakeLobby = { rid, startAt, seats: { sid: { c: 뱀과 업그레이드, at: 들어온 시각 } } }
//   아무나 시작을 누르면 startAt = 지금 + 대기 시간. 그 사이에도 들어올 수 있고, 시간이 되면 한 명이 대기실을 방으로 바꿉니다.
// - 방: snakeRooms/{rid} = { info: 자리와 방장, snap: 방장이 보내는 움직임, land: 먹이 전체, pos/{sid}: 각자의 자기 위치 }
//   방장(info.host)의 기기가 심판입니다. 방장이 사라지면 남은 사람이 이어받습니다.
// - 로그인 안 함 / 인터넷 없음 / 데이터베이스 없음: 혼자 있는 대기실이 되고 AI 와 합니다.
// - 다른 유저에게 이름은 보내지 않습니다 (뱀으로만 구분).
(function () {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var DB_URL = 'https://circle-link-ab58a-default-rtdb.asia-southeast1.firebasedatabase.app';
  var LOGIN_WAIT = 12000, RETRY = 5000; // 로그인 확인을 기다리는 시간, 연결이 안 됐을 때 다시 해 보는 간격
  var CONNECT_WAIT = 7000, CLAIM_NEXT = 2500, STALE_LOBBY = 9000;

  /** 데이터베이스 다리. 시험할 때는 window.NYANG_DB 로 가짜를 넣습니다. */
  var driverReady = null;
  function driver() {
    if (window.NYANG_DB) return Promise.resolve(window.NYANG_DB);
    var fb = window.NyangAccount && window.NyangAccount.fb;
    if (!fb) return Promise.reject(new Error('login'));
    if (driverReady) return driverReady.then(function (d) { d.uid = fb.uid; return d; });
    driverReady = import(SDK + 'firebase-database.js').then(function (D) {
      var db = D.getDatabase(fb.app, DB_URL), offset = 0;
      D.onValue(D.ref(db, '.info/serverTimeOffset'), function (s) { offset = s.val() || 0; });
      return new Promise(function (ok, no) {
        var t = setTimeout(function () { no(new Error('offline')); }, CONNECT_WAIT);
        D.onValue(D.ref(db, '.info/connected'), function (s) { if (s.val()) { clearTimeout(t); ok(); } });
      }).then(function () {
        return {
          uid: fb.uid,
          now: function () { return Date.now() + offset; },
          on: function (p, cb, bad) { return D.onValue(D.ref(db, p), function (s) { cb(s.val()); }, bad || function () {}); },
          set: function (p, v) { return D.set(D.ref(db, p), v); },
          tx: function (p, fn) { return D.runTransaction(D.ref(db, p), fn, { applyLocally: false }).then(function (r) { return { ok: r.committed, val: r.snapshot.val() }; }); },
          gone: function (p) { D.onDisconnect(D.ref(db, p)).remove(); },
          stay: function (p) { D.onDisconnect(D.ref(db, p)).cancel(); },
        };
      });
    }).catch(function (e) { driverReady = null; throw e; });
    return driverReady;
  }

  var rnd = function () { return Array.from(crypto.getRandomValues(new Uint8Array(6)), function (b) { return (b % 36).toString(36); }).join(''); };
  var quietly = function (p) { if (p && p.catch) p.catch(function (e) { console.warn('멀티 전달 실패:', e.code || e.message); }); };

  var s = null; // 지금 참가 중인 대기실이나 방

  function end(x) { x.dead = true; clearInterval(x.poll); clearTimeout(x.again); x.offs.forEach(function (f) { f(); }); x.offs = []; }

  /** 혼자인 대기실: 로그인을 안 했거나 연결이 안 될 때. */
  function alone(x, why) {
    if (x.dead) return;
    x.offs.forEach(function (f) { f(); }); x.offs = [];
    x.d = null; x.rid = null; x.sitting = false; clearTimeout(x.again); x.retryAt = Date.now() + RETRY; x.sid = 'me'; x.why = why; x.startAt = 0; x.seats = [{ s: 'me', c: x.cat }]; show(x);
  }
  function now(x) { return x.d ? x.d.now() : Date.now(); }
  function show(x) { x.h.lobby({ seats: x.seats, me: x.sid, startAt: x.startAt, online: !!x.d, why: x.why || '' }); }

  function enterLobby(x) {
    var d = x.d, first = true;
    x.offs.forEach(function (f) { f(); }); x.offs = []; x.rid = null;
    x.offs.push(d.on('snakeLobby', function (cur) {
      if (x.dead || x.info) return;
      if (first) { first = false; sit(x); return; }
      if (!x.rid || !cur || cur.rid !== x.rid) return; // 이미 방으로 바뀌었으면 info 를 기다립니다
      if (!cur.seats || !cur.seats[x.sid]) { if (!x.sitting) enterLobby(x); return; } // 끊겼다 돌아옴: 다시 앉습니다
      read(x, cur); show(x);
    }, function () { alone(x, 'offline'); }));
  }
  function read(x, cur) {
    x.startAt = cur.startAt || 0;
    x.seats = Object.keys(cur.seats || {}).map(function (k) { return { s: k, c: cur.seats[k].c, at: cur.seats[k].at }; }).sort(function (a, b) { return a.at - b.at || (a.s < b.s ? -1 : 1); });
  }
  function sit(x) {
    var d = x.d; x.sitting = true;
    d.tx('snakeLobby', function (cur) {
      var t = d.now(), n = cur && cur.seats ? Object.keys(cur.seats).length : 0;
      if (n && cur.startAt && t > cur.startAt - 300 && t < cur.startAt + STALE_LOBBY) return undefined; // 막 시작하는 중: 다음 대기실로
      if (n >= x.h.seats && !(cur.startAt && t > cur.startAt)) return undefined;
      if (!n || (cur.startAt && t > cur.startAt)) cur = { rid: rnd() + rnd(), seats: {} };
      cur.seats[x.sid] = { c: x.h.pickCat(x.cat, Object.keys(cur.seats).map(function (k) { return cur.seats[k].c; })), at: t };
      if (Object.keys(cur.seats).length >= x.h.seats && !cur.startAt) cur.startAt = t + x.h.wait;
      return cur;
    }).then(function (r) {
      x.sitting = false;
      if (x.dead) { if (r.ok) quietly(d.set('snakeLobby/seats/' + x.sid, null)); return; }
      if (!r.ok) { x.again = setTimeout(function () { sit(x); }, 1200); return; }
      x.rid = r.val.rid; x.why = ''; d.gone('snakeLobby/seats/' + x.sid);
      read(x, r.val); show(x); if (x.want) { x.want = false; window.NyangNet.start(); }
      x.offs.push(d.on('snakeRooms/' + x.rid + '/info', function (info) {
        if (x.dead || !info) return;
        if (x.info) { if (info.host !== x.info.host) { x.info.host = info.host; x.h.host(info.host); hearAll(x); } return; }
        if (!info.seats.some(function (q) { return q.s === x.sid; })) { enterLobby(x); return; } // 한발 늦음
        enterRoom(x, info, false);
      }));
    }).catch(function (e) { console.warn('멀티 연결 실패:', e.code || e.message); alone(x, 'offline'); });
  }

  /** 아직 온라인이 아니면: 로그인을 기다리고, 되는 대로 온라인 대기실로 옮깁니다. 초읽기가 시작됐으면 그대로 둡니다. */
  function watch(x) {
    if (x.dead || x.d || x.info || x.startAt || x.connecting) return;
    var acc = window.NyangAccount, state = window.NYANG_DB || (acc && acc.fb) ? 'in' : acc ? acc.login : 'out';
    if (state === 'wait' && (x.why === 'login' || Date.now() - x.t0 < LOGIN_WAIT)) return;
    if (state !== 'in') { var why = state === 'out' ? 'login' : 'offline'; if (x.why !== why) alone(x, why); return; }
    if (Date.now() < (x.why === 'offline' ? x.retryAt : 0)) return;
    x.connecting = true;
    driver().then(function (d) {
      x.connecting = false; if (x.dead || x.info || x.startAt) return;
      x.d = d; x.sid = d.uid + '_' + rnd(); enterLobby(x);
    }).catch(function () { x.connecting = false; if (!x.info && !x.startAt) alone(x, 'offline'); });
  }

  /** 시간이 되면 먼저 들어온 사람부터 대기실을 방으로 바꿉니다. */
  function poll(x) {
    if (!x.startAt || x.info || x.claiming) return;
    var order = Math.max(0, x.seats.findIndex(function (q) { return q.s === x.sid; }));
    if (now(x) < x.startAt + (x.d ? order * CLAIM_NEXT : 0)) return;
    if (!x.d) { enterRoom(x, x.h.makeInfo(x.seats, x.sid), true); return; }
    x.claiming = true; var got = null, rid = x.rid;
    x.d.tx('snakeLobby', function (cur) { got = null; if (!cur) return null; if (cur.rid !== rid) return undefined; got = cur; return null; }).then(function () {
      x.claiming = false; if (x.dead || x.info || !got) return;
      read(x, got); if (!x.seats.some(function (q) { return q.s === x.sid; })) { enterLobby(x); return; }
      var info = x.h.makeInfo(x.seats, x.sid);
      if (x.seats.length > 1) quietly(x.d.set('snakeRooms/' + rid + '/info', info)); // 혼자면 아무것도 보내지 않습니다
      enterRoom(x, info, x.seats.length === 1);
    }).catch(function (e) { x.claiming = false; console.warn('방 만들기 실패:', e.code || e.message); });
  }

  function enterRoom(x, info, solo) {
    if (x.info) return;
    x.info = JSON.parse(JSON.stringify(info)); x.solo = solo; clearInterval(x.poll); x.pos = {};
    if (!solo) {
      var d = x.d, room = 'snakeRooms/' + x.rid; x.room = room;
      d.stay('snakeLobby/seats/' + x.sid); d.gone(room + '/pos/' + x.sid);
      x.offs.push(d.on(room + '/snap', function (v) { if (v && !x.dead) x.h.snap(v); }));
      x.offs.push(d.on(room + '/land', function (v) { if (v && !x.dead) x.h.land(v); }));
    }
    x.h.info(x.info, x.sid, solo); hearAll(x);
  }
  /** 모두의 위치는 심판(방장)만 받습니다. 10명이 서로 다 받으면 전달량이 너무 커집니다. */
  function hearAll(x) {
    if (x.dead || x.solo || x.hearing || x.info.host !== x.sid) return;
    x.hearing = true;
    x.offs.push(x.d.on(x.room + '/pos', function (v) { if (!x.dead) { x.pos = v || {}; x.h.pos(x.pos); } }));
  }

  window.NyangNet = {
    /**
     * 대기실에 들어갑니다.
     * h: seats, wait(ms), pickCat(원하는, 이미 있는[]), makeInfo(사람들, 나), lobby(보기), info(방, 나, 혼자?), host(sid), snap, land, pos
     */
    join: function (cat, h) {
      this.leave();
      var x = s = { cat: cat, h: h, offs: [], seats: [], startAt: 0, dead: false, t0: Date.now(), retryAt: 0 };
      x.poll = setInterval(function () { watch(x); poll(x); }, 150); watch(x);
    },
    /** 시작 누름: 모두에게 같은 초읽기를 겁니다. */
    start: function () {
      var x = s; if (!x || x.startAt || !x.seats.length) return;
      if (!x.d) { x.startAt = Date.now() + x.h.wait; show(x); return; }
      if (!x.rid) { x.want = true; return; } // 온라인 대기실에 앉는 중: 앉으면 바로 시작
      quietly(x.d.tx('snakeLobby', function (cur) { if (!cur) return cur; if (cur.rid !== x.rid || cur.startAt) return undefined; cur.startAt = x.d.now() + x.h.wait; return cur; }));
    },
    /** 대기실이나 방에서 나갑니다. 방장이면 남은 사람에게 넘깁니다. */
    leave: function () {
      var x = s; s = null; if (!x) return; end(x);
      if (!x.d || x.solo) return;
      if (!x.info) { if (x.rid) { quietly(x.d.set('snakeLobby/seats/' + x.sid, null)); x.d.stay('snakeLobby/seats/' + x.sid); } return; }
      var rest = Object.keys(x.pos).filter(function (k) { return k !== x.sid; });
      quietly(x.d.set(x.room + '/pos/' + x.sid, null)); x.d.stay(x.room + '/pos/' + x.sid);
      if (x.info.host !== x.sid) return; // 심판이 아니면 자기 자리만 비웁니다
      if (!rest.length) ['snap', 'land', 'info'].forEach(function (k) { quietly(x.d.set(x.room + '/' + k, null)); });
      else quietly(x.d.set(x.room + '/info/host', rest[0]));
    },
    /** 방장이 말이 없을 때: 아직 그 방장이면 내가 이어받습니다. */
    takeOver: function (old) {
      var x = s; if (!x || !x.d || !x.info || x.solo) return;
      quietly(x.d.tx(x.room + '/info/host', function (cur) { return cur === old || cur === null ? x.sid : undefined; }));
    },
    send: function (what, v) { var x = s; if (x && x.d && x.info && !x.solo) quietly(x.d.set(x.room + '/' + (what === 'pos' ? 'pos/' + x.sid : what), v)); },
    now: function () { return s ? now(s) : Date.now(); },
  };
})();
