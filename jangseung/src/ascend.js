// 천마강림: 주인공의 각성. 흰 머리, 굽은 뿔, 등 뒤의 붉은 해와 여덟 자루 칼, 온몸의 검붉은 불길. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { damp, toon, shape } from './util.js';
import { fuse, cyl, ball } from './folk.js';

/** 각성이 이어지는 시간, 힘, 받는 피해, 빠르기, 무공이 도는 빠르기. */
export const MAD = { time: 20, might: 1.45, ward: 0.62, swift: 1.28, haste: 1.35, cool: 1.8 };
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), GLOW = '#ff3038';

export function createAscend({ torso, head, body }) {
  let made = null, k = 0; const root = new THREE.Group(); torso.add(root);
  const fire = (body_) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 u; uniform float t, k; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main() { ${body_} }` });
  const make = () => {
    const bone = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), hot = toon('#ffffff', { vertexColors: true, emissive: '#a01018' }), crown = new THREE.Group(), sun = new THREE.Group(); head.add(crown); root.add(sun); sun.position.set(0, 0.62, 0.5);
    // 흰 머리와 뒤로 굽은 뿔 한 쌍, 이마의 붉은 눈
    const w = '#f1edf4', hl = [[new THREE.SphereGeometry(0.172, 16, 12, 0, 6.29, 0, 1.78), w, [0, 0.16, 0.036], [0.34, 0, 0]], [new THREE.SphereGeometry(0.165, 12, 9).scale(1, 1.55, 0.6), w, [0, 0.0, 0.128]], [new THREE.SphereGeometry(0.17, 12, 9).scale(0.95, 0.8, 0.5), w, [0, 0.13, 0.2]], ...[-3, -2, -1, 0, 1, 2, 3].map((i) => [cone(0.062, 0.62 - Math.abs(i) * 0.05 - (i % 2 ? 0.1 : 0), 5).rotateX(Math.PI), i % 2 ? '#d9d2e2' : w, [i * 0.05, -0.12 + Math.abs(i) * 0.02 + (i % 2 ? 0.05 : 0), 0.27 - Math.abs(i) * 0.016], [0.12, 0, i * 0.07]]), [ball(0.02, 0.7, 1.5, 0.5), GLOW, [0, 0.215, -0.146]]];
    for (const s of [-1, 1]) { hl.push([cone(0.036, 0.46, 5).rotateX(Math.PI), w, [s * 0.138, 0.04, -0.062], [0.05, 0, s * -0.1]]); let x = 0.09, y = 0.24, a = 0.75; for (let i = 0; i < 6; i++) { const r = 0.046 * (1 - i / 6.6), l = 0.115; hl.push([cyl(r * 0.8, r, l * 1.25, 7), i % 2 ? '#2b1a20' : '#4a1c24', [s * x, y, 0.0 + i * 0.026], [0.25, 0, -s * a]]); x += Math.sin(a) * l; y += Math.cos(a) * l; a -= 0.3; } hl.push([cone(0.014, 0.12, 6), GLOW, [s * x, y, 0.15], [0.25, 0, -s * a]]); }
    shape(fuse(hl), bone, crown, { line: 0.009 });
    // 등 뒤의 해: 타오르는 고리, 부채처럼 선 여덟 자루 칼
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), fire('vec2 p = u * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x), f = n(vec2(a * 5.0, r * 5.0 - t * 2.4)); float e = smoothstep(0.06, 0.0, abs(r - 0.52)) * 1.4 + smoothstep(0.52 + 0.42 * f, 0.5, r) * smoothstep(0.47, 0.53, r) * 0.75 + smoothstep(0.52, 0.2, r) * 0.1; gl_FragColor = vec4(mix(vec3(1.0, 0.08, 0.1), vec3(1.0, 0.72, 0.35), clamp(e - 0.5, 0.0, 1.0)) * e, 1.0) * k;')); sun.add(ring);
    const blade = fuse([[cyl(0.05, 0.05, 0.62, 4).scale(1, 1, 0.22), '#ffd9d2', [0, 0.36, 0]], [cone(0.05, 0.2, 4).scale(1, 1, 0.22), '#ffd9d2', [0, 0.77, 0]], [cyl(0.02, 0.02, 0.17, 6), '#7a141c', [0, -0.06, 0]], [cyl(0.02, 0.02, 0.2, 6).rotateZ(Math.PI / 2), '#e0b050', [0, 0.04, 0]]]), blades = Array.from({ length: 8 }, (_, i) => { const g = new THREE.Group(), a = (i - 3.5) * 0.4; g.rotation.z = -a; sun.add(g); const m = shape(blade, hot, g, { line: 0.007, cast: false }); m.position.y = 0.78; return { g, m, a }; });
    // 몸을 감싸고 오르는 불길
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.74, 2.5, 20, 1, true), fire('float w = abs(u.x * 2.0 - 1.0) + 0.3 * sin(u.x * 12.566), f = n(vec2(w * 7.0, u.y * 3.0 - t * 3.2)) * 0.6 + n(vec2(w * 15.0 + 9.0, u.y * 6.0 - t * 5.0)) * 0.4, e = smoothstep(u.y * 0.75 + 0.2, u.y * 0.75 + 0.55, f) * smoothstep(0.0, 0.12, u.y); gl_FragColor = vec4(mix(vec3(0.85, 0.02, 0.07), vec3(1.0, 0.5, 0.2), e * (1.0 - u.y)) * e * 0.42, 1.0) * k;')); veil.position.y = 0.3; veil.renderOrder = 3; body.add(veil); for (const m of [ring, veil]) m.frustumCulled = false;
    return { crown, sun, ring, blades, veil };
  };
  return {
    get k() { return k; },
    update(dt, t, on) {
      if (!on && !made) return; made ??= make(); k = damp(k, on ? 1 : 0, on ? 7 : 5, dt); const v = k > 0.02; made.crown.visible = made.sun.visible = made.veil.visible = v; if (!v) return;
      made.crown.scale.setScalar(0.55 + 0.45 * k); made.sun.scale.setScalar(Math.max(0.01, k)); for (const m of [made.ring, made.veil]) { m.material.uniforms.t.value = t; m.material.uniforms.k.value = k; } made.ring.rotation.z = t * 0.5; made.blades.forEach((b, i) => { b.g.rotation.z = -b.a * k; b.m.position.y = 0.76 + 0.07 * Math.sin(t * 2.6 + i * 0.8); });
    },
  };
}
