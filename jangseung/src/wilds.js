// 여섯 지역이 이어진 큰 세계의 땅: 동서 약 3km, 남북 약 2km의 들쭉날쭉한 섬. 사이에 문도 막도 없다.
// 4m마다 높이를 하나씩 적은 지도 한 장이고, 땅 그물도 같은 자리에 매듭이 있어 보이는 땅과 밟는 땅이 꼭 맞는다.
// 지역마다 자리도 넓이도 땅을 빚는 법도 다르다. 보스가 있는 싸움터도 저마다 다르게 놓인다:
// 트인 들, 협곡이 넓어지는 자리, 바다의 섬, 한쪽이 무너진 분화구, 얼음 호숫가, 큰 산의 벼랑 밑.
// 셈은 온 세계의 자리(X, Z)로 하고, 놀이는 지금 있는 지역의 싸움터를 (0, 0)으로 본다. 지역이 바뀌면 원점이 옮겨 간다.
import * as THREE from '../vendor/three.module.min.js';

export const CELL = 4, SPREAD = 1360, X0 = -1792, Z0 = -1216, NX = 897, NZ = 609, SEA = -0.42;
/** 싸움터의 한가운데. 북쪽이 -z. (땅 그물의 칸에 맞도록 x는 128의 배수, z는 거기에 64를 더한 수) */
export const ORG = { gu: [-640, -704], san: [128, -192], bul: [1152, -576], yeo: [-1024, 192], cheon: [-128, 704], yong: [1024, 448] };
const IDS = Object.keys(ORG), DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { let k = (v - a) / (b - a); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
const polar = (a, r) => [Math.sin(a * DEG) * r, -Math.cos(a * DEG) * r];
const hash = (i, j, s) => { let k = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1440662683)) | 0; k = Math.imul(k ^ (k >>> 13), 1274126177); k = Math.imul(k ^ (k >>> 15), 1103515245); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
/** 0..1의 부드러운 잡음. s는 씨앗. */
const N = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; };
const rid = (x, y, s) => 1 - Math.abs(2 * N(x, y, s) - 1);
/** 층층이 깎인 벼랑: 턱은 평평하고 그 사이는 곧추선다. */
const shelf = (h, S) => { const u = h / S, i = Math.floor(u); return S * (i + 0.12 * (u - i) + 0.88 * smooth(0.5, 0.86, u - i)); };

// ---- 지역마다 정해 둔 것 ----
// mesa 절벽 위 너른 터 [x, z, 반지름, 높이], head 폭포 밑 못 [x, z, 위로 오르는 방향, 높이], isles 먼바다의 섬(온 세계의 자리) [X, Z, 반지름, 높이], top 마을이 설 수 있는 높이, wide 땅의 넓이(클수록 이웃을 밀어낸다)
export const WILDS = {
  cheon: { wide: 60, mesa: [300, -150, 32, 40], head: [-250, -140, -0.4, -0.92, 30], isles: [[-330, 1085, 26, 18], [330, 1080, 24, 26]], top: 26 },
  yeo: { wide: 40, mesa: [150, 270, 34, 74], head: [-190, -170, -0.3, -0.95, 50], isles: [[-1600, 420, 28, 24], [-1250, 800, 30, 16]], top: 78 },
  yong: { wide: 30, mesa: [-300, 60, 32, 52], head: [250, 190, 0.6, 0.8, 46], isles: [[1180, 1060, 34, 20], [1610, 420, 30, 30]], top: 20 },
  bul: { wide: -20, mesa: [-90, 330, 34, 42], head: [240, 210, 0.7, 0.7, 40], isles: [[1180, -1060, 26, 24], [1630, -640, 28, 32]], top: 34 },
  gu: { wide: 0, mesa: [-250, 210, 32, 58], head: [200, 250, 0.9, 0.4, 44], isles: [[-1330, -960, 28, 28], [-1350, -330, 32, 14]], top: 60 },
  san: { wide: 50, mesa: [-330, 60, 36, 66], head: [270, 40, 0.5, -0.87, 40], isles: [[60, -1075, 26, 20], [640, -960, 28, 30]], top: 64 },
};
/** 물길과 불길(온 세계의 자리). */
const RIVERS = [[[-250, -330], [-330, -170], [-270, -20], [-400, 130], [-370, 290], [-520, 430], [-500, 600], [-640, 760], [-660, 1000]], [[430, -330], [500, -210], [440, -90], [540, 20], [600, 160]], [[-905, -470], [-960, -390], [-1080, -350], [-1200, -300]]];
const FIRES = [[[1350, -640], [1420, -600], [1440, -500], [1530, -430]], [[1190, -330], [1240, -260], [1180, -190], [1230, -90]], [[1050, -810], [970, -850], [990, -960]]], POOLS = [[1310, -450, 30], [1235, -262, 34], [962, -846, 26], [1440, -545, 28], [900, -640, 24]];
/** 이웃을 잇는 큰길. 싸움터 가장자리에서 나와 사이의 자리들을 지나 저쪽 싸움터로 든다. (온 세계의 자리) */
export const LINKS = [['gu', 'san', [[-470, -590], [-380, -430], [-160, -230], [-60, -100]]], ['san', 'cheon', [[210, 20], [120, 190], [190, 330], [20, 480]]], ['yeo', 'cheon', [[-800, 60], [-660, 130], [-590, 330], [-430, 520]]], ['gu', 'yeo', [[-620, -500], [-720, -330], [-640, -130], [-770, 40]]], ['cheon', 'yong', [[80, 800], [330, 820], [520, 680], [700, 560]]], ['san', 'bul', [[340, -130], [600, -360], [800, -390], [960, -400]]], ['yong', 'bul', [[1180, 270], [1080, 110], [1130, -60], [1010, -220], [1000, -400]]]];
/** 외딴 샛길: 산채와 볼거리로 간다. */
const SPURS = [['yeo', [[-1250, 330], [-1370, 330], [-1430, 200]]], ['cheon', [[-300, 850], [-480, 830]]], ['bul', [[1000, -400], [860, -500], [830, -600]]], ['yong', [[820, 380], [740, 260]]], ['san', [[-60, -80], [-200, 40]]], ['gu', [[-820, -760], [-960, -840]]]];
/** 바닷가를 이루는 둥근 덩어리들 [X, Z, 반지름]. 서로 녹아 붙어 만과 반도가 된다. */
const MASS = [[-720, -720, 400], [-990, -800, 210], [150, -480, 470], [-250, -290, 280], [-1130, 180, 400], [-860, 470, 270], [-480, 130, 260], [-170, 690, 330], [240, 750, 230], [120, 180, 330], [1180, -620, 360], [800, -400, 170], [1120, -230, 190], [1010, 440, 520]];
/** 억새벌의 오름: 싸움터 북쪽에 초승달처럼 늘어서고 나머지는 멀리 흩어졌다. */
const OREUM = [[-70, -260, 46, 105], [90, -290, 74, 140], [250, -20, 30, 85], [390, 90, 44, 100], [-330, 60, 34, 85], [-130, 235, 24, 70]];
const along = (P, x, z) => { let d = 1e9; for (let k = 0; k < P.length - 1; k++) { const [ax, az] = P[k], bx = P[k + 1][0] - ax, bz = P[k + 1][1] - az, u = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)), q = Math.hypot(x - ax - bx * u, z - az - bz * u); if (q < d) d = q; } return d; };

/** 어느 자리가 어느 지역인지: 여섯 몫을 out에 적는다. 경계는 가까운 싸움터를 따라 구불구불하고 백 미터쯤에 걸쳐 섞인다. */
const O = IDS.map((id) => [...ORG[id], WILDS[id].wide]), D = new Float64Array(6);
/** 넓게 굽이치는 것들은 16m마다 재어 두고 사이를 잇는다: 경계의 흔들림 둘과 바닷가까지의 거리. */
const GN = (NX - 1) / 4 + 1, GM = (NZ - 1) / 4 + 1, sway = [0, 1, 2].map(() => new Float32Array(GN * GM));
for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) {
  const X = X0 + i * CELL * 4, Z = Z0 + j * CELL * 4, k = j * GN + i, W = (s, t) => 230 * (N(X * 0.0042, Z * 0.0042, s) - 0.5) + 50 * (N(X * 0.016, Z * 0.016, t) - 0.5); sway[0][k] = W(91, 93); sway[1][k] = W(92, 94);
  let e = 0; for (const [a, b, r] of MASS) e += Math.exp(Math.max(-600, r - Math.hypot(X - a, Z - b)) / 45); sway[2][k] = Math.max(-400, 45 * Math.log(e + 1e-9)) + 170 * (N(X * 0.0052, Z * 0.0052, 77) - 0.5) + 40 * (N(X * 0.021, Z * 0.021, 78) - 0.5);
}
const swayed = (A, X, Z) => { const u = clamp((X - X0) / CELL / 4, 0, GN - 1.001), v = clamp((Z - Z0) / CELL / 4, 0, GM - 1.001), i = Math.floor(u), j = Math.floor(v), k = j * GN + i, f = u - i, g = v - j; return lerp(lerp(A[k], A[k + 1], f), lerp(A[k + GN], A[k + GN + 1], f), g); };
const reach = (X, Z) => { const a = X + swayed(sway[0], X, Z), b = Z + swayed(sway[1], X, Z); let low = 1e9; for (let i = 0; i < 6; i++) { const d = D[i] = Math.hypot(a - O[i][0], b - O[i][1]) - O[i][2]; if (d < low) low = d; } return low; };
export function shares(X, Z, out) { const low = reach(X, Z); let sum = 0; for (let i = 0; i < 6; i++) sum += out[i] = smooth(130, 0, D[i] - low); for (let i = 0; i < 6; i++) out[i] /= sum; return out; }
export const SHARE = IDS;
const LAND_AT = (X, Z) => { const low = reach(X, Z); return IDS[D.indexOf(low)]; };
export const landAt = LAND_AT;
/** 지금 땅(id)에서 이웃 땅으로 얼마나 깊이 들어섰는지. 아직 제 땅이면 0. */
export const strayed = (id, X, Z) => { const low = reach(X, Z); return (D[IDS.indexOf(id)] - low) / 2; };
/** 바닷가에서 안쪽으로 들어온 거리. 바다면 0보다 작다. */
const inland = (X, Z) => swayed(sway[2], X, Z);

// ---- 땅을 빚는 여섯 가지 법: (지역 안의 자리 x, z, 가운데서의 거리 r, 온 세계의 자리 X, Z) ----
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
    const t = x * 0.82 - z * 0.57, s = Math.abs(x * 0.57 + z * 0.82 - 74 * Math.sin(t / 150) * smooth(110, 300, Math.abs(t))) + 34 * (n2 - 0.5) + 26 * (N(X * 0.011, Z * 0.011, 13) - 0.5), W = lerp(150, 30, smooth(60, 330, Math.abs(t))); k = lerp(0.2, k, smooth(200, 330, r)); k = Math.min(k, 0.02 + Math.max(0, s - W) * 0.0021 * (Math.abs(t) < 620 ? 1 : 9));
    let h = shelf(P * smooth(0.016, 0.105, k + 0.014 * (n2 - 0.5)), 12.4) + 2 + 2.4 * n2; const p = N(X * 0.0095, Z * 0.0095, 16) + 0.05 * (n2 - 0.5); h += smooth(0.63, 0.665, p) * 17 * smooth(0.07, 0.1, k) + smooth(0.74, 0.77, p) * 15 * smooth(0.07, 0.1, k);
    return lerp(h, -2.8, smooth(0.0105, 0.006, k));
  },
  // 용소: 얕은 바다에 돌기둥 섬이 숲처럼 섰다. 모래톱이 길이 된다
  yong(x, z, r, X, Z) {
    const n2 = N(X * 0.03, Z * 0.03, 22); let h = -3.4 - 6 * N(X * 0.008, Z * 0.008, 21) - 2 * n2; const b = Math.abs(N(X * 0.0062, Z * 0.0062, 23) - 0.5); h = lerp(h, 0.7 + 1.5 * n2, smooth(0.055, 0.022, b)); const L = N(X * 0.0088, Z * 0.0088, 24) + 0.06 * (n2 - 0.5); h = lerp(h, 3 + 6 * n2 + 5 * smooth(0.7, 0.8, L), smooth(0.6, 0.64, L));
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
  const w = new Float32Array(6), C = IDS.map((id) => ({ ...WILDS[id], id, f: BUILD[id], o: ORG[id] })), isles = IDS.flatMap((id) => WILDS[id].isles), heads = IDS.map((id) => { const [x, z, u, v, h] = WILDS[id].head; return [x + ORG[id][0], z + ORG[id][1], u, v, h, id]; });
  for (const P of RIVERS) { P.lo = Math.min(...P.map((p) => p[0])); P.hi = Math.max(...P.map((p) => p[0])); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const X = X0 + i * CELL, Z = Z0 + j * CELL, k = j * NX + i; const c = inland(X, Z); if (c < -260) { H[k] = -14.5; continue; } const n3 = N(X * 0.09, Z * 0.09, 81); shares(X, Z, w); let h = 0, sea = 0; fire = 0; let cold = 0;
    if (c > -20 || w[5] > 0) for (let q = 0; q < 6; q++) if (w[q] > 0.001) { const L = C[q], x = X - L.o[0], z = Z - L.o[1]; ice = 0; h += w[q] * L.f(x, z, Math.hypot(x, z), X, Z); cold += ice * w[q]; }
    sea = 1 - w[5];
    // 물길: 골이 파이고 물가는 완만하다
    for (const P of RIVERS) { if (X < P.lo - 80 || X > P.hi + 80) continue; const d = along(P, X, Z) + 9 * (N(X * 0.03, Z * 0.03, 82) - 0.5); if (d < 70 && c > -30) { h = Math.min(h, lerp(lerp(-3.4, 0.9 + n3, smooth(6, 11, d)), Math.max(h, 1.5), smooth(12, 66, d))); if (d < 40) cold = 0; } }
    // 불길: 얕은 용암
    if (X > 760 && Z < 20) for (const P of FIRES) { const d = along(P, X, Z) + 8 * (N(X * 0.04, Z * 0.04, 83) - 0.5); if (d < 46) { h = Math.min(h, lerp(lerp(-1.15, 1.6 + 2 * n3, smooth(8, 12, d)), Math.max(h, 2), smooth(12, 44, d))); fire = Math.max(fire, smooth(18, 10, d)); } }
    if (X > 760 && Z < 20) for (const [a, b, R] of POOLS) { if (Math.abs(X - a) > 82 || Math.abs(Z - b) > 82) continue; const d = Math.hypot(X - a, Z - b) + 14 * (N(X * 0.04, Z * 0.04, 84) - 0.5); if (d < R + 40) { h = Math.min(h, lerp(lerp(-1.2, 2 + 2 * n3, smooth(R - 3, R + 1, d)), Math.max(h, 2), smooth(R + 1, R + 38, d))); fire = Math.max(fire, smooth(R + 8, R - 1, d)); } }
    // 절벽 위의 너른 터
    for (const L of C) { const [a, b, R, T] = L.mesa; if (Math.abs(X - a - L.o[0]) > 60 || Math.abs(Z - b - L.o[1]) > 60) continue; const d = Math.hypot(X - a - L.o[0], Z - b - L.o[1]) + 9 * (N(X * 0.034, Z * 0.034, 85) - 0.5) + 5 * (n3 - 0.5); if (d < R + 12) { h = lerp(h, T * 0.6 + 2 * n3, smooth(R + 11, R + 5, d)); h = lerp(h, T + n3, smooth(R + 3, R - 4, d)); cold *= smooth(R, R + 12, d); } }
    // 바닷가: 모래밭이거나, 곧장 떨어지는 벼랑이거나
    if (c < 110) { const cliff = smooth(0.46, 0.58, N(X * 0.0085, Z * 0.0085, 86)); let g = lerp(lerp(h, 0.7, smooth(64, 12, c)), lerp(h, Math.max(h * 0.7, 25 + 5 * n3), smooth(80, 26, c)), cliff); g = lerp(g, -1.6 - 13.5 * smooth(0, -75, c) + 2 * n3, smooth(4, -4, c)); h = lerp(lerp(h, -14, smooth(-90, -190, c)), g, sea); cold *= smooth(20, 60, c); fire *= smooth(0, 20, c); }
    if (c < 30) for (const [a, b, R, T] of isles) { if (Math.abs(X - a) > 70 || Math.abs(Z - b) > 70) continue; const d = Math.hypot(X - a, Z - b); if (d < R * 2) h = Math.max(h, (T + 4 * n3) * smooth(1.12, 0.72, (d + 9 * (n3 - 0.5)) / R) - 1.6 * smooth(0.9, 1.6, d / R) - 14 * smooth(1.2, 2, d / R)); }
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
    for (let i = 0; i < n; i += 15) { const [x, z] = pts[i], [a, b] = pts[Math.min(n, i + 1)], id = LAND_AT(x, z), l = Math.hypot(a - x, b - z) || 1; if (Math.hypot(x - ORG[id][0], z - ORG[id][1]) > 170) roads[id].push([x - ORG[id][0], z - ORG[id][1], (a - x) / l, (b - z) / l]); }
  }
  // ---- 마을과 산채가 들어설 평평한 자리를 찾아 고른다 ----
  for (const L of C) {
    const [ox, oz] = L.o, used = [], avoid = [[L.mesa[0], L.mesa[1], L.mesa[2] + 8], [L.head[0], L.head[1], 46]];
    const seek = (r0, r1, R, gap, kind = 0) => {
      let best = null, low = 1e9; for (let r = r0; r <= r1; r += 13) for (let a = 0; a < 360; a += 4) {
        const [x, z] = polar(a, r); const X = x + ox, Z = z + oz, h = at(X, Z); if (Math.abs(X) > 1640 || Math.abs(Z) > 1050 || strayed(L.id, X, Z) > 0 || Math.min(...D.map((d, i) => (IDS[i] === L.id ? 1e9 : d))) - D[IDS.indexOf(L.id)] < 50) continue; if (h < 1.8 || h > L.top || used.some((q) => Math.hypot(q[0] - x, q[1] - z) < (kind && q[2] === kind ? 250 : gap)) || avoid.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R)) continue;
        const road = far[Math.round((Z - Z0) / CELL) * NX + Math.round((X - X0) / CELL)]; if (road < R + 3) continue; let e = 0, wet = false; for (let k = 0; k < 16; k++) { const a = k * 0.785, q = at(X + Math.cos(a) * R * (k > 7 ? 1.7 : 0.9), Z + Math.sin(a) * R * (k > 7 ? 1.7 : 0.9)); if (k < 8 && q < 0.8) wet = true; e += Math.abs(q - h) * (k > 7 ? 0.4 : 1); } if (wet) continue; e += h * 0.05; if (e < low) { low = e; best = [x, z, kind]; }
      }
      // (마땅한 자리가 없으면 돋워서 만든다)
      if (!best) for (let a = 20, far2 = -1; a < 360; a += 40) { const [x, z] = polar(a, 345), d = Math.min(...used.map((q) => Math.hypot(q[0] - x, q[1] - z)), ...avoid.map((q) => Math.hypot(q[0] - x, q[1] - z))); if (LAND_AT(x + ox, z + oz) === L.id && d > far2) { far2 = d; best = [x, z, kind]; } }
      used.push(best); flat(best[0] + ox, best[1] + oz, R, 2.4); return best;
    };
    const sites = [1, 2, 3].map(() => seek(275, 520, 17, 80, 1)), camps = [seek(165, 240, 12, 84), ...[1, 2, 3, 4, 5].map((k) => seek(190, 330 + k * 34, 12, 84))], marks = [1, 2, 3, 4].map((k) => seek(160, 250 + k * 40, 8, 60, 2));
    for (const [l, R] of [[sites, 9], [camps, 8]]) for (const [x, z] of l) around(x + ox, z + oz, R + 6, (k, d) => { worn[k] = Math.max(worn[k], smooth(R + 5, R - 2, d)); });
    flat(L.mesa[0] + ox, L.mesa[1] + oz, 22); for (const [a, b] of L.isles) flat(a, b, 8);
    PLAN[L.id] = { sites: sites.map(([x, z]) => [x, z]), camps: camps.map(([x, z]) => [x, z]), marks: marks.map(([x, z]) => [x, z]), roads: roads[L.id], ways: ways[L.id] };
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
  const W = WILDS[id], [a, b] = ORG[id], isle = ([X, Z]) => [X - a, Z - b]; let peak = [0, -300], top = -1; for (let z = -520; z <= 520; z += 8) for (let x = -560; x <= 560; x += 8) { const h = at(x + a, z + b); if (h > top && Math.hypot(x, z) > 180 && LAND_AT(x + a, z + b) === id) { top = h; peak = [x, z]; } } flat(peak[0] + a, peak[1] + b, 5);
  return { peak, mesa: W.mesa.slice(0, 2), head: W.head.slice(0, 2), up: W.head.slice(2, 4), isle: isle(W.isles[0]), isle2: isle(W.isles[1]) };
}
/** 바다가 깊은 자리 하나. (지역 안의 자리) */
export function deepSpot(id) {
  const [a, b] = ORG[id], [I, J] = WILDS[id].isles[0]; let best = [I - a, J - b], low = 0; for (let r = 60; r < 130; r += 8) for (let t = 0; t < 6.28; t += 0.3) { const X = I + Math.cos(t) * r, Z = J + Math.sin(t) * r, y = at(X, Z); if (Math.abs(X) < 1650 && Math.abs(Z) < 1060 && y < low - 0.3 && y > -14.5) { low = y; best = [X - a, Z - b]; } } return best;
}
/** 그 땅의 언저리까지 남은 거리. */
export const near = (id, X, Z) => Math.max(0, Math.hypot(X - ORG[id][0], Z - ORG[id][1]) - 560);
export const MAP = { H, lava, frost, worn };
