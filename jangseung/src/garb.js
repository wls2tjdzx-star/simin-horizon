// 천마의 차림과 하늘을 나는 세 가지: 검은 큰 검, 창은 큰 창, 활과 총과 포는 날개. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, lerp, rnd, toon, shape, Ribbon } from './util.js';
import { fuse, cyl, ball, box } from './folk.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), plain = new Map();
const dyed = (glow = '#000000') => { if (!plain.has(glow)) plain.set(glow, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide, emissive: glow })); return plain.get(glow); };
const radial = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();
const lightOf = (color, size, into, at) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.position.set(...at); into.add(s); return s; };

/** 검은 장포 위에 얹는 것: 금관, 긴 머리, 견갑, 높은 깃, 큰 망토. dye: { cloth, trim, metal, hair, glow, mask } */
export function demonGarb(scene, { torso, head, body }, dye) {
  const { cloth = '#28222e', trim = '#a3151f', metal = '#d2a043', hair = '#17141b', glow = '#ff2a2a' } = dye, mat = dyed(), L = 0.013, dark = '#141217';
  // 머리: 앞이마를 드러내고 뒤로 넘긴 긴 머리, 금관
  const hl = [[new THREE.SphereGeometry(0.158, 16, 12, 0, 6.29, 0, 1.75), hair, [0, 0.158, 0.03], [0.32, 0, 0]], [ball(0.075, 1, 0.9, 1), hair, [0, 0.33, 0.05]], [new THREE.SphereGeometry(0.15, 12, 9).scale(1, 1.5, 0.55), hair, [0, 0.02, 0.12]]];
  for (const s of [-1, 1]) { hl.push([cone(0.032, 0.42, 5).rotateX(Math.PI), hair, [s * 0.128, 0.05, -0.055], [0.05, 0, s * -0.1]], [cone(0.028, 0.2, 5).rotateX(Math.PI), hair, [s * 0.062, 0.215, -0.13], [-0.5, 0, s * -0.7]], [box(0.058, 0.015, 0.012), hair, [s * 0.054, 0.172, -0.129], [0, 0, -s * 0.34]], [ball(0.018, 1.3, 0.7, 0.5), '#f4efe6', [s * 0.05, 0.13, -0.124]], [ball(0.011, 1, 1, 0.6), glow, [s * 0.05, 0.13, -0.133]], [cyl(0.008, 0.008, 0.12, 5), metal, [s * 0.14, 0.1, 0.0]], [ball(0.018), trim, [s * 0.14, 0.03, 0]]); }
  hl.push([cyl(0.085, 0.07, 0.07, 10), metal, [0, 0.305, 0.045]], [cyl(0.012, 0.012, 0.36, 6), metal, [0, 0.33, 0.05], [0, 0, Math.PI / 2]]); for (let i = -2; i <= 2; i++) hl.push([cone(0.02, 0.15 - Math.abs(i) * 0.03, 4), metal, [i * 0.036, 0.385 - Math.abs(i) * 0.012, -0.01 + Math.abs(i) * 0.014], [-0.15, 0, -i * 0.24]]); hl.push([new THREE.OctahedronGeometry(0.024), trim, [0, 0.33, -0.035]], [cone(0.012, 0.055, 4), trim, [0, 0.215, -0.139], [-0.15, 0, 0]]);
  if (dye.mask) hl.push([new THREE.SphereGeometry(0.139, 14, 8, 0, 6.29, 1.72, 0.95).scale(0.95, 1.1, 1.02), dye.mask, [0, 0.13, -0.004]], ...[-1, 1].map((s) => [cone(0.012, 0.05, 4).rotateX(Math.PI), '#fff', [s * 0.03, 0.055, -0.125]]));
  shape(fuse(hl), mat, head, { line: 0.009 });
  const eyes = [-1, 1].map((s) => lightOf(glow, 0.1, head, [s * 0.05, 0.13, -0.15]));
  // 가슴과 어깨: 겹깃, 흉갑 장식, 세 겹 견갑, 높이 선 깃
  const tl = [[box(0.1, 0.4, 0.022), trim, [0, 0.36, -0.15], [0.12, 0, 0]], [cyl(0.07, 0.07, 0.022, 14).rotateX(Math.PI / 2), metal, [0, 0.33, -0.178], [0.1, 0, 0]], [new THREE.OctahedronGeometry(0.036).scale(1, 1, 0.5), trim, [0, 0.33, -0.194]], [cyl(0.215, 0.215, 0.045, 14).scale(1.12, 1, 0.86), metal, [0, 0.11, 0]], [cyl(0.215, 0.215, 0.03, 14).scale(1.12, 1, 0.86), metal, [0, 0.025, 0]], [box(0.13, 0.13, 0.05), metal, [0, 0.065, -0.185]], [box(0.05, 0.05, 0.03), trim, [0, 0.07, -0.215], [0, 0, 0.78]], [box(0.13, 0.62, 0.02), trim, [0, -0.27, -0.235], [-0.12, 0, 0]], [box(0.15, 0.025, 0.026), metal, [0, -0.56, -0.275], [-0.12, 0, 0]]];
  for (const s of [-1, 1]) {
    tl.push([box(0.03, 0.42, 0.024), metal, [s * 0.062, 0.36, -0.155], [0.12, 0, s * 0.06]]);
    for (let k = 0; k < 3; k++) tl.push([new THREE.SphereGeometry(0.15 - k * 0.012, 12, 6, 0, 6.29, 0, 1.25).scale(1.15, 0.72, 1.1), k % 2 ? trim : dark, [s * (0.265 + k * 0.045), 0.54 - k * 0.055, 0], [0, 0, -s * (0.35 + k * 0.22)]], [new THREE.TorusGeometry(0.143 - k * 0.012, 0.012, 5, 16).rotateX(Math.PI / 2).scale(1.15, 1, 1.1), metal, [s * (0.283 + k * 0.048), 0.578 - k * 0.055 - 0.045, 0], [0, 0, -s * (0.35 + k * 0.22)]]);
    tl.push([cone(0.045, 0.26, 6), metal, [s * 0.36, 0.68, 0.02], [0.1, 0, -s * 0.62]], [cone(0.03, 0.17, 6), metal, [s * 0.4, 0.58, 0.07], [0.35, 0, -s * 1.05]]);
  }
  tl.push([new THREE.CylinderGeometry(0.25, 0.155, 0.3, 14, 1, true, -1.35, 2.7), dark, [0, 0.72, 0.01], [0.12, 0, 0]], [new THREE.CylinderGeometry(0.243, 0.15, 0.29, 14, 1, true, -1.35, 2.7), trim, [0, 0.722, 0.0], [0.12, 0, 0]]); shape(fuse(tl), mat, torso, { line: L });
  // 등 뒤로 흐르는 머리채
  const locks = [-0.085, -0.03, 0.03, 0.085].map((x, i) => ({ x, r: new Ribbon(scene, { n: 9, len: i % 3 ? 0.105 : 0.088, width: 0.042, color: hair }) }));
  // 망토: 겉은 검고 안은 붉다
  const W = 10, N = 9, g = new THREE.PlaneGeometry(1, 1, W, N), p = g.attributes.position, col = [], black = new THREE.Color(cloth).multiplyScalar(0.72), band = new THREE.Color(trim), gold = new THREE.Color(metal); for (let j = 0; j <= N; j++) for (let i = 0; i <= W; i++) { const c = j >= N ? gold : j >= N - 1 || i === 0 || i === W ? band : black; col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const outer = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true, side: THREE.FrontSide })), inner = new THREE.Mesh(g, toon(trim, { side: THREE.BackSide })); outer.castShadow = true; for (const m of [outer, inner]) { m.frustumCulled = false; body.add(m); } let sway = 0, lift = 0, tw = 0; const side = V(1), at = V(), wind = V(0.5, 0, 0.3);
  return {
    /** 각성하면 머리채가 희어지고 망토 안이 타오른다. */
    awaken(v) { for (const l of locks) { l.was ??= l.r.mesh.material; l.r.mesh.material = v ? (l.pale ??= toon('#f1edf4', { side: THREE.DoubleSide })) : l.was; } inner.material.emissive.set(v ? '#8a0c12' : '#000000'); },
    show(v) { for (const l of locks) { l.r.mesh.visible = v; l.r.fresh = true; } }, veil(v) { outer.visible = inner.visible = v; },
    /** back: 앞으로 가는 빠르기, across: 옆으로 가는 빠르기. */
    update(dt, t, back, across, fall, yaw) {
      sway = damp(sway, clamp(back * 0.075 + Math.max(0, -fall) * 0.05, -0.12, 1.18), 5, dt); tw = damp(tw, clamp(-across * 0.05, -0.5, 0.5), 5, dt); lift = damp(lift, clamp(-fall * 0.03, -0.1, 0.4), 5, dt); eyes.forEach((e) => { e.material.opacity = 0.55 + 0.25 * Math.sin(t * 3); });
      if (outer.visible) { for (let j = 0; j <= N; j++) for (let i = 0; i <= W; i++) { const k = j / N, u = i / W - 0.5, a = sway * (0.55 + 0.45 * k) + lift * k, l = 1.36 * k, wave = Math.sin(t * (3 + sway * 5) - k * 4.2 + u * 5) * (0.03 + 0.11 * sway) * k, fold = Math.sin(u * 19) * 0.045 * k * (1 - 0.6 * sway), wide = lerp(0.56, 1.3, k ** 0.8) * (1 + 0.12 * sway * k); p.setXYZ(j * (W + 1) + i, u * wide + tw * k * k, 0.6 - l * Math.cos(a) + wave * Math.sin(a), 0.17 + Math.abs(u) * -0.14 * (1 - k) + 0.3 * k ** 0.7 + l * Math.sin(a) + wave * Math.cos(a) + fold + (0.25 - u * u) * 0.24 * k); } p.needsUpdate = true; g.computeVertexNormals(); }
      side.set(Math.cos(yaw), 0, -Math.sin(yaw)); for (const l of locks) { head.localToWorld(at.set(l.x, 0.07, 0.15)); l.r.update(at, side, wind, dt); }
    },
  };
}

/** 하늘을 나는 세 가지. 처음 탈 때 만든다. */
export const RIDE = { sword: 'sword', spear: 'spear', bow: 'wings', pistol: 'wings', rifle: 'wings', rocket: 'wings' }, RIDES = { sword: ['어검', '검에서 떨어졌다'], spear: ['비창', '창에서 떨어졌다'], wings: ['날개', '날개가 꺾였다'] };
export function createRides(root, torso, dye) {
  const { trim = '#a3151f', metal = '#d2a043', glow = '#ff2a2a' } = dye, made = {}, board = new THREE.Group(); root.add(board); const feather = dye.feather ?? '#1d1a24';
  const make = {
    sword() { const g = new THREE.Group(); board.add(g); shape(fuse([[cyl(0.27, 0.27, 2.1, 4).rotateX(Math.PI / 2).scale(1, 0.16, 1), '#3a3a46', [0, 0, -0.25]], [cone(0.27, 0.85, 4).rotateX(-Math.PI / 2).scale(1, 0.16, 1), '#3a3a46', [0, 0, -1.72]], [box(0.09, 0.02, 2.4), trim, [0, 0.045, -0.4]], [box(0.62, 0.13, 0.16), metal, [0, 0, 0.88]], ...[-1, 1].map((s) => [cone(0.09, 0.42, 5).rotateZ(s * -1.9), metal, [s * 0.44, 0.02, 0.82]]), [cyl(0.06, 0.07, 0.62, 8).rotateX(Math.PI / 2), trim, [0, 0, 1.24]], [ball(0.1), metal, [0, 0, 1.6]]]), dyed('#2a0a0c'), g, { line: 0.018 }); const halo = [-1.5, -0.5, 0.5].map((z) => lightOf(glow, 1.1, g, [0, -0.05, z])); return { g, tick(t) { halo.forEach((s, i) => { s.material.opacity = 0.4 + 0.18 * Math.sin(t * 6 + i); }); } }; },
    spear() { const g = new THREE.Group(); board.add(g); shape(fuse([[cyl(0.085, 0.085, 3.1, 9).rotateX(Math.PI / 2), '#3a2a2e', [0, 0, 0.1]], ...[-0.9, 0, 0.9].map((z) => [cyl(0.1, 0.1, 0.12, 9).rotateX(Math.PI / 2), metal, [0, 0, z]]), [cone(0.24, 1.25, 4).rotateX(-Math.PI / 2).scale(1, 0.3, 1), '#d8dfe6', [0, 0, -2.05]], ...[-1, 1].map((s) => [cone(0.1, 0.62, 4).rotateX(-Math.PI / 2).scale(1, 0.4, 1), '#d8dfe6', [s * 0.24, 0, -1.6], [0, s * -0.3, 0]]), [cone(0.2, 0.42, 9).rotateX(Math.PI / 2), trim, [0, 0, -1.28]], [cone(0.1, 0.4, 6).rotateX(Math.PI / 2), metal, [0, 0, 1.82]]]), dyed(), g, { line: 0.016 }); const s = lightOf(glow, 1.5, g, [0, 0, -2]); g.scale.setScalar(1.05); return { g, tick(t) { s.material.opacity = 0.5 + 0.2 * Math.sin(t * 7); g.rotation.z = t * 0; } }; },
    wings() {
      const g = new THREE.Group(); g.position.set(0, 0.44, 0.17); torso.add(g); const leaf = (l, w) => new THREE.SphereGeometry(1, 7, 6).scale(w, l / 2, 0.018).translate(0, -l / 2, 0), pairs = [-1, 1].map((s) => {
        const a = new THREE.Group(), c = new THREE.Group(); a.position.x = s * 0.1; c.position.set(s * 0.95, 0.34, 0.05); g.add(a); a.add(c); const la = [[cyl(0.035, 0.055, 1.02, 7), trim, [s * 0.47, 0.17, 0], [0, 0, -s * 1.23]], [ball(0.07), metal, [s * 0.95, 0.34, 0.02]]], lc = [[cyl(0.018, 0.036, 0.9, 7), trim, [s * 0.4, -0.02, 0], [0, 0, -s * 1.6]], [cone(0.035, 0.2, 5), metal, [s * 0.05, 0.12, 0], [0, 0, -s * 0.4]]];
        for (let i = 0; i < 7; i++) { const k = i / 6; la.push([leaf(0.75 + k * 0.45, 0.085), i % 2 ? '#2a2532' : feather, [s * (0.1 + k * 0.84), 0.06 + k * 0.26, 0.01 + (i % 2) * 0.018], [0, 0, s * (0.02 + k * 0.12)]], [leaf(0.36 + k * 0.16, 0.08), trim, [s * (0.12 + k * 0.82), 0.09 + k * 0.26, -0.025 - (i % 2) * 0.012], [0, 0, s * (0.04 + k * 0.12)]]); }
        for (let i = 0; i < 9; i++) { const k = i / 8; lc.push([leaf(1.2 + Math.sin(k * 2.4) * 0.52, 0.088 - k * 0.018), i % 2 ? '#2a2532' : feather, [s * (0.02 + k * 0.78), 0.0 - k * 0.02, 0.01 + (i % 2) * 0.018], [0, 0, s * (0.16 + k * 1.18)]]); if (i < 7) lc.push([leaf(0.48, 0.075), trim, [s * (0.03 + k * 0.8), 0.02, -0.025 - (i % 2) * 0.012], [0, 0, s * (0.2 + k * 1.1)]]); }
        shape(fuse(la), dyed(), a, { line: 0.01 }); shape(fuse(lc), dyed(), c, { line: 0.01 }); return { s, a, c };
      }), halo = lightOf(glow, 1.2, g, [0, 0, 0.05]); let ph = 0; return { g, tick(t, sp, up, dt, open) { const beat = up > 1 ? 11 : sp < 4 ? 6.5 : 3.4, amp = up > 1 ? 0.75 : sp < 4 ? 0.5 : 0.2; ph += dt * beat; const f = Math.sin(ph), f2 = Math.sin(ph - 0.9); g.scale.setScalar(Math.max(0.001, open) * 1.12); halo.material.opacity = 0.5; for (const q of pairs) { q.a.rotation.set(0, q.s * (0.32 - 0.25 * open), q.s * (0.22 + f * amp - (1 - open) * 1.1)); q.c.rotation.set(0, 0, q.s * (-0.12 + f2 * amp * 0.75 - (1 - open) * 1.5)); } } };
    },
  };
  let open = 0, kind = 'sword', sp0 = 0; const nose = V();
  return {
    board, get kind() { return kind; }, get open() { return open; },
    /** 자취가 남는 곳. */
    tail(out) { return kind === 'wings' ? torso.localToWorld(out.set(rnd(1.4, -1.4), 0.3, 0.4)) : board.localToWorld(out.set(0, 0, 1.4)); }, nose,
    update(dt, t, fly, armId, speed, up) { const want = RIDE[armId] ?? 'sword'; if (want !== kind) { if (made[kind]) made[kind].g.visible = false; kind = want; open = 0; } open = damp(open, fly ? 1 : 0, fly ? 9 : 14, dt); if (fly) made[kind] ??= make[kind](); const q = made[kind]; if (!q) return; q.g.visible = fly || (kind === 'wings' && open > 0.05); if (!q.g.visible) return; sp0 = damp(sp0, speed, 5, dt); if (kind !== 'wings') q.g.scale.setScalar(0.25 + 0.75 * open); q.tick(t, sp0, up, dt, open); },
  };
}
