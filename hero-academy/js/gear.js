// PROTOTYPE - NOT FOR PRODUCTION
// 장비: dropped by the bosses of the grounds and the tower's guardians, worn by a class (so changing
// the cat keeps it), made stronger with gold and 강화석 by chance, as in 별빛 대장간. Rules only, no drawing; tools/sim.js plays them too.
'use strict';
// kinds 0-4 weapons and 5-9 armour in the order of HEROES, 10-14 charms anyone can wear
const GEAR = ['기사 검', '궁수 활', '마법 지팡이', '축복 지팡이', '쌍단검', '기사 갑옷', '궁수 조끼', '마법사 로브', '사제 예복', '암살자 옷',
  '발바닥 반지', '수호 목걸이', '방울 목줄', '리본', '물고기 부적'];
// tier 2 (골드·다이아) and tier 3 (레전드·미스틱) have pictures and names of their own; a kind left out keeps tier 1's
const GEAR_UP = {
  2: { 0: '황금 검', 1: '황금 활', 2: '수정 지팡이', 3: '축복의 책', 4: '보석 단검', 5: '황금 갑옷', 6: '황금 장화', 7: '붉은 망토', 8: '황금 방패', 9: '황금 장갑', 10: '보석 반지', 11: '보석 목걸이', 12: '황금 목줄', 13: '보석 리본', 14: '황금 물고기' },
  3: { 0: '천사 검', 1: '날개 활', 2: '루비 지팡이', 3: '왕관 홀', 4: '날개 도끼', 5: '천사 갑옷', 6: '날개 장화', 7: '천사 망토', 8: '천사 방패', 9: '날개 장갑', 10: '날개 반지', 11: '날개 목걸이', 12: '날개 목줄', 13: '천사 리본', 14: '날개 물고기' },
};
const tierOf = it => { const t = Math.ceil(it.g / 2); return t > 1 && GEAR_UP[t][it.k] ? t : 1; };
const gearName = it => tierOf(it) > 1 ? GEAR_UP[tierOf(it)][it.k] : GEAR[it.k];
/** Who an item is for. */
const gearFor = it => slotOf(it) === 2 ? '공용' : HEROES[it.k % 5].cls;
const SLOTS = ['무기', '방어구', '장신구'];
const CHARMS = { 10: ['atk', '공격력'], 11: ['hp', '체력'], 12: ['skill', '스킬 속도'], 13: ['guard', '받는 피해'], 14: ['gold', '사냥 골드'] };
const slotOf = it => Math.floor(it.k / 5);
/** What an item gives: { stat, label, v } with v as a share (0.2 = 20%). */
function gearStat(it) {
  const base = tune['gear_' + it.g] * (1 + tune.gearLevel * it.l), s = slotOf(it), [stat, label] = s === 0 ? ['atk', '공격력'] : s === 1 ? ['hp', '체력'] : CHARMS[it.k];
  return { stat, label, v: base * (s < 2 ? 1 : tune['charm_' + stat]) };
}
const gearText = it => { const s = gearStat(it); return `${s.label} ${s.stat === 'guard' ? '−' : '+'}${(s.v * 100).toFixed(s.v < 0.1 ? 1 : 0)}%`; };
/** An item can be worn by class c (0-4). */
const fits = (it, c) => slotOf(it) === 2 || it.k % 5 === c;
const wornBy = (c, slot) => save.gear.find(it => it.on === c + 1 && slotOf(it) === slot) || null;
/** Everything class c wears, added up. */
function gearOf(cls) {
  const c = HEROES.findIndex(h => h.id === cls), r = { atk: 1, hp: 1, skill: 0, guard: 0, gold: 0 };
  for (const it of save.gear) if (it.on === c + 1) { const s = gearStat(it); r[s.stat] += s.v; }
  return r;
}
const powerOf = r => Math.sqrt(r.atk * r.hp / (1 - r.guard)) * (1 + r.skill * 0.25);
const gearPower = cls => powerOf(gearOf(cls));
const goldBonus = () => 1 + HEROES.reduce((a, h) => a + gearOf(h.id).gold, 0);
/** How good an item is on its own: only compared within a slot. The gold charm counts least. */
function worth(it) { const s = gearStat(it), r = { atk: 1, hp: 1, skill: 0, guard: 0, gold: 0 }; r[s.stat] += s.v; return powerOf(r) + s.v * 0.001; }

// ---- Drops -------------------------------------------------------------------------------
/** The three grades a ground's boss can drop, the common one first. */
const dropGrades = gi => { const b = 1 + Math.floor(gi / 3); return [b, b + 1, b + 2].map(g => Math.min(TOP, g)); };
const towerDrop = n => bigFloor(n) ? Math.min(TOP, 2 + Math.floor((n / 10 - 1) / 2)) : 0;
/** Puts a new item in the bag; a full bag turns the weakest loose one (never a strengthened one first) into gold first. */
function giveGear(g) {
  const it = { k: Math.floor(luck() * 15), g, l: 0, on: 0, f: 0, p: 0 }; let sold = 0;
  if (save.gear.length >= tune.gearBag) { const weak = save.gear.filter(o => !o.on).sort((a, b) => (a.l > 0) - (b.l > 0) || a.g - b.g || a.l - b.l)[0]; if (weak) sold = breakGear([weak], true); }
  save.gear.push(it); return { it, sold };
}
function rollDrop(gi) {
  if (luck() >= tune.gearDrop) return null;
  const r = luck(), G = dropGrades(gi); return giveGear(G[r < tune.gearRare2 ? 2 : r < tune.gearRare2 + tune.gearRare1 ? 1 : 0]);
}

const gearPrice = n => n > 1 ? tune.gearDraw11 : tune.gearDraw;
/** Pays for and draws 1 or 11 items: a list of { it, sold }, or null when the gold is short. */
function buyGear(n) {
  if (save.gold < gearPrice(n)) return null;
  save.gold -= gearPrice(n); const got = Array.from({ length: n }, () => giveGear(drawGrade())); tally('draw', n); writeSave(); return got;
}

// ---- Wearing, strengthening, breaking up ----------------------------------------------------
function wear(it, c) { if (!fits(it, c)) return false; const old = wornBy(c, slotOf(it)); if (old) old.on = 0; it.on = c + 1; writeSave(); return true; }
function takeOff(it) { it.on = 0; writeSave(); }
const upCost = it => tune.gearCost * it.g * (it.l + 1), upStone = it => tune['upStone_' + (it.l + 1)];
/** The chances of the next step, adding up to 1: { ok, keep, down, lost, pity }. use: { luck, ward } = the helpers put in. */
function upChance(it, use = {}) {
  const n = it.l + 1, pity = Math.min(tune.upPityMax, it.f * tune.upPity), ok = Math.min(1, tune['upOk_' + n] + pity + (use.luck ? tune.upLuck : 0)), no = 1 - ok;
  const risk = no * tune['upBreak_' + n], lost = use.ward ? 0 : risk, down = no * tune['upDown_' + n] + risk - lost;
  return { ok, keep: Math.max(0, no - down - lost), down, lost, risk, pity };
}
const canUp = (it, use = {}) => it.l < tune.gearMax && save.gold >= upCost(it) && save.mats.stone >= upStone(it) && (!use.luck || save.mats.luck > 0) && (!use.ward || save.mats.ward > 0);
/** One try: 'ok', 'keep', 'down' or 'lost' (the item is gone), or null when it cannot be paid.
 *  The charm is used up by every try, the scroll only when it saves the item. */
function strengthen(it, use = {}) {
  if (!canUp(it, use)) return null;
  const c = upChance(it, use), cost = upCost(it), r = luck(); save.gold -= cost; save.mats.stone -= upStone(it); if (use.luck) save.mats.luck--;
  let out = r < c.ok ? 'ok' : r < c.ok + c.risk ? (use.ward ? 'down' : 'lost') : r < c.ok + c.down + c.lost ? 'down' : 'keep';
  if (use.ward && r >= c.ok && r < c.ok + c.risk) save.mats.ward--;
  if (out === 'ok') { it.l++; it.f = 0; it.p += cost; } else if (out === 'lost') save.gear = save.gear.filter(o => o !== it); else { it.f++; if (out === 'down') it.l--; }
  writeSave(); return out;
}
/** What a won hunt leaves besides gold: { stone, luck, ward }. */
function rollMats(gi) { return giveMats({ stone: tune.matStone + Math.floor(gi / 3) + (luck() < tune.matStone2 ? 1 : 0), luck: luck() < tune.matLuck ? 1 : 0, ward: luck() < tune.matWard ? 1 : 0 }); }
function giveMats(m) { for (const k in MATS) save.mats[k] += m[k] || 0; return m; }
/** Gold for breaking an item up: by grade, and the gold of the tries that worked comes back. */
const breakGold = it => tune.gearSell * it.g * it.g + it.p, breakStone = it => it.g;
function breakGear(list, quiet) {
  const l = list.filter(it => !it.on), gold = l.reduce((a, it) => a + breakGold(it), 0);
  save.gear = save.gear.filter(it => !l.includes(it)); save.gold += gold; save.mats.stone += l.reduce((a, it) => a + breakStone(it), 0); if (!quiet) writeSave(); return gold;
}
/** Loose items no stronger than what is already worn where they could go. */
function weakGear() {
  return save.gear.filter(it => {
    if (it.on) return false; const s = slotOf(it), list = s < 2 ? [wornBy(it.k % 5, s)] : HEROES.map((_, c) => wornBy(c, 2));
    return list.every(o => o && worth(o) >= worth(it));
  });
}
/** The strongest items for every class. With `look`, only tells whether anything would change. */
function bestGear(look) {
  const plan = [];
  for (const s of [0, 1]) for (let c = 0; c < 5; c++) { const b = save.gear.filter(it => slotOf(it) === s && fits(it, c)).sort((x, y) => worth(y) - worth(x) || y.on - x.on)[0]; if (b) plan.push([b, c]); }
  const top = save.gear.filter(it => slotOf(it) === 2).sort((x, y) => worth(y) - worth(x) || y.on - x.on).slice(0, 5), free = [0, 1, 2, 3, 4].filter(c => !top.some(it => it.on === c + 1));
  for (const it of top) plan.push([it, it.on ? it.on - 1 : free.shift()]);
  const change = plan.some(([it, c]) => it.on !== c + 1); if (look || !change) return change;
  for (const it of save.gear) it.on = 0; for (const [it, c] of plan) it.on = c + 1; writeSave(); return true;
}
/** Stored items made safe: unknown ones go, and only one item stays worn in each place. */
function readGear(l) {
  if (!Array.isArray(l)) return []; const used = new Set(), n = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  return l.filter(it => it && n(it.k, 0, 14) && n(it.g, 1, TOP)).slice(0, 200).map(it => {
    const lv = n(it.l, 0, 99) ? Math.min(it.l, tune.gearMax) : 0, o = { k: it.k, g: it.g, l: lv, on: n(it.on, 1, 5) ? it.on : 0, f: n(it.f, 0, 1e6) ? it.f : 0, p: n(it.p, 0, 1e9) ? it.p : tune.gearOldCost * it.g * lv * (lv + 1) / 2 }, key = o.on + '-' + slotOf(o);
    if (o.on && (!fits(o, o.on - 1) || used.has(key))) o.on = 0; else if (o.on) used.add(key); return o;
  });
}
