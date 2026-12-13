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

  card.append(icon, title, tags, foot);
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
games.forEach(g => grid.appendChild(makeCard(g)));
document.getElementById("count").textContent =
  `${games.filter(g => g.url).length} / ${games.length}`;

renderAccount();
// 로그인된 채로 토큰만 만료됐으면 조용히 새로 받아 옵니다 (처음 열 때, 다시 볼 때).
refreshTokenQuietly();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { updateLinks(); refreshTokenQuietly(); }
});
// 다른 탭에서 로그인·로그아웃하면 이 탭도 따라갑니다.
window.addEventListener("storage", e => { if (e.key === SESSION_KEY) renderAccount(); });
