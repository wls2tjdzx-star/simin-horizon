// 추격자: 나만 한 몸집으로 하늘을 날며, 어느 한쪽이 죽을 때까지 쫓아오는 중간보스. 땅마다 다른 고수가 온다.
// 몸은 주인공과 같은 뼈대(hero.js)를 쓰고, 맞는 셈은 산채의 적들(mobs.js)과 같은 꼴이라 모든 무기와 무공이 그대로 통한다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, lerp, wrap, yawTo, rnd, smooth, groundAt, waterAt } from './util.js';
import { createHero } from './hero.js';

export const RIVALS = {
  cheon: { name: '매화검귀', full: '추격자 매화검귀', arm: 'sword', cry: '천마여, 여기까지다', dye: { cloth: '#e9e4ea', trim: '#c8486c', metal: '#c9d0da', hair: '#f1eef4', glow: '#ff7fae', mask: '#2a2028', feather: '#f0c8d6' }, moves: ['dash', 'fan', 'vanish', 'ring', 'slam', 'bolt'] },
  yeo: { name: '혈영궁', full: '추격자 혈영궁', arm: 'bow', cry: '네 심장에 화살을 박아 주마', dye: { cloth: '#4a121c', trim: '#e0862c', metal: '#e2b24a', hair: '#2a0d12', glow: '#ff6a2c', mask: '#1d1216', feather: '#8a1f22' }, moves: ['fan', 'home', 'rain', 'spiral', 'vanish', 'beam'] },
  yong: { name: '백룡창', full: '추격자 백룡창', arm: 'spear', cry: '용의 창을 받아라', dye: { cloth: '#dbe9f0', trim: '#2c7fae', metal: '#e4eef4', hair: '#16283a', glow: '#58dcff', mask: '#dfe8ee', feather: '#cfe4f0' }, moves: ['dash', 'slam', 'bolt', 'spiral', 'home', 'ring'] },
  bul: { name: '화포광마', full: '추격자 화포광마', arm: 'rocket', cry: '모조리 태워 주지', dye: { cloth: '#3d3230', trim: '#ff7a22', metal: '#a8acb4', hair: '#c0451a', glow: '#ff9a2e', mask: '#4a4e58', feather: '#4a2a1c' }, moves: ['home', 'rain', 'fan', 'beam', 'slam', 'spiral'] },
  gu: { name: '설야쌍총', full: '추격자 설야쌍총', arm: 'pistol', cry: '눈밭이 네 무덤이다', dye: { cloth: '#26304e', trim: '#8fd0ff', metal: '#dfe9f6', hair: '#e6eefa', glow: '#7fd4ff', mask: '#e9f0fa', feather: '#dfe9f6' }, moves: ['fan', 'spiral', 'vanish', 'dash', 'beam', 'bolt'] },
  san: { name: '금시조', full: '추격자 금시조', arm: 'bow', cry: '하늘은 내 것이다', dye: { cloth: '#5a4318', trim: '#f2c43c', metal: '#ffe08a', hair: '#f4e2a4', glow: '#ffd84a', mask: '#6a4a1a', feather: '#e8b93a' }, moves: ['slam', 'home', 'dash', 'spiral', 'bolt', 'beam'] },
  dok: { name: '귀면창', full: '추격자 귀면창', arm: 'spear', cry: '이 섬에 온 걸 후회하게 해 주마', dye: { cloth: '#2c2450', trim: '#5fe8d0', metal: '#b8a8f0', hair: '#7dffe0', glow: '#7dffe0', mask: '#e8e0f4', feather: '#4a3a7c' }, moves: ['vanish', 'slam', 'home', 'ring', 'dash', 'spiral'] },
  sa: { name: '모래살수', full: '추격자 모래살수', arm: 'pistol', cry: '모래가 네 뼈를 덮으리라', dye: { cloth: '#e0cca0', trim: '#a83a22', metal: '#d8a63a', hair: '#3a2a20', glow: '#ffc24a', mask: '#7a5a38', feather: '#d8b070' }, moves: ['fan', 'dash', 'vanish', 'rain', 'spiral', 'slam'] },
  noe: { name: '뇌검', full: '추격자 뇌검', arm: 'sword', cry: '벼락보다 빠른 검을 보여 주지', dye: { cloth: '#1f2a4c', trim: '#ffe45a', metal: '#dfe6ff', hair: '#f4f0c8', glow: '#ffe45a', mask: '#3a4468', feather: '#4a5a90' }, moves: ['bolt', 'dash', 'beam', 'ring', 'vanish', 'bolt'] },
};
const HP = 3400, POISE = 46, SIZE = 1.12, N = 64, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** on: { touch(m, dmg, from, o), slain(m), back(m, p), sound, glint(p), ember(p, c), burst(p, c, k), mark, free, zap(m, x, z), slam(m, p, r), rock(m, x, z, t), smash, say(m), down(m), rage(m), trail(h, c), eye() } */
export function createRival(scene, on, glow) {
  const bodies = {}, P = V(), Q = V(), D = V(), W = V(), M = new THREE.Matrix4(), qa = new THREE.Quaternion(), one = V(1, 1, 1), FWD = V(0, 0, -1), still = { land() {}, dead() {}, fell() {}, alight() {}, slash() {} };
  // 탄: 알맹이와 빛무리를 한꺼번에 그린다
  const core = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.2).scale(0.7, 0.7, 2.1), new THREE.MeshBasicMaterial({ color: '#fff' }), N), aura = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), N); for (const m of [core, aura]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  const shots = Array.from({ length: N }, () => ({ on: false, p: V(), v: V(), t: 0 })); let live = 0;
  const beam = new THREE.Group(), ray = (r, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); beam.add(m); return m; }, thick = ray(0.62, 0.55), thin = ray(0.26, 1); thin.material.color.set('#ffffff'); beam.visible = false; scene.add(beam); const bd = V();

  const camp = { land: 'cheon', i: 'r', up: false, x: 0, z: 0, mobs: [] }, tasks = [], acts = []; let DT = 1 / 60, T = 0, L = 1, last = '', cut = 0;
  const m = {
    mob: true, rival: true, id: 'mob', land: 'cheon', rank: 3, camp, max: HP, tough: POISE, eye: 1.6, thin: true, lines: {}, pos: V(0, -99, 0), g: { visible: false }, alive: false, state: 'gone', hp: HP, poise: 0, phase: 1, down: false, cold: 0, name: '', full: '', h: null, pace: 1, hold: false, tasks: [], act: [],
    show() {}, reset() {}, unmark() {}, aim: (o) => o.set(m.pos.x, m.pos.y + 1.2 * SIZE, m.pos.z), spot: (_, k = 0) => m.aim(V()).add(P.set(rnd(k, -k) * 0.2, rnd(0.3, -0.3), rnd(k, -k) * 0.2)),
    reach(p, pad = 1) { return m.alive && m.g.visible && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 1.1 + pad * 0.62 && p.y > m.pos.y - 1.2 - pad * 0.4 && p.y < m.pos.y + 2.8 + pad * 0.6; },
    graze(a, c) { m.aim(Q); D.copy(c).sub(a); const k = clamp(W.copy(Q).sub(a).dot(D) / (D.lengthSq() || 1)); W.copy(a).addScaledVector(D, k); return m.g.visible && W.distanceTo(Q) < 2.4 ? m.aim(V()) : null; },
    hurt(d, po = 0) {
      if (!m.alive || ['gone', 'enter', 'die'].includes(m.state)) return 0; if (m.down) d *= 1.7; if (m.hold) d *= 0.4; m.hp -= d; m.poise += po; on.burst(m.aim(P), m.color, 0.3);
      if (m.hp <= 0) { m.hp = 0; m.alive = false; m.down = false; wipe(); go('die'); on.slain(m); return d; }
      if (m.phase === 1 && m.hp < HP * 0.5) { m.phase = 2; wipe(); go('rage'); m.poise = 0; on.rage(m); return d; }
      if (!m.down && m.poise >= POISE) { m.poise = 0; wipe(); go('fall'); m.down = true; m.h.vel.y = 3; on.down(m); } return d;
    },
  }; camp.mobs.push(m);
  const go = (s) => { m.state = s; T = 0; }, wipe = () => { tasks.length = acts.length = 0; beam.visible = false; if (m.mark) { on.free(m.mark); m.mark = null; } for (const q of shots) if (q.hold) q.on = false; cut = 0; if (m.h) m.h.root.visible = true; }, later = (at, f) => tasks.push({ at, f }), during = (a, b, f) => acts.push({ a, b, f });
  const fire = (from, dir, sp, o = {}) => { const q = shots.find((s) => !s.on); if (!q) return null; Object.assign(q, { on: true, t: 0, life: 4, home: 0, dmg: 8, back: false, hold: null, size: 1, turn: 0 }, o); q.p.copy(from); q.v.copy(dir).normalize().multiplyScalar(sp); return q; };
  const lead = (hero, sp) => { const t = m.aim(Q).distanceTo(hero.chest) / sp; return W.copy(hero.chest).addScaledVector(hero.vel, t * 0.55).sub(Q); }, look = (hero) => { m.h.yaw += wrap(yawTo(hero.pos.x - m.pos.x, hero.pos.z - m.pos.z) - m.h.yaw) * 0.25; }, pose = (n, t) => m.h.pose(n, t), swing = (i = 0) => { const h = m.h; h.cut = i; h.cutLen = 0.4; h.cutT = 0.4; h.cutDone = true; };
  const strikeNear = (hero, r, dmg, push = 12) => { if (hero.chest.distanceTo(m.aim(Q)) < r) { const k = on.touch(m, dmg, m.pos, { push }); if (k === 'parry' && m.state === 'move') { wipe(); go('reel'); } return k; } return 'far'; }, glint = () => on.glint(m.aim(V()).setY(m.pos.y + 2.3));

  /** 무공. L은 걸리는 시간. 모두 번쩍임이나 표식으로 미리 알린다. */
  const MOVES = {
    // 비검: 몸째로 꿰뚫고 지나간다
    dash(hero) { const n = m.phase === 2 ? 3 : 2, w = 0.62, one = w + 0.42; L = n * one + 0.3; for (let i = 0; i < n; i++) { const t0 = i * one, d = V(); let hit = false; during(t0, t0 + w, () => { m.h.vel.multiplyScalar(0.86); look(hero); }); later(t0 + w - 0.34, glint); later(t0 + w, () => { d.copy(hero.chest).addScaledVector(hero.vel, 0.16).sub(m.aim(Q)); const l = d.length(); d.normalize(); m.h.vel.copy(d).multiplyScalar((l + 7) / 0.32); swing(i % 3); on.sound('dash'); }); during(t0 + w, t0 + w + 0.32, () => { on.trail(m.h, m.color, 3); if (!hit && hero.chest.distanceTo(m.aim(Q)) < 2.5) { hit = true; strikeNear(hero, 2.6, 15); } }); later(t0 + w + 0.32, () => m.h.vel.multiplyScalar(0.12)); } },
    // 부챗살: 다섯 줄기를 세 번
    fan(hero) { const n = m.phase === 2 ? 4 : 3; L = 0.6 + n * 0.5 + 0.3; later(0.15, glint); during(0, L, () => look(hero)); for (let i = 0; i < n; i++) later(0.55 + i * 0.5, () => { pose('aim', 0.35); swing(i % 3); on.sound(m.sound); const d = lead(hero, 30).clone().normalize(), a = yawTo(d.x, d.z), k = i % 2 ? 4 : 5; for (let j = 0; j < k; j++) { const e = a + (j - (k - 1) / 2) * 0.17, f = Math.hypot(d.x, d.z); fire(m.aim(Q), W.set(-Math.sin(e) * f, d.y, -Math.cos(e) * f), 30, { life: 2.6 }); } }); },
    // 추혼구: 쫓아오는 혼불. 때려서 끌 수는 없지만 오래 못 간다
    home(hero) { const n = m.phase === 2 ? 8 : 6; L = 0.7 + n * 0.14 + 0.6; pose('sky', 0.9); later(0.2, glint); for (let i = 0; i < n; i++) later(0.6 + i * 0.14, () => { on.sound('sweep'); const a = (i / n) * 6.283; fire(m.aim(Q).setY(Q.y + 1), W.set(Math.cos(a), 0.9, Math.sin(a)), 13, { home: 2.1, life: 4.6, size: 1.5, dmg: 9, turn: 21 }); }); },
    // 만화경: 빙글 돌며 두 갈래로 뿌린다
    spiral(hero) { L = 2.9; during(0, 0.8, () => { m.h.vel.y = damp(m.h.vel.y, 6, 6, DT); }); later(0.4, glint); pose('seal', 2.4); let k = 0; during(0.8, 2.5, () => { m.h.vel.multiplyScalar(0.9); m.h.yaw += 0.2; while (k < (T - 0.8) * 24) { const a = k * 0.42; if (k % 3 === 0) on.sound('sweep'); for (const o of m.phase === 2 ? [0, 2.09, 4.19] : [0, 3.14]) { m.aim(Q); const s = Math.max(6, Math.hypot(hero.pos.x - Q.x, hero.pos.z - Q.z)); fire(Q, W.set(Math.cos(a + o), clamp((hero.chest.y - Q.y) / s, -1.4, 1.4), Math.sin(a + o)), 15, { life: 2.6, dmg: 7 }); } k++; } }); },
    // 천뢰: 발밑에 벼락을 잇달아 부른다
    bolt(hero) { const n = m.phase === 2 ? 6 : 4; L = 0.5 + n * 0.42 + 0.9; pose('sky', L - 0.4); later(0.1, glint); for (let i = 0; i < n; i++) later(0.35 + i * 0.42, () => { const x = hero.pos.x + hero.vel.x * 0.35, z = hero.pos.z + hero.vel.z * 0.35, k = on.mark(x, z, 3.6, 0.85); strikes.push({ t: 0.85, x, z, k }); }); },
    // 천근추: 머리 위로 솟았다가 내리꽂힌다
    slam(hero) { L = 2.5; const to = V(); later(0, () => { on.sound('charge'); pose('sky', 1.1); }); during(0, 0.95, () => { P.copy(hero.pos).setY(hero.pos.y + 13).sub(m.pos); m.h.vel.lerp(P.multiplyScalar(3.4), 0.16); }); later(0.55, () => { to.copy(hero.pos).addScaledVector(hero.vel, 0.2); to.y = groundAt(to.x, to.z); m.mark = on.mark(to.x, to.z, 6.5, 0.85); }); later(0.95, () => { glint(); m.h.vel.set(0, 1, 0); }); during(1.22, 1.42, () => { const k = Math.max(0.02, 1.42 - T); m.h.vel.copy(to).sub(m.pos).divideScalar(k).clampLength(0, 130); on.trail(m.h, m.color, 3); }); later(1.4, () => { m.pos.copy(to).setY(to.y + 0.4); m.h.vel.set(0, 0, 0); if (m.mark) { on.free(m.mark); m.mark = null; } on.slam(m, to, 6.5); if (Math.hypot(hero.pos.x - to.x, hero.pos.z - to.z) < 6.6 && hero.alt < 3.4) on.touch(m, 19, to, { push: 15 }); }); },
    // 이형환위: 사라졌다가 등 뒤에서 벤다
    vanish(hero) { const n = m.phase === 2 ? 3 : 2; L = n * 1.12 + 0.3; for (let i = 0; i < n; i++) { const t0 = i * 1.12; later(t0 + 0.1, () => { on.burst(m.aim(Q), m.color, 1); on.sound('dash'); m.h.root.visible = false; }); later(t0 + 0.5, () => { const a = hero.yaw + rnd(0.7, -0.7) + (i === 1 ? Math.PI / 2 : 0); m.pos.set(hero.pos.x + Math.sin(a) * 2.9, Math.max(hero.pos.y + 0.2, groundAt(hero.pos.x + Math.sin(a) * 2.9, hero.pos.z + Math.cos(a) * 2.9) + 0.6), hero.pos.z + Math.cos(a) * 2.9); m.h.vel.set(0, 0, 0); m.h.root.visible = true; m.h.yaw = yawTo(hero.pos.x - m.pos.x, hero.pos.z - m.pos.z); on.burst(m.aim(Q), m.color, 1); glint(); }); during(t0 + 0.5, t0 + 0.84, () => look(hero)); later(t0 + 0.84, () => { swing(i); m.h.vel.set(-Math.sin(m.h.yaw) * 9, 0, -Math.cos(m.h.yaw) * 9); on.sound('slash'); }); later(t0 + 0.93, () => { strikeNear(hero, 3.7, 15); }); } },
    // 검진: 몸 둘레에 여덟 자루를 띄웠다가 하나씩 쏜다
    ring(hero) { const n = m.phase === 2 ? 12 : 8; L = 1 + n * 0.15 + 0.5; pose('seal', 1); on.sound('array'); during(0, L, () => look(hero)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = fire(m.aim(Q), W.set(0, 1, 0), 0.01, { hold: a, life: 9, size: 1.7, dmg: 9 }); if (!q) break; later(0.9 + i * 0.15, () => { if (!q.on || q.hold === null) return; q.hold = null; q.t = 0; q.life = 2; q.v.copy(hero.chest).addScaledVector(hero.vel, 0.12).sub(q.p).normalize().multiplyScalar(44); on.sound('sweep'); }); } later(0.62, glint); },
    // 파천광: 빛줄기가 뒤늦게 따라온다. 옆으로 계속 달아난다
    beam(hero) { L = 3.2; bd.copy(hero.chest).sub(m.aim(Q)).normalize(); let tick = 0; on.sound('charge'); pose('aim', 3); later(0.75, glint); during(0, 2.9, () => { m.h.vel.multiplyScalar(0.88); look(hero); }); during(0.05, 1.1, () => { bd.lerp(W.copy(hero.chest).sub(m.aim(Q)).normalize(), 0.1).normalize(); lay(0.05); }); later(1.1, () => on.sound('beam')); during(1.1, 2.8, () => { W.copy(hero.chest).sub(m.aim(Q)).normalize(); const a = bd.angleTo(W); bd.lerp(W, clamp((0.72 * DT) / Math.max(a, 0.001), 0, 1)).normalize(); const far = lay(1); tick -= DT; const k = clamp(W.copy(hero.chest).sub(m.aim(Q)).dot(bd), 0, far); if (tick <= 0 && P.copy(Q).addScaledVector(bd, k).distanceTo(hero.chest) < 1.35) { tick = 0.42; on.touch(m, 9, m.pos, { parry: false, push: 4 }); } P.copy(Q).addScaledVector(bd, far); if (far < 69) { on.smash(P.x, P.z, 1.6, 3); on.ember(P, m.color); on.ember(P, m.color); } }); later(2.82, () => { beam.visible = false; }); },
    // 폭격: 하늘에서 불덩이가 떨어진다
    rain(hero) { const n = m.phase === 2 ? 14 : 9; L = 0.6 + n * 0.14 + 0.5; pose('sky', L - 0.3); on.sound('charge'); later(0.2, glint); for (let i = 0; i < n; i++) later(0.45 + i * 0.14, () => { const a = rnd(6.28), r = i % 3 ? rnd(9, 2) : 0; on.rock(m, hero.pos.x + hero.vel.x * 0.5 + Math.cos(a) * r, hero.pos.z + hero.vel.z * 0.5 + Math.sin(a) * r, 1); }); },
  };
  const strikes = [];
  /** 빛줄기를 놓고, 땅에 닿기까지의 길이를 돌려준다. */
  const lay = (k) => { m.aim(Q).addScaledVector(bd, 0.9); let far = 70; for (let s = 2; s < 70; s += 1.6) if (Q.y + bd.y * s < groundAt(Q.x + bd.x * s, Q.z + bd.z * s)) { far = s; break; } beam.visible = true; beam.position.copy(Q); beam.quaternion.setFromUnitVectors(FWD, bd); const w = k < 1 ? 0.12 : 0.9 + rnd(0.25); beam.scale.set(w, w, far); thick.material.opacity = k < 1 ? 0.5 : 0.55; return far; };

  function summon(id, hero) {
    const R = RIVALS[id]; wipe(); strikes.length = 0; if (m.h && m.h !== bodies[id]) m.h.show(false); if (!bodies[id]) { bodies[id] = createHero(scene, still, { ...R.dye, style: id }); bodies[id].wield(R.arm); bodies[id].root.scale.setScalar(SIZE); } m.h = bodies[id]; m.h.reset(); m.pos = m.h.pos; m.g = m.h.root; m.land = id; camp.land = id; m.name = R.name; m.full = R.full; m.color = R.dye.glow; m.sound = ['pistol', 'rocket'].includes(R.arm) ? 'pistol' : 'slash';
    thick.material.color.set(m.color); aura.material.color.set(m.color); Object.assign(m, { hp: HP, poise: 0, phase: 1, alive: true, down: false, cold: 0, hold: false }); last = ''; place(hero, 46, 24); m.h.show(true); m.h.fly = true; m.h.ground = false; go('enter'); camp.up = true; on.say(m, R.cry);
  }
  const place = (hero, r, y) => { const a = hero.yaw + rnd(0.5, -0.5), x = hero.pos.x - Math.sin(a) * r, z = hero.pos.z - Math.cos(a) * r; m.pos.set(x, Math.max(groundAt(x, z) + 3, hero.pos.y + y), z); m.h.vel.set(0, 0, 0); };
  /** keep: 몸은 쓰러진 자리에 남긴다. */
  let relic = false; function clear(keep = false) { relic = keep; wipe(); for (const q of shots) q.on = false; strikes.splice(0).forEach((s) => on.free(s.k)); m.alive = false; camp.up = false; if (m.h && !keep) m.h.show(false); go('gone'); core.visible = aura.visible = false; }

  function update(dt, t, hero, active) {
    DT = dt;
    // 벼락
    for (const s of [...strikes]) if ((s.t -= dt) <= 0) { strikes.splice(strikes.indexOf(s), 1); on.free(s.k); if (m.alive) on.zap(m, s.x, s.z); }
    fly(dt, hero); if (m.state === 'gone') { if (relic && m.h && hero.pos.distanceTo(m.pos) < 300) { m.pos.y = damp(m.pos.y, groundAt(m.pos.x, m.pos.z), 8, dt); m.h.vel.set(0, 0, 0); m.h.dead = true; m.h.drive(dt, t); } return; } let d = dt; if (m.cold > 0) { m.cold -= dt; d *= 0.5; if (Math.random() < 0.3) on.ember(m.aim(P), '#bff0ff'); } T += d; const h = m.h, st = m.state; m.poise = Math.max(0, m.poise - dt * 1.6);
    const dx = hero.pos.x - m.pos.x, dz = hero.pos.z - m.pos.z, l = Math.hypot(dx, dz) || 1, dy = hero.pos.y - m.pos.y, far = Math.hypot(l, dy); h.fly = !m.down && st !== 'die'; h.ground = m.down && m.pos.y < groundAt(m.pos.x, m.pos.z) + 0.1; h.dead = st === 'die';
    if (st === 'enter') { h.yaw = yawTo(dx, dz); h.vel.lerp(P.set(dx, dy + 5, dz).multiplyScalar(far > 16 ? 1.5 : 0.1), 1 - Math.exp(-5 * d)); if (T > 1.7) { go('hunt'); cut = 0.3; } }
    else if (st === 'hunt') {
      m.hold = !active || hero.dead; const keep = m.hold ? 42 : ['cheon', 'yong', 'dok', 'noe'].includes(m.land) ? 9 : 15, side = Math.sin(t * 0.37 + 1) > 0 ? 1 : -1, sp = far > 60 ? 46 : far > 24 ? 30 : 13, push = clamp((l - keep) / 6, -1, 1); if (far > 190) { place(hero, 60, 12); on.burst(m.aim(P), m.color, 1); }
      P.set((dx / l) * push - (dz / l) * side * 0.62, 0, (dz / l) * push + (dx / l) * side * 0.62).multiplyScalar(sp); P.y = clamp((hero.pos.y + (m.hold ? 26 : 2.6 + 1.6 * Math.sin(t * 0.9)) - m.pos.y) * 2.4, -26, 26); h.vel.lerp(P, 1 - Math.exp(-3.4 * d)); h.yaw += wrap(yawTo(dx, dz) - h.yaw) * (1 - Math.exp(-9 * d)); cut -= d;
      if (!m.hold && cut <= 0 && far < 44) { const pool = (RIVALS[m.land].moves).filter((k) => k !== last && !(k === 'slam' && hero.alt > 14) && !(k === 'rain' && hero.alt > 5) && !(k === 'bolt' && hero.alt > 28)); last = m.force ?? pool[Math.floor(Math.random() * pool.length)]; go('move'); MOVES[last](hero); }
    } else if (st === 'move') {
      for (const k of [...tasks]) if (m.state === 'move' && T >= k.at) { tasks.splice(tasks.indexOf(k), 1); k.f(); } if (m.state === 'move') for (const a of [...acts]) if (T >= a.a && T < a.b) { a.f(T); if (m.state !== 'move') break; } if (!acts.some((a) => T >= a.a && T < a.b)) h.vel.multiplyScalar(Math.exp(-3 * d));
      if (m.state === 'move' && T > L) { wipe(); go('hunt'); cut = rnd(1.7, 0.9) * (m.phase === 2 ? 0.65 : 1) / m.pace; }
    } else if (st === 'reel') { h.vel.lerp(P.set((-dx / l) * 11, 1, (-dz / l) * 11), 0.12); h.hurtT = 0.1; if (T > 0.9) { go('hunt'); cut = 0.8; } }
    else if (st === 'fall') { h.vel.x *= 0.94; h.vel.z *= 0.94; h.vel.y -= 30 * d; h.hurtT = 0.1; if (T > 3.4) { m.down = false; go('hunt'); cut = 1; h.vel.y = 9; } }
    else if (st === 'rage') { h.vel.multiplyScalar(0.9); if (h.castT <= 0) h.pose('seal', 1.4); if (Math.random() < 0.6) on.burst(m.aim(P), m.color, 0.5); if (T > 1.5) { on.burst(m.aim(P), m.color, 2); go('hunt'); cut = 0.3; } }
    else if (st === 'die') { h.vel.x *= 0.96; h.vel.z *= 0.96; h.vel.y -= 22 * d; if (T > 2.6) { on.burst(m.aim(P), m.color, 2); clear(true); return; } }
    m.pos.addScaledVector(h.vel, d); const gy = groundAt(m.pos.x, m.pos.z), low = Math.max(gy, waterAt(m.pos.x, m.pos.z)), fl = h.fly && T > 0 ? low + 1.1 : low; if (m.pos.y < fl) { m.pos.y = h.fly ? damp(m.pos.y, fl, 14, dt) : fl; if (h.vel.y < 0) h.vel.y = 0; } if (h.vel.lengthSq() > 16900) h.vel.setLength(130);
    h.safe = 0; h.drive(d, t); if (h.fly && h.root.visible) on.trail(h, m.color, m.phase === 2 ? 2 : 1);
  }
  function fly(dt, hero) {
    live = 0; for (let i = 0; i < N; i++) { const q = shots[i]; if (q.on) {
      q.t += dt; if (q.hold !== null) { const a = q.hold + q.t * 1.4; m.aim(Q); q.p.set(Q.x + Math.cos(a) * 2.1 * Math.min(1, q.t * 3), Q.y + 0.3 + Math.sin(a) * 2.1 * Math.min(1, q.t * 3), Q.z); q.v.copy(hero.chest).sub(q.p).normalize().multiplyScalar(0.01); }
      else { if (q.home && !q.back) { const sp = damp(q.v.length(), q.turn, 1.6, dt); W.copy(hero.chest).sub(q.p).normalize().multiplyScalar(sp); const k = q.t > 0.35 && q.t < 3.4 ? clamp(((q.home + q.t * 1.5) * dt * sp) / Math.max(W.distanceTo(q.v), 0.01)) : 0; q.v.lerp(W, k).setLength(sp); } q.p.addScaledVector(q.v, dt); }
      let end = q.t > q.life || q.p.y < groundAt(q.p.x, q.p.z) + 0.05; if (q.back) { if (m.reach(q.p, 1.2)) { on.back(m, q.p); end = true; } } else if (q.hold === null && q.p.distanceTo(hero.chest) < 0.95 + q.size * 0.12) { const r = m.alive ? on.touch(m, q.dmg, q.p, { push: 5 }) : 'miss'; if (r === 'parry') { q.back = true; q.t = 0; q.v.copy(m.aim(Q)).sub(q.p).normalize().multiplyScalar(52); } else if (r === 'hit' || r === 'block') end = true; }
      if (end) { q.on = false; if (q.p.distanceTo(hero.pos) < 60) on.pop(q.p, m.color ?? '#fff'); } } if (!q.on) continue; const s = 0.9 * q.size;
      core.setMatrixAt(live, M.compose(q.p, qa.setFromUnitVectors(FWD, P.copy(q.v).normalize()), W.setScalar(s))); aura.setMatrixAt(live, M.compose(q.p, on.eye(), W.setScalar(s))); live++; }
    core.visible = aura.visible = live > 0; core.count = aura.count = live; core.instanceMatrix.needsUpdate = aura.instanceMatrix.needsUpdate = true;
  }
  return { m, shots, strikes, MOVES, summon, clear, update, get on() { return m.state !== 'gone'; }, get relic() { return relic; }, get beam() { return beam.visible; }, get T() { return T; },
    /** 산을 넘어도 뒤따라온다. */
    shift(dx, dz) { for (const q of shots) q.on = false; strikes.splice(0).forEach((s) => on.free(s.k)); wipe(); if (m.h) { m.pos.x += dx; m.pos.z += dz; } if (m.alive) go('hunt'); },
    follow(hero) { if (!m.alive) return; wipe(); for (const q of shots) q.on = false; strikes.length = 0; place(hero, -70, 16); go('hunt'); cut = 2.5; } };
}
