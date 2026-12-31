// PROTOTYPE - NOT FOR PRODUCTION
// Question: 다리 하나를 3분 동안 뚫으며 무기마다 다른 손맛으로 인형을 터뜨리고 세트 조각을 노리는 루프가 한 판 더를 부르는가?
// Date: 2026-12-13
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- 고양이 ----
  playerHp: { value: 100, min: 20, max: 400, step: 5 },          // 기본 최대 체력
  playerSpeed: { value: 225, min: 100, max: 500, step: 5 },      // px/s (250 → 225: 10% 느리게)
  // 출격 중 보이는 방향: 조준의 아래쪽 성분(−1 위 ~ 1 아래)이 backViewAim보다 크면 앞, quarterAim까지 옆, backAim까지 뒷사선, 그 아래는 뒤
  backViewAim: { value: 0.35, min: -1, max: 1.01, step: 0.05 },
  quarterAim: { value: -0.4, min: -1.01, max: 1, step: 0.05 },
  backAim: { value: -0.88, min: -1.01, max: 1, step: 0.02 },
  turnKeep: { value: 0.06, min: 0, max: 0.3, step: 0.01 },       // 방향 경계에서 깜빡이지 않게 버티는 폭
  sideGunX: { value: 8, min: -80, max: 80, step: 1 },            // 옆모습일 때 총 위치 (장비 그림 칸 px)
  sideGunY: { value: 6, min: -80, max: 80, step: 1 },
  backGunX: { value: 34, min: -80, max: 80, step: 1 },          // 뒷모습일 때 총을 옆으로 (장비 그림 칸 px)
  backGunY: { value: -30, min: -80, max: 80, step: 1 },         // 뒷모습일 때 총을 위로 (−가 위)
  playerRadius: { value: 16, min: 8, max: 30, step: 1 },         // 피격 반경 px
  catSize: { value: 0.36, min: 0.2, max: 0.6, step: 0.01 },      // 장비 입은 고양이 그림 배율 (시트 px → 화면 px)
  gunTilt: { value: 0.5, min: 0, max: 1.2, step: 0.05 },         // 든 총이 겨누는 쪽으로 기우는 최대 각도 rad (아래로는 절반)
  hurtInvuln: { value: 0.6, min: 0, max: 2, step: 0.05 },        // 맞은 뒤 무적 s
  churuHeal: { value: 35, min: 5, max: 100, step: 5 },           // 츄르 회복량
  autoFire: { value: 1, min: 0, max: 1, step: 1 },               // 1: 사거리 안에 인형이 있으면 저절로 쏨
  autoFireRange: { value: 560, min: 150, max: 900, step: 10 },   // 자동 사격·자동 조준 거리 px

  // ---- 다리 ----
  bridgeLength: { value: 5200, min: 1500, max: 12000, step: 100 }, // 입구에서 보스 광장까지 px
  bridgeWidth: { value: 520, min: 300, max: 800, step: 10 },       // px
  arenaHeight: { value: 520, min: 300, max: 900, step: 10 },       // 다리 끝 보스 광장 높이 px
  chestCount: { value: 3, min: 0, max: 6, step: 1 },               // 다리 중간 상자 수
  firstChest: { value: 1200, min: 200, max: 3000, step: 50 },       // 첫 상자 위치 (입구에서 px)

  // ---- 무기: 기관총 (1) ----
  mgRate: { value: 11, min: 2, max: 25, step: 0.5 },     // 발/s
  mgDamage: { value: 6, min: 1, max: 40, step: 0.5 },
  mgSpeed: { value: 820, min: 300, max: 1600, step: 10 }, // 탄속 px/s (950 → 820: 꼬리가 더 오래 보이게)
  mgLife: { value: 0.8, min: 0.2, max: 2, step: 0.05 },   // 탄 수명 s · 사거리 ≈ 탄속 × 수명 ≈ 656px
  mgSpread: { value: 4, min: 0, max: 20, step: 0.5 },    // 도
  mgKnock: { value: 25, min: 0, max: 300, step: 5 },     // 넉백 px/s

  // ---- 무기: 물총 (2) ----
  waterRate: { value: 8, min: 2, max: 20, step: 0.5 },
  waterDamage: { value: 4, min: 1, max: 30, step: 0.5 },
  waterSpeed: { value: 780, min: 200, max: 1200, step: 10 }, // 620 → 780: 사거리가 자동 사격 거리(560)를 넘게
  waterDrag: { value: 0.15, min: 0, max: 2, step: 0.01 },    // 1초에 줄어드는 속도 비율 (이전 0.30의 절반)
  waterLife: { value: 0.9, min: 0.2, max: 2, step: 0.05 },   // 사거리 ≈ 탄속 ÷ 감속 × (1 − e^(−감속×수명)) ≈ 590~720px
  waterSpread: { value: 8, min: 0, max: 30, step: 0.5 },
  waterKnock: { value: 70, min: 0, max: 300, step: 5 },
  waterSlip: { value: 1.2, min: 0, max: 4, step: 0.1 },  // 맞은 인형이 미끄러지는 시간 s

  // ---- 무기: 샷건 (3) ----
  shotRate: { value: 1.5, min: 0.3, max: 6, step: 0.1 },
  shotPellets: { value: 7, min: 2, max: 16, step: 1 },
  shotDamage: { value: 7, min: 1, max: 40, step: 0.5 },
  shotSpeed: { value: 820, min: 300, max: 1600, step: 10 },
  shotLife: { value: 0.9, min: 0.2, max: 2, step: 0.05 },   // 탄 수명 s (그대로)
  shotSpread: { value: 30, min: 5, max: 90, step: 1 },
  shotKnock: { value: 260, min: 0, max: 800, step: 10 },
  shotRecoil: { value: 60, min: 0, max: 300, step: 5 },  // 고양이가 뒤로 밀리는 px/s

  // ---- 인형 ----
  rabbitHp: { value: 16, min: 1, max: 200, step: 1 },
  rabbitSpeed: { value: 95, min: 20, max: 300, step: 5 },
  rabbitDash: { value: 420, min: 100, max: 900, step: 10 },
  bearHp: { value: 75, min: 10, max: 500, step: 5 },
  bearSpeed: { value: 45, min: 10, max: 200, step: 5 },
  sheepHp: { value: 24, min: 5, max: 200, step: 1 },
  sheepRange: { value: 330, min: 100, max: 600, step: 10 }, // 실뭉치 양이 유지하는 거리
  yarnSpeed: { value: 260, min: 80, max: 600, step: 10 },
  sockHp: { value: 28, min: 5, max: 200, step: 1 },
  miniSockHp: { value: 9, min: 1, max: 100, step: 1 },
  frogHp: { value: 30, min: 1, max: 200, step: 1 },              // 개구리 인형: 웅크렸다가 고양이 쪽으로 펄쩍
  frogLeap: { value: 520, min: 100, max: 1000, step: 10 },       // 뛰는 속도 px/s
  frogShock: { value: 60, min: 0, max: 200, step: 5 },           // 내려앉을 때 충격 반경 px
  frogDamage: { value: 14, min: 0, max: 80, step: 1 },
  duckHp: { value: 12, min: 1, max: 200, step: 1 },              // 폭죽 오리 인형: 달려와서 펑
  duckSpeed: { value: 320, min: 20, max: 600, step: 5 },        // 목표 속도 (마찰 때문에 실제로는 약 0.4배 ≈ 130px/s)
  duckFuse: { value: 0.8, min: 0.2, max: 3, step: 0.05 },        // 터지기 전 깜빡이는 s (이 사이에 쓰러뜨리면 안 터짐)
  duckBlast: { value: 85, min: 20, max: 250, step: 5 },          // 폭발 반경 px
  duckBlastDamage: { value: 22, min: 0, max: 100, step: 1 },
  spiderHp: { value: 22, min: 1, max: 200, step: 1 },            // 거미 인형: 떨어져서 끈끈한 실을 쏨
  spiderRange: { value: 300, min: 100, max: 600, step: 10 },
  webSpeed: { value: 240, min: 80, max: 600, step: 10 },
  webDamage: { value: 4, min: 0, max: 60, step: 1 },
  webSlow: { value: 0.45, min: 0, max: 0.9, step: 0.05 },        // 실에 맞으면 줄어드는 이동 속도 비율
  webSlowTime: { value: 2, min: 0, max: 6, step: 0.1 },          // 느려지는 시간 s
  dollArtScale: { value: 1, min: 0.5, max: 2, step: 0.05 },      // 인형 그림 크기 배수 (assets/dolls.webp)
  contactDamage: { value: 10, min: 0, max: 60, step: 1 },
  bearDamage: { value: 18, min: 0, max: 80, step: 1 },
  yarnDamage: { value: 8, min: 0, max: 60, step: 1 },
  bossHp: { value: 1100, min: 100, max: 6000, step: 50 },
  bossSlamDamage: { value: 26, min: 0, max: 100, step: 1 },
  bossSprayCount: { value: 9, min: 3, max: 24, step: 1 },
  // 보스 스킬 추가 (2026-12-20): 태엽 회전, 돌진, 실타래 비
  bossSpinTime: { value: 2, min: 0.5, max: 5, step: 0.1 },       // 태엽 회전: 세 갈래 실뭉치를 돌려 뿌리는 시간 s
  bossSpinShots: { value: 60, min: 6, max: 200, step: 3 },       // 태엽 회전 한 번에 나오는 실뭉치 수
  bossDashSpeed: { value: 900, min: 200, max: 2000, step: 50 },  // 돌진 속도 px/s (빨간 띠로 미리 표시)
  bossDashTime: { value: 0.45, min: 0.1, max: 1.5, step: 0.05 }, // 돌진 시간 s
  bossRainCount: { value: 5, min: 1, max: 12, step: 1 },         // 실타래 비: 떨어지는 곳 수 (화나면 +2)
  bossRainDamage: { value: 18, min: 0, max: 100, step: 1 },
  // 인형 투사체 (2026-12-20 "10배 많게"): 실뭉치 양·거미가 한 번에 쏘는 수와 퍼지는 각도
  enemyShotMul: { value: 10, min: 1, max: 20, step: 1 },
  enemyShotSpread: { value: 70, min: 0, max: 180, step: 5 },    // 도

  // ---- 난이도 (2026-12-16 "2배 어렵게" 두 번: 처음 1.4 × 1.4 ≈ 2배, 다시 2배 → 인형 수 2배 × 체력 2배 ≈ 처음의 4배) ----
  dollHpMul: { value: 2, min: 0.5, max: 4, step: 0.05 },      // 모든 인형·보스 체력 배수
  waveMul: { value: 2, min: 0.5, max: 4, step: 0.05 },        // 웨이브 인형 수 배수

  // ---- 웨이브 (다리를 오를수록 촘촘해짐) ----
  waveGap: { value: 300, min: 100, max: 800, step: 10 },   // 웨이브 사이 거리 px
  waveBase: { value: 3, min: 1, max: 12, step: 1 },        // 첫 웨이브 인형 수
  waveGrow: { value: 9, min: 0, max: 30, step: 1 },        // 다리 끝까지 늘어나는 인형 수
  warmup: { value: 0.12, min: 0, max: 0.5, step: 0.01 },   // 토끼만 나오는 구간 (다리 비율)
  firstRush: { value: 0.33, min: 0.1, max: 0.8, step: 0.01 }, // 첫 큰 무리 (다리 비율)
  trickle: { value: 4, min: 1, max: 15, step: 0.5 },       // 멈춰 있으면 인형이 오는 간격 s
  spawnWarn: { value: 0.6, min: 0.1, max: 2, step: 0.05 }, // 등장 예고 깜빡임 s
  enemyCap: { value: 110, min: 20, max: 250, step: 5 },
  bulletCap: { value: 220, min: 50, max: 500, step: 10 },
  particleCap: { value: 420, min: 50, max: 1000, step: 10 },

  // ---- 드롭과 골드 ----
  gearDropChance: { value: 0.05, min: 0, max: 1, step: 0.01 },  // 일반 인형 장비 드롭
  firstGearKills: { value: 12, min: 1, max: 60, step: 1 },      // 한 판의 첫 장비가 반드시 나오는 처치 수
  bearGearChance: { value: 0.25, min: 0, max: 1, step: 0.01 },  // 곰 인형 장비 드롭
  churuChance: { value: 0.5, min: 0, max: 1, step: 0.05 },      // 상자에서 츄르가 나올 확률
  coinValue: { value: 2, min: 1, max: 20, step: 1 },            // 인형 한 마리 골드
  magnetRadius: { value: 120, min: 20, max: 400, step: 10 },    // 골드가 날아오는 거리
  weightCommon: { value: 55, min: 0, max: 100, step: 1 },
  weightRare: { value: 28, min: 0, max: 100, step: 1 },
  weightEpic: { value: 12, min: 0, max: 100, step: 1 },
  weightLegend: { value: 5, min: 0, max: 100, step: 1 },

  // ---- 골드 사용처 ----
  keepCostBase: { value: 15, min: 0, max: 200, step: 1 },   // 쓰러질 때 장비 지키기 (등급 배수)
  rerollCostBase: { value: 20, min: 0, max: 300, step: 1 }, // 옵션 다시 굴리기 (등급 배수)
  sellBase: { value: 8, min: 0, max: 100, step: 1 },        // 팔기 (등급 배수)
  bagSize: { value: 30, min: 6, max: 80, step: 1 },

  // ---- 세트 효과: 솜뭉치 특공대 = 물총(2번 무기) 특화 ----
  set2WaterRate: { value: 0.3, min: 0, max: 1.5, step: 0.05 },  // 2세트: 물총 연사 +
  set2WaterDamage: { value: 0.25, min: 0, max: 1.5, step: 0.05 }, // 2세트: 물총 피해 +
  set4WaterPierce: { value: 2, min: 0, max: 5, step: 1 },       // 4세트: 물방울 관통 +
  set4WaterSlip: { value: 0.6, min: 0, max: 2, step: 0.05 },    // 4세트: 미끄러짐 시간 +
  set6Radius: { value: 75, min: 20, max: 250, step: 5 },        // 6세트: 물보라 반경
  set6Damage: { value: 9, min: 0, max: 100, step: 1 },          // 6세트: 물보라 피해

  // ---- 세트 효과: 단추 특공대 = 샷건(3번 무기) 특화 ----
  set2ShotPellets: { value: 2, min: 0, max: 8, step: 1 },       // 2세트: 샷건 산탄 수 +
  set2ShotDamage: { value: 0.2, min: 0, max: 1.5, step: 0.05 }, // 2세트: 샷건 피해 +
  set4ShotKnock: { value: 0.5, min: 0, max: 2, step: 0.05 },    // 4세트: 샷건 넉백 +
  set4ShotRate: { value: 0.25, min: 0, max: 1.5, step: 0.05 },  // 4세트: 샷건 연사 +
  set6BurstRadius: { value: 90, min: 20, max: 250, step: 5 },   // 6세트: 샷건으로 쓰러뜨린 인형이 터지는 반경
  set6BurstDamage: { value: 14, min: 0, max: 100, step: 1 },    // 6세트: 단추 폭발 피해

  // ---- 세트 효과: 실타래 특공대 = 기관총(1번 무기) 특화 ----
  set2MgRate: { value: 0.2, min: 0, max: 1.5, step: 0.05 },     // 2세트: 기관총 연사 +
  set2MgDamage: { value: 0.2, min: 0, max: 1.5, step: 0.05 },   // 2세트: 기관총 피해 +
  set4MgPierce: { value: 1, min: 0, max: 5, step: 1 },          // 4세트: 기관총 관통 +
  set4MgSpread: { value: 0.5, min: 0, max: 1, step: 0.05 },     // 4세트: 탄 퍼짐 감소 비율
  set6SpinMax: { value: 0.8, min: 0, max: 3, step: 0.05 },      // 6세트: 계속 쏘면 오르는 연사 최대 +
  set6SpinTime: { value: 2.5, min: 0.2, max: 10, step: 0.1 },   // 6세트: 최대 가속까지 걸리는 s

  // ---- 세트 각성 (★): 같은 세트·같은 부위 조각 하나 + 골드 ----
  awakenMaxStar: { value: 5, min: 1, max: 10, step: 1 },        // 조각 하나의 최대 ★
  awakenCostBase: { value: 40, min: 0, max: 500, step: 5 },     // 골드 = 기본 × (지금 ★ + 1)
  awakenPerStar: { value: 0.04, min: 0, max: 0.2, step: 0.01 }, // 장착한 세트 ★ 하나당 세트 효과 +
  awakenMainPerStar: { value: 0.1, min: 0, max: 0.5, step: 0.01 }, // ★ 하나당 그 조각의 기본 능력치 +
  // ---- 세트템 전용 옵션: 세트 조각마다 자기 총 전용 옵션 1줄 (그 총을 들 때만) ----
  specDmgMin: { value: 8, min: 0, max: 50, step: 1 },          // 총 피해 +% 최소
  specDmgMax: { value: 16, min: 0, max: 80, step: 1 },         // 총 피해 +% 최대
  specRateMin: { value: 5, min: 0, max: 40, step: 1 },         // 총 연사 +% 최소
  specRateMax: { value: 10, min: 0, max: 60, step: 1 },        // 총 연사 +% 최대
  specPelletChance: { value: 0.25, min: 0, max: 1, step: 0.05 }, // 단추 조각이 '산탄 +1'을 받을 확률

  // ---- 투사체: 공기를 가르는 느낌 ----
  trailLength: { value: 1, min: 0.3, max: 3, step: 0.1 },       // 바람 가르는 선 길이 배수 (탄은 이 선으로만 그림)

  // ---- 고양이 뽑기와 합성 ----
  catPullCost: { value: 60, min: 0, max: 500, step: 5 },        // 골드 뽑기 1회
  catBossChance: { value: 1, min: 0, max: 1, step: 0.05 },      // 보스 처치 때 무료 고양이 확률
  catWeightCommon: { value: 82, min: 0, max: 100, step: 0.1 },  // 흰색 (일반)
  catWeightRare: { value: 15, min: 0, max: 100, step: 0.1 },    // 파랑 (희귀)
  catWeightEpic: { value: 2.7, min: 0, max: 100, step: 0.1 },   // 보라 (영웅)
  catWeightLegend: { value: 0.3, min: 0, max: 100, step: 0.1 }, // 주황 (전설)
  catMerge1: { value: 5, min: 2, max: 20, step: 1 },            // 흰색 몇 마리 → 파랑 1
  catMerge2: { value: 5, min: 2, max: 20, step: 1 },            // 파랑 몇 마리 → 보라 1
  catMerge3: { value: 5, min: 2, max: 20, step: 1 },            // 보라 몇 마리 → 주황 1
  catGradeHp: { value: 15, min: 0, max: 100, step: 1 },         // 등급 하나당 체력 +
  catGradeAtk: { value: 8, min: 0, max: 50, step: 1 },          // 등급 하나당 공격 +%
  catGradeMove: { value: 3, min: 0, max: 20, step: 1 },         // 등급 하나당 이동 +%
  catTraitGrow: { value: 0.5, min: 0, max: 2, step: 0.05 },     // 고유 특성: 등급 하나당 효과 배수 +
  catRoster: { value: 40, min: 5, max: 100, step: 1 },          // 고양이 보관 수
};
