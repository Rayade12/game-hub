/* ---------- 허브 로그인 ----------
 * 로그인 상태(이름·사진·구글 ID 토큰)를 localStorage 에 보관해서
 * 새로고침하거나 브라우저를 다시 열어도 로그아웃 전까지 로그인된 채로 보입니다.
 * 구글 ID 토큰은 약 1시간만 유효하므로, 로그인 상태와 토큰 유효성을 따로 봅니다.
 * - 토큰이 유효하면 login: true 인 게임 카드 주소 뒤에 #hub_login=토큰 을 붙여 넘깁니다.
 *   각 게임은 이 토큰으로 스스로 로그인한 뒤 주소에서 지웁니다.
 * - 토큰이 만료됐으면 구글 자동 로그인(auto_select)으로 조용히 새로 받아 보고,
 *   못 받으면 토큰 없이 게임을 엽니다 (게임은 자기 세션으로 로그인을 유지합니다).
 */
const SESSION_KEY = "hub_session";            // localStorage: { token, exp(ms), name, picture, since(ms) }
const OLD_KEYS = ["hub_token", "hub_signed_in"]; // 예전 저장 방식 (정리용)
const EXP_MARGIN_MS = 60 * 1000;              // 만료 1분 전부터는 넘기지 않음
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;  // 마지막 로그인 후 30일이 지나면 로그아웃 처리
const REFRESH_GAP_MS = 10 * 60 * 1000;        // 조용한 토큰 갱신 시도 간격

sessionStorage.removeItem(OLD_KEYS[0]);
localStorage.removeItem(OLD_KEYS[1]);

/** Decodes the payload of a Google ID token (JWT). Display only; games verify it on their side. */
function decodeJwt(token) {
  const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const json = decodeURIComponent(atob(part).split("").map(c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""));
  return JSON.parse(json);
}

/** Returns the stored sign-in { token, exp, name, picture, since } until sign-out or MAX_AGE_MS, else null. */
function currentSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (s && s.token && s.since + MAX_AGE_MS > Date.now()) return s;
    if (s) localStorage.removeItem(SESSION_KEY);
  } catch (e) {
    localStorage.removeItem(SESSION_KEY);
  }
  return null;
}

/** Returns the Google ID token if it is still valid enough to hand to a game, else null. */
function validToken(s) {
  return s && s.exp - EXP_MARGIN_MS > Date.now() ? s.token : null;
}

function saveToken(token) {
  const p = decodeJwt(token);
  const s = { token, exp: p.exp * 1000, name: p.given_name || p.name || "", picture: p.picture || "", since: Date.now() };
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  return s;
}

function signOut() {
  localStorage.removeItem(SESSION_KEY);
  if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
  renderAccount();
}

let lastRefresh = 0;
/** Signed in but the token expired: ask Google once in a while for a fresh one without a click. */
function refreshTokenQuietly() {
  const s = currentSession();
  if (!s || validToken(s) || Date.now() - lastRefresh < REFRESH_GAP_MS) return;
  lastRefresh = Date.now();
  initGoogle(() => google.accounts.id.prompt());
}

function loadGoogle(cb) {
  if (window.google && google.accounts) return cb();
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client";
  s.async = true;
  s.onload = cb;
  document.head.appendChild(s);
}

let gsiReady = false;
function initGoogle(cb) {
  const hub = window.HUB || {};
  if (!hub.googleClientId) return;
  loadGoogle(() => {
    if (!gsiReady) {
      google.accounts.id.initialize({
        client_id: hub.googleClientId,
        auto_select: true,
        callback: r => { saveToken(r.credential); renderAccount(); },
      });
      gsiReady = true;
    }
    cb();
  });
}

/** Draws the header account area: Google button, or avatar + name + 로그아웃. */
function renderAccount() {
  const box = document.getElementById("account");
  box.innerHTML = "";
  const s = currentSession();
  if (s) {
    if (s.picture) {
      const img = document.createElement("img");
      img.src = s.picture; img.alt = ""; img.referrerPolicy = "no-referrer";
      box.appendChild(img);
    }
    const who = document.createElement("span");
    who.className = "who"; who.textContent = s.name;
    const out = document.createElement("button");
    out.type = "button"; out.className = "out"; out.textContent = "로그아웃";
    out.onclick = signOut;
    box.append(who, out);
  } else {
    const g = document.createElement("div");
    box.appendChild(g);
    initGoogle(() => google.accounts.id.renderButton(g, { theme: "filled_black", size: "medium", shape: "pill", text: "signin", locale: "ko" }));
  }
  updateLinks();
}

/* ---------- 게임 카드 ---------- */
const cards = [];

/** What a game is remembered by in the saved order. */
const gameId = game => game.url || game.title;

/** Builds one game card. Games without a url render as a "준비 중" card. */
function makeCard(game) {
  const live = Boolean(game.url);
  const card = document.createElement(live ? "a" : "div");
  card.className = "card" + (live ? "" : " disabled");
  card.style.setProperty("--c", game.color || "#888");
  if (live) {
    card.href = game.url;
    cards.push({ el: card, game });
    // 누르는 순간 토큰이 만료됐는지 다시 확인해서 주소를 고칩니다.
    card.addEventListener("pointerdown", updateLinks);
    card.addEventListener("focus", updateLinks);
    card.addEventListener("click", updateLinks);
  } else {
    card.setAttribute("aria-disabled", "true");
  }

  const icon = document.createElement("div");
  icon.className = "icon";
  icon.textContent = game.icon || "🎲";

  const title = document.createElement("h2");
  title.className = "title";
  title.textContent = game.title;

  const tags = document.createElement("div");
  tags.className = "tags";
  for (const t of game.tags || []) {
    const s = document.createElement("span");
    s.className = "tag";
    s.textContent = t;
    tags.appendChild(s);
  }

  const foot = document.createElement("div");
  foot.className = "foot";
  const btn = document.createElement("span");
  btn.className = live ? "play" : "soon";
  btn.textContent = live ? "▶ 플레이" : "준비 중";
  foot.appendChild(btn);
  if (live && game.login) {
    const key = document.createElement("span");
    key.className = "sso";
    key.title = "허브 로그인 연결";
    key.textContent = "🔑";
    foot.appendChild(key);
  }

  // 순서 바꾸기에서만 보입니다: 끄는 손잡이와 앞·뒤 버튼
  const move = document.createElement("div");
  move.className = "move";
  for (const [step, label, sign] of [[-1, "앞으로", "◀"], [0, "끌어서 옮기기", "⠿"], [1, "뒤로", "▶"]]) {
    const b = document.createElement(step ? "button" : "span");
    if (step) { b.type = "button"; b.setAttribute("aria-label", `${game.title} ${label}`); b.dataset.step = step; }
    else b.className = "grip";
    b.title = label; b.textContent = sign;
    move.appendChild(b);
  }

  card.draggable = false;
  card.dataset.id = gameId(game);
  card.append(icon, title, tags, foot, move);
  return card;
}

/** Points login-enabled cards at url#hub_login=token while the hub sign-in is valid. */
function updateLinks() {
  const s = currentSession();
  const token = validToken(s);
  document.body.classList.toggle("signed-in", Boolean(s));
  for (const { el, game } of cards) {
    el.href = game.login && token ? game.url + "#hub_login=" + encodeURIComponent(token) : game.url;
  }
}

const games = window.GAMES || [];
const grid = document.getElementById("grid");
const cardOf = new Map(games.map(g => [gameId(g), makeCard(g)]));
document.getElementById("count").textContent =
  `${games.filter(g => g.url).length} / ${games.length}`;

/* ---------- 카드 순서 ----------
 * 바꾼 순서는 이 브라우저의 localStorage 에 남습니다. 목록에 없는 새 게임은 맨 뒤에 붙습니다.
 */
const ORDER_KEY = "hub_order"; // localStorage: [게임 구분 글자, …]

function savedOrder() {
  try { const l = JSON.parse(localStorage.getItem(ORDER_KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; }
}
function saveOrder() {
  try { localStorage.setItem(ORDER_KEY, JSON.stringify([...grid.children].map(c => c.dataset.id))); } catch (e) { /* 저장 못 하면 이번만 */ }
  showReset();
}
/** Puts the cards in the saved order, then the games it does not know in the order of games.js. */
function applyOrder() {
  const ids = [...cardOf.keys()], known = [...new Set(savedOrder())].filter(id => cardOf.has(id));
  grid.append(...[...known, ...ids.filter(id => !known.includes(id))].map(id => cardOf.get(id)));
  showReset();
}
const editButton = document.getElementById("order-edit"), resetButton = document.getElementById("order-reset");
const editing = () => grid.classList.contains("editing");
function showReset() {
  const moved = [...cardOf.keys()].some((id, i) => grid.children[i] !== cardOf.get(id));
  resetButton.hidden = !editing() || !moved;
}
function setEditing(on) {
  grid.classList.toggle("editing", on);
  editButton.textContent = on ? "✓ 완료" : "↕ 순서";
  editButton.setAttribute("aria-pressed", String(on));
  showReset();
}
/** Changes the order and lets the other cards slide to their new places. */
function rearrange(change, held) {
  const before = new Map([...grid.children].map(c => [c, [c.offsetLeft, c.offsetTop]]));
  change();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const [c, [x, y]] of before) {
    const dx = x - c.offsetLeft, dy = y - c.offsetTop;
    if (c !== held && (dx || dy)) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
  }
}
/** Moves a card next to another one: in front of it when coming from behind, else after it. */
function moveTo(card, other) {
  const l = [...grid.children];
  other[l.indexOf(card) > l.indexOf(other) ? "before" : "after"](card);
}

editButton.onclick = () => setEditing(!editing());
resetButton.onclick = () => { try { localStorage.removeItem(ORDER_KEY); } catch (e) { /* 무시 */ } rearrange(applyOrder); };
// 순서를 바꾸는 동안에는 게임이 열리지 않습니다.
grid.addEventListener("click", e => {
  if (!editing()) return;
  e.preventDefault();
  const b = e.target.closest("button[data-step]"), card = b && b.closest(".card"), other = card && (b.dataset.step < 0 ? card.previousElementSibling : card.nextElementSibling);
  if (!other) return;
  rearrange(() => moveTo(card, other)); b.focus(); saveOrder();
});
grid.addEventListener("dragstart", e => { if (editing()) e.preventDefault(); });

/* 끌기: 마우스는 카드 어디든, 손가락은 손잡이(⠿)만. 카드의 나머지 부분은 화면을 미는 데 씁니다. */
let drag = null; // { card, id, gx, gy: 카드 안에서 잡은 자리, x, y: 지금 위치 }
function dragStep() {
  if (!drag) return;
  const { card } = drag, box = grid.offsetParent.getBoundingClientRect(), x = drag.x - box.left, y = drag.y - box.top;
  const over = [...grid.children].find(c => c !== card && x >= c.offsetLeft && x < c.offsetLeft + c.offsetWidth && y >= c.offsetTop && y < c.offsetTop + c.offsetHeight);
  if (over) rearrange(() => moveTo(card, over), card);
  card.style.transform = `translate(${x - drag.gx - card.offsetLeft}px, ${y - drag.gy - card.offsetTop}px) scale(1.03)`;
}
/** Scrolls the page while a card is held near its top or bottom edge. */
function dragScroll() {
  if (!drag) return;
  const edge = 70, d = drag.y < edge ? drag.y - edge : drag.y > innerHeight - edge ? drag.y - innerHeight + edge : 0;
  if (d) { scrollBy(0, d / 6); dragStep(); }
  requestAnimationFrame(dragScroll);
}
function dragEnd(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.card.style.transform = ""; drag.card.classList.remove("held"); drag = null; saveOrder();
}
grid.addEventListener("pointerdown", e => {
  const card = e.target.closest(".card");
  if (!editing() || !card || drag || e.button || e.target.closest("button") || (e.pointerType !== "mouse" && !e.target.closest(".grip"))) return;
  const r = card.getBoundingClientRect();
  e.preventDefault(); grid.setPointerCapture(e.pointerId);
  drag = { card, id: e.pointerId, gx: e.clientX - r.left, gy: e.clientY - r.top, x: e.clientX, y: e.clientY };
  card.classList.add("held"); requestAnimationFrame(dragScroll);
});
grid.addEventListener("pointermove", e => { if (drag && e.pointerId === drag.id) { drag.x = e.clientX; drag.y = e.clientY; dragStep(); } });
grid.addEventListener("pointerup", dragEnd);
grid.addEventListener("pointercancel", dragEnd);
document.addEventListener("keydown", e => { if (e.key === "Escape" && editing()) setEditing(false); });
applyOrder();

renderAccount();
// 로그인된 채로 토큰만 만료됐으면 조용히 새로 받아 옵니다 (처음 열 때, 다시 볼 때).
refreshTokenQuietly();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { updateLinks(); refreshTokenQuietly(); }
});
// 다른 탭에서 로그인·로그아웃하면 이 탭도 따라갑니다.
window.addEventListener("storage", e => { if (e.key === SESSION_KEY) renderAccount(); if (e.key === ORDER_KEY && !drag) applyOrder(); });
