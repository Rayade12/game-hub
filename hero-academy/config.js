// PROTOTYPE - NOT FOR PRODUCTION
// Question: 다섯 게임 중 어느 것이 가장 재미있고, 별 성장 연계가 한 판 더를 만드는가?
// Date: 2026-11-22
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- 연계: 다섯 게임의 보상과 고양이 능력 -------------------------------------------------------
  starPower: { value: 0.2, min: 0.05, max: 0.5, step: 0.05 },      // 등급 하나당 다섯 게임에서 능력치 증가
  rewardMult_easy: { value: 1, min: 0.5, max: 5, step: 0.5 },      // 쉬움 보상 배율
  rewardMult_normal: { value: 2, min: 0.5, max: 5, step: 0.5 },    // 보통 보상 배율
  rewardMult_hard: { value: 3, min: 0.5, max: 6, step: 0.5 },      // 어려움 보상 배율
  enemyMult_easy: { value: 0.8, min: 0.3, max: 2, step: 0.05 },    // 쉬움: 적 체력·공격 배율
  enemyMult_normal: { value: 1.15, min: 0.5, max: 2.5, step: 0.05 },
  enemyMult_hard: { value: 1.6, min: 0.5, max: 3, step: 0.05 },
  firstClearBonus: { value: 15, min: 0, max: 100, step: 5 },       // 난이도 첫 클리어 보너스 (× 보상 배율)
  lossKeep: { value: 0.5, min: 0, max: 1, step: 0.05 },            // 패배 시 받는 별조각 비율

  // ---- 고양이 카드: 뽑기 · 합성 · 레벨 ---------------------------------------------------
  startGold: { value: 1000, min: 0, max: 10000, step: 100 },       // 처음 받는 골드
  drawCost: { value: 100, min: 10, max: 1000, step: 10 },          // 1장 뽑기
  drawCost11: { value: 1000, min: 100, max: 10000, step: 100 },    // 11장 뽑기
  rate_1: { value: 75, min: 0, max: 100, step: 0.1 },              // 뽑기 확률 (%) 브론즈: 다섯을 더해 100
  rate_2: { value: 19, min: 0, max: 100, step: 0.1 },
  rate_3: { value: 5, min: 0, max: 100, step: 0.1 },
  rate_4: { value: 0.9, min: 0, max: 100, step: 0.1 },
  rate_5: { value: 0.1, min: 0, max: 100, step: 0.1 },             // 레전드. 미스틱은 합성으로만
  wishShare: { value: 0.5, min: 0, max: 1, step: 0.05 },           // 찜한 고양이가 나오는 몫
  merge3_1: { value: 0.7, min: 0, max: 1, step: 0.05 },            // 3장 합성 확률 (브론즈→실버부터)
  merge3_2: { value: 0.6, min: 0, max: 1, step: 0.05 },
  merge3_3: { value: 0.5, min: 0, max: 1, step: 0.05 },
  merge3_4: { value: 0.45, min: 0, max: 1, step: 0.05 },
  merge3_5: { value: 0.4, min: 0, max: 1, step: 0.05 },
  mergeLose: { value: 1, min: 0, max: 3, step: 1 },                // 3장 합성에 실패하면 잃는 장수
  capBase: { value: 10, min: 5, max: 50, step: 1 },                // 브론즈의 최고 레벨
  capStep: { value: 10, min: 0, max: 30, step: 1 },                // 등급마다 오르는 최고 레벨
  xpBase: { value: 20, min: 1, max: 500, step: 1 },                // 레벨업 경험치 = 이 값 × 레벨^xpGrowth
  xpGrowth: { value: 1.6, min: 1, max: 3, step: 0.05 },
  gradePower: { value: 1.6, min: 1, max: 3, step: 0.05 },          // 등급마다 능력치 배율 (사냥)
  levelPower: { value: 0.06, min: 0, max: 0.3, step: 0.01 },       // 레벨마다 능력치 증가 (사냥)
  levelShare: { value: 0.5, min: 0, max: 1, step: 0.05 },          // 다섯 게임에서 최고 레벨이 등급의 몇 분의 몇인가
  goldRate: { value: 8, min: 1, max: 100, step: 1 },              // 다섯 게임의 보상 1점당 골드

  // ---- 보상: 방치 · 출석 · 임무 · 각성 --------------------------------------------------
  idHunts: { value: 3, min: 0, max: 60, step: 1 },                 // 방치 1시간 = 가장 높은 사냥터를 몇 번 깬 만큼인가
  idCap: { value: 8, min: 1, max: 48, step: 1 },                   // 방치 보상이 쌓이는 시간 (최대)
  atHunts: { value: 5, min: 0, max: 50, step: 1 },                 // 출석 1일째 골드 = 사냥 몇 번 몫 (날마다 +1)
  atCard: { value: 4, min: 1, max: 6, step: 1 },                   // 출석 7일째 카드 등급 (4 = 다이아)
  ms_hunt: { value: 3, min: 1, max: 20, step: 1 },                 // 임무마다 해야 하는 횟수
  ms_draw: { value: 11, min: 1, max: 99, step: 1 },
  ms_merge: { value: 1, min: 1, max: 20, step: 1 },
  ms_game: { value: 1, min: 1, max: 10, step: 1 },
  msHunts: { value: 3, min: 0, max: 50, step: 1 },                 // 임무 하나의 골드 = 사냥 몇 번 몫
  msCard: { value: 3, min: 1, max: 6, step: 1 },                   // 임무를 모두 하면 받는 카드 등급 (3 = 골드)
  awMax: { value: 10, min: 1, max: 30, step: 1 },                  // 각성 최대 단계
  awGold: { value: 2000, min: 0, max: 100000, step: 500 },         // 각성 비용 = 이 값 × 다음 단계
  awPower: { value: 0.05, min: 0, max: 0.5, step: 0.01 },          // 각성 한 단계의 능력치 증가 (사냥)
  awShare: { value: 0.01, min: 0, max: 0.2, step: 0.01 },          // 각성 한 단계의 능력치 증가 (다섯 게임)

  // ---- 사냥 ----------------------------------------------------------------------------
  htGrowth: { value: 1.5, min: 1, max: 3, step: 0.05 },            // 사냥터마다 몬스터 체력·공격 배율
  htHp: { value: 200, min: 10, max: 2000, step: 10 },              // 첫 사냥터 몬스터 체력
  htAtk: { value: 14, min: 1, max: 200, step: 1 },
  htWaveGrowth: { value: 0.08, min: 0, max: 0.5, step: 0.01 },
  htBossHp: { value: 6, min: 1, max: 30, step: 0.5 },
  htBossAtk: { value: 1.6, min: 1, max: 10, step: 0.1 },
  htSmash: { value: 0.6, min: 0, max: 2, step: 0.05 },             // 우두머리의 세 번째 공격: 모두에게 (공격력 배율)
  htKnightAim: { value: 0.5, min: 0, max: 1, step: 0.05 },         // 몬스터가 기사를 노리는 비율
  htGap: { value: 1, min: 0, max: 5, step: 0.1 },                  // 무리 사이 쉬는 시간 (초)
  htLimit: { value: 90, min: 20, max: 300, step: 5 },              // 제한 시간 (초)
  htGold: { value: 150, min: 0, max: 5000, step: 10 },             // 첫 사냥터를 다 잡았을 때 골드
  htGoldGrowth: { value: 1.1, min: 1, max: 3, step: 0.05 },
  htXp: { value: 60, min: 0, max: 5000, step: 5 },
  htXpGrowth: { value: 1.6, min: 1, max: 3, step: 0.05 },
  htBossShare: { value: 6, min: 1, max: 30, step: 1 },             // 우두머리의 보상 몫 (몬스터 하나 = 1)
  htLoseKeep: { value: 0.7, min: 0, max: 1, step: 0.05 },          // 졌을 때 잡은 만큼에서 받는 비율
  typeBonus: { value: 0.12, min: 0, max: 1, step: 0.01 },          // 체력형·공격형의 덤
  hp_knight: { value: 270, min: 10, max: 2000, step: 5 }, atk_knight: { value: 14, min: 1, max: 200, step: 1 }, every_knight: { value: 1.1, min: 0.2, max: 5, step: 0.1 },
  hp_archer: { value: 130, min: 10, max: 2000, step: 5 }, atk_archer: { value: 17, min: 1, max: 200, step: 1 }, every_archer: { value: 0.9, min: 0.2, max: 5, step: 0.1 },
  hp_mage: { value: 120, min: 10, max: 2000, step: 5 }, atk_mage: { value: 16, min: 1, max: 200, step: 1 }, every_mage: { value: 1.3, min: 0.2, max: 5, step: 0.1 },
  hp_priest: { value: 135, min: 10, max: 2000, step: 5 }, atk_priest: { value: 9, min: 1, max: 200, step: 1 }, every_priest: { value: 1.3, min: 0.2, max: 5, step: 0.1 },
  hp_assassin: { value: 145, min: 10, max: 2000, step: 5 }, atk_assassin: { value: 19, min: 1, max: 200, step: 1 }, every_assassin: { value: 0.8, min: 0.2, max: 5, step: 0.1 },
  sk_time: { value: 8, min: 1, max: 60, step: 0.5 },               // 스킬이 차는 시간 (초)
  sk_knight: { value: 0.15, min: 0, max: 1, step: 0.01 },          // 모두의 방패 = 기사 체력 × 이 값
  sk_taunt: { value: 4, min: 0, max: 20, step: 0.5 },              // 기사가 공격을 끌어오는 시간 (초)
  sk_mage: { value: 2.2, min: 0, max: 20, step: 0.1 },             // 전체 공격 (공격력 배율)
  sk_archer: { value: 0.9, min: 0, max: 20, step: 0.1 },           // 화살 하나 (공격력 배율), 6발
  sk_assassin: { value: 5, min: 0, max: 30, step: 0.5 },           // 체력이 가장 많은 적에게 한 방
  sk_priest: { value: 5, min: 0, max: 30, step: 0.5 },             // 모두 회복 (공격력 배율)

  // ---- 끝없는 탑 ------------------------------------------------------------------------
  twPower: { value: 500, min: 50, max: 5000, step: 50 },           // 1층 권장 전투력
  twGrowth: { value: 1.05, min: 1.01, max: 1.5, step: 0.01 },      // 한 층마다 배율 (각성 한 단계 = 한 층)
  twBig: { value: 1.1, min: 1, max: 3, step: 0.05 },               // 10층마다 더 강한 수호자
  twHard: { value: 1.6, min: 0.5, max: 4, step: 0.05 },            // 권장 전투력에 맞춘 몬스터 세기
  twLimit: { value: 60, min: 10, max: 300, step: 5 },              // 제한 시간 (초)
  twGold: { value: 50, min: 0, max: 5000, step: 10 },              // 처음 깬 층의 골드 = 이 값 + twGoldUp × 층
  twGoldUp: { value: 2, min: 0, max: 100, step: 1 },
  twCard10: { value: 4, min: 1, max: 6, step: 1 },                 // 10층마다 카드 등급 (4 = 다이아)
  twCard50: { value: 5, min: 1, max: 6, step: 1 },                 // 50층마다 카드 등급 (5 = 레전드)

  fx_size: { value: 2.5, min: 1, max: 4, step: 0.5 },              // 스킬 이펙트 크기
  fx_shield: { value: 1.6, min: 0.5, max: 5, step: 0.1 },          // 기사 보호막이 보이는 시간 (초)

  at_time: { value: 0.55, min: 0.2, max: 1.5, step: 0.05 },        // 일반 공격 동작 시간 (초)
  at_fly: { value: 0.24, min: 0.05, max: 1, step: 0.02 },          // 화살·마법이 날아가는 시간 (초)
  st_time: { value: 0.75, min: 0.2, max: 1.5, step: 0.05 },        // 사제·마법사 공격 동작 시간 (초)
  st_heal: { value: 1.3, min: 0.4, max: 3, step: 0.1 },            // 흰둥이 회복 기도 동작 시간 (초)
  st_spell: { value: 1.1, min: 0.4, max: 3, step: 0.1 },           // 마법사 전체 공격 동작 시간 (초)
  st_volley: { value: 1.1, min: 0.4, max: 3, step: 0.1 },          // 궁수 화살비 동작 시간 (초)
  sk_aim: { value: 50, min: 20, max: 80, step: 5 },                // 궁수 화살비를 쏘는 각도 (도)
  st_ambush: { value: 1, min: 0.4, max: 3, step: 0.1 },            // 암살자 뛰어들기 동작 시간 (초)
  st_guard: { value: 1.1, min: 0.4, max: 3, step: 0.1 },           // 기사 방패 방어 동작 시간 (초)
  st_heal_fly: { value: 0.35, min: 0.05, max: 1, step: 0.05 },     // 회복 빛이 동료에게 날아가는 시간 (초)
  hit_push: { value: 16, min: 0, max: 60, step: 2 },               // 맞았을 때 밀리는 거리 (px)
  hit_stick: { value: 0.05, min: 0, max: 0.3, step: 0.01 },        // 칼이 맞는 순간 고양이가 멈추는 시간 (초)
  hit_stop: { value: 0.08, min: 0, max: 0.4, step: 0.01 },         // 큰 한 방에 전투가 멈추는 시간 (초)
  hit_shake: { value: 1, min: 0, max: 3, step: 0.1 },              // 타격 화면 흔들림 배율
  at_vol: { value: 0.8, min: 0, max: 2, step: 0.1 },               // 공격 소리 크기

  // ---- 협동 보스 -------------------------------------------------------------------------
  rdSeats: { value: 4, min: 1, max: 4, step: 1 },                  // 함께 싸우는 팀 (빈자리는 AI)
  rdWait: { value: 5, min: 1, max: 30, step: 1 },                  // 시작을 누른 뒤 다른 유저를 기다리는 시간 (초)
  rdLimit: { value: 80, min: 20, max: 300, step: 5 },              // 제한 시간 (초)
  rdHp: { value: 29, min: 1, max: 500, step: 1 },                  // 팀 하나의 몫인 보스 체력 (첫 몬스터의 몇 배)
  rdAtk: { value: 2.5, min: 0.1, max: 20, step: 0.1 },               // 보스 공격력 (첫 몬스터의 몇 배)
  rdTime: { value: 65, min: 10, max: 300, step: 5 },               // AI 팀이 자기 몫을 다 때리는 시간 (초)
  rdDaily: { value: 3, min: 1, max: 20, step: 1 },                 // 하루에 보상을 받는 횟수
  rdGold: { value: 6, min: 0, max: 50, step: 1 },                  // 골드와 경험치 = 가장 좋은 사냥터 몇 번
  rdStone: { value: 12, min: 0, max: 100, step: 1 },               // 강화석
  rdLuck: { value: 1, min: 0, max: 10, step: 1 },                  // 행운 부적
  rdWard: { value: 1, min: 0, max: 10, step: 1 },                  // 보호 주문서

  // ---- 장비 ----------------------------------------------------------------------------
  gear_1: { value: 0.08, min: 0, max: 3, step: 0.01 },             // 등급별 능력치 (무기 = 공격력, 방어구 = 체력)
  gear_2: { value: 0.14, min: 0, max: 3, step: 0.01 }, gear_3: { value: 0.22, min: 0, max: 3, step: 0.01 }, gear_4: { value: 0.32, min: 0, max: 3, step: 0.01 },
  gear_5: { value: 0.45, min: 0, max: 3, step: 0.01 }, gear_6: { value: 0.6, min: 0, max: 3, step: 0.01 },
  gearLevel: { value: 0.1, min: 0, max: 1, step: 0.01 },           // 강화 한 단계의 능력치 증가 (+10이면 두 배)
  gearMax: { value: 15, min: 1, max: 15, step: 1 },                // 최대 강화 (아래 표가 15칸)
  gearCost: { value: 40, min: 0, max: 5000, step: 5 },             // 강화 한 번의 골드 = 이 값 × 등급 × 다음 단계 (실패해도 냄)
  gearOldCost: { value: 100, min: 0, max: 5000, step: 10 },        // 확률이 없던 때의 강화 비용 (그때 올린 장비의 분해 골드)
  // 강화 확률: 별빛 대장간과 같은 표. _n은 +n으로 올릴 때
  upOk_1: { value: 0.95, min: 0, max: 1, step: 0.01 }, upOk_2: { value: 0.9, min: 0, max: 1, step: 0.01 }, upOk_3: { value: 0.85, min: 0, max: 1, step: 0.01 }, upOk_4: { value: 0.8, min: 0, max: 1, step: 0.01 }, upOk_5: { value: 0.75, min: 0, max: 1, step: 0.01 },
  upOk_6: { value: 0.7, min: 0, max: 1, step: 0.01 }, upOk_7: { value: 0.65, min: 0, max: 1, step: 0.01 }, upOk_8: { value: 0.6, min: 0, max: 1, step: 0.01 }, upOk_9: { value: 0.55, min: 0, max: 1, step: 0.01 }, upOk_10: { value: 0.5, min: 0, max: 1, step: 0.01 },
  upOk_11: { value: 0.45, min: 0, max: 1, step: 0.01 }, upOk_12: { value: 0.4, min: 0, max: 1, step: 0.01 }, upOk_13: { value: 0.35, min: 0, max: 1, step: 0.01 }, upOk_14: { value: 0.3, min: 0, max: 1, step: 0.01 }, upOk_15: { value: 0.28, min: 0, max: 1, step: 0.01 },   // 성공
  upDown_1: { value: 0, min: 0, max: 1, step: 0.01 }, upDown_2: { value: 0, min: 0, max: 1, step: 0.01 }, upDown_3: { value: 0, min: 0, max: 1, step: 0.01 }, upDown_4: { value: 0, min: 0, max: 1, step: 0.01 }, upDown_5: { value: 0, min: 0, max: 1, step: 0.01 },
  upDown_6: { value: 0.3, min: 0, max: 1, step: 0.01 }, upDown_7: { value: 0.35, min: 0, max: 1, step: 0.01 }, upDown_8: { value: 0.4, min: 0, max: 1, step: 0.01 }, upDown_9: { value: 0.45, min: 0, max: 1, step: 0.01 }, upDown_10: { value: 0.5, min: 0, max: 1, step: 0.01 },
  upDown_11: { value: 0.5, min: 0, max: 1, step: 0.01 }, upDown_12: { value: 0.5, min: 0, max: 1, step: 0.01 }, upDown_13: { value: 0.5, min: 0, max: 1, step: 0.01 }, upDown_14: { value: 0.5, min: 0, max: 1, step: 0.01 }, upDown_15: { value: 0.5, min: 0, max: 1, step: 0.01 },   // 실패했을 때 한 단계 하락하는 비율
  upBreak_1: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_2: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_3: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_4: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_5: { value: 0, min: 0, max: 1, step: 0.01 },
  upBreak_6: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_7: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_8: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_9: { value: 0, min: 0, max: 1, step: 0.01 }, upBreak_10: { value: 0, min: 0, max: 1, step: 0.01 },
  upBreak_11: { value: 0.15, min: 0, max: 1, step: 0.01 }, upBreak_12: { value: 0.2, min: 0, max: 1, step: 0.01 }, upBreak_13: { value: 0.25, min: 0, max: 1, step: 0.01 }, upBreak_14: { value: 0.3, min: 0, max: 1, step: 0.01 }, upBreak_15: { value: 0.35, min: 0, max: 1, step: 0.01 },   // 실패했을 때 부서지는 비율
  upStone_1: { value: 1, min: 0, max: 50, step: 1 }, upStone_2: { value: 1, min: 0, max: 50, step: 1 }, upStone_3: { value: 1, min: 0, max: 50, step: 1 }, upStone_4: { value: 1, min: 0, max: 50, step: 1 }, upStone_5: { value: 2, min: 0, max: 50, step: 1 },
  upStone_6: { value: 2, min: 0, max: 50, step: 1 }, upStone_7: { value: 2, min: 0, max: 50, step: 1 }, upStone_8: { value: 2, min: 0, max: 50, step: 1 }, upStone_9: { value: 3, min: 0, max: 50, step: 1 }, upStone_10: { value: 3, min: 0, max: 50, step: 1 },
  upStone_11: { value: 3, min: 0, max: 50, step: 1 }, upStone_12: { value: 4, min: 0, max: 50, step: 1 }, upStone_13: { value: 4, min: 0, max: 50, step: 1 }, upStone_14: { value: 5, min: 0, max: 50, step: 1 }, upStone_15: { value: 5, min: 0, max: 50, step: 1 },   // 강화석 개수
  upPity: { value: 0.02, min: 0, max: 0.2, step: 0.01 },           // 연속 실패 한 번마다 오르는 성공 확률
  upPityMax: { value: 0.2, min: 0, max: 1, step: 0.05 },
  upLuck: { value: 0.1, min: 0, max: 1, step: 0.05 },              // 행운 부적의 성공 확률
  upTime: { value: 0.8, min: 0.1, max: 3, step: 0.1 },             // 망치질 시간 (초)
  matStart: { value: 10, min: 0, max: 200, step: 1 },              // 처음 가진 강화석
  matStone: { value: 1, min: 0, max: 20, step: 1 },                // 사냥 성공의 강화석 (세 사냥터마다 +1)
  matStone2: { value: 0.5, min: 0, max: 1, step: 0.05 },           // 하나 더 나올 확률
  matLuck: { value: 0.04, min: 0, max: 1, step: 0.01 },            // 사냥 성공에서 행운 부적이 나올 확률
  matWard: { value: 0.03, min: 0, max: 1, step: 0.01 },            // 보호 주문서가 나올 확률
  matTower: { value: 1, min: 0, max: 20, step: 1 },                // 탑 10층마다 부적과 주문서
  gearSell: { value: 15, min: 0, max: 500, step: 5 },              // 분해 골드 = 이 값 × 등급² (+ 강화에 성공한 골드)
  gearDraw: { value: 200, min: 10, max: 10000, step: 10 },         // 장비 1개 뽑기 (나올 확률은 고양이 뽑기와 같은 rate_)
  gearDraw11: { value: 2000, min: 100, max: 100000, step: 100 },   // 장비 11개 뽑기
  gearDrop: { value: 0.35, min: 0, max: 1, step: 0.05 },           // 사냥에 성공했을 때 장비가 나올 확률
  gearRare1: { value: 0.25, min: 0, max: 1, step: 0.01 },          // 나온 장비가 한 등급 높을 확률
  gearRare2: { value: 0.05, min: 0, max: 1, step: 0.01 },          // 두 등급 높을 확률
  gearBag: { value: 60, min: 20, max: 200, step: 10 },             // 가방 크기
  charm_atk: { value: 0.6, min: 0, max: 2, step: 0.05 }, charm_hp: { value: 0.6, min: 0, max: 2, step: 0.05 }, // 장신구: 등급별 능력치의 몇 배인가
  charm_skill: { value: 0.5, min: 0, max: 2, step: 0.05 }, charm_guard: { value: 0.3, min: 0, max: 0.4, step: 0.05 }, charm_gold: { value: 0.1, min: 0, max: 1, step: 0.05 },

  // ---- 공통 콤보 연출 ------------------------------------------------------------------
  shakeAmount: { value: 7, min: 0, max: 20, step: 1 },             // 콤보 화면 흔들림 (px)
  bannerTime: { value: 1.1, min: 0.3, max: 3, step: 0.1 },         // "COMBO ×N" 표시 시간 (초)

  // ---- ③ 매치3 크리스탈 퍼즐 -----------------------------------------------------------
  m3Moves: { value: 15, min: 5, max: 40, step: 1 },                // 1단계 이동 수 (단계마다 +m3MovesStep)
  m3MovesStep: { value: 2, min: 0, max: 10, step: 1 },
  m3MonsterHp: { value: 130, min: 20, max: 600, step: 10 },        // 1단계 몬스터 체력 (단계마다 ×m3HpGrowth)
  m3HpGrowth: { value: 1.9, min: 1, max: 3, step: 0.05 },
  m3MonsterAtk: { value: 9, min: 1, max: 40, step: 1 },            // 몬스터 공격력 (단계마다 +m3AtkStep)
  m3AtkStep: { value: 4, min: 0, max: 20, step: 1 },
  m3AttackEvery: { value: 3, min: 1, max: 8, step: 1 },            // 몬스터가 몇 번 이동마다 공격하나
  m3PartyHp: { value: 100, min: 20, max: 400, step: 10 },          // 파티 체력 (+ 별 하나당 m3HpPerStar)
  m3HpPerStar: { value: 6, min: 0, max: 30, step: 1 },
  m3GemDamage: { value: 4.5, min: 1, max: 20, step: 0.5 },         // 보석 하나당 기본 피해
  m3CascadeBonus: { value: 0.5, min: 0, max: 2, step: 0.05 },      // 연쇄 단계마다 피해 배율 증가
  m3StageShards: { value: 8, min: 0, max: 50, step: 1 },           // 단계 클리어당 별조각 (× 단계 번호)

  // ---- ① 덱빌딩 별의 탑 ----------------------------------------------------------------
  dkEnergy: { value: 3, min: 1, max: 6, step: 1 },                 // 턴당 에너지
  dkHand: { value: 5, min: 3, max: 8, step: 1 },                   // 턴마다 뽑는 카드 수
  dkPlayerHp: { value: 50, min: 10, max: 200, step: 5 },           // 플레이어 체력 (+ 고른 영웅 별 하나당 dkHpPerStar)
  dkHpPerStar: { value: 3, min: 0, max: 20, step: 1 },
  dkComboBonus: { value: 0.15, min: 0, max: 0.6, step: 0.05 },     // 한 턴에 카드를 이어 쓸 때마다 피해 배율 증가
  dkFloorGrowth: { value: 0.12, min: 0, max: 0.5, step: 0.02 },    // 층마다 적 체력·공격 증가
  dkRestHeal: { value: 0.3, min: 0, max: 1, step: 0.05 },          // 휴식 회복 비율
  dkFightShards: { value: 5, min: 0, max: 50, step: 1 },           // 일반 전투 별조각 (엘리트 ×2, 보스 ×4)

  // ---- ② 오토배틀 진형 전투 -------------------------------------------------------------
  abStartGold: { value: 10, min: 3, max: 30, step: 1 },
  abRoundGold: { value: 8, min: 2, max: 30, step: 1 },             // 라운드마다 받는 골드
  abUnitCost: { value: 3, min: 1, max: 10, step: 1 },
  abRerollCost: { value: 1, min: 0, max: 5, step: 1 },
  abLives: { value: 3, min: 1, max: 10, step: 1 },
  abMergeMult: { value: 1.8, min: 1.2, max: 3, step: 0.1 },        // 합체 1단계당 능력치 배율
  abManaPerHit: { value: 25, min: 5, max: 100, step: 5 },          // 공격할 때 차는 마나 (100이면 스킬)
  abRoundGrowth: { value: 0.22, min: 0, max: 0.6, step: 0.02 },    // 라운드마다 적 체력·공격 증가
  abBattleLimit: { value: 40, min: 10, max: 120, step: 5 },        // 전투 제한 시간 (초)
  abComboWindow: { value: 1.3, min: 0.3, max: 4, step: 0.1 },      // 연속 처치 콤보 인정 시간 (초)
  abRoundShards: { value: 4, min: 0, max: 30, step: 1 },           // 라운드 승리 별조각 (× 라운드 번호)

  // ---- ④ 카드 대전 결투장 ---------------------------------------------------------------
  duLife: { value: 20, min: 5, max: 60, step: 1 },                 // 플레이어 생명력
  duMaxMana: { value: 10, min: 3, max: 15, step: 1 },
  duStartHand: { value: 4, min: 2, max: 8, step: 1 },
  duAiLife: { value: 16, min: 5, max: 60, step: 1 },               // 첫 상대 생명력 (상대마다 +duAiLifeStep, × 난이도)
  duAiLifeStep: { value: 4, min: 0, max: 20, step: 1 },
  duWinShards: { value: 10, min: 0, max: 60, step: 1 },            // 상대 하나 이길 때 별조각 (× 상대 번호)

  // ---- ⑤ 미니게임 영웅 축제 -------------------------------------------------------------
  feRoundTime: { value: 20, min: 5, max: 60, step: 1 },            // 경기 하나의 시간 (초)
  feBotSkill_easy: { value: 0.55, min: 0.1, max: 1.5, step: 0.05 },// 봇 실력 (기준 점수 대비)
  feBotSkill_normal: { value: 0.8, min: 0.1, max: 1.5, step: 0.05 },
  feBotSkill_hard: { value: 1.05, min: 0.1, max: 2, step: 0.05 },
  feTrailBonus: { value: 0.15, min: 0, max: 0.5, step: 0.05 },     // 꼴찌의 다음 경기 점수 보너스
  fePlaceShards: { value: 6, min: 0, max: 40, step: 1 },           // 경기 등수 별조각 (1등 ×3, 2등 ×2, 3등 ×1)
};
