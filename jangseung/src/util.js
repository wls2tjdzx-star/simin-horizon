// 여러 곳에서 함께 쓰는 작은 도구들.
import * as THREE from '../vendor/three.module.min.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** 프레임 속도와 상관없이 같은 빠르기로 다가간다. */
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 앞은 -z 이다. (dx, dz)를 바라보는 각. */
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

/** 늘 같은 순서로 나오는 난수: 풍경이 매번 같게. */
export function seeded(s) {
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
/** 0..1 의 부드러운 잡음. */
export function noise(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// ---- 지형 ----
/** 싸움터의 반지름. 이 안은 거의 평평하고, 밖은 언덕이다. */
export const ARENA = 120;
export const POND = { x: 82, z: 14, r: 20, d: 1.5, water: -0.42 }, TOMBS = [[-30, -90, 17, 3.4], [6, -101, 14, 2.7], [-60, -72, 14, 2.6]], YARDS = [[0, 88, 15], [-24, 84, 9], [25, 90, 9], [50, -74, 13]];
// 땅 그림 한 장: 빨강은 패인 높이(-2..2m), 초록은 풀이 벗겨진 정도, 파랑은 타고난 둔덕(0..8m).
const DN = 256, DS = 256, px = new Uint8Array(DN * DN * 4), born = new Uint8Array(DN * DN * 4), STEP = DS / DN;
for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) {
  const x = (i + 0.5) * STEP - DS / 2, z = (j + 0.5) * STEP - DS / 2, k = (j * DN + i) * 4, w = 2.5 * (noise(x * 0.16, z * 0.16) - 0.5), p = (Math.hypot(x - POND.x, z - POND.z) + w) / POND.r; let up = 0, bare = smooth(1.5, 1.12, p);
  for (const [a, b, r, h] of TOMBS) up = Math.max(up, h * smooth(1, 0.12, Math.hypot(x - a, z - b) / r)); for (const [a, b, r] of YARDS) bare = Math.max(bare, 0.75 * smooth(1.1, 0.7, (Math.hypot(x - a, z - b) + w * 2) / r));
  born[k] = Math.round(128 - 64 * POND.d * smooth(1.02, 0.55, p)); born[k + 1] = Math.round(bare * 255); born[k + 2] = Math.round(up * 32); born[k + 3] = 255;
}
export const dents = new THREE.DataTexture(px, DN, DN, THREE.RGBAFormat); dents.minFilter = dents.magFilter = THREE.LinearFilter;
export const clearDents = () => { px.set(born); dents.needsUpdate = true; }; clearDents();
const sample = (x, z, c) => { const u = clamp((x / DS + 0.5) * DN - 0.5, 0, DN - 1.001), v = clamp((z / DS + 0.5) * DN - 0.5, 0, DN - 1.001), i = Math.floor(u), j = Math.floor(v), k = (j * DN + i) * 4 + c, f = u - i, g = v - j; return lerp(lerp(px[k], px[k + 4], f), lerp(px[k + DN * 4], px[k + DN * 4 + 4], f), g); };
export const bareAt = (x, z) => sample(x, z, 1) / 255;
/** 땅을 판다: r 반지름, d 깊이. 가장자리는 조금 솟는다. */
export function stamp(x, z, r, d) {
  const reach = r * 1.5, lo = (a) => clamp(Math.floor((a - reach + DS / 2) / STEP), 0, DN - 1), hi = (a) => clamp(Math.ceil((a + reach + DS / 2) / STEP), 0, DN - 1);
  for (let j = lo(z); j <= hi(z); j++) for (let i = lo(x); i <= hi(x); i++) { const q = Math.hypot((i + 0.5) * STEP - DS / 2 - x, (j + 0.5) * STEP - DS / 2 - z) / r; if (q > 1.5) continue; const k = (j * DN + i) * 4, h = (px[k] - 128) / 64, cut = q < 1 ? -d * (1 - q * q) : d * 0.3 * Math.sin((q - 1) * 2 * Math.PI); px[k] = Math.round(clamp(h + cut, -1.7, 0.6) * 64 + 128); px[k + 1] = Math.max(px[k + 1], Math.round(255 * smooth(1.35, 0.9, q))); } dents.needsUpdate = true;
}

/** 어느 자리의 땅 높이. 아래 GLSL과 같은 식이어야 한다. */
export function groundAt(x, z) {
  const r = Math.hypot(x, z), out = smooth(ARENA - 4, ARENA + 26, r);
  return out * (1.6 * Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06) + 1.2) + 0.006 * clamp(r - ARENA - 2, 0, 26) ** 2 + (r < ARENA + 5 ? (sample(x, z, 0) - 128) / 64 + sample(x, z, 2) / 32 : 0);
}
export const GROUND_GLSL = `
  uniform sampler2D uDent;
  vec4 dentAt(vec2 p) { return texture2D(uDent, p / ${DS.toFixed(1)} + 0.5); }
  float groundAt(vec2 p) {
    float r = length(p), o = smoothstep(${(ARENA - 4).toFixed(1)}, ${(ARENA + 26).toFixed(1)}, r), e = clamp(r - ${(ARENA + 2).toFixed(1)}, 0.0, 26.0); vec4 q = dentAt(p) * 255.0;
    return o * (1.6 * sin(p.x * 0.07 + 1.3) * cos(p.y * 0.06) + 1.2) + 0.006 * e * e + (r < ${(ARENA + 5).toFixed(1)} ? (q.r - 128.0) / 64.0 + q.b / 32.0 : 0.0);
  }`;

// ---- 그림체: 세 단계로 끊은 빛과 먹선 ----
const steps = new THREE.DataTexture(new Uint8Array([95, 160, 225, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...o });

const inks = new Map();
function ink(width) {
  if (!inks.has(width)) {
    const m = new THREE.MeshBasicMaterial({ color: '#17191d', side: THREE.BackSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${width.toFixed(4)};`); };
    m.customProgramCacheKey = () => `ink${width}`;
    inks.set(width, m);
  }
  return inks.get(width);
}

/** 같은 자리의 꼭짓점을 하나로 묶는다. 틈 없이 우그러뜨리고 먹선을 두르려면 있어야 한다. */
export function weld(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, at = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
    if (!at.has(k)) { at.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); }
    idx.push(at.get(k));
  }
  const out = [];
  for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) out.push(idx[i], idx[i + 1], idx[i + 2]);
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setIndex(out); w.computeVertexNormals();
  return w;
}

export function outline(mesh, width, geo = null) {
  const line = new THREE.Mesh(geo ?? weld(mesh.geometry), ink(width)); mesh.add(line); return line;
}

export function shape(geo, mat, into, { at = [0, 0, 0], rot = [0, 0, 0], line = 0, cast = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.rotation.set(...rot); m.castShadow = cast; into?.add(m);
  if (line) outline(m, line); return m;
}

/** 깎은 돌: 우그러뜨리고, 면마다 색을 달리하고, 위를 보는 면에는 이끼를 얹는다. */
export function stone(geo, into, { at = [0, 0, 0], rot = [0, 0, 0], amp = 0.3, freq = 0.5, line = 0.12, moss = 0.55, tint = '#8d8a80', mat, seed = 0 } = {}) {
  const w = weld(geo), p = w.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * freq + seed, y = p.getY(i) * freq, z = p.getZ(i) * freq;
    p.setXYZ(i, p.getX(i) + (noise(x, y, z) - 0.5) * 2 * amp, p.getY(i) + (noise(x + 31, y, z) - 0.5) * 2 * amp, p.getZ(i) + (noise(x, y + 57, z) - 0.5) * 2 * amp);
  }
  w.computeVertexNormals();
  const f = w.toNonIndexed(); f.computeVertexNormals();
  const n = f.attributes.normal, q = f.attributes.position, col = new Float32Array(q.count * 3), base = new THREE.Color(tint), green = new THREE.Color('#66703a'), c = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) {
    const x = q.getX(i) + at[0], y = q.getY(i) + at[1], z = q.getZ(i) + at[2];
    c.copy(base).multiplyScalar(0.82 + 0.36 * noise(x * 0.9 + seed, y * 0.9, z * 0.9));
    const up = n.getY(i) + (noise(x * 0.35, y * 0.35 + 9, z * 0.35) - 0.5) * 1.3; if (up > moss) c.lerp(green, clamp((up - moss) * 2.4, 0, 0.85));
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  f.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(f, mat); m.position.set(...at); m.rotation.set(...rot); m.castShadow = true; into?.add(m);
  if (line) outline(m, line, w);
  return m;
}

/** 흔들리는 천이나 끈: 앞의 매듭을 따라가는 점들을 잇는다. */
export class Ribbon {
  constructor(scene, { n = 7, len = 0.12, width = 0.06, color = '#b3322a' } = {}) {
    this.n = n; this.len = len; this.width = width;
    this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.o = this.p.map((v) => v.clone());
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3); g.setAttribute('position', this.pos);
    const nor = new Float32Array(n * 6); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, toon(color, { side: THREE.DoubleSide })); this.mesh.frustumCulled = false; scene.add(this.mesh); this.fresh = true;
  }
  update(root, side, wind, dt) {
    const { p, o, n, len } = this, d = new THREE.Vector3(), floor = groundAt(root.x, root.z) + 0.03;
    if (this.fresh || p[0].distanceToSquared(root) > 9) { p.forEach((v, i) => { v.copy(root); v.y -= i * len; o[i].copy(v); }); this.fresh = false; }
    p[0].copy(root);
    for (let i = 1; i < n; i++) { d.copy(p[i]).sub(o[i]).multiplyScalar(0.9); o[i].copy(p[i]); p[i].add(d); p[i].y -= 9 * dt * dt * 1.6; p[i].addScaledVector(wind, dt * dt * (6 + 5 * Math.sin(performance.now() * 0.004 + i))); }
    for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) { d.copy(p[i]).sub(p[i - 1]); const l = d.length() || 1; p[i].copy(p[i - 1]).addScaledVector(d, len / l); if (p[i].y < floor) p[i].y = floor; }
    for (let i = 0; i < n; i++) { const w = this.width * (1 - 0.25 * i / n); this.pos.setXYZ(i * 2, p[i].x - side.x * w, p[i].y, p[i].z - side.z * w); this.pos.setXYZ(i * 2 + 1, p[i].x + side.x * w, p[i].y, p[i].z + side.z * w); }
    this.pos.needsUpdate = true;
  }
}
