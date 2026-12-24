// 큰 보스에게 입히는 자료실 모델. 옛 몸은 셈(맞는 자리, 입, 손)의 뼈대로 그대로 두고 화면에서만 감춘 뒤, 그 관절의 돌림을 모델의 뼈에 옮긴다.
import * as THREE from '../vendor/three.module.min.js';
import { menace, glare, blade, place, arm, iron } from './menace.js';
import { horn } from './regalia.js';
import { pet, dye, cut, still } from './puppet.js';
import { hide, coatOf, limb, solid, wrap } from './skin.js';
import { toon, ink, outline, shape, clamp } from './util.js';

const PI = Math.PI, sin = Math.sin, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), W = V();
/** 옛 몸을 감춘다. 남길 것(keep)과 그 아래는 그대로. 켜고 끄는 셈(visible)은 건드리지 않는다. */
export function veil(o, keep = []) { if (!o || o.userData.keep || keep.includes(o) || (o.isMesh && keep.includes(o.material))) return; if (o.isMesh) o.layers.disableAll(); for (const c of o.children) veil(c, keep); }
/** 눈에 띄면 모델을 불러오고, 다 되면 make가 돌려준 몰이꾼을 부른다. 못 불러오면 옛 몸으로 싸운다. */
function lazy(load, make) { let st = 0, f = null; return (on, ...a) => { if (f) return f(...a); if (!st && on) { st = 1; load().then((H) => { f = make(H); }).catch((e) => { console.warn('옷', e?.message); }); } }; }
const coat = (color = '#ffffff') => { const m = toon(color, { vertexColors: true, side: THREE.DoubleSide, emissive: '#000000' }); m.userData.plain = true; return m; }, glow = (m, src) => { if (src) { m.emissive.copy(src.emissive); m.emissiveIntensity = src.emissiveIntensity ?? 1; } };

/** 천년지네: 고대 노래기의 마디 하나를 떼어 서른 마디로 잇는다. */
export const dressCenti = ({ b, H, plates, rim, legL, legR, keep, shell }) => lazy(() => pet('arthropleura'), (P) => {
  const g = dye(P, { pal: { '6a4936': '#8a3420', d4be98: '#e8c070', af9c7c: '#a8482a', c79a64: '#f2c860', ecd7b0: '#f0dcb0' }, lines: false }), K = 9.6, leg = (n) => /Leg\d/.test(n), ring = still(P, cut(P, g, (n, c) => !leg(n) && c[2] > -0.16 && c[2] < 0.08), [0, 0.19, -0.04], [K, K, K * 0.98]), foot = still(P, cut(P, g, (n, c) => /^RightLeg\d/.test(n) && c[2] > -0.14 && c[2] < 0.07), [-0.13, 0.185, -0.035], K);
  plates.geometry = ring; rim.geometry = outline(new THREE.Mesh(ring), 0.09).geometry; legL.geometry = legR.geometry = foot; const face = still(P, cut(P, g, (n, c) => !leg(n) && c[2] > 0.58), [0, 0.19, 0.72], [K * 1.05, K * 1.15, K * 1.15]); veil(H, keep); shape(face, shell, H, { line: 0.07 }); return () => {};
});

// ---- 사람 꼴 ----
/** 살에서 팔만 골라낸다(팔이 넷이 되는 도깨비왕). */
const only = (H, bones) => { const J = H.g.attributes.skinIndex, w = H.g.attributes.skinWeight, i = H.g.index.array, q = new THREE.BufferGeometry(), out = [], ok = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (bones.includes(J.getComponent(v, k))) s += w.getComponent(v, k); return s > 0.6; }; for (const k in H.g.attributes) q.setAttribute(k, H.g.attributes[k]); for (let f = 0; f < i.length; f += 3) if (ok(i[f]) && ok(i[f + 1]) && ok(i[f + 2])) out.push(i[f], i[f + 1], i[f + 2]); q.setIndex(out); return { ...H, g: q }; };
const BLUE = new THREE.Color('#5ad0ff'), far = (a, c) => V(...a).distanceTo(V(...c));

/** 도깨비왕: 쇠가시 갑옷을 두른 붉은 거신에 뿔 난 도깨비 얼굴. 방망이와 푸른 불은 그대로. */
export const dressKing = ({ b, body, hip, chest, H, legs, arms, extra, club, keep, src }) => lazy(() => Promise.all([hide('demon'), hide('oni')]), ([K, O]) => {
  const S = 10.6, P = K.J, hy = P.hipL[1], mat = coatOf(K), up = far(P.shR, P.elR) * S, low = far(P.elR, P.haR) * S, base = 3.75 - hip.position.y - chest.position.y; veil(body, [club, ...keep]);
  const at = (p) => [p[0] * S, (p[1] - hy) * S + base, p[2] * S]; H.position.set(...at(P.neck)); const fit = [solid([0, hy, 0], S, base), solid(P.neck, S)], J = [chest, H], arm = (a, s) => { a.k.position.y = -up; a.h.position.y = -low; return [limb(P['sh' + s], P['el' + s], S, up), limb(P['el' + s], P['ha' + s], S, low)]; };
  arms.forEach((a, i) => { const s = i ? 'R' : 'L'; a.g.position.set(...at(P['sh' + s])); fit.push(...arm(a, s)); J.push(a.g, a.k); }); legs.forEach((l, i) => { const s = i ? 'R' : 'L'; l.g.position.x = P['hip' + s][0] * S; fit.push(limb(P['hip' + s], P['kn' + s], S, 1.85), limb(P['kn' + s], P['ft' + s], S, 1.6)); J.push(l.g, l.k); }); wrap(K, J, fit, body, mat, 0.006, 11);
  const om = coatOf(O), face = new THREE.Mesh(O.g, om), F = 4.6; face.castShadow = true; face.scale.setScalar(F); face.position.set(0, -F * 0.3, -F * 0.12); H.add(face); const red = menace(mat, '#ff5a2a', { deep: 0.45, rim: 0.5 }), red2 = menace(om, '#ff5a2a', { deep: 0.2, rim: 0.5 }), gaze = glare(H, [0.72, F * 0.2, -F * 0.52], '#ffc23a', 0.62, 1.5), hot = new THREE.Color();
  const A = only(K, [2, 3, 4, 5]), dead = new THREE.Group(), J2 = [dead, dead], f2 = [new THREE.Matrix4(), new THREE.Matrix4()]; body.add(dead); extra.forEach((a, i) => { const s = i ? 'R' : 'L', p = at(P['sh' + s]); a.g.position.set(p[0] * 0.92, p[1] - 0.9, p[2] + 0.9); f2.push(...arm(a, s)); J2.push(a.g, a.k); }); for (let i = 0; i < 4; i++) { J2.push(dead); f2.push(new THREE.Matrix4()); } const w = wrap(A, J2, f2, body, mat, 0.006, 11);
  return () => { glow(mat, src); mat.emissiveMap = b.flash > 0.02 ? null : K.map; om.emissive.copy(mat.emissive); om.emissiveMap = b.flash > 0.02 ? null : O.map; const g = b.gold; mat.color.setRGB(1.15 - 0.6 * g, 1.1 - 0.35 * g, 1.1 + 0.9 * g); om.color.setRGB(1.2 - 0.4 * g, 1.2 - 0.1 * g, 1.2 + 0.7 * g); hot.set('#ff5a2a').lerp(BLUE, g); red.c.value.copy(hot); red2.c.value.copy(hot); red.k.value = 0.5 + 0.8 * g; gaze(performance.now() / 1000, 0.6 + 0.6 * g, hot.set('#ffc23a').lerp(BLUE, g)); w.mesh.visible = w.rim.visible = b.gold > 0.05; };
});

/** 지하와 천상의 보스들. gear는 손에 남길 옛 무기의 모양. */
const FIEND = {
  yeomra: { n: 'skelk', S: 2.35, color: '#ffd8c0', base: 0 },
  eoduk: { n: 'shade', S: 2.75, color: '#b8a8f0', base: 0 }, headless: { n: 'headless', S: 2, color: '#c8d0dc', base: 0.9 }, cheonjang: { n: 'hknight', S: 2.2, color: '#ffd68a', base: 0.9 },
};
/** 지하와 천상의 보스들에게 덧대는 뿔과 칼날. 눈빛을 돌려준다. */
const spikes = (list, into, color, line = 0.012, ...cols) => { const p = []; for (const [at, rot, h, w, back] of list) p.push(...place(blade(h, w, back ?? 0.5, ...cols), at, rot)); return arm(p, iron(color), into, line); }, both = (f) => [-1, 1].flatMap(f), GOLD = ['#8a5a10', '#ffe07a'];
const WEAR = {
  jangsan(J, m) { spikes(Array.from({ length: 9 }, (_, i) => [[0, 1.42 - Math.max(0, i - 3) * 0.03, -0.85 + i * 0.19], [0.55, 0, 0], 0.55 - Math.abs(i - 2) * 0.045, 0.075]), J.trunk, m.color, 0.012, '#0e0a12', '#d8c8c0'); spikes(both((s) => [0, 1, 2].map((i) => [[s * (0.2 + i * 0.05), 1.42 - i * 0.1, -0.72 + i * 0.12], [0.6, 0, -s * (0.7 + i * 0.3)], 0.62 - i * 0.1, 0.08])), J.trunk, m.color, 0.012, '#0e0a12', '#d8c8c0');
    const h = []; for (const s of [-1, 1]) h.push([horn([V(s * 0.13, 0.2, 0), V(s * 0.38, 0.38, 0.02), V(s * 0.5, 0.7, -0.12), V(s * 0.36, 0.95, -0.3)], 0.055, 12), '#120c12']); J.keep = [arm(h, iron(m.color), J.head, 0.012)]; return glare(J.head, [0.1, 0.06, -0.3], '#ff3a3a', 0.13, 1.6); },
  haetae(J, m) { spikes(Array.from({ length: 8 }, (_, i) => [[0, 1.4 - i * 0.03, -0.55 + i * 0.2], [0.5, 0, 0], 0.72 - Math.abs(i - 2) * 0.06, 0.11]), J.trunk, m.color, 0.014, ...GOLD); spikes(both((s) => [0, 1, 2, 3].map((i) => [[s * (0.36 + i * 0.03), 1.42 - i * 0.14, -0.6 + i * 0.1], [0.5, 0, -s * (0.7 + i * 0.25)], 0.68 - i * 0.1, 0.11])), J.trunk, m.color, 0.014, '#0c1a1c', '#ffd86a');
    const h = [[horn([V(0, 0.36, -0.3), V(0, 0.66, -0.5), V(0, 0.98, -0.46), V(0, 1.2, -0.24)], 0.1, 12), '#ffe07a']]; for (const s of [-1, 1]) h.push([horn([V(s * 0.3, 0.4, -0.05), V(s * 0.6, 0.55, 0.04), V(s * 0.74, 0.84, -0.04), V(s * 0.6, 1.12, -0.22)], 0.09, 12), '#10181a']); J.keep = [arm(h, iron(m.color), J.head, 0.014)]; return glare(J.head, [0.19, 0.15, -0.53], '#7affe0', 0.13, 1.5); },
  yeomra(J, m) { spikes(both((s) => [0, 1, 2, 3].map((i) => [[s * (0.27 + i * 0.09), 1.84 - i * 0.05, 0.02], [0.15, 0, -s * (0.3 + i * 0.3)], 0.85 - i * 0.1, 0.11, 0.3])), J.trunk, m.color, 0.012, '#0e0a12', '#ffb43a'); spikes(both((s) => [0, 1, 2, 3].map((i) => [[s * 0.12, 1.6 - i * 0.2, 0.2], [0.9, 0, -s * 0.5], 0.6 - i * 0.06, 0.09, 0.4])), J.trunk, m.color, 0.012, '#0e0a12', '#c8323a');
    const h = []; for (const s of [-1, 1]) { h.push([horn([V(s * 0.17, 0.28, 0.02), V(s * 0.46, 0.4, 0.06), V(s * 0.62, 0.75, -0.04), V(s * 0.46, 1.1, -0.2)], 0.06, 12), '#140c12']); for (let i = 0; i < 3; i++) h.push(...place(blade(0.42 - i * 0.07, 0.05, 0.1, ...GOLD), [s * (0.045 + i * 0.075), 0.36 - i * 0.03, -0.14 + i * 0.05], [-0.1, 0, -s * (0.08 + i * 0.16)])); } arm(h, iron(m.color), J.head, 0.012); return glare(J.head, [0.065, 0.13, -0.2], '#ff7a2a', 0.13, 1.7); },
  cheonjang(J, m) { return glare(J.head, [0.05, 0.06, -0.16], '#8ff4ff', 0.09, 1.6); },
  eoduk(J, m) { return glare(J.head, [0.1, 0.08, -0.25], '#e08aff', 0.13, 1.8); },
};
export function dressFiend(m, J, B, id, more) {
  const F = FIEND[id], K0 = menace(m.mat, m.color, { deep: 0.5, rim: 0.6 }), wear = WEAR[id], gaze = wear?.(J, m); let T = 0;
  const own = outfit(m, J, B, id, more, F); return (on, t, dt) => { K0.k.value = 0.5 + 0.5 * (m.page - 1); T += dt; if (on) gaze?.(T, m.alive ? 0.3 + 0.6 * (m.page - 1) : 0); own(on, t, dt); };
}
function outfit(m, J, B, id, more, F) {
  if (!F) return () => {};
  return lazy(() => hide(F.n), (K) => {
    const S = F.S, P = K.J, hy = F.base ? P.hipL[1] : 0, mat = coatOf(K, { color: F.color }), at = (p) => [p[0] * S, (p[1] - hy) * S + F.base, p[2] * S]; menace(mat, m.color, { deep: 0.35, rim: 0.7 }); veil(m.tilt, [more, ...(id === 'cheonjang' ? J.wings : [])]);
    const head = new THREE.Group(); J.head.add(head); if (!B.at.held) { B.at.head = at(P.neck); J.head.position.set(...B.at.head); } const fit = [solid([0, hy, 0], S, F.base), solid(B.at.held ? [P.neck[0], 0.93, P.neck[2]] : P.neck, S)], bones = [J.trunk, head];
    J.arms.forEach((a, i) => { const s = i ? 'R' : 'L', u = far(P['sh' + s], P['el' + s]) * S, l = far(P['el' + s], P['ha' + s]) * S; a.u.position.set(...at(P['sh' + s])); a.l.position.y = -u; fit.push(limb(P['sh' + s], P['el' + s], S, u), limb(P['el' + s], P['ha' + s], S, l)); bones.push(a.u, a.l); });
    for (const [i, s] of ['L', 'R'].entries()) { const l = J.legs[i]; if (l) { l.u.position.x = P['hip' + s][0] * S; fit.push(limb(P['hip' + s], P['kn' + s], S, 0.42), limb(P['kn' + s], P['ft' + s], S, 0.42)); bones.push(l.u, l.l); } else { fit.push(solid([0, hy, 0], S, F.base), solid([0, hy, 0], S, F.base)); bones.push(J.trunk, J.trunk); } }
    if (B.gear) { const w = shape(B.gear, m.mat, J.arms[1].l, { line: 0.014 }); w.position.y = 0.42 - far(P.elR, P.haR) * S; } wrap(K, bones, fit, m.tilt, mat, 0.006, 3.4);
    return () => { head.scale.setScalar(J.head.visible ? 1 : 0.001); mat.emissive.copy(m.mat.emissive); mat.emissiveMap = m.flash > 0 ? null : K.map; };
  });
}
