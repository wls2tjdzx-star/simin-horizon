// 부서지는 것들: 석탑, 돌담, 장독, 정자, 돌등, 소나무, 바위, 산문. 조각마다 따로 튀어 구르고, 새 판이 열리면 제자리로 돌아온다.
import * as THREE from '../vendor/three.module.min.js';
import { ARENA, waterAt, seeded, noise, groundOf, clamp, smooth, rnd, toon, shape, stone, plots } from './util.js';
import { PLAN, SPREAD, landAt, ORG } from './wilds.js';

/** land: lands.js의 한 지역. 조금씩 나누어 지을 수 있게 yield로 쉰다. 다 지으면 다루는 손잡이를 돌려준다. */
export function* createRuins(root, Q, on, land) {
  const groundAt = groundOf(land.id), { pond: POND, tombs: TOMBS, yards: YARDS } = land; const scene = new THREE.Group(); scene.visible = false; root.add(scene);
  // 산맥 밖의 작은 마을 셋과 산채들도 함께 짓는다
  const plan = PLAN[land.id], by = (list, off) => list.flatMap(([x, z]) => off.map(([a, b, ...o]) => [x + a, z + b, ...o])); land = { ...land, houses: [...land.houses, ...by(plan.sites, [[-13, -3, -1.2], [13, -5, 1.3], [1, 17, 0.1]])], lamps: [...land.lamps, ...by(plan.sites, [[-5, -9], [5, -10]])], jars: [...land.jars, ...by(plan.sites, [[9, 13]]), ...by(plan.camps, [[7, 7]])], ricks: [...land.ricks, ...by(plan.sites, [[-9, 14]])], totems: [...land.totems, ...by(plan.sites, [[-3.5, -14, '#8a5b3c'], [3.5, -14, '#a05a3a']])] };
  const r = seeded(7), list = [], moving = [], rock = toon('#ffffff', { vertexColors: true }), red = toon('#9c3b2c'), teal = toon('#2f7a6b'), tile = toon('#3c4247', { side: THREE.DoubleSide }), wood = toon('#6d4a34'), cream = toon('#dcc9a0'), clay = toon('#6b3f2c'), lid = toon('#4c2d22');
  const at = (x, z, turn = 0, tilt = 0) => { const g = new THREE.Group(); g.position.set(x, groundAt(x, z), z); g.rotation.set(0, turn, tilt); scene.add(g); return g; };
  /** 부서지는 것 하나. r: 둘레, h: 높이, hp: 버티는 힘, stuff: 무엇으로 되었나. */
  const add = (g, o) => { const pieces = (o.pieces ?? g.children).map((m) => ({ m, p: m.position.clone(), q: m.quaternion.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), t: 0 })); const it = { g, x: g.position.x, z: g.position.z, r: 1, h: 3, hp: 1, stuff: 'stone', ...o, pieces, alive: true, cool: 0 }; it.full = it.hp; if (!it.burst) it.whole = fuse(g, pieces); list.push(it); return it; };
  /** 멀쩡할 때는 재질마다 한 덩어리로 합쳐 그린다. 부서질 때만 조각을 꺼낸다. */
  const fuse = (g, pieces) => {
    const by = new Map(), back = new THREE.Matrix4(), M = new THREE.Matrix4(); g.updateMatrixWorld(true); back.copy(g.matrixWorld).invert();
    g.traverse((m) => { if (!m.isMesh) return; const q = by.get(m.material) ?? { parts: [], cast: false }; q.cast ||= m.castShadow; const f = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); f.applyMatrix4(M.multiplyMatrices(back, m.matrixWorld)); q.parts.push(f); by.set(m.material, q); });
    const whole = new THREE.Group(); for (const [mat, q] of by) { const out = new THREE.BufferGeometry(); for (const n of mat.vertexColors ? ['position', 'normal', 'color'] : ['position', 'normal']) { const all = new Float32Array(q.parts.reduce((a, f) => a + f.attributes[n].array.length, 0)); let at = 0; for (const f of q.parts) { all.set(f.attributes[n].array, at); at += f.attributes[n].array.length; } out.setAttribute(n, new THREE.BufferAttribute(all, 3)); } const m = new THREE.Mesh(out, mat); m.castShadow = q.cast; whole.add(m); }
    g.add(whole); for (const p of pieces) p.m.visible = false; return whole;
  };

  // 석탑: 층층이 쌓인 돌
  for (const [x, z, n] of land.pagodas) { yield;
    const g = at(x, z, r() * 3); let y = 0.35; stone(new THREE.BoxGeometry(3.6, 0.8, 3.6, 3, 1, 3), g, { at: [0, y, 0], amp: 0.09, line: 0.04, mat: rock });
    for (let i = 0; i < n; i++) { const s = 1 - i * 0.15; stone(new THREE.BoxGeometry(1.9 * s, 1.15, 1.9 * s, 2, 2, 2), g, { at: [0, y + 0.95, 0], amp: 0.06, line: 0.04, mat: rock, seed: i }); stone(new THREE.CylinderGeometry(1.35 * s, 2.0 * s, 0.42, 4, 1).rotateY(Math.PI / 4), g, { at: [0, y + 1.7, 0], amp: 0.05, line: 0.04, mat: rock, seed: i + 4, moss: 0.3 }); y += 1.55; }
    stone(new THREE.SphereGeometry(0.32, 8, 6), g, { at: [0, y + 0.75, 0], amp: 0.04, line: 0.03, mat: rock }); add(g, { r: 1.9, h: y + 1, hp: 3, name: '석탑' });
  }
  // 돌담: 기와를 얹은 토막들
  for (const [x, z, a] of land.walls) { yield;
    const g = at(x, z, a); for (let i = 0; i < 6; i++) stone(new THREE.BoxGeometry(1.76, 0.88, 0.95, 2, 1, 1), g, { at: [(i % 3 - 1) * 1.72, i < 3 ? 0.38 : 1.22, 0], amp: 0.12, freq: 1.1, line: 0.035, mat: rock, tint: i % 2 ? '#a4967c' : '#978a72', seed: x + i });
    for (const s of [-1, 0, 1]) shape(new THREE.CylinderGeometry(0.12, 0.85, 0.5, 4, 1).rotateY(Math.PI / 4).scale(1.35, 1, 0.95), tile, g, { at: [s * 1.7, 1.92, 0], line: 0.03 }); add(g, { r: 2.3, h: 2.4, hp: 1, name: '돌담' });
  }
  // 장독대: 깨면 약술이 나온다
  for (const [x, z] of land.jars) { yield;
    const g = at(x, z, r() * 6); for (const [i, [a, b, s]] of [[0, 0, 1], [1.25, 0.3, 0.75], [-0.9, 0.95, 0.62], [0.5, -1.2, 0.55]].entries()) { const j = new THREE.Group(); j.position.set(a, 0, b); j.scale.setScalar(s); g.add(j); shape(new THREE.LatheGeometry([[0.38, 0], [0.62, 0.35], [0.7, 0.8], [0.56, 1.25], [0.44, 1.4], [0.5, 1.5]].map((p) => new THREE.Vector2(...p)), 14), clay, j, { line: 0.03 }); shape(new THREE.CylinderGeometry(0.28, 0.58, 0.16, 14), lid, j, { at: [0, 1.56, 0], line: 0.025, cast: i < 1 }); }
    add(g, { r: 1.5, h: 1.7, hp: 1, stuff: 'clay', name: '장독', heal: 8 });
  }
  // 돌등과 길가의 작은 장승
  for (const [x, z] of land.lamps) { yield; const g = at(x, z, 0, x > 0 ? 0.1 : -0.04), S = (geo, y) => stone(geo, g, { at: [0, y, 0], amp: 0.06, line: 0.03, mat: rock }); S(new THREE.BoxGeometry(1.2, 0.5, 1.2, 2, 1, 2), 0.25); S(new THREE.CylinderGeometry(0.25, 0.32, 1.4, 8, 2), 1.2); S(new THREE.BoxGeometry(0.9, 0.8, 0.9, 2, 2, 2), 2.2); S(new THREE.CylinderGeometry(0.15, 1, 0.6, 8, 1), 2.9); add(g, { r: 0.8, h: 3.2, hp: 1, name: '돌등' }); }
  for (const [x, z, col] of land.totems) { yield;
    const g = at(x, z, Math.PI + (r() - 0.5), 0.08 * Math.sign(x)), m = toon(col); shape(new THREE.CylinderGeometry(0.3, 0.36, 3.2, 9), m, g, { at: [0, 1.6, 0], line: 0.03 }); shape(new THREE.CylinderGeometry(0.2, 0.52, 0.6, 9), tile, g, { at: [0, 3.35, 0], line: 0.03 });
    for (const s of [-1, 1]) { shape(new THREE.SphereGeometry(0.12, 8, 6), cream, g, { at: [s * 0.14, 2.75, -0.28], line: 0.02 }); shape(new THREE.SphereGeometry(0.05, 6, 5), tile, g, { at: [s * 0.14, 2.75, -0.39] }); } shape(new THREE.ConeGeometry(0.1, 0.42, 5), m, g, { at: [0, 2.5, -0.34], line: 0.02 }); shape(new THREE.BoxGeometry(0.36, 0.1, 0.1), cream, g, { at: [0, 2.18, -0.32], line: 0.02 }); add(g, { r: 0.6, h: 3.6, hp: 1, stuff: 'wood', name: '나무 장승' });
  }
  // 처마가 들린 기와지붕을 네 쪽으로 나누어 만든다
  const roof = (into, W, D, tall, broken, y) => { for (const [i0, i1] of [[0, 6], [6, 12], [12, 18], [18, 24]]) for (const side of [-1, 1]) { const rp = [], n = 6; for (let i = i0; i < i1; i++) for (let j = 0; j < 5; j++) { if (broken && i > 20 && noise(i * 3, j * 3 + side) > 0.45) continue; const V = (a, b) => { const u = (a / 24) * 2 - 1, v = b / 5, drop = broken && u > 0.62 ? (u - 0.62) * 4 : 0; return [u * W * (1 - 0.06 * (1 - v)), tall - tall * 0.68 * v ** 0.72 + tall * 0.28 * Math.abs(u) ** 3 + 0.14 * (a % 2) - drop * (0.6 + noise(a, b)), side * v * D]; }, a = V(i, j), b = V(i, j + 1), c = V(i + 1, j), d = V(i + 1, j + 1); rp.push(...a, ...b, ...c, ...b, ...d, ...c); } if (rp.length < n) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals(); shape(g, tile, into, { at: [c.x, c.y + y, c.z] }); } };
  // 산문(일주문)
  if (land.gate) {
    const g = at(...land.gate); for (const x of [-5, 5]) { stone(new THREE.CylinderGeometry(1, 1.2, 0.9, 10, 1), g, { at: [x, 0.45, 0], amp: 0.08, line: 0.04, mat: rock }); shape(new THREE.CylinderGeometry(0.5, 0.58, 7, 12), red, g, { at: [x, 4.3, 0], line: 0.04 }); }
    shape(new THREE.BoxGeometry(12.6, 0.7, 0.7), teal, g, { at: [0, 7.6, 0], line: 0.04 }); shape(new THREE.BoxGeometry(13.4, 0.32, 1.1), red, g, { at: [0, 8.15, 0], line: 0.03 }); for (let i = -5; i <= 5; i++) shape(new THREE.BoxGeometry(0.5, 0.7, 1.7), i % 2 ? teal : cream, g, { at: [i * 1.15, 8.65, 0], line: 0.025, cast: false });
    shape(new THREE.BoxGeometry(3.4, 1.4, 0.2), wood, g, { at: [0, 7.5, -0.6], line: 0.04 }); roof(g, 9, 3.6, 3.4, true, 8.8); shape(new THREE.BoxGeometry(12.4, 0.5, 0.5), tile, g, { at: [-1.6, 12.35, 0], line: 0.04 }); add(g, { r: 6, h: 12, hp: 5, stuff: 'wood', name: '산문', big: true });
  }
  // 정자
  for (const [px, pz, turn] of land.pavilions) { yield; const g = at(px, pz, turn); stone(new THREE.BoxGeometry(8, 0.7, 7, 4, 1, 4), g, { at: [0, 0.35, 0], amp: 0.1, line: 0.04, mat: rock }); for (const x of [-3, 3]) for (const z of [-2.5, 2.5]) shape(new THREE.CylinderGeometry(0.25, 0.28, 3.8, 9), red, g, { at: [x, 2.6, z], line: 0.03 }); for (const z of [-2.5, 2.5]) shape(new THREE.BoxGeometry(7, 0.4, 0.4), teal, g, { at: [0, 4.6, z], line: 0.03 }); roof(g, 5.2, 4.4, 2.8, false, 4.7); shape(new THREE.BoxGeometry(7, 0.4, 0.4), tile, g, { at: [0, 7.55, 0], line: 0.03 }); add(g, { r: 4.2, h: 7.5, hp: 3, stuff: 'wood', name: '정자', big: true }); }
  // 절터의 금당
  for (const [hx, hz, ht] of land.halls) { yield; const g = at(hx, hz, ht); stone(new THREE.BoxGeometry(17, 1, 12, 6, 1, 5), g, { at: [0, 0.4, 0], amp: 0.12, line: 0.05, mat: rock }); for (const x of [-6.6, -2.2, 2.2, 6.6]) for (const z of [-4.2, 4.2]) shape(new THREE.CylinderGeometry(0.42, 0.48, 5, 10), red, g, { at: [x, 3.4, z], line: 0.04 }); for (const x of [-4.4, 0, 4.4]) shape(new THREE.BoxGeometry(3.6, 4, 0.25), x ? cream : wood, g, { at: [x, 3, -3.9], line: 0.04 }); for (const z of [-4.2, 4.2]) { shape(new THREE.BoxGeometry(15, 0.6, 0.6), teal, g, { at: [0, 6.1, z], line: 0.04 }); for (let i = -4; i <= 4; i++) shape(new THREE.BoxGeometry(0.5, 0.6, 1.2), i % 2 ? cream : teal, g, { at: [i * 1.7, 6.7, z], cast: false }); } stone(new THREE.SphereGeometry(1.5, 12, 9).scale(1, 1.25, 0.9), g, { at: [0, 2.6, 0.5], amp: 0.1, line: 0.05, mat: rock, moss: 0.8 }); stone(new THREE.SphereGeometry(0.85, 12, 9), g, { at: [0, 4.9, 0.4], amp: 0.05, line: 0.05, mat: rock, moss: 0.9 }); roof(g, 10.5, 7.8, 4.4, false, 7); shape(new THREE.BoxGeometry(14, 0.6, 0.6), tile, g, { at: [0, 11.5, 0], line: 0.04 }); add(g, { r: 7.5, h: 11, hp: 6, stuff: 'wood', name: '금당', big: true }); }
  // 마을: 초가집, 우물, 볏가리
  const thatch = toon('#c49a50'), mud = toon('#c7a878'), paperM = toon('#efe6d0');
  for (const [x, z, turn] of land.houses) { yield;
    const g = at(x, z, turn); stone(new THREE.BoxGeometry(8, 0.5, 5.6, 4, 1, 3), g, { at: [0, 0.2, 0], amp: 0.1, line: 0.04, mat: rock }); for (const s of [-1, 1]) { shape(new THREE.BoxGeometry(6.6, 2.5, 0.25), mud, g, { at: [0, 1.7, s * 2], line: 0.04 }); shape(new THREE.BoxGeometry(0.25, 2.5, 4), mud, g, { at: [s * 3.3, 1.7, 0], line: 0.04 }); shape(new THREE.BoxGeometry(1.1, 1.8, 0.12), paperM, g, { at: [s * 1.5, 1.6, -2.18], line: 0.035 }); shape(new THREE.BoxGeometry(1.1, 0.08, 0.05), wood, g, { at: [s * 1.5, 1.7, -2.27] }); for (const q of [-1, 1]) shape(new THREE.CylinderGeometry(0.14, 0.16, 2.7, 7), wood, g, { at: [s * 3.4, 1.7, q * 2.2], line: 0.03 }); }
    for (const s of [-1, 1]) { shape(new THREE.SphereGeometry(1, 12, 8, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, 0, Math.PI / 2).scale(5, 2.5, 3.7), thatch, g, { at: [s * 0.02, 2.75, 0], line: 0.06 }); shape(new THREE.TorusGeometry(1, 0.05, 5, 16, Math.PI).scale(3.75, 2.6, 1).rotateY(Math.PI / 2), wood, g, { at: [s * 1.7, 2.7, 0], cast: false }); } add(g, { r: 4, h: 5, hp: 3, stuff: 'wood', name: '초가', big: true });
  }
  if (land.well) { const g = at(...land.well); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; stone(new THREE.BoxGeometry(0.95, 1, 0.6), g, { at: [Math.cos(a) * 1.3, 0.45, Math.sin(a) * 1.3], rot: [0, -a + Math.PI / 2, 0], amp: 0.08, line: 0.035, mat: rock, seed: i }); } shape(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 14), tile, g, { at: [0, 0.5, 0] }); for (const s of [-1, 1]) shape(new THREE.CylinderGeometry(0.1, 0.12, 2.8, 6), wood, g, { at: [s * 1.5, 1.4, 0], line: 0.03 }); shape(new THREE.BoxGeometry(3.6, 0.18, 0.18), wood, g, { at: [0, 2.8, 0], line: 0.03 }); add(g, { r: 1.7, h: 3, hp: 2, name: '우물' }); }
  for (const [x, z] of land.ricks) { yield; const g = at(x, z, r() * 6); for (let i = 0; i < 3; i++) shape(new THREE.CylinderGeometry(1.2 - i * 0.35, 1.5 - i * 0.3, 1.15, 10), thatch, g, { at: [0, 0.6 + i * 1.05, 0], line: 0.045 }); shape(new THREE.ConeGeometry(0.75, 1.1, 10), wood, g, { at: [0, 3.9, 0], line: 0.04 }); add(g, { r: 1.5, h: 4.2, hp: 1, stuff: 'wood', name: '볏가리' }); }
  // 서낭당 돌무더기와 솟대: 고개로 가는 길을 알려 준다
  const cairn = (x, z, s) => { const g = at(x, z, r() * 6); for (let i = 0; i < 11; i++) { const a = i * 2.4, k = i < 6 ? 1.15 : i < 9 ? 0.6 : 0.1; stone(new THREE.IcosahedronGeometry(s * (i < 6 ? 0.72 : i < 9 ? 0.56 : 0.42), 1), g, { at: [Math.cos(a) * k * s, s * (i < 6 ? 0.35 : i < 9 ? 1.05 : 1.6 + (i - 9) * 0.45), Math.sin(a) * k * s], amp: 0.16 * s, freq: 1.2 / s, line: 0.035, mat: rock, seed: i * 3 + x }); } add(g, { r: 1.7 * s, h: 2.4 * s, hp: 2, name: '돌무더기' }); };
  for (const c of land.cairns) { yield; cairn(...c); }
  const flags = ['#b3322a', '#2f5f86', '#d9a63a', '#eef0ea', '#3f7a52'].map((c) => toon(c, { side: THREE.DoubleSide }));
  // 큰길을 따라 솟대와 돌무더기가 번갈아 선다
  for (const [k, [X, Z, dx, dz]] of plan.roads.entries()) for (const s of [-1, 1]) {
    yield; const x = X - dz * s * 6.5, z = Z + dx * s * 6.5; if (k % 4 === 2) { if (s > 0) cairn(x, z, 1.25); continue; } if ((k + (s > 0 ? 1 : 0)) % 2) continue; const g = at(x, z, Math.atan2(-dx, -dz)), H = 9; shape(new THREE.CylinderGeometry(0.13, 0.18, H, 7), wood, g, { at: [0, H / 2, 0], line: 0.03 }); shape(new THREE.SphereGeometry(0.42, 9, 6).scale(0.7, 0.6, 1.5), wood, g, { at: [0, H + 0.25, 0], line: 0.035 }); shape(new THREE.ConeGeometry(0.16, 0.7, 6).rotateX(-0.9), wood, g, { at: [0, H + 0.6, -0.65], line: 0.03 });
    flags.forEach((m, i) => { shape(new THREE.BoxGeometry(0.34, 2.1 - i * 0.2, 0.03), m, g, { at: [Math.sin(i * 1.26) * 0.28, H - 1.5 - i * 0.12, Math.cos(i * 1.26) * 0.28], rot: [0.1, i * 1.26, 0.12] }); }); add(g, { r: 0.7, h: H, hp: 1, stuff: 'wood', name: '솟대' });
  }
  // 산채: 가죽 천막, 말뚝 울타리, 깃발, 모닥불, 노획한 궤짝
  { const hide = toon({ cheon: '#9a7d54', yeo: '#7a4a34', yong: '#5f8a86', bul: '#6a625c', gu: '#7a86a4', san: '#9a8a52' }[land.id], { side: THREE.DoubleSide }), cloth = toon('#a02a22', { side: THREE.DoubleSide }), brass = toon('#d8a63a');
    for (const [x, z] of plan.camps) {
      yield;
      for (const a of [2.5, 4.2]) { const g = at(x + Math.cos(a) * 8.5, z + Math.sin(a) * 8.5, -a - Math.PI / 2); shape(new THREE.ConeGeometry(2.7, 3.6, 7, 2, true, 0.5, 5.3), hide, g, { at: [0, 1.7, 0], line: 0.05 }); for (const s of [0, 2.1, 4.2]) shape(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 6), wood, g, { at: [Math.cos(s) * 0.32, 2.2, Math.sin(s) * 0.32], rot: [Math.sin(s) * -0.28, 0, Math.cos(s) * 0.28] }); add(g, { r: 2.4, h: 4.2, hp: 2, stuff: 'wood', name: '천막' }); }
      for (const a of [0.2, 0.75, 1.5, 3.3, 5.1, 5.65]) { const g = at(x + Math.cos(a) * 11, z + Math.sin(a) * 11, -a + Math.PI / 2); for (let i = -2; i <= 2; i++) shape(new THREE.CylinderGeometry(0.06, 0.17, 2 + (i & 1) * 0.35, 6), wood, g, { at: [i * 0.62, 0.85, 0], rot: [0.12, 0, i * 0.05], line: 0.03 }); shape(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 6).rotateZ(1.571), wood, g, { at: [0, 1.05, -0.12] }); add(g, { r: 1.5, h: 2, hp: 1, stuff: 'wood', name: '울타리' }); }
      { const g = at(x + 3, z - 9.5); shape(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 7), wood, g, { at: [0, 3.7, 0], line: 0.03 }); shape(new THREE.BoxGeometry(0.05, 3.4, 1.5), cloth, g, { at: [0, 5.3, 0.85], line: 0.03 }); shape(new THREE.TorusGeometry(0.42, 0.09, 6, 14).rotateY(1.571), cream, g, { at: [0.05, 5.7, 0.85] }); add(g, { r: 0.7, h: 7.4, hp: 1, stuff: 'wood', name: '깃발' }); }
      { const g = at(x, z); for (let i = 0; i < 7; i++) { const a = i * 0.9; stone(new THREE.IcosahedronGeometry(0.32, 0), g, { at: [Math.cos(a) * 1.05, 0.12, Math.sin(a) * 1.05], amp: 0.08, line: 0.02, mat: rock, seed: i }); } for (const a of [0, 1.05, 2.1]) shape(new THREE.CylinderGeometry(0.12, 0.13, 1.5, 6).rotateZ(1.25).rotateY(a), wood, g, { at: [0, 0.35, 0], line: 0.025 }); add(g, { r: 1, h: 0.9, hp: 2, name: '모닥불' }); }
      { const g = at(x - 5.5, z - 6.5, 0.6); shape(new THREE.BoxGeometry(1.5, 0.75, 0.95), wood, g, { at: [0, 0.4, 0], line: 0.035 }); shape(new THREE.CylinderGeometry(0.48, 0.48, 1.5, 10, 1, false, 0, Math.PI).rotateZ(1.571).rotateY(3.1416), red, g, { at: [0, 0.78, 0], line: 0.035 }); for (const s of [-0.5, 0.5]) shape(new THREE.BoxGeometry(0.12, 0.85, 1.02), brass, g, { at: [s, 0.42, 0] }); add(g, { r: 1, h: 1.3, hp: 1, stuff: 'wood', name: '궤짝', gourd: true }); }
    } }
  // 흩어진 바위
  const free = (x, z, q) => Math.hypot(x - POND.x, z - POND.z) > POND.r * 1.1 + q && !(land.bamboo && Math.hypot(x - land.bamboo[0], z - land.bamboo[1]) < land.bamboo[2] + 3 + q);
  for (let i = 0; i < (Q.rich ? 70 : 48); i++) { if (i % 3 === 0) yield; const a = r() * 6.28, R = Math.sqrt(0.045 + r() * 0.95) * (ARENA - 3), x = Math.cos(a) * R, z = Math.sin(a) * R, s = 0.5 + r() * 1.4; if ((Math.abs(x) < 6 && z > 0) || !free(x, z, 1) || list.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + s + 0.5)) continue; const g = at(x, z); stone(new THREE.IcosahedronGeometry(s, 1), g, { at: [0, s * 0.15, 0], amp: s * 0.25, freq: 1 / s, line: 0.035, mat: rock, seed: i * 7 }); add(g, { r: s, h: s, hp: 2, name: '바위', burst: true }); }
  // 땅에서 솟는 돌송곳: 장승이 뛰어내리면 솟아오른다
  let now = 0; const shards = Array.from({ length: 12 }, (_, i) => { const g = at(0, 0); stone(new THREE.ConeGeometry(0.95, 4.6, 6, 3), g, { at: [0, 1.6, 0], amp: 0.28, freq: 0.8, line: 0.05, mat: rock, tint: '#8a7658', seed: i * 5, moss: 9 }); g.visible = false; const it = add(g, { r: 1, h: 3.6, hp: 1, name: '돌송곳', burst: true, shard: true }); it.alive = false; it.up = 0; return it; }); let si = 0;

  const bareSpots = plots(24); for (const [x, z, r] of [...plan.sites.map((s) => [...s, 24]), ...plan.camps.map((s) => [...s, 17]), ...plan.ways.flat().map((s) => [...s, 13]), ...plan.roads.flatMap(([x, z, a, b]) => [0, 15, 30].map((t) => [x + a * t, z + b * t, 9]))]) bareSpots.add({ x, z, r });
  // ---- 소나무: 한꺼번에 그리고, 맞으면 밑동부터 넘어간다 ----
  const kind = land.trees, bark = toon(kind.bark), leaf = kind.leaf.map((c) => toon(c)), NEAR = Q.rich ? kind.near : Math.round(kind.near * 0.8), WILD = Math.round(Q.trees * (Q.rich ? 40 : 30) * kind.wild), N = WILD + NEAR, pad = new THREE.IcosahedronGeometry(1, 1).scale(1, kind.flat, 1), trunk = new THREE.CylinderGeometry(0.16, 0.34, 1, 6).translate(0, 0.5, 0), SX = 8, SZ = 8, SECT = 1 + SX * SZ, sets = Array.from({ length: SECT }, () => ({ T: [], L: [[], []] })), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), trees = [];
  for (let i = 0, tries = 0; i < N && tries < N * 20; tries++) {
    if (tries % 40 === 0) yield; const near = i < NEAR; if (near) i++; const a = r() * 6.283, R = 33 + r() * (ARENA - 38), p = near ? new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R) : new THREE.Vector3((r() - 0.5) * SPREAD, 0, (r() - 0.5) * SPREAD); if (!near && (Math.hypot(p.x, p.z) < ARENA + 8 || landAt(p.x + ORG[land.id][0], p.z + ORG[land.id][1]) !== land.id || noise((p.x + ORG[land.id][0]) * 0.013, (p.z + ORG[land.id][1]) * 0.013, 5) < 0.5)) continue; // (숲은 무리 지어 우거진다)
    if (Math.abs(p.x) < 13 && p.z > 0) p.x += 24 * Math.sign(p.x || 1); if (near && (!free(p.x, p.z, 2) || [...TOMBS, ...YARDS].some((q) => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] + 3))) continue; if (near && list.some((q) => !q.shard && Math.hypot(q.x - p.x, q.z - p.z) < q.r + 2.5)) continue; if (!near && bareSpots.near(p.x, p.z, 0, () => true)) continue; p.y = groundAt(p.x, p.z) - 0.3; if (!near && (p.y < 1.6 || p.y > kind.high || kind.wild < 0.5 && p.y > 40 && r() < 0.5 || Math.hypot(groundAt(p.x + 3, p.z) - p.y, groundAt(p.x, p.z + 3) - p.y) > 3.2)) continue; if (!near) i++;
    const Z = sets[near ? 0 : 1 + Math.min(SX - 1, Math.floor((p.x / SPREAD + 0.5) * SX)) + SX * Math.min(SZ - 1, Math.floor((p.z / SPREAD + 0.5) * SZ))], s = near ? 1.5 + r() * 1.3 : 1.7 + r() * 1.9, q = p.clone(), parts = [], put = (m) => { o.updateMatrix(); const at = o.matrix.clone(); parts.push({ m, k: m.length, at }); m.push(at); };
    for (let k = 0; k < 3; k++) { const d = new THREE.Vector3((r() - 0.5) * 1.1, 1, (r() - 0.5) * 1.1).normalize(), len = s * (2.5 - k * 0.45); o.position.copy(q); o.quaternion.setFromUnitVectors(up, d); o.scale.set(s * (1 - k * 0.24), len, s * (1 - k * 0.24)); put(Z.T); q.addScaledVector(d, len); const b = k % 2; o.position.copy(q).add(new THREE.Vector3((r() - 0.5) * s * (2 - k), s * 0.2, (r() - 0.5) * s * (2 - k))); o.quaternion.identity(); o.scale.setScalar(s * (2 - k * 0.32) * (0.8 + r() * 0.4)); put(Z.L[b]); }
    { const t = { x: p.x, z: p.z, base: p, parts, r: 1, h: s * 7, wild: !near, hp: 2, full: 2, stuff: 'wood', name: kind.name, tree: true, alive: true, cool: 0, fall: 0, axis: new THREE.Vector3(1, 0, 0) }; list.push(t); trees.push(t); }
  }
  const wood_ = []; const made = new Map(); sets.forEach((Z, i) => { for (const [A, geo, mat] of [[Z.T, trunk, bark], [Z.L[0], pad, leaf[0]], [Z.L[1], pad, leaf[1]]]) { if (!A.length) continue; const m = new THREE.InstancedMesh(geo, mat, A.length); made.set(A, m); A.forEach((M, k) => m.setMatrixAt(k, M)); m.computeBoundingSphere(); m.frustumCulled = i > 0; m.castShadow = Boolean(Q.rich) && !i; scene.add(m); wood_.push(m); } }); for (const t of trees) for (const p of t.parts) p.m = made.get(p.m);
  // ---- 대숲: 한 줄기씩 베인다 ----
  if (land.bamboo) {
    const [BX, BZ, BR] = land.bamboo;
    const n = Q.rich ? 150 : 84, stalk = new THREE.CylinderGeometry(0.13, 0.15, 1, 7).translate(0, 0.5, 0), S = new THREE.InstancedMesh(stalk, toon('#6f9648'), n * 3), K = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 7), toon('#b5bf72'), n * 3), F = [toon('#4d7f3c'), toon('#6a9a46')].map((m) => new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0).scale(1.25, 0.34, 0.7), m, n * 2)); let k = 0; const f = [0, 0];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, R = Math.sqrt(r()) * BR, x = BX + Math.cos(a) * R, z = BZ + Math.sin(a) * R; if (Math.abs(z - BZ - 3 * Math.sin(x * 0.2)) < 2.6 || Math.hypot(x, z) > ARENA + 2) continue; // (가운데로 오솔길이 난다)
      const y = groundAt(x, z) - 0.2, h = 3.4 + r() * 1.5, lx = (r() - 0.5) * 0.14, lz = (r() - 0.5) * 0.14, parts = [], put = (m, j) => { o.updateMatrix(); m.setMatrixAt(j, o.matrix); parts.push({ m, k: j, at: o.matrix.clone() }); };
      for (let j = 0; j < 3; j++) { o.position.set(x + lx * h * j, y + h * j, z + lz * h * j); o.rotation.set(lz, 0, -lx); o.scale.set(1.15 - j * 0.24, h, 1.15 - j * 0.24); put(S, k); o.scale.set(1.15 - j * 0.24, 1, 1.15 - j * 0.24); put(K, k++); }
      for (const j of [0, 1]) { o.position.set(x + lx * h * 3 + (r() - 0.5) * 1.6, y + h * (2.35 + j * 0.6), z + lz * h * 3 + (r() - 0.5) * 1.6); o.rotation.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); o.scale.setScalar(1.1 + r() * 0.6); put(F[j], f[j]++); }
      list.push({ x, z, base: new THREE.Vector3(x, y, z), parts, r: 0.35, h: h * 3, hp: 1, full: 1, stuff: 'wood', name: '대나무', tree: true, thin: true, qi: 1, alive: true, cool: 0, fall: 0, axis: new THREE.Vector3(1, 0, 0) });
    }
    S.count = K.count = k; F.forEach((m, i) => { m.count = f[i]; }); for (const m of [S, K, ...F]) { m.frustumCulled = false; m.castShadow = Boolean(Q.rich) && m !== K; scene.add(m); }
  }
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), M = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler();
  const lay = (t) => { const a = 1.5 * Math.min(1, t.fall) ** 2.2 - (t.fall > 1 && t.fall < 1.35 ? 0.08 * Math.sin(((t.fall - 1) / 0.35) * Math.PI) : 0); A.makeTranslation(t.base.x, t.base.y, t.base.z).multiply(B.makeRotationAxis(t.axis, a)).multiply(M.makeTranslation(-t.base.x, -t.base.y, -t.base.z)); for (const p of t.parts) { p.m.setMatrixAt(p.k, M.multiplyMatrices(A, p.at)); p.m.instanceMatrix.needsUpdate = true; } };

  const burst = (it, x, z, power) => {
    it.alive = false; const dx = it.x - x, dz = it.z - z, l = Math.hypot(dx, dz) || 1, push = Math.min(11, 3.5 + power * 1.1); on.broke(it);
    if (it.tree) { it.fall = 0.02; it.axis.set(dz / l, 0, -dx / l); moving.push(it); return; } if (it.burst) { it.g.visible = false; return; } it.g.visible = true; it.whole.visible = false; for (const p of it.pieces) p.m.visible = true;
    const c = Math.cos(it.g.rotation.y), s = Math.sin(it.g.rotation.y), ux = (dx * c - dz * s) / l, uz = (dx * s + dz * c) / l; // (조각은 제 집의 좌표로 움직인다)
    for (const p of it.pieces) { const k = 0.35 + clamp(p.p.y / Math.max(it.h, 1)) * 0.8; p.v.set(ux * push * k + rnd(3, -3), rnd(6.5, 1.5) * k, uz * push * k + rnd(3, -3)); p.w.set(rnd(5, -5), rnd(4, -4), rnd(5, -5)); p.t = 0; } it.t = 0; moving.push(it);
  };
  let turn = 0; const spots = plots(12); for (const it of list) if (!it.shard) spots.add(it);
  return {
    list, root: scene, show(v) { scene.visible = v; },
    /** 둥근 자리 안의 것들을 친다. y: 친 높이. 부서진 수를 돌려준다. */
    smash(x, z, R, power, y = 0) { let n = 0; const hit = (it) => { if (!it.alive || it.cool > now) return; it.y ??= it.shard ? 0 : groundAt(it.x, it.z); if (y > it.y + it.h + 1 || y < it.y - 7) return; it.hp -= power; it.cool = now + 0.18; if (it.hp <= 0) { burst(it, x, z, power); n++; } else on.chip(it); }; spots.near(x, z, R, hit); for (const it of shards) if (it.alive && Math.hypot(it.x - x, it.z - z) < R + it.r) hit(it); return n; },
    raise(x, z, R, n) { for (let i = 0; i < n; i++) { const it = shards[si++ % shards.length], a = (i / n) * 6.283 + rnd(0.4), px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (Math.hypot(px, pz) > ARENA - 2) continue; it.x = px; it.z = pz; it.g.position.set(px, -5, pz); it.g.rotation.set(Math.sin(a) * 0.45, rnd(3), -Math.cos(a) * 0.45); it.g.scale.setScalar(rnd(1.25, 0.7)); it.g.visible = true; it.alive = true; it.hp = 1; it.up = 0.001; } },
    reset() { moving.length = 0; for (const it of list) { it.hp = it.full; it.cool = 0; it.alive = !it.shard; if (it.tree) { if (it.fall) { it.fall = 0; lay(it); } continue; } it.g.visible = !it.shard; it.up = 0; for (const p of it.pieces) { p.m.position.copy(p.p); p.m.quaternion.copy(p.q); p.m.visible = !it.whole; } if (it.whole) it.whole.visible = true; } },
    update(dt, eye) {
      // (멀리 있는 것은 그리지 않는다)
      if (eye && --turn < 0) { turn = 9; const far = Q.rich ? 500 : 340; for (const m of wood_) m.visible = m.boundingSphere.center.distanceTo(eye) - m.boundingSphere.radius < far; const s = Q.rich ? 150 : 78, b = Q.rich ? 260 : 170; for (const it of list) if (it.g && !it.shard && it.alive) it.g.visible = Math.hypot(it.x - eye.x, it.z - eye.z) < (it.h > 4 ? b : s); }
      now += dt; for (const it of shards) if (it.up > 0 && it.up < 1) { it.up = Math.min(1, it.up + dt * 6); it.g.position.y = groundAt(it.x, it.z) - 0.4 - 4.6 * (1 - smooth(0, 1, it.up)); }
      for (let i = moving.length - 1; i >= 0; i--) {
        const it = moving[i]; if (it.tree) { const was = it.fall; it.fall += dt * 0.95; lay(it); if (was < 1 && it.fall >= 1) on.felled(it); if (it.fall > 1.4) moving.splice(i, 1); continue; }
        it.t += dt; for (const p of it.pieces) { if (!p.m.visible) continue; const m = p.m; p.v.y -= 24 * dt; m.position.addScaledVector(p.v, dt); q4.setFromEuler(e.set(p.w.x * dt, p.w.y * dt, p.w.z * dt)); m.quaternion.premultiply(q4); if (it.t < 5.5) { const floor = groundAt(it.g.position.x + m.position.x, it.g.position.z + m.position.z) - it.g.position.y + 0.25; if (m.position.y < floor) { m.position.y = floor; p.v.y = Math.abs(p.v.y) > 2 ? -p.v.y * 0.3 : 0; p.v.x *= 0.62; p.v.z *= 0.62; p.w.multiplyScalar(0.45); } } else { p.v.set(0, -0.9, 0); p.w.set(0, 0, 0); if (it.t > 8.5) m.visible = false; } }
        if (it.t > 8.6) moving.splice(i, 1);
      }
    },
  };
}
