// 사람의 생김새: CC0 모델에서 따온 얼굴과 손에, 눈과 머리카락과 한복을 지어 입힌다. 앞은 -z. 얼굴의 눈높이는 0.131, 손목이 원점이다.
import * as THREE from '../vendor/three.module.min.js';
import DATA from '../models/faces.js';
import { loft, pair, many } from './bestiary.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, sin = Math.sin, cos = Math.cos, bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), cache = new Map(), C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1);
export const FACES = Object.keys(DATA);
const raw = (d) => { if (cache.has(d)) return cache.get(d); const q = new Uint16Array(bytes(d.pos).buffer), p = new Float32Array(q.length), k = bytes(d.col), c = new Float32Array(k.length), g = new THREE.BufferGeometry(); for (let i = 0; i < q.length; i++) p[i] = d.lo[i % 3] + (q[i] / 65535) * (d.hi[i % 3] - d.lo[i % 3]); for (let i = 0; i < k.length; i += 3) { C.setRGB(k[i] / 255, k[i + 1] / 255, k[i + 2] / 255, THREE.SRGBColorSpace); c[i] = C.r; c[i + 1] = C.g; c[i + 2] = C.b; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex([...new Uint16Array(bytes(d.ix).buffer)]); g.computeVertexNormals(); cache.set(d, g); return g; };
/** 여럿을 한 덩이로: [모양, 빛깔, 자리, 돌림]. 빛깔이 없으면 제 빛깔을 쓰고, 함수면 (자리, 결, 빛깔)을 받는다. */
export function sew(list) {
  const pos = [], nor = [], col = [], p = V(), n = V(), tint = new THREE.Color();
  for (const [geo, color, at = [0, 0, 0], rot = [0, 0, 0]] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, b = g.attributes.normal, own = !color && g.attributes.color, f = typeof color === 'function'; if (color && !f) tint.set(color); M.compose(V(...at), Q.setFromEuler(E.set(...rot)), ONE);
    for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); n.fromBufferAttribute(b, i); if (own) tint.fromBufferAttribute(own, i); else if (f) color(p, n, tint, i); p.applyMatrix4(M); n.applyQuaternion(Q); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(tint.r, tint.g, tint.b); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o;
}
const flip = (g) => { const o = g.clone().scale(-1, 1, 1), ix = [...o.index.array]; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; o.setIndex(ix); o.computeVertexNormals(); return o; };
/** 오른손은 s = 1, 왼손은 s = -1. how: 'fist' 쥔 손, 'open' 편 손. */
export const hand = (s, how = 'fist') => { const key = how + s; if (!cache.has(key)) { const g = raw(DATA.hero[how]); cache.set(key, s > 0 ? g : flip(g)); } return cache.get(key); };

/** 눈알: 검은자, 눈동자, 흰자가 띠로 둘린 반구. */
const ball_ = (() => { let g = null; return () => { if (g) return g; const A = [0, 0.27, 0.27, 0.62, 0.62, 0.74, 0.74, 1.5], n = 14, pos = [], ix = [], part = []; A.forEach((a, r) => { for (let i = 0; i < n; i++) { const t = (i / n) * PI * 2; pos.push(sin(a) * cos(t), sin(a) * sin(t), -cos(a)); part.push(r >> 1); if (r % 2) { const b = r * n, c = (r - 1) * n, j = (i + 1) % n; ix.push(c + i, c + j, b + i, c + j, b + j, b + i); } } }); g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); g.userData.part = part.slice(); const flat = g.toNonIndexed(); flat.userData.part = ix.map((i) => part[i]); return (g = flat); }; })();
/** 얼굴 하나: 살, 눈, 눈썹. o: { iris, brow, tone 살빛에 곱하는 값, big 눈 크기 } */
export function face(who = 'hero', { iris = '#4a2c1c', brow = '#1c181c', tone = null, big = 1.06, calm = 0 } = {}) {
  const D = DATA[who], eye = ball_(), part = eye.userData.part, cols = ['#0c0a0e', iris, '#120e12', '#f6f1ea'].map((c) => new THREE.Color(c)), k = tone && new THREE.Color(tone), list = [], skin = raw(D.face);
  list.push([skin, k ? (() => { const g = skin.toNonIndexed(), c = g.attributes.color; return (p, n, o, i) => o.fromBufferAttribute(c, i).multiply(k); })() : null]);
  for (const [x, y, z, r] of D.eyes) { const R = r * big; list.push([eye.clone().scale(R, R, R), (p, n, o, i) => o.copy(cols[part[i]]), [x, y, z]], [new THREE.CircleGeometry(r * 0.17, 6).rotateY(PI), '#ffffff', [x + r * 0.22, y + r * 0.26, z - R * 1.01]]); }
  for (const b of D.brow) if (b.length > 2) list.push([loft(b.map(([x, y, z, h], i) => [x, y + calm * (0.006 - (i / (b.length - 1)) * 0.009), z - 0.002, 0.0026 + 0.0014 * sin((i / (b.length - 1)) * PI), Math.max(0.0036, Math.min(0.0075, h * 0.6)) * (i === b.length - 1 ? 0.35 : 1)]), 6, 2), brow]);
  return list;
}

// ---- 머리카락 ----
const lock = (...p) => loft(p, 7, 3);
/** 머리통을 덮는 바탕: 이마와 귀 앞은 비운다. line: 이마선 높이. */
const shell = (line = 0.212, r = 1) => { const g = new THREE.SphereGeometry(1, 34, 30).scale(0.1155 * r, 0.133 * r, 0.141 * r).translate(0, 0.15, 0.022).toNonIndexed(), p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, front = z < -0.045 ? line - Math.abs(x) * 0.32 : z < 0.012 ? 0.115 + (0.012 - z) * 1.1 : z < 0.05 ? 0.07 : 0.0; if (y > front) for (let k = 0; k < 3; k++) keep.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); const n = V(), nn = []; for (let i = 0; i < keep.length; i += 3) { n.set(keep[i] / 0.0125, (keep[i + 1] - 0.15) / 0.0164, (keep[i + 2] - 0.022) / 0.0193).normalize(); nn.push(n.x, n.y, n.z); } o.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); return o; };
/** 이마선에서 뒤로 빗어 넘긴 결. to: 모이는 곳. */
const swept = (c, to = [0, 0.2, 0.15], n = 11) => many(n, (i, u) => { const a = (u - 0.5) * 2, x = a * 0.1, y = 0.232 - a * a * 0.085, z = -0.088 + a * a * 0.075; return [lock([x * 0.94, y - 0.012, z - 0.004, 0.006], [x * 1.04, y + 0.03 - a * a * 0.012, z + 0.045, 0.017, 0.01], [x * 0.98, y + 0.042 - a * a * 0.03, 0.055, 0.02, 0.011], [to[0] + x * 0.3, to[1] + 0.012, to[2] - 0.012, 0.012]), c]; });
const wisp = (c, l = 0.13) => pair((s) => [[lock([s * 0.082, 0.205, -0.075, 0.006], [s * 0.102, 0.15, -0.07, 0.01, 0.006], [s * 0.106, 0.15 - l * 0.6, -0.066, 0.008, 0.005], [s * 0.098, 0.15 - l, -0.074, 0.001]), c]]);
export const HAIR = {
  /** 상투: 정수리에 묶은 머리와 망건. */
  knot: (c, band = '#1a1a20') => [[shell(), c], ...swept(c, [0, 0.27, 0.03]), [lock([0, 0.262, 0.03, 0.026], [0, 0.295, 0.03, 0.034], [0, 0.33, 0.032, 0.03], [0, 0.345, 0.035, 0.004]), c], [new THREE.TorusGeometry(0.027, 0.008, 5, 12).rotateX(PI / 2), band, [0, 0.276, 0.03]]],
  /** 쪽머리: 가르마를 타서 목덜미에 쪽을 찌고 비녀를 꽂는다. */
  bun: (c, pin = '#e6b94a') => [[shell(0.222), c], ...many(10, (i) => { const s = i % 2 ? 1 : -1, u = Math.floor(i / 2) / 4; return [lock([s * 0.006, 0.272 - u * 0.012, -0.055 + u * 0.09, 0.005], [s * 0.07, 0.262 - u * 0.03, -0.055 + u * 0.09, 0.02, 0.01], [s * 0.109, 0.16 - u * 0.03, -0.01 + u * 0.075, 0.022, 0.01], [s * 0.05, 0.06, 0.13, 0.01]), c]; }), [lock([-0.055, 0.058, 0.15, 0.016], [-0.02, 0.062, 0.176, 0.042], [0.02, 0.062, 0.176, 0.042], [0.055, 0.058, 0.15, 0.016]), c], [loft([[-0.1, 0.07, 0.18, 0.004], [0.07, 0.06, 0.182, 0.005], [0.1, 0.058, 0.18, 0.013], [0.112, 0.057, 0.18, 0.002]], 6, 2), pin]],
  /** 댕기머리: 등까지 땋아 내리고 끝에 댕기를 맨다. */
  braid: (c, tie = '#d2303c') => [...HAIR.bun(c).slice(0, 11), ...many(9, (i) => [lock([(i % 2 ? 1 : -1) * 0.02, 0.075 - i * 0.052, 0.152 + sin(i * 0.35) * 0.02, 0.01], [(i % 2 ? 1 : -1) * 0.014, 0.045 - i * 0.052, 0.17 + sin(i * 0.35) * 0.02, 0.03 - i * 0.0014], [(i % 2 ? -1 : 1) * 0.014, 0.012 - i * 0.052, 0.16 + sin(i * 0.35) * 0.02, 0.008]), c]), [lock([0, -0.4, 0.16, 0.02], [0, -0.425, 0.165, 0.028], [0, -0.45, 0.16, 0.012]), tie], ...pair((s) => [[loft([[0, -0.43, 0.165, 0.006], [s * 0.03, -0.5, 0.17, 0.024, 0.004], [s * 0.034, -0.6, 0.165, 0.026, 0.003]], 6, 2), tie]])],
  /** 짧고 뻗친 머리. */
  short: (c) => [[shell(0.205, 1.02), c], ...many(26, (i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 26) * 1.5, x = sin(r) * sin(a), z = sin(r) * cos(a), y = cos(r); if (z < -0.62 && y < 0.55) return [lock([x * 0.09, 0.225, -0.08, 0.006], [x * 0.1, 0.24, -0.11, 0.014, 0.008], [x * 0.11 + 0.012, 0.205, -0.128, 0.001]), c]; return [lock([x * 0.1, 0.15 + y * 0.115, 0.022 + z * 0.125, 0.026], [x * 0.125, 0.15 + y * 0.142, 0.026 + z * 0.15, 0.018], [x * 0.135 + 0.014, 0.142 + y * 0.165, 0.045 + z * 0.17, 0.001]), c]; })],
  /** 묶어 넘긴 긴 머리(꽁지머리). */
  tail: (c, tie = '#a3151f') => [[shell(), c], ...swept(c, [0, 0.215, 0.158]), ...wisp(c, 0.17), [new THREE.TorusGeometry(0.024, 0.009, 6, 12), tie, [0, 0.214, 0.166]], ...many(5, (i, u) => { const x = (u - 0.5) * 0.09; return [lock([x * 0.3, 0.214, 0.165, 0.014], [x * 0.8, 0.225, 0.215, 0.026], [x * 1.3, 0.08, 0.262, 0.026, 0.02], [x * 1.5, -0.12, 0.24, 0.02, 0.014], [x * 1.4, -0.3 - (i % 2) * 0.07, 0.225, 0.001]), c]; })],
  /** 풀어 내린 긴 머리. */
  long: (c) => [[shell(), c], ...swept(c, [0, 0.21, 0.13], 9), ...wisp(c, 0.26), ...many(9, (i, u) => { const a = (u - 0.5) * 2.7; return [lock([sin(a) * 0.09, 0.2, 0.05 + cos(a) * 0.08, 0.02], [sin(a) * 0.115, 0.08, 0.05 + cos(a) * 0.1, 0.03, 0.02], [sin(a) * 0.12, -0.12, 0.09 + cos(a) * 0.09, 0.028, 0.018], [sin(a) * 0.1, -0.34 - (i % 2) * 0.06, 0.12 + cos(a) * 0.07, 0.001]), c]; })],
  bald: () => [],
};
export const beard = (c, l = 0.24) => [...many(9, (i, u) => { const a = (u - 0.5) * 2; return [lock([a * 0.052, 0.012 + a * a * 0.045, -0.094 + a * a * 0.04, 0.012], [a * 0.05, -0.035, -0.112 + a * a * 0.03, 0.014, 0.012], [a * 0.03, -0.02 - l * 0.6, -0.128 + (i % 2) * 0.01, 0.0095, 0.009], [a * 0.012, -0.02 - l * (1 - Math.abs(a) * 0.5), -0.112, 0.001]), c]; }), ...pair((s) => [[lock([s * 0.004, 0.056, -0.126, 0.005], [s * 0.026, 0.052, -0.124, 0.008], [s * 0.05, 0.015, -0.108, 0.006], [s * 0.056, -0.06, -0.1, 0.001]), c]])];

// ---- 쓰개 ----
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);
export const HATS = {
  gat: () => [[lathe([[0.1, 0.012], [0.2, 0.004], [0.33, -0.03], [0.336, -0.038], [0.2, -0.006], [0.1, 0]], 30), '#1d1e24', [0, 0.232, 0.012], [-0.07, 0, 0]], [lathe([[0.112, 0], [0.108, 0.05], [0.096, 0.17], [0.09, 0.178], [0, 0.178]], 18), '#26272f', [0, 0.236, 0.012], [-0.07, 0, 0]], [lathe([[0.115, 0], [0.115, 0.022], [0.108, 0.024]], 18), '#7c2028', [0, 0.24, 0.012], [-0.07, 0, 0]], ...pair((s) => [[loft([[s * 0.105, 0.22, -0.02, 0.004], [s * 0.1, 0.08, -0.06, 0.004], [s * 0.03, -0.035, -0.095, 0.004], [s * 0.016, -0.16, -0.12, 0.007, 0.003]], 5, 3), '#1d1e24']])],
  straw: () => [[lathe([[0.0, 0.2], [0.04, 0.186], [0.2, 0.07], [0.35, -0.035], [0.36, -0.05], [0.2, 0.05], [0.02, 0.17]], 26), (p, n, o) => o.set(sin(Math.atan2(p.x, p.z) * 40) + sin(Math.hypot(p.x, p.z) * 120) * 0.7 > 0 ? '#d8b56a' : '#b98f48'), [0, 0.2, 0.012], [-0.06, 0, 0]], [lathe([[0.043, 0.186], [0.02, 0.212], [0, 0.214]], 10), '#8a6430', [0, 0.2, 0.012], [-0.06, 0, 0]]],
  scarf: (c = '#f2ece0') => [[shell(0.216, 1.07), c], [loft([[-0.112, 0.165, -0.035, 0.008, 0.012], [-0.075, 0.225, -0.092, 0.009, 0.014], [0, 0.243, -0.112, 0.009, 0.015], [0.075, 0.225, -0.092, 0.009, 0.014], [0.112, 0.165, -0.035, 0.008, 0.012]], 7, 3), c], [lock([0, 0.13, 0.158, 0.02], [0, 0.12, 0.185, 0.032], [0, 0.1, 0.175, 0.012]), c], ...pair((s) => [[loft([[s * 0.01, 0.11, 0.18, 0.012, 0.006], [s * 0.04, 0.03, 0.205, 0.03, 0.006], [s * 0.05, -0.06, 0.19, 0.004]], 6, 3), c]])],
  band: (c = '#e9e2d0') => [[loft(many(17, (i) => { const a = (i / 16) * PI * 2; return [sin(a) * 0.114, 0.196 + cos(a) * 0.016 * -1, 0.02 - cos(a) * 0.128, 0.007, 0.02]; }), 6, 1), c], ...pair((s) => [[loft([[0, 0.18, 0.152, 0.012, 0.008], [s * 0.035, 0.1, 0.175, 0.018, 0.004], [s * 0.05, -0.02, 0.168, 0.02, 0.003]], 6, 3), c]])],
  helm: (c = '#e2b23a') => [[shell(0.205, 1.13), c], [loft([[-0.128, 0.15, -0.03, 0.006, 0.016], [-0.085, 0.2, -0.12, 0.022, 0.006], [0, 0.212, -0.152, 0.028, 0.006], [0.085, 0.2, -0.12, 0.022, 0.006], [0.128, 0.15, -0.03, 0.006, 0.016]], 7, 3), c], [lathe([[0, 0.02], [0.028, 0.016], [0.034, 0]], 12).rotateX(-PI / 2), '#fff6cf', [0, 0.25, -0.135]], [lathe([[0.034, 0], [0.04, 0.012], [0.04, -0.02], [0.034, -0.02]], 12).rotateX(-PI / 2), '#3a3d44', [0, 0.25, -0.13]]],
};

// ---- 한복 ----
/** 주름 잡힌 치마: 위에서 아래로 넓어진다. gap: 앞이 트인 넓이(0이면 닫힌다). */
export const skirt = (y0, y1, r0, r1, { folds = 14, deep = 0.09, gap = 0, flat = 0.86, belly = 0.25, sides = 70, rows = 8 } = {}) => { const pos = [], ix = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) { const v = j / rows, a = gap / 2 + (i / sides) * (PI * 2 - gap) + PI, r = (r0 + (r1 - r0) * (v * (1 - belly) + sin(v * PI * 0.5) * belly)) * (1 + deep * v * sin(i / sides * folds * PI * 2)); pos.push(sin(a) * r, y0 + (y1 - y0) * v, cos(a) * r * flat); if (j && i) { const b = j * (sides + 1) + i, c = b - sides - 1; ix.push(c - 1, b - 1, c, c, b - 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
/** 저고리 몸통. 어깨너비 w, 두께 d. 목은 y = 0.6. */
export const jacket = (c, collar, { w = 1, d = 1, low = -0.02, tie = null, inner = '#f4ecd8' } = {}) => [
  [loft([[0, low, 0, 0.185 * w, 0.14 * d], [0, 0.12, 0, 0.18 * w, 0.132 * d], [0, 0.3, 0, 0.202 * w, 0.146 * d], [0, 0.42, 0.004, 0.212 * w, 0.134 * d], [0, 0.5, 0.008, 0.188 * w, 0.112], [0, 0.55, 0.01, 0.128 * w, 0.088], [0, 0.585, 0.01, 0.082, 0.074], [0, 0.6, 0.01, 0.06, 0.056]], 18, 3), c],
  ...pair((s) => [[loft([[s * 0.058, 0.612, 0.05, 0.02, 0.012], [s * 0.078, 0.6, -0.02, 0.022, 0.012], [s * 0.05, 0.5, -0.115 * d, 0.024, 0.011], [s * -0.03, 0.32, -0.152 * d, 0.024, 0.01], [s * -0.075, 0.17, -0.142 * d, 0.02, 0.008]], 7, 4), collar], [loft([[s * 0.05, 0.622, 0.05, 0.01, 0.01], [s * 0.066, 0.612, -0.02, 0.011, 0.01], [s * 0.038, 0.51, -0.118 * d, 0.01, 0.009], [s * -0.022, 0.37, -0.156 * d, 0.008, 0.006]], 6, 4), inner]]),
  ...(tie ? [[lock([0.03, 0.27, -0.158 * d, 0.012], [0.055, 0.262, -0.172 * d, 0.022, 0.016], [0.082, 0.27, -0.156 * d, 0.01]), tie], ...[[0.045, 0.34], [0.075, 0.26]].map(([x, l]) => [loft([[0.055, 0.262, -0.165 * d, 0.01, 0.005], [x + 0.01, 0.262 - l * 0.5, -0.186 * d, 0.016, 0.004], [x, 0.262 - l, -0.182 * d, 0.018, 0.003]], 6, 3), tie])] : []),
];
/** 소매: 어깨가 원점, 아래로 늘어진다. fat: 배래의 너비. */
export const sleeve = (c, cuff, { len = 0.52, fat = 0.1, r = 0.078 } = {}) => [[loft([[0, 0.066, 0.004, r * 0.16], [0, 0.052, 0.003, r * 0.6], [0, 0.01, 0, r * 1.0, r * 1.02], [0, -0.08, 0.004, r * 1.04, r * 1.08], [0, -len * 0.45, 0.012, r * 1.05, r + (fat - r) * 0.8], [0, -len * 0.8, 0.02, r * 1.02, fat], [0, -len, 0.02, r * 0.95, fat * 0.92]], 12, 3), c], [loft([[0, -len * 0.94, 0.02, r, fat * 0.98], [0, -len * 1.03, 0.02, r * 1.0, fat * 0.97]], 12, 1), cuff]];
/** 바지 한 짝: 엉덩이가 원점. 발목에 대님을 매고 신을 신는다. */
export const trouser = (c, tie, shoe, { len = 0.84, fat = 0.105 } = {}) => [[loft([[0, 0.05, 0, fat * 0.95], [0, -len * 0.25, 0, fat * 1.12, fat * 1.16], [0, -len * 0.6, 0.012, fat * 1.02, fat * 1.06], [0, -len * 0.86, 0.012, fat * 0.8], [0, -len * 0.92, 0.01, fat * 0.42]], 12, 3), c], [loft([[0, -len * 0.89, 0.01, 0.05], [0, -len * 0.935, 0.01, 0.047], [0, -len, 0.01, 0.043]], 10, 2), tie], shoe_(shoe, -len)];
export const shoe_ = (c, y, x = 0) => [loft([[x, y - 0.035, 0.07, 0.03, 0.03], [x, y - 0.03, 0.03, 0.048, 0.042], [x, y - 0.045, -0.06, 0.052, 0.034], [x, y - 0.05, -0.125, 0.04, 0.026], [x, y - 0.03, -0.165, 0.012, 0.012]], 10, 3), c];
