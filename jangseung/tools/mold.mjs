// 땅을 빚는 곳: realm.js의 얼개를 받아 4m마다 높이를 하나씩 적은 큰 지도를 만든다. 놀이에서는 쓰지 않고, bake.mjs만 부른다.
// 지역마다 땅을 빚는 법도, 보스가 있는 싸움터가 놓인 꼴도 다르다.
import { CELL, X0, Z0, NX, NZ, ORG, IDS, DEG, clamp, lerp, smooth, polar, hash, N, rid, shelf, WILDS, RIVERS, FIRES, POOLS, LINKS, SPURS, MASS, STEPS, AWAY, OREUM, along, RANGES, PEAKS, LAKES, DEEPS, MESAS, FALLS, GN, GM, sway, swayed, shares, landAt, depthIn } from '../src/realm.js';

const shore = new Float32Array(GN * GM);
for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) {
  const X = X0 + i * CELL * 4, Z = Z0 + j * CELL * 4, k = j * GN + i, W = (s, t, u) => 420 * (N(X * 0.0021, Z * 0.0021, s) - 0.5) + 150 * (N(X * 0.006, Z * 0.006, u) - 0.5) + 50 * (N(X * 0.016, Z * 0.016, t) - 0.5); sway[0][k] = W(91, 93, 89); sway[1][k] = W(92, 94, 90);
  let e = 0; for (const [a, b, r] of MASS) e += Math.exp(Math.max(-600, r - Math.hypot(X - a, Z - b)) / 60); shore[k] = Math.max(-700, 60 * Math.log(e + 1e-9)) + 330 * (N(X * 0.0026, Z * 0.0026, 76) - 0.5) + 170 * (N(X * 0.0062, Z * 0.0062, 77) - 0.5) + 40 * (N(X * 0.021, Z * 0.021, 78) - 0.5) - 60 * smooth(4680, 4900, Math.abs(X)) - 60 * smooth(2780, 2960, Math.abs(Z));
}
/** 바닷가에서 안쪽으로 들어온 거리. 바다면 0보다 작다. */
const inland = (X, Z) => swayed(shore, X, Z);

// ---- 땅을 빚는 아홉 가지 법: (지역 안의 자리 x, z, 가운데서의 거리 r, 온 세계의 자리 X, Z) ----
let fire = 0, ice = 0; // (높이와 함께 정해지는 것: 용암, 얼음)
const karst = (X, Z, S, odds, lo, hi, seed) => { const I = Math.floor(X / S), J = Math.floor(Z / S); let best = -99; for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { if (hash(i, j, seed) > odds) continue; const cx = (i + 0.2 + 0.6 * hash(i, j, seed + 1)) * S, cz = (j + 0.2 + 0.6 * hash(i, j, seed + 2)) * S, big = hash(i, j, seed + 3), R = S * (0.2 + 0.2 * hash(i, j, seed + 4)), H = lerp(lo, hi, big * big), d = Math.hypot(X - cx, Z - cz); if (d > R * 1.5) continue; const q = (d + R * 0.5 * (N(X * 0.09, Z * 0.09, seed + 5) - 0.5)) / R, h = H * (1 - Math.min(1, q) ** 5) - 5 * smooth(0.9, 1.4, q); if (h > best && q < 1.35) best = h; } return best; };
const BUILD = {
  // 억새벌: 끝없이 트인 들, 둥근 오름과 고분. 낮은 언덕이 싸움터를 감싼다
  cheon(x, z, r, X, Z) {
    let h = 3 + 9 * N(X * 0.0055, Z * 0.0055, 1) + 4 * N(X * 0.02, Z * 0.02, 2) + 0.7 * N(X * 0.09, Z * 0.09, 3);
    for (const [a, b, H, R] of OREUM) { const d = Math.hypot(x - a, z - b) / R; if (d < 1) h += H * smooth(1, 0.12, d) - (d < 0.24 ? H * 0.3 * (1 - (d / 0.24) ** 2) : 0); }
    const S = 84, I = Math.floor(X / S), J = Math.floor(Z / S); if (hash(I, J, 5) < 0.42) { const d = Math.hypot(X - (I + 0.5) * S, Z - (J + 0.5) * S), R = 13 + 9 * hash(I, J, 6); if (d < R) h += (4 + R * 0.24) * smooth(R, R * 0.1, d); }
    return lerp(1.2 + 0.35 * h, h, smooth(130, 300, r + 90 * (N(X * 0.012, Z * 0.012, 4) - 0.5)));
  },
  // 단풍골: 높은 고원이 구불구불한 협곡으로 갈라져 있다. 싸움터는 북동에서 남서로 흐르는 큰 협곡이 넓어지는 자리
  yeo(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 12), P = 46 + 13 * N(X * 0.0042, Z * 0.0042, 11); let k = Math.abs(N(X * 0.0074, Z * 0.0074, 14) + 0.16 * (N(X * 0.017, Z * 0.017, 15) - 0.5) - 0.5); 
    // 큰 협곡: 가운데 줄에서 벗어난 거리 s, 줄을 따라간 거리 t
    const t = x * 0.82 - z * 0.57, s = Math.abs(x * 0.57 + z * 0.82 - 74 * Math.sin(t / 150) * smooth(110, 300, Math.abs(t))) + 34 * (n2 - 0.5) + 26 * (N(X * 0.011, Z * 0.011, 13) - 0.5), W = lerp(150, 30, smooth(60, 330, Math.abs(t))); k = lerp(0.2, k, smooth(200, 330, r)); k = Math.min(k, 0.02 + Math.max(0, s - W) * 0.0021 * (Math.abs(t) < 860 ? 1 : 9));
    let h = shelf(P * smooth(0.016, 0.105, k + 0.014 * (n2 - 0.5)), 12.4) + 2 + 2.4 * n2; const p = N(X * 0.0095, Z * 0.0095, 16) + 0.05 * (n2 - 0.5); h += smooth(0.63, 0.665, p) * 17 * smooth(0.07, 0.1, k) + smooth(0.74, 0.77, p) * 15 * smooth(0.07, 0.1, k);
    return lerp(h, -5.5, smooth(0.0105, 0.004, k));
  },
  // 용소: 얕은 바다에 돌기둥 섬이 숲처럼 섰다. 모래톱이 길이 된다
  yong(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 22); let h = -4 - 8 * N(X * 0.008, Z * 0.008, 21) - 2 * n2 - 24 * smooth(0.5, 0.78, N(X * 0.0036, Z * 0.0036, 27)); const b = Math.abs(N(X * 0.0062, Z * 0.0062, 23) - 0.5); h = lerp(h, 0.7 + 1.5 * n2, smooth(0.055, 0.022, b)); const L = N(X * 0.0088, Z * 0.0088, 24) + 0.06 * (n2 - 0.5); h = lerp(h, 3 + 6 * n2 + 5 * smooth(0.7, 0.8, L), smooth(0.6, 0.64, L));
    // 싸움터는 바다에 뜬 길쭉한 섬. 동쪽 끝에 큰 돌산 둘이 섰고 나머지는 모래밭으로 잦아든다
    const e = Math.hypot(x * 0.8 + z * 0.3, z - x * 0.12) + 60 * (N(X * 0.013, Z * 0.013, 26) - 0.5); h = lerp(1.8 + 1.5 * n2, h, smooth(134, 176, Math.max(e, r - 34))); let top = karst(X, Z, 62, 0.62 * smooth(150, 210, r), 24, 92, 25);
    for (const [a, b, R, T] of [[196, -40, 44, 104], [168, 66, 30, 62], [-60, -215, 26, 48]]) { const d = (Math.hypot(x - a, z - b) + 12 * (n2 - 0.5)) / R; if (d < 1.3) top = Math.max(top, T * (1 - Math.min(1, d) ** 5) - 5 * smooth(0.95, 1.3, d)); }
    return Math.max(h, top);
  },
  // 쇠골: 불 뿜는 산. 싸움터는 남서쪽이 무너져 내린 분화구 바닥이고, 바깥은 용암이 흐르는 검은 돌밭
  bul(x, z, r, X, Z) {
    const n1 = N(X * 0.012, Z * 0.012, 41), n2 = N(X * 0.034, Z * 0.034, 42), a = Math.atan2(x, -z); let h = 4 + 6 * N(X * 0.006, Z * 0.006, 43) + 2.2 * rid(X * 0.03, Z * 0.03, 44) + n2;
    // 주상절리: 네모난 돌기둥이 무더기로 솟는다
    { const p = N(X * 0.0085, Z * 0.0085, 45); if (p > 0.56) { const S = 13, i = Math.floor((X + 6 * Math.floor(Z / S)) / S), j = Math.floor(Z / S); h += smooth(0.56, 0.68, p) * (8 + 26 * hash(i, j, 46) * smooth(0.56, 0.75, p)); } }
    const turn = Math.abs(((a / DEG + 137 + 540) % 360) - 180), gap = smooth(26, 74, turn + 14 * (n2 - 0.5)), R0 = 178 + 60 * smooth(60, 170, turn) + 30 * (n1 - 0.5), gully = 0.8 + 0.3 * rid(a * 5.2 + 0.4 * n1, r * 0.004, 47) + 0.12 * (n2 - 0.5), H = lerp(4, lerp(66, 142, smooth(70, 175, turn)), gap); return h + (r < R0 ? H * smooth(134, R0, r) ** 0.8 : H * Math.exp(-(r - R0) / 74)) * gully;
  },
  // 달고개: 칼날 같은 설산과 얼어붙은 골짜기 호수
  gu(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 52), m = N(X * 0.0048, Z * 0.0048, 51), k = smooth(0.44, 0.66, m), a = rid(X * 0.0085, Z * 0.0085, 53), b = rid(X * 0.021, Z * 0.021, 54), c = rid(X * 0.05, Z * 0.05, 55); let h = 4 + 5 * n2 + k * (18 + 118 * (a * a * 0.7 + b * b * 0.3 * a)) + 9 * c * c * k + 16 * b * b * (1 - k);
    // 얼어붙은 큰 호수가 서쪽에서 싸움터까지 닿고, 뿔처럼 솟은 봉우리 넷이 저마다 외따로 섰다
    const lake = Math.hypot((x + 385) / 1.5, z + 40 - (x + 385) * 0.25) + 90 * (N(X * 0.009, Z * 0.009, 56) - 0.5) + 34 * (n2 - 0.5), f = Math.max(smooth(150, 136, lake), r > 280 ? smooth(0.4, 0.36, m) : 0); h = lerp(2 + 0.12 * h, h, smooth(135, 330, r + 80 * (n2 - 0.5)));
    for (const [p, q, R, T] of [[70, -255, 170, 172], [262, -70, 130, 118], [-190, -300, 120, 96], [60, 285, 120, 104]]) { const dx = x - p, dz = z - q, d = Math.hypot(dx, dz) / R; if (d >= 1) continue; const w = Math.atan2(dx, dz), edge = 0.74 + 0.26 * Math.abs(Math.cos(w * 1.5 + p)); h = Math.max(h, T * Math.max(0, 1 - d / edge) ** 1.25 * (0.86 + 0.28 * c) + 2); }
    ice = f; return lerp(h, 0.5, f);
  },
  // 큰뫼: 세상에서 가장 높은 산이 북쪽을 다 차지하고, 싸움터는 그 남쪽 벼랑 밑. 남으로는 다랑이 논처럼 낮아진다
  san(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 62), south = smooth(-60, 260, z); let h = 3 + 40 * N(X * 0.0052, Z * 0.0052, 61) ** 1.3 * lerp(1, 0.55, south) + 14 * N(X * 0.012, Z * 0.012, 63); h = lerp(3 + 0.2 * h, h, smooth(130, 280, r));
    const d = Math.hypot((x - 40) / 1.12, z + 330) / 330 + 0.34 * (N(X * 0.0085, Z * 0.0085, 65) - 0.5) + 0.12 * (rid(X * 0.02, Z * 0.02, 66) - 0.5); if (d < 1) h += 226 * (1 - d) ** 1.15 * lerp(1, 0.72 + 0.44 * rid(X * 0.017, Z * 0.017, 64), smooth(0.04, 0.4, d));
    // (산이 싸움터 쪽으로 뚝 끊긴 벼랑)
    h += 34 * smooth(128, 150, r + 26 * (n2 - 0.5)) * smooth(-40, -96, z + 0.25 * Math.abs(x)) * smooth(330, 200, r); return lerp(shelf(h, 7.4), h, smooth(120, 190, h)) + 0.5 * n2;
  },
  // 도깨비섬: 검은 늪 사이로 둥근 혹 언덕이 솟고, 북쪽에 도깨비 뿔 같은 봉우리 둘이 섰다
  dok(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 102), bog = N(X * 0.0125, Z * 0.0125, 101) + 0.12 * (n2 - 0.5); let h = lerp(-2.8 - 3 * n2, 2.2 + 3 * n2, smooth(0.36, 0.43, bog)); const lump = karst(X, Z, 74, 0.6 * smooth(140, 220, r), 9, 46, 103);
    if (lump > h) h = Math.max(h, lump * (0.9 + 0.1 * n2)); return lerp(1.6 + 1.2 * n2, h, smooth(126, 170, r + 40 * (n2 - 0.5)));
  },
  // 모래섬: 초승달 모래언덕이 바람을 따라 겹겹이 눕고, 군데군데 개미지옥이 패였다
  sa(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 112), u = X * 0.9 + Z * 0.42 + 90 * (N(X * 0.007, Z * 0.007, 111) - 0.5), v = Z * 0.9 - X * 0.42, S = 96, q = u / S + 0.5 * Math.sin(v * 0.013), f = q - Math.floor(q), up = f < 0.74 ? smooth(0, 0.78, f) : smooth(1, 0.76, f), T = (7 + 24 * N(X * 0.0062, Z * 0.0062, 113)) * (0.55 + 0.45 * Math.sin(v * 0.021 + Math.floor(q) * 2.1)); let h = 2.4 + T * up + 0.8 * n2;
    const I = Math.floor(X / 150), J = Math.floor(Z / 150); if (hash(I, J, 114) < 0.4 && r > 230) { const d = Math.hypot(X - (I + 0.5) * 150, Z - (J + 0.5) * 150), R = 30 + 16 * hash(I, J, 115); if (d < R * 1.3) h = lerp(1.4 + 0.32 * d, h + 3 * smooth(R * 1.3, R, d), smooth(R * 0.55, R * 1.3, d)); }
    return lerp(2.2 + 0.3 * h, h, smooth(128, 220, r + 40 * (n2 - 0.5)));
  },
  // 벼락섬: 먹빛 돌기둥이 계단처럼 층층이 솟고, 갈라진 틈으로 바닷물이 든다. 싸움터는 바늘산이 둘러싼 그릇
  noe(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 122), S = 12, j = Math.floor(Z / S), i = Math.floor((X + (j & 1) * S * 0.5) / S), k = hash(i, j, 121), p = N(X * 0.0072, Z * 0.0072, 123); let h = 3 + 34 * smooth(0.4, 0.78, p) + 9 * k * smooth(0.36, 0.6, p) + n2; h = lerp(shelf(h, 6.2), h, 0.25);
    const a = Math.atan2(x, -z), open = smooth(0.35, 0.95, Math.abs(Math.abs(a) - 1.75) + 0.3 * n2), ring = smooth(134, 172, r + 30 * (n2 - 0.5)) * smooth(300, 210, r); h += ring * open * (26 + 58 * N(a * 7, r * 0.012, 124) ** 1.4 + 12 * k); h = Math.max(h, karst(X, Z, 58, 0.34 * smooth(190, 260, r), 26, 118, 125));
    const crack = Math.abs(N(X * 0.0088, Z * 0.0088, 126) - 0.5); return r > 170 ? lerp(-7, h, Math.max(smooth(0.011, 0.024, crack), smooth(240, 175, r))) : h;
  },
};

// ---- 지도 ----
export const H = new Float32Array(NX * NZ), worn = new Float32Array(NX * NZ), lava = new Float32Array(NX * NZ), frost = new Float32Array(NX * NZ), PLAN = {};
const at = (X, Z) => H[clamp(Math.round((Z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((X - X0) / CELL), 0, NX - 1)];
/** 둥근 자리 안의 칸마다 f(칸, 거리, X, Z). */
const around = (X, Z, R, f) => { for (let j = Math.max(0, Math.floor((Z - R - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((Z + R - Z0) / CELL)); j <= j1; j++) for (let i = Math.max(0, Math.floor((X - R - X0) / CELL)), i1 = Math.min(NX - 1, Math.ceil((X + R - X0) / CELL)); i <= i1; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, d = Math.hypot(x - X, z - Z); if (d <= R) f(j * NX + i, d, x, z); } };
const flat = (X, Z, R, low = -99) => { const h = Math.max(low, at(X, Z)); around(X, Z, R + 11, (k, d) => { const q = smooth(R + 10, R, d); H[k] = lerp(H[k], h, q); if (q > 0.3) lava[k] = frost[k] = 0; }); return h; };

(function shape() {
  const w = new Float32Array(IDS.length), Y = IDS.indexOf('yong'), n5 = (X, Z) => N(X * 0.0021, Z * 0.0021, 95), C = IDS.map((id) => ({ ...WILDS[id], id, f: BUILD[id], o: ORG[id] })), isles = [...IDS.flatMap((id) => WILDS[id].isles), ...STEPS], heads0 = IDS.map((id) => { const [x, z, u, v, h] = WILDS[id].head; return [x + ORG[id][0], z + ORG[id][1], u, v, h, id]; }), heads = [...heads0, ...FALLS.map(([id, X, Z, u, v, h]) => [X, Z, u, v, h, id])], mesas = [...IDS.map((id) => { const [a, b, R, T] = WILDS[id].mesa; return [a + ORG[id][0], b + ORG[id][1], R, T]; }), ...MESAS];
  // (먼바다의 작은 섬들: 바닷가를 따라 저절로 흩어진다)
  for (let j = -11; j <= 11; j++) for (let i = -18; i <= 18; i++) { if (hash(i, j, 71) > 0.5) continue; const X = (i + 0.2 + 0.6 * hash(i, j, 72)) * 270, Z = (j + 0.2 + 0.6 * hash(i, j, 73)) * 270, c = inland(X, Z); if (c > -120 || c < -330 || Math.abs(X) > 4880 || Math.abs(Z) > 2900 || isles.some((q) => Math.hypot(q[0] - X, q[1] - Z) < 190)) continue; isles.push([X, Z, 22 + 34 * hash(i, j, 74), 10 + 42 * hash(i, j, 75) ** 2]); }
  for (const P of RIVERS) { P.lo = Math.min(...P.map((p) => p[0])); P.hi = Math.max(...P.map((p) => p[0])); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const X = X0 + i * CELL, Z = Z0 + j * CELL, k = j * NX + i; const c = inland(X, Z), floor = -44 - 15 * N(X * 0.0045, Z * 0.0045, 70) + 5 * N(X * 0.02, Z * 0.02, 69); const n3 = N(X * 0.09, Z * 0.09, 81); shares(X, Z, w); let h = 0, sea = 0; fire = 0; let cold = 0;
    if (c > -40 || w[Y] > 0) for (let q = 0; q < IDS.length; q++) if (w[q] > 0.001) { const L = C[q], x = X - L.o[0], z = Z - L.o[1]; ice = 0; h += w[q] * L.f(x, z, Math.hypot(x, z), X, Z); cold += ice * w[q]; }
    sea = 1 - w[Y];
    if (c > -20) for (const [P, T, W] of RANGES) { const d = along(P, X, Z) + 90 * (N(X * 0.006, Z * 0.006, 60) - 0.5); if (d < W) { const q = 1 - d / W, a = rid(X * 0.011, Z * 0.011, 59), b = rid(X * 0.03, Z * 0.03, 58); h = Math.max(h, h * 0.4 + T * q ** 1.25 * (0.34 + 0.72 * N(X * 0.0052, Z * 0.0052, 57)) * lerp(1, 0.62 + 0.42 * a + 0.16 * b, smooth(0, 0.35, q))); } }
    if (c > -20 || w[Y] > 0.3) for (const [a, b, R, T, kind] of PEAKS) {
      const dx = X - a, dz = Z - b; if (Math.abs(dx) > R * 1.3 || Math.abs(dz) > R * 1.3) continue; const n1 = N(X * 0.011, Z * 0.011, a), n2 = N(X * 0.034, Z * 0.034, b), d = Math.hypot(dx, dz) / R, t = Math.atan2(dx, dz);
      if (kind === 0) { const q = d + 0.4 * (n1 - 0.5) + 0.1 * (n2 - 0.5); if (q < 1) h = Math.max(h, h * 0.5 + T * (1 - q) ** 1.12 * lerp(1, 0.68 + 0.46 * rid(X * 0.015, Z * 0.015, 64), smooth(0.03, 0.4, q))); }
      else if (kind === 1) { const q = d + 0.1 * (n1 - 0.5), g = 0.84 + 0.24 * rid(t * 5 + n1, d * 1.4, 47); if (q < 1.2) { const rim = 0.34; h = Math.max(h * smooth(rim * 0.6, rim, q), q < rim ? T * (0.42 + 0.58 * smooth(rim * 0.55, rim, q)) : (T * Math.exp(-(q - rim) * 3.1) - T * 0.07) * g); if (q < rim * 0.5) { h = T * 0.42; fire = 0; } } }
      else if (kind === 2) { const e = 0.74 + 0.26 * Math.abs(Math.cos(t * 1.5 + a)); if (d < e) h = Math.max(h, T * (1 - d / e) ** 1.22 * (0.84 + 0.3 * rid(X * 0.05, Z * 0.05, 55)) + 2); }
      else if (kind === 3) { const q = d + 0.36 * (n1 - 0.5) + 0.14 * (n2 - 0.5); if (q < 1.05) h = Math.max(h, Math.min(T, shelf(T * 1.5 * smooth(1.02, 0.2, q), T / 5.4)) + 2 * n2); }
      else if (d < 1) h += T * smooth(1, 0.12, d) - (d < 0.24 ? T * 0.34 * (1 - (d / 0.24) ** 2) : 0);
    }
    // 물길: 골이 파이고 물가는 완만하다
    for (const P of RIVERS) { if (X < P.lo - 190 || X > P.hi + 190) continue; const wide = 1 + 1.5 * smooth(0.42, 0.7, n5(X, Z)), d = (along(P, X + 90 * (N(X * 0.006, Z * 0.006, 67) - 0.5), Z + 90 * (N(X * 0.006, Z * 0.006, 68) - 0.5)) + 9 * (N(X * 0.03, Z * 0.03, 82) - 0.5)) / wide; if (d < 70 && c > -30) { h = Math.min(h, lerp(lerp(-3 - 4.6 * wide, 0.9 + n3, smooth(2, 11, d)), Math.max(h, 1.5), smooth(12, 66, d))); if (d < 40) cold = 0; } }
    // 불길: 얕은 용암
    if (X > 1500 && X < 3400 && Z < 60) for (const P of FIRES) { const d = along(P, X, Z) + 8 * (N(X * 0.04, Z * 0.04, 83) - 0.5); if (d < 46) { h = Math.min(h, lerp(lerp(-1.15, 1.6 + 2 * n3, smooth(8, 12, d)), Math.max(h, 2), smooth(12, 44, d))); fire = Math.max(fire, smooth(18, 10, d)); } }
    if (X > 1500 && Z < 60) for (const [a, b, R] of POOLS) { if (Math.abs(X - a) > 82 || Math.abs(Z - b) > 82) continue; const d = Math.hypot(X - a, Z - b) + 14 * (N(X * 0.04, Z * 0.04, 84) - 0.5); if (d < R + 40) { h = Math.min(h, lerp(lerp(-1.2, 2 + 2 * n3, smooth(R - 3, R + 1, d)), Math.max(h, 2), smooth(R + 1, R + 38, d))); fire = Math.max(fire, smooth(R + 8, R - 1, d)); } }
    // 깊은 못과 해구: 가장자리는 얕고 가운데는 새까맣게 깊다
    if (c > -20) for (const [a, b, R, T] of LAKES) { if (Math.abs(X - a) > R + 160 || Math.abs(Z - b) > R + 160) continue; const d = Math.hypot(X - a, Z - b) + R * 0.7 * (N(X * 0.009, Z * 0.009, 66) - 0.5) + 14 * (N(X * 0.04, Z * 0.04, 65) - 0.5); if (d < R + 90) { h = Math.min(h, d < R ? lerp(-T - 3 * n3, 0.5 + n3, smooth(R * 0.42, R, d) ** 0.8) : lerp(0.6 + n3, Math.max(h, 1.5), smooth(R, R + 90, d))); if (d < R + 20) cold = fire = 0; } }
    if (w[Y] > 0) for (const [P, T, W] of DEEPS) { const d = along(P, X, Z) + 60 * (N(X * 0.012, Z * 0.012, 56) - 0.5); if (d < W) h = lerp(h, Math.min(h, -T + 5 * n3), smooth(W, W * 0.3, d) * smooth(0, 0.6, w[Y])); }
    // 절벽 위의 너른 터
    for (const [a, b, R, T] of mesas) { if (Math.abs(X - a) > 70 || Math.abs(Z - b) > 70) continue; const d = Math.hypot(X - a, Z - b) + 9 * (N(X * 0.034, Z * 0.034, 85) - 0.5) + 5 * (n3 - 0.5); if (d < R + 12) { h = lerp(h, T * 0.6 + 2 * n3, smooth(R + 11, R + 5, d)); h = lerp(h, T + n3, smooth(R + 3, R - 4, d)); cold *= smooth(R, R + 12, d); } }
    // 바닷가: 모래밭이거나, 곧장 떨어지는 벼랑이거나
    if (c < 110) { const cliff = smooth(0.46, 0.58, N(X * 0.0085, Z * 0.0085, 86)); let g = lerp(lerp(h, 0.7, smooth(64, 12, c)), lerp(h, Math.max(h * 0.7, 25 + 5 * n3), smooth(80, 26, c)), cliff); const off = -1.6 - 10 * smooth(0, -70, c) + 2 * n3; g = lerp(g, lerp(off, floor, smooth(-60, -270, c)), smooth(4, -4, c)); h = lerp(lerp(h, floor, smooth(-80, -260, c)), g, sea); cold *= smooth(20, 60, c); fire *= smooth(0, 20, c); }
    if (c < 30) for (const [a, b, R, T] of isles) { if (Math.abs(X - a) > R * 3.4 || Math.abs(Z - b) > R * 3.4) continue; const d = (Math.hypot(X - a, Z - b) + R * 0.5 * (N(X * 0.022, Z * 0.022, 64) - 0.5)) / R; if (d < 3.3) h = Math.max(h, (T + 4 * n3) * smooth(1.12, 0.72, d + 0.25 * (n3 - 0.5)) - 1.6 * smooth(0.9, 1.6, d) - 12 * smooth(1.2, 2, d) - 46 * smooth(1.9, 3.3, d)); }
    // 폭포: 벼랑과 그 밑의 못
    for (const [a, b, u, v, T, id] of heads) { const x = X - a, z = Z - b; if (x > 74 || x < -74 || z > 74 || z < -74) continue; const d = Math.hypot(x, z); if (d > 74) continue; const t = x * u + z * v, s = Math.abs(x * v - z * u), wall = smooth(9, 15, t + 5 * (n3 - 0.5)) * smooth(48, 32, s + 6 * (n3 - 0.5)) * smooth(66, 44, t); if (t < 12) h = lerp(Math.min(h, 1.6 + n3), h, smooth(24, 44, d)); h = lerp(h, Math.max(h, T + 2 * n3), wall); if (t < 11) h = Math.min(h, lerp(id === 'bul' ? -1.2 : -3.8, Math.max(1, h), smooth(9, 14, d))); if (id === 'bul') fire = Math.max(fire, smooth(18, 12, d)); if (d < 40) cold = 0; }
    // 싸움터는 평평하다. 어디까지 평평한지는 울퉁불퉁해서 둥근 티가 나지 않는다
    for (const L of C) { const x = X - L.o[0], z = Z - L.o[1]; if (x > 220 || x < -220 || z > 220 || z < -220) continue; const r = Math.hypot(x, z); if (r > 220) continue; const q = smooth(116, 142 + 40 * N(X * 0.02, Z * 0.02, 87), r); h = lerp(0, h, q); fire *= smooth(130, 200, r); if (r < 124) cold = 0; if (h < 0.6 && r < 134) h = Math.max(h, 0); }
    H[k] = h; lava[k] = fire; frost[k] = cold;
  }
  // ---- 큰길: 싸움터에서 싸움터로. 가파르면 깎고, 물을 만나면 둑이 된다 ----
  const far = new Float32Array(NX * NZ).fill(99), roads = Object.fromEntries(IDS.map((id) => [id, []])), ways = Object.fromEntries(IDS.map((id) => [id, []])), brink = (id, [X, Z]) => { const [a, b] = ORG[id], l = Math.hypot(X - a, Z - b); return [a + ((X - a) / l) * 114, b + ((Z - b) / l) * 114]; };
  for (const [from, to, via] of [...LINKS, ...SPURS.map(([a, v]) => [a, null, v])]) {
    const K = [brink(from, via[0]), ...via, ...(to ? [brink(to, via.at(-1))] : [])], line = []; // (지나는 자리를 매끄럽게 잇는다)
    for (let i = 0; i < K.length - 1; i++) { const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)]; for (let q = 0; q < 24; q++) { const u = q / 24, f = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u); line.push([f(0), f(1)]); } } line.push(K.at(-1));
    const pts = [line[0]]; let left = 3; for (let i = 1; i < line.length; i++) { let [ax, az] = line[i - 1]; const [bx, bz] = line[i]; let l = Math.hypot(bx - ax, bz - az); while (l >= left) { ax += ((bx - ax) / l) * left; az += ((bz - az) / l) * left; l -= left; left = 3; pts.push([ax, az]); } left -= l; }
    const n = pts.length - 1; let y = pts.map(([x, z]) => Math.max(1.7, at(x, z))); y[0] = 0.4; if (to) y[n] = 0.4; for (let p = 0; p < 40; p++) y = y.map((v, i) => (i && i < n ? (y[i - 1] + v * 2 + y[i + 1]) / 4 : v)); for (let i = 1; i <= n; i++) y[i] = Math.min(y[i], y[i - 1] + 1); for (let i = n - 1; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + 1);
    const best = new Map(); pts.forEach(([x, z], i) => around(x, z, 25, (k, d) => { const q = best.get(k); if (!q || d < q[0]) best.set(k, [d, y[i]]); })); for (const [k, [d, v]] of best) { const n3 = N((k % NX) * 0.4, Math.floor(k / NX) * 0.4, 88) - 0.5; H[k] = lerp(v, H[k], smooth(5.5, 23, d + 3 * n3)); worn[k] = Math.max(worn[k], 0.95 * smooth(6.5, 3, d + 4 * n3)); if (d < 14) lava[k] = frost[k] = 0; if (d < far[k]) far[k] = d; }
    for (const [id, P] of [[from, pts], ...(to ? [[to, [...pts].reverse()]] : [])]) ways[id].push(P.slice(6, 52).filter((_, i) => i % 3 === 0).map(([x, z]) => [x - ORG[id][0], z - ORG[id][1]]));
    for (let i = 0; i < n; i += 15) { const [x, z] = pts[i], [a, b] = pts[Math.min(n, i + 1)], id = landAt(x, z), l = Math.hypot(a - x, b - z) || 1; if (Math.hypot(x - ORG[id][0], z - ORG[id][1]) > 170) roads[id].push([x - ORG[id][0], z - ORG[id][1], (a - x) / l, (b - z) / l]); }
  }
  for (const [a, b] of mesas) flat(a, b, 22);
  // ---- 마을과 산채가 들어설 평평한 자리를 찾아 고른다 ----
  for (const L of C) {
    const small = AWAY.includes(L.id), [ox, oz] = L.o, used = [], avoid = [...mesas.map((q) => [q[0] - ox, q[1] - oz, q[2] + 8]), ...heads.map((q) => [q[0] - ox, q[1] - oz, 46])];
    const seek = (r0, r1, R, gap, kind = 0) => {
      let best = null, low = 1e9; for (let r = r0; r <= r1; r += r1 > 700 ? 24 : 13) for (let a = 0; a < 360; a += r > 500 ? 3 : 4) {
        const [x, z] = polar(a, r); const X = x + ox, Z = z + oz, h = at(X, Z); if (Math.abs(X) > 4860 || Math.abs(Z) > 2880 || h < 1.8 || h > L.top || depthIn(L.id, X, Z) < 70) continue; if ( used.some((q) => Math.hypot(q[0] - x, q[1] - z) < (kind && q[2] === kind ? (kind === 1 ? (small ? 190 : 380) : 250) : gap)) || avoid.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R)) continue;
        const road = far[Math.round((Z - Z0) / CELL) * NX + Math.round((X - X0) / CELL)]; if (road < R + 3) continue; let e = 0, wet = false; for (let k = 0; k < 16; k++) { const a = k * 0.785, q = at(X + Math.cos(a) * R * (k > 7 ? 1.7 : 0.9), Z + Math.sin(a) * R * (k > 7 ? 1.7 : 0.9)); if (k < 8 && q < 0.8) wet = true; e += Math.abs(q - h) * (k > 7 ? 0.4 : 1); } if (wet) continue; e += h * 0.05; if (e < low) { low = e; best = [x, z, kind]; }
      }
      // (마땅한 자리가 없으면 돋워서 만든다)
      if (!best) for (let a = 20, far2 = -1; a < 360; a += 40) { const [x, z] = polar(a, 345), d = Math.min(...used.map((q) => Math.hypot(q[0] - x, q[1] - z)), ...avoid.map((q) => Math.hypot(q[0] - x, q[1] - z))); if (landAt(x + ox, z + oz) === L.id && d > far2) { far2 = d; best = [x, z, kind]; } }
      used.push(best); flat(best[0] + ox, best[1] + oz, R, 2.4); return best;
    };
    const sites = (small ? [[200, 420], [230, 460], [260, 520], [260, 560], [260, 600], [260, 640]] : [[275, 520], [400, 760], [520, 1000], [700, 1250], [700, 1250], [800, 1400]]).map(([a, b]) => seek(a, b, 17, 80, 1)), camps = [seek(165, 260, 12, 84), ...[1, 2, 3, 4, 5].map((k) => seek(200 + k * 30, 330 + k * 60, 12, small ? 95 : 130)), ...(small ? [1, 2] : [1, 2, 3, 4, 5, 6]).map((k) => (small ? seek(300, 640, 12, 100) : seek(480 + k * 60, 900 + k * 80, 12, 200)))], marks = [1, 2, 3, 4].map((k) => seek(160, 250 + k * 40, 8, 60, 2)); if (!small) { sites.push(seek(900, 1560, 17, 80, 1), seek(1000, 1640, 17, 80, 1)); camps.push(...[0, 1, 2, 3].map(() => seek(900, 1640, 12, 240))); }
    for (const [l, R] of [[sites, 9], [camps, 8]]) for (const [x, z] of l) around(x + ox, z + oz, R + 6, (k, d) => { worn[k] = Math.max(worn[k], smooth(R + 5, R - 2, d)); });
    for (const [a, b] of L.isles) flat(a, b, 8);
    PLAN[L.id] = { sites: sites.map(([x, z]) => [x, z]), camps: camps.map(([x, z]) => [x, z]), marks: marks.map(([x, z]) => [x, z]), roads: roads[L.id], ways: ways[L.id] };
  }
}());


/** 볼만한 자리: 산꼭대기, 절벽 위, 폭포 아래, 섬. (지역 안의 자리) */
function sights(id) {
  const W = WILDS[id], [a, b] = ORG[id], isle = ([X, Z]) => [X - a, Z - b]; let peak = [0, -300], top = -1; for (let z = -1100; z <= 1100; z += 8) for (let x = -1200; x <= 1200; x += 8) { const h = at(x + a, z + b); if (h > top && Math.hypot(x, z) > 180 && landAt(x + a, z + b) === id) { top = h; peak = [x, z]; } } flat(peak[0] + a, peak[1] + b, 5);
  return { peak, mesa: W.mesa.slice(0, 2), head: W.head.slice(0, 2), up: W.head.slice(2, 4), isle: isle(W.isles[0]), isle2: isle(W.isles[1]) };
}
for (const id of IDS) PLAN[id].sights = sights(id);
