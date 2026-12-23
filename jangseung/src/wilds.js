// 여섯 지역이 이어진 큰 세계의 땅: 동서 약 3km, 남북 약 1.8km의 섬. 사이에 문도 막도 없다.
// 4m마다 높이를 하나씩 적은 지도 한 장이고, 땅 그물도 같은 자리에 매듭이 있어 보이는 땅과 밟는 땅이 꼭 맞는다.
// 지역마다 땅을 빚는 법이 다르다: 오름이 솟은 들, 갈라진 협곡 고원, 바다에 선 돌기둥, 화산과 용암, 눈 덮인 칼산, 층층이 깎인 큰 산.
// 셈은 온 세계의 자리(X, Z)로 하고, 놀이는 지금 있는 지역의 한가운데를 (0, 0)으로 본다. 지역이 바뀌면 원점이 옮겨 간다.
import * as THREE from '../vendor/three.module.min.js';

export const CELL = 4, GW = 1024, GH = 896, X0 = -1792, Z0 = -1216, NX = 897, NZ = 609, SEA = -0.42;
/** 지역의 한가운데. 북쪽이 -z. */
export const ORG = { gu: [-1024, -448], san: [0, -448], bul: [1024, -448], yeo: [-1024, 448], cheon: [0, 448], yong: [1024, 448] };
const IDS = Object.keys(ORG), DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { let k = (v - a) / (b - a); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
const polar = (a, r) => [Math.sin(a * DEG) * r, -Math.cos(a * DEG) * r];
const hash = (i, j, s) => { let k = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1440662683)) | 0; k = Math.imul(k ^ (k >>> 13), 1274126177); k = Math.imul(k ^ (k >>> 15), 1103515245); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
/** 0..1의 부드러운 잡음. s는 씨앗. */
const N = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; };
const rid = (x, y, s) => 1 - Math.abs(2 * N(x, y, s) - 1);
/** 층층이 깎인 벼랑: 턱은 평평하고 그 사이는 곧추선다. */
const shelf = (h, S) => { const u = h / S, i = Math.floor(u); return S * (i + 0.12 * (u - i) + 0.88 * smooth(0.5, 0.86, u - i)); };

// ---- 지역마다 정해 둔 것 ----
// clefts 보스가 숨은 곳으로 드는 길 [각(북쪽 0, 시계 방향), 휘는 정도, 이어지는 이웃], mesa 절벽 위 너른 터 [x, z, 반지름, 높이], head 폭포 밑 못 [x, z, 위로 오르는 방향, 높이], isles 먼바다의 섬(온 세계의 자리) [X, Z, 반지름, 높이], top 마을이 설 수 있는 높이
export const WILDS = {
  cheon: { clefts: [[8, -22, 'san'], [98, -22, 'yong'], [262, 24, 'yeo']], mesa: [300, 235, 32, 40], head: [285, -190, 0.6, -0.8, 30], isles: [[-150, 955, 30, 18], [175, 965, 26, 26]], top: 26 },
  yeo: { clefts: [[82, 24, 'cheon'], [205, 22], [350, -22, 'gu']], mesa: [262, 240, 34, 74], head: [268, -196, 0.65, -0.76, 50], isles: [[-1570, 640, 28, 24], [-1000, 955, 30, 16]], top: 74 },
  yong: { clefts: [[10, 24, 'bul'], [150, -20], [278, -22, 'cheon']], mesa: [-310, 175, 32, 52], head: [-255, -220, -0.6, -0.8, 46], isles: [[1200, 965, 34, 20], [1560, 420, 30, 30]], top: 20 },
  bul: { clefts: [[45, 22], [172, -24, 'yong'], [278, 22, 'san']], mesa: [330, 195, 34, 42], head: [-262, -196, 0.8, 0.6, 40], isles: [[1120, -955, 30, 24], [1560, -600, 28, 32]], top: 30 },
  gu: { clefts: [[98, -22, 'san'], [172, 24, 'yeo'], [300, -22]], mesa: [325, 195, 32, 58], head: [-306, 28, -0.3, -0.95, 44], isles: [[-1130, -955, 28, 28], [-840, -950, 32, 14]], top: 60 },
  san: { clefts: [[82, -22, 'bul'], [188, 24, 'cheon'], [262, 22, 'gu']], mesa: [330, 195, 36, 66], head: [-300, 60, 0, -1, 40], isles: [[-170, -955, 30, 20], [190, -960, 28, 30]], top: 64 },
};
/** 협곡 한가운데에서 옆으로 벗어난 거리. */
const midway = ([a, bend], r) => a + bend * Math.sin(((r - 135) / 125) * Math.PI);
const aside = (c, x, z, r) => { const d = Math.atan2(x, -z) / DEG - midway(c, r), k = ((((d + 180) % 360) + 360) % 360 - 180) * DEG * r, s = c[1] * Math.cos(((r - 135) / 125) * Math.PI) * (Math.PI / 125) * DEG * r; return k / Math.sqrt(1 + s * s); };
/** 협곡 옆구리의 막다른 골. */
const nook = (c) => { const R = 196, a = midway(c, R), side = Math.sign(c[1]); return polar(a + (side * 27) / R / DEG, R); };
/** 물길과 불길(온 세계의 자리). */
const RIVERS = [[[-300, -388], [-332, -270], [-300, -130], [-345, 0], [-292, 120], [-338, 250], [-300, 440], [-372, 560], [-318, 700], [-300, 880]], [[-1330, -420], [-1366, -270], [-1318, -80], [-1356, 110], [-1312, 300], [-1384, 450], [-1500, 540]]];
const FIRES = [[[762, -644], [700, -560], [690, -440], [760, -330], [800, -180], [890, -110]], [[1180, -210], [1250, -140], [1330, -200], [1400, -120]], [[1240, -640], [1330, -690], [1390, -620], [1470, -650]]], POOLS = [[890, -100, 30], [1352, -170, 34], [1385, -640, 28], [694, -430, 24], [1180, -770, 34], [800, -740, 26]];
const OREUM = [[-150, -330, 44, 105], [300, -300, 74, 150], [-395, -120, 40, 90], [395, 50, 44, 100], [140, 315, 30, 80], [-205, 270, 34, 85], [420, 330, 36, 90]];
const along = (P, x, z) => { let d = 1e9; for (let k = 0; k < P.length - 1; k++) { const [ax, az] = P[k], bx = P[k + 1][0] - ax, bz = P[k + 1][1] - az, u = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)), q = Math.hypot(x - ax - bx * u, z - az - bz * u); if (q < d) d = q; } return d; };

/** 어느 자리가 어느 지역인지: 여섯 몫을 out에 적는다. 경계는 구불구불하고 백여 미터에 걸쳐 섞인다. */
export function shares(X, Z, out) {
  const wx = X + 90 * (N(X * 0.006, Z * 0.006, 91) - 0.5), wz = Z + 90 * (N(X * 0.006, Z * 0.006, 92) - 0.5), w = smooth(-442, -582, wx), e = smooth(442, 582, wx), m = 1 - w - e, n = smooth(70, -70, wz), s = 1 - n;
  out[0] = w * n; out[1] = m * n; out[2] = e * n; out[3] = w * s; out[4] = m * s; out[5] = e * s; return out;
}
export const SHARE = IDS;
const LAND_AT = (X, Z) => IDS[(Z > 0 ? 3 : 0) + (X < -GW / 2 ? 0 : X > GW / 2 ? 2 : 1)];
export const landAt = LAND_AT;
/** 바닷가에서 안쪽으로 들어온 거리. 바다면 0보다 작다. */
const inland = (X, Z) => { const a = 1440 - Math.abs(X), b = 852 - Math.abs(Z), R = 190; const c = a < R && b < R ? R - Math.hypot(R - a, R - b) : Math.min(a, b); return c + 120 * (N(X * 0.0052, Z * 0.0052, 77) - 0.5) + 26 * (N(X * 0.021, Z * 0.021, 78) - 0.5); };

// ---- 땅을 빚는 여섯 가지 법: (지역 안의 자리 x, z, 가운데서의 거리 r, 온 세계의 자리 X, Z) ----
let fire = 0, ice = 0; // (높이와 함께 정해지는 것: 용암, 얼음)
const karst = (X, Z, S, odds, lo, hi, seed) => { const I = Math.floor(X / S), J = Math.floor(Z / S); let best = -99; for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { if (hash(i, j, seed) > odds) continue; const cx = (i + 0.2 + 0.6 * hash(i, j, seed + 1)) * S, cz = (j + 0.2 + 0.6 * hash(i, j, seed + 2)) * S, big = hash(i, j, seed + 3), R = S * (0.2 + 0.2 * hash(i, j, seed + 4)), H = lerp(lo, hi, big * big), d = Math.hypot(X - cx, Z - cz); if (d > R * 1.5) continue; const q = (d + R * 0.5 * (N(X * 0.09, Z * 0.09, seed + 5) - 0.5)) / R, h = H * (1 - Math.min(1, q) ** 5) - 5 * smooth(0.9, 1.4, q); if (h > best && q < 1.35) best = h; } return best; };
const BUILD = {
  // 억새벌: 끝없이 트인 들, 둥근 오름과 고분. 낮은 언덕이 싸움터를 감싼다
  cheon(x, z, r, X, Z) {
    let h = 3 + 9 * N(X * 0.0055, Z * 0.0055, 1) + 4 * N(X * 0.02, Z * 0.02, 2) + 0.7 * N(X * 0.09, Z * 0.09, 3);
    for (const [a, b, H, R] of OREUM) { const d = Math.hypot(x - a, z - b) / R; if (d < 1) h += H * smooth(1, 0.12, d) - (d < 0.24 ? H * 0.3 * (1 - (d / 0.24) ** 2) : 0); }
    const S = 84, I = Math.floor(X / S), J = Math.floor(Z / S); if (hash(I, J, 5) < 0.42) { const d = Math.hypot(X - (I + 0.5) * S, Z - (J + 0.5) * S), R = 13 + 9 * hash(I, J, 6); if (d < R) h += (4 + R * 0.24) * smooth(R, R * 0.1, d); }
    return h + 40 * Math.exp(-(((r + 34 * (N(X * 0.014, Z * 0.014, 4) - 0.5) - 200) / 42) ** 2)) * (0.72 + 0.6 * N(X * 0.011, Z * 0.011, 7));
  },
  // 단풍골: 높은 고원이 구불구불한 협곡으로 갈라져 있다. 싸움터는 고원 한가운데가 꺼진 자리
  yeo(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 12), P = 46 + 13 * N(X * 0.0042, Z * 0.0042, 11); let k = Math.abs(N(X * 0.0074, Z * 0.0074, 14) + 0.16 * (N(X * 0.017, Z * 0.017, 15) - 0.5) - 0.5); k = lerp(0.2, k, smooth(262, 312, r));
    let h = shelf(P * smooth(0.016, 0.105, k + 0.014 * (n2 - 0.5)), 12.4) + 2 + 2.4 * n2; const p = N(X * 0.0095, Z * 0.0095, 16) + 0.05 * (n2 - 0.5); h += smooth(0.63, 0.665, p) * 17 * smooth(0.07, 0.1, k) + smooth(0.74, 0.77, p) * 15 * smooth(0.07, 0.1, k);
    return lerp(h, -2.8, smooth(0.0105, 0.006, k));
  },
  // 용소: 얕은 바다에 돌기둥 섬이 숲처럼 섰다. 모래톱이 길이 된다
  yong(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 22); let h = -3.4 - 6 * N(X * 0.008, Z * 0.008, 21) - 2 * n2; const b = Math.abs(N(X * 0.0062, Z * 0.0062, 23) - 0.5); h = lerp(h, 0.7 + 1.5 * n2, smooth(0.055, 0.022, b)); const L = N(X * 0.0088, Z * 0.0088, 24) + 0.06 * (n2 - 0.5); h = lerp(h, 3 + 6 * n2 + 5 * smooth(0.7, 0.8, L), smooth(0.6, 0.64, L));
    h = lerp(1.6 + n2, h, smooth(134, 158, r + 12 * (n2 - 0.5))); const g = smooth(140, 156, r) * smooth(272, 250, r); return Math.max(h, karst(X, Z, 62, 0.62, 24, 92, 25), g > 0 ? karst(X + 17, Z + 31, 40, 0.95, 34, 82, 35) * g - 9 * (1 - g) : -99);
  },
  // 쇠골: 불 뿜는 산. 싸움터는 분화구 바닥이고, 바깥은 용암이 흐르는 검은 돌밭
  bul(x, z, r, X, Z) {
    const n1 = N(X * 0.012, Z * 0.012, 41), n2 = N(X * 0.034, Z * 0.034, 42), a = Math.atan2(x, -z); let h = 4 + 6 * N(X * 0.006, Z * 0.006, 43) + 2.2 * rid(X * 0.03, Z * 0.03, 44) + n2;
    // 주상절리: 네모난 돌기둥이 무더기로 솟는다
    { const p = N(X * 0.0085, Z * 0.0085, 45); if (p > 0.56) { const S = 13, i = Math.floor((X + 6 * Math.floor(Z / S)) / S), j = Math.floor(Z / S); h += smooth(0.56, 0.68, p) * (8 + 26 * hash(i, j, 46) * smooth(0.56, 0.75, p)); } }
    const R0 = 196 + 22 * (n1 - 0.5), gully = 0.8 + 0.3 * rid(a * 5.2 + 0.4 * n1, r * 0.004, 47) + 0.12 * (n2 - 0.5), H = 92; return h + (r < R0 ? H * smooth(134, R0, r) ** 0.8 : H * Math.exp(-(r - R0) / 74)) * gully;
  },
  // 달고개: 칼날 같은 설산과 얼어붙은 골짜기 호수
  gu(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 52), m = N(X * 0.0048, Z * 0.0048, 51), k = smooth(0.44, 0.66, m), a = rid(X * 0.0085, Z * 0.0085, 53), b = rid(X * 0.021, Z * 0.021, 54), c = rid(X * 0.05, Z * 0.05, 55); let h = 4 + 5 * n2 + k * (18 + 118 * (a * a * 0.7 + b * b * 0.3 * a)) + 9 * c * c * k + 16 * b * b * (1 - k);
    if (r > 280) { const f = smooth(0.4, 0.36, m); h = lerp(h, 0.5, f); ice = f; } const g = smooth(138, 158, r + 16 * (n2 - 0.5)) * smooth(272, 226, r + 30 * (n2 - 0.5)); return Math.max(h, (h * 0.4 + 40 + 74 * a * b + 14 * c) * g + h * (1 - g));
  },
  // 큰뫼: 온 땅이 다랑이처럼 층졌고, 북쪽에 세상에서 가장 높은 산이 섰다
  san(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 62), g = Math.exp(-(((r - 204) / 40) ** 2)); let h = 4 + 46 * N(X * 0.0052, Z * 0.0052, 61) ** 1.3 + 16 * N(X * 0.012, Z * 0.012, 63) + 58 * g; h = shelf(h, 6.2) + 0.5 * n2;
    const d = Math.hypot(x - 120, z + 300) / 225; if (d < 1) h += 196 * (1 - d) ** 1.35 * lerp(1, 0.66 + 0.5 * rid(X * 0.019, Z * 0.019, 64), smooth(0.04, 0.4, d)); return h;
  },
};

// ---- 지도 ----
const H = new Float32Array(NX * NZ), worn = new Float32Array(NX * NZ), lava = new Float32Array(NX * NZ), frost = new Float32Array(NX * NZ);
/** 땅마다 정해진 자리: sites 작은 마을 셋, camps 적의 산채, marks 보스가 남긴 자국, ways 협곡, roads 큰길 [x, z, 가는 방향]. (지역 안의 자리) */
export const PLAN = {};
const at = (X, Z) => H[clamp(Math.round((Z - Z0) / CELL), 0, NZ - 1) * NX + clamp(Math.round((X - X0) / CELL), 0, NX - 1)];
/** 둥근 자리 안의 칸마다 f(칸, 거리, X, Z). */
const around = (X, Z, R, f) => { for (let j = Math.max(0, Math.floor((Z - R - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((Z + R - Z0) / CELL)); j <= j1; j++) for (let i = Math.max(0, Math.floor((X - R - X0) / CELL)), i1 = Math.min(NX - 1, Math.ceil((X + R - X0) / CELL)); i <= i1; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, d = Math.hypot(x - X, z - Z); if (d <= R) f(j * NX + i, d, x, z); } };
const flat = (X, Z, R, low = -99) => { const h = Math.max(low, at(X, Z)); around(X, Z, R + 11, (k, d) => { const q = smooth(R + 10, R, d); H[k] = lerp(H[k], h, q); if (q > 0.3) lava[k] = frost[k] = 0; }); return h; };

(function shape() {
  const w = new Float32Array(6), C = IDS.map((id) => ({ ...WILDS[id], id, f: BUILD[id], o: ORG[id], nooks: WILDS[id].clefts.map(nook) })), isles = IDS.flatMap((id) => WILDS[id].isles), heads = IDS.map((id) => { const [x, z, u, v, h] = WILDS[id].head; return [x + ORG[id][0], z + ORG[id][1], u, v, h, id]; });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const X = X0 + i * CELL, Z = Z0 + j * CELL, k = j * NX + i; if (Math.min(1440 - Math.abs(X), 852 - Math.abs(Z)) < -170 && (X < 470 || Z < -60)) { H[k] = -14.5; continue; } const c = inland(X, Z), n3 = N(X * 0.09, Z * 0.09, 81); shares(X, Z, w); let h = 0, sea = 0; fire = 0; let cold = 0;
    if (c > -20 || w[5] > 0) for (let q = 0; q < 6; q++) if (w[q] > 0.001) { const L = C[q], x = X - L.o[0], z = Z - L.o[1]; ice = 0; h += w[q] * L.f(x, z, Math.hypot(x, z), X, Z); cold += ice * w[q]; }
    sea = 1 - w[5];
    // 물길: 골이 파이고 물가는 완만하다
    for (const P of RIVERS) { if (Math.abs(X - P[2][0]) > 270) continue; const d = along(P, X, Z) + 9 * (N(X * 0.03, Z * 0.03, 82) - 0.5); if (d < 70 && c > -30) { h = Math.min(h, lerp(lerp(-3.4, 0.9 + n3, smooth(6, 11, d)), Math.max(h, 1.5), smooth(12, 66, d))); if (d < 40) cold = 0; } }
    // 불길: 얕은 용암
    if (X > 600 && Z < 0) for (const P of FIRES) { const d = along(P, X, Z) + 8 * (N(X * 0.04, Z * 0.04, 83) - 0.5); if (d < 46) { h = Math.min(h, lerp(lerp(-1.15, 1.6 + 2 * n3, smooth(8, 12, d)), Math.max(h, 2), smooth(12, 44, d))); fire = Math.max(fire, smooth(18, 10, d)); } }
    if (X > 600 && Z < 60) for (const [a, b, R] of POOLS) { if (Math.abs(X - a) > 82 || Math.abs(Z - b) > 82) continue; const d = Math.hypot(X - a, Z - b) + 14 * (N(X * 0.04, Z * 0.04, 84) - 0.5); if (d < R + 40) { h = Math.min(h, lerp(lerp(-1.2, 2 + 2 * n3, smooth(R - 3, R + 1, d)), Math.max(h, 2), smooth(R + 1, R + 38, d))); fire = Math.max(fire, smooth(R + 8, R - 1, d)); } }
    // 절벽 위의 너른 터
    for (const L of C) { const [a, b, R, T] = L.mesa; if (Math.abs(X - a - L.o[0]) > 60 || Math.abs(Z - b - L.o[1]) > 60) continue; const d = Math.hypot(X - a - L.o[0], Z - b - L.o[1]) + 9 * (N(X * 0.034, Z * 0.034, 85) - 0.5) + 5 * (n3 - 0.5); if (d < R + 12) { h = lerp(h, T * 0.6 + 2 * n3, smooth(R + 11, R + 5, d)); h = lerp(h, T + n3, smooth(R + 3, R - 4, d)); cold *= smooth(R, R + 12, d); } }
    // 바닷가: 모래밭이거나, 곧장 떨어지는 벼랑이거나
    if (c < 110) { const cliff = smooth(0.46, 0.58, N(X * 0.0085, Z * 0.0085, 86)); let g = lerp(lerp(h, 0.7, smooth(64, 12, c)), lerp(h, Math.max(h * 0.7, 25 + 5 * n3), smooth(80, 26, c)), cliff); g = lerp(g, -1.6 - 13.5 * smooth(0, -75, c) + 2 * n3, smooth(4, -4, c)); h = lerp(lerp(h, -14, smooth(-90, -190, c)), g, sea); cold *= smooth(20, 60, c); fire *= smooth(0, 20, c); }
    if (c < 30) for (const [a, b, R, T] of isles) { if (Math.abs(X - a) > 70 || Math.abs(Z - b) > 70) continue; const d = Math.hypot(X - a, Z - b); if (d < R * 2) h = Math.max(h, (T + 4 * n3) * smooth(1.12, 0.72, (d + 9 * (n3 - 0.5)) / R) - 1.6 * smooth(0.9, 1.6, d / R) - 14 * smooth(1.2, 2, d / R)); }
    // 폭포: 벼랑과 그 밑의 못
    for (const [a, b, u, v, T, id] of heads) { const x = X - a, z = Z - b; if (x > 74 || x < -74 || z > 74 || z < -74) continue; const d = Math.hypot(x, z); if (d > 74) continue; const t = x * u + z * v, s = Math.abs(x * v - z * u), wall = smooth(9, 15, t + 5 * (n3 - 0.5)) * smooth(48, 32, s + 6 * (n3 - 0.5)) * smooth(66, 44, t); if (t < 12) h = lerp(Math.min(h, 1.6 + n3), h, smooth(24, 44, d)); h = lerp(h, Math.max(h, T + 2 * n3), wall); if (t < 11) h = Math.min(h, lerp(id === 'bul' ? -1.2 : -3.8, Math.max(1, h), smooth(9, 14, d))); if (id === 'bul') fire = Math.max(fire, smooth(18, 12, d)); if (d < 40) cold = 0; }
    // 싸움터는 평평하고, 협곡 셋만이 안으로 통한다. 옆구리마다 숨은 골이 하나씩 있다
    for (const L of C) { const x = X - L.o[0], z = Z - L.o[1]; if (x > 292 || x < -292 || z > 292 || z < -292) continue; const r = Math.hypot(x, z); if (r > 292) continue; const n2 = N(X * 0.034, Z * 0.034, 87); h *= smooth(118, 146, r); fire *= smooth(150, 260, r); cold *= smooth(240, 292, r);
      if (r > 118) for (let q = 0; q < 3; q++) { const e = Math.abs(aside(L.clefts[q], x, z, r)) + 7 * (n2 - 0.5) + 2.5 * (n3 - 0.5), [qx, qz] = L.nooks[q], d = Math.min(e, Math.hypot(x - qx, z - qz) - 8 + 4 * (n3 - 0.5)); if (d < 26) { worn[k] = Math.max(worn[k], smooth(11, 5, d + 3 * (n3 - 0.5))); h = lerp(lerp(h, 1.4 + 1.6 * n2 + 0.5 * n3, smooth(118, 146, r)), h, Math.max(smooth(10, 19, d), smooth(272, 292, r))); } } }
    H[k] = h; lava[k] = fire; frost[k] = cold;
  }
  // ---- 큰길: 이웃한 협곡 어귀를 잇는다. 가파르면 깎고, 물을 만나면 둑이 된다 ----
  const far = new Float32Array(NX * NZ).fill(99), roads = Object.fromEntries(IDS.map((id) => [id, []])), gate = (L, c) => { const [x, z] = polar(midway(c, 276), 276); return [x + L.o[0], z + L.o[1]]; };
  for (const L of C) for (const c of L.clefts) {
    const M = C.find((q) => q.id === c[2]); if (!M || L.id > M.id) continue; const A = gate(L, c), B = gate(M, M.clefts.find((q) => q[2] === L.id)), len = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (B[1] - A[1]) / len, nz = -(B[0] - A[0]) / len, n = Math.round(len / 3), pts = [], bow = 46 * (hash(A[0] | 0, B[0] | 0, 9) > 0.5 ? 1 : -1);
    for (let i = 0; i <= n; i++) { const u = i / n, s = Math.sin(u * Math.PI * 2) * bow + 14 * Math.sin(u * 17) * Math.sin(u * Math.PI); pts.push([A[0] + (B[0] - A[0]) * u + nx * s, A[1] + (B[1] - A[1]) * u + nz * s]); }
    let y = pts.map(([x, z]) => Math.max(1.7, at(x, z))); for (let p = 0; p < 40; p++) y = y.map((v, i) => i && i < n ? (y[i - 1] + v * 2 + y[i + 1]) / 4 : Math.min(v, 3)); for (let i = 1; i <= n; i++) y[i] = Math.min(y[i], y[i - 1] + 1); for (let i = n - 1; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + 1);
    const best = new Map(); pts.forEach(([x, z], i) => around(x, z, 25, (k, d) => { const q = best.get(k); if (!q || d < q[0]) best.set(k, [d, y[i]]); })); for (const [k, [d, v]] of best) { const n3 = N((k % NX) * 0.4, Math.floor(k / NX) * 0.4, 88) - 0.5; H[k] = lerp(v, H[k], smooth(5.5, 23, d + 3 * n3)); worn[k] = Math.max(worn[k], 0.95 * smooth(6.5, 3, d + 4 * n3)); if (d < 14) lava[k] = frost[k] = 0; if (d < far[k]) far[k] = d; }
    for (let i = 0; i < n; i += 15) { const [x, z] = pts[i], [a, b] = pts[Math.min(n, i + 1)], id = LAND_AT(x, z), l = Math.hypot(a - x, b - z) || 1; if (Math.hypot(x - ORG[id][0], z - ORG[id][1]) > 285) roads[id].push([x - ORG[id][0], z - ORG[id][1], (a - x) / l, (b - z) / l]); }
  }
  // ---- 마을과 산채가 들어설 평평한 자리를 찾아 고른다 ----
  for (const L of C) {
    const [ox, oz] = L.o, used = L.nooks.map((q) => [...q, 0]), avoid = [[L.mesa[0], L.mesa[1], L.mesa[2] + 8], [L.head[0], L.head[1], 46]];
    const seek = (r0, r1, R, gap, kind = 0) => {
      let best = null, low = 1e9; for (let r = r0; r <= r1; r += 13) for (let a = 0; a < 360; a += 4) {
        const [x, z] = polar(a, r); if (Math.abs(x) > 462 || Math.abs(z) > 404) continue; const X = x + ox, Z = z + oz, h = at(X, Z); if (h < 1.8 || h > L.top || used.some((q) => Math.hypot(q[0] - x, q[1] - z) < (kind && q[2] === kind ? 250 : gap)) || avoid.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R)) continue;
        const road = far[Math.round((Z - Z0) / CELL) * NX + Math.round((X - X0) / CELL)]; if (road < R + 3) continue; let e = 0, wet = false; for (let k = 0; k < 16; k++) { const a = k * 0.785, q = at(X + Math.cos(a) * R * (k > 7 ? 1.7 : 0.9), Z + Math.sin(a) * R * (k > 7 ? 1.7 : 0.9)); if (k < 8 && q < 0.8) wet = true; e += Math.abs(q - h) * (k > 7 ? 0.4 : 1); } if (wet) continue; e += h * 0.05; if (e < low) { low = e; best = [x, z, kind]; }
      }
      // (마땅한 자리가 없으면 돋워서 만든다)
      if (!best) for (let a = 20, far2 = -1; a < 360; a += 40) { const [x, z] = polar(a, 345), d = Math.min(...used.map((q) => Math.hypot(q[0] - x, q[1] - z)), ...avoid.map((q) => Math.hypot(q[0] - x, q[1] - z))); if (Math.abs(z) < 404 && d > far2) { far2 = d; best = [x, z, kind]; } }
      used.push(best); flat(best[0] + ox, best[1] + oz, R, 2.4); return best;
    };
    const sites = [1, 2, 3].map(() => seek(292, 430, 17, 80, 1)), camps = [...L.nooks, seek(270, 420, 12, 72), seek(270, 420, 12, 72), seek(270, 430, 12, 62)], marks = L.clefts.map((c) => polar(midway(c, 258), 258)); marks.push(seek(272, 340, 8, 50));
    for (const [l, R] of [[sites, 9], [camps, 8]]) for (const [x, z] of l) around(x + ox, z + oz, R + 6, (k, d) => { worn[k] = Math.max(worn[k], smooth(R + 5, R - 2, d)); });
    flat(L.mesa[0] + ox, L.mesa[1] + oz, 22); for (const [a, b] of L.isles) flat(a, b, 8);
    PLAN[L.id] = { sites: sites.map(([x, z]) => [x, z]), camps: camps.map(([x, z]) => [x, z]), marks: marks.map(([x, z]) => [x, z]), roads: roads[L.id], ways: L.clefts.map((c) => Array.from({ length: 17 }, (_, i) => 264 - i * 8).map((r) => polar(midway(c, r), r))) };
  }
}());

const half = new Uint16Array(NX * NZ * 4); for (let i = 0, h = THREE.DataUtils.toHalfFloat; i < H.length; i++) { half[i * 4] = h(H[i]); half[i * 4 + 1] = h(worn[i]); half[i * 4 + 2] = h(lava[i]); half[i * 4 + 3] = h(frost[i]); }
export const wideMap = new THREE.DataTexture(half, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType); wideMap.minFilter = wideMap.magFilter = THREE.LinearFilter; wideMap.needsUpdate = true;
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
export const wideAt = (x, z) => heightG(x + ox, z + oz), wornG = (X, Z) => cell(worn, X, Z), lavaG = (X, Z) => cell(lava, X, Z), frostG = (X, Z) => cell(frost, X, Z), lavaAt = (x, z) => cell(lava, x + ox, z + oz);
/** 이 너머는 끝없는 바다다: 세계의 가장자리에서 붙든다. */
export const fence = (p) => { p.x = clamp(p.x, -1680 - ox, 1680 - ox); p.z = clamp(p.z, -1090 - oz, 1090 - oz); };
export const WIDE_GLSL = `uniform sampler2D uWide; uniform vec2 uOrg; vec4 wideQ(vec2 p) { return texture2D(uWide, ((p + uOrg - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / ${CELL.toFixed(1)} + 0.5) / vec2(${NX.toFixed(1)}, ${NZ.toFixed(1)})); } float wornAt(vec2 p) { return wideQ(p).g; } float wideAt(vec2 p) { return wideQ(p).r; }`;
/** 볼만한 자리: 산꼭대기, 절벽 위, 폭포 아래, 섬. (지역 안의 자리) */
export function sights(id) {
  const W = WILDS[id], [a, b] = ORG[id], isle = ([X, Z]) => [X - a, Z - b]; let peak = [0, -300], top = -1; for (let z = -400; z <= 400; z += 8) for (let x = -470; x <= 470; x += 8) { const h = at(x + a, z + b); if (Math.hypot(x, z) > 275 && h > top) { top = h; peak = [x, z]; } } flat(peak[0] + a, peak[1] + b, 5);
  return { peak, mesa: W.mesa.slice(0, 2), head: W.head.slice(0, 2), up: W.head.slice(2, 4), isle: isle(W.isles[0]), isle2: isle(W.isles[1]) };
}
/** 바다가 깊은 자리 하나. (지역 안의 자리) */
export function deepSpot(id) {
  const [a, b] = ORG[id], [I, J] = WILDS[id].isles[0]; let best = [I - a, J - b], low = 0; for (let r = 60; r < 130; r += 8) for (let t = 0; t < 6.28; t += 0.3) { const X = I + Math.cos(t) * r, Z = J + Math.sin(t) * r, y = at(X, Z); if (Math.abs(X) < 1650 && Math.abs(Z) < 1060 && y < low - 0.3 && y > -14.5) { low = y; best = [X - a, Z - b]; } } return best;
}
/** 지도 그림에 쓸 것: 칸마다의 높이와 불, 얼음. */
export const MAP = { H, lava, frost, worn };
