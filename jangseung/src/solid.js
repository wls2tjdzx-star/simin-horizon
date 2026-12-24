// 단단한 것들: 바위, 나무, 집이 몸을 막는다. 위에 올라설 수도 있고, 머리를 부딪히기도 한다.
// 조각마다 높이 여섯 군데의 단면을 재 두고, 그 사이는 곧게 이어서 본다. 모서리가 없는 것은 둥글게 친다. 처음 가까이 갔을 때 한 번만 잰다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from './util.js';

const CUTS = [0.004, 0.25, 0.5, 0.72, 0.88, 0.996], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

/** 모양 하나를 높이 여섯 군데에서 잘라 폭을 잰다. M: 자리잡는 행렬. */
function slice(geo, M, soft = false) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, V = new Float32Array(p.count * 3); let y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).applyMatrix4(M); V[i * 3] = A.x; V[i * 3 + 1] = A.y; V[i * 3 + 2] = A.z; y0 = Math.min(y0, A.y); y1 = Math.max(y1, A.y); }
  const L = []; let corner = 0; for (const c of CUTS) {
    const y = y0 + (y1 - y0) * c; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const P = [], at = (x, z) => { P.push(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    for (let i = 0; i < n; i += 3) for (let e = 0; e < 3; e++) { const a = 3 * (ix ? ix.getX(i + e) : i + e), b = 3 * (ix ? ix.getX(i + (e + 1) % 3) : i + (e + 1) % 3), ya = V[a + 1], yb = V[b + 1]; if ((ya - y) * (yb - y) > 0 || ya === yb) continue; const k = (y - ya) / (yb - ya); at(V[a] + (V[b] - V[a]) * k, V[a + 2] + (V[b + 2] - V[a + 2]) * k); }
    if (x1 >= x0 + 0.04 && z1 >= z0 + 0.04) for (let i = 0; i < P.length; i += 2) corner = Math.max(corner, ((P[i] - (x0 + x1) / 2) / (x1 - x0)) ** 2 * 4 + ((P[i + 1] - (z0 + z1) / 2) / (z1 - z0)) ** 2 * 4);
    if (x1 >= x0) L.push({ y, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2, d: (z1 - z0) / 2 });
  }
  if (L.length < 2) return null; const w = Math.max(...L.map((q) => q.w)), d = Math.max(...L.map((q) => q.d)); if (Math.max(w, d, (y1 - y0) / 2) < 0.24) return null; // (작은 장식은 걸리지 않는다)
  return { round: corner > 0 && corner < 1.5, soft, flat: L.length > 4 && Math.min(L.at(-2).w, L.at(-2).d) > 2.4, y0: L[0].y, y1: L.at(-1).y, L, far: Math.max(...L.map((q) => Math.hypot(q.x, q.z) + Math.max(q.w, q.d))) };
}

// ---- 한 덩이로 녹여 붙인 모양을 도로 조각낸다 ----
const cutUp = new WeakMap(), piece = (p, T) => { const a = new Float32Array(T.length * 9); T.forEach((t, k) => { for (let e = 0; e < 3; e++) for (let c = 0; c < 3; c++) a[k * 9 + e * 3 + c] = p.getComponent(t[e], c); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; };
/** 가운데가 비었나 (문틀, 다리처럼). 허리께를 잘라 한가운데가 속인지 본다. */
function hollow(p, T, lo, hi) {
  for (const f of [0.3, 0.55]) { const y = lo.y + (hi.y - lo.y) * f, S = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const t of T) { const c = []; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], ya = p.getY(a) - y, yb = p.getY(b) - y; if (ya * yb > 0 || ya === yb) continue; const k = ya / (ya - yb); c.push([p.getX(a) + (p.getX(b) - p.getX(a)) * k, p.getZ(a) + (p.getZ(b) - p.getZ(a)) * k]); } if (c.length < 2) continue; S.push(c); for (const [x, z] of c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
    if (!S.length) continue; const cx = (x0 + x1) / 2 + 0.013, cz = (z0 + z1) / 2 + 0.017; let n = 0; for (const [a, b] of S) if ((a[1] > cz) !== (b[1] > cz) && a[0] + (b[0] - a[0]) * (cz - a[1]) / (b[1] - a[1]) > cx) n++; if (n % 2 === 0) return true; } return false;
}
function shards(geo) {
  if (cutUp.has(geo)) return cutUp.get(geo); const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, up = [], ids = new Map(), at = new Int32Array(p.count), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; let v = ids.get(k); if (v === undefined) { ids.set(k, v = up.length); up.push(v); } at[i] = v; }
  const T = []; for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((e) => (ix ? ix.getX(i + e) : i + e)); T.push(t); up[find(at[t[0]])] = find(at[t[1]]); up[find(at[t[1]])] = find(at[t[2]]); }
  const heap = new Map(), out = []; for (const t of T) { const k = find(at[t[0]]); (heap.get(k) ?? heap.set(k, []).get(k)).push(t); }
  for (const L of heap.values()) { const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const t of L) for (const i of t) { A.fromBufferAttribute(p, i); lo.min(A); hi.max(A); } B.copy(hi).sub(lo); const big = Math.max(B.x, B.z); if (big < 2 || L.length < 24 || !hollow(p, L, lo, hi)) { out.push(piece(p, L)); continue; }
    const s = Math.max(0.9, big / 7), box = new Map(); for (const t of L) { C.set(0, 0, 0); for (const i of t) C.add(A.fromBufferAttribute(p, i)); const k = [C.x, C.y, C.z].map((v) => Math.floor(v / 3 / s)).join(); (box.get(k) ?? box.set(k, []).get(k)).push(t); } for (const Q of box.values()) out.push(piece(p, Q)); }
  cutUp.set(geo, out); return out;
}

/** 물건 하나를 재어 둔다: 제 집의 좌표(돌아선 만큼 되돌린)로 적는다. */
function measure(it) {
  const parts = [], M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = { c: 1, s: 0, x: it.x, z: it.z, parts, far: 0 }, add = (geo, m, soft) => { const q = slice(geo, m, soft); if (q) { parts.push(q); S.far = Math.max(S.far, q.far); } };
  if (it.prop) { const q = it.prop; T.makeTranslation(-it.x, 0, -it.z).multiply(q.m); for (const s of shards(q.I.geometry)) add(s, T); return S; }
  if (it.root) {
    const g = it.root; S.c = Math.cos(g.rotation.y); S.s = Math.sin(g.rotation.y); S.at = g.position.y; const G = new THREE.Matrix4().makeRotationY(-g.rotation.y).multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0), g.quaternion, g.scale)).premultiply(T.makeTranslation(0, g.position.y, 0));
    const walk = (o, K) => { if (!o.visible && o !== g || o.userData.air) return; if (o.isMesh) { const m = o.material; if (!m.isShaderMaterial && !m.transparent && m.blending !== THREE.AdditiveBlending && !o.isInstancedMesh) for (const s of shards(o.geometry)) add(s, K); } for (const c of o.children) { if (o.isMesh && c.isMesh) continue; /* (먹선) */ c.updateMatrix(); walk(c, K.clone().multiply(c.matrix)); } }; walk(g, G); return S;
  }
  if (it.S) add(it.S.geo, M.makeTranslation(-it.x, 0, -it.z).multiply(it.S.list[it.k]));
  else if (it.parts) { T.makeTranslation(-it.x, 0, -it.z); for (const p of it.parts) { const leaf = /hedron/.test(p.m.geometry.type); if (!leaf && /Buffer/.test(p.m.geometry.type)) continue; add(p.m.geometry, M.multiplyMatrices(T, p.at), leaf); } }
  else { const g = it.g; S.c = Math.cos(g.rotation.y); S.s = Math.sin(g.rotation.y); const G = new THREE.Matrix4().makeRotationY(-g.rotation.y).multiply(new THREE.Matrix4().compose(new THREE.Vector3(), g.quaternion, g.scale)); G.premultiply(T.makeTranslation(0, g.position.y, 0)); for (const { m, p, q } of it.pieces) { const at = new THREE.Matrix4().compose(p, q, m.scale); if (m.isMesh) add(m.geometry, M.multiplyMatrices(G, at)); else m.traverse((o) => { if (!o.isMesh || o.parent.isMesh) return; const K = new THREE.Matrix4(); for (let u = o; u !== m; u = u.parent) { u.updateMatrix(); K.premultiply(u.matrix); } add(o.geometry, M.multiplyMatrices(G, at).multiply(K)); }); } }
  return S;
}

/** 그 자리 위아래로 어디부터 어디까지 차 있나. 비었으면 null. */
const HL = { lo: 0, hi: 0 };
function span(q, x, z) {
  let lo = 1e9, hi = -1e9; for (let i = 0; i < q.L.length - 1; i++) {
    const a = q.L[i], b = q.L[i + 1]; let t0 = 0, t1 = 1;
    if (q.round) { t0 = 2; t1 = -1; for (let k = 0; k <= 6; k++) { const t = k / 6, w = a.w + (b.w - a.w) * t + 0.03, d = a.d + (b.d - a.d) * t + 0.03, u = (x - a.x - (b.x - a.x) * t) / w, v = (z - a.z - (b.z - a.z) * t) / d; if (u * u + v * v <= 1) { t0 = Math.min(t0, t); t1 = Math.max(t1, t); } } }
    else for (const [c0, c1, h0, h1, l] of [[a.x, b.x, a.w, b.w, x], [a.z, b.z, a.d, b.d, z]]) for (const s of [1, -1]) { const m = s * (l - c0) - h0 - 0.04, k = -s * (c1 - c0) - (h1 - h0); /* m + k·t <= 0 */ if (Math.abs(k) < 1e-6) { if (m > 0) t1 = -1; } else if (k > 0) t1 = Math.min(t1, -m / k); else t0 = Math.max(t0, -m / k); }
    if (t1 >= t0) { lo = Math.min(lo, a.y + (b.y - a.y) * t0); hi = Math.max(hi, a.y + (b.y - a.y) * t1); }
  }
  if (hi < lo) return null; HL.lo = lo; HL.hi = hi; return HL;
}
/** 높이 y에서의 단면. */
const CUT = { x: 0, z: 0, w: 0, d: 0 };
function cut(q, y) { let i = 0; while (i < q.L.length - 2 && y > q.L[i + 1].y) i++; const a = q.L[i], b = q.L[i + 1], k = clamp((y - a.y) / (b.y - a.y || 1)); for (const n of ['x', 'z', 'w', 'd']) CUT[n] = a[n] + (b[n] - a[n]) * k; return CUT; }

/** get(): [{ ruins, crags, x, z }] 지금 지어진 땅들과 그 자리. */
export function createSolid(get) {
  let extra = []; const known = new WeakMap(); const wide = new Map(), reachOf = (A, L) => { let r = wide.get(A); if (r === undefined) wide.set(A, r = L.reduce((m, q) => Math.max(m, Math.hypot(q.x, q.z) + q.r), 0)); return r; };
  const hard = (it) => it.alive && (it.stuff !== 'leaf' || it.name === '버섯갓' || it.name === '덤불' && it.r > 0.5);
  /** 정해진 자리의 것들: 문, 제단, 궤짝, 궁궐([모둠, 자리 x, 자리 z, 이름])과 굴의 돌들({ props, x }). 셈마다 새로 받는다. */
  const bring = (L) => { extra = L; };
  const others = (x, z, R, f) => { for (const e of extra) {
    if (e.props) { for (const q of e.props) { if (q.hp <= 0 || q.I.geometry.userData.soft || Math.abs(q.x - x) > R + 9 || Math.abs(q.z - z) > R + 9) continue; let it = known.get(q); if (!it) { known.set(q, it = { prop: q, fixed: true, name: '돌', stuff: 'stone', x: q.x - e.x, z: q.z, get alive() { return q.hp > 0; } }); it.solid = measure(it); it.r = it.solid.far; } if (Math.hypot(q.x - x, q.z - z) < R + it.r) f(it, e.x, 0); } continue; }
    const [g, ax, az, name] = e; if (!g.visible) continue; const d = Math.hypot(g.position.x + ax - x, g.position.z + az - z); if (d > R + 50) continue; let it = known.get(g); if (!it) known.set(g, it = { root: g, fixed: true, alive: true, name, stuff: 'stone', r: 50 }); if (!it.solid || it.x !== g.position.x || it.z !== g.position.z || Math.abs(it.turn - g.rotation.y) > 0.01) { it.x = g.position.x; it.z = g.position.z; it.turn = g.rotation.y; it.solid = measure(it); it.r = it.solid.far; }
    const S = it.solid, dy = g.position.y - S.at; if (Math.abs(dy) > 0.05) { S.at += dy; for (const q of S.parts) { q.y0 += dy; q.y1 += dy; for (const l of q.L) l.y += dy; } } if (d < R + it.r) f(it, ax, az);
  } };
  /** 가까이 있는 단단한 것들. f(it, 땅의 x, 땅의 z) */
  const near = (x, z, R, f) => { others(x, z, R, f); for (const { ruins, crags, x: a, z: b } of get()) { const X = x - a, Z = z - b, d = Math.hypot(X, Z); if (ruins && d < reachOf(ruins, ruins.list) + R) { ruins.spots.near(X, Z, R, (it) => { if (hard(it)) f(it, a, b); }); for (const it of ruins.shards) if (it.alive && Math.hypot(it.x - X, it.z - Z) < R + it.r) f(it, a, b); } if (crags && d < reachOf(crags, crags.items) + R) crags.spots.near(X, Z, R, (it) => { if (hard(it)) f(it, a, b); }); } };
  const shapeOf = (it) => { if (it.shard) { const y = it.g.position.y; return { c: 1, s: 0, x: it.x, z: it.z, far: 1.2, parts: [{ round: true, y0: y, y1: y + 4 * it.g.scale.y, far: 1.2, L: [{ y, x: 0, z: 0, w: 1, d: 1 }, { y: y + 4 * it.g.scale.y, x: 0, z: 0, w: 0.1, d: 0.1 }] }] }; } return it.solid ??= measure(it); };
  const out = { hit: null, x: 0, z: 0, deck: -99, on: null, head: 1e9 };
  /**
   * p에 선 몸(둘레 R, 키 H)을 밀어낸다. was: 바로 전의 높이. step: 이만큼은 그냥 올라선다.
   * 돌려주는 것: hit 부딪힌 것, x·z 밀린 쪽, deck 발밑의 윗면, on 딛은 것, head 머리 위의 아랫면.
   */
  function push(p, R = 0.45, H = 1.75, { was = p.y, step = 0.6, soft = false, stand = true, leaf = false } = {}) {
    out.hit = out.on = null; out.x = out.z = 0; out.deck = -99; out.head = 1e9; let px = 0, pz = 0;
    near(p.x, p.z, 3.5 + R, (it, ax, az) => {
      const S = shapeOf(it), gx = p.x - ax - S.x, gz = p.z - az - S.z; if (Math.hypot(gx, gz) > S.far + R) return;
      for (const q of S.parts) {
        if (p.y >= q.y1 + 3 || p.y + H <= q.y0 && was + H <= q.y0 - 2 || q.soft && !soft && !leaf) continue; const dx = p.x - ax - S.x, dz = p.z - az - S.z, x = dx * S.c - dz * S.s, z = dx * S.s + dz * S.c; if (Math.hypot(x, z) > q.far + R) continue;
        const v = span(q, x, z); if (v) { const top = v.hi - (q.soft ? 0.35 : 0); if (top <= was + (q.flat ? Math.max(step, 0.95) : step)) { /* (넓은 단은 성큼 올라선다) */ if (stand && (!q.soft || soft) && top > out.deck) { out.deck = top; out.on = it; } continue; } if (v.lo >= was + H - 0.35) { out.head = Math.min(out.head, v.lo); continue; } }
        if (q.soft && !leaf || q.y1 <= p.y + (q.flat ? Math.max(step, 0.95) : step) || q.y0 >= p.y + H) continue;
        for (const y of [p.y + step, p.y + (step + H) / 2, p.y + H]) {
          if (y < q.y0 || y > q.y1) { if (!(y === p.y + H && q.y0 > p.y + step && q.y0 < y) && !(y === p.y + step && q.y1 < p.y + H && q.y1 > y)) continue; } const c = cut(q, clamp(y, q.y0, q.y1)), ddx = p.x - ax - S.x, ddz = p.z - az - S.z, lx = ddx * S.c - ddz * S.s - c.x, lz = ddx * S.s + ddz * S.c - c.z; let mx = 0, mz = 0;
          if (q.soft) { c.w = Math.max(0.05, c.w - 0.4); c.d = Math.max(0.05, c.d - 0.4); }
          if (q.round) { const a = c.w + R, b = c.d + R, k = Math.hypot(lx / a, lz / b); if (k >= 1) continue; if (k < 0.02) mx = a; else { mx = lx / k - lx; mz = lz / k - lz; } }
          else { const a = clamp(lx, -c.w, c.w), b = clamp(lz, -c.d, c.d), ex = lx - a, ez = lz - b, e = Math.hypot(ex, ez); if (e >= R) continue; if (e > 1e-4) { mx = (ex / e) * (R - e); mz = (ez / e) * (R - e); } else if (c.w - Math.abs(lx) < c.d - Math.abs(lz)) mx = (lx < 0 ? -1 : 1) * (c.w + R) - lx; else mz = (lz < 0 ? -1 : 1) * (c.d + R) - lz; }
          const wx = mx * S.c + mz * S.s, wz = -mx * S.s + mz * S.c; p.x += wx; p.z += wz; px += wx; pz += wz; out.hit = it;
        }
      }
    });
    const l = Math.hypot(px, pz); if (l > 1e-5) { out.x = px / l; out.z = pz / l; } else out.hit = null; return out;
  }
  /** 눈에서 뒤로 물러나는 길에 굵은 것이 있으면 그 앞까지의 거리. */
  function clear(x, y, z, dx, dy, dz, d) {
    let best = d; const mx = x + dx * d * 0.5, mz = z + dz * d * 0.5; near(mx, mz, d * 0.5 + 1, (it, ax, az) => { if (it.tree || it.r < 1.7 && it.hp < 3) return; const S = shapeOf(it); for (const q of S.parts) { if (q.soft || Math.max(...q.L.map((c) => Math.min(c.w, c.d))) < 0.1 && q.y1 - q.y0 < 1.5) continue; for (let s = 1.2; s < best; s += 0.5) { const Y = y + dy * s; if (Y < q.y0 - 0.2 || Y > q.y1 + 0.2) continue; const gx = x + dx * s - ax - S.x, gz = z + dz * s - az - S.z, c = cut(q, clamp(Y, q.y0, q.y1)); if (Math.abs(gx * S.c - gz * S.s - c.x) < c.w + 0.25 && Math.abs(gx * S.s + gz * S.c - c.z) < c.d + 0.25) { best = Math.max(1.6, s - 0.5); break; } } } }); return best;
  }
  return { near, push, clear, shapeOf, bring };
}
