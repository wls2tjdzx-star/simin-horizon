// 여섯 지역이 이어진 큰 세계의 땅. 어디에 무엇이 있는지는 realm.js, 빚는 법은 tools/mold.mjs, 구워 둔 것은 land.js에 있다.
// 4m마다 높이를 하나씩 적은 지도 한 장이고, 땅 그물도 같은 자리에 매듭이 있어 보이는 땅과 밟는 땅이 꼭 맞는다.
// 셈은 온 세계의 자리(X, Z)로 하고, 놀이는 지금 있는 지역의 싸움터를 (0, 0)으로 본다. 지역이 바뀌면 원점이 옮겨 간다.
import * as THREE from '../vendor/three.module.min.js';
import { CELL, X0, Z0, NX, NZ, ORG, WILDS, IDS, GN, GM, sway, landAt, clamp, smooth } from './realm.js';
import { SIZE, DATA, PLAN } from './land.js';
export { CELL, SPREAD, X0, Z0, NX, NZ, SEA, ORG, WILDS, LINKS, FALLS, shares, landAt, strayed, IDS as SHARE } from './realm.js';
/** 땅마다 정해진 자리: sites 작은 마을, camps 적의 산채, marks 보스가 남긴 자국, ways 협곡, roads 큰길 [x, z, 가는 방향]. (지역 안의 자리) */
export { PLAN };

// ---- 구워 둔 땅을 푼다 (deflate) ----
function inflate(src, size) {
  const out = new Uint8Array(size); let at = 0, pos = 0, buf = 0, n = 0;
  const bits = (k) => { while (n < k) { buf |= src[pos++] << n; n += 8; } const v = buf & ((1 << k) - 1); buf >>>= k; n -= k; return v; };
  // (부호 길이로 표를 만든다: 자주 나오는 짧은 부호는 9비트 표에서 단번에 찾는다)
  const tree = (len) => { const count = new Uint16Array(16), first = new Uint16Array(16), fast = new Uint16Array(512), sym = new Uint16Array(len.length); for (const l of len) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) first[i] = first[i - 1] + count[i - 1]; for (let i = 0; i < len.length; i++) if (len[i]) sym[first[len[i]]++] = i; let code = 0, k = 0; for (let l = 1; l <= 9; l++) { for (let c = 0; c < count[l]; c++, code++, k++) { let r = 0; for (let b = 0; b < l; b++) r |= ((code >> b) & 1) << (l - 1 - b); for (; r < 512; r += 1 << l) fast[r] = (sym[k] << 4) | l; } code <<= 1; } return { count, sym, fast }; };
  const read = (T) => { while (n < 15 && pos < src.length) { buf |= src[pos++] << n; n += 8; } const f = T.fast[buf & 511]; if (f) { buf >>>= f & 15; n -= f & 15; return f >> 4; } let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { code |= buf & 1; buf >>>= 1; n--; const c = T.count[l]; if (code - c < first) return T.sym[index + code - first]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error('land.js가 깨졌다'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2); let L, D; if (type === 0) { while (n >= 8) { pos--; n -= 8; } buf = n = 0; const len = src[pos] | (src[pos + 1] << 8); pos += 4; out.set(src.subarray(pos, pos + len), at); at += len; pos += len; continue; }
    if (type === 1) { const l = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280); L = tree(l); D = tree(new Uint8Array(30).fill(5)); }
    else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3); const C = tree(cl), len = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = read(C); if (s < 16) len[i++] = s; else { const v = s === 16 ? len[i - 1] : 0; for (let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); r--;) len[i++] = v; } } L = tree(len.subarray(0, hl)); D = tree(len.subarray(hl)); }
    for (;;) { const s = read(L); if (s < 256) { out[at++] = s; continue; } if (s === 256) break; let l = LB[s - 257] + bits(LX[s - 257]); const d = read(D), back = DB[d] + bits(DX[d]); for (; l--; at++) out[at] = out[at - back]; }
  } return out;
}
const raw = (() => { const s = atob(DATA), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return inflate(a, SIZE); })(); let from = 0;
const unfold = (A, w, h, k) => { const n = w * h, lo = raw.subarray(from, from + n), hi = raw.subarray(from + n, from + n * 2), q = new Int32Array(n); from += n * 2; for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p++) { const z = lo[p] | (hi[p] << 8), d = z & 1 ? -(z + 1) / 2 : z / 2; q[p] = d + (i ? q[p - 1] : 0) + (j ? q[p - w] : 0) - (i && j ? q[p - w - 1] : 0); A[p] = q[p] / k; } return A; }, sheet = () => raw.slice(from, from += NX * NZ);
const H = unfold(new Float32Array(NX * NZ), NX, NZ, 16), worn = sheet(), lava = sheet(), frost = sheet(); for (const A of sway) unfold(A, GN, GM, 4);
const at = (X, Z) => H[clamp(Math.round((Z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((X - X0) / CELL), 0, NX - 1)];

const toHalf = THREE.DataUtils.toHalfFloat, tone = Uint16Array.from({ length: 256 }, (_, i) => toHalf(i / 255)), half = new Uint16Array(NX * NZ * 4); for (let i = 0, k = 0; i < H.length; i++) { half[k++] = toHalf(H[i]); half[k++] = tone[worn[i]]; half[k++] = tone[lava[i]]; half[k++] = tone[frost[i]]; }
export const wideMap = new THREE.DataTexture(half, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType); wideMap.minFilter = wideMap.magFilter = THREE.LinearFilter; wideMap.needsUpdate = true;

// ---- 싸움터 밖의 땅도 파이고 무너진다 ----
const born = new Map(), CORE = 150;
/** 둥근 자리를 파낸다: y는 맞은 높이, r 반지름, d 깊이. 벼랑을 치면 그 위가 무너져 내린다. 바뀐 테두리 [X1, Z1, X2, Z2]나 null을 돌려준다. (온 세계의 자리) */
export function carve(X, Z, y, r, d) {
  for (const id in ORG) if (Math.hypot(X - ORG[id][0], Z - ORG[id][1]) < CORE - 26) return null;
  r = Math.max(r, 4.6); const i0 = Math.max(1, Math.ceil((X - r - X0) / CELL)), i1 = Math.min(NX - 2, Math.floor((X + r - X0) / CELL)), j0 = Math.max(1, Math.ceil((Z - r - Z0) / CELL)), j1 = Math.min(NZ - 2, Math.floor((Z + r - Z0) / CELL)); let hit = false;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * NX + i, wx = X0 + i * CELL, wz = Z0 + j * CELL, q = 1 - ((wx - X) ** 2 + (wz - Z) ** 2) / (r * r); if (q <= 0) continue; const was = born.get(k) ?? H[k], h = H[k]; if (h < -0.5) continue; let near = false; for (const id in ORG) if (Math.hypot(wx - ORG[id][0], wz - ORG[id][1]) < CORE - 24) near = true; if (near) continue;
    // (한 번에 d만큼. 맞은 자리보다 높이 솟은 것은 더 크게 무너진다. 뭍은 물 밑으로 꺼지지 않고, 제 높이에서 스무 걸음 넘게는 파이지 않는다)
    const low = Math.max(was > 0.5 ? 0.35 : was - 1, was - Math.max(9, Math.min(34, was * 0.6))), to = Math.max(low, h - q * (d + clamp(h - y - 1, 0, 14) * 0.55)); if (to >= h - 0.02) continue; if (!born.has(k)) born.set(k, h); H[k] = to; half[k * 4] = toHalf(to); half[k * 4 + 1] = Math.max(half[k * 4 + 1], tone[Math.round(150 * q)]); hit = true;
  }
  if (!hit) return null; for (let j = j0; j <= j1; j++) wideMap.addUpdateRange((j * NX + i0) * 4, (i1 - i0 + 1) * 4); wideMap.needsUpdate = true; return [X0 + (i0 - 1) * CELL, Z0 + (j0 - 1) * CELL, X0 + (i1 + 1) * CELL, Z0 + (j1 + 1) * CELL];
}
/** 얼마나 파였는지 0..1. */
export const dugG = (X, Z) => { if (!born.size) return 0; const k = Math.round((Z - Z0) / CELL) * NX + Math.round((X - X0) / CELL), b = born.get(k); return b === undefined ? 0 : clamp((b - H[k]) / 1.6); };
/** 새 판: 파인 땅이 모두 아문다. 바뀐 자리들을 돌려준다. */
export const mendAll = () => { const out = []; for (const [k, h] of born) { H[k] = h; half[k * 4] = toHalf(h); half[k * 4 + 1] = tone[worn[k]]; out.push([X0 + (k % NX) * CELL, Z0 + Math.floor(k / NX) * CELL]); } if (born.size) { wideMap.clearUpdateRanges(); wideMap.needsUpdate = true; } born.clear(); return out; };
/** 산 병풍이 트이는 쪽(바다). */
export const uSea = { value: new THREE.Vector2(0, 1) }, uOrg = { value: new THREE.Vector2() };
let ox = 0, oz = 0;
/** 원점을 그 지역의 한가운데로 옮긴다. */
export const frame = (id) => { [ox, oz] = ORG[id]; uOrg.value.set(ox, oz); };
/** 땅 그물의 세모 위에서 잰 높이. (온 세계의 자리) */
export function heightG(X, Z) {
  const u = clamp((X - X0) / CELL, 0, NX - 1.001), v = clamp((Z - Z0) / CELL, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * NX + i, b = H[k + 1], c = H[k + NX];
  if (f + g <= 1) { const a = H[k]; return a + f * (b - a) + g * (c - a); } const d = H[k + NX + 1]; return d + (1 - f) * (c - d) + (1 - g) * (b - d);
}
const cell = (A, X, Z) => A[Math.round(clamp((Z - Z0) / CELL, 0, NZ - 1)) * NX + Math.round(clamp((X - X0) / CELL, 0, NX - 1))];
export const wideAt = (x, z) => heightG(x + ox, z + oz), wornG = (X, Z) => cell(worn, X, Z) / 255, lavaG = (X, Z) => cell(lava, X, Z) / 255, frostG = (X, Z) => cell(frost, X, Z) / 255, lavaAt = (x, z) => cell(lava, x + ox, z + oz) / 255;
/** 이 너머는 끝없는 바다다: 세계의 가장자리에서 붙든다. */
export const fence = (p) => { p.x = clamp(p.x, -3400 - ox, 3400 - ox); p.z = clamp(p.z, -2260 - oz, 2260 - oz); };
export const WIDE_GLSL = `uniform sampler2D uWide; uniform vec2 uOrg; vec4 wideQ(vec2 p) { return texture2D(uWide, ((p + uOrg - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / ${CELL.toFixed(1)} + 0.5) / vec2(${NX.toFixed(1)}, ${NZ.toFixed(1)})); } float wornAt(vec2 p) { return wideQ(p).g; } float wideAt(vec2 p) { return wideQ(p).r; }`;
/** 볼만한 자리: 산꼭대기, 절벽 위, 폭포 아래, 섬. (지역 안의 자리) */
export const sights = (id) => PLAN[id].sights;
/** 바다가 깊은 자리 하나. (지역 안의 자리) */
export function deepSpot(id) {
  const [a, b] = ORG[id], [I, J] = WILDS[id].isles[0]; let best = [I - a, J - b], low = 0; for (let r = 60; r < 170; r += 8) for (let t = 0; t < 6.28; t += 0.3) { const X = I + Math.cos(t) * r, Z = J + Math.sin(t) * r, y = at(X, Z); if (Math.abs(X) < 3350 && Math.abs(Z) < 2200 && y < low - 0.3) { low = y; best = [X - a, Z - b]; } } return best;
}
/** 그 땅의 언저리까지 남은 거리. */
export const near = (id, X, Z) => Math.max(0, Math.hypot(X - ORG[id][0], Z - ORG[id][1]) - 900);
export const MAP = { H, lava, frost, worn };
