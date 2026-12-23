// 다섯 지역이 함께 쓰는 세계: 산으로 둘러싸인 들, 그 뒤로 〈일월오봉도〉처럼 붉은 해와 흰 달이 함께 뜬 다섯 봉우리.
import * as THREE from '../vendor/three.module.min.js';
import { seeded, noise, groundAt, GROUND_GLSL, smooth, toon, dents, clearDents, bareAt, stamp, ARENA, POND, CLOUD_GLSL, uLand, setLand, lerp, damp, waterAt } from './util.js';
import { LANDS } from './lands.js';
import { createWater } from './water.js';
import { wornAt, WIDE, CELL as SPAN, uSea, wideMap } from './wilds.js';

const HAZE = '#e9d3ad';
export const MARKS = 6;

export function createWorld(scene, Q) {
  const r = seeded(7), uTime = { value: 0 }, uFocus = { value: new THREE.Vector3() }, uHaze = { value: new THREE.Color(HAZE) }, uRage = { value: 0 }, uFog = { value: new THREE.Vector2(40, 520) }, uDeep = { value: 0 }, uStorm = { value: new THREE.Vector3(1.02, 0.62, 0.55) }, dry = new THREE.Color(HAZE), wetC = new THREE.Color();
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
    m.renderOrder = -9 + li; ranges.push(m); scene.add(m);
  });

  // ---- 땅 ----
  // (싸움터는 네모 칸으로 나눈다: 패인 칸만 다시 짓고, 안 보이는 칸은 그리지 않는다. 바깥은 4m 칸, 그 너머는 가장자리를 늘인 띠)
  const c = new THREE.Color(), c1 = new THREE.Color('#7c7b3e'), c2 = new THREE.Color('#b39a76'), c3 = new THREE.Color('#5e4630'), c4 = new THREE.Color('#6f7f3d'), nn = new THREE.Vector3(), HALF = 128, TILE = 32, CELL = Q.rich ? 25 : 20, STEP = TILE / CELL;
  const path = (x, z) => smooth(5, 1.5, Math.abs(x - 3 * Math.sin(z * 0.09)) + (z < 10 ? 9 : 0)), bare = (x, z) => Math.max(path(x, z), smooth(19, 9, Math.hypot(x, z) + 7 * noise(x * 0.18, z * 0.18))), steep = new THREE.Color('#8b8171'), silt = new THREE.Color('#8f8a68'), sand = new THREE.Color('#e2cda0'), snow = new THREE.Color('#f3f1ea');
  const shoreAt = (x, z) => { for (let i = 0; i < 6; i++) if (waterAt(x + Math.cos(i * 1.05) * 17, z + Math.sin(i * 1.05) * 17) > -50) return Math.hypot(x, z) > 134; return false; };
  const till = (g, i) => { const p = g.attributes.position, x = p.getX(i), z = p.getZ(i), y = groundAt(x, z), out = Math.hypot(x, z) > 128, e = out ? 3 : 0.9; p.setY(i, y); nn.set(groundAt(x - e, z) - groundAt(x + e, z), e * 2, groundAt(x, z - e) - groundAt(x, z + e)).normalize(); g.attributes.normal.setXYZ(i, nn.x, nn.y, nn.z); c.copy(c0).lerp(c1, noise(x * 0.05, z * 0.05)).lerp(c4, smooth(0.5, 2, y) * 0.7).lerp(steep, smooth(0.80, 0.62, nn.y) * 0.85).lerp(silt, smooth(-0.6, -2.5, y) * 0.8).lerp(sand, out && y < 3 && shoreAt(x, z) ? smooth(3, 1.2, y) * smooth(-7, -1, y) * smooth(0.7, 0.9, nn.y) * 0.75 : 0).lerp(snow, out ? smooth(62, 88, y + 14 * noise(x * 0.05, z * 0.05)) * smooth(0.45, 0.75, nn.y) * 0.85 : 0).lerp(c2, (out ? wornAt(x, z) : bare(x, z)) * 0.85).lerp(c3, bareAt(x, z) * 0.75).multiplyScalar(0.9 + 0.2 * noise(x * 0.6, z * 0.6)); g.attributes.color.setXYZ(i, c.r, c.g, c.b); };
  const c0 = new THREE.Color('#a98c4c'), sheets = [], soil = toon('#ffffff', { vertexColors: true }); soil.userData.ground = true; const sheet = (xs, zs, skip) => {
    const pos = [], idx = [], W = xs.length; for (const z of zs) for (const x of xs) pos.push(x, 0, z); for (let b = 0; b < zs.length - 1; b++) for (let a = 0; a < W - 1; a++) { if (skip?.(xs[a], xs[a + 1], zs[b], zs[b + 1])) continue; const k = b * W + a; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
    const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.BufferAttribute(n === 'position' ? new Float32Array(pos) : new Float32Array(pos.length), 3)); g.setIndex(idx); const m = new THREE.Mesh(g, soil); m.receiveShadow = true; scene.add(m); sheets.push(g); return g;
  };
  const span = (a) => Array.from({ length: CELL + 1 }, (_, i) => a + i * STEP), tiles = []; for (let z = -HALF; z < HALF; z += TILE) for (let x = -HALF; x < HALF; x += TILE) tiles.push({ x, z, g: sheet(span(x), span(z)), hurt: false });
  { const run = (a, b) => Array.from({ length: (b - a) / SPAN + 1 }, (_, i) => a + i * SPAN), B = 128, all = run(-WIDE, WIDE), lo = [-1400, -800, -WIDE], hi = [WIDE, 800, 1400]; for (let z = -WIDE; z < WIDE; z += B) for (let x = -WIDE; x < WIDE; x += B) if (x < -HALF || x >= HALF || z < -HALF || z >= HALF) sheet(run(x, x + B), run(z, z + B)); sheet([...lo, ...all.slice(1, -1), ...hi], lo); sheet([...lo, ...all.slice(1, -1), ...hi], hi); sheet(lo, all); sheet(hi, all); }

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
      side: THREE.DoubleSide, uniforms: { uTime, uFocus, uHaze, uMarks, uCam, uGust, uFog, uTip, uTip2, uPlume, uLow, uSize, uSky: uLand.uSky, uSeed: uLand.uSeed, uDent: { value: dents }, uWide: { value: wideMap }, S: { value: S } },
      vertexShader: `
        attribute vec4 spot; attribute float up, kind; uniform float uTime, S; uniform vec3 uFocus, uCam, uTip, uTip2, uPlume, uLow; uniform float uSize; ${CLOUD_GLSL} uniform vec4 uMarks[${MARKS}], uGust; varying vec3 vc; varying float vd;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        ${GROUND_GLSL}
        void main() {
          vec2 at = mod(spot.xy - uFocus.xz, S) - S * 0.5 + uFocus.xz; float r = length(at), d = distance(at, uFocus.xz);
          float path = smoothstep(5.0, 1.5, abs(at.x - 3.0 * sin(at.y * 0.09)) + (at.y < 10.0 ? 9.0 : 0.0));
          float bare = max(path, smoothstep(24.0, 12.0, r + 9.0 * n(at * 0.18)));
          float size = (0.62 + 0.75 * n(at * 0.07 + 4.0) + 0.3 * spot.w) * (1.0 - bare) * smoothstep(S * 0.5, S * 0.4, d) * smoothstep(1.6, 3.6, distance(at, uCam.xz));
          size *= mix(0.72, 1.25, smoothstep(26.0, 58.0, r)) * mix(1.0, 0.78, smoothstep(62.0, 80.0, r)) * uSize * step(dentAt(at).a, r < 124.0 ? 0.02 : 2.0); if (r > 116.0) { float y = wideAt(at); vec2 sl = vec2(wideAt(at + vec2(2.0, 0.0)) - y, wideAt(at + vec2(0.0, 2.0)) - y); size *= smoothstep(1.3, 0.7, length(sl)) * smoothstep(62.0, 44.0, y) * mix(1.0, smoothstep(1.4, 3.0, y), smoothstep(150.0, 190.0, r)) * (1.0 - 0.93 * smoothstep(0.25, 0.8, wornAt(at) + 0.25 * n(at * 0.6) - 0.12)); }
          float red = 0.0; for (int i = 0; i < ${MARKS}; i++) if (uMarks[i].z > 0.0) red = max(red, uMarks[i].w * smoothstep(uMarks[i].z + 0.4, uMarks[i].z - 0.4, distance(at, uMarks[i].xy)));
          size *= (1.0 - 0.45 * red) * (1.0 - 0.95 * dentAt(at).g);
          float c = cos(spot.z), s = sin(spot.z); vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * size;
          float wave = n(at * 0.085 - vec2(uTime * 0.9, uTime * 0.35)); vec2 bend = vec2(0.55, 0.2) * (wave * 1.25 - 0.2 + 0.09 * sin(uTime * 5.0 + spot.z * 9.0));
          vec2 away = at - uFocus.xz; bend += normalize(away + 0.001) * 0.9 * smoothstep(1.5, 0.2, d) * step(uFocus.y - groundAt(uFocus.xz), 0.9);
          vec2 g = at - uGust.xy; bend += normalize(g + 0.001) * uGust.w * smoothstep(3.2, 0.0, abs(length(g) - uGust.z));
          p.xz += bend * up * up * size; p.y -= dot(bend, bend) * 0.28 * up * up * size;
          vec3 w = vec3(at.x, groundAt(at), at.y) + p; vec4 mv = viewMatrix * vec4(w, 1.0); vd = -mv.z;
          vec3 low = uLow, tip = mix(uTip, uTip2, n(at * 0.06)); vc = mix(low, tip, up) * (0.86 + 0.28 * spot.w);
          vc = mix(vc, uPlume * (0.72 + 0.5 * wave), kind); vc += vec3(0.16, 0.11, 0.05) * smoothstep(0.55, 0.85, wave) * up;
          vc *= mix(vec3(1.0), vec3(0.70, 0.74, 0.84), cloudAt(at) * (1.0 - uSky.y)); vc = mix(vc, vec3(0.85, 0.09, 0.03) * (0.35 + 0.9 * up), red * 0.85);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uHaze; uniform vec2 uFog; varying vec3 vc; varying float vd; void main() { gl_FragColor = vec4(mix(vc, uHaze, smoothstep(uFog.x, uFog.y, vd)), 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; scene.add(m);
  }

  // ---- 낮게 흐르는 안개 ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 128, 128);
  const soft = new THREE.CanvasTexture(cv), mists = [];
  for (let i = 0; i < Q.mist; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#f4e4c6', transparent: true, opacity: 0.3, depthWrite: false })); const a = (i / Q.mist) * 6.28; s.userData = { a, R: 46 + r() * 96 }; s.scale.set(46 + r() * 26, 9 + r() * 7, 1); mists.push(s); scene.add(s); }

  // ---- 구름바다: 보스가 숨어 있는 동안 싸움터를 덮어, 하늘에서 내려다봐도 보이지 않는다 ----
  const shroud = Array.from({ length: Q.rich ? 16 : 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), a = i * 2.4, R = 26 * Math.sqrt(i); s.position.set(Math.cos(a) * R, 40 + (i % 3) * 7, Math.sin(a) * R); s.scale.set(150, 62, 1); s.visible = false; s.userData = { x: s.position.x, z: s.position.z, y: s.position.y }; scene.add(s); return s; }); let veil = 0;
  const water = createWater(scene, Q, { uTime, uHaze, uRage, uFog, soft });
  /** 다른 지역으로 갈아입는다: 땅을 새로 빚고 빛깔을 바꾼다. */
  const theme = (id) => {
    setLand(id); const L = LANDS[id], k = L.look; dry.set(k.haze); wetC.set(k.deep); sky.material.uniforms.top.value.set(k.top); sky.material.uniforms.mid.value.set(k.mid); sun.color.set(k.sun); sun.intensity = k.sunK; hemi.color.set(k.sky); hemi.groundColor.set(k.earth); c0.set(k.soil[0]); c1.set(k.soil[1]); c4.set(k.soil[2]); c2.set(k.path);
    uTip.value.set(k.tipA); uTip2.value.set(k.tipB); uPlume.value.set(k.plume); uLow.value.set(k.low); uSize.value = k.size; ranges.forEach((m, i) => m.material.uniforms.col.value.set(k.peaks[i])); mists.forEach((m) => m.material.color.set(k.mist)); shroud.forEach((m) => m.material.color.set(k.mist)); uStorm.value.set(...(id === 'yong' ? [0.42, 0.5, 0.66] : id === 'gu' ? [0.55, 0.85, 1.15] : [1.02, 0.62, 0.55]));
    for (const g of sheets) { for (let i = 0, n = g.attributes.position.count; i < n; i++) till(g, i); for (const n of ['position', 'normal', 'color']) g.attributes[n].needsUpdate = true; g.computeBoundingSphere(); g.boundingSphere.radius += 4; } for (const T of tiles) T.hurt = false; water.place(L);
  };
  const mend = (T, x, z, R) => { const p = T.g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) <= R && Math.abs(p.getZ(i) - z) <= R) till(T.g, i); for (const n of ['position', 'normal', 'color']) T.g.attributes[n].needsUpdate = true; };
  const tmpC = new THREE.Color(), stormC = new THREE.Color();
  return {
    marks, soft, uRage, water, get deep() { return uDeep.value; }, theme,
    /** 땅이 패인다. */
    dent(x, z, r, d) { if (Math.hypot(x, z) > ARENA + 2) return; stamp(x, z, r, d); const R = r * 1.5 + 2; for (const T of tiles) if (x + R > T.x && x - R < T.x + TILE && z + R > T.z && z - R < T.z + TILE) { mend(T, x, z, R); T.hurt = true; } },
    /** 1이면 싸움터가 구름에 덮인다. */
    hide: 0,
    heal() { clearDents(); for (const T of tiles) if (T.hurt) { mend(T, 0, 0, 999); T.hurt = false; } },
    /** 땅을 훑고 지나가는 바람 고리. */
    gust: { at: 99, x: 0, z: 0, power: 0 },
    update(t, dt, focus, cam, foe = focus) {
      uTime.value = t; uFocus.value.copy(focus); uCam.value.copy(cam); sky.position.set(cam.x, 0, cam.z); uLand.uSky.value.set(t, uDeep.value, 0, 0);
      // 물속: 가까운 것만 푸르게 보인다
      { const in_ = cam.y < waterAt(cam.x, cam.z) - 0.02 ? 1 : 0; uDeep.value = in_ ? Math.max(0.6, damp(uDeep.value, 1, 9, dt)) : 0; const k = uDeep.value; uHaze.value.copy(dry).lerp(tmpC.copy(dry).multiply(stormC.setRGB(uStorm.value.x, uStorm.value.y, uStorm.value.z)), uRage.value * 0.45); if (k) uHaze.value.lerp(wetC, k); uFog.value.set(lerp(40, 2, k), lerp(520, 50, k)); scene.fog.color.copy(uHaze.value); scene.fog.near = uFog.value.x; scene.fog.far = uFog.value.y; for (const m of ranges) { m.visible = !in_; m.position.set(cam.x * 0.35, 0, cam.z * 0.35); } for (const m of mists) m.visible = !in_; }
      { veil = damp(veil, this.hide, 1.4, dt); const near = smooth(118, 190, Math.hypot(focus.x, focus.z)) , k = veil * near * 0.8; for (const s of shroud) { s.visible = k > 0.02 && uDeep.value < 0.5; if (!s.visible) continue; const u = s.userData; s.material.opacity = k; s.position.set(u.x + Math.sin(t * 0.05 + u.z) * 12, u.y + Math.sin(t * 0.17 + u.x) * 2, u.z + Math.cos(t * 0.04 + u.x) * 12); } }
      const g = this.gust; g.at += dt * 26; g.power = Math.max(0, g.power - dt * 0.9); uGust.value.set(g.x, g.z, g.at, g.power);
      { const dx = foe.x - focus.x, dz = foe.z - focus.z, k = Math.min(0.4, 13 / (Math.hypot(dx, dz) || 1)); sun.target.position.set(focus.x + dx * k, 0, focus.z + dz * k); } sun.position.copy(sun.target.position).add(from);
      for (const m of mists) { const a = m.userData.a + t * 0.006; m.position.set(Math.cos(a) * m.userData.R, 3.5 + Math.sin(t * 0.2 + a * 3), Math.sin(a) * m.userData.R); }
    },
  };
}
