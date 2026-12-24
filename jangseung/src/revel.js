// 놀거리 셋: 순한 범을 타고 달리기, 도깨비와 씨름, 보따리를 메고 달아나는 금도깨비.
// 범과 씨름판은 지금 가장 가까운 마을 언저리에 놓인다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, wrap, yawTo, rnd, groundAt, waterAt, toon, outline } from './util.js';
import { build, muster, loft, meld, ball, cyl, many } from './bestiary.js';
import { GANGS } from './mobs.js';
import { PLAN } from './wilds.js';

const V = () => new THREE.Vector3(), PI = Math.PI, SEAT = 1.02, BIG = 1.5;

/** on: { hero, here(), clear(x, z, r), calm(), say, news, card, sound, shake, buzz, dust, ring, sparks, coin(p), earn(냥, 경험, p), prize(kind), join(m), leave(m) } */
export function createRevel(scene, on) {
  const H = on.hero, mat = toon('#ffffff', { vertexColors: true }), P = V(), Q = V(), $ = (s) => document.querySelector(s), ui = { box: $('#tug'), bar: $('#tug s'), note: $('#tug span'), pit: $('#tug p') }, told = new Set(); let home = '', site = null;
  const part = (geo, at, into, line = 0.014) => { const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.castShadow = true; if (line) outline(m, line); into.add(m); return m; };
  const figure = (G, id, rank, scale) => { const B = muster(G, id, rank), g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const F = { g, tilt, B, body: part(B.body, [0, 0, 0], tilt, 0.016), arm: part(B.arm, [B.wide, B.high, 0], tilt), armL: part(B.armL, [-B.wide, B.high, 0], tilt), legs: [-0.13, 0.13].map((x) => part(B.leg, [x, 0.76, 0], tilt)) }; g.scale.setScalar(scale); g.visible = false; scene.add(g); return F; };
  /** 마을 언저리의 빈 땅. */
  const flat = (x, z, r) => { const y = groundAt(x, z); return waterAt(x, z) < y - 0.6 && [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => Math.abs(groundAt(x + a, z + b) - y) < 0.32 * r + 0.3) && on.clear(x, z, r); };
  const spot = ([sx, sz], turn, r, far, ok = () => true) => { for (let d = far; d < far + 60; d += 5) for (let i = 0; i < 12; i++) { const a = turn + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.52, x = sx + Math.sin(a) * d, z = sz + Math.cos(a) * d; if (ok(x, z) && flat(x, z, r)) return { x, z }; } return null; };

  // ==== 범 타기 ====
  const cat = (() => { const G = build(['tiger', '순한 범', '#e09a3c', '#fff4dc', '#7fd6a0']), g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); part(G.body, [0, 0, 0], tilt, 0.016); const limbs = G.limbs.map(([geo, at, name]) => ({ q: part(geo, at, tilt, name === 'leg' ? 0 : 0.013), name }));
    // (안장과 고삐)
    part(meld([[loft([[0, 1.3, 0.34, 0.2, 0.05], [0, 1.36, 0.1, 0.27, 0.06], [0, 1.36, -0.18, 0.27, 0.06], [0, 1.4, -0.38, 0.18, 0.07]], 10, 3), '#a8262a'], [cyl(0.335, 0.335, 0.07, 16), '#5a2c1c', [0, 1.02, -0.04], [PI / 2, 0, 0]], [cyl(0.3, 0.3, 0.06, 16), '#d8a63a', [0, 1.22, -0.72], [PI / 2 - 0.5, 0, 0]], [ball(0.07), '#ffd24a', [0, 0.93, -0.88]]]), [0, 0, 0], tilt, 0.012);
    g.scale.setScalar(BIG); g.visible = false; scene.add(g); return { g, tilt, limbs, x: 0, z: 0, yaw: 0, step: 0, left: 0, w: 0 }; })(); let riding = false;
  const mount = () => { riding = true; H.mount = SEAT; H.fly = false; H.pos.set(cat.g.position.x, Math.max(H.pos.y, cat.g.position.y), cat.g.position.z); H.yaw = cat.yaw; H.dashT = 0; on.sound('roar'); on.dust(H.pos, 8); on.say('범을 탔다!', 'gold', 2.2); };
  const dismount = (hop = true) => { if (!riding) return; riding = false; H.mount = 0; cat.x = H.pos.x; cat.z = H.pos.z; cat.yaw = H.yaw; cat.left = 45; if (hop) { const c = Math.cos(H.yaw), s = Math.sin(H.yaw); H.vel.x = c * 7; H.vel.z = -s * 7; H.vel.y = 6; H.ground = false; } };
  const prance = (dt, t) => {
    const g = cat.g; if (riding && (H.fly || H.swim || H.dead || on.away())) dismount(false);
    if (riding) { g.visible = true; g.position.copy(H.pos); cat.yaw = H.yaw; } else { if (cat.left > 0) cat.left -= dt; else if (site?.cat && Math.hypot(cat.x - site.cat.x, cat.z - site.cat.z) > 1 && Math.hypot(cat.x - H.pos.x, cat.z - H.pos.z) > 45) { cat.x = site.cat.x; cat.z = site.cat.z; } g.visible = Boolean(site?.cat) && !on.away() && Math.hypot(cat.x - H.pos.x, cat.z - H.pos.z) < 260; if (!g.visible) return; g.position.set(cat.x, damp(g.position.y, groundAt(cat.x, cat.z), 14, dt), cat.z); if (Math.abs(g.position.y - groundAt(cat.x, cat.z)) > 4) g.position.y = groundAt(cat.x, cat.z); }
    const sp = riding ? Math.hypot(H.vel.x, H.vel.z) : 0, air = riding && !H.ground; cat.w = damp(cat.w, clamp(sp / 14), 9, dt); cat.step += sp * dt * 0.62; g.rotation.y = cat.yaw; cat.tilt.rotation.x = damp(cat.tilt.rotation.x, air ? clamp(-H.vel.y * -0.028, -0.35, 0.4) : Math.sin(cat.step * 2) * 0.07 * cat.w, 12, dt); cat.tilt.position.y = Math.abs(Math.sin(cat.step)) * 0.12 * cat.w + (riding ? 0 : Math.sin(t * 1.7) * 0.012);
    let n = 0; for (const { q, name } of cat.limbs) if (name === 'leg') { const i = n++; q.rotation.x = air ? (i < 2 ? 0.95 : -0.95) : Math.sin(cat.step + (i < 2 ? i * 0.5 : PI + i * 0.5)) * 0.85 * cat.w; } else if (name === 'tail') { q.rotation.y = Math.sin(t * 2.3) * 0.4; q.rotation.x = -0.2 * cat.w; }
    if (riding && H.ground && sp > 12 && Math.random() < dt * 16) on.dust(H.pos, 1); if (riding) H.saddle = cat.tilt.position.y * BIG;
  };

  // ==== 씨름 ====
  const foe = figure({ ...GANGS.dok, skin: '#c8583c', belly: '#f0b890', hair: '#2a1a14', top: ['#2c4a8c', '#2c4a8c', '#2c4a8c'], low: '#e8dcc0', trim: '#e8402e', arm: 'claw' }, 'ssireum', 2, 1.42), ring = new THREE.Group(); { const m = new THREE.Mesh(meld([[cyl(4.3, 4.5, 0.3, 32), '#d8bc82', [0, 0.02, 0]], ...many(20, (i) => [ball(0.42, 1.5, 0.75, 0.8), i % 2 ? '#c8402c' : '#efe4c8', [Math.sin(i * 0.314) * 4.4, 0.2, Math.cos(i * 0.314) * 4.4], [0, i * 0.314, 0]])]), mat); m.receiveShadow = true; ring.add(m); } ring.visible = false; scene.add(ring);
  let bout = null, wins = 0, rest = 0, fall = null, best = 0;
  const start = () => { if (rest > 0) { on.say('도깨비가 숨을 고르고 있다', '', 1.2); return; } if (riding) dismount(false); const y = Math.atan2(H.pos.x - site.ring.x, H.pos.z - site.ring.z); bout = { g: 0.5, t: 0, phase: 'pull', left: rnd(2.6, 1.6), yaw: y, hard: Math.min(wins, 6), kick: 0 }; H.fly = false; H.vel.set(0, 0, 0); ui.box.hidden = false; $('#say').className = ''; on.sound('array'); }, stop = (w) => { bout = null; ui.box.hidden = true; if (w) on.say(w, '', 1.4); };
  const press = () => { if (!bout) return; const b = bout; b.kick = 0.12; if (b.phase === 'brace') { b.g -= 0.085; on.sound('guard'); on.buzz(40); on.shake(0.2); } else { b.g += b.phase === 'gap' ? 0.105 : 0.046; on.sound(b.phase === 'gap' ? 'hit' : 'thump'); on.buzz(12); } };
  const settleBout = (won) => {
    const n = wins, y = bout.yaw; stop(); rest = won ? 4 : 2.5; if (won) { wins++; best = Math.max(best, wins); fall = { t: 0, x: -Math.sin(y), z: -Math.cos(y) }; on.shake(0.9); on.buzz([50, 30, 120]); on.sound('win'); on.ring(P.set(site.ring.x, groundAt(site.ring.x, site.ring.z) + 1, site.ring.z), '#ffd27a'); on.earn(70 + 35 * Math.min(n, 8), 60 + 20 * n, H.chest); on.prize(wins % 3 === 0 ? 'champ' : 'win', wins); on.card(wins % 3 === 0 ? '천하장사!' : '들배지기!', wins % 3 === 0 ? `씨름 ${wins}판을 내리 이겼다` : `${wins}판 내리 이겼다. 다음 판은 더 세다`); }
    else { wins = 0; H.vel.set(Math.sin(y) * 15, 9, Math.cos(y) * 15); H.ground = false; on.sound('slam'); on.shake(0.6); on.dust(H.pos, 14); on.say('넘어갔다! 붉을 때는 손을 멈추자', 'red', 1.8); }
  };
  const wrestle = (dt, t) => {
    const s = site?.ring, near = s && !on.away() && Math.hypot(s.x - H.pos.x, s.z - H.pos.z) < 230; ring.visible = foe.g.visible = Boolean(near); if (!near) { on.bare(0, 0, 0); if (bout) stop(); return; } on.bare(s.x, s.z, 5.4); const y0 = groundAt(s.x, s.z); ring.position.set(s.x, y0, s.z); rest -= dt; let hop = 0, lean = 0, x = s.x, z = s.z, yaw = yawTo(H.pos.x - s.x, H.pos.z - s.z), reach = 0.2 + Math.sin(t * 2) * 0.08, stomp = Math.sin(t * 2.4);
    if (bout) {
      const b = bout; b.t += dt; b.left -= dt; b.kick -= dt; if (!on.calm() || H.dead) { stop('싸움이 나서 씨름을 멈췄다'); return; }
      if (b.left <= 0) { if (b.phase === 'pull') { b.phase = 'brace'; b.left = rnd(1.15, 0.75); on.sound('glint'); } else if (b.phase === 'brace') { b.phase = 'gap'; b.left = Math.max(0.55, 0.95 - b.hard * 0.05); on.sound('charge'); } else { b.phase = 'pull'; b.left = rnd(2.4, 1.1); } }
      if (b.phase === 'pull') b.g -= (0.13 + b.hard * 0.028) * dt; ui.box.dataset.phase = b.phase; ui.bar.style.width = `${clamp(b.g) * 100}%`; const w = b.phase === 'brace' ? '멈춰!' : b.phase === 'gap' ? '지금이다! 연타!' : '공격을 연타'; if (ui.note.textContent !== w) ui.note.textContent = w;
      const k = (b.g - 0.5) * 2.6, sx = Math.sin(b.yaw), sz = Math.cos(b.yaw); x = s.x - sx * (0.62 + k); z = s.z - sz * (0.62 + k); H.pos.set(s.x + sx * (0.72 - k), y0 + 0.17, s.z + sz * (0.72 - k)); H.vel.set(0, 0, 0); H.ground = true; H.yaw = Math.atan2(sx, sz); H.safe = Math.max(H.safe, 0.2); if (b.t % 0.3 < dt) H.pose('palm', 0.45); yaw = b.yaw + PI; lean = 0.32 + (b.phase === 'brace' ? -0.2 : 0) + Math.sin(t * 24) * 0.02 - (b.kick > 0 ? 0.08 : 0); reach = 1.35; stomp = 0; if (Math.random() < dt * 9) on.dust({ x: s.x, y: y0 + 0.2, z: s.z }, 1);
      if (b.g >= 1) settleBout(true); else if (b.g <= 0) settleBout(false);
    }
    if (fall) { fall.t += dt; const k = clamp(fall.t / 0.7); hop = Math.sin(k * PI) * 3.2; x += fall.x * 3.4 * k; z += fall.z * 3.4 * k; lean = -PI / 2 * k; if (k >= 1 && !fall.hit) { fall.hit = true; on.sound('slam'); on.shake(0.5); on.dust({ x, y: groundAt(x, z), z }, 14); } if (fall.t > 2.6) fall = null; }
    foe.g.position.set(x, Math.max(y0 + 0.15, groundAt(x, z)) + hop + (lean < -1 ? 0.35 : 0), z); foe.g.rotation.y += wrap(yaw - foe.g.rotation.y) * (1 - Math.exp(-9 * dt)); foe.tilt.rotation.x = -lean; foe.arm.rotation.x = damp(foe.arm.rotation.x, reach, 12, dt); foe.armL.rotation.x = damp(foe.armL.rotation.x, reach, 12, dt); foe.legs[0].rotation.x = Math.max(0, stomp) * 0.5; foe.legs[1].rotation.x = Math.max(0, -stomp) * 0.5;
  };

  // ==== 금도깨비 ====
  const imp = figure({ ...GANGS.dok, skin: '#f2c23a', belly: '#fff0b0', hair: '#fff6d8', eye: '#ffffff', top: ['#c8302c', '#c8302c', '#c8302c'], low: '#7a1c24', arm: 'claw' }, 'geum', 0, 0.92); part(meld([[loft([[0, 0.98, 0.3, 0.12], [0, 1.1, 0.5, 0.42, 0.4], [0, 1.45, 0.56, 0.48, 0.44], [0, 1.8, 0.42, 0.2, 0.18], [0, 1.92, 0.38, 0.09], [0, 2.08, 0.38, 0.17]], 12, 3), (p, n, o) => o.set(p.y > 1.76 && p.y < 1.95 ? '#d8a63a' : '#7a4a9a')], ...many(7, (i) => [ball(0.09, 1, 0.35, 1), '#ffd83a', [Math.sin(i * 2.4) * 0.13, 2.1 + (i % 3) * 0.05, 0.38 + Math.cos(i * 2.4) * 0.12], [i, 0, i]])]), [0, 0, 0], imp.tilt, 0.016);
  let wait = 38, caught = 0; const HP = 460, R = 0.6, TALL = 2;
  const m = { mob: true, imp: true, id: 'mob', rank: 1, name: '금도깨비', full: '보따리를 멘 금도깨비', max: HP, hp: HP, tough: 9, eye: 1.5, thin: true, lines: {}, hue: '#ffd24a', pos: imp.g.position, g: imp.g, push: V(), v: V(), yaw: 0, phase: 1, tasks: [], act: [], mark: null, poise: 0, alive: false, state: 'gone', t: 0, next: 0, flash: 0, down: false, cold: 0, hit: false, home: V(), camp: { up: true, mobs: [], x: 0, z: 0, i: 'imp' },
    unmark() {}, show(v) { imp.g.visible = v; }, reset() {}, aim: (o) => o.set(m.pos.x, m.pos.y + 1.1, m.pos.z), spot: (_, k = 0) => m.aim(V()).add(P.set(rnd(k, -k) * 0.2, rnd(0.3, -0.3), rnd(k, -k) * 0.2)),
    reach: (p, pad = 1) => m.alive && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < R + pad * 0.62 + 0.35 && p.y > m.pos.y - 1 - pad * 0.3 && p.y < m.pos.y + TALL + 0.4 + pad * 0.6,
    graze(a, b) { m.aim(Q); const X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z, k = clamp(((Q.x - a.x) * X + (Q.y - a.y) * Y + (Q.z - a.z) * Z) / (X * X + Y * Y + Z * Z || 1)); P.set(a.x + X * k, a.y + Y * k, a.z + Z * k); return P.distanceTo(Q) < R + 1.5 ? m.aim(V()) : null; },
    hurt(d) { if (!m.alive) return 0; d = Math.min(d, HP * 0.3); /* (한 방에 끝나지 않는다: 때릴 때마다 돈을 흘린다) */ m.hp -= d; m.flash = 0.13; if (m.state === 'giggle') go('flee'); if (on.time() - m.last > 0.25) { m.last = on.time(); on.earn(9, 2, m.aim(V())); } if (m.hp <= 0) { m.hp = 0; m.alive = false; m.held = null; go('die'); caught++; on.sound('win'); on.shake(0.5); on.ring(m.aim(V()), '#ffd24a'); for (let i = 0; i < 26; i++) on.coin(m.aim(P)); on.earn(240 + 40 * Math.min(caught, 6), 160, m.aim(V())); on.prize('imp', caught); on.card('금도깨비를 잡았다!', '보따리가 터져 금이 쏟아졌다'); } return d; } };
  const go = (s) => { m.state = s; m.t = 0; }, gone = () => { if (m.state === 'gone') return; m.alive = false; m.held = null; m.state = 'gone'; imp.g.visible = false; on.leave(m); wait = rnd(120, 75); };
  const lure = (dist = rnd(26, 19)) => { if (m.state !== 'gone') return false; for (let i = 0; i < 24; i++) { const a = on.view() + PI + rnd(1, -1) * (0.5 + i * 0.1), x = H.pos.x + Math.sin(a) * dist, z = H.pos.z + Math.cos(a) * dist; if (!flat(x, z, 1.4)) continue; Object.assign(m, { hp: HP, alive: true, poise: 0, held: null, jam: 0, last: -9, life: 0, lx: undefined, turn: rnd(1, -1) }); m.push.set(0, 0, 0); m.camp.mobs = [m]; m.pos.set(x, groundAt(x, z), z); m.home.copy(m.pos); imp.g.visible = true; imp.tilt.rotation.set(0, 0, 0); go('giggle'); on.join(m); on.dust(m.pos, 12); on.ring(m.pos, '#ffd24a'); on.sound('glint'); on.news(['금도깨비다! 달아나기 전에 잡아라', 'gold', 2.2]); return true; } return false; };
  const scamper = (dt, t, live) => {
    if (m.state === 'gone') { if (live && on.calm() && !bout && H.alt < 6 && !on.away()) { wait -= dt; if (wait <= 0 && !lure()) wait = 6; } return; } if (on.away()) { gone(); return; }
    m.t += dt; m.life += dt; if (m.held) { imp.arm.rotation.x = imp.armL.rotation.x = 2.6 + Math.sin(t * 20) * 0.3; return; } const dx = m.pos.x - H.pos.x, dz = m.pos.z - H.pos.z, d = Math.hypot(dx, dz) || 1; let sp = 0, hop = 0;
    if (m.state === 'reel') { if (m.t > 0.7) go('flee'); } else if (m.state === 'giggle') { m.yaw = yawTo(-dx, -dz); hop = Math.abs(Math.sin(t * 9)) * 0.35; if (m.t > 3.4 || d < 11) { go('flee'); on.sound('glint'); } }
    else if (m.state === 'flee') {
      const tired = m.life % 7 > 5.7; sp = tired ? 4.2 : clamp(15.5 - d * 0.2, 9, 12.8); m.turn += (Math.sin(t * 1.1 + m.pos.x * 0.03) * 0.9 - m.turn) * dt * 2; const a0 = Math.atan2(dx, dz) + m.turn; for (const e of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const a = a0 + e, x = m.pos.x + Math.sin(a) * 3, z = m.pos.z + Math.cos(a) * 3; if (waterAt(x, z) > groundAt(x, z) + 0.4 || Math.abs(groundAt(x, z) - m.pos.y) > 3.4 || (e === 0 || Math.abs(e) < 1.7) && !on.clear(x, z, 0.8)) continue; m.v.x = damp(m.v.x, Math.sin(a) * sp, 7, dt); m.v.z = damp(m.v.z, Math.cos(a) * sp, 7, dt); break; }
      m.pos.x += m.v.x * dt; m.pos.z += m.v.z * dt; m.yaw = yawTo(m.v.x, m.v.z); hop = Math.abs(Math.sin(t * 11)) * 0.28; if (Math.random() < dt * 5) on.coin(m.aim(P), 1); if (m.life > 32 || d > 95) { on.say('금도깨비가 웃으며 사라졌다', '', 1.6); on.dust(m.pos, 14); on.ring(m.pos, '#ffd24a'); gone(); return; }
      if (tired && Math.random() < dt * 6) on.sparks(m.aim(P), 1, '#bfe8ff', 3);
    } else if (m.state === 'die') { imp.tilt.rotation.x = damp(imp.tilt.rotation.x, 1.5, 8, dt); if (m.t > 1.6) { on.dust(m.pos, 10); gone(); return; } }
    m.pos.addScaledVector(m.push, dt); m.push.multiplyScalar(Math.exp(-4 * dt)); m.pos.y = groundAt(m.pos.x, m.pos.z); imp.tilt.position.y = hop; imp.g.rotation.y += wrap(m.yaw - imp.g.rotation.y) * (1 - Math.exp(-12 * dt)); const w = m.state === 'flee' ? 1 : 0.15, s = Math.sin(t * 17); imp.legs[0].rotation.x = s * 0.9 * w; imp.legs[1].rotation.x = -s * 0.9 * w; imp.arm.rotation.x = -s * 0.8 * w + (m.state === 'giggle' ? 2.4 : 0); imp.armL.rotation.x = s * 0.8 * w; m.flash -= dt; imp.g.scale.setScalar(0.92 * (m.flash > 0 ? 1.1 : 1));
  };

  // ==== 자리 ====
  let look = 0; const place = () => { const id = on.here(); if ((look -= 1) > 0 && home === id) return; look = 45; if (riding || bout) { home = id; return; } let s = null, low = 1e9; PLAN[id].sites.forEach((q, i) => { const d = Math.hypot(q[0] - H.pos.x, q[1] - H.pos.z); if (d < low) { low = d; s = i; } }); if (home === id && (site?.i === s || low > 200)) return; if (site && site.i === s && home === id) return; if (low > 200 && home === id) return; home = id; const p = PLAN[id].sites[s]; site = { i: s, cat: spot(p, 2.4 + s, 2, 17), ring: spot(p, 5.4 + s, 5, 24) }; if (site.cat) { cat.x = site.cat.x; cat.z = site.cat.z; cat.yaw = Math.atan2(cat.x - p[0], cat.z - p[1]); cat.left = 0; } };
  const X = {
    get riding() { return riding; }, get on() { return bout !== null; }, get imp() { return m; }, get site() { return site; }, get bout() { return bout; }, get wins() { return wins; }, ring, spot, figure, press, lure, mount, dismount, stop: () => stop('씨름을 그만두었다'), cat, foe,
    near(p) {
      if (bout) return { name: '씨름', hint: () => '그만두기', use: X.stop }; if (site?.ring && ring.visible && Math.hypot(p.x - site.ring.x, p.z - site.ring.z) < 6.2 && Math.abs(p.y - ring.position.y) < 4) return { name: wins ? `씨름꾼 도깨비 · ${wins}연승` : '씨름꾼 도깨비', hint: () => '씨름하기', use: start };
      if (!riding && cat.g.visible && Math.hypot(p.x - cat.x, p.z - cat.z) < 4.4 && Math.abs(p.y - cat.g.position.y) < 4) return { name: '순한 범', hint: () => '올라타기', use: mount }; return null;
    },
    /** 다른 말 걸 것이 없을 때. */
    last: () => (riding ? { name: '순한 범', hint: () => '내리기', use: () => dismount() } : null),
    /** 몸이 있는 것들: [x, z, 반지름] */
    bodies: () => { const L = []; if (!riding && cat.g.visible) { const s = Math.sin(cat.yaw), c = Math.cos(cat.yaw); for (const k of [-0.95, 0, 0.95]) L.push([cat.x + s * k, cat.z + c * k, 1]); } if (!bout && foe.g.visible) L.push([foe.g.position.x, foe.g.position.z, 1.1]); return L; },
    shift(dx, dz) { gone(); home = ''; look = 0; cat.x += dx; cat.z += dz; }, reset() { stop(); if (riding) dismount(false); gone(); wait = 38; home = ''; site = null; look = 0; wins = 0; fall = null; },
    update(dt, t, live) { if (live) place(); prance(dt, t); wrestle(dt, t); scamper(dt, t, live); if (live && !told.has('cat') && cat.g.visible && !riding && Math.hypot(cat.x - H.pos.x, cat.z - H.pos.z) < 26) { told.add('cat'); on.news(['순한 범이 있다. 다가가서 올라탈 수 있다', 'gold', 2.4]); } if (live && !told.has('ring') && ring.visible && Math.hypot(ring.position.x - H.pos.x, ring.position.z - H.pos.z) < 24) { told.add('ring'); on.news(['씨름판이다. 도깨비가 한판 붙자고 한다', 'gold', 2.4]); } },
  }; return X;
}
