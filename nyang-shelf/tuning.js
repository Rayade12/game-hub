/* 냥냥 선반 - 난이도와 게임 값.
   레벨이 오를수록 고양이 색이 늘고, 색이 하나 늘 때마다 선반도 하나 늡니다.
   레벨 L 의 색 수 = min(maxColors, startColors + floor((L - 1) / levelsPerColor))
   선반 수       = 색 수 + emptyShelves (+ extraEmptyShelves, 레벨이 extraEmptyFromLevel 이상일 때)  */
(function (root) {
  var TUNING = {
    capacity: 4,          // 선반 하나에 앉는 고양이 수
    startColors: 3,       // 레벨 1 의 색 수
    maxColors: 12,        // 색 수 상한 (palette 길이 이하)
    levelsPerColor: 3,    // 이 레벨 수마다 색 하나 추가
    emptyShelves: 2,      // 처음에 비어 있는 선반 수
    extraEmptyFromLevel: 15, // 이 레벨부터 빈 선반을 더 줌 (색이 많아지면 너무 어려워서)
    extraEmptyShelves: 1,    // 그때 더 주는 빈 선반 수
    solverNodeLimit: 250000, // 풀 수 있는 배치인지 확인할 때 살펴볼 최대 상태 수
    maxGenerateTries: 60,
    // 허브에서 열렸을 때: 자고 있는 서버가 깰 때까지 다시 보내는 횟수와 간격 (18 × 5초 = 최대 90초)
    remoteRetries: 18,
    remoteRetryMs: 5000,
    // 고양이 소리 기준값 (2026-11-24 사용자가 들어 보고 정한 소리). 앞으로 조정은 이 값에서 시작합니다.
    sound: {
      volume: 0.32,            // 전체 크기
      pitchLow: 860,           // 첫 색(주황) 목소리 높이 Hz
      pitchStep: 45,           // 색마다 올라가는 높이 Hz (12색 → 860~1355Hz)
      pickVol: 0.26, pickDur: [0.55, 0.7],     // 고양이 들 때 "미야~"
      dropVol: 0.16, dropDur: [0.32, 0.4], dropPitchRatio: 1.15, // 내려놓을 때 "냐앙"
      colorJitter: 0.02,       // 색 소리가 매번 흔들리는 폭 (±2%)
      happy: [1180, 1340],     // 선반 완성 두 번
      no: 700,                 // 못 놓는 곳
      win: [1060, 1200, 1100, 1380], // 레벨 클리어
      // 녹음된 야옹 (2026-11-28 사용자가 준 소리). 있으면 이걸 쓰고, 못 불러오면 아래 만든 소리를 씁니다.
      files: ["sounds/meow-1.mp3", "sounds/meow-2.mp3", "sounds/meow-3.mp3", "sounds/meow-4.mp3", "sounds/meow-5.mp3"],
      clipVol: { pick: 0.55, drop: 0.32, happy: 0.45, no: 0.3, win: 0.42 }, // 녹음 소리 크기
      clipRate: [1.0, 0.02],   // 색마다 빠르기(=높이): 첫 색 1.0배, 색마다 +0.02배 (12색 → 1.0~1.22배)
      dropRate: 1.12, dropMaxDur: 0.4, // 내려놓을 때: 조금 높고 짧게
      // 고양이 들 때 "야-옹~" 모양. [시간 비율, 값]. pitch 는 색 음높이에 곱하는 배수, mouth 는 입 모양 공명 Hz
      yaong: { vol: 0.4, dur: [0.62, 0.74], vibratoHz: 7, vibratoDepth: 0.035, // 끝의 살랑 떨림 빠르기·폭
        pitch: [[0, 0.88], [0.1, 1.12], [0.32, 1.1], [0.46, 1.16], [0.75, 0.92], [1, 0.8]], // 야↗ 옹↘
        mouth: [[0, 2700], [0.12, 1750], [0.34, 1650], [0.55, 950], [1, 720]] }        // 이→아→오→ㅇ
    },
    // 고양이 움직임 박자(초). 고양이마다 이 범위 안에서 다르게 정해집니다.
    art: {
      blinkEvery: [3.5, 7],   // 눈 깜빡이는 간격
      wagEvery: [2.6, 4],     // 꼬리 한 번 흔드는 시간
      // 고양이 그림을 자리보다 몇 배 크게 그릴지. 1.33 이면 옆 고양이와 약 22% 겹치고 70~80% 가 보입니다 (2026-12-16 사용자 요청)
      catScale: 1.33
    },
    // 고양이는 무리마다 털 색·무늬가 다릅니다 (2026-12-16부터 12무리 모두 그림 파일 art/cats2).
    // 아래 outfit/hat/prop/coat 설명은 img 가 없을 때 쓰는 옛 SVG 고양이용입니다.
    // fur: 털 색 · coat: 털 무늬 plain · tabby · tuxedo · patch · spots · socks · point
    // outfit/hat/prop 이름은 index.html 의 outfit-이름 / hat-이름 / prop-이름 그림 부품입니다.
    // mark: 색을 구분하기 어려운 사람을 위한 기호. 옷 가슴에 붙습니다.
    // img: 고양이 그림 파일 (2026-11-28 사용자가 준 그림에서 잘라 냄). 없으면 outfit/hat/prop 로 SVG 고양이를 그림.
    // color: 무리 색 (집 옆 배지·색 기호 배지·색종이), name: 무리 이름
    // 색깔 모드 (왼쪽 위 🎨 버튼): 무리마다 한 가지 색으로 칠한 고양이. palette 같은 순서 자리에 덮어씁니다 (mark 는 palette 것).
    // 그림은 하양이를 칠해 만듦 (references/nyang-shelf-tint-cats.py, art/cats-color). 2026-12-16 사용자 요청
    colorMode: [
      { name: '빨강', color: '#e8413c', img: 'art/cats-color/red-sit.png',    stand: 'art/cats-color/red-stand.png' },
      { name: '파랑', color: '#3a7be0', img: 'art/cats-color/blue-sit.png',   stand: 'art/cats-color/blue-stand.png' },
      { name: '노랑', color: '#f6cf2a', img: 'art/cats-color/yellow-sit.png', stand: 'art/cats-color/yellow-stand.png' },
      { name: '초록', color: '#45b24f', img: 'art/cats-color/green-sit.png',  stand: 'art/cats-color/green-stand.png' },
      { name: '보라', color: '#9a5bd6', img: 'art/cats-color/purple-sit.png', stand: 'art/cats-color/purple-stand.png' },
      { name: '주황', color: '#f5892a', img: 'art/cats-color/orange-sit.png', stand: 'art/cats-color/orange-stand.png' },
      { name: '핑크', color: '#f37fb4', img: 'art/cats-color/pink-sit.png',   stand: 'art/cats-color/pink-stand.png' },
      { name: '검정', color: '#3b3640', img: 'art/cats-color/black-sit.png',  stand: 'art/cats-color/black-stand.png' },
      { name: '하양', color: '#fbf7f0', img: 'art/cats-color/white-sit.png',  stand: 'art/cats-color/white-stand.png' },
      { name: '남색', color: '#2c3f8f', img: 'art/cats-color/navy-sit.png',   stand: 'art/cats-color/navy-stand.png' },
      { name: '하늘', color: '#7fcbf0', img: 'art/cats-color/sky-sit.png',    stand: 'art/cats-color/sky-stand.png' },
      { name: '갈색', color: '#9a6436', img: 'art/cats-color/brown-sit.png',  stand: 'art/cats-color/brown-stand.png' }
    ],
    // stand: 들렸을 때(선반을 눌렀을 때) 일어선 그림. img 는 평소 앉은 그림 (2026-12-16 사용자가 준 그림, art/cats2)
    palette: [
      { name: '갈색이', color: '#9c6b3f', mark: '●', img: 'art/cats2/brown-sit.png',  stand: 'art/cats2/brown-stand.png',  fur: '#9c6b3f' },
      { name: '치즈',   color: '#f5992e', mark: '▲', img: 'art/cats2/orange-sit.png', stand: 'art/cats2/orange-stand.png', fur: '#f5992e' },
      { name: '회색이', color: '#a7adb5', mark: '♥', img: 'art/cats2/grey-sit.png',   stand: 'art/cats2/grey-stand.png',   fur: '#a7adb5' },
      { name: '크림',   color: '#f3d9a6', mark: '■', img: 'art/cats2/cream-sit.png',  stand: 'art/cats2/cream-stand.png',  fur: '#f3d9a6' },
      { name: '턱시도', color: '#6b6470', mark: '★', img: 'art/cats2/black-sit.png',  stand: 'art/cats2/black-stand.png',  fur: '#2f2a2e' },
      { name: '하양이', color: '#fbf7f0', mark: '◆', img: 'art/cats2/white-sit.png',  stand: 'art/cats2/white-stand.png',  fur: '#fbf7f0' },
      { name: '삼색이', color: '#e07a4a', mark: '✚', img: 'art/cats2/calico-sit.png', stand: 'art/cats2/calico-stand.png', fur: '#e07a4a' },
      { name: '샴',     color: '#e8d6bd', mark: '▼', img: 'art/cats2/siamese-sit.png', stand: 'art/cats2/siamese-stand.png', fur: '#e8d6bd' },
      { name: '러블',   color: '#8c97a8', mark: '◐', img: 'art/cats2/blue-sit.png',    stand: 'art/cats2/blue-stand.png',    fur: '#8c97a8' },
      { name: '젖소',   color: '#dcdcdc', mark: '♣', img: 'art/cats2/cow-sit.png',     stand: 'art/cats2/cow-stand.png',     fur: '#f4f4f4' },
      { name: '초코',   color: '#7a4a33', mark: '☾', img: 'art/cats2/choco-sit.png',   stand: 'art/cats2/choco-stand.png',   fur: '#5a3424' },
      { name: '벵갈',   color: '#d9a24a', mark: '✿', img: 'art/cats2/bengal-sit.png',  stand: 'art/cats2/bengal-stand.png',  fur: '#d9a24a' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = TUNING;
  else root.TUNING = TUNING;
})(this);
