// 살기: 보스와 짐승의 살갗을 짙게 가라앉히고, 가장자리에 기운을 두르고, 눈에서 불을 흘린다.
import * as THREE from '../vendor/three.module.min.js';
import { fuse } from './folk.js';
import { shape, toon } from './util.js';
import { loft } from './bestiary.js';

/** 살갗에 두르는 기운. deep: 빛깔을 가라앉히는 정도, rim: 테두리 빛의 세기. 돌려주는 k를 올리면 기운이 세진다. */
export const menace = (m, color, { deep = 0.55, rim = 0.8 } = {}) => {
  const U = { k: { value: rim }, d: { value: deep }, c: { value: new THREE.Color(color) } }, base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.uMk = U.k; s.uniforms.uMd = U.d; s.uniforms.uMc = U.c;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMk, uMd; uniform vec3 uMc;').replace('#include <opaque_fragment>', `{ float e = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight = mix(outgoingLight, outgoingLight * outgoingLight * 1.25, uMd); outgoingLight += uMc * uMk * (0.75 * smoothstep(0.62, 0.7, e) * step(0.0, normal.y + 0.25) + 0.25 * e * e); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `${key.call(m)}+살기`; m.needsUpdate = true; return U;
};

const halo = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();
/** 눈빛: 두 눈에서 뒤로 흐르는 불꼬리와 둥근 빛. at은 오른눈의 자리(앞은 -z). */
export const glare = (into, at, color, size = 0.3, long = 1) => {
  const g = new THREE.Group(), glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }, m = new THREE.MeshBasicMaterial({ color, opacity: 0.8, side: THREE.DoubleSide, ...glow }), h = new THREE.SpriteMaterial({ color, map: halo(), opacity: 0.75, ...glow }), [x, y, z] = at, tail = [];
  for (const s of [-1, 1]) { const q = new THREE.Mesh(fuse([0, 1, 2].map((i) => [loft([[0, 0, 0, size * 0.1], [s * size * (0.5 + i * 0.2), size * (0.25 + i * 0.3), size * (0.8 + i * 0.3), size * (0.26 - i * 0.05), size * 0.07], [s * size * (0.8 + i * 0.35), size * (0.75 + i * 0.75), size * (2.4 + i * 0.5), 0.004]], 5, 2), '#fff'])), m); q.position.set(s * x, y, z); g.add(q); tail.push(q); const p = new THREE.Sprite(h); p.position.set(s * (x + size * 0.15), y, z - size * 0.25); p.scale.setScalar(size * 2.5); g.add(p); }
  g.userData.keep = true; into.add(g); return (t, k = 1, c) => { if (c) { m.color.copy(c); h.color.copy(c); } tail.forEach((q, i) => q.scale.set(1, (0.8 + 0.3 * Math.sin(t * 13 + i)) * long, (0.9 + 0.25 * Math.sin(t * 17 + i * 2)) * long * (0.7 + 0.5 * k))); h.opacity = 0.4 + 0.18 * k; };
};
/** 칼날: 밑이 넓고 끝이 뾰족하게 뒤로 휜 쇳조각. 밑동은 짙고 날은 밝다. */
export const blade = (h, w, back = 0.35, dark = '#14161e', bright = '#8a94a8', thin = 0.28) => [[loft([[0, -h * 0.08, 0, w, w * thin * 1.5], [0, h * 0.34, h * back * 0.12, w * 0.86, w * thin * 1.2], [0, h * 0.72, h * back * 0.5, w * 0.46, w * thin * 0.7], [0, h, h * back, 0.004]], 5, 2).rotateY(Math.PI / 2), dark], [loft([[0, h * 0.18, -w * 0.72, w * 0.3, w * thin * 0.3], [0, h * 0.5, h * back * 0.24 - w * 0.62, w * 0.24, w * thin * 0.3], [0, h * 0.96, h * back * 0.95 - w * 0.06, 0.004]], 4, 2), bright]];
/** 조각을 옮겨 놓는다: [자리, 돌림, 크기] */
export const place = (parts, at, rot = [0, 0, 0], k = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3().setScalar(k)); return parts.map(([g, c]) => [g.clone().applyMatrix4(m), c]); };
/** 검은 쇠: 갑옷과 칼날에 쓰는 살갗 */
export const iron = (color, rim = 0.5) => { const m = toon('#ffffff', { vertexColors: true }); menace(m, color, { deep: 0.15, rim }); return m; };
export const arm = (parts, mat, into, line = 0.03) => { const g = shape(fuse(parts), mat, into, { line }); g.userData.keep = true; return g; };
