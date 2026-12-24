// 모델 입히기: tools/skin.mjs로 구운 괴물 모델을, 게임이 쓰던 관절에 그대로 입힌다. 움직임과 셈은 하나도 바뀌지 않는다.
import * as THREE from '../vendor/three.module.min.js';
import { toon, ink } from './util.js';

const raw = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }, V = (a) => new THREE.Vector3(...a), DOWN = new THREE.Vector3(0, -1, 0), had = new Map();
/** 구운 모델을 한 번만 풀어 둔다. */
export function hide(name) {
  if (!had.has(name)) had.set(name, (async () => {
    const D = (await import(`../models/skin-${name}.js`)).default, g = new THREE.BufferGeometry(), q = raw(D.pos, Uint16Array), p = new Float32Array(D.n * 3); for (let i = 0; i < p.length; i++) p[i] = D.lo[i % 3] + (q[i] / 65535) * (D.hi[i % 3] - D.lo[i % 3]); const n = raw(D.nor, Int8Array), N = new Float32Array(n.length); for (let i = 0; i < N.length; i++) N[i] = n[i] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(raw(D.uv, Uint16Array), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(raw(D.jo, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(raw(D.we, Uint8Array), 4, true)); if (D.col) g.setAttribute('color', new THREE.BufferAttribute(raw(D.col, Uint8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(raw(D.idx, Uint16Array), 1));
    let map = null; if (D.img) { const img = new Image(); img.src = D.img; await img.decode(); map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; }
    return { name, g, map, J: D.J, robe: D.robe, wide: D.hi[0] };
  })().catch((e) => { had.delete(name); throw e; }));
  return had.get(name);
}
export const coatOf = (H, o = {}) => { const m = toon(o.color ?? '#ffffff', { map: H.map, vertexColors: Boolean(H.g.attributes.color), side: THREE.DoubleSide, emissive: '#000000', emissiveMap: H.map }); m.userData.plain = true; return m; };
/** 모델 자리에서 관절 자리로 옮기는 셈. a에서 c로 뻗은 마디를, 관절에서 아래로 long만큼 뻗게 한다. */
export const limb = (a, c, S, long, off = 0) => { const d = V(c).sub(V(a)), l = d.length(); return new THREE.Matrix4().makeTranslation(0, off, 0).multiply(new THREE.Matrix4().makeScale(S, long / l, S)).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(d.normalize(), DOWN))).multiply(new THREE.Matrix4().makeTranslation(-a[0], -a[1], -a[2])); };
export const solid = (at, S, y = 0) => new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeScale(S, S, S)).multiply(new THREE.Matrix4().makeTranslation(-at[0], -at[1], -at[2]));
/** 관절 열 개(몸통, 머리, 왼팔 둘, 오른팔 둘, 왼다리 둘, 오른다리 둘)와 셈을 받아 살을 입힌다. */
export function wrap(H, joints, fit, into, mat, line, r) {
  const sk = new THREE.Skeleton(joints, fit), put = (m) => { const o = new THREE.SkinnedMesh(H.g, m); o.bind(sk, new THREE.Matrix4()); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, r * 0.7, 0), r * 1.5); into.add(o); return o; }, mesh = put(mat), rim = put(ink(line)); mesh.castShadow = true;
  return { mesh, rim, sk };
}
/** 중간보스에게 입힌다. J는 brutes.js의 관절. tall은 키. */
export function clothe(H, J, tall, mat) {
  const P = H.J, S = tall, hy = P.hipL[1], at = (p, z = 1) => [(p[0]) * S, (p[1] - hy) * S - 0.08, p[2] * S * z], up = V(P.elR).distanceTo(V(P.shR)) * S, low = V(P.haR).distanceTo(V(P.elR)) * S;
  for (const [s, a, e, l] of [['L', J.aL, J.eL, J.lL], ['R', J.aR, J.eR, J.lR]]) { a.position.set(...at(P['sh' + s])); e.position.set(0, -up, 0); l.position.x = P['hip' + s][0] * S; } J.head.position.set(...at(P.neck));
  const fit = [solid([0, hy, 0], S, -0.08), solid(P.neck, S)]; for (const s of ['L', 'R']) fit.push(limb(P['sh' + s], P['el' + s], S, up), limb(P['el' + s], P['ha' + s], S, low)); for (const s of ['L', 'R']) fit.push(limb(P['hip' + s], P['kn' + s], S, 0.45), limb(P['kn' + s], P['ft' + s], S, 0.45));
  return { ...wrap(H, [J.torso, J.head, J.aL, J.eL, J.aR, J.eR, J.lL, J.kL, J.lR, J.kR], fit, J.root, mat, 0.006, 1.6), up, low };
}
/** 졸개에게 입힌다. 팔꿈치와 무릎이 없으니 팔과 다리는 한 마디로 곧게 편다. */
export function drape(H, m, tall, mat) {
  const P = H.J, S = tall, arm = (s) => { const a = V(P['el' + s]).distanceTo(V(P['sh' + s])) * S, b = V(P['ha' + s]).distanceTo(V(P['el' + s])) * S; return [limb(P['sh' + s], P['el' + s], S, a), limb(P['el' + s], P['ha' + s], S, b, -a), a + b]; }, hy = P.hipL[1] * S;
  const leg = (s) => [limb(P['hip' + s], P['kn' + s], S, (P.hipL[1] - P.knL[1]) * S), limb(P['kn' + s], P['ft' + s], S, (P.knL[1] - P.ftL[1]) * S, -(P.hipL[1] - P.knL[1]) * S)], L = arm('L'), R = arm('R');
  m.armL.position.set(P.shL[0] * S, P.shL[1] * S, 0); m.arm.position.set(P.shR[0] * S, P.shR[1] * S, 0); m.legs[0].position.set(P.hipL[0] * S, hy, 0); m.legs[1].position.set(P.hipR[0] * S, hy, 0);
  return { ...wrap(H, [m.body, m.body, m.armL, m.armL, m.arm, m.arm, m.legs[0], m.legs[0], m.legs[1], m.legs[1]], [solid([0, 0, 0], S), solid([0, 0, 0], S), L[0], L[1], R[0], R[1], ...leg('L'), ...leg('R')], m.g, mat, 0.007, tall), long: R[2] };
}
