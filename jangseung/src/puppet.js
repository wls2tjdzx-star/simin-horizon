// 꼭두각시: tools/puppet.mjs가 구운, 뼈대와 움직임을 지닌 모델. 앞은 -z로 돌려 세운다.
// 제 움직임(걷기, 뛰기, 헤엄)을 틀어 놓고, 싸우는 몸짓은 뼈를 조금 더 돌려 얹는다.
import * as THREE from '../vendor/three.module.min.js';
import { toon, ink, clamp } from './util.js';

const raw = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }, had = new Map(), E = new THREE.Euler(), Q = new THREE.Quaternion(), C = new THREE.Color(), lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
/** 모델을 한 번만 풀어 둔다. */
export function pet(name) {
  if (!had.has(name)) had.set(name, (async () => {
    const D = (await import(`../models/pet-${name}.js`)).default, g = new THREE.BufferGeometry(), q = raw(D.pos, Uint16Array), p = new Float32Array(D.n * 3); for (let i = 0; i < p.length; i++) p[i] = D.lo[i % 3] + (q[i] / 65535) * (D.hi[i % 3] - D.lo[i % 3]);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(raw(D.jo, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(raw(D.we, Uint8Array), 4, true)); if (D.uv) g.setAttribute('uv', new THREE.BufferAttribute(raw(D.uv, Uint16Array), 2, true)); const idx = raw(D.idx, Uint16Array); g.setIndex(new THREE.BufferAttribute(idx, 1));
    // (같은 자리의 점은 결을 함께 써야 먹선이 벌어지지 않는다)
    { const at = new Map(), who = new Uint32Array(D.n), sum = []; for (let i = 0; i < D.n; i++) { const k = `${q[i * 3] >> 5},${q[i * 3 + 1] >> 5},${q[i * 3 + 2] >> 5}`; if (!at.has(k)) { at.set(k, sum.length); sum.push(new THREE.Vector3()); } who[i] = at.get(k); } const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let f = 0; f < idx.length; f += 3) { a.fromArray(p, idx[f] * 3); b.fromArray(p, idx[f + 1] * 3).sub(a); c.fromArray(p, idx[f + 2] * 3).sub(a); b.cross(c); for (let k = 0; k < 3; k++) sum[who[idx[f + k]]].add(b); } const n = new Float32Array(D.n * 3); for (const v of sum) if (v.lengthSq() > 0) v.normalize(); else v.set(0, 1, 0); for (let i = 0; i < D.n; i++) sum[who[i]].toArray(n, i * 3); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }
    let map = null; if (D.img) { const img = new Image(); img.src = D.img; await img.decode(); map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; }
    const names = D.bones.map((b) => b[0].replace(/[^\w]/g, '_')), clips = {}; for (const [k, c] of Object.entries(D.clips)) { const T = [], times = (n) => Float32Array.from({ length: n }, (_, i) => (n < 2 ? 0 : (i / (n - 1)) * c.T)); for (const [b, v] of Object.entries(c.rot)) { const a = Float32Array.from(raw(v, Int16Array), (x) => x / 32767); T.push(new THREE.QuaternionKeyframeTrack(`${names[b]}.quaternion`, times(a.length / 4), a)); } for (const [b, v] of Object.entries(c.mov)) { const a = raw(v, Float32Array); T.push(new THREE.VectorKeyframeTrack(`${names[b]}.position`, times(a.length / 3), a)); } clips[k] = new THREE.AnimationClip(k, c.T, T); }
    const inv = raw(D.inv, Float32Array), col = raw(D.col, Uint8Array); return { name, g, map, names, bones: D.bones, base: D.base, clips, col, idx, p, q: D, lo: D.lo, hi: D.hi, inv: D.bones.map((_, i) => new THREE.Matrix4().fromArray(inv, i * 16)), dyed: new Map() };
  })().catch((e) => { had.delete(name); throw e; }));
  return had.get(name);
}
/** 물들이기. o: { pal: { 원래 빛깔: '자리 배수' }, fur, belly, eye, 그 밖의 이름 }. 적지 않은 빛깔은 그대로 둔다. auto면 밝기를 살려 바탕과 배로 나눈다. */
export function dye(H, o) {
  const key = JSON.stringify(o); if (H.dyed.has(key)) return H.dyed.get(key); const n = H.col.length / 3, out = new Float32Array(H.col.length), id = (i) => (H.col[i * 3] << 16) | (H.col[i * 3 + 1] << 8) | H.col[i * 3 + 2], map = new Map(Object.entries(o.pal ?? {}).map(([h, v]) => { const [name, k = 1] = String(v).split(' '); return [parseInt(h, 16), new THREE.Color(o[name] ?? name).multiplyScalar(+k)]; })), fur = o.auto && new THREE.Color(o.fur), belly = o.auto && new THREE.Color(o.belly);
  for (let i = 0; i < n; i++) { const h = id(i), m = map.get(h); if (m) C.copy(m); else { C.setHex(h); if (o.auto) { const l = lum(C) / o.auto; if (l > 1.3) C.copy(belly).multiplyScalar(clamp(l / 1.6, 0.8, 1.15)); else C.copy(fur).multiplyScalar(clamp(l, 0.3, 1.4)); } } if (o.gain) C.multiplyScalar(o.gain); C.toArray(out, i * 3); }
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight', 'uv']) if (H.g.attributes[k]) g.setAttribute(k, H.g.attributes[k]); g.setIndex(H.g.index); g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  // (줄무늬는 옆에서 비춘다. 머리에는 가는 무늬가 앉도록 자리를 따로 준다)
  if (o.lines) { const uv = new Float32Array(n * 2), h = H.hi[1] - H.lo[1], J = H.g.attributes.skinIndex, at = H.names.map((x) => /^(Head|Jaw|LeftEar|RightEar)$/.test(x)); for (let i = 0; i < n; i++) { const hd = at[J.getX(i)]; uv[i * 2] = hd ? 0.5 + ((H.p[i * 3] / (H.hi[0] - H.lo[0])) * 0.24) : (H.p[i * 3 + 2] - H.lo[2]) / (H.hi[2] - H.lo[2]); uv[i * 2 + 1] = hd ? 0.2 + (H.p[i * 3 + 1] - H.lo[1]) / h * 0.42 : (H.p[i * 3 + 1] - H.lo[1]) / h; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  H.dyed.set(key, g); return g;
}
/** 뼈 이름으로 살 한 도막만 도려낸다(머리만, 날개만, 마디 하나만). ok는 (뼈 이름, 세모 한가운데) → 쓸지. */
export function cut(H, g, ok) {
  const J = H.g.attributes.skinIndex, W = H.g.attributes.skinWeight, top = (v) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = W.getComponent(v, k); if (x > w) { w = x; b = J.getComponent(v, k); } } return b; }, out = [], c = [0, 0, 0]; for (let f = 0; f < H.idx.length; f += 3) { const t = [H.idx[f], H.idx[f + 1], H.idx[f + 2]]; for (let k = 0; k < 3; k++) c[k] = (H.p[t[0] * 3 + k] + H.p[t[1] * 3 + k] + H.p[t[2] * 3 + k]) / 3; const b = t.map(top); if (ok(H.names[b[0] === b[1] || b[0] === b[2] ? b[0] : b[1]], c)) out.push(...t); }
  const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(out); return q;
}
/** 도려낸 살을 게임의 앞(-z)으로 돌리고, at을 0으로 옮겨 k배 한 가만한 모양으로 만든다. */
export function still(H, g, at, k) {
  const used = new Map(), order = [], idx = [...g.index.array].map((v) => { if (!used.has(v)) { used.set(v, order.length); order.push(v); } return used.get(v); }), q = new THREE.BufferGeometry(), ks = Array.isArray(k) ? k : [k, k, k];
  for (const n of ['position', 'normal', 'color']) { const a = g.attributes[n], o = new Float32Array(order.length * 3); order.forEach((v, i) => { for (let j = 0; j < 3; j++) { let x = a.getComponent(v, j); if (n === 'position') x = (x - at[j]) * ks[j]; if (n !== 'color' && j !== 1) x = -x; o[i * 3 + j] = x; } }); q.setAttribute(n, new THREE.BufferAttribute(o, 3)); } q.setIndex(idx); return q;
}
/** 줄무늬 그림: 등에서 배로 내려오며 가늘어지는 붓 자국. */
const marks = new Map(); export function stripes(color = '#1c1614', n = 15) { const key = color + n; if (marks.has(key)) return marks.get(key); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 256); x.fillStyle = color; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * 512, w = 7 + ((i * 7) % 5), s = ((i * 13) % 7) - 3, d = 120 + ((i * 29) % 70); x.beginPath(); x.moveTo(u - w, 0); x.quadraticCurveTo(u - w + s * 4, d * 0.5, u + s * 3, d); x.quadraticCurveTo(u + w + s * 4, d * 0.5, u + w, 0); x.fill(); if (i % 2) { x.beginPath(); x.moveTo(u + s * 2 - 5, 256); x.lineTo(u + s * 2 + 1, 175); x.lineTo(u + s * 2 + 6, 256); x.fill(); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; marks.set(key, t); return t; }
/**
 * 꼭두각시 하나. o: { tall 키 또는 long 길이 또는 wide 너비, dye 물들이기, lines 줄무늬 그림, mat, line 먹선 굵기(키의 몫), glow }
 * 돌려주는 것: { g, b 뼈들, mesh, rim, mat, k 크기, play(이름, 빠르기, 섞는 참), tick(dt), turn(뼈, x, y, z) }
 */
export function puppet(H, o = {}) {
  const D = o.dye ? { ...o.dye, lines: Boolean(o.lines) } : { lines: Boolean(o.lines) }, geo = o.grow ? o.grow(dye(H, D)) : o.only ? cut(H, dye(H, D), o.only) : dye(H, D), mat = o.mat ?? (() => { const m = toon(o.color ?? '#ffffff', { map: o.lines ?? H.map, vertexColors: true, side: THREE.DoubleSide, emissive: '#000000' }); m.userData.plain = true; return m; })();
  const g = new THREE.Group(), base = new THREE.Group(), bones = H.bones.map(([, , t, r, s], i) => { const b = new THREE.Bone(); b.name = H.names[i]; b.position.set(...t); b.quaternion.set(...r); b.scale.set(...s); return b; }), b = {}; H.bones.forEach(([, p], i) => { (p < 0 ? base : bones[p]).add(bones[i]); b[H.names[i]] = bones[i]; }); for (const n in o.stretch ?? {}) b[n]?.position.multiplyScalar(o.stretch[n]); if (H.base) { base.matrix.fromArray(H.base); base.matrix.decompose(base.position, base.quaternion, base.scale); }
  const w = [0, 1, 2].map((k) => H.hi[k] - H.lo[k]), k = o.k ?? (o.long ? o.long / w[2] : o.wide ? o.wide / w[0] : (o.tall ?? 1) / w[1]), sk = new THREE.Skeleton(bones, H.inv), I = new THREE.Matrix4(), put = (m) => { const q = new THREE.SkinnedMesh(geo, m); q.bindMode = 'detached'; q.bind(sk, I); base.add(q); return q; };
  // (뼈의 세계 자리를 그대로 쓰므로, 살갗은 어디에 붙어 있든 같다)
  const mesh = put(mat), rim = put(ink(+((o.line ?? 0.011) * Math.max(w[1], w[2] * 0.5)).toFixed(4))); mesh.castShadow = true; for (const q of [mesh, rim]) { q.matrixAutoUpdate = false; q.updateMatrixWorld = function () { this.matrixWorld.copy(top.matrixWorld); this.bindMatrixInverse.copy(this.matrixWorld).invert(); }; }
  const top = new THREE.Group(); top.rotation.y = Math.PI; top.scale.setScalar(k); top.position.y = o.y ?? -H.lo[1] * k; top.add(base); g.add(top); mesh.boundingSphere = rim.boundingSphere = new THREE.Sphere(new THREE.Vector3((H.lo[0] + H.hi[0]) / 2, (H.lo[1] + H.hi[1]) / 2, (H.lo[2] + H.hi[2]) / 2), Math.hypot(...w) * 0.8);
  const mixer = new THREE.AnimationMixer(base), acts = {}; let now = null; const rest = bones.map((q) => [q.quaternion.clone(), q.position.clone()]), more = [];
  const me = {
    g, top, b, mesh, rim, mat, k, H, mixer, bones,
    play(name, rate = 1, fade = 0.18, once = false) { const c = H.clips[name]; if (!c) return null; const a = (acts[name] ??= mixer.clipAction(c)); a.timeScale = rate; if (now === a) return a; a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once; if (now) a.crossFadeFrom(now, fade, false); a.play(); a.timeScale = rate; now = a; return a; },
    /** 이번 그림에서만 뼈를 더 돌린다. 제 어미 기준. */
    turn(name, x = 0, y = 0, z = 0) { const q = b[name]; if (q && (x || y || z)) more.push(q, x, y, z); return me; },
    tick(dt) { for (let i = 0; i < bones.length; i++) { bones[i].quaternion.copy(rest[i][0]); bones[i].position.copy(rest[i][1]); } mixer.update(dt); for (let i = 0; i < more.length; i += 4) { spin(more[i], more[i + 1], more[i + 2], more[i + 3]); } more.length = 0; },
  };
  // 뼈마다 제 축이 달라서, 모델이 선 자리의 축(x 오른쪽, y 위, z 앞)으로 돌린다: q' = 어미⁻¹ · R · 어미 · q
  const pq = new THREE.Quaternion(), inv = new THREE.Quaternion(); function spin(q, x, y, z) { pq.identity(); for (let p = q.parent; p && p !== base; p = p.parent) pq.premultiply(p.quaternion); inv.copy(pq).invert(); Q.setFromEuler(E.set(x, y, z, 'YXZ')); q.quaternion.premultiply(pq).premultiply(Q).premultiply(inv); }
  return me;
}
