// 싸움터 바깥의 넓은 땅: 바다와 섬, 큰 산, 깎아지른 절벽, 폭포에서 바다로 흐르는 계곡. 지름 약 1km.
// 4m마다 높이를 하나씩 적은 지도 한 장이고, 땅 그물도 같은 자리에 매듭이 있어 보이는 땅과 밟는 땅이 꼭 맞는다.
import * as THREE from '../vendor/three.module.min.js';

export const WIDE = 512, CELL = 4, WN = (WIDE * 2) / CELL + 1, SEA = -0.42;
const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const polar = (a, r) => [Math.sin(a * DEG) * r, -Math.cos(a * DEG) * r];
/** 각은 북쪽이 0, 시계 방향. flip이면 동서를 뒤집는다. 고개는 ±59도에 있다.
 *  sea [방향, 해안까지 거리], river 상류부터 [각, 거리], gorge 계곡 벽 높이, peaks [각, 거리, 높이, 반지름, 분화구], mesas [각, 거리, 반지름, 높이], isles [바다 쪽 거리, 옆, 반지름, 높이] */
export const WILDS = {
  cheon: { sea: [135, 262], river: [[238, 372], [226, 296], [205, 236], [180, 222], [160, 262], [146, 330]], gorge: 27, peaks: [[0, 372, 128, 150], [-28, 392, 86, 105], [30, 384, 92, 110], [252, 440, 70, 90]], mesas: [[276, 262, 62, 40], [294, 372, 44, 54]], isles: [[352, -60, 24, 22], [402, 70, 36, 13], [330, 118, 13, 30]] },
  yeo: { flip: 1, sea: [128, 292], river: [[250, 330], [232, 262], [208, 214], [184, 226], [158, 270], [138, 350]], gorge: 34, peaks: [[-12, 352, 104, 140], [24, 400, 112, 130], [-38, 420, 74, 90], [266, 430, 82, 100]], mesas: [[210, 380, 60, 48], [286, 300, 50, 32]], isles: [[372, 40, 30, 18], [360, -96, 15, 34]] },
  yong: { sea: [180, 226], river: [[262, 392], [252, 312], [236, 246], [214, 236], [198, 270]], gorge: 24, peaks: [[6, 366, 140, 140], [-26, 372, 104, 100], [36, 404, 88, 100], [274, 452, 74, 80]], mesas: [[104, 276, 58, 44], [122, 350, 40, 30]], isles: [[318, -120, 32, 26], [344, 30, 42, 15], [292, 108, 15, 38], [420, -40, 20, 48], [400, 150, 34, 12]] },
  bul: { flip: 1, sea: [140, 302], river: [[222, 392], [230, 310], [214, 240], [186, 216], [160, 250], [146, 344]], gorge: 40, peaks: [[0, 362, 132, 175, 1], [34, 420, 70, 90], [-34, 410, 78, 95], [262, 420, 90, 110]], mesas: [[282, 262, 56, 46], [100, 300, 50, 36]], isles: [[382, 20, 34, 30], [360, -90, 16, 24]] },
  gu: { sea: [158, 280], river: [[256, 360], [240, 280], [218, 226], [196, 224], [176, 276], [164, 340]], gorge: 32, peaks: [[-8, 356, 158, 150], [22, 382, 138, 125], [-36, 410, 110, 105], [270, 440, 96, 100], [86, 420, 84, 95]], mesas: [[102, 270, 52, 50]], isles: [[356, -50, 26, 34], [372, 80, 34, 14]] },
};
const wide = new Float32Array(WN * WN), half = new Uint16Array(WN * WN), kept = new Map();
export const wideMap = new THREE.DataTexture(half, WN, WN, THREE.RedFormat, THREE.HalfFloatType); wideMap.minFilter = wideMap.magFilter = THREE.LinearFilter;
export const uSea = { value: new THREE.Vector2(0, 1) };

export function spread(id, seed, noise, passes) {
  const W = WILDS[id], f = W.flip ? -1 : 1, [sa, sd] = W.sea, [sx, sz] = polar(sa, 1); uSea.value.set(sx * f, sz);
  if (!kept.has(id)) {
    const out = new Float32Array(WN * WN), river = W.river.map(([a, r]) => polar(a, r)), peaks = W.peaks.map(([a, r, ...o]) => [...polar(a, r), ...o]), mesas = W.mesas.map(([a, r, ...o]) => [...polar(a, r), ...o]), isles = W.isles.map(([s, t, ...o]) => [sx * s - sz * t, sz * s + sx * t, ...o]), S = seed * 17;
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
      // 바닷가: 모래밭이거나, 곧장 떨어지는 벼랑이거나
      if (s > C - 120) { const cliff = smooth(0.46, 0.6, noise(t * 0.012 + 9, S)); h = lerp(lerp(h, 0.7, smooth(C - 70, C - 14, s)), lerp(h, 25 + 5 * n2, smooth(C - 90, C - 30, s)), cliff); h = lerp(h, -1.6 - 13.5 * smooth(C, C + 75, s) + 3 * n2, smooth(C - 4, C + 4, s)); }
      for (const [px, pz, R, H] of isles) h = Math.max(h, (H + 4 * n3) * smooth(1.12, 0.72, (Math.hypot(x - px, z - pz) + 9 * (n3 - 0.5)) / R) - 1.6 * smooth(0.9, 1.6, Math.hypot(x - px, z - pz) / R) - 14 * smooth(1.2, 2.4, Math.hypot(x - px, z - pz) / R));
      // 계곡: 물길을 따라 벽이 솟고, 물가로 좁은 길이 난다
      { let d = 1e9; for (let k = 0; k < river.length - 1; k++) { const [ax, az] = river[k], bx = river[k + 1][0] - ax, bz = river[k + 1][1] - az, u = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); d = Math.min(d, Math.hypot(x - ax - bx * u, z - az - bz * u)); } d += 10 * (n2 - 0.5) + 3 * (n3 - 0.5);
        if (d < 100) { h += W.gorge * smooth(98, 40, d) * (1 - shore) * (0.75 + 0.5 * n1); h = Math.min(h, lerp(lerp(-3.6, 0.9 + n3, smooth(7, 12, d)), Math.max(h, 1), smooth(15, 23, d))); } }
      // 고갯길
      for (const [px, pz] of passes) { const a = x * px + z * pz; if (a > 0) h = lerp(h, 2 + 3 * n2 + 7 * smooth(330, 460, a), smooth(46, 15, Math.abs(z * px - x * pz))); }
      out[j * WN + i] = h * m;
    } kept.set(id, out);
  } wide.set(kept.get(id)); for (let i = 0; i < wide.length; i++) half[i] = THREE.DataUtils.toHalfFloat(wide[i]); wideMap.needsUpdate = true;
}
/** 땅 그물의 세모 위에서 잰 높이. */
export function wideAt(x, z) {
  const u = clamp((x + WIDE) / CELL, 0, WN - 1.001), v = clamp((z + WIDE) / CELL, 0, WN - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * WN + i, b = wide[k + 1], c = wide[k + WN];
  if (f + g <= 1) { const a = wide[k]; return a + f * (b - a) + g * (c - a); } const d = wide[k + WN + 1]; return d + (1 - f) * (c - d) + (1 - g) * (b - d);
}
export const WIDE_GLSL = `uniform sampler2D uWide; float wideAt(vec2 p) { return texture2D(uWide, (p / ${CELL.toFixed(1)} + ${(WIDE / CELL + 0.5).toFixed(1)}) / ${WN.toFixed(1)}).r; }`;
/** 볼만한 자리: 산꼭대기, 절벽 위, 폭포 아래, 섬, 바다 밑. */
export function sights(id) {
  const W = WILDS[id], f = W.flip ? -1 : 1, [sx, sz] = polar(W.sea[0], 1), at = ([a, r]) => { const [x, z] = polar(a, r); return [x * f, z]; }, sea = (s, t) => [(sx * s - sz * t) * f, sz * s + sx * t], a = at(W.river[0]), b = at(W.river[1]), l = Math.hypot(a[0] - b[0], a[1] - b[1]);
  return { peak: at(W.peaks[0]), mesa: at(W.mesas[0]), ledge: at(W.mesas[1] ?? W.mesas[0]), head: a, up: [(a[0] - b[0]) / l, (a[1] - b[1]) / l], isle: sea(...W.isles[0]), isle2: sea(...W.isles[1]), bay: sea(W.sea[1] + 60, 0) };
}
/** 지금 펼친 땅에서 바다가 깊은 자리 하나. */
export function deepSpot(id) {
  const W = WILDS[id], f = W.flip ? -1 : 1, [sx, sz] = polar(W.sea[0], 1); let best = [0, 0], low = 0; for (let s = W.sea[1] + 30; s < 425; s += 7) for (let t = -120; t <= 120; t += 12) { const x = (sx * s - sz * t) * f, z = sz * s + sx * t, y = wideAt(x, z); if (Math.hypot(x, z) < 425 && y < low - 0.3 && y > -14) { low = y; best = [x, z]; } } return best;
}
