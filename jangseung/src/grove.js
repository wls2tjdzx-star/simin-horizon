// 숲: 잎가지를 그린 낱장을 겹겹이 꽂아 만든 우듬지와 옹이 진 줄기. 바람에 흔들린다.
import * as THREE from '../vendor/three.module.min.js';
import { toon, noise } from './util.js';

const TAU = Math.PI * 2, seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** 잎가지 그림 한 장. 초록 칸이 잎의 자리, 붉은 칸이 밝기다. */
const DRAW = {
  needle(q, r) { for (let k = 0; k < 11; k++) { const a = k * 2.4, d = k ? 26 + (k % 3) * 24 : 0, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; for (let i = 0; i < 38; i++) { const b = r() * TAU, l = 24 + r() * 26; q(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, 2.6, 0.5 + r() * 0.5); } } },
  maple(q, r, leaf) { for (let k = 0; k < 40; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 96; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 15 + r() * 9, r() * TAU, 0.5 + r() * 0.5, 5); } },
  broad(q, r, leaf) { for (let k = 0; k < 52; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 98; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 15 + r() * 10, a + (r() - 0.5), 0.45 + r() * 0.55, 1); } },
  sparse(q, r, leaf) { for (let k = 0; k < 9; k++) { const a = k * 0.7 + r() * 0.4; let x = 128, y = 128, b = a; for (let i = 0; i < 5; i++) { const nx = x + Math.cos(b) * 22, ny = y + Math.sin(b) * 22; q(x, y, nx, ny, 5 - i * 0.8, 0.35); if (i > 1 && r() < 0.8) leaf(nx, ny, 9 + r() * 7, b + 0.8, 0.6 + r() * 0.4, 1); x = nx; y = ny; b += (r() - 0.5) * 1.1; } } },
  bamboo(q, r, leaf) { for (let k = 0; k < 34; k++) { const a = r() * TAU, d = r() * 60; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 40 + r() * 18, a, 0.5 + r() * 0.5, 1, 0.16); } },
  flower(q, r, leaf) { for (let k = 0; k < 17; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 92; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 13 + r() * 7, r() * TAU, 0.75 + r() * 0.25, 6); } },
};
const made = {}, sprig = (kind) => {
  if (made[kind]) return made[kind]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = seeded(kind.length * 977 + 13), ink = (v) => `rgb(${Math.round(v * 255)},255,0)`; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
  DRAW[kind]((a, b, d, e, w, v) => { x.strokeStyle = ink(v); x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }, r, (px, py, l, a, v, lobes, slim = 0.42) => { x.save(); x.translate(px, py); x.rotate(a); for (let i = 0; i < lobes; i++) { x.save(); x.rotate(lobes === 5 ? (i - 2) * 0.72 : (i / lobes) * TAU); const k = lobes === 5 ? 1 - Math.abs(i - 2) * 0.16 : 1; x.fillStyle = ink(v * (0.86 + 0.14 * (i % 2))); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5 * k, l * slim, l * k, 0); x.quadraticCurveTo(l * 0.5 * k, -l * slim, 0, 0); x.fill(); x.restore(); } x.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return (made[kind] = t);
};
/** 잎의 재질. 낱장이 앞뒤 없이 둥근 우듬지처럼 빛을 받고, 멀어져도 성기어지지 않는다. */
export function leafy(color, kind, sway = 0.05) {
  const m = toon(color, { vertexColors: true, side: THREE.DoubleSide, alphaMap: sprig(kind), alphaTest: 0.4 }), was = m.onBeforeCompile; m.userData.plain = true;
  m.onBeforeCompile = (s) => {
    was(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uSky;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 at_ = vec3(0.0);\n#ifdef USE_INSTANCING\nat_ = instanceMatrix[3].xyz;\n#endif\nfloat p_ = uSky.x * 1.5 + at_.x * 0.23 + at_.z * 0.19; transformed.xz += vec2(sin(p_ + position.y * 2.0 + position.x), cos(p_ * 0.8 + position.z * 2.0)) * ${sway.toFixed(3)}; transformed.y += sin(p_ * 1.7 + position.x * 3.0) * ${(sway * 0.5).toFixed(3)}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', '{ vec4 lt = texture2D(alphaMap, vAlphaMapUv); vec2 dx = dFdx(vAlphaMapUv * 256.0), dy = dFdy(vAlphaMapUv * 256.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a *= lt.g * (1.0 + lod * 0.35); diffuseColor.rgb *= 0.62 + 0.62 * lt.r; }').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('(gl_FrontFacing ? 1.0 : -1.0)', '1.0').replace('rim * 0.34', 'rim * 0.12');
  }; m.customProgramCacheKey = () => `leaf${sway}`; return m;
}
/** 그림자에도 잎 모양이 나게 한다. */
export const shadeOf = (kind) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: sprig(kind), alphaTest: 0.4, side: THREE.DoubleSide });

/** 우듬지: 반지름 1. n 낱장 수, flat 납작함, size 낱장 크기, lay 1이면 가지처럼 눕는다. */
export function crown(n, { flat = 0.6, size = 0.62, lay = 0, seed = 7 } = {}) {
  const r = seeded(seed * 131 + 5), pos = [], nor = [], uv = [], col = [], idx = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * (lay ? 1.5 : 1.75), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, k = 0.5 + 0.24 * r(); P.set(Math.cos(a) * q * k, y * flat * k, Math.sin(a) * q * k); N.set(Math.cos(a) * q, y, Math.sin(a) * q); if (lay) N.lerp(up, lay).normalize(); N.x += (r() - 0.5) * 0.9; N.y += (r() - 0.5) * 0.5; N.z += (r() - 0.5) * 0.9; N.normalize();
    X.crossVectors(Math.abs(N.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up, N).normalize(); Y.crossVectors(N, X); const t = r() * TAU, c = Math.cos(t), s = Math.sin(t), w = size * (0.82 + r() * 0.4), b = pos.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = (u * c - v * s) * w, f = (u * s + v * c) * w, px = P.x + X.x * e + Y.x * f, py = P.y + X.y * e + Y.y * f, pz = P.z + X.z * e + Y.z * f, l = Math.hypot(px, py / Math.max(flat, 0.45) + 0.25, pz) || 1; pos.push(px, py, pz); nor.push(px / l, (py / Math.max(flat, 0.45) + 0.25) / l, pz / l); uv.push((u + 1) / 2, (v + 1) / 2); const g = Math.max(0.5, Math.min(1.14, 0.8 + py * 0.55 + (Math.hypot(px, pz) - 0.7) * 0.22)); col.push(g, g, g); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
/** 옹이 지고 비틀린 줄기 토막: 밑이 0, 위가 1. */
export function bole(sides = 7) {
  const g = new THREE.CylinderGeometry(0.19, 0.33, 1, sides, 4).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.3 * Math.exp(-y * 9) * (1 + 0.5 * Math.sin(a * 3)) + (noise(Math.cos(a) * 1.3 + 4, y * 5, Math.sin(a) * 1.3) - 0.5) * 0.42, t = Math.sin(y * Math.PI) * 0.09; p.setXYZ(i, x * k + t, y, z * k); } g.computeVertexNormals(); return g;
}
/** 깎아지른 바위: 여러 평면으로 잘라 낸 덩이. */
export function crag(seed, [w, h, d], detail = 2) {
  const r = seeded(seed * 7717 + 3), cuts = Array.from({ length: 15 }, (_, i) => { const y = 1 - ((i + 0.5) / 15) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4 + r(); return [new THREE.Vector3(Math.cos(a) * q + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.4, Math.sin(a) * q + (r() - 0.5) * 0.5).normalize(), 0.66 + r() * 0.3]; }), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let R = 1.15; for (const [n, e] of cuts) { const k = v.dot(n); if (k > 0.05) R = Math.min(R, e / k); } p.setXYZ(i, v.x * R * w, v.y * R * h, v.z * R * d); } return g;
}
/** 나무 이름 → 잎 그림, 우듬지 꼴 */
export const LEAF = { 소나무: ['needle', { flat: 0.3, lay: 0.72, size: 0.56 }], '눈 덮인 소나무': ['needle', { flat: 0.3, lay: 0.72, size: 0.56 }], 단풍나무: ['maple', { flat: 0.66, size: 0.6 }], '그을린 나무': ['sparse', { flat: 0.6, size: 0.78 }], '벼락 맞은 나무': ['sparse', { flat: 0.6, size: 0.8 }], 도깨비나무: ['broad', { flat: 0.6, size: 0.6 }] };
