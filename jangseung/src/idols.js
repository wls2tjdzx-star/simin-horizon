// 구미호 석상: 검은 돌로 깎은 꼬리 아홉 달린 여우. 앞은 +z, 앉은 키는 6쯤. 덩이마다 따로 떨어져 나가도록 나눠 둔다.
import * as THREE from '../vendor/three.module.min.js';
import { shape } from './util.js';
import { loft, meld } from './bestiary.js';
import { iron } from './menace.js';

const both = (f) => [-1, 1].flatMap((s) => f(s)), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), GOLD = '#e0a83a', INK = '#1d2135', A = new THREE.Color(INK), B = new THREE.Color('#59668f'), C = new THREE.Color('#7fdcff'), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
/** 돌빛: 위를 보는 면은 서리가 앉아 밝다. */
const rock = (p, n, o) => o.copy(A).lerp(B, Math.max(0, n.y * 0.55 + 0.3) + 0.12 * Math.sin(p.y * 9 + p.x * 4));
const tail = (p, n, o) => { rock(p, n, o); const d = Math.hypot(p.x, p.y - 0.8); o.lerp(C, Math.min(1, Math.max(0, (d - 3.5) / 1.6))); };
/** 납작하고 끝이 뾰족한 털: 뿌리에서 (dx,dy,dz)로 뻗는다. */
const lock = (x, y, z, dx, dy, dz, w, c = rock) => [loft([[x, y, z, w * 0.7, w * 0.4], [x + dx * 0.4, y + dy * 0.4, z + dz * 0.4 + w * 0.3, w, w * 0.42], [x + dx * 0.75, y + dy * 0.75, z + dz * 0.75 + w * 0.2, w * 0.55, w * 0.25], [x + dx, y + dy, z + dz, 0.01]], 5, 2), c];
const frost = (p, n, o) => o.copy(B).lerp(C, 0.25 + 0.3 * Math.max(0, n.y));
const HOT = new THREE.Color(1.1, 1.9, 2.2);
let made = null; const mats = {};
/** side: 구슬을 밟은 발(-1, 1). open: 입을 벌렸는가 */
function carve() {
  const head = (open) => meld([
    [loft([[0, 4.35, -0.35, 0.3], [0, 4.75, 0.1, 0.52, 0.46], [0, 4.78, 0.55, 0.5, 0.42], [0, 4.6, 0.98, 0.3, 0.27], [0, 4.5, 1.5, 0.17, 0.17], [0, 4.46, 1.82, 0.07, 0.08]], 10, 3), rock],
    [loft([[0, 4.4, 0.35, 0.3, 0.14], [0, 4.3 - open * 0.18, 0.95, 0.2, 0.09], [0, 4.28 - open * 0.42, 1.5, 0.06, 0.05]], 8, 3), rock],
    ...both((s) => [
      [loft([[s * 0.28, 4.98, 0.15, 0.24, 0.13], [s * 0.42, 5.55, 0.0, 0.18, 0.09], [s * 0.5, 6.35, -0.3, 0.01, 0.01]], 7, 3), rock], [loft([[s * 0.29, 5.05, 0.27, 0.12, 0.05], [s * 0.41, 5.5, 0.12, 0.09, 0.04], [s * 0.47, 6.0, -0.08, 0.01, 0.01]], 6, 2), GOLD],
      [loft([[s * 0.1, 4.93, 0.98, 0.05], [s * 0.3, 5.0, 0.72, 0.09, 0.06], [s * 0.56, 5.24, 0.3, 0.01]], 6, 3), GOLD],
      [cone(0.045, 0.28, 5), '#f4ead2', [s * 0.13, 4.3, 1.5], [Math.PI, 0, 0]], [cone(0.035, 0.24, 5), '#f4ead2', [s * 0.17, 4.28, 1.24], [Math.PI, 0, 0]], [cone(0.035, 0.22, 5), '#f4ead2', [s * 0.09, 4.42 - open * 0.38, 1.42]],
      ...many(5, (i) => lock(s * 0.36, 4.95 - i * 0.2, 0.2 - i * 0.05, s * (0.85 - i * 0.03), 0.42 - i * 0.24, -0.75, 0.2, i % 2 ? frost : rock)),
    ]),
    [loft([[0, 5.12, 0.62, 0.05], [0, 5.42, 0.5, 0.09, 0.05], [0, 5.95, 0.2, 0.01]], 6, 3), GOLD], [new THREE.OctahedronGeometry(0.13).scale(0.8, 1.3, 0.6), '#c8242e', [0, 5.1, 0.68]],
  ]);
  const body = (side) => meld([
    [loft([[0, 0.75, -1.25, 0.55, 0.5], [0, 1.25, -0.85, 1.0, 0.95], [0, 2.3, -0.25, 0.82, 0.8], [0, 3.25, 0.2, 0.82, 0.78], [0, 4.0, 0.15, 0.56, 0.55], [0, 4.6, 0.15, 0.4, 0.4]], 11, 3), rock],
    ...both((s) => [
      s === side ? [loft([[s * 0.5, 3.1, 0.45, 0.42, 0.45], [s * 0.66, 2.35, 1.0, 0.3], [s * 0.64, 1.7, 1.4, 0.19], [s * 0.62, 1.28, 1.72, 0.27, 0.17]], 8, 3), rock] : [loft([[s * 0.5, 3.1, 0.45, 0.42, 0.45], [s * 0.56, 2.0, 0.62, 0.28, 0.3], [s * 0.55, 0.8, 0.72, 0.18], [s * 0.55, 0.16, 1.0, 0.28, 0.18]], 8, 3), rock],
      ...many(3, (i) => [cone(0.05, 0.34, 5), '#cfeaf8', s === side ? [s * 0.62 + (i - 1) * 0.16, 1.14, 1.98] : [s * 0.55 + (i - 1) * 0.16, 0.1, 1.28], s === side ? [2.5, 0, 0] : [1.75, 0, 0]]),
      [loft([[s * 0.6, 2.0, -0.9, 0.35, 0.4], [s * 0.88, 1.15, -0.4, 0.44, 0.78], [s * 0.92, 0.42, 0.1, 0.26, 0.34], [s * 0.88, 0.15, 0.62, 0.24, 0.16]], 9, 3), rock],
      [new THREE.TorusGeometry(0.24, 0.055, 6, 14), GOLD, s === side ? [s * 0.64, 1.75, 1.36] : [s * 0.55, 0.62, 0.76], [s === side ? 0.75 : 1.57, 0, 0]],
      // 뒷다리에 새긴 소용돌이 불꽃
      [new THREE.TorusGeometry(0.3, 0.05, 5, 14, 4.6), GOLD, [s * 1.27, 1.2, -0.4], [0, s * 1.4, 0]], [loft([[s * 1.2, 1.5, -0.55, 0.05], [s * 1.12, 1.9, -0.75, 0.07, 0.05], [s * 0.95, 2.4, -1.2, 0.01]], 5, 3), GOLD],
      // 어깨에서 뒤로 뻗친 칼날 털
      ...many(5, (i) => lock(s * (0.5 + (i % 2) * 0.12), 4.15 - i * 0.32, 0.0 - i * 0.05, s * (0.9 - i * 0.04), 0.3 - i * 0.14, -1.0, 0.26, i % 2 ? rock : frost)), ...many(3, (i) => lock(s * 0.22, 4.1 - i * 0.55, -0.35 - i * 0.12, s * 0.2, 0.25, -0.95, 0.24)),
    ]),
    // 가슴 털, 굵은 염주와 곱은옥
    ...many(3, (k) => many(5 - k, (i) => { const u = i - (4 - k) / 2; return lock(u * 0.27, 3.2 - k * 0.36, 0.86 - k * 0.12 - Math.abs(u) * 0.1, u * 0.12, -0.95, 0.12, 0.19, k % 2 ? rock : frost); })).flat(),
    ...many(15, (i) => { const a = (i / 15) * 6.283; return [new THREE.SphereGeometry(i % 5 ? 0.13 : 0.18, 8, 6), i % 5 ? '#7a1420' : GOLD, [Math.sin(a) * 0.85, 3.45 - Math.cos(a) * 0.42, 0.2 + Math.cos(a) * 0.8]]; }),
  ]);
  const fan = (list) => meld(list.map((i) => { const a = i * 0.33, r = 5.3 - Math.abs(i) * 0.2, c = Math.cos(a), s = Math.sin(a), q = Math.sign(i) || 0.4, z = -1.35 - (i % 2 ? 0.35 : 0); return [loft([[s * 0.3, 0.8 + c * 0.2, z + 0.3, 0.14], [s * r * 0.3 - c * q * 0.3, 0.8 + c * r * 0.3, z - 0.3, 0.3, 0.28], [s * r * 0.62 - c * q * 0.15, 0.8 + c * r * 0.62, z - 0.35, 0.52, 0.36], [s * r * 0.86 + c * q * 0.2, 0.8 + c * r * 0.86, z - 0.15, 0.34, 0.24], [s * r + c * q * 0.75, 0.8 + c * r, z + 0.1, 0.01]], 7, 2), tail]; }));
  const eyes = meld(both((s) => [[new THREE.SphereGeometry(0.15, 8, 6).scale(1.2, 0.3, 0.5), '#ffffff', [s * 0.32, 4.8, 0.88], [0, s * 0.7, s * 0.6]]])), orb = (side) => meld([[new THREE.SphereGeometry(0.56, 14, 9), (p, n, o) => o.setRGB(0.1, 0.32, 0.7).lerp(HOT, Math.max(0, n.y * 0.6 + n.z * 0.35 + 0.12 * Math.sin(p.x * 11 + p.y * 8 + p.z * 6)) ** 1.5), [side * 0.62, 0.62, 1.5]]]);
  const base = meld([[new THREE.BoxGeometry(3.7, 0.5, 4.3), rock, [0, -0.95, 0]], [new THREE.BoxGeometry(3.0, 0.55, 3.6), rock, [0, -0.5, 0]], [new THREE.BoxGeometry(3.4, 0.26, 4.0), rock, [0, -0.13, 0]], [new THREE.BoxGeometry(3.08, 0.09, 3.68), GOLD, [0, -0.3, 0]], [new THREE.BoxGeometry(3.08, 0.09, 3.68), GOLD, [0, -0.72, 0]]]);
  return { head: [head(0), head(1)], body: { [-1]: body(-1), 1: body(1) }, tails: [fan([-4, -3, -2]), fan([-1, 0, 1]), fan([2, 3, 4])], eyes, orb: { [-1]: orb(-1), 1: orb(1) }, base };
}
export function foxIdol(g, { side = 1, open = 0, k = 1, turn = 0, y = 1.2 } = {}) {
  made ??= carve(); mats.stone ??= iron('#7fc8ff', 0.4); mats.glow ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.15, 1.5) }); mats.pearl ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  const put = (geo, mat, line) => shape(geo.clone().scale(k, k, k).rotateY(turn), mat, g, { at: [0, y * k, 0], line, cast: mat === mats.stone });
  put(made.base, mats.stone, 0.05); if (y > 1.5) shape(meld([[new THREE.BoxGeometry(4.3 * k, (y - 1.1) * k, 4.6 * k), rock, [0, (y - 1.1) * k * 0.5, 0]]]), mats.stone, g, { line: 0.05 }); put(made.body[side], mats.stone, 0.045); put(made.head[open], mats.stone, 0.04); for (const t of made.tails) put(t, mats.stone, 0.045); put(made.eyes, mats.glow, 0); put(made.orb[side], mats.pearl, 0.03);
}
/** 구미호의 옥좌: 황금 꼬리 아홉이 등받이로 펼쳐지고, 팔걸이는 여우 발톱이다. */
export function foxThrone(g, cloth) {
  mats.stone ??= iron('#7fc8ff', 0.4); mats.gilt ??= iron('#ffb06a', 0.4); mats.glow ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.15, 1.5) }); mats.pearl ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  const box = (...s) => new THREE.BoxGeometry(...s);
  shape(meld(many(4, (i) => [[box(13 - i * 2.1, 0.5, 6.4 - i * 0.95), rock, [0, 0.28 + i * 0.5, 0]], [box(13.06 - i * 2.1, 0.09, 6.46 - i * 0.95), GOLD, [0, 0.46 + i * 0.5, 0]]]).flat()), mats.stone, g, { line: 0.05 });
  shape(meld([[box(4.2, 0.9, 2.5), rock, [0, 2.6, 0]], [loft([[0, 2.6, -1.1, 2.1, 0.3], [0, 4.4, -1.2, 2.3, 0.32], [0, 6.2, -1.35, 1.6, 0.28], [0, 7.4, -1.5, 0.1, 0.1]], 10, 4), rock], ...both((s) => [[loft([[s * 2.1, 2.4, -1, 0.4], [s * 2.35, 3.7, -0.5, 0.36], [s * 2.3, 3.95, 0.7, 0.34], [s * 2.25, 3.6, 1.5, 0.4, 0.3]], 8, 3), rock], ...many(3, (i) => [cone(0.12, 0.75, 5), GOLD, [s * 2.25 + (i - 1) * 0.24, 3.2, 1.78], [2.75, 0, 0]])])]), mats.stone, g, { line: 0.05 });
  shape(meld([...many(9, (i) => { const a = (i - 4) * 0.3, r = 5.2 - Math.abs(i - 4) * 0.28, q = Math.sign(i - 4) || 0.3, s = Math.sin(a), c = Math.cos(a); return [loft([[s * 0.6, 3.6, -1.7, 0.16], [s * r * 0.45 - c * q * 0.25, 3.6 + c * r * 0.45, -1.8, 0.36, 0.14], [s * r * 0.8, 3.6 + c * r * 0.8, -1.7, 0.42, 0.14], [s * r + c * q * 0.7, 3.6 + c * r, -1.5, 0.01]], 7, 4), GOLD]; }), ...both((s) => [[loft([[s * 0.35, 7.0, -1.3, 0.16], [s * 1.3, 7.35, -1.2, 0.2], [s * 1.75, 8.4, -1.3, 0.01]], 7, 4), '#fff0c0']])]), mats.gilt, g, { line: 0.045 });
  shape(loft([[0, 3.1, -0.75, 1.5, 0.12], [0, 4.5, -0.84, 1.65, 0.12], [0, 5.9, -1.0, 1.05, 0.1], [0, 6.5, -1.1, 0.2, 0.05]], 10, 3), cloth, g, {});
  shape(new THREE.OctahedronGeometry(0.42).scale(0.8, 1.3, 0.6), mats.glow, g, { at: [0, 6.95, -1.0], cast: false });
  // 여우불을 문 촛대
  for (const s of [-1, 1]) { shape(meld([[loft([[s * 5.2, 0.4, 1, 0.42], [s * 5.2, 1, 1, 0.16], [s * 5.2, 3.6, 1, 0.13], [s * 5.2, 4.1, 1, 0.4]], 8, 3), GOLD], ...many(5, (i) => { const a = (i / 5) * 6.283; return [loft([[s * 5.2 + Math.sin(a) * 0.25, 4.0, 1 + Math.cos(a) * 0.25, 0.1], [s * 5.2 + Math.sin(a) * 0.62, 4.5, 1 + Math.cos(a) * 0.62, 0.1], [s * 5.2 + Math.sin(a) * 0.45, 5.2, 1 + Math.cos(a) * 0.45, 0.01]], 5, 3), GOLD]; })]), mats.gilt, g, { line: 0.035 }); shape(loft([[0, -0.5, 0, 0.1], [0, 0, 0, 0.36], [0.08, 0.6, 0, 0.22], [-0.06, 1.3, 0, 0.01]], 8, 3), mats.glow, g, { at: [s * 5.2, 4.7, 1], cast: false }); }
}
