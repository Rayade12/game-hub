// PROTOTYPE - NOT FOR PRODUCTION
// Question: 묵직한 차로 앞차 바람길을 타고 아슬하게 추월하는 경주가 다시 하고 싶게 만드는가?
// Date: 2026-12-30
// The place: everything about how the road and its surroundings look, and nothing about driving.
// To change the road, change this file (and put pictures in assets/). Colours that come in pairs
// are [at the start, later on]; config.js says where along the course the change happens.
'use strict';
window.SCENE = {
  name: '눈 내린 서울 밤길',

  // Pictures are optional: null keeps the drawn version. A picture that fails to load changes nothing.
  // They need the game opened from a web address (the hub, a local server), not a double-clicked file.
  images: {
    road: null,      // 'assets/road.jpg': bare road surface from straight above, seamless square, no lane lines
    sky: null,       // 'assets/sky.jpg': wide night sky and skyline, 2:1, horizon at the very bottom
    buildings: null, // 'assets/buildings.jpg': one wall of lit windows, seamless square, eight floors
    trees: null,     // 'assets/trees.png': four snowy trees side by side, equal widths, transparent
  },

  road: { asphalt: '#565c66', line: '#f3f5f4', centre: '#efb92e', snow: [0.72, 0.77, 0.86], lampPool: [1, 0.74, 0.42] },

  land: { // strips from the road outwards
    snow: [0xe6ebf5, 0xdfe6f2, 0xd5deee, 0xcbd6ea], pavement: [0xc9d0dc, 0xbfc7d4], bank: [0x3a4a60, 0x2c3b52], rock: 0x5b5a66,
    kerbSnow: [0xe9eef7, 0xe6ebf5, 0xdde4f0], water: 0x16263f,
  },

  trees: { bark: 0x453d4a, frost: 0xe9eef8, pines: [0x24424a, 0x2a4b50, 0x203a45], pineSnow: 0xf2f6ff },

  city: {
    walls: [0xd9d4d6, 0xc9ccd6, 0xbfc8d4, 0xd6cbc4, 0xc6ccc6], glass: [0x9fb4c4, 0x8ea6b8, 0xaeb8c2, 0x849cb0], lit: [0.46, 0.36], // share of windows lit: flats, offices
    windows: ['#ffc878', '#ffdca4', '#ffb35c', '#fff0d2', '#cfe2ff'],
    neon: [['노래방', '#ff4fa0'], ['약국', '#38e08a'], ['치킨', '#ffae3a'], ['분식', '#ff5b45'], ['커피', '#ffd9a0'], ['PC방', '#4fb4ff'], ['호프', '#ffd23c'], ['24시', '#7dffea']],
    bridgeLights: [0x4f8dff, 0x9a6bff],
  },

  sky: {
    start: [[0, '#080c26'], [0.4, '#151b48'], [0.7, '#33306e'], [0.88, '#6a4580'], [0.96, '#a2607c'], [1, '#c98078']], // the last glow of evening
    later: [[0, '#050a1c'], [0.45, '#0b1d44'], [0.75, '#183a70'], [0.93, '#33588c'], [1, '#54729c']],
    clouds: [['14,16,44', '70,58,110', '176,104,120'], ['8,18,44', '40,72,122', '84,104,146']], // back, belly, belly near the glow
    glow: ['226,120,96', '120,140,185'], ridges: [['#2b2b58', '#1d2046', '#121633'], ['#1b3259', '#122745', '#0c1a33']],
    stars: 420, skyline: true, tower: true,
  },

  light: {
    fog: [0x4b4672, 0x24405f], moon: [0xb7b0ea, 0x9dbcff], sky: [0x7d7fb8, 0x6883b0], ground: [0x3a3650, 0x28303f],
    snowGlow: [0x26223c, 0x18263e], air: [0xb4a8cc, 0x8fa4c8], tunnel: 0x4a3d2a, tunnelLamp: 0xffd9a0, lamp: 0xffbd78, headlight: 0xfff1d8, moonDir: [-0.55, 0.8, 0.3],
  },

  signs: {
    overpass: ['한강대교 2.5km', null, '남산터널 700m'], first: ['시청\n종로', '강변북로\n남산터널'], second: ['용산\n1km', '한강대교\n직진'],
    tunnel: '남산터널', beforeTunnel: '남산터널\n전조등', bridge: '한강대교\n횡풍', hill: ['굽은 길\n1.8km', '북악산길\n정상'],
  },
};

/** Loads one of SCENE.images and hands it over; does nothing while it is null or cannot be used. */
function scenePicture(name, use) {
  const src = SCENE.images[name]; if (!src || !/^https?:$/.test(location.protocol)) return;
  const i = new Image(); i.onload = () => use(i); i.onerror = () => console.warn('그림을 불러오지 못함:', src); i.src = src;
}
