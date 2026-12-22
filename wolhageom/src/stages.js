// 월하검 — 스테이지 데이터
// solids [x,y,w,h] 단단한 땅·벽 · beams [x,y,w,기둥없음] 위로만 서는 들보 · cracks [x,y,w,h] 금 간 벽(부술 수 있음)
// chests [x,y,보상] · spikes [x,w,y] · vents [x,주기,시작,y] 불구멍 · shrines [x,y] 산신각 · signs [x,y,안내키]
// enemies [종류,x,y]: fox 여우 · bfox 푸른 여우 · rfox 붉은 여우 대장 · wisp 도깨비불 · lamp 등롱 귀신 · tal 부적 요괴 · ogre 청도깨비 졸개
// boss: 'dok' 도깨비 장수 · 'rep' 저승 검귀 · 'fox' 구미호 여제
// top: 카메라가 올라갈 수 있는 가장 위 y (지붕 길)
const range = (a, b, s) => { const r = []; for (let x = a; x <= b; x += s) r.push(x); return r; };
const cyc = (list, a, b, s, y) => range(a, b, s).map((x, i) => [list[i % list.length], x, y]);
const backRow = (w, skip = []) => [
  ...range(150, w - 60, 190).filter(x => !skip.some(([a, b]) => x > a && x < b)).map(x => ['near_lantern', x]),
  ...range(520, w - 100, 430).filter(x => !skip.some(([a, b]) => x > a && x < b)).map(x => ['near_torii', x]),
  ...range(300, w, 520).filter(x => !skip.some(([a, b]) => x > a && x < b)).map((x, i) => ['near_tree', x, 0, i % 2]),
];

export const STAGES = [
  {
    name: '월광 앞뜰', sub: '第一章', music: 'court', width: 2720, spawn: 40, exit: 2690, top: -110,
    solids: [[0, 192, 900, 40], [700, 162, 110, 30], [980, 192, 1740, 40],
      [1140, 70, 26, 122], [1166, 70, 170, 12],                     // 탑 벽 + 지붕 길
      [1616, 142, 100, 10], [1716, 142, 18, 50]],                   // 숨은 방 천장·오른벽
    beams: [[905, 150, 70], [1078, 128, 44], [1350, 118, 50], [2080, 140, 60], [2160, 112, 50]],
    cracks: [[1598, 142, 18, 50]],
    chests: [[1300, 70, { soul: 40 }], [1666, 192, { sword: 'cheong' }], [2185, 112, { soul: 25 }]],
    spikes: [[600, 48]],
    vents: [[1900, 2.4, 0], [1960, 2.4, 0.8], [2020, 2.4, 1.6]],
    shrines: [[96], [1800]],
    signs: [[220, 150, 'move'], [440, 150, 'atk'], [1060, 104, 'wall'], [1460, 150, 'plunge'], [1560, 118, 'crack'], [2070, 104, 'parry'], [2250, 150, 'clash']],
    far: cyc(['far_pagoda5', 'far_hall', 'far_pagoda3', 'far_bell'], 60, 1300, 150),
    mid: cyc(['mid_hall', 'mid_tree', 'mid_bell', 'mid_shrine', 'mid_pagoda3', 'mid_tree'], 80, 1900, 125),
    back: backRow(2720, [[1100, 1360], [1590, 1740]]),
    enemies: [['fox', 380], ['fox', 520], ['fox', 760, 162], ['wisp', 940, 110], ['tal', 1250, 20], ['lamp', 1440], ['wisp', 1520, 100], ['lamp', 2120], ['tal', 2220, 80]],
    arenas: [{ trigger: 2380, l: 2300, r: 2700, waves: [[['fox', -120], ['fox', 120], ['tal', 0, 110]], [['ogre', 130]], [['rfox', 140], ['wisp', -90, 100]]] }],
  },
  {
    name: '도깨비 마당', sub: '第一章 · 끝', music: 'dok', width: 600, spawn: 80, boss: 'dok', moon: [0.3, 58, 1.3], petals: 500, sky: 'sky_dusk',
    solids: [[0, 192, 600, 40]],
    beams: [[56, 132, 70], [474, 132, 70]],
    far: [['far_hall', 40], ['far_pagoda3', 180], ['far_bell', 330], ['far_pagoda5', 480]],
    mid: [['mid_torii', 90], ['mid_bell', 300], ['mid_torii', 520, 0, 1]],
    back: [['near_lantern', 24], ['near_lantern', 200], ['near_lantern', 400], ['near_lantern', 576], ['near_torii', 300], ['near_tree', 0], ['near_tree', 600, 0, 1]],
  },
  {
    name: '천문 회랑', sub: '第二章', music: 'gates', width: 3000, spawn: 40, exit: 2985, sky: 'sky_dusk', petals: 260, top: -130,
    solids: [[0, 192, 540, 40], [620, 192, 760, 40], [1460, 192, 1540, 40],
      [1100, 60, 24, 132], [1124, 60, 240, 12],                      // 탑 벽 + 지붕
      [1658, 142, 100, 10], [1758, 142, 18, 50]],                    // 숨은 방
    beams: [[548, 150, 64], [1040, 124, 40], [1388, 140, 64], [1960, 130, 60], [2180, 124, 70]],
    cracks: [[1640, 142, 18, 50]],
    chests: [[1340, 60, { tal: 'noe' }], [1708, 192, { sword: 'yeon' }], [2215, 124, { soul: 35 }]],
    spikes: [[1140, 220], [1900, 56], [2240, 56]],
    vents: [[2000, 2.2, 0], [2060, 2.2, 0.7], [2120, 2.2, 1.4]],
    shrines: [[96], [1840], [2935]],
    signs: [[240, 150, 'dodge'], [990, 104, 'wall'], [1500, 150, 'fin']],
    far: cyc(['far_pagoda3', 'far_pagoda5', 'far_bell', 'far_pagoda5', 'far_hall'], 60, 1400, 150),
    mid: cyc(['mid_torii', 'mid_tree', 'mid_pagoda3', 'mid_torii', 'mid_shrine', 'mid_bell', 'mid_hall'], 60, 2100, 115),
    back: [...range(90, 520, 64).map(x => ['near_torii', x]), ...range(1480, 1620, 64).map(x => ['near_torii', x]), ...range(1800, 2960, 96).map(x => ['near_torii', x]),
      ...range(122, 520, 128).map(x => ['near_lantern', x]), ...range(660, 1080, 140).map(x => ['near_lantern', x]), ...range(1830, 2960, 192).map(x => ['near_lantern', x])],
    enemies: [['bfox', 420], ['ogre', 820], ['tal', 700, 90], ['lamp', 960], ['wisp', 1250, 20], ['tal', 1300, 0], ['rfox', 1560], ['ogre', 2000], ['bfox', 1940], ['lamp', 2200], ['tal', 2300, 80], ['wisp', 2380, 100]],
    arenas: [{ trigger: 2560, l: 2480, r: 2880, waves: [[['bfox', -130], ['bfox', 130]], [['ogre', -120], ['tal', 60, 100]], [['tal', -60, 100], ['lamp', 120], ['wisp', 60, 96]], [['rfox', -120], ['ogre', 120]]] }],
  },
  {
    name: '저승 다리', sub: '第二章 · 끝', music: 'duel', width: 560, spawn: 70, boss: 'rep', moon: [0.62, 54, 2.0], petals: 900,
    solids: [[0, 192, 560, 40]],
    beams: [],
    far: [['far_pagoda5', 60], ['far_bell', 280], ['far_pagoda3', 480]],
    mid: [['mid_torii', 70], ['mid_torii', 200], ['mid_torii', 360], ['mid_torii', 490]],
    back: [['near_torii', 40], ['near_torii', 520], ['near_lantern', 140], ['near_lantern', 280], ['near_lantern', 420]],
  },
  {
    name: '월희의 정전', sub: '終章', music: 'boss', width: 560, spawn: 70, boss: 'fox', moon: [0.5, 66, 1.7], petals: 300,
    solids: [[0, 192, 560, 40]],
    beams: [[64, 140, 72], [424, 140, 72]],
    far: [['far_pagoda5', 20], ['far_pagoda3', 120], ['boss_pagoda5', 330], ['far_pagoda5', 470]],
    mid: [['mid_tree', 110], ['boss_hall', 250, 196], ['mid_tree', 390, 0, 1]],
    back: [['near_lantern', 30], ['near_lantern', 190], ['near_lantern', 370], ['near_lantern', 530], ['near_tree', 0], ['near_tree', 560, 0, 1]],
  },
];
