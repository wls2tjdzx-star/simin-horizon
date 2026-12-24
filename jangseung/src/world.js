// 아홉 지역의 큰 세계: 걸음을 따라 땅을 깔고, 지역이 바뀌면 하늘과 빛깔이 서서히 물든다. 그 뒤로 〈일월오봉도〉처럼 붉은 해와 흰 달이 함께 뜬 다섯 봉우리.
import * as THREE from '../vendor/three.module.min.js';
import { seeded, noise, groundAt, GROUND_GLSL, smooth, toon, dents, clearDents, bareAt, stamp, ARENA, CLOUD_GLSL, uLand, setLand, lerp, damp, waterAt } from './util.js';
import { LANDS, ORDER } from './lands.js';
import { createWater } from './water.js';
import { CELL as SPAN, X0, Z0, NX, NZ, ORG, SHARE, shares, heightG, wornG, lavaG, frostG, uSea, uOrg, wideMap, carve, dugG, mendAll } from './wilds.js';

const HAZE = '#e9d3ad';
export const MARKS = 6;

export function createWorld(scene, Q) {
  const r = seeded(7), uTime = { value: 0 }, uBare = { value: new THREE.Vector3() }, uFocus = { value: new THREE.Vector3() }, uHaze = { value: new THREE.Color(HAZE) }, uRage = { value: 0 }, uFog = { value: new THREE.Vector2(40, 520) }, uDeep = { value: 0 }, uStorm = { value: new THREE.Vector3(1.02, 0.62, 0.55) }, dry = new THREE.Color(HAZE), wetC = new THREE.Color();
  scene.fog = new THREE.Fog(HAZE, 40, 520); scene.background = new THREE.Color(HAZE);

  // ---- 빛 ----
  const hemi = new THREE.HemisphereLight('#dfe9f2', '#9a7a4c', 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe6bd', 2.6), from = new THREE.Vector3(26, 38, 30);
  if (Q.shadow) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 34, bottom: -30, near: 1, far: 130 });
  }
  scene.add(sun, sun.target);

  // ---- 하늘 ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime, uHaze, uRage, uDeep, uStorm, top: { value: new THREE.Color('#33617a') }, mid: { value: new THREE.Color('#9fb9ae') } },
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 d; uniform float uTime, uRage, uDeep; uniform vec3 uHaze, uStorm, top, mid;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float cloud(float a, float y) { vec2 p = vec2(a * 3.2, y * 15.0); return n(p + vec2(uTime * 0.012, 0.0)) * 0.62 + n(p * 2.3 - vec2(uTime * 0.02, 3.0)) * 0.38; }
      void main() {
        vec3 v = normalize(d); float y = max(v.y, 0.0);
        vec3 c = mix(uHaze, mid, smoothstep(0.02, 0.34, y)); c = mix(c, top, smoothstep(0.26, 0.9, y));
        c = mix(c, c * uStorm, uRage * 0.75);
        float s = distance(v, normalize(vec3(-0.62, 0.50, -0.9))), m = distance(v, normalize(vec3(0.62, 0.50, -0.9)));
        c = mix(c, vec3(1.0, 0.62, 0.36), 0.42 * smoothstep(0.42, 0.05, s)); c = mix(c, vec3(0.72, 0.075, 0.035), smoothstep(0.094, 0.090, s));
        c = mix(c, vec3(1.0, 0.97, 0.88), 0.3 * smoothstep(0.3, 0.05, m)); c = mix(c, vec3(0.97, 0.94, 0.84), smoothstep(0.079, 0.075, m));
        float a = atan(v.x, -v.z), q = cloud(a, y); if (a > 2.3) q = mix(q, cloud(a - 6.28318, y), smoothstep(2.3, 3.14159, a)); // (남쪽에서 이음새가 보이지 않게)
        float k = smoothstep(0.55, 0.60, q) * smoothstep(0.03, 0.14, y) * smoothstep(0.72, 0.4, y); c = mix(c, mix(vec3(0.98, 0.91, 0.77), vec3(0.9, 0.82, 0.68) * uStorm, uRage * 0.6), k * 0.62); c = mix(c, uHaze, uDeep);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; scene.add(sky);

  /** 바깥세상의 땅과 물. 굴이나 저승에 들어가면 통째로 감춘다. */
  const outer = new THREE.Group(); scene.add(outer);
  // ---- 봉우리: 멀수록 옅은 네 겹 ----
  const peak = (a, at, w, tall) => tall * Math.exp(-(((a - at) / w) ** 2) * 1.2) * (1 - 0.12 * Math.abs(Math.sin((a - at) * 60)));
  const layers = [
    { R: 430, col: '#7fa3a0', base: 26, five: 1 }, { R: 330, col: '#4f7f80', base: 30 }, { R: 270, col: '#3d6660', base: 27 },
  ];
  const ranges = []; layers.forEach((L, li) => {
    const N = 300, pos = [], hgt = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), off = Math.atan2(c, -s); // off: 북쪽(-z)에서 벗어난 각
      let top = L.base * (0.35 + 1.1 * noise(c * (3 + li) + 9 * li, s * (3 + li), li * 3)) + L.base * 0.35 * noise(c * 14, s * 14, li);
      if (L.five) top = Math.max(top, peak(off, 0, 0.17, 178), peak(off, -0.37, 0.13, 134), peak(off, 0.37, 0.13, 134), peak(off, -0.68, 0.12, 100), peak(off, 0.68, 0.12, 100));
      for (const y of [-14, top]) { pos.push(c * L.R * 2.3, y * 2.3, s * L.R * 2.3); hgt.push(y < 0 ? 0 : 1); }
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('up', new THREE.Float32BufferAttribute(hgt, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(L.col) }, uHaze, uRage, uStorm, uSea },
      vertexShader: 'attribute float up; uniform vec2 uSea; varying float u, y, open; varying vec3 w; void main() { u = up; y = position.y / 2.3; w = position; vec3 p = position; open = smoothstep(0.35, 0.8, dot(normalize(p.xz), uSea)); p.y *= mix(1.0, 0.0, open * step(0.0, p.y)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: `varying float u, y, open; varying vec3 w; uniform vec3 col, uHaze, uStorm; uniform float uRage;
        void main() { float a = atan(w.x, w.z); float fold = 0.5 + 0.5 * sin(a * 190.0 + sin(y * 0.09) * 2.6 + u * 5.0);
          vec3 c = col * (0.86 + 0.22 * step(0.55, fold)) * (1.0 + 0.35 * smoothstep(0.93, 1.0, u)); vec3 hz = mix(uHaze, uHaze * uStorm, uRage * 0.7);
          c = mix(hz, c, (1.0 - open) * smoothstep(0.22, 0.95, u) * smoothstep(30.0, 72.0, y) * ${(0.62 + li * 0.1).toFixed(2)}); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    m.renderOrder = -9 + li; ranges.push(m); outer.add(m);
  });

  // ---- 땅 ----
  // (싸움터는 네모 칸으로 나눈다: 패인 칸만 다시 짓는다. 바깥은 128m 덩이로 나눠, 다가가면 짓고 멀어지면 그리지 않는다)
  const HALF = 128, TILE = 32, FINE = Q.rich ? 25 : 20, STEP = TILE / FINE, B = 128, BN = B / SPAN, c = new THREE.Color(), nn = new THREE.Vector3(), soil = toon('#ffffff', { vertexColors: true }); soil.userData.ground = true;
  const path = (x, z) => smooth(5, 1.5, Math.abs(x - 3 * Math.sin(z * 0.09)) + (z < 10 ? 9 : 0)), bare = (x, z) => Math.max(path(x, z), smooth(19, 9, Math.hypot(x, z) + 7 * noise(x * 0.18, z * 0.18)));
  const abyss = new THREE.Color('#0d2a38'), dirt = new THREE.Color('#5e4630'), silt = new THREE.Color('#8f8a68'), sand = new THREE.Color('#e2cda0'), snow = new THREE.Color('#f3f1ea'), coal = new THREE.Color('#2a1c18'), glass = new THREE.Color('#a9d4ea'), pale = new THREE.Color('#e6f5fb');
  const inks_ = Object.fromEntries(ORDER.map((id) => { const k = LANDS[id].look, C = (v) => new THREE.Color(v); return [id, { a: C(k.soil[0]), b: C(k.soil[1]), d: C(k.soil[2]), path: C(k.path), rock: C(k.rock) }]; })), mix = {}; for (const k of ['a', 'b', 'd', 'path', 'rock']) mix[k] = new THREE.Color(); const share = [];
  const shoreAt = (X, Z) => { for (let i = 0; i < 6; i++) if (heightG(X + Math.cos(i * 1.05) * 17, Z + Math.sin(i * 1.05) * 17) < -0.42) return true; return false; };
  /** 꼭짓점 하나의 빛깔. X, Z는 온 세계의 자리, y 높이, nn 기울기. ink: 섞인 물감, worn: 밟힌 정도, dug: 파인 정도 */
  const dye = (g, i, X, Z, y, ink, worn, dug, wild) => {
    c.copy(ink.a).lerp(ink.b, noise(X * 0.05, Z * 0.05)).lerp(ink.d, smooth(0.5, 2, y) * 0.7).lerp(ink.rock, smooth(0.80, 0.62, nn.y) * 0.9).lerp(silt, smooth(-0.6, -2.5, y) * 0.8).lerp(abyss, smooth(-9, -42, y) * 0.86);
    if (wild) { if (y < 3 && y > -7 && shoreAt(X, Z)) c.lerp(sand, smooth(3, 1.2, y) * smooth(-7, -1, y) * smooth(0.7, 0.9, nn.y) * 0.75); c.lerp(snow, smooth(122, 152, y + 14 * noise(X * 0.05, Z * 0.05)) * smooth(0.45, 0.75, nn.y) * 0.9); const f = lavaG(X, Z), q = frostG(X, Z); if (f > 0) c.lerp(coal, f * 0.85); if (q > 0) c.lerp(glass, q * 0.9).lerp(pale, q * smooth(0.06, 0.01, Math.abs(noise(X * 0.05, Z * 0.05, 3) - 0.5)) * 0.8); }
    c.lerp(ink.path, worn * 0.85).lerp(dirt, dug * 0.75).multiplyScalar(0.9 + 0.2 * noise(X * 0.6, Z * 0.6)); g.attributes.color.setXYZ(i, c.r, c.g, c.b);
  };
  const sheet = (n, step) => { const W = n + 1, pos = new Float32Array(W * W * 3), idx = []; for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) { const k = (b * W + a) * 3; pos[k] = a * step; pos[k + 2] = b * step; } for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * W + a; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (const v of ['normal', 'color']) g.setAttribute(v, new THREE.BufferAttribute(new Float32Array(pos.length), 3)); for (const v of ['kind', 'sway']) g.setAttribute(v, new THREE.BufferAttribute(new Float32Array(W * W), 1)); g.setIndex(idx); const m = new THREE.Mesh(g, soil); m.receiveShadow = true; m.visible = false; outer.add(m); return m; };
  const done = (g) => { for (const n of ['position', 'normal', 'color', 'kind', 'sway']) g.attributes[n].needsUpdate = true; g.computeBoundingSphere(); g.boundingSphere.radius += 4; };
  // 싸움터의 고운 칸
  let ink = inks_.cheon, kindNow = 0; const tiles = []; for (const [qx, qz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const m = sheet(FINE, STEP), x = qx * HALF + a * TILE, z = qz * HALF + b * TILE; m.position.set(x, 0, z); tiles.push({ x, z, m, g: m.geometry, hurt: false }); } let laid = 0;
  const till = (T, i) => { const p = T.g.attributes.position, x = T.x + p.getX(i), z = T.z + p.getZ(i), y = groundAt(x, z), e = 0.9; p.setY(i, y); nn.set(groundAt(x - e, z) - groundAt(x + e, z), e * 2, groundAt(x, z - e) - groundAt(x, z + e)).normalize(); T.g.attributes.normal.setXYZ(i, nn.x, nn.y, nn.z); T.g.attributes.kind.setX(i, kindNow); T.g.attributes.sway.setX(i, 1); const X = x + uOrg.value.x, Z = z + uOrg.value.y; dye(T.g, i, X, Z, y, ink, Math.max(bare(x, z), Math.hypot(x, z) > 118 ? wornG(X, Z) : 0), Math.max(bareAt(x, z), dugG(X, Z)), false); };
  const lay = (k) => { const T = tiles[k]; for (let i = 0, n = T.g.attributes.position.count; i < n; i++) till(T, i); done(T.g); T.hurt = false; };
  // 바깥의 덩이. (싸움터 자리에도 거친 덩이가 있고, 고운 칸이 다 깔리면 숨는다)
  const lumps = new Map(), keyOf = (i, j) => i * 100 + j, NI = (NX - 1) / BN, NJ = (NZ - 1) / BN, SIGHT = 560;
  const mould = (g, X1, Z1, box) => { const p = g.attributes.position, e = 3; for (let v = 0, n = p.count; v < n; v++) { const X = X1 + p.getX(v), Z = Z1 + p.getZ(v); if (box && (X < box[0] || X > box[2] || Z < box[1] || Z > box[3])) continue; const y = heightG(X, Z); p.setY(v, y); nn.set(heightG(X - e, Z) - heightG(X + e, Z), e * 2, heightG(X, Z - e) - heightG(X, Z + e)).normalize(); g.attributes.normal.setXYZ(v, nn.x, nn.y, nn.z); shares(X, Z, share); { let hi = 0; for (let q = 1; q < SHARE.length; q++) if (share[q] > share[hi]) hi = q; g.attributes.kind.setX(v, ORDER.indexOf(SHARE[hi])); g.attributes.sway.setX(v, smooth(0.5, 0.85, share[hi])); } let one = null; for (let q = 0; q < SHARE.length; q++) if (share[q] > 0.999) one = inks_[SHARE[q]]; if (!one) { one = mix; for (const k in mix) { mix[k].setRGB(0, 0, 0); for (let q = 0; q < SHARE.length; q++) if (share[q] > 0) { const o = inks_[SHARE[q]][k]; mix[k].r += o.r * share[q]; mix[k].g += o.g * share[q]; mix[k].b += o.b * share[q]; } } } dye(g, v, X, Z, y, one, wornG(X, Z), dugG(X, Z), true); } done(g); };
  const raise = (i, j) => { const m = sheet(BN, SPAN), X1 = X0 + i * B, Z1 = Z0 + j * B; mould(m.geometry, X1, Z1); const L = { m, X: X1, Z: Z1, i, j }; lumps.set(keyOf(i, j), L); return L; };
  const seat = (L) => L.m.position.set(L.X - uOrg.value.x, 0, L.Z - uOrg.value.y);
  /** 보는 이 둘레의 덩이를 챙긴다. all이면 한꺼번에 짓는다. */
  let look_ = 0; const tend = (x, z, all) => {
    const X = x + uOrg.value.x, Z = z + uOrg.value.y; let best = null, low = SIGHT; for (let j = Math.max(0, Math.floor((Z - SIGHT - Z0) / B)), j1 = Math.min(NJ - 1, Math.floor((Z + SIGHT - Z0) / B)); j <= j1; j++) for (let i = Math.max(0, Math.floor((X - SIGHT - X0) / B)), i1 = Math.min(NI - 1, Math.floor((X + SIGHT - X0) / B)); i <= i1; i++) { if (lumps.has(keyOf(i, j))) continue; const d = Math.hypot(X0 + (i + 0.5) * B - X, Z0 + (j + 0.5) * B - Z) - 90; if (d >= SIGHT) continue; if (all) seat(raise(i, j)); else if (d < low) { low = d; best = [i, j]; } } if (best) seat(raise(...best));
    if (laid < tiles.length) for (let n = all ? tiles.length : 2; n > 0 && laid < tiles.length; n--) { lay(laid++); if (laid % 16 === 0) for (let k = laid - 16; k < laid; k++) tiles[k].m.visible = true; }
    if (all || best || laid < tiles.length || --look_ < 0) { look_ = 10; for (const L of lumps.values()) { const cx = L.X + B / 2 - uOrg.value.x, cz = L.Z + B / 2 - uOrg.value.y, q = Math.abs(cx) < HALF && Math.abs(cz) < HALF ? (cz > 0 ? 2 : 0) + (cx > 0 ? 1 : 0) : -1; const far = Math.hypot(cx - x, cz - z) - 90; L.m.visible = far < SIGHT && !(q >= 0 && laid >= (q + 1) * 16); if (far > 900 && lumps.size > 150) { lumps.delete(keyOf(L.i, L.j)); outer.remove(L.m); L.m.geometry.dispose(); } } }
  };

  // ---- 억새: 보는 사람을 따라 이어지는 한 뙈기. 예고된 자리는 붉게 눕는다 ----
  const uTip = { value: new THREE.Color() }, uTip2 = { value: new THREE.Color() }, uPlume = { value: new THREE.Color() }, uLow = { value: new THREE.Color() }, uSize = { value: 1 };
  const marks = Array.from({ length: MARKS }, () => new THREE.Vector4(0, 0, 0, 0)), uMarks = { value: marks }, uCam = { value: new THREE.Vector3() }, uGust = { value: new THREE.Vector4(0, 0, -1, 0) };
  {
    const gp = [], up = [], kind = [], S = Q.field;
    const blade = (a, h, w, lean, plume) => {
      const dx = Math.cos(a), dz = Math.sin(a), at = (t, s, ww) => { gp.push(dx * lean * t * t - dz * ww * s, h * t, dz * lean * t * t + dx * ww * s); up.push(t); kind.push(plume ? 1 : 0); };
      if (plume) { const b = 0.72; at(b, -1, 0.015); at(b, 1, 0.015); at(0.88, -1, w); at(0.88, -1, w); at(b, 1, 0.015); at(0.88, 1, w); at(0.88, -1, w); at(0.88, 1, w); at(1.08, 0, 0); return; }
      at(0, -1, w); at(0, 1, w); at(0.55, -1, w * 0.8); at(0.55, -1, w * 0.8); at(0, 1, w); at(0.55, 1, w * 0.8); at(0.55, -1, w * 0.8); at(0.55, 1, w * 0.8); at(1, 0, 0);
    };
    for (let i = 0; i < 6; i++) blade(i * 1.05 + r() * 0.5, 0.55 + r() * 0.4, 0.028, 0.35 + r() * 0.25);
    blade(1.2, 1.25, 0.012, 0.3); blade(1.2, 1.25, 0.04, 0.3, true); blade(3.9, 1.05, 0.012, 0.35); blade(3.9, 1.05, 0.034, 0.35, true);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('up', new THREE.Float32BufferAttribute(up, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
    const spots = new Float32Array(Q.grass * 4); for (let i = 0; i < Q.grass; i++) spots.set([r() * S, r() * S, r() * 6.28, r()], i * 4);
    g.setAttribute('spot', new THREE.InstancedBufferAttribute(spots, 4)); g.instanceCount = Q.grass;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uTime, uFocus, uHaze, uBare, uMarks, uCam, uGust, uFog, uTip, uTip2, uPlume, uLow, uSize, uSky: uLand.uSky, uSeed: uLand.uSeed, uDent: { value: dents }, uWide: { value: wideMap }, uOrg, S: { value: S } },
      vertexShader: `
        attribute vec4 spot; attribute float up, kind; uniform float uTime, S; uniform vec3 uBare, uFocus, uCam, uTip, uTip2, uPlume, uLow; uniform float uSize; ${CLOUD_GLSL} uniform vec4 uMarks[${MARKS}], uGust; varying vec3 vc; varying float vd;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        ${GROUND_GLSL}
        void main() {
          vec2 fo = uFocus.xz + uSky.zw, ga = mod(spot.xy - fo, S) - S * 0.5 + fo, at = ga - uSky.zw; float r = length(at), d = distance(at, uFocus.xz);
          float path = smoothstep(5.0, 1.5, abs(at.x - 3.0 * sin(at.y * 0.09)) + (at.y < 10.0 ? 9.0 : 0.0));
          float bare = max(path, smoothstep(24.0, 12.0, r + 9.0 * n(at * 0.18)));
          float size = (0.62 + 0.75 * n(ga * 0.07 + 4.0) + 0.3 * spot.w) * (1.0 - bare) * smoothstep(S * 0.5, S * 0.4, d) * smoothstep(1.6, 3.6, distance(at, uCam.xz));
          size *= mix(0.72, 1.25, smoothstep(26.0, 58.0, r)) * mix(1.0, 0.78, smoothstep(62.0, 80.0, r)) * uSize * step(dentAt(at).a, r < 124.0 ? 0.02 : 2.0); if (r > 116.0) { float y = wideAt(at); vec2 sl = vec2(wideAt(at + vec2(2.0, 0.0)) - y, wideAt(at + vec2(0.0, 2.0)) - y); vec4 wq = wideQ(at); size *= (1.0 - 0.96 * clamp(max(wq.b, wq.a) * 1.6, 0.0, 1.0)) * smoothstep(1.3, 0.7, length(sl)) * smoothstep(132.0, 104.0, y) * mix(1.0, smoothstep(1.4, 3.0, y), smoothstep(150.0, 190.0, r)) * (1.0 - 0.93 * smoothstep(0.25, 0.8, wornAt(at) + 0.25 * n(ga * 0.6) - 0.12)); }
          float red = 0.0; for (int i = 0; i < ${MARKS}; i++) if (uMarks[i].z > 0.0) red = max(red, uMarks[i].w * smoothstep(uMarks[i].z + 0.4, uMarks[i].z - 0.4, distance(at, uMarks[i].xy)));
          size *= smoothstep(uBare.z - 0.6, uBare.z + 0.9, distance(at, uBare.xy)); size *= (1.0 - 0.45 * red) * (1.0 - 0.95 * dentAt(at).g);
          float c = cos(spot.z), s = sin(spot.z); vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * size;
          float wave = n(ga * 0.085 - vec2(uTime * 0.9, uTime * 0.35)); vec2 bend = vec2(0.55, 0.2) * (wave * 1.25 - 0.2 + 0.09 * sin(uTime * 5.0 + spot.z * 9.0));
          vec2 away = at - uFocus.xz; bend += normalize(away + 0.001) * 0.9 * smoothstep(1.5, 0.2, d) * step(uFocus.y - groundAt(uFocus.xz), 0.9);
          vec2 g = at - uGust.xy; bend += normalize(g + 0.001) * uGust.w * smoothstep(3.2, 0.0, abs(length(g) - uGust.z));
          p.xz += bend * up * up * size; p.y -= dot(bend, bend) * 0.28 * up * up * size;
          vec3 w = vec3(at.x, groundAt(at), at.y) + p; vec4 mv = viewMatrix * vec4(w, 1.0); vd = -mv.z;
          vec3 low = uLow, tip = mix(uTip, uTip2, n(ga * 0.06)); vc = mix(low, tip, up) * (0.86 + 0.28 * spot.w);
          vc = mix(vc, uPlume * (0.72 + 0.5 * wave), kind); vc += vec3(0.16, 0.11, 0.05) * smoothstep(0.55, 0.85, wave) * up;
          vc *= mix(vec3(1.0), vec3(0.70, 0.74, 0.84), cloudAt(at) * (1.0 - uSky.y)); vc = mix(vc, vec3(0.85, 0.09, 0.03) * (0.35 + 0.9 * up), red * 0.85);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uHaze; uniform vec2 uFog; varying vec3 vc; varying float vd; void main() { gl_FragColor = vec4(mix(vc, uHaze, smoothstep(uFog.x, uFog.y, vd)), 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; outer.add(m);
  }

  // ---- 낮게 흐르는 안개 ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 128, 128);
  const soft = new THREE.CanvasTexture(cv), mists = [];
  for (let i = 0; i < Q.mist; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#f4e4c6', transparent: true, opacity: 0.3, depthWrite: false })); const a = (i / Q.mist) * 6.28; s.userData = { a, R: 46 + r() * 96 }; s.scale.set(46 + r() * 26, 9 + r() * 7, 1); mists.push(s); outer.add(s); }

  // ---- 분화구 연기: 보스가 숨어 있는 동안 쇠골의 싸움터를 덮는다 ----
  const shroud = Array.from({ length: Q.rich ? 16 : 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), a = i * 2.4, R = 26 * Math.sqrt(i); s.position.set(Math.cos(a) * R, 40 + (i % 3) * 7, Math.sin(a) * R); s.scale.set(150, 62, 1); s.visible = false; s.userData = { x: s.position.x, z: s.position.z, y: s.position.y }; outer.add(s); return s; }); let veil = 0;
  const water = createWater(outer, Q, { uTime, uHaze, uRage, uFog, soft });
  // ---- 빛깔: 있는 자리의 지역 빛을 몫만큼 섞는다 ----
  const TONE = ['haze', 'deep', 'top', 'mid', 'sun', 'sky', 'earth', 'tipA', 'tipB', 'plume', 'low', 'mist', 'rim', 'p0', 'p1', 'p2', 'storm'], STORM = { yong: [0.42, 0.5, 0.66], gu: [0.55, 0.85, 1.15], dok: [0.5, 0.42, 1.0], sa: [0.95, 0.72, 0.42], noe: [0.5, 0.5, 0.8] };
  const tones = ORDER.map((id) => { const k = LANDS[id].look, o = { sunK: k.sunK, size: k.size }; for (const n of TONE) o[n] = n === 'storm' ? new THREE.Color().setRGB(...(STORM[id] ?? [1.02, 0.62, 0.55]), THREE.LinearSRGBColorSpace) : new THREE.Color(n[0] === 'p' && n.length === 2 ? k.peaks[+n[1]] : k[n]); return o; }), now = { sunK: 1, size: 1 }, sum = [], one_ = []; for (const n of TONE) now[n] = new THREE.Color(); const slot = SHARE.map((id) => ORDER.indexOf(id));
  const tinge = (x, z) => {
    const X = x + uOrg.value.x, Z = z + uOrg.value.y; sum.fill(0); for (let q = 0; q < SHARE.length; q++) sum[q] = 0; for (const [a, b] of [[0, 0], [80, 80], [-80, 80], [80, -80], [-80, -80]]) { shares(X + a, Z + b, one_); for (let q = 0; q < SHARE.length; q++) sum[q] += one_[q] / 5; }
    for (const n of TONE) { const o = now[n].setRGB(0, 0, 0); for (let q = 0; q < SHARE.length; q++) if (sum[q] > 0) { const t = tones[slot[q]][n]; o.r += t.r * sum[q]; o.g += t.g * sum[q]; o.b += t.b * sum[q]; } } now.sunK = now.size = 0; for (let q = 0; q < SHARE.length; q++) { now.sunK += tones[slot[q]].sunK * sum[q]; now.size += tones[slot[q]].size * sum[q]; }
    dry.copy(now.haze); wetC.copy(now.deep); sky.material.uniforms.top.value.copy(now.top); sky.material.uniforms.mid.value.copy(now.mid); sun.color.copy(now.sun); sun.intensity = now.sunK; hemi.color.copy(now.sky); hemi.groundColor.copy(now.earth); uTip.value.copy(now.tipA); uTip2.value.copy(now.tipB); uPlume.value.copy(now.plume); uLow.value.copy(now.low); uSize.value = now.size; ranges.forEach((m, i) => m.material.uniforms.col.value.copy(now[`p${i}`])); mists.forEach((m) => m.material.color.copy(now.mist)); shroud.forEach((m) => m.material.color.copy(now.mist)); uStorm.value.set(now.storm.r, now.storm.g, now.storm.b); uLand.uRim.value.copy(now.rim); water.tone(now.deep, now.mid);
    // 바다 쪽으로는 산 병풍이 트인다
    uSea.value.set(Math.sign(X) * smooth(2900, 4300, Math.abs(X)), Math.sign(Z) * smooth(700, 1600, Math.abs(Z)));
  };
  /** 원점을 다른 지역으로 옮긴다. 둘레의 땅은 이미 깔려 있거나, gather가 짓는다. */
  const theme = (id) => { setLand(id); ink = inks_[id]; kindNow = ORDER.indexOf(id); laid = 0; for (const T of tiles) T.m.visible = false; for (const L of lumps.values()) seat(L); water.place(LANDS[id]); look_ = 0; };
  const mend = (T, x, z, R) => { const p = T.g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(T.x + p.getX(i) - x) <= R && Math.abs(T.z + p.getZ(i) - z) <= R) till(T, i); for (const n of ['position', 'normal', 'color']) T.g.attributes[n].needsUpdate = true; };
  /** 싸움터 밖의 땅을 파낸다. 바뀐 자리는 모아 두었다가 한 장면에 한 번만 다시 빚는다. */
  let torn = null; const patch = (box) => { for (const L of lumps.values()) if (box[0] <= L.X + B && box[2] >= L.X && box[1] <= L.Z + B && box[3] >= L.Z) mould(L.m.geometry, L.X, L.Z, box); if (laid < tiles.length) return; const a = box[0] - uOrg.value.x, b = box[1] - uOrg.value.y, a1 = box[2] - uOrg.value.x, b1 = box[3] - uOrg.value.y; for (const T of tiles) if (a <= T.x + TILE && a1 >= T.x && b <= T.z + TILE && b1 >= T.z) { mend(T, (a + a1) / 2, (b + b1) / 2, Math.max(a1 - a, b1 - b) / 2 + 2); T.hurt = true; } };
  const sew = () => { if (!torn) return; patch(torn); torn = null; };
  const tmpC = new THREE.Color(), stormC = new THREE.Color();
  let day = null; /* (밤이 오기 전의 빛깔) */
  return {
    outer, inner: null, marks, soft, uRage, water, get deep() { return uDeep.value; }, theme, lumps,
    /** 순간 이동한 뒤에 그 둘레의 땅을 그 자리에서 모두 짓는다. */
    gather(x, z) { tend(x, z, true); tinge(x, z); },
    /** 땅이 패인다. */
    dent(x, z, r, d) { if (Math.hypot(x, z) > ARENA + 2) return; if (laid < tiles.length) return; stamp(x, z, r, d); const R = r * 1.5 + 2; for (const T of tiles) if (x + R > T.x && x - R < T.x + TILE && z + R > T.z && z - R < T.z + TILE) { mend(T, x, z, R); T.hurt = true; } },
    /** 싸움터 밖의 땅이 파이거나 무너진다. y는 맞은 높이. 바뀌었으면 true. */
    dig(x, z, y, r, d) { const b = carve(x + uOrg.value.x, z + uOrg.value.y, y, r, d); if (!b) return false; b[0] -= SPAN; b[1] -= SPAN; b[2] += SPAN; b[3] += SPAN; if (torn && (b[0] > torn[2] + 60 || b[2] < torn[0] - 60 || b[1] > torn[3] + 60 || b[3] < torn[1] - 60)) sew(); torn = torn ? [Math.min(torn[0], b[0]), Math.min(torn[1], b[1]), Math.max(torn[2], b[2]), Math.max(torn[3], b[3])] : b; return b[4]; },
    /** 1이면 싸움터가 구름에 덮인다. */
    hide: 0,
    heal() { torn = null; const all_ = mendAll(); if (all_.length) { const by = new Map(); for (const [X, Z] of all_) { const k = `${Math.floor(X / 64)}|${Math.floor(Z / 64)}`, b = by.get(k); if (b) { b[0] = Math.min(b[0], X - 4); b[1] = Math.min(b[1], Z - 4); b[2] = Math.max(b[2], X + 4); b[3] = Math.max(b[3], Z + 4); } else by.set(k, [X - 4, Z - 4, X + 4, Z + 4]); } for (const b of by.values()) patch(b); } clearDents(); for (const T of tiles) if (T.hurt) { mend(T, 0, 0, 999); T.hurt = false; } },
    /** 땅을 훑고 지나가는 바람 고리. */
    bare: uBare.value, gust: { at: 99, x: 0, z: 0, power: 0 },
    update(t, dt, focus, cam, foe = focus) {
      if (this.inner) {
        // 땅 밑과 하늘 위: 그 세계의 빛깔만 입힌다. dark는 어둑시니가 삼킨 만큼.
        const L = this.inner, k = this.dark ?? 0; if (uLand.uPool.value.w > -900) { this.pool = uLand.uPool.value.w; uLand.uPool.value.w = -999; } uTime.value = t; uFocus.value.copy(focus); uCam.value.copy(cam); sky.position.copy(cam); uDeep.value = 0; uLand.uSky.value.x = t; uLand.uSky.value.y = 1; uLand.uRim.value.set(L.sun); uHaze.value.set(L.haze).multiplyScalar(1 - 0.75 * k); uFog.value.set(lerp(L.fog[0], 4, k), lerp(L.fog[1], 34, k)); scene.fog.color.copy(uHaze.value); scene.fog.near = uFog.value.x; scene.fog.far = uFog.value.y; sky.material.uniforms.top.value.set(L.top); sky.material.uniforms.mid.value.set(L.mid); sun.color.set(L.sun); sun.intensity = L.sunK * (1 - 0.6 * k); hemi.color.set(L.sky); hemi.groundColor.set(L.earth); hemi.intensity = L.skyK * (1 - 0.6 * k); sun.target.position.copy(focus); sun.position.copy(focus).add(from); return;
      }
      hemi.intensity = 1.5; if (uLand.uPool.value.w < -900) uLand.uPool.value.w = this.pool; uTime.value = t; uFocus.value.copy(focus); uCam.value.copy(cam); sky.position.set(cam.x, 0, cam.z); uLand.uSky.value.x = t; uLand.uSky.value.y = uDeep.value; sew(); tend(cam.x, cam.z, false); tinge(cam.x, cam.z);
      // 물속: 가까운 것만 푸르게 보인다
      { const in_ = cam.y < waterAt(cam.x, cam.z) - 0.02 ? 1 : 0; uDeep.value = in_ ? Math.max(0.6, damp(uDeep.value, 1, 9, dt)) : 0; const k = uDeep.value; uHaze.value.copy(dry).lerp(tmpC.copy(dry).multiply(stormC.setRGB(uStorm.value.x, uStorm.value.y, uStorm.value.z)), uRage.value * 0.45); const down = in_ ? smooth(3, 46, waterAt(cam.x, cam.z) - cam.y) : 0; if (k) uHaze.value.lerp(tmpC.copy(wetC).multiplyScalar(1 - 0.8 * down), k); uFog.value.set(lerp(40, 2, k), lerp(520, lerp(58, 34, down), k)); scene.fog.color.copy(uHaze.value); scene.fog.near = uFog.value.x; scene.fog.far = uFog.value.y; for (const m of ranges) { m.visible = !in_; m.position.set(cam.x, 0, cam.z); } for (const m of mists) m.visible = !in_; }
      { veil = damp(veil, this.hide, 1.4, dt); const near = smooth(118, 190, Math.hypot(focus.x, focus.z)) , k = veil * near * 0.8; for (const s of shroud) { s.visible = k > 0.02 && uDeep.value < 0.5; if (!s.visible) continue; const u = s.userData; s.material.opacity = k; s.position.set(u.x + Math.sin(t * 0.05 + u.z) * 12, u.y + Math.sin(t * 0.17 + u.x) * 2, u.z + Math.cos(t * 0.04 + u.x) * 12); } }
      const g = this.gust; g.at += dt * 26; g.power = Math.max(0, g.power - dt * 0.9); uGust.value.set(g.x, g.z, g.at, g.power);
      if (this.night) { const L = this.night, dk = this.dark ?? 0; uSize.value *= 0.5; /* (적이 억새에 묻히지 않게) */ if (!day) day = [sun.color.clone(), sun.intensity, hemi.color.clone(), hemi.groundColor.clone(), sky.material.uniforms.top.value.clone(), sky.material.uniforms.mid.value.clone()]; uHaze.value.set(L.haze).multiplyScalar(1 - 0.7 * dk); uFog.value.set(lerp(L.fog[0], 6, dk), lerp(L.fog[1], 60, dk)); scene.fog.color.copy(uHaze.value); scene.fog.near = uFog.value.x; scene.fog.far = uFog.value.y; sky.material.uniforms.top.value.set(L.top); sky.material.uniforms.mid.value.set(L.mid); sun.color.set(L.sun); sun.intensity = L.sunK; hemi.color.set(L.sky); hemi.groundColor.set(L.earth); hemi.intensity = L.skyK; }
      else if (day) { sun.color.copy(day[0]); sun.intensity = day[1]; hemi.color.copy(day[2]); hemi.groundColor.copy(day[3]); sky.material.uniforms.top.value.copy(day[4]); sky.material.uniforms.mid.value.copy(day[5]); day = null; }
      { const dx = foe.x - focus.x, dz = foe.z - focus.z, k = Math.min(0.4, 13 / (Math.hypot(dx, dz) || 1)); sun.target.position.set(focus.x + dx * k, 0, focus.z + dz * k); } sun.position.copy(sun.target.position).add(from);
      for (const m of mists) { const a = m.userData.a, W = 260, gx = focus.x + uOrg.value.x, gz = focus.z + uOrg.value.y, w = (v, g) => ((((v - g) % W) + W * 1.5) % W) - W / 2, x = w(Math.cos(a) * m.userData.R + t * 0.8, gx), z = w(Math.sin(a) * m.userData.R, gz), d = Math.hypot(x, z); m.position.set(focus.x + x, Math.max(groundAt(focus.x + x, focus.z + z), -0.42) + 3.5 + Math.sin(t * 0.2 + a * 3), focus.z + z); m.material.opacity = 0.3 * smooth(22, 42, d) * smooth(130, 100, d); }
    },
  };
}
