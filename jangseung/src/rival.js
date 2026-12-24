// 추격자: 나만 한 몸집으로 하늘을 날며, 어느 한쪽이 죽을 때까지 쫓아오는 중간보스. 땅마다 그곳의 괴물이 온다.
// 움직임은 주인공과 같은 뼈대(hero.js)를 쓰되 몸은 brutes.js에서 따로 빚고, 맞는 셈은 산채의 적들(mobs.js)과 같은 꼴이라 모든 무기와 무공이 그대로 통한다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, wrap, yawTo, rnd, groundAt, waterAt, toon } from './util.js';
import { createHero } from './hero.js';
import { FERAL, usable, createFeral, shotOf, kindsOf } from './feral.js';

export const RIVALS = {
  cheon: { name: '억새 허수아비', full: '추격자 억새 허수아비', arm: 'sword', cry: '참새 대신… 네 놈을 쫓으마', dye: { brute: 'cheon', glow: '#ff7fae' } },
  yeo: { name: '단풍 원숭이장수', full: '추격자 단풍 원숭이장수', arm: 'spear', cry: '내 숲의 거름이 되어라', dye: { brute: 'yeo', glow: '#ff6a2c' } },
  yong: { name: '용소 물고기인간', full: '추격자 용소 물고기인간', arm: 'spear', cry: '물 밑으로 끌고 가 주마', dye: { brute: 'yong', glow: '#58dcff' } },
  bul: { name: '용암 바위귀신', full: '추격자 용암 바위귀신', arm: 'sword', cry: '뼈까지 녹여 주지', dye: { brute: 'bul', glow: '#ff9a2e' } },
  gu: { name: '달고개 서리귀신', full: '추격자 달고개 서리귀신', arm: 'sword', cry: '크르르… 얼려서 먹어 주마', dye: { brute: 'gu', glow: '#7fd4ff' } },
  san: { name: '큰뫼 멧돼지장군', full: '추격자 큰뫼 멧돼지장군', arm: 'sword', cry: '내 산에서 나가라', dye: { brute: 'san', glow: '#ffd84a' } },
  dok: { name: '버섯 뿔도깨비', full: '추격자 버섯 뿔도깨비', arm: 'sword', cry: '씨름 한판 하자, 지면 버섯 밥이다', dye: { brute: 'dok', glow: '#7dffe0' } },
  sa: { name: '모래 천산갑장수', full: '추격자 모래 천산갑장수', arm: 'spear', cry: '한 방이면 모래에 묻힌다', dye: { brute: 'sa', glow: '#ffc24a' } },
  noe: { name: '벼락 수정술사', full: '추격자 벼락 수정술사', arm: 'sword', cry: '천둥이 울면 내 늑대들이 나선다', dye: { brute: 'noe', glow: '#ffe45a' } },
};
const HP = 3400, POISE = 46, SIZE = 1.3, N = 96, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** on: { touch(m, dmg, from, o), slain(m), back(m, p), sound, glint(p), ember(p, c), burst(p, c, k), mark, free, zap(m, x, z), slam(m, p, r), rock(m, x, z, t), smash, say(m), down(m), rage(m), trail(h, c), eye() } */
export function createRival(scene, on, glow) {
  const bodies = {}, P = V(), Q = V(), D = V(), W = V(), M = new THREE.Matrix4(), qa = new THREE.Quaternion(), one = V(1, 1, 1), qb = new THREE.Quaternion(), UP = V(0, 1, 0), SIDE = V(1, 0, 0), FWD = V(0, 0, -1), still = { land() {}, dead() {}, fell() {}, alight() {}, slash() {} };
  // 탄: 알맹이와 빛무리를 한꺼번에 그린다
const flock = {}, hide = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), herd = (land, kind) => flock[land + kind] ??= (() => { const g = new THREE.InstancedMesh(shotOf(land, kind), hide, N); g.frustumCulled = false; g.visible = false; scene.add(g); return g; })(), aura = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), N); aura.frustumCulled = false; aura.visible = false; scene.add(aura); const E = new THREE.Euler(0, 0, 0, 'YXZ');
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
  const fire = (from, dir, sp, o = {}) => { const q = shots.find((s) => !s.on); if (!q) return null; Object.assign(q, { on: true, t: 0, life: 4, home: 0, dmg: 8, back: false, hold: null, size: 1, turn: 0, kind: kindsOf(m.land)[0], halo: 0.7, g: 0, boom: 0, roll: 0, spin: 0, tumble: false, bank: 0, flap: 0, curl: 0, slow: 0, swell: 0, hunt: 0, wide: 0, through: false, land: null, grow: 0 }, o); q.p.copy(from); q.v.copy(dir).normalize().multiplyScalar(sp); return q; };
  const lead = (hero, sp) => { const t = m.aim(Q).distanceTo(hero.chest) / sp; return W.copy(hero.chest).addScaledVector(hero.vel, t * 0.55).sub(Q); }, look = (hero) => { m.h.yaw += wrap(yawTo(hero.pos.x - m.pos.x, hero.pos.z - m.pos.z) - m.h.yaw) * 0.25; }, pose = (n, t) => m.h.pose(n, t), swing = (i = 0) => { const h = m.h; h.cut = i; h.cutLen = 0.4; h.cutT = 0.4; h.cutDone = true; };
  const strikeNear = (hero, r, dmg, push = 12) => { if (hero.chest.distanceTo(m.aim(Q)) < r) { const k = on.touch(m, dmg, m.pos, { push }); if (k === 'parry' && m.state === 'move') { wipe(); go('reel'); } return k; } return 'far'; }, glint = () => on.glint(m.aim(V()).setY(m.pos.y + 2.3));

  const strikes = [];
  /** 빛줄기를 놓고, 땅에 닿기까지의 길이를 돌려준다. */
  const lay = (k, dir) => { bd.copy(dir); m.aim(Q).addScaledVector(bd, 0.9); let far = 70; for (let s = 2; s < 70; s += 1.6) if (Q.y + bd.y * s < groundAt(Q.x + bd.x * s, Q.z + bd.z * s)) { far = s; break; } beam.visible = true; beam.position.copy(Q); beam.quaternion.setFromUnitVectors(FWD, bd); const w = k < 1 ? 0.12 : 0.9 + rnd(0.25); beam.scale.set(w, w, far); thick.material.opacity = k < 1 ? 0.5 : 0.55; return far; };
  const feral = createFeral(scene, { m, on, fire, later, during, strikeNear, look, lead, pose, swing, glint, beam: lay, dark: () => { beam.visible = false; }, time: () => T, dt: () => DT, bolt: (x, z, r = 3.6, t = 0.8) => strikes.push({ t, x, z, r, k: on.mark(x, z, r, t) }) }), MOVES = feral.DO;

  function summon(id, hero) {
    const R = RIVALS[id]; wipe(); strikes.length = 0; if (m.h && m.h !== bodies[id]) m.h.show(false); if (!bodies[id]) { bodies[id] = createHero(scene, still, R.dye); bodies[id].wield(R.arm); bodies[id].root.scale.setScalar(SIZE); } m.h = bodies[id]; m.h.reset(); m.pos = m.h.pos; m.g = m.h.root; m.land = id; camp.land = id; m.name = R.name; m.full = R.full; m.color = R.dye.glow;
    feral.clear(); thick.material.color.set(m.color); aura.material.color.set(m.color); Object.assign(m, { hp: HP, poise: 0, phase: 1, alive: true, down: false, cold: 0, hold: false }); last = ''; place(hero, 46, 24); m.h.show(true); m.h.fly = true; m.h.ground = false; go('enter'); camp.up = true; on.say(m, R.cry);
  }
  const place = (hero, r, y) => { const a = hero.yaw + rnd(0.5, -0.5), x = hero.pos.x - Math.sin(a) * r, z = hero.pos.z - Math.cos(a) * r; m.pos.set(x, Math.max(groundAt(x, z) + 3, hero.pos.y + y), z); m.h.vel.set(0, 0, 0); };
  /** keep: 몸은 쓰러진 자리에 남긴다. */
  let relic = false; function clear(keep = false) { relic = keep; wipe(); for (const q of shots) q.on = false; strikes.splice(0).forEach((s) => on.free(s.k)); feral.clear(); m.alive = false; camp.up = false; if (m.h && !keep) m.h.show(false); go('gone'); aura.visible = false; for (const k in flock) flock[k].visible = false; }

  let stir = false; function update(dt, t, hero, active) {
    DT = dt;
    // 벼락
    for (const s of [...strikes]) if ((s.t -= dt) <= 0) { strikes.splice(strikes.indexOf(s), 1); on.free(s.k); if (m.alive) on.zap(m, s.x, s.z, s.r); }
    fly(dt, hero); if (feral.busy || stir) { stir = feral.busy > 0; feral.tend(dt, hero); } if (m.state === 'gone') { if (relic && m.h && hero.pos.distanceTo(m.pos) < 300) { m.pos.y = damp(m.pos.y, groundAt(m.pos.x, m.pos.z), 8, dt); m.h.vel.set(0, 0, 0); m.h.dead = true; m.h.drive(dt, t); } return; } let d = dt; if (m.cold > 0) { m.cold -= dt; d *= 0.5; if (Math.random() < 0.3) on.ember(m.aim(P), '#bff0ff'); } T += d; const h = m.h, st = m.state; m.poise = Math.max(0, m.poise - dt * 1.6);
    const dx = hero.pos.x - m.pos.x, dz = hero.pos.z - m.pos.z, l = Math.hypot(dx, dz) || 1, dy = hero.pos.y - m.pos.y, far = Math.hypot(l, dy); h.fly = !m.down && st !== 'die'; h.ground = m.down && m.pos.y < groundAt(m.pos.x, m.pos.z) + 0.1; h.dead = st === 'die';
    if (st === 'enter') { h.yaw = yawTo(dx, dz); h.vel.lerp(P.set(dx, dy + 5, dz).multiplyScalar(far > 16 ? 1.5 : 0.1), 1 - Math.exp(-5 * d)); if (T > 1.7) { go('hunt'); cut = 0.3; } }
    else if (st === 'hunt') {
      m.hold = !active || hero.dead; const keep = m.hold ? 42 : ['cheon', 'yong', 'dok', 'noe'].includes(m.land) ? 9 : 15, side = Math.sin(t * 0.37 + 1) > 0 ? 1 : -1, sp = far > 60 ? 46 : far > 24 ? 30 : 13, push = clamp((l - keep) / 6, -1, 1); if (far > 190) { place(hero, 60, 12); on.burst(m.aim(P), m.color, 1); }
      P.set((dx / l) * push - (dz / l) * side * 0.62, 0, (dz / l) * push + (dx / l) * side * 0.62).multiplyScalar(sp); P.y = clamp((hero.pos.y + (m.hold ? 26 : 2.6 + 1.6 * Math.sin(t * 0.9)) - m.pos.y) * 2.4, -26, 26); h.vel.lerp(P, 1 - Math.exp(-3.4 * d)); h.yaw += wrap(yawTo(dx, dz) - h.yaw) * (1 - Math.exp(-9 * d)); cut -= d;
      if (!m.hold && cut <= 0 && far < 40) { const pool = usable(m.land, hero, last); last = m.force || pool[Math.floor(Math.random() * pool.length)]; go('move'); L = MOVES[last](hero); }
    } else if (st === 'move') {
      for (const k of [...tasks]) if (m.state === 'move' && T >= k.at) { tasks.splice(tasks.indexOf(k), 1); k.f(); } if (m.state === 'move') for (const a of [...acts]) if (T >= a.a && T < a.b) { a.f(T); if (m.state !== 'move') break; } if (!acts.some((a) => T >= a.a && T < a.b)) h.vel.multiplyScalar(Math.exp(-3 * d));
      if (m.state === 'move' && T > L) { wipe(); go('hunt'); cut = rnd(1.7, 0.9) * (m.phase === 2 ? 0.65 : 1) / m.pace; }
    } else if (st === 'reel') { h.vel.lerp(P.set((-dx / l) * 11, 1, (-dz / l) * 11), 0.12); h.hurtT = 0.1; if (T > 0.9) { go('hunt'); cut = 0.8; } }
    else if (st === 'fall') { h.vel.x *= 0.94; h.vel.z *= 0.94; h.vel.y -= 30 * d; h.hurtT = 0.1; if (T > 3.4) { m.down = false; go('hunt'); cut = 1; h.vel.y = 9; } }
    else if (st === 'rage') { h.vel.multiplyScalar(0.9); if (h.castT <= 0) h.pose('seal', 1.4); if (Math.random() < 0.6) on.burst(m.aim(P), m.color, 0.5); if (T > 1.5) { on.burst(m.aim(P), m.color, 2); go('hunt'); cut = 0.3; } }
    else if (st === 'die') { h.vel.x *= 0.96; h.vel.z *= 0.96; h.vel.y -= 22 * d; if (T > 2.6) { on.burst(m.aim(P), m.color, 2); clear(true); return; } }
    m.pos.addScaledVector(h.vel, d); const gy = groundAt(m.pos.x, m.pos.z), low = Math.max(gy, waterAt(m.pos.x, m.pos.z)), fl = h.fly && T > 0 ? low + 1.1 : low; if (m.pos.y < fl) { m.pos.y = h.fly ? damp(m.pos.y, fl, 14, dt) : fl; if (h.vel.y < 0) h.vel.y = 0; } if (h.vel.lengthSq() > 16900) h.vel.setLength(130);
    h.safe = 0; h.beast.frenzy = m.phase === 2; h.drive(d, t); if (h.fly && h.root.visible) on.trail(h, m.color, m.phase === 2 ? 2 : 1);
  }
  function fly(dt, hero) {
    live = 0; for (const k in flock) flock[k].count = 0; for (let i = 0; i < N; i++) { const q = shots[i]; if (!q.on) continue;
      q.t += dt; if (q.hold !== null) { const a = q.hold + q.t * 1.4; m.aim(Q); q.p.set(Q.x + Math.cos(a) * 2.3 * Math.min(1, q.t * 3), Q.y + 0.3 + Math.sin(a) * 2.3 * Math.min(1, q.t * 3), Q.z); q.v.copy(hero.chest).sub(q.p).normalize().multiplyScalar(0.01); }
      else {
        if (q.home && !q.back) { const sp = damp(q.v.length(), q.turn, 1.6, dt); W.copy(hero.chest).sub(q.p).normalize().multiplyScalar(sp); const k = q.t > 0.35 && q.t < 3.4 ? clamp(((q.home + q.t * 1.5) * dt * sp) / Math.max(W.distanceTo(q.v), 0.01)) : 0; q.v.lerp(W, k).setLength(sp); }
        if (!q.back) {
          if (q.g) q.v.y -= q.g * dt; if (q.curl) q.v.applyAxisAngle(UP, q.curl * dt); if (q.slow) q.v.multiplyScalar(1 + (q.slow * 2 - 0.4) * dt); if (q.swell) q.size += q.swell * dt; if (q.grow) q.size += q.grow * dt;
          // 되돌아오는 낫: 손에 닿으면 사라진다
          if (q.boom && q.t > q.boom * 0.6) { const sp = Math.min(38, 14 + q.t * 14); W.copy(m.aim(Q)).sub(q.p); if (q.t > q.boom && W.length() < 1.6) { q.on = false; on.sound('sweep'); continue; } q.v.lerp(W.normalize().multiplyScalar(sp), 1 - Math.exp(-4.5 * dt)); }
          if (q.hunt) { W.copy(hero.pos).sub(q.p).setY(0); const a = Math.atan2(q.v.x, q.v.z), b = Math.atan2(W.x, W.z); q.v.applyAxisAngle(UP, clamp(wrap(b - a), -q.hunt * dt, q.hunt * dt)); }
        } q.p.addScaledVector(q.v, dt); if (q.roll && !q.back) q.p.y = damp(q.p.y, Math.max(groundAt(q.p.x, q.p.z), waterAt(q.p.x, q.p.z)) + q.roll * q.size + (q.tumble ? 0 : Math.abs(Math.sin(q.t * 11)) * 0.35), 16, dt);
      }
      const gy = groundAt(q.p.x, q.p.z), down = !q.roll && q.p.y < (q.land ? Math.max(gy, waterAt(q.p.x, q.p.z)) : gy) + 0.05; let end = q.t > q.life || (down && q.hold === null); if (down && q.land && !q.back && m.alive) { q.on = false; q.land(q.p.clone()); }
      if (q.back) { if (m.reach(q.p, 1.2)) { on.back(m, q.p); end = true; } } else if (!end && q.hold === null && q.p.distanceTo(hero.chest) < (q.wide || 0.95 + q.size * 0.12)) { const r = m.alive ? on.touch(m, q.dmg, q.p, { push: 5 }) : 'miss'; if (r === 'parry') { q.back = true; q.roll = q.g = 0; q.t = 0; q.life = 4; q.v.copy(m.aim(Q)).sub(q.p).normalize().multiplyScalar(52); } else if ((r === 'hit' || r === 'block') && !q.through) end = true; }
      if (end) { q.on = false; if (!q.land && q.p.distanceTo(hero.pos) < 60) on.pop(q.p, m.color ?? '#fff'); } if (!q.on) continue;
      const s = 0.9 * q.size, sp = Math.hypot(q.v.x, q.v.z), g = herd(m.land, q.kind); E.set(q.roll && !q.tumble ? 0 : Math.atan2(q.v.y, sp || 1e-4), Math.atan2(-q.v.x, -q.v.z), q.bank); qa.setFromEuler(E); if (q.spin || q.tumble) qa.multiply(qb.setFromAxisAngle(q.tumble ? SIDE : UP, q.t * (q.tumble ? -(q.spin || 21 / q.size) : q.spin)));
      g.setMatrixAt(g.count++, M.compose(q.p, qa, W.set(q.flap ? s * (0.72 + 0.32 * Math.sin(q.t * 22 + i)) : s, s, s))); if (q.halo) aura.setMatrixAt(live++, M.compose(q.p, on.eye(), W.setScalar(s * q.halo * 1.5))); }
    aura.visible = live > 0; aura.count = live; aura.instanceMatrix.needsUpdate = true; for (const k in flock) { const g = flock[k]; g.visible = g.count > 0; g.instanceMatrix.needsUpdate = true; }
  }
  return { m, shots, strikes, MOVES, summon, clear, update, get on() { return m.state !== 'gone'; }, get relic() { return relic; }, get beam() { return beam.visible; }, get T() { return T; },
    /** 산을 넘어도 뒤따라온다. */
    get names() { return FERAL[m.land]; }, feral,
    shift(dx, dz) { feral.clear(); for (const q of shots) q.on = false; strikes.splice(0).forEach((s) => on.free(s.k)); wipe(); if (m.h) { m.pos.x += dx; m.pos.z += dz; } if (m.alive) go('hunt'); },
    follow(hero) { feral.clear(); if (!m.alive) return; wipe(); for (const q of shots) q.on = false; strikes.length = 0; place(hero, -70, 16); go('hunt'); cut = 2.5; } };
}
