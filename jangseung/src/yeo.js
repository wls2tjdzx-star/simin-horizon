// 지하여장군: 땅속에 뿌리를 내린 나무 여장승. 손 대신 뿌리로 싸우고, 땅으로 꺼졌다가 발밑에서 솟는다. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { grand, dare } from './grand.js';
import { ROAM, bed, leash, ARENA, clamp, lerp, damp, wrap, yawTo, smooth, rnd, toon, shape, stone, groundAt, puppetry, knit } from './util.js';

import { loft, meld, pair, many } from './bestiary.js';
const HP = 6000, POISE = 100, DEEP = -30;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), fwd = (a, r, out) => out.set(-Math.sin(a) * r, 0, -Math.cos(a) * r);

/** 뿌리 하나: 밑동에서 끝까지 휘는 굵은 관. 매 순간 모양을 다시 짓는다. */
function createRoot(scene, mat, ink, i) {
  const N = 14, K = 7, n = (N + 1) * K, idx = []; for (let a = 0; a < N; a++) for (let k = 0; k < K; k++) { const p = a * K + k, q = a * K + ((k + 1) % K); idx.push(p, p + K, q, q, p + K, q + K); }
  const make = (m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; scene.add(o); return o; }, skin = make(mat), rim = make(ink); skin.castShadow = true;
  const c = Array.from({ length: N + 1 }, () => V()), p1 = V(), p2 = V(), T = V(), S = V(), B = V(), ref = V(0.31, 0.12, 0.94), d = V();
  return {
    i, base: V(), tip: V(), to: V(), g: 0, gTo: 0, lift: 6, liftTo: 6, thick: 0.95, fast: 6, held: false,
    show(v) { skin.visible = rim.visible = v; },
    update(dt, t) {
      this.g = damp(this.g, this.gTo, this.gTo > this.g ? 11 : 6, dt); this.lift = damp(this.lift, this.liftTo, 9, dt); this.tip.lerp(this.to, 1 - Math.exp(-this.fast * dt)); if (this.g < 0.03) { this.show(false); return; } this.show(true);
      const { base, tip, g } = this; p1.set(base.x, base.y + this.lift, base.z); p2.copy(base).sub(tip).multiplyScalar(0.22).add(tip); p2.y = tip.y + this.lift * 0.45;
      for (let a = 0; a <= N; a++) { const u = (a / N) * g, w = 1 - u, sw = Math.sin(u * Math.PI) * 0.45; c[a].set(0, 0, 0).addScaledVector(base, w * w * w).addScaledVector(p1, 3 * w * w * u).addScaledVector(p2, 3 * w * u * u).addScaledVector(tip, u * u * u); c[a].x += Math.sin(t * 2.3 + u * 7 + i) * sw; c[a].z += Math.cos(t * 1.9 + u * 6 + i * 2) * sw; }
      const P = skin.geometry.attributes.position, Q = rim.geometry.attributes.position, M = skin.geometry.attributes.normal;
      for (let a = 0; a <= N; a++) { T.copy(c[Math.min(N, a + 1)]).sub(c[Math.max(0, a - 1)]).normalize(); S.crossVectors(T, ref).normalize(); B.crossVectors(S, T); const u = a / N, r = a === N ? 0.03 : this.thick * (1 - u * 0.86) * (1 + 0.13 * Math.sin(a * 2.4 + i)) * Math.min(1, g * 1.6);
        for (let k = 0; k < K; k++) { const an = (k / K) * 6.283 + u * 2.2, q = a * K + k, rr = r * (1 + 0.16 * Math.sin(k * 2.7 + a * 1.3)); d.copy(S).multiplyScalar(Math.cos(an)).addScaledVector(B, Math.sin(an)); M.setXYZ(q, d.x, d.y, d.z); P.setXYZ(q, c[a].x + d.x * rr, c[a].y + d.y * rr, c[a].z + d.z * rr); const e = rr + 0.1; Q.setXYZ(q, c[a].x + d.x * e, c[a].y + d.y * e, c[a].z + d.z * e); } }
      P.needsUpdate = Q.needsUpdate = M.needsUpdate = true;
    },
  };
}

export function createYeo(scene, on, glow) {
  const root = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(body);
  const wood = toon('#ffffff', { vertexColors: true, emissive: '#000000' }), hair = toon('#2a2226'), dark = toon('#241a19'), ivory = toon('#efe4c8'), gold = toon('#e0ad3f', { emissive: '#3a2503' }), red = toon('#b8322a'), jade = toon('#3f8f78'), bark = toon('#7a5138', { emissive: '#000000' }), ink = new THREE.MeshBasicMaterial({ color: '#1b1718', side: THREE.BackSide });
  const eyeM = new THREE.MeshBasicMaterial({ color: '#2b2322' }), coreM = new THREE.MeshBasicMaterial({ color: '#8a2c26' }), W = (g, o) => stone(g, body, { mat: wood, line: 0.12, tint: '#8d6243', moss: 0.7, ...o }), D = (g, m, o) => shape(g, m, body, { line: 0.08, ...o });
  // 몸기둥: 결이 진 나무, 밑동은 뿌리로 벌어진다
  W(loft([[0, -0.5, 0, 4.25, 4.25], [0, 2, 0, 3.8, 3.8], [0, 6.5, 0, 3.5, 3.5], [0, 10.4, 0, 3.25, 3.2], [0, 12.6, 0, 3.75, 3.15], [0, 13.9, 0, 2.9, 2.5], [0, 14.8, 0, 1.9, 1.9]], 24, 4), { amp: 0.18, freq: 0.4, seed: 21 }); for (let i = 0; i < 12; i++) { const a = 0.8 + (i / 11) * 4.68, x = -Math.sin(a), z = -Math.cos(a); W(loft([[x * 3.1, 11.4 - (i % 3), z * 3.1, 0.14], [x * 3.5 + z * 0.2, 7.5, z * 3.5 - x * 0.2, 0.36, 0.42], [x * 3.75 - z * 0.25, 4, z * 3.75 + x * 0.25, 0.42, 0.5], [x * 4.5, 0.3, z * 4.5, 0.6, 0.6]], 6, 3), { amp: 0.08, seed: i, line: 0.06, tint: i % 2 ? '#7d5338' : '#8d6243' }); }
  W(loft([[-2.2, 7.3, -2.75, 0.1], [-2.45, 7.9, -2.55, 0.5, 0.32], [-2.55, 8.7, -2.5, 0.12]], 7, 3), { amp: 0.05, line: 0.06, tint: '#6b4530' });
  shape(new THREE.CylinderGeometry(4.4, 4.2, 4, 14), dark, body, { at: [0, -1.9, 0] });
  // (땅을 움켜쥔 뿌리)
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + 0.28, x = Math.cos(a), z = Math.sin(a), q = (i % 2 ? 1 : -1) * 0.9, l = 1 + (i % 3) * 0.16; W(loft([[x * 3.4, 3.6, z * 3.4, 0.55, 0.5], [x * 4.2, 1.7, z * 4.2, 0.95, 0.8], [x * 5.4 * l - z * q * 0.4, 0.75, z * 5.4 * l + x * q * 0.4, 0.72, 0.6], [x * 6.7 * l - z * q, 0.35, z * 6.7 * l + x * q, 0.42], [x * 7.9 * l - z * q * 2.2, -0.35, z * 7.9 * l + x * q * 2.2, 0.08]], 8, 3), { amp: 0.12, seed: i, tint: '#6f4a35', line: 0.09 }); }
  // 저고리 깃과 고름: 몸을 감싸 내려와 앞섶에서 만난다
  for (const s of [-1, 1]) { D(loft([[s * 2.3, 14.6, -0.4, 0.3, 0.16], [s * 2.3, 13.7, -2.4, 0.42, 0.16], [s * 1.1, 11.8, -3.45, 0.48, 0.16], [-s * 0.45, 9.9, -3.62, 0.36, 0.14]], 7, 4), red, { line: 0.06 }); D(loft([[s * 1.95, 14.7, -0.6, 0.22, 0.2], [s * 1.9, 13.8, -2.45, 0.28, 0.2], [s * 0.75, 12, -3.5, 0.32, 0.2], [-s * 0.6, 10.3, -3.7, 0.24, 0.16]], 7, 4), ivory, { line: 0.06 }); }
  D(loft([[2.1, 10.3, -3.1, 0.3, 0.14], [2.6, 8.8, -3.05, 0.48, 0.12], [2.35, 6.8, -3.25, 0.52, 0.1], [2.85, 4.4, -3.3, 0.62, 0.05]], 7, 4), red, { line: 0.06 }); D(loft([[2.3, 10.3, -3, 0.3, 0.14], [3.25, 9, -2.55, 0.46, 0.12], [3.1, 7.4, -2.6, 0.5, 0.1], [3.7, 5.8, -2.3, 0.58, 0.05]], 7, 4), red, { line: 0.06 }); D(loft([[1.2, 10.3, -3.55, 0.1], [1.65, 10.75, -3.6, 0.42, 0.26], [2.2, 10.4, -3.35, 0.24, 0.24], [2.95, 10.95, -2.95, 0.46, 0.26], [3.3, 10.6, -2.4, 0.1]], 8, 4), red, { line: 0.06 });
  // 얼굴: 갸름한 턱, 높은 광대, 치켜 올라간 눈매
  const skin = { tint: '#cfa579', moss: 9 };
  W(loft([[0, 13.6, -1, 0.7, 0.8], [0, 14.2, -0.75, 1.75, 1.8], [0, 15.4, -0.4, 2.95, 2.9], [0, 17, -0.1, 3.75, 3.55], [0, 18.7, 0, 3.95, 3.75], [0, 20.4, 0.1, 3.7, 3.6], [0, 21.8, 0.2, 2.9, 3]], 24, 4), { amp: 0.06, seed: 31, ...skin });
  W(loft([[0, 18.9, -3.6, 0.26], [0, 17.9, -3.85, 0.28, 0.3], [0, 17, -4.2, 0.36, 0.4], [0, 16.45, -4.42, 0.5, 0.4], [0, 16.05, -3.85, 0.36, 0.3]], 9, 3), { amp: 0.02, ...skin, line: 0.05 });
  for (const s of [-1, 1]) {
    W(loft([[s * 0.2, 16.6, -4.05, 0.16], [s * 0.52, 16.35, -4.02, 0.28, 0.24], [s * 0.72, 16.35, -3.65, 0.08]], 7, 2), { amp: 0.01, ...skin, line: 0.04 }); W(loft([[s * 1.2, 16.5, -3.45, 0.3], [s * 2.3, 16.75, -3.05, 0.72, 0.5], [s * 3.2, 17.4, -1.9, 0.6, 0.45], [s * 3.7, 18, -0.6, 0.1]], 10), { amp: 0.04, ...skin, line: 0.05 });
    D(loft([[s * 0.55, 19.05, -3.75, 0.08], [s * 1.35, 19.75, -3.7, 0.26, 0.2], [s * 2.5, 20.35, -3, 0.24, 0.18], [s * 3.7, 20.6, -1.7, 0.02]], 7, 4), hair, { line: 0.03 });
    D(loft([[s * 0.55, 17.75, -3.6, 0.05], [s * 1.35, 18, -3.62, 0.5, 0.4], [s * 2.2, 18.35, -3.2, 0.45, 0.36], [s * 3.2, 18.95, -2.2, 0.03]], 10, 4), ivory, { line: 0.04 }); shape(loft([[s * 1.15, 17.85, -4.02, 0.04], [s * 1.68, 18.12, -3.9, 0.32, 0.36], [s * 2.2, 18.38, -3.52, 0.04]], 9, 3), eyeM, body, { line: 0.05 });
    D(loft([[s * 0.42, 17.65, -3.75, 0.05], [s * 1.25, 18.4, -3.98, 0.17, 0.13], [s * 2.3, 18.8, -3.5, 0.2, 0.15], [s * 3.4, 19.25, -2.2, 0.13], [s * 4, 19.8, -1.5, 0.01]], 7, 4), dark, { line: 0 });
    D(loft([[s * 2.1, 16.45, -3.4, 0.05], [s * 2.5, 16.6, -3.15, 0.42, 0.42], [s * 2.95, 16.8, -2.7, 0.05]], 10, 3), red, { line: 0 }); W(loft([[s * 3.6, 15.9, -0.2, 0.22], [s * 4, 16.6, -0.1, 0.3, 0.62], [s * 4.15, 17.8, 0.1, 0.24, 0.72], [s * 4.05, 18.8, 0.2, 0.06]], 8), { amp: 0.03, ...skin, line: 0.06 });
    D(loft([[s * 4.1, 15.9, -0.2, 0.08], [s * 4.25, 15.4, -0.2, 0.36], [s * 4.25, 14.9, -0.2, 0.2], [s * 4.25, 14.6, -0.2, 0.3], [s * 4.25, 13.9, -0.2, 0.04]], 8, 3), jade, { line: 0.05 }); for (let i = -1; i < 2; i++) D(loft([[s * 4.25 + i * 0.08, 14.2, -0.2, 0.06], [s * 4.25 + i * 0.22, 13.2, -0.2, 0.09], [s * 4.25 + i * 0.26, 12.3, -0.2, 0.015]], 5, 2), red, { line: 0.03 });
  }
  const lip = new THREE.CatmullRomCurve3([[-1.75, 15.35, -3.4], [-0.95, 14.7, -3.8], [0, 14.5, -3.95], [0.95, 14.7, -3.8], [1.75, 15.35, -3.4]].map((p) => V(...p))); 
  D(loft([[-2.05, 15.85, -2.95, 0.04], [-1.1, 15.05, -3.35, 0.3, 0.4], [0, 14.85, -3.55, 0.34, 0.48], [1.1, 15.05, -3.35, 0.3, 0.4], [2.05, 15.85, -2.95, 0.04]], 9, 4), dark, { line: 0 });
  D(loft([[-2.3, 16.05, -2.95, 0.03], [-1.2, 15.52, -3.6, 0.2, 0.16], [-0.35, 15.5, -3.98, 0.24, 0.2], [0, 15.38, -4, 0.2, 0.17], [0.35, 15.5, -3.98, 0.24, 0.2], [1.2, 15.52, -3.6, 0.2, 0.16], [2.3, 16.05, -2.95, 0.03]], 8, 3), red, { line: 0.05 }); D(loft([[-2.2, 15.95, -2.9, 0.03], [-1.1, 14.62, -3.45, 0.26, 0.2], [0, 14.35, -3.7, 0.36, 0.27], [1.1, 14.62, -3.45, 0.26, 0.2], [2.2, 15.95, -2.9, 0.03]], 8, 4), red, { line: 0.05 });
  for (let i = 0; i < 8; i++) { const u = 0.12 + i * 0.108, p = lip.getPoint(u), big = i === 1 || i === 6; shape(loft([[0, 0.3, 0.05, 0.17, 0.12], [0, 0, -0.03, 0.17, 0.12], [0, big ? -0.75 : -0.2, 0, big ? 0.02 : 0.1, big ? 0.02 : 0.06]], 7, 2), ivory, body, { at: [p.x, p.y + 0.42, p.z + 0.02 - 0.1 * (1 - Math.abs(p.x) / 2)], rot: [0, -p.x * 0.24, p.x * 0.1], line: 0.03, cast: false }); }
  const core = D(loft([[0, 19.5, -3.72, 0.03], [0, 20.15, -3.78, 0.32, 0.2], [0, 20.95, -3.62, 0.03]], 8, 3), coreM, { line: 0.05 });
  // 쪽진 머리와 가체, 비녀와 떨잠
  D(new THREE.SphereGeometry(4.5, 24, 16, 0, 6.283, 0, 1.75).scale(1, 1.08, 0.98), hair, { at: [0, 17.9, 0.85], rot: [0.42, 0, 0], line: 0.12 });
  const braid = (R, r, y, tilt, turns) => { const parts = [0, 1, 2].map((k) => { const pts = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.283, q = a * turns + (k * 6.283) / 3; pts.push(V(Math.cos(a) * (R + Math.cos(q) * r * 0.55), Math.sin(q) * r * 0.5, Math.sin(a) * (R + Math.cos(q) * r * 0.55))); } return new THREE.CatmullRomCurve3(pts, true); }); for (const c of parts) D(new THREE.TubeGeometry(c, 96, r * 0.62, 7, true), hair, { at: [0, y, 0.5], rot: [tilt, 0, 0], line: 0.09 }); };
  braid(3.75, 1.15, 21.7, 0.1, 9); braid(2.55, 1.05, 23.4, 0.04, 7); D(loft([[0, 23.6, 0.5, 1.9], [0, 24.7, 0.5, 1.7], [0.2, 25.5, 0.6, 1.05], [0, 26, 0.7, 0.3]], 14, 3), hair, { line: 0.1 });
  D(new THREE.CylinderGeometry(0.24, 0.24, 13.4, 9).rotateZ(Math.PI / 2), gold, { at: [0, 22.6, 1.4], rot: [0, 0, 0.07], line: 0.07 }); for (const s of [-1, 1]) D(meld([[loft([[s * 6.1, 22.6 + s * 0.42, 1.4, 0.24], [s * 6.8, 22.6 + s * 0.47, 1.4, 0.62, 0.5], [s * 7.5, 22.7 + s * 0.52, 1.3, 0.3], [s * 8.5, 23.5 + s * 0.52, 1, 0.42, 0.2], [s * 8.9, 24.4 + s * 0.52, 0.9, 0.02]], 9, 3), '#fff'], ...many(3, (i) => [loft([[s * 7, 22.8 + s * 0.5, 1.4, 0.16], [s * (7.2 + i * 0.4), 23.8 + s * 0.5, 1.4 + (i - 1) * 0.4, 0.22, 0.1], [s * (7 + i * 0.7), 24.9 - i * 0.3 + s * 0.5, 1.4 + (i - 1) * 0.6, 0.02]], 6, 2), '#fff'])]), gold, { line: 0.07 });
  for (const [x, y, s] of [[0, 23.1, 1], [-2.5, 22.4, 0.75], [2.5, 22.4, 0.75]]) { const z = -2.9 + Math.abs(x) * 0.32, f = new THREE.Group(); f.position.set(x, y, z - 0.9); f.scale.setScalar(s); body.add(f); shape(meld([0, 1].flatMap((r) => many(6, (k) => { const a = (k + r * 0.5) * 1.047, c = Math.cos(a), q = Math.sin(a), l = r ? 0.75 : 1.25; return [loft([[c * 0.12, q * 0.12, -r * 0.12, 0.1, 0.08], [c * l * 0.6, q * l * 0.6, -0.12 - r * 0.2, 0.3, 0.08], [c * l, q * l, -0.34 - r * 0.3, 0.02]], 6, 2), '#fff']; }))), gold, f, { line: 0.04 }); shape(loft([[0, 0, 0, 0.28], [0, 0, -0.45, 0.3], [0, 0, -0.75, 0.05]], 8, 2), x ? jade : red, f, { line: 0.04 }); }
  // 새긴 글자
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const g2 = cv.getContext('2d'), carve = new THREE.CanvasTexture(cv); carve.colorSpace = THREE.SRGBColorSpace;
  const write = () => { g2.clearRect(0, 0, 256, 1024); g2.fillStyle = '#fff'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = '900 176px "Noto Serif KR", "Noto Serif CJK KR", "Batang", serif'; [...'地下女將軍'].forEach((ch, i) => g2.fillText(ch, 128, 108 + i * 202)); carve.needsUpdate = true; };
  write(); document.fonts?.load('900 176px "Noto Serif KR"', '地下女將軍').then(write).catch(() => {});
  const inkM = new THREE.MeshBasicMaterial({ map: carve, color: '#2a1a16', transparent: true, depthWrite: false }), text = new THREE.Mesh(new THREE.CylinderGeometry(3.86, 4.13, 8.4, 14, 1, true, Math.PI - 0.32, 0.64), inkM); text.position.set(0, 5.4, 0); text.renderOrder = 2; body.add(text);
  const halo = [-1, 1, 0].map((s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#7dffb0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.position.set(s * 1.7, s ? 18.08 : 20.15, s ? -4.8 : -4.7); body.add(m); return m; });

  knit(body, [wood, ivory, red, hair, dark, gold, jade]);

  // 뿌리, 송곳뿌리, 흙더미, 날아가는 비녀, 꼬마 장승
  const R = Array.from({ length: 8 }, (_, i) => createRoot(scene, bark, ink, i));
  const spikes = Array.from({ length: 18 }, (_, i) => { const g = new THREE.Group(); scene.add(g); stone(new THREE.ConeGeometry(0.85, 5.4, 7, 5), g, { mat: wood, at: [0, 1.9, 0], amp: 0.26, freq: 0.8, line: 0.07, tint: '#7a5138', seed: i * 3, moss: 9 }); stone(new THREE.ConeGeometry(0.42, 2.6, 6, 3), g, { mat: wood, at: [0.8, 0.9, 0.2], rot: [0, 0, -0.5], amp: 0.12, line: 0.06, tint: '#7a5138', seed: i, moss: 9 }); g.visible = false; return { g, t: 9 }; }); let si = 0;
  const mound = new THREE.Group(); scene.add(mound); for (let i = 0; i < 6; i++) { const a = i * 1.05; stone(new THREE.IcosahedronGeometry(i ? 1.7 : 2.6, 1), mound, { mat: wood, at: i ? [Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5] : [0, 0.4, 0], amp: 0.55, freq: 0.7, line: 0.09, tint: '#7d5f3e', seed: i * 9, moss: 9 }); } mound.visible = false;
  const pins = Array.from({ length: 10 }, () => { const g = new THREE.Group(); scene.add(g); shape(new THREE.CylinderGeometry(0.13, 0.05, 3.4, 7).rotateX(Math.PI / 2), gold, g, { line: 0.05 }); shape(new THREE.SphereGeometry(0.38, 10, 8), red, g, { at: [0, 0, 1.75], line: 0.05 }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffcf5a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 })); s.scale.setScalar(2.6); g.add(s); g.visible = false; return { g, on: false, v: V() }; });
  const kids = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(); scene.add(g); const m = toon(['#a8694a', '#8f5a44', '#b27a52', '#96664a'][i]); shape(new THREE.CylinderGeometry(0.42, 0.52, 2.1, 10), m, g, { at: [0, 1.05, 0], line: 0.04 }); shape(new THREE.SphereGeometry(0.58, 12, 9, 0, 6.283, 0, 1.7), hair, g, { at: [0, 2.05, 0.06], line: 0.035 }); shape(new THREE.SphereGeometry(0.26, 10, 8), hair, g, { at: [0, 2.75, 0.1], line: 0.03 }); for (const s of [-1, 1]) { shape(new THREE.SphereGeometry(0.14, 8, 6), ivory, g, { at: [s * 0.2, 1.72, -0.42], line: 0.025 }); shape(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#d8321f' }), g, { at: [s * 0.2, 1.72, -0.54] }); shape(new THREE.SphereGeometry(0.1, 8, 6).scale(1, 1, 0.3), red, g, { at: [s * 0.32, 1.42, -0.42] }); } shape(new THREE.BoxGeometry(0.34, 0.14, 0.1), ivory, g, { at: [0, 1.25, -0.5], line: 0.02 }); g.visible = false; return { g, on: false, t: 0, hop: 0, v: V() }; });

  const tmp = V(), P = V(), Q = V(), idleC = new THREE.Color('#2b2322'), hot = new THREE.Color(), WHITE = new THREE.Color('#fff3d6');
  const b = {
    id: 'ji', name: '지하여장군', full: '지하여장군 나무장승', max: HP, tough: POISE, lines: { wake: '지하여장군이 땅을 뚫고 나온다', rage: '여장군이 노했다', won: '여장군이 다시 뿌리내렸다', left: '여장군의 기운이' },
    root, body, hides: [[wood, 0.42], [bark, 0.3]], pos: root.position, yaw: Math.PI, hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1, tilt: 0, lean: 0, squash: 0, flash: 0, wake: 0, tasks: [], act: [], last: '', alive: true, count: 0, far: false,
    get buried() { return b.pos.y < b.base - 2; }, base: 0, bound: 0, get down() { return b.state === 'down'; },
    show(v) { root.visible = v; if (!v) { R.forEach((r) => { r.g = r.gTo = 0; r.show(false); }); wipe(); } },
    reset(power, pace) { Object.assign(b, { hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1.2, tilt: 0, lean: 0, squash: 0, flash: 0, wake: 0, power, pace, tasks: [], last: '', alive: true, yaw: Math.PI, count: 0, far: false, base: 0, bound: 0 }); b.act.length = 0; b.pos.set(0, 0, 0); body.visible = true; body.position.set(0, 0, 0); R.forEach((r) => { r.g = r.gTo = 0; r.held = false; }); wipe(); },
    aim(out) { return out.set(b.pos.x, Math.max(b.pos.y, b.base) + 9.5, b.pos.z); }, head(out) { return body.localToWorld(out.set(0, 18, -4)); },
    hurt(dmg, poise) {
      if (!b.alive || b.pos.y < b.base - 4 || ['sleep', 'wake', 'turn'].includes(b.state)) return 0;
      const d = dmg * (b.down ? 2.2 : 1); b.flash = 1; if (b.puppet) { b.puppet(dmg, poise); return d; } b.hp = Math.max(0, b.hp - d);
      if (b.hp <= 0) { b.alive = false; clear(); wipe(); go('die'); on.fell(); return d; }
      if (!b.down) { b.poise = Math.min(POISE, b.poise + poise); if (b.poise >= POISE) { clear(); go('down'); on.broken(); } }
      if (b.phase === 1 && b.hp < HP * 0.5 && !b.down) { b.phase = 2; clear(); go('turn'); on.rage(); }
      return d;
    },
    /** 꼬마 장승을 친다. */
    swat(x, z, r, y = 0) { for (const k of kids) if (k.on && k.t > 0.4 && y < k.g.position.y + 3.6 && Math.hypot(k.g.position.x - x, k.g.position.z - z) < r + 1) { k.on = false; k.g.visible = false; on.popped(k.g.position); } },
    /** 가까이 붙은 꼬마 장승. 겨냥이 먼저 간다. */
    prey(p, r = 7) { let best = null, d = r; for (const k of kids) if (k.on && k.t > 0.4) { const e = k.g.position.distanceTo(p); if (e < d) { d = e; best = k.g.position; } } return best; },
    get kids() { return kids.filter((k) => k.on).length; },
    start() { go('wake'); b.pos.y = DEEP; on.wake(); }, update,
  };
  const go = (s) => { b.state = s; b.t = 0; b.beat = (b.beat ?? 0) + 1; };
  const wipe = () => { for (const p of pins) { p.on = false; p.g.visible = false; } for (const k of kids) { k.on = false; k.g.visible = false; } for (const s of spikes) { s.t = 9; s.g.visible = false; } mound.visible = false; };
  const clear = () => { b.tasks.length = 0; b.act.length = 0; b.far = false; mound.visible = false; on.unmark(); for (const p of pins) if (p.on && p.hold) { p.on = false; p.g.visible = false; } R.forEach((r) => { r.held = false; r.gTo = 0; }); };
  const later = (at, f) => b.tasks.push({ at, f }), during = (from, to, run) => b.act.push({ from, to, run }), quick = () => (b.phase === 2 ? 0.86 : 1) / (b.pace ?? 1);
  const plant = (r, x, z, reach = 0) => { r.held = true; if (r.g < 0.1 || reach) { r.base.set(x, groundAt(x, z) - 0.7, z); if (r.g < 0.1) r.tip.set(x, bed(x, z) + 0.5, z); } r.gTo = 1; };
  const jab = (x, z, big = 1) => { const s = spikes[si++ % spikes.length]; s.t = 0; s.g.position.set(x, -6, z); s.g.rotation.set(rnd(0.25, -0.25), rnd(6), rnd(0.25, -0.25)); s.g.scale.setScalar(big * rnd(1.15, 0.9)); s.g.visible = true; };

  // ---- 공격들 ----
  const MOVES = {
    // 뿌리 창: 땅속으로 달려와 줄줄이 솟는다
    spear: { len: () => 0.85 * quick() + 1.9, go(hero) {
      const a0 = yawTo(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z), two = b.phase === 2, n = two ? 5 : 7, wind = 0.85 * quick(), d = Math.hypot(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z), step = Math.max(3.3, (d + 4 - 8) / (n - 1)); later(wind - 0.3, () => on.glint(b.head(V()))); on.sound('charge');
      for (const [li, off] of (two ? [0, -0.42, 0.42] : [0]).entries()) { let hit = false; for (let i = 0; i < n; i++) { fwd(a0 + off, 8 + i * step, P).add(b.pos); const x = P.x, z = P.z, at = wind + i * 0.09 + li * 0.05; if (!ROAM.out && Math.hypot(x, z) > ARENA) continue; let m = null; later(i * 0.05, () => { m = on.mark(x, z, 2.4, at - i * 0.05); }); later(at, () => { if (m) on.free(m); jab(x, z); on.stab(x, z); if (!hit && Math.hypot(b.me.pos.x - x, b.me.pos.z - z) < 2.7 && b.me.alt < 3.6) { hit = true; on.touch(18, P.set(x, 0, z), { push: 9 }); } }); } }
      for (const s of [0, 1]) { const r = R[s]; fwd(b.yaw + (s ? -0.6 : 0.6), 7, P).add(b.pos); const x = P.x, z = P.z; during(0, wind, (t) => { plant(r, x, z); r.liftTo = 9; r.to.set(x, bed(x, z) + 11 + t * 2, z); }); during(wind, wind + 0.7, () => { r.to.set(x, bed(x, z) - 3, z); r.fast = 16; r.liftTo = 2; }); }
    } },
    // 채찍: 굵은 뿌리가 땅을 훑는다. 뛰어넘는다
    whip: { len: () => 1.05 * quick() + (b.phase === 2 ? 2.35 : 1.3), go(hero) {
      const w = 1.05 * quick(), L = clamp(Math.hypot(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z), 10, 24) + 3, r = R[2], s = Math.random() < 0.5 ? -1 : 1; on.fan(b.pos, b.yaw, L, w);
      const pass = (t0, dir) => { let hit = false; later(t0 - 0.3, () => on.glint(r.tip.clone())); later(t0, () => on.sound('sweep')); during(t0, t0 + 0.6, (t) => { const a = b.yaw + dir * lerp(1.95, -1.95, (t - t0) / 0.6); fwd(a, 4.4, P).add(b.pos); r.base.set(P.x, bed(P.x, P.z) + 0.4, P.z); fwd(a, L, P).add(b.pos); r.to.set(P.x, groundAt(P.x, P.z) + 0.7, P.z); r.tip.copy(r.to); r.fast = 80; r.lift = r.liftTo = 0.4; r.thick = 1.15; on.dust(P, 2); for (let q = 9; q < L; q += 5) { fwd(a, q, Q).add(b.pos); on.smash(Q.x, Q.z, 1.5, 3); }
        const me = b.me, ha = yawTo(me.pos.x - b.pos.x, me.pos.z - b.pos.z), d = Math.hypot(me.pos.x - b.pos.x, me.pos.z - b.pos.z); if (!hit && Math.abs(wrap(ha - a)) < 0.2 && d < L + 1.2 && me.alt < 1.4) { hit = true; if (on.touch(22, r.tip, { push: 15 }) === 'parry') b.cut = b.t + 0.9; } }); };
      during(0, w, (t) => { fwd(b.yaw + s * 1.95, 4.4, P).add(b.pos); plant(r, P.x, P.z, 1); r.thick = 1.15; fwd(b.yaw + s * 1.95, L * 0.8, P).add(b.pos); r.to.set(P.x, bed(P.x, P.z) + 3 + 5 * (1 - t / w), P.z); r.liftTo = 6; r.fast = 8; }); pass(w, s); if (b.phase === 2) pass(w + 1.05, -s);
    } },
    // 잠행: 땅속으로 꺼져 쫓아와 발밑에서 솟는다
    burrow: { len: () => burrowLen(), go(hero) {
      const n = b.phase === 2 ? 2 : 1; let t0 = 0; on.sound('roar'); for (let i = 0; i < n; i++) { dive(hero, t0, i === n - 1); t0 += diveLen(); }
    } },
    // 땅 삼키기: 둘레의 흙이 빨려 들어가고, 뿌리가 오므라든다
    swallow: { len: () => 4.4, go(hero) {
      const c = V(hero.pos.x, 0, hero.pos.z), _ = leash(c, 12), cy = c.y = bed(c.x, c.z); const m = on.mark(c.x, c.z, 10.5, 0.95); let m2 = null; on.sound('charge');
      later(0.95, () => { on.free(m); on.hole(c, 9.5, 1.1); }); later(1.9, () => { m2 = on.mark(c.x, c.z, 6.2, 1.3); }); later(2.85, () => on.glint(P.set(c.x, cy + 5, c.z).clone()));
      during(0.95, 3.15, () => { on.pull(c, 12, 6.6 * b.dt * (b.phase === 2 ? 1.12 : 1)); on.swirl(c, 10); });
      for (let i = 0; i < 5; i++) { const r = R[i], a = (i / 5) * 6.283, x = c.x + Math.cos(a) * 10, z = c.z + Math.sin(a) * 10; during(0.7, 3.12, (t) => { plant(r, x, z); r.liftTo = 8; r.to.set(x + Math.cos(a) * 1.5, cy + 9 + Math.sin(t * 5 + i), z + Math.sin(a) * 1.5); r.fast = 6; }); during(3.12, 3.7, () => { r.to.set(c.x + Math.cos(a), cy + 0.6, c.z + Math.sin(a)); r.fast = 32; r.liftTo = 7; }); }
      later(3.22, () => { if (m2) on.free(m2); on.impact(c, 6.2, 30); });
    } },
    // 다듬이질: 두 뿌리가 박자를 친다. 고리를 박자에 맞춰 넘는다
    pound: { len: () => 1 + beats() * gap() + 0.7, go() {
      const n = beats(), g = gap(); on.sound('charge'); for (const s of [0, 1]) { const r = R[s]; during(0, 1 + n * g, (t) => { const u = b.yaw + (s ? -0.42 : 0.42); fwd(u, 5.6, P).add(b.pos); plant(r, P.x, P.z, 1); r.thick = 1.35; fwd(u, 11, P).add(b.pos); const beat = Math.round((t - 1) / g), mine = ((beat % 2) + 2) % 2 === s, e = (t - 1) - beat * g, hit = mine && beat >= 0 && beat < n && e > -0.1 && e < 0.16; r.to.set(P.x, bed(P.x, P.z) + (hit ? 0.7 : 11.5), P.z); r.fast = hit ? 42 : 8; r.liftTo = hit ? 7 : 10; }); }
      for (let i = 0; i < n; i++) { later(1 + i * g - 0.26, () => on.glint(R[i % 2].tip.clone())); later(1 + i * g, () => { fwd(b.yaw + (i % 2 ? -0.42 : 0.42), 11, P).add(b.pos); on.beat(P.clone(), i); }); }
    } },
    // 비녀: 머리 위에 띄웠다가 하나씩 쏜다. 받아치면 되돌아간다
    pins: { len: () => 1.15 * quick() + (b.phase === 2 ? 10 : 6) * 0.24 + 0.7, go(hero) {
      const n = b.phase === 2 ? 10 : 6, w = 1.15 * quick(); on.sound('array'); for (let i = 0; i < n; i++) { const p = pins[i], a = lerp(-1.25, 1.25, n > 1 ? i / (n - 1) : 0.5); Object.assign(p, { on: true, hold: true, back: false, t: 0, a }); p.g.visible = true; p.g.position.copy(b.head(P)); const at = w + i * 0.24; if (i % 3 === 0) later(at - 0.2, () => on.glint(p.g.position.clone())); later(at, () => { if (!p.on) return; p.hold = false; p.t = 0; const T = p.g.position.distanceTo(hero.chest) / 48; p.v.copy(hero.chest).addScaledVector(hero.vel, T * (i % 2 ? 0.75 : 0.15)).sub(p.g.position).normalize().multiplyScalar(48); on.sound('slash'); }); }
    } },
    // 꼬마 장승 부르기
    brood: { len: () => 1.7, go() { on.sound('roar'); on.shake(0.4); const n = b.phase === 2 ? 4 : 2; for (let i = 0; i < n; i++) later(0.45 + i * 0.18, () => { const k = kids[i]; if (k.on) return; fwd(b.yaw + lerp(-0.9, 0.9, i / (n - 1)), 10.5, P).add(b.pos); Object.assign(k, { on: true, t: 0, hop: 0, life: 14, wait: rnd(0.4) }); k.g.position.set(P.x, bed(P.x, P.z) - 2.5, P.z); k.g.visible = true; on.stab(P.x, P.z); }); } },
    // 뿌리 잡기: 하늘에 뜬 상대를 사방에서 움켜쥔다
    snatch: { len: () => 1.15 * quick() + 1.2, go(hero) {
      const w = 1.15 * quick(), c = hero.pos.clone(); let set = false; during(0, w, (t) => { if (t < w * 0.72) c.lerp(P.copy(hero.pos).addScaledVector(hero.vel, 0.12), 1 - Math.exp(-10 * b.dt)); else if (!set) { set = true; on.glint(c.clone()); on.warn(c.clone()); } });
      const x0 = c.x, z0 = c.z; for (let i = 0; i < 5; i++) { const r = R[i], a = (i / 5) * 6.283 + 0.4, x = x0 + Math.cos(a) * 9, z = z0 + Math.sin(a) * 9; during(0, w, () => { plant(r, x, z); r.thick = 1.1; r.liftTo = Math.max(0, c.y - bed(c.x, c.z)) * 0.8 + 3; r.to.set(c.x + Math.cos(a) * 7, c.y + 3, c.z + Math.sin(a) * 7); r.fast = 9; }); during(w, w + 0.45, () => { r.to.set(c.x + Math.cos(a) * 0.7, c.y + 0.8, c.z + Math.sin(a) * 0.7); r.fast = 34; }); }
      later(w + 0.11, () => { on.clap(c.clone()); if (b.me.chest.distanceTo(P.set(c.x, c.y + 1.2, c.z)) < 4.4) on.touch(25, c, { push: 14 }); });
    } },
  };
  const beats = () => (b.phase === 2 ? 5 : 3), gap = () => (b.phase === 2 ? 0.9 : 1) / Math.min(1.08, b.pace ?? 1), chase = () => 1.6 * quick(), diveLen = () => 0.75 + chase() + 0.8 + 0.75, burrowLen = () => diveLen() * (b.phase === 2 ? 2 : 1) + 0.9;
  function dive(hero, t0, lastOne) {
    const lockAt = t0 + 0.75 + chase(), up = lockAt + 0.8; let y0 = 0, m = null, trail = 0, hit = false;
    during(t0, t0 + 0.75, (t) => { const k = (t - t0) / 0.75; b.pos.y = b.base + lerp(y0, DEEP, k * k); if (Math.random() < 0.5) on.dust(b.pos.clone().setY(b.base + 0.3), 3); }); later(t0, () => { on.shake(0.6); on.hole(b.pos.clone().setY(b.base), 7, 0.6); on.sound('thump'); });
    during(t0 + 0.75, up, (t) => { b.pos.y = b.base + DEEP; mound.visible = true; if (t < lockAt) { const dx = hero.pos.x - b.pos.x, dz = hero.pos.z - b.pos.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, Math.max(b.phase === 2 ? 21 : 17, d * 1.3) * b.dt); b.pos.x += (dx / d) * v; b.pos.z += (dz / d) * v; leash(b.pos, 8); } mound.position.set(b.pos.x, groundAt(b.pos.x, b.pos.z) - 0.3 + Math.sin(t * 34) * 0.12, b.pos.z); mound.rotation.y = t * 3; const e = smooth(t0 + 0.75, t0 + 1.05, t) * (1 + 0.4 * smooth(lockAt, up, t)); mound.scale.set(e, e * 0.75, e); trail -= b.dt; if (trail < 0) { trail = 0.13; on.trail(b.pos.x, b.pos.z); } });
    later(lockAt, () => { m = on.mark(b.pos.x, b.pos.z, 8.2, 0.8); on.sound('charge'); b.far = true; }); later(up - 0.32, () => on.glint(P.set(b.pos.x, b.base + 3, b.pos.z).clone()));
    later(up, () => { if (m) on.free(m); mound.visible = false; on.sound('leap'); on.impact(b.pos.clone().setY(b.base), 8.2, 32, { big: true }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; jab(b.pos.x + Math.cos(a) * 8.4, b.pos.z + Math.sin(a) * 8.4, 0.9); } });
    during(up, up + 0.75, (t) => { const k = (t - up) / 0.75; b.pos.y = b.base + (k < 0.4 ? lerp(DEEP, 4, smooth(0, 0.4, k)) : lerp(4, 0, smooth(0.4, 0.85, k))); if (!hit && k < 0.6 && b.me.alt > 4 && Math.hypot(b.me.pos.x - b.pos.x, b.me.pos.z - b.pos.z) < 6.6 && b.me.pos.y < b.pos.y + 25.5) { hit = true; on.touch(28, b.pos, { push: 16 }); } });
    later(up + 0.64, () => { b.pos.y = b.base; b.squash = 0.16; on.thump(b.pos); if (lastOne) b.far = false; });
  }

  const act = (k, a, e) => { if (k !== 'stay') during(a, e, (t) => { for (const s of [0, 1]) { const r = R[s], u = b.yaw + (s ? -0.6 : 0.6); fwd(u, 5.6, P).add(b.pos); plant(r, P.x, P.z, 1); r.thick = 1.3; fwd(u, k === 'slam' ? 11 : 7, P).add(b.pos); r.to.set(P.x, bed(P.x, P.z) + (k === 'slam' ? 0.6 : 13 + Math.sin(t * 7 + s)), P.z); r.liftTo = k === 'slam' ? 3 : 9; r.fast = k === 'slam' ? 30 : 7; } }); };
  Object.assign(MOVES, grand('ji', { b, on, later, during, quick, act }));
  const launch = puppetry(b, { on, go, clear, moves: MOVES });
  function choose(hero) {
    if (b.force) return b.force; const g = dare('ji', b, hero); if (g) return g; const d = Math.hypot(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z), p2 = b.phase === 2, kid = b.kids ? 0 : 1;
    let set = hero.alt > 4.5 ? [['snatch', 3], ['pins', 3], ['burrow', 1.8]] : d > 27 ? [['burrow', 4], ['pins', 1.5], ['spear', 1]] : [['spear', 3], ['whip', d < 25 ? 2.6 : 0], ['burrow', p2 ? 2.2 : 1.7], ['swallow', b.count > 2 ? 1.7 : 0], ['pound', b.count > 1 ? 1.7 : 0], ['pins', 1.5], ['brood', b.count > 3 ? (p2 ? 1.8 : 1.2) * kid : 0]];
    set = set.filter((m) => m[0] !== b.last); let q = Math.random() * set.reduce((a, m) => a + m[1], 0); for (const [n, w] of set) if ((q -= w) <= 0) return n; return set[0][0];
  }

  function update(dt, hero, t, me = hero) {
    b.dt = dt; b.me = me; b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); b.squash = damp(b.squash, 0, 7, dt); b.base = damp(b.base, bed(b.pos.x, b.pos.z), 7, dt); if (b.state === 'move' && b.move !== 'burrow') b.pos.y = b.base; const was = (s) => b.t >= s && b.t - dt < s;
    const face = (rate) => { b.yaw += wrap(yawTo(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z) - b.yaw) * (1 - Math.exp(-rate * dt)); };
    for (const r of R) if (!r.held) { r.gTo = 0; r.thick = damp(r.thick, 0.95, 4, dt); r.fast = 5; }
    const sway = (high = 0) => { const n = b.phase === 2 ? 6 : 4; for (let i = 0; i < n; i++) { const r = R[i]; if (r.held) continue; const a = b.yaw + Math.PI + ((i + 0.5) / n - 0.5) * 4.6; fwd(a, 6.6, P).add(b.pos); if (r.g < 0.12) { r.base.set(P.x, bed(P.x, P.z) - 0.8, P.z); r.tip.set(P.x, bed(P.x, P.z), P.z); } r.gTo = 1; r.liftTo = 6 + high * 0.5; fwd(a, 9.5 + Math.sin(t * 1.4 + i), Q).add(b.pos); r.to.set(Q.x, b.base + 6 + high + Math.sin(t * 1.7 + i * 1.7) * 1.6, Q.z); r.base.x = damp(r.base.x, P.x, 5, dt); r.base.z = damp(r.base.z, P.z, 5, dt); r.base.y = bed(r.base.x, r.base.z) - 0.8; } };
    if (b.state === 'wake') {
      b.pos.y = b.base + lerp(DEEP, 0, smooth(0.15, 1.2, b.t)); b.wake = smooth(0.7, 1.4, b.t); if (b.t < 1.2) { if (Math.random() < 0.5) on.dust(P.set(b.pos.x, b.base + 0.3, b.pos.z), 4); if (was(0.15)) { on.shake(1); on.sound('leap'); on.hole(P.set(b.pos.x, b.base, b.pos.z).clone(), 7.5, 0.7); } } else sway(5); if (was(1.7)) { on.sound('roar'); on.shake(0.9); on.wind(b.pos, 1.6); } if (b.t > 3.2) { b.pos.y = b.base; go('idle'); b.next = 0.4; }
    } else if (b.state === 'turn') {
      b.pos.y = damp(b.pos.y, b.base, 10, dt); sway(8 + Math.sin(b.t * 18)); if (was(0.9)) { on.sound('roar'); on.shake(1.2); on.wind(b.pos, 2.2); on.thump(b.pos); } if (b.t > 2.4) { go('idle'); b.next = 0.3; }
    } else if (b.state === 'down') {
      b.pos.y = damp(b.pos.y, b.base, 12, dt); b.poise = Math.max(0, POISE * (1 - b.t / 5.5)); if (b.t > 5.5) { b.poise = 0; go('idle'); b.next = 0.7; if (b.phase === 1 && b.hp < HP * 0.5 && !b.puppet) { b.phase = 2; go('turn'); on.rage(); } }
    } else if (b.state === 'idle') {
      b.pos.y = damp(b.pos.y, b.base + b.bound, b.bound > 0 ? 30 : 12, dt); sway(); face(2.8); b.poise = Math.max(0, b.poise - 2.5 * dt);
      if (!b.puppet && !hero.dead && b.t > b.next) launch(choose(hero), hero);
    } else if (b.state === 'move') {
      if (['pins', 'burrow', 'pound', 'snatch'].includes(b.move) || b.t < 0.5) face(b.move === 'pound' ? 1.2 : 2.6);
      if (['pins', 'brood', 'spear', 'whip'].includes(b.move)) sway(); else if (b.move === 'pound') sway(-3);
      for (const a of [...b.act]) if (b.t >= a.from && b.t < a.to) { a.run(b.t); if (b.state !== 'move') break; }
      for (const k of [...b.tasks]) if (b.state === 'move' && b.t >= k.at) { const i = b.tasks.indexOf(k); if (i >= 0) { b.tasks.splice(i, 1); k.f(); } }
      if (b.state === 'move' && b.t > (b.cut || b.len)) { clear(); go('idle'); b.next = (b.phase === 2 ? 0.45 : 0.85) / (b.pace ?? 1); }
    } else if (b.state === 'die') {
      b.pos.y = damp(b.pos.y, b.base, 5, dt); if (b.t < 4.4) on.petals(b.pos); if (b.t < 3.2 && Math.random() < dt * 12) { on.dust(P.set(b.pos.x + rnd(5, -5), b.base + rnd(8, 1), b.pos.z + rnd(5, -5)), 4); on.shake(0.14); } { const f = b.over = smooth(1.1, 2.2, b.t) ** 2; body.position.y = 2.7 * f; if (f > 0.97 && !b.thud) { b.thud = true; if (b.t < 3) on.beat(P.set(b.pos.x + Math.sin(b.yaw) * 12, b.base, b.pos.z + Math.cos(b.yaw) * 12).clone(), 0); } }
    }
    // 뿌리
    for (const r of R) r.update(dt, t);
    for (const s of spikes) if (s.t < 2) { s.t += dt; s.g.position.y = groundAt(s.g.position.x, s.g.position.z) - 6 * (1 - smooth(0, 0.09, s.t)) - 6.5 * smooth(0.75, 1.3, s.t); if (s.t > 1.35) { s.t = 9; s.g.visible = false; } }
    // 비녀
    for (const p of pins) if (p.on) {
      p.t += dt; const q = p.g.position; if (p.hold) { const c = Math.cos(b.yaw), n = Math.sin(b.yaw), x = Math.sin(p.a) * 9, y = 21 + Math.cos(p.a) * 6.5; P.set(b.pos.x + x * c - n * 3, b.pos.y + y, b.pos.z - x * n - c * 3); q.lerp(P, 1 - Math.exp(-7 * dt)); p.g.lookAt(P.copy(q).multiplyScalar(2).sub(hero.chest)); continue; }
      q.addScaledVector(p.v, dt); p.g.lookAt(P.copy(q).sub(p.v)); on.gleam(q); let gone = p.t > 3;
      if (p.back) { if (on.counter(q, 95, 6)) gone = true; } else if (q.distanceTo(me.chest) < 1.7) { const res = on.touch(10, P.copy(q).sub(p.v), { push: 4 }); if (res === 'parry') { p.back = true; p.t = 0; p.v.copy(b.aim(P)).sub(q).normalize().multiplyScalar(66); } else if (res === 'hit' || res === 'block') gone = true; } if (!p.back && q.y < groundAt(q.x, q.z) + 0.2) { on.tick(q); on.smash(q.x, q.z, 0.8, 1); gone = true; } if (gone) { p.on = false; p.g.visible = false; }
    }
    // 꼬마 장승: 폴짝폴짝 뛰어와 박치기한다
    for (const k of kids) if (k.on) {
      const q = k.g.position; k.t += dt; if (k.t < 0.4) { q.y = lerp(groundAt(q.x, q.z) - 2.5, groundAt(q.x, q.z), smooth(0, 0.4, k.t)); continue; } k.g.rotation.y = yawTo(me.pos.x - q.x, me.pos.z - q.z); k.wait -= dt;
      if (k.wait > 0) { q.y = groundAt(q.x, q.z); k.hop = 0; continue; } if (!k.hop) { const dx = me.pos.x - q.x, dz = me.pos.z - q.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, 6.2) / 0.55; k.v.set((dx / d) * s, 0, (dz / d) * s); k.bit = false; } k.hop += dt; const u = Math.min(1, k.hop / 0.55); q.x += k.v.x * dt; q.z += k.v.z * dt; q.y = groundAt(q.x, q.z) + 8 * u * (1 - u); k.g.rotation.x = -0.5 * Math.sin(u * Math.PI);
      if (!k.bit && u > 0.35 && Math.hypot(me.pos.x - q.x, me.pos.z - q.z) < 1.5 && Math.abs(me.pos.y - q.y) < 2) { k.bit = true; if (on.touch(9, q, { push: 6 }) === 'parry') { k.on = false; k.g.visible = false; on.popped(q); continue; } } if (u >= 1) { k.wait = rnd(0.75, 0.4); k.hop = 0; k.g.rotation.x = 0; on.tick(q); } if (k.t > k.life) { k.on = false; k.g.visible = false; on.stab(q.x, q.z); }
    }
    // 몸과 빛
    const st = b.state, awake = st !== 'sleep' && st !== 'die'; b.tilt = damp(b.tilt, st === 'down' ? -0.4 : st === 'die' ? -0.12 : st === 'wake' && b.t > 1.6 ? 0.12 : st === 'move' && b.move === 'pound' ? -0.07 + 0.05 * Math.sin(b.t * 6.28) : 0, st === 'down' ? 8 : 5, dt); b.lean = damp(b.lean, st === 'sleep' ? -0.04 : Math.sin(t * 1.5) * 0.035 * (awake ? 1 : 0), 4, dt); if (st !== 'die') { b.over = 0; b.thud = false; }
    body.rotation.set(b.tilt - 1.4 * b.over, st === 'move' && b.buried ? b.t * 4 : 0, b.lean); const sq = 1 - b.squash; body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); root.rotation.y = b.yaw; root.updateMatrixWorld(true);
    const rage = b.phase === 2 ? 1 : 0, lit = b.wake * (st === 'die' ? clamp(1 - b.t) : 1), pulse = 0.5 + 0.5 * Math.sin(t * (rage ? 7 : 2.4)); hot.set(rage ? '#ff3d4f' : '#58f09a'); eyeM.color.copy(idleC).lerp(hot, lit); coreM.color.set('#8a2c26').lerp(b.down ? WHITE : hot, lit * (b.down ? 1 : 0.4 + 0.4 * pulse));
    halo.forEach((s, i) => { const c = i === 2; s.material.color.copy(hot); s.material.opacity = lit * (c ? (b.down ? 0.95 : 0.3) : 0.6); s.scale.setScalar((c ? (b.down ? 9 + pulse * 2 : 3.2) : 3.8) * (0.9 + 0.1 * pulse)); });
    inkM.color.set('#2a1a16').lerp(hot, rage * lit * (0.6 + 0.4 * pulse)); wood.emissive.setRGB(0.49 * b.flash + 0.05 * rage * lit * pulse, 0.38 * b.flash, 0.30 * b.flash); bark.emissive.setRGB(0.12 * rage * lit * pulse, 0, 0);
  }
  b.reset(1, 1); return b;
}
