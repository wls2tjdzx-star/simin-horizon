// 큰 보스에게 입히는 자료실 모델. 옛 몸은 셈(맞는 자리, 입, 손)의 뼈대로 그대로 두고 화면에서만 감춘 뒤, 그 관절의 돌림을 모델의 뼈에 옮긴다.
import * as THREE from '../vendor/three.module.min.js';
import { pet, puppet, stripes, dye, cut, still } from './puppet.js';
import { hide, coatOf, limb, solid, wrap } from './skin.js';
import { toon, ink, outline, shape, clamp } from './util.js';

const PI = Math.PI, sin = Math.sin, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), W = V();
/** 옛 몸을 감춘다. 남길 것(keep)과 그 아래는 그대로. 켜고 끄는 셈(visible)은 건드리지 않는다. */
export function veil(o, keep = []) { if (!o || keep.includes(o) || (o.isMesh && keep.includes(o.material))) return; if (o.isMesh) o.layers.disableAll(); for (const c of o.children) veil(c, keep); }
/** 눈에 띄면 모델을 불러오고, 다 되면 make가 돌려준 몰이꾼을 부른다. 못 불러오면 옛 몸으로 싸운다. */
function lazy(load, make) { let st = 0, f = null; return (on, ...a) => { if (f) return f(...a); if (!st && on) { st = 1; load().then((H) => { f = make(H); }).catch((e) => { console.warn('옷', e?.message); }); } }; }
const coat = (color = '#ffffff') => { const m = toon(color, { vertexColors: true, side: THREE.DoubleSide, emissive: '#000000' }); m.userData.plain = true; return m; }, glow = (m, src) => { if (src) { m.emissive.copy(src.emissive); m.emissiveIntensity = src.emissiveIntensity ?? 1; } };

// ---- 네발짐승 ----
const LEG = (s, front) => { const p = (s < 0 ? 'Left' : 'Right') + (front ? 'Front' : 'Hind'); return front ? [p + 'UpLeg', p + 'Elbow', p + 'Foot'] : [p + 'UpLeg', p + 'Leg', p + 'Foot']; };
/** 옛 다리(넓적다리 a, 종아리 k)의 돌림을 옮긴다. */
const step = (q, legs, gain = 1) => { for (const l of legs) { const [u, k, f] = l.n, x = l.a.rotation.x * gain, y = l.k ? l.k.rotation.x * gain : 0; q.turn(u, -x); if (y) q.turn(k, -y); q.turn(f, (x + y) * 0.85); } };
/** 가장 낮은 발을 땅(세계 높이 y)에 맞춘다. */
const plant = (q, feet, rest, y, S, k = 1) => { q.g.updateWorldMatrix(true, true); let low = 1e9; for (const n of feet) low = Math.min(low, q.b[n].matrixWorld.elements[13]); q.g.position.y += ((y + rest * q.k * S - low) / S) * k; };
const FEET = ['LeftFrontFoot', 'RightFrontFoot', 'LeftHindFoot', 'RightHindFoot'];

/** 구미호의 큰 여우, 불가사리의 큰 코끼리. */
export function dressBeast({ id, G, body, T, H, legs, mats, spikes, bare, b, root }) {
  const fox = id === 'gu', K = fox ? 15.5 : 3.75, L = legs.map((l) => ({ a: l.g, k: l.k, n: LEG(l.g.position.x, l.front) })); let q = null;
  return lazy(() => pet(fox ? 'fox' : 'elephant'), (M) => {
    q = puppet(M, { k: K, dye: { pal: fox ? { ba5b29: '#f4f1ee', e4dac5: '#ffffff', '32271e': '#c8342c', d9c6a6: '#d8564a', '8a4925': '#e9dfe0', '5b3721': '#e6d2d2' } : { '8b8378': '#59626c', c2b39b: '#3d444d', '39362f': '#1a1d22', e9ddc3: '#d8c8a0' } } });
    for (const o of [...bare, ...legs.map((l) => l.g)]) veil(o); veil(body, spikes); body.add(q.g); q.g.position.z = fox ? -0.4 : -1.2; q.play('Idle'); if (fox) q.b.Tail.scale.setScalar(0.01); else b.burn?.(q.mat, 1.9); const zero = q.g.position.y, foot = fox ? 0.04 : 0.16;
    return (t, dt) => {
      glow(q.mat, mats[0]); q.g.rotation.set(T.rotation.x, 0, T.rotation.z); q.play('Idle', b.alive ? 1 : 0.1); step(q, L);
      const hx = H.rotation.x + T.rotation.x * 0.4; q.turn('Neck', -hx * 0.55, H.rotation.y * 0.5).turn('Head', -hx * 0.45, H.rotation.y * 0.5).turn('Jaw', b.mouth * (fox ? 0.6 : 0.4)); if (b.wake < 0.5) q.turn('Neck', 0.5 * (1 - b.wake));
      if (!fox) { const u = b.mouth; q.turn('Trunk', -1.1 * u + 0.08 * sin(t * 1.6), 0.1 * sin(t * 1.1)).turn('TrunkMid', -0.9 * u + 0.1 * sin(t * 1.6 - 0.8)).turn('TrunkTip', -0.7 * u).turn('LeftEar', 0, 0.35 * u + 0.12 * sin(t * 2.2)).turn('RightEar', 0, -0.35 * u - 0.12 * sin(t * 2.2)).turn('Tail', 0, 0.3 * sin(t * 2)); } else q.turn('LeftEar', 0.3 * b.mouth).turn('RightEar', 0.3 * b.mouth);
      q.tick(dt); if ((b.over ?? 0) < 0.02) plant(q, FEET, foot, b.pos.y, G); else q.g.position.y += (zero - q.g.position.y) * Math.min(1, dt * 5);
    };
  });
}

/** 백호: 줄무늬 흰 범. 현무: 바다거북의 몸(감은 뱀과 얼음은 그대로). 주작: 금빛 깃을 두른 붉은 새. */
export function dressLord(beast, o) {
  const { b, T, M } = o;
  if (beast === 'baek') return lazy(() => pet('cat'), (H) => {
    const q = puppet(H, { k: 15.5, lines: stripes('#1d2129'), dye: { pal: { d6d2c7: '#ffffff', 927961: '#eef2f8', c69a98: '#f0b8c4', '608a9c': '#5fe0ff', '85adb9': '#9ff0ff' } } }), L = o.legs.map((l) => ({ a: l.a, k: l.k, n: LEG(l.a.position.x, l.front) })); veil(T, [o.fan]); T.parent.add(q.g); q.play('Idle'); const zero = q.g.position.y;
    return (t, dt) => { glow(q.mat, M); q.mat.color.copy(M.color); q.g.rotation.set(T.rotation.x, 0, T.rotation.z); step(q, L, 0.9); q.turn('Neck', -o.H.rotation.x * 0.6, o.H.rotation.y * 0.5).turn('Head', -o.H.rotation.x * 0.4, o.H.rotation.y * 0.5).turn('Jaw', -o.jaw.rotation.x * 0.8).turn('Tail', -0.9, o.tail[1].rotation.y * 1.5).turn('TailTip', 0.5, o.tail[3].rotation.y * 2); q.play('Idle', b.alive ? 1 : 0.1); q.tick(dt); const s = T.parent.scale.x; if (b.over < 0.02) plant(q, FEET, 0.03, b.pos.y, s); else q.g.position.y += (zero + T.position.y * 0.5 - q.g.position.y) * Math.min(1, dt * 5); };
  });
  if (beast === 'hyeon') return lazy(() => pet('sea-turtle'), (H) => {
    const K = 5.6, q = puppet(H, { k: K, y: -0.42 * K, dye: { pal: { '566044': '#3b5c78', '505b3e': '#2f4a63', '535e43': '#375672', a7aa7a: '#7fa8c4', b2b17c: '#8fb8d0', e3dfb3: '#cdbf88', d7d3ad: '#c4b884', c5ad5e: '#e8c84e' } } }); veil(T, [o.ice]); T.add(q.g); q.play('Swim');
    return (t, dt) => { glow(q.mat, M); const v = Math.hypot(b.vel.x, b.vel.z), tuck = Math.max(b.tuck, b.rest), s = Math.max(0.05, 1 - tuck); q.play('Swim', b.alive ? 0.35 + Math.min(1.4, v * 0.12) : 0); for (const n of ['LeftFore', 'RightFore', 'LeftHind', 'RightHind', 'Neck']) q.b[n].scale.setScalar(s); q.turn('Neck', -o.nk.rotation.x - 0.25, o.nk.rotation.y).turn('Head', 0.2).turn('Jaw', -o.jaw.rotation.x); for (const [n, z] of [['Left', -1], ['Right', 1]]) q.turn(n + 'Fore', 0, 0, z * (0.3 + 0.8 * b.crouch)).turn(n + 'Hind', 0, 0, z * 0.25); q.tick(dt); };
  });
  if (beast === 'ju') return lazy(() => pet('parrot'), (H) => {
    const K = 9.4, C = { pal: { '4dac28': '#e23a1c', '2465b0': '#ffa62a', ce2d19: '#ff6a20', e6c923: '#ffd65a', '877057': '#e8b23a', '817566': '#ffcf4a', '443b2e': '#c8902a', e7e3d2: '#fff0c0' } }, hold = new THREE.Group(), q = puppet(H, { k: K, y: -0.55 * K, dye: C }), two = puppet(H, { k: K * 0.85, y: -0.55 * K * 0.85, dye: C, mat: q.mat, only: (n) => /Wing/.test(n) }); veil(T); T.add(hold); hold.add(q.g, two.g); q.g.position.z = 0.33 * K; two.g.position.z = 0.33 * K * 0.85 + 1.2; two.g.rotation.x = -0.5;
    // (봉황의 볏)
    { const g = new THREE.Group(), m = coat(); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32, l = 0.24 - Math.abs(i - 2) * 0.035; const c = new THREE.ConeGeometry(0.018, l, 5).translate(0, l / 2, 0), n = c.attributes.position.count, k = new Float32Array(n * 3), u = new THREE.Color(i % 2 ? '#ffd65a' : '#ff6a20'); for (let j = 0; j < n; j++) u.toArray(k, j * 3); c.setAttribute('color', new THREE.BufferAttribute(k, 3)); const e = shape(c, q.mat, g, { line: 0.006 }); e.rotation.set(-0.55, 0, a); } g.position.set(0, 0.2, 0); q.b.Head.add(g); void m; }
    return (t, dt) => {
      q.mat.color.copy(M.color); glow(q.mat, M); const r = b.rest, fold = Math.max(b.fold, r), f = b.flap, lie = 0.95 * (1 - r) * (1 - 0.6 * (b.over ?? 0)); hold.rotation.x = -lie;
      for (const [p, off, gain] of [[q, 0, 1], [two, 0.9, 0.9]]) { p.play(fold > 0.6 ? 'Idle (folded wings)' : 'Idle (open wings)', b.alive ? 1 : 0.1, 0.3); const s = 1 - fold; for (const [n, k] of [['Left', 1], ['Right', -1]]) p.turn(n + 'Wing', 0, 0, k * (sin(f - off) * 0.62 * gain - 0.35) * s).turn(n + 'WingElbow', 0, 0, k * sin(f - off - 0.7) * 0.35 * s).turn(n + 'WingTip', 0, 0, k * sin(f - off - 1.3) * 0.35 * s); }
      two.g.visible = b.gold > 0.03; two.g.scale.setScalar(Math.max(0.03, b.gold)); q.turn('Neck', -0.5 * lie - o.nk.rotation.x * 0.5, o.nk.rotation.y).turn('Head', -0.65 * lie - o.H.rotation.x * 0.5).turn('Jaw', -0.8 * b.mouth); for (const n of ['Left', 'Right']) q.turn(n + 'UpLeg', 0.9 * (1 - r)); q.tick(dt); if (two.g.visible) two.tick(dt);
    };
  });
  if (beast === 'cheong') return dragon({ name: 'crystal-dragon', K: 5, into: o.H, jaw: o.jaw, at: [0, -0.1, 0.75], tilt: 0.12, keep: [], src: M, dye: { '829dc0': '#2fa08c', '8ceaff': '#bff6ea', '1f3a44': '#f0c44a', a4d4ff: '#d8efe4', ccf2ff: '#f4fbf6', dcf2ff: '#ffffff' }, crown: o.crown });
}
/** 용의 머리와 턱만 떼어 긴 몸 앞에 얹는다. */
function dragon({ name, K, into, jaw, at, tilt = 0, keep, src, dye: pal, crown }) {
  return lazy(() => pet(name), (H) => {
    const g = dye(H, { pal, lines: false }), mat = coat(), bone = (n) => { const m = H.inv[H.names.indexOf(n)].clone().invert(); return [m.elements[12], m.elements[13], m.elements[14]]; }, hd = bone('Head'), jw = bone('Jaw'), head = still(H, cut(H, g, (n) => n === 'Head' || /Ear|Horn/.test(n)), hd, K), chin = still(H, cut(H, g, (n) => n === 'Jaw'), jw, K); veil(into, [crown, ...keep].filter(Boolean));
    const a = new THREE.Group(), c = new THREE.Group(); a.position.set(...at); a.rotation.x = tilt; into.add(a); shape(head, mat, a, { line: 0.05 }); c.position.set(-(jw[0] - hd[0]) * K, (jw[1] - hd[1]) * K, -(jw[2] - hd[2]) * K); a.add(c); shape(chin, mat, c, { line: 0.05 }); return () => { glow(mat, src); c.rotation.x = jaw.rotation.x; };
  });
}
export const dressImugi = (o) => dragon({ name: 'red-fire-dragon', K: 7.6, into: o.root, jaw: o.jaw, at: [0, -0.1, 0.9], tilt: 0.1, keep: o.keep, src: o.src, dye: { a0383d: '#2f8f88', c47a3c: '#ecdcae', '93373a': '#24706e', b04a4d: '#3fa89c', '2c1615': '#f1e2b8', '2a2321': '#e8d6a0', f2641c: '#ffb84a', '7c2533': '#1b4f58', ffde6a: '#ffe27a' } });

/** 수장룡: 목 긴 바다용. 목은 옛 목의 굽이를 모아 그대로 따라간다. */
export const dressSaur = ({ m, tilt, neck, H, jaw, tail, flips, spikes, src }) => lazy(() => pet('plesiosaurus'), (P) => {
  const K = 11, q = puppet(P, { k: K, y: -0.36 * K, stretch: { Neck2: 1.8, Neck3: 2, Neck4: 2.2, Head: 2 }, dye: { pal: { '84868a': '#2b6d86', f8f1e6: '#d6ece2', '4a4e54': '#16414f' } } }); veil(tilt, spikes); tilt.add(q.g); q.g.position.z = -2; q.play('Swim'); const N = neck.length, part = ['Neck1', 'Neck2', 'Neck3', 'Neck4'];
  return (t, dt) => { glow(q.mat, src); q.play('Swim', m.alive ? 0.5 + Math.min(1.6, (m.speed ?? 0) * 0.08) : 0.05); const s = part.map(() => [0, 0]); neck.forEach((n, i) => { const k = s[Math.min(3, Math.floor((i / N) * 4))]; k[0] += n.rotation.x; k[1] += n.rotation.y; }); part.forEach((n, i) => q.turn(n, -s[i][0] + [0.12, 0.2, 0.05, 0][i], s[i][1])); q.turn('Head', -H.rotation.x - 0.1).turn('Jaw', -jaw.rotation.x); [0, 3, 6].forEach((j, i) => { let y = 0; for (let k = j; k < j + 3; k++) y += tail[k]?.rotation.y ?? 0; q.turn('Tail' + (i + 1), 0, y); }); q.tick(dt); };
});

/** 천년지네: 고대 노래기의 마디 하나를 떼어 서른 마디로 잇는다. */
export const dressCenti = ({ b, H, plates, rim, legL, legR, keep, shell }) => lazy(() => pet('arthropleura'), (P) => {
  const g = dye(P, { pal: { '6a4936': '#8a3420', d4be98: '#e8c070', af9c7c: '#a8482a', c79a64: '#f2c860', ecd7b0: '#f0dcb0' }, lines: false }), K = 9.6, leg = (n) => /Leg\d/.test(n), ring = still(P, cut(P, g, (n, c) => !leg(n) && c[2] > -0.16 && c[2] < 0.08), [0, 0.19, -0.04], [K, K, K * 0.98]), foot = still(P, cut(P, g, (n, c) => /^RightLeg\d/.test(n) && c[2] > -0.14 && c[2] < 0.07), [-0.13, 0.185, -0.035], K);
  plates.geometry = ring; rim.geometry = outline(new THREE.Mesh(ring), 0.09).geometry; legL.geometry = legR.geometry = foot; const face = still(P, cut(P, g, (n, c) => !leg(n) && c[2] > 0.58), [0, 0.19, 0.72], [K * 1.05, K * 1.15, K * 1.15]); veil(H, keep); shape(face, shell, H, { line: 0.07 }); return () => {};
});

/** 뇌조: 벼락 깃의 큰 새. 노하면 머리 둘과 날개 한 쌍이 더 돋는다. */
export const dressNoe = ({ b, T, src }) => lazy(() => pet('crow'), (P) => {
  const K = 30, C = { pal: { '2c3147': '#2b4486', '2f3440': '#1c2c5c', '484c57': '#c8d8f8', '2d3245': '#345098', '433e5c': '#3c5cae', '4b4666': '#4a70c8', '2f334a': '#2b4486', '514c6e': '#e8c24a', '35364f': '#1a2850', '5e656f': '#f4c23a', '77746c': '#e0a030', '34364e': '#1a2850', '404465': '#5a80d8', '383d54': '#dfe8ff', '040405': '#fff27a' } }, make = (k, only) => puppet(P, { k: K * k, y: -0.19 * K * k, dye: C, mat, only }), crest = (q) => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const l = 0.11 - Math.abs(i - 2) * 0.014, c = new THREE.ConeGeometry(0.009, l, 5).translate(0, l / 2, 0), n = c.attributes.position.count, k = new Float32Array(n * 3), u = new THREE.Color(i % 2 ? '#ffe45a' : '#e8a82a'); for (let j = 0; j < n; j++) u.toArray(k, j * 3); c.setAttribute('color', new THREE.BufferAttribute(k, 3)); shape(c, mat, g, { line: 0.003 }).rotation.set(-1.05, 0, (i - 2) * 0.3); } g.position.set(0, 0.035, 0.01); q.b.Head.add(g); return q; };
  const mat = coat(), q = crest(make(1)), more = [-1, 1].map((s) => Object.assign(crest(make(0.85, (n) => /Neck|Head|Jaw/.test(n))), { s })), two = make(0.82, (n) => /Wing/.test(n)); veil(T); T.add(q.g, two.g, ...more.map((e) => e.g)); two.g.position.set(0, -0.2, 2.2);
  return (t, dt) => {
    glow(mat, src); const g = b.gold, fold = b.fold; mat.color.setRGB(1 + 0.3 * g, 1 - 0.05 * g, 1 + 0.4 * g); for (const p of [q, two, ...more]) { p.play('Fly', b.alive ? 0.55 + (b.flapV ?? 0) * 0.7 : 0.1); if (fold > 0.02) for (const [n, s] of [['Left', 1], ['Right', -1]]) p.turn(n + 'Wing', 0, s * 0.9 * fold, 0).turn(n + 'WingElbow', 0, s * 0.5 * fold, 0); }
    q.turn('Neck', 0.1 - b.lean * 0.4 - 0.25 * b.mouth, 0.12 * sin(t * 1.7)).turn('Jaw', 0.55 * b.mouth); for (const n of ['Left', 'Right']) q.turn(n + 'HindUpLeg', -1.3 * (b.claw ?? 0)); q.tick(dt); const on = g > 0.03; two.g.visible = on; if (on) { two.g.scale.setScalar(g); two.tick(dt); }
    for (const e of more) { e.g.visible = on; if (on) { e.g.scale.setScalar(g); e.g.position.set(e.s * 1.9, 0.1, -1.1); e.g.rotation.set(0.12, -e.s * 0.55, -e.s * 0.25); e.turn('Head', -0.2 * b.mouth, 0.15 * sin(t * 2 + e.s)).turn('Jaw', 0.55 * b.mouth); e.tick(dt); } }
  };
});

// ---- 사람 꼴 ----
/** 살에서 팔만 골라낸다(팔이 넷이 되는 도깨비왕). */
const only = (H, bones) => { const J = H.g.attributes.skinIndex, w = H.g.attributes.skinWeight, i = H.g.index.array, q = new THREE.BufferGeometry(), out = [], ok = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (bones.includes(J.getComponent(v, k))) s += w.getComponent(v, k); return s > 0.6; }; for (const k in H.g.attributes) q.setAttribute(k, H.g.attributes[k]); for (let f = 0; f < i.length; f += 3) if (ok(i[f]) && ok(i[f + 1]) && ok(i[f + 2])) out.push(i[f], i[f + 1], i[f + 2]); q.setIndex(out); return { ...H, g: q }; };
const far = (a, c) => V(...a).distanceTo(V(...c));

/** 도깨비왕: 뿔 난 거인의 살. 방망이와 푸른 불은 그대로. */
export const dressKing = ({ b, body, hip, chest, H, legs, arms, extra, club, keep, src }) => lazy(() => hide('king'), (K) => {
  const S = 9.8, P = K.J, hy = P.hipL[1], mat = coatOf(K), up = far(P.shR, P.elR) * S, low = far(P.elR, P.haR) * S, base = 3.75 - hip.position.y - chest.position.y; veil(body, [club, ...keep]);
  const at = (p) => [p[0] * S, (p[1] - hy) * S + base, p[2] * S]; H.position.set(...at(P.neck)); const fit = [solid([0, hy, 0], S, base), solid(P.neck, S)], J = [chest, H], arm = (a, s) => { a.k.position.y = -up; a.h.position.y = -low; return [limb(P['sh' + s], P['el' + s], S, up), limb(P['el' + s], P['ha' + s], S, low)]; };
  arms.forEach((a, i) => { const s = i ? 'R' : 'L'; a.g.position.set(...at(P['sh' + s])); fit.push(...arm(a, s)); J.push(a.g, a.k); }); legs.forEach((l, i) => { const s = i ? 'R' : 'L'; l.g.position.x = P['hip' + s][0] * S; fit.push(limb(P['hip' + s], P['kn' + s], S, 1.85), limb(P['kn' + s], P['ft' + s], S, 1.6)); J.push(l.g, l.k); }); wrap(K, J, fit, body, mat, 0.006, 11);
  const A = only(K, [2, 3, 4, 5]), dead = new THREE.Group(), J2 = [dead, dead], f2 = [new THREE.Matrix4(), new THREE.Matrix4()]; body.add(dead); extra.forEach((a, i) => { const s = i ? 'R' : 'L', p = at(P['sh' + s]); a.g.position.set(p[0] * 0.92, p[1] - 0.9, p[2] + 0.9); f2.push(...arm(a, s)); J2.push(a.g, a.k); }); for (let i = 0; i < 4; i++) { J2.push(dead); f2.push(new THREE.Matrix4()); } const w = wrap(A, J2, f2, body, mat, 0.006, 11);
  return () => { glow(mat, src); mat.emissiveMap = b.flash > 0.02 ? null : K.map; mat.color.setRGB(1.3 + 0.7 * b.gold, 1.3 - 0.45 * b.gold, 1.3 - 0.35 * b.gold); w.mesh.visible = w.rim.visible = b.gold > 0.05; };
});

/** 장길손: 붉은 수염의 산 거인. 옛 관절(엉덩이, 무릎, 어깨, 팔꿈치, 손목)을 그대로 잇는다. */
export const dressGiant = ({ b, root, T, H, legs, arms, keep, src, L }) => lazy(() => hide('giant'), (K) => {
  const S = 84, P = K.J, hy = P.hipL[1], mat = coatOf(K), g = K.g.clone(), si = K.g.attributes.skinIndex.clone(), sw = K.g.attributes.skinWeight.clone(), pos = g.attributes.position; g.setAttribute('skinIndex', si); g.setAttribute('skinWeight', sw);
  // 손목 아래는 손 관절(열째, 열한째)에 맡긴다
  for (const [s, el, hand] of [['L', 3, 10], ['R', 5, 11]]) { const e = V(...P['el' + s]), d = V(...P['ha' + s]).sub(e), l = d.length(); d.divideScalar(l); for (let i = 0; i < pos.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === el) w += sw.getComponent(i, k); if (w < 0.6) continue; const u = W.fromBufferAttribute(pos, i).sub(e).dot(d) / l, k = clamp((u - 0.8) / 0.22); if (k > 0.01) { si.setXYZW(i, el, hand, 0, 0); sw.setXYZW(i, 1 - k, k, 0, 0); } } }
  veil(root, keep); const base = 1, fit = [solid([0, hy, 0], S, base), solid(P.neck, S)], J = [T]; const n = new THREE.Group(); n.position.set(0, (P.neck[1] - hy) * S + base, P.neck[2] * S); T.add(n); J.push(n); const put = [n];
  for (const [i, s] of ['L', 'R'].entries()) { const a = arms[i]; fit.push(limb(P['sh' + s], P['el' + s], S, L.UPPER), limb(P['el' + s], P['ha' + s], S, L.FORE)); J.push(a.a, a.c); } for (const [i, s] of ['L', 'R'].entries()) { const l = legs[i]; fit.push(limb(P['hip' + s], P['kn' + s], S, L.THIGH), limb(P['kn' + s], P['ft' + s], S, L.SHIN + 2.5)); J.push(l.a, l.c); }
  const palm = (s) => { const d = V(...P['ha' + s]).sub(V(...P['el' + s])).normalize(); return new THREE.Matrix4().makeTranslation(0, 0, L.WRIST).multiply(new THREE.Matrix4().makeScale(S, S, S)).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(d, V(0, 0, -1)))).multiply(new THREE.Matrix4().makeTranslation(...P['ha' + s].map((x) => -x))); }; J.push(arms[0].g, arms[1].g); fit.push(palm('L'), palm('R'));
  wrap({ ...K, g }, J, fit, root, mat, 0.004, 110); const cool = new THREE.Color('#d6cfc0'), hot = new THREE.Color('#ff8a6a'); return () => { put[0].rotation.copy(H.rotation); mat.emissive.copy(src.emissive); mat.emissiveMap = b.flash > 0.02 ? null : K.map; mat.color.copy(cool).lerp(hot, (b.gold ?? 0) * 0.5); };
});

/** 지하와 천상의 보스들. gear는 손에 남길 옛 무기의 모양. */
const FIEND = {
  eoduk: { n: 'shade', S: 2.75, color: '#b8a8f0', base: 0 }, headless: { n: 'headless', S: 2, color: '#c8d0dc', base: 0.9 }, cheonjang: { n: 'guard', S: 2.3, color: '#fff6e4', base: 0.9, face: true },
  jangsan: { beast: true, n: 'lion', k: 1.2, pal: { 664530: '#ffffff', f0be73: '#e4e0ea', 825536: '#f4f2f8', b98650: '#cfc8d8', faebcf: '#3a3038', f4d7a2: '#2c242c', f1c783: '#d8d2e0', f3d094: '#d8d2e0', b8782c: '#ff3a3a', '3a2a22': '#1a1418' } },
  haetae: { beast: true, n: 'lion', k: 1.16, horn: true, pal: { 664530: '#d89a2a', f0be73: '#2f8a7a', 825536: '#e8b83a', b98650: '#226a60', faebcf: '#f0e8c8', f4d7a2: '#58b8a0', f1c783: '#3a9a88', f3d094: '#3a9a88', b8782c: '#ffde5a' } },
};
export function dressFiend(m, J, B, id, more) {
  const F = FIEND[id];
  if (id === 'yeomra') return lazy(() => hide('kinghead'), (K) => { const mat = coatOf(K), S = 1.02, g = new THREE.Group(), q = new THREE.Mesh(K.g, mat), r = new THREE.Mesh(K.g, ink(0.008)); void r; q.castShadow = true; g.add(q); g.scale.setScalar(S); g.position.set(0, -0.36, 0); veil(J.head); J.head.add(g); return () => { mat.emissive.copy(m.mat.emissive); mat.emissiveMap = m.flash > 0 ? null : K.map; }; });
  if (!F) return () => {};
  if (F.beast) return lazy(() => pet(F.n), (H) => {
    const q = puppet(H, { k: F.k, dye: { pal: F.pal } }), keep = [more], L = J.legs.map((a) => ({ a, n: LEG(a.position.x, a.position.z < 0) })); veil(m.tilt, keep); J.trunk.add(q.g); q.play('Idle'); if (F.horn) { const h = shape(new THREE.ConeGeometry(0.06, 0.42, 7).translate(0, 0.2, 0), toon('#ffe08a', { emissive: '#6a4a10' }), q.b.Head, { line: 0.012 }); h.position.set(0, 0.3, 0.12); h.rotation.x = 0.35; }
    return (t, dt) => { glow(q.mat, m.mat); q.play('Idle', m.alive ? 1 : 0.1); for (const l of L) { q.turn(l.n[0], -l.a.rotation.x * 0.95); if (l.a.position.z < 0) q.turn(l.n[1], -Math.max(0, l.a.rotation.x) * 0.5); else q.turn(l.n[1], Math.max(0, -l.a.rotation.x) * 0.4); } q.turn('Neck', -J.head.rotation.x * 0.5, J.head.rotation.y * 0.6).turn('Head', -J.head.rotation.x * 0.5, J.head.rotation.y * 0.4).turn('Jaw', -J.jaw.rotation.x * 0.8).turn('Tail', -0.3, J.tail.rotation.y * 1.4); q.tick(dt); };
  });
  return lazy(() => hide(F.n), (K) => {
    const S = F.S, P = K.J, hy = F.base ? P.hipL[1] : 0, mat = coatOf(K, { color: F.color }), at = (p) => [p[0] * S, (p[1] - hy) * S + F.base, p[2] * S]; veil(m.tilt, [more, ...(J.wings ?? []), ...(F.face ? [J.head] : [])]);
    const head = new THREE.Group(); J.head.add(head); if (!B.at.held) { B.at.head = at(P.neck); J.head.position.set(...B.at.head); } const fit = [solid([0, hy, 0], S, F.base), solid(B.at.held ? [P.neck[0], 0.93, P.neck[2]] : P.neck, S)], bones = [J.trunk, head];
    J.arms.forEach((a, i) => { const s = i ? 'R' : 'L', u = far(P['sh' + s], P['el' + s]) * S, l = far(P['el' + s], P['ha' + s]) * S; a.u.position.set(...at(P['sh' + s])); a.l.position.y = -u; fit.push(limb(P['sh' + s], P['el' + s], S, u), limb(P['el' + s], P['ha' + s], S, l)); bones.push(a.u, a.l); });
    for (const [i, s] of ['L', 'R'].entries()) { const l = J.legs[i]; if (l) { l.u.position.x = P['hip' + s][0] * S; fit.push(limb(P['hip' + s], P['kn' + s], S, 0.42), limb(P['kn' + s], P['ft' + s], S, 0.42)); bones.push(l.u, l.l); } else { fit.push(solid([0, hy, 0], S, F.base), solid([0, hy, 0], S, F.base)); bones.push(J.trunk, J.trunk); } }
    if (B.gear) { const w = shape(B.gear, m.mat, J.arms[1].l, { line: 0.014 }); w.position.y = 0.42 - far(P.elR, P.haR) * S; } wrap(K, bones, fit, m.tilt, mat, 0.006, 3.4);
    return () => { head.scale.setScalar(J.head.visible && !F.face ? 1 : 0.001); mat.emissive.copy(m.mat.emissive); mat.emissiveMap = m.flash > 0 ? null : K.map; };
  });
}
