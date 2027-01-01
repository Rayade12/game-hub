// PROTOTYPE - NOT FOR PRODUCTION
// Question: 5초 안에 고르는 불꽃·방패·칼 심리전이 계속 다시 하고 싶을 만큼 재미있는가?
// Date: 2027-01-01
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // 점검용 시드. 실제 플레이는 판마다 새 시드를 쓴다 (?seed= 로 고정 가능)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  max_hp: { value: 5, min: 1, max: 10, step: 1 },           // 양쪽 체력 칸
  pick_time: { value: 5, min: 2, max: 10, step: 0.5 },      // 선택 시간(초)
  hit_damage: { value: 1, min: 1, max: 3, step: 1 },        // 졌을 때 잃는 체력
  timeout_damage: { value: 1, min: 0, max: 3, step: 1 },    // 시간 초과 때 잃는 체력
  ai_random_rounds: { value: 3, min: 0, max: 10, step: 1 }, // AI가 무작위로만 내는 첫 턴 수
  ai_read_chance: { value: 0.45, min: 0, max: 1, step: 0.05 }, // 그 뒤 내 버릇을 노릴 확률
  ai_memory: { value: 6, min: 2, max: 20, step: 1 },        // AI가 기억하는 내 최근 선택 수
  ready_time: { value: 0.9, min: 0.2, max: 3, step: 0.1 },  // 턴 시작 표시(초)
  lock_time: { value: 0.45, min: 0, max: 2, step: 0.05 },   // 고른 뒤 공개까지(초)
  reveal_time: { value: 0.95, min: 0.3, max: 3, step: 0.05 }, // 기술 공개(초)
  clash_time: { value: 1.35, min: 0.5, max: 4, step: 0.05 }, // 충돌과 피격(초)
  end_time: { value: 1.3, min: 0, max: 4, step: 0.1 },      // 마지막 일격 뒤 결과까지(초)
  net_wait: { value: 8, min: 3, max: 30, step: 1 },        // 온라인: 내 선택 뒤 상대를 더 기다리는 시간(초)
  gone_grace: { value: 6, min: 0, max: 30, step: 1 },       // 온라인: 끊긴 상대가 돌아올 시간(초)
  shake: { value: 8, min: 0, max: 9, step: 1 },             // 화면 흔들림(px)
};
