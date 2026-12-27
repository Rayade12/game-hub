// PROTOTYPE - NOT FOR PRODUCTION
// Question: 당겨 쏘는 손맛과 미끄러지며 피하는 조종이 다시 하고 싶게 만드는가?
// Date: 2026-12-19
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- 보기 ----
  viewScale: { value: 3, min: 1, max: 6, step: 0.25 },     // drawn metres per game metre along the slope: how fast the snow rushes by
  slowViewBoost: { value: 2, min: 1, max: 4, step: 0.25 },  // at low speed the snow rushes by this many times faster still
  slowViewKmh: { value: 40, min: 0, max: 120, step: 5 },     // km/h at and below which the full slowViewBoost applies
  slowViewBlend: { value: 80, min: 1, max: 200, step: 1 },   // km/h above slowViewKmh over which it fades back to 1 (never so short that the scroll slows while speeding up)
  fovEase: { value: 3, min: 0.5, max: 20, step: 0.5 },       // how quickly the view widens and narrows with the boost (higher: snappier)
  padWide: { value: 1.33, min: 0.5, max: 3, step: 0.1 },       // how many times wider boost pads and ramps are drawn and hit
  padLong: { value: 0.67, min: 0.3, max: 2, step: 0.05 },   // how many times longer boost pads and ramps are drawn
  signOpacity: { value: 0.55, min: 0.1, max: 1, step: 0.05 }, // how solid the sign over boost pads and ramps is (obstacles show through)
  signHeight: { value: 3.2, min: 0.5, max: 5, step: 0.1 },   // m: the sign floating over boost pads and ramps
  leanPose: { value: 0.25, min: 0, max: 1, step: 0.05 },    // share of full steering speed at which the cat turns its head left or right
  sledWidth: { value: 1.7, min: 0.8, max: 3, step: 0.05 },   // m: the sled picture's width
  catSeat: { value: 0.75, min: 0, max: 2, step: 0.05 },      // m: where the cat's bottom sits, behind the sled's backrest
  backdropY: { value: 120, min: -100, max: 300, step: 5 },   // m: height of the far view's middle

  // ---- 발사 (새총) ----
  launchSpeed: { value: 30, min: 10, max: 80, step: 1 },     // m/s at a full pull, before upgrades
  chargeRate: { value: 0.9, min: 0.2, max: 3, step: 0.05 },  // pull per second while Space is held (keyboard)
  dragPull: { value: 360, min: 120, max: 700, step: 10 },    // screen px (logical) of downward drag for a full pull
  dragAim: { value: 260, min: 80, max: 600, step: 10 },      // screen px of sideways drag for the widest aim
  aimMax: { value: 0.32, min: 0, max: 0.8, step: 0.02 },     // widest aim, radians left or right
  aimKeyRate: { value: 0.8, min: 0.1, max: 3, step: 0.05 },  // aim change per second with the arrow keys
  minPull: { value: 0.12, min: 0, max: 0.5, step: 0.01 },    // a pull below this does not fire
  pullBack: { value: 3.2, min: 0, max: 6, step: 0.1 },       // m the sled moves back at a full pull (look)

  // ---- 미끄럼 ----
  friction: { value: 0.7, min: 0.1, max: 3, step: 0.05 },    // m/s² of snow friction
  drag: { value: 0.0012, min: 0, max: 0.01, step: 0.0001 },  // air drag: m/s² per (m/s)²
  slowSpeed: { value: 6, min: 0, max: 15, step: 0.5 },       // below this speed (m/s) the snow grabs harder
  slowFrictionMul: { value: 2.2, min: 1, max: 6, step: 0.1 },// friction multiplier below slowSpeed
  maxSpeed: { value: 60, min: 20, max: 120, step: 1 },       // m/s cap
  stopSpeed: { value: 0.25, min: 0.05, max: 2, step: 0.05 }, // m/s: slower than this on the ground is a stop
  settleTime: { value: 0.9, min: 0, max: 3, step: 0.1 },     // s at rest before the results show

  // ---- 조종 ----
  trackHalf: { value: 7, min: 3, max: 14, step: 0.5 },       // m from the middle to the snowbank
  steerSpeed: { value: 9, min: 2, max: 20, step: 0.5 },      // m/s sideways at full stick
  steerResp: { value: 7, min: 1, max: 20, step: 0.5 },       // how fast the sled answers the stick, per second
  joyRange: { value: 110, min: 30, max: 300, step: 5 },      // screen px of drag for a full stick
  edgeDrag: { value: 4, min: 0, max: 20, step: 0.5 },        // m/s² lost scraping the snowbank

  // ---- 코스 ----
  goal: { value: 5000, min: 500, max: 20000, step: 100 },    // m to the fish market
  chunkLen: { value: 24, min: 10, max: 60, step: 1 },        // m per course piece
  firstChunk: { value: 60, min: 10, max: 200, step: 5 },     // m before the first piece
  easyUntil: { value: 300, min: 0, max: 2000, step: 25 },    // m of gentle course
  hardAt: { value: 3200, min: 500, max: 10000, step: 100 },  // m where the course is at its thickest
  obsStart: { value: 0.18, min: 0, max: 1, step: 0.02 },     // chance a piece holds an obstacle, at the start
  obsEnd: { value: 0.85, min: 0, max: 1, step: 0.02 },       // ... at hardAt
  firstPad: { value: 60, min: 10, max: 400, step: 5 },       // m to the first boost pad
  padGap: { value: 110, min: 30, max: 400, step: 5 },        // m between boost pads and ramps, on average
  padJitter: { value: 0.25, min: 0, max: 0.6, step: 0.05 },  // how much each gap varies (share of padGap)
  rampShare: { value: 0.35, min: 0, max: 1, step: 0.05 },    // share of pads that are jump ramps
  rampFrom: { value: 150, min: 0, max: 1000, step: 10 },     // m before which every pad is a boost
  fishChance: { value: 0.45, min: 0, max: 1, step: 0.01 },   // chance a piece holds a row of fish
  goldFishChance: { value: 0.06, min: 0, max: 1, step: 0.01 },// chance a fish row ends in a gold fish (5 fish)

  // ---- 부딪힘 ----
  snowmanKeep: { value: 0.62, min: 0, max: 1, step: 0.02 },  // speed kept after hitting a snowman
  glanceSave: { value: 0.5, min: 0, max: 1, step: 0.05 },   // at the very edge of an obstacle, this share of the speed loss is spared (head-on: none)
  glanceBounce: { value: 6, min: 0, max: 20, step: 0.5 },   // m/s sideways push away from the obstacle, strongest when just grazing it
  glanceTime: { value: 0.3, min: 0, max: 1.5, step: 0.05 }, // s the push holds before steering takes over again
  crashKeep: { value: 0.3, min: 0, max: 1, step: 0.02 },     // speed kept after hitting a rock or tree
  iceSteer: { value: 0.3, min: 0, max: 1, step: 0.05 },      // stick strength on ice
  iceLong: { value: 12.5, min: 2, max: 60, step: 0.5 },      // m of slope one ice road covers (25 before 2026-12-20: halved)
  iceWide: { value: 0.9, min: 0.3, max: 3, step: 0.1 },      // how many times wider ice is drawn and felt (1.8 before 2026-12-20: halved)
  iceFriction: { value: 0.25, min: 0, max: 1, step: 0.05 },  // friction multiplier on ice
  boostAdd: { value: 6, min: 0, max: 30, step: 0.5 },        // m/s a boost pad adds, before upgrades
  rampLift: { value: 0.32, min: 0, max: 1, step: 0.01 },     // upward speed = this × speed
  rampMaxVy: { value: 13, min: 2, max: 30, step: 0.5 },      // m/s cap on the ramp's lift
  jumpSnowmanKmh: { value: 100, min: 0, max: 300, step: 5 }, // km/h at the ramp from which the jump clears snowmen (rocks: always)
  jumpTreeKmh: { value: 150, min: 0, max: 300, step: 5 },    // km/h at the ramp from which the jump clears trees too
  gravity: { value: 22, min: 5, max: 60, step: 1 },          // m/s² in the air

  // ---- 강화 (생선) ----
  upgradeMax: { value: 10, min: 1, max: 30, step: 1 },       // levels per upgrade
  upCostBase: { value: 10, min: 1, max: 200, step: 1 },      // fish for level 1
  upCostGrowth: { value: 1.35, min: 1, max: 3, step: 0.05 }, // each level costs this much more
  upPower: { value: 0.1, min: 0, max: 0.5, step: 0.01 },     // launch speed +this per 새총 level
  upSled: { value: 0.06, min: 0, max: 0.09, step: 0.005 },   // friction −this per 썰매 level
  upBoost: { value: 0.15, min: 0, max: 0.5, step: 0.01 },    // boost +this per 부스터 level

  // ---- 특수 썰매 (생선 시장 도착) ----
  specialTiers: { value: 5, min: 1, max: 10, step: 1 },     // tiers per special sled kind (새총·썰매날·부스터)
  specialStep: { value: 0.2, min: 0, max: 1, step: 0.05 },  // per tier of the riding special sled, its main power: launch ×(1+this·t), friction ÷(1+this·t), boost ×(1+this·t)
  specialSubShare: { value: 0.5, min: 0, max: 1, step: 0.05 }, // the other two powers rise this share of the main one (0.5: half)

  bandWide: { value: 0.5, min: 0.1, max: 1.5, step: 0.05 },  // m: width of an elastic band's picture

  // ---- 난이도 (1 기본 ~ 5 전설; the numbers "per step" count from 기본, which stays as it was) ----
  diffFish2: { value: 1.4, min: 1, max: 10, step: 0.1 },     // fish counted per fish, difficulty 2
  diffFish3: { value: 2.2, min: 1, max: 10, step: 0.1 },     // ... 3
  diffFish4: { value: 3, min: 1, max: 10, step: 0.1 },       // ... 4
  diffFish5: { value: 4, min: 1, max: 10, step: 0.1 },       // ... 5
  diffFriction: { value: 0.3, min: 0, max: 2, step: 0.05 },  // slowing (snow and air) + this share per step
  diffObs: { value: 0.04, min: 0, max: 0.3, step: 0.01 },    // chance of an obstacle + this per step
  diffCrash: { value: 0.05, min: 0, max: 0.3, step: 0.01 },  // speed lost in a crash + this share per step
  diffFishFrom: { value: 40, min: 0, max: 300, step: 10 },   // m without fish at the start, per step
  diffFree: { value: 1, min: 0, max: 5, step: 1 },           // extra free part draws for an arrival, per step

  // ---- 썰매 파츠 (생선 시장 도착 후) ----
  partCost: { value: 50, min: 1, max: 5000, step: 10 },      // fish per part draw
  partFree: { value: 2, min: 0, max: 10, step: 1 },          // free draws for every arrival at the fish market
  partLv2: { value: 0.2, min: 0, max: 1, step: 0.05 },       // chance a drawn part is Lv2 (the rest is Lv1)
  partBlade: { value: 0.06, min: 0, max: 0.19, step: 0.01 }, // 썰매날: slowing (snow and air) − this per level
  partBody: { value: 0.1, min: 0, max: 0.2, step: 0.01 },    // 몸체: speed lost in a crash − this share per level
  partRamp: { value: 1.5, min: 0, max: 6, step: 0.25 },      // 점프대: m/s a ramp adds per level
  partPad: { value: 1, min: 0, max: 5, step: 0.25 },         // 가속발판: m/s a boost pad adds on top per level
  partMagnet: { value: 0.6, min: 0, max: 2, step: 0.1 },     // 생선 자석: m farther a fish is picked up per level

  // ---- 고양이·스킬 (생선) ----
  catDupWeight: { value: 0.667, min: 0, max: 1, step: 0.01 }, // an owned cat's chance in the cat draw, against a new cat's
  catLvMax: { value: 5, min: 1, max: 20, step: 1 },          // highest ★ a cat reaches; a cat at it leaves the draw
  catLvBonus: { value: 0.1, min: 0, max: 1, step: 0.01 },    // skill strength + this per ★ above the first
  catDrawCost: { value: 1000, min: 1, max: 10000, step: 50 },// fish per cat draw: a new cat, or ★+1 for one already owned
  skillCost: { value: 100, min: 1, max: 1000, step: 5 },     // fish per skill draw
  skillLv2: { value: 0.25, min: 0, max: 1, step: 0.01 },     // chance a draw is Lv2
  skillLv3: { value: 0.05, min: 0, max: 1, step: 0.01 },     // chance a draw is Lv3 (the rest is Lv1)
  fishMul1: { value: 1.3, min: 1, max: 5, step: 0.1 },       // fish counted per fish, 생선 skill Lv1
  fishMul2: { value: 1.6, min: 1, max: 5, step: 0.1 },       // ... Lv2
  fishMul3: { value: 2, min: 1, max: 5, step: 0.1 },         // ... Lv3
};
