// 용소의 이무기: 긴 몸이 머리가 지나간 길을 그대로 따라온다. 절반쯤 지면 뿔이 돋고 하늘로 오른다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, damp, smooth, wrap, rnd, yawTo, groundAt, waterAt, toon, shape, outline, Ribbon, POND, CROSS } from './util.js';

const HP = 10000, POISE = 100, LEN = 46, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const surf = (x, z) => Math.max(groundAt(x, z), waterAt(x, z));

/** 매 순간 새로 빚는 관. put(i, 자리, 굵기)로 고리를 놓고 done()으로 살을 입힌다. */
function tube(n, m, mats, scene) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * (m + 1) * 3), nor = new Float32Array(pos.length), uv = [], idx = [], P = Array.from({ length: n }, () => V()), R = new Float32Array(n), t = V(), s = V(), u = V(), w = V(), last = V(1, 0, 0);
  for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { uv.push(j / m, i / 3); if (i < n - 1 && j < m) { const k = i * (m + 1) + j; idx.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); } }
  const ap = new THREE.BufferAttribute(pos, 3), an = new THREE.BufferAttribute(nor, 3); g.setAttribute('position', ap); g.setAttribute('normal', an); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, mats); mesh.castShadow = true; mesh.frustumCulled = false; const line = outline(mesh, 0.09, g); line.frustumCulled = false; scene.add(mesh); const side = P.map(() => V()), up = P.map(() => V());
  return { mesh, P, R, side, up, done() {
    for (let i = 0; i < n; i++) {
      t.copy(P[Math.max(0, i - 1)]).sub(P[Math.min(n - 1, i + 1)]); if (t.lengthSq() < 1e-6) t.set(0, 0, 1); t.normalize(); u.set(-t.z, 0, t.x); const flat = u.length(); if (!i) { last.copy(flat > 0.1 ? u : last).normalize(); } s.copy(last).addScaledVector(t, -last.dot(t)).normalize();
      if (flat > 0.2) { u.normalize(); w.crossVectors(s, u); s.applyAxisAngle(t, Math.atan2(w.dot(t), s.dot(u)) * 0.3 * flat); } /* (뒤집힌 몸은 몇 마디에 걸쳐 바로 선다) */ last.copy(s); u.crossVectors(s, t).normalize(); side[i].copy(s); up[i].copy(u);
      for (let j = 0; j <= m; j++) { const a = (j / m) * 6.28318, c = Math.cos(a), d = Math.sin(a), k = (i * (m + 1) + j) * 3, x = s.x * d + u.x * c, y = s.y * d + u.y * c, z = s.z * d + u.z * c; nor[k] = x; nor[k + 1] = y; nor[k + 2] = z; pos[k] = P[i].x + x * R[i]; pos[k + 1] = P[i].y + y * R[i]; pos[k + 2] = P[i].z + z * R[i]; }
    } ap.needsUpdate = an.needsUpdate = true;
  } };
}
function scales() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2f6f74'; x.fillRect(0, 0, 256, 128);
  for (let r = 5; r >= -1; r--) for (let i = -1; i < 14; i++) { const X = i * 20 + (r & 1 ? 10 : 0), Y = r * 24 + 12, back = Math.abs(((X + 256) % 256) / 128 - 1); x.beginPath(); x.moveTo(X - 11, Y - 14); x.quadraticCurveTo(X - 12, Y + 10, X, Y + 17); x.quadraticCurveTo(X + 12, Y + 10, X + 11, Y - 14); x.fillStyle = `rgb(${lerp(70, 26, back) | 0},${lerp(142, 82, back) | 0},${lerp(136, 98, back) | 0})`; x.fill(); x.lineWidth = 2.6; x.strokeStyle = '#123238'; x.stroke(); x.beginPath(); x.arc(X, Y + 3, 5, 0.4, 2.7); x.lineWidth = 2; x.strokeStyle = 'rgba(190,240,220,.5)'; x.stroke(); }
  x.fillStyle = '#e9dcb6'; x.fillRect(92, 0, 72, 128); x.fillStyle = '#b99a6a'; for (let i = 0; i < 6; i++) x.fillRect(92, i * 21.4, 72, 4); x.fillStyle = '#123238'; x.fillRect(90, 0, 3, 128); x.fillRect(163, 0, 3, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createImugi(scene, on, glow) {
  const N = 70, map = scales(), skin = toon('#ffffff', { map }), teal = toon('#2f7a78'), dark = toon('#1b4f58'), cream = toon('#e9dcb6'), red = toon('#a8322a', { side: THREE.DoubleSide }), bone = toon('#f1e8d0'), eyeM = new THREE.MeshBasicMaterial({ color: '#223' }), finM = toon('#c4563a', { side: THREE.DoubleSide }), skins = [skin, teal, dark, finM];
  const body = tube(N, 14, skin, scene), tail = tube(18, 12, skin, scene), NF = 32, fins = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 1.9, 4).scale(0.28, 1, 1.25).translate(0, 0.8, 0), finM, NF + 8), o = new THREE.Object3D(), M = new THREE.Matrix4(), back = V(); fins.frustumCulled = false; fins.castShadow = true; scene.add(fins);

  // ---- 머리 ----
  const root = new THREE.Group(), jaw = new THREE.Group(), horns = new THREE.Group(); scene.add(root); jaw.position.set(0, -0.45, 0.4); root.add(jaw, horns);
  shape(new THREE.SphereGeometry(1.45, 16, 12).scale(1.05, 0.95, 1.25), teal, root, { at: [0, 0.1, 0.4], line: 0.07 });
  shape(new THREE.SphereGeometry(1, 16, 12).scale(0.92, 0.62, 1.9), teal, root, { at: [0, 0.05, -1.7], line: 0.07 }); shape(new THREE.SphereGeometry(0.62, 12, 9).scale(1.35, 0.8, 0.8), teal, root, { at: [0, 0.2, -3.15], line: 0.06 });
  shape(new THREE.SphereGeometry(0.9, 14, 8).scale(0.86, 0.38, 1.8), cream, jaw, { at: [0, -0.15, -2], line: 0.06 }); shape(new THREE.SphereGeometry(0.6, 10, 8).scale(0.9, 0.25, 2), red, jaw, { at: [0, 0.1, -1.9], cast: false });
  for (const s of [-1, 1]) {
    shape(new THREE.SphereGeometry(0.42, 12, 9), bone, root, { at: [s * 0.92, 0.75, -0.55], line: 0.05 }); shape(new THREE.SphereGeometry(0.27, 10, 8).scale(0.7, 1, 1), eyeM, root, { at: [s * 1.15, 0.8, -0.72], cast: false }); shape(new THREE.SphereGeometry(0.6, 10, 6).scale(0.75, 0.3, 1.25), dark, root, { at: [s * 0.85, 1.15, -0.55], rot: [0.25, 0, -s * 0.45], line: 0.05 });
    shape(new THREE.SphereGeometry(0.16, 8, 6), dark, root, { at: [s * 0.36, 0.55, -3.45], cast: false }); for (let i = 0; i < 4; i++) { shape(new THREE.ConeGeometry(0.13, i ? 0.42 : 0.85, 5).rotateX(Math.PI), bone, root, { at: [s * (0.52 + i * 0.08), i ? -0.42 : -0.6, -3.05 + i * 0.55], line: 0.02 }); shape(new THREE.ConeGeometry(0.11, 0.42, 5), bone, jaw, { at: [s * (0.42 + i * 0.09), 0.2, -3.1 + i * 0.6], line: 0.02 }); }
    for (let i = 0; i < 5; i++) shape(new THREE.ConeGeometry(0.42, 2.5 - i * 0.22, 4).scale(1, 1, 0.3).translate(0, 1.1, 0), i % 2 ? finM : dark, root, { at: [s * (0.75 + i * 0.13), 0.95 - i * 0.42, 1.1], rot: [1.15, 0, -s * (0.35 + i * 0.32)], line: 0.045 });
    const h = new THREE.Group(); h.position.set(s * 0.6, 1.15, 0.5); h.rotation.set(0.85, 0, -s * 0.3); horns.add(h); shape(new THREE.CylinderGeometry(0.1, 0.27, 2.3, 8).translate(0, 1.15, 0), bone, h, { line: 0.05 }); shape(new THREE.ConeGeometry(0.12, 1.5, 7).translate(0, 0.7, 0), bone, h, { at: [0, 2.1, 0], rot: [-0.5, 0, 0], line: 0.045 }); shape(new THREE.ConeGeometry(0.13, 1.2, 7).translate(0, 0.55, 0), bone, h, { at: [0, 1.3, 0], rot: [0.85, 0, s * 0.3], line: 0.045 });
  }
  shape(new THREE.ConeGeometry(0.4, 1.7, 4).scale(0.35, 1, 1), finM, root, { at: [0, 1.75, 0.5], rot: [0.75, 0, 0], line: 0.05 });
  const whisk = [-1, 1].map((s) => ({ s, r: new Ribbon(scene, { n: 11, len: 0.52, width: 0.09, color: '#e9dcb6' }) })), halo = [-1, 1, 0].map((s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); m.position.set(s * 1.2, 0.8, -0.8); if (!s) m.position.set(0, -0.2, -3); root.add(m); return m; });
  const orbs = Array.from({ length: 8 }, () => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.65, 1.5, 1.7) })), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#4fd2ee', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.scale.setScalar(3.8); g.add(c, s); g.visible = false; scene.add(g); return { g, on: false, v: V(), t: 0 }; });
  const jetM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 n, e; void main() { u = uv; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 u; varying vec3 n, e; uniform float t; void main() { float f = abs(dot(n, e)), w = 0.5 + 0.5 * sin(u.x * 25.0 + sin(u.y * 30.0 - t * 40.0) * 2.0 + u.y * 40.0 - t * 60.0); gl_FragColor = vec4(mix(vec3(0.10, 0.55, 0.72), vec3(1.2, 1.5, 1.5), step(0.55, w * (0.5 + f))), (0.55 + 0.4 * f) * smoothstep(1.0, 0.86, u.y)); }' }), jet = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.5, 1, 14, 1, true).translate(0, 0.5, 0), jetM); jet.visible = false; jet.frustumCulled = false; jet.renderOrder = 5; scene.add(jet);

  const P = V(), Q = V(), T = V(), S = V(), W = V(), UP = V(0, 1, 0), hot = new THREE.Color(), idleC = new THREE.Color('#25333a'); let trail = [], tk = 0, shown = false;
  const b = {
    id: 'yong', name: '이무기', full: '용소의 이무기', max: HP, tough: POISE, thin: true, lines: { wake: '못 바닥에서 이무기가 솟는다', rage: '이무기에게 뿔이 돋는다', won: '이무기가 다시 물로 돌아갔다', left: '이무기의 기운이' },
    root, body, pos: root.position, yaw: Math.PI, pitch: 0, vel: V(), hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1, flash: 0, wake: 0, tasks: [], act: [], last: '', alive: true, count: 0, far: false, air: 0, mouth: 0, ang: 0, spin: 1,
    get down() { return b.state === 'down'; }, get buried() { return b.pos.y < surf(b.pos.x, b.pos.z) - 3; },
    show(v) { shown = v; root.visible = body.mesh.visible = fins.visible = v; tail.mesh.visible = false; whisk.forEach((w) => { w.r.mesh.visible = v; w.r.fresh = true; }); if (!v) wipe(); },
    reset(power, pace) { Object.assign(b, { hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1.2, flash: 0, wake: 0, power, pace, last: '', alive: true, yaw: Math.PI, pitch: 0, count: 0, far: false, air: 0, mouth: 0, ang: rnd(6), k: 1 }); b.tasks.length = b.act.length = 0; wipe(); b.vel.set(0, 0, 0); b.pos.set(0, 5.5, -10); trail = []; for (let i = 0; i < 130; i++) { const s = i * 0.45, a = s * 0.075; trail.push(V(Math.sin(a) * 15, 5.5 - Math.min(s, 6.5), -10 - (1 - Math.cos(a)) * 15)); } if (shown) root.visible = body.mesh.visible = fins.visible = true; },
    aim(out) { return out.copy(b.pos); }, head(out) { return out.copy(b.pos); },
    /** 몸 어디든 닿으면 맞는다. */
    reach(p, pad = 1.5) { for (let i = 0; i < N; i += 2) if (body.P[i].distanceToSquared(p) < (body.R[i] + pad) ** 2) return true; return b.pos.distanceTo(p) < 2.6 + pad; },
    /** 가는 길에 몸이 걸리면 그 자리. */
    graze(a, c) { let best = null, bk = 9; S.copy(c).sub(a); const l2 = S.lengthSq() || 1; for (let i = 0; i < N; i += 2) { const q = body.P[i], k = clamp(P.copy(q).sub(a).dot(S) / l2); P.copy(a).addScaledVector(S, k); if (k < bk && P.distanceTo(q) < body.R[i] + 1.2) { bk = k; best = P.clone(); } } return best; },
    spot(from, spread) { P.copy(from).sub(b.pos).normalize().multiplyScalar(2); return b.pos.clone().add(P).add(Q.set(rnd(spread, -spread) * 0.6, rnd(0.8, -0.8), rnd(spread, -spread) * 0.6)); },
    hurt(dmg, poise) {
      if (!b.alive || ['sleep', 'wake', 'turn'].includes(b.state)) return 0; const d = dmg * (b.down ? 2.2 : 1); b.hp = Math.max(0, b.hp - d); b.flash = 1;
      if (b.hp <= 0) { b.alive = false; clear(); wipe(); go('die'); on.fell(); return d; } if (!b.down) { b.poise = Math.min(POISE, b.poise + poise); if (b.poise >= POISE) { clear(); go('down'); on.broken(); } }
      if (b.phase === 1 && b.hp < HP * 0.5 && !b.down) rage(); return d;
    },
    swat(x, z, r, y = 0) { for (const q of orbs) if (q.on && !q.back && q.t > 0.7 && Math.hypot(q.g.position.x - x, q.g.position.z - z) < r + 1 && Math.abs(q.g.position.y - y) < r + 6) { q.on = false; q.g.visible = false; on.popped(q.g.position, true); } },
    prey(p, r = 8) { let best = null, d = r; for (const q of orbs) if (q.on && !q.back && q.t > 0.8) { const e = q.g.position.distanceTo(p); if (e < d) { d = e; best = q.g.position; } } return best; },
    halt() { clear(); wipe(); Object.assign(b, { poise: 0, next: 1e9, far: false, wake: 1, mouth: 0 }); b.vel.set(0, 0, 0); go('idle'); },
    /** 몸을 통째로 옮긴다. 꼬리는 (ux, uz) 쪽 뒤로 늘어진다. */
    place(x, y, z, ux, uz) { b.pos.set(x, y, z); trail = []; for (let i = 0; i < 130; i++) trail.push(V(x + ux * i * 0.45, y, z + uz * i * 0.45)); b.yaw = yawTo(-ux, -uz); b.air = 1; },
    start() { go('wake'); b.pos.set(0, -12, -8); on.wake(); }, update,
  };
  b.pos.thin = true;
  const go = (s) => { b.state = s; b.t = 0; }, rage = () => { b.phase = 2; clear(); go('turn'); on.rage(); };
  const wipe = () => { for (const q of orbs) { q.on = false; q.g.visible = false; } jet.visible = false; tail.mesh.visible = false; };
  const clear = () => { b.tasks.length = b.act.length = 0; b.far = false; b.held = false; jet.visible = false; tail.mesh.visible = false; on.unmark(); };
  const later = (at, f) => b.tasks.push({ at, f }), during = (from, to, run) => b.act.push({ from, to, run }), quick = () => (b.phase === 2 ? 0.86 : 1) / (b.pace ?? 1);
  /** 머리를 어디로 몰고 간다. */
  const steer = (to, sp, rate = 3) => { P.copy(to).sub(b.pos); const l = P.length() || 1; P.multiplyScalar(Math.min(sp, l * 2.4) / l); b.vel.lerp(P, 1 - Math.exp(-rate * b.dt)); b.pos.addScaledVector(b.vel, b.dt); };
  const look = (to, rate) => { const dx = to.x - b.pos.x, dz = to.z - b.pos.z; b.yaw += wrap(yawTo(dx, dz) - b.yaw) * (1 - Math.exp(-rate * b.dt)); b.pitch = damp(b.pitch, clamp(Math.atan2(to.y - b.pos.y, Math.hypot(dx, dz)), -1.45, 1.45), rate, b.dt); };
  /** 상대 둘레를 도는 자리. 상대가 물속이면 물속에서 돈다. */
  const orbit = (hero, R, high, out) => { b.ang += b.spin * b.dt * (b.phase === 2 ? 0.5 : 0.36); const x = hero.pos.x + Math.cos(b.ang) * R, z = hero.pos.z + Math.sin(b.ang) * R; let y = surf(x, z) + high; if (hero.under) y = Math.max(groundAt(x, z) + 2.2, Math.min(waterAt(x, z), hero.pos.y + 3.5)); else if (hero.alt > 4) y = Math.max(y, hero.pos.y + 2); return out.set(x, y, z); };

  const MOVES = {
    // 물어뜯기: 목을 뒤로 뺐다가 꿰뚫고 지나간다
    bite: { len: () => (1.05 * quick() + 0.5) * (b.phase === 2 ? 2 : 1) + 0.8, go(hero) {
      const w = 1.05 * quick(), n = b.phase === 2 ? 2 : 1; for (let i = 0; i < n; i++) { const t0 = i * (w + 0.5), A = V(), C = V(), E = V(); let hit = false; later(t0, () => on.sound('charge'));
        during(t0, t0 + w, (t) => { const k = (t - t0) / w, d = Math.max(1, Math.hypot(b.pos.x - hero.pos.x, b.pos.z - hero.pos.z)); T.set(hero.pos.x + ((b.pos.x - hero.pos.x) / d) * 17, 0, hero.pos.z + ((b.pos.z - hero.pos.z) / d) * 17); T.y = hero.under ? hero.pos.y + 3 : Math.max(surf(T.x, T.z) + 6, hero.pos.y + 4); steer(T, 30, 5); look(hero.chest, 9); b.mouth = smooth(0.2, 0.9, k); b.air = Math.max(b.air, k); }); later(t0 + w - 0.32, () => on.glint(b.pos.clone()));
        later(t0 + w, () => { A.copy(b.pos); C.copy(hero.chest).addScaledVector(hero.vel, 0.12); E.copy(C).sub(A).normalize().multiplyScalar(11).add(C); on.sound('sweep'); on.shake(0.25); });
        during(t0 + w, t0 + w + 0.42, (t) => { const k = (t - t0 - w) / 0.42; T.copy(b.pos); b.pos.lerpVectors(A, E, smooth(0, 1, k * 0.9 + 0.1)); b.pos.y = Math.max(b.pos.y, groundAt(b.pos.x, b.pos.z) + 1.4); b.vel.copy(b.pos).sub(T).divideScalar(Math.max(b.dt, 0.001)).clampLength(0, 24); b.mouth = k < 0.45 ? 1 : 0; b.air = 1; on.smash(b.pos.x, b.pos.z, 2.2, 5, b.pos.y - 2); on.wake2(b.pos); if (!hit && (b.pos.distanceTo(hero.chest) < 3.3 || Q.copy(T).add(b.pos).multiplyScalar(0.5).distanceTo(hero.chest) < 3)) { hit = true; const r = on.touch(24, T, { push: 14 }); if (r === 'parry') { b.cut = b.t + 0.9; b.vel.multiplyScalar(-0.6); } } }); }
    } },
    // 꼬리 내려치기: 발밑 가까이에서 꼬리가 솟아 덮친다
    tail: { len: () => 1.2 * quick() + (b.phase === 2 ? 1.9 : 1), go(hero) {
      const n = b.phase === 2 ? 2 : 1, w = 1.2 * quick(); for (let i = 0; i < n; i++) { const t0 = i * 0.95; let m = null, a = 0; const B = V(); later(t0, () => { m = on.mark(hero.pos.x, hero.pos.z, 6, w); a = rnd(6.28); B.set(m.x + Math.cos(a) * 12, 0, m.z + Math.sin(a) * 12); B.y = surf(B.x, B.z) - 3; on.splash(B, 1.4); on.sound('rock'); });
        during(t0, t0 + w + 0.75, (t) => { if (!m) return; const k = t - t0, e = k / w; if (e < 0.66) { m.x = damp(m.x, hero.pos.x, 7, b.dt); m.z = damp(m.z, hero.pos.z, 7, b.dt); } const y0 = groundAt(m.x, m.z), sea = surf(m.x, m.z), rise = smooth(0, 0.5, e), hit = smooth(w - 0.1, w + 0.04, k), out = smooth(w + 0.35, w + 0.75, k); T.set(lerp(B.x, m.x, 0.35 + 0.65 * hit), lerp(B.y + 19 * rise, Math.max(y0, sea - 2) + 0.8, hit), lerp(B.z, m.z, 0.35 + 0.65 * hit)); S.set(B.x, B.y + lerp(16 * rise, 11, hit), B.z); for (let j = 0; j < 18; j++) { const u = j / 17, v = 1 - u; tail.P[17 - j].set(v * v * B.x + 2 * v * u * S.x + u * u * T.x, v * v * B.y + 2 * v * u * S.y + u * u * T.y - out * 16, v * v * B.z + 2 * v * u * S.z + u * u * T.z); tail.R[17 - j] = lerp(1.7, 0.3, u ** 1.5); } tail.mesh.visible = true; tail.done(); });
        later(t0 + w - 0.3, () => on.glint(tail.P[0].clone())); later(t0 + w, () => { on.free(m); on.impact(P.set(m.x, 0, m.z).clone(), 6, 25); }); if (i === n - 1) later(t0 + w + 0.76, () => { tail.mesh.visible = false; }); }
      during(0, 9, () => { orbit(hero, 21, b.phase === 2 ? 13 : 8.5, W); steer(W, 13); look(hero.chest, 4); });
    } },
    // 물줄기: 입에서 뿜어 쫓아온다
    jet: { len: () => 4, go(hero) {
      const G = hero.chest.clone(); let tick = 0, set = false; later(0, () => on.sound('charge')); during(0, 4, (t) => { orbit(hero, 21, b.phase === 2 ? 12 : 8, W); steer(W, 7); look(t < 1.1 ? hero.chest : G, 6); b.mouth = smooth(0.2, 1, t) * smooth(3.5, 3.1, t); });
      later(1.1, () => { on.sound('beam'); G.copy(hero.chest); P.copy(G).sub(b.pos).setY(0).normalize(); S.set(-P.z, 0, P.x).multiplyScalar(Math.random() < 0.5 ? -11 : 11); G.add(S); set = true; });
      during(1.1, 3.15, (t) => { if (!set) return; const pace = 15.5 * (b.phase === 2 ? 1.15 : 1); P.copy(hero.chest).sub(G); const l = P.length(); if (l > 0.01) G.addScaledVector(P, Math.min(1, (pace * b.dt) / l)); G.y = Math.max(G.y, groundAt(G.x, G.z) + 0.2); root.localToWorld(T.set(0, -0.3, -3.2)); jet.position.copy(T); P.copy(G).sub(T); const L = P.length(); jet.quaternion.setFromUnitVectors(UP, P.divideScalar(L)); jet.scale.set(1 + 0.1 * Math.sin(t * 50), L + 1, 1 + 0.1 * Math.sin(t * 50)); jet.visible = true; jetM.uniforms.t.value = t; on.wash(G); tick -= b.dt; if (tick <= 0 && G.distanceTo(hero.chest) < 2) { tick = 0.42; on.touch(12, T, { parry: false, push: 7 }); } }); later(3.16, () => { jet.visible = false; });
    } },
    // 똬리: 둘레를 감고 빨아들이다가 조인다
    coil: { len: () => 4.3, go(hero) {
      const c = hero.pos.clone(), y = hero.under ? hero.pos.y + 1 : surf(c.x, c.z) + 1.6; let a = Math.atan2(b.pos.z - c.z, b.pos.x - c.x), m = null, tick = 0; on.sound('roar'); during(0, 3.25, (t) => { const k = smooth(0, 0.9, t), R = lerp(17, 10.5, k) - 3.4 * smooth(2.6, 3.2, t); a += b.dt * lerp(1.2, 3.1, k); T.set(c.x + Math.cos(a) * R, y + 0.8 * Math.sin(a * 2), c.z + Math.sin(a) * R); steer(T, 46, 9); T.set(c.x + Math.cos(a + 0.5) * R, y, c.z + Math.sin(a + 0.5) * R); look(T, 10); b.air = 1; if (t > 0.9) { on.pull(c, 13, 5.6 * b.dt, true); on.swirl(c, 9); } if (Math.random() < 0.4) on.wake2(b.pos); on.smash(b.pos.x, b.pos.z, 2, 4); tick -= b.dt; if (t > 0.9 && tick < 0 && hero.dashT <= 0 && b.reach(hero.chest, 0.7)) { tick = 0.8; on.touch(11, c, { push: 5, parry: false }); } });
      later(1.7, () => { m = on.mark(c.x, c.z, 6.8, 1.5); }); later(2.9, () => on.glint(b.pos.clone())); later(3.2, () => { if (m) on.free(m); on.impact(c.clone().setY(0), 6.8, 28, { deep: true }); }); during(3.25, 4.3, () => { orbit(hero, 18, 12, W); steer(W, 22, 4); look(hero.chest, 5); });
    } },
    // 용오름: 땅속(물속)으로 파고들어 발밑에서 치솟는다
    rise: { len: () => 0.75 + 1.05 * quick() + 0.8 + 1.5, go(hero) {
      const A = 0.75, w = 1.05 * quick(), up = A + w + 0.8, c = V(); let m = null, hit = false; on.sound('roar'); during(0, A, (t) => { T.set(b.pos.x + b.vel.x * 0.2, surf(b.pos.x, b.pos.z) - 16, b.pos.z + b.vel.z * 0.2); steer(T, 36, 6); look(T, 9); b.air = 1; }); later(0.42, () => { on.splash(b.pos, 2.4); on.hole(b.pos.clone().setY(0), 5, 0.6); });
      later(A, () => { m = on.mark(hero.pos.x, hero.pos.z, 7.2, w + 0.8); b.far = true; }); during(A, up, (t) => { if (t < A + w) { m.x = damp(m.x, hero.pos.x, 7, b.dt); m.z = damp(m.z, hero.pos.z, 7, b.dt); } c.set(m.x, groundAt(m.x, m.z) - 14, m.z); b.pos.lerp(c, 1 - Math.exp(-9 * b.dt)); b.vel.set(0, 0, 0); b.pitch = 1.3; b.mouth = 1; if (Math.random() < 0.35) on.trail(m.x + rnd(4, -4), m.z + rnd(4, -4)); }); later(up - 0.3, () => on.glint(P.set(m.x, surf(m.x, m.z) + 2, m.z).clone()));
      later(up, () => { on.free(m); on.sound('leap'); on.impact(V(m.x, 0, m.z), 7.2, 30, { big: true, deep: true }); trail.length = 0; for (let i = 0; i < 130; i++) trail.push(V(m.x, c.y - i * 0.45, m.z)); }); during(up, up + 0.8, (t) => { const k = (t - up) / 0.8, y = lerp(c.y, surf(m.x, m.z) + 26, smooth(-0.3, 1, k)); T.copy(b.pos); b.pos.set(m.x + Math.sin(k * 5) * 1.5, y, m.z + (1 - Math.cos(k * 5)) * 1.5); b.vel.set(0, 12, 0); b.pitch = lerp(1.45, 0.4, smooth(0.6, 1, k)); b.air = 1; if (!hit && hero.alt > 3 && Math.hypot(hero.pos.x - m.x, hero.pos.z - m.z) < 4.6 && hero.pos.y < y + 2) { hit = true; on.touch(26, V(m.x, y, m.z), { push: 15 }); } }); later(up + 0.8, () => { b.far = false; }); during(up + 0.8, up + 1.5, () => { b.air = 1; orbit(hero, 20, 14, W); steer(W, 15); look(hero.chest, 4); });
    } },
    // 물구슬: 천천히 쫓아온다. 베거나 받아친다
    orbs: { len: () => 2.4, go(hero) { const n = b.phase === 2 ? 8 : 5; on.sound('array'); during(0, 2.4, () => { orbit(hero, 22, 10, W); steer(W, 10); look(hero.chest, 4); b.mouth = 0.5; }); for (let i = 0; i < n; i++) later(0.35 + i * 0.16, () => { const q = orbs[i]; Object.assign(q, { on: true, back: false, t: 0 }); q.g.visible = true; root.localToWorld(q.g.position.set(0, -0.3, -3.4)); q.v.set(rnd(9, -9), rnd(9, 3), rnd(9, -9)); on.sound('blade'); }); } },
    // 천둥: 표시한 자리에 벼락을 부른다
    storm: { len: () => 3.3, go(hero) { on.sound('roar'); on.shake(0.4); const n = b.phase === 2 ? 11 : 7; during(0, 3.3, () => { orbit(hero, 22, 17, W); steer(W, 14); look(hero.chest, 4); b.mouth = 0.8; b.air = 1; }); for (let i = 0; i < n; i++) later(0.4 + i * 0.2, () => { const a = rnd(6.28), R = i % 3 ? rnd(10, 3) : 0, x = hero.pos.x + hero.vel.x * 0.5 + Math.cos(a) * R, z = hero.pos.z + hero.vel.z * 0.5 + Math.sin(a) * R, m = on.mark(x, z, 3.1, 1); later(b.t + 1, () => { on.free(m); on.zap(x, z, 3.2, 16); }); }); } },
  };
  MOVES.storm.len = () => 1.6 + (b.phase === 2 ? 11 : 7) * 0.2;
  function choose(hero) {
    if (b.force) return b.force; const p2 = b.phase === 2, set = (hero.under ? [['bite', 3], ['coil', 2.2], ['orbs', 2], ['rise', 1.2]] : hero.alt > 4.5 ? [['bite', 3], ['jet', 2.4], ['orbs', 1.8], ['rise', 2], ['storm', p2 ? 1.6 : 0]] : [['bite', 3], ['tail', 3], ['jet', 1.7], ['coil', b.count > 1 ? 1.8 : 0], ['rise', b.count > 2 ? 1.7 : 0], ['orbs', 1.5], ['storm', p2 ? 2 : 0]]).filter((m) => m[0] !== b.last);
    let q = Math.random() * set.reduce((a, m) => a + m[1], 0); for (const [n, w] of set) if ((q -= w) <= 0) return n; return set[0][0];
  }

  function update(dt, hero, t) {
    b.dt = dt; b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); const st = b.state, was = (s) => b.t >= s && b.t - dt < s; b.air = damp(b.air, b.phase === 2 && st !== 'down' ? 0.85 : hero.under && st !== 'sleep' ? 1 : 0, 1.6, dt); b.mouth = damp(b.mouth, 0.05 + 0.05 * Math.sin(t * 1.7), 4, dt);
    if (st === 'sleep') { T.set(Math.cos(t * 0.12) * 13, 5.2 + Math.sin(t * 0.6) * 1.2, -12 + Math.sin(t * 0.12) * 13); steer(T, 2.4, 2); look(hero.chest, 1.2); }
    else if (st === 'wake') {
      b.air = 1; b.wake = smooth(0.7, 1.4, b.t); if (was(0.55)) { on.splash(P.set(0, POND.water, -8).clone(), 4); on.shake(1); on.sound('leap'); } const k = smooth(0.2, 1.6, b.t), a = b.t * 1.5; T.set(Math.sin(a) * 7, lerp(-12, 15, k), -8 + Math.cos(a) * 7); P.copy(b.pos); b.pos.lerp(T, 1 - Math.exp(-7 * dt)); b.vel.copy(b.pos).sub(P).divideScalar(Math.max(dt, 0.001)).clampLength(0, 12); look(hero.chest, 4); if (was(1.7)) { on.sound('roar'); on.shake(0.9); on.wind(b.pos, 1.6); } if (b.t > 1.6 && b.t < 2.7) b.mouth = 1; if (b.t > 3.2) { go('idle'); b.next = 0.5; b.ang = Math.atan2(b.pos.z - hero.pos.z, b.pos.x - hero.pos.x); }
    } else if (st === 'turn') { b.air = 1; orbit(hero, 17, 20, W); steer(W, 18, 3); look(hero.chest, 3); if (was(0.9)) { on.sound('roar'); on.shake(1.2); on.wind(b.pos, 2.2); on.zap(b.pos.x, b.pos.z, 0, 0, b.pos); } if (b.t > 0.8 && b.t < 2) b.mouth = 1; if (b.t > 2.5) { go('idle'); b.next = 0.3; } }
    else if (st === 'down') { b.air = damp(b.air, 0, 3, dt); if (b.t <= dt + 1e-6) { P.copy(b.pos).sub(hero.pos).setY(0); const l = P.length() || 1; b.lay = V(hero.pos.x + (P.x / l) * Math.min(l, 13), 0, hero.pos.z + (P.z / l) * Math.min(l, 13)); b.lay.y = surf(b.lay.x, b.lay.z) + 1.5; if (hero.under) b.lay.y = Math.max(groundAt(b.lay.x, b.lay.z) + 1.6, hero.pos.y); } T.copy(b.lay); steer(T, 26, 4); b.pitch = damp(b.pitch, -0.1, 5, dt); b.mouth = 0.35; if (was(0.75)) on.thump(b.pos); b.poise = Math.max(0, POISE * (1 - b.t / 5.5)); if (b.t > 5.5) { b.poise = 0; go('idle'); b.next = 0.7; if (b.phase === 1 && b.hp < HP * 0.5) rage(); } }
    else if (st === 'idle') { orbit(hero, 20, b.phase === 2 ? 12 : 8, W); steer(W, b.pos.distanceTo(W) > 30 ? 36 : 12); look(hero.chest, 3.4); b.poise = Math.max(0, b.poise - 2.5 * dt); if (!hero.dead && b.t > b.next && b.pos.distanceTo(hero.pos) < 46) { const m = choose(hero); if (Math.random() < 0.4) b.spin *= -1; b.last = m; b.count++; go('move'); b.move = m; b.act.length = 0; b.cut = 0; MOVES[m].go(hero); b.len = MOVES[m].len(); } }
    else if (st === 'move') { let ran = false; for (const k of [...b.tasks]) if (b.state === 'move' && b.t >= k.at) { const i = b.tasks.indexOf(k); if (i >= 0) { b.tasks.splice(i, 1); k.f(); } } if (b.state === 'move') for (const a of [...b.act]) if (b.t >= a.from && b.t < a.to) { a.run(b.t); ran = true; if (b.state !== 'move') break; } if (!ran && b.state === 'move') { orbit(hero, 20, 9, W); steer(W, 14); look(hero.chest, 3); } if (b.state === 'move' && b.t > (b.cut || b.len)) { clear(); go('idle'); b.next = (b.phase === 2 ? 0.5 : 0.95) / (b.pace ?? 1); } }
    else if (st === 'die') { b.air = 1; const k = b.t; T.set(b.pos.x + Math.sin(k * 3) * 6, k < 1.5 ? 20 : -30, b.pos.z + Math.cos(k * 3) * 6); steer(T, k < 1.5 ? 12 : 26, 3); P.copy(b.pos).add(b.vel); look(P, 4); b.mouth = 1; if (k < 5 && Math.random() < dt * 40) on.petals(P.copy(body.P[Math.floor(rnd(N - 1))])); if (was(2.6)) on.splash(P.set(b.pos.x, surf(b.pos.x, b.pos.z), b.pos.z).clone(), 4); if (k > 6) root.visible = body.mesh.visible = fins.visible = false; }
    { const r = Math.hypot(b.pos.x, b.pos.z); if (r > CROSS - 6) { b.pos.x *= (CROSS - 6) / r; b.pos.z *= (CROSS - 6) / r; } if (!b.far && st !== 'die' && st !== 'wake' && !(st === 'move' && b.move === 'rise')) b.pos.y = Math.max(b.pos.y, groundAt(b.pos.x, b.pos.z) + 1.3); }

    // ---- 몸: 머리가 지나온 길 ----
    root.rotation.set(b.pitch, b.yaw, clamp(-b.vel.x * Math.cos(b.yaw) * 0.012 + b.vel.z * Math.sin(b.yaw) * 0.012, -0.4, 0.4), 'YXZ'); jaw.rotation.x = -b.mouth * 0.62; root.updateMatrixWorld(true);
    if (!trail.length || trail[0].distanceToSquared(b.pos) > 0.2) { const q = trail.length > 170 ? trail.pop() : V(); trail.unshift(q.copy(b.pos)); } back.set(0, -0.1, 1).applyQuaternion(root.quaternion);
    { let i = 0, acc = 0; Q.copy(b.pos); for (let n = 0; n < N; n++) {
      const s = (n / (N - 1)) * LEN; while (i < trail.length - 1) { const l = Q.distanceTo(trail[i]); if (acc + l >= s) break; acc += l; Q.copy(trail[i]); i++; } const l = Q.distanceTo(trail[i]) || 1, k = clamp((s - acc) / l), p = body.P[n].lerpVectors(Q, trail[i], k); const nk = Math.exp(-s / 3.6); P.copy(b.pos).addScaledVector(back, s + 0.9); p.lerp(P, nk);
      const e = smooth(5, 17, s) * (1 - b.air); if (e > 0) p.y = lerp(p.y, surf(p.x, p.z) - 0.2 + 2.1 * Math.sin(s * 0.36 - t * 1.5) - 3.5 * smooth(LEN * 0.72, LEN, s), e); const wv = smooth(3, 14, s) * b.air; p.x += Math.sin(s * 0.42 - t * 2.4) * 0.9 * wv; p.y += Math.cos(s * 0.36 - t * 2) * 0.9 * wv; if (b.air > 0.5 && !b.far && st !== 'die' && st !== 'wake' && b.move !== 'rise') p.y = Math.max(p.y, groundAt(p.x, p.z) + 0.8);
      const u = s / LEN; body.R[n] = (n === N - 1 ? 0.02 : 1) * lerp(1.05, 1.62, smooth(0, 0.28, u)) * (1 - smooth(0.42, 1, u) * 0.93);
    } } body.done();
    for (let i = 0; i < NF; i++) { const n = Math.min(N - 2, 2 + i * 2), u = body.up[n]; P.copy(body.P[n - 1]).sub(body.P[n + 1]).normalize(); M.makeBasis(body.side[n], u, S.crossVectors(body.side[n], u)); o.quaternion.setFromRotationMatrix(M); o.position.copy(body.P[n]).addScaledVector(u, body.R[n] * 0.85); o.scale.setScalar(body.R[n] * (0.75 + 0.12 * Math.sin(t * 3 - i * 0.6))); o.updateMatrix(); fins.setMatrixAt(i, o.matrix); }
    for (let i = 0; i < 8; i++) { const n = i < 6 ? N - 4 : 6, a = i < 6 ? (i / 5 - 0.5) * 2.4 : (i === 6 ? -1.9 : 1.9), u = body.up[n]; P.copy(body.P[n + 1]).sub(body.P[n - 1]).normalize(); if (i < 6) { S.copy(P).multiplyScalar(Math.cos(a)).addScaledVector(body.side[n], Math.sin(a)); } else S.copy(P).multiplyScalar(0.55).addScaledVector(body.side[n], Math.sign(a) * 0.9).normalize(); o.quaternion.setFromUnitVectors(UP, S); o.position.copy(body.P[n]); if (i >= 6) o.position.addScaledVector(body.side[n], Math.sign(a) * 0.9); o.scale.setScalar(i < 6 ? 1.25 : 1.9 + 0.2 * Math.sin(t * 3)); o.updateMatrix(); fins.setMatrixAt(NF + i, o.matrix); } fins.instanceMatrix.needsUpdate = true;
    W.copy(b.vel).multiplyScalar(-0.6).setY(1.5); for (const w of whisk) { root.localToWorld(P.set(w.s * 0.6, 0.15, -3.3)); T.set(0, 1, 0); w.r.update(P, T, W, Math.min(dt, 0.03)); }

    // ---- 물구슬 ----
    for (const q of orbs) if (q.on) {
      const p = q.g.position; q.t += dt; let gone = q.t > 8; if (q.back) { P.copy(b.pos).sub(p).normalize(); q.v.lerp(P.multiplyScalar(44), 1 - Math.exp(-8 * dt)); if (p.distanceTo(b.pos) < 3.6) { on.counter(p, 90, 5); gone = true; } } else { P.copy(hero.chest).sub(p); const l = P.length() || 1; P.multiplyScalar((9 + Math.min(5, q.t * 1.4)) / l); q.v.lerp(P, 1 - Math.exp(-(q.t < 0.8 ? 1 : 2.6) * dt)); if (l < 1.7) { const r = on.touch(10, p, { push: 5 }); if (r === 'parry') { q.back = true; q.t = 0; } else if (r === 'hit' || r === 'block') gone = true; } if (p.y < groundAt(p.x, p.z) + 0.4) gone = q.t > 0.8 || gone; }
      p.addScaledVector(q.v, dt); q.g.scale.setScalar(smooth(0, 0.3, q.t) * (1 + 0.1 * Math.sin(t * 9 + p.x))); if (Math.random() < 0.4) on.gleam(p, '#6fe0ee'); if (gone) { q.on = false; q.g.visible = false; on.splash(p, 0.5); }
    }
    // ---- 빛 ----
    const rg = b.phase === 2 ? 1 : 0, lit = Math.max(b.wake, 0) * (st === 'die' ? clamp(2 - b.t) : 1), pulse = 0.5 + 0.5 * Math.sin(t * (rg ? 7 : 2.4)); hot.set(rg ? '#ffd34a' : '#57f0d8'); eyeM.color.copy(idleC).lerp(hot, lit); halo.forEach((s, i) => { s.material.color.copy(hot); s.material.opacity = i < 2 ? lit * 0.6 : b.mouth > 0.4 ? (b.mouth - 0.4) * 0.9 : 0; s.scale.setScalar(i < 2 ? 2.8 : 5 + pulse); }); const hs = horns.scale.x; horns.scale.setScalar(damp(hs, rg ? 1.15 : 0.02, 2.4, dt)); horns.visible = hs > 0.04; for (const m of skins) m.emissive.setRGB(0.3 * b.flash + 0.03 * rg * pulse, 0.26 * b.flash + 0.05 * rg * pulse, 0.2 * b.flash + 0.05 * rg);
  }
  b.reset(1, 1); return b;
}
