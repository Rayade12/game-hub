/** Builds one game card. Games without a url render as a "준비 중" card. */
function makeCard(game) {
  const live = Boolean(game.url);
  const card = document.createElement(live ? "a" : "div");
  card.className = "card" + (live ? "" : " disabled");
  card.style.setProperty("--c", game.color || "#888");
  if (live) card.href = game.url;
  else card.setAttribute("aria-disabled", "true");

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

  card.append(icon, title, tags, foot);
  return card;
}

const games = window.GAMES || [];
const grid = document.getElementById("grid");
games.forEach(g => grid.appendChild(makeCard(g)));
document.getElementById("count").textContent =
  `${games.filter(g => g.url).length} / ${games.length}`;
