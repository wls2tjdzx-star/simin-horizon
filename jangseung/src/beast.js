// 네 발로 달리는 두 상대: 쇠를 먹는 불가사리와 꼬리 아홉 달린 구미호. 뼈대와 싸우는 머리는 같고, 생김새와 무공이 다르다. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { dressBeast } from './guise.js';
import { grand, dare } from './grand.js';
import { leash, bed, clamp, lerp, damp, wrap, smooth, rnd, yawTo, groundAt, toon, shape, stone, puppetry } from './util.js';
import { tube } from './imugi.js';
import { loft, meld, tuft, many } from './bestiary.js';

const POISE = 100, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

/** 다리 하나: 엉덩이, 무릎, 발. 굽히면 발이 제자리에 남는다. */
function leg(into, [x, y, z], [r0, r1, r2], mat, matFoot, claw, line) {
  const g = new THREE.Group(), k = new THREE.Group(), f = new THREE.Group(), h = y / 2; g.position.set(x, y, z); into.add(g); k.position.y = -h; g.add(k); f.position.y = -h + r2 * 0.55; k.add(f);
  shape(loft([[0, h * 0.28, r0 * 0.1, r0 * 0.7, r0 * 0.8], [0, h * 0.02, r0 * 0.05, r0 * 0.98, r0 * 1.25], [0, -h * 0.4, -r0 * 0.1, r0 * 0.82, r0 * 0.98], [0, -h * 0.85, 0, r1 * 1.02, r1 * 1.05], [0, -h * 1.08, 0, r1 * 0.75]], 13), mat, g, { line });
  shape(loft([[0, h * 0.1, 0, r1 * 0.8], [0, -h * 0.08, -r1 * 0.12, r1 * 1.04, r1 * 1.12], [0, -h * 0.45, r1 * 0.2, r1 * 0.76, r1 * 0.88], [0, -h * 0.85, 0, r2 * 0.72], [0, -h * 1, 0, r2 * 0.7]], 12), mat, k, { line }); shape(loft([[0, r2 * 0.25, r2 * 0.75, r2 * 0.4, r2 * 0.3], [0, r2 * 0.2, 0, r2 * 0.95, r2 * 0.62], [0, -r2 * 0.12, -r2 * 0.95, r2 * 1.05, r2 * 0.42], [0, -r2 * 0.2, -r2 * 1.65, r2 * 0.8, r2 * 0.28]], 11), matFoot, f, { line });
  for (let i = -1; i <= 1; i++) shape(new THREE.ConeGeometry(r2 * 0.2, r2 * 0.85, 6).rotateX(-1.9), claw, f, { at: [i * r2 * 0.55, -r2 * 0.18, -r2 * 1.65], line: line * 0.5 }); return { g, k, f, h };
}

const DEFS = {
  // ---- 불가사리: 곰의 몸, 코끼리 코, 소의 눈, 범의 발. 쇠를 먹고 불을 뿜는다 ----
  bul: {
    name: '불가사리', full: '쇠 먹는 불가사리', hp: 10500, hy: 6.4, rz: 4.4, len: 6, girth: 4.3, eye: 8, walk: 5.4, hot: '#ffb03a', mad: '#ff4a16',
    lines: { wake: '쇳더미 속에서 불가사리가 일어선다', rage: '불가사리가 벌겋게 달아올랐다', won: '불가사리가 식은 쇳덩이가 되었다', left: '불가사리의 기운이' }, dart: '#ff8a2e', homing: false,
    build({ T, H, mats, glow }) {
      const iron = toon('#ffffff', { vertexColors: true, emissive: '#000000' }), hide = toon('#666a70'), steel = toon('#8f9aa2'), dark = toon('#2f3236'), ivory = toon('#e6dab8'), ember = new THREE.MeshBasicMaterial({ color: '#5a2a14' }); mats.push(iron, hide, steel); const S = (g, into, o) => stone(g, into, { mat: iron, line: 0.11, moss: 9, tint: '#6b6f75', ...o });
      S(loft([[0, 2.3, -9.4, 1.3, 1.4], [0, 2.4, -8.2, 2.6, 2.6], [0, 2.1, -6.3, 3.6, 3.6], [0, 1.1, -3.6, 3.55, 3.35], [0, 0.9, -0.6, 3.35, 3.1], [0, 1.1, 1.6, 2.4, 2.4], [0, 1.4, 3.1, 0.8, 0.9]], 22, 5), T, { amp: 0.3 });
      for (let r = 0; r < 6; r++) for (const s of [-1, 1]) shape(loft([[s * 0.2, 5.6 - Math.abs(r - 1.2) * 0.42, -7.4 + r * 1.55, 0.2, 0.7], [s * 1.8, 5 - Math.abs(r - 1.2) * 0.42, -7.3 + r * 1.6, 0.24, 0.95], [s * 3.1, 3.5 - Math.abs(r - 1.2) * 0.3, -7.1 + r * 1.6, 0.2, 0.8], [s * 3.75, 1.9 - Math.abs(r - 1.2) * 0.2, -6.8 + r * 1.55, 0.05, 0.1]], 7), steel, T, { line: 0.07 });
      for (let r = 0; r < 7; r++) for (let s = -1; s <= 1; s++) { const z = 1.6 - r * 1.45, y = 4.5 + Math.sin(r * 0.52) * 1.35 - Math.abs(s) * 0.75; shape(new THREE.ConeGeometry(0.42, 2.3 - Math.abs(s) * 0.5, 5).translate(0, 0.8, 0), steel, T, { at: [s * 1.75, y - 0.3, z], rot: [0.35, 0, -s * 0.5], line: 0.07 }); }
      // 옆구리의 갈라진 틈으로 속불이 비친다
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) shape(new THREE.BoxGeometry(0.16, 2.2 - i * 0.2, 0.34), ember, T, { at: [s * (3.62 - Math.abs(i - 1.4) * 0.12), 0.9, -1.2 - i * 1.35], rot: [0.35 - i * 0.2, 0, s * 0.12], cast: false });
      S(loft([[0, 0.2, 1.6, 1.7, 1.8], [0, 0.35, 0.2, 2.4, 2.2], [0, 0.2, -1.5, 2.2, 1.95], [0, -0.2, -2.8, 1.45, 1.25], [0, -0.3, -3.5, 0.85]], 17, 4), H, { amp: 0.18, seed: 2 }); S(loft([[-2.3, 0.75, -1.2, 0.3], [-1.3, 1.35, -2.4, 0.55, 0.5], [0, 1.15, -2.85, 0.6, 0.55], [1.3, 1.35, -2.4, 0.55, 0.5], [2.3, 0.75, -1.2, 0.3]], 9), H, { amp: 0.1, seed: 3 });
      const eyes = []; for (const s of [-1, 1]) { const e = new THREE.MeshBasicMaterial({ color: '#2a2622' }); eyes.push(e); shape(loft([[s * 0.8, 0.28, -2.95, 0.05], [s * 1.35, 0.55, -2.85, 0.42, 0.34], [s * 2.05, 0.85, -2.15, 0.05]], 8), e, H, { cast: false }); shape(loft([[s * 0.65, 0.6, -3.2, 0.2], [s * 1.35, 1, -2.95, 0.36, 0.26], [s * 2.35, 1.5, -1.9, 0.05]], 7), dark, H, { line: 0.05 }); S(loft([[s * 1.9, 0.9, -0.2, 0.4], [s * 2.9, 1.7, 0.1, 0.9, 0.22], [s * 3.6, 1.1, 0.5, 0.85, 0.16], [s * 3.5, 0, 0.6, 0.06]], 9), H, { amp: 0.06, line: 0.08 });
        const c = new THREE.CatmullRomCurve3([V(s * 1.15, -1.1, -2.4), V(s * 1.75, -1.7, -4), V(s * 1.7, -0.9, -5.5), V(s * 1.35, 0.4, -6.3)]), g = new THREE.TubeGeometry(c, 14, 0.4, 9), p = g.attributes.position; for (let i = 0; i <= 14; i++) { const o = c.getPoint(i / 14), k = 1 - 0.93 * (i / 14) ** 1.6; for (let j = 0; j <= 9; j++) { const q = i * 10 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } } shape(g, ivory, H, { line: 0.07 }); }
      const jaw = new THREE.Group(); jaw.position.set(0, -1.1, -1.4); H.add(jaw); S(loft([[0, -0.1, 0.6, 1, 0.5], [0, -0.35, -0.5, 1.25, 0.55], [0, -0.2, -1.8, 0.75, 0.35], [0, 0, -2.3, 0.25]], 12), jaw, { amp: 0.08 }); shape(new THREE.SphereGeometry(0.95, 12, 8).scale(1, 0.4, 1.2), ember, jaw, { at: [0, 0.05, -0.8], cast: false });
      const nose = []; let at = H; for (let i = 0; i < 8; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : -0.25, i ? -0.86 : -2.9); at.add(g); at = g; { const r = 1.05 - i * 0.085; S(loft([[0, 0, 0.5, r * 0.85], [0, 0, 0.12, r * 1.06, r * 1.1], [0, 0, -0.35, r * 0.94, r], [0, 0, -0.9, r * 0.86]], 12, 3), g, { amp: 0.04, line: 0.07, seed: i, tint: '#70747a' }); if (i === 7) for (const q of [-1, 1]) shape(loft([[q * 0.2, 0.1, -0.8, 0.24], [q * 0.34, 0.15, -1.3, 0.2], [q * 0.12, 0.1, -1.7, 0.03]], 6, 2), dark, g, { line: 0.04 }); } nose.push(g); }
      const tail = []; at = T; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : 1.4, i ? 0.95 : 3); at.add(g); at = g; shape(loft([[0, 0, -0.35, 0.56 - i * 0.05], [0, 0, 0.3, 0.6 - i * 0.055], [0, 0, 1, 0.5 - i * 0.05]], 8, 2), i > 5 ? dark : hide, g, { line: 0.06 }); tail.push(g); } for (let i = 0; i < 5; i++) shape(new THREE.ConeGeometry(0.3, 1.9, 5).rotateX(Math.PI / 2 + (i - 2) * 0.16).translate((i - 2) * 0.16, 0, 0.9), steel, at, { line: 0.05 });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ff7a26', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); sp.position.set(0, -1.2, -3.2); H.add(sp);
      return { keep: [steel, ivory, dark, ember], bare: [tail[0], nose[0]], legs: [[-2.35, -7.2], [2.35, -7.2], [-2.3, 0.2], [2.3, 0.2]].map(([x, z]) => [x, z, [1.75, 1.3, 1.45]]), skin: hide, foot: hide, claw: ivory, headAt: [0, 2.2, -9.2], mouth: [0, -1.2, -3], eyes, pose(b, t) { jaw.rotation.x = -b.mouth * 0.55; nose.forEach((g, i) => { g.rotation.x = i ? lerp(-0.2 + 0.05 * Math.sin(t * 2 - i * 0.6), 0.3, b.mouth) : lerp(-0.45, 0.5, b.mouth); g.rotation.y = 0.07 * Math.sin(t * 1.6 - i * 0.7); }); tail.forEach((g, i) => { g.rotation.x = i ? 0.1 + 0.06 * Math.sin(t * 2 + i) : 0.5; g.rotation.y = 0.16 * Math.sin(t * 2.4 - i * 0.55); }); ember.color.set('#5a2a14').lerp(b.lit, clamp(b.wake * (0.45 + 0.35 * b.mouth + 0.4 * b.gold) * (0.85 + 0.15 * Math.sin(t * 9)))); if (b.gold > 0.01) iron.color.setRGB(1 + 0.75 * b.gold, 1 - 0.18 * b.gold, 1 - 0.42 * b.gold); else iron.color.set('#ffffff'); hide.color.set('#666a70').multiply(iron.color); sp.material.opacity = b.mouth > 0.4 ? (b.mouth - 0.4) * 1.1 : 0; sp.scale.setScalar(5 + Math.sin(t * 30) * 0.6); } };
    },
    pool: (b, d, air, p2) => air ? [['scrap', 3], ['breath', 2.4], ['pounce', 1.8]] : d > 26 ? [['rush', 3.4], ['pounce', 2], ['scrap', 1.5]] : [['rush', 2.6], ['pounce', 2.2], ['breath', d < 24 ? 2.2 : 0], ['scrap', 1.5], ['quake', b.count > 1 ? 1.7 : 0], ['swat', d < 18 ? 2 : 0]],
  },
  // ---- 구미호: 눈빛 털에 꼬리 아홉. 사라졌다 나타나고, 여우불을 부른다 ----
  gu: {
    name: '구미호', full: '거대 구미호', big: 1.55, hp: 6400, hy: 6.8, rz: 3.4, len: 5, girth: 3.2, eye: 8.5, walk: 8, hot: '#ff9a3c', mad: '#5fd8ff',
    lines: { wake: '눈밭에서 꼬리 아홉이 펼쳐진다', rage: '여인이 거대한 구미호의 본모습을 드러냈다', won: '구미호가 눈 속으로 사라졌다', left: '구미호의 기운이' }, dart: '#59c8ff', homing: true,
    build({ T, H, mats, scene, glow }) {
      const fur = toon('#f3f1ec'), shade = toon('#cdd6e2'), sock = toon('#33323c'), red = toon('#d4553a', { side: THREE.DoubleSide }), black = toon('#22222a'); mats.push(fur, shade); const L = 0.08;
      shape(loft([[0, 4.7, -8.3, 0.9, 1], [0, 3.6, -7.4, 1.35, 1.5], [0, 1.6, -6.2, 2.05, 2.4], [0, 0.55, -4, 1.85, 2.1], [0, 0.55, -1.8, 1.55, 1.7], [0, 0.5, 0.2, 1.95, 2], [0, 0.9, 1.7, 1, 1.1]], 20, 5), fur, T, { line: L });
      shape(meld([...many(11, (i) => { const a = (i / 10 - 0.5) * 3.6, r = i % 2; return [tuft(Math.sin(a) * (1.4 + r * 0.2), 3.1 - Math.abs(a) * 0.35, -7.7 - Math.cos(a) * 0.55, Math.sin(a) * 0.7, -2.3 - r * 0.7, 0.3, 0.55), '#ffffff']; }), ...many(9, (i) => { const a = (i / 8 - 0.5) * 3.2; return [tuft(Math.sin(a) * 1.6, 1.7 - Math.abs(a) * 0.3, -7.2 - Math.cos(a) * 0.7, Math.sin(a) * 0.4, -2.2, 0.9, 0.5), '#ffffff']; }), ...many(12, (i) => [tuft((i % 2 ? 0.35 : -0.35), 2.9 - i * 0.05, -5.6 + i * 0.6, (i % 2 ? 0.3 : -0.3), 0.45, 1.5, 0.42), '#ffffff'])]), fur, T, { line: 0.05 });
      shape(loft([[0, -0.1, 1.2, 0.8, 0.85], [0, 0.15, 0.1, 1.55, 1.35], [0, 0, -1.1, 1.25, 1.05], [0, -0.3, -2.2, 0.62, 0.55], [0, -0.38, -3.5, 0.34, 0.32], [0, -0.36, -3.95, 0.16]], 16, 4), fur, H, { line: L }); shape(loft([[0, -0.12, -3.75, 0.12], [0, -0.16, -4.02, 0.26, 0.2], [0, -0.32, -4.08, 0.06]], 8, 2), black, H, { line: 0.03 });
      const jaw = new THREE.Group(); jaw.position.set(0, -0.75, -0.9); H.add(jaw); shape(new THREE.ConeGeometry(0.62, 2.2, 10).scale(1, 1, 0.45).rotateX(-Math.PI / 2), shade, jaw, { at: [0, -0.1, -1.1], line: 0.05 }); shape(new THREE.ConeGeometry(0.42, 1.9, 8).scale(1, 1, 0.4).rotateX(-Math.PI / 2), red, jaw, { at: [0, 0.1, -1], cast: false });
      const eyes = [], ears = []; for (const s of [-1, 1]) {
        const e = new THREE.MeshBasicMaterial({ color: '#2a2622' }); eyes.push(e); shape(new THREE.SphereGeometry(0.46, 12, 8).scale(1.25, 0.42, 0.5), black, H, { at: [s * 0.78, 0.18, -1.62], rot: [0, s * -0.5, s * 0.42], cast: false }); shape(new THREE.SphereGeometry(0.36, 12, 8).scale(1.2, 0.42, 0.5), e, H, { at: [s * 0.8, 0.18, -1.74], rot: [0, s * -0.5, s * 0.42], cast: false }); shape(new THREE.BoxGeometry(0.16, 0.05, 1.1), red, H, { at: [s * 1.22, 0.3, -1.0], rot: [0.2, s * -0.35, 0], cast: false });
        const g = new THREE.Group(); g.position.set(s * 0.95, 1.05, 0); g.rotation.set(-0.1, 0, -s * 0.28); H.add(g); ears.push(g); shape(new THREE.ConeGeometry(0.68, 2.6, 4).scale(1, 1, 0.5).translate(0, 1.1, 0), fur, g, { line: 0.07 }); shape(new THREE.ConeGeometry(0.4, 1.8, 4).scale(1, 1, 0.4).translate(0, 0.9, -0.22), red, g, { cast: false }); for (let i = 0; i < 4; i++) shape(new THREE.ConeGeometry(0.1, 0.42, 5).rotateX(Math.PI), fur, H, { at: [s * (0.5 - i * 0.06), -0.72, -1.7 - i * 0.45], line: 0.02 }); for (let i = 0; i < 3; i++) shape(new THREE.ConeGeometry(0.4, 1.5, 4).scale(1, 1, 0.5).rotateX(Math.PI), fur, H, { at: [s * (1.35 - i * 0.15), -0.5 - i * 0.3, -0.2 + i * 0.1], rot: [0.5, 0, s * 0.7], line: 0.05 }); }
      shape(new THREE.OctahedronGeometry(0.3).scale(0.7, 1.4, 0.5), red, H, { at: [0, 0.95, -1.4], rot: [0.5, 0, 0], cast: false });
      const tails = Array.from({ length: 9 }, (_, i) => { const q = tube(12, 8, i % 2 ? shade : fur, scene), tip = shape(new THREE.ConeGeometry(0.72, 2.6, 8).translate(0, 0.9, 0), red, scene, { line: 0.06 }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#59c8ff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return { q, tip, s, k: 0, to: V() }; }), B = V(), P = V(), D = V(), R = V();
      return { legs: [[-1.35, -5.4], [1.35, -5.4], [-1.45, 0.2], [1.45, 0.2]].map(([x, z]) => [x, z, [1.05, 0.62, 0.72]]), skin: fur, foot: sock, claw: black, headAt: [0, 4.6, -8], mouth: [0, -0.6, -3], eyes, tails,
        show(v) { for (const l of tails) { l.q.mesh.visible = l.tip.visible = l.s.visible = v; } },
        pose(b, t, dt) {
          jaw.rotation.x = -b.mouth * 0.6; ears.forEach((g, i) => { g.rotation.x = -0.1 - 0.5 * b.mouth + 0.06 * Math.sin(t * 3 + i * 2); }); B.set(0, 1.6, 1.8); T.localToWorld(B); const c = Math.cos(b.yaw), n = Math.sin(b.yaw), sink = (b.sunk ?? 0) * 1.55;
          tails.forEach((l, i) => { const a = (i - 4) / 4, wide = lerp(0.35, 1.05, b.fan); l.k = damp(l.k, l.hold > 0 ? 1 : 0, l.hold > 0 ? 24 : 6, dt); l.hold = (l.hold ?? 0) - dt;
            for (let j = 0; j < 12; j++) { const u = j / 11, s = u * 13 * 1.55, w = Math.sin(t * 1.9 + i * 0.8 - u * 3.4) * (0.4 + 1.5 * u), side = Math.sin(a * wide * 1.35) * s * (0.55 + 0.45 * u) + w * 0.8, up = Math.cos(a * wide * 1.1) * s * lerp(0.35, 0.72, b.fan) * (0.5 + 0.7 * u) + w * 0.35, back = s * lerp(0.82, 0.6, b.fan) * (1 - 0.35 * u); P.set(B.x + side * c + back * n, B.y + up, B.z - side * n + back * c); if (l.k > 0.01) { R.copy(B).lerp(l.to, 0.5); R.y += 16; D.copy(B).multiplyScalar((1 - u) ** 2).addScaledVector(R, 2 * u * (1 - u)).addScaledVector(l.to, u * u); P.lerp(D, l.k); } P.y = Math.max(P.y, groundAt(P.x, P.z) + 0.5) - sink; l.q.P[j].copy(P); l.q.R[j] = (0.42 + 1.02 * Math.sin(Math.PI * u ** 0.8) * (1 - 0.1 * u)) * 1.55; } l.q.done();
            D.copy(l.q.P[11]).sub(l.q.P[9]).normalize(); l.tip.position.copy(l.q.P[11]).addScaledVector(D, -0.4); l.tip.scale.setScalar(1.55); l.tip.quaternion.setFromUnitVectors(UP, D); l.s.position.copy(l.tip.position).addScaledVector(D, 2.5); l.s.material.opacity = b.gold * 0.75; l.s.scale.setScalar(5 + 0.5 * Math.sin(t * 6 + i)); });
          fur.color.setRGB(0.95 - 0.12 * b.gold, 0.945, 0.925 + 0.2 * b.gold);
        } };
    },
    pool: (b, d, air, p2) => air ? [['fires', 3], ['pounce', 2.4], ['vanish', 2]] : d > 26 ? [['vanish', 3], ['rush', 2.4], ['fires', 1.6]] : [['tails', 3], ['rush', 2.4], ['vanish', 2.2], ['fires', 1.7], ['howl', b.count > 1 ? 1.7 : 0], ['swat', d < 18 ? 1.8 : 0]],
  },
};

export function createBeast(scene, on, glow, id) {
  const D = DEFS[id], HP = D.hp, G = D.big ?? 1, root = new THREE.Group(), body = new THREE.Group(), T = new THREE.Group(), H = new THREE.Group(), mats = []; scene.add(root); root.add(body); root.scale.setScalar(G); T.position.set(0, D.hy, D.rz); body.add(T);
  const look = D.build({ T, H, mats, scene, glow }); H.position.set(...look.headAt); T.add(H); mats.push(look.skin);
  const legs = look.legs.map(([x, z, r], i) => { const front = i < 2; return Object.assign(leg(front ? T : body, front ? [x, D.hy * 0.98, z] : [x, D.hy * 0.98, D.rz + z], r, look.skin, look.foot, look.claw, 0.08), { front, i }); }); for (const l of legs) if (l.front) l.g.position.y = 0;
  const halo = look.eyes.map((_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })), s = i ? 1 : -1; m.position.set(s * (id === 'bul' ? 1.5 : 0.85), id === 'bul' ? 0.55 : 0.2, id === 'bul' ? -3.5 : -2.1); H.add(m); return m; });
  const darts = Array.from({ length: 10 }, () => { const g = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: D.dart, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.scale.setScalar(D.homing ? 4 : 3); if (D.homing) g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 1.5, 1.8) }))); else shape(new THREE.ConeGeometry(0.34, 2.6, 5).rotateX(Math.PI / 2), toon('#a9b2b8', { emissive: '#5a2408' }), g, { line: 0.05 }); g.add(s); g.visible = false; scene.add(g); return { g, on: false, v: V(), t: 0 }; });
  let suit = null;
  const P = V(), Q = V(), W = V(), hotC = new THREE.Color(D.hot), madC = new THREE.Color(D.mad), idleC = new THREE.Color('#2a2622'); let shown = false;

  const b = {
    id, name: D.name, full: D.full, max: HP, tough: POISE, eye: D.eye * G, lines: D.lines, lit: new THREE.Color(), root, body, T, H, hides: id === 'bul' ? mats.slice(0, 2).map((m) => [m, 0.5]) : [], pos: root.position, yaw: Math.PI, hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1, flash: 0, wake: 0, tasks: [], act: [], last: '', alive: true, count: 0, far: false,
    get down() { return b.state === 'down'; }, get buried() { return Boolean(b.gone); },
    show(v) { shown = v; root.visible = v && !b.gone; look.show?.(v && !b.gone); if (!v) wipe(); },
    reset(power, pace) { Object.assign(b, { hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1.2, flash: 0, wake: 0, power, pace, last: '', alive: true, yaw: Math.PI, count: 0, far: false, gone: false, rear: 0, low: 0, rearTo: 0, lowTo: 0, mouth: 0, mouthTo: 0, step: 0, speed: 0, gold: 0, fan: 0, sunk: 0, hop: 0, base: 0, headTo: 0, head1: 0 }); b.tasks.length = b.act.length = 0; b.pos.set(0, 0, 0); body.position.set(0, 0, 0); body.visible = true; wipe(); if (shown) b.show(true); },
    aim(out) { return out.set(b.pos.x, b.pos.y + (D.hy + 1) * G, b.pos.z); }, head(out) { return H.localToWorld(out.set(...look.mouth)); },
    /** 몸통을 앞뒤로 긴 알약으로 본다. */
    reach(p, pad = 1.5) { if (b.gone) return false; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = p.x - b.pos.x, dz = p.z - b.pos.z, k = clamp(-dx * s - dz * c, -D.len * G, (D.len + 3) * G), x = dx + s * k, z = dz + c * k, y = p.y - b.pos.y; return Math.hypot(x, z) < D.girth * G + pad && y > -1.5 && y < D.hy * 2 * G + pad; },
    graze(a, c) { for (let i = 0; i <= 30; i++) { P.copy(a).lerp(c, i / 30); if (b.reach(P, 0.5)) return P.clone(); } return null; },
    spot(from, spread) { b.aim(Q); P.copy(from).sub(Q).setY(0).normalize(); return V(Q.x + P.x * D.girth * G * 0.8 + rnd(spread, -spread) * 0.8, b.pos.y + rnd(D.hy + 2.5, D.hy - 2.5) * G, Q.z + P.z * D.girth * G * 0.8 + rnd(spread, -spread) * 0.8); },
    hurt(dmg, poise) {
      if (!b.alive || b.gone || ['sleep', 'wake', 'turn'].includes(b.state)) return 0; const d = dmg * (b.down ? 2.2 : 1); b.flash = 1; if (b.puppet) { b.puppet(dmg, poise); return d; } b.hp = Math.max(0, b.hp - d);
      if (b.hp <= 0) { b.alive = false; clear(); wipe(); go('die'); on.fell(); return d; } if (!b.down) { b.poise = Math.min(POISE, b.poise + poise); if (b.poise >= POISE) { clear(); go('down'); on.broken(); } }
      if (b.phase === 1 && b.hp < HP * 0.5 && !b.down) rage(); return d;
    },
    swat(x, z, r, y = 0) { for (const q of darts) if (q.on && !q.hold && !q.back && q.t > 0.5 && Math.hypot(q.g.position.x - x, q.g.position.z - z) < r + 1 && Math.abs(q.g.position.y - y) < r + 6) { q.on = false; q.g.visible = false; on.popped(q.g.position, false); } },
    prey(p, r = 8) { if (!D.homing) return null; let best = null, d = r; for (const q of darts) if (q.on && !q.hold && !q.back && q.t > 0.5) { const e = q.g.position.distanceTo(p); if (e < d) { d = e; best = q.g.position; } } return best; },
    start() { go('wake'); on.wake(); }, burst() { b.wake = 1; b.phase = 2; go('turn'); on.rage(); }, update,
  };
  const go = (s) => { b.state = s; b.t = 0; b.beat = (b.beat ?? 0) + 1; }, rage = () => { b.phase = 2; clear(); go('turn'); on.rage(); };
  const wipe = () => { for (const q of darts) { q.on = false; q.g.visible = false; } }, appear = () => { b.gone = false; root.visible = shown; look.show?.(shown); };
  const clear = () => { b.tasks.length = b.act.length = 0; b.far = false; b.rearTo = b.lowTo = b.mouthTo = b.headTo = 0; b.hop = 0; if (b.gone) appear(); on.unmark(); for (const q of darts) if (q.on && q.hold) { q.on = false; q.g.visible = false; } };
  const later = (at, f) => b.tasks.push({ at, f }), during = (from, to, run) => b.act.push({ from, to, run }), quick = () => (b.phase === 2 ? 0.88 : 1) / (b.pace ?? 1), dist = (h) => Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
  const keepIn = (p) => leash(p, 9);
  /** 표시한 자리로 훌쩍 뛰어 덮친다. */
  const spring = (hero, t0, w, R, dmg, big) => { let m = null, x0 = 0, z0 = 0, hit = false; later(t0, () => { m = on.mark(hero.pos.x, hero.pos.z, R, w + 0.62); });
    during(t0, t0 + w, (t) => { b.lowTo = 1; if (m && t < t0 + w * 0.7) { m.x = damp(m.x, hero.pos.x, 8, b.dt); m.z = damp(m.z, hero.pos.z, 8, b.dt); } }); later(t0 + w - 0.3, () => on.glint(b.head(V()))); later(t0 + w, () => { x0 = b.pos.x; z0 = b.pos.z; b.lowTo = 0; b.rearTo = 0.5; on.sound('leap'); on.dust(b.pos, 10); b.far = true; });
    during(t0 + w, t0 + w + 0.62, (t) => { const k = (t - t0 - w) / 0.62, tall = clamp(hero.alt * 0.8, 8, 20); b.pos.x = lerp(x0, m.x, k); b.pos.z = lerp(z0, m.z, k); b.hop = 4 * tall * k * (1 - k); if (k > 0.6) b.rearTo = -0.12; const me = b.me; if (!hit && me.alt > 4 && b.reach(me.chest, 0.4)) { hit = true; on.touch(dmg, b.pos, { push: 13 }); } });
    later(t0 + w + 0.62, () => { on.free(m); b.hop = 0; b.rearTo = 0; b.far = false; on.impact(V(m.x, 0, m.z), R, hit ? 0 : dmg, { big }); }); return t0 + w + 0.62; };

  const MOVES = {
    // 들이받기: 붉은 자리가 늘어선 길로 달려온다
    rush: { len: () => (1.15 * quick() + 0.75) * (b.phase === 2 ? 2 : 1) + 0.7, go(hero) {
      const w = 1.15 * quick(), n = b.phase === 2 ? 2 : 1; for (let i = 0; i < n; i++) { const t0 = i * (w + 0.75), A = V(), C = V(); let ms = [], hit = false, lock = false; later(t0, () => { on.sound('charge'); b.lowTo = 0.55; });
        during(t0, t0 + w, (t) => { const k = (t - t0) / w; if (k < 0.6) face(hero, 9); else if (!lock) { lock = true; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), l = clamp(dist(hero) + 13, 20, 52); A.copy(b.pos); keepIn(C.set(A.x - s * l, 0, A.z - c * l)); const m = Math.max(3, Math.round(l / 6)); for (let j = 1; j <= m; j++) ms.push(on.mark(lerp(A.x, C.x, j / m), lerp(A.z, C.z, j / m), 3.4, w * 0.4 + (j / m) * 0.45)); } b.step += b.dt * 9; if (Math.random() < 0.3) on.dust(b.pos, 2); });
        later(t0 + w - 0.3, () => on.glint(b.head(V()))); later(t0 + w, () => { on.sound('sweep'); on.shake(0.4); b.lowTo = 0.15; }); during(t0 + w, t0 + w + 0.55, (t) => { const k = (t - t0 - w) / 0.55; b.pos.x = lerp(A.x, C.x, smooth(-0.15, 1, k)); b.pos.z = lerp(A.z, C.z, smooth(-0.15, 1, k)); b.step += b.dt * 26; on.trail(b.pos.x, b.pos.z); const me = b.me; if (!hit && b.reach(me.chest, 1.2)) { hit = true; if (on.touch(24, P.copy(b.pos), { push: 17 }) === 'parry') { b.cut = b.t + 1.1; b.act.length = 0; b.rearTo = 0.5; } } });
        later(t0 + w + 0.56, () => { ms.forEach((m) => on.free(m)); b.lowTo = 0; }); }
    } },
    pounce: { len: () => (1.05 * quick() + 0.62) * (b.phase === 2 ? 2 : 1) + 1, go(hero) { let t = 0; for (let i = 0; i < (b.phase === 2 ? 2 : 1); i++) t = spring(hero, t, 1.05 * quick(), 7.4 * Math.sqrt(G), 26, true) + 0.05; } },
    // 앞발 치기: 앞발을 들어 코앞을 내리찍는다
    swat: { len: () => 1.0 * quick() + 1, go(hero) { const w = 1.0 * quick(); let m = null; later(0, () => { m = on.mark(hero.pos.x, hero.pos.z, 5.6, w); }); during(0, w, (t) => { if (t < w * 0.68) { m.x = damp(m.x, hero.pos.x, 8, b.dt); m.z = damp(m.z, hero.pos.z, 8, b.dt); } face(hero, 7); b.rearTo = 0.75 * smooth(0, 0.7, t / w); const d = Math.hypot(m.x - b.pos.x, m.z - b.pos.z); if (d > 11) { b.pos.x += ((m.x - b.pos.x) / d) * 11 * b.dt; b.pos.z += ((m.z - b.pos.z) / d) * 11 * b.dt; } }); later(w - 0.3, () => on.glint(b.head(V()))); later(w - 0.08, () => { b.rearTo = -0.1; }); later(w, () => { on.free(m); on.impact(V(m.x, 0, m.z), 5.6, 24); }); later(w + 0.3, () => { b.rearTo = 0; }); } },
    // 불 뿜기: 코를 치켜들고 부챗살로 훑는다
    breath: { len: () => 4, go(hero) {
      const s0 = Math.random() < 0.5 ? -1 : 1; let tick = 0; on.sound('charge'); on.fan(b.pos, b.yaw, 25, 1.1); during(0, 1.1, () => { b.headTo = 0.35; b.mouthTo = 0.7; face(hero, 5); }); later(1.1, () => { on.sound('beam'); on.sound('roar'); });
      during(1.1, 3.2, (t) => { const k = (t - 1.1) / 2.1, a = b.yaw + s0 * lerp(0.8, -0.8, k), me = b.me; b.mouthTo = 1; b.headTo = -0.15; H.rotation.y = s0 * lerp(0.8, -0.8, k); face(hero, 0.8); b.head(P); const d = clamp(dist(hero), 8, 24); W.set(b.pos.x - Math.sin(a) * (d + 3.5), hero.alt > 3 ? hero.chest.y : groundAt(hero.pos.x, hero.pos.z) + 0.8, b.pos.z - Math.cos(a) * (d + 3.5)); on.flame(P, W); if (hero.alt <= 3) { const u = rnd(1, 0.5); on.burn(Q.copy(P).lerp(W, u).setY(0.2)); } tick -= b.dt; W.sub(P); const l2 = W.lengthSq(), u = clamp(Q.copy(me.chest).sub(P).dot(W) / l2); if (tick <= 0 && Q.copy(P).addScaledVector(W, u).distanceTo(me.chest) < 2.1 + u * 1.2) { tick = 0.45; on.touch(12, P, { parry: false, push: 6 }); } }); later(3.25, () => { b.mouthTo = b.headTo = 0; });
    } },
    // 쇳조각(여우불): 불가사리는 곧게 쏘고, 구미호의 것은 천천히 쫓아온다
    scrap: { len: () => 1.2 * quick() + (b.phase === 2 ? 9 : 6) * 0.2 + 0.8, go(hero) { volley(hero, b.phase === 2 ? 9 : 6, 0.2); } },
    fires: { len: () => 1.2 * quick() + 1.9, go(hero) { volley(hero, b.phase === 2 ? 9 : 5, 0.14); } },
    // 땅 울리기: 박자에 맞춰 뛰어넘는다
    quake: { len: () => 0.9 * quick() + (b.phase === 2 ? 4 : 3) * 0.95 + 0.5, go() { const w = 0.9 * quick(), n = b.phase === 2 ? 4 : 3; on.sound('roar'); for (let i = 0; i < n; i++) { const at = w + i * 0.95; during(at - 0.6, at - 0.1, () => { b.rearTo = 0.55; }); later(at - 0.1, () => { b.rearTo = -0.08; }); later(at, () => { on.beat(V(b.pos.x - Math.sin(b.yaw) * 6, 0, b.pos.z - Math.cos(b.yaw) * 6), i); }); } later(w + n * 0.95, () => { b.rearTo = 0; }); } },
    howl: { len: () => 1.1 * quick() + (b.phase === 2 ? 4 : 3) * 0.9 + 0.5, go() { const w = 1.1 * quick(), n = b.phase === 2 ? 4 : 3; during(0, w + n * 0.9, () => { b.headTo = 0.9; b.mouthTo = 1; b.fan = 1; }); later(w * 0.6, () => { on.sound('roar'); on.wind(b.pos, 1.6); }); for (let i = 0; i < n; i++) later(w + i * 0.9, () => on.beat(V(b.pos.x, 0, b.pos.z), i)); later(w + n * 0.9, () => { b.headTo = b.mouthTo = 0; }); } },
    // 꼬리 창: 아홉 꼬리가 차례로 내리꽂힌다
    tails: { len: () => 1.05 * quick() + (b.phase === 2 ? 9 : 5) * 0.34 + 0.8, go(hero) {
      const w = 1.05 * quick(), n = b.phase === 2 ? 9 : 5; on.sound('array'); during(0, w + n * 0.34, () => { b.lowTo = 0.35; }); for (let i = 0; i < n; i++) { let m = null; const l = look.tails[(i * 4) % 9]; later(i * 0.34, () => { m = on.mark(hero.pos.x + hero.vel.x * 0.35, hero.pos.z + hero.vel.z * 0.35, 3.3, w); }); if (!(i % 3)) later(i * 0.34 + w - 0.28, () => on.glint(l.tip.position.clone()));
        later(i * 0.34 + w - 0.1, () => { l.to.set(m.x, groundAt(m.x, m.z), m.z); l.hold = 0.45; }); later(i * 0.34 + w, () => { on.free(m); on.stab(m.x, m.z); const me = b.me; if (Math.hypot(me.pos.x - m.x, me.pos.z - m.z) < 3.4 && me.alt < 7) on.touch(15, P.set(m.x, 0, m.z), { push: 7 }); }); } later(w + n * 0.34, () => { b.lowTo = 0; });
    } },
    // 둔갑: 눈보라로 흩어졌다가 뒤에서 덮친다
    vanish: { len: () => (0.95 + 0.95 * quick() + 0.62) * (b.phase === 2 ? 2 : 1) + 1, go(hero) {
      let t = 0; for (let i = 0; i < (b.phase === 2 ? 2 : 1); i++) { const t0 = t, a = rnd(6.28); later(t0 + 0.02, () => { on.puff(b.aim(V())); on.sound('soar'); b.gone = true; root.visible = false; look.show?.(false); b.far = true; }); during(t0, t0 + 0.75, () => { on.petals(b.pos); }); later(t0 + 0.78, () => { keepIn(P.set(hero.pos.x + Math.cos(a) * 16, 0, hero.pos.z + Math.sin(a) * 16)); b.pos.x = P.x; b.pos.z = P.z; b.base = groundAt(P.x, P.z); b.yaw = yawTo(hero.pos.x - P.x, hero.pos.z - P.z); appear(); on.puff(b.aim(V())); b.far = false; }); t = spring(hero, t0 + 0.8, 0.95 * quick(), 6.6 * Math.sqrt(G), 23, false) + 0.1; }
    } },
  };
  function volley(hero, n, gap) { const w = 1.2 * quick(); on.sound('array'); during(0, w, () => { b.lowTo = 0.3; b.fan = 1; face(hero, 3); }); for (let i = 0; i < n; i++) { const p = darts[i], at = w + i * gap; Object.assign(p, { on: true, hold: true, back: false, t: 0, a: n > 1 ? lerp(-1.3, 1.3, i / (n - 1)) : 0 }); p.g.visible = true; b.aim(p.g.position); if (i % 3 === 0) later(at - 0.2, () => on.glint(p.g.position.clone())); later(at, () => { if (!p.on) return; p.hold = false; p.t = 0; if (D.homing) p.v.set(rnd(7, -7), rnd(9, 4), rnd(7, -7)); else { const time = p.g.position.distanceTo(hero.chest) / 42; p.v.copy(hero.chest).addScaledVector(hero.vel, time * (i % 2 ? 0.75 : 0.15)).sub(p.g.position).normalize().multiplyScalar(42); } on.sound('slash'); }); } later(w + n * gap, () => { b.lowTo = 0; }); }
  function choose(hero) { if (b.force) return b.force; const g = dare(id === 'gu' ? 'gumi' : 'bul', b, hero); if (g) return g; const set = D.pool(b, dist(hero), hero.alt > 4.5, b.phase === 2).filter((m) => m[0] !== b.last); let q = Math.random() * set.reduce((a, m) => a + m[1], 0); for (const [n, w] of set) if ((q -= w) <= 0) return n; return set[0][0]; }
  const face = (hero, rate) => { b.yaw += wrap(yawTo(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z) - b.yaw) * (1 - Math.exp(-rate * b.dt)); };
  const act = (k, a, e, hero) => during(a, e, () => { if (k === 'stay') { if (dist(hero) > 6) face(hero, 2.5); } else if (k === 'slam') { b.rearTo = -0.1; b.lowTo = 0.7; } else { b.rearTo = k === 'raise' ? 0.5 : 0; b.lowTo = 0; b.headTo = k === 'roar' ? 0.8 : 0.3; b.mouthTo = k === 'roar' ? 1 : 0.5; b.fan = 1; } });
  Object.assign(MOVES, grand(id === 'gu' ? 'gumi' : 'bul', { b, on, later, during, quick, act }));
  const launch = puppetry(b, { on, go, clear, moves: MOVES });

  function update(dt, hero, t, me = hero) {
    b.dt = dt; b.me = me; b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); const st = b.state, was = (s) => b.t >= s && b.t - dt < s; let walk = 0; H.rotation.y = damp(H.rotation.y, 0, st === 'move' && b.move === 'breath' ? 0 : 5, dt);
    if (st === 'sleep') { b.lowTo = 1; b.fan = damp(b.fan, 0, 3, dt); }
    else if (st === 'wake') { b.wake = smooth(0.6, 1.4, b.t); b.lowTo = b.t < 0.8 ? 1 : 0; b.fan = smooth(0.8, 1.8, b.t); if (was(0.8)) on.shake(0.5); if (b.t > 1.5 && b.t < 2.7) { b.mouthTo = 1; b.headTo = 0.35; } else b.mouthTo = b.headTo = 0; if (was(1.7)) { on.sound('roar'); on.shake(0.9); on.wind(b.pos, 1.6); } if (b.t > 3.2) { go('idle'); b.next = 0.5; } }
    else if (st === 'turn') { b.rearTo = b.t < 1.8 ? 0.6 : 0; b.mouthTo = b.t < 1.9 ? 1 : 0; b.headTo = 0.3; if (was(0.9)) { on.sound('roar'); on.shake(1.2); on.wind(b.pos, 2.2); on.thump(b.pos); } if (b.t > 2.4) { b.headTo = 0; go('idle'); b.next = 0.3; } }
    else if (st === 'down') { b.lowTo = 1.35; b.headTo = -0.5; b.poise = Math.max(0, POISE * (1 - b.t / 5.5)); if (b.t > 5.5) { b.poise = 0; b.lowTo = b.headTo = 0; go('idle'); b.next = 0.7; if (b.phase === 1 && b.hp < HP * 0.5 && !b.puppet) rage(); } }
    else if (st === 'idle') {
      b.fan = damp(b.fan, 1, 2, dt); face(hero, 2.8); b.poise = Math.max(0, b.poise - 2.5 * dt); const d = dist(hero); if (d > 16 * G && !hero.dead) { walk = D.walk; b.pos.x -= Math.sin(b.yaw) * walk * dt; b.pos.z -= Math.cos(b.yaw) * walk * dt; }
      if (!b.puppet && !hero.dead && b.t > b.next) launch(choose(hero), hero);
    } else if (st === 'move') {
      if (['fires', 'scrap', 'quake', 'howl'].includes(b.move)) face(hero, 2); else if (b.move === 'pounce' && !b.far) face(hero, 5);
      for (const k of [...b.tasks]) if (b.state === 'move' && b.t >= k.at) { const i = b.tasks.indexOf(k); if (i >= 0) { b.tasks.splice(i, 1); k.f(); } } if (b.state === 'move') for (const a of [...b.act]) if (b.t >= a.from && b.t < a.to) { a.run(b.t); if (b.state !== 'move') break; }
      if (b.state === 'move' && b.t > (b.cut || b.len)) { clear(); go('idle'); b.next = (b.phase === 2 ? 0.8 : 1.2) / (b.pace ?? 1); }
    } else if (st === 'die') { b.lowTo = 1.4; b.headTo = -0.5; b.hop = damp(b.hop, 0, 5, dt); b.over = smooth(0.8, 1.8, b.t) ** 2; if (b.over > 0.97 && !b.thud) { b.thud = true; if (b.t < 3) { on.thump(b.pos.clone()); } } if (b.t < 4) { on.petals(b.pos); if (Math.random() < dt * 10) { on.dust(P.set(b.pos.x + rnd(4, -4), rnd(6, 1), b.pos.z + rnd(4, -4)), 4); on.shake(0.12); } } }

    // ---- 몸 ----
    b.base = damp(b.base, bed(b.pos.x, b.pos.z), 9, dt); b.pos.y = b.base + b.hop; if (st !== 'die') { b.over = 0; b.thud = false; } body.rotation.z = 1.42 * b.over; body.position.set(D.hy * 0.8 * G * b.over, D.hy * (id === 'gu' ? 0.03 : 0.42) * G * b.over, 0); root.rotation.y = b.yaw; b.rear = damp(b.rear, b.rearTo, b.rearTo < 0 ? 22 : 8, dt); b.low = damp(b.low, b.lowTo, 9, dt); b.mouth = damp(b.mouth, b.mouthTo, 9, dt); b.head1 = damp(b.head1 ?? 0, b.headTo, 7, dt); b.speed = damp(b.speed, walk, 8, dt); b.step += dt * b.speed * 0.62; b.gold = damp(b.gold, b.phase === 2 && b.alive ? 1 : 0, 1.6, dt);
    const h = D.hy, drop = h * 0.36 * b.low, br = Math.sin(t * 2) * 0.1; T.position.y = h - drop + br + Math.abs(Math.sin(b.step)) * 0.25 * Math.min(1, b.speed / 4); T.rotation.set(b.rear - (b.low > 0.9 ? 0.03 : 0), 0, Math.sin(b.step) * 0.03 * Math.min(1, b.speed)); H.rotation.x = b.head1 - b.rear * 0.6 + 0.04 * Math.sin(t * 1.4);
    const run = st === 'move' && b.move === 'rush' ? 1 : Math.min(1, b.speed / 4), fly = clamp(b.hop / 5), bend = Math.acos(clamp((h * 0.98 - drop) / (h * 0.98), 0.2, 1));
    for (const l of legs) { const ph = b.step + (l.i === 0 || l.i === 3 ? 0 : Math.PI), sw = Math.sin(ph) * 0.5 * run, up = Math.max(0, Math.cos(ph)) * 0.7 * run, r = l.front ? Math.max(0, b.rear) : 0, d = l.front ? 1 : -1; l.g.rotation.x = d * bend * -1 + sw - (l.front ? T.rotation.x : 0) + r * 1.5 + fly * (l.front ? 0.9 : -0.8); l.k.rotation.x = d * bend * 2 - up * (l.front ? 1 : 0.9) - r * 1.9 + fly * (l.front ? -0.6 : 0.5); l.f.rotation.x = -(l.g.rotation.x + l.k.rotation.x + (l.front ? T.rotation.x : 0)); }
    root.updateMatrixWorld(true); const on1 = b.wake * (st === 'die' ? clamp(1.5 - b.t) : 1), pulse = 0.5 + 0.5 * Math.sin(t * (b.phase === 2 ? 7 : 2.4)); b.lit.copy(hotC).lerp(madC, b.gold); look.pose(b, t, dt); (suit ??= dressBeast({ id, G, body, T, H, legs, mats, spikes: look.keep ?? [], bare: look.bare ?? [], b, root }))(shown && !b.gone, t, dt); for (const e of look.eyes) e.color.copy(idleC).lerp(b.lit, on1); halo.forEach((s) => { s.material.color.copy(b.lit); s.material.opacity = on1 * (0.4 + 0.25 * b.gold); s.scale.setScalar(2.2 + pulse * 0.4 + b.gold); });
    for (const m of mats) m.emissive.setRGB(0.53 * b.flash + (id === 'bul' ? 0.2 * b.gold * (0.7 + 0.3 * pulse) : 0), 0.46 * b.flash + (id === 'bul' ? 0.02 : 0.05) * b.gold, 0.38 * b.flash + (id === 'gu' ? 0.12 * b.gold : 0)); if (b.gold > 0.5 && b.alive && !b.gone && Math.random() < 0.5) { b.aim(P); P.x += rnd(3, -3); P.z += rnd(3, -3); P.y += rnd(3, -2); on.gleam(P, D.mad); }

    // ---- 쇳조각과 여우불 ----
    for (const q of darts) if (q.on) {
      const p = q.g.position; q.t += dt; if (q.hold) { const c = Math.cos(b.yaw), n = Math.sin(b.yaw), x = Math.sin(q.a) * 8 * G; P.set(b.pos.x + x * c, b.pos.y + (h * 1.5 + Math.cos(q.a) * 5.5) * G, b.pos.z - x * n); p.lerp(P, 1 - Math.exp(-7 * dt)); if (!D.homing) q.g.lookAt(P.copy(p).multiplyScalar(2).sub(hero.chest)); continue; }
      let gone = q.t > (D.homing ? 7 : 3); if (q.back) { b.aim(P).sub(p).normalize(); q.v.lerp(P.multiplyScalar(52), 1 - Math.exp(-9 * dt)); if (on.counter(p, 95, 6)) gone = true; }
      else { if (D.homing) { P.copy(me.chest).sub(p); const l = P.length() || 1; P.multiplyScalar((8.5 + Math.min(4.5, q.t * 1.3)) / l); q.v.lerp(P, 1 - Math.exp(-(q.t < 0.7 ? 1 : 2.4) * dt)); } if (p.distanceTo(me.chest) < 1.7) { const r = on.touch(10, P.copy(p).sub(q.v), { push: 5 }); if (r === 'parry') { q.back = true; q.t = 0; } else if (r === 'hit' || r === 'block') gone = true; } if (p.y < groundAt(p.x, p.z) + 0.3 && q.t > 0.4) { on.tick(p); gone = true; } }
      p.addScaledVector(q.v, dt); if (!D.homing) q.g.lookAt(P.copy(p).sub(q.v)); on.gleam(p, D.dart); if (gone) { q.on = false; q.g.visible = false; }
    }
  }
  b.reset(1, 1); return b;
}
