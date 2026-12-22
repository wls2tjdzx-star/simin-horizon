// 부서지는 것들: 석탑, 돌담, 장독, 정자, 돌등, 소나무, 바위, 산문. 조각마다 따로 튀어 구르고, 새 판이 열리면 제자리로 돌아온다.
import * as THREE from '../vendor/three.module.min.js';
import { seeded, noise, groundAt, clamp, smooth, rnd, toon, shape, stone } from './util.js';

export function createRuins(scene, Q, on) {
  const r = seeded(7), list = [], moving = [], rock = toon('#ffffff', { vertexColors: true }), red = toon('#9c3b2c'), teal = toon('#2f7a6b'), tile = toon('#3c4247', { side: THREE.DoubleSide }), wood = toon('#6d4a34'), cream = toon('#dcc9a0'), clay = toon('#6b3f2c'), lid = toon('#4c2d22');
  const at = (x, z, turn = 0, tilt = 0) => { const g = new THREE.Group(); g.position.set(x, groundAt(x, z), z); g.rotation.set(0, turn, tilt); scene.add(g); return g; };
  /** 부서지는 것 하나. r: 둘레, h: 높이, hp: 버티는 힘, stuff: 무엇으로 되었나. */
  const add = (g, o) => { const pieces = (o.pieces ?? g.children).map((m) => ({ m, p: m.position.clone(), q: m.quaternion.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), t: 0 })); const it = { g, x: g.position.x, z: g.position.z, r: 1, h: 3, hp: 1, stuff: 'stone', ...o, pieces, alive: true, cool: 0 }; it.full = it.hp; list.push(it); return it; };

  // 석탑: 층층이 쌓인 돌
  for (const [x, z, n] of [[-22, 24, 5], [27, 8, 4], [-29, -20, 4], [19, -32, 5]]) {
    const g = at(x, z, r() * 3); let y = 0.35; stone(new THREE.BoxGeometry(3.6, 0.8, 3.6, 3, 1, 3), g, { at: [0, y, 0], amp: 0.09, line: 0.04, mat: rock });
    for (let i = 0; i < n; i++) { const s = 1 - i * 0.15; stone(new THREE.BoxGeometry(1.9 * s, 1.15, 1.9 * s, 2, 2, 2), g, { at: [0, y + 0.95, 0], amp: 0.06, line: 0.04, mat: rock, seed: i }); stone(new THREE.CylinderGeometry(1.35 * s, 2.0 * s, 0.42, 4, 1).rotateY(Math.PI / 4), g, { at: [0, y + 1.7, 0], amp: 0.05, line: 0.04, mat: rock, seed: i + 4, moss: 0.3 }); y += 1.55; }
    stone(new THREE.SphereGeometry(0.32, 8, 6), g, { at: [0, y + 0.75, 0], amp: 0.04, line: 0.03, mat: rock }); add(g, { r: 1.9, h: y + 1, hp: 3, name: '석탑' });
  }
  // 돌담: 기와를 얹은 토막들
  for (const [x, z, a] of [[14, 38, 0.2], [19.5, 36.6, 0.3], [-15, 41, -0.25], [-20.5, 39.4, -0.35], [38, -6, 1.5], [38.6, -12, 1.4], [-40, 6, 1.6], [-39.4, 12, 1.7]]) {
    const g = at(x, z, a); for (let i = 0; i < 6; i++) stone(new THREE.BoxGeometry(1.76, 0.88, 0.95, 2, 1, 1), g, { at: [(i % 3 - 1) * 1.72, i < 3 ? 0.38 : 1.22, 0], amp: 0.12, freq: 1.1, line: 0.035, mat: rock, tint: i % 2 ? '#a4967c' : '#978a72', seed: x + i });
    for (const s of [-1, 0, 1]) shape(new THREE.CylinderGeometry(0.12, 0.85, 0.5, 4, 1).rotateY(Math.PI / 4).scale(1.35, 1, 0.95), tile, g, { at: [s * 1.7, 1.92, 0], line: 0.03 }); add(g, { r: 2.3, h: 2.4, hp: 1, name: '돌담' });
  }
  // 장독대: 깨면 약술이 나온다
  for (const [x, z] of [[9.5, 29], [-31, 30], [32, 24], [-14, -34], [44, 14]]) {
    const g = at(x, z, r() * 6); for (const [i, [a, b, s]] of [[0, 0, 1], [1.25, 0.3, 0.75], [-0.9, 0.95, 0.62], [0.5, -1.2, 0.55]].entries()) { const j = new THREE.Group(); j.position.set(a, 0, b); j.scale.setScalar(s); g.add(j); shape(new THREE.LatheGeometry([[0.38, 0], [0.62, 0.35], [0.7, 0.8], [0.56, 1.25], [0.44, 1.4], [0.5, 1.5]].map((p) => new THREE.Vector2(...p)), 14), clay, j, { line: 0.03 }); shape(new THREE.CylinderGeometry(0.28, 0.58, 0.16, 14), lid, j, { at: [0, 1.56, 0], line: 0.025, cast: i < 1 }); }
    add(g, { r: 1.5, h: 1.7, hp: 1, stuff: 'clay', name: '장독', heal: 8 });
  }
  // 돌등과 길가의 작은 장승
  for (const [x, z] of [[8.5, 34], [-9, 28], [24, -20], [-26, 4], [6, -40]]) { const g = at(x, z, 0, x > 0 ? 0.1 : -0.04), S = (geo, y) => stone(geo, g, { at: [0, y, 0], amp: 0.06, line: 0.03, mat: rock }); S(new THREE.BoxGeometry(1.2, 0.5, 1.2, 2, 1, 2), 0.25); S(new THREE.CylinderGeometry(0.25, 0.32, 1.4, 8, 2), 1.2); S(new THREE.BoxGeometry(0.9, 0.8, 0.9, 2, 2, 2), 2.2); S(new THREE.CylinderGeometry(0.15, 1, 0.6, 8, 1), 2.9); add(g, { r: 0.8, h: 3.2, hp: 1, name: '돌등' }); }
  for (const [x, z, col] of [[-7.5, 52, '#8a5b3c'], [7.2, 47, '#a05a3a'], [-6.8, 38, '#7b5a45']]) {
    const g = at(x, z, Math.PI + (r() - 0.5), 0.08 * Math.sign(x)), m = toon(col); shape(new THREE.CylinderGeometry(0.3, 0.36, 3.2, 9), m, g, { at: [0, 1.6, 0], line: 0.03 }); shape(new THREE.CylinderGeometry(0.2, 0.52, 0.6, 9), tile, g, { at: [0, 3.35, 0], line: 0.03 });
    for (const s of [-1, 1]) { shape(new THREE.SphereGeometry(0.12, 8, 6), cream, g, { at: [s * 0.14, 2.75, -0.28], line: 0.02 }); shape(new THREE.SphereGeometry(0.05, 6, 5), tile, g, { at: [s * 0.14, 2.75, -0.39] }); } shape(new THREE.ConeGeometry(0.1, 0.42, 5), m, g, { at: [0, 2.5, -0.34], line: 0.02 }); shape(new THREE.BoxGeometry(0.36, 0.1, 0.1), cream, g, { at: [0, 2.18, -0.32], line: 0.02 }); add(g, { r: 0.6, h: 3.6, hp: 1, stuff: 'wood', name: '나무 장승' });
  }
  // 처마가 들린 기와지붕을 네 쪽으로 나누어 만든다
  const roof = (into, W, D, tall, broken, y) => { for (const [i0, i1] of [[0, 6], [6, 12], [12, 18], [18, 24]]) for (const side of [-1, 1]) { const rp = [], n = 6; for (let i = i0; i < i1; i++) for (let j = 0; j < 5; j++) { if (broken && i > 20 && noise(i * 3, j * 3 + side) > 0.45) continue; const V = (a, b) => { const u = (a / 24) * 2 - 1, v = b / 5, drop = broken && u > 0.62 ? (u - 0.62) * 4 : 0; return [u * W * (1 - 0.06 * (1 - v)), tall - tall * 0.68 * v ** 0.72 + tall * 0.28 * Math.abs(u) ** 3 + 0.14 * (a % 2) - drop * (0.6 + noise(a, b)), side * v * D]; }, a = V(i, j), b = V(i, j + 1), c = V(i + 1, j), d = V(i + 1, j + 1); rp.push(...a, ...b, ...c, ...b, ...d, ...c); } if (rp.length < n) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals(); shape(g, tile, into, { at: [c.x, c.y + y, c.z] }); } };
  // 산문(일주문)
  {
    const g = at(0, 61); for (const x of [-5, 5]) { stone(new THREE.CylinderGeometry(1, 1.2, 0.9, 10, 1), g, { at: [x, 0.45, 0], amp: 0.08, line: 0.04, mat: rock }); shape(new THREE.CylinderGeometry(0.5, 0.58, 7, 12), red, g, { at: [x, 4.3, 0], line: 0.04 }); }
    shape(new THREE.BoxGeometry(12.6, 0.7, 0.7), teal, g, { at: [0, 7.6, 0], line: 0.04 }); shape(new THREE.BoxGeometry(13.4, 0.32, 1.1), red, g, { at: [0, 8.15, 0], line: 0.03 }); for (let i = -5; i <= 5; i++) shape(new THREE.BoxGeometry(0.5, 0.7, 1.7), i % 2 ? teal : cream, g, { at: [i * 1.15, 8.65, 0], line: 0.025, cast: false });
    shape(new THREE.BoxGeometry(3.4, 1.4, 0.2), wood, g, { at: [0, 7.5, -0.6], line: 0.04 }); roof(g, 9, 3.6, 3.4, true, 8.8); shape(new THREE.BoxGeometry(12.4, 0.5, 0.5), tile, g, { at: [-1.6, 12.35, 0], line: 0.04 }); add(g, { r: 6, h: 12, hp: 5, stuff: 'wood', name: '산문', big: true });
  }
  // 정자
  { const g = at(-34, -4, 0.7); stone(new THREE.BoxGeometry(8, 0.7, 7, 4, 1, 4), g, { at: [0, 0.35, 0], amp: 0.1, line: 0.04, mat: rock }); for (const x of [-3, 3]) for (const z of [-2.5, 2.5]) shape(new THREE.CylinderGeometry(0.25, 0.28, 3.8, 9), red, g, { at: [x, 2.6, z], line: 0.03 }); for (const z of [-2.5, 2.5]) shape(new THREE.BoxGeometry(7, 0.4, 0.4), teal, g, { at: [0, 4.6, z], line: 0.03 }); roof(g, 5.2, 4.4, 2.8, false, 4.7); shape(new THREE.BoxGeometry(7, 0.4, 0.4), tile, g, { at: [0, 7.55, 0], line: 0.03 }); add(g, { r: 4.2, h: 7.5, hp: 3, stuff: 'wood', name: '정자', big: true }); }
  // 흩어진 바위
  for (let i = 0; i < 24; i++) { const a = r() * 6.28, R = 25 + r() * 40, x = Math.cos(a) * R, z = Math.sin(a) * R, s = 0.5 + r() * 1.4; if ((Math.abs(x) < 6 && z > 0) || list.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + s + 0.5)) continue; const g = at(x, z); stone(new THREE.IcosahedronGeometry(s, 1), g, { at: [0, s * 0.15, 0], amp: s * 0.25, freq: 1 / s, line: 0.035, mat: rock, seed: i * 7 }); add(g, { r: s, h: s, hp: 2, name: '바위', burst: true }); }
  // 땅에서 솟는 돌송곳: 장승이 뛰어내리면 솟아오른다
  const shards = Array.from({ length: 12 }, (_, i) => { const g = at(0, 0); stone(new THREE.ConeGeometry(0.95, 4.6, 6, 3), g, { at: [0, 1.6, 0], amp: 0.28, freq: 0.8, line: 0.05, mat: rock, tint: '#8a7658', seed: i * 5, moss: 9 }); g.visible = false; const it = add(g, { r: 1, h: 3.6, hp: 1, name: '돌송곳', burst: true, shard: true }); it.alive = false; it.up = 0; return it; }); let si = 0;

  // ---- 소나무: 한꺼번에 그리고, 맞으면 밑동부터 넘어간다 ----
  const bark = toon('#5c4334'), leaf = [toon('#33543a'), toon('#41643f')], N = Q.trees + 16, pad = new THREE.IcosahedronGeometry(1, 1).scale(1, 0.34, 1), trunk = new THREE.CylinderGeometry(0.16, 0.34, 1, 6).translate(0, 0.5, 0), T = new THREE.InstancedMesh(trunk, bark, N * 3), L = leaf.map((m) => new THREE.InstancedMesh(pad, m, N * 3)), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), trees = []; let ti = 0; const li = [0, 0];
  for (let i = 0; i < N; i++) {
    const near = i < 16, a = r() * 6.283, R = near ? 33 + r() * 29 : 74 + r() * 46, p = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R); if (Math.abs(p.x) < 13 && p.z > 0) p.x += 24 * Math.sign(p.x || 1); if (near && list.some((q) => !q.shard && Math.hypot(q.x - p.x, q.z - p.z) < q.r + 2.5)) continue; p.y = groundAt(p.x, p.z) - 0.3;
    const s = 1.5 + r() * 1.3, q = p.clone(), parts = [], put = (m, k) => { o.updateMatrix(); m.setMatrixAt(k, o.matrix); parts.push({ m, k, at: o.matrix.clone() }); };
    for (let k = 0; k < 3; k++) { const d = new THREE.Vector3((r() - 0.5) * 1.1, 1, (r() - 0.5) * 1.1).normalize(), len = s * (2.5 - k * 0.45); o.position.copy(q); o.quaternion.setFromUnitVectors(up, d); o.scale.set(s * (1 - k * 0.24), len, s * (1 - k * 0.24)); put(T, ti++); q.addScaledVector(d, len); const b = k % 2; o.position.copy(q).add(new THREE.Vector3((r() - 0.5) * s * (2 - k), s * 0.2, (r() - 0.5) * s * (2 - k))); o.quaternion.identity(); o.scale.setScalar(s * (2 - k * 0.32) * (0.8 + r() * 0.4)); put(L[b], li[b]++); }
    if (near) { const t = { x: p.x, z: p.z, base: p, parts, r: 1, h: s * 7, hp: 2, full: 2, stuff: 'wood', name: '소나무', tree: true, alive: true, cool: 0, fall: 0, axis: new THREE.Vector3(1, 0, 0) }; list.push(t); trees.push(t); }
  }
  T.count = ti; L.forEach((m, i) => { m.count = li[i]; }); for (const m of [T, ...L]) { m.frustumCulled = false; m.castShadow = Boolean(Q.rich); scene.add(m); }
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), M = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler();
  const lay = (t) => { const a = 1.5 * Math.min(1, t.fall) ** 2.2 - (t.fall > 1 && t.fall < 1.35 ? 0.08 * Math.sin(((t.fall - 1) / 0.35) * Math.PI) : 0); A.makeTranslation(t.base.x, t.base.y, t.base.z).multiply(B.makeRotationAxis(t.axis, a)).multiply(M.makeTranslation(-t.base.x, -t.base.y, -t.base.z)); for (const p of t.parts) { p.m.setMatrixAt(p.k, M.multiplyMatrices(A, p.at)); p.m.instanceMatrix.needsUpdate = true; } };

  const burst = (it, x, z, power) => {
    it.alive = false; const dx = it.x - x, dz = it.z - z, l = Math.hypot(dx, dz) || 1, push = Math.min(11, 3.5 + power * 1.1); on.broke(it);
    if (it.tree) { it.fall = 0.02; it.axis.set(dz / l, 0, -dx / l); moving.push(it); return; } if (it.burst) { it.g.visible = false; return; }
    const c = Math.cos(it.g.rotation.y), s = Math.sin(it.g.rotation.y), ux = (dx * c - dz * s) / l, uz = (dx * s + dz * c) / l; // (조각은 제 집의 좌표로 움직인다)
    for (const p of it.pieces) { const k = 0.35 + clamp(p.p.y / Math.max(it.h, 1)) * 0.8; p.v.set(ux * push * k + rnd(3, -3), rnd(6.5, 1.5) * k, uz * push * k + rnd(3, -3)); p.w.set(rnd(5, -5), rnd(4, -4), rnd(5, -5)); p.t = 0; } it.t = 0; moving.push(it);
  };
  return {
    list,
    /** 둥근 자리 안의 것들을 친다. y: 친 높이. 부서진 수를 돌려준다. */
    smash(x, z, R, power, y = 0) { let n = 0; for (const it of list) if (it.alive && it.cool <= 0 && y < it.h + 1 && Math.hypot(it.x - x, it.z - z) < R + it.r) { it.hp -= power; it.cool = 0.18; if (it.hp <= 0) { burst(it, x, z, power); n++; } else on.chip(it); } return n; },
    raise(x, z, R, n) { for (let i = 0; i < n; i++) { const it = shards[si++ % shards.length], a = (i / n) * 6.283 + rnd(0.4), px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (Math.hypot(px, pz) > 62) continue; it.x = px; it.z = pz; it.g.position.set(px, -5, pz); it.g.rotation.set(Math.sin(a) * 0.45, rnd(3), -Math.cos(a) * 0.45); it.g.scale.setScalar(rnd(1.25, 0.7)); it.g.visible = true; it.alive = true; it.hp = 1; it.up = 0.001; } },
    reset() { moving.length = 0; for (const it of list) { it.hp = it.full; it.cool = 0; it.alive = !it.shard; if (it.tree) { if (it.fall) { it.fall = 0; lay(it); } continue; } it.g.visible = !it.shard; it.up = 0; for (const p of it.pieces) { p.m.position.copy(p.p); p.m.quaternion.copy(p.q); p.m.visible = true; } } },
    update(dt) {
      for (const it of list) it.cool -= dt; for (const it of shards) if (it.up > 0 && it.up < 1) { it.up = Math.min(1, it.up + dt * 6); it.g.position.y = groundAt(it.x, it.z) - 0.4 - 4.6 * (1 - smooth(0, 1, it.up)); }
      for (let i = moving.length - 1; i >= 0; i--) {
        const it = moving[i]; if (it.tree) { const was = it.fall; it.fall += dt * 0.95; lay(it); if (was < 1 && it.fall >= 1) on.felled(it); if (it.fall > 1.4) moving.splice(i, 1); continue; }
        it.t += dt; for (const p of it.pieces) { if (!p.m.visible) continue; const m = p.m; p.v.y -= 24 * dt; m.position.addScaledVector(p.v, dt); q4.setFromEuler(e.set(p.w.x * dt, p.w.y * dt, p.w.z * dt)); m.quaternion.premultiply(q4); if (it.t < 5.5) { const floor = groundAt(it.g.position.x + m.position.x, it.g.position.z + m.position.z) - it.g.position.y + 0.25; if (m.position.y < floor) { m.position.y = floor; p.v.y = Math.abs(p.v.y) > 2 ? -p.v.y * 0.3 : 0; p.v.x *= 0.62; p.v.z *= 0.62; p.w.multiplyScalar(0.45); } } else { p.v.set(0, -0.9, 0); p.w.set(0, 0, 0); if (it.t > 8.5) m.visible = false; } }
        if (it.t > 8.6) moving.splice(i, 1);
      }
    },
  };
}
