/* ---------- 허브 로그인 ----------
 * 구글 로그인 토큰(ID 토큰, 약 1시간 유효)을 이 탭에만 보관하고,
 * login: true 인 게임 카드를 누를 때 주소 뒤에 #hub_login=토큰 으로 붙여 넘깁니다.
 * 각 게임은 이 토큰으로 스스로 로그인한 뒤 주소에서 지웁니다.
 */
const TOKEN_KEY = "hub_token";      // sessionStorage: { token, exp(ms) }
const SIGNED_KEY = "hub_signed_in"; // localStorage: "1" 이면 다음 방문 때 자동 로그인 시도
const EXP_MARGIN_MS = 60 * 1000;    // 만료 1분 전부터는 넘기지 않음

/** Decodes the payload of a Google ID token (JWT). Display only; games verify it on their side. */
function decodeJwt(token) {
  const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const json = decodeURIComponent(atob(part).split("").map(c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""));
  return JSON.parse(json);
}

/** Returns the stored session { token, exp, name, picture } if it is still valid, else null. */
function currentSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null");
    if (s && s.exp - EXP_MARGIN_MS > Date.now()) return s;
  } catch (e) {}
  return null;
}

function saveToken(token) {
  const p = decodeJwt(token);
  const s = { token, exp: p.exp * 1000, name: p.given_name || p.name || "", picture: p.picture || "" };
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify(s));
  localStorage.setItem(SIGNED_KEY, "1");
  return s;
}

function signOut() {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SIGNED_KEY);
  if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
  renderAccount();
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
  document.body.classList.toggle("signed-in", Boolean(s));
  for (const { el, game } of cards) {
    el.href = game.login && s ? game.url + "#hub_login=" + encodeURIComponent(s.token) : game.url;
  }
}

const games = window.GAMES || [];
const grid = document.getElementById("grid");
games.forEach(g => grid.appendChild(makeCard(g)));
document.getElementById("count").textContent =
  `${games.filter(g => g.url).length} / ${games.length}`;

renderAccount();
// 전에 로그인했던 사람은 토큰이 만료됐어도 자동으로 새로 받아 옵니다.
if (!currentSession() && localStorage.getItem(SIGNED_KEY) === "1") {
  initGoogle(() => google.accounts.id.prompt());
}
