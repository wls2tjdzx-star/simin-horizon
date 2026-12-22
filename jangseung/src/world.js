// 싸움터: 억새밭과 무너진 산문, 그 뒤로 〈일월오봉도〉처럼 붉은 해와 흰 달이 함께 뜬 다섯 봉우리.
import * as THREE from '../vendor/three.module.min.js';
import { seeded, noise, groundAt, GROUND_GLSL, clamp, smooth, toon, shape, stone } from './util.js';

const HAZE = '#e9d3ad';
export const MARKS = 6;

export function createWorld(scene, Q) {
  const r = seeded(7), uTime = { value: 0 }, uFocus = { value: new THREE.Vector3() }, uHaze = { value: new THREE.Color(HAZE) }, uRage = { value: 0 };
  scene.fog = new THREE.Fog(HAZE, 34, 260); scene.background = new THREE.Color(HAZE);

  // ---- 빛 ----
  scene.add(new THREE.HemisphereLight('#dfe9f2', '#9a7a4c', 1.5));
  const sun = new THREE.DirectionalLight('#ffe6bd', 2.6), from = new THREE.Vector3(26, 38, 30);
  if (Q.shadow) {
    sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 34, bottom: -30, near: 1, far: 130 });
  }
  scene.add(sun, sun.target);

  // ---- 하늘 ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime, uHaze, uRage, top: { value: new THREE.Color('#33617a') }, mid: { value: new THREE.Color('#9fb9ae') } },
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 d; uniform float uTime, uRage; uniform vec3 uHaze, top, mid;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 v = normalize(d); float y = max(v.y, 0.0);
        vec3 c = mix(uHaze, mid, smoothstep(0.02, 0.34, y)); c = mix(c, top, smoothstep(0.26, 0.9, y));
        c = mix(c, c * vec3(1.02, 0.62, 0.55), uRage * 0.75);
        float s = distance(v, normalize(vec3(-0.62, 0.50, -0.9))), m = distance(v, normalize(vec3(0.62, 0.50, -0.9)));
        c = mix(c, vec3(1.0, 0.62, 0.36), 0.42 * smoothstep(0.42, 0.05, s)); c = mix(c, vec3(0.72, 0.075, 0.035), smoothstep(0.094, 0.090, s));
        c = mix(c, vec3(1.0, 0.97, 0.88), 0.3 * smoothstep(0.3, 0.05, m)); c = mix(c, vec3(0.97, 0.94, 0.84), smoothstep(0.079, 0.075, m));
        vec2 p = vec2(atan(v.x, -v.z) * 3.2, y * 15.0); float q = n(p + vec2(uTime * 0.012, 0.0)) * 0.62 + n(p * 2.3 - vec2(uTime * 0.02, 3.0)) * 0.38;
        float k = smoothstep(0.55, 0.60, q) * smoothstep(0.03, 0.14, y) * smoothstep(0.72, 0.4, y); c = mix(c, mix(vec3(0.98, 0.91, 0.77), vec3(0.9, 0.5, 0.36), uRage * 0.6), k * 0.62);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10; scene.add(sky);

  // ---- 봉우리: 멀수록 옅은 네 겹 ----
  const peak = (a, at, w, tall) => tall * Math.exp(-(((a - at) / w) ** 2) * 1.2) * (1 - 0.12 * Math.abs(Math.sin((a - at) * 60)));
  const layers = [
    { R: 430, col: '#7fa3a0', base: 26, five: 1 }, { R: 330, col: '#4f7f80', base: 30 }, { R: 235, col: '#3d6660', base: 21 }, { R: 160, col: '#4a5b3e', base: 15 },
  ];
  layers.forEach((L, li) => {
    const N = 300, pos = [], hgt = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), off = Math.atan2(c, -s); // off: 북쪽(-z)에서 벗어난 각
      let top = L.base * (0.35 + 1.1 * noise(c * (3 + li) + 9 * li, s * (3 + li), li * 3)) + L.base * 0.35 * noise(c * 14, s * 14, li);
      if (L.five) top = Math.max(top, peak(off, 0, 0.17, 178), peak(off, -0.37, 0.13, 134), peak(off, 0.37, 0.13, 134), peak(off, -0.68, 0.12, 100), peak(off, 0.68, 0.12, 100));
      for (const y of [-14, top]) { pos.push(c * L.R, y, s * L.R); hgt.push(y < 0 ? 0 : 1); }
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('up', new THREE.Float32BufferAttribute(hgt, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(L.col) }, uHaze, uRage },
      vertexShader: 'attribute float up; varying float u, y; varying vec3 w; void main() { u = up; y = position.y; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying float u, y; varying vec3 w; uniform vec3 col, uHaze; uniform float uRage;
        void main() { float a = atan(w.x, w.z); float fold = 0.5 + 0.5 * sin(a * 190.0 + sin(y * 0.09) * 2.6 + u * 5.0);
          vec3 c = col * (0.86 + 0.22 * step(0.55, fold)) * (1.0 + 0.35 * smoothstep(0.93, 1.0, u)); vec3 hz = mix(uHaze, uHaze * vec3(1.0, 0.68, 0.6), uRage * 0.7);
          c = mix(hz, c, smoothstep(0.08, 0.85, u) * ${(0.62 + li * 0.1).toFixed(2)}); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    m.renderOrder = -9 + li; scene.add(m);
  });

  // ---- 땅 ----
  const land = new THREE.PlaneGeometry(330, 330, 110, 110).rotateX(-Math.PI / 2), lp = land.attributes.position, lc = new Float32Array(lp.count * 3), c = new THREE.Color();
  const path = (x, z) => smooth(5, 1.5, Math.abs(x - 3 * Math.sin(z * 0.09)) + (z < 10 ? 9 : 0)), bare = (x, z) => Math.max(path(x, z), smooth(19, 9, Math.hypot(x, z) + 7 * noise(x * 0.18, z * 0.18)));
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i); lp.setY(i, groundAt(x, z));
    c.set('#a98c4c').lerp(new THREE.Color('#7c7b3e'), noise(x * 0.05, z * 0.05)).lerp(new THREE.Color('#b39a76'), bare(x, z) * 0.85).multiplyScalar(0.9 + 0.2 * noise(x * 0.6, z * 0.6)); c.toArray(lc, i * 3);
  }
  land.setAttribute('color', new THREE.BufferAttribute(lc, 3)); land.computeVertexNormals();
  const floor = new THREE.Mesh(land, toon('#ffffff', { vertexColors: true })); floor.receiveShadow = true; scene.add(floor);

  // ---- 억새: 보는 사람을 따라 이어지는 한 뙈기. 예고된 자리는 붉게 눕는다 ----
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
      side: THREE.DoubleSide, uniforms: { uTime, uFocus, uHaze, uMarks, uCam, uGust, S: { value: S } },
      vertexShader: `
        attribute vec4 spot; attribute float up, kind; uniform float uTime, S; uniform vec3 uFocus, uCam; uniform vec4 uMarks[${MARKS}], uGust; varying vec3 vc; varying float vd;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        ${GROUND_GLSL}
        void main() {
          vec2 at = mod(spot.xy - uFocus.xz, S) - S * 0.5 + uFocus.xz; float r = length(at), d = distance(at, uFocus.xz);
          float path = smoothstep(5.0, 1.5, abs(at.x - 3.0 * sin(at.y * 0.09)) + (at.y < 10.0 ? 9.0 : 0.0));
          float bare = max(path, smoothstep(24.0, 12.0, r + 9.0 * n(at * 0.18)));
          float size = (0.62 + 0.75 * n(at * 0.07 + 4.0) + 0.3 * spot.w) * (1.0 - bare) * smoothstep(S * 0.5, S * 0.4, d) * smoothstep(1.6, 3.6, distance(at, uCam.xz));
          size *= mix(0.72, 1.25, smoothstep(26.0, 58.0, r));
          float red = 0.0; for (int i = 0; i < ${MARKS}; i++) if (uMarks[i].z > 0.0) red = max(red, uMarks[i].w * smoothstep(uMarks[i].z + 0.4, uMarks[i].z - 0.4, distance(at, uMarks[i].xy)));
          size *= 1.0 - 0.45 * red;
          float c = cos(spot.z), s = sin(spot.z); vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * size;
          float wave = n(at * 0.085 - vec2(uTime * 0.9, uTime * 0.35)); vec2 bend = vec2(0.55, 0.2) * (wave * 1.25 - 0.2 + 0.09 * sin(uTime * 5.0 + spot.z * 9.0));
          vec2 away = at - uFocus.xz; bend += normalize(away + 0.001) * 0.9 * smoothstep(1.5, 0.2, d) * step(uFocus.y, 0.9);
          vec2 g = at - uGust.xy; bend += normalize(g + 0.001) * uGust.w * smoothstep(3.2, 0.0, abs(length(g) - uGust.z));
          p.xz += bend * up * up * size; p.y -= dot(bend, bend) * 0.28 * up * up * size;
          vec3 w = vec3(at.x, groundAt(at), at.y) + p; vec4 mv = viewMatrix * vec4(w, 1.0); vd = -mv.z;
          vec3 low = vec3(0.17, 0.15, 0.045), tip = mix(vec3(0.62, 0.42, 0.13), vec3(0.42, 0.38, 0.11), n(at * 0.06)); vc = mix(low, tip, up) * (0.86 + 0.28 * spot.w);
          vc = mix(vc, vec3(0.80, 0.66, 0.45) * (0.72 + 0.5 * wave), kind); vc += vec3(0.16, 0.11, 0.05) * smoothstep(0.55, 0.85, wave) * up;
          vc = mix(vc, vec3(0.85, 0.09, 0.03) * (0.35 + 0.9 * up), red * 0.85);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uHaze; varying vec3 vc; varying float vd; void main() { gl_FragColor = vec4(mix(vc, uHaze, smoothstep(34.0, 260.0, vd)), 1.0);
        #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; scene.add(m);
  }

  // ---- 소나무 ----
  {
    const bark = toon('#5c4334'), leaf = [toon('#33543a'), toon('#41643f')], N = Q.trees;
    const pad = new THREE.IcosahedronGeometry(1, 1).scale(1, 0.34, 1), trunk = new THREE.CylinderGeometry(0.16, 0.34, 1, 6).translate(0, 0.5, 0);
    const T = new THREE.InstancedMesh(trunk, bark, N * 3), L = leaf.map((m) => new THREE.InstancedMesh(pad, m, N * 3)), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
    let ti = 0; const li = [0, 0];
    for (let i = 0; i < N; i++) {
      const a = r() * 6.283, R = 74 + r() * 46, p = new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R); if (Math.abs(p.x) < 13 && p.z > 0) p.x += 24 * Math.sign(p.x || 1); p.y = groundAt(p.x, p.z) - 0.4;
      const s = 1.5 + r() * 1.3, q = p.clone();
      for (let k = 0; k < 3; k++) {
        const d = new THREE.Vector3((r() - 0.5) * 1.1, 1, (r() - 0.5) * 1.1).normalize(), len = s * (2.5 - k * 0.45);
        o.position.copy(q); o.quaternion.setFromUnitVectors(up, d); o.scale.set(s * (1 - k * 0.24), len, s * (1 - k * 0.24)); o.updateMatrix(); T.setMatrixAt(ti++, o.matrix); q.addScaledVector(d, len);
        const b = k % 2; o.position.copy(q).add(new THREE.Vector3((r() - 0.5) * s * (2 - k), s * 0.2, (r() - 0.5) * s * (2 - k))); o.quaternion.identity(); o.scale.setScalar(s * (2 - k * 0.32) * (0.8 + r() * 0.4)); o.updateMatrix(); L[b].setMatrixAt(li[b]++, o.matrix);
      }
    }
    T.count = ti; L.forEach((m, i) => { m.count = li[i]; }); for (const m of [T, ...L]) { m.frustumCulled = false; scene.add(m); }
  }

  // ---- 무너진 산문(일주문): 싸움터로 들어온 길목 ----
  {
    const gate = new THREE.Group(), red = toon('#9c3b2c'), teal = toon('#2f7a6b'), tile = toon('#3c4247'), wood = toon('#6d4a34'), cream = toon('#dcc9a0'), rock = toon('#ffffff', { vertexColors: true });
    gate.position.set(0, 0, 61);
    for (const x of [-5, 5]) { stone(new THREE.CylinderGeometry(1, 1.2, 0.9, 10, 1), gate, { at: [x, 0.45, 0], amp: 0.08, line: 0.04, mat: rock }); shape(new THREE.CylinderGeometry(0.5, 0.58, 7, 12), red, gate, { at: [x, 4.3, 0], line: 0.04 }); }
    const beam = new THREE.Group(); beam.position.set(0, 7.6, 0); beam.rotation.z = -0.05; gate.add(beam);
    shape(new THREE.BoxGeometry(12.6, 0.7, 0.7), teal, beam, { line: 0.04 }); shape(new THREE.BoxGeometry(13.4, 0.32, 1.1), red, beam, { at: [0, 0.55, 0], line: 0.03 });
    for (let i = -5; i <= 5; i++) { shape(new THREE.BoxGeometry(0.5, 0.7, 1.7), i % 2 ? teal : cream, beam, { at: [i * 1.15, 1.05, 0], line: 0.025 }); }
    shape(new THREE.BoxGeometry(3.4, 1.4, 0.2), wood, beam, { at: [0, -0.1, -0.6], line: 0.04 });
    // 처마가 들린 기와지붕. 오른쪽 끝은 무너져 있다
    const W = 9, roof = new THREE.BufferGeometry(), rp = [], ri = [], nx = 24, nz = 10;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = (i / nx) * 2 - 1, v = (j / nz) * 2 - 1, broken = u > 0.62 ? (u - 0.62) * 4 : 0; rp.push(u * W * (1 - 0.06 * (1 - Math.abs(v))), 3.4 - 2.3 * Math.abs(v) ** 0.72 + 0.95 * Math.abs(u) ** 3 + 0.14 * (i % 2) - broken * (0.6 + noise(i, j)), v * 3.6); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (i > nx - 4 && noise(i * 3, j * 3) > 0.45) continue; const k = i * (nz + 1) + j; ri.push(k, k + 1, k + nz + 1, k + 1, k + nz + 2, k + nz + 1); }
    roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); roof.setIndex(ri); const flat = roof.toNonIndexed(); flat.computeVertexNormals(); tile.side = THREE.DoubleSide;
    shape(flat, tile, beam, { at: [0, 1.2, 0] }); shape(new THREE.BoxGeometry(12.4, 0.5, 0.5), tile, beam, { at: [-1.6, 4.75, 0], line: 0.04 });
    for (let i = 0; i < 9; i++) stone(new THREE.BoxGeometry(0.9, 0.4, 0.7, 2, 1, 2), gate, { at: [7 + r() * 5, 0.2, -2 + r() * 5], rot: [r(), r() * 3, r()], amp: 0.1, line: 0.03, mat: rock, tint: '#565c60' });
    // 길가의 작은 장승과 돌등
    const face = (x, z, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(0.06, Math.PI + (r() - 0.5), 0.08 * Math.sign(x)); scene.add(g); const m = toon(col); shape(new THREE.CylinderGeometry(0.3, 0.36, 3.2, 9), m, g, { at: [0, 1.6, 0], line: 0.03 }); shape(new THREE.CylinderGeometry(0.2, 0.52, 0.6, 9), tile, g, { at: [0, 3.35, 0], line: 0.03 }); for (const s of [-1, 1]) { shape(new THREE.SphereGeometry(0.12, 8, 6), cream, g, { at: [s * 0.14, 2.75, -0.28], line: 0.02 }); shape(new THREE.SphereGeometry(0.05, 6, 5), tile, g, { at: [s * 0.14, 2.75, -0.39] }); } shape(new THREE.ConeGeometry(0.1, 0.42, 5), m, g, { at: [0, 2.5, -0.34], line: 0.02 }); shape(new THREE.BoxGeometry(0.36, 0.1, 0.1), cream, g, { at: [0, 2.18, -0.32], line: 0.02 }); };
    face(-7.5, 52, '#8a5b3c'); face(7.2, 47, '#a05a3a'); face(-6.8, 38, '#7b5a45');
    for (const [x, z] of [[8.5, 34], [-9, 28]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = x > 0 ? 0.1 : -0.04; scene.add(g); stone(new THREE.BoxGeometry(1.2, 0.5, 1.2, 2, 1, 2), g, { at: [0, 0.25, 0], amp: 0.06, line: 0.03, mat: rock }); stone(new THREE.CylinderGeometry(0.25, 0.32, 1.4, 8, 2), g, { at: [0, 1.2, 0], amp: 0.05, line: 0.03, mat: rock }); stone(new THREE.BoxGeometry(0.9, 0.8, 0.9, 2, 2, 2), g, { at: [0, 2.2, 0], amp: 0.06, line: 0.03, mat: rock }); stone(new THREE.CylinderGeometry(0.15, 1, 0.6, 8, 1), g, { at: [0, 2.9, 0], amp: 0.06, line: 0.03, mat: rock }); }
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, R = 26 + r() * 44, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x) < 6 && z > 0) continue; const s = 0.4 + r() * 1.5; stone(new THREE.IcosahedronGeometry(s, 1), scene, { at: [x, groundAt(x, z) + s * 0.15, z], amp: s * 0.25, freq: 1 / s, line: 0.035, mat: rock, seed: i * 7 }); }
    scene.add(gate);
  }

  // ---- 낮게 흐르는 안개 ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 128, 128);
  const soft = new THREE.CanvasTexture(cv), mists = [];
  for (let i = 0; i < Q.mist; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#f4e4c6', transparent: true, opacity: 0.3, depthWrite: false })); const a = (i / Q.mist) * 6.28; s.userData = { a, R: 58 + r() * 34 }; s.scale.set(46 + r() * 26, 9 + r() * 7, 1); mists.push(s); scene.add(s); }

  return {
    marks, soft, uRage,
    /** 땅을 훑고 지나가는 바람 고리. */
    gust: { at: 99, x: 0, z: 0, power: 0 },
    update(t, dt, focus, cam) {
      uTime.value = t; uFocus.value.copy(focus); uCam.value.copy(cam); sky.position.set(cam.x, 0, cam.z);
      const g = this.gust; g.at += dt * 26; g.power = Math.max(0, g.power - dt * 0.9); uGust.value.set(g.x, g.z, g.at, g.power);
      sun.target.position.set(focus.x * 0.6, 0, focus.z * 0.6); sun.position.copy(sun.target.position).add(from);
      for (const m of mists) { const a = m.userData.a + t * 0.006; m.position.set(Math.cos(a) * m.userData.R, 3.5 + Math.sin(t * 0.2 + a * 3), Math.sin(a) * m.userData.R); }
    },
  };
}
