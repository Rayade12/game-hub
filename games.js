/**
 * 게임 목록. 새 게임은 여기에 한 줄(객체 하나)만 추가하면 카드가 생깁니다.
 *
 * - title: 카드 제목
 * - url:   게임 주소. 비워 두면("") "준비 중" 카드로 표시됩니다.
 * - icon:  카드 아이콘 (이모지)
 * - tags:  짧은 태그 2~3개
 * - color: 카드 강조색
 * - login: true 이면 허브에서 로그인한 상태를 게임에 넘겨줍니다 (#hub_login=토큰).
 *          게임 쪽에도 이 토큰을 받는 코드가 있어야 합니다.
 */

/** 허브 구글 로그인 설정. 영웅의 시작과 같은 클라이언트 ID 를 씁니다. */
window.HUB = {
  googleClientId: "312597021862-upe1hmvfi8h5aqpe074j8l9k2tkifm7u.apps.googleusercontent.com",
};

window.GAMES = [
  {
    title: "냥냥 선반",
    url: "./nyang-shelf/", // 허브 아이디로 저장 (Firebase nyangshelf), 예전 서버 기록은 한 번 가져옴
    icon: "🐱",
    tags: ["퍼즐", "색 맞추기"],
    color: "#f08bb0",
    login: true,
  },
  {
    title: "원형 점 잇기",
    url: "https://circle-link-dssn.onrender.com",
    icon: "⭕",
    tags: ["퍼즐", "선 긋기"],
    color: "#4fc3d9",
    login: true,
  },
  {
    title: "별빛 대장간",
    url: "https://starforge-smithy.onrender.com",
    icon: "🔨",
    tags: ["강화", "수집"],
    color: "#9a7bff",
    login: true,
  },
  {
    title: "냥병대: 인형 사냥단",
    url: "./nyang-squad/",
    icon: "🐾",
    tags: ["슈팅", "파밍"],
    color: "#e9a35f",
    login: true, // 허브 아이디로 저장 (Firebase nyangsquad)
  },
  {
    title: "냥썰매 대발사",
    url: "./nyang-sled/",
    icon: "🛷",
    tags: ["발사", "썰매"],
    color: "#5fb3f0",
    login: true, // 허브 아이디로 저장 (Firebase nyangsled)
  },
  {
    title: "냥따먹기",
    url: "./nyang-land/",
    icon: "😺",
    tags: ["땅따먹기", "대결"],
    color: "#ffb347",
    login: true, // 허브 아이디로 저장 (Firebase nyangland)
  },
  {
    title: "영웅 아카데미",
    url: "./hero-academy/",
    icon: "🎓",
    tags: ["고양이 카드", "사냥"],
    color: "#6fcf7f",
    login: true, // 허브 아이디로 저장 (Firebase heroacademy)
  },
  {
    title: "용뱀 대전",
    url: "./snake-dragon/",
    icon: "🐉",
    tags: ["온라인 대결", "뱀·용"],
    color: "#3fae8f",
    login: true, // 허브 아이디로 저장 (Firebase snakedragon), 온라인 대결 (Realtime Database snakeLobby, snakeRooms)
  },
  {
    title: "강변 스프린트",
    url: "./riverside-sprint/",
    icon: "🏎️",
    tags: ["레이싱", "추월"],
    color: "#e5484d",
    login: true, // 허브 아이디로 저장 (Firebase riversidesprint)
  },
  {
    title: "용의 결투",
    url: "./dragon-clash/",
    icon: "🐲",
    tags: ["온라인 대결", "가위바위보"],
    color: "#f59b2a",
    login: true, // 온라인 1:1 대결 (Realtime Database clashLobby, clashRooms), 저장 기록 없음
  },
];
