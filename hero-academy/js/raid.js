// PROTOTYPE - NOT FOR PRODUCTION
// 협동 보스: up to four teams against one guardian. Everyone fights with their own five cats on their own
// screen; the damage of all is added up (js/net.js), and seats without a player are filled by the computer.
// The boss is as strong as the teams that came, so a new player and an old one can fight side by side.
'use strict';
const ALLY_SLOTS = [[610, 372], [715, 352], [815, 378]];
/** Health a boss gets for a team of power p, and what the boss does to that team is measured by the same p. */
const raidHp = p => tune.htHp * p / 500 * tune.rdHp;
const raidZone = (now = Date.now()) => dayOf(now) % 10;
const raidLeft = (now = Date.now()) => save.raid.day === dayOf(now) ? Math.max(0, tune.rdDaily - save.raid.n) : tune.rdDaily;
/** What a won fight pays, as long as today's count lasts. */
const raidPrize = () => ({ gold: huntsGold(tune.rdGold), xp: Math.round(groundXp(Math.max(0, bestGround())) * tune.rdGold), stone: tune.rdStone, luck: tune.rdLuck, ward: tune.rdWard, grade: dropGrades(Math.max(0, bestGround()))[1] });
function payRaid(f, now = Date.now()) {
  applyIncoming();
  const r = { win: f.over === 'win', late: f.late, raid: true, gold: 0, xp: 0, ups: [], mats: null, drop: null, left: raidLeft(now) };
  if (r.win && r.left > 0) {
    const p = raidPrize(); save.raid = { day: dayOf(now), n: tune.rdDaily - r.left + 1 }; r.left--;
    r.gold = p.gold; r.xp = p.xp; save.gold += p.gold; HEROES.forEach(h => gainXp(h.id, p.xp)); r.mats = giveMats({ stone: p.stone, luck: p.luck, ward: p.ward }); r.drop = giveGear(p.grade); writeSave();
  }
  return r;
}
/** The seats of a fight: the people who came, then the computer's teams, about as strong as they are. */
function raidInfo(seats, me, rand = rng) {
  const mean = seats.reduce((a, s) => a + s.c.p, 0) / seats.length, used = seats.map(s => s.c.id), l = seats.map(s => ({ s: s.s, c: s.c }));
  while (l.length < tune.rdSeats) {
    const free = CATS.filter(c => !used.includes(c.id)), id = free[Math.floor(rand() * free.length)].id; used.push(id);
    l.push({ s: 'ai' + l.length, ai: 1, c: { id, p: Math.round(mean * (0.85 + rand() * 0.2)), g: Math.max(1, Math.min(TOP, seats[0].c.g - (rand() < 0.4 ? 1 : 0))) } });
  }
  return { host: me, gi: raidZone(), seats: l };
}
/** What came over the net, made safe. */
function readInfo(info) {
  const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a;
  return { gi: Math.floor(num(info.gi, 0, 9)), seats: (info.seats || []).slice(0, 8).map(q => ({ s: String(q.s), ai: !!q.ai, c: { id: CAT[q.c && q.c.id] ? q.c.id : 'orange', p: num(q.c && q.c.p, 1, 1e9), g: Math.floor(num(q.c && q.c.g, 1, TOP)) } })) };
}
const RAID = {
  on: false, view: null, go: null, allies: [], me: null, sent: 0, net: () => window.HeroNet,
  /** Sits down in the waiting room. */
  join() {
    const id = HEROES.map(h => save.team[h.id]).sort((a, b) => huntPower(b) - huntPower(a))[0], c = { p: teamPower(), id, g: Math.max(1, gradeOf(id)) };
    this.on = true; this.go = null; this.view = { seats: [{ s: 'me', c }], me: 'me', startAt: 0, online: false, why: '' };
    this.net().join(c, { seats: tune.rdSeats, wait: tune.rdWait * 1000, pickCat: want => want, makeInfo: (s, me) => raidInfo(s, me), lobby: v => { this.view = v; }, info: (info, me) => { this.go = { info: readInfo(info), me }; }, host() {}, pos: v => this.heard(v) });
  },
  leave() { if (!this.on) return; this.on = false; this.go = null; this.net().leave(); },
  /** The fight begins: HUNT.start with the boss of these seats. */
  begin() {
    const { info, me } = this.go; this.go = null; this.me = me; this.sent = 0; this.end = false;
    this.allies = info.seats.filter(q => q.s !== me).map((q, i) => ({ ...q, slot: ALLY_SLOTS[i] || ALLY_SLOTS[0], d: 0, lunge: 0, cd: 0.8 + i * 0.3, n: 0 }));
    const mine = info.seats.find(q => q.s === me) || { c: { p: teamPower() } };
    HUNT.start(info.gi, 0, { power: mine.c.p, hp: info.seats.reduce((a, q) => a + raidHp(q.c.p), 0) });
  },
  /** An ally's blow on the boss. */
  strike(a, n) { a.d += n; a.lunge = 1; HUNT.f.assist(n, a); },
  update(dt) {
    const f = HUNT.f, boss = f.mobs[0]; for (const a of this.allies) a.lunge = Math.max(0, a.lunge - dt * 4);
    if (!boss || f.over) { if (f.over && !this.end) { this.end = true; this.tell(f); } return; }
    for (const a of this.allies) if (a.ai && (a.cd -= dt) <= 0 && boss.hp > 0) { const big = ++a.n % 7 === 0; a.cd = 1.1; this.strike(a, raidHp(a.c.p) / tune.rdTime * 1.1 * (big ? 2.8 : 0.7) * (0.85 + rng() * 0.3)); }
    if (f.t - this.sent > 0.7) { this.sent = f.t; this.tell(f); }
  },
  tell(f) { this.net().send('pos', { d: Math.round(f.dealt), w: f.over === 'win' ? 1 : 0 }); },
  /** The others' damage so far; who saw the boss fall ends it for all. */
  heard(v) {
    const f = HUNT.f; if (state.mode !== 'hunt' || !HUNT.raid || !f || f.over) return;
    for (const a of this.allies) { const q = v && v[a.s]; if (a.ai || !q || !Number.isFinite(q.d)) continue; if (q.d > a.d) this.strike(a, q.d - a.d); if (q.w === 1 && f.mobs[0] && f.mobs[0].hp > 0) f.assist(f.mobs[0].hp, a); }
  },
};
