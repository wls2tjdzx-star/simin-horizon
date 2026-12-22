// 월하검 — 절차 텍스처 (FastNoiseLite로 하늘·달·구름·산·안개·돌바닥·여우불·검기 등을 부팅 때 굽는다)
import FastNoiseLite from '../lib/FastNoiseLite.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const TAU = Math.PI * 2;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function img(w, h) { const c = canvas(w, h); const x = c.getContext('2d'); const d = x.createImageData(w, h); return { c, x, d, p: d.data, w, h }; }
function put(o, X, Y, col, a = 255) { if (X < 0 || Y < 0 || X >= o.w || Y >= o.h) return; const i = (Y * o.w + X) * 4; o.p[i] = col[0]; o.p[i + 1] = col[1]; o.p[i + 2] = col[2]; o.p[i + 3] = a; }
function done(o) { o.x.putImageData(o.d, 0, 0); return o.c; }

function fnl(seed, freq = 0.02, oct = 4, type = 'OpenSimplex2', fractal = 'FBm') {
  const n = new FastNoiseLite(seed);
  n.SetNoiseType(FastNoiseLite.NoiseType[type]);
  n.SetFrequency(freq);
  if (fractal) { n.SetFractalType(FastNoiseLite.FractalType[fractal]); n.SetFractalOctaves(oct); }
  return n;
}
// 가로로 이음매 없는 노이즈: x를 원통 위에 올려 3D로 샘플
function wrapNoise(n, x, y, W) { const a = x / W * TAU, R = W / TAU; return n.GetNoise(Math.cos(a) * R, y, Math.sin(a) * R); }

// 팔레트 램프에 디더링으로 값 매핑 (t: 0..1)
function rampDither(pal, t, x, y) {
  const f = Math.max(0, Math.min(0.9999, t)) * (pal.length - 1);
  const i = Math.floor(f), r = f - i;
  return pal[Math.min(pal.length - 1, i + (r > bay(x, y) ? 1 : 0))];
}

/* ---------------- 하늘 ---------------- */
export function sky(stops, W = 384, H = 400) {
  const o = img(W, H);
  const pal = stops.map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(o, x, y, rampDither(pal, y / (H - 1), x, y));
  return done(o);
}
export function stars(W = 384, H = 300, seed = 7) {
  const o = img(W, H); let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 140; i++) {
    const x = rnd() * W | 0, y = Math.pow(rnd(), 1.6) * H | 0, b = rnd();
    const c = b > 0.85 ? [255, 250, 230] : b > 0.5 ? [190, 196, 255] : [120, 118, 190];
    put(o, x, y, c, 255);
    if (b > 0.93) { put(o, x - 1, y, c, 140); put(o, x + 1, y, c, 140); put(o, x, y - 1, c, 140); put(o, x, y + 1, c, 140); }
  }
  return done(o);
}

/* ---------------- 달 ---------------- */
export function moon(R = 30, red = false, seed = 11) {
  const S = R * 2 + 4, o = img(S, S), c = S / 2;
  const n = fnl(seed, 0.09, 4), cell = fnl(seed + 1, 0.11, 0, 'Cellular', null);
  cell.SetCellularReturnType(FastNoiseLite.CellularReturnType.Distance2Sub);
  const pal = (red ? [0x4a0c18, 0x8a1a28, 0xc8323a, 0xf0644a, 0xffb08a, 0xffe6c8] : [0x5a5a86, 0x8d8fb6, 0xbfc0d8, 0xe2e0e8, 0xfff8e6, 0xffffff]).map(rgb);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x - c + 0.5) / R, dy = (y - c + 0.5) / R, d2 = dx * dx + dy * dy;
    if (d2 > 1) continue;
    const z = Math.sqrt(1 - d2);
    let t = 0.64 + 0.22 * (z * 0.5 + (-dx * 0.45 - dy * 0.35) * 0.5) + n.GetNoise(x * 0.8, y * 0.8) * 0.13;
    const cr = cell.GetNoise(x, y); if (cr < 0.05) t -= 0.1;
    if (d2 > 0.9) t -= 0.1;
    put(o, x, y, rampDither(pal, t, x, y));
  }
  return done(o);
}
export function halo(S = 220, col = 0xb8c0ff) {
  const o = img(S, S), c = S / 2, cc = rgb(col);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x - c, y - c) / c; if (d > 1) continue;
    const a = Math.pow(1 - d, 2.2);
    const q = Math.floor(a * 6 + bay(x, y)) / 6;
    if (q > 0) put(o, x, y, cc, Math.round(q * 110));
  }
  return done(o);
}

/* ---------------- 구름 / 산 / 안개 (가로 타일) ---------------- */
export function clouds(W = 512, H = 110, seed = 3, tones = [0x2a2560, 0x46418a, 0x6c68b4, 0x9d9ad6], cover = -0.06) {
  const o = img(W, H), n = fnl(seed, 0.011, 4), pal = tones.map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const env = Math.sin(Math.PI * y / H);
    const v = wrapNoise(n, x, y * 2.2, W) * 0.95 + env * 0.32 - 0.3 + cover;
    if (v <= 0) continue;
    const up = wrapNoise(n, x + 2, (y - 3) * 2.2, W) * 0.95 + Math.sin(Math.PI * (y - 3) / H) * 0.32 - 0.3 + cover; // 위쪽(달빛 쪽) 가장자리
    let i = v < 0.035 ? 0 : v < 0.12 ? 1 : 2;
    if (up <= 0.02) i = Math.min(3, i + 2); else if (up < 0.07) i = Math.min(3, i + 1);
    put(o, x, y, pal[i]);
  }
  return done(o);
}
export function mountains(W = 512, H = 140, seed = 5, base = 0.55, amp = 0.38, cols = [0x221c4a, 0x2e2760, 0x40387a], ridged = true) {
  const o = img(W, H), n = fnl(seed, 0.006, 5, 'OpenSimplex2', ridged ? 'Ridged' : 'FBm'), tex = fnl(seed + 9, 0.05, 3);
  const pal = cols.map(rgb);
  for (let x = 0; x < W; x++) {
    const a = x / W * TAU, R = W / TAU;
    const h = Math.round(H * (1 - base) - n.GetNoise(Math.cos(a) * R, 0, Math.sin(a) * R) * H * amp);
    for (let y = Math.max(0, h); y < H; y++) {
      const edge = y - h;
      let t = edge < 1 ? 1 : edge < 3 ? 0.75 : 0.25 + wrapNoise(tex, x, y, W) * 0.3 - (y / H) * 0.2;
      put(o, x, y, rampDither(pal, t, x, y));
    }
  }
  return done(o);
}
export function mist(W = 512, H = 48, seed = 21, col = 0x8f96d8) {
  const o = img(W, H), n = fnl(seed, 0.02, 3), cc = rgb(col);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const env = Math.sin(Math.PI * y / H) ** 1.5;
    const v = env * (0.55 + 0.6 * wrapNoise(n, x, y * 2, W));
    const q = Math.floor(v * 4 + bay(x, y) - 0.5) / 4;
    if (q > 0) put(o, x, y, cc, Math.round(q * 120));
  }
  return done(o);
}

/* ---------------- 바닥 ---------------- */
export function ground(W = 2048, H = 96, seed = 31, pal = [0x120e1e, 0x1d1830, 0x2a2442, 0x372f55, 0x463d68]) {
  const o = img(W, H), cell = fnl(seed, 0.055, 0, 'Cellular', null), val = fnl(seed, 0.055, 0, 'Cellular', null), grain = fnl(seed + 2, 0.2, 2);
  cell.SetCellularReturnType(FastNoiseLite.CellularReturnType.Distance2Sub);
  cell.SetCellularDistanceFunction(FastNoiseLite.CellularDistanceFunction.Manhattan);
  val.SetCellularReturnType(FastNoiseLite.CellularReturnType.CellValue);
  val.SetCellularDistanceFunction(FastNoiseLite.CellularDistanceFunction.Manhattan);
  const P = pal.map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x, sy = y * 1.6; // 돌을 가로로 길게
    const e = cell.GetNoise(sx, sy), v = val.GetNoise(sx, sy);
    let t = e < 0.06 ? 0.02 : 0.45 + v * 0.22 + grain.GetNoise(x, y) * 0.12 - y / H * 0.3;
    if (e >= 0.06 && e < 0.13) t += 0.18; // 돌 모서리 하이라이트
    put(o, x, y, rampDither(P, t, x, y));
  }
  return done(o);
}
export function lip(W = 256, H = 6) {
  const o = img(W, H), P = [0x8e88c4, 0x6a6498, 0x4a4370, 0x2c2644, 0x18132a].map(rgb);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) put(o, x, y, P[Math.min(4, y + ((x % 23) === 0 && y === 1 ? 1 : 0))]);
  return done(o);
}
export function beam(W = 256, H = 9, seed = 41) {
  const o = img(W, H), n = fnl(seed, 0.04, 3);
  const P = [0x2a0a12, 0x5a1420, 0x8a2230, 0xb63a3a, 0xe0705a].map(rgb), gold = [0xffd27a, 0xc8913a].map(rgb);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    if (y === 0) { put(o, x, y, gold[0]); continue; }
    if (y === H - 1) { put(o, x, y, P[0]); continue; }
    if (x % 64 < 3) { put(o, x, y, gold[y & 1]); continue; }
    const g = wrapNoise(n, x, y * 6, W);
    put(o, x, y, rampDither(P, 0.75 - y / H * 0.5 + g * 0.25, x, y));
  }
  return done(o);
}

/* ---------------- 이펙트 시트 (가로로 프레임 나열) ---------------- */
function sheet(fw, fh, n, draw) {
  const o = img(fw * n, fh);
  for (let f = 0; f < n; f++) draw(f, (x, y, col, a) => { if (x >= 0 && x < fw) put(o, f * fw + x, y, col, a); });
  return { canvas: done(o), fw, fh, n };
}
export const PAL_FIRE = {
  blue: [0x1b2c8a, 0x2f6cff, 0x7cc6ff, 0xd8f4ff, 0xffffff],
  red: [0x5a0a2a, 0xc81e50, 0xff5a6e, 0xffb0a0, 0xfff4e8],
  gold: [0x6a2a08, 0xd06a10, 0xffb43a, 0xffe7a0, 0xffffff],
  jade: [0x0a3a3a, 0x1f8a7a, 0x5ae0b8, 0xc8fff0, 0xffffff],
};
export function foxfire(pal, seed = 51, fw = 16, fh = 24, n = 8) {
  const P = pal.map(rgb), no = fnl(seed, 0.16, 3);
  return sheet(fw, fh, n, (f, set) => {
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const cx = fw / 2 - 0.5, by = fh * 0.68;
      const dy = (y - by) / (y < by ? fh * 0.68 : fh * 0.3), r = y < by ? (1 - Math.pow(-dy, 1.6)) * fw * 0.42 : Math.sqrt(Math.max(0, 1 - dy * dy)) * fw * 0.42;
      const d = Math.abs(x - cx) / Math.max(0.01, r);
      let v = (1 - d) * 1.1 + no.GetNoise(x * 2, y * 1.4 + f * 5) * 0.7 - (1 - y / fh) * 0.45;
      if (v <= 0.08) continue;
      set(x, y, P[Math.min(P.length - 1, Math.floor(v * 3.2))], 255);
    }
  });
}
export function orb(pal, fw = 14, n = 4, seed = 61) {
  const P = pal.map(rgb), no = fnl(seed, 0.25, 2);
  return sheet(fw, fw, n, (f, set) => {
    const c = fw / 2 - 0.5;
    for (let y = 0; y < fw; y++) for (let x = 0; x < fw; x++) {
      const d = Math.hypot(x - c, y - c) / (fw / 2);
      const v = (1 - d) * 1.6 + no.GetNoise(x * 3 + f * 9, y * 3) * 0.5;
      if (v <= 0.15 || d > 1) continue;
      set(x, y, P[Math.min(P.length - 1, Math.floor(v * 2.6))], 255);
    }
  });
}
// 초승달 검기: a0→a1 각도 범위, 프레임마다 스윕/소멸
export function slash(kind, seed = 71) {
  const cfg = { sl1: [72, 56, 30, -100, 50, 13], sl2: [88, 44, 38, -150, 20, 11], sl3: [80, 72, 36, -170, 40, 16], air: [72, 64, 30, -170, 120, 11] }[kind];
  const [fw, fh, R, A0, A1, T] = cfg, n = 5, no = fnl(seed, 0.3, 1);
  const P = [0x2a6cff, 0x6ec8ff, 0xc8f6ff, 0xffffff].map(rgb);
  return sheet(fw, fh, n, (f, set) => {
    const cx = fw * 0.32, cy = fh / 2, sweep = [0.55, 1, 1, 1, 1][f], fade = [0, 0, 0.18, 0.45, 0.72][f], thin = [0.8, 1, 0.8, 0.55, 0.35][f];
    const a0 = A0 * Math.PI / 180, a1 = a0 + (A1 - A0) * Math.PI / 180 * sweep;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx);
      if (a < a0 - 0.01) a += TAU;
      if (a < a0 || a > a1) continue;
      const u = (a - a0) / (a1 - a0);
      const th = T * Math.sin(Math.PI * Math.min(1, u * 1.05)) * thin;
      const k = (R - r) / Math.max(0.5, th);
      if (k < 0 || k > 1) continue;
      if (fade > 0 && no.GetNoise(x * 4, y * 4) * 0.5 + 0.5 < fade + (1 - u) * fade) continue;
      set(x, y, P[k < 0.22 ? 3 : k < 0.5 ? 2 : k < 0.8 ? 1 : 0], 255);
    }
  });
}
export function claw() {
  const fw = 96, fh = 64, n = 5, P = [0x5a0a2a, 0xc81e50, 0xff7a8a, 0xffffff].map(rgb), no = fnl(91, 0.3, 1);
  return sheet(fw, fh, n, (f, set) => {
    const sweep = [0.5, 1, 1, 1, 1][f], fade = [0, 0, 0.2, 0.5, 0.75][f];
    for (let k = 0; k < 3; k++) {
      const cx = 10 + k * 7, cy = fh + 30, R = 70 + k * 8, a0 = -2.1, a1 = a0 + 1.25 * sweep;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        const r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
        if (a < a0 || a > a1) continue;
        const u = (a - a0) / (a1 - a0), th = 4.5 * Math.sin(Math.PI * u), d = Math.abs(r - R) / Math.max(0.5, th);
        if (d > 1) continue;
        if (fade > 0 && no.GetNoise(x * 4, y * 4) * 0.5 + 0.5 < fade) continue;
        set(x, y, P[d < 0.3 ? 3 : d < 0.6 ? 2 : 1], 255);
      }
    }
  });
}
export function crescentWave() { // 월광참 투사체
  const fw = 40, fh = 72, n = 3, P = [0x2a50c8, 0x7ab8ff, 0xd8f0ff, 0xffffff, 0xffe7a0].map(rgb), no = fnl(101, 0.25, 2);
  return sheet(fw, fh, n, (f, set) => {
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const o1 = Math.hypot((x - 6) / 30, (y - fh / 2) / 34), o2 = Math.hypot((x + 8) / 34, (y - fh / 2) / 36);
      if (o1 > 1 || o2 < 1) continue;
      const k = (1 - o1) * 3 + no.GetNoise(x * 2, y * 2 + f * 13) * 0.4;
      set(x, y, P[k > 1.1 ? 3 : k > 0.6 ? 2 : k > 0.25 ? 1 : 0], 255);
      if (o1 > 0.93 && (y + f) % 3 === 0) set(x, y, P[4], 255);
    }
  });
}
export function spark() {
  const fw = 24, n = 4, P = [0xffe7a0, 0xffffff].map(rgb);
  return sheet(fw, fw, n, (f, set) => {
    const c = 11.5, L = [11, 9, 6, 3][f], w = [2, 1.5, 1, 0.6][f];
    for (let y = 0; y < fw; y++) for (let x = 0; x < fw; x++) {
      const dx = Math.abs(x - c), dy = Math.abs(y - c);
      const cross = (dx < w && dy < L) || (dy < w && dx < L);
      const diag = Math.abs(dx - dy) < w * 0.8 && dx < L * 0.6;
      if (cross || diag) set(x, y, P[(dx + dy) < L * 0.5 ? 1 : 0], 255);
    }
  });
}
export function puff(col = [0x5a5480, 0x8a84b4, 0xc2bedc]) {
  const fw = 18, fh = 14, n = 5, P = col.map(rgb), no = fnl(111, 0.3, 2);
  return sheet(fw, fh, n, (f, set) => {
    const r = 3 + f * 1.4, k = f / n;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const d = Math.hypot((x - fw / 2) / 1.2, y - fh * 0.62) / r;
      const v = 1 - d + no.GetNoise(x * 3, y * 3 + f * 7) * 0.4;
      if (v <= k * 0.9 || d > 1.1) continue;
      set(x, y, P[v > 0.7 ? 2 : v > 0.35 ? 1 : 0], 255);
    }
  });
}
export function pillar() {
  const fw = 30, fh = 240, n = 3, P = [0x3060ff, 0x8ac8ff, 0xe8f8ff, 0xffffff].map(rgb), no = fnl(121, 0.06, 2);
  return sheet(fw, fh, n, (f, set) => {
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const d = Math.abs(x - fw / 2 + 0.5) / (fw / 2);
      const v = (1 - d) * 1.3 + no.GetNoise(x * 6, y * 0.6 - f * 30) * 0.45;
      if (v <= 0.2) continue;
      set(x, y, P[Math.min(3, Math.floor(v * 2.6))], 255);
    }
  });
}
export function tailSeg() {
  const fw = 22, P = [0x8a1a10, 0xe0502a, 0xffa040, 0xffe2a0, 0xffffff].map(rgb), no = fnl(131, 0.25, 2);
  return sheet(fw, fw, 1, (f, set) => {
    const c = fw / 2 - 0.5;
    for (let y = 0; y < fw; y++) for (let x = 0; x < fw; x++) {
      const d = Math.hypot(x - c, y - c) / (fw / 2);
      const v = (1 - d) * 1.5 + no.GetNoise(x * 3, y * 3) * 0.3;
      if (v <= 0.1 || d > 1) continue;
      set(x, y, P[Math.min(4, Math.floor(v * 3))], 255);
    }
  });
}
export function ring() {
  const fw = 48, n = 5, P = [0x7cc6ff, 0xffffff].map(rgb);
  return sheet(fw, fw, n, (f, set) => {
    const R = 6 + f * 4.5, w = Math.max(0.7, 2.6 - f * 0.5), c = fw / 2 - 0.5;
    for (let y = 0; y < fw; y++) for (let x = 0; x < fw; x++) {
      const d = Math.abs(Math.hypot(x - c, y - c) - R);
      if (d < w) set(x, y, P[d < w * 0.45 ? 1 : 0], 255);
    }
  });
}
export function warnMark() {
  const o = img(40, 10), P = [0xff3050, 0xffc0a0].map(rgb);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 40; x++) {
    const d = Math.hypot((x - 19.5) / 20, (y - 4.5) / 5);
    if (d < 1 && d > 0.7) put(o, x, y, P[d > 0.85 ? 0 : 1], 255);
    else if (d <= 0.7 && (x + y) % 4 === 0) put(o, x, y, P[0], 160);
  }
  return done(o);
}
export function pixels() { // 작은 파티클들: 점, 꽃잎, 불씨
  const o = img(16, 4);
  const W = [255, 255, 255], PK1 = rgb(0xffb6d0), PK2 = rgb(0xff7aa8), EM = rgb(0xffc060);
  put(o, 0, 0, W); put(o, 1, 0, W); put(o, 0, 1, W); put(o, 1, 1, W); // dot 0..1
  put(o, 4, 0, PK1); put(o, 5, 0, PK1); put(o, 6, 1, PK2); put(o, 4, 1, PK2); put(o, 5, 1, PK1); // petal 4..6
  put(o, 8, 0, EM); put(o, 9, 0, rgb(0xfff0c0)); put(o, 8, 1, rgb(0xff7020)); // ember
  put(o, 12, 0, rgb(0x9ad8ff)); put(o, 13, 0, W); put(o, 12, 1, W); put(o, 13, 1, rgb(0x9ad8ff)); // spirit
  return done(o);
}

// Phaser에 시트 등록
export function addSheet(scene, key, s) {
  const t = scene.textures.addCanvas(key, s.canvas);
  for (let i = 0; i < s.n; i++) t.add(i, 0, i * s.fw, 0, s.fw, s.fh);
  return t;
}
export function addCanvas(scene, key, c) { return scene.textures.addCanvas(key, c); }

// 3x5 픽셀 숫자 (외곽선 포함 5x7 칸)
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
export function digits(col = 0xffffff) {
  const o = img(5 * 10, 7), c = rgb(col), k = [10, 6, 20];
  for (let d = 0; d < 10; d++) {
    const g = DIG[d];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y * 3 + x] === '1')
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) put(o, d * 5 + 1 + x + ox, 1 + y + oy, k);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y * 3 + x] === '1') put(o, d * 5 + 1 + x, 1 + y, c);
  }
  return { canvas: done(o), fw: 5, fh: 7, n: 10 };
}

/* ---------------- 탐험 소품 (보물상자·부적 요괴·혼·가시·금 간 벽·불구멍) ---------------- */
function rect(set, x0, y0, w, h, col) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, col, 255); }
export function chest() { // 붉은 옻칠 함, 금장식 · 0 닫힘 1 열림
  const K = rgb(0x140812), R0 = rgb(0x5a0e1c), R1 = rgb(0x9a1c2a), R2 = rgb(0xc8384a), G0 = rgb(0x8a5a10), G1 = rgb(0xffc94a), G2 = rgb(0xfff0b0), IN = rgb(0xffe8a0);
  return sheet(24, 20, 2, (f, set) => {
    const lidY = f ? 2 : 6;
    rect(set, 2, 10, 20, 9, K); rect(set, 3, 11, 18, 7, R1); rect(set, 3, 16, 18, 2, R0); rect(set, 3, 11, 18, 1, R2);
    rect(set, 3, 11, 2, 7, G1); rect(set, 19, 11, 2, 7, G1); rect(set, 3, 17, 18, 1, G0);
    if (f) { rect(set, 4, 9, 16, 2, IN); for (let i = 0; i < 6; i++) set(6 + i * 2, 8 - (i % 2), G2, 255); }
    rect(set, 1, lidY, 22, 5, K); rect(set, 2, lidY + 1, 20, 3, R1); rect(set, 2, lidY + 1, 20, 1, R2); rect(set, 2, lidY + 3, 20, 1, G1);
    rect(set, 2, lidY + 1, 2, 3, G1); rect(set, 20, lidY + 1, 2, 3, G1);
    if (!f) { rect(set, 10, 9, 4, 5, K); rect(set, 11, 10, 2, 3, G1); set(11, 10, G2, 255); }
  });
}
export function talisman() { // 펄럭이는 노란 부적 + 붉은 글자 · 4프레임
  const K = rgb(0x1a0c10), P0 = rgb(0xc89a3a), P1 = rgb(0xf2d070), P2 = rgb(0xfff2b8), RD = rgb(0xc8202a), RD2 = rgb(0xff5a50);
  const glyph = ['.###.', '..#..', '#####', '.#.#.', '#####', '..#..', '.###.', '..#..', '#.#.#', '.###.'];
  return sheet(16, 28, 4, (f, set) => {
    for (let y = 0; y < 24; y++) {
      const off = Math.round(Math.sin(f / 4 * TAU + y * 0.28) * (y / 24) * 2.2);
      for (let x = 0; x < 10; x++) {
        const X = 3 + x + off, Y = 2 + y;
        const edge = x === 0 || x === 9 || y === 0 || y === 23;
        set(X, Y, edge ? K : (x > 6 ? P0 : y < 3 ? P2 : P1), 255);
      }
      if (y >= 4 && y < 14) for (let x = 0; x < 5; x++) if (glyph[y - 4][x] === '#') set(3 + 3 + x + off, 2 + y, (f + y) % 7 ? RD : RD2, 255);
      if (y === 17 || y === 19) for (let x = 2; x < 8; x++) set(3 + x + off, 2 + y, RD, 255);
    }
  });
}
export function soul() { // 혼: 작은 청록 불꽃 구슬 · 4프레임
  const P = [0x0a4a5a, 0x18a0b0, 0x6ff0e0, 0xe8fff8].map(rgb);
  return sheet(8, 10, 4, (f, set) => {
    for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) {
      const dx = x - 3.5, dy = y - 6 + (y < 5 ? Math.sin(f * 1.6 + y) * 0.6 : 0);
      const d = Math.hypot(dx * (y < 6 ? 1.4 : 1), dy * 0.9) / 3.6 + (y < 5 ? (5 - y) * 0.12 : 0);
      if (d > 1) continue;
      set(x, y, P[Math.min(3, Math.floor((1 - d) * 4.2))], 255);
    }
  });
}
export function spikes(W = 32) { // 대나무 죽창
  const o = img(W, 12), K = rgb(0x120a10), G = [0x2a4a20, 0x4a7a30, 0x8ab84a, 0xd8f090].map(rgb), RD = rgb(0x8a1a20);
  for (let i = 0; i < W / 4; i++) {
    const cx = i * 4 + 2, h = 9 + (i % 3 === 1 ? 2 : 0);
    for (let y = 12 - h; y < 12; y++) {
      const w = Math.max(0, Math.round((y - (12 - h)) / h * 2.2));
      for (let x = -w - 1; x <= w + 1; x++) put(o, cx + x, y, Math.abs(x) === w + 1 ? K : G[Math.min(3, x + w < 1 ? 1 : x < 0 ? 2 : 0 + (y < 12 - h + 2 ? 3 : 1))]);
    }
    put(o, cx, 12 - h, RD); put(o, cx, 12 - h + 1, RD);
  }
  return done(o);
}
export function crackWall(W, H, seed = 151) { // 금이 간 돌벽 (부술 수 있음)
  const o = img(W, H), pal = [0x1a1530, 0x2a2348, 0x3c3462, 0x544a80].map(rgb), K = rgb(0x08060e), cr = rgb(0x0e0a18), glow = rgb(0x9a7ad8);
  const n = fnl(seed, 0.12, 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor(y / 8), bx = (x + (row % 2) * 6) % 12, by = y % 8;
    let t = 0.55 + n.GetNoise(x, y) * 0.3;
    if (by === 0 || bx === 0) t = 0.05; else if (by === 1 || bx === 1) t += 0.25;
    if (x === 0 || x === W - 1 || y === 0) t = -1;
    put(o, x, y, t < 0 ? K : rampDither(pal, t, x, y));
  }
  // 갈라진 금 (안쪽에서 희미한 빛)
  let x = W / 2, y = 2;
  while (y < H - 2) { put(o, Math.round(x), y, cr); put(o, Math.round(x) + 1, y, glow); x += (n.GetNoise(y * 9, 3) > 0 ? 1 : -1) * 0.8; y++; if (y % 7 === 0) { for (let k = 0; k < 4; k++) put(o, Math.round(x) + k * (y % 14 ? 1 : -1), y + k, cr); } }
  return done(o);
}
export function vent() { // 바닥 불구멍 (석판 + 붉은 틈)
  const o = img(20, 6), K = rgb(0x08060e), S = [0x2a2442, 0x463d68].map(rgb), R = rgb(0xff5a3a), R2 = rgb(0x8a1a10);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 20; x++) put(o, x, y, y === 0 || x === 0 || x === 19 ? K : S[(x + y) % 5 ? 0 : 1]);
  for (let x = 5; x < 15; x++) { put(o, x, 2, R2); put(o, x, 3, x % 3 ? R : R2); }
  return done(o);
}

/* ---------------- 사원 건축: 기와 지붕 길 · 단청 벽 ---------------- */
// 기와 지붕 (가로로 이어 붙임): 용마루 → 암·수키와 골 → 막새 줄 → 붉은 서까래 그림자
export function roofTile(W = 96, H = 16, seed = 171) {
  const o = img(W, H), n = fnl(seed, 0.09, 2);
  const S = [0x0c0c1a, 0x1a1c32, 0x272a48, 0x383d64, 0x515888, 0x7c84b8].map(rgb), K = rgb(0x06050c);
  const gold = rgb(0xd8a84a), red = [0x3a0c18, 0x6a1a26, 0x9a2e34].map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y === 0) c = S[5];                                   // 달빛 받은 용마루
    else if (y === 1) c = S[4];
    else if (y < 10) {                                        // 기와 골: 6px마다 볼록한 수키와
      const u = x % 6, ring = (y - 2) % 4 === 3;
      let t = u === 0 ? 0.08 : u === 1 ? 0.62 : u === 2 ? 0.52 : 0.3 + (5 - u) * 0.04;
      t += n.GetNoise(x, y * 2) * 0.1 - (y - 2) * 0.025; if (ring && u > 0) t -= 0.12;
      c = rampDither(S, t, x, y);
    } else if (y < 13) {                                      // 막새 줄: 둥근 마구리 + 금 점
      const u = x % 6; c = u === 0 ? K : (y === 10 ? S[3] : y === 11 ? (u === 3 ? gold : S[2]) : S[1]);
    } else c = y === 13 ? K : red[(x % 8 < 2) ? 0 : y === 14 ? 2 : 1];   // 서까래
    put(o, x, y, c);
  }
  return done(o);
}
// 처마 끝 (위로 휘어 오른 추녀). dir=-1 왼쪽 끝, 1 오른쪽 끝
export function eave(dir = 1) {
  const W = 14, H = 22, o = img(W, H), S = [0x1a1c32, 0x272a48, 0x383d64, 0x515888, 0x7c84b8].map(rgb), K = rgb(0x06050c), gold = rgb(0xd8a84a), red = rgb(0x6a1a26);
  for (let x = 0; x < W; x++) {
    const k = x / (W - 1), lift = Math.round(k * k * 8);           // 끝으로 갈수록 들림
    const top = 8 - lift, bot = 21 - lift - Math.round(k * 4);
    for (let y = top; y <= bot; y++) {
      const X = dir > 0 ? x : W - 1 - x;
      let c = y === top ? S[4] : y === top + 1 ? S[3] : y >= bot - 1 ? (y === bot ? K : red) : y === bot - 3 ? K : S[(y + x) % 7 ? 1 : 2];
      if (x === W - 1 && y === top + 2) c = gold;
      put(o, X, y, c);
    }
  }
  return done(o);
}
// 사원 벽: 붉은 기둥 틀 + 회벽 + 위쪽 단청 띠 + 아래 돌 받침
export function templeWall(W, H, seed = 181) {
  const o = img(W, H), n = fnl(seed, 0.08, 3);
  const P = [0x3a3a5a, 0x55567c, 0x7072a0, 0x8e90bc].map(rgb);          // 달빛 아래 회벽
  const R = [0x2a0810, 0x5a1420, 0x8a2230, 0xb63a3a].map(rgb), K = rgb(0x06050c);
  const D = [0x1e6a5a, 0x2e9a7a, 0xd8a84a, 0xb63a3a, 0x2a4a9a].map(rgb);   // 단청 색
  const ST = [0x15111f, 0x2a2442, 0x433a64].map(rgb);
  const post = Math.max(3, Math.min(6, Math.floor(W / 5)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (x === 0 || x === W - 1) c = K;
    else if (y < 6) c = y === 0 ? K : y === 5 ? R[0] : D[((x >> 1) + (y < 3 ? 0 : 2)) % 5];      // 단청 띠
    else if (H - y <= 8) { const yy = H - y; c = yy === 8 ? K : rampDither(ST, 0.55 + n.GetNoise(x * 2, y * 2) * 0.3 - (x % 9 === 0 ? 0.4 : 0), x, y); }  // 돌 받침
    else if (x <= post || x >= W - 1 - post) c = R[x === 1 || x === W - 2 ? 3 : (x === post || x === W - 1 - post) ? 0 : 2];  // 기둥
    else if ((y - 6) % 34 < 4) c = (y - 6) % 34 === 0 ? R[3] : (y - 6) % 34 === 3 ? R[0] : R[2];  // 가로 들보
    else c = rampDither(P, 0.55 + n.GetNoise(x, y) * 0.35 - ((y - 6) % 34 - 4) / 34 * 0.25, x, y);
    put(o, x, y, c);
  }
  return done(o);
}
