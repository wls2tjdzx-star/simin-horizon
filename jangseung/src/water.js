// 못: 물낯, 연꽃, 물풀, 물고기, 물속으로 드는 빛, 건지면 숨이 차오르는 구슬.
import * as THREE from '../vendor/three.module.min.js';
import { LANDS } from './lands.js';
import { WIDE_GLSL, wideMap, uOrg, WILDS, FALLS, ORG, heightG } from './wilds.js';
import { ARENA, lerp, seeded, rnd, groundAt, toon, dents, uLand, POND, CLOUD_GLSL } from './util.js';

const join = (...gs) => { const out = new THREE.BufferGeometry(), fs = gs.map((g) => (g.index ? g.toNonIndexed() : g)); for (const n of ['position', 'normal']) { const a = new Float32Array(fs.reduce((s, f) => s + f.attributes[n].array.length, 0)); let at = 0; for (const f of fs) { a.set(f.attributes[n].array, at); at += f.attributes[n].array.length; } out.setAttribute(n, new THREE.BufferAttribute(a, 3)); } return out; };

export function createWater(scene, Q, { uTime, uHaze, uRage, uFog, soft }) {
  const o = new THREE.Object3D(), uDeepC = { value: new THREE.Color() }, uSkyC = { value: new THREE.Color() };
  // 못은 땅 그림에서, 바다와 계곡은 넓은 지도에서 깊이를 읽는다
  const face = (sea) => new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, defines: sea ? { SEA: 1, WASH: 0.36 } : { WASH: 0.62 }, uniforms: { uWide: { value: wideMap }, uOrg, uTime, uHaze, uRage, uFog, uDeepC, uSkyC, uDent: { value: dents }, uSky: uLand.uSky },
    vertexShader: 'varying vec3 w; varying float d; void main() { vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; vec4 m = viewMatrix * q; d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 w; varying float d; uniform float uTime, uRage; uniform vec3 uHaze, uDeepC, uSkyC; uniform vec2 uFog; uniform sampler2D uDent; ${WIDE_GLSL} ${CLOUD_GLSL}
      float wh(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
      // 물결의 높이와 기울기: 방향이 다른 물결 여섯을 겹치고 잔바람으로 흩뜨린다
      vec3 swell(vec2 p, float t, float fine) { vec3 r = vec3(0.0); float a = 0.42, f = 0.16; vec2 d = vec2(0.8, 0.6); p += (vec2(wn(p * 0.11 + t * 0.05), wn(p * 0.11 + 9.0 - t * 0.04)) - 0.5) * 7.0; for (int i = 0; i < 6; i++) { float ph = dot(p, d) * f + t * sqrt(f) * 2.1, s = sin(ph), e = exp(s - 1.0), k = i > 3 ? fine : 1.0; r.x += a * e * k; r.yz += a * f * e * cos(ph) * d * k; a *= 0.62; f *= 1.83; d = mat2(-0.35, 0.937, -0.937, -0.35) * d; } return r; }
      float wv(vec2 p, float t) { return sin(p.x * 0.9 + t * 0.8 + sin(p.y * 0.7 + t * 0.5) * 1.6) * sin(p.y * 1.1 - t * 0.6 + sin(p.x * 0.5) * 2.0); }
      void main() {
        vec2 g = w.xz + uSky.zw; vec3 v = normalize(cameraPosition - w); float s = wv(g, uTime), s2 = wv(g.yx * 2.3 + 7.0, uTime * 1.4), dp, hot = 0.0;
        #ifdef SEA
          if (length(w.xz) < 124.0) discard; vec4 wq = wideQ(w.xz); dp = -0.42 - wq.r; hot = smoothstep(0.3, 0.6, wq.b); float near = smoothstep(190.0, 40.0, d); s = mix(wv(g * 0.16, uTime * 0.7) * 0.86, s, near); s2 *= near;
        #else
          vec4 q = texture2D(uDent, w.xz / 256.0 + 0.5) * 255.0; dp = q.a / 16.0 - (q.r - 128.0) / 64.0 * (1.0 + abs(q.r - 128.0) / 64.0) - 0.42;
        #endif
        if (dp < -0.1) discard;
        vec3 c; float a;
        #ifdef SEA
          vec3 deepC = mix(uDeepC, vec3(0.02, 0.20, 0.34), 0.5);
        #else
          vec3 deepC = uDeepC;
        #endif
        if (cameraPosition.y > w.y) {
          float calm = smoothstep(320.0, 30.0, d), fine = smoothstep(70.0, 12.0, d);
          #ifdef SEA
            vec3 W = swell(g, uTime, fine); float power = 1.0;
          #else
            vec3 W = swell(g * 1.7, uTime * 0.8, fine); float power = 0.55;
          #endif
          vec3 N = normalize(vec3(-W.y * 2.1 * power * (0.35 + 0.65 * calm), 1.0, -W.z * 2.1 * power * (0.35 + 0.65 * calm))); float nv = clamp(dot(N, v), 0.0, 1.0), f = 0.03 + 0.97 * pow(1.0 - nv, 4.2); f = min(f, 0.86);
          // 얕은 데는 맑은 옥빛, 깊은 데는 짙은 남빛. 물마루는 빛이 비쳐 밝다
          vec3 shoal = mix(deepC * 1.9 + vec3(0.05, 0.16, 0.14), vec3(0.30, 0.62, 0.56), 0.35); c = mix(shoal, deepC * 0.95, smoothstep(0.0, 5.5, dp)); c = mix(c, deepC * 0.42, smoothstep(6.0, 42.0, dp)); c += (deepC * 0.6 + vec3(0.02, 0.10, 0.09)) * smoothstep(0.35, 0.95, W.x) * 0.55 * power;
          vec3 R = reflect(-v, N); R.y = abs(R.y); vec3 skyR = mix(uHaze, uSkyC, smoothstep(0.02, 0.5, R.y)); float cl = smoothstep(0.5, 0.75, wn(R.xz / (R.y + 0.25) * 2.2 + uTime * 0.02)); skyR = mix(skyR, vec3(0.95, 0.93, 0.88), cl * 0.4 * smoothstep(0.05, 0.3, R.y)); c = mix(c, skyR, f * WASH * 1.7);
          // 해와 달이 물결마다 부서진다
          vec3 S1 = normalize(vec3(-0.62, 0.50, -0.9)), S2 = normalize(vec3(0.62, 0.50, -0.9)); float g1 = max(dot(R, S1), 0.0), g2 = max(dot(R, S2), 0.0); c += vec3(1.0, 0.55, 0.25) * (pow(g1, 9.0) * 0.16 + smoothstep(0.965, 0.998, g1) * smoothstep(0.45, 0.75, wn(g * 2.6 + uTime * 0.7)) * 0.7) * (1.0 - uRage * 0.5); c += vec3(0.95, 0.95, 0.85) * (pow(g2, 14.0) * 0.12 + smoothstep(0.968, 0.998, g2) * smoothstep(0.45, 0.75, wn(g * 2.6 - uTime * 0.6)) * 0.6);
          // 물거품: 물가로 밀려드는 띠와 높은 물마루에만 인다
          float lace = wn(g * 1.3 + vec2(uTime * 0.25, -uTime * 0.18)) * 0.6 + wn(g * 3.7 - uTime * 0.3) * 0.4, edge = smoothstep(0.85, 0.0, dp + (lace - 0.5) * 0.9 + 0.16 * sin(uTime * 1.1 + g.x * 0.3));
          #ifdef SEA
            float roll = sin(dp * 1.7 + uTime * 0.85 + wn(g * 0.13) * 4.0); edge = max(edge, smoothstep(0.72, 0.98, roll) * smoothstep(4.2, 0.6, dp) * smoothstep(0.42, 0.6, lace)); edge = max(edge, smoothstep(0.72, 0.98, W.x) * smoothstep(0.5, 0.68, lace) * 0.75 * calm);
          #endif
          c = mix(c, vec3(0.96, 0.98, 0.95), edge * 0.85); a = mix(0.36, 0.95, max(smoothstep(0.0, 3.6, dp), f)); a = max(a, edge * 0.85); c *= 1.0 - 0.22 * cloudAt(w.xz) * (1.0 - uSky.y); a = mix(0.42, 0.93, max(smoothstep(0.0, 4.0, dp), f)); a = max(a, edge * 0.8);
        } else { float up = clamp(-v.y, 0.0, 1.0), win = smoothstep(0.55, 0.74, up + 0.06 * s); c = mix(deepC * 1.1, vec3(0.80, 0.96, 0.92), win * 0.85); c += vec3(0.5, 0.7, 0.62) * smoothstep(0.72, 0.9, s2) * (0.25 + win); a = 0.94; }
        #ifdef SEA
          // 용암: 식은 껍질이 떠다니고 그 틈이 달아오른다
          if (hot > 0.0) { vec2 q = g * 0.11 + vec2(uTime * 0.05, uTime * 0.03); q += 0.6 * vec2(sin(q.y * 2.1 + uTime * 0.2), sin(q.x * 1.8)); float cr = abs(sin(q.x * 2.0 + 1.6 * sin(q.y * 1.3)) + sin(q.y * 2.4 + 1.4 * sin(q.x * 1.7))), pulse = 0.85 + 0.15 * sin(uTime * 1.6 + g.x * 0.2); vec3 L = mix(vec3(1.9, 0.95, 0.22), vec3(1.25, 0.26, 0.03), smoothstep(0.05, 0.5, cr)); L = mix(L, vec3(0.2, 0.03, 0.02), smoothstep(0.75, 0.95, cr)); L = mix(L, vec3(2.0, 1.2, 0.4), smoothstep(0.35, 0.05, dp)); c = mix(c, L * pulse, hot); a = mix(a, 1.0, hot); }
        #endif
        gl_FragColor = vec4(mix(c, uHaze, smoothstep(uFog.x, uFog.y, d)), a);
        #include <colorspace_fragment>
      }` }), top = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), face(false)), sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), face(true)); sea.position.y = POND.water; top.renderOrder = sea.renderOrder = 1; scene.add(top, sea);

  // 폭포: 계곡 끝 벽을 타고 내리는 물
  const FW = 8, FH = 26, falls = [...Object.entries(WILDS).map(([id, W]) => [id, W.head[0] + ORG[id][0], W.head[1] + ORG[id][1], W.head[2], W.head[3]]), ...FALLS].map(([id, hx, hz, ux, uz]) => {
    const fire = id === 'bul', g = new THREE.PlaneGeometry(1, 1, FW, FH), p = g.attributes.position; let lo = 6, hi = 34; while (lo < 30 && heightG(hx + ux * lo, hz + uz * lo) < 1.5) lo += 0.5; hi = lo; let best = 0; for (let s = lo; s < lo + 26; s += 0.5) { const y = heightG(hx + ux * s, hz + uz * s); if (y > best + 0.35) { best = y; hi = s; } } hi += 5; lo -= 3; const Y = POND.water;
    for (let j = 0; j <= FH; j++) for (let i = 0; i <= FW; i++) { const v = j / FH, s = lerp(hi, lo, v), w = (i / FW - 0.5) * lerp(9, 14, v), x = ux * s - uz * w, z = uz * s + ux * w, mid = heightG(hx + ux * s, hz + uz * s); p.setXYZ(j * (FW + 1) + i, x, Math.max(heightG(hx + x, hz + z), mid - 1, Y) + 0.55 - 0.5 * Math.abs(i / FW - 0.5), z); } g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uTime, uHaze, uFog, uDeepC: { value: new THREE.Color(LANDS[id].look.deep) }, fire: { value: fire ? 1 : 0 } }, vertexShader: 'varying vec2 q; varying float d; void main() { q = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: `varying vec2 q; varying float d; uniform float uTime, fire; uniform vec3 uHaze, uDeepC; uniform vec2 uFog; void main() { float sp = mix(1.9, 0.35, fire), x = q.x * 26.0, y = q.y * 7.0 + uTime * sp, s = sin(x + sin(y * 1.3 + x * 0.3) * 0.8) * 0.5 + sin(x * 2.3 + 1.7 + sin(y * 2.1) * 0.7) * 0.3 + sin(y * 5.0 + sin(x * 0.7) * 4.0) * 0.35; vec3 c = mix(uDeepC * 1.5 + vec3(0.16, 0.26, 0.27), vec3(0.96, 0.99, 0.98), smoothstep(-0.25, -0.1, s) * 0.6 + smoothstep(0.35, 0.45, s) * 0.4); float e = smoothstep(0.0, 0.1 + 0.05 * sin(y * 3.0), min(q.x, 1.0 - q.x)); c = mix(c, vec3(1.0), smoothstep(0.16, 0.0, q.y)); c = mix(c, mix(vec3(0.5, 0.06, 0.02), vec3(2.0, 0.9, 0.2), smoothstep(-0.5, 0.45, s)), fire); gl_FragColor = vec4(mix(c, uHaze, smoothstep(uFog.x, uFog.y, d)), e * 0.96);
    #include <colorspace_fragment>
    }` })); scene.add(m); return { m, X: hx, Z: hz, fx: ux * lo, fz: uz * lo, fire };
  }), sprays = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })); scene.add(s); return s; }), foot = new THREE.Vector3(); let mist = null;
  const LP = Q.rich ? 90 : 48, pads = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14, 0.25, 5.8).rotateX(-Math.PI / 2), toon('#4d7a45', { side: THREE.DoubleSide }), LP), petals = join(...Array.from({ length: 7 }, (_, i) => new THREE.SphereGeometry(0.3, 6, 5).scale(0.5, 1.25, 0.28).translate(0, 0.32, 0.17).rotateX(0.35).rotateY((i / 7) * 6.283))), buds = new THREE.InstancedMesh(petals, toon('#e88aa0'), LP); scene.add(pads, buds);
  const WN = Q.rich ? 420 : 190, wg = new THREE.InstancedBufferGeometry(); { const p = [], u = []; for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, w = (t) => 0.16 * Math.sin(Math.PI * (0.12 + t * 0.88)); for (const [t, s] of [[a, -1], [a, 1], [b, -1], [b, -1], [a, 1], [b, 1]]) { p.push(w(t) * s, t, 0); u.push(t); } } wg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wg.setAttribute('up', new THREE.Float32BufferAttribute(u, 1)); }
  const spots = new THREE.InstancedBufferAttribute(new Float32Array(WN * 4), 4); wg.setAttribute('spot', spots);
  const weeds = new THREE.Mesh(wg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime, uHaze, uFog }, vertexShader: 'attribute vec4 spot; attribute float up; uniform float uTime; varying float u, d, k; void main() { u = up; k = fract(spot.x * 7.3); float a = spot.x * 5.0, h = spot.w; vec2 dir = vec2(cos(a), sin(a)); vec3 p = vec3(position.x * dir.x, position.y * h, position.x * dir.y); float s = sin(uTime * 1.1 + spot.x * 0.4 + up * 3.4 + spot.z * 0.3); p.xz += (vec2(0.5, 0.3) + dir.yx * 0.4) * s * up * up * h * 0.16; vec4 m = viewMatrix * vec4(p + spot.xyz, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: `uniform vec3 uHaze; uniform vec2 uFog; varying float u, d, k; void main() { vec3 c = mix(vec3(0.015, 0.07, 0.06), mix(vec3(0.10, 0.34, 0.17), vec3(0.30, 0.20, 0.10), step(0.72, k)), u); gl_FragColor = vec4(mix(c, uHaze, smoothstep(uFog.x, uFog.y, d)), 1.0);
    #include <colorspace_fragment>
    }` })); weeds.frustumCulled = false; scene.add(weeds);
  const FN = Q.rich ? 72 : 36, fishG = join(new THREE.SphereGeometry(0.5, 8, 6).scale(0.34, 0.62, 1.3), new THREE.ConeGeometry(0.42, 0.7, 4).scale(0.16, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.92)), fish = new THREE.InstancedMesh(fishG, toon('#ffffff'), FN), F = Array.from({ length: FN }, (_, i) => { fish.setColorAt(i, new THREE.Color(['#e8622e', '#f2efe4', '#d9a63a'][Math.floor(i / 12) % 3])); return { a: rnd(6.3), x: 0, y: 0, z: 0, ox: rnd(3.5, -3.5), oy: rnd(1.4, -1.4), oz: rnd(3.5, -3.5), s: rnd(0.75, 0.4), px: 0, pz: 0 }; }); fish.frustumCulled = false; scene.add(fish);
  const shaftG = new THREE.CylinderGeometry(0.7, 2.6, 1, 10, 1, true).translate(0, -0.5, 0), uA = { value: 0 }, shafts = Array.from({ length: Q.rich ? 14 : 8 }, () => { const m = new THREE.Mesh(shaftG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uA, uTime, k: { value: rnd(6) } }, vertexShader: 'varying float u; varying vec3 n, e; void main() { u = -position.y; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float u; varying vec3 n, e; uniform float uA, uTime, k; void main() { float f = pow(abs(dot(n, e)), 1.6); gl_FragColor = vec4(vec3(0.55, 0.85, 0.78) * f * (1.0 - u) * uA * (0.12 + 0.07 * sin(uTime * 0.7 + k)), 1.0); }' })); m.renderOrder = 5; m.visible = false; m.userData.o = [rnd(26, -26), rnd(26, -26)]; m.rotation.z = 0.22; scene.add(m); return m; });
  const home = { x: 1e9, z: 0, d: 0 }, orbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.9, 1.7) }), pearls = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), orbM), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#8ff0dc', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.scale.setScalar(3.4); m.add(s); scene.add(m); return { m, off: 0 }; });
  return {
    pearls,
    /** 물빛. */
    tone(deep, sky) { uDeepC.value.copy(deep); uSkyC.value.copy(sky); },
    place(land) {
      for (const f of falls) f.m.position.set(f.X - uOrg.value.x, 0, f.Z - uOrg.value.y);
      const r = seeded(31), P = POND, big = P.r > 40; top.position.set(P.x, P.water, P.z); top.scale.setScalar(P.r * 1.08);
      const dry = (x, z) => groundAt(x, z) > P.water - 0.9; let n = 0, b = 0; for (let i = 0; i < LP; i++) { const c = Math.floor(i / 8) * 2.4, a = c + (r() - 0.5) * (big ? 0.34 : 1.4), R = P.r * (big ? 0.76 + 0.16 * r() : 0.35 + 0.5 * r()), x = P.x + Math.cos(a) * R, z = P.z + Math.sin(a) * R, s = 0.7 + r() * 1.1; if (dry(x, z)) continue; o.position.set(x, P.water + 0.05 + r() * 0.03, z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(s); o.updateMatrix(); pads.setMatrixAt(n++, o.matrix); if (r() < 0.45) { o.position.y += 0.05; o.scale.setScalar(0.9 + r() * 0.7); o.updateMatrix(); buds.setMatrixAt(b++, o.matrix); } } pads.count = n; buds.count = b; for (const m of [pads, buds]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
      for (let i = 0; i < WN; i++) { const g = Math.floor(i / 7), q = seeded(g + 5), a = q() * 6.283 + (r() - 0.5) * 0.08, R = P.r * Math.sqrt(0.03 + q() * 0.8) + (r() - 0.5) * 2.4, x = P.x + Math.cos(a) * R, z = P.z + Math.sin(a) * R, y = groundAt(x, z), d = P.water - y; spots.setXYZW(i, x, y - 0.1, z, d < 1.4 ? 0 : Math.min(d * 0.8, 1.6 + r() * 4.2)); } spots.needsUpdate = true;
      pearls.forEach((p, i) => { let x, z, k = 0; do { const a = (i / 8) * 6.283 + r(), R = P.r * (0.15 + 0.5 * r()); x = P.x + Math.cos(a) * R; z = P.z + Math.sin(a) * R; } while (groundAt(x, z) > P.water - 3 && k++ < 20); p.x = x; p.z = z; p.y = groundAt(x, z) + 1.6; p.off = 0; });
      F.forEach((f, i) => { f.R = P.r * (0.25 + 0.45 * ((Math.floor(i / 12) * 0.37) % 1)); f.dir = Math.floor(i / 12) % 2 ? 1 : -1; f.dep = 0.25 + 0.4 * ((Math.floor(i / 12) * 0.53) % 1); });
    },
    update(t, dt, focus, deep, pick) {
      sea.position.x = focus.x; sea.position.z = focus.z; { let low = 320; mist = null; for (const f of falls) { const d = Math.hypot(f.m.position.x - focus.x, f.m.position.z - focus.z); f.m.visible = d < 540; if (d < low) { low = d; mist = f; } } if (mist) foot.set(mist.m.position.x + mist.fx, POND.water + 1.5, mist.m.position.z + mist.fz); }
      sprays.forEach((s, i) => { const k = (t * 0.22 + i / 5) % 1; s.position.set(foot.x + Math.sin(i * 2.4) * 4, foot.y + k * 7, foot.z + Math.cos(i * 2.4) * 4); s.scale.setScalar(6 + 9 * k); s.material.opacity = 0.55 * Math.sin(Math.PI * k); s.visible = deep < 0.02 && Boolean(mist); s.material.color.set(mist?.fire ? '#ff8a4a' : '#ffffff'); }); uA.value = deep; const P = POND; for (const m of shafts) { m.visible = deep > 0.02; if (m.visible) { const x = focus.x + ((((m.userData.o[0] - focus.x) % 52) + 78) % 52) - 26, z = focus.z + ((((m.userData.o[1] - focus.z) % 52) + 78) % 52) - 26; m.position.set(x, P.water, z); m.scale.set(1, Math.max(0.1, P.water - groundAt(x, z)), 1); } }
      // 바다와 계곡에서는 물고기 떼가 가까운 물로 옮겨 온다
      const wild = Math.hypot(focus.x, focus.z) > ARENA + 8, H = wild ? home : P; if (wild) { const x = Math.round((focus.x + uOrg.value.x) / 50) * 50 - uOrg.value.x, z = Math.round((focus.z + uOrg.value.y) / 50) * 50 - uOrg.value.y; if (x !== home.x || z !== home.z) { home.x = x; home.z = z; home.d = P.water - groundAt(x, z); } }
      const near = Math.hypot(focus.x - P.x, focus.z - P.z) < P.r + 40; weeds.visible = near; fish.visible = near || (wild && home.d > 2.5); if (fish.visible) { F.forEach((f, i) => { const g = Math.floor(i / 12), a = t * 0.09 * f.dir + g * 2.1, cx = H.x + Math.cos(a) * (wild ? 14 : f.R), cz = H.z + Math.sin(a) * (wild ? 14 : f.R); let x = cx + f.ox + Math.sin(t * 0.7 + f.a) * 1.2, z = cz + f.oz + Math.cos(t * 0.6 + f.a) * 1.2; const y0 = P.water - Math.min(H.d, 12) * f.dep + f.oy, ex = x - focus.x, ez = z - focus.z, e = Math.hypot(ex, ez, y0 - focus.y) || 1, k = e < 5 ? (5 - e) * 0.9 : 0; f.px += ((ex / e) * k - f.px) * Math.min(1, dt * 5); f.pz += ((ez / e) * k - f.pz) * Math.min(1, dt * 5); x += f.px; z += f.pz; const dx = x - f.x, dz = z - f.z, y = Math.max(y0, groundAt(x, z) + 0.7); o.position.set(x, y, z); o.rotation.set(0, Math.atan2(-dx, -dz) + Math.sin(t * 9 + f.a) * 0.22, 0); o.scale.setScalar(y > P.water - 0.6 ? 0 : f.s); o.updateMatrix(); fish.setMatrixAt(i, o.matrix); f.x = x; f.z = z; }); fish.instanceMatrix.needsUpdate = true; }
      pearls.forEach((p, i) => { p.off -= dt; p.m.visible = p.off <= 0 && near; p.m.position.set(p.x, p.y + Math.sin(t * 1.4 + i) * 0.3, p.z); if (p.m.visible && pick && p.m.position.distanceTo(pick) < 2.3) { p.off = 40; this.got?.(p.m.position); } });
    },
  };
}
