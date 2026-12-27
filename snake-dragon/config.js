// PROTOTYPE - NOT FOR PRODUCTION
// Question: 상대 몸을 물어 자르고 꼬리를 지키는 줄타기가 다시 하고 싶게 만드는가?
// Date: 2026-12-26
// 모든 조정값은 여기에 있습니다. 길이 단위는 월드 픽셀, 화면의 파워 숫자는 길이 / 10 입니다.
window.CONFIG = {
  seed: 1,
  // 바닥 그림: 파일을 assets/ 에 넣고 이름을 적으면 코드로 그린 바닥 대신 씁니다 (예: 'assets/ground-night.webp')
  ground: { night: '', day: '' },
  groundSize: { value: 900, min: 256, max: 2048, step: 16 },   // 바닥 그림 한 장이 덮는 넓이
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // 한 판
  matchTime: { value: 180, min: 30, max: 600, step: 10 },       // 초
  seats: { value: 10, min: 2, max: 10, step: 1 },               // 함께 할 수 있는 사람 수
  fill: { value: 6, min: 2, max: 10, step: 1 },                 // 사람이 이보다 적으면 AI 로 이만큼 채움
  arena: { value: 2100, min: 800, max: 4000, step: 50 },        // 10마리일 때 마당 반지름 (넓이는 마리 수에 비례)
  // 순위 보상: 쉬움
  gold1: { value: 100, min: 0, max: 1000, step: 5 },
  gold2: { value: 70, min: 0, max: 1000, step: 5 },
  gold3: { value: 50, min: 0, max: 1000, step: 5 },
  gold4: { value: 30, min: 0, max: 1000, step: 5 },
  gold5: { value: 20, min: 0, max: 1000, step: 5 },
  // 순위 보상: 어려움과 함께 하기
  hard1: { value: 200, min: 0, max: 1000, step: 5 },
  hard2: { value: 140, min: 0, max: 1000, step: 5 },
  hard3: { value: 100, min: 0, max: 1000, step: 5 },
  hard4: { value: 60, min: 0, max: 1000, step: 5 },
  hard5: { value: 40, min: 0, max: 1000, step: 5 },

  // 움직임
  speed: { value: 225, min: 80, max: 500, step: 5 },
  boost: { value: 1.6, min: 1, max: 3, step: 0.05 },
  boostCost: { value: 45, min: 0, max: 200, step: 5 },          // 가속 중 초당 줄어드는 길이
  turn: { value: 4.4, min: 1, max: 10, step: 0.1 },             // 초당 도는 각도(라디안), 굵을수록 조금 느림
  startLen: { value: 320, min: 120, max: 1000, step: 10 },
  minLen: { value: 90, min: 40, max: 400, step: 10 },          // 이보다 짧게 잘리면 탈락
  thick: { value: 15, min: 6, max: 30, step: 0.5 },             // 굵기 = thick + sqrt(길이) * thickUp
  thickUp: { value: 0.28, min: 0, max: 1, step: 0.02 },
  thickCap: { value: 38, min: 16, max: 80, step: 1 },
  respawn: { value: 3, min: 0.5, max: 10, step: 0.5 },
  safeTime: { value: 1.5, min: 0, max: 5, step: 0.1 },          // 태어난 뒤 물리지 않는 시간
  slipTime: { value: 0.22, min: 0.05, max: 1, step: 0.01 },     // 가속 없이 스쳤을 때 밀리는 시간
  weakTime: { value: 5, min: 0, max: 15, step: 0.5 },           // 물린 뒤 문 쪽에게 약점으로 보이는 시간
  finish: { value: 300, min: 0, max: 2000, step: 10 },          // 약점인 상대를 머리로 이기면 얻는 길이 (파워 30)
  cutSafe: { value: 4, min: 0, max: 5, step: 0.1 },           // 한 번 잘린 뒤 다시 잘리지 않는 시간
  tie: { value: 0.04, min: 0, max: 0.3, step: 0.01 },           // 파워 차이가 이보다 작으면 서로 튕김

  // 먹이
  food: { value: 330, min: 50, max: 800, step: 10 },            // 10마리일 때
  foodLen: { value: 17, min: 1, max: 60, step: 1 },
  dropKeep: { value: 0.85, min: 0, max: 1, step: 0.05 },        // 터진 길이 중 먹이로 남는 몫
  dropMax: { value: 26, min: 4, max: 60, step: 1 },             // 한 번에 쏟아지는 먹이 수
  dropTime: { value: 25, min: 5, max: 90, step: 1 },
  reach: { value: 20, min: 0, max: 80, step: 1 },               // 머리에서 먹이가 닿는 여유

  // 상점
  speedUp: { value: 0.03, min: 0, max: 0.2, step: 0.01 },       // 한 단계마다, 5단계 = +15%
  sizeUp: { value: 0.1, min: 0, max: 0.5, step: 0.01 },         // 한 단계마다, 5단계 = +50%
  up1: { value: 50, min: 0, max: 5000, step: 10 },
  up2: { value: 100, min: 0, max: 5000, step: 10 },
  up3: { value: 150, min: 0, max: 5000, step: 10 },
  up4: { value: 200, min: 0, max: 5000, step: 10 },
  up5: { value: 300, min: 0, max: 5000, step: 10 },
  priceCobra: { value: 100, min: 0, max: 9000, step: 50 },
  priceRattle: { value: 200, min: 0, max: 9000, step: 50 },
  pricePython: { value: 300, min: 0, max: 9000, step: 50 },
  priceBone: { value: 400, min: 0, max: 9000, step: 50 },
  priceIce: { value: 600, min: 0, max: 9000, step: 50 },
  priceFire: { value: 800, min: 0, max: 9000, step: 50 },
  priceGold: { value: 1000, min: 0, max: 9000, step: 50 },

  // 능력: Wait = 다시 쓸 때까지(초), Time = 이어지는 시간(초)
  moltWait: { value: 14, min: 2, max: 60, step: 1 },
  moltTime: { value: 5, min: 1, max: 15, step: 0.5 },
  dashWait: { value: 10, min: 2, max: 60, step: 1 },
  dashTime: { value: 0.5, min: 0.1, max: 2, step: 0.05 },
  dashSpeed: { value: 3, min: 1, max: 6, step: 0.1 },
  rattleWait: { value: 13, min: 2, max: 60, step: 1 },
  rattleRange: { value: 430, min: 100, max: 900, step: 10 },
  pushTime: { value: 0.7, min: 0.1, max: 2, step: 0.05 },
  gulpWait: { value: 13, min: 2, max: 60, step: 1 },
  gulpTime: { value: 3, min: 0.5, max: 10, step: 0.5 },
  gulpRange: { value: 240, min: 60, max: 600, step: 10 },
  ghostWait: { value: 14, min: 2, max: 60, step: 1 },
  ghostTime: { value: 1.8, min: 0.5, max: 6, step: 0.1 },
  frostWait: { value: 13, min: 2, max: 60, step: 1 },
  frostRange: { value: 520, min: 100, max: 900, step: 10 },
  frostTime: { value: 3, min: 0.5, max: 10, step: 0.5 },
  slowTo: { value: 0.55, min: 0.2, max: 1, step: 0.05 },
  fireWait: { value: 14, min: 2, max: 60, step: 1 },
  fireTime: { value: 3, min: 0.5, max: 10, step: 0.5 },
  flameLife: { value: 2.6, min: 0.5, max: 10, step: 0.1 },
  flameBurn: { value: 0.22, min: 0, max: 1, step: 0.01 },       // 불에 닿은 동안 초당 줄어드는 길이의 몫
  shieldWait: { value: 16, min: 2, max: 60, step: 1 },
  shieldTime: { value: 5, min: 0.5, max: 20, step: 0.5 },

  // AI: 어려움 (함께 하기의 빈자리도 이 값)
  aiSpeed: { value: 1.03, min: 0.5, max: 1.5, step: 0.01 },
  aiStart: { value: 1.1, min: 0.5, max: 2, step: 0.05 },
  aiSight: { value: 620, min: 100, max: 1500, step: 10 },
  aiFear: { value: 330, min: 0, max: 800, step: 10 },           // 더 센 머리가 이 안에 오면 피함
  aiClash: { value: 170, min: 0, max: 500, step: 10 },          // 이보다 가까운 머리는 약해도 정면으로 들이받지 않음
  aiThink: { value: 0.2, min: 0.05, max: 1, step: 0.05 },       // 다시 생각하는 간격(초)
  aiHunt: { value: 2, min: 0.1, max: 5, step: 0.1 },          // 클수록 얻을 것이 많을 때만 물러 감
  aiChase: { value: 320, min: 0, max: 1500, step: 10 },         // 약점인 상대의 머리가 이 안에 있을 때만 마무리하러 감
  aiSkill: { value: 0.5, min: 0, max: 1, step: 0.05 },          // 좋은 때에 능력을 쓸 확률

  // AI: 쉬움. 공격 횟수가 어려움의 약 19%(12판 모의 측정), AI 는 상점 업그레이드 없이 나옴
  easySpeed: { value: 0.88, min: 0.5, max: 1.5, step: 0.01 },
  easyStart: { value: 0.85, min: 0.5, max: 2, step: 0.05 },
  easySight: { value: 420, min: 100, max: 1500, step: 10 },
  easyFear: { value: 200, min: 0, max: 800, step: 10 },
  easyThink: { value: 0.5, min: 0.05, max: 1, step: 0.05 },
  easySkill: { value: 0.1, min: 0, max: 1, step: 0.05 },
  easyGrow: { value: 0.35, min: 0, max: 1, step: 0.05 },        // 같은 먹이로 자라는 몫
  easyAttack: { value: 0.35, min: 0, max: 1, step: 0.05 },       // 물 기회가 있을 때 실제로 노릴 확률

  // 함께 하기
  mpWait: { value: 5, min: 1, max: 30, step: 1 },
  mpSend: { value: 0.1, min: 0.05, max: 1, step: 0.05 },
  mpFull: { value: 3, min: 1, max: 20, step: 0.5 },             // 먹이 전체를 다시 맞추는 간격(초)
  mpLost: { value: 4, min: 1, max: 20, step: 0.5 },
};
