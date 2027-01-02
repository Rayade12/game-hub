// PROTOTYPE - NOT FOR PRODUCTION
// 끝없는 탑: one floor after another, each a little stronger, without an end. The fight is makeHunt()
// with a floor number. Rules first, then the tower's own scenery (the page only).
'use strict';
const TOWER_WAVES = [3, 1]; // the last wave adds the floor's guardian
const bigFloor = n => n % 10 === 0;
const GUARDS = [['treant', '숲의 수호목'], ['spider', '수정 거미'], ['orc', '오크 대장군'], ['mummy', '파라오 미라'], ['yeti', '얼음 설인'],
  ['clockwork', '태엽 골렘'], ['vampire', '뱀파이어 백작'], ['witch', '별의 마녀'], ['serpent', '바다 용'], ['lion', '천상의 사자']];
const zoneOf = n => Math.floor((n - 1) / 10) % 10;
/** The monster that ends a floor: every tenth floor has a guardian of its own. */
const guardOf = n => bigFloor(n) ? GUARDS[zoneOf(n)][0] : GROUNDS[zoneOf(n)].boss;
/** The team power a floor asks for; every tenth floor asks for more. */
const floorPower = n => Math.round(tune.twPower * Math.pow(tune.twGrowth, n - 1) * (bigFloor(n) ? tune.twBig : 1) / 10) * 10;
const floorGold = n => tune.twGold + tune.twGoldUp * n;
/** The grade of a floor's card, 0 when it has none. */
const floorCard = n => n % 50 === 0 ? tune.twCard50 : bigFloor(n) ? tune.twCard10 : 0;
const nextCardFloor = n => Math.ceil(n / 10) * 10;
/** Pays a finished floor once: a lost floor pays nothing and costs nothing. */
function payTower(f) {
  applyIncoming();
  const r = { win: f.over === 'win', late: f.late, floor: f.floor, gold: 0, card: null, drop: null, mats: null };
  if (r.win && f.floor === save.tower + 1) {
    save.tower++; r.gold = floorGold(f.floor); save.gold += r.gold; if (floorCard(f.floor)) r.card = giveCard(floorCard(f.floor)); if (towerDrop(f.floor)) r.drop = giveGear(towerDrop(f.floor)); if (bigFloor(f.floor)) r.mats = giveMats({ luck: tune.matTower, ward: tune.matTower }); writeSave();
  }
  return r;
}
/** Inside the tower: a brick hall in the colours of the floor's zone, windows with its sky, torches and pillars. */
function drawHall(n, x = 0, y = 0, w = W, h = H) {
  const G = GROUNDS[zoneOf(n)], e = w === W ? 20 : 0; ctx.save(); ctx.beginPath(); ctx.rect(x - e, y - e, w + 2 * e, h + 2 * e); ctx.clip();
  ctx.translate(x, y); ctx.scale(w / W, w / W); const hh = h * W / w, hz = hh * 0.52;
  ctx.fillStyle = '#241a3c'; ctx.fillRect(-20, -20, W + 40, hh + 40); ctx.globalAlpha = 0.45; ctx.fillStyle = G.far; ctx.fillRect(-20, -20, W + 40, hz + 20); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(8,4,24,0.45)'; ctx.lineWidth = 3;
  for (let r = 0; r * 34 < hz + 34; r++) { const by = hz - r * 34; ctx.beginPath(); ctx.moveTo(-20, by); ctx.lineTo(W + 20, by); for (let c = 0; c < 17; c++) { const bx = c * 84 + (r % 2) * 42 - 20; ctx.moveTo(bx, by); ctx.lineTo(bx, by - 34); } ctx.stroke(); }
  for (const wx of [250, 640, 1030]) { // arched windows
    const top = hz * 0.3, b = hz * 0.8; ctx.beginPath(); ctx.moveTo(wx - 62, b); ctx.lineTo(wx - 62, top + 40); ctx.arc(wx, top + 40, 62, Math.PI, 0); ctx.lineTo(wx + 62, b); ctx.closePath();
    const s = ctx.createLinearGradient(0, top, 0, b); s.addColorStop(0, G.sky[0]); s.addColorStop(1, G.sky[1]); ctx.fillStyle = s; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#4c4068'; ctx.stroke(); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(wx, top - 20); ctx.lineTo(wx, b); ctx.moveTo(wx - 62, (top + b) / 2 + 14); ctx.lineTo(wx + 62, (top + b) / 2 + 14); ctx.stroke();
  }
  const l = ctx.createLinearGradient(0, hz, 0, hh); l.addColorStop(0, '#5d5078'); l.addColorStop(1, '#1a1030'); ctx.fillStyle = l; ctx.fillRect(-20, hz, W + 40, hh); ctx.globalAlpha = 0.25; ctx.fillStyle = G.land; ctx.fillRect(-20, hz, W + 40, hh); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(8,4,24,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = -9; i <= 9; i++) { ctx.moveTo(W / 2 + i * 90, hz); ctx.lineTo(W / 2 + i * 210, hh + 20); } for (const k of [0.12, 0.3, 0.56, 0.9]) { ctx.moveTo(-20, hz + (hh - hz) * k); ctx.lineTo(W + 20, hz + (hh - hz) * k); } ctx.stroke();
  for (const px of [60, 445, 835, 1220]) { // pillars with a torch
    ctx.fillStyle = '#6a5d88'; ctx.fillRect(px - 24, -20, 48, hz + 30); ctx.fillStyle = 'rgba(8,4,24,0.35)'; ctx.fillRect(px + 6, -20, 18, hz + 30); ctx.fillStyle = '#83759f'; ctx.fillRect(px - 34, hz - 4, 68, 22);
    const f = 1 + Math.sin(state.t * 9 + px) * 0.12, ty = hz * 0.52; ctx.fillStyle = '#5a3a1c'; ctx.fillRect(px - 5, ty, 10, 34); ellipse(px, ty - 8, 13 * f, 20 * f); ctx.fillStyle = '#ff8a2a'; ctx.fill(); ellipse(px, ty - 4, 7 * f, 11 * f); ctx.fillStyle = '#ffe27a'; ctx.fill();
  }
  ctx.restore();
}
