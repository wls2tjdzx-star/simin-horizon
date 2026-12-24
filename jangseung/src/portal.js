// 귀문: 백귀야행의 요괴가 쏟아져 나오는 산만 한 문. 문짝이 열리고 닫히고, 끝나면 통째로 무너진다.
import * as THREE from '../vendor/three.module.min.js';
import { toon, outline, groundAt, clamp, damp, smooth, rnd, wrap, seeded } from './util.js';

export const DOOR = { half: 18, high: 40, tall: 76 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = new THREE.Color(), M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler();
const STONE = '#5d5870', STONE2 = '#48435c', RED = '#7c2430', DARK = '#2b1a26', GOLD = '#c99a45', TEAL = '#2f7468', TILE = '#2c2b42', RIB = '#3f3d5c', BONE = '#d9ceb6', JADE = '#3f7d78';

/** 조각을 모아 한 덩이로 만든다. */
function clump() {
  const pos = [], col = [], P = V(), r = seeded(77);
  const K = {
    add(geo, color, at = [0, 0, 0], rot = [0, 0, 0], s = 1, rough = 0) {
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position; M4.compose(V(...at), QT.setFromEuler(EU.set(...rot)), Array.isArray(s) ? V(...s) : V(s, s, s));
      for (let i = 0; i < p.count; i += 3) { C.set(color).multiplyScalar(0.9 + 0.2 * r()); for (let k = 0; k < 3; k++) { P.fromBufferAttribute(p, i + k); if (rough) { const q = Math.sin(P.x * 12.9 + P.y * 78.2 + P.z * 37.7) * 43758.5, w = Math.sin(P.x * 39.3 + P.y * 11.1 + P.z * 83.1) * 24634.6; P.x += (q - Math.floor(q) - 0.5) * rough; P.z += (w - Math.floor(w) - 0.5) * rough; } P.applyMatrix4(M4); pos.push(P.x, P.y, P.z); col.push(C.r, C.g, C.b); } }
      return K;
    },
    box: (w, h, d, color, at, rot, rough) => K.add(new THREE.BoxGeometry(w, h, d), color, at, rot, 1, rough),
    rod: (a, b, h, n, color, at, rot, rough) => K.add(new THREE.CylinderGeometry(a, b, h, n), color, at, rot, 1, rough),
    ball: (q, color, at, s, rot) => K.add(new THREE.IcosahedronGeometry(1, q), color, at, rot, s),
    make(mat, line, into, pivot = [0, 0, 0]) { const g = new THREE.BufferGeometry(); for (let i = 0; i < pos.length; i += 3) { pos[i] -= pivot[0]; pos[i + 1] -= pivot[1]; pos[i + 2] -= pivot[2]; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.set(...pivot); m.castShadow = false; if (line) outline(m, line); into.add(m); m.userData.rest = m.position.clone(); return m; },
  }; return K;
}
/** 기와지붕 반쪽. 골이 지고 처마 끝이 하늘로 들린다. */
function eaves(side, W, D, H, up, cols) {
  const g = new THREE.BufferGeometry(), pos = [], at = (i, j) => { const u = i / cols, v = j / 7, e = 1 + 0.07 * u * u, k = 1 - v, rib = (i % 2 ? 0.55 : -0.1) * (v > 0.02 ? 1 : 0); return [side * u * W * e, H * k ** 1.45 + up * u ** 3.4 * (0.45 + 0.55 * v) + rib, v * D * (1 + 0.1 * u ** 3)]; };
  for (const s of [1, -1]) for (let i = 0; i < cols; i++) for (let j = 0; j < 7; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); for (const q of [a, b, c, d]) q[2] *= s; const L = s * side > 0 ? [a, d, c, a, c, b] : [a, c, d, a, b, c]; for (const q of L) pos.push(...q); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
const horn = (len, r, bend, n = 7) => { const pts = Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return V(Math.sin(u * bend) * len * 0.55, u * len * (1 - 0.18 * u), 0); }), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 7), p = g.attributes.position; const cv = new THREE.CatmullRomCurve3(pts), O = V(); for (let i = 0; i <= n * 2; i++) { cv.getPointAt(i / (n * 2), O); const k = 1 - (i / (n * 2)) ** 1.3 * 0.97; for (let j = 0; j <= 7; j++) { const q = i * 8 + j; p.setXYZ(q, O.x + (p.getX(q) - O.x) * k, O.y + (p.getY(q) - O.y) * k, O.z + (p.getZ(q) - O.z) * k); } } return g; };

/** on: { boom(p, k), roar(p), ember(p, c) } */
export function createPortal(scene, on) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const mat = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide, emissive: '#2a1f4a', emissiveIntensity: 0.35 }), lit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), U = { t: { value: 0 }, k: { value: 0 } }, parts = [], leaves = [], lamps = [];
  let built = false, open = 0, want = 0, fall = -1, yaw = 0; const at = V(), P = V();
  function build() {
    built = true; const { half: hw, high: hh } = DOOR, px = hw + 6;
    for (const s of [-1, 1]) {
      // 기둥과 주춧돌
      const K = clump(); K.box(17, 20, 17, STONE2, [s * px, -6, 0], [0, 0, 0], 0.9).box(14.5, 3.4, 14.5, STONE, [s * px, 5.6, 0]).rod(5.4, 6, 3, 12, GOLD, [s * px, 8.6, 0]).rod(4.7, 5.3, 34, 12, RED, [s * px, 26, 0]).rod(5.2, 5.2, 1.6, 12, GOLD, [s * px, 36, 0]).rod(5.3, 5, 6, 12, TEAL, [s * px, 40, 0]);
      for (let i = 0; i < 9; i++) K.add(new THREE.TorusGeometry(5.5, 0.55, 5, 14), '#3a3846', [s * px, 13 + i * 2.1, 0], [Math.PI / 2 + 0.28 * (i % 2 ? 1 : -1), 0, 0]);
      for (let i = 0; i < 9; i++) K.ball(1, BONE, [s * px + Math.sin(i * 2.3) * 9.4, 1.4 + (i % 3) * 1.2, 7.5 + Math.cos(i * 1.7) * 3], [1.7, 1.9, 1.8]).ball(0, '#1a1420', [s * px + Math.sin(i * 2.3) * 9.4 - 0.65, 1.6 + (i % 3) * 1.2, 9 + Math.cos(i * 1.7) * 3], 0.5).ball(0, '#1a1420', [s * px + Math.sin(i * 2.3) * 9.4 + 0.65, 1.6 + (i % 3) * 1.2, 9 + Math.cos(i * 1.7) * 3], 0.5);
      parts.push(K.make(mat, 0.2, root, [s * px, 20, 0]));
      // 좌우로 뻗은 성벽
      const L = clump(); for (let i = 0; i < 4; i++) { const x = s * (px + 14 + i * 13), h = 22 - i * 3.6; L.box(13.6, h + 18, 9, i % 2 ? STONE : STONE2, [x, h / 2 - 9, 0], [0, 0, 0], 0.8).box(14.4, 1.6, 11, TILE, [x, h + 0.6, 0]); for (let k = -1; k < 2; k++) L.add(new THREE.ConeGeometry(0.9, 7, 5), '#3a3846', [x + k * 4.2, h + 4.6, 0], [0, 0, k * 0.09]); for (let r = 0; r < 3; r++) L.box(13.9, 0.35, 9.3, '#373249', [x, h * (0.25 + r * 0.26), 0]); } parts.push(L.make(mat, 0.18, root, [s * (px + 32), 6, 0]));
      // 지붕
      const R = clump(); R.add(eaves(s, 45, 19, 15, 11, 32), TILE, [0, 53, 0]).box(44, 1.6, 27, DARK, [s * 21, 52.6, 0]); for (let i = 0; i < 12; i++) R.box(1.2, 1.3, 33, i % 2 ? TEAL : RED, [s * (2 + i * 3.5), 51.2 + (i / 11) ** 3.4 * 5, 0]); R.rod(1.5, 1.5, 34, 8, RIB, [s * 17, 69, 0], [0, 0, Math.PI / 2 + s * 0.05]).add(horn(12, 1.9, 1.9), RIB, [s * 33, 67.5, 0], [0, s > 0 ? Math.PI : 0, 0]); for (const z of [-1, 1]) R.add(horn(9, 1.1, 1.5), GOLD, [s * 46, 62.5, z * 19], [0, s > 0 ? 0 : Math.PI, -0.35]); parts.push(R.make(mat, 0.2, root, [s * 20, 58, 0]));
      // 문짝: 경첩은 기둥 쪽에 있다
      const D = clump(); D.box(hw, hh, 1.8, DARK, [-s * hw / 2, hh / 2, 0]); for (let i = 0; i < 6; i++) D.box(hw / 6 - 0.3, hh - 1.6, 2.2, i % 2 ? RED : '#6a1e2a', [-s * (hw / 12 + (i * hw) / 6), hh / 2, 0]); for (let r = 0; r < 5; r++) { D.box(hw - 0.5, 1.5, 2.9, '#3a3846', [-s * hw / 2, 4 + r * 8, 0]); for (let c = 0; c < 6; c++) for (const z of [-1, 1]) D.ball(0, GOLD, [-s * (1.6 + c * 2.95), 4 + r * 8, z * 1.6], 0.75); } D.ball(1, GOLD, [-s * (hw - 3.4), 16.5, 1.8], [2.2, 2.2, 1.2]).add(new THREE.TorusGeometry(2.7, 0.45, 6, 16), GOLD, [-s * (hw - 3.4), 14, 2.9]);
      const h = new THREE.Group(); h.position.set(s * hw, 0, 0); h.userData.rest = h.position.clone(); h.userData.s = s; root.add(h); D.make(mat, 0.14, h); leaves.push(h); parts.push(h);
      // 푸른 도깨비불 등
      for (const [x, y, z] of [[s * 13, 40.5, 9], [s * 31, 47.5, 15], [s * (px + 20), 30, 5]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), new THREE.MeshBasicMaterial({ color: '#7fe8ff', fog: false })); m.position.set(x, y, z); root.add(m); lamps.push(m); }
    }
    // 들보와 부적
    const B = clump(); B.box(62, 6, 9, RED, [0, 43.5, 0]).box(66, 3.2, 11, TEAL, [0, 48.4, 0]).box(62.4, 1, 9.6, GOLD, [0, 46.7, 0]).box(62.4, 0.8, 9.6, GOLD, [0, 40.6, 0]); for (let i = 0; i < 11; i++) B.box(2.7, 2.7, 9.6, i % 2 ? GOLD : JADE, [-25 + i * 5, 43.6, 0], [0, 0, Math.PI / 4]); for (let i = 0; i < 12; i++) { const x = -16.5 + i * 3; if (Math.abs(x) > 8) B.box(1.7, 5.4, 0.14, '#e0b84a', [x, 37.6, 5 + (i % 2) * 0.3], [0.06, 0, Math.sin(i * 2.1) * 0.12]).box(0.5, 3.4, 0.2, '#a01c1c', [x, 37.8, 5.15 + (i % 2) * 0.3], [0.06, 0, Math.sin(i * 2.1) * 0.12]); } parts.push(B.make(mat, 0.2, root, [0, 44, 0]));
    // 귀면: 들보를 물고 내려다보는 도깨비 얼굴
    const F = clump(); F.ball(2, JADE, [0, 47, 7], [11, 9.6, 6.4]).ball(1, '#356b67', [0, 45.6, 13], [3, 2.5, 2.8]); for (const s of [-1, 1]) { F.ball(1, '#5aa39a', [s * 6.4, 43.4, 10.6], [3.6, 2.9, 2.6]).box(7.4, 2, 3, DARK, [s * 4.9, 51.4, 12.2], [0, 0, s * 0.42]).add(horn(15, 2.1, 1.3), BONE, [s * 6.6, 53, 7], [s * 0.1, s > 0 ? 0 : Math.PI, -0.5]).add(new THREE.ConeGeometry(1.1, 7.5, 6), BONE, [s * 5.4, 38.4, 11.4], [Math.PI, 0, s * 0.08]).add(new THREE.ConeGeometry(2.4, 6, 5), JADE, [s * 11.6, 48.4, 6], [0, 0, -s * 1.25]); for (let i = 0; i < 3; i++) F.add(new THREE.ConeGeometry(0.75, 2.7, 5), BONE, [s * (0.9 + i * 1.35), 40, 12.4 - i * 0.3], [Math.PI, 0, 0]); for (let i = 0; i < 4; i++) F.ball(0, DARK, [s * (2.6 + i * 2.6), 55.4 - i * 1.5, 5.4], [2, 2.6, 2]); } F.box(12.6, 1.6, 3.4, '#5a1420', [0, 41.4, 11]).ball(1, GOLD, [0, 52.6, 12.4], [1.7, 1.7, 1]); const face = F.make(mat, 0.2, root, [0, 47, 7]); parts.push(face);
    const E = clump(); for (const s of [-1, 1]) E.ball(1, '#ffd23a', [s * 4.6, 48.5, 12.3], [2.1, 1.45, 1.3]).ball(0, '#ff3a1a', [s * 4.4, 48.4, 13.4], [0.75, 1, 0.6]); face.add(E.make(lit, 0, new THREE.Group(), [0, 47, 7])); face.children.at(-1).position.set(0, 0, 0);
    // 문 안: 소용돌이치는 저쪽
    const v = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 + 1, hh + 1.5), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main() { u = uv - vec2(0.5, 0.45); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float t, k; varying vec2 u; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float r = length(u * vec2(0.95, 1.05)), a = atan(u.y, u.x) + 2.6 * log(r + 0.05) + t * 0.55; vec2 q = vec2(cos(a), sin(a)) * (2.2 + r * 5.0); float w = n(q + t * 0.2) * 0.6 + n(q * 2.3 - t * 0.35) * 0.4, arm = smoothstep(0.42, 0.72, w); vec3 c = mix(vec3(0.05, 0.015, 0.13), vec3(0.42, 0.13, 0.85), arm); c = mix(c, vec3(0.45, 0.95, 1.0), smoothstep(0.66, 0.86, w) * 0.85); c += vec3(0.85, 0.75, 1.0) * smoothstep(0.24, 0.0, r) * (0.75 + 0.25 * sin(t * 3.0)); gl_FragColor = vec4(c * (0.15 + 0.95 * k), 1.0); }` })); v.position.set(0, hh / 2, -1.6); v.userData.rest = v.position.clone(); root.add(v); parts.vortex = v;
  }
  const toWorld = (x, y, z, o = V()) => o.set(at.x + Math.cos(yaw) * x + Math.sin(yaw) * z, at.y + y, at.z - Math.sin(yaw) * x + Math.cos(yaw) * z);
  return {
    root, at, get yaw() { return yaw; }, get broken() { return fall >= 0; }, world: toWorld,
    /** 문이 바라보는 쪽(+z)이 yaw. */
    raise(x, z, a) { if (!built) build(); at.set(x, groundAt(x, z) - 0.4, z); yaw = a; root.position.copy(at); root.rotation.y = a; root.visible = true; open = want = 0; fall = -1; for (const p of parts) { p.position.copy(p.userData.rest); p.rotation.set(0, 0, 0); p.visible = true; p.userData.v = null; } parts.vortex.visible = true; parts.vortex.scale.setScalar(1); for (const l of lamps) l.visible = true; },
    hide() { root.visible = false; }, swing(v) { want = v; },
    /** 무너져 내린다. */
    crumble() { fall = 0; parts.forEach((p, i) => { p.userData.v = V(rnd(5, -5), rnd(4, 0), rnd(9, -2)); p.userData.w = V(rnd(0.5, -0.2), rnd(0.2, -0.2), rnd(0.4, -0.4)); p.userData.at = 0.7 + (i % 5) * 0.28 + rnd(0.3); p.userData.hit = false; }); },
    /** 닫힌 문과 기둥은 지나갈 수 없다. 소용돌이도 되밀어 낸다. */
    block(p) { if (!root.visible || fall > 1) return; const dx = p.x - at.x, dz = p.z - at.z, x = Math.cos(yaw) * dx - Math.sin(yaw) * dz, z = Math.sin(yaw) * dx + Math.cos(yaw) * dz; if (Math.abs(x) > DOOR.half + 14 || p.y > at.y + 52 || Math.abs(z) > 7) return; const q = z >= 0 ? 7 : -7; toWorld(x, 0, q, P); p.x = P.x; p.z = P.z; },
    update(dt, t) {
      if (!root.visible) return; U.t.value = t; open = damp(open, want, want > open ? 2.2 : 4, dt); U.k.value = damp(U.k.value, fall < 0 ? 0.35 + 0.65 * want : 0, 2, dt); for (const h of leaves) if (fall < 0) h.rotation.y = -h.userData.s * open * 1.9;
      lamps.forEach((l, i) => { l.scale.setScalar(1 + 0.16 * Math.sin(t * 7 + i * 2)); if (fall < 0 && Math.random() < dt * 5) on.ember(l.getWorldPosition(P), '#7fe8ff'); });
      if (open > 0.3 && fall < 0 && Math.random() < dt * 22) on.ember(toWorld(rnd(DOOR.half, -DOOR.half), rnd(26), 2, P), Math.random() < 0.6 ? '#a86aff' : '#7fe8ff');
      if (fall >= 0) { fall += dt; parts.vortex.scale.setScalar(Math.max(0.01, 1 - smooth(0, 1.2, fall))); parts.vortex.visible = fall < 1.2; root.position.x = at.x + (fall < 1.4 ? rnd(0.5, -0.5) : 0); for (const l of lamps) if (fall > 0.8) l.visible = false; for (const p of parts) { const u = p.userData; if (!u.v || fall < u.at) continue; u.v.y -= 26 * dt; p.position.addScaledVector(u.v, dt); p.rotation.x += u.w.x * dt; p.rotation.y += u.w.y * dt; p.rotation.z += u.w.z * dt; if (!u.hit && p.position.y < 6) { u.hit = true; on.boom(toWorld(p.position.x, 0, p.position.z), 1); } if (p.position.y < -60) p.visible = false; } }
    },
  };
}
