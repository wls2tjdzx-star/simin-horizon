// 천마의 차림과 하늘을 나는 세 가지: 검은 큰 검, 창은 큰 창, 활과 총과 포는 날개. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { forge } from './smithy.js';
import { clamp, damp, lerp, rnd, toon, shape } from './util.js';
import { fuse, cyl, ball, box } from './folk.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), plain = new Map();
const dyed = (glow = '#000000') => { if (!plain.has(glow)) plain.set(glow, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide, emissive: glow })); return plain.get(glow); };
const radial = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();
export const lightOf = (color, size, into, at) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.position.set(...at); into.add(s); return s; };

/** 망토 등판의 문장: 붓으로 쓴 글자와 그 둘레의 불꽃 고리. */
const seals = new Map(), seal = ([word, color]) => { const key = word + color; if (seals.has(key)) return seals.get(key); const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'), Y = 176; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); x.translate(128, Y); x.fillStyle = x.strokeStyle = color; const n = { 影: 5, 狐: 9, 雲: 8, 炎: 22, 龍: 12 }[word] ?? 16; for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * Math.PI * 2); x.beginPath(); if (word === '影') { x.moveTo(-34, -66); x.quadraticCurveTo(-10, -92, 44, -120); x.quadraticCurveTo(20, -86, 26, -70); } else if (word === '狐') { x.moveTo(-14, -72); x.bezierCurveTo(-34, -100, 20, -104, 4, -128); x.bezierCurveTo(40, -104, 0, -92, 16, -72); } else if (word === '雲') { x.arc(0, -84, 22, 0, 7); } else if (word === '龍') { x.moveTo(-16, -74); x.lineTo(0, -118); x.lineTo(16, -74); } else { x.moveTo(-10, -74); x.quadraticCurveTo(-4, -90, 9, i % 2 ? -98 : -112); x.quadraticCurveTo(6, -88, 12, -74); } x.fill(); x.restore(); } x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 72, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 62, 0, 7); x.stroke(); x.font = '900 92px "Noto Serif KR", "Nanum Myeongjo", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 0, 5); x.lineWidth = 3; x.strokeText(word, 0, 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; seals.set(key, t); return t; };
/** 몸을 따라 흔들리는 것: 망토. */
export function demonGarb(scene, { head, body }, dye) {
  const { glow = '#ff2a2a' } = dye, eyes = dye.own ? [-1, 1].map((s) => lightOf(glow, 0.09, head, [s * 0.041, 0.131, -0.135])) : [];
  // 망토: 겉과 안의 빛깔, 길이, 너비, 찢긴 끝이 차림마다 다르다
  const W = 14, N = 11, g = new THREE.PlaneGeometry(1, 1, W, N), p = g.attributes.position, c = new THREE.Color(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); let K = null, seen = true;
  const outer = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true, side: THREE.FrontSide })), inner = new THREE.Mesh(g, toon('#a3151f', { side: THREE.BackSide })); outer.castShadow = true; for (const m of [outer, inner]) { m.frustumCulled = false; body.add(m); } let sway = 0, lift = 0, tw = 0;
  return {
    /** 각성하면 망토 안이 타오른다. */
    awaken(v) { inner.material.emissive.set(v ? '#8a0c12' : '#000000'); },
    cape(q) { K = q; outer.material.emissiveMap = K?.mark ? seal(K.mark) : null; outer.material.needsUpdate = true; outer.visible = inner.visible = Boolean(K) && seen; if (!K) return; for (let j = 0; j <= N; j++) for (let i = 0; i <= W; i++) { c.set(K.skin(i, j, W, N)); g.attributes.color.setXYZ(j * (W + 1) + i, c.r, c.g, c.b); } g.attributes.color.needsUpdate = true; inner.material.color.set(K.inner); outer.material.emissive.set(K.glow ?? '#000000'); },
    show() {}, veil(v) { seen = v; outer.visible = inner.visible = v && Boolean(K); },
    /** back: 앞으로 가는 빠르기, across: 옆으로 가는 빠르기. */
    update(dt, t, back, across, fall) {
      sway = damp(sway, clamp(back * 0.075 + Math.max(0, -fall) * 0.05, -0.12, 1.18), 5, dt); tw = damp(tw, clamp(-across * 0.05, -0.5, 0.5), 5, dt); lift = damp(lift, clamp(-fall * 0.03, -0.1, 0.4), 5, dt); eyes.forEach((e) => { e.material.opacity = 0.55 + 0.25 * Math.sin(t * 3); });
      if (outer.visible) { for (let j = 0; j <= N; j++) for (let i = 0; i <= W; i++) { const k = j / N, u = i / W - 0.5, a = sway * (0.55 + 0.45 * k) + lift * k, l = 1.36 * k * (K.len ?? 1) * (1 - (K.tear ?? 0) * (j === N ? [0.1, 0.9, 0.35, 0.75][i % 4] : 0)), wave = Math.sin(t * (3 + sway * 5) - k * 4.2 + u * 5) * (0.03 + 0.11 * sway) * k, fold = Math.sin(u * 19) * 0.045 * k * (1 - 0.6 * sway), wide = (K.wide ?? 1) * lerp(0.42, 1.3, k ** 0.8) * (1 + 0.12 * sway * k); p.setXYZ(j * (W + 1) + i, u * wide + tw * k * k, 0.6 - l * Math.cos(a) + wave * Math.sin(a), 0.17 + Math.abs(u) * -0.14 * (1 - k) + 0.3 * k ** 0.7 + l * Math.sin(a) + wave * Math.cos(a) + fold + (0.25 - u * u) * 0.24 * k); } p.needsUpdate = true; g.computeVertexNormals(); }
    },
  };
}

/** 하늘을 나는 세 가지. 처음 탈 때 만든다. */
export const RIDE = { sword: 'sword', spear: 'spear', bow: 'wings', pistol: 'wings', rifle: 'wings', rocket: 'wings', dual: 'sword', scythe: 'scythe', claw: 'wings', hammer: 'hammer' }, RIDES = { scythe: ['낫 타기', '낫에서 떨어졌다'], hammer: ['망치 타기', '망치에서 떨어졌다'], sword: ['어검', '검에서 떨어졌다'], spear: ['비창', '창에서 떨어졌다'], wings: ['날개', '날개가 꺾였다'] };
export function createRides(root, torso, dye) {
  const { trim = '#a3151f', metal = '#d2a043', glow = '#ff2a2a' } = dye, made = {}, board = new THREE.Group(); root.add(board); const feather = dye.feather ?? '#1d1a24';
  /** 든 무기를 크게 불러 눕혀 탄다 */
  const mount = (id, mid, k, [roll]) => { const g = new THREE.Group(), h = new THREE.Group(), e = { eR: new THREE.Group(), eL: new THREE.Group(), torso: new THREE.Group(), sword: new THREE.Group() }; board.add(g); g.add(h); forge(id, e); h.add(e.eR); e.eR.position.y = 0.31 - mid; h.scale.setScalar(k); h.rotation.set(-Math.PI / 2, 0, 0); if (roll) h.rotation.set(Math.PI / 2, Math.PI, 0); if (roll) h.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'XYZ'); g.position.y = -0.05; const s = lightOf(glow, 1.5, g, [0, 0, -1.4]); return { g, tick(t) { s.material.opacity = 0.5 + 0.2 * Math.sin(t * 7); } }; };
  const make = {
    sword() { const g = new THREE.Group(); board.add(g); shape(fuse([[cyl(0.27, 0.27, 2.1, 4).rotateX(Math.PI / 2).scale(1, 0.16, 1), '#3a3a46', [0, 0, -0.25]], [cone(0.27, 0.85, 4).rotateX(-Math.PI / 2).scale(1, 0.16, 1), '#3a3a46', [0, 0, -1.72]], [box(0.09, 0.02, 2.4), trim, [0, 0.045, -0.4]], [box(0.62, 0.13, 0.16), metal, [0, 0, 0.88]], ...[-1, 1].map((s) => [cone(0.09, 0.42, 5).rotateZ(s * -1.9), metal, [s * 0.44, 0.02, 0.82]]), [cyl(0.06, 0.07, 0.62, 8).rotateX(Math.PI / 2), trim, [0, 0, 1.24]], [ball(0.1), metal, [0, 0, 1.6]]]), dyed('#2a0a0c'), g, { line: 0.018 }); const halo = [-1.5, -0.5, 0.5].map((z) => lightOf(glow, 1.1, g, [0, -0.05, z])); return { g, tick(t) { halo.forEach((s, i) => { s.material.opacity = 0.4 + 0.18 * Math.sin(t * 6 + i); }); } }; },
    spear() { const g = new THREE.Group(); board.add(g); shape(fuse([[cyl(0.085, 0.085, 3.1, 9).rotateX(Math.PI / 2), '#3a2a2e', [0, 0, 0.1]], ...[-0.9, 0, 0.9].map((z) => [cyl(0.1, 0.1, 0.12, 9).rotateX(Math.PI / 2), metal, [0, 0, z]]), [cone(0.24, 1.25, 4).rotateX(-Math.PI / 2).scale(1, 0.3, 1), '#d8dfe6', [0, 0, -2.05]], ...[-1, 1].map((s) => [cone(0.1, 0.62, 4).rotateX(-Math.PI / 2).scale(1, 0.4, 1), '#d8dfe6', [s * 0.24, 0, -1.6], [0, s * -0.3, 0]]), [cone(0.2, 0.42, 9).rotateX(Math.PI / 2), trim, [0, 0, -1.28]], [cone(0.1, 0.4, 6).rotateX(Math.PI / 2), metal, [0, 0, 1.82]]]), dyed(), g, { line: 0.016 }); const s = lightOf(glow, 1.5, g, [0, 0, -2]); g.scale.setScalar(1.05); return { g, tick(t) { s.material.opacity = 0.5 + 0.2 * Math.sin(t * 7); g.rotation.z = t * 0; } }; },
    scythe() { return mount('scythe', 0.35, 1.5, [Math.PI, 0]); }, hammer() { return mount('hammer', 0.3, 1.7, [0, 0]); },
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
