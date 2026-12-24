// 사람 모습의 두 상대: 단풍골의 저승사자와, 여인으로 둔갑한 구미호. 몸은 Meshy로 만든 모델(models/)이고 뼈대로 움직인다. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { grand, dare } from './grand.js';
import { leash, clamp, lerp, damp, wrap, smooth, rnd, yawTo, groundAt, waterAt, toon, outline, ink, puppetry } from './util.js';
import { fuse, cyl, ball, box } from './folk.js';
import { nimbus, orbit, flames, sprout, horn, coat, cone, char } from './regalia.js';

const POISE = 100, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FWD = V(0, 0, -1);
const raw = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };

/** 구운 모델을 풀어 뼈대와 동작을 갖춘 몸으로 세운다. 키는 1로 맞춘다. */
async function embody(file, mat) {
  const D = (await import(`../models/${file}.js`)).default, g = new THREE.BufferGeometry(), q = raw(D.pos, Uint16Array), p = new Float32Array(D.n * 3), n = raw(D.nor, Int8Array), N = new Float32Array(D.n * 3), we = raw(D.we, Uint8Array); for (let i = 0; i < p.length; i++) { p[i] = D.lo[i % 3] + (q[i] / 65535) * (D.hi[i % 3] - D.lo[i % 3]); N[i] = n[i] / 127; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(raw(D.uv, Uint16Array), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(raw(D.jo, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(we, 4, true)); g.setIndex(new THREE.BufferAttribute(raw(D.idx, Uint16Array), 1));
  const bones = D.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; o.position.set(...b.t); o.quaternion.set(...b.q); o.scale.set(...b.s); return o; }); D.bones.forEach((b, i) => { if (b.p >= 0) bones[b.p].add(bones[i]); });
  const inv = bones.map((_, i) => new THREE.Matrix4().fromArray(D.inv, i * 16)), sk = new THREE.Skeleton(bones, inv), mesh = new THREE.SkinnedMesh(g, mat), rig = new THREE.Group(); rig.add(bones[0], mesh); mesh.bind(sk, new THREE.Matrix4()); mesh.castShadow = true; mesh.frustumCulled = false; mesh.normalizeSkinWeights();
  const line = new THREE.SkinnedMesh(g, ink(0.008)); line.bind(sk, mesh.bindMatrix); line.frustumCulled = false; rig.add(line); rig.rotation.y = Math.PI; rig.scale.setScalar(1 / D.hi[1]);
  const img = new Image(); img.src = D.img; await img.decode(); const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4; tex.needsUpdate = true; mat.map = tex; mat.needsUpdate = true;
  const mix = new THREE.AnimationMixer(rig), acts = {}, B = bones.length; for (const [name, c] of Object.entries(D.clips)) { const Q = raw(c.q, Int16Array), h = raw(c.h, Float32Array), T = Array.from({ length: c.f }, (_, i) => i / D.fps), tr = bones.map((b, i) => { const v = new Float32Array(c.f * 4); for (let f = 0; f < c.f; f++) for (let k = 0; k < 4; k++) v[f * 4 + k] = Q[(f * B + i) * 4 + k] / 32767; return new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, T, v); }), H = new Float32Array(h); if (name !== 'die') for (let f = 0; f < c.f; f++) { H[f * 3] = D.bones[0].t[0]; H[f * 3 + 2] = D.bones[0].t[2]; } tr.push(new THREE.VectorKeyframeTrack(`${bones[0].name}.position`, T, H)); const a = mix.clipAction(new THREE.AnimationClip(name, -1, tr)); a.clampWhenFinished = true; acts[name] = a; }
  return { rig, mesh, mix, acts, bone: (s) => bones.find((b) => b.name === s) };
}

const RED = '#ff2a2a', DEFS = {
  // ---- 저승사자: 검은 도포와 갓. 칼을 쓰다가, 노하면 큰 낫을 든다 ----
  yeo: {
    file: 'reaper', name: '저승사자', full: '단풍골 저승사자', hp: 11000, size: 4.4, big: 1.3, hot: '#8fb0ff', mad: RED, dart: '#ff5a4a', walk: 9, near: 7, blade: true, lines: { wake: '저승사자가 명부를 펼친다', rage: '저승사자가 큰 낫을 뽑았다', won: '저승사자가 명부를 덮고 돌아섰다', left: '저승사자의 기운이' },
    anim: { slash: [['combo', 0.8], ['combo', 1.55], ['combo', 2.25]], heavy: ['charge', 1.2], thrust: ['thrust', 0.75], cast: ['charge', 0.5], sky: ['combo', 0.4] },
    pool: (b, d, air, p2) => air ? [['volley', 3], ['vanish', 3], ['ring', 1.6]] : d > 22 ? [['thrust', 3], ['vanish', 2.6], ['volley', 2], ['graves', 2]] : [['slash', 3], ['vanish', 2], ['graves', 2], ['volley', 1.5], ['beat', 1.4], ['whirl', p2 ? 2.4 : 0], ['ring', p2 ? 1.6 : 0.6]],
    dress(body, B, glow) {
      const iron = '#dfe6ee', night = coat('#160204'), sword = new THREE.Group(), scythe = new THREE.Group(), hand = B.bone('RightHand'); for (const w of [sword, scythe]) { w.position.set(0, 0.09, 0.02); w.rotation.set(Math.PI / 2, 0, 0); hand.add(w); }
      const mesh = (into, list, m, line) => { const o = new THREE.Mesh(fuse(list), m); o.castShadow = true; into.add(o); if (line) outline(o, line); return o; };
      mesh(sword, [[cyl(0.016, 0.02, 0.26, 7), '#2a1a1c', [0, 0, 0]], [box(0.15, 0.02, 0.05), '#c9a24a', [0, 0.14, 0]], [box(0.045, 1.0, 0.014), iron, [0, 0.65, 0]], [cone(0.032, 0.14, 4).scale(1, 1, 0.3), iron, [0, 1.21, 0]]], coat('#101a30'), 0.008);
      mesh(scythe, [[cyl(0.022, 0.026, 2.1, 7), '#1c1216', [0, 0.35, 0]], [horn([[0, 1.36, 0], [0.34, 1.5, 0], [0.82, 1.32, 0], [1.12, 0.86, 0]], 0.13, 16).scale(1, 1, 0.22), '#ff5a4a'], [horn([[0, 1.36, 0], [-0.18, 1.46, 0], [-0.34, 1.7, 0]], 0.07).scale(1, 1, 0.4), '#1c1216'], [ball(0.06), '#c9a24a', [0, 1.38, 0]]], coat('#5a0608'), 0.01);
      const crown = sprout(B.bone('Head'), [-1, 1].map((s) => [[s * 0.1, 0.18, 0.0], fuse([[horn([[0, 0, 0], [s * 0.2, 0.1, -0.02], [s * 0.3, 0.3, -0.06], [s * 0.2, 0.46, -0.1]], 0.045), '#1a1014']])]), night, 0.008), spine = sprout(B.bone('Spine2'), [-2, -1, 0, 1, 2].flatMap((i) => [[[i * 0.1, 0.02, -0.14], fuse([[horn([[0, 0, 0], [i * 0.16, 0.24, -0.3], [i * 0.42, 0.62 - Math.abs(i) * 0.06, -0.42], [i * 0.62, 1.05 - Math.abs(i) * 0.16, -0.22]], 0.055), i % 2 ? '#e9e2d4' : '#1a1014']])]]), night, 0.008);
      const ring = nimbus(body, 0.78, [0, 0.72, 0.3], RED), souls = orbit(body, 6, new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshBasicMaterial({ color: '#bcd2ff' }), 0.62, 0.55, 0), fire = flames(body, [[0, 0.02, 0.1, 0.3], [0.2, 0.0, 0.05, 0.22, 0, -0.3], [-0.2, 0.0, 0.05, 0.22, 0, 0.3], [0, 0.0, 0.25, 0.26, 0.4, 0]], RED);
      return (t, k, wake, c) => { const f = smooth(0.4, 0.75, k); sword.scale.setScalar(Math.max(0.001, 1 - f)); scythe.scale.setScalar(Math.max(0.001, f)); crown(k); spine(k, (g, i) => { g.rotation.z = Math.sin(t * 2 + i) * 0.06; }); ring.material.opacity = wake * (0.12 + 0.5 * k); ring.material.color.copy(c); ring.rotation.z = -t * 0.4; souls.turn(t, 0.8 + k, (m) => { m.material.color.copy(c).lerp(new THREE.Color('#ffffff'), 0.4); }); souls.g.scale.setScalar(Math.max(0.01, wake)); fire(t, k * wake, c); };
    },
  },
  // ---- 구미호의 여인 모습: 노하면 꼬리 아홉이 돋고 떠오른다 ----
  gu: {
    file: 'gumiho', name: '구미호', full: '달고개의 여인', hp: 4600, size: 4.2, big: 1.35, hot: '#ff9a3c', mad: '#5fd8ff', dart: '#6fdcff', walk: 8, near: 15, lines: { wake: '눈밭의 여인이 돌아보며 웃는다', rage: '여인의 등 뒤로 꼬리 아홉이 돋았다', won: '', left: '구미호의 기운이' },
    anim: { slash: [['cast', 0.6], ['spell', 0.65], ['cast', 0.6]], heavy: ['cast', 0.6], thrust: ['spell', 1.7], cast: ['spell', 0.65], sky: ['spell', 1.7] },
    pool: (b, d, air, p2) => air ? [['fires', 3], ['vanish', 2.4], ['ring', 2]] : d < 9 ? [['slash', 3], ['beat', 2.2], ['vanish', 2], ['ring', 1.4]] : [['fires', 3], ['graves', 2.4], ['pearl', 2.2], ['ring', p2 ? 2.4 : 1.2], ['vanish', 2], ['thrust', 1.6]],
    dress(body, B, glow) {
      const night = coat('#061826'), tails = sprout(B.bone('Hips'), Array.from({ length: 9 }, (_, i) => { const a = (i - 4) / 4, s = Math.sin(a * 1.45), c = Math.cos(a * 1.2); return [[0, 0.05, -0.12], fuse([[horn([[0, 0, 0], [s * 0.3, 0.02 + c * 0.1, -0.4], [s * 0.85, 0.35 + c * 0.35, -0.72], [s * 1.35, 0.85 + c * 0.75, -0.62], [s * 1.5, 1.2 + c * 1.05, -0.3]], 0.15, 20), i % 2 ? '#e6f0ff' : '#ffffff'], [ball(0.07), '#59c8ff', [s * 1.5, 1.2 + c * 1.05, -0.3]]])]; }), night, 0.01);
      const crown = sprout(B.bone('Head'), [-1, 1].map((s) => [[s * 0.08, 0.24, 0.02], fuse([[horn([[0, 0, 0], [s * 0.14, 0.12, 0.0], [s * 0.2, 0.32, -0.04], [s * 0.1, 0.5, -0.06]], 0.03), '#0e1a2c']])]), night, 0.007), claw = [-1, 1].map((s) => sprout(B.bone(s < 0 ? 'RightHand' : 'LeftHand'), [-1, 0, 1].map((i) => [[i * 0.03, 0.1, 0], fuse([[horn([[0, 0, 0], [i * 0.03, 0.14, 0.02], [i * 0.04, 0.3, 0.1]], 0.018), '#bfefff']])]), coat('#1a4a66'), 0.005));
      const ring = nimbus(body, 0.85, [0, 0.78, 0.28], '#ffb06a'), wisp = new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), lights = orbit(body, 9, new THREE.IcosahedronGeometry(0.036, 1), wisp, 0.75, 0.5, 0), fire = flames(body, [[0, 0, 0.12, 0.34], [0.24, 0, 0, 0.24, 0, -0.35], [-0.24, 0, 0, 0.24, 0, 0.35], [0, 0, -0.2, 0.2, -0.3, 0]], '#59c8ff');
      return (t, k, wake, c) => { tails(k, (g, i) => { g.rotation.set(Math.sin(t * 1.6 + i) * 0.14, Math.sin(t * 1.1 + i * 1.7) * 0.14, Math.sin(t * 1.9 + i * 0.9) * 0.12); }); crown(k); claw.forEach((f) => f(k)); ring.material.opacity = wake * (0.18 + 0.4 * k); ring.material.color.copy(c); ring.rotation.z = t * 0.3; wisp.color.copy(c).lerp(new THREE.Color('#ffffff'), 0.5); lights.g.scale.setScalar(Math.max(0.01, wake)); lights.turn(t, 0.7 + k); fire(t, k * wake, c); };
    },
  },
};

/** 사람 모습의 보스. ex.last가 있으면 숨이 다했을 때 쓰러지는 대신 그것을 부른다. */
export function createSpirit(scene, on, glow, id, ex = {}) {
  const D = DEFS[id], HP = D.hp, root = new THREE.Group(), body = new THREE.Group(); scene.add(root); root.add(body); const skin = toon('#ffffff', { emissive: '#000000' }), burn = char(skin, id === 'yeo' ? 5 : 3.4), P = V(), Q = V(), W = V(), D1 = V(), hotC = new THREE.Color(D.hot), madC = new THREE.Color(D.mad), lit = new THREE.Color(), WHITE = new THREE.Color('#ffffff'), tint = new THREE.Color(id === 'gu' ? '#a9c4ff' : '#8a7f86');
  let M = null, wear = null, shown = false, playing = '', gait = 'idle', k2 = 0;
  const ready = () => { if (!b.loading) b.loading = embody(D.file, skin).then((m) => { M = m; body.add(m.rig); wear = D.dress(body, m, glow); playing = ''; }).catch(() => { b.loading = null; }); return b.loading; };
  /** 동작: key초의 순간이 at초 뒤에 오도록 맞춘다. */
  const play = (name, { key = 0, at = 0, rate = 1, loop = false, fade = 0.14 } = {}) => { if (!M || !M.acts[name]) return; if (loop && playing === name) return; const a = M.acts[name], old = M.acts[playing]; let from = key - at * rate; if (from < 0) { rate = at > 0.05 ? key / at : 1; from = 0; } a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); a.time = from; a.timeScale = rate; a.enabled = true; a.setEffectiveWeight(1); a.play(); if (old && old !== a) { old.enabled = true; a.crossFadeFrom(old, fade, false); } playing = name; };
  const move = (kind, at, i = 0, rate = 1.15) => { const e = D.anim[kind], [n, key] = Array.isArray(e[0]) ? e[i % e.length] : e; play(n, { key, at, rate }); };
  // 탄: 부적과 여우불
  const SH = 110, dartG = id === 'yeo' ? new THREE.BoxGeometry(0.62, 0.05, 1.25) : new THREE.IcosahedronGeometry(0.34, 1), core = new THREE.InstancedMesh(dartG, new THREE.MeshBasicMaterial({ color: id === 'yeo' ? '#ffe9b0' : '#eafaff' }), SH), aura = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: glow, color: D.dart, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }), SH); for (const m of [core, aura]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  const shots = Array.from({ length: SH }, () => ({ on: false, p: V(), v: V(), t: 0 })), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion();
  const pearl = new THREE.Group(); pearl.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: '#f2fdff' })), new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: D.dart, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }))); pearl.children[1].scale.set(7, 7, 1); pearl.visible = false; scene.add(pearl);

  const b = {
    id, name: D.name, full: D.full, max: HP, tough: POISE, eye: 5, human: true, thin: true, lines: D.lines, root, body, pos: root.position, yaw: Math.PI, hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1, flash: 0, wake: 0, spin: 1, tasks: [], act: [], last: '', alive: true, count: 0, far: false, shots, ready,
    get down() { return b.state === 'down'; }, get buried() { return Boolean(b.gone); }, get model() { return M; },
    show(v) { shown = v; root.visible = v && !b.gone; if (v) ready(); else wipe(); },
    reset(power, pace) { Object.assign(b, { hp: HP, poise: 0, phase: 1, state: 'sleep', t: 0, next: 1.2, flash: 0, wake: 0, power, pace, last: '', alive: true, yaw: Math.PI, count: 0, far: false, gone: false, spin: 1, lift: 0, liftTo: 0, base: 0, spinning: false, speed: 0 }); b.tasks.length = b.act.length = 0; b.pos.set(0, groundAt(0, 0), 0); k2 = 0; playing = ''; wipe(); if (M) M.mix.stopAllAction(); if (shown) b.show(true); },
    aim: (o) => o.set(b.pos.x, b.pos.y + tall() * 0.56, b.pos.z), head: (o) => o.set(b.pos.x, b.pos.y + tall() * 0.88, b.pos.z),
    reach(p, pad = 1.5) { if (b.gone) return false; const y = p.y - b.pos.y; return Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < 1.5 + pad * 0.7 && y > -1.5 && y < tall() + pad * 0.7; },
    graze(a, c) { for (let i = 0; i <= 30; i++) { P.copy(a).lerp(c, i / 30); if (b.reach(P, 0.9)) return P.clone(); } return null; },
    spot(from, k = 1) { b.aim(Q); P.copy(from).sub(Q).setY(0).normalize(); return V(Q.x + P.x * 0.7 + rnd(k, -k) * 0.3, Q.y + rnd(1.1, -1), Q.z + P.z * 0.7 + rnd(k, -k) * 0.3); },
    hurt(dmg, poise) {
      if (!b.alive || b.gone || ['sleep', 'wake', 'turn', 'burst'].includes(b.state)) return 0; const d = dmg * (b.down ? 2.2 : 1); b.flash = 1; if (b.puppet) { b.puppet(dmg, poise); return d; } b.hp = Math.max(0, b.hp - d);
      if (b.hp <= 0) { clear(); wipe(); if (ex.last) { b.hp = 1; go('burst'); ex.last(false); return d; } b.alive = false; go('die'); on.fell(); return d; } if (!b.down) { b.poise = Math.min(POISE, b.poise + poise); if (b.poise >= POISE) { clear(); go('down'); on.broken(); } }
      if (b.phase === 1 && b.hp < HP * 0.5 && !b.down) rage(); return d;
    },
    swat(x, z, r, y = 0) { for (const q of shots) if (q.on && !q.back && q.home && q.t > 0.5 && Math.hypot(q.p.x - x, q.p.z - z) < r + 1 && Math.abs(q.p.y - y) < r + 6) { q.on = false; on.popped(q.p, false); } },
    start() { go('wake'); on.wake(); }, update,
  };
  const tall = () => D.size * lerp(1, D.big, k2), go = (s) => { b.state = s; b.t = 0; b.beat = (b.beat ?? 0) + 1; }, rage = () => { b.phase = 2; clear(); go('turn'); on.rage(); }, wipe = () => { for (const q of shots) q.on = false; core.visible = aura.visible = false; pearl.visible = false; }, appear = () => { b.gone = false; root.visible = shown; };
  const clear = () => { b.tasks.length = b.act.length = 0; b.far = false; b.liftTo = 0; b.spinning = false; pearl.visible = false; if (b.gone) appear(); on.unmark(); for (const q of shots) if (q.hold) q.on = false; };
  const later = (at, f) => b.tasks.push({ at, f }), during = (from, to, run) => b.act.push({ from, to, run }), quick = () => (b.phase === 2 ? 0.86 : 1) / (b.pace ?? 1), flat = (h) => Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
  const keepIn = (p) => leash(p, 7), face = (h, rate = 9) => { b.yaw += wrap(yawTo(h.pos.x - b.pos.x, h.pos.z - b.pos.z) - b.yaw) * (1 - Math.exp(-rate * b.dt)); }, step = (h, v, keep = 2.6) => { const d = flat(h) || 1; if (d > keep) { const s = Math.min(v * b.dt, d - keep); b.pos.x += ((h.pos.x - b.pos.x) / d) * s; b.pos.z += ((h.pos.z - b.pos.z) / d) * s; keepIn(b.pos); } };
  const lunge = (dmg, r, push = 12, arc = 0.1) => { const me = b.me; b.aim(Q); D1.set(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)); P.copy(me.chest).sub(Q); const y = Math.abs(P.y), l = Math.hypot(P.x, P.z) || 1; if (l > r * (tall() / D.size) || y > 5 || (l > 2.4 && (P.x * D1.x + P.z * D1.z) / l < arc)) return 'far'; const k = on.touch(dmg, b.pos, { push }); if (k === 'parry') b.next = 1.1; return k; };
  const fire = (from, dir, sp, o = {}) => { const q = shots.find((s) => !s.on); if (!q) return null; Object.assign(q, { on: true, t: 0, life: 3.6, home: false, dmg: 9, back: false, hold: null, big: 1 }, o); q.p.copy(from); q.v.copy(dir).normalize().multiplyScalar(sp); return q; };
  const cry = () => on.glint(b.head(V()));

  const MOVES = {
    // 이어 베기: 다가서며 세 번. 노하면 칼바람이 날아간다
    slash: { len: () => 0.62 * quick() + (b.phase === 2 ? 4 : 3) * 0.66 + 0.7, go(hero) { const w = 0.62 * quick(), n = b.phase === 2 ? 4 : 3; for (let i = 0; i < n; i++) { const t0 = w + i * 0.66; later(Math.max(0, t0 - 0.42), () => move('slash', Math.min(t0, 0.42), i, 1.3)); during(t0 - 0.6, t0 - 0.06, () => { face(hero, 14); step(hero, 21); }); later(t0 - 0.3, cry); later(t0, () => { on.sound('slash'); on.trail2?.(b, i); lunge(17, 6.2); if (b.phase === 2) { b.aim(Q); D1.copy(b.me.chest).sub(Q); for (const s of [-0.22, 0, 0.22]) { W.copy(D1).applyAxisAngle(V(0, 1, 0), s); fire(Q, W, 27, { life: 1.6, dmg: 8 }); } } }); } } },
    // 꿰뚫기: 붉은 길을 그리고 한 번에 지나간다
    thrust: { len: () => (0.95 * quick() + 0.55) * (b.phase === 2 ? 3 : 2) + 0.6, go(hero) { const w = 0.95 * quick(), n = b.phase === 2 ? 3 : 2; for (let i = 0; i < n; i++) { const t0 = i * (w + 0.55), A = V(), C = V(); let ms = [], hit = false, set = false; later(t0 + w - 0.45, () => move('thrust', 0.45)); during(t0, t0 + w, (t) => { if (t < t0 + w * 0.55) face(hero, 12); else if (!set) { set = true; const l = clamp(flat(hero) + 11, 15, 46); A.copy(b.pos); keepIn(C.set(A.x - Math.sin(b.yaw) * l, 0, A.z - Math.cos(b.yaw) * l)); const m = Math.max(3, Math.round(l / 5)); for (let j = 1; j <= m; j++) ms.push(on.mark(lerp(A.x, C.x, j / m), lerp(A.z, C.z, j / m), 2.8, w * 0.45 + (j / m) * 0.25)); } }); later(t0 + w - 0.3, cry); later(t0 + w, () => on.sound('sweep')); during(t0 + w, t0 + w + 0.3, (t) => { const k = clamp((t - t0 - w) / 0.28); b.pos.x = lerp(A.x, C.x, k); b.pos.z = lerp(A.z, C.z, k); on.gleam(b.aim(P), D.mad); if (!hit && b.reach(b.me.chest, 2.2)) { hit = true; on.touch(20, P.copy(b.pos), { push: 14 }); } }); later(t0 + w + 0.34, () => ms.forEach((m) => on.free(m))); } } },
    // 귀신걸음: 흩어졌다가 등 뒤에서 내려친다
    vanish: { len: () => (0.55 + 0.72 * quick() + 0.35) * (b.phase === 2 ? 3 : 2) + 0.7, go(hero) { const w = 0.72 * quick(), one = 0.55 + w + 0.35, n = b.phase === 2 ? 3 : 2; for (let i = 0; i < n; i++) { const t0 = i * one, a = rnd(0.8, -0.8) + (i % 2 ? 1.6 : 0); later(t0 + 0.02, () => { on.puff(b.aim(V())); b.gone = true; b.far = true; root.visible = false; }); later(t0 + 0.55, () => { const y = hero.yaw + a; keepIn(P.set(hero.pos.x + Math.sin(y) * 4.4, 0, hero.pos.z + Math.cos(y) * 4.4)); b.pos.x = P.x; b.pos.z = P.z; b.base = groundAt(P.x, P.z); b.lift = b.liftTo = clamp(hero.pos.y - b.base, 0, 40); b.pos.y = b.base + b.lift; b.yaw = yawTo(hero.pos.x - P.x, hero.pos.z - P.z); appear(); b.far = false; on.puff(b.aim(V())); move('heavy', w); }); during(t0 + 0.55, t0 + 0.55 + w * 0.7, () => { face(hero, 10); step(hero, 6, 3.4); }); later(t0 + 0.55 + w - 0.3, cry); later(t0 + 0.55 + w, () => { on.sound('slash'); lunge(20, 6.6, 14); b.liftTo = 0; }); } } },
    // 부적(여우불) 던지기: 저승사자는 곧은 부채, 구미호는 쫓아오는 불
    volley: { len: () => 0.75 * quick() + (b.phase === 2 ? 4 : 3) * 0.42 + 0.6, go(hero) { const w = 0.75 * quick(), n = b.phase === 2 ? 4 : 3; during(0, w + n * 0.42, () => face(hero, 8)); later(w - 0.3, cry); for (let i = 0; i < n; i++) { const at = w + i * 0.42; later(at - 0.34, () => move('slash', 0.34, i, 1.4)); later(at, () => { on.sound('slash'); b.aim(Q); D1.copy(hero.chest).addScaledVector(hero.vel, Q.distanceTo(hero.chest) / 34 * 0.6).sub(Q); const k = i % 2 ? 6 : 5; for (let j = 0; j < k; j++) { W.copy(D1).applyAxisAngle(V(0, 1, 0), (j - (k - 1) / 2) * 0.15); fire(Q, W, 33, { life: 2.2 }); } }); } } },
    fires: { len: () => 0.9 * quick() + 1.4, go(hero) { const w = 0.9 * quick(), n = b.phase === 2 ? 9 : 6; move('cast', w); on.sound('array'); during(0, w + 0.6, () => face(hero, 5)); for (let i = 0; i < n; i++) { const a = lerp(-1.4, 1.4, i / (n - 1)); later(0.1 + i * 0.05, () => fire(b.aim(Q), FWD, 0.01, { hold: a, home: true, life: 6.5, dmg: 10, big: 1.25 })); } later(w - 0.25, cry); later(w, () => { for (const q of shots) if (q.on && q.hold !== null) { q.hold = null; q.t = 0; q.v.set(rnd(8, -8), rnd(8, 4), rnd(8, -8)); } on.sound('sweep'); }); } },
    // 망자의 손: 발밑이 붉어졌다가 솟는다
    graves: { len: () => 0.85 * quick() + (b.phase === 2 ? 8 : 5) * 0.3 + 0.7, go(hero) { const w = 0.85 * quick(), n = b.phase === 2 ? 8 : 5; move('cast', w); during(0, w + n * 0.3, () => face(hero, 4)); for (let i = 0; i < n; i++) { let m = null; later(i * 0.3, () => { m = on.mark(hero.pos.x + hero.vel.x * 0.4, hero.pos.z + hero.vel.z * 0.4, 3.3, w); }); later(i * 0.3 + w, () => { on.free(m); on.stab(m.x, m.z); on.pillar?.(m.x, m.z, D.mad); const me = b.me; if (Math.hypot(me.pos.x - m.x, me.pos.z - m.z) < 3.4 && me.alt < 6) on.touch(14, P.set(m.x, 0, m.z), { push: 7 }); }); } } },
    // 울림: 뛰어넘는 고리
    beat: { len: () => 0.8 * quick() + (b.phase === 2 ? 4 : 3) * 0.85 + 0.4, go() { const w = 0.8 * quick(), n = b.phase === 2 ? 4 : 3; for (let i = 0; i < n; i++) { const at = w + i * 0.85; later(at - 0.5, () => { move('heavy', 0.5); b.liftTo = 1.6; }); later(at - 0.08, () => { b.liftTo = 0; }); later(at, () => on.beat(V(b.pos.x, 0, b.pos.z), i)); } } },
    // 만다라: 사방으로 돌며 뿌린다
    ring: { len: () => 0.8 * quick() + 2.4, go(hero) { const w = 0.8 * quick(), arms = b.phase === 2 ? 4 : 3; move('sky', w); later(w - 0.3, cry); during(0, w + 1.9, () => { b.liftTo = 1.6; }); let k = 0; during(w, w + 1.8, (t) => { while (k < (t - w) * 13) { const a = k * 0.37; if (k % 4 === 0) on.sound('sweep'); b.aim(Q); const d = Math.max(7, flat(hero)); for (let j = 0; j < arms; j++) { const u = a + (j / arms) * 6.283; fire(Q, W.set(Math.cos(u), clamp((hero.chest.y - Q.y) / d, -1.2, 1.2), Math.sin(u)), 15, { life: 2.3, dmg: 8 }); } k++; } }); later(w + 1.9, () => { b.liftTo = 0; }); } },
    // 낫바람: 빙빙 돌며 끌어당긴다
    whirl: { len: () => 0.9 * quick() + 3.1, go(hero) { const w = 0.9 * quick(); let tick = 0; move('heavy', w); on.sound('charge'); later(w - 0.3, cry); during(w, w + 2.3, () => { b.spinning = true; b.yaw += b.dt * 17; step(hero, 11, 0.5); on.pull(b.pos, 17, 7 * b.dt); on.swirl(b.pos, 7); tick -= b.dt; if (tick <= 0) { tick = 0.38; on.sound('slash'); const me = b.me; if (Math.hypot(me.pos.x - b.pos.x, me.pos.z - b.pos.z) < 6 && Math.abs(me.pos.y - b.pos.y) < 4.5) on.touch(11, b.pos, { push: 9 }); } }); later(w + 2.32, () => { b.spinning = false; }); } },
    // 여우구슬: 하늘에 띄운 구슬이 표시한 자리로 떨어진다
    pearl: { len: () => (1.15 * quick() + 0.5) * (b.phase === 2 ? 2 : 1) + 0.8, go(hero) { const w = 1.15 * quick(), n = b.phase === 2 ? 2 : 1; for (let i = 0; i < n; i++) { const t0 = i * (w + 0.5); let m = null; later(t0, () => { move('sky', w); on.sound('charge'); m = on.mark(hero.pos.x, hero.pos.z, 7.6, w); pearl.visible = true; b.head(pearl.position); }); during(t0, t0 + w - 0.28, (t) => { const k = (t - t0) / w; if (k < 0.62) { m.x = damp(m.x, hero.pos.x, 7, b.dt); m.z = damp(m.z, hero.pos.z, 7, b.dt); } face(hero, 6); b.head(P).setY(P.y + 5 + 5 * k); pearl.position.lerp(P, 0.2); pearl.scale.setScalar(0.4 + 1.5 * k); }); later(t0 + w - 0.3, cry); during(t0 + w - 0.28, t0 + w, (t) => { pearl.position.lerp(P.set(m.x, groundAt(m.x, m.z), m.z), 0.35); }); later(t0 + w, () => { pearl.visible = false; on.free(m); on.impact(V(m.x, 0, m.z), 7.6, 24, { big: true }); }); } } },
  };
  function choose(hero) { if (b.force) return b.force; const g = dare(id === 'gu' ? 'gu' : 'yeo', b, hero); if (g) return g; const set = D.pool(b, flat(hero), hero.alt > 5, b.phase === 2).filter((m) => m[0] !== b.last && m[1] > 0); let q = Math.random() * set.reduce((a, m) => a + m[1], 0); for (const [n, w] of set) if ((q -= w) <= 0) return n; return set[0][0]; }
  const act = (k, a, e, hero) => { if (k === 'stay') { during(a, e, () => face(hero, 5)); return; } if (k === 'raise') later(a, () => move('cast', e - a)); if (k === 'slam') later(Math.max(0, a - 0.4), () => move('heavy', 0.4)); if (k === 'roar') { later(a + 0.05, () => move('sky', 0.7)); during(a, e, () => { b.liftTo = 1.6; }); later(e, () => { b.liftTo = 0; }); } };
  Object.assign(MOVES, grand(id === 'gu' ? 'gu' : 'yeo', { b, on, later, during, quick, act }));
  const launch = puppetry(b, { on, go, clear, moves: MOVES });

  function update(dt, hero, t, me = hero) {
    b.dt = dt; b.me = me; b.t += dt; b.flash = Math.max(0, b.flash - dt * 6); const st = b.state, was = (s) => b.t >= s && b.t - dt < s; let want = 'idle', pace = 0;
    if (st === 'sleep') face(hero, 0.6);
    else if (st === 'wake') { b.wake = smooth(0.4, 1.4, b.t); face(hero, 3); if (was(0.9)) { move('sky', 0.7); on.sound('charge'); } if (was(1.6)) { on.sound('roar'); on.shake(0.7); on.wind(b.pos, 1.5); } if (b.t > 2.8) { go('idle'); b.next = 0.5; } want = b.t > 0.9 ? '' : 'idle'; }
    else if (st === 'turn') { b.liftTo = b.t < 1.9 ? 3 : 0; if (was(0.05)) move('sky', 0.9); if (was(0.9)) { on.sound('roar'); on.shake(1.1); on.wind(b.pos, 2.2); on.thump(b.pos); } want = ''; if (b.t > 2.3) { go('idle'); b.next = 0.3; } }
    else if (st === 'burst') { b.liftTo = 5; face(hero, 2); want = ''; if (was(0.05)) { move('sky', 1.2); on.sound('charge'); } if (Math.random() < 0.7) { b.aim(P); P.x += rnd(3, -3); P.y += rnd(3, -3); P.z += rnd(3, -3); on.gleam(P, D.mad); } if (Math.random() < 0.3) on.petals(b.pos); if (b.t > 1.7) ex.last?.(true); if (b.state !== 'burst') return; }
    else if (st === 'down') { b.liftTo = 0; if (was(0.02)) play('die', { rate: 1.3, fade: 0.1 }); if (was(4.6)) play('idle', { loop: true, fade: 0.7 }); want = b.t > 4.6 ? 'idle' : ''; b.poise = Math.max(0, POISE * (1 - b.t / 5.5)); if (b.t > 5.5) { b.poise = 0; go('idle'); b.next = 0.7; if (b.phase === 1 && b.hp < HP * 0.5 && !b.puppet) rage(); } }
    else if (st === 'idle') {
      face(hero, 6); b.poise = Math.max(0, b.poise - 2.5 * dt); const d = flat(hero); if (!hero.dead) { const v = D.walk * (b.phase === 2 ? 1.25 : 1) * (d > 30 ? 2 : 1); if (d > D.near + 3) { step(hero, v, D.near); pace = v; want = 'run'; } else { const s = Math.sin(t * 0.5) > 0 ? 1 : -1; b.pos.x += Math.cos(b.yaw) * s * 2.6 * dt; b.pos.z -= Math.sin(b.yaw) * s * 2.6 * dt; if (d < D.near - 4) { b.pos.x += Math.sin(b.yaw) * 5 * dt; b.pos.z += Math.cos(b.yaw) * 5 * dt; } keepIn(b.pos); } }
      if (!b.puppet && !hero.dead && b.t > b.next) launch(choose(hero), hero);
    } else if (st === 'move') {
      want = ''; for (const k of [...b.tasks]) if (b.state === 'move' && b.t >= k.at) { const i = b.tasks.indexOf(k); if (i >= 0) { b.tasks.splice(i, 1); k.f(); } } if (b.state === 'move') for (const a of [...b.act]) if (b.t >= a.from && b.t < a.to) { a.run(b.t); if (b.state !== 'move') break; }
      if (b.state === 'move' && b.t > b.len) { clear(); go('idle'); b.next = (b.phase === 2 ? 0.7 : 1.1) / (b.pace ?? 1); }
    } else if (st === 'die') { want = ''; b.liftTo = 0; if (M && playing !== 'die') play('die', { rate: 0.9 }); if (b.t < 4) on.petals(b.pos); if (b.t > 2.6 && b.t < 8 && Math.random() < 0.5) on.gleam(b.aim(P), D.mad); }
    if (want) { if (want === 'run' && b.phase === 2) want = 'idle'; if (gait !== want || (playing !== want && M && (!M.acts[playing]?.isRunning() || want !== 'idle'))) play(want, { loop: true, fade: 0.22, rate: want === 'run' ? pace / 8 : 1 }); gait = want; } else gait = '';

    // ---- 몸 ----
    k2 = clamp(k2 + (b.phase === 2 && b.alive ? dt / 1.4 : -dt)); const hover = b.phase === 2 && !b.down && st !== 'die' ? 0.9 + 0.3 * Math.sin(t * 1.8) : 0; b.lift = damp(b.lift, b.liftTo + hover, b.down || st === 'die' ? 9 : 5, dt); b.base = damp(b.base, Math.max(groundAt(b.pos.x, b.pos.z), waterAt(b.pos.x, b.pos.z)), 12, dt); b.pos.y = b.base + b.lift; root.rotation.y = b.yaw;
    const lean = want === 'run' || pace ? -0.12 : 0; body.rotation.x = damp(body.rotation.x, lean, 6, dt); body.scale.setScalar(tall() * (st === 'turn' ? 1 + 0.02 * Math.sin(t * 45) : 1)); if (M) M.mix.update(dt * (b.cold > 0 ? 0.6 : 1)); lit.copy(hotC).lerp(madC, k2); const on1 = b.wake * (b.alive ? 1 : clamp(1.5 - b.t)), pulse = 0.5 + 0.5 * Math.sin(t * 5);
    skin.color.copy(WHITE).lerp(tint, k2 * 0.7); skin.emissive.setRGB(0.76 * b.flash + lit.r * 0.07 * k2 * pulse, 0.65 * b.flash + lit.g * 0.07 * k2 * pulse, 0.57 * b.flash + lit.b * 0.07 * k2 * pulse); burn.k.value = k2 * (id === 'yeo' ? 0.8 : 0.42); burn.c.value.copy(lit).multiplyScalar(0.55 + 0.3 * pulse); wear?.(t, k2, on1, lit); if (k2 > 0.5 && b.alive && !b.gone && Math.random() < 0.6) { b.aim(P); P.x += rnd(1.4, -1.4); P.z += rnd(1.4, -1.4); P.y += rnd(1.6, -2); on.gleam(P, D.mad); }
    fly(dt, hero, me);
  }
  function fly(dt, hero, me) {
    let live = 0; const eye = on.eye?.() ?? qt; for (const q of shots) { if (!q.on) continue; q.t += dt; const p = q.p; if (q.hold !== null) { b.aim(P); const c = Math.cos(b.yaw), n = Math.sin(b.yaw), x = Math.sin(q.hold) * 3.6; W.set(P.x + x * c, P.y + 0.8 + Math.cos(q.hold) * 2.8, P.z - x * n); p.lerp(W, 1 - Math.exp(-9 * dt)); }
      else {
        let end = q.t > q.life; if (q.back) { b.aim(P).sub(p).normalize(); q.v.lerp(P.multiplyScalar(50), 1 - Math.exp(-9 * dt)); if (on.counter(p, 95, 6)) end = true; }
        else { if (q.home) { P.copy(me.chest).sub(p); const l = P.length() || 1; P.multiplyScalar((9 + Math.min(4.5, q.t * 1.3)) / l); q.v.lerp(P, 1 - Math.exp(-(q.t < 0.6 ? 1 : 2.4) * dt)); } if (p.distanceTo(me.chest) < 1.35) { const r = on.touch(q.dmg, P.copy(p).sub(q.v), { push: 5 }); if (r === 'parry') { q.back = true; q.t = 0; } else if (r === 'hit' || r === 'block') end = true; } if (p.y < groundAt(p.x, p.z) + 0.1 && q.t > 0.35) { on.tick(p); end = true; } }
        p.addScaledVector(q.v, dt); if (end) { q.on = false; continue; } }
      core.setMatrixAt(live, m4.compose(p, qt.setFromUnitVectors(FWD, P.copy(q.v).normalize()), W.setScalar(q.big))); aura.setMatrixAt(live, m4.compose(p, eye, W.setScalar(q.big))); live++; }
    core.visible = aura.visible = live > 0; core.count = aura.count = live; core.instanceMatrix.needsUpdate = aura.instanceMatrix.needsUpdate = true;
  }
  b.pos.thin = true; b.reset(1, 1); return b;
}

/** 구미호: 여인, 꼬리 돋은 여인, 거대한 여우. 앞의 둘은 사람 모습이 맡고 마지막은 짐승이 맡는다. 바깥에서는 한 상대로 보인다. */
export function createGumiho(scene, on, glow, beast) {
  let cur = null, shown = false, me = null; const human = createSpirit(scene, on, glow, 'gu', { last: (now) => { if (now) become(); } }), fox = beast; cur = human;
  const become = (quiet = false, hp = fox.max) => { const o = human; fox.reset(o.power, o.pace); fox.pos.set(o.pos.x, 0, o.pos.z); fox.yaw = o.yaw; fox.puppet = o.puppet; fox.cold = 0; fox.beat = (o.beat ?? 0) + 1; fox.hp = hp; fox.phase = 2; o.show(false); cur = fox; fox.show(shown); if (!quiet) { on.puff(fox.aim(V())); fox.burst(); } };
  const face = {
    human, fox, max: human.max + fox.max, id: 'gu', get now() { return cur; }, get grand() { return cur === fox; },
    get hp() { return cur === human ? (human.alive ? fox.max + human.hp : 0) : fox.hp; }, set hp(v) { if (cur === fox) fox.hp = Math.min(v, fox.max); else if (v > fox.max) human.hp = v - fox.max; else if (human.state === 'sleep') become(true, v); else human.hp = 1; },
    get phase() { return cur === fox ? 3 : human.phase; }, set phase(v) { cur.phase = Math.min(2, v); }, get puppet() { return cur.puppet; }, set puppet(f) { human.puppet = fox.puppet = f; }, get lines() { return cur === fox ? fox.lines : human.lines; },
    show(v) { shown = v; cur.show(v); (cur === fox ? human : fox).show(false); }, reset(p, q) { human.reset(p, q); fox.reset(p, q); fox.show(false); cur = human; if (shown) human.show(true); },
    obey(o, h) { if (o.ph === 3 && cur === human) become(o.s === 'sleep'); cur.obey({ ...o, ph: Math.min(2, o.ph) }, h); },
  };
  return new Proxy(face, { get: (o, k) => (k in o ? o[k] : cur[k]), set: (o, k, v) => { if (k in o) o[k] = v; else cur[k] = v; return true; }, has: (o, k) => k in o || k in cur });
}
