// 싸움터 바깥의 넓은 땅: 바다와 섬, 큰 산, 깎아지른 절벽, 폭포에서 바다로 흐르는 계곡. 지름 약 1km.
// 싸움터는 층층이 깎인 돌산맥이 빙 둘러 숨기고 있고, 굽은 협곡 몇 개만이 안으로 통한다.
// 4m마다 높이를 하나씩 적은 지도 한 장이고, 땅 그물도 같은 자리에 매듭이 있어 보이는 땅과 밟는 땅이 꼭 맞는다.
import * as THREE from '../vendor/three.module.min.js';

export const WIDE = 512, CELL = 4, WN = (WIDE * 2) / CELL + 1, SEA = -0.42;
const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const polar = (a, r) => [Math.sin(a * DEG) * r, -Math.cos(a * DEG) * r];
/** 각은 북쪽이 0, 시계 방향. flip이면 동서를 뒤집는다. 고개는 ±59도에 있다.
 *  sea [방향, 해안까지 거리], river 상류부터 [각, 거리], gorge 계곡 벽 높이, peaks [각, 거리, 높이, 반지름, 분화구], mesas [각, 거리, 반지름, 높이], isles [바다 쪽 거리, 옆, 반지름, 높이], clefts 협곡 [각, 휘는 정도], wall 산맥 높이 */
export const WILDS = {
  cheon: { clefts: [[24, -26], [96, 24], [318, -26]], wall: 56, sea: [135, 262], river: [[238, 372], [226, 296], [205, 236], [180, 222], [160, 262], [146, 330]], gorge: 27, peaks: [[0, 372, 128, 150], [-28, 392, 86, 105], [30, 384, 92, 110], [252, 440, 70, 90]], mesas: [[276, 262, 62, 40], [294, 372, 44, 54]], isles: [[352, -60, 24, 22], [402, 70, 36, 13], [330, 118, 13, 30]] },
  yeo: { clefts: [[22, -24], [92, -24], [306, -26]], wall: 52, flip: 1, sea: [128, 292], river: [[250, 330], [232, 262], [208, 214], [184, 226], [158, 270], [138, 350]], gorge: 34, peaks: [[-12, 352, 104, 140], [24, 400, 112, 130], [-38, 420, 74, 90], [266, 430, 82, 100]], mesas: [[210, 380, 60, 48], [286, 300, 50, 32]], isles: [[372, 40, 30, 18], [360, -96, 15, 34]] },
  yong: { clefts: [[28, -24], [140, 22], [318, -24]], wall: 60, sea: [180, 226], river: [[262, 392], [252, 312], [236, 246], [214, 236], [198, 270]], gorge: 24, peaks: [[6, 366, 140, 140], [-26, 372, 104, 100], [36, 404, 88, 100], [274, 452, 74, 80]], mesas: [[104, 276, 58, 44], [122, 350, 40, 30]], isles: [[318, -120, 32, 26], [344, 30, 42, 15], [292, 108, 15, 38], [420, -40, 20, 48], [400, 150, 34, 12]] },
  bul: { clefts: [[26, -26], [118, -20], [316, -26]], wall: 64, flip: 1, sea: [140, 302], river: [[222, 392], [230, 310], [214, 240], [186, 216], [160, 250], [146, 344]], gorge: 40, peaks: [[0, 362, 132, 175, 1], [34, 420, 70, 90], [-34, 410, 78, 95], [262, 420, 90, 110]], mesas: [[282, 262, 56, 46], [100, 300, 50, 36]], isles: [[382, 20, 34, 30], [360, -90, 16, 24]] },
  gu: { clefts: [[24, -24], [134, -22], [312, -26]], wall: 70, sea: [158, 280], river: [[256, 360], [240, 280], [218, 226], [196, 224], [176, 276], [164, 340]], gorge: 32, peaks: [[-8, 356, 158, 150], [22, 382, 138, 125], [-36, 410, 110, 105], [270, 440, 96, 100], [86, 420, 84, 95]], mesas: [[102, 270, 52, 50]], isles: [[356, -50, 26, 34], [372, 80, 34, 14]] },
  san: { clefts: [[26, -25], [104, 22], [316, -26]], wall: 62, sea: [170, 288], river: [[262, 380], [248, 300], [226, 236], [204, 226], [184, 280], [172, 344]], gorge: 30, peaks: [[4, 368, 146, 150], [-26, 396, 112, 120], [32, 398, 104, 115], [276, 440, 92, 100]], mesas: [[118, 274, 56, 46], [292, 330, 44, 36]], isles: [[360, -60, 28, 26], [376, 84, 34, 14]] },
};
/** 협곡 한가운데에서 옆으로 벗어난 거리. */
const midway = ([a, bend], r) => a + bend * Math.sin(((r - 135) / 125) * Math.PI);
const aside = (c, x, z, r) => { const d = Math.atan2(x, -z) / DEG - midway(c, r), k = ((((d + 180) % 360) + 360) % 360 - 180) * DEG * r, s = c[1] * Math.cos(((r - 135) / 125) * Math.PI) * (Math.PI / 125) * DEG * r; return k / Math.sqrt(1 + s * s); };
/** 층층이 깎인 벼랑: 턱은 평평하고 그 사이는 곧추선다. */
const shelf = (h, S) => { const u = h / S, i = Math.floor(u); return S * (i + 0.12 * (u - i) + 0.88 * smooth(0.5, 0.86, u - i)); };
/** 땅마다 정해 둔 자리: sites 작은 마을 셋, camps 적의 산채 [x, z], marks 보스가 남긴 자국. */
export const PLAN = {};
// (둘째 칸은 사람이 다녀 풀이 벗겨진 정도)
const wide = new Float32Array(WN * WN), worn = new Float32Array(WN * WN), half = new Uint16Array(WN * WN * 2), kept = new Map();
export const wideMap = new THREE.DataTexture(half, WN, WN, THREE.RGFormat, THREE.HalfFloatType); wideMap.minFilter = wideMap.magFilter = THREE.LinearFilter;
export const uSea = { value: new THREE.Vector2(0, 1) };

/** 협곡 옆구리의 막다른 골. */
const nook = (c) => { const R = 196, a = midway(c, R), side = Math.sign(c[1]); return polar(a + (side * 27) / R / DEG, R); };
/** 마을과 산채가 들어설 평평한 자리를 찾아 고른다. */
function lay(out, W, f, passes, avoid) {
  const at = (x, z) => out[clamp(Math.round((z + WIDE) / CELL), 0, WN - 1) * WN + clamp(Math.round((x * f + WIDE) / CELL), 0, WN - 1)], used = [];
  const flat = (x, z, R) => { const n = WN, h0 = at(x, z), i0 = Math.floor((x * f - R - 10 + WIDE) / CELL), j0 = Math.floor((z - R - 10 + WIDE) / CELL), m = Math.ceil((R * 2 + 20) / CELL); for (let j = j0; j <= j0 + m; j++) for (let i = i0; i <= i0 + m; i++) { const d = Math.hypot(i * CELL - WIDE - x * f, j * CELL - WIDE - z), k = j * n + i; out[k] = lerp(h0, out[k], smooth(R, R + 9, d)); } };
  const seek = (r0, r1, R, gap, wide = 0) => { let best = null, low = 1e9; for (let r = r0; r <= r1; r += 14) for (let a = 0; a < 360; a += 5) {
    const [x, z] = polar(a, r), h = at(x, z); if (h < 1.8 || h > 34 || used.some((q) => Math.hypot(q[0] - x, q[1] - z) < gap || (wide && q[2] === wide && Math.abs((((a - q[3]) % 360) + 540) % 360 - 180) < 58)) || avoid.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + R + 8) || passes.some(([px, pz]) => x * px + z * pz > 0 && Math.abs(z * px - x * pz) < 24 + R)) continue;
    let e = 0, wet = false; for (let k = 0; k < 16; k++) { const q = at(x + Math.cos(k * 0.785) * R * (k > 7 ? 1.7 : 0.9), z + Math.sin(k * 0.785) * R * (k > 7 ? 1.7 : 0.9)); if (q < 0.8) wet = true; e += Math.abs(q - h) * (k > 7 ? 0.4 : 1); } if (wet) continue; e += h * 0.12; if (e < low) { low = e; best = [x, z, wide, a]; } } if (best) { used.push(best); flat(best[0], best[1], R); } return best; };
  const nooks = W.clefts.map(nook); for (const q of nooks) used.push([...q, 0, 0]);
  const sites = [1, 2, 3].map(() => seek(292, 400, 17, 80, 1)).filter(Boolean), camps = [...nooks, seek(262, 380, 12, 70), seek(262, 380, 12, 70), seek(262, 400, 12, 60)].filter(Boolean), marks = W.clefts.map((c) => polar(midway(c, 258), 258)); { const q = seek(270, 330, 8, 50); if (q) marks.push(q); }
  const out2 = (l) => l.map(([x, z]) => [x * f, z]); return { sites: out2(sites), camps: out2(camps), marks: out2(marks), ways: W.clefts.map((c) => Array.from({ length: 17 }, (_, i) => 264 - i * 8).map((r) => { const [x, z] = polar(midway(c, r), r); return [x * f, z]; })) };
}

export function spread(id, seed, noise, passes) {
  const W = WILDS[id], f = W.flip ? -1 : 1, [sa, sd] = W.sea, [sx, sz] = polar(sa, 1); uSea.value.set(sx * f, sz);
  if (!kept.has(id)) {
    const out = new Float32Array(WN * WN), foot = new Float32Array(WN * WN), river = W.river.map(([a, r]) => polar(a, r)), peaks = W.peaks.map(([a, r, ...o]) => [...polar(a, r), ...o]), mesas = W.mesas.map(([a, r, ...o]) => [...polar(a, r), ...o]), isles = W.isles.map(([s, t, ...o]) => [sx * s - sz * t, sz * s + sx * t, ...o]), S = seed * 17;
    for (let j = 0; j < WN; j++) for (let i = 0; i < WN; i++) {
      const x0 = i * CELL - WIDE, z = j * CELL - WIDE, x = x0 * f, r = Math.hypot(x, z), m = smooth(118, 168, r); if (!m) continue;
      const n1 = noise(x * 0.011 + S, z * 0.011), n2 = noise(x * 0.034, z * 0.034 + S), n3 = noise(x * 0.09 + 5, z * 0.09), rid = 1 - Math.abs(2 * noise(x * 0.021 + 3, z * 0.021 + S) - 1);
      const s = x * sx + z * sz, t = -x * sz + z * sx, C = sd + 70 * (noise(t * 0.013 + S, 1.5) - 0.5) + 12 * (n2 - 0.5), shore = smooth(C - 110, C - 20, s);
      let h = 2 + 7 * n2 + 20 * smooth(0.45, 0.85, n1) + 1.5 * n3;
      // 가장자리의 산줄기
      h += 62 * smooth(405, 500, r) * (0.45 + 0.55 * rid) * (1 - smooth(C - 200, C - 90, s));
      for (const [px, pz, H, R, hole] of peaks) { const q = (Math.hypot(x - px, z - pz) + 34 * (n2 - 0.5) * smooth(12, 60, Math.hypot(x - px, z - pz))) / R; if (q < 1) { const k = 1 - Math.max(0.05, q); let c = H * k ** 1.45 * lerp(1, 0.62 + 0.5 * rid, smooth(0.04, 0.35, q)); if (hole) c = Math.min(c, H * (0.42 + 0.9 * Math.max(0, q - 0.05))); h += c; } }
      // 절벽 위의 너른 터: 두 단으로 솟는다
      for (const [px, pz, R, H] of mesas) { const d = Math.hypot(x - px, z - pz) + 26 * (n2 - 0.5) + 8 * (n3 - 0.5); h = lerp(h, H * 0.62 + 2 * n3, smooth(R + 3, R - 4, d)); h = lerp(h, H + 1.5 * n3, smooth(R * 0.66 + 3, R * 0.66 - 4, d)); }
      // 넓은 돌벼랑: 들판 한 덩이가 통째로 솟아 긴 절벽을 두른다
      { const p = noise(x * 0.0085 + S * 2, z * 0.0085 + 7) + 0.05 * (n2 - 0.5) + 0.02 * (n3 - 0.5); h += (smooth(0.54, 0.575, p) * 19 + smooth(0.66, 0.69, p) * 17) * smooth(215, 260, r) * (1 - smooth(405, 440, r)); }
      // 바닷가: 모래밭이거나, 곧장 떨어지는 벼랑이거나
      if (s > C - 120) { const cliff = smooth(0.46, 0.6, noise(t * 0.012 + 9, S)); h = lerp(lerp(h, 0.7, smooth(C - 70, C - 14, s)), lerp(h, 25 + 5 * n2, smooth(C - 90, C - 30, s)), cliff); h = lerp(h, -1.6 - 13.5 * smooth(C, C + 75, s) + 3 * n2, smooth(C - 4, C + 4, s)); }
      for (const [px, pz, R, H] of isles) h = Math.max(h, (H + 4 * n3) * smooth(1.12, 0.72, (Math.hypot(x - px, z - pz) + 9 * (n3 - 0.5)) / R) - 1.6 * smooth(0.9, 1.6, Math.hypot(x - px, z - pz) / R) - 14 * smooth(1.2, 2.4, Math.hypot(x - px, z - pz) / R));
      // 싸움터를 숨긴 돌산맥
      { let k = smooth(136, 150, r + 13 * (n2 - 0.5) + 5 * (n3 - 0.5)) * smooth(258, 226, r + 44 * (n1 - 0.5) + 10 * (n2 - 0.5)) * smooth(C - 8, C - 40, s); for (const [px, pz, R] of mesas) k *= smooth(R + 6, R + 26, Math.hypot(x - px, z - pz)); if (k > 0) h = Math.max(h, h * (1 - k) + shelf((W.wall * (0.62 + 0.75 * rid) + 16 * (n2 - 0.4)) * k, 15) + 1.6 * n3 * k); }
      // 계곡: 물길을 따라 벽이 솟고, 물가로 좁은 길이 난다
      { let d = 1e9; for (let k = 0; k < river.length - 1; k++) { const [ax, az] = river[k], bx = river[k + 1][0] - ax, bz = river[k + 1][1] - az, u = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); d = Math.min(d, Math.hypot(x - ax - bx * u, z - az - bz * u)); } d += 10 * (n2 - 0.5) + 3 * (n3 - 0.5);
        if (d < 100) { h += W.gorge * smooth(98, 40, d) * (1 - shore) * (0.75 + 0.5 * n1); h = Math.min(h, lerp(lerp(-3.6, 0.9 + n3, smooth(7, 12, d)), Math.max(h, 1), smooth(15, 23, d))); } }
      // 협곡: 산맥 사이로 굽이굽이 들어가고, 옆구리마다 숨은 골이 하나씩 있다
      if (r < 292) for (const c of W.clefts) { const e = Math.abs(aside(c, x, z, r)) + 7 * (n2 - 0.5) + 2.5 * (n3 - 0.5), [qx, qz] = nook(c), d = Math.min(e, Math.hypot(x - qx, z - qz) - 8 + 4 * (n3 - 0.5)); if (d < 26) { foot[j * WN + i] = Math.max(foot[j * WN + i], smooth(11, 5, d + 3 * (n3 - 0.5)) * smooth(285, 262, r)); h = lerp(Math.min(h, 1.4 + 1.6 * n2 + 0.5 * n3), h, Math.max(smooth(10, 19, d), smooth(268, 290, r))); } }
      // 고갯길
      for (const [px, pz] of passes) { const a = x * px + z * pz; if (a > 0) foot[j * WN + i] = Math.max(foot[j * WN + i], 0.95 * smooth(6.5, 3, Math.abs(z * px - x * pz) + 4 * (n3 - 0.5)) * smooth(250, 268, a)), h = lerp(h, 2 + 3 * n2 + 7 * smooth(330, 460, a), smooth(46, 15, Math.abs(z * px - x * pz)) * smooth(244, 268, a)); }
      out[j * WN + i] = h * m;
    } const P = PLAN[id] = lay(out, W, f, passes, [...mesas, ...peaks.map(([x, z]) => [x, z, 20]), ...isles.map(([x, z, R]) => [x, z, R])]); for (const [l, R] of [[P.sites, 9], [P.camps, 8]]) for (const [x, z] of l) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const a = Math.round((x + WIDE) / CELL) + i, b = Math.round((z + WIDE) / CELL) + j, k = b * WN + a; foot[k] = Math.max(foot[k], smooth(R + 5, R - 2, Math.hypot(a * CELL - WIDE - x, b * CELL - WIDE - z))); }
    kept.set(id, [out, foot]);
  } wide.set(kept.get(id)[0]); worn.set(kept.get(id)[1]); for (let i = 0; i < wide.length; i++) { half[i * 2] = THREE.DataUtils.toHalfFloat(wide[i]); half[i * 2 + 1] = THREE.DataUtils.toHalfFloat(worn[i]); } wideMap.needsUpdate = true;
}
/** 땅 그물의 세모 위에서 잰 높이. */
export function wideAt(x, z) {
  const u = clamp((x + WIDE) / CELL, 0, WN - 1.001), v = clamp((z + WIDE) / CELL, 0, WN - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * WN + i, b = wide[k + 1], c = wide[k + WN];
  if (f + g <= 1) { const a = wide[k]; return a + f * (b - a) + g * (c - a); } const d = wide[k + WN + 1]; return d + (1 - f) * (c - d) + (1 - g) * (b - d);
}
export const wornAt = (x, z) => worn[Math.round(clamp((z + WIDE) / CELL, 0, WN - 1)) * WN + Math.round(clamp((x + WIDE) / CELL, 0, WN - 1))];
export const WIDE_GLSL = `uniform sampler2D uWide; float wornAt(vec2 p) { return texture2D(uWide, (p / ${CELL.toFixed(1)} + ${(WIDE / CELL + 0.5).toFixed(1)}) / ${WN.toFixed(1)}).g; } float wideAt(vec2 p) { return texture2D(uWide, (p / ${CELL.toFixed(1)} + ${(WIDE / CELL + 0.5).toFixed(1)}) / ${WN.toFixed(1)}).r; }`;
/** 볼만한 자리: 산꼭대기, 절벽 위, 폭포 아래, 섬, 바다 밑. */
export function sights(id) {
  const W = WILDS[id], f = W.flip ? -1 : 1, [sx, sz] = polar(W.sea[0], 1), at = ([a, r]) => { const [x, z] = polar(a, r); return [x * f, z]; }, sea = (s, t) => [(sx * s - sz * t) * f, sz * s + sx * t], a = at(W.river[0]), b = at(W.river[1]), l = Math.hypot(a[0] - b[0], a[1] - b[1]);
  return { peak: at(W.peaks[0]), mesa: at(W.mesas[0]), ledge: at(W.mesas[1] ?? W.mesas[0]), head: a, up: [(a[0] - b[0]) / l, (a[1] - b[1]) / l], isle: sea(...W.isles[0]), isle2: sea(...W.isles[1]), bay: sea(W.sea[1] + 60, 0) };
}
/** 지금 펼친 땅에서 바다가 깊은 자리 하나. */
export function deepSpot(id) {
  const W = WILDS[id], f = W.flip ? -1 : 1, [sx, sz] = polar(W.sea[0], 1); let best = [0, 0], low = 0; for (let s = W.sea[1] + 30; s < 425; s += 7) for (let t = -120; t <= 120; t += 12) { const x = (sx * s - sz * t) * f, z = sz * s + sx * t, y = wideAt(x, z); if (Math.hypot(x, z) < 425 && y < low - 0.3 && y > -14) { low = y; best = [x, z]; } } return best;
}
