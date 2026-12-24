// 보스를 만나기 전의 적들: 산채마다 졸개와 던지는 놈이 무리 짓고, 두 곳에는 두목이 있다. 산채를 비우면 보스의 흔적을 하나 알게 된다.
// 하나하나가 보스와 같은 꼴(aim, reach, graze, spot, hurt)을 갖추어서, 모든 무기와 무공이 그대로 통한다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, wrap, yawTo, rnd, smooth, groundAt, waterAt, toon, outline } from './util.js';
import { fuse, cyl, ball, box } from './folk.js';
import { PLAN } from './wilds.js';

/** 땅마다 다른 무리. names는 졸개, 던지는 놈, 두목. ball은 던지는 것의 빛깔. */
export const GANGS = {
  cheon: { camp: '산적 산채', names: ['산적 졸개', '산적 투척꾼', '산적 두령'], skin: '#d9a37c', top: ['#7a5a3a', '#5f6a4a', '#8c2f26'], low: '#3f352c', head: 'band', arm: 'blade', ball: '#ffb45a' },
  yeo: { camp: '도깨비 굴', names: ['외뿔 도깨비', '불놀이 도깨비', '도깨비 대장'], skin: '#c4543c', top: ['#6b4a2c', '#5a3a5e', '#d08a2c'], low: '#4a3424', head: 'horn', arm: 'club', ball: '#6fd0ff' },
  yong: { camp: '물귀신 소굴', names: ['물귀신', '먹물 귀신', '자라 장군'], skin: '#a9d2cc', top: ['#e3ece8', '#46707c', '#3f6a4c'], low: '#5f8f94', head: 'hair', arm: 'claw', ball: '#7ff0e0' },
  bul: { camp: '버려진 대장간', names: ['쇠 병정', '불덩이 병정', '쇠갑 장수'], skin: '#6d737c', top: ['#565b64', '#7a4a34', '#8c6a34'], low: '#3a3d44', head: 'pot', arm: 'hammer', ball: '#ff7a2e' },
  gu: { camp: '얼어붙은 무덤', names: ['강시', '여우불 강시', '강시 대장'], skin: '#a8bcae', top: ['#2f3a5c', '#5a3a6c', '#7a2434'], low: '#22283c', head: 'seal', arm: 'claw', ball: '#8fd0ff' },
  san: { camp: '두억시니 소굴', names: ['두억시니', '돌팔매 두억시니', '두억시니 우두머리'], skin: '#7f9a72', top: ['#7a6a4c', '#5c6b52', '#a0502c'], low: '#4a4234', head: 'horn', arm: 'club', ball: '#e0b060' },
  dok: { camp: '도깨비 장터', names: ['꼬마 도깨비', '불씨 도깨비', '도깨비 씨름꾼'], skin: '#4f7fb0', top: ['#6a4a8c', '#2f6a68', '#c88a2c'], low: '#2c2440', head: 'horn', arm: 'club', ball: '#6fffe0' },
  sa: { camp: '모래 도적 소굴', names: ['모래 도적', '독단지 도적', '도적 떼 두목'], skin: '#b07a4c', top: ['#e4d2a4', '#8a9a3c', '#a83a22'], low: '#7a5a38', head: 'veil', arm: 'blade', ball: '#c8f03a' },
  noe: { camp: '벼락 제단', names: ['천둥 무당', '번개 부리는 자', '벼락 장수'], skin: '#8f9ab4', top: ['#2c3a64', '#4a4a7c', '#c8a02c'], low: '#1c2234', head: 'crest', arm: 'claw', ball: '#ffe45a' },
};
const cone_ = (r, h, n) => new THREE.ConeGeometry(r, h, n);
const HP = [170, 120, 1150], TOUGH = [3.2, 2.4, 42], SPEED = [6.4, 5.2, 5.6], SIZE = [1, 0.96, 1.62], V = () => new THREE.Vector3();
const cache = new Map();
/** 무리의 몸: 몸통, 오른팔(무기까지), 다리. 한 번 만든 모양은 함께 쓴다. */
function build(id, rank) {
  const key = id + rank; if (cache.has(key)) return cache.get(key); const G = GANGS[id], top = G.top[rank], S = G.skin, dark = '#1f1c20', steel = '#c9d0d6', boss = rank === 2;
  const body = [[cyl(0.24, 0.3, 0.34, 10), G.low, [0, 0.86, 0]], [cyl(0.32, 0.23, 0.56, 11), top, [0, 1.25, 0]], [ball(0.27, 1.25, 0.55, 0.85), top, [0, 1.5, 0]], [cyl(0.28, 0.28, 0.09, 12), dark, [0, 1.0, 0]], [cyl(0.08, 0.09, 0.14, 7), S, [0, 1.64, 0]], [ball(0.19, 0.98, 1.05, 1), S, [0, 1.83, 0]], [cyl(0.075, 0.1, 0.52, 8), top, [-0.37, 1.28, -0.06], [0.35, 0, -0.3]], [ball(0.075), S, [-0.46, 1.03, -0.16]]], glow = id === 'bul' ? '#ff9a3a' : id === 'yeo' ? '#ffe04a' : id === 'yong' ? '#dffff8' : id === 'gu' ? '#ff5a4a' : id === 'dok' ? '#7dffe0' : id === 'noe' ? '#ffe45a' : dark;
  for (const s of [-1, 1]) { body.push([ball(0.034, 1, 1, 0.6), glow, [s * 0.075, 1.85, -0.175]], [box(0.1, 0.022, 0.03), dark, [s * 0.075, 1.91, -0.18], [0, 0, s * 0.35]]); if (boss) body.push([ball(0.2, 1.1, 0.7, 1), id === 'yong' ? '#6d8a54' : steel, [s * 0.36, 1.56, 0]]); }
  if (G.head === 'band') body.push([new THREE.SphereGeometry(0.2, 12, 8, 0, 6.29, 0, 1.5), dark, [0, 1.86, 0.02]], [cyl(0.2, 0.2, 0.06, 14), boss ? '#d8a63a' : '#a83226', [0, 1.92, 0]], [box(0.05, 0.34, 0.02), '#a83226', [0.06, 1.76, 0.21], [0.3, 0, 0.2]], [ball(0.12, 1.2, 0.8, 0.7), dark, [0, 1.72, -0.12]]);
  else if (G.head === 'horn') { body.push([ball(0.2, 1.08, 0.8, 1.05), '#2b1c16', [0, 1.95, 0.05]]); for (const x of boss ? [-0.12, 0.12] : [0]) body.push([new THREE.ConeGeometry(0.055, 0.3, 7), '#f1e2b8', [x, 2.12, -0.09], [-0.25, 0, -x * 1.5]]); for (const s of [-1, 1]) body.push([new THREE.ConeGeometry(0.025, 0.09, 5), '#fff6dc', [s * 0.06, 1.77, -0.18]]); }
  else if (G.head === 'hair') { body.push([ball(0.215, 1.05, 1, 1.05), '#16242a', [0, 1.88, 0.04]], [box(0.36, 0.75, 0.08), '#16242a', [0, 1.56, 0.17], [0.08, 0, 0]], [box(0.06, 0.3, 0.03), '#16242a', [-0.13, 1.78, -0.19]]); if (boss) body.push([ball(0.52, 1, 1.15, 0.55), '#4d6b3a', [0, 1.35, 0.3]], [ball(0.44, 1, 1.12, 0.6), '#6d8a54', [0, 1.35, 0.36]]); }
  else if (G.head === 'veil') body.push([ball(0.215, 1.04, 0.95, 1.05), top, [0, 1.89, 0.03]], [box(0.34, 0.16, 0.06), top, [0, 1.74, -0.17]], [box(0.36, 0.42, 0.06), top, [0, 1.6, 0.18], [0.12, 0, 0]], [cyl(0.215, 0.215, 0.05, 14), boss ? '#d8a63a' : '#5a3a26', [0, 1.95, 0.02]]);
  else if (G.head === 'crest') { body.push([ball(0.205, 1.05, 1, 1.05), '#1c2234', [0, 1.91, 0.05]], [cone_(0.07, 0.22, 5), '#e8b83a', [0, 1.79, -0.27], [-1.9, 0, 0]]); for (const i of [-1, 0, 1]) body.push([cone_(0.05, boss ? 0.6 : 0.4, 4), i ? '#4f6ab0' : '#ffe45a', [i * 0.09, 2.18, 0.08], [0.5, 0, i * -0.4]]); }
  else if (G.head === 'pot') body.push([cyl(0.2, 0.24, 0.2, 10), '#4a4f58', [0, 1.98, 0]], [cyl(0.27, 0.27, 0.03, 14), '#3a3f47', [0, 1.9, 0]], [cyl(0.03, 0.03, 0.18, 6), '#ff9a4a', [0, 2.14, 0]], [box(0.3, 0.24, 0.03), '#4a4f58', [0, 1.3, -0.28]], [box(0.16, 0.06, 0.03), '#ff8a3a', [0, 1.3, -0.3]]);
  else body.push([cyl(0.19, 0.21, 0.12, 12), '#22283c', [0, 1.99, 0]], [ball(0.05), '#c83a2c', [0, 2.09, 0]], [box(0.11, 0.3, 0.012), '#f2d95c', [0, 1.8, -0.215], [0.08, 0, 0]], [box(0.05, 0.16, 0.014), '#b3281e', [0, 1.8, -0.222], [0.08, 0, 0]]);
  const arm = [[cyl(0.075, 0.1, 0.52, 8), top, [0, -0.24, 0]], [ball(0.08), S, [0, -0.52, 0]]], hold = rank === 1 ? 'ball' : G.arm;
  if (hold === 'blade') arm.push([cyl(0.025, 0.025, 0.26, 6), '#5a3a26', [0, -0.55, -0.02], [1.57, 0, 0]], [box(0.16, 0.03, 0.05), '#b08a3a', [0, -0.55, -0.16]], [box(0.03, boss ? 0.24 : 0.13, boss ? 1.35 : 0.95), steel, [0, -0.53, boss ? -0.86 : -0.66]]);
  else if (hold === 'club') arm.push([cyl(boss ? 0.17 : 0.12, 0.05, 1.05, 9), '#7a5434', [0, -0.55, -0.55], [-1.57, 0, 0]], ...[0, 1, 2, 3, 4, 5].map((i) => [ball(0.035), '#d8c08a', [Math.cos(i * 2.1) * 0.12, -0.55 + Math.sin(i * 2.1) * 0.12, -0.72 - (i % 3) * 0.13]]));
  else if (hold === 'hammer') arm.push([cyl(0.035, 0.035, 1.05, 7), '#5a4030', [0, -0.55, -0.5], [1.57, 0, 0]], [box(boss ? 0.5 : 0.36, 0.26, 0.26), '#8a929c', [0, -0.55, -1.0]]); else if (hold === 'claw') for (const x of [-0.05, 0, 0.05]) arm.push([new THREE.ConeGeometry(0.02, 0.26, 5), '#f0f4ea', [x, -0.62, -0.1], [-2.2, 0, 0]]); else arm.push([ball(0.11), G.ball, [0, -0.6, -0.06]]);
  const leg = [[cyl(0.11, 0.085, 0.72, 8), G.low, [0, -0.34, 0]], [box(0.14, 0.1, 0.28), dark, [0, -0.7, -0.05]]]; const out = { body: fuse(body), arm: fuse(arm), leg: fuse(leg) }; cache.set(key, out); return out;
}

/** on: { touch(m, dmg, push, parry), slain(m, left, camp), sound, shake, glint(p), dust(p, n), slam(p, r), mark(x, z, r, t), free(M), puff(p), ember(p, color), alarm(m) } */
export function createMobs(scene, on, glow, soft) {
  const mat = toon('#ffffff', { vertexColors: true }), hot = new THREE.MeshBasicMaterial({ color: '#fff3df' }), towns = {}, P = V(), Q = V(); let here = '', camps = [], shown = false, clear = new Set();
  const barTex = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 2); return new THREE.CanvasTexture(c); })();
  const shots = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })), core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: '#fff' })); s.scale.setScalar(1.7); const g = new THREE.Group(); g.add(s, core); g.visible = false; scene.add(g); return { g, s, v: V(), on: false, t: 0, back: false, m: null, color: '' }; });
  function mob(id, rank, camp, a) {
    const G = GANGS[id], B = build(id, rank), g = new THREE.Group(), tilt = new THREE.Group(), part = (geo, at, into, line) => { const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.castShadow = true; if (line) outline(m, line); into.add(m); return m; };
    g.add(tilt); const body = part(B.body, [0, 0, 0], tilt, 0.02), arm = part(B.arm, [0.36, 1.5, 0], tilt, 0.016), legs = [-0.13, 0.13].map((x) => part(B.leg, [x, 0.76, 0], tilt)); const bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, color: rank === 2 ? '#ffb43a' : '#e8513a', depthTest: false, transparent: true })), back = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, color: '#1b1614', opacity: 0.7, depthTest: false, transparent: true })); back.renderOrder = 6; bar.renderOrder = 7; g.add(back, bar); g.scale.setScalar(SIZE[rank]); g.visible = false; scene.add(g);
    const home = V().set(camp.x + Math.cos(a) * (rank === 2 ? 0 : 5.5), 0, camp.z + Math.sin(a) * (rank === 2 ? 0 : 5.5)), s = SIZE[rank], tall = 2 * s, r = 0.55 * s;
    const m = {
      mob: true, id: 'mob', rank, land: id, camp, name: G.names[rank], full: G.names[rank], max: HP[rank], tough: TOUGH[rank], eye: 1.6, thin: true, lines: {}, pos: g.position, home, g, tilt, body, arm, legs, bar, back, push: V(), yaw: rnd(6.28), phase: 1, tasks: [], act: [], mark: null,
      reset() { Object.assign(m, { hp: m.max, poise: 0, alive: true, state: 'idle', t: rnd(3), next: rnd(1.4, 0.3), flash: 0, down: false, cold: 0, hit: false, spin: 0, wake: 0 }); m.push.set(0, 0, 0); m.pos.copy(home); m.pos.y = groundAt(home.x, home.z); tilt.rotation.set(0, 0, 0); tilt.position.y = 0; tilt.scale.setScalar(1); m.unmark(); },
      unmark() { if (m.mark) { on.free(m.mark); m.mark = null; } }, show(v) { g.visible = v; },
      aim: (o) => o.set(m.pos.x, m.pos.y + tall * 0.58, m.pos.z), spot: (_, k = 0) => m.aim(V()).add(P.set(rnd(k, -k) * 0.2, rnd(0.3, -0.3) * s, rnd(k, -k) * 0.2)),
      reach(p, pad = 1) { return m.alive && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < r + pad * 0.62 + 0.35 && p.y > m.pos.y - 1 - pad * 0.3 && p.y < m.pos.y + tall + 0.4 + pad * 0.6; },
      graze(a, c) { m.aim(Q); const x = c.x - a.x, y = c.y - a.y, z = c.z - a.z, k = clamp(((Q.x - a.x) * x + (Q.y - a.y) * y + (Q.z - a.z) * z) / (x * x + y * y + z * z || 1)); P.set(a.x + x * k, a.y + y * k, a.z + z * k); return P.distanceTo(Q) < r + 1.5 ? m.aim(V()) : null; },
      hurt(d, po = 0) {
        if (!m.alive) return 0; if (m.down) d *= 1.6; m.hp -= d; m.flash = 0.13; m.poise += po; rouse(m.camp); if (m.hp <= 0) { m.hp = 0; m.alive = false; m.down = false; go(m, 'die'); m.unmark(); on.slain(m, m.camp.mobs.filter((q) => q.alive).length, m.camp); return d; }
        if (m.poise >= m.tough) { m.poise = 0; m.unmark(); go(m, rank === 2 ? 'fallen' : 'reel'); m.down = rank === 2; if (rank < 2) m.push.addScaledVector(P.copy(m.pos).sub(last).setY(0).normalize(), 7); } return d;
      },
    }; m.reset(); return m;
  }
  const last = V(), go = (m, s) => { m.state = s; m.t = 0; m.hit = false; }, rouse = (c) => { if (c.up) return; c.up = true; on.alarm(c); for (const m of c.mobs) if (m.alive && m.state === 'idle') { go(m, 'chase'); m.next = rnd(1.5, 0.4); } };
  const smoke = (c) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#4a4440', transparent: true, opacity: 0.42, depthWrite: false })); s.scale.set(9, 62, 1); s.position.set(c.x, groundAt(c.x, c.z) + 30, c.z); s.visible = false; scene.add(s); return s; };
  const found = (id) => PLAN[id].camps.map(([x, z], i) => { const c = { i, x, z, land: id, up: false, chief: i === 0 || i === 3 }; const n = c.chief ? [2, 0, 0, 1] : i % 2 ? [0, 0, 1, 1] : [0, 0, 0, 1]; c.mobs = n.map((k, j) => mob(id, k, c, (j / n.length) * 6.28 + 0.5)); c.smoke = smoke(c); return c; });
  const step = (m, x, z, sp, dt) => { const l = Math.hypot(x, z) || 1, nx = m.pos.x + (x / l) * sp * dt, nz = m.pos.z + (z / l) * sp * dt, y = groundAt(nx, nz); if (waterAt(nx, nz) > y + 0.5 ) return false; const k = y - m.pos.y > sp * dt * 1.6 + 0.05 ? 0.3 : 1; m.pos.x += (nx - m.pos.x) * k; m.pos.z += (nz - m.pos.z) * k; return true; };
  const throwAt = (m, hero) => { const q = shots.find((k) => !k.on); if (!q) return; m.aim(q.g.position); q.g.position.y += 0.5; const T = q.g.position.distanceTo(hero.chest) / 25; q.v.copy(hero.chest).addScaledVector(hero.vel, T * 0.45).sub(q.g.position).normalize().multiplyScalar(25); q.on = true; q.back = false; q.t = 0; q.m = m; q.color = GANGS[m.land].ball; q.s.material.color.set(q.color); q.g.visible = true; on.sound('sweep'); };
  const X = {
    get camps() { return camps; }, extra: [], get list() { return [...camps.flatMap((c) => c.mobs), ...X.extra]; }, clear, shots, rouse,
    left: () => camps.filter((c) => !clear.has(`${here}${c.i}`)), key: (c) => `${c.land}${c.i}`,
    /** 깨어 있는 가까운 적, 가까운 차례로. */
    foes: () => X.list.filter((m) => m.jt !== undefined && m.tilt),
    near(p, r = 34, any = false) { return X.list.filter((m) => m.alive && m.g.visible && (any || m.camp.up) && m.pos.distanceTo(p) < r).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p)); },
    /** 겨눈 자리에 걸리는 적. */
    hit(f, p) { for (const m of X.list) if (m.alive && m.g.visible && m.pos.distanceToSquared(p) < 9000 && f(m)) return m; return null; },
    settle(id) { for (const c of camps) { c.smoke.visible = false; for (const m of c.mobs) { m.unmark(); m.show(false); } } for (const q of shots) { q.on = false; q.g.visible = false; } here = id; camps = towns[id] ??= found(id); for (const c of camps) { c.up = false; for (const m of c.mobs) { m.reset(); if (clear.has(X.key(c))) { m.alive = false; m.state = 'gone'; } } } },
    fresh() { clear.clear(); if (here) X.settle(here); },
    update(dt, t, hero, live, eye) {
      last.copy(hero.pos); let busy = 0; for (const c of camps) for (const m of c.mobs) if (['wind', 'hit', 'jump', 'whirl'].includes(m.state)) busy++;
      for (const c of camps) {
        const far = Math.hypot(hero.pos.x - c.x, hero.pos.z - c.z), empty = clear.has(X.key(c)); c.smoke.visible = live && !empty && far > 30; c.smoke.material.opacity = 0.42 * smooth(30, 80, far) * smooth(430, 300, far); c.smoke.position.x = c.x + Math.sin(t * 0.3 + c.i) * 1.5;
        if (live && !empty && far < 90 && Math.random() < dt * 14) on.ember({ x: c.x + rnd(0.5, -0.5), y: groundAt(c.x, c.z) + 0.5, z: c.z + rnd(0.5, -0.5) }, c.land === 'yeo' || c.land === 'gu' ? '#6fc4ff' : c.land === 'yong' || c.land === 'dok' ? '#7ff0d0' : c.land === 'noe' ? '#ffe45a' : '#ff9a3a');
        if (c.up && (far > 78 || hero.dead)) { c.up = false; for (const m of c.mobs) if (m.alive) { m.unmark(); go(m, 'back'); } }
        for (const m of c.mobs) {
          if (m.state === 'gone') { m.show(false); continue; } const near = live && Math.hypot(hero.pos.x - m.pos.x, hero.pos.z - m.pos.z) < 125; if (!near) { m.show(false); if (m.alive && m.state !== 'idle') m.reset(); else if (!m.alive) go(m, 'gone'); continue; }
          m.show(true); let d = dt; if (m.cold > 0) { m.cold -= dt; d *= 0.45; if (Math.random() < 0.2) on.ember(m.aim(P), '#bff0ff'); } m.t += d; m.flash -= dt; m.poise = Math.max(0, m.poise - dt * (m.rank === 2 ? 1.6 : 0.7));
          const dx = hero.pos.x - m.pos.x, dz = hero.pos.z - m.pos.z, l = Math.hypot(dx, dz) || 1, dy = hero.pos.y - m.pos.y, s = SIZE[m.rank], up = Math.abs(dy) < 3.4 * s, long = (m.land === 'gu' || m.land === 'yong' ? 1.9 : 2.5) * s; let walk = 0, arm = 0.25, lean = 0, turn = true, st = m.state;
          if (st === 'idle') { turn = false; if (!hero.dead && far < 25 && hero.pos.y - m.pos.y < 16) rouse(c); m.yaw += Math.sin(t * 0.5 + m.home.x) * dt * 0.6; }
          else if (st === 'back') { const hx = m.home.x - m.pos.x, hz = m.home.z - m.pos.z; turn = false; walk = 1; m.yaw += wrap(yawTo(hx, hz) - m.yaw) * (1 - Math.exp(-8 * d)); if (Math.hypot(hx, hz) < 1.2 || !step(m, hx, hz, 7, d) || m.t > 9) { const y = m.yaw; m.reset(); m.yaw = y; } }
          else if (st === 'chase') {
            m.next -= d; const keep = m.rank === 1 ? 14 : long * 0.8, side = Math.sin(m.home.x * 7 + m.home.z) > 0 ? 1 : -1, wait = m.next > 0 && l < keep + 3.5; let x = dx, z = dz, sp = SPEED[m.rank]; if (m.rank === 1 && l < 9) { x = -dx; z = -dz; sp *= 0.8; } else if (wait || (m.rank === 1 && l < 18)) { x = -dz * side; z = dx * side; sp *= 0.36; } else if (l < keep) sp = 0; if (sp && l > 0.6) { step(m, x, z, sp, d); walk = sp / 6; }
            if (m.next <= 0 && busy < 2) { if (m.rank === 1 ? l < 34 : m.rank === 2 && l > 6 && l < 20 && hero.alt < 9 ? true : l < long + 0.3 && up) { busy++; m.kind = m.rank === 1 ? 'throw' : m.rank === 2 ? (l > 6 || Math.random() < 0.28 ? 'jump' : Math.random() < 0.45 ? 'whirl' : 'swing') : 'swing'; if (m.kind === 'jump') { m.mark = on.mark(hero.pos.x, hero.pos.z, 4.6, 1.05); m.to = V().copy(hero.pos); m.from = m.pos.clone(); } go(m, 'wind'); } }
          } else if (st === 'wind') { const T = m.kind === 'throw' ? 0.75 : m.kind === 'jump' ? 0.6 : m.rank === 2 ? 0.78 : 0.62; arm = 2.7 * smooth(0, T * 0.6, m.t); lean = -0.16; if (!m.hit && m.t > T - 0.32) { m.hit = true; on.glint(m.aim(V()).setY(m.pos.y + 2.2 * s)); } if (m.t > T) { if (m.kind === 'throw') { throwAt(m, hero); go(m, 'rest'); } else { on.sound('sweep'); go(m, m.kind === 'jump' ? 'jump' : m.kind === 'whirl' ? 'whirl' : 'hit'); } } }
          else if (st === 'hit') { arm = 2.7 - 2.5 * smooth(0, 0.14, m.t); lean = 0.28; if (m.t < 0.14) step(m, dx, dz, l > long * 0.7 ? 9 : 0, d); if (!m.hit && m.t > 0.07) { m.hit = true; if (l < long + 0.9 && up) on.touch(m, m.rank === 2 ? 17 : 9, m.rank === 2 ? 11 : 6); } if (m.t > 0.26 && m.state === 'hit') go(m, 'rest'); }
          else if (st === 'jump') { turn = false; const k = clamp(m.t / 0.45); m.pos.x = m.from.x + (m.to.x - m.from.x) * k; m.pos.z = m.from.z + (m.to.z - m.from.z) * k; arm = 2.9; if (k >= 1) { m.unmark(); m.pos.y = groundAt(m.pos.x, m.pos.z); on.slam(m.pos, 4.6); if (Math.hypot(hero.pos.x - m.pos.x, hero.pos.z - m.pos.z) < 4.9 && hero.alt < 2.4) on.touch(m, 19, 13); if (m.state === 'jump') go(m, 'rest'); } }
          else if (st === 'whirl') { turn = false; m.spin -= d; arm = 1.5; m.yaw += d * 17; step(m, dx, dz, 5.6, d); if (l < long + 0.7 && up && m.spin <= 0) { m.spin = 0.55; on.touch(m, 9, 7); } if (Math.random() < 0.3) on.dust(m.pos, 1); if (m.t > 1.7 && m.state === 'whirl') go(m, 'rest'); }
          else if (st === 'rest') { arm = 0.3; lean = 0.1; turn = m.t > 0.4; if (m.t > (m.rank === 2 ? 1 : 0.75)) { m.next = rnd(m.rank === 1 ? 2.6 : 1.7, m.rank === 1 ? 1.5 : 0.6); go(m, c.up ? 'chase' : 'back'); } }
          else if (st === 'reel') { turn = false; lean = -0.5 * Math.sin(clamp(m.t / 0.55) * 3.14); if (m.t > 0.55) go(m, 'chase'); } else if (st === 'fallen') { turn = false; lean = 0.75 * smooth(0, 0.3, m.t) * smooth(2.6, 2.2, m.t); if (m.t > 2.6) { m.down = false; go(m, 'chase'); } }
          else if (st === 'die') { turn = false; lean = -1.5 * smooth(0, 0.45, m.t); m.tilt.scale.setScalar(smooth(1.5, 1.05, m.t)); if (!m.hit) { m.hit = true; m.push.addScaledVector(P.set(-dx / l, 0, -dz / l), 8); } if (m.t > 1.5) { on.puff(m.pos); go(m, 'gone'); continue; } }
          if (turn) m.yaw += wrap(yawTo(dx, dz) - m.yaw) * (1 - Math.exp(-9 * d)); if (m.push.lengthSq() > 0.04) { step(m, m.push.x, m.push.z, m.push.length(), dt); m.push.multiplyScalar(Math.exp(-5 * dt)); }
          // (서로 겹치지 않게 밀어낸다)
          if (m.alive) for (const q of c.mobs) if (q !== m && q.alive) { const ax = m.pos.x - q.pos.x, az = m.pos.z - q.pos.z, k = Math.hypot(ax, az), w = 0.7 * (s + SIZE[q.rank]); if (k < w && k > 0.01) { m.pos.x += (ax / k) * (w - k) * 0.12; m.pos.z += (az / k) * (w - k) * 0.12; } }
          const hop = m.land === 'gu' && walk > 0 ? Math.abs(Math.sin(t * 7 + m.home.x)) * 0.45 : 0, gy = groundAt(m.pos.x, m.pos.z); m.pos.y = m.state === 'jump' ? Math.max(gy, m.from.y + (m.to.y - m.from.y) * clamp(m.t / 0.45)) + 4.5 * Math.sin(clamp(m.t / 0.45) * 3.14) : damp(m.pos.y, gy, 18, dt) + 0; m.tilt.position.y = hop;
          m.g.rotation.y = m.yaw; m.tilt.rotation.x = damp(m.tilt.rotation.x, -lean, 16, d); const sw = m.land === 'gu' ? 0 : Math.sin(t * 11 + m.home.z) * 0.75 * Math.min(1, walk); m.legs[0].rotation.x = sw; m.legs[1].rotation.x = -sw; m.arm.rotation.x = damp(m.arm.rotation.x, m.land === 'gu' && arm < 0.5 && c.up ? 1.45 : arm + (st === 'idle' ? Math.sin(t * 1.6 + m.home.x) * 0.06 : 0), 22, d);
          const k = m.flash > 0 ? hot : mat; if (m.body.material !== k) { m.body.material = m.arm.material = k; for (const q of m.legs) q.material = k; } const hurt = m.alive && m.hp < m.max; m.bar.visible = m.back.visible = hurt; if (hurt) { const w = 1.1, f = m.hp / m.max; m.back.scale.set(w + 0.06, 0.15, 1); m.bar.scale.set(w * f, 0.09, 1); m.bar.center.set(0.5 / Math.max(f, 0.02), 0.5); m.back.position.y = m.bar.position.y = 2.5; }
        }
      }
      for (const q of shots) if (q.on) { q.t += dt; const p = q.g.position; p.addScaledVector(q.v, dt); if (Math.random() < 0.5) on.ember(p, q.color); let end = q.t > 3 || p.y < groundAt(p.x, p.z) + 0.1; if (q.back) { if (q.m.reach(p, 1)) { on.back(q.m, p); end = true; } } else if (p.distanceTo(hero.chest) < 1.15) { const r = on.touch(q.m, 8, 5); if (r === 'parry' && q.m.alive) { q.back = true; q.t = 0; q.v.copy(q.m.aim(P)).sub(p).normalize().multiplyScalar(46); } else if (r !== 'dodge' && r !== 'miss') end = true; } if (end) { q.on = false; q.g.visible = false; on.pop(p, q.color); } }
    },
  };
  return X;
}
