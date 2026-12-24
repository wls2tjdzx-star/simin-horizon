// 주인공: 검은 장포에 붉은 망토를 두른 천마. 길손들은 옛 차림 그대로 도포에 갓을 쓴다. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { fence } from './wilds.js';
import { REALM, ARENA, POND, waterAt, clamp, lerp, damp, wrap, yawTo, smooth, toon, shape, Ribbon, groundAt } from './util.js';
import { armOf, forge } from './arms.js';
import { demonGarb, createRides, RIDES } from './garb.js';
import { createAscend, MAD } from './ascend.js';
import { BRUTES, flesh, whirl } from './brutes.js';
import { relic } from './relics.js';

export const HERO = { hp: 100, qi: 100, dashes: 3, gourds: 5, speed: 9.5, breath: 26, parry: 0.42, guard: 0.95, sky: 70, soar: 20, climb: 9, wind: 7, lift: 15 };

export function createHero(scene, on, dye = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); scene.add(root); root.add(body); body.add(torso); torso.add(head);
  const wildling = BRUTES[dye.brute]; body.position.y = 0.95; torso.position.y = 0.08; head.position.y = 0.68; if (wildling) head.position.set(...wildling.neck);
  const cloth = toon(dye.cloth ?? '#28222e', { side: THREE.DoubleSide }), blue = toon(dye.trim ?? '#a3151f'), plainly = dye.look === 'gat', bare = Boolean(wildling), skin = toon(plainly ? '#e6b48e' : '#efcdb4'), hair = toon('#1c1a1e'), black = toon('#22242b', { side: THREE.DoubleSide }), red = toon('#b3322a'), steel = toon('#dfe9ee', { emissive: '#4d6a78' }), gold = toon('#c99a3a'), L = 0.014;

  if (!bare) {
  // 몸통과 옷깃
  shape(new THREE.CylinderGeometry(0.2, 0.17, 0.5, 14).scale(1.12, 1, 0.8), cloth, torso, { at: [0, 0.27, 0], line: L });
  shape(new THREE.SphereGeometry(0.21, 14, 8).scale(1.18, 0.55, 0.78), cloth, torso, { at: [0, 0.5, 0], line: L });
  for (const s of [-1, 1]) shape(new THREE.BoxGeometry(0.05, 0.44, 0.02), blue, torso, { at: [s * 0.055, 0.38, -0.155], rot: [0.1, 0, s * 0.3] });
  shape(new THREE.CylinderGeometry(0.19, 0.2, 0.085, 14).scale(1.12, 1, 0.85), red, torso, { at: [0, 0.07, 0], line: L });
  // 머리와 갓
  shape(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 8), skin, head, { at: [0, -0.04, 0] });
  shape(new THREE.SphereGeometry(0.135, 16, 12).scale(0.92, 1.12, 0.98), skin, head, { at: [0, 0.13, 0], line: L });
  shape(new THREE.SphereGeometry(0.142, 16, 12, 0, 6.29, 0, 1.75).scale(0.96, 1.08, 1), hair, head, { at: [0, 0.15, 0.022] });
  for (const s of [-1, 1]) { shape(new THREE.SphereGeometry(0.017, 6, 5).scale(1.2, 1, 0.5), hair, head, { at: [s * 0.05, 0.13, -0.127], cast: false }); shape(new THREE.BoxGeometry(0.05, 0.011, 0.01), hair, head, { at: [s * 0.052, 0.168, -0.128], rot: [0, 0, -s * 0.2], cast: false }); }
  if (plainly) { const hat = new THREE.Group(); hat.position.set(0, 0.245, 0.01); hat.rotation.x = -0.07; head.add(hat);
  shape(new THREE.LatheGeometry([[0.125, 0.012], [0.25, 0.004], [0.375, -0.026], [0.378, -0.034], [0.25, -0.006], [0.12, 0]].map((p) => new THREE.Vector2(...p)), 28), black, hat, { line: 0.008 });
  shape(new THREE.CylinderGeometry(0.102, 0.132, 0.185, 18), black, hat, { at: [0, 0.095, 0], line: 0.01 }); shape(new THREE.CylinderGeometry(0.134, 0.136, 0.025, 18), red, hat, { at: [0, 0.018, 0] }); }
  }

  // 팔다리
  const limb = (into, at) => { const g = new THREE.Group(); g.position.set(...at); into.add(g); return g; };
  const arm = (s) => {
    const a = limb(torso, bare ? [s * wildling.sh[0], wildling.sh[1], 0] : [s * 0.245, 0.5, 0]); if (bare) return [a, limb(a, [0, -wildling.up, 0])]; shape(new THREE.CylinderGeometry(0.075, 0.085, 0.3, 9), cloth, a, { at: [0, -0.13, 0], line: L });
    const e = limb(a, [0, -0.28, 0]); shape(new THREE.CylinderGeometry(0.08, 0.15, 0.28, 10).scale(0.8, 1, 1.15), cloth, e, { at: [0, -0.11, 0.02], line: L }); shape(new THREE.CylinderGeometry(0.152, 0.154, 0.03, 10).scale(0.8, 1, 1.15), blue, e, { at: [0, -0.245, 0.02] });
    shape(new THREE.SphereGeometry(0.052, 8, 6), skin, e, { at: [0, -0.3, 0], line: 0.01 }); return [a, e];
  };
  const leg = (s) => {
    const a = limb(body, [s * (wildling?.hip ?? 0.1), 0, 0]); if (bare) return [a, limb(a, [0, -0.45, 0])]; shape(new THREE.CylinderGeometry(0.095, 0.08, 0.46, 9), cloth, a, { at: [0, -0.22, 0], line: L });
    const k = limb(a, [0, -0.45, 0]); shape(new THREE.CylinderGeometry(0.075, 0.06, 0.42, 8), blue, k, { at: [0, -0.2, 0], line: L }); shape(new THREE.BoxGeometry(0.1, 0.08, 0.24), hair, k, { at: [0, -0.44, -0.05], line: 0.01 }); return [a, k];
  };
  const [aL, eL] = arm(-1), [aR, eR] = arm(1), [lL, kL] = leg(-1), [lR, kR] = leg(1);
  // 검
  const sword = limb(eR, [0, -(wildling?.low ?? 0.31), 0]); sword.rotation.x = -1.25;
  if (!bare && !dye.own) {
  shape(new THREE.BoxGeometry(0.032, 1.05, 0.009), steel, sword, { at: [0, 0.68, 0], line: 0.007 }); shape(new THREE.ConeGeometry(0.0165, 0.12, 4), steel, sword, { at: [0, 1.26, 0] });
  shape(new THREE.BoxGeometry(0.15, 0.028, 0.05), gold, sword, { at: [0, 0.14, 0], line: 0.007 }); shape(new THREE.CylinderGeometry(0.018, 0.02, 0.24, 7), red, sword, { at: [0, 0.01, 0], line: 0.007 });
  }
  const tip = limb(sword, [0, 1.25, 0]), mid = limb(sword, [0, 0.35, 0]);

  /** 든 무기를 바꾼다. 처음 드는 것은 이때 만든다. */
  const own = dye.own ? relic(dye.own, { eR, eL }) : null, kit = { sword: own ?? { parts: [{ g: sword }], tip, mid } }, wield = (id) => { const A = armOf(id); if (h.arm === A) return; kit[A.id] ??= own ?? (bare ? { parts: [], tip, mid } : forge(A.id, { eR, eL, torso })); for (const k in kit) for (const q of kit[k].parts) q.g.visible = k === A.id; h.arm = A; h.cutT = 0; h.chain = 0; };

  // 하늘을 나는 것: 든 무기에 따라 큰 검, 큰 창, 날개
  const gust = dye.cloud ? whirl(root, dye.cloud) : null, rides = bare || gust ? { kind: 'sword', open: 0, board: new THREE.Group(), update(dt, t, fly) { gust?.(dt, t, fly); }, tail: (v) => v.set(0, 0.1, 0.3).applyQuaternion(root.quaternion).add(root.position) } : createRides(root, torso, dye), board = rides.board, beast = bare ? flesh(dye.brute, { root, torso, head, aL, eL, aR, eR, lL, kL, lR, kR }, dye.glow) : null, garb = plainly || bare ? null : demonGarb(scene, { torso, head, body }, dye), mad = plainly || bare ? null : createAscend({ torso, head, body });

  // 도포 자락: 달리면 뒤로 날린다
  const RS = 20, RH = 6, prof = [[0.2, 0.06], [0.235, -0.06], [0.285, -0.2], [0.33, -0.36], [0.375, -0.52], [0.41, -0.66]], rg = new THREE.CylinderGeometry(1, 1, 1, RS, RH - 1, true), rp = rg.attributes.position;
  const robe = shape(rg, cloth, body, {}); robe.frustumCulled = false; const hem = shape(new THREE.BufferGeometry(), blue, body, { cast: false }); hem.frustumCulled = false; hem.geometry.setAttribute('position', rp); hem.geometry.setAttribute('normal', rg.attributes.normal); { const ix = [], a = (RH - 2) * (RS + 1); for (let i = 0; i < RS; i++) ix.push(a + i, a + i + RS + 1, a + i + 1, a + i + 1, a + i + RS + 1, a + i + RS + 2); hem.geometry.setIndex(ix); } hem.scale.setScalar(1.012); blue.side = THREE.DoubleSide; if (bare) robe.visible = hem.visible = false;
  const drag = new THREE.Vector3();
  const sashes = bare ? [] : [new Ribbon(scene, { n: 8, len: 0.1, width: 0.045, color: dye.trim }), new Ribbon(scene, { n: 7, len: 0.1, width: 0.04, color: dye.trim })], strings = (plainly ? [-1, 1] : []).map(() => new Ribbon(scene, { n: 5, len: 0.075, width: 0.012, color: '#22242b' }));

  // 검이 지나간 자리
  const TN = 16, tg = new THREE.BufferGeometry(), tp = new THREE.BufferAttribute(new Float32Array(TN * 6), 3), ta = new THREE.BufferAttribute(new Float32Array(TN * 2), 1); tg.setAttribute('position', tp); tg.setAttribute('a', ta);
  { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); }
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(0.55, 0.95, 1) } }, vertexShader: 'attribute float a; varying float v; void main() { v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; uniform vec3 c; void main() { gl_FragColor = vec4(c * v * 1.3, v); }' }));
  trail.frustumCulled = false; scene.add(trail); const past = Array.from({ length: TN }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), k: 0 }));

  // 자세: [오른어깨x, 오른어깨z, 오른팔꿈치, 왼어깨x, 왼어깨z, 왼팔꿈치, 몸통x, 몸통y, 허리높이]
  const P = {
    stand: [0.15, 0.22, 0.55, 0.1, -0.2, 0.35, 0, -0.12, 0], run: [-0.5, 0.35, 0.5, -0.4, -0.35, 0.5, -0.32, 0, -0.03], wing: [-0.25, 0.95, 0.25, -0.25, -0.95, 0.25, -0.1, 0, 0], fly: [-0.35, 0.75, 0.3, 0.5, -1.05, 0.35, -0.16, -0.3, -0.13], air: [0.5, 1.1, 0.5, 0.4, -1.2, 0.4, -0.12, 0, 0], dash: [-1, 0.4, 0.2, -1, -0.4, 0.2, -0.75, 0, -0.2],
    guard: [1.5, -0.55, 1.1, 1.45, 0.4, 1.2, 0.05, 0.1, -0.1], palm: [-0.4, 0.4, 0.8, 1.6, 0, 0.05, -0.22, -0.5, -0.12], sky: [3, 0.15, 0.1, 0.9, -0.5, 1.4, 0.12, 0, 0], seal: [1.2, -0.45, 1.5, 1.2, 0.45, 1.5, 0, 0, 0], drink: [0.1, 0.25, 0.4, 1.9, 0.3, 1.8, 0.2, 0, 0], hurt: [-0.6, 0.7, 0.4, -0.5, -0.7, 0.4, 0.4, 0.2, -0.08], dead: [0.6, 1.2, 0.2, 0.6, -1.2, 0.2, 0, 0, -0.72],
  };
  Object.assign(P, { twin: [1.5, -0.12, 0.06, 1.5, 0.12, 0.06, -0.06, 0, -0.04], rifle: [0.95, -0.1, 0.75, 1.35, 0.62, 0.25, -0.08, -0.2, -0.05], draw: [1.35, 0.75, 1.5, 1.55, -0.1, 0.02, 0, 0.35, -0.04], tube: [1.5, 0.25, 1.35, 1.7, 0.35, 0.8, -0.05, 0, -0.08] }); P.aim = P.palm;
  Object.assign(P, { maul: [2.75, 0.55, 0.5, 2.75, -0.55, 0.5, 0.28, 0, 0], pound: [0.75, 0.25, 0.15, 0.75, -0.25, 0.15, -0.62, 0, -0.26], roar: [-0.55, 1, 0.6, -0.55, -1, 0.6, 0.18, 0, -0.08], spread: [0.15, 1.55, 0.05, 0.15, -1.55, 0.05, 0, 0, 0] }); P.prowl = [0.55, 0.62, 0.75, 0.55, -0.62, 0.75, -0.12, 0, 0]; P.swim = P.fly.slice(); P.tread = P.air.slice();
  const cuts = [[[2.7, 0.9, 0.6, 0.3, -0.6, 0.6, 0.1, -0.8, -0.05], [0.6, -0.9, 0.1, -0.5, -0.6, 0.4, -0.3, 0.9, -0.12]], [[0.9, -1.1, 0.9, 0.2, -0.5, 0.6, -0.1, 1, -0.1], [1.7, 1.3, 0.05, -0.4, -0.7, 0.4, -0.12, -0.8, -0.05]], [[3.2, 0.1, 0.9, 2.6, -0.1, 0.9, 0.3, 0, 0.05], [0.4, -0.1, 0.05, 0.4, 0.1, 0.4, -0.55, 0, -0.22]]];
  const jab = [[[-0.9, 0.35, 1.3, 0.9, -0.3, 0.9, -0.1, -0.7, -0.12], [1.35, -0.1, 0.1, -0.4, -0.5, 0.5, -0.35, 0.65, -0.18]], [[-0.6, 0.2, 1.4, 1, -0.3, 0.8, -0.05, -0.6, -0.08], [1.55, 0, 0.05, -0.5, -0.5, 0.5, -0.28, 0.6, -0.12]], [[-1.2, 0.5, 1.5, 1.2, -0.2, 0.8, 0.1, -1, -0.16], [1.4, -0.15, 0, -0.7, -0.6, 0.4, -0.5, 0.9, -0.26]]];
  const cur = P.stand.slice(), want = P.stand.slice();

  const v3 = () => new THREE.Vector3(), tmp = v3(), side = v3(), wind = new THREE.Vector3(1, 0, 0.35);
  const h = {
    root, rides, garb, beast, parts: { torso, head, body }, get rideName() { return RIDES[rides.kind][0]; }, get offLine() { return RIDES[rides.kind][1]; }, pos: root.position, vel: v3(), yaw: 0, hp: HERO.hp, qi: HERO.qi, dashes: HERO.dashes, gourds: HERO.gourds, cd: { palm: 0, bolt: 0, array: 0, guard: 0 },
    ground: true, jumps: 0, safe: 0, dashT: 0, guardT: -1, castT: 0, cast: '', cutT: 0, cut: 0, chain: 0, queued: 0, stun: 0, dead: false, fly: false, alt: 0, step: 0, swim: false, under: false, breath: 1, lung: 1, hurtT: 0, swift: 1, mad: 0, arm: null, wield, tip, chest: v3(),
    /** 각성한다: 정해진 시간 동안 이어진다. 0이면 푼다. 혼신의 몸이라 밀려도 멈칫하지 않는다. */
    ascend(sec) { h.mad = mad ? sec : 0; },
    reset() { h.mad = 0; Object.assign(h, { hp: HERO.hp, qi: HERO.qi, dashes: HERO.dashes, gourds: HERO.gourds, yaw: 0, safe: 0, dashT: 0, guardT: -1, castT: 0, cutT: 0, chain: 0, stun: 0, dead: false, fly: false, alt: 0, ground: true, jumps: 0, hurtT: 0, queued: 0 }); for (const k in h.cd) h.cd[k] = 0; h.swim = h.under = h.deckOn = false; h.deck = -99; h.breath = 1; h.pos.set(0, 0, 44); h.vel.set(0, 0, 0); past.forEach((q) => { q.k = 0; }); },
    get parrying() { return h.guardT >= 0 && h.guardT < HERO.parry; }, get guarding() { return h.guardT >= 0; },
    busy() { return h.dead || h.stun > 0; },
    face(to) { h.yaw = yawTo(to.x - h.pos.x, to.z - h.pos.z); },
    pose(name, t) { h.cast = name; h.castT = t; h.poses = (h.poses ?? 0) + 1; },
    /** 맞았을 때: 'miss' 피함, 'parry' 받아침, 'block' 막음, 'hit' 맞음. */
    strike(dmg, from, { parry = true, push = 9 } = {}) {
      if (h.dead) return 'miss'; if (h.dashT > 0 || h.safe > 0) return h.dashT > 0 ? 'dodge' : 'miss';
      if (parry && h.parrying) { h.safe = 0.5; h.qi = Math.min(HERO.qi, h.qi + 30); h.cd.guard = 0; h.guardT = -1; return 'parry'; }
      const block = h.guarding, away = tmp.copy(h.pos).sub(from).setY(0).normalize(); h.vel.addScaledVector(away, block ? push * 0.6 : push); h.hp = Math.max(0, h.hp - dmg * (block ? 0.3 : 1) * (h.mad > 0 ? MAD.ward : 1)); h.safe = block ? 0.35 : 0.85;
      if (!block && h.mad > 0) { h.hurtT = 0.16; h.vel.multiplyScalar(0.5); } else if (!block) { h.stun = 0.38; h.hurtT = 0.4; h.cutT = 0; h.castT = 0; h.ground = false; if (h.fly) { h.fly = false; on.fell(); } h.vel.y = 4.5; }
      if (h.hp <= 0) { h.dead = true; h.mad = 0; h.fly = false; h.guardT = -1; on.dead(); } return block ? 'block' : 'hit';
    },
    /** 함께 싸우는 이의 모습: 전해 온 대로 움직인다. 비트: 땅 1, 비행 2, 헤엄 4, 잠수 8, 쓰러짐 16, 경공 32, 호신 64, 맞음 128, 각성 256 */
    get flags() { return (h.ground ? 1 : 0) | (h.fly ? 2 : 0) | (h.swim ? 4 : 0) | (h.under ? 8 : 0) | (h.dead ? 16 : 0) | (h.dashT > 0 ? 32 : 0) | (h.guarding ? 64 : 0) | (h.hurtT > 0 ? 128 : 0) | (h.mad > 0 ? 256 : 0); },
    mirror(dt, s, late, t) {
      const f = s.flags, k = Math.min(late, 0.3); tmp.set(s.x + s.vx * k, s.y + (f & 1 ? 0 : s.vy * k), s.z + s.vz * k); if (h.pos.distanceToSquared(tmp) > 200) h.pos.copy(tmp); else h.pos.lerp(tmp, 1 - Math.exp(-14 * dt)); h.vel.set(s.vx, s.vy, s.vz); h.yaw += wrap(s.yaw - h.yaw) * (1 - Math.exp(-16 * dt));
      h.ground = Boolean(f & 1); h.fly = Boolean(f & 2); h.swim = Boolean(f & 4); h.under = Boolean(f & 8); h.dead = Boolean(f & 16); h.dashT = f & 32 ? 0.1 : 0; h.guardT = f & 64 ? 0.5 : -1; h.hurtT = f & 128 ? 0.1 : 0; h.mad = f & 256 ? 1 : 0; h.hp = s.hp; h.cutT -= dt; h.castT -= dt; const now = { cut: false, pose: '' };
      if (h.cuts !== s.cuts) { now.cut = h.cuts !== undefined; h.cuts = s.cuts; h.cut = s.cut; h.cutLen = h.arm.pace[h.cut]; h.cutT = now.cut ? h.cutLen : 0; } if (h.poses !== s.poses) { if (h.poses !== undefined && Object.hasOwn(P, s.pose)) { now.pose = s.pose; h.cast = s.pose; h.castT = 0.5; } h.poses = s.poses; }
      const gy = groundAt(h.pos.x, h.pos.z); if (h.ground && s.y - gy < 3) h.pos.y = damp(h.pos.y, gy, 20, dt); h.alt = h.swim ? Math.max(5, h.pos.y - gy) : Math.max(0, h.pos.y - gy); h.chest.copy(h.pos); h.chest.y += 1.25; animate(dt, t); return now;
    },
    show(v) { root.visible = trail.visible = v; for (const r of [...sashes, ...strings]) { r.mesh.visible = v; r.fresh = true; } garb?.show(v); },
    /** 남이 움직여 주는 몸: 자리와 빠르기는 밖에서 정하고, 여기서는 자세만 잡는다. */
    drive(dt, t) { h.cutT -= dt; h.castT -= dt; h.sinceCut = (h.sinceCut ?? 9) + dt; h.chest.copy(h.pos); h.chest.y += 1.25; animate(dt, t); },
    /** move: 화면 기준 { x, y }, camYaw: 보는 방향, foe: 상대의 자리. */
    update(dt, move, camYaw, foe, t, lift = 0) {
      for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - dt * (h.mad > 0 ? MAD.cool : 1)); if (h.mad > 0 && (h.mad -= dt) <= 0) { h.mad = 0; on.calm?.(); }
      h.safe -= dt; h.stun -= dt; h.castT -= dt; h.hurtT -= dt; h.dashT -= dt; h.qi = Math.min(HERO.qi, h.qi + ((h.rest ?? 8) + (h.mad > 0 ? 14 : 0)) * dt * (h.dead || h.fly || h.under ? 0 : 1));
      // 나는 동안 내공이 준다. 다 떨어지면 천천히 미끄러져 내린다 (남이 움직이는 몸은 지치지 않는다)
      if (h.tires && h.fly && !h.dead && h.mad <= 0) { h.qi = Math.max(0, h.qi - HERO.wind * dt); if (h.qi <= 0) { h.fly = false; h.glide = true; h.jumps = 2; on.spent?.(); } } if (h.ground || h.swim || h.fly || h.stun > 0) h.glide = false; if (h.dashes < HERO.dashes) h.dashes = Math.min(HERO.dashes, h.dashes + dt / 1.25);
      if (h.guardT >= 0) { h.guardT += dt; if (h.guardT > HERO.guard) h.guardT = -1; }
      const m = Math.min(1, Math.hypot(move.x, move.y)), sn = Math.sin(camYaw), cs = Math.cos(camYaw), dx = move.x * cs + move.y * -sn, dz = -move.x * sn - move.y * cs;
      // (화면 위로 미는 것이 보는 쪽으로 가는 것)
      h.wish = m > 0.1 && !h.busy() ? { x: dx, z: dz } : null;
      if (h.dashT > 0) { /* 경공으로 날아가는 동안은 그대로 */ } else {
        const slow = h.castT > 0 ? Math.max(0.4, h.arm.walk - 0.1) : h.cutT > 0 ? h.arm.walk : h.guarding ? 0.35 : 1, sp = h.wish ? (h.fly || h.glide ? HERO.soar * h.swift * Math.max(slow, 0.7) : h.swim ? 10.5 * lerp(1, h.swift, 0.7) * Math.max(slow, 0.6) : HERO.speed * h.swift * slow) : 0, k = h.swim ? 4 : h.ground ? 13 : h.fly ? 5 : 4.5;
        h.vel.x = damp(h.vel.x, (h.wish?.x ?? 0) * sp, h.stun > 0 ? 3 : k, dt); h.vel.z = damp(h.vel.z, (h.wish?.z ?? 0) * sp, h.stun > 0 ? 3 : k, dt);
        if (h.wish && h.cutT <= 0 && h.castT <= 0 && !h.guarding) h.yaw += wrap(yawTo(dx, dz) - h.yaw) * (1 - Math.exp(-14 * dt));
        if (h.fly) h.vel.y = damp(h.vel.y, lift * 17, 7, dt); else if (h.swim) h.vel.y = damp(h.vel.y, h.dead ? -0.8 : h.breath <= 0 ? 7 : lift * 8 + (h.under ? 0 : 0.6), 3.4, dt); else { h.vel.y -= 27 * dt; if (h.glide) h.vel.y = Math.max(h.vel.y, -6.5); }
      }
      // 가파른 벼랑은 벽을 타고 오른다: 오르는 빠르기에 끝이 있다. 경공이면 두 배로 오른다
      if (!h.fly && !h.swim) { const y = groundAt(h.pos.x + h.vel.x * dt, h.pos.z + h.vel.z * dt) - h.pos.y, most = HERO.climb * (h.dashT > 0 ? 2.2 : 1) * dt; if (y > most && y > Math.hypot(h.vel.x, h.vel.z) * dt * 0.9) { h.vel.y = Math.max(h.vel.y, 0); const k = most / y; h.pos.x += h.vel.x * dt * k; h.pos.z += h.vel.z * dt * k; h.pos.y += h.vel.y * dt; } else h.pos.addScaledVector(h.vel, dt); } else h.pos.addScaledVector(h.vel, dt);
      if (REALM.f) REALM.hold(h.pos, 1.1); else fence(h.pos);
      let bx = h.pos.x - foe.x, bz = h.pos.z - foe.z, bd = Math.hypot(bx, bz) || 1; if (bd < 5) { bx = Math.sin(camYaw); bz = Math.cos(camYaw); bd = 1; } /* (깔리면 시점 쪽으로 밀려난다) */ if (!foe.thin && Math.hypot(h.pos.x - foe.x, h.pos.z - foe.z) < 7.4 && foe.y < 3 && foe.y > -14) { h.pos.x = foe.x + (bx / bd) * 7.4; h.pos.z = foe.z + (bz / bd) * 7.4; }
      const soil = groundAt(h.pos.x, h.pos.z), gy = Math.max(soil, h.deck ?? -99), sea = waterAt(h.pos.x, h.pos.z), wet = sea - gy > 1.5, low = wet ? Math.max(gy, sea) : gy, top = REALM.f ? Math.max(gy + 0.1, REALM.c(h.pos.x, h.pos.z) - 2.6) : Math.max(Math.hypot(h.pos.x, h.pos.z) > 180 ? HERO.sky * 1.9 : h.roof || HERO.sky, gy + 40); if (REALM.f && h.pos.y > top) { h.pos.y = top; h.vel.y = Math.min(0, h.vel.y); } h.deck = -99; /* (거인의 손등이나 어깨: 거인이 매번 적어 준다) */
      if (h.fly) { if (h.pos.y > top) { h.pos.y = h.pos.y - top < 1 ? top : damp(h.pos.y, top, 8, dt); h.vel.y = Math.min(0, h.vel.y); } if (h.pos.y < low + 0.75) { if (lift < 0) { h.fly = false; if (!wet) on.alight(); } else if (h.pos.y > low - 1.5 || !wet) h.pos.y = damp(h.pos.y, low + 0.8, 10, dt); } h.ground = false; h.jumps = 1; }
      // 물: 가슴까지 잠기면 헤엄친다. 머리까지 잠기면 숨이 준다
      const was = h.swim; h.swim = !h.fly && wet && h.pos.y < sea - 0.95; if (h.swim && !was) { h.vel.y *= 0.35; h.jumps = 0; on.splash?.(h.pos, sea); } h.under = (h.swim || h.fly) && h.pos.y + 1.55 < sea;
      if (h.swim && !h.dead) { if (h.pos.y > sea - 1.12 && h.vel.y > 0) { h.pos.y = Math.min(h.pos.y, sea - 1.05); h.vel.y = 0; } h.ground = false; h.breath = h.under ? Math.max(0, h.breath - dt / (HERO.breath * h.lung)) : Math.min(1, h.breath + dt * 0.9); if (h.breath <= 0) { h.hp = Math.max(1, h.hp - 7 * dt); } } else h.breath = Math.min(1, h.breath + dt * 0.9);
      h.alt = h.swim ? Math.max(5, h.pos.y - soil) : h.pos.y - soil; if (h.pos.y <= gy) { if (!h.ground && h.vel.y < -4) on.land(); h.pos.y = gy; h.vel.y = Math.max(0, h.vel.y); h.ground = !h.swim; h.jumps = 0; } else if (h.pos.y > gy + 0.05) h.ground = false;
      if (h.cutT > 0) { h.cutT -= dt * (h.mad > 0 ? MAD.haste : 1); if (!h.cutDone && h.cutT < h.arm.early) { h.cutDone = true; on.slash(h.cut); } if (h.cutT <= 0 && h.queued > 0) h.attack(foe); } h.queued -= dt; h.sinceCut = (h.sinceCut ?? 9) + dt;
      h.chest.copy(h.pos); h.chest.y += 1.25; animate(dt, t);
    },
    attack(foe) {
      if (h.busy() || h.castT > 0 || h.dashT > 0) return false; if (h.cutT > 0) { h.queued = 0.25; return false; }
      h.chain = h.sinceCut < Math.max(0.75, h.arm.pace[0] + 0.45) ? (h.chain + 1) % 3 : 0; h.cut = h.chain; h.cutLen = h.arm.pace[h.cut]; h.cutT = h.cutLen; h.cutDone = false; h.cuts = (h.cuts ?? 0) + 1; h.sinceCut = 0; h.queued = 0; h.guardT = -1; h.face(foe); if (h.arm.hold !== 'aim') { h.vel.x -= Math.sin(h.yaw) * 5; h.vel.z -= Math.cos(h.yaw) * 5; } return true;
    },
    soar() { if (h.busy()) return false; if (h.tires && !h.fly && h.qi < HERO.lift) { on.weary?.(); return false; } h.fly = !h.fly; h.ground = false; h.guardT = -1; h.vel.y = h.fly ? 9 : 0; if (h.fly) h.pos.y += 0.8; return true; },
    jump() { if (h.swim && h.under) return false; if (h.swim) { if (h.busy()) return false; h.vel.y = 13; h.pos.y += 0.4; h.jumps = 1; h.swim = false; on.splash?.(h.pos, POND.water); return true; } if (h.fly || h.busy() || h.jumps >= 2 || h.dashT > 0) return false; h.vel.y = h.jumps ? 10.5 : 11.5; h.jumps++; h.ground = false; h.pos.y += 0.06; h.guardT = -1; return true; },
    dash(camYaw) {
      if (h.dead || h.stun > 0.15 || h.dashes < 1 || h.dashT > 0) return false; h.dashes -= 1; h.dashT = 0.3; h.stun = 0; h.cutT = 0; h.castT = 0; h.guardT = -1;
      const d = h.wish ?? { x: Math.sin(camYaw), z: Math.cos(camYaw) }, l = Math.hypot(d.x, d.z) || 1; h.vel.set((d.x / l) * 29, h.swim ? h.vel.y : Math.max(0, h.ground ? 0 : 1.5), (d.z / l) * 29); h.yaw = yawTo(d.x, d.z); return true;
    },
    guard(foe) { if (h.busy() || h.cd.guard > 0 || h.dashT > 0) return false; h.guardT = 0; h.cutT = 0; h.castT = 0; h.cd.guard = 1.25; h.face(foe); return true; },
    drink() { if (h.busy() || h.gourds < 1 || h.castT > 0 || h.hp >= HERO.hp) return false; h.gourds--; h.safe = Math.max(h.safe, 0.7); h.hp = Math.min(HERO.hp, h.hp + 45); h.pose('drink', 0.6); return true; },
  };

  function animate(dt, t) {
    const sp = Math.hypot(h.vel.x, h.vel.z), going = h.ground ? clamp(sp / HERO.speed) : 0; h.step += sp * dt * 1.35;
    let to = P.stand, rate = 14;
    if (h.dead) { to = P.dead; rate = 6; } else if (h.hurtT > 0) to = P.hurt; else if (h.dashT > 0) { to = P.dash; rate = 30; }
    else if (h.cutT > 0 && h.arm.hold === 'aim') { to = P[h.arm.pose]; rate = 34; }
    else if (h.cutT > 0) { const k = 1 - h.cutT / h.cutLen, c = (h.arm.hold === 'thrust' ? jab : cuts)[h.cut]; for (let i = 0; i < 9; i++) want[i] = lerp(c[0][i], c[1][i], smooth(0.28, 0.62, k)); to = want; rate = 38; }
    else if (h.guarding) { to = P.guard; rate = 28; } else if (h.castT > 0) { to = P[h.cast === 'aim' ? h.arm.pose ?? 'palm' : h.cast]; rate = 24; } else if (h.fly) to = bare ? P.prowl : rides.kind === 'wings' ? P.wing : P.fly; else if (h.swim) { const st = Math.sin(t * (sp > 2 ? 5 : 2.2)); if (sp > 2) { P.swim.splice(0, 9, 1.75 + st * 1.25, 0.55 - st * 0.4, 0.35 - st * 0.3, 1.75 + st * 1.25, -0.55 + st * 0.4, 0.35 - st * 0.3, 0.25, 0, 0); to = P.swim; } else { P.tread.splice(0, 9, 0.7, 0.8 + st * 0.35, 0.7, 0.7, -0.8 - st * 0.35, 0.7, 0, 0, 0); to = P.tread; } } else if (!h.ground) to = P.air; else if (going > 0.15) to = P.run;
    const ready = h.arm.hold === 'aim' && (h.sinceCut < 1.1 || h.cutT > 0 || (h.castT > 0 && h.cast === 'aim')); if (ready && (to === P.stand || to === P.run || to === P.air || to === P.fly || to === P.wing || to === P.prowl)) { to = P[h.arm.pose]; rate = 20; }
    for (let i = 0; i < 9; i++) cur[i] = damp(cur[i], to[i], rate, dt);
    const s = Math.sin(h.step), w = to === P.run ? going : 0, br = Math.sin(t * 2.2) * 0.02;
    aR.rotation.set(cur[0] - s * 0.35 * w, 0, cur[1]); eR.rotation.x = cur[2]; aL.rotation.set(cur[3] + s * 0.7 * w, 0, cur[4]); eL.rotation.x = cur[5];
    torso.rotation.set(cur[6] + br, cur[7] + s * 0.12 * w, 0); head.rotation.set(-cur[6] * 0.75, -cur[7] * 0.8, 0); if (bare) { torso.rotation.x += wildling.hunch; head.rotation.x -= wildling.hunch * 0.85; beast.update(dt, t, h.fly, h.cutT > 0 || h.castT > 0, sp, h.dead); }
    body.position.y = 0.95 + cur[8] + Math.abs(Math.cos(h.step)) * 0.06 * w; body.rotation.x = damp(body.rotation.x, h.dead ? 1.35 : h.fly ? (rides.kind === 'wings' ? -0.058 : -0.022) * Math.min(sp, 16) : h.swim ? -clamp(sp / 8) * (1.3 - clamp(h.vel.y * 0.12, -0.7, 0.9)) : 0, 6, dt);
    // 총과 창은 팔이 어디 있든 앞을 본다
    for (const q of kit[h.arm.id].parts) if (q.side) { const T = torso.rotation.x + body.rotation.x + (q.side === 'R' ? cur[0] - s * 0.35 * w + cur[2] : q.side === 'L' ? cur[3] + s * 0.7 * w + cur[5] : 0); q.tilt = damp(q.tilt ?? 0, q.kind === 'gun' ? (ready ? 0 : q.side === 'T' ? 0 : -0.75) : q.kind === 'pole' ? (h.cutT > 0 || h.castT > 0 ? 0.04 : 1.05) : 0, 16, dt); q.g.rotation.x = (q.kind === 'gun' ? Math.PI / 2 : q.kind === 'pole' ? -Math.PI / 2 : 0) + q.tilt - T; }
    rides.update(dt, t, h.fly, h.arm.id, sp, h.vel.y); if (h.fly) { body.position.y += Math.sin(t * 2.6) * 0.04; board.position.y = -0.08 + Math.sin(t * 2.6) * 0.04; board.rotation.set(-body.rotation.x * 0.5 + clamp(h.vel.y * 0.025, -0.3, 0.3), 0, Math.sin(t * 1.9) * 0.05); }
    const low = -cur[8], kick = h.swim ? Math.sin(t * (sp > 2 ? 9 : 4)) * (sp > 2 ? 0.42 : 0.3) : 0, air = h.ground || h.dead || h.fly || h.swim ? 0 : 1, split = h.cutT > 0 ? 0.45 : h.fly ? (bare ? 0.16 : rides.kind === 'wings' ? -0.12 : 0.38) : 0;
    lL.rotation.x = damp(lL.rotation.x, s * 0.95 * going + air * 0.8 + low * 2.2 + split + kick, 20, dt); lR.rotation.x = damp(lR.rotation.x, -s * 0.95 * going - air * 0.25 + low * 1.2 - split - kick, 20, dt);
    kL.rotation.x = damp(kL.rotation.x, -(0.15 + Math.max(0, -Math.cos(h.step)) * 1.3 * going + air * 1.2 + low * 3.6 + split * 0.6), 20, dt); kR.rotation.x = damp(kR.rotation.x, -(0.15 + Math.max(0, Math.cos(h.step)) * 1.3 * going + air * 0.6 + low * 3.6), 20, dt);
    if (mad) { const was = mad.k > 0.5; mad.update(dt, t, h.mad > 0); if (mad.k > 0.5 !== was) { garb.awaken(!was); trail.material.uniforms.c.value.set(was ? '#c4f9ff' : '#ff3a3c'); } if (mad.k > 0) root.scale.setScalar(1 + 0.14 * mad.k); }
    root.rotation.y = h.yaw; root.updateMatrixWorld(true);
    // 자락
    const c = Math.cos(h.yaw), n = Math.sin(h.yaw), vx = h.vel.x * c - h.vel.z * n, vz = h.vel.x * n + h.vel.z * c;
    drag.x = damp(drag.x, clamp(-vx * 0.03, -0.5, 0.5), 9, dt); drag.z = damp(drag.z, clamp(-vz * 0.034, -0.55, 0.55), 9, dt); drag.y = damp(drag.y, clamp(-h.vel.y * 0.03, -0.12, 0.35), 9, dt);
    if (!bare) for (let j = 0; j < RH; j++) for (let i = 0; i <= RS; i++) {
      const a = (i / RS) * Math.PI * 2, k = j / (RH - 1), q = prof[j], rr = q[0] * (1 + k * (0.1 * Math.sin(a * 5) + 0.05 * Math.sin(a * 3 + t * 6)) + drag.y * k * 0.8), stride = k * 0.2 * going * Math.max(0, -Math.cos(a)) * Math.abs(s);
      rp.setXYZ(j * (RS + 1) + i, Math.sin(a) * rr + drag.x * k * k, q[1] + k * k * (Math.abs(drag.z) * 0.4 + drag.y * 0.7 + 0.03 * Math.sin(t * 5 + a * 2)), Math.cos(a) * rr * 0.9 + drag.z * k * k - stride);
    }
    rp.needsUpdate = true; if (garb) { garb.veil(!(rides.kind === 'wings' && rides.open > 0.3)); garb.update(dt, t, h.fly && rides.kind === 'wings' ? 0 : -vz, vx, h.vel.y, h.yaw); }
    side.set(c, 0, -n);
    sashes.forEach((b, i) => { torso.localToWorld(tmp.set(-0.12 + i * 0.05, 0.05, 0.17)); b.update(tmp, side, wind, dt); }); strings.forEach((b, i) => { head.localToWorld(tmp.set((i ? 1 : -1) * 0.12, 0.05, -0.03)); b.update(tmp, side, wind, dt); });
    // 검의 잔상
    const edge = kit[h.arm.id], live = edge.tip && h.cutT > 0 && h.cutT < h.cutLen * 0.78; for (let i = TN - 1; i > 0; i--) { past[i].a.copy(past[i - 1].a); past[i].b.copy(past[i - 1].b); past[i].k = past[i - 1].k; }
    (edge.tip ?? tip).getWorldPosition(past[0].a); (edge.mid ?? mid).getWorldPosition(past[0].b); past[0].k = live ? 1 : 0;
    past.forEach((q, i) => { tp.setXYZ(i * 2, q.a.x, q.a.y, q.a.z); tp.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z); const k = q.k * (1 - i / TN); ta.setX(i * 2, k); ta.setX(i * 2 + 1, k * 0.15); }); tp.needsUpdate = ta.needsUpdate = true;
  }
  wield('sword'); h.reset(); return h;
}
