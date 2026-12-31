// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2026-12-30
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- 조종 ----
  steerGrip: { value: 0.98, min: 0.4, max: 1.2, step: 0.02 },   // share of the front tyres' peak that full lock asks for
  steerInRate: { value: 3.4, min: 1, max: 12, step: 0.2 },      // per second: how fast the wheel turns in from the keyboard
  steerOutRate: { value: 4.5, min: 1, max: 16, step: 0.5 },       // per second: how fast it comes back
  wheelTurn: { value: 225, min: 90, max: 450, step: 5 },        // degrees the wheel on screen turns each way
  steerFollow: { value: 12, min: 3, max: 30, step: 1 },         // per second: how closely the car follows a finger on the wheel
  steerDrag: { value: 200, min: 50, max: 400, step: 5 },        // screen px of sideways drag for full lock, away from the wheel
  steerCurve: { value: 1.5, min: 1, max: 3, step: 0.05 },       // above 1: gentle near the middle, strong near full lock (touch)
  straighten: { value: 1.6, min: 0, max: 5, step: 0.1 },        // per second: how fast the car lines up with the road again, wheel let go
  steady: { value: 9, min: 0, max: 25, step: 0.5 },             // per second: how firmly swinging is taken out of the car
  roadAssist: { value: 0.55, min: 0, max: 1, step: 0.05 },      // help that keeps the car along the road with the wheel let go
  counterSteer: { value: 0.75, min: 0, max: 1.2, step: 0.05 },  // how much the front wheels steer into a slide by themselves
  slideHold: { value: 4, min: 0, max: 12, step: 0.5 },          // how firmly a slide is kept from becoming a spin
  throttleRate: { value: 4, min: 1, max: 12, step: 0.5 },       // per second: pedal travel, accelerator
  brakeRate: { value: 7, min: 1, max: 15, step: 0.5 },          // per second: pedal travel, brake

  // ---- 차 ----
  mass: { value: 1380, min: 900, max: 2200, step: 10 },         // kg
  power: { value: 235, min: 120, max: 450, step: 5 },           // kW at the wheels
  drag: { value: 0.72, min: 0.3, max: 1.4, step: 0.02 },        // N per (m/s)²: sets the top speed with power
  gripFront: { value: 1.42, min: 0.6, max: 1.8, step: 0.02 },    // tyre friction, front
  gripRear: { value: 1.54, min: 0.6, max: 1.8, step: 0.02 },    // tyre friction, rear (above front: stable)
  downforce: { value: 0.9, min: 0, max: 3, step: 0.1 },         // N per (m/s)² of extra tyre load
  brakePower: { value: 1.0, min: 0.4, max: 1.5, step: 0.05 },   // full pedal, in g
  handbrakeGrip: { value: 0.5, min: 0.2, max: 1, step: 0.05 },  // rear sideways grip left under the handbrake

  // ---- 바람길 ----
  draftRange: { value: 34, min: 10, max: 80, step: 1 },         // m behind a car where its wake still pulls (a truck or bus: ×1.5)
  draftWidth: { value: 1.7, min: 0.8, max: 3, step: 0.1 },      // m off its centre line that still counts
  draftCharge: { value: 1.5, min: 0.2, max: 5, step: 0.1 },     // gauge per second right behind
  draftFade: { value: 0.32, min: 0.05, max: 2, step: 0.01 },    // gauge lost per second outside
  draftDrag: { value: 0.5, min: 0, max: 0.9, step: 0.05 },      // share of air drag gone at a full gauge
  draftPull: { value: 1.9, min: 0, max: 6, step: 0.1 },         // m/s² of extra pull at a full gauge
  missGap: { value: 1.0, min: 0.2, max: 2, step: 0.05 },        // m of side gap that counts as a close pass
  missSpeed: { value: 9, min: 2, max: 30, step: 1 },            // m/s faster than the car passed
  missCharge: { value: 0.3, min: 0, max: 1, step: 0.05 },       // gauge gained by a close pass

  // ---- 충돌 ----
  hitDamage: { value: 0.45, min: 0, max: 4, step: 0.05 },       // body % per m/s of closing speed, hitting a car
  hitFree: { value: 4, min: 0, max: 12, step: 0.5 },            // m/s of closing speed that costs nothing
  wallDamage: { value: 0.9, min: 0, max: 6, step: 0.1 },        // body % per m/s into the barrier
  wallFree: { value: 2, min: 0, max: 8, step: 0.5 },            // m/s into the barrier that costs nothing
  hitCap: { value: 12, min: 2, max: 100, step: 1 },             // body % that one accident can cost at most
  hitWindow: { value: 1.5, min: 0, max: 5, step: 0.1 },         // s: knocks this close together are one accident
  mendWait: { value: 3, min: 0, max: 15, step: 0.5 },           // s without a knock before the body mends
  mendRate: { value: 2.5, min: 0, max: 20, step: 0.5 },         // body % mended per second of clean driving
  wallScrape: { value: 3.5, min: 0, max: 12, step: 0.5 },       // m/s² lost while rubbing along the barrier

  // ---- 라이벌 ----
  rivalPace: { value: 1.04, min: 0.7, max: 1.3, step: 0.01 },    // all rivals' engine strength
  rivalSpread: { value: 0.2, min: 0, max: 0.6, step: 0.01 },    // how much weaker the slowest rival is than the fastest
  rivalGrip: { value: 1.0, min: 0.5, max: 1.4, step: 0.02 },   // cornering, in g
  rivalBrake: { value: 7, min: 3, max: 12, step: 0.5 },         // m/s² they plan their braking with
  rubber: { value: 0.16, min: 0, max: 0.4, step: 0.01 },        // engine strength added when behind you, taken off when ahead
  rubberRange: { value: 260, min: 50, max: 800, step: 10 },     // m of gap for the full amount

  // ---- 도로의 다른 차 ----
  trafficGapStart: { value: 95, min: 30, max: 250, step: 5 },   // m between traffic cars at the start
  trafficGapEnd: { value: 46, min: 20, max: 200, step: 2 },     // m between them deeper into the course
  trafficSpeed: { value: 24, min: 10, max: 45, step: 1 },       // m/s, on average
  trafficTurn: { value: 0.055, min: 0, max: 0.4, step: 0.005 }, // chance per second that a car changes lane
  blinkTime: { value: 1.3, min: 0.3, max: 4, step: 0.1 },       // s of indicator before it moves

  // ---- 업그레이드 ---- (garage.js)
  partPrice: { value: 100, min: 10, max: 1000, step: 10 },      // coins for the first level of a part
  partGrow: { value: 1.42, min: 1, max: 2, step: 0.02 },        // each next level costs this many times more
  upEngine: { value: 0.36, min: 0, max: 1, step: 0.02 },        // share gained at level 10: engine power
  upTyre: { value: 0.16, min: 0, max: 0.6, step: 0.01 },        // tyre friction
  upSpring: { value: 0.5, min: 0, max: 0.9, step: 0.05 },       // steadiness up, lean down
  upWheel: { value: 0.6, min: 0, max: 2, step: 0.05 },          // how fast the wheels follow the steering wheel
  upBrake: { value: 0.3, min: 0, max: 0.6, step: 0.02 },        // braking force
  upBody: { value: 0.5, min: 0, max: 0.9, step: 0.05 },         // damage down, mending up

  // ---- 코인 ----
  payPlace: { value: 300, min: 0, max: 2000, step: 10 },        // coins for 1st place
  payFall: { value: 0.75, min: 0.2, max: 1, step: 0.05 },       // each place below earns this share of the one above
  payKm: { value: 12, min: 0, max: 100, step: 1 },              // per km driven, wrecked or not
  payMiss: { value: 4, min: 0, max: 50, step: 1 },              // per close pass
  missMax: { value: 20, min: 0, max: 100, step: 5 },            // close passes paid in one race
  payClean: { value: 80, min: 0, max: 500, step: 10 },          // finished without an accident
  payDay: { value: 200, min: 0, max: 2000, step: 10 },          // first finish of the day
  payGoal: { value: 120, min: 0, max: 1000, step: 10 },         // each goal of the day
  payGoals: { value: 200, min: 0, max: 2000, step: 10 },        // all three goals

  // ---- 등급 ----
  gradePace: { value: 0.13, min: 0, max: 0.3, step: 0.01 },     // rivals' engine strength added per grade
  gradeGrip: { value: 0.06, min: 0, max: 0.2, step: 0.01 },     // rivals' cornering added per grade, share
  gradePay: { value: 0.5, min: 0, max: 2, step: 0.05 },         // coins added per grade, share

  // ---- 경주 ----
  goalPlace: { value: 3, min: 1, max: 6, step: 1 },             // finish at this place or better
  countdown: { value: 3, min: 1, max: 6, step: 0.5 },           // s of red lights

  // ---- 빛과 날씨 ----
  nightFrom: { value: 250, min: 0, max: 6000, step: 50 },       // m along the course where the evening glow begins to go (scene.js)
  nightTo: { value: 2300, min: 100, max: 6600, step: 50 },      // m where it is full night
  wet: { value: 1, min: 0, max: 1, step: 0.05 },                // how wet the road is: its mirror
  roadSnow: { value: 0.8, min: 0, max: 1, step: 0.02 },         // how much of the road is covered in snow: looks only
  snow: { value: 1, min: 0, max: 1, step: 0.05 },               // falling snow
  spray: { value: 0.8, min: 0, max: 1, step: 0.05 },            // snow water behind the wheels
  headlight: { value: 380, min: 0, max: 3000, step: 50 },       // brightness of the player's headlights
  streetLight: { value: 260, min: 0, max: 1500, step: 20 },     // light of the nearest street lamp on cars and snow
  bloom: { value: 0.65, min: 0, max: 2, step: 0.05 },            // glow round bright lights
  motionBlur: { value: 0.12, min: 0, max: 0.5, step: 0.01 },    // streaming at the edges at speed
  exposure: { value: 1.1, min: 0.5, max: 2, step: 0.05 },       // overall brightness
  grade: { value: 1, min: 0, max: 1, step: 0.05 },              // colour grade: cool shadows, warm lights

  // ---- 화면 ----
  fovTall: { value: 62, min: 40, max: 90, step: 1 },            // degrees, phone held upright
  fovWide: { value: 46, min: 30, max: 80, step: 1 },            // degrees, wide window
  fovSpeed: { value: 15, min: 0, max: 40, step: 1 },            // degrees added at top speed
  camDist: { value: 6.3, min: 3, max: 12, step: 0.1 },          // m behind the car
  camHeight: { value: 2.35, min: 1, max: 6, step: 0.05 },       // m above the road
  camShake: { value: 1, min: 0, max: 3, step: 0.1 },            // road shake and hits
  bodyRoll: { value: 1, min: 0, max: 3, step: 0.1 },            // how far the body leans, dives and squats
};
