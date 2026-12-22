// 월하검 — 스테이지 데이터
// solids: [x,y,w,h] 단단한 땅 · beams: [x,y,w] 위로만 서는 들보 · far/mid: 원경·중경 소품(시차 0.3/0.55) · back: 플레이어 뒤 · fore: 전경 실루엣
const range = (a, b, s) => { const r = []; for (let x = a; x <= b; x += s) r.push(x); return r; };
export const STAGES = [
  {
    name: '월광 앞뜰', sub: '第一章', music: 'court', width: 1700, spawn: 40, exit: 1664,
    solids: [[0, 192, 620, 40], [700, 192, 1000, 40], [380, 172, 120, 20], [1000, 168, 140, 24]],
    beams: [[632, 150, 56], [820, 140, 70], [900, 112, 60], [1250, 138, 80]],
    far: [['far_pagoda5', 80], ['far_hall', 250], ['far_pagoda3', 410], ['far_bell', 540], ['far_pagoda5', 690], ['far_hall', 830]],
    mid: [['mid_hall', 110], ['mid_tree', 230], ['mid_bell', 350], ['mid_shrine', 470], ['mid_pagoda3', 610], ['mid_tree', 740, 0, 1], ['mid_hall', 890], ['mid_tree', 1010], ['mid_shrine', 1130, 0, 1]],
    back: [['near_tree', 250], ['near_lantern', 150], ['near_lantern', 330], ['near_torii', 560], ['near_lantern', 760], ['near_lantern', 960], ['near_torii', 1190], ['near_tree', 1420, 0, 1], ['near_lantern', 1540], ['near_torii', 1660]],
    enemies: [['fox', 300], ['fox', 560], ['wisp', 880, 90], ['fox', 1070, 168], ['wisp', 1180, 100]],
    arenas: [{ trigger: 1330, l: 1250, r: 1650, waves: [[['fox', -130], ['fox', 130]], [['wisp', -90, 110], ['fox', 150], ['wisp', 90, 96]]] }],
  },
  {
    name: '천문 회랑', sub: '第二章', music: 'gates', width: 1900, spawn: 40, exit: 1864, sky: 'sky_dusk', petals: 260,
    solids: [[0, 192, 560, 40], [650, 192, 520, 40], [1270, 192, 630, 40], [820, 170, 100, 22]],
    beams: [[577, 150, 56], [1180, 148, 46], [1236, 122, 44], [1010, 132, 70]],
    far: [['far_pagoda3', 60], ['far_pagoda5', 220], ['far_bell', 360], ['far_pagoda5', 520], ['far_hall', 700], ['far_pagoda3', 860]],
    mid: [['mid_torii', 60], ['mid_tree', 150], ['mid_pagoda3', 300], ['mid_torii', 420], ['mid_shrine', 520], ['mid_tree', 640, 0, 1], ['mid_bell', 780], ['mid_torii', 900], ['mid_hall', 1060], ['mid_tree', 1200]],
    back: [...range(90, 540, 64).map(x => ['near_torii', x]), ...range(680, 1150, 64).map(x => ['near_torii', x]), ...range(1300, 1860, 64).map(x => ['near_torii', x]),
      ...range(122, 540, 128).map(x => ['near_lantern', x]), ...range(712, 1150, 128).map(x => ['near_lantern', x]), ...range(1332, 1860, 128).map(x => ['near_lantern', x])],
    enemies: [['bfox', 400], ['fox', 720], ['wisp', 760, 90], ['bfox', 990], ['wisp', 1100, 80], ['fox', 1400]],
    arenas: [{ trigger: 1560, l: 1480, r: 1880, waves: [[['bfox', -120], ['fox', 120]], [['wisp', -80, 100], ['bfox', 140], ['wisp', 80, 96]], [['bfox', -130], ['bfox', 130]]] }],
  },
  {
    name: '월희의 정전', sub: '終章', music: 'boss', width: 560, spawn: 70, boss: true, moon: [0.5, 66, 1.7], petals: 300,
    solids: [[0, 192, 560, 40]],
    beams: [[64, 140, 72], [424, 140, 72]],
    far: [['far_pagoda5', 20], ['far_pagoda3', 120], ['boss_pagoda5', 330], ['far_pagoda5', 470]],
    mid: [['mid_tree', 110], ['boss_hall', 250, 196], ['mid_tree', 390, 0, 1]],
    back: [['near_lantern', 30], ['near_lantern', 190], ['near_lantern', 370], ['near_lantern', 530], ['near_tree', 0], ['near_tree', 560, 0, 1]],
  },
];
