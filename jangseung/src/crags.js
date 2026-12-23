// 거친 땅을 채우는 것들: 벼랑에 박힌 바위, 산맥 위의 돌기둥, 덤불과 들꽃, 새 떼, 그리고 보스가 지나간 발자국.
import * as THREE from '../vendor/three.module.min.js';
import { seeded, noise, groundAt, waterAt, smooth, yawTo, toon, stone } from './util.js';
import { PASS } from './lands.js';
import { PLAN } from './wilds.js';

const TINT = { cheon: ['#a3947a', '#8a7c66'], yeo: ['#a08672', '#7f6656'], yong: ['#8c9a94', '#6d7d7a'], bul: ['#857468', '#64564f'], gu: ['#aab4c6', '#8691a8'], san: ['#a09c8c', '#7f7c70'] }, BUSH = { cheon: ['#7d8a3e', '#d9b45a'], yeo: ['#c0502c', '#f0a83a'], yong: ['#5f8c5a', '#f0b8c8'], bul: ['#6b5648', '#ff8a3a'], gu: ['#dfe8f2', '#b9d0ff'], san: ['#6f8f42', '#f6d84e'] };
/** 땅이 깔린 뒤에 만든다. */
export function createCrags(root, Q, land) {
  const scene = new THREE.Group(); root.add(scene); const r = seeded(31), id = land.id, plan = PLAN[id], SECT = 8, o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion();
  const rock = toon('#ffffff', { vertexColors: true }), carve = (geo, k, amp) => { const m = stone(geo, null, { amp, freq: 0.8, line: 0, mat: rock, tint: TINT[id][k % 2], seed: k * 9 + 3, moss: id === 'gu' ? 9 : id === 'bul' ? 1.1 : 0.7 }); return m.geometry; };
  const lump = [0, 1].map((k) => carve(new THREE.IcosahedronGeometry(1, 1).scale(1, k ? 0.7 : 1.15, k ? 1.3 : 0.9), k, 0.24)), slab = carve(new THREE.BoxGeometry(2, 1, 1.4, 3, 2, 2), 2, 0.2), pillar = [0, 1].map((k) => { const g = new THREE.CylinderGeometry(0.8, 1, 7, k ? 6 : 7, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = 1 + 0.07 * Math.sin(y * 1.9 + k * 2) + 0.06 * Math.sin(y * 4.7 + k) - 0.03 * y; p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } return carve(g, k + 3, 0.2); });
  const bushGeo = new THREE.IcosahedronGeometry(1, 1).scale(1, 0.72, 1), pool = new Map();
  const put = (name, geo, mat, x, z, y, s, tilt = 0, turn = r() * 6.28) => { const sec = Math.floor(((Math.atan2(x, z) / 6.2832 + 0.5) * SECT) % SECT), key = `${name}|${sec}|${Math.hypot(x, z) > 270 ? 1 : 0}`; let S = pool.get(key); if (!S) pool.set(key, S = { geo, mat, name, list: [] }); o.position.set(x, y, z); q.setFromUnitVectors(up, n.lerp(up, 1 - tilt).normalize()); o.quaternion.setFromAxisAngle(up, turn).premultiply(q); o.scale.set(...(Array.isArray(s) ? s : [s, s, s])); o.updateMatrix(); S.list.push(o.matrix.clone()); };
  const slopeAt = (x, z) => { const e = 3; n.set(groundAt(x - e, z) - groundAt(x + e, z), e * 2, groundAt(x, z - e) - groundAt(x, z + e)); const s = Math.hypot(n.x, n.z) / (e * 2); n.normalize(); return s; };
  // 마을, 산채, 고갯길, 협곡 바닥은 비워 둔다
  const spots = [...plan.sites.map((s) => [...s, 21]), ...plan.camps.map((s) => [...s, 13]), ...plan.ways.flat().map((s) => [...s, 9])], free = (x, z, pad) => !spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2] + pad) && !PASS.some(([a, b]) => x * a + z * b > 240 && Math.abs(z * a - x * b) < 13 + pad);
  const leaf = toon(BUSH[id][0]), bloom = toon(BUSH[id][1]), N = Q.rich ? 2600 : Q.shadow ? 1300 : 300;
  for (let i = 0; i < N; i++) {
    const a = r() * 6.283, R = 134 + Math.sqrt(r()) * 300, x = Math.cos(a) * R, z = Math.sin(a) * R, y = groundAt(x, z), s = slopeAt(x, z), dice = r(); if (y < 0.4 && dice > 0.12) continue;
    if (s > 1.05) { if (dice < 0.6) { const k = 1.5 + r() * 3.4; if (free(x, z, k + 2)) put(dice < 0.2 ? 'l0' : dice < 0.4 ? 'l1' : 's', dice < 0.2 ? lump[0] : dice < 0.4 ? lump[1] : slab, rock, x - n.x * k * 0.45, z - n.z * k * 0.45, y - k * 0.2, [k * (0.8 + r() * 0.5), k * (0.7 + r() * 0.7), k], 0.6); } }
    else if (s < 0.5) { if (dice < 0.22) { const k = 0.4 + r() * r() * 2.4; if (free(x, z, k)) put(dice < 0.1 ? 'l0' : 'l1', dice < 0.1 ? lump[0] : lump[1], rock, x, z, y - k * 0.2, k, 0.4); } else if (dice < 0.75 && y > 1 && y < 70 && waterAt(x, z) < -50 && noise(x * 0.04, z * 0.04, 3) > 0.42 && free(x, z, 0)) for (let k = 0; k < 3; k++) { const w = 0.45 + r() * 0.75, bx = x + (r() - 0.5) * 3, bz = z + (r() - 0.5) * 3; put(k === 2 ? 'f' : 'b', bushGeo, k === 2 ? bloom : leaf, bx, bz, groundAt(bx, bz) + w * 0.25, k === 2 ? w * 0.55 : w, 0.3); } }
  }
  // 돌기둥 숲: 산맥의 턱마다 곧추선다
  for (let i = 0, got = 0; i < 900 && got < (Q.rich ? 90 : 56); i++) { const a = r() * 6.283, R = 146 + r() * 104, x = Math.cos(a) * R, z = Math.sin(a) * R, y = groundAt(x, z); if (y < 16 || slopeAt(x, z) > 0.55 || !free(x, z, 9) || noise(x * 0.02, z * 0.02, 8) < 0.42) continue; got++; for (let k = 0; k < 1 + Math.floor(r() * 3); k++) { const w = (k ? 1.4 : 2.3) + r() * 2.2, h = (k ? 1.1 : 2) + r() * 2.1, px = x + (k ? (r() - 0.5) * 13 : 0), pz = z + (k ? (r() - 0.5) * 13 : 0); put(`p${k % 2}`, pillar[k % 2], rock, px, pz, groundAt(px, pz) + h * 3, [w, h * 1.25, w], 0.08); } }
  for (const S of pool.values()) { const m = new THREE.InstancedMesh(S.geo, S.mat, S.list.length); S.list.forEach((M, i) => m.setMatrixAt(i, M)); m.computeBoundingSphere(); m.castShadow = Boolean(Q.rich) && S.name[0] !== 'f'; m.receiveShadow = Boolean(Q.rich); m.userData.small = S.name === 'b' || S.name === 'f'; scene.add(m); }

  // ---- 발자국: 협곡 셋 모두, 밖에서 안으로 이어진다 ----
  { const pos = [], idx = [], K = 13, foot = (x, z, yaw, w, l) => { const b = pos.length / 3, c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => { const px = x + u * c + v * s, pz = z - u * s + v * c; pos.push(px, groundAt(px, pz) + 0.09, pz); }; at(0, 0); for (let i = 0; i < K; i++) { const a = (i / K) * 6.283; at(Math.cos(a) * w, Math.sin(a) * l); } for (let i = 0; i < K; i++) idx.push(b, b + 1 + ((i + 1) % K), b + 1 + i); };
    const print = (x, z, yaw, side) => { if (id === 'yong') { foot(x, z, yaw + side * 0.35, 1.5, 4.6); return; } if (id === 'san') { const c = Math.cos(yaw), s = Math.sin(yaw); x += side * 2.6 * c; z -= side * 2.6 * s; foot(x, z, yaw, 2.5, 4.6); for (let t = -2; t <= 2; t++) { const u = t * 1.05, v = -5.7 + Math.abs(t) * 0.35; foot(x + u * c + v * s, z - u * s + v * c, yaw, 0.5, 0.65); } return; } const w = id === 'gu' ? 0.75 : id === 'bul' ? 1.25 : 1.35, l = id === 'gu' ? 0.85 : id === 'bul' ? 1.3 : 2.1, c = Math.cos(yaw), s = Math.sin(yaw), ox = side * (id === 'gu' ? 1.1 : 2.1); x += ox * c; z -= ox * s; foot(x, z, yaw, w, l); if (id === 'bul' || id === 'gu') for (const t of [-1, 0, 1]) { const u = t * w * 0.85, v = -l * (t ? 1.35 : 1.7); foot(x + u * c + v * s, z - u * s + v * c, yaw, w * 0.36, w * 0.42); } };
    for (const W of plan.ways) for (let i = 0; i < W.length - 1; i++) { const [x, z] = W[i], [a, b] = W[i + 1]; for (const [k, side] of [[0.2, -1], [0.7, 1]]) print(x + (a - x) * k, z + (b - z) * k, yawTo(a - x, b - z), side); }
    for (const [x, z] of plan.marks.slice(3)) { const yaw = yawTo(-x, -z); for (let i = -2; i < 4; i++) print(x - Math.sin(yaw) * i * 5, z - Math.cos(yaw) * i * 5, yaw, i % 2 ? 1 : -1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: id === 'gu' ? '#5b6f9c' : '#2a1d16', transparent: true, opacity: id === 'gu' ? 0.6 : 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true, side: THREE.DoubleSide })); m.renderOrder = 1; scene.add(m); }

  // ---- 새 떼 ----
  const BN = Q.rich ? 26 : 14, bird = new THREE.BufferGeometry(); bird.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(BN * 18), 3)); const flock = new THREE.Mesh(bird, new THREE.MeshBasicMaterial({ color: id === 'gu' || id === 'yong' ? '#eef4f6' : '#2b2a2e', side: THREE.DoubleSide })); flock.frustumCulled = false; scene.add(flock); let turn = 0;
  return {
    show(v) { scene.visible = v; },
    update(t, eye, dt) {
      const p = bird.attributes.position, A = t * 0.05, cx = Math.sin(A) * 190, cz = Math.cos(A * 1.3) * 190, H = 92 + 12 * Math.sin(t * 0.13); for (let i = 0; i < BN; i++) { const a = t * 0.22 + i * 0.35 + Math.sin(i * 5) * 0.5, R = 34 + (i % 5) * 6, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, y = H + Math.sin(i * 3 + t * 0.6) * 6, fx = -Math.sin(a), fz = Math.cos(a), w = Math.sin(t * 7 + i * 1.7) * 0.7, k = i * 6, L = 1.5; p.setXYZ(k, x + fx * 0.6, y, z + fz * 0.6); p.setXYZ(k + 1, x - fx * 0.5, y, z - fz * 0.5); p.setXYZ(k + 2, x + fz * L, y + w, z - fx * L); p.setXYZ(k + 3, x + fx * 0.6, y, z + fz * 0.6); p.setXYZ(k + 4, x - fx * 0.5, y, z - fz * 0.5); p.setXYZ(k + 5, x - fz * L, y + w, z + fx * L); } p.needsUpdate = true;
      if (--turn < 0) { turn = 12; for (const m of scene.children) if (m.userData.small) m.visible = m.boundingSphere.center.distanceTo(eye) - m.boundingSphere.radius < (Q.rich ? 120 : 70); }
    },
  };
}
