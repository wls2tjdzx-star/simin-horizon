// 장길손: 흙과 바위를 먹다 산이 되어 버린 거인. 키 약 90미터. 웅크리고 자면 산으로 보인다. 앞은 -z.
// 산의 혈마다 쇠말뚝이 박혀 있다. 발목, 어깨, 가슴, 이마 차례로 뽑아야 다시 잠든다.
// 발은 땅에 붙어 한 걸음씩 옮기고, 팔다리는 끝점에서 거꾸로 굽힘을 셈한다. 내리친 손등, 어깨, 머리 위에는 올라탈 수 있다.
import * as THREE from '../vendor/three.module.min.js';
import { ROAM, bed, clamp, lerp, damp, wrap, smooth, rnd, yawTo, groundAt, noise, seeded, toon, shape, stone, puppetry } from './util.js';
import { fuse, cyl, ball, box } from './folk.js';

const HP = 15000, POISE = 100, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0), FWD = V(0, 0, -1);
const THIGH = 20, SHIN = 19, UPPER = 25, FORE = 25, STAND = 38, WRIST = 5, STAGES = [0.76, 0.5, 0.22];
/** 말뚝이 몇 째 자리까지 뽑혔나. 남은 체력만으로 정해져서 함께 싸우는 모두에게 같다. */
const stageOf = (hp) => { const k = hp / HP; return k > STAGES[0] ? 0 : k > STAGES[1] ? 1 : k > STAGES[2] ? 2 : 3; };

export function createGiant(scene, on, glow) {
  const root = new THREE.Group(); scene.add(root); const uHot = { value: 0 }, uLava = { value: new THREE.Color('#ff5a1c') };
  const rock = toon('#ffffff', { vertexColors: true, emissive: '#000000' }); // 바위 살갗: 금이 가 있고, 노하면 그 틈으로 속불이 비친다
  { const base = rock.onBeforeCompile; rock.onBeforeCompile = (s) => { base(s); s.uniforms.uHot = uHot; s.uniforms.uLava = uLava; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;').replace('#include <project_vertex>', '#include <project_vertex>\nvLp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; uniform float uHot; uniform vec3 uLava;').replace('#include <opaque_fragment>', `{ vec3 q = vLp * 0.17; q += 0.7 * sin(q.yzx * 2.3 + 1.3); q += 0.3 * abs(fract(q.zxy * 2.1) - 0.5); q += 0.16 * abs(fract(q.yzx * 6.3) - 0.5); float v = abs(sin(q.x) + sin(q.y * 1.15) + sin(q.z * 0.9)), crack = smoothstep(0.075, 0.015, v), bed = 0.5 + 0.5 * sin(vLp.y * 1.5 + 1.6 * sin(vLp.x * 0.5) + 1.4 * sin(vLp.z * 0.45)); outgoingLight *= 0.9 + 0.16 * bed; outgoingLight *= 1.0 - 0.36 * crack * (1.0 - uHot); outgoingLight *= 1.0 - 0.62 * uHot; outgoingLight = mix(outgoingLight, uLava * 1.7, crack * uHot); outgoingLight += uLava * uHot * 0.16 * smoothstep(0.4, 0.0, v); }\n#include <opaque_fragment>`); }; rock.customProgramCacheKey = () => 'giant'; }
  const plant = toon('#ffffff', { vertexColors: true }), dark = toon('#241d1c'), iron = toon('#4b4f57', { emissive: '#000000' }), ivory = toon('#cfc4a4'), straw = toon('#b98f45'), paper = toon('#f3eee0', { side: THREE.DoubleSide }), eyeM = new THREE.MeshBasicMaterial({ color: '#2a2622' }), throatM = new THREE.MeshBasicMaterial({ color: '#1c1210' });
  const S = (g, into, o) => stone(g, into, { mat: rock, line: 0.3, freq: 0.16, amp: 1.4, moss: 0.42, tint: '#8b867c', ...o }), dice = seeded(77), R = (a, c = 0) => c + dice() * (a - c);

  // ---- 몸에 자란 것들: 솔숲, 덤불, 작은 정자 ----
  const pine = (x, y, z, h, tilt = 0) => { const c = ['#33543a', '#41643f', '#4d7043'][Math.floor(dice() * 3)]; return [[cyl(h * 0.03, h * 0.05, h * 0.7, 5), '#5c4334', [x, y + h * 0.3, z], [0, 0, tilt]], ...[0, 1, 2].map((i) => [ball(h * (0.3 - i * 0.06), 1.15, 0.36, 1.15), c, [x + (i % 2 ? 1 : -1) * h * 0.08, y + h * (0.55 + i * 0.19), z + h * 0.05 * (i - 1)]])]; };
  const bush = (x, y, z, r) => [[ball(r, 1.2, 0.7, 1.1), dice() < 0.25 ? '#e8c84e' : dice() < 0.5 ? '#5e7a3c' : '#6f8a45', [x, y, z]]];
  const grow = (into, list) => { const m = shape(fuse(list.flat()), plant, into, { line: 0 }); return m; };
  const grove = (into, n, rx, rz, cx, cy, cz, top, h) => { const l = []; for (let i = 0; i < n; i++) { const a = R(6.28), k = Math.sqrt(dice()), x = Math.cos(a) * rx * k, z = Math.sin(a) * rz * k, y = cy + top * Math.sqrt(Math.max(0, 1 - k * k * 0.92)) - 0.6; l.push(i % 3 ? pine(cx + x, y, cz + z, R(h, h * 0.55)) : bush(cx + x, y + 0.4, cz + z, R(1.7, 0.8))); } grow(into, l); };

  // ---- 몸통 ----
  const T = new THREE.Group(), H = new THREE.Group(), jaw = new THREE.Group(); root.add(T); H.position.set(0, 34, -4); T.add(H);
  S(new THREE.SphereGeometry(14, 26, 18).scale(1.12, 0.86, 0.95), T, { at: [0, 4, 0], seed: 3 }); // 배
  S(new THREE.SphereGeometry(16, 28, 20).scale(1.18, 0.92, 0.86), T, { at: [0, 20, 0.5], amp: 1.8, seed: 9 }); // 가슴
  for (const s of [-1, 1]) { S(new THREE.SphereGeometry(9.4, 20, 14).scale(1.05, 0.9, 1), T, { at: [s * 19, 26.5, 0.5], amp: 1.3, seed: s * 5 + 11, moss: 0.25 }); S(new THREE.SphereGeometry(8, 16, 12).scale(1.05, 0.75, 0.5), T, { at: [s * 8, 22.5, -11.6], amp: 0.9, seed: s + 21 }); } S(new THREE.CylinderGeometry(6.5, 9.5, 9, 16, 3), T, { at: [0, 33, -1], amp: 0.9, seed: 14 });
  S(new THREE.SphereGeometry(13, 20, 14).scale(1.2, 0.9, 0.7), T, { at: [0, 25, 8], amp: 2.2, seed: 31, moss: 0.05 }); // 등은 산등성이
  for (let i = 0; i < 7; i++) S(new THREE.ConeGeometry(R(3.6, 2.4), R(11, 6), 6, 3), T, { at: [R(13, -13), 30 - i * 3.4, 15 - Math.abs(i - 3) * 0.7], rot: [1.0, 0, R(0.5, -0.5)], amp: 0.8, seed: i, moss: 0.3 });
  grove(T, 13, 12, 6, 0, 28, 9, 7, 9); grove(T, 5, 6, 4, -19, 30, 3.5, 5, 7.5); grove(T, 4, 4, 3, 21, 30, 5, 4, 6);
  { const at = [13.2, 35.6, 4.4], l = [[box(6, 0.6, 5), '#8d8a80', at]]; for (const x of [-2.2, 2.2]) for (const z of [-1.7, 1.7]) l.push([cyl(0.22, 0.26, 3.2, 6), '#a03a2a', [at[0] + x, at[1] + 1.8, at[2] + z]]); l.push([new THREE.ConeGeometry(4.9, 2.6, 4).rotateY(Math.PI / 4).scale(1, 1, 0.84), '#3b4650', [at[0], at[1] + 4.6, at[2]]], [ball(0.4), '#d8a63a', [at[0], at[1] + 6, at[2]]]); shape(fuse(l), plant, T, { line: 0.12 }); } // 어깨에 얹힌 옛 정자
  // 허리의 금줄과 풀 도롱이
  { const pts = []; for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283; pts.push(V(Math.cos(a) * 16.2, -1.6 + 0.8 * Math.cos(a * 2), Math.sin(a) * 13.8)); } const rope = new THREE.CatmullRomCurve3(pts, true); shape(new THREE.TubeGeometry(rope, 70, 1.25, 8, true), straw, T, { line: 0.2 }); const l = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { const a = ((i + k * 0.5) / 26) * 6.283; l.push([new THREE.ConeGeometry(2.3, R(12, 8) - k * 2, 5).scale(1, 1, 0.4).rotateX(Math.PI), ['#7f7a3c', '#6d7a3a', '#94853f'][i % 3], [Math.cos(a) * (15.4 - k), -6 + k * 1.5, Math.sin(a) * (13 - k)], [0, -a + Math.PI / 2, 0]]); } shape(fuse(l), plant, T, { line: 0.16 });
    for (let i = 0; i < 9; i++) { const p = rope.getPoint(i / 9 + 0.03), g = new THREE.PlaneGeometry(2.2, 6, 1, 4), q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setX(k, q.getX(k) + (Math.round((q.getY(k) + 3) / 1.5) % 2 ? 0.55 : -0.55)); g.computeVertexNormals(); shape(g, paper, T, { at: [p.x * 1.1, p.y - 4, p.z * 1.12], rot: [0, Math.atan2(p.x, p.z), 0] }); } }

  // ---- 머리 ----
  S(new THREE.SphereGeometry(10, 26, 20).scale(1, 1.06, 0.98), H, { at: [0, 7, 0], amp: 1.1, seed: 5, line: 0.28 }); S(new THREE.SphereGeometry(6.8, 18, 12).scale(1.25, 0.5, 0.8), H, { at: [0, 13.2, -5.4], amp: 0.8, seed: 8 }); // 이마
  for (const s of [-1, 1]) {
    S(new THREE.CapsuleGeometry(1.7, 5, 5, 10).rotateZ(s * -1.32), H, { at: [s * 4.4, 10.6, -8.8], rot: [0.1, s * -0.3, 0], amp: 0.5, seed: s + 3, moss: -0.2, line: 0.22 }); // 숲이 된 눈썹
    shape(new THREE.SphereGeometry(2.3, 14, 10).scale(1.25, 0.85, 0.7), dark, H, { at: [s * 4.1, 8.2, -8.4], cast: false }); shape(new THREE.SphereGeometry(1.15, 12, 9), eyeM, H, { at: [s * 4.1, 8, -9.6], cast: false });
    S(new THREE.SphereGeometry(3.6, 14, 10).scale(1, 0.8, 0.8), H, { at: [s * 5.8, 4.6, -6.6], amp: 0.5, seed: s + 7, line: 0.22 }); S(new THREE.SphereGeometry(3, 12, 9).scale(0.5, 1.4, 1), H, { at: [s * 10, 6.6, 0.6], amp: 0.4, seed: s, line: 0.22 });
  }
  S(new THREE.SphereGeometry(2.7, 14, 12).scale(1, 1.6, 1.1), H, { at: [0, 6, -10], amp: 0.5, seed: 2, line: 0.24 }); S(new THREE.SphereGeometry(3.5, 14, 10).scale(1.15, 0.6, 0.8), H, { at: [0, 3.6, -10.2], amp: 0.4, seed: 4, line: 0.22 }); // 코
  shape(new THREE.SphereGeometry(5.2, 18, 12).scale(1.15, 0.8, 0.75), throatM, H, { at: [0, -0.4, -5.8], cast: false }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.27; S(new THREE.BoxGeometry(1.3, 1.9, 1.1, 2, 2, 2), H, { at: [Math.sin(a) * 6.2, 1.3, -4.2 - Math.cos(a) * 5.4], rot: [0, -a, 0], amp: 0.2, freq: 0.6, tint: '#d8cba8', moss: 9, line: 0.12, seed: i }); }
  jaw.position.set(0, 1, -2); H.add(jaw); S(new THREE.SphereGeometry(6.4, 18, 12).scale(1.12, 0.6, 0.95), jaw, { at: [0, -4.4, -3.4], amp: 0.6, seed: 6, line: 0.24 }); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.3; S(new THREE.BoxGeometry(1.4, 1.7, 1.1, 2, 2, 2), jaw, { at: [Math.sin(a) * 6, -1.4, -2.6 - Math.cos(a) * 5.4], rot: [0, -a, 0], amp: 0.2, freq: 0.6, tint: '#cdbf9b', moss: 9, line: 0.12, seed: i + 9 }); }
  { const l = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.5; l.push([new THREE.ConeGeometry(1.5, 13 - k * 2.4 - Math.abs(a) * 3.4, 5).scale(1, 1, 0.5).rotateX(Math.PI), ['#5f7440', '#74854a', '#4f653a'][(i + k) % 3], [Math.sin(a) * (7 - k * 0.8), -11 + k * 1.1 + Math.abs(a) * 1.4, -3.4 - Math.cos(a) * (5.6 - k)], [0.12, -a, 0]]); } shape(fuse(l), plant, jaw, { line: 0.13 }); } // 덩굴 수염
  S(new THREE.CylinderGeometry(3, 4.4, 5, 12, 2), H, { at: [0, 18.6, 1.6], amp: 0.6, seed: 12, line: 0.24 }); S(new THREE.SphereGeometry(4.4, 14, 10).scale(1, 0.9, 1), H, { at: [0, 22.6, 1.8], amp: 0.8, seed: 15, moss: 0, line: 0.24 }); grove(H, 4, 2.6, 2.4, 0, 24, 1.8, 2.6, 7); grove(H, 9, 7.5, 5, 0, 15.5, 4, 2.4, 5.5); // 상투봉

  // ---- 팔다리: 이음매마다 바위가 굵다 ----
  const limb = (l, r0, r1, seed, moss = 0.42) => { const g = new THREE.Group(); root.add(g); S(new THREE.CylinderGeometry(r0, r1, l, 16, 5).translate(0, -l / 2, 0), g, { amp: 1.2, seed, moss, line: 0.28 }); S(new THREE.SphereGeometry(r0 * 1.12, 16, 12), g, { amp: 0.9, seed: seed + 4, moss: moss - 0.2, line: 0.28 }); return g; };
  const legs = [-1, 1].map((s) => { const a = limb(THIGH, 7.6, 6, s + 2), c = limb(SHIN, 6.3, 5.2, s + 6), f = new THREE.Group(); root.add(f); S(new THREE.SphereGeometry(6.6, 18, 12).scale(1, 0.72, 1.55), f, { at: [0, -1.4, -3.4], amp: 0.9, seed: s + 9 }); for (let i = 0; i < 5; i++) S(new THREE.SphereGeometry(1.9 - Math.abs(i - (s > 0 ? 1 : 3)) * 0.18, 10, 8).scale(1, 0.9, 1.25), f, { at: [(i - 2) * 2.35, -2.9, -12.4 + Math.abs(i - 2) * 0.7], amp: 0.3, seed: i, line: 0.2 }); grow(c, [bush(2, -3, -6, 1.6), bush(-3, -2, -5.4, 1.3), pine(3.5, -1, 4.5, 6, 0.3), pine(-3, 1, 4.8, 5, -0.2)]); return { s, a, c, f, p: V(), from: V(), to: V(), k: 1, len: 0.8, up: 7, hold: false, yaw: Math.PI, m: null, ankle: V(), knee: V(), hip: V() }; });
  const arms = [-1, 1].map((s) => {
    const a = limb(UPPER, 6.6, 5, s + 12), c = limb(FORE, 5.6, 4.6, s + 16), g = new THREE.Group(); root.add(g); S(new THREE.BoxGeometry(11.5, 4.8, 11, 5, 3, 5), g, { amp: 0.9, freq: 0.22, seed: s * 5, line: 0.28, moss: 0.2 }); const fingers = [];
    for (let i = 0; i < 4; i++) { const f = new THREE.Group(), k = new THREE.Group(); f.position.set(-4.3 + i * 2.87, 0, -5); g.add(f); S(new THREE.BoxGeometry(2.6, 3.2, 5.2, 2, 2, 3), f, { at: [0, 0, -2.4], amp: 0.35, freq: 0.4, seed: i, line: 0.22 }); k.position.z = -4.8; f.add(k); S(new THREE.BoxGeometry(2.4, 2.8, 4.4, 2, 2, 2), k, { at: [0, 0, -2], amp: 0.35, freq: 0.4, seed: i + 9, line: 0.22 }); fingers.push([f, k]); }
    const th = new THREE.Group(); th.position.set(-s * 5.8, 0, 0); th.rotation.y = s * 0.7; g.add(th); S(new THREE.BoxGeometry(2.9, 3.1, 6.2, 2, 2, 3), th, { at: [0, 0, -2.6], amp: 0.35, freq: 0.4, line: 0.22 }); grow(g, [bush(-3, 2.6, 2.5, 1.2), bush(3.4, 2.5, 3, 1)]); grow(a, [pine(s * 5.5, -3, 0, 5.5), bush(s * 5.6, -6, 1, 1.4)]);
    return { s, a, c, g, fingers, th, at: V(s * 27, 17, -5), to: V(s * 27, 17, -5), rot: V(-1.35, 0, 0), rotTo: V(-1.35, 0, 0), curl: 0.4, curlTo: 0.4, fast: 3, flat: false, held: false, sh: V(), el: V(), wr: V(), world: V() };
  });

  // ---- 쇠말뚝: 산의 혈에 박혀 있다 ----
  const spike = (into, at, dir, stage, k = 1) => { const g = new THREE.Group(); g.position.set(...at); g.quaternion.setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()); g.scale.setScalar(k); into.add(g); shape(cyl(1.0, 0.8, 8.4, 10), iron, g, { at: [0, 2.6, 0], line: 0.14 }); shape(cyl(2.1, 1.7, 1.3, 12), iron, g, { at: [0, 7, 0], line: 0.14 }); shape(new THREE.TorusGeometry(1.5, 0.34, 7, 16), iron, g, { at: [0, 4.4, 0], rot: [1.2, 0.3, 0], line: 0.1 }); const seam = new THREE.MeshBasicMaterial({ color: '#2a1410' }); shape(new THREE.TorusGeometry(1.9, 0.55, 7, 18).rotateX(Math.PI / 2), seam, g, { cast: false }); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ff4a2a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); halo.position.y = 3; g.add(halo); return { g, seam, halo, stage, w: V() }; };
  const spikes = [...legs.map((l) => spike(l.c, [l.s * 1.5, -11.5, -5], [l.s * 0.35, 0.25, -1], 0, 0.95)), ...[-1, 1].map((s) => spike(T, [s * 19, 33.4, -3], [s * 0.25, 1, -0.35], 1, 1.05)), spike(T, [0, 19, -13], [0, 0.15, -1], 2, 1.35), spike(H, [0, 14.4, -10], [0, 0.4, -1], 3, 1.15)];
  const slabs = [-1, 1].map((s) => S(new THREE.BoxGeometry(6.4, 12, 3, 3, 5, 2), T, { at: [s * 3, 19, -15], rot: [0.05, s * -0.25, s * 0.08], amp: 0.8, freq: 0.3, seed: s + 40, line: 0.26, tint: '#7a7268' }));
  const loose = spike(scene, [0, 0, 0], [0, 1, 0], -1); loose.g.visible = false; loose.v = V(); loose.t = 9; loose.halo.visible = false;
  // 뜯어낸 산 한 덩이
  const hill = (() => { const g = new THREE.Group(); scene.add(g); S(new THREE.IcosahedronGeometry(6.4, 3).scale(1.1, 0.85, 1), g, { amp: 1.4, freq: 0.24, moss: 0.35, tint: '#8a7a62' }); grow(g, [pine(1, 4.4, 1, 7), pine(-2.6, 4, -1, 5.5), bush(3, 4, -2, 1.4)]); g.visible = false; return { g, on: false, held: null, t: 0, T: 1, a: V(), c: V(), up: 30, m: null }; })();
  const halo = [-1, 1].map((s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); m.position.set(s * 4.1, 8, -10.8); H.add(m); return m; });

  const P = V(), Q = V(), W = V(), D = V(), N = V(), E = new THREE.Euler(), qa = new THREE.Quaternion(), idleC = new THREE.Color('#2a2622'), calmC = new THREE.Color('#ffd27a'), madC = new THREE.Color('#ff4a1c'), hot = new THREE.Color(), site = root.position, local = (p, out) => root.worldToLocal(out.copy(p)); let shown = false;
  const b = {
    id: 'san', name: '장길손', full: '산이 된 거인 장길손', max: HP, tough: POISE, thin: true, huge: true, root, T, H, site, pos: V(0, 30, 0), gaze: 30, yaw: Math.PI, alive: true, tasks: [], act: [], stage: 0,
    lines: { wake: '산이… 일어선다', rage: '장길손의 갈라진 살에서 불이 샌다', won: '장길손이 다시 산이 되어 잠들었다', left: '장길손의 기운이' }, get down() { return b.state === 'down'; }, get buried() { return false; },
    show(v) { shown = v; root.visible = v; if (!v) wipe(); },
    reset(power, pace) { Object.assign(b, { hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1.5, flash: 0, wake: 0, power, pace, last: '', alive: true, yaw: Math.PI, count: 0, stage: 0, gold: 0, hip: 9, hipTo: 9, lean: 0.8, leanTo: 0.8, twist: 0, twistTo: 0, roll: 0, rollTo: 0, nod: 0.1, nodTo: 0.1, turnH: 0, mouth: 0, mouthTo: 0, footZ: -21, wide: 9, ride: null, spin: 1, aimed: null, beatT: 0, hug: 1 }); b.tasks.length = b.act.length = 0; site.set(0, 0, 0); root.rotation.y = b.yaw; root.updateMatrixWorld(true); wipe(); for (const f of legs) { f.k = 1; f.m = null; f.hold = false; f.yaw = b.yaw; home(f, f.p); f.p.y = groundAt(f.p.x, f.p.z); } for (const h of arms) { hug(h); h.at.copy(h.to); h.rot.copy(h.rotTo); h.flat = h.held = false; } for (const q of spikes) q.g.visible = true; for (const q of slabs) q.visible = true; pose(0, 0); },
    aim(out) { return out.copy(b.pos); }, head(out) { return H.localToWorld(out.set(0, 7, -9)); },
    spot(from, spread) { P.copy(from).sub(b.pos).normalize(); return V(b.pos.x + P.x * 2 + rnd(spread, -spread) * 0.7, b.pos.y + P.y * 2 + rnd(spread, -spread) * 0.7, b.pos.z + P.z * 2 + rnd(spread, -spread) * 0.7); },
    /** 몸의 마디들을 굵은 줄로 보고 잰다. */
    reach(p, pad = 1.5) { if (p.distanceTo(b.pos) < 5 + pad) return true; for (const q of body) if (gap(q, p) < q.r + pad) return true; return false; },
    graze(a, c) { const n = Math.ceil(a.distanceTo(c) / 1.6); for (let i = 0; i <= n; i++) { P.copy(a).lerp(c, i / n); if (b.reach(P, 0.6)) return P.clone(); } return null; },
    /** 몸속에 들어온 것을 옆으로 밀어낸다. */
    push(p, pad = 0.8) { for (const q of body) { if (q.soft) continue; const d = gap(q, p), r = q.r + pad; if (d >= r) continue; N.copy(p).sub(W).setY(0); const h = N.length(), v = p.y - W.y, need = Math.sqrt(Math.max(0, r * r - v * v)); if (h < 0.05) N.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); else N.divideScalar(h); p.x = W.x + N.x * need; p.z = W.z + N.z * need; } },
    hurt(dmg, poise) {
      if (!b.alive || ['sleep', 'wake', 'turn'].includes(b.state)) return 0; const near = b.me && b.me.chest.distanceTo(b.pos) < 17, d = dmg * (b.down ? 1.9 : 1) * (near ? 1.3 : 1); b.flash = 1; if (b.puppet) { b.puppet(d, poise * 0.6); return d; }
      const was = stageOf(b.hp); b.hp = Math.max(0, b.hp - d); if (b.hp <= 0) { b.alive = false; clear(); go('die'); on.fell(); return d; }
      if (!b.down) { b.poise = Math.min(POISE, b.poise + poise * 0.6); if (b.poise >= POISE || stageOf(b.hp) > was) { clear(); go('down'); on.broken(); } } return d;
    },
    start() { go('wake'); on.wake(); }, update,
  };
  // 부딪히고 맞는 몸: 허벅지 둘, 정강이 둘, 몸통, 머리, 팔 넷
  const body = [...legs.flatMap((f) => [{ a: f.hipW = V(), c: f.kneeW = V(), r: 6.6 }, { a: f.kneeW, c: f.ankleW = V(), r: 5.6 }]), { a: V(), c: V(), r: 13 }, { a: V(), c: V(), r: 9.6 }, ...arms.flatMap((h) => [{ a: h.shW = V(), c: h.elW = V(), r: 5.4, soft: true }, { a: h.elW, c: h.world, r: 5, soft: true }])], trunk = body[4], skull = body[5];
  const gap = (q, p) => { D.copy(q.c).sub(q.a); const k = clamp(N.copy(p).sub(q.a).dot(D) / (D.lengthSq() || 1)); return W.copy(q.a).addScaledVector(D, k).distanceTo(p); };
  const go = (s) => { b.state = s; b.t = 0; b.beat = (b.beat ?? 0) + 1; }, rage = () => { b.phase = 2; clear(); go('turn'); on.rage(); }, drop = () => { hill.on = false; hill.held = null; hill.g.visible = false; };
  const wipe = () => { drop(); hill.m = null; loose.g.visible = false; loose.t = 9; };
  const clear = () => { b.tasks.length = b.act.length = 0; on.unmark(); drop(); hill.m = null; b.mouthTo = 0; b.twistTo = b.rollTo = 0; for (const h of arms) { h.held = false; if (b.state !== 'down') h.flat = false; } for (const f of legs) { f.m = null; if (f.hold) { f.hold = false; f.from.copy(f.p); home(f, f.to); f.k = 0; f.up = 0; f.len = 0.4; } } };
  const later = (at, f) => b.tasks.push({ at, f }), during = (from, to, run) => b.act.push({ from, to, run }), quick = () => (b.phase === 2 ? 0.86 : 1) / (b.pace ?? 1), dist = (h) => Math.hypot(h.pos.x - site.x, h.pos.z - site.z);
  const home = (f, out) => root.localToWorld(out.set(f.s * b.wide, 0, b.footZ)), rest = (h) => { h.to.set(h.s * 27, 17, -7); h.rotTo.set(-1.3, 0, h.s * 0.12); h.curlTo = 0.45; h.fast = 2.6; }, hug = (h) => { h.to.set(h.s * 9, 13, -30); h.rotTo.set(-0.5, h.s * 0.7, 0); h.curlTo = 0.7; h.fast = 3; }, near = (hero) => arms[local(hero.pos, P).x > 0 ? 1 : 0];
  /** 손이 닿는 데까지만. */
  const within = (m, lo, hi) => { const x = m.x - site.x, z = m.z - site.z, l = Math.hypot(x, z) || 1, k = clamp(l, lo, hi) / l; m.x = site.x + x * k; m.z = site.z + z * k; return m; };
  const crouch = (d, side) => { const k = smooth(18, 58, d); b.hipTo = lerp(27, 21, k); b.leanTo = lerp(0.62, 1.05, k); b.twistTo = side * lerp(0.4, 0.12, k); b.nodTo = -0.35; };
  const chase = (m, hero, rate) => { m.x = damp(m.x, hero.pos.x, rate, b.dt); m.z = damp(m.z, hero.pos.z, rate, b.dt); };
  const over = (h, m, y) => { local(P.set(m.x, 0, m.z), h.to); h.to.y = y; h.rotTo.set(0, Math.atan2(-(h.to.x - h.s * 14), -h.to.z), 0); };

  /** 손바닥으로 내리친다. 손은 한동안 땅에 붙어 있다가 천천히 들린다: 손등에 올라타면 함께 오른다. */
  function palm(hero, h, t0, stay) {
    const w = 1.75 * quick(), Rr = 11; let m = null, lock = false; later(t0, () => { m = on.mark(hero.pos.x, hero.pos.z, Rr, w); within(m, 21, 60); on.sound('charge'); });
    during(t0, t0 + w, (t) => { const k = (t - t0) / w; h.held = true; if (k < 0.72) { chase(m, hero, 5); within(m, 21, 60); } else if (!lock) { lock = true; on.glint(h.world.clone()); } over(h, m, lerp(44, 58, smooth(0, 0.7, k))); h.rotTo.x = 0.55; h.curlTo = 0; h.fast = 4; b.hipTo = STAND - 3; b.leanTo = 0.1; b.twistTo = h.s * -0.25; });
    during(t0 + w, t0 + w + 0.2, () => { over(h, m, 2.2); h.fast = 26; crouch(Math.hypot(m.x - site.x, m.z - site.z), h.s); b.quickB = 16; }); later(t0 + w + 0.17, () => { on.free(m); on.impact(V(m.x, 0, m.z), Rr, 30, { big: true }); on.quake(1); });
    during(t0 + w + 0.2, t0 + w + stay, () => { h.held = h.flat = true; over(h, m, 2.2); h.fast = 26; crouch(Math.hypot(m.x - site.x, m.z - site.z), h.s); });
    during(t0 + w + stay, t0 + w + stay + 3.4, (t) => { const k = smooth(0, 1.7, t - t0 - w - stay); h.held = h.flat = true; h.to.set(h.s * lerp(24, 15, k), lerp(8, 66, k), lerp(-34, -29, k)); h.rotTo.set(0, h.s * -0.3, 0); h.fast = 3.2; b.hipTo = STAND; b.leanTo = 0.04; b.twistTo = 0; b.nodTo = 0.2; }); later(t0 + w + stay + 3.4, () => { h.flat = h.held = false; }); return t0 + w + stay;
  }
  /** 두드려 밟는 박자. */
  const tramp = (f, at, dmgless) => { during(at - 0.5, at - 0.06, () => { f.hold = true; f.p.y = groundAt(f.p.x, f.p.z) + 9 * smooth(0, 0.42, b.t - at + 0.5); b.hipTo = STAND - 4; }); later(at, () => { f.hold = false; f.p.y = groundAt(f.p.x, f.p.z); on.quake(0.8); if (!dmgless) on.beat(V(f.p.x, 0, f.p.z), f.s > 0 ? 1 : 0); }); };

  const MOVES = {
    palm: { len: () => 1.75 * quick() + 2.6 + 3.5, go(hero) { palm(hero, near(hero), 0, 2.6); } },
    pair: { len: () => 1.75 * quick() + 1.5 + 2.2 + 3.5, go(hero) { const h = near(hero); palm(hero, h, 0, 3.6); palm(hero, arms[h.s > 0 ? 0 : 1], 1.5, 2.2); } },
    // 발 구르기: 발을 높이 들어 짓밟는다
    stomp: { len: () => 1.7 * quick() + 1.6, go(hero) {
      const w = 1.7 * quick(), Rr = 13, f = legs[local(hero.pos, P).x > 0 ? 1 : 0]; let m = null, lock = false; f.m = null; later(0, () => { m = on.mark(hero.pos.x, hero.pos.z, Rr, w); within(m, 14, 30); });
      during(0, w, (t) => { const k = t / w; if (k < 0.7) { chase(m, hero, 5); within(m, 14, 30); } else if (!lock) { lock = true; on.glint(f.p.clone().setY(f.p.y + 3)); } f.hold = true; f.k = 1; f.p.x = damp(f.p.x, m.x, 5, b.dt); f.p.z = damp(f.p.z, m.z, 5, b.dt); f.p.y = damp(f.p.y, 23, 5, b.dt); b.hipTo = STAND; b.leanTo = -0.16; b.rollTo = f.s * 0.12; b.nodTo = 0.65; });
      during(w, w + 0.16, () => { f.p.x = m.x; f.p.z = m.z; f.p.y = damp(f.p.y, groundAt(m.x, m.z), 30, b.dt); b.hipTo = 31; b.quickB = 14; }); later(w + 0.12, () => { f.p.y = groundAt(f.p.x, f.p.z); on.free(m); on.impact(V(m.x, 0, m.z), Rr, 32, { big: true }); on.quake(1.3); b.rollTo = 0; }); later(w + 1.1, () => { f.hold = false; });
    } },
    // 팔 쓸기: 팔뚝이 땅을 훑고 지나간다. 뛰어넘는다
    sweep: { len: () => 1.7 * quick() + 2.4, go(hero) {
      const h = near(hero), w = 1.7 * quick(), Rr = clamp(dist(hero), 26, 54); let hit = false, mark = false; on.fan(site, b.yaw, Rr + 9, w); on.sound('charge');
      during(0, w, (t) => { h.held = true; h.to.set(h.s * Rr * 0.8, lerp(26, 7, t / w), 8); h.rotTo.set(0, h.s * -1.3, 0); h.curlTo = 0.1; h.fast = 4; crouch(Rr, h.s); b.twistTo = h.s * -0.5; if (t > w - 0.35 && !mark) { mark = true; on.glint(h.world.clone()); } }); later(w, () => { on.sound('sweep'); on.shake(0.6); });
      during(w, w + 1.0, (t) => { const k = (t - w) / 1.0, a = h.s * lerp(1.75, -1.35, k); h.held = true; h.to.set(Math.sin(a) * Rr, 3.4, -Math.cos(a) * Rr); h.rotTo.set(0, -a, h.s * 0.1); h.fast = 40; b.twistTo = h.s * lerp(-0.5, 0.5, k); on.dust(P.copy(h.world).setY(1), 4); on.smash(h.world.x, h.world.z, 7, 9); const me = b.me, L = local(me.pos, P), ha = Math.atan2(L.x, -L.z), d = Math.hypot(L.x, L.z); if (!hit && !me.deckOn && Math.abs(wrap(ha - a)) < 0.17 && d < Rr + 9 && d > Rr - 24 && me.alt < 1.7) { hit = true; if (on.touch(26, h.world, { push: 20 }) === 'parry') { h.held = false; b.act.length = 0; b.cut = b.t + 1.4; } } });
    } },
    // 산 던지기: 산 한 덩이를 뜯어 던진다
    hurl: { len: () => (2.5 * quick() + 1.5) * (b.phase === 2 ? 2 : 1) + 1.1, go(hero) {
      const w = 2.5 * quick(); for (let i = 0; i < (b.phase === 2 ? 2 : 1); i++) { const t0 = i * (w + 1.5), h = i ? arms[near(hero).s > 0 ? 0 : 1] : near(hero); let m = null, lock = false;
        during(t0, t0 + w * 0.36, () => { h.held = true; h.to.set(h.s * 26, 3, -20); h.rotTo.set(-0.4, h.s * -0.4, 0); h.curlTo = 0.8; h.fast = 7; crouch(34, h.s); }); later(t0 + w * 0.36, () => { on.dig(h.world.clone()); on.quake(0.7); Object.assign(hill, { on: true, held: h, t: 0 }); hill.g.visible = true; m = hill.m = on.mark(hero.pos.x, hero.pos.z, 12, w * 0.64 + 1.15); });
        during(t0 + w * 0.36, t0 + w, (t) => { h.held = true; h.to.set(h.s * 21, 70, 7); h.rotTo.set(0.8, 0, 0); h.curlTo = 0.6; h.fast = 3.6; b.hipTo = STAND; b.leanTo = -0.24; b.nodTo = 0.6; chase(m, hero, 4); if (t > t0 + w - 0.35 && !lock) { lock = true; on.glint(h.world.clone()); } });
        during(t0 + w, t0 + w + 0.45, () => { h.held = true; h.to.set(h.s * 10, 46, -36); h.rotTo.set(-0.7, 0, 0); h.curlTo = 0; h.fast = 12; b.leanTo = 0.4; b.quickB = 9; }); later(t0 + w + 0.12, () => { on.sound('sweep'); Object.assign(hill, { held: null, t: 0, T: 1.03, up: 16 }); hill.a.copy(hill.g.position); hill.c.set(m.x, groundAt(m.x, m.z), m.z); }); later(t0 + w + 0.6, () => { h.held = false; }); }
    } },
    // 흙 토하기: 삼켰던 흙과 바위를 쏟아 낸다
    spew: { len: () => 4.9, go(hero) {
      let tick = 0, a = 0, d = 0; const s0 = Math.random() < 0.5 ? -1 : 1; on.sound('charge'); during(0, 1.5, () => { b.hipTo = STAND - 6; b.leanTo = -0.12; b.nodTo = -0.55; b.mouthTo = 0.5; d = dist(hero); }); later(1.2, () => on.glint(b.head(V()))); later(1.5, () => { on.sound('roar'); on.sound('beam'); });
      during(1.5, 4.0, (t) => { const k = (t - 1.5) / 2.5, L = local(hero.pos, P); d = damp(d, clamp(Math.hypot(L.x, L.z), 16, 76), 2, b.dt); a = Math.atan2(L.x, -L.z) * 0.25 + s0 * lerp(0.75, -0.75, k); b.mouthTo = 1; b.hipTo = STAND - 8; b.leanTo = 0.42; b.nodTo = 0.25; b.turnTo = -a; H.localToWorld(P.set(0, -1, -11)); const y = hero.alt > 5 ? hero.pos.y : 0; root.localToWorld(Q.set(Math.sin(a) * d, 0, -Math.cos(a) * d)); Q.y = Math.max(groundAt(Q.x, Q.z), y); on.spew(P, Q); tick -= b.dt; if (tick <= 0) { const me = b.me; D.copy(Q).sub(P); const u = clamp(N.copy(me.chest).sub(P).dot(D) / D.lengthSq()); if (W.copy(P).addScaledVector(D, u).distanceTo(me.chest) < 1.5 + 3.2 * u) { tick = 0.45; on.touch(12, P.copy(W), { parry: false, push: 7 }); } } }); later(4.0, () => { b.mouthTo = 0; });
    } },
    // 들이마시기: 배고픈 거인이 모든 것을 빨아들인 다음 덥석 문다
    gulp: { len: () => 4.9, go(hero) {
      const c = V(); let m = null; on.sound('charge'); later(0, () => { root.localToWorld(c.set(0, 0, -40)); c.y = 0; m = on.mark(c.x, c.z, 11, 3.7); }); during(0, 3.2, () => { b.hipTo = 23; b.leanTo = 0.7; b.nodTo = 0.15; b.mouthTo = 1; for (const h of arms) { h.held = true; h.to.set(h.s * 24, 2.4, -26); h.rotTo.set(0, h.s * -0.3, 0); h.curlTo = 0; h.fast = 5; } }); during(0.9, 3.5, (t) => { on.pull(c, 84, (6 + 8 * smooth(0.9, 2.4, t)) * b.dt); on.swirl(c, rnd(50, 14)); on.inhale(c, H.localToWorld(P.set(0, -1, -10))); }); later(3.35, () => on.glint(b.head(V())));
      during(3.3, 4.0, () => { b.leanTo = 1.28; b.hipTo = 18; b.nodTo = 0.1; b.quickB = 11; b.mouthTo = b.t < 3.65 ? 1 : 0; }); later(3.7, () => { on.free(m); on.impact(c, 11, 34, { big: true }); on.quake(1); });
    } },
    // 손뼉: 하늘에 뜬 상대를 두 손으로 친다
    clap: { len: () => 1.6 * quick() + 1.6, go(hero) {
      const w = 1.6 * quick(), c = hero.pos.clone(); let set = false; on.sound('charge'); for (const h of arms) { during(0, w, (t) => { const k = t / w; if (k < 0.74) { if (h.s > 0) c.lerp(Q.copy(hero.pos).addScaledVector(hero.vel, 0.12), 1 - Math.exp(-6 * b.dt)); } else if (!set) { set = true; on.glint(c.clone()); on.warn(c); } h.held = true; local(Q.set(c.x, c.y + 1, c.z), h.to); b.hipTo = clamp(c.y - 14, 22, STAND); b.leanTo = clamp((Math.hypot(h.to.x, h.to.z) - 26) * 0.03, 0.05, 0.9); h.to.x += h.s * 22; h.rotTo.set(0.9, 0, h.s * 1.35); h.curlTo = 0; h.fast = 6; }); during(w, w + 0.55, () => { h.held = true; local(Q.set(c.x, c.y + 1, c.z), h.to); h.to.x += h.s * 2.6; h.fast = 24; }); }
      later(w + 0.15, () => { on.clap(c); on.quake(0.5); if (b.me.chest.distanceTo(Q.set(c.x, c.y + 1.2, c.z)) < 8.5) on.touch(28, c, { push: 18 }); });
    } },
    // 산사태: 포효에 하늘에서 바위가 쏟아진다
    rain: { len: () => 4.2, go(hero) { during(0, 2.6, (t) => { b.hipTo = STAND; b.leanTo = -0.25; b.nodTo = -0.4; b.mouthTo = t > 0.5 ? 1 : 0; for (const h of arms) { h.held = true; h.to.set(h.s * 34, 52 + Math.sin(t * 13) * 1.5, -2); h.rotTo.set(0.4, 0, h.s * 0.7); h.curlTo = 0.2; h.fast = 4; } }); later(0.6, () => { on.sound('roar'); on.quake(1.2); on.wind(site, 2); }); later(2.6, () => { b.mouthTo = 0; }); const n = b.phase === 2 ? 20 : 13; for (let i = 0; i < n; i++) later(0.8 + i * 0.13, () => { const a = rnd(6.28), r = i % 3 ? rnd(13, 3) : 0; on.rock(hero.pos.x + hero.vel.x * 0.6 + Math.cos(a) * r, hero.pos.z + hero.vel.z * 0.6 + Math.sin(a) * r, 1.15); }); } },
    // 지진: 두 발로 번갈아 구른다. 박자에 맞춰 뛰어넘는다
    quake: { len: () => 1.3 * quick() + (b.phase === 2 ? 4 : 3) * 1.05 + 0.6, go() { const w = 1.3 * quick(), n = b.phase === 2 ? 4 : 3; on.sound('roar'); for (let i = 0; i < n; i++) tramp(legs[i % 2], w + i * 1.05); } },
    // 털어 내기: 몸에 올라탄 상대를 떨어뜨린다
    shrug: { len: () => 2.7, go() { on.sound('charge'); during(0, 1.35, (t) => { b.rollTo = 0.05 * Math.sin(t * 22); b.leanTo = 0.12; }); later(1.0, () => { on.glint(b.pos.clone()); on.warn(b.me.deckOn ? b.me.chest.clone() : b.head(V())); }); later(1.35, () => { on.sound('sweep'); on.shake(0.8); const me = b.me; if (me.deckOn && me.alt > 12) { const r = on.touch(16, V(site.x, me.pos.y - 2, site.z), { push: 24 }); if (r === 'hit') { b.ride = null; me.deck = -99; me.vel.y = 9; } } }); during(1.35, 2.2, (t) => { b.rollTo = 0.3 * Math.sin((t - 1.35) * 15); b.twistTo = 0.35 * Math.sin((t - 1.35) * 13); b.quickB = 12; }); later(2.2, () => { b.rollTo = b.twistTo = 0; }); } },
  };
  function choose(hero) {
    if (b.force) return b.force; const d = dist(hero), p2 = b.phase === 2; if (hero.deckOn && hero.alt > 12) { if (b.last !== 'shrug' && Math.random() < 0.6) return 'shrug'; }
    const air = hero.alt > 5, set = (air ? [['clap', d < 58 ? 3 : 0], ['hurl', 2], ['spew', 2], ['rain', 1]] : [['palm', d < 64 ? (p2 ? 1.2 : 3.4) : 0], ['pair', p2 && d < 64 ? 3 : 0], ['stomp', d < 36 ? 3 : 0], ['sweep', d < 60 ? 2.2 : 0], ['hurl', d > 30 ? 2.4 : 0.8], ['spew', 1.6], ['gulp', b.count > 2 ? 1.5 : 0], ['rain', 1.3], ['quake', b.count > 1 ? 1.5 : 0]]).filter((m) => m[0] !== b.last && m[1] > 0); let q = Math.random() * set.reduce((a, m) => a + m[1], 0); for (const [n, w] of set) if ((q -= w) <= 0) return n; return set[0][0];
  }
  const launch = puppetry(b, { on, go, clear, moves: MOVES });

  /** 두 마디를 굽혀 끝을 맞춘다. pole은 무릎이나 팔꿈치가 향할 쪽. 가운데 마디를 mid에 적는다. */
  const bend = (a, c, l1, l2, pole, mid) => { D.copy(c).sub(a); let d = D.length() || 1; if (d > l1 + l2 - 0.2) { c.copy(a).addScaledVector(D, (l1 + l2 - 0.2) / d); d = l1 + l2 - 0.2; } D.normalize(); const x = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); N.copy(pole).addScaledVector(D, -pole.dot(D)); if (N.lengthSq() < 1e-4) N.set(1, 0, 0); N.normalize(); mid.copy(a).addScaledVector(D, x).addScaledVector(N, h); }, along = (g, a, c) => { g.position.copy(a); g.quaternion.setFromUnitVectors(DOWN, D.copy(c).sub(a).normalize()); };
  function pose(dt, t) {
    T.position.set(0, b.hip, 0); const br = Math.sin(t * 1.1) * (b.state === 'sleep' || b.state === 'die' ? 0.012 : 0.02); T.rotation.set(-b.lean + br, b.twist, b.roll); H.rotation.set(-b.nod, b.turnH, 0); jaw.rotation.x = -b.mouth * 0.5; root.rotation.y = b.yaw; T.updateMatrix(); root.updateMatrixWorld(true);
    for (const f of legs) { f.hip.set(f.s * 9, b.hip + 1, 0); local(f.p, f.ankle); f.ankle.y += 5; bend(f.hip, f.ankle, THIGH, SHIN, P.set(f.s * 0.3, 0, -1), f.knee); along(f.a, f.hip, f.knee); along(f.c, f.knee, f.ankle); f.f.position.copy(f.ankle); f.f.rotation.set(0, f.yaw - b.yaw + f.s * -0.14, 0); root.localToWorld(f.hipW.copy(f.hip)); root.localToWorld(f.kneeW.copy(f.knee)); root.localToWorld(f.ankleW.copy(f.ankle)); }
    for (const h of arms) { h.sh.set(h.s * 20, 26, 0).applyMatrix4(T.matrix); E.set(h.rot.x, h.rot.y, h.rot.z); qa.setFromEuler(E); h.wr.set(0, 0, WRIST).applyQuaternion(qa).add(h.at); Q.copy(h.wr); bend(h.sh, h.wr, UPPER, FORE, P.set(h.s * 1.1, 0.25, 0.7), h.el); h.at.add(Q.copy(h.wr).sub(Q)); h.g.position.copy(h.at); h.g.quaternion.copy(qa); along(h.a, h.sh, h.el); along(h.c, h.el, h.wr); for (const [f, k] of h.fingers) { f.rotation.x = -h.curl * 1.2; k.rotation.x = -h.curl * 1.5; } h.th.rotation.x = -h.curl * 0.8; root.localToWorld(h.shW.copy(h.sh)); root.localToWorld(h.elW.copy(h.el)); root.localToWorld(h.world.copy(h.at)); }
    root.updateMatrixWorld(true); T.localToWorld(trunk.a.set(0, 3, 0)); T.localToWorld(trunk.c.set(0, 21, 0)); H.localToWorld(skull.a.set(0, 4, 0)); H.localToWorld(skull.c.set(0, 11, 0)); for (const q of spikes) q.g.localToWorld(q.w.set(0, 4, 0));
  }
  /** 올라설 수 있는 자리들: 땅에 붙은 손등, 두 어깨, 정수리. */
  const DECKS = [...arms.map((h) => ({ r: 8, hand: h, at: (o) => o.copy(h.world).setY(h.world.y + 2.7) })), ...[-1, 1].map((s) => ({ r: 7.5, at: (o) => T.localToWorld(o.set(s * 19, 35.2, 0)) })), { r: 8.5, at: (o) => H.localToWorld(o.set(0, 17.4, 2)) }], was = V();
  function carry(me, dt) {
    if (me.dead || b.state === 'sleep') { b.ride = null; me.deckOn = false; return; } let got = null;
    for (const d of DECKS) { if (d.hand && !d.hand.flat) continue; d.at(P); const e = Math.hypot(me.pos.x - P.x, me.pos.z - P.z), held = b.ride === d; if (e > d.r + (held ? 1 : 0)) continue; const low = me.pos.y - P.y; if (held ? low < -7 : low < -3) { if (!(d.hand && P.y - site.y < 9 && low > -9)) continue; me.deck = Math.min(P.y, me.pos.y + 20 * dt); return; } if (low < (held ? 1.2 : 0.4) && me.vel.y <= 1) { got = d; me.deck = P.y; if (held && me.ground) { me.pos.x += P.x - was.x; me.pos.z += P.z - was.z; me.pos.y = P.y; } was.copy(P); break; } me.deck = P.y; return; }
    if (got && b.ride !== got && me.ground && me.pos.y > 2) { if (!got.hand || got.hand.world.y - site.y < 9) on.ride(got.hand ? 0 : got.r > 8 ? 2 : 1); } if (!got || me.ground || b.ride) b.ride = got; me.deckOn = Boolean(got && me.ground);
  }

  function update(dt, hero, t, me = hero) {
    b.dt = dt; b.me = me; b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); b.quickB = 0; const st = b.state, was2 = (s) => b.t >= s && b.t - dt < s, face = (rate) => { const e = wrap(yawTo(hero.pos.x - site.x, hero.pos.z - site.z) - b.yaw); const w = (b.run ?? 0) > 8 || Math.abs(e) > 1.5 ? 1.5 : 0.55; b.yaw += clamp(e * (1 - Math.exp(-rate * dt)), -w * dt, w * dt); }; b.turnTo = 0; if (st !== 'idle') b.run = 0; site.y = damp(site.y, bed(site.x, site.z), 2.5, dt);
    if (st !== 'move') { b.twistTo = b.rollTo = 0; } if (st === 'sleep') { b.hipTo = 9; b.leanTo = 0.8; b.nodTo = 0.1; b.footZ = -21; b.wide = 9; for (const h of arms) hug(h); }
    else if (st === 'wake') {
      b.wake = smooth(1.2, 2.2, b.t); const up = b.t > 1.4; b.hipTo = up ? STAND : 11; b.leanTo = b.t < 1.4 ? 0.7 : b.t < 3.4 ? 0.35 : -0.2; b.nodTo = b.t < 1 ? 0 : b.t > 3.4 && b.t < 5 ? -0.5 : 0.25; b.footZ = up ? 0 : -21; b.wide = 11; b.mouthTo = b.t > 3.6 && b.t < 5 ? 1 : 0; for (const h of arms) if (b.t < 1.4) hug(h); else if (b.t < 3) { h.to.set(h.s * 24, 3, -22); h.rotTo.set(0, h.s * -0.3, 0); h.curlTo = 0; h.fast = 4; } else { h.to.set(h.s * 33, b.t < 5 ? 40 : 20, -6); h.rotTo.set(-0.4, 0, h.s * 0.6); h.curlTo = 0.5; h.fast = 2.6; }
      if (b.t < 4 && Math.random() < dt * 26) { T.localToWorld(P.set(rnd(22, -22), rnd(34, 0), rnd(10, -14))); on.crumble(P); } if (was2(0.3) || was2(1.4) || was2(2.4)) on.quake(1); if (was2(3.6)) { on.sound('roar'); on.quake(1.6); on.wind(site, 2.6); } if (b.t > 5.6) { b.mouthTo = 0; go('idle'); b.next = 0.8; }
    } else if (st === 'turn') { b.hipTo = STAND; b.leanTo = b.t < 0.8 ? 0.5 : -0.3; b.nodTo = b.t < 0.8 ? 0.4 : -0.5; b.mouthTo = b.t > 0.9 && b.t < 2.4 ? 1 : 0; b.footZ = 0; for (const h of arms) { h.flat = false; h.to.set(h.s * 32, b.t < 0.9 ? 14 : 58, -4); h.rotTo.set(0.6, 0, h.s * 0.7); h.curlTo = 1; h.fast = 4; } if (was2(1)) { on.sound('roar'); on.quake(1.6); on.wind(site, 2.8); } if (b.t > 2.9) { go('idle'); b.next = 0.4; } }
    else if (st === 'down') { const k = b.t < 6.4; b.hipTo = k ? 19 : STAND; b.leanTo = k ? 0.88 : 0.2; b.nodTo = -0.5; b.footZ = k ? 11 : 0; for (const h of arms) { h.flat = b.t > 0.5; h.to.set(h.s * 21, 2.3, -30); h.rotTo.set(0, h.s * -0.12, 0); h.curlTo = 0; h.fast = 6; } if (was2(0.55)) { on.quake(1.4); for (const h of arms) on.thump(P.copy(h.world)); on.sound('slam'); } b.poise = Math.max(0, POISE * (1 - b.t / 6.8)); if (b.t > 6.8) { b.poise = 0; for (const h of arms) h.flat = false; go('idle'); b.next = 0.9; if (b.phase === 1 && b.hp < HP * 0.5 && !b.puppet) rage(); } }
    else if (st === 'idle') {
      b.hipTo = STAND - 1; b.leanTo = 0.14; b.nodTo = 0.42; b.footZ = 0; b.wide = 11; face(1.4); for (const h of arms) { rest(h); h.to.y += Math.sin(t * 1.1 + h.s) * 0.8; } b.poise = Math.max(0, b.poise - 2 * dt); const d = dist(hero); b.run = damp(b.run ?? 0, d > 40 && !hero.dead ? (d > 62 ? clamp(d * 0.42, 22, 78) : 5) : 0, 1.6, dt); if (b.run > 0.5) { site.x -= Math.sin(b.yaw) * b.run * dt; site.z -= Math.cos(b.yaw) * b.run * dt; const r = Math.hypot(site.x, site.z); if (r > 42 && !ROAM.out) { site.x *= 42 / r; site.z *= 42 / r; } }
      const off = Math.abs(wrap(yawTo(hero.pos.x - site.x, hero.pos.z - site.z) - b.yaw)); if (!b.puppet && !hero.dead && b.t > b.next && (off < 0.55 || b.t > b.next + 3) && d < 86) launch(choose(hero), hero);
    } else if (st === 'move') {
      b.nodTo = 0.42; b.footZ = 0; if (b.t < 1 && b.move !== 'shrug') face(1.4); for (const h of arms) if (!h.held) rest(h); if (!b.act.some((a) => b.t >= a.from && b.t < a.to)) { b.hipTo = STAND - 2; b.leanTo = 0.12; b.twistTo = b.rollTo = 0; }
      for (const k of [...b.tasks]) if (b.state === 'move' && b.t >= k.at) { b.tasks.splice(b.tasks.indexOf(k), 1); k.f(); } if (b.state === 'move') for (const a of [...b.act]) if (b.t >= a.from && b.t < a.to) { a.run(b.t); if (b.state !== 'move') break; }
      if (b.state === 'move' && b.t > (b.cut || b.len)) { clear(); go('idle'); b.next = (b.phase === 2 ? 0.5 : 1.1) / (b.pace ?? 1); }
    } else if (st === 'die') { const k = b.t > 1.2; b.footZ = k ? -21 : 8; b.wide = 9; b.hipTo = k ? 9 : 20; b.leanTo = 0.8; b.nodTo = 0.1; b.mouthTo = 0; for (const h of arms) { h.flat = false; if (k) hug(h); else { h.to.set(h.s * 22, 3, -26); h.rotTo.set(0, 0, 0); h.curlTo = 0; h.fast = 4; } } b.wake = clamp(1 - b.t * 0.6); if (was2(0.6) || was2(2.4)) on.quake(1.2); if (b.t < 3 && Math.random() < dt * 16) { T.localToWorld(P.set(rnd(20, -20), rnd(34, 0), rnd(10, -14))); on.crumble(P); } if (b.t > 2 && b.t < 9) { T.localToWorld(P.set(rnd(20, -20), rnd(40, 20), rnd(12, -8))); on.bloom(P); } }

    // 몸은 무겁게 따라온다
    const q = b.quickB || (st === 'down' && b.t < 1.2 ? 5 : 2.4); b.hip = damp(b.hip, b.hipTo, q, dt); b.lean = damp(b.lean, b.leanTo, q, dt); b.twist = damp(b.twist, b.twistTo, Math.max(3, q), dt); b.roll = damp(b.roll, b.rollTo, b.move === 'shrug' ? 14 : 3, dt); b.nod = damp(b.nod, b.nodTo, 3, dt); b.mouth = damp(b.mouth, b.mouthTo, 8, dt); { const e = b.state === 'sleep' || b.state === 'die' ? 0 : clamp(wrap(yawTo(hero.pos.x - site.x, hero.pos.z - site.z) - b.yaw) - b.twist, -0.7, 0.7); b.turnH = damp(b.turnH, b.turnTo || e, 2.6, dt); }
    for (const h of arms) { const k = 1 - Math.exp(-h.fast * dt); h.at.lerp(h.to, k); h.rot.lerp(h.rotTo, k); h.curl = lerp(h.curl, h.curlTo, 1 - Math.exp(-8 * dt)); }
    // 발: 자리에서 멀어지면 한 발씩 옮겨 디딘다
    for (const f of legs) { const o = legs[f.s > 0 ? 0 : 1]; if (f.hold) continue; if (f.k >= 1) { home(f, P); const far = Math.hypot(P.x - f.p.x, P.z - f.p.z), lim = ['idle', 'move'].includes(st) ? 5.5 : 1.5; f.p.y = groundAt(f.p.x, f.p.z); if (o.k >= 1 && !o.hold && (far > lim || Math.abs(wrap(b.yaw - f.yaw)) > 0.5)) { f.from.copy(f.p); f.to.copy(P); f.k = 0; f.up = st === 'down' ? 1.5 : clamp(far * 0.7, 2.5, 8); { const v = st === 'idle' ? b.run ?? 0 : 0; f.len = st === 'down' ? 0.35 : lerp(0.85, 0.4, clamp((v - 8) / 24)); f.up += v * 0.2; if (v > 8) { f.to.x -= Math.sin(b.yaw) * v * f.len * 1.35; f.to.z -= Math.cos(b.yaw) * v * f.len * 1.35; } } f.m = null; if (['idle', 'move'].includes(st) && far > 4 && !b.act.length && (b.run ?? 0) < 8) { f.to.x += (P.x - f.p.x) * 0.25; f.to.z += (P.z - f.p.z) * 0.25; f.m = on.mark(f.to.x, f.to.z, 7, f.len); } } }
      if (f.k < 1) { f.k = Math.min(1, f.k + dt / f.len); const k = smooth(0, 1, f.k); f.p.lerpVectors(f.from, f.to, k); f.p.y = groundAt(f.p.x, f.p.z) + Math.sin(f.k * Math.PI) * f.up; f.yaw += wrap(b.yaw - f.yaw) * (1 - Math.exp(-6 * dt)); if (f.k >= 1) { if (f.m) { on.free(f.m); f.m = null; if (Math.hypot(b.me.pos.x - f.p.x, b.me.pos.z - f.p.z) < 7.2 && b.me.alt < 5) on.touch(14, f.p, { push: 14 }); } on.thump(f.p); on.quake(0.35); } } }
    pose(dt, t);

    // 말뚝: 남은 체력에 따라 차례로 뽑힌다
    const stage = b.alive ? stageOf(b.hp) : 4; if (stage !== b.stage) { const loud = !['sleep', 'wake'].includes(st) && stage > b.stage; for (const s of spikes) if (loud && s.stage >= b.stage && s.stage < stage) { on.pluck(s.w.clone(), stage); loose.g.position.copy(s.w); loose.g.visible = true; loose.t = 0; loose.v.copy(s.w).sub(site).setY(0).normalize().multiplyScalar(13).setY(24); } b.stage = stage; b.aimed = null; if (loud) on.stake(stage); for (const s of spikes) s.g.visible = s.stage >= stage; for (const s of slabs) { if (loud && s.visible && stage >= 2) on.crumble(s.getWorldPosition(P)); s.visible = stage < 2; } }
    if (loose.t < 3) { loose.t += dt; loose.v.y -= 26 * dt; loose.g.position.addScaledVector(loose.v, dt); loose.g.rotation.x += dt * 5; loose.g.rotation.z += dt * 3; if (loose.g.position.y < groundAt(loose.g.position.x, loose.g.position.z)) { on.thump(loose.g.position); loose.t = 9; loose.g.visible = false; } }
    // 겨누는 곳: 남은 말뚝 가운데 가까운 것. 깨어나는 동안은 얼굴
    let best = null, far = 1e9; for (const s of spikes) if (s.stage === Math.min(b.stage, 3)) { const d = s.w.distanceTo(me.pos) - (s === b.aimed ? 6 : 0); if (d < far) { far = d; best = s; } } b.aimed = best; if (['sleep', 'wake', 'turn', 'die'].includes(b.state) || !best) b.head(b.pos); else b.pos.copy(best.w); { b.head(P); b.gaze = lerp(b.pos.y, P.y, 0.42); }
    // 산 덩이
    if (hill.on) { hill.t += dt; if (hill.held) { hill.held.g.localToWorld(hill.g.position.set(0, -5.6, -4)); hill.g.quaternion.copy(hill.held.g.quaternion); } else { const k = Math.min(1, hill.t / hill.T); hill.g.position.lerpVectors(hill.a, hill.c, k); hill.g.position.y += hill.up * 4 * k * (1 - k); hill.g.rotation.x += dt * 3; on.tick(hill.g.position); if (k >= 1) { const p = hill.c.clone(); if (hill.m) on.free(hill.m); drop(); hill.m = null; on.impact(p, 12, 30, { big: true }); on.shatter(p); } } }
    if (b.alive) carry(me, dt); if (!me.deckOn && !me.dead) b.push(me.pos.y < 8 ? me.pos : me.chest, 0.8), me.pos.y >= 8 && (me.pos.x = me.chest.x, me.pos.z = me.chest.z);

    // 빛
    const pulse = 0.5 + 0.5 * Math.sin(t * (b.phase === 2 ? 6 : 2.6)); b.gold = damp(b.gold, b.phase === 2 && b.alive ? 1 : 0, 1.4, dt); uHot.value = b.gold * (0.72 + 0.28 * pulse); hot.copy(b.phase === 2 ? madC : calmC); eyeM.color.copy(idleC).lerp(hot, b.wake); throatM.color.set('#1c1210').lerp(hot, b.wake * b.mouth * (0.25 + 0.5 * b.gold)); halo.forEach((s) => { s.material.color.copy(hot); s.material.opacity = b.wake * 0.7; s.scale.setScalar(9 + pulse * 1.5 + b.gold * 4); });
    for (const s of spikes) { const live = s.stage === b.stage && b.wake > 0.5; s.seam.color.set('#2a1410').lerp(madC, live ? 0.6 + 0.4 * pulse : 0.15); s.halo.material.opacity = damp(s.halo.material.opacity, live ? 0.6 + 0.35 * pulse : 0, 6, dt); s.halo.scale.setScalar((b.down ? 15 : 11) + pulse * 2.5); } iron.emissive.setRGB(0.45 * b.flash, 0.24 * b.flash, 0.15 * b.flash);
  }
  b.reset(1, 1); return b;
}
