/* 냥냥 선반 - 허브 아이디로 진행 기록 저장 (Firebase). 별빛 대장간·냥병대와 같은 Firebase 프로젝트.
   - 허브에서 열리면 주소의 #hub_login=<구글 토큰> 으로 로그인합니다. 한 번 로그인하면 Firebase 가 이 브라우저에 기억합니다.
   - 기록 칸: Firestore nyangshelf/{uid} = { save: 기록(JSON 글자), t: 저장 시각, updated }.
   - 기록은 앞으로만 갑니다 (레벨·깬 수·이동 수 모두 큰 쪽). 이 기기 기록·아이디 기록·예전 서버 기록을 합칩니다.
   - 예전 서버(nyang-shelf.onrender.com)에 있던 기록은 한 번 가져와 합치고, 다 가져왔으면 save.old = true 로 표시합니다.
   - Firebase 를 못 불러오면 이 기기에만 저장합니다. 게임은 기다리지 않습니다. */
(function () {
  'use strict';
  var firebaseConfig = {
    apiKey: 'AIzaSyChQAhok4Qv_QXy0ZjWo9f8c7Su1kAZhgU',
    authDomain: 'circle-link-ab58a.firebaseapp.com',
    projectId: 'circle-link-ab58a',
    storageBucket: 'circle-link-ab58a.firebasestorage.app',
    messagingSenderId: '551038269681',
    appId: '1:551038269681:web:39252206803233dec81150'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var COLLECTION = 'nyangshelf';
  var OWNER_KEY = 'nyang-shelf-owner'; // 이 기기의 기록이 어느 아이디(uid) 것인지
  var PUSH_DELAY = 1500;

  var hooks, A, F, auth, db;
  var user = null;       // { uid, name, picture }
  var cloudOld = false;  // 예전 서버 기록을 다 가져왔는지
  var pending = null, timer = null;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function docRef(uid) { return F.doc(db, COLLECTION, uid); }
  function clean(p) { p = p || {}; return { level: Math.max(1, p.level | 0), cleared: p.cleared | 0, moves: p.moves | 0 }; }
  /** 두 기록 중 각 칸의 큰 쪽. */
  function maxOf(a, b) {
    a = clean(a); if (!b) return a; b = clean(b);
    return { level: Math.max(a.level, b.level), cleared: Math.max(a.cleared, b.cleared), moves: Math.max(a.moves, b.moves) };
  }
  function same(a, b) { return !!a && !!b && a.level === b.level && a.cleared === b.cleared && a.moves === b.moves; }

  /** 바뀐 기록을 아이디로 보냅니다 (잠시 모아서). 로그인 안 했으면 아무 것도 안 합니다. */
  function push(p, now) {
    if (!user) return;
    pending = clean(p);
    clearTimeout(timer);
    timer = setTimeout(flush, now ? 0 : PUSH_DELAY);
  }
  function flush() {
    clearTimeout(timer); timer = null;
    if (!user || !pending) return Promise.resolve();
    var p = pending; pending = null;
    var save = { level: p.level, cleared: p.cleared, moves: p.moves };
    if (cloudOld) save.old = true;
    hooks.onStatus('sync');
    return F.setDoc(docRef(user.uid), { save: JSON.stringify(save), t: Date.now(), updated: F.serverTimestamp() })
      .then(function () { hooks.onStatus(pending ? 'sync' : 'ok'); })
      .catch(function (e) {
        console.warn('기록 저장 실패:', e.code || e.message);
        if (!pending) pending = p;
        hooks.onStatus('err');
        timer = setTimeout(flush, 15000);
      });
  }

  /** 예전 서버 기록을 한 번 가져와 합칩니다. 서버가 자고 있으면 오래 걸려도 게임은 그대로 진행됩니다. */
  function pullOld(token, sameOwner) {
    hooks.oldProgress(token, sameOwner).then(function (old) {
      if (old === undefined || !user) return; // 못 물어봄: 다음에 다시
      cloudOld = true;
      var merged = maxOf(hooks.getProgress(), old);
      hooks.setProgress(merged);
      push(merged, true);
    }).catch(function (e) { console.warn('예전 기록 가져오기 실패 (다음에 다시):', e.message); });
  }

  function onUser(u, token) {
    if (!u) { user = null; pending = null; cloudOld = false; hooks.onUser(null); return; }
    if (user && user.uid === u.uid) return;
    F.getDoc(docRef(u.uid)).then(function (snap) {
      var d = snap.exists() ? snap.data() : null;
      var server = d && typeof d.save === 'string' ? JSON.parse(d.save) : null;
      var owner = lsGet(OWNER_KEY), sameOwner = !owner || owner === u.uid;
      user = { uid: u.uid, name: u.displayName || '집사', picture: u.photoURL || '' };
      cloudOld = !!(server && server.old);
      // 같은 아이디(또는 처음): 이 기기에서 깬 기록도 합침. 다른 아이디가 쓰던 기기: 그 아이디 기록만.
      var merged = sameOwner ? maxOf(hooks.getProgress(), server) : clean(server);
      lsSet(OWNER_KEY, u.uid);
      hooks.setProgress(merged);
      hooks.onUser(user);
      if (!same(merged, server && clean(server))) push(merged, true); else hooks.onStatus('ok');
      if (!cloudOld) pullOld(token, sameOwner);
    }).catch(function (e) {
      // 기록을 못 읽었으면 덮어쓰지 않도록 저장하지 않습니다 (이 기기에만 저장).
      console.warn('기록 불러오기 실패:', e.code || e.message);
      hooks.onStatus('err');
    });
  }

  /**
   * 로그인을 시작합니다. 게임은 기다리지 않습니다.
   * @param {{ hubToken: string|null, getProgress: () => object, setProgress: (p: object) => void,
   *           onUser: (u: object|null) => void, onStatus: (s: string) => void, onReady: () => void,
   *           oldProgress: (token: string|null, sameOwner: boolean) => Promise<object|null|undefined> }} h
   */
  function start(h) {
    hooks = h;
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && pending) flush();
    });
    return Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')])
      .then(function (m) {
        A = m[1]; F = m[2];
        var app = m[0].initializeApp(firebaseConfig);
        auth = A.getAuth(app); db = F.getFirestore(app);
        var t = h.hubToken;
        var signIn = t ? A.signInWithCredential(auth, A.GoogleAuthProvider.credential(t))
          .catch(function (e) { console.warn('허브 로그인 실패:', e.code || e.message); t = null; }) : Promise.resolve();
        return signIn.then(function () {
          hooks.onReady();
          A.onAuthStateChanged(auth, function (u) { var tok = t; t = null; onUser(u, tok); });
        });
      });
  }

  /** 로그인 버튼: 구글 창으로 로그인. (예전 서버 기록은 허브 로그인이나 이 기기의 예전 로그인으로 가져옵니다.) */
  function signIn() {
    var provider = new A.GoogleAuthProvider();
    return A.signInWithPopup(auth, provider).catch(function (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return A.signInWithRedirect(auth, provider);
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') throw e;
    });
  }
  function signOut() { return flush().then(function () { return A.signOut(auth); }); }

  window.ShelfCloud = { start: start, push: push, signIn: signIn, signOut: signOut };
})();
