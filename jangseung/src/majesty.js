// 위용: 큰 보스마다 멀리서도 한눈에 알아볼 모습을 하나씩 더 얹는다. 도깨비왕은 검은 쇠방망이와 큰 뿔, 장길손은 투구와 등에 진 거인의 칼,
// 뇌조는 천둥북 고리, 불가사리는 등에 박힌 칼들, 지네와 이무기는 등줄기의 칼날, 장승 둘은 월도와 부챗살, 저승사자는 칼바퀴. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp } from './util.js';
import { cyl, fuse } from './folk.js';
import { loft } from './bestiary.js';
import { arm, blade, glare, iron, menace, place } from './menace.js';
import { cloth, dagger, horn, pauldron } from './regalia.js';

const both = (f) => [-1, 1].flatMap((s) => f(s)), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), lit = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const INK = '#14121a', COAL = '#201c26', GOLD = '#e0a83a', keep = (m) => { m.userData.keep = true; return m; };
/** 도깨비불: 끝이 말려 올라가는 불덩이 */
const wisp = () => fuse([[loft([[0, -0.75, 0, 0.12], [0, -0.35, 0, 0.6], [0.05, 0.2, 0, 0.62], [0.22, 0.85, 0, 0.36], [0.05, 1.5, 0, 0.16], [-0.25, 2.1, 0, 0.01]], 8, 3), '#ffffff']]);
/** 북 가죽: 검은 바탕에 빛나는 삼태극 */
const tomoe = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#120c10'; x.fillRect(0, 0, 128, 128); x.translate(64, 64); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 54, 0, 7); x.stroke(); for (let i = 0; i < 3; i++) { x.rotate(2.0944); x.beginPath(); x.arc(0, -22, 15, 0, 7); x.fill(); x.beginPath(); x.moveTo(-15, -22); x.bezierCurveTo(-15, 2, 8, 22, 36, 14); x.bezierCurveTo(16, 10, 6, -4, 10, -14); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4();
/** 긴 몸의 등줄기를 따라 서는 칼날 한 벌. where(i)가 자리, 위쪽, 굵기를 준다. */
const ridge = (scene, n, parts, mat) => { const m = new THREE.InstancedMesh(fuse(parts), mat, n); m.frustumCulled = false; m.castShadow = true; m.visible = false; scene.add(m); return m; };

const GLORY = {
  dok(b) {
    const { chest, H, bat: club, body } = b.rig, black = iron('#ff5a2a', 0.55), hot = lit('#ffb03a', 1.5), C = new THREE.Color(), A = new THREE.Color('#ff8a2a').multiplyScalar(1.5), B = new THREE.Color('#5fdcff').multiplyScalar(1.6);
    // 어깨: 겹겹이 선 칼날과 검은 갈기, 등에는 찢긴 망토
    arm([...both((s) => many(5, (i) => place(blade(4.4 - Math.abs(i - 1) * 0.6, 0.62, 0.3, INK, GOLD), [s * (2.7 + i * 0.22), 3.2 - i * 0.3, -1 + i * 0.5], [(i - 1.6) * 0.34, 0, -s * (0.62 + i * 0.2)])).flat()), ...many(17, (i) => { const a = (i / 16 - 0.5) * 3.7; return place(blade(2.5 + (i % 3) * 0.5, 0.42, 0.5, INK, i % 2 ? '#6a1420' : '#3a1018'), [Math.sin(a) * 2.2, 3.1, 0.35 + Math.cos(a) * 1.05], [0.75 * Math.cos(a), 0, -Math.sin(a) * 0.95]); }).flat()], black, chest, 0.045);
    const cape = cloth(chest, 6.4, 11.5, 10.6, [0, 3.3, 1.7], '#3a0c16', '#d8a03a', 0.5);
    // 관: 크게 휘어 오른 뿔 한 쌍과 이마의 칼날 셋
    const crown = [...both((s) => [[horn([[s * 1, 2.3, -0.5], [s * 2.9, 2.7, -0.6], [s * 4.1, 4.4, -0.7], [s * 3.6, 6.7, -1.5], [s * 2.5, 8, -2.3]], 0.62, 18), INK], ...[0, 1, 2].map((i) => [new THREE.TorusGeometry(0.6 - i * 0.05, 0.11, 6, 14).rotateY(Math.PI / 2), GOLD, [s * (1.75 + i * 0.62), 2.5 + i * i * 0.13, -0.57], [0, 0, s * (0.2 + i * 0.22)]]), [horn([[s * 1.1, 2, 0], [s * 2.6, 1.7, 0.7], [s * 3.8, 2.3, 1.7], [s * 4.3, 3.6, 2.4]], 0.36, 12), '#5a1a1e']]), ...[-1, 0, 1].flatMap((i) => place(blade(i ? 1.7 : 2.7, 0.36, 0.2, GOLD, '#fff0b0'), [i * 0.62, 2.6 - Math.abs(i) * 0.12, -1.75 + Math.abs(i) * 0.25], [0.1, 0, -i * 0.3]))]; arm(crown, black, H, 0.05);
    // 방망이: 팔모 난 검은 쇠기둥에 금 가시 여섯 줄, 모서리 사이로 불이 샌다
    for (const c of club.children) if (c.isMesh) c.layers.disableAll(); const R = (z) => 0.5 + (-z - 1.2) * 0.118, bat = [[loft([[0, 0, 2.3, 0.34], [0, 0, 1.9, 0.4], [0, 0, 1.7, 0.22], [0, 0, -1.1, 0.24], [0, 0, -1.3, 0.62], [0, 0, -1.6, R(-1.6)], [0, 0, -8.6, R(-8.6)], [0, 0, -9, R(-8.6) * 0.8]], 8, 1), INK], [new THREE.ConeGeometry(0.62, 1.9, 8).rotateX(-Math.PI / 2), GOLD, [0, 0, -9.7]]]; for (const z of [-1.5, -3.8, -6.2, -8.5]) bat.push([new THREE.TorusGeometry(R(z) * 1.03, 0.15, 6, 16), GOLD, [0, 0, z]]); for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const a = (i + (r % 2) * 0.5) * 1.0472, z = -2.3 - r * 1.15 - (r > 1 ? 0.25 : 0), q = R(z) * 0.92; bat.push([new THREE.ConeGeometry(0.24, 0.95 + r * 0.05, 5).translate(0, 0.42, 0), r % 2 ? '#fff0b0' : GOLD, [Math.cos(a) * q, Math.sin(a) * q, z], [0, 0, a - Math.PI / 2]]); } arm(bat, black, club, 0.05);
    const seam = keep(new THREE.Mesh(fuse(many(8, (i) => { const a = i * 0.7854 + 0.39; return [new THREE.BoxGeometry(0.1, 0.1, 6.4), '#ffffff', [Math.cos(a) * 1.0, Math.sin(a) * 1.0, -5.1], [Math.sin(a) * 0.062, -Math.cos(a) * 0.062, a]]; })), hot)); club.add(seam);
    // 둘레를 떠도는 도깨비불 여섯
    const G = keep(new THREE.Group()), wg = wisp(), out = new THREE.MeshBasicMaterial({ color: '#2f8fff', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), core = lit('#c8f6ff', 1.2), W = many(6, () => { const g = new THREE.Group(), a = new THREE.Mesh(wg, core), c = new THREE.Mesh(wg, out); a.scale.setScalar(0.5); g.add(a, c); G.add(g); return g; }); body.add(G);
    return (t, k) => { cape(t, k); hot.color.copy(A).lerp(B, k).multiplyScalar(0.85 + 0.25 * Math.sin(t * 9)); black.color.setRGB(1, 1, 1 + 0.3 * k); W.forEach((g, i) => { const a = i * 1.047 + t * (0.5 + 0.9 * k), r = 6 + 0.8 * Math.sin(t * 0.9 + i * 2); g.position.set(Math.sin(a) * r, 5 + 2.6 * Math.sin(t * 1.1 + i * 1.9), Math.cos(a) * r); g.scale.set(1, 0.95 + 0.25 * Math.sin(t * 12 + i * 3), 1).multiplyScalar(0.95 + 0.4 * k); g.rotation.y = a; }); };
  },
  san(b) {
    const { T, H } = b, black = iron('#ff7a2a', 0.3); let rock = null; T.traverse((o) => { if (o.material?.customProgramCacheKey?.() === 'giant') rock = o.material; }); if (rock) menace(rock, '#ff8a3a', { deep: 0.6, rim: 0.22 });
    // 투구: 이마를 덮는 챙, 크게 벌어진 뿔, 목을 가리는 드림, 뺨가리개
    arm([[loft([[0, 13.4, 0.2, 10.7, 10.6], [0, 15.6, 0.4, 10.4, 10.2], [0, 19, 1, 7.8, 7.8], [0, 21.6, 1.6, 4, 4], [0, 23, 1.8, 0.6]], 18, 3), INK], [loft([[-11, 13.8, -2, 0.7], [-7.4, 13.2, -8.4, 1.1, 1.2], [0, 12.6, -12.6, 1.4, 1.6], [7.4, 13.2, -8.4, 1.1, 1.2], [11, 13.8, -2, 0.7]], 8, 4), GOLD], ...many(9, (i) => { const a = (i / 8 - 0.5) * 2.4; return [loft([[Math.sin(a) * 9.6, 14.4, -Math.cos(a) * 9.4, 0.5], [Math.sin(a) * 6.4, 19.4, 1 - Math.cos(a) * 6.4, 0.5], [0, 22.8, 1.6, 0.3]], 5, 3), i % 2 ? '#8a5a1c' : GOLD]; }),
      ...both((s) => [[horn([[s * 7, 14.6, -6], [s * 15, 16, -8], [s * 22.5, 23, -9], [s * 23, 34, -12], [s * 17, 42, -15]], 2.7, 20), INK], [horn([[s * 22.2, 27, -10], [s * 22.2, 34.4, -12.4], [s * 17, 42.6, -15.2]], 1.3, 10), '#ff8a3a'], ...[0, 1, 2].map((i) => [new THREE.TorusGeometry(2.7 - i * 0.12, 0.42, 6, 16).rotateY(Math.PI / 2), GOLD, [s * (9.6 + i * 2.6), 14.9 + i * 0.75, -6.7 - i * 0.6], [0, 0, s * (0.2 + i * 0.2)]]), ...many(4, (r) => [loft([[s * 6.6, 12.4 - r * 3, -8.6 + r * 0.7, 0.4, 0.9], [s * (10.6 + r * 0.9), 12.2 - r * 3.1, -2, 0.7, 1.9], [s * (10.2 + r * 1), 12 - r * 3.1, 6, 0.7, 1.9], [s * (4 + r * 0.6), 11.6 - r * 3.1, 12 + r, 0.7, 1.9], [0, 11.6 - r * 3.1, 12.6 + r, 0.7, 1.9]], 6, 3), r % 2 ? '#5a1a1a' : INK])]),
      ...place(blade(17, 2.3, 0.12, GOLD, '#fff0b0'), [0, 13.5, -12.4], [0.12, 0, 0]), ...both((s) => place(blade(10, 1.5, 0.12, GOLD, '#fff0b0'), [s * 3.2, 13.8, -11.6], [0.1, 0, -s * 0.42]))], black, H, 0.24);
    const eyes = glare(H, [4.1, 8.3, -11.2], '#ff8a2a', 2.3, 1.7);
    // 갑옷: 가슴판 둘, 배를 덮는 미늘, 겹어깨
    arm([...both((s) => [[loft([[s * 1.3, 25, -13, 3.6, 4.6], [s * 6.6, 24.2, -13.8, 6, 4.9], [s * 12.8, 26, -10.8, 5.7, 4.6], [s * 18.4, 29, -5.2, 2]], 14, 3), COAL], [loft([[s * 1, 20.4, -16.4, 0.6], [s * 7, 18.6, -17.2, 0.9], [s * 13.6, 21, -13.6, 0.9], [s * 18.8, 27, -7, 0.5]], 6, 3), GOLD], ...pauldron(s, 22.5, 31.5, 0, 9.6, [INK, '#5a1a1a', INK], GOLD), ...many(3, (i) => place(blade(19 - i * 3.4, 2.6, 0.22, INK, '#d88a3a'), [s * (22 + i * 3), 34 - i * 2.6, 1 + i * 1.6], [0.12, 0, -s * (0.42 + i * 0.3)])).flat()]),
      ...many(4, (r) => many(9, (i) => { const a = (i / 8 - 0.5) * 2.1, y = 15.4 - r * 3.7, rx = 15.6 + r * 0.25, rz = 16.8 - r * 0.35; return [loft([[0, 2.4, 0, 1.7, 0.4], [0, 0, -0.5, 1.9, 0.6], [0, -2.2, -0.2, 0.25, 0.25]], 6, 2), (i + r) % 2 ? INK : '#4a1618', [Math.sin(a) * rx, y, -Math.cos(a) * rz + 1], [0, -a, 0]]; })).flat()], black, T, 0.22);
    // 등에 진 거인의 칼 다섯, 끌리는 망토
    const swords = arm(many(5, (n) => { const i = n - 2, h = 62 - Math.abs(i) * 7; return [...place(blade(h, 5.2, 0.03, '#23222c', '#a8b0c4', 0.2), [i * 7.5, 20, 17 + Math.abs(i)], [0.16, 0, -i * 0.27]), ...place([[loft([[-5.4, 0, 0, 0.6], [-2.6, 1, 0, 1.3], [2.6, 1, 0, 1.3], [5.4, 0, 0, 0.6]], 7, 2), GOLD]], [i * 7.5 + Math.sin(i * 0.27) * 7, 27, 18 + Math.abs(i)], [0.16, 0, -i * 0.27])]; }).flat(), iron('#ff7a2a', 0.55), T, 0.24); void swords;
    const cape = cloth(T, 30, 52, 46, [0, 31, 15.5], '#3a0f10', '#8a3a1c', 0.55);
    return (t, k, wake) => { cape(t, k); eyes(t, wake * (0.5 + 0.7 * k)); };
  },
  sa(b, scene) {
    const { H } = b.rig, black = iron('#ffb03a', 0.6), hot = lit('#ffd24a', 1.3), N = 27;
    // 머리: 뒤로 뻗친 뿔 두 쌍, 부챗살 갈기, 낫 같은 바깥 턱
    arm([...both((s) => [[horn([[s * 1.2, 1.2, -0.4], [s * 2.8, 2.6, 0], [s * 3.9, 4.6, 1.4], [s * 3.5, 6.6, 3.6]], 0.5, 16), INK], [horn([[s * 2, 0.5, 0], [s * 4.2, 1, 0.6], [s * 5.8, 2.4, 2], [s * 6.2, 4.4, 4]], 0.42, 14), INK], [horn([[s * 1.9, -0.4, -1.4], [s * 4.4, -0.5, -3], [s * 4.5, -0.6, -6], [s * 1.6, -0.7, -8.4]], 0.62, 18), INK], ...many(4, (i) => [new THREE.ConeGeometry(0.24, 1.3, 5).rotateZ(s * Math.PI / 2), GOLD, [s * (3.7 - i * 0.28), -0.58, -3.6 - i * 1.1], [0, 0, 0]])]), ...many(13, (i) => { const a = (i / 12 - 0.5) * 3.6; return place(blade(4 - Math.abs(i - 6) * 0.16, 0.6, 0.4, i % 2 ? INK : '#5a140e', GOLD), [Math.sin(a) * 2.2, 0.4 + Math.cos(a) * 1.3, 1.9], [0.95, 0, -Math.sin(a) * 1.25]); }).flat(), ...place(blade(3.2, 0.5, 0.35, GOLD, '#fff0b0'), [0, 1.5, -1.6], [0.35, 0, 0])], black, H, 0.06);
    const eyes = glare(H, [1.35, 0.85, -2.1], '#e8ff5a', 0.62, 1.7), spine = ridge(scene, N, [...blade(2.7, 0.7, 0.9, INK, GOLD), ...both((s) => place(blade(2.1, 0.5, 0.8, '#5a140e', GOLD), [s * 1.3, -0.35, 0.1], [0.1, 0, -s * 0.75]))], black); void hot;
    return Object.assign((t, k, wake) => { eyes(t, wake * (0.5 + 0.6 * k)); spine.visible = Boolean(b.P?.length); for (let i = 0; i < N; i++) { const p = b.P[i + 1], a = b.P[i], q = Math.max(0.35, 1 - 0.62 * clamp((i - 14) / 13)) * (1.05 + 0.22 * k); Z.copy(p).sub(a); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize(); X.crossVectors(UP, Z); if (X.lengthSq() < 0.01) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); M4.makeBasis(X, Y, Z).scale(S.setScalar(q)).setPosition(P.copy(p).addScaledVector(Y, 1.35 * q)); spine.setMatrixAt(i, M4); } spine.instanceMatrix.needsUpdate = true; }, { show: (v) => { if (!v) spine.visible = false; } });
  },
  noe(b) {
    const { T, H } = b.rig, black = iron('#ffe45a', 0.6), face = new THREE.MeshBasicMaterial({ map: tomoe() }), C = new THREE.Color(), ring = keep(new THREE.Group()), n = 8, r = 5.7; ring.position.set(0, 1.6, 1.4); T.add(ring);
    // 천둥북 여덟을 꿴 고리
    arm([[new THREE.TorusGeometry(r, 0.2, 7, 48), GOLD], [new THREE.TorusGeometry(r - 0.55, 0.09, 6, 48), '#6a7ac8'], ...many(n, (i) => { const a = (i / n) * 6.283, x = Math.sin(a) * r, y = Math.cos(a) * r; return [[new THREE.CylinderGeometry(1.12, 1.12, 1.1, 14).rotateX(Math.PI / 2), INK, [x, y, 0]], ...[-0.5, 0.5].map((z) => [new THREE.TorusGeometry(1.12, 0.17, 6, 16), GOLD, [x, y, z]]), ...place(blade(2.2, 0.42, 0.05, INK, GOLD), [Math.sin(a) * (r + 1.1), Math.cos(a) * (r + 1.1), 0], [0, 0, -a])]; }).flat()], black, ring, 0.05);
    const skins = many(n, (i) => { const a = (i / n) * 6.283, m = keep(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.2, 20).rotateX(Math.PI / 2), face.clone())); m.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); ring.add(m); return m; });
    arm([...both((s) => [[horn([[s * 0.4, 0.6, 0], [s * 1.3, 1.3, 0.5], [s * 1.7, 2.3, 1.7], [s * 1.2, 3.4, 3.1]], 0.24, 14), INK], [horn([[s * 0.5, 0.3, 0.2], [s * 1.6, 0.6, 1], [s * 2.2, 1.2, 2.4]], 0.16, 10), GOLD]]), ...place(blade(2.4, 0.3, 0.5, GOLD, '#fff6c0'), [0, 0.65, -0.5], [0.4, 0, 0])], black, H, 0.035);
    arm([...many(5, (i) => { const j = i - 2; return place(blade(2 - Math.abs(j) * 0.25, 0.42, -0.25, INK, GOLD), [j * 0.6, -0.6 - (2 - Math.abs(j)) * 0.22, -2.1 + Math.abs(j) * 0.3], [Math.PI - 0.7, 0, j * 0.3]); }).flat()], black, T, 0.045);
    return (t, k) => { ring.rotation.z = t * (0.22 + 0.7 * k); ring.scale.setScalar(1 + 0.12 * k); skins.forEach((m, i) => { const q = Math.max(0, Math.sin(t * (3 + 3 * k) - i * 0.785)) ** 6; m.material.color.copy(C.set('#c89030').lerp(X2.set(k > 0.5 ? '#c8b8ff' : '#fff0a0'), 0.3 + 0.7 * q)).multiplyScalar(0.75 + 1.5 * q); m.rotation.z = -ring.rotation.z; m.scale.z = 1 + 0.2 * q; }); };
  },
  bul(b) {
    // 삼키다 만 칼들이 등에 꽂혀 있다
    const seed = (i, k) => { const v = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return v - Math.floor(v); }, black = iron('#ff9a3a', 0.45); arm(many(15, (i) => { const row = Math.floor(i / 3), s = (i % 3) - 1; return place(dagger(i % 4 === 1 ? '#6a4a3a' : '#c4ccda', i % 2 ? GOLD : '#8a94a8', i % 3 ? '#6a1a1e' : INK), [s * 1.9 + seed(i, 1) - 0.5, 5.4 - Math.abs(s) * 0.7 + seed(i, 2) * 1.1, 1.4 - row * 2.1], [(seed(i, 3) - 0.35) * 0.9, seed(i, 4) * 3, -s * (0.4 + seed(i, 5) * 0.35)], 0.95 + seed(i, 6) * 0.5); }).flat(), black, b.T, 0.06);
    return () => {};
  },
  yong(b, scene) {
    const N = 22, mat = iron('#6fe6ff', 0.6), fin = ridge(scene, N, [...blade(2.5, 0.62, 0.95, '#0c2a34', '#ffd86a'), ...both((s) => place(blade(1.7, 0.42, 0.9, '#0c2a34', '#5fe0e8'), [s * 0.75, -0.2, 0], [0.1, 0, -s * 0.7]))], mat), rack = arm([...both((s) => [[horn([[s * 0.7, 1.4, 0], [s * 1.7, 2.6, 0.7], [s * 2.7, 3.7, 2.2], [s * 2.6, 5, 4.2]], 0.36, 16), '#ffd070'], [horn([[s * 1.8, 2.7, 0.8], [s * 3, 3, 0.4], [s * 3.8, 4, 0.1]], 0.2, 8), '#ffd070'], [horn([[s * 1.2, 0.8, 0.4], [s * 2.6, 1, 1.6], [s * 3.4, 1.7, 3.6]], 0.3, 12), '#0c2a34']])], mat, b.root, 0.045);
    return Object.assign((t, k) => { const Q = b.body; fin.visible = true; rack.scale.setScalar(1 - 0.25 * k); for (let i = 0; i < N; i++) { const n = 5 + Math.floor(i * 3.2), q = Q.R[n] * 0.62; Y.copy(Q.up[n]); X.copy(Q.side[n]); Z.crossVectors(X, Y); if (Z.dot(P.copy(Q.P[n + 1]).sub(Q.P[n])) < 0) { X.negate(); Z.negate(); } M4.makeBasis(X, Y, Z).scale(S.setScalar(Math.max(0.05, q))).setPosition(P.copy(Q.P[n]).addScaledVector(Y, Q.R[n] * 0.86)); fin.setMatrixAt(i, M4); } fin.instanceMatrix.needsUpdate = true; }, { show: (v) => { if (!v) fin.visible = false; } });
  },
  cheon(b) {
    // 등 뒤로 편 월도 여덟
    const G = keep(new THREE.Group()); G.position.set(0, 9, 4.4); b.body.add(G); const hal = many(8, (i) => { const g = new THREE.Group(), a = (i - 3.5) * 0.31; arm([[cyl(0.24, 0.26, 17, 7), '#5a1a16', [0, 8.5, 0]], [cyl(0.42, 0.42, 1.1, 8), GOLD, [0, 16.8, 0]], ...place(blade(8, 1.35, 0.32, '#3a3d46', '#dfe4ee', 0.2), [0, 17, 0], [0, i < 4 ? -Math.PI / 2 : Math.PI / 2, 0]), [new THREE.ConeGeometry(0.5, 2.4, 7).rotateX(Math.PI), '#c8322a', [0, 15, 0.1]]], iron('#ffb84a', 0.35), g, 0.08); g.userData.a = -a; G.add(g); return g; });
    return (t, k, wake) => { hal.forEach((g, i) => { g.rotation.z = g.userData.a * (0.25 + 0.75 * wake) * (1 + 0.14 * k) + Math.sin(t * 1.1 + i) * 0.015; g.position.y = Math.sin(t * 1.4 + i * 0.8) * 0.25; }); };
  },
  ji(b) {
    // 옻칠한 부챗살 아홉이 공작 꼬리처럼 펼쳐진다
    const G = keep(new THREE.Group()); G.position.set(0, 11, 4.2); b.body.add(G); const ribs = many(9, (i) => { const g = new THREE.Group(), j = i - 4, h = 17.5 - Math.abs(j) * 0.7; arm([[loft([[0, 2, 0, 0.35, 0.12], [0, h * 0.45, 0, 1.15, 0.16], [0, h * 0.78, 0, 1.75, 0.16], [0, h * 0.93, 0, 1.2, 0.14], [0, h * 1.06, 0, 0.03]], 8, 3), i % 2 ? '#a81f38' : '#1e1420'], [loft([[0, 1, -0.1, 0.14], [0, h * 0.7, -0.24, 0.18], [0, h, -0.2, 0.03]], 5, 2), GOLD], [new THREE.SphereGeometry(0.95, 10, 7).scale(1, 1.3, 0.3), GOLD, [0, h * 0.77, -0.16]], [new THREE.SphereGeometry(0.6, 10, 7).scale(1, 1.3, 0.4), '#2fae90', [0, h * 0.77, -0.3]], [new THREE.SphereGeometry(0.26, 8, 6), '#14080c', [0, h * 0.77, -0.52]]], iron('#8dffc0', 0.35), g, 0.07); g.userData.a = -j * 0.29; G.add(g); return g; });
    return (t, k, wake) => { ribs.forEach((g, i) => { g.rotation.z = g.userData.a * (0.2 + 0.8 * wake) * (1 + 0.12 * k) + Math.sin(t * 1.5 + i * 0.6) * 0.02; }); };
  },
  yeo(b) {
    // 등 뒤에서 도는 검은 칼바퀴
    const G = keep(new THREE.Group()), mat = iron('#ff4a3a', 0.8); G.position.set(0, 0.68, 0.17); b.body.add(G); const m = arm([...many(12, (i) => { const a = i * 0.5236; return place(blade(i % 2 ? 1.5 : 2.2, 0.17, 0, INK, i % 2 ? '#c8322a' : '#c8ccd8', 0.22), [Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0], [0, 0, -a]); }).flat(), [new THREE.TorusGeometry(1.42, 0.07, 6, 40), GOLD], [new THREE.TorusGeometry(1.24, 0.04, 6, 40), '#c8322a']], mat, G, 0.016);
    return (t, k, wake) => { G.visible = wake > 0.05; G.scale.setScalar(Math.max(0.01, wake) * 0.17 * (1 + 0.25 * k)); m.rotation.z = -t * (0.35 + 1.3 * k); };
  },
};
const X2 = new THREE.Color();

/** 보스에게 위용을 입힌다. 보스가 움직일 때마다 함께 맞춘다. */
export function exalt(b, scene) {
  const tick = GLORY[b.id]?.(b, scene); if (!tick) return; const own = b.update, show = b.show; let k = 0;
  b.show = (v) => { show(v); if (!v) tick.show?.(false); };
  b.update = (dt, hero, t, me) => { own(dt, hero, t, me); if (!b.root.visible) { tick.show?.(false); return; } k = damp(k, b.phase === 2 ? 1 : 0, 2.4, dt); tick(t, k, clamp(b.wake) * (b.alive ? 1 : 0)); };
}
