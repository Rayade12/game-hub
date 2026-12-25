// PROTOTYPE - NOT FOR PRODUCTION
// 보상: gold and experience while away, the seven-day 출석, the day's 임무 and 미스틱 각성. Rules only,
// no drawing, so tools/sim.js can check them. Rewards follow the best ground cleared.
'use strict';
const HOUR = 3600000;
const MISSIONS = [{ id: 'hunt', name: '사냥 성공' }, { id: 'draw', name: '카드 뽑기' }, { id: 'merge', name: '합성' }, { id: 'game', name: '게임 한 판' }];
/** The day's number; a new day starts at 4 in the morning, Korean time, on every device. */
const dayOf = now => Math.floor((now + 5 * HOUR) / (24 * HOUR));
const dayLeft = now => 24 * HOUR - (now + 5 * HOUR) % (24 * HOUR);
/** The best ground cleared, -1 before the first. */
const bestGround = () => save.wins.reduce((a, n, i) => n ? i : a, -1);
/** Gold worth n clears of the best ground. */
const huntsGold = n => Math.round(groundGold(Math.max(0, bestGround())) * n / 10) * 10;

// ---- 방치 보상 -------------------------------------------------------------------------
/** What has gathered: { ms, frac, gold, xp }. A clock turned back gives nothing. */
function idleNow(now = Date.now()) {
  const g = bestGround(), cap = tune.idCap * HOUR, ms = g < 0 ? 0 : Math.min(cap, Math.max(0, now - save.idleAt)), n = ms / HOUR * tune.idHunts;
  return { ms, frac: ms / cap, gold: g < 0 ? 0 : Math.floor(groundGold(g) * n), xp: g < 0 ? 0 : Math.floor(groundXp(g) * n) };
}
function claimIdle(now = Date.now()) {
  const r = idleNow(now); if (!r.gold) return null;
  save.idleAt = now; save.gold += r.gold; r.up = HEROES.reduce((a, h) => a + gainXp(h.id, r.xp), 0); writeSave(); return r;
}

// ---- 출석: a missed day never sets it back ------------------------------------------------
const attReady = (now = Date.now()) => save.att.day !== dayOf(now);
/** How many of the seven are ticked now; all seven stay ticked until the next day. */
const attTicked = now => attReady(now) ? save.att.n % 7 : (save.att.n - 1) % 7 + 1;
const attGold = i => i < 6 ? huntsGold(tune.atHunts + i) : 0;
function claimAtt(now = Date.now()) {
  if (!attReady(now)) return null;
  const i = save.att.n % 7, r = { gold: attGold(i), card: i === 6 ? giveCard(tune.atCard) : null };
  save.gold += r.gold; save.att = { n: save.att.n + 1, day: dayOf(now) }; writeSave(); return r;
}
/** A card of a set grade: the wished cat as often as in the draw. */
function giveCard(g) {
  const wished = luck() < tune.wishShare, any = CATS[Math.floor(luck() * CATS.length)].id, id = save.wish && wished ? save.wish : any, isNew = !gradeOf(id);
  save.cats[id].n[g - 1]++; return { id, g, isNew };
}

// ---- 오늘의 임무 -----------------------------------------------------------------------
/** Today's counts; a new day starts empty. */
function today(now = Date.now()) {
  if (save.daily.day !== dayOf(now)) save.daily = { day: dayOf(now), n: {}, got: [] };
  return save.daily;
}
const goalOf = id => tune['ms_' + id];
/** Counts something done towards today's mission. The caller writes the save. */
function tally(id, n = 1) { const d = today(); d.n[id] = Math.min(goalOf(id), (d.n[id] || 0) + n); }
const doneOf = id => (today().n[id] || 0) >= goalOf(id);
const gotOf = id => today().got.includes(id);
const allReady = () => MISSIONS.every(m => gotOf(m.id)) && !gotOf('all');
function claimMission(id) {
  if (gotOf(id) || (id === 'all' ? !allReady() : !doneOf(id))) return null;
  const r = id === 'all' ? { gold: 0, card: giveCard(tune.msCard) } : { gold: huntsGold(tune.msHunts), card: null };
  save.gold += r.gold; today().got.push(id); writeSave(); return r;
}
/** Something waits in the 보상 tab. */
const giftReady = () => attReady() || allReady() || MISSIONS.some(m => doneOf(m.id) && !gotOf(m.id)) || idleNow().ms >= HOUR;

// ---- 미스틱 각성 -----------------------------------------------------------------------
const awOf = id => gradeOf(id) === TOP ? save.cats[catId(id)].aw : 0;
const awCost = id => tune.awGold * (save.cats[catId(id)].aw + 1);
/** Whose spare mystic card is used: its own first, else the cat with the most. The last one is never used. */
function awFood(id) {
  const spare = c => save.cats[c].n[TOP - 1] - 1;
  if (spare(id) > 0) return id;
  return CATS.map(c => c.id).filter(c => spare(c) > 0).sort((a, b) => spare(b) - spare(a))[0] || null;
}
const canAwaken = id => gradeOf(id) === TOP && awOf(id) < tune.awMax && !!awFood(id) && save.gold >= awCost(id);
/** One step up for a mystic cat; it never fails. Returns the new step or null. */
function awaken(id) {
  if (!canAwaken(id)) return null;
  save.gold -= awCost(id); save.cats[awFood(id)].n[TOP - 1]--; save.cats[id].aw++; writeSave(); return save.cats[id].aw;
}
