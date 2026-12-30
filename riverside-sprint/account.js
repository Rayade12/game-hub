// PROTOTYPE - NOT FOR PRODUCTION
// 강변 스프린트 — 허브 아이디로 진행 기록 저장 (Firebase). 별빛 대장간 account.js 와 같은 방식.
// - 게임 모음(허브)·원형 점 잇기·별빛 대장간과 같은 Firebase 프로젝트. 같은 구글 아이디는 어느 게임에서나 같은 uid.
// - 허브에서 열리면 주소의 #hub_login=<구글 토큰> 으로 로그인합니다 (토큰은 주소에서 지움).
//   한 번 로그인하면 Firebase 가 이 브라우저에 로그인을 기억합니다.
// - 기록 칸: Firestore riversidesprint/{uid} = { save: 게임 기록(JSON 글자), t: 저장 시각, updated }.
// - 브라우저 저장은 그대로 하고, 로그인 중이면 바뀐 기록을 잠시 모아 Firestore 로도 보냅니다.
// - 인터넷이 없거나 Firebase 를 못 불러오면 조용히 브라우저 저장만 합니다. 게임은 기다리지 않습니다.
(function () {
  'use strict';
  var firebaseConfig = {
    apiKey: 'AIzaSyChQAhok4Qv_QXy0ZjWo9f8c7Su1kAZhgU',
    authDomain: 'circle-link-ab58a.firebaseapp.com',
    projectId: 'circle-link-ab58a',
    storageBucket: 'circle-link-ab58a.firebasestorage.app',
    messagingSenderId: '551038269681',
    appId: '1:551038269681:web:39252206803233dec81150',
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var COLLECTION = 'riversidesprint';
  var OWNER_KEY = 'riverside-sprint-owner'; // 이 브라우저의 기록이 어느 아이디(uid) 것인지
  var BACKUP_KEY = 'riverside-sprint-save-backup'; // 다른 아이디 기록으로 바뀌기 전의 이 브라우저 기록
  var SYNC_KEY = 'riverside-sprint-synced'; // 이 브라우저의 기록이 이어받은 아이디 기록의 저장 시각 [확인된 것, 보내던 것]
  var PUSH_DELAY = 2000;

  /** 허브에서 넘어온 구글 토큰. 읽자마자 꺼내고 주소에서 지웁니다. */
  var hubToken = (function () {
    var m = /(?:^#|&)hub_login=([^&]+)/.exec(location.hash || '');
    if (!m) return null;
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 주소는 그대로 */ }
    try { return decodeURIComponent(m[1]); } catch (e) { return null; }
  })() || (function () { // 주소에 없으면, 같은 사이트인 허브가 보관한 아직 쓸 수 있는 토큰
    try { var s = JSON.parse(localStorage.getItem('hub_session')); return s && s.exp - 60000 > Date.now() ? s.token : null; } catch (e) { return null; }
  })();

  var hooks, A, F, app, auth, db;
  var account = null; // { uid, name }
  var pending = null, timer = null;
  var status = 'ok'; // ok | sync | err
  var signed = null; // 로그인한 Firebase 유저 (기록을 아직 못 읽었어도)
  var login = 'out'; // wait: 확인 중 | in | out: 로그인 안 함 | fail: 로그인 기능을 못 불러옴
  var GOOGLE_CLIENT = '312597021862-upe1hmvfi8h5aqpe074j8l9k2tkifm7u.apps.googleusercontent.com'; // 허브와 같은 것
  var loadT = 0; // 게임을 열었을 때 이 브라우저 기록의 저장 시각

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 무시 */ } }
  function synced() { try { return JSON.parse(lsGet(SYNC_KEY)); } catch (e) { return null; } }
  /** 게임이 아이디 기록을 실제로 받아들였을 때 부릅니다 (판이 끝나기를 기다리는 동안은 부르지 않음). */
  function took(s) { lsSet(SYNC_KEY, JSON.stringify([(s && s.t) || 0])); if (account) lsSet(OWNER_KEY, account.uid); }
  /** 이 브라우저 기록이 지금의 아이디 기록에서 이어진 것인가. 다른 기기가 그 뒤에 저장했으면 아닙니다. */
  function follows(local, server) {
    var k = synced(), t = server.t || 0;
    if (k) return k.indexOf(t) >= 0 && (local.t || 0) !== t;
    return loadT > t; // 예전 버전에서 온 기록: 이번에 열기 전의 저장 시각으로 비교
  }
  function docRef(uid) { return F.doc(db, COLLECTION, uid); }

  /** 로그인 직후: 이 브라우저의 기록과 아이디 기록 중 무엇을 쓸지 정합니다. */
  function adopt(user, server) {
    account = user;
    var local = hooks.getState();
    var owner = lsGet(OWNER_KEY);
    if (!server && (!owner || owner === user.uid)) {
      lsSet(OWNER_KEY, user.uid); push(local, true); // 처음 로그인: 이 브라우저에서 키운 기록을 아이디로 옮김
    } else if (!server) {
      if (hooks.played(local)) lsSet(BACKUP_KEY, JSON.stringify(local)); // 다른 아이디가 쓰던 기기: 새로 시작
      hooks.setState(hooks.fresh()); // 받아들인 뒤의 첫 저장이 아이디로 갑니다
    } else if (owner === user.uid && follows(local, server)) {
      push(local, true); // 같은 아이디, 이 브라우저 기록이 더 새것 (지난번에 못 보낸 기록)
    } else {
      if (owner !== user.uid && hooks.played(local)) lsSet(BACKUP_KEY, JSON.stringify(local));
      if (!synced()) lsSet(SYNC_KEY, '[]'); // 받아들이기 전에 닫히면 다음에도 아이디 기록이 이깁니다
      hooks.setState(server);
    }
  }

  /** 바뀐 기록을 아이디로 보냅니다 (잠시 모아서). 로그인 안 했으면 아무 것도 안 합니다. */
  function push(state, now) {
    if (!account) return;
    pending = state;
    clearTimeout(timer);
    timer = setTimeout(flush, now ? 0 : PUSH_DELAY);
  }

  function flush() {
    clearTimeout(timer); timer = null;
    if (!account || !pending) return Promise.resolve();
    var save = pending; pending = null;
    var t = save.t || 0; status = 'sync';
    lsSet(SYNC_KEY, JSON.stringify([(synced() || [])[0], t])); // 답을 못 듣고 닫혀도 내가 보낸 기록인 줄 압니다
    return F.setDoc(docRef(account.uid), { save: JSON.stringify(save), t: save.t || Date.now(), updated: F.serverTimestamp() })
      .then(function () { took(save); status = pending ? 'sync' : 'ok'; })
      .catch(function (e) {
        console.warn('기록 저장 실패:', e.code || e.message);
        if (!pending) pending = save;
        status = 'err';
        timer = setTimeout(flush, 15000);
      });
  }

  function onUser(u) {
    signed = u; login = u ? 'in' : 'out';
    if (!u) { account = null; pending = null; return; }
    if (account && account.uid === u.uid) return;
    F.getDoc(docRef(u.uid)).then(function (snap) {
      var d = snap.exists() ? snap.data() : null;
      var server = d && typeof d.save === 'string' ? JSON.parse(d.save) : null;
      adopt({ uid: u.uid, name: u.displayName || '' }, server);
    }).catch(function (e) {
      // 기록을 못 읽었으면 덮어쓰지 않도록 저장하지 않습니다 (브라우저 저장만).
      console.warn('기록 불러오기 실패:', e.code || e.message);
      status = 'err';
      setTimeout(function () { if (signed === u && !account) onUser(u); }, 8000); // 잠시 뒤 다시
    });
  }

  /**
   * 로그인을 시작합니다. 게임은 기다리지 않습니다.
   * @param {{ getState: () => object, setState: (s: object) => void, fresh: () => object, played: (s: object) => boolean }} h
   */
  function start(h) {
    hooks = h; loadT = h.getState().t || 0;
    if (!/^https?:$/.test(location.protocol)) return; // 파일로 연 게임: 브라우저 저장만
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && pending) flush();
    });
    login = 'wait';
    Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')])
      .then(function (m) {
        A = m[1]; F = m[2];
        app = m[0].initializeApp(firebaseConfig);
        auth = A.getAuth(app); db = F.getFirestore(app);
        var t = hubToken; hubToken = null;
        // 허브 아이디로 로그인 (토큰이 끝났으면 지난 로그인 그대로)
        var signIn = t ? A.signInWithCredential(auth, A.GoogleAuthProvider.credential(t))
          .catch(function (e) { console.warn('허브 로그인 실패:', e.code || e.message); }) : Promise.resolve();
        return signIn.then(function () { A.onAuthStateChanged(auth, onUser); });
      })
      .catch(function (e) { login = 'fail'; console.warn('로그인 기능을 불러오지 못했습니다 (이 브라우저에만 저장):', e.message); });
  }

  /** 구글 로그인 버튼을 el 안에 그립니다. 로그인하면 onUser 로 이어집니다. */
  function loginButton(el) {
    function draw() {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT,
        callback: function (r) {
          login = 'wait';
          A.signInWithCredential(auth, A.GoogleAuthProvider.credential(r.credential))
            .catch(function (e) { login = signed ? 'in' : 'out'; console.warn('로그인 실패:', e.code || e.message); });
        },
      });
      window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'ko' });
    }
    if (window.google && window.google.accounts) { draw(); return; }
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = draw;
    document.head.appendChild(s);
  }

  window.NyangAccount = {
    loginButton: loginButton,
    /** 로그인 확인이 어디까지 왔는지: wait | in | out | fail */
    get login() { return login; },
    start: start,
    push: push,
    took: took,
    /** 멀티플레이(net.js)용: 로그인했으면 { app, uid } */
    get fb() { return signed ? { app: app, uid: signed.uid } : null; },
    /** 화면 표시용: 로그인 안 했으면 null, 했으면 { name, status } */
    get info() { return account ? { name: account.name, status: status } : null; },
  };
})();
