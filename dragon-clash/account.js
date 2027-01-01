// PROTOTYPE - NOT FOR PRODUCTION
// 용의 결투 — 허브 구글 아이디로 로그인 (Firebase). 온라인 대결에만 쓰고, 저장하는 기록은 없습니다.
// - 게임 모음의 다른 게임과 같은 Firebase 프로젝트. 허브가 넘긴 #hub_login=<구글 토큰> 을 쓰고 주소에서 지웁니다.
// - 토큰이 끝났으면 이 브라우저의 지난 로그인을 쓰고, 그것도 없으면 온라인 대결 화면의 구글 버튼으로 로그인합니다.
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
  var GOOGLE_CLIENT = '312597021862-upe1hmvfi8h5aqpe074j8l9k2tkifm7u.apps.googleusercontent.com'; // 허브와 같은 것

  var hubToken = (function () {
    var m = /(?:^#|&)hub_login=([^&]+)/.exec(location.hash || '');
    if (!m) return null;
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 주소는 그대로 */ }
    try { return decodeURIComponent(m[1]); } catch (e) { return null; }
  })() || (function () { // 같은 사이트인 허브가 보관한, 아직 쓸 수 있는 토큰
    try { var s = JSON.parse(localStorage.getItem('hub_session')); return s && s.exp - 60000 > Date.now() ? s.token : null; } catch (e) { return null; }
  })();

  var A, app, auth, user = null, started = false;
  var login = 'wait'; // wait: 확인 중 | in | out: 로그인 안 함 | fail: 로그인 기능을 못 불러옴

  /** 온라인 대결을 처음 누를 때 부릅니다. AI 대결만 하면 인터넷을 쓰지 않습니다. */
  function start() {
    if (started) return; started = true;
    if (!/^https?:$/.test(location.protocol)) { login = 'fail'; return; }
    login = 'wait';
    Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]).then(function (m) {
      A = m[1]; app = m[0].initializeApp(firebaseConfig); auth = A.getAuth(app);
      var t = hubToken; hubToken = null;
      var signIn = t ? A.signInWithCredential(auth, A.GoogleAuthProvider.credential(t))
        .catch(function (e) { console.warn('허브 로그인 실패:', e.code || e.message); }) : Promise.resolve();
      return signIn.then(function () { A.onAuthStateChanged(auth, function (u) { user = u; login = u ? 'in' : 'out'; }); });
    }).catch(function (e) { login = 'fail'; started = false; console.warn('로그인 기능을 불러오지 못했습니다:', e.message); });
  }

  /** 구글 로그인 버튼을 el 안에 한 번 그립니다. */
  function loginButton(el) {
    if (el.dataset.on) return; el.dataset.on = '1';
    function draw() {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT,
        callback: function (r) {
          login = 'wait';
          A.signInWithCredential(auth, A.GoogleAuthProvider.credential(r.credential))
            .catch(function (e) { login = user ? 'in' : 'out'; console.warn('로그인 실패:', e.code || e.message); });
        },
      });
      window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'ko' });
    }
    if (window.google && window.google.accounts) { draw(); return; }
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = draw;
    s.onerror = function () { delete el.dataset.on; };
    document.head.appendChild(s);
  }

  window.ClashAccount = {
    start: start, loginButton: loginButton,
    get login() { return login; },
    get fb() { return user ? { app: app, uid: user.uid } : null; },
  };
})();
