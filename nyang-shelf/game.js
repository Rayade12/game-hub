/* 냥냥 선반 - 화면, 조작, 진행 저장, 로그인. 규칙은 logic.js, 값은 tuning.js 에 있습니다. */
(function () {
  'use strict';
  var T = window.TUNING, G = window.CatLogic, CAP = T.capacity;
  var LOCAL_KEY = 'nyang-shelf-progress-v1';
  var $ = function (id) { return document.getElementById(id); };

  var progress = loadLocal();      // { level, cleared, moves }
  var account = null;              // 로그인했으면 { name, picture }
  var cfg = { googleClientId: '', devLogin: false };
  var puzzle = null, shelves = [], history = [], moves = 0, selected = -1, won = false;
  // 방금 다 채운 선반: { tok, away }. 집에 들어가는 움직임이 끝날 때까지 화면에 남겨 둡니다.
  var celebrating = {}, celebrateTok = 0;
  var hintTo = -1;                 // 힌트가 가리키는 놓을 선반 (다음 탭까지)

  /* ---------- 진행 기록 ---------- */
  function loadLocal() {
    try {
      var p = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
      if (p && p.level >= 1) return { level: Math.floor(p.level), cleared: p.cleared | 0, moves: p.moves | 0 };
    } catch (e) {}
    return { level: 1, cleared: 0, moves: 0 };
  }
  function saveLocal() { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(progress)); } catch (e) {} }
  function mergeProgress(p) {
    if (!p) return;
    progress.level = Math.max(progress.level, p.level | 0);
    progress.cleared = Math.max(progress.cleared, p.cleared | 0);
    progress.moves = Math.max(progress.moves, p.moves | 0);
  }
  /* 허브 사이트에서 열리면 remote.js 가 window.NYANG_REMOTE = { api, googleClientId } 를 줍니다.
     그때는 다른 주소의 서버로 보내고, 쿠키 대신 이 기기에 둔 토큰을 씁니다. 서버가 자고 있으면 깰 때까지 다시 보냅니다. */
  var REMOTE = window.NYANG_REMOTE || null, TOKEN_KEY = 'nyang-shelf-token';
  function getToken() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } }
  function setToken(t) { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  function api(method, url, body, tries) {
    var headers = body ? { 'Content-Type': 'application/json' } : {};
    if (REMOTE && getToken()) headers.Authorization = 'Bearer ' + getToken();
    return fetch((REMOTE ? REMOTE.api : '') + url, { method: method, credentials: REMOTE ? 'omit' : 'same-origin', headers: headers,
      body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (REMOTE && r.status >= 502 && (tries || 0) < T.remoteRetries) throw new TypeError('waking');
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || '서버 오류'); return j; });
      })
      .catch(function (e) {
        if (!REMOTE || !(e instanceof TypeError) || (tries || 0) >= T.remoteRetries) throw e;
        if (!tries) $('saveNote').textContent = '☁…';
        return new Promise(function (ok) { setTimeout(ok, T.remoteRetryMs); }).then(function () { return api(method, url, body, (tries || 0) + 1); });
      });
  }
  function pushProgress() {
    saveLocal();
    if (!account) { setSaveNote(); return Promise.resolve(); }
    $('saveNote').textContent = '☁…';
    return api('POST', '/api/progress', progress)
      .then(function (r) { mergeProgress(r.progress); saveLocal(); setSaveNote(); })
      .catch(function () { $('saveNote').textContent = '⚠'; $('saveNote').title = '서버 저장 실패 · 기기에는 저장됨'; });
  }
  function setSaveNote() {
    $('saveNote').textContent = account ? '☁' : '💾';
    $('saveNote').title = account ? '구글 계정에 저장됨' : '이 기기에만 저장 · 로그인하면 어디서든';
  }

  /* ---------- 퍼즐 ---------- */
  function startLevel(level) {
    puzzle = G.generate(level, T);
    shelves = puzzle.shelves.map(function (s) { return s.slice(); });
    history = []; moves = 0; selected = -1; won = false; celebrating = {}; hintTo = -1;
    var c = puzzle.config;
    $('level').textContent = c.level;
    render();
  }

  /** 벽에 선반을 몇 줄로 걸지와 고양이 크기(s)를 정합니다. 화면에 가장 크게 들어가는 열 수를 고릅니다. */
  function layoutSize(n) {
    // 벽 안쪽 너비·높이를 화면에 실제로 놓인 자리에서 잽니다 (위 상태 줄과 아래 버튼을 빼고 남는 만큼).
    var wrap = document.querySelector('.board-wrap'), ws = getComputedStyle(wrap);
    var padX = parseFloat(ws.paddingLeft) + parseFloat(ws.paddingRight), padY = parseFloat(ws.paddingTop) + parseFloat(ws.paddingBottom);
    var w = wrap.clientWidth - padX;
    var ctrl = document.querySelector('.controls'), app = document.querySelector('.app');
    var below = ctrl.offsetHeight + parseFloat(getComputedStyle(ctrl).marginTop) + parseFloat(getComputedStyle(app).paddingBottom);
    var top = wrap.getBoundingClientRect().top + window.scrollY;
    var h = Math.max(180, window.innerHeight - top - padY - below - 2);
    var narrow = window.innerWidth <= 520;
    var shelfW = CAP * .92 + .5, shelfH = 1.08 + .2, colGap = narrow ? .35 : .7, rowGap = .55;
    var best = { cols: 1, s: 0 };
    // 열은 2 또는 4: 벽 왼쪽 절반과 오른쪽 절반이 서로 가운데를 바라보게 하려고 짝수만 씁니다.
    for (var cols = 2; cols <= 4; cols += 2) {
      var rows = Math.ceil(n / cols);
      var s = Math.min(w / (cols * shelfW + (cols - 1) * colGap), h / (rows * shelfH + (rows - 1) * rowGap), 72);
      if (s > best.s + 2) best = { cols: cols, s: s }; // 비슷하면 열이 적은 쪽(선반이 큰 쪽)
    }
    return { cols: best.cols || 2, s: Math.max(26, best.s), cg: colGap };
  }

  /** index.html 에 그 id 의 그림 부품이 있으면 <use>, 없으면 빈 문자열. */
  var partCache = {};
  function part(id) {
    if (!(id in partCache)) partCache[id] = !!document.getElementById(id);
    return partCache[id] ? '<use href="#' + id + '"/>' : '';
  }
  /** 털 무늬 부품(pat-무늬-부위). */
  function pat(coat, where) { return part('pat-' + coat + '-' + where); }

  /** 꼬리·몸·의상·소품·앞발·머리·눈·모자를 겹친 고양이 SVG. 털은 --fur, 옷과 모자는 그 고양이 색(--c).
      꼬리(.tail)와 눈(.eyes)은 CSS로 움직입니다. */
  function catSvg(p) {
    var coat = p.coat || 'plain';
    return '<svg class="art" viewBox="0 0 60 72">' +
      '<g class="tail"><use href="#cat-tail"/>' + pat(coat, 'tail') + '</g>' +
      '<use href="#cat-body"/>' + pat(coat, 'body') + part('cat-toes') +
      part('outfit-base') + (p.outfit ? part('outfit-' + p.outfit) : '') + (p.prop ? part('prop-' + p.prop) : '') +
      part('cat-arms') + pat(coat, 'arms') + part('cat-fingers') +
      '<g transform="translate(1 0) scale(.875)">' +
        '<use href="#cat-head"/>' + pat(coat, 'head') + '<use href="#cat-ears"/>' +
        '<g class="eyes"><use href="#cat-eyes"/></g><use class="eyes-happy" href="#cat-eyes-happy"/>' +
        '<use href="#cat-face"/>' + (p.hat ? part('hat-' + p.hat) : '') +
      '</g></svg>';
  }

  var STYLE_KEY = 'nyang-shelf-style', styleMode = 'pattern';
  try { styleMode = localStorage.getItem(STYLE_KEY) || 'pattern'; } catch (e) {}
  /** color 번 무리의 모습. 색깔 모드면 tuning.js colorMode 의 같은 자리로 그림·색·이름을 덮어씁니다. */
  function pal(color) {
    var p = T.palette[color], c = styleMode === 'color' && T.colorMode && T.colorMode[color];
    if (!c) return p;
    var o = {}, k;
    for (k in p) o[k] = p[k];
    for (k in c) o[k] = c[k];
    return o;
  }

  /** 0~1 사이 값을 [a, b] 범위로. 같은 seed 면 늘 같은 값이라 다시 그려도 박자가 튀지 않습니다. */
  function spread(range, seed) { var f = ((seed * 9301 + 49297) % 233280) / 233280; return range[0] + f * (range[1] - range[0]); }

  function catEl(color, seed) {
    var p = pal(color), A = T.art || { blinkEvery: [3.5, 7], wagEvery: [2.6, 4] };
    var d = document.createElement('div');
    d.className = 'cat';
    d.style.setProperty('--c', p.color);
    d.style.setProperty('--fur', p.fur || p.color);
    d.style.setProperty('--blink', spread(A.blinkEvery, seed).toFixed(2) + 's');
    d.style.setProperty('--bd', (-spread([0, 6], seed * 7 + 3)).toFixed(2) + 's');
    d.style.setProperty('--wag', spread(A.wagEvery, seed * 3 + 1).toFixed(2) + 's');
    if (p.img) {                       // 그림 파일 고양이 (art/cats). 깜빡임·꼬리는 없고 숨쉬기·살랑·흔들기만
      d.classList.add('pic');
      d.innerHTML = '<img class="art" src="' + p.img + '" alt="" draggable="false">' +
        // 일어선 그림이 있으면 함께 넣어 두고, 들렸을 때(.lift) CSS 로 앉은 그림과 바꿔 보입니다
        (p.stand ? '<img class="art stand" src="' + p.stand + '" alt="" draggable="false">' : '') +
        '<span class="mark">' + p.mark + '</span>';
      if (p.stand) d.classList.add('pose');
    } else d.innerHTML = catSvg(p) + '<span class="mark">' + p.mark + '</span>';
    d.setAttribute('aria-label', p.name + ' 고양이');
    return d;
  }

  function render() {
    var board = $('board'), n = shelves.length, L = layoutSize(n);
    board.style.setProperty('--s', L.s + 'px');
    board.style.setProperty('--cap', CAP);
    board.style.setProperty('--big', (T.art && T.art.catScale) || 1);
    board.style.setProperty('--cols', L.cols);
    board.style.setProperty('--cg', L.cg);
    board.innerHTML = '';
    shelves.forEach(function (shelf, i) {
      var el = document.createElement('div');
      el.className = 'shelf' + (isFull(i) ? ' done' : '') + (isHome(i) ? ' gone' : '') + (celebrating[i] && celebrating[i].away ? ' away' : '');
      // 오른쪽 절반 선반은 좌우를 뒤집어, 움직이는 끝이 늘 벽 가운데 쪽을 향하게 합니다.
      if (i % L.cols >= L.cols / 2) el.classList.add('flip');
      el.dataset.i = i;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', (i + 1) + '번 선반');
      var row = document.createElement('div'); row.className = 'cats';
      var run = i === selected ? G.topRun(shelf) : 0;
      // 배열 앞은 벽 바깥쪽, 끝(맨 위)은 가운데 쪽 = 움직이는 고양이
      shelf.forEach(function (c, k) {
        var cat = catEl(c, i * 13 + k * 5 + c);
        if (k >= shelf.length - run) cat.classList.add('lift');
        cat.style.setProperty('--d', ((i * 7 + k * 3) % 10) * -.3 + 's'); // 숨쉬기 박자를 고양이마다 다르게
        row.appendChild(cat);
      });
      for (var e = shelf.length; e < CAP; e++) { var slot = document.createElement('div'); slot.className = 'slot'; row.appendChild(slot); }
      var plank = document.createElement('div'); plank.className = 'plank';
      el.appendChild(row); el.appendChild(plank);
      if (selected >= 0 && i !== selected && G.movable(shelves, selected, i, CAP)) el.classList.add('target');
      if (i === hintTo && selected >= 0) el.classList.add('hint');
      el.addEventListener('click', function () { tap(i); });
      board.appendChild(el);
    });
    $('moves').textContent = moves;
    $('undoBtn').disabled = !history.length || won;
    renderHouse();
  }

  /* ---------- 고양이 집 ---------- */
  /** 같은 색 4마리로 다 채운 선반인지. */
  function isFull(i) { return shelves[i].length === CAP && G.isDone(shelves[i], CAP); }
  /** 다 채워서 고양이들이 이미 집에 들어간(선반이 사라진) 선반인지. */
  function isHome(i) { return isFull(i) && !celebrating[i]; }

  /** 집 옆에 집에 들어간 무리 수와 그 색 표시. */
  function renderHouse() {
    if (!puzzle) return;
    var chips = $('houseChips'), home = [];
    shelves.forEach(function (s, i) { if (isHome(i)) home.push(s[0]); });
    $('houseCount').textContent = home.length + ' / ' + puzzle.config.colors;
    chips.innerHTML = '';
    home.forEach(function (c) {
      var p = pal(c), b = document.createElement('span');
      b.className = 'chip'; b.style.background = p.color; b.textContent = p.mark; b.title = p.name + ' 고양이네';
      chips.appendChild(b);
    });
  }

  /** i번 선반을 다 채움: 잠깐 기뻐한 뒤 한 마리씩 집으로 쏙 들어가고, 선반은 사라집니다. */
  function goHome(i) {
    var tok = ++celebrateTok;
    celebrating[i] = { tok: tok, away: false };
    var still = function () { return celebrating[i] && celebrating[i].tok === tok && isFull(i); };
    var finish = function () {
      if (!still()) return;
      delete celebrating[i];
      render();
      var house = $('house');
      house.classList.remove('bounce'); void house.offsetWidth; house.classList.add('bounce');
      if (!won && G.isWon(shelves, CAP) && !Object.keys(celebrating).length) setTimeout(onWin, 250);
    };
    if (reduceMotion) { setTimeout(finish, 300); return; }
    setTimeout(function () {
      if (!still()) return;
      var door = $('houseDoor').getBoundingClientRect();
      var shelfEl = document.querySelector('.shelf[data-i="' + i + '"]');
      if (!shelfEl || !document.body.animate) { finish(); return; }
      var flip = shelfEl.classList.contains('flip');
      var cats = Array.prototype.slice.call(shelfEl.querySelectorAll('.cat'));
      if (flip) cats.reverse();                      // 가운데 쪽 고양이부터 들어감
      var left = cats.length;
      cats.forEach(function (cat, j) {
        var r = cat.getBoundingClientRect();
        var ghost = cat.cloneNode(true);
        ghost.classList.remove('happy', 'lift');
        ghost.classList.add('ghost');
        ghost.style.cssText += ';position:fixed;margin:0;z-index:15;pointer-events:none;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
        if (flip) ghost.querySelector('.art').style.transform = 'scaleX(-1)';
        document.body.appendChild(ghost);
        var dx = door.left + door.width / 2 - (r.left + r.width / 2), dy = door.top + door.height * .6 - (r.top + r.height / 2);
        var hop = Math.min(120, 50 + Math.abs(dx) * .15);
        var anim = ghost.animate([
          { transform: 'none', opacity: 1 },
          { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - hop) + 'px) scale(.8) rotate(' + (dx > 0 ? 10 : -10) + 'deg)', opacity: 1, offset: .5 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.3)', opacity: .9, offset: .9 },
          { transform: 'translate(' + dx + 'px,' + (dy + 6) + 'px) scale(.12)', opacity: 0 }
        ], { duration: 720, delay: j * 110, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'both' });
        anim.onfinish = function () { ghost.remove(); if (--left === 0) setTimeout(finish, 120); };
      });
      celebrating[i].away = true;                    // 진짜 고양이는 숨기고 선반이 사라지기 시작
      shelfEl.classList.add('away');
    }, 650);
  }

  function shake(i) {
    var el = document.querySelector('.shelf[data-i="' + i + '"]');
    if (!el) return;
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  }

  /* ---------- 움직임 ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** i번 선반 맨 위(가운데 쪽 끝) 고양이 n마리의 화면 위치. */
  function topCatRects(i, n) {
    var cats = document.querySelectorAll('.shelf[data-i="' + i + '"] .cat');
    var out = [];
    for (var k = Math.max(0, cats.length - n); k < cats.length; k++) out.push(cats[k].getBoundingClientRect());
    return out;
  }

  /** 새로 그린 뒤, to 선반의 맨 위 고양이들을 예전 위치(fromRects)에서 포물선을 그리며 날아오게 합니다. */
  function fly(fromRects, to, onLand) {
    var cats = document.querySelectorAll('.shelf[data-i="' + to + '"] .cat');
    var list = [];
    for (var k = cats.length - fromRects.length; k < cats.length; k++) list.push(cats[k]);
    if (reduceMotion || !list.length || !list[0].animate) { if (onLand) onLand(); return; }
    var landed = 0;
    list.forEach(function (el, j) {
      var a = fromRects[fromRects.length - 1 - j] || fromRects[0], b = el.getBoundingClientRect();
      var dx = a.left - b.left, dy = a.top - b.top;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var hop = Math.min(140, 40 + dist * .25);             // 멀수록 높이 뜀
      var tilt = dx > 0 ? -8 : 8;                           // 날아가는 쪽으로 몸을 기울임
      var anim = el.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
        { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - hop) + 'px) rotate(' + tilt + 'deg)', offset: .45 },
        { transform: 'translate(0,0) scale(1.08,.88)', offset: .86 },   // 착지할 때 살짝 눌림
        { transform: 'none' }
      ], { duration: Math.min(640, 380 + dist * .35), delay: j * 55, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'backwards' });
      anim.onfinish = function () { if (++landed === list.length && onLand) onLand(); };
    });
  }

  function cheer(i) {
    document.querySelectorAll('.shelf[data-i="' + i + '"] .cat').forEach(function (c) {
      c.classList.remove('happy'); void c.offsetWidth; c.classList.add('happy');
    });
  }

  function tap(i) {
    if (won) return;
    hintTo = -1;
    var shelf = shelves[i];
    if (selected < 0) {
      if (!shelf.length || G.isDone(shelf, CAP) && shelf.length === CAP) { shake(i); return; }
      selected = i; render(); CatSound.pick(G.top(shelf)); return;
    }
    if (selected === i) { selected = -1; render(); return; }
    var from = selected;
    var r = G.move(shelves, from, i, CAP);
    if (!r) {
      // 못 옮기는 곳이면, 그 선반에 고양이가 있으면 그쪽을 새로 듭니다.
      if (shelf.length && !(shelf.length === CAP && G.isDone(shelf, CAP))) { selected = i; render(); CatSound.pick(G.top(shelf)); }
      else { shake(i); CatSound.no(); }
      return;
    }
    var rects = topCatRects(from, r.count);
    history.push({ shelves: shelves, from: from, to: i, count: r.count });
    shelves = r.shelves; moves++; selected = -1;
    var full = isFull(i);
    if (full) celebrating[i] = { tok: -1, away: false };   // 착지할 때까지 선반을 보여 줌
    render();
    var color = G.top(shelves[i]);
    fly(rects, i, function () {
      if (full && isFull(i) && celebrating[i]) { cheer(i); CatSound.happy(); goHome(i); }
      else if (!full) CatSound.drop(color);
    });
  }

  function onWin() {
    won = true;
    var done = puzzle.config.level;
    progress.cleared = Math.max(progress.cleared, done);
    progress.level = Math.max(progress.level, done + 1);
    progress.moves += moves;
    pushProgress();
    var now = G.levelConfig(done, T), next = G.levelConfig(done + 1, T);
    $('winLevel').textContent = done;
    $('winMoves').textContent = moves;
    var info = '▶ 🏷 ' + (done + 1) + ' · 🐱 ' + next.colors + ' · 🗄 ' + next.shelves;
    if (next.colors > now.colors) info += '<br>🆕 <b>새 친구 +1 · 선반 +1</b>';
    else if (now.colors >= T.maxColors) info += '<br>🏆 최고 단계';
    else info += '<br><small>🆕 ' + (T.levelsPerColor - (done % T.levelsPerColor)) + '레벨 뒤</small>';
    if (next.empty > now.empty) info += '<br>🎁 <b>빈 선반 +1</b>';
    $('nextInfo').innerHTML = info;
    $('winModal').classList.add('show');
    confetti();
    CatSound.win();
  }

  function confetti() {
    for (var i = 0; i < 40; i++) {
      var c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = pal(i % T.palette.length).color;
      c.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
      c.style.animationDelay = Math.random() * .4 + 's';
      document.body.appendChild(c);
      setTimeout(function (el) { el.remove(); }.bind(null, c), 3800);
    }
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  $('undoBtn').addEventListener('click', function () {
    if (!history.length || won) return;
    var h = history.pop();
    var rects = topCatRects(h.to, h.count);   // 옮겼던 고양이들이 원래 선반으로 날아 돌아감
    if (isHome(h.to)) { var d = $('houseDoor').getBoundingClientRect(); rects = rects.map(function () { return d; }); } // 집에서 나옴
    celebrating = {};
    shelves = h.shelves; moves++; selected = -1; render();
    fly(rects, h.from);
  });
  /* 고양이 모습: 무늬(기본) ↔ 색깔. 이 기기에 기억합니다 */
  function styleLabel() {
    var on = styleMode === 'color', b = $('styleBtn');
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.title = on ? '무늬 고양이로' : '색깔 고양이로';
  }
  $('styleBtn').addEventListener('click', function () {
    styleMode = styleMode === 'color' ? 'pattern' : 'color';
    try { localStorage.setItem(STYLE_KEY, styleMode); } catch (e) {}
    styleLabel(); render();
  });
  styleLabel();
  /* 소리 켜기/끄기 */
  function soundLabel() { $('soundBtn').textContent = CatSound.isOn() ? '🔊' : '🔇'; $('soundBtn').title = CatSound.isOn() ? '소리 끄기' : '소리 켜기'; }
  $('soundBtn').addEventListener('click', function () { CatSound.setOn(!CatSound.isOn()); soundLabel(); if (CatSound.isOn()) CatSound.pick(0); });
  soundLabel();
  $('helpBtn').addEventListener('click', function () { $('helpModal').classList.add('show'); });
  $('helpClose').addEventListener('click', function () { $('helpModal').classList.remove('show'); try { localStorage.setItem('nyang-shelf-help', 'seen'); } catch (e) {} });
  try { if (!localStorage.getItem('nyang-shelf-help') && !localStorage.getItem(LOCAL_KEY)) $('helpModal').classList.add('show'); } catch (e) {}
  $('restartBtn').addEventListener('click', function () { startLevel(puzzle.config.level); });
  $('hintBtn').addEventListener('click', function () {
    if (won) return;
    var path = G.solve(shelves, CAP, T.solverNodeLimit);
    if (!path) { toast('😿 막혔어요 · ↶ / ⟳'); return; }
    if (!path.length) return;
    selected = path[0][0]; hintTo = path[0][1]; render();
    CatSound.pick(G.top(shelves[selected]));
  });
  $('nextBtn').addEventListener('click', function () {
    $('winModal').classList.remove('show');
    var prev = puzzle.config;
    startLevel(progress.level);
    if (puzzle.config.colors > prev.colors) toast('🆕 새 친구 · ' + pal(puzzle.config.colors - 1).name);
    else if (puzzle.config.empty > prev.empty) toast('🎁 빈 선반 +1');
  });
  var resizeTimer = null;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { render(); }, 120); });

  /* ---------- 로그인 ---------- */
  /** 게임 모음(허브)에서 넘어온 구글 토큰(#hub_login=...)을 꺼내고 주소에서 지웁니다. */
  var hubToken = (function () {
    var m = /(?:^#|&)hub_login=([^&]+)/.exec(location.hash || '');
    if (!m) return null;
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) {} // history 는 되돌리기 목록이라 window. 를 붙임
    return decodeURIComponent(m[1]);
  })();
  function renderAccount() {
    var box = $('account');
    box.innerHTML = '';
    if (account) {
      if (account.picture) { var img = document.createElement('img'); img.src = account.picture; img.alt = ''; img.referrerPolicy = 'no-referrer'; box.appendChild(img); }
      var who = document.createElement('span'); who.className = 'who'; who.textContent = account.name + ' 집사님'; box.appendChild(who);
      var out = document.createElement('button'); out.className = 'small'; out.textContent = '로그아웃';
      out.onclick = function () { api('POST', '/api/logout').catch(function () {}).then(function () { setToken(null); account = null; renderAccount(); setSaveNote(); }); };
      box.appendChild(out);
    } else if (cfg.googleClientId) {
      var g = document.createElement('div'); g.id = 'gbtn'; box.appendChild(g);
      loadGoogle(function () {
        google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: onGoogle });
        google.accounts.id.renderButton(g, { theme: 'outline', size: 'medium', shape: 'pill', text: 'signin_with', locale: 'ko' });
      });
    } else if (cfg.devLogin) {
      var d = document.createElement('div'); d.className = 'dev';
      d.innerHTML = '<input id="devName" placeholder="테스트 이름" maxlength="12"><button class="small primary" id="devBtn">테스트 로그인</button>';
      box.appendChild(d);
      $('devBtn').onclick = function () {
        var name = $('devName').value.trim();
        if (!name) { toast('이름을 입력하세요'); return; }
        api('POST', '/api/dev-login', { name: name }).then(afterLogin).catch(function (e) { toast(e.message); });
      };
    }
    setSaveNote();
  }
  function loadGoogle(cb) {
    if (window.google && google.accounts) return cb();
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = cb;
    s.onerror = function () { toast('구글 로그인을 불러오지 못했어요'); };
    document.head.appendChild(s);
  }
  function onGoogle(resp) {
    api('POST', '/api/login', { credential: resp.credential }).then(afterLogin).catch(function (e) { toast(e.message); });
  }
  function afterLogin(r) {
    if (r.token) setToken(r.token);
    account = r.user;
    var before = progress.level;
    mergeProgress(r.progress);
    renderAccount();
    pushProgress(); // 게스트로 깬 기록도 계정에 올림
    toast('🐾 ' + account.name + ' · 🏷 ' + progress.level);
    if (progress.level !== before || won) { $('winModal').classList.remove('show'); startLevel(progress.level); }
  }

  /* ---------- 시작 ---------- */
  startLevel(progress.level);
  setSaveNote();
  // 허브에서 열림: 설정은 remote.js 에 있으니 서버를 기다리지 않고 바로 로그인 버튼을 보여 줍니다.
  // 서버는 로그인했거나(토큰) 허브에서 로그인이 넘어왔을 때만 깨웁니다.
  var start = REMOTE
    ? Promise.resolve({ googleClientId: REMOTE.googleClientId, devLogin: false }).then(function (c) {
        cfg = c;
        if (!getToken() && !hubToken) return renderAccount();
        if (!getToken()) return hubLogin();
        return api('GET', '/api/me').then(afterLoginQuiet, function (e) {
          if (!(e instanceof TypeError)) setToken(null); // 401: 지난 로그인이 끝남
          return hubToken ? hubLogin() : renderAccount();
        });
      })
    : api('GET', '/api/config').then(function (c) {
    cfg = c;
    return api('GET', '/api/me').then(afterLoginQuiet, function () {
      if (!hubToken) return renderAccount();
      return hubLogin();
    });
  });
  start.catch(function () { renderAccount(); $('saveNote').textContent = '💾'; $('saveNote').title = '이 기기에만 저장 (서버 연결 안 됨)'; });
  function hubLogin() {
    var t = hubToken; hubToken = null;
    return api('POST', '/api/login', { credential: t }).then(afterLogin, function () { renderAccount(); });
  }
  function afterLoginQuiet(r) {
    account = r.user;
    var before = progress.level;
    mergeProgress(r.progress);
    saveLocal();
    renderAccount();
    if (progress.level !== before) startLevel(progress.level);
    if (r.progress.level < progress.level) pushProgress();
  }
})();
