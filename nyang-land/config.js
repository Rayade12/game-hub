// PROTOTYPE - NOT FOR PRODUCTION
// Question: 꼬리로 마당을 둘러싸 넓히는 욕심과 꼬리를 밟힐 위험 사이의 줄타기가 다시 하고 싶게 만드는가?
// Date: 2026-12-25
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). Lengths are in cells, speeds in cells per second.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // The player
  speed: { value: 7.5, min: 3, max: 14, step: 0.25 },
  turn: { value: 10, min: 2, max: 20, step: 0.5 },          // radians per second
  lives: { value: 3, min: 1, max: 9, step: 1 },
  respawn: { value: 1.4, min: 0.3, max: 5, step: 0.1 },     // seconds out after a stepped tail

  // The stage's ramp: stage n uses value + (n - 1) * step-per-stage, up to the cap
  goal: { value: 40, min: 10, max: 90, step: 1 },           // % of the yard
  goalUp: { value: 2, min: 0, max: 10, step: 0.5 },
  goalCap: { value: 60, min: 10, max: 90, step: 1 },
  yard: { value: 40, min: 24, max: 72, step: 1 },           // the yard's side
  yardUp: { value: 2, min: 0, max: 8, step: 1 },
  yardCap: { value: 60, min: 24, max: 72, step: 1 },
  rivals: { value: 2, min: 1, max: 6, step: 1 },
  rivalsUp: { value: 0.5, min: 0, max: 2, step: 0.25 },     // one more rival every other stage
  rivalsCap: { value: 6, min: 1, max: 6, step: 1 },
  rivalSpeed: { value: 0.74, min: 0.3, max: 1.3, step: 0.01 }, // times the player's speed
  rivalSpeedUp: { value: 0.03, min: 0, max: 0.2, step: 0.01 },
  rivalSpeedCap: { value: 1, min: 0.3, max: 1.3, step: 0.01 },
  smartStages: { value: 9, min: 1, max: 30, step: 1 },      // stages until rivals react at their quickest
  reactSlow: { value: 1.1, min: 0.1, max: 3, step: 0.05 },  // seconds between looks at stage 1
  reactFast: { value: 0.25, min: 0.05, max: 2, step: 0.05 },
  rivalRespawn: { value: 4, min: 0.5, max: 15, step: 0.5 },

  // Personalities: how far a loop goes out, how wide, and how often a look turns into a hunt
  lazyReach: { value: 4, min: 2, max: 20, step: 0.5 },
  lazyRest: { value: 1.6, min: 0, max: 5, step: 0.1 },      // seconds idling at home between loops
  greedyReach: { value: 6, min: 2, max: 24, step: 0.5 },
  greedyRest: { value: 1.2, min: 0, max: 5, step: 0.1 },
  hunterReach: { value: 5, min: 2, max: 24, step: 0.5 },
  hunterRest: { value: 0.9, min: 0, max: 5, step: 0.1 },
  huntRange: { value: 10, min: 2, max: 30, step: 0.5 },
  huntChance: { value: 0.75, min: 0, max: 1, step: 0.05 },
  fear: { value: 5, min: 1, max: 20, step: 0.5 },           // a cat this near the tail sends the rival home

  // Things to go around
  items: { value: 4, min: 0, max: 12, step: 1 },
  itemEvery: { value: 6, min: 1, max: 30, step: 0.5 },      // seconds
  fishBoost: { value: 1.35, min: 1, max: 2.5, step: 0.05 },
  fishTime: { value: 6, min: 1, max: 20, step: 0.5 },
  boxTime: { value: 9, min: 1, max: 30, step: 0.5 },
  churuRings: { value: 2, min: 1, max: 5, step: 1 },

  // Skills: one kind a cat (index.html SKILL_OF), used when full, then filled again
  dashWait: { value: 16, min: 3, max: 60, step: 1 },        // seconds to fill
  dashTime: { value: 3, min: 0.5, max: 10, step: 0.5 },     // as fast as with a fish
  growWait: { value: 18, min: 3, max: 60, step: 1 },
  growRings: { value: 2, min: 1, max: 4, step: 1 },
  growRange: { value: 8, min: 2, max: 30, step: 0.5 },      // only the land this near the cat grows
  slowWait: { value: 18, min: 3, max: 60, step: 1 },
  slowTime: { value: 3, min: 0.5, max: 10, step: 0.5 },
  slowRange: { value: 9, min: 2, max: 30, step: 0.5 },
  slowTo: { value: 0.65, min: 0.2, max: 1, step: 0.05 },    // times the speed
  snackWait: { value: 18, min: 3, max: 60, step: 1 },
  stampWait: { value: 23, min: 3, max: 60, step: 1 },
  skillStage: { value: 3, min: 1, max: 50, step: 1 },       // alone, rivals use theirs from this stage on

  // Playing together
  mpSeats: { value: 10, min: 2, max: 10, step: 1 },         // people and AI cats in one match
  mpWait: { value: 5, min: 1, max: 30, step: 1 },           // seconds from the start button to the match
  mpStage: { value: 5, min: 1, max: 20, step: 1 },          // the AI cats are as fast and sharp as on this stage
  mpYard: { value: 92, min: 24, max: 120, step: 1 },        // twice as wide and as tall as the first one (46)
  mpGoal: { value: 60, min: 5, max: 95, step: 1 },          // % of the yard; or be the last cat left
  mpLives: { value: 3, min: 1, max: 9, step: 1 },           // stepped tails until a cat, player or AI, is out for good
  mpFastEvery: { value: 30, min: 5, max: 120, step: 5 },    // seconds between two rises of everyone's speed
  mpFastStep: { value: 0.1, min: 0, max: 0.5, step: 0.05 }, // one rise, times the first speed
  mpFastCap: { value: 1.6, min: 1, max: 2.5, step: 0.1 },
  mpReach: { value: 1.5, min: 0.5, max: 4, step: 0.1 },     // the AI cats' loops, times their size in the stages
  mpItems: { value: 10, min: 0, max: 24, step: 1 },
  mpItemEvery: { value: 2.5, min: 0.5, max: 30, step: 0.5 }, // seconds
  mpRespawn: { value: 2.5, min: 0.5, max: 15, step: 0.5 },
  mpSend: { value: 0.1, min: 0.05, max: 1, step: 0.05 },    // seconds between messages
  mpLandSend: { value: 0.4, min: 0.1, max: 2, step: 0.1 },  // seconds between two pictures of the land
  mpLost: { value: 4, min: 1, max: 20, step: 0.5 },         // seconds of silence before a player counts as gone
};
