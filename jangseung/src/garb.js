// 천마의 차림과 하늘을 나는 세 가지: 검은 큰 검, 창은 큰 창, 활과 총과 포는 날개. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, lerp, rnd, toon, shape, Ribbon } from './util.js';
import { fuse, cyl, ball, box } from './folk.js';
import { loft, pair, many } from './bestiary.js';
import { pauldron } from './regalia.js';
import { LOOKS } from './looks.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), plain = new Map();
const dyed = (glow = '#000000') => { if (!plain.has(glow)) plain.set(glow, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide, emissive: glow })); return plain.get(glow); };
const radial = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();
const lightOf = (color, size, into, at) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.position.set(...at); into.add(s); return s; };

/** 검은 장포 위에 얹는 것: 금관, 긴 머리, 견갑, 높은 깃, 큰 망토. dye: { cloth, trim, metal, hair, glow, mask } */
export function demonGarb(scene, { torso, head, body }, dye) {
  const { cloth = '#28222e', trim = '#a3151f', metal = '#d2a043', hair = '#17141b', glow = '#ff2a2a' } = dye, mat = dyed(), L = 0.013, dark = '#141217', own = LOOKS[dye.style]?.({ cloth, trim, metal, hair, glow, mask: dye.mask ?? dark, feather: dye.feather ?? trim }) ?? {};
  // 머리: 앞이마를 드러내고 뒤로 넘긴 긴 머리, 금관
  const hl = [...(own.head ?? [])], lock = (...p) => loft(p, 7, 3);
  if (own.hair !== false) hl.push([lock([0, 0.06, 0.1, 0.1, 0.07], [0, 0.17, 0.05, 0.155, 0.12], [0, 0.27, 0.02, 0.135, 0.12], [0, 0.315, 0.02, 0.05]), hair], ...many(9, (i, u) => { const a = (u - 0.5) * 2; return [lock([a * 0.05, 0.275, -0.115, 0.012], [a * 0.115, 0.31 - a * a * 0.045, -0.03, 0.036, 0.024], [a * 0.15, 0.24 - a * a * 0.04, 0.11, 0.042, 0.028], [a * 0.135, 0.06, 0.17, 0.036, 0.024], [a * 0.15, -0.14 - (i % 2) * 0.06, 0.19, 0.003]), hair]; }), ...pair((s) => [[lock([s * 0.05, 0.28, -0.11, 0.014], [s * 0.115, 0.235, -0.13, 0.026, 0.014], [s * 0.142, 0.1, -0.095, 0.026, 0.014], [s * 0.125, -0.04, -0.08, 0.018, 0.01], [s * 0.14, -0.16, -0.06, 0.002]), hair], [lock([s * 0.02, 0.285, -0.11, 0.01], [s * 0.05, 0.25, -0.15, 0.02, 0.01], [s * 0.09, 0.19, -0.14, 0.003]), hair]]));
  if (own.face !== false) hl.push(...pair((s) => [[lock([s * 0.024, 0.12, -0.127, 0.002], [s * 0.052, 0.131, -0.127, 0.007, 0.0155], [s * 0.086, 0.142, -0.106, 0.002]), '#f4efe6'], [lock([s * 0.036, 0.124, -0.133, 0.002], [s * 0.053, 0.132, -0.132, 0.006, 0.013], [s * 0.07, 0.139, -0.121, 0.002]), glow], [lock([s * 0.018, 0.137, -0.13, 0.003], [s * 0.054, 0.151, -0.131, 0.008, 0.006], [s * 0.098, 0.166, -0.102, 0.002]), '#17141b'], [lock([s * 0.014, 0.155, -0.134, 0.003], [s * 0.056, 0.181, -0.132, 0.009, 0.008], [s * 0.106, 0.2, -0.1, 0.002]), hair], [lock([s * 0.14, 0.09, 0, 0.004], [s * 0.145, 0.05, 0, 0.012], [s * 0.14, 0, 0, 0.002]), trim]]));
  if (own.crown !== false) hl.push([lock([0, 0.27, 0.05, 0.07], [0, 0.31, 0.05, 0.088], [0, 0.345, 0.05, 0.092, 0.092]), metal], [loft([[-0.2, 0.345, 0.05, 0.003], [-0.1, 0.33, 0.05, 0.013], [0.1, 0.33, 0.05, 0.013], [0.2, 0.345, 0.05, 0.003]], 6, 2), metal], ...many(7, (i) => { const a = (i - 3) * 0.42, x = Math.sin(a), z = 0.05 - Math.cos(a) * 0.085, l = 0.2 - Math.abs(i - 3) * 0.035; return [lock([x * 0.085, 0.32, z, 0.022, 0.01], [x * 0.105, 0.32 + l * 0.5, z - 0.018, 0.019, 0.009], [x * 0.09, 0.33 + l, z + 0.004, 0.002]), metal]; }), [lock([0, 0.3, -0.045, 0.004], [0, 0.335, -0.055, 0.02, 0.014], [0, 0.375, -0.045, 0.002]), trim], [lock([0, 0.245, -0.128, 0.002], [0, 0.215, -0.143, 0.009, 0.006], [0, 0.18, -0.138, 0.002]), trim]);
  if (dye.mask && own.face !== false) hl.push([new THREE.SphereGeometry(0.139, 14, 8, 0, 6.29, 1.72, 0.95).scale(0.95, 1.1, 1.02), dye.mask, [0, 0.13, -0.004]], ...[-1, 1].map((s) => [lock([s * 0.03, 0.085, -0.13, 0.011], [s * 0.034, 0.055, -0.137, 0.009], [s * 0.028, 0.022, -0.125, 0.001]), '#fff']));
  shape(fuse(hl), mat, head, { line: 0.009 });
  const eyes = [-1, 1].map((s) => lightOf(glow, 0.1, head, [s * 0.05, 0.13, -0.15]));
  // 가슴과 어깨: 겹깃, 흉갑 장식, 세 겹 견갑, 높이 선 깃
  const tl = [[box(0.1, 0.4, 0.022), trim, [0, 0.36, -0.15], [0.12, 0, 0]], [cyl(0.07, 0.07, 0.022, 14).rotateX(Math.PI / 2), metal, [0, 0.33, -0.178], [0.1, 0, 0]], [new THREE.OctahedronGeometry(0.036).scale(1, 1, 0.5), trim, [0, 0.33, -0.194]], [cyl(0.215, 0.215, 0.045, 14).scale(1.12, 1, 0.86), metal, [0, 0.11, 0]], [cyl(0.215, 0.215, 0.03, 14).scale(1.12, 1, 0.86), metal, [0, 0.025, 0]], [loft([[-0.1, 0.09, -0.16, 0.012], [-0.06, 0.05, -0.195, 0.03, 0.05], [0, 0.06, -0.2, 0.03, 0.07], [0.06, 0.05, -0.195, 0.03, 0.05], [0.1, 0.09, -0.16, 0.012]], 8, 2), metal], [loft([[0, 0.02, -0.225, 0.003], [0, 0.065, -0.235, 0.026, 0.014], [0, 0.11, -0.225, 0.003]], 6, 2), trim], [box(0.13, 0.62, 0.02), trim, [0, -0.27, -0.235], [-0.12, 0, 0]], [box(0.15, 0.025, 0.026), metal, [0, -0.56, -0.275], [-0.12, 0, 0]]];
  for (const s of [-1, 1]) {
    tl.push([box(0.03, 0.42, 0.024), metal, [s * 0.062, 0.36, -0.155], [0.12, 0, s * 0.06]]);
    if (own.pads !== false) tl.push(...pauldron(s, 3, 5.7, 0, 1.5, [dark, trim, dark], metal).map(([q, c]) => [q.scale(0.1, 0.1, 0.1), c]), ...many(3, (i) => [loft([[s * (0.27 + i * 0.055), 0.63 - i * 0.02, 0.01, 0.036], [s * (0.34 + i * 0.075), 0.73 - i * 0.045, 0.03, 0.026], [s * (0.35 + i * 0.1), 0.87 - i * 0.085, 0.02, 0.002]], 7, 2), metal]));
  }
  tl.push([new THREE.CylinderGeometry(0.25, 0.155, 0.3, 14, 1, true, -1.35, 2.7), dark, [0, 0.72, 0.01], [0.12, 0, 0]], [new THREE.CylinderGeometry(0.243, 0.15, 0.29, 14, 1, true, -1.35, 2.7), trim, [0, 0.722, 0.0], [0.12, 0, 0]]); tl.push(...(own.torso ?? [])); shape(fuse(tl), mat, torso, { line: L });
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
