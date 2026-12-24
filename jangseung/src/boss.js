// 돌장승: 스물네 미터짜리 돌기둥. 다리가 없어 쿵쿵 뛰고, 두 손은 바윗덩이로 이어져 떠 있다. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { grand, dare } from './grand.js';
import { bed, clamp, lerp, damp, wrap, yawTo, smooth, rnd, toon, shape, stone, puppetry, knit } from './util.js';
import { loft, meld, pair, many } from './bestiary.js';

export const BOSS = { hp: 6000, poise: 100, name: '천하대장군' };

export function createBoss(scene, on, glow) {
  const root = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(body);
  const rock = toon('#ffffff', { vertexColors: true, emissive: '#000000' }), dark = toon('#2b2826'), ivory = toon('#d9ceb0'), straw = toon('#c8a04f'), paper = toon('#f3eee0', { side: THREE.DoubleSide });
  const eyeM = new THREE.MeshBasicMaterial({ color: '#3a3733' }), coreM = new THREE.MeshBasicMaterial({ color: '#3a3733' }), S = (g, o) => stone(g, body, { mat: rock, line: 0.13, ...o });
  // 몸기둥
  S(loft([[0, -0.6, 0, 4.5, 4.5], [0, 2, 0, 4.2, 4.2], [0, 6.5, 0, 3.95, 3.95], [0, 11, 0, 3.7, 3.7], [0, 12.9, 0, 4.1, 3.75], [0, 14.2, 0, 3.3, 3.1]], 26, 4), { amp: 0.24, seed: 3 });
  // (옷주름처럼 깊게 판 골과, 밑동에서 갈라져 솟은 바위 쐐기)
  for (let i = 0; i < 13; i++) { const a = 0.75 + (i / 12) * 4.78, x = -Math.sin(a), z = -Math.cos(a), d = i % 2; S(loft([[x * 3.65, 11.8 - d * 1.4, z * 3.65, 0.16], [x * 3.95, 8, z * 3.95, 0.42, 0.5], [x * 4.15, 4, z * 4.15, 0.5, 0.55], [x * 4.6, 0.6, z * 4.6, 0.66, 0.6]], 6, 2), { amp: 0.14, seed: i, line: 0.07, moss: 0.4 }); }
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 + 0.21, x = Math.sin(a), z = Math.cos(a), h = 1.5 + (i % 3) * 0.95 - (z < -0.7 ? 0.7 : 0); S(loft([[x * 4.3, -1.2, z * 4.3, 1.25, 0.9], [x * 5.1, 0.35, z * 5.1, 1.05, 0.75], [x * 5.6, h, z * 5.6, 0.12]], 5, 2), { amp: 0.24, seed: i * 3, line: 0.1, moss: 0.35 }); }
  shape(new THREE.CylinderGeometry(4.9, 4.6, 3, 14), dark, body, { at: [0, -1.4, 0] }); // (땅이 패여도 밑동이 뜨지 않게 묻힌 부분)
  // 머리
  S(loft([[0, 12.9, -0.4, 1.7, 1.9], [0, 13.7, -0.35, 3.1, 3], [0, 15.2, -0.15, 4.05, 3.7], [0, 17.2, 0, 4.3, 3.95], [0, 19.2, 0, 4.2, 3.95], [0, 21.2, 0, 3.7, 3.5]], 24, 4), { amp: 0.16, seed: 5 });
  // 콧대와 콧방울, 미간의 깊은 주름
  S(loft([[0, 19.6, -3.8, 0.55], [0, 18.4, -4.35, 0.6, 0.55], [0, 17.2, -4.9, 0.8, 0.7], [0, 16.2, -5.35, 1.2, 0.85], [0, 15.6, -4.6, 0.95, 0.7]], 10, 3), { amp: 0.08, line: 0.1, moss: 0.8 });
  for (const s of [-1, 1]) {
    S(loft([[s * 0.45, 16.7, -4.85, 0.3], [s * 1.25, 16.15, -4.85, 0.68, 0.55], [s * 1.8, 16.15, -4.05, 0.25]], 9, 3), { amp: 0.06, line: 0.08, moss: 0.9 }); shape(loft([[s * 0.35, 15.75, -5.45, 0.1], [s * 0.8, 15.62, -5.2, 0.34, 0.2], [s * 1.25, 15.75, -4.7, 0.08]], 7, 2), dark, body, { cast: false }); S(loft([[s * 0.32, 20.3, -3.9, 0.12], [s * 0.42, 19.5, -4.5, 0.3, 0.26], [s * 0.3, 18.7, -4.5, 0.1]], 7, 2), { amp: 0.05, line: 0.06, moss: 1 });
    // 치켜뜬 눈: 겹 눈꺼풀이 부릅뜬 눈알을 감싼다
    shape(loft([[s * 0.55, 17.45, -3.7, 0.2], [s * 1.3, 17.62, -4.05, 0.85, 0.7], [s * 2.3, 18.05, -3.8, 0.95, 0.75], [s * 3.6, 18.75, -2.5, 0.2]], 12), ivory, body, { line: 0.05 }); shape(loft([[s * 1.2, 17.45, -4.72, 0.06], [s * 1.95, 17.82, -4.62, 0.46, 0.42], [s * 2.75, 18.3, -4.1, 0.06]], 9, 3), eyeM, body, { line: 0.07 });
    S(loft([[s * 0.5, 17.7, -4.45, 0.16], [s * 1.5, 18.5, -4.75, 0.4, 0.3], [s * 2.7, 19, -4.1, 0.42, 0.3], [s * 4.1, 19.3, -2.2, 0.12]], 8), { amp: 0.05, line: 0.09, moss: 1 }); S(loft([[s * 0.55, 17.25, -4.35, 0.14], [s * 1.6, 16.95, -4.65, 0.34, 0.28], [s * 2.8, 17.45, -4.1, 0.34, 0.28], [s * 3.9, 18.4, -2.5, 0.1]], 8), { amp: 0.05, line: 0.08, moss: 1 });
    // 불꽃처럼 치켜 오른 눈썹
    S(loft([[s * 0.35, 18.6, -4.75, 0.3], [s * 1.5, 19.35, -5, 0.68, 0.5], [s * 3, 20.15, -4.15, 0.72, 0.5], [s * 4.5, 21, -2.2, 0.4, 0.34], [s * 5.5, 22, -1, 0.05]], 9), { amp: 0.12, line: 0.11, moss: 0.35, seed: 4 }); for (const [x, y, z] of [[2, 19.8, -4.8], [3.2, 20.4, -3.9]]) S(loft([[s * x, y, z, 0.36, 0.3], [s * (x + 0.7), y + 0.75, z + 0.2, 0.3, 0.22], [s * (x + 1.5), y + 1.2, z + 0.9, 0.04]], 7, 2), { amp: 0.05, line: 0.07, moss: 0.4 });
    // 광대뼈와 팔자주름, 턱
    S(loft([[s * 1.4, 16.4, -4.1, 0.35], [s * 2.6, 16.35, -3.95, 0.85, 0.65], [s * 3.7, 16.8, -2.6, 0.75, 0.6], [s * 4.3, 17.4, -1, 0.2]], 10), { amp: 0.1, line: 0.08, seed: 2 }); S(loft([[s * 1.7, 16, -4.3, 0.2], [s * 2.9, 15.2, -3.95, 0.42, 0.36], [s * 3.6, 14, -2.9, 0.45, 0.4], [s * 3, 13, -2.6, 0.2]], 8), { amp: 0.08, line: 0.08, moss: 0.7 });
    S(loft([[s * 4.1, 15.4, -0.2, 0.35], [s * 4.75, 16.2, 0.1, 0.5, 0.85], [s * 5.1, 17.8, 0.3, 0.45, 1.05], [s * 5.4, 19.4, 0.7, 0.05]], 9), { amp: 0.09, line: 0.09 }); S(loft([[s * 4.8, 16.3, -0.6, 0.14], [s * 5.35, 17.4, -0.55, 0.2], [s * 5.55, 18.6, 0, 0.06]], 6, 2), { amp: 0.03, line: 0.05, moss: 1 });
  }
  // 으르렁대는 입: 찢어진 입가, 잇몸, 제멋대로 솟은 이빨
  const lip = new THREE.CatmullRomCurve3([[-3, 15, -3.1], [-1.7, 14.05, -4.2], [0, 13.75, -4.6], [1.7, 14.05, -4.2], [3, 15, -3.1]].map((p) => new THREE.Vector3(...p)));
  shape(loft([[-3.1, 15.1, -2.9, 0.12, 0.2], [-1.7, 14.3, -3.85, 0.6, 0.95], [0, 14.05, -4.2, 0.7, 1.15], [1.7, 14.3, -3.85, 0.6, 0.95], [3.1, 15.1, -2.9, 0.12, 0.2]], 12, 4), dark, body);
  S(loft([[-3.3, 15.4, -3, 0.15], [-1.9, 15.25, -4.25, 0.36, 0.32], [0, 15.1, -4.75, 0.42, 0.34], [1.9, 15.25, -4.25, 0.36, 0.32], [3.3, 15.4, -3, 0.15]], 8), { amp: 0.05, line: 0.08, moss: 1 }); S(loft([[-3.2, 15, -3, 0.15], [-1.9, 13.4, -4.1, 0.42, 0.36], [0, 12.95, -4.55, 0.52, 0.42], [1.9, 13.4, -4.1, 0.42, 0.36], [3.2, 15, -3, 0.15]], 8), { amp: 0.06, line: 0.09, moss: 1 });
  for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.1, p = lip.getPoint(u), big = i === 1 || i === 7, h = big ? 1.75 : 0.72 + ((i * 7) % 4) * 0.12, w = big ? 0.4 : 0.32; const m = shape(loft([[0, 0.62, 0.1, w, 0.26], [0, 0.62 - h * 0.6, -0.05, w * 0.92, 0.24], [p.x * 0.04, 0.62 - h, 0.02, big ? 0.03 : w * 0.45, big ? 0.03 : 0.12]], 7, 2), ivory, body, { at: [p.x * 1.02, p.y + 0.42 + p.x * p.x * 0.02, p.z - 0.3], rot: [0, -p.x * 0.17, p.x * 0.05], line: 0.05 }); m.castShadow = false; if (i % 2) shape(loft([[0, -0.4, 0, 0.27, 0.22], [0, 0.15, -0.05, 0.22, 0.18], [0, 0.5, 0, 0.06]], 6, 2), ivory, body, { at: [p.x * 0.98, p.y - 0.35, p.z - 0.25], rot: [0, -p.x * 0.17, 0], line: 0.04, cast: false }); }
  // 돌로 깎은 수염: 물결치며 가슴까지 흘러내린다
  for (let i = 0; i < 9; i++) { const u = i / 4 - 1, l = 4.4 - Math.abs(u) * 2.2 + (i % 2) * 0.5, y = 12.9 + Math.abs(u) * 0.9, z = -4.1 + u * u * 1.2; S(loft([[u * 2.5, y + 0.3, z, 0.36], [u * 2.7 + 0.12 * (i % 2 ? 1 : -1), y - l * 0.35, z - 0.45, 0.44, 0.36], [u * 2.4 - 0.15 * (i % 2 ? 1 : -1), y - l * 0.75, z - 0.35, 0.28], [u * 2.1, y - l, z - 0.55, 0.03]], 7, 3), { amp: 0.05, line: 0.07, tint: i % 2 ? '#77746a' : '#8d8a80', moss: 0.9, seed: i }); }
  // 벙거지
  { const g = new THREE.LatheGeometry([[0.1, 0], [3, -0.1], [6.2, 0.05], [6.7, 0.45], [6.1, 0.75], [4.4, 0.95], [3.95, 1.6], [3.8, 2.7], [3.1, 3.7], [1.9, 4.4], [0.8, 4.75], [0.05, 4.8]].map((p) => new THREE.Vector2(...p)), 34), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z), e = Math.max(0, r - 3.4); q.setY(i, q.getY(i) + e * e * (0.13 * (x * x) / (r * r || 1) - 0.05) + (r < 3.9 && q.getY(i) > 1 ? 0.14 * Math.cos(Math.atan2(z, x) * 8) : 0)); } S(g, { at: [0, 20.6, 0], rot: [0.05, 0, 0], amp: 0.12, tint: '#6d6b67', moss: 0.45 }); }
  S(loft([[0, 25.2, 0, 0.75], [0, 25.8, 0, 0.42], [0, 26.3, 0, 0.72], [0, 26.9, 0, 0.5], [0, 27.8, 0, 0.03]], 9, 3), { amp: 0.05, line: 0.09, tint: '#6d6b67' });
  const core = shape(loft([[0, -0.95, 0, 0.04], [0, 0, -0.05, 0.55, 0.32], [0, 1.1, 0, 0.04]], 8, 3), coreM, body, { at: [0, 20.35, -4.5], line: 0.09 });
  // 금줄과 종이
  { const pts = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; pts.push(new THREE.Vector3(Math.cos(a) * 4.15, 12.1 - 0.5 * Math.cos(a * 2) * 0.5, Math.sin(a) * 4.15)); } const rope = new THREE.CatmullRomCurve3(pts, true); shape(new THREE.TubeGeometry(rope, 80, 0.3, 7, true), straw, body, { line: 0.07 });
    for (let i = 0; i < 9; i++) { const p = rope.getPoint(i / 9 + 0.03), g = new THREE.PlaneGeometry(0.62, 1.7, 1, 4), q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setX(k, q.getX(k) + (Math.round((q.getY(k) + 0.85) / 0.425) % 2 ? 0.16 : -0.16)); g.computeVertexNormals(); shape(g, paper, body, { at: [p.x * 1.1, p.y - 1.1, p.z * 1.1], rot: [0, Math.atan2(p.x, p.z), 0] }); } }
  // 새긴 글자. 노하면 붉게 탄다
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const g2 = cv.getContext('2d'), carve = new THREE.CanvasTexture(cv); carve.colorSpace = THREE.SRGBColorSpace;
  const write = () => { g2.clearRect(0, 0, 256, 1024); g2.fillStyle = '#fff'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = '900 176px "Noto Serif KR", "Noto Serif CJK KR", "Batang", serif'; [...'天下大將軍'].forEach((ch, i) => g2.fillText(ch, 128, 108 + i * 202)); carve.needsUpdate = true; };
  write(); document.fonts?.load('900 176px "Noto Serif KR"', '天下大將軍').then(write).catch(() => {});
  const plate = new THREE.CylinderGeometry(4.28, 4.55, 9.4, 14, 1, true, Math.PI - 0.34, 0.68), inkM = new THREE.MeshBasicMaterial({ map: carve, color: '#2a2320', transparent: true, depthWrite: false });
  const text = new THREE.Mesh(plate, inkM); text.position.set(0, 6.4, 0); text.renderOrder = 2; body.add(text);

  // 두 손: 바윗덩이 셋으로 이어진다
  const hand = (s) => {
    const g = new THREE.Group(); root.add(g); const H = (geo, o) => stone(geo, g, { mat: rock, line: 0.11, ...o });
    H(loft([[0, 0.05, 2.1, 0.75, 0.7], [0, 0, 1.2, 1.35, 0.85], [0, 0.05, 0, 1.95, 0.92], [0, 0, -1.2, 1.95, 0.75], [0, -0.05, -1.9, 1.6, 0.5]], 13, 3), { amp: 0.16, freq: 0.7, seed: s * 5 }); const fingers = [], F = (geo, into, seed) => stone(geo, into, { mat: rock, line: 0.08, amp: 0.06, seed });
    for (let i = 0; i < 4; i++) { const w = i === 3 ? 0.4 : 0.47, f = new THREE.Group(); f.position.set(-1.38 + i * 0.92, 0, -1.6); g.add(f); F(loft([[0, 0.05, 0.35, w * 1.1, 0.55], [0, 0.18, -0.1, w * 1.15, 0.6], [0, 0, -0.8, w * 0.85, 0.44], [0, 0.05, -1.55, w, 0.5]], 9), f, i); const k = new THREE.Group(); k.position.z = -1.5; f.add(k); F(loft([[0, 0.08, 0.1, w * 0.98, 0.5], [0, 0, -0.6, w * 0.8, 0.4], [0, -0.02, -1.1, w * 0.74, 0.36], [0, -0.1, -1.35, w * 0.4, 0.2]], 9), k, i + 9); shape(loft([[0, 0.12, -1, w * 0.5, 0.12], [0, 0.1, -1.5, w * 0.42, 0.1], [0, -0.15, -2, 0.03]], 7, 2), dark, k, { line: 0.05 }); fingers.push([f, k]); }
    const th = new THREE.Group(); th.position.set(-s * 1.9, 0, -0.2); th.rotation.y = s * 0.7; g.add(th); F(loft([[0, 0, 0.45, 0.6, 0.62], [0, 0.05, -0.4, 0.62, 0.62], [0, 0, -1.1, 0.46, 0.46], [0, 0, -1.6, 0.5, 0.44], [0, -0.1, -2, 0.2, 0.16]], 9), th, 5);
    const links = [1.15, 1.0, 0.85].map((r, i) => stone(new THREE.IcosahedronGeometry(r * 1.05, 1).scale(1, 0.85, 1.15), root, { mat: rock, line: 0.1, amp: 0.5, freq: 0.95, seed: i * 3 + s }));
    return { s, g, fingers, th, links, at: new THREE.Vector3(s * 7.5, 5, -1), to: new THREE.Vector3(s * 7.5, 5, -1), rot: new THREE.Vector3(), rotTo: new THREE.Vector3(), curl: 0.3, curlTo: 0.3, fast: 5, held: false };
  };
  const hands = [hand(-1), hand(1)]; knit(body, [rock, ivory]); for (const h of hands) knit(h.g, [rock, dark]);
  // 안광
  const rays = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 1, 10, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#ff5a26', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData.s = s; scene.add(m); return m; });
  const halo = [-1, 1, 0].map((s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ff7a2e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.position.set(s * 1.95, s ? 17.85 : 20.35, s ? -5.6 : -5.2); body.add(m); return m; });

  const v = () => new THREE.Vector3(), tmp = v(), tmp2 = v(), P = v(), up = new THREE.Vector3(0, 1, 0), idleC = new THREE.Color('#3a3733'), hot = new THREE.Color(), WHITE = new THREE.Color('#fff3d6');
  const b = {
    id: 'cheon', name: '천하대장군', full: '천하대장군 돌장승', max: BOSS.hp, tough: BOSS.poise, lines: { wake: '천하대장군이 눈을 뜬다', rage: '장승이 노했다', won: '장승이 다시 잠들었다', left: '장승의 기운이' },
    show(v) { root.visible = v; rays.forEach((r) => { r.visible = false; }); },
    root, body, hides: [[rock, 0.42]], hands, pos: root.position, yaw: Math.PI, hp: BOSS.hp, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1, tilt: 0, lean: 0, squash: 0, flash: 0, wake: 0, power: 1, tasks: [], last: '', sweepA: 0, alive: true, count: 0,
    reset(power, pace) { Object.assign(b, { hp: BOSS.hp, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1.2, tilt: 0, lean: 0, squash: 0, flash: 0, wake: 0, power, pace, tasks: [], last: '', alive: true, yaw: Math.PI, count: 0, base: 0, bound: 0 }); b.pos.set(0, 0, 0); body.visible = true; body.position.set(0, 0, 0); hands.forEach((h) => { h.g.visible = true; h.links.forEach((l) => { l.visible = true; }); rest(h); h.at.copy(h.to); }); rays.forEach((r) => { r.visible = false; }); },
    /** 겨누는 곳: 가슴께. */
    aim(out) { return out.set(b.pos.x, b.pos.y + 9.5, b.pos.z); },
    head(out) { return body.localToWorld(out.set(0, 18, -4)); },
    get down() { return b.state === 'down'; },
    hurt(dmg, poise) {
      if (!b.alive || b.state === 'sleep' || b.state === 'wake' || b.state === 'turn') return 0;
      const d = dmg * (b.down ? 2.2 : 1); b.flash = 1; if (b.puppet) { b.puppet(dmg, poise); return d; } b.hp = Math.max(0, b.hp - d);
      if (b.hp <= 0) { b.alive = false; go('die'); clear(); on.fell(); return d; }
      if (!b.down) { b.poise = Math.min(BOSS.poise, b.poise + poise); if (b.poise >= BOSS.poise && b.state !== 'leap') { clear(); go('down'); on.broken(); } }
      if (b.phase === 1 && b.hp < BOSS.hp * 0.5 && !b.down && b.state !== 'leap') { b.phase = 2; clear(); go('turn'); on.rage(); }
      return d;
    },
    start() { go('wake'); on.wake(); }, update,
  };
  const go = (s) => { b.state = s; b.t = 0; b.k = 0; b.beat = (b.beat ?? 0) + 1; };
  const clear = () => { b.tasks.length = 0; on.unmark(); rays.forEach((r) => { r.visible = false; }); };
  const later = (s, f) => b.tasks.push({ at: s, f });
  const rest = (h) => { h.to.set(h.s * 7.6, 5.2, -1.5); h.rotTo.set(0.15, h.s * -0.25, h.s * -0.25); h.curlTo = 0.35; h.fast = 4; h.held = false; };
  const local = (p, out) => root.worldToLocal(out.copy(p));

  // ---- 공격들 ----
  const quick = () => (b.phase === 2 ? 0.84 : 1) / (b.pace ?? 1);
  // (손은 표적의 한가운데보다 조금 앞에 떨어진다: 맞는 사람의 눈앞을 다 가리지 않게)
  const over = (m, y, out) => { const dx = b.pos.x - m.x, dz = b.pos.z - m.z, l = Math.hypot(dx, dz) || 1, s = Math.min(2.6, l * 0.3); return local(P.set(m.x + (dx / l) * s, y, m.z + (dz / l) * s), out); };
  function slam(hero, h, delay = 0, both = false) {
    const wind = 1.15 * quick(), mark = on.mark(hero.pos.x, hero.pos.z, both ? 8 : 5.6, delay + wind); let locked = false;
    b.act.push({ from: delay, to: delay + wind, run: (t) => { const k = (t - delay) / wind; if (k < 0.7) { mark.x = damp(mark.x, hero.pos.x, 9, b.dt); mark.z = damp(mark.z, hero.pos.z, 9, b.dt); } else if (!locked) { locked = true; on.glint(h.g.getWorldPosition(tmp2)); } h.held = true; over(mark, 0, h.to); if (both) h.to.x += h.s * 2.1; h.to.y = bed(mark.x, mark.z) - b.pos.y + 15 + 3 * smooth(0.6, 1, k); h.rotTo.set(-0.5, 0, 0); h.curlTo = both ? 0 : 1; h.fast = 9; } });
    b.act.push({ from: delay + wind - 0.02, to: delay + wind + 0.13, run: () => { over(mark, bed(mark.x, mark.z) + 1.1, h.to); if (both) h.to.x += h.s * 2.1; h.rotTo.set(0, 0, 0); h.fast = 40; } });
    if (!both || h.s > 0) later(delay + wind + 0.1, () => { P.set(mark.x, 0, mark.z); on.free(mark); on.impact(P, both ? 8 : 5.6, both ? 32 : 26, { wave: true, hand: h }); });
    return delay + wind;
  }
  const MOVES = {
    slam: { len: () => 1.15 * quick() + 1.25, go(hero) { const near = hands[0].g.position.distanceTo(local(hero.pos, tmp)) < hands[1].g.position.distanceTo(tmp) ? hands[0] : hands[1]; slam(hero, near); } },
    pair: { len: () => 1.15 * quick() + 2.6, go(hero) { slam(hero, hands[0]); slam(hero, hands[1], 0.62); } },
    crush: { len: () => 1.15 * quick() + 1.5, go(hero) { slamBoth(hero); } },
    sweep: {
      len: () => 1.05 * quick() + 1.7, go(hero) {
        const h = hands[Math.random() < 0.5 ? 0 : 1], w = 1.05 * quick(), R = clamp(tmp.copy(hero.pos).sub(b.pos).setY(0).length(), 9, 22); let hit = false, before = null; h.held = true; on.fan(b.pos, b.yaw, R + 4, w);
        b.act.push({ from: 0, to: w, run: (t) => { h.to.set(h.s * (R * 0.85), 2 + 3 * (1 - t / w), 5); h.rotTo.set(0, h.s * -1.2, h.s * 0.3); h.curlTo = 0; h.fast = 7; if (t > w - 0.32 && !before) { before = true; on.glint(h.g.getWorldPosition(tmp2)); } } });
        b.act.push({ from: w, to: w + 0.62, run: (t) => { const k = (t - w) / 0.62, a = h.s * lerp(1.9, -1.9, k); h.to.set(Math.sin(a) * R, 0.95, -Math.cos(a) * R); h.rotTo.set(0, -a, h.s * 0.12); h.fast = 60; on.dust(h.g.getWorldPosition(tmp2), 2); on.smash(tmp2.x, tmp2.z, 3, 5); const me = b.me, H = local(me.pos, tmp), ha = Math.atan2(H.x, -H.z), d = Math.hypot(H.x, H.z); if (!hit && Math.abs(wrap(ha - a)) < 0.24 && d < R + 4.5 && me.alt < 1.4) { hit = true; if (on.touch(24, h.g.getWorldPosition(tmp2), { push: 17 }) === 'parry') { h.held = false; b.act.length = 0; b.cut = b.t + 0.9; } } } }); later(w, () => on.sound('sweep'));
      },
    },
    rain: {
      len: () => 3.2, go(hero) {
        for (const h of hands) { h.held = true; b.act.push({ from: 0, to: 2, run: (t) => { h.to.set(h.s * 6, 18 + Math.sin(t * 9) * 0.8, -2); h.rotTo.set(1.2, 0, 0); h.curlTo = 0; h.fast = 6; } }); } on.sound('roar'); on.shake(0.35);
        const n = b.phase === 2 ? 13 : 9; for (let i = 0; i < n; i++) later(0.35 + i * 0.16, () => { const a = rnd(6.28), R = i % 3 ? rnd(9, 2) : 0, x = hero.pos.x + hero.vel.x * 0.5 + Math.cos(a) * R, z = hero.pos.z + hero.vel.z * 0.5 + Math.sin(a) * R; on.rock(x, z, 1.05); });
      },
    },
    leap: {
      len: () => 3.6, go(hero) {
        const mark = on.mark(hero.pos.x, hero.pos.z, 9.5, 2.05), x0 = b.pos.x, z0 = b.pos.z, y0 = b.pos.y; let mx = x0, mz = z0;
        b.act.push({ from: 0, to: 0.6, run: (t) => { b.squash = 0.2 * smooth(0, 0.5, t); } }); later(0.6, () => { on.sound('leap'); on.dust(b.pos, 16); on.shake(0.5); });
        b.act.push({ from: 0, to: 1.6, run: () => { mark.x = damp(mark.x, hero.pos.x, 5, b.dt); mark.z = damp(mark.z, hero.pos.z, 5, b.dt); } });
        b.act.push({ from: 0.6, to: 2.05, run: (t) => { const k = (t - 0.6) / 1.45; b.squash = -0.1; mx = lerp(x0, mark.x, smooth(0, 0.85, k)); mz = lerp(z0, mark.z, smooth(0, 0.85, k)); b.pos.set(mx, lerp(y0, bed(mark.x, mark.z), k) + 136 * k * (1 - k), mz); const me = b.me; if (me.alt > 4 && Math.hypot(me.pos.x - mx, me.pos.z - mz) < 6.8 && me.pos.y > b.pos.y - 1 && me.pos.y < b.pos.y + 25) on.touch(28, b.pos, { push: 16 }); } });
        later(2.05, () => { b.base = bed(mark.x, mark.z); b.pos.set(mark.x, b.base, mark.z); b.squash = 0.3; on.free(mark); on.impact(b.pos, 9.5, 36, { wave: true, big: true }); on.raise(b.pos.x, b.pos.z, 9.5, b.phase === 2 ? 8 : 6); });
      },
    },
    glare: {
      len: () => 4.1, go(hero) {
        const s0 = Math.random() < 0.5 ? -1 : 1; let tick = 0; b.eyes = 1; on.sound('charge');
        b.act.push({ from: 1.05, to: 3.1, run: (t) => {
          const k = (t - 1.05) / 2.05, H = local(hero.pos, tmp), d = clamp(Math.hypot(H.x, H.z), 9, 40); b.aimR = damp(b.aimR ?? d, d, 2.2, b.dt); const a = s0 * lerp(0.75, -0.75, k); P.set(Math.sin(a) * b.aimR, 0, -Math.cos(a) * b.aimR); root.localToWorld(P); const gy = bed(P.x, P.z); b.aimY = damp(b.aimY ?? 0.1, hero.alt > 3 ? hero.pos.y + 0.8 - gy : 0.1, 3, b.dt); P.y = gy + b.aimY;
          for (const r of rays) { body.localToWorld(tmp2.set(r.userData.s * 1.95, 17.85, -5)); r.position.copy(tmp2); tmp.copy(P).sub(tmp2); r.scale.set(1 + 0.25 * Math.sin(t * 60), tmp.length() * (b.aimY > 1.5 ? 3 : 1), 1 + 0.25 * Math.sin(t * 60)); r.quaternion.setFromUnitVectors(up, tmp.normalize()); r.visible = true; } if (b.aimY < 1.5) on.burn(P); tick -= b.dt;
          if (tick <= 0 && Math.hypot(P.x - b.me.pos.x, P.z - b.me.pos.z) < 2 && Math.abs(P.y - b.me.pos.y) < 2.6) { tick = 0.4; on.touch(13, P, { parry: false, push: 6 }); }
        } }); later(1.05, () => on.sound('beam')); later(3.12, () => { rays.forEach((r) => { r.visible = false; }); b.aimR = b.aimY = undefined; });
      },
    },
    // 손뼉치기: 하늘에 뜬 상대를 두 손으로 덮친다
    clap: {
      len: () => 1.05 * quick() + 1.2, go(hero) {
        const w = 1.05 * quick(), c = tmp.copy(hero.pos).clone(); let set = false;
        for (const h of hands) { h.held = true; b.act.push({ from: 0, to: w, run: (t) => { const k = t / w; if (k < 0.72) { if (h.s > 0) c.lerp(P.copy(hero.pos).addScaledVector(hero.vel, 0.12), 1 - Math.exp(-10 * b.dt)); } else if (!set) { set = true; on.glint(P.copy(c)); on.warn(c); } local(P.set(c.x, c.y + 0.6, c.z), h.to); h.to.x += h.s * 9; h.rotTo.set(0, 0, h.s * 1.5); h.curlTo = 0; h.fast = 10; } }); b.act.push({ from: w, to: w + 0.4, run: () => { local(P.set(c.x, c.y + 0.6, c.z), h.to); h.to.x += h.s * 1.1; h.fast = 34; } }); }
        later(w + 0.11, () => { on.clap(c); if (b.me.chest.distanceTo(P.set(c.x, c.y + 1.2, c.z)) < 4.4) on.touch(26, c, { push: 15 }); });
      },
    },
    // 바위 던지기: 땅을 뜯어 던진다. 받아치면 되돌아간다
    hurl: {
      len: () => (b.phase === 2 ? 3.4 : 2.1) / (b.pace ?? 1) + 0.5, go(hero) {
        const n = b.phase === 2 ? 3 : 1, gap = 0.75 / (b.pace ?? 1); for (let i = 0; i < n; i++) {
          const h = hands[i % 2], t0 = i * gap, wind = 1.3 / (b.pace ?? 1); let rk = null; h.held = true;
          b.act.push({ from: t0, to: t0 + 0.42, run: () => { h.held = true; h.to.set(h.s * 9, 0.2, -4); h.rotTo.set(0, 0, 0); h.curlTo = 0.6; h.fast = 13; } });
          later(t0 + 0.4, () => { const p = h.g.getWorldPosition(new THREE.Vector3()); on.dig(p); rk = on.lift(() => h.g.localToWorld(tmp2.set(0, h.curl > 0.3 ? -1.2 : 0, -2.6))); });
          b.act.push({ from: t0 + 0.42, to: t0 + wind, run: (t) => { const k = (t - t0 - 0.42) / (wind - 0.42); h.to.set(h.s * lerp(9, 7, k), lerp(1, 19, smooth(0, 0.7, k)), lerp(-4, 3, k)); h.rotTo.set(0.9 * k, 0, 0); h.curlTo = 0.5; h.fast = 9; } }); later(t0 + wind - 0.3, () => on.glint(h.g.getWorldPosition(tmp2)));
          b.act.push({ from: t0 + wind, to: t0 + wind + 0.3, run: () => { h.to.set(h.s * 5, 10, -9); h.rotTo.set(-0.9, 0, 0); h.curlTo = 0; h.fast = 22; } }); later(t0 + wind + 0.03, () => { if (rk) on.hurl(rk, hero); });
        }
      },
    },
    hop: { len: () => 0.95, go(hero) { const d = tmp.copy(hero.pos).sub(b.pos).setY(0), l = d.length(), s = Math.min(l > 36 ? 17 : 9, l - 11), x = b.pos.x, z = b.pos.z, dx = d.x / l, dz = d.z / l; b.act.push({ from: 0.15, to: 0.62, run: (t) => { const k = (t - 0.15) / 0.47; b.pos.set(x + dx * s * k, b.base + 7 * k * (1 - k), z + dz * s * k); b.squash = -0.05; } }); later(0.63, () => { b.pos.y = b.base; b.squash = 0.13; on.thump(b.pos); }); } },
  };
  // (두 손을 모아 내리찍기: 표적은 하나, 손은 둘)
  const slamBoth = (hero) => { const w = slam(hero, hands[1], 0, true), one = b.act.slice(-2); one.forEach((a) => b.act.push({ from: a.from, to: a.to, run: () => { const o = hands[1], h = hands[0]; h.held = true; h.to.copy(o.to); h.to.x -= 4.2; h.rotTo.copy(o.rotTo); h.curlTo = o.curlTo; h.fast = o.fast; } })); return w; };

  /** 큰 무공의 몸짓: 두 손을 들고, 벌리고, 내리친다. */
  const act = (k, a, e) => { if (k !== 'stay') for (const h of hands) b.act.push({ from: a, to: e, run: (t) => { h.held = true; if (k === 'slam') { h.to.set(h.s * 5, 1, -9); h.rotTo.set(0, 0, 0); h.curlTo = 0; h.fast = 34; } else { h.to.set(h.s * (k === 'roar' ? 10 : 6), 17 + Math.sin(t * 9) * 0.7, -2); h.rotTo.set(1.1, 0, h.s * (k === 'roar' ? 0.5 : 0)); h.curlTo = k === 'roar' ? 0 : 0.8; h.fast = 6; } } }); };
  Object.assign(MOVES, grand('cheon', { b, on, later, during: (from, to, run) => b.act.push({ from, to, run }), quick, act }));
  const launch = puppetry(b, { on, go, clear, moves: MOVES });
  function choose(hero) {
    if (b.force) return b.force; // (검사할 때 공격을 정해 준다)
    const g = dare('cheon', b, hero); if (g) return g;
    const d = Math.hypot(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z);
    if (hero.alt > 4.5) { const sky = [['clap', d < 34 ? 3 : 0], ['hurl', 3], ['glare', b.phase === 2 ? 2.4 : 0.9], ['leap', b.phase === 2 ? 1.6 : 0]].filter((m) => m[0] !== b.last); let q = Math.random() * sky.reduce((a, m) => a + m[1], 0); for (const [n, w] of sky) if ((q -= w) <= 0) return n; }
    if (d > 27 && b.last !== 'leap' && (b.phase === 2 || d > 45) && Math.random() < 0.5) return 'leap'; if (d > 21 && b.last !== 'hop') return Math.random() < 0.4 ? (Math.random() < 0.5 ? 'rain' : 'hurl') : 'hop';
    const set = b.phase === 1 ? [['slam', 4], ['sweep', d < 23 ? 3 : 0], ['rain', 1.6], ['crush', b.count > 3 ? 1.4 : 0], ['hurl', 1.3]] : [['pair', 3], ['sweep', d < 23 ? 2.6 : 0], ['rain', 1.4], ['leap', 1.8], ['glare', 1.8], ['crush', 1.6], ['hurl', 1.3]];
    const pool = set.filter((m) => m[0] !== b.last); let r = Math.random() * pool.reduce((a, m) => a + m[1], 0); for (const [n, w] of pool) if ((r -= w) <= 0) return n; return 'slam';
  }

  b.act = b.act ?? [];
  function update(dt, hero, t, me = hero) {
    b.dt = dt; b.me = me; b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); const awake = !['sleep', 'die'].includes(b.state);
    const face = (rate) => { b.yaw += wrap(yawTo(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z) - b.yaw) * (1 - Math.exp(-rate * dt)); };
    b.squash = damp(b.squash, 0, 7, dt); b.base = damp(b.base, bed(b.pos.x, b.pos.z), 7, dt); if (['sleep', 'wake', 'idle'].includes(b.state) || (b.state === 'move' && !['leap', 'hop'].includes(b.move))) b.pos.y = b.base + (b.state === 'idle' ? b.bound : 0);
    if (b.state === 'sleep') { hands.forEach((h) => { h.to.set(h.s * 6.4, 1, 1.5); h.rotTo.set(0, h.s * -0.3, 0); h.curlTo = 0.9; h.fast = 5; }); }
    else if (b.state === 'wake') {
      b.wake = smooth(0.7, 1.6, b.t); if (b.t < 2.4) hands.forEach((h) => { h.to.set(h.s * lerp(6.4, 9, smooth(0.8, 2, b.t)), lerp(1, 13, smooth(0.8, 2, b.t)), -1); h.rotTo.set(0.8, 0, 0); h.curlTo = 0.1; h.fast = 4; }); if (b.t > 0.8 && b.t - dt <= 0.8) on.shake(0.5); if (b.t > 1.7 && b.t - dt <= 1.7) { on.sound('roar'); on.shake(0.9); on.wind(b.pos, 1.6); } if (b.t > 3.2) { go('idle'); b.next = 0.4; }
    } else if (b.state === 'turn') {
      hands.forEach((h) => { h.to.set(h.s * 8.5, 15 + Math.sin(b.t * 20) * 0.4, -2); h.rotTo.set(1, 0, h.s * 0.4); h.curlTo = 1; h.fast = 6; }); b.pos.y = damp(b.pos.y, b.base, 10, dt); if (b.t > 0.9 && b.t - dt <= 0.9) { on.sound('roar'); on.shake(1.2); on.wind(b.pos, 2.2); on.thump(b.pos); } if (b.t > 2.4) { go('idle'); b.next = 0.3; }
    } else if (b.state === 'down') {
      b.pos.y = damp(b.pos.y, b.base, 12, dt); hands.forEach((h) => { h.to.set(h.s * 6.5, 0.9, -8.5); h.rotTo.set(0, h.s * 0.2, 0); h.curlTo = 0; h.fast = 7; }); b.poise = Math.max(0, BOSS.poise * (1 - b.t / 5.5)); if (b.t > 5.5) { b.poise = 0; go('idle'); b.next = 0.7; if (b.phase === 1 && b.hp < BOSS.hp * 0.5 && !b.puppet) { b.phase = 2; go('turn'); on.rage(); } }
    } else if (b.state === 'idle') {
      hands.forEach((h) => { rest(h); h.to.y += Math.sin(t * 1.7 + h.s) * 0.6; }); face(2.6); b.poise = Math.max(0, b.poise - 2.5 * dt);
      if (!b.puppet && !hero.dead && b.t > b.next) launch(choose(hero), hero);
    } else if (b.state === 'move') {
      if (['glare', 'leap', 'hurl'].includes(b.move) ? b.t < (b.move === 'hurl' ? 9 : 1) : b.move === 'sweep' ? b.t < 0.6 : b.t < 0.8) face(2.4);
      for (const a of [...b.act]) if (b.t >= a.from && b.t < a.to) a.run(b.t);
      for (const k of [...b.tasks]) if (b.t >= k.at) { b.tasks.splice(b.tasks.indexOf(k), 1); k.f(); if (b.state !== 'move') break; }
      if (b.state === 'move' && b.t > (b.cut || b.len)) { b.eyes = 0; b.pos.y = b.base; clear(); go('idle'); b.next = b.last === 'hop' ? 0.1 : (b.phase === 2 ? 0.45 : 0.85) / (b.pace ?? 1); }
    } else if (b.state === 'die') {
      hands.forEach((h) => { h.to.set(h.s * 9, 0.6, -5); h.rotTo.set(0, h.s, 0); h.curlTo = 0; h.fast = 3; }); b.pos.y = damp(b.pos.y, b.base, 5, dt); if (b.t < 3.2 && Math.random() < dt * 14) { on.dust(tmp.set(b.pos.x + rnd(5, -5), b.pos.y + rnd(22, 1), b.pos.z + rnd(5, -5)), 5); on.shake(0.18); }
      // (뒤로 넘어가 큰대자로 눕는다. 몸은 그 자리에 남는다)
      { const f = b.over = smooth(1, 2.1, b.t) ** 2; body.position.y = 2.9 * f; if (f > 0.97 && !b.thud) { b.thud = true; if (b.t < 3) on.thump(tmp.set(b.pos.x + Math.sin(b.yaw) * 13, b.pos.y, b.pos.z + Math.cos(b.yaw) * 13).clone()); } }
    }
    if (b.state !== 'move') { b.eyes = 0; rays.forEach((r) => { r.visible = false; }); }
    // 몸
    b.tilt = damp(b.tilt, b.state === 'down' ? -0.42 : b.state === 'die' ? -0.3 : b.state === 'wake' && b.t > 1.7 ? 0.14 : b.eyes ? -0.1 : 0, b.state === 'down' ? 8 : 5, dt); b.lean = damp(b.lean, b.state === 'sleep' ? 0.05 : Math.sin(t * 1.3) * 0.02 * (awake ? 1 : 0), 4, dt); if (b.state !== 'die') { b.over = 0; b.thud = false; }
    body.rotation.set(b.tilt - 1.22 * b.over, 0, b.lean); const sq = 1 - b.squash; body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); root.rotation.y = b.yaw; root.updateMatrixWorld(true);
    // 손
    for (const h of hands) {
      const k = 1 - Math.exp(-h.fast * dt); h.at.lerp(h.to, k); h.rot.lerp(h.rotTo, k); h.curl = lerp(h.curl, h.curlTo, 1 - Math.exp(-12 * dt)); h.g.position.copy(h.at); h.g.rotation.set(h.rot.x, h.rot.y, h.rot.z);
      for (const [f, j] of h.fingers) { f.rotation.x = -h.curl * 1.25; j.rotation.x = -h.curl * 1.55; } h.th.rotation.x = -h.curl * 0.8;
      h.links.forEach((l, i) => { const u = (i + 1) / 4; l.position.set(lerp(h.s * 3.6, h.at.x, u), lerp(11.8 - b.squash * 6 - 8.6 * b.over, h.at.y, u) + Math.sin(t * 2 + i * 2 + h.s) * 0.18 - Math.sin(u * 3.14) * 0.9, lerp(b.tilt * -11 + 9 * b.over, h.at.z, u)); l.rotation.set(t * 0.2 + i, t * 0.15, 0); });
    }
    // 빛
    const rage = b.phase === 2 ? 1 : 0, on1 = b.wake * (b.state === 'die' ? clamp(1 - b.t) : 1), pulse = 0.5 + 0.5 * Math.sin(t * (rage ? 7 : 2.4)); hot.set(rage ? '#ff4a1c' : '#ffc14d'); if (b.eyes) hot.lerp(WHITE, 0.5); eyeM.color.copy(idleC).lerp(hot, on1); coreM.color.copy(idleC).lerp(b.down ? WHITE : hot, on1 * (b.down ? 1 : 0.55 + 0.45 * pulse));
    halo.forEach((s, i) => { const c = i === 2; s.material.color.copy(hot); s.material.opacity = on1 * (c ? (b.down ? 0.95 : 0.35) : b.eyes ? 1 : 0.55); s.scale.setScalar((c ? (b.down ? 9 + pulse * 2 : 3.5) : 4 + (b.eyes ? 5 : 0)) * (0.9 + 0.1 * pulse)); });
    inkM.color.set('#2a2320').lerp(hot, rage * on1 * (0.6 + 0.4 * pulse)); rock.emissive.setRGB(0.53 * b.flash + 0.05 * rage * on1 * pulse, 0.46 * b.flash, 0.34 * b.flash);
  }
  b.reset(1, 1); return b;
}
