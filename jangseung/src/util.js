// 여러 곳에서 함께 쓰는 작은 도구들.
import * as THREE from '../vendor/three.module.min.js';
import { LANDS } from './lands.js';
import { frame, wideAt, heightG, ORG, uOrg, WIDE_GLSL } from './wilds.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** 프레임 속도와 상관없이 같은 빠르기로 다가간다. */
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
/** 자리로 찾는 칸: 둥근 자리 안에 걸리는 것만 빨리 고른다. 넣는 것은 { x, z, r }를 갖춘다. */
export function plots(size = 12) {
  const cells = new Map(); let wide = 0; const key = (i, j) => (i + 4096) * 8192 + j + 4096;
  return { add(it) { wide = Math.max(wide, it.r); const k = key(Math.floor(it.x / size), Math.floor(it.z / size)), c = cells.get(k); if (c) c.push(it); else cells.set(k, [it]); }, near(x, z, R, f) { const w = R + wide; for (let j = Math.floor((z - w) / size), j1 = Math.floor((z + w) / size); j <= j1; j++) for (let i = Math.floor((x - w) / size), i1 = Math.floor((x + w) / size); i <= i1; i++) { const c = cells.get(key(i, j)); if (c) for (const it of c) if (Math.hypot(it.x - x, it.z - z) < R + it.r && f(it) === true) return true; } return false; } };
}
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 앞은 -z 이다. (dx, dz)를 바라보는 각. */
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
/** 이 안에서 던지는 주사위는 씨앗이 같으면 똑같이 나온다. 여럿이 함께 싸울 때 모두가 같은 공격을 보게 한다. */
export const dice = (seed, f) => { const keep = Math.random; Math.random = seeded(seed); try { return f(); } finally { Math.random = keep; } };
export const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

/** 늘 같은 순서로 나오는 난수: 풍경이 매번 같게. */
export function seeded(s) {
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const hash = (x, y, z) => { let k = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; k = Math.imul(k ^ (k >>> 13), 1274126177); k = Math.imul(k ^ (k >>> 15), 1103515245); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
/** 0..1 의 부드러운 잡음. */
export function noise(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// ---- 지형 ----
/** 싸움터의 반지름. 이 안은 거의 평평하고, 밖은 지역마다 다르게 생긴 넓은 땅이다. */
export const ARENA = 120;
export const POND = { x: 0, z: 0, r: 1, d: 1, water: -0.42 }, TOMBS = [], YARDS = []; let land = LANDS.cheon, born = null;
// 땅 그림 한 장: 빨강은 패인 높이(-2..2m), 초록은 풀이 벗겨진 정도, 파랑은 타고난 둔덕(0..8m), 투명도는 물 깊이(0..16m).
const DN = 256, DS = 256, px = new Uint8Array(DN * DN * 4), STEP = DS / DN;
export const uLand = { uSeed: { value: 0 }, uPool: { value: new THREE.Vector4() }, uSky: { value: new THREE.Vector4(0, 0, 0, 0) }, uRim: { value: new THREE.Color('#ffd9a0') } };
/** 그 지역 싸움터의 타고난 땅 그림. 한 번 그리면 간직한다. */
const drawn = {}, plot = (id) => { if (!drawn[id]) for (const _ of plotting(id)); return drawn[id]; };
/** 같은 그림을 줄마다 쉬어 가며 그린다. */
export function* plotting(id) {
  if (drawn[id]) return; const L = LANDS[id], P = L.pond, out = new Uint8Array(DN * DN * 4);
  for (let j = 0; j < DN; j++, yield) for (let i = 0; i < DN; i++) {
    const x = (i + 0.5) * STEP - DS / 2, z = (j + 0.5) * STEP - DS / 2, k = (j * DN + i) * 4, w = 2.5 * (noise(x * 0.16, z * 0.16) - 0.5), p = (Math.hypot(x - P.x, z - P.z) + w) / P.r; let up = 0, bare = smooth(1 + 7 / P.r, 1.06, p), dry = 1;
    for (const [a, b, r, h] of L.tombs) up = Math.max(up, h * smooth(1, 0.12, Math.hypot(x - a, z - b) / r)); for (const [a, b, r] of L.yards) bare = Math.max(bare, 0.75 * smooth(1.1, 0.7, (Math.hypot(x - a, z - b) + w * 2) / r));
    for (const [a, b, r] of L.isles) dry = Math.min(dry, smooth(r - 1, r + 7, Math.hypot(x - a, z - b) + w));
    const rim = clamp((1.02 - p) * P.r / Math.min(P.r * 0.5, 20)); out[k] = 128; out[k + 1] = Math.round(bare * 255); out[k + 2] = Math.round(up * 32); out[k + 3] = Math.round(16 * P.d * dry * rim * rim * (3 - 2 * rim) * (0.86 + 0.14 * noise(x * 0.09, z * 0.09, 3)));
  } drawn[id] = out;
}
/** 원점을 그 지역으로 옮긴다. */
export function setLand(id) {
  land = LANDS[id]; Object.assign(POND, land.pond); TOMBS.splice(0, 99, ...land.tombs); YARDS.splice(0, 99, ...land.yards); uLand.uSeed.value = land.seed; frame(id); uLand.uSky.value.z = uOrg.value.x; uLand.uSky.value.w = uOrg.value.y; uLand.uPool.value.set(POND.x, POND.z, POND.r * 1.08, POND.water);
  born = plot(id); clearDents();
}
export const dents = new THREE.DataTexture(px, DN, DN, THREE.RGBAFormat); dents.minFilter = dents.magFilter = THREE.LinearFilter;
export const clearDents = () => { px.set(born); dents.needsUpdate = true; };
const sample = (x, z, c, px_ = px) => { const u = clamp((x / DS + 0.5) * DN - 0.5, 0, DN - 1.001), v = clamp((z / DS + 0.5) * DN - 0.5, 0, DN - 1.001), i = Math.floor(u), j = Math.floor(v), k = (j * DN + i) * 4 + c, f = u - i, g = v - j; return lerp(lerp(px_[k], px_[k + 4], f), lerp(px_[k + DN * 4], px_[k + DN * 4 + 4], f), g); };
export const bareAt = (x, z) => sample(x, z, 1) / 255;
/** 얕은 자국은 곱게, 깊은 구덩이는 6m까지: 그림에 적힌 값을 휘어서 읽는다. */
const bend = (v) => v * (1 + Math.abs(v)), unbend = (h) => Math.sign(h) * (Math.sqrt(0.25 + Math.abs(h)) - 0.5);
/** 땅을 판다: r 반지름, d 깊이. 가장자리는 조금 솟는다. */
export function stamp(x, z, r, d) {
  const reach = r * 1.5, lo = (a) => clamp(Math.floor((a - reach + DS / 2) / STEP), 0, DN - 1), hi = (a) => clamp(Math.ceil((a + reach + DS / 2) / STEP), 0, DN - 1);
  for (let j = lo(z); j <= hi(z); j++) for (let i = lo(x); i <= hi(x); i++) { const q = Math.hypot((i + 0.5) * STEP - DS / 2 - x, (j + 0.5) * STEP - DS / 2 - z) / r; if (q > 1.5) continue; const k = (j * DN + i) * 4, h = bend((px[k] - 128) / 64), cut = q < 1 ? -d * (1 - q * q) : d * 0.3 * Math.sin((q - 1) * 2 * Math.PI); px[k] = Math.round(unbend(clamp(h + cut, -5.6, 1)) * 64 + 128); px[k + 1] = Math.max(px[k + 1], Math.round(255 * smooth(1.35, 0.9, q))); } dents.needsUpdate = true;
}

/** 물속이면 물 높이, 아니면 -99. 바깥에서는 바다와 계곡물이 모두 같은 높이다. */
export const waterAt = (x, z) => (REALM.f ? -99 : Math.hypot(x, z) > ARENA + 4 ? (wideAt(x, z) < POND.water ? POND.water : -99) : Math.hypot(x - POND.x, z - POND.z) < POND.r * 1.08 ? POND.water : -99);
/** 덩치 큰 것이 딛고 서는 높이: 깊은 물에서는 허리까지만 잠긴다. */
export const bed = (x, z) => Math.max(groundAt(x, z), waterAt(x, z) - 4.5), floorAt = (x, z) => Math.max(groundAt(x, z), waterAt(x, z));
/** 싸움이 싸움터를 벗어났는지. 벗어나면 보스를 싸움터에 붙들어 두지 않는다. */
export const ROAM = { out: false };
export const leash = (p, pad) => { if (ROAM.out) return p; const r = Math.hypot(p.x, p.z), R = ARENA - pad; if (r > R) { p.x *= R / r; p.z *= R / r; } return p; };
/** 어느 자리의 땅 높이. 아래 GLSL과 같은 식이어야 한다. */
/** 하늘고래의 등에 서 있는 동안에만 그 등을 땅으로 친다. (주인공과 무공이 움직이는 사이에만 켠다) */
export const DECK = { f: null };
/** 굴, 저승, 천상에 들어가 있는 동안의 땅: f 바닥, c 천장, out 벽 밖으로 나간 거리, hold 안으로 붙들기. */
export const REALM = { f: null, c: null, out: null, hold: null };
export function groundAt(x, z) {
  if (REALM.f) return REALM.f(x, z);
  if (DECK.f) { const y = DECK.f(x, z); if (y > -900) return y; }
  const r = Math.hypot(x, z), y = r < ARENA + 5 ? bend((sample(x, z, 0) - 128) / 64) + (sample(x, z, 2) - sample(x, z, 3) * 2) / 32 : 0; return r <= ARENA - 6 ? y : y + wideAt(x, z);
}
/** 다른 지역의 땅 높이: 아직 가 보지 않은 곳의 것들을 미리 지을 때 쓴다. */
export const groundOf = (id) => { const [ox, oz] = ORG[id]; return (x, z) => { if (land.id === id) return groundAt(x, z); const r = Math.hypot(x, z), B = r < ARENA + 5 ? plot(id) : null, y = B ? (sample(x, z, 2, B) - sample(x, z, 3, B) * 2) / 32 : 0; return r <= ARENA - 6 ? y : y + heightG(x + ox, z + oz); }; };
const F = (n) => n.toFixed(4);
export const GROUND_GLSL = `
  uniform sampler2D uDent; ${WIDE_GLSL}
  float bend(float v) { return v * (1.0 + abs(v)); }
  vec4 dentAt(vec2 p) { return texture2D(uDent, p / ${F(DS)} + 0.5); }
  float groundAt(vec2 p) { float r = length(p), y = 0.0; if (r < ${F(ARENA + 5)}) { vec4 q = dentAt(p) * 255.0; y = bend((q.r - 128.0) / 64.0) + (q.b - q.a * 2.0) / 32.0; } return r <= ${F(ARENA - 6)} ? y : y + wideAt(p); }`;
setLand('cheon');

// ---- 그림체: 세 단계로 끊은 빛과 먹선 ----
const steps = new THREE.DataTexture(new Uint8Array([95, 160, 225, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
/** 구름 그림자: 땅과 풀과 물건에 같은 식을 쓴다. */
export const CLOUD_GLSL = 'uniform vec4 uSky; float cloudAt(vec2 p) { p += uSky.zw; float t = uSky.x; return smoothstep(0.12, 0.62, sin(p.x * 0.021 + t * 0.11 + sin(p.y * 0.017) * 1.7) * sin(p.y * 0.026 - t * 0.05 + sin(p.x * 0.019) * 1.5)); }';
/** 재질 결 열여덟 장(patch.gg 자료실의 Poly Haven·ambientCG 사진, CC0). 0-8 땅, 9-12 벼랑과 돌, 13 널빤지, 14 나무껍질, 15 비단, 16 기와, 17 쇠. 밝기만 담아 게임 빛깔에 곱한다. */
const GRAINS = 18, grain = { value: new THREE.DataArrayTexture(new Uint8Array(GRAINS * 4).fill(128), 1, 1, GRAINS) }, uGrain = { value: 0 }; grain.value.needsUpdate = true;
export const weave = (gl, Q) => new Promise((ok) => {
  if (!Q.shadow) { ok(false); return; } const i = new Image(); i.onerror = () => ok(false); i.onload = () => { const n = Q.rich ? 512 : 256, c = document.createElement('canvas'); c.width = n * 6; c.height = n * 3; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0, c.width, c.height); const d = new Uint8Array(n * n * 4 * GRAINS); for (let k = 0; k < GRAINS; k++) d.set(q.getImageData((k % 6) * n, Math.floor(k / 6) * n, n, n).data, k * n * n * 4);
    const t = new THREE.DataArrayTexture(d, n, n, GRAINS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(Q.rich ? 8 : 4, gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true; grain.value.dispose(); grain.value = t; uGrain.value = 1; ok(true); }; i.src = new URL('../tex/grain.webp', import.meta.url);
});
const GRAIN_GLSL = `uniform sampler2DArray grain; uniform float uGrain; vec3 tex1(vec2 p, float k) { return texture(grain, vec3(p, k)).rgb * 2.0; }`;
/** 물건: 빛깔을 보고 돌·나무·쇠·잎·비단을 가린다. 살빛은 그대로 둔다. */
const OBJECT_GLSL = `if (uGrain > 0.0) { vec3 b = diffuseColor.rgb; float hi = max(b.r, max(b.g, b.b)), lo = min(b.r, min(b.g, b.b)), sat = (hi - lo) / max(hi, 0.001), k = 0.0, L = 15.0, z = 1.6;
    if (sat < 0.34) { if (hi > 0.05) { L = 12.0; z = 0.45; k = hi > 0.8 ? 0.35 : 0.8; } else { k = 0.55; } }
    else if (b.r > b.g && b.g >= b.b * 0.9) { float h = (b.g - b.b) / max(b.r - b.b, 0.001); if (h > 0.5 && b.r > 0.38) { L = 17.0; z = 0.8; k = sat > 0.6 ? 0.4 : 0.0; } else if (h > 0.18 && b.r < 0.36) { L = 14.0; z = 0.7; k = 0.75; } else if (h < 0.18) k = 0.6; }
    else if (b.g >= b.r && b.g > b.b) { L = 5.0; z = 0.5; k = 0.7; } else k = 0.6;
    #ifdef PLAIN
      k = 0.0;
    #endif
    vec3 an = abs(gLn); an = pow(an, vec3(4.0)); an /= an.x + an.y + an.z + 0.0001; vec3 q = gLp * z; vec3 d = tex1(q.zy, L) * an.x + tex1(q.xz, L) * an.y + tex1(q.xy, L) * an.z; outgoingLight *= mix(vec3(1.0), d, k * smoothstep(150.0, 40.0, length(vViewPosition))); }`;
const SHADE = `
  { float cl = cloudAt(vWp.xz) * (1.0 - uSky.y); outgoingLight *= mix(vec3(1.0), vec3(0.70, 0.74, 0.84), cl);
  #ifdef FLAT_GROUND
    vec3 gw = vWp + vec3(uSky.z, 0.0, uSky.w); float far = length(vWp.xz), fade = smoothstep(260.0, 90.0, length(vViewPosition)); { float g = gn(gw.xz * 0.55) * 0.6 + gn(gw.xz * 2.1) * 0.4; outgoingLight *= 1.0 + (g - 0.5) * 0.3 * fade; }
    vec3 fN = normalize(cross(dFdx(vWp), dFdy(vWp))); float rock = smoothstep(0.84, 0.66, abs(fN.y));
    if (uGrain > 0.0) { float id = floor(vKind.x + 0.5), cl_ = id == 3.0 || id == 8.0 ? 8.0 : id == 1.0 || id == 5.0 ? 10.0 : id == 7.0 || id == 0.0 ? 11.0 : id == 6.0 ? 9.0 : 12.0; vec2 p = gw.xz; float w = vKind.y * (0.55 + 0.45 * smoothstep(420.0, 120.0, length(vViewPosition)));
      vec3 near = tex1(p * 0.19, id), wide = tex1(mat2(0.8, -0.6, 0.6, 0.8) * p * 0.043, id); vec3 d = mix(vec3(1.0), near, 0.85 * fade) * mix(vec3(1.0), wide, 0.45);
      vec3 side = vec3(1.0); if (rock > 0.0) { vec3 sn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz); float sx = smoothstep(0.35, 0.65, sn.x * sn.x / (sn.x * sn.x + sn.z * sn.z + 0.0001)); side = mix(tex1(gw.xy * 0.085, cl_) * mix(vec3(1.0), tex1(gw.xy * 0.021 + 0.3, cl_), 0.5), tex1(gw.zy * 0.085, cl_) * mix(vec3(1.0), tex1(gw.zy * 0.021 + 0.3, cl_), 0.5), sx); } outgoingLight *= mix(vec3(1.0), mix(d, side, rock), w); }
    if (far > 122.0) { vec3 fn = normalize(cross(dFdx(vWp), dFdy(vWp))); float st = smoothstep(0.82, 0.58, abs(fn.y)); if (st > 0.0) {
      // 켜켜이 쌓인 지층과 세로로 터진 틈
      vec3 sm = (vec4(vNormal, 0.0) * viewMatrix).xyz; float al = dot(gw.xz, abs(sm.x) > abs(sm.z) ? vec2(0.28, 0.96) : vec2(0.96, 0.28)), y = gw.y + 1.7 * sin(gw.x * 0.05 + 1.0) + 1.4 * sin(gw.z * 0.06) + 2.4 * gn(gw.xz * 0.16) + 0.5 * gn(vec2(al * 0.9, gw.y * 0.3)), v = y / 4.6 + 0.55 * sin(y * 0.23), row = floor(v), fy = fract(v), tone = gh(vec2(row, 5.0)), blot = gn(vec2(al * 0.11, gw.y * 0.13) + row * 3.7), grit = gn(vec2(al * 1.7, gw.y * 0.8)) * 0.6 + gn(vec2(al * 4.1, gw.y * 2.3)) * 0.4;
      float cr = abs(gn(vec2(al * 0.24 + row * 1.9, gw.y * 0.05 + row)) - 0.5) + 0.05 * grit, fine = abs(gn(vec2(al * 0.7 + 9.0, gw.y * 0.16)) - 0.5), seam = max(smoothstep(0.09, 0.0, fy) * smoothstep(0.25, 0.5, blot), max(smoothstep(0.045, 0.012, cr), 0.45 * smoothstep(0.03, 0.0, fine) * fade)), ledge = smoothstep(0.78, 0.99, fy); vec3 k = mix(vec3(0.82, 0.80, 0.84), vec3(1.12, 1.05, 0.95), 0.55 * tone + 0.45 * blot) * (0.88 + 0.24 * grit); k *= 1.0 - 0.45 * seam; k *= 1.0 + 0.2 * ledge * (1.0 - seam); k *= mix(1.0, 0.82, smoothstep(0.32, 0.09, fy)); outgoingLight *= mix(vec3(1.0), k, st * (1.0 - 0.35 * uGrain * vKind.y));
      // 돋을새김: 바위의 튀어나온 데는 볕을 받고 파인 데는 그늘진다
      { vec3 ta = normalize(vec3(-sm.z, 0.0, sm.x) + 0.0001) * 0.5; float h0 = relief(gw), hx = relief(gw + ta), hy = relief(gw + vec3(0.0, 0.5, 0.0)); float lit = clamp((h0 - hx) * 0.85 + (h0 - hy) * 1.1, -0.6, 0.6); outgoingLight *= 1.0 + lit * st * (0.45 + 0.55 * smoothstep(320.0, 60.0, length(vViewPosition))); outgoingLight *= mix(1.0, 0.62 + 0.5 * smoothstep(0.25, 2.4, h0), st); }
      // 큰 굴곡의 그늘, 물이 흘러내린 자국, 볕을 받는 모서리, 턱에 낀 이끼
      float big = gn(vec2(al * 0.045 + 3.0, gw.y * 0.055)), run = smoothstep(0.58, 0.82, gn(vec2(al * 0.42, gw.y * 0.018 + 7.0))) * smoothstep(0.35, 0.65, blot), id_ = floor(vKind.x + 0.5); outgoingLight *= mix(vec3(1.0), mix(vec3(0.66, 0.68, 0.78), vec3(1.2, 1.16, 1.06), smoothstep(0.25, 0.72, big)) * (1.0 - 0.3 * run), st);
      float moss = smoothstep(0.40, 0.68, mix(abs(fn.y), abs(normalize(sm).y), 0.75) + 0.34 * (gn(gw.xz * 0.21 + gw.y * 0.1) - 0.5) + 0.12 * ledge) * st * smoothstep(0.38, 0.6, blot + 0.2 * grit); if (id_ == 0.0 || id_ == 2.0 || id_ == 5.0 || id_ == 6.0) { float lum = dot(outgoingLight, vec3(0.3, 0.6, 0.1)); outgoingLight = mix(outgoingLight, lum * (id_ == 6.0 ? vec3(0.55, 1.05, 1.1) : vec3(0.78, 1.12, 0.42)), moss * 0.8); } else if (id_ == 4.0) outgoingLight = mix(outgoingLight, vec3(0.86, 0.92, 1.0), moss * 0.75); } }
  #else
    ${OBJECT_GLSL}
    float rim = pow(1.0 - saturate(dot(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), normalize(vViewPosition))), 3.2); outgoingLight += uRim * rim * 0.34 * (1.0 - cl * 0.6) * (0.35 + 0.65 * saturate(outgoingLight.g * 2.0));
  #endif
    float wet = step(vWp.y, uPool.w) * max(step(distance(vWp.xz, uPool.xy), uPool.z), step(${F(ARENA + 4)}, length(vWp.xz))); if (wet > 0.0) { vec2 q = (vWp.xz + uSky.zw) * 0.95; float t = uSky.x; for (int i = 0; i < 3; i++) q += vec2(sin(q.y * 1.3 + t * 0.9), cos(q.x * 1.2 - t * 0.8)) * 0.6; float net = pow(0.5 + 0.5 * sin(q.x * 1.4) * sin(q.y * 1.4), 7.0), dp = saturate((uPool.w - vWp.y) / 13.0); outgoingLight = outgoingLight * mix(vec3(0.62, 0.92, 0.95), vec3(0.42, 0.84, 0.95), dp) + vec3(0.34, 0.55, 0.5) * net * (1.0 - dp * 0.7) * 0.36; } }`;
export const toon = (color, o = {}) => {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: steps, ...o });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSky: uLand.uSky, uRim: uLand.uRim, uPool: uLand.uPool, grain, uGrain });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; ${m.userData.ground ? 'attribute float kind, sway; flat varying float vId; varying vec2 vKind_;' : 'varying vec3 gLp, gLn;'}`).replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvWp = (modelMatrix * wp).xyz; }' + (m.userData.ground ? '\nvId = kind; vKind_ = vec2(kind, sway);' : '\n{ vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));\n#ifdef USE_INSTANCING\nsc *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\n#endif\ngLp = position * sc; gLn = normal; }'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${m.userData.ground ? '#define FLAT_GROUND\nfloat gh(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }\nfloat gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), f.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), f.x), f.y); }\nfloat fold(vec3 p) { return abs(gn(p.xy) + gn(p.zy + 7.3) - 1.0); }\nfloat relief(vec3 p) { p.xz += 3.0 * (gn(p.xy * 0.06) - 0.5) + 0.7 * p.y * 0.18; p.y += 5.0 * gn(p.xz * 0.035); return fold(p * vec3(0.105, 0.03, 0.105)) * 5.2 + fold(p * vec3(0.27, 0.12, 0.27) + 3.1) * 2.3 + fold(p * vec3(0.8, 0.42, 0.8)) * 0.9; }' : ''}\nvarying vec3 vWp; ${m.userData.ground ? 'flat varying float vId; varying vec2 vKind_;\n#define vKind vec2(vId, vKind_.y)\n' : `${m.userData.plain ? '\n#define PLAIN\n' : ''}varying vec3 gLp, gLn;`} ${GRAIN_GLSL} uniform vec3 uRim; uniform vec4 uPool; ${CLOUD_GLSL}`).replace('#include <opaque_fragment>', `${SHADE}\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => (m.userData.ground ? 'toonG' : m.userData.plain ? 'toonP' : 'toon'); return m;
};

const inks = new Map();
export function ink(width) {
  if (!inks.has(width)) {
    const m = new THREE.MeshBasicMaterial({ color: '#17191d', side: THREE.BackSide });
    m.onBeforeCompile = (s) => { s.uniforms.uInk = { value: width }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uInk;').replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * uInk;'); };
    m.customProgramCacheKey = () => 'ink'; /* (굵기만 다른 것은 한 셰이더를 함께 쓴다) */
    inks.set(width, m);
  }
  return inks.get(width);
}

/** 폰에서는 먹선을 성기게 두른다. */
export const LITE = { on: false };
/** 정수 n개짜리 열쇠를 세는 빠른 표: 같은 열쇠면 처음 번호를, 새것이면 -1을 돌려준다. */
function table(size, n) {
  let cap = 16; while (cap < size * 2) cap *= 2; const slot = new Int32Array(cap).fill(-1), keys = new Int32Array(size * n);
  return (key, id) => { let q = 17; for (let i = 0; i < n; i++) q = Math.imul(q ^ key[i], 0x9e3779b1) ^ (q >>> 13); q = (q ^ (q >>> 16)) & (cap - 1);
    for (;; q = (q + 1) & (cap - 1)) { const o = slot[q]; if (o < 0) { slot[q] = id; for (let i = 0; i < n; i++) keys[id * n + i] = key[i]; return -1; } let same = true; for (let i = 0; i < n && same; i++) same = keys[o * n + i] === key[i]; if (same) return o; } };
}
/** 같은 자리의 꼭짓점을 하나로 묶는다. 틈 없이 우그러뜨리고 먹선을 두르려면 있어야 한다. */
export function weld(geo, step = 0.002) {
  const p = geo.attributes.position, I = geo.index, N = I ? I.count : p.count, pos = [], idx = [], find = table(N, 3), key = [0, 0, 0], k = 1 / step;
  const skip = geo.userData.skip ?? []; // (얼굴에 그린 눈과 입에는 먹선을 두르지 않는다)
  for (let j = 0; j < N; j++) {
    if (skip.length && skip.some(([a, b]) => j >= a && j < b)) continue; const i = I ? I.getX(j) : j;
    key[0] = Math.round(p.getX(i) * k); key[1] = Math.round(p.getY(i) * k); key[2] = Math.round(p.getZ(i) * k);
    const n = pos.length / 3, o = find(key, n); if (o < 0) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); idx.push(n); } else idx.push(o);
  }
  const out = [];
  for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) out.push(idx[i], idx[i + 1], idx[i + 2]);
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setIndex(out); w.computeVertexNormals();
  return w;
}
/** 모든 값이 똑같은 꼭짓점을 함께 쓰게 한다. 모습은 그대로, 폰이 셈할 꼭짓점은 몇 배 준다. */
export function pack(geo) {
  const P = geo.attributes.position; if (geo.index || P.count < 300) return geo; const names = Object.keys(geo.attributes), A = names.map((n) => geo.attributes[n]), W = A.reduce((a, q) => a + q.itemSize, 0), key = new Array(W), find = table(P.count, W), take = [], idx = [];
  for (let i = 0; i < P.count; i++) { let c = 0; for (const q of A) for (let j = 0; j < q.itemSize; j++) key[c++] = Math.round(q.array[i * q.itemSize + j] * (q === P ? 8192 : 512)); const o = find(key, take.length); if (o < 0) { idx.push(take.length); take.push(i); } else idx.push(o); }
  if (take.length > P.count * 0.8) return geo;
  names.forEach((n, k) => { const q = A[k], z = q.itemSize, to = new Float32Array(take.length * z); take.forEach((i, t) => { for (let j = 0; j < z; j++) to[t * z + j] = q.array[i * z + j]; }); geo.setAttribute(n, new THREE.BufferAttribute(to, z)); }); geo.setIndex(idx); return geo;
}

export function outline(mesh, width, geo = null) {
  const line = new THREE.Mesh(geo ?? weld(mesh.geometry, LITE.on ? Math.max(0.002, width * 0.6) : 0.002), ink(width)); mesh.add(line); return line;
}

export function shape(geo, mat, into, { at = [0, 0, 0], rot = [0, 0, 0], line = 0, cast = true } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.rotation.set(...rot); m.castShadow = cast; into?.add(m);
  if (line) outline(m, line); return m;
}

/** 깎은 돌: 우그러뜨리고, 면마다 색을 달리하고, 위를 보는 면에는 이끼를 얹는다. */
export function stone(geo, into, { at = [0, 0, 0], rot = [0, 0, 0], amp = 0.3, freq = 0.5, line = 0.12, moss = 0.55, tint = '#8d8a80', mat, seed = 0 } = {}) {
  const w = weld(geo), p = w.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * freq + seed, y = p.getY(i) * freq, z = p.getZ(i) * freq;
    p.setXYZ(i, p.getX(i) + (noise(x, y, z) - 0.5) * 2 * amp, p.getY(i) + (noise(x + 31, y, z) - 0.5) * 2 * amp, p.getZ(i) + (noise(x, y + 57, z) - 0.5) * 2 * amp);
  }
  w.computeVertexNormals();
  const f = w.toNonIndexed(); f.computeVertexNormals();
  const n = f.attributes.normal, q = f.attributes.position, col = new Float32Array(q.count * 3), base = new THREE.Color(tint), green = new THREE.Color('#66703a'), c = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) {
    const x = q.getX(i) + at[0], y = q.getY(i) + at[1], z = q.getZ(i) + at[2];
    c.copy(base).multiplyScalar(0.82 + 0.36 * noise(x * 0.9 + seed, y * 0.9, z * 0.9));
    const up = n.getY(i) + (noise(x * 0.35, y * 0.35 + 9, z * 0.35) - 0.5) * 1.3; if (up > moss) c.lerp(green, clamp((up - moss) * 2.4, 0, 0.85));
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  f.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(f, mat); m.position.set(...at); m.rotation.set(...rot); m.castShadow = true; into?.add(m);
  if (line) outline(m, line, w);
  return m;
}

/** 다 빚은 몸을 가볍게: 따로 움직일 일이 없는 조각들을 한 묶음 안에서 재질마다 하나로 꿰맨다. 움직이는 조각은 skip에 넣는다. */
export function knit(root, mats, skip = []) {
  const all = new Set(mats), off = new Set(skip), groups = []; root.traverse((o) => groups.push(o));
  const sew = (list, names) => { const g = new THREE.BufferGeometry(); for (const n of names) { const A = list.map((e) => e.geo.attributes[n]), out = new Float32Array(A.reduce((k, a) => k + a.array.length, 0)); let at = 0; for (const a of A) { out.set(a.array, at); at += a.array.length; } g.setAttribute(n, new THREE.BufferAttribute(out, A[0].itemSize)); } const idx = []; let base = 0; for (const { geo } of list) { const n = geo.attributes.position.count; if (geo.index) for (const i of geo.index.array) idx.push(i + base); else for (let i = 0; i < n; i++) idx.push(i + base); base += n; } g.setIndex(idx); return g; };
  for (const g of groups) {
    const skins = new Map(), lines = new Map(), put = (map, k, v) => (map.get(k) ?? map.set(k, []).get(k)).push(v);
    for (const m of g.children) { if (!m.isMesh || m.isInstancedMesh || !all.has(m.material) || off.has(m) || m.children.some((c) => !c.isMesh || c.children.length)) continue; const names = Object.keys(m.geometry.attributes).filter((n) => n !== 'uv').sort(); put(skins, [m.material.uuid, m.castShadow, names].join(), { m, names, mat: m.material }); for (const c of m.children) put(lines, c.material.uuid, { m, c, mat: c.material }); }
    const done = new Set(); for (const list of skins.values()) { if (list.length < 2) { const e = list[0]; for (const l of lines.values()) for (let i = l.length; i--;) if (l[i].m === e.m) l.splice(i, 1); continue; } for (const e of list) { e.m.updateMatrix(); e.geo = e.m.geometry.clone().applyMatrix4(e.m.matrix); done.add(e.m); } const w = new THREE.Mesh(sew(list, list[0].names), list[0].mat); w.castShadow = list[0].m.castShadow; w.receiveShadow = list[0].m.receiveShadow; g.add(w); }
    for (const list of lines.values()) { if (!list.length) continue; for (const e of list) e.geo = e.c.geometry.clone().applyMatrix4(e.m.matrix); g.add(new THREE.Mesh(sew(list, ['position', 'normal']), list[0].mat)); } for (const m of done) g.remove(m);
  }
}

/** 흔들리는 천이나 끈: 앞의 매듭을 따라가는 점들을 잇는다. */
export class Ribbon {
  constructor(scene, { n = 7, len = 0.12, width = 0.06, color = '#b3322a' } = {}) {
    this.n = n; this.len = len; this.width = width;
    this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.o = this.p.map((v) => v.clone());
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3); g.setAttribute('position', this.pos);
    const nor = new Float32Array(n * 6); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, toon(color, { side: THREE.DoubleSide })); this.mesh.frustumCulled = false; scene.add(this.mesh); this.fresh = true;
  }
  update(root, side, wind, dt) {
    const { p, o, n, len } = this, d = new THREE.Vector3(), floor = groundAt(root.x, root.z) + 0.03;
    if (this.fresh || p[0].distanceToSquared(root) > 9) { p.forEach((v, i) => { v.copy(root); v.y -= i * len; o[i].copy(v); }); this.fresh = false; }
    p[0].copy(root);
    for (let i = 1; i < n; i++) { d.copy(p[i]).sub(o[i]).multiplyScalar(0.9); o[i].copy(p[i]); p[i].add(d); p[i].y -= 9 * dt * dt * 1.6; p[i].addScaledVector(wind, dt * dt * (6 + 5 * Math.sin(performance.now() * 0.004 + i))); }
    for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) { d.copy(p[i]).sub(p[i - 1]); const l = d.length() || 1; p[i].copy(p[i - 1]).addScaledVector(d, len / l); if (p[i].y < floor) p[i].y = floor; }
    for (let i = 0; i < n; i++) { const w = this.width * (1 - 0.25 * i / n); this.pos.setXYZ(i * 2, p[i].x - side.x * w, p[i].y, p[i].z - side.z * w); this.pos.setXYZ(i * 2 + 1, p[i].x + side.x * w, p[i].y, p[i].z + side.z * w); }
    this.pos.needsUpdate = true;
  }
}

/** 보스가 공격을 시작하는 일과, 남의 화면에 있는 보스를 따라 하는 일. 모든 보스가 함께 쓴다.
 *  o: { s 상태, m 공격, sd 씨앗, x, y, z, w 방향, ph 국면, hp, po } */
export function puppetry(b, { on, go, clear, moves }) {
  const launch = (m, hero, seed = Math.floor(Math.random() * 1e9)) => dice(seed, () => { if (b.thin && Math.random() < 0.4) b.spin *= -1; b.seed = seed; b.last = m; b.count++; if (!b.thin) b.pos.y = b.base ?? 0; go('move'); b.move = m; b.act.length = 0; b.cut = 0; moves[m].go(hero); b.len = moves[m].len(); });
  b.obey = (o, hero) => {
    if (o.s === 'die') { if (b.alive) { b.hp = 0; b.alive = false; clear(); go('die'); on.fell(); } return; } if (!b.alive) return;
    const place = () => { if (b.site) { b.site.set(o.x, b.site.y, o.z); b.yaw = o.w; b.wake = 1; return; } const far = Math.hypot(o.x - b.pos.x, o.z - b.pos.z); if (!b.thin || far > 24) b.pos.set(o.x, b.thin ? o.y : b.pos.y, o.z); b.yaw = o.w; b.wake = 1; };
    if (o.s === 'sleep') { if (!['sleep', 'wake'].includes(b.state)) { clear(); b.reset(b.power, b.pace); } return; }
    if (o.s === 'move') { if (!Object.hasOwn(moves, o.m)) return; clear(); place(); b.phase = o.ph; launch(o.m, hero, o.sd); }
    else if (o.s === 'turn') { if (b.state === 'turn') return; clear(); place(); b.phase = 2; go('turn'); on.rage(); }
    else if (o.s === 'down') { if (b.state === 'down') return; clear(); place(); b.phase = o.ph; go('down'); on.broken(); }
    else if (o.s === 'wake') { if (b.state === 'sleep') b.start(); }
    else if (o.s === 'idle') { b.phase = o.ph; if (['sleep', 'down', 'turn'].includes(b.state)) { clear(); place(); go('idle'); b.next = 1; } }
  }; return launch;
}
