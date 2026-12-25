// 주인공: 검은 장포에 붉은 망토를 두른 천마. 길손들은 옛 차림 그대로 도포에 갓을 쓴다. 앞은 -z.
import * as THREE from '../vendor/three.module.min.js';
import { fence } from './wilds.js';
import { REALM, ARENA, POND, waterAt, clamp, lerp, damp, wrap, yawTo, smooth, toon, shape, outline, Ribbon, groundAt } from './util.js';
import { armOf } from './arms.js';
import { forge, EDGE } from './smithy.js';
import { outfit, START } from './wardrobe.js';
import { sew } from './people.js';
import { demonGarb, createRides, RIDES, lightOf } from './garb.js';
import { createAscend, MAD } from './ascend.js';
import { BRUTES, flesh, whirl } from './brutes.js';
import { relic } from './relics.js';
import { menace, glare } from './menace.js';

export const HERO = { hp: 100, qi: 100, dashes: 3, gourds: 5, speed: 9.5, breath: 26, parry: 0.42, guard: 0.95, sky: 70, soar: 20, climb: 9, crag: 4.4, grab: 3.2, wind: 7, lift: 15 };

/** 땅의 기울기. o에 오르막 쪽(x, z)과 가파름 s(1이면 45도)를 적는다. */
const WALK = 1.15, slope = (x, z, o) => { const e = 1.1, gx = (groundAt(x + e, z) - groundAt(x - e, z)) / (e * 2), gz = (groundAt(x, z + e) - groundAt(x, z - e)) / (e * 2), s = Math.hypot(gx, gz); o.s = s; if (s > 0.001) { o.x = gx / s; o.z = gz / s; } return o; };

export function createHero(scene, on, dye = {}) {
  let astride = 0;
  const root = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); scene.add(root); root.add(body); body.add(torso); torso.add(head);
  const wildling = BRUTES[dye.brute]; body.position.y = 0.95; torso.position.y = 0.08; head.position.y = 0.645; if (wildling) head.position.set(...wildling.neck);
  const plainly = dye.look === 'gat', bare = Boolean(wildling), skinM = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), faceM = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), hemM = toon('#a3151f', { side: THREE.DoubleSide });

  // 주인공과 동료는 다리가 길고 머리가 작다. 옷 테두리에 살기가 어리고, 싸울 때면 눈이 타오른다
  const heroic = !dye.own && !plainly && !bare && !dye.who, LEG = heroic ? 1.18 : 1, RISE = 0.95 * (LEG - 1), aura = heroic ? menace(skinM, dye.glow ?? '#ff4a30', { deep: 0.3, rim: 0.4 }) : null; if (heroic) head.scale.setScalar(0.92);
  const gaze = heroic ? glare(head, [0.04, 0.128, -0.106], dye.glow ?? '#ff3426', 0.034, 1.25) : null, fires = heroic ? head.children[head.children.length - 1] : null, mane = heroic ? [0, 1, 2, 3].map((i) => new Ribbon(scene, { n: 9, len: 0.105 - (i % 2) * 0.014, width: 0.058 - (i % 2) * 0.014, color: '#050408' })) : [];
  // 팔다리
  const limb = (into, at) => { const g = new THREE.Group(); g.position.set(...at); into.add(g); return g; };
  const arm = (s) => { const a = limb(torso, bare ? [s * wildling.sh[0], wildling.sh[1], 0] : [s * 0.245, 0.5, 0]); return [a, limb(a, [0, bare ? -wildling.up : -0.28, 0])]; };
  const leg = (s) => { const a = limb(body, [s * (wildling?.hip ?? 0.1), 0, 0]); return [a, limb(a, [0, -0.45, 0])]; };
  const [aL, eL] = arm(-1), [aR, eR] = arm(1), [lL, kL] = leg(-1), [lR, kR] = leg(1);
  for (const l of [lL, lR]) l.scale.set(heroic ? 0.94 : 1, LEG, heroic ? 0.94 : 1);
  // 검
  const sword = limb(eR, [0, -(wildling?.low ?? 0.31), 0]); sword.rotation.x = -1.25;
  const tip = limb(sword, [0, 1.25, 0]), mid = limb(sword, [0, 0.35, 0]);

  /** 든 무기를 바꾼다. 처음 드는 것은 이때 만든다. 결(skin)이 바뀌면 새로 벼린다. */
  const own = dye.own ? relic(dye.own, { eR, eL }) : null, base = own ?? { parts: [{ g: sword }], tip, mid }; let kit = {}, edge = 'iron';
  const build = (id) => { if (own) return own; if (bare) return id === 'sword' ? base : { parts: [], tip, mid }; const k = forge(id, { eR, eL, torso, sword }, edge); if (edge !== 'iron' && k.glow) lightOf(EDGE[edge].glow, id === 'pistol' ? 0.5 : 0.95, k.glow[0], [0, k.glow[1], 0]).material.opacity = 0.5; return k; };
  let held = null; const sheathe = () => { if (held && kit[h.arm.id]) for (const q of kit[h.arm.id].parts) q.g.visible = false; };
  /** 무기 대신 다른 것을 쥔다. null이면 놓는다. */
  const hold = (m) => { held?.removeFromParent(); held = m; if (m) { m.position.set(0, -0.31, 0); m.rotation.x = -1.35; m.rotation.z = 0; eR.add(m); sheathe(); } else for (const q of kit[h.arm.id]?.parts ?? []) q.g.visible = true; };
  const wield = (id) => { sling(false); const A = armOf(id); if (h.arm === A && kit[A.id]) return; kit[A.id] ??= build(A.id); for (const k in kit) for (const q of kit[k].parts) q.g.visible = k === A.id; h.arm = A; sheathe(); h.cutT = 0; h.chain = 0; };
  const temper = (id) => { if (id === edge || own || bare) return; sling(false); edge = EDGE[id] ? id : 'iron'; for (const k in kit) for (const q of kit[k].parts) { q.g.removeFromParent(); q.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); } kit = {}; tint(); if (h.arm) wield(h.arm.id); };

  // 하늘을 나는 것: 든 무기에 따라 큰 검, 큰 창, 날개
  const gust = dye.cloud ? whirl(root, dye.cloud) : null, rides = bare || gust ? { kind: 'sword', open: 0, board: new THREE.Group(), update(dt, t, fly) { gust?.(dt, t, fly); }, tail: (v) => v.set(0, 0.1, 0.3).applyQuaternion(root.quaternion).add(root.position) } : createRides(root, torso, dye), board = rides.board, beast = bare ? flesh(dye.brute, { root, torso, head, aL, eL, aR, eR, lL, kL, lR, kR }, dye.glow) : null, garb = plainly || bare ? null : demonGarb(scene, { head, body }, dye), mad = plainly || bare ? null : createAscend({ torso, head, body });

  // 도포 자락: 달리면 뒤로 날린다
  const RS = 20, RH = 6, prof = [[0.176, 0.06], [0.206, -0.06], [0.248, -0.2], [0.29, -0.36], [0.335, -0.52], [0.385, -0.68]], rg = new THREE.CylinderGeometry(1, 1, 1, RS, RH - 1, true), rp = rg.attributes.position;
  rg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rp.count * 3), 3)); const robe = shape(rg, skinM, body, {}); robe.frustumCulled = false; const hem = shape(new THREE.BufferGeometry(), hemM, body, { cast: false }); hem.frustumCulled = false; hem.geometry.setAttribute('position', rp); hem.geometry.setAttribute('normal', rg.attributes.normal); { const ix = [], a = (RH - 2) * (RS + 1); for (let i = 0; i < RS; i++) ix.push(a + i, a + i + RS + 1, a + i + 1, a + i + 1, a + i + RS + 1, a + i + RS + 2); hem.geometry.setIndex(ix); } hem.scale.setScalar(1.012); if (bare) robe.visible = hem.visible = false;
  // 앞을 튼 자락은 앞 한가운데의 한 폭을 빼고 두 갈래로 벌린다
  const slit = [rg, hem.geometry].map((g) => { const all = Array.from(g.index.array), cut = []; for (let n = 0; n < all.length; n += 3) { const c = all.slice(n, n + 3).map((v) => v % (RS + 1)); if (!(c.includes(RS / 2) && c.includes(RS / 2 + 1))) cut.push(...all.slice(n, n + 3)); } return [g, all, cut]; });
  const drag = new THREE.Vector3();
  const sashes = bare ? [] : [new Ribbon(scene, { n: 8, len: 0.1, width: 0.045, color: dye.trim }), new Ribbon(scene, { n: 7, len: 0.1, width: 0.04, color: dye.trim })], strings = (plainly ? [-1, 1] : []).map(() => new Ribbon(scene, { n: 5, len: 0.075, width: 0.012, color: '#22242b' }));

  // 차림: 부위마다 한 덩이씩 새로 지어 입힌다
  const worn = []; let cutOf = { len: 1, wide: 1 }, wear = null;
  const dress = (w) => {
    if (bare) return; w = { ...START, ...(dye.own ? { robe: 'lord', head: 'lord', armor: 'lord', cape: 'lord' } : null), ...w }; const was = wear; wear = w; if (was && Object.keys(w).every((k) => w[k] === was[k])) return; temper(w.blade); if (was && Object.keys(w).every((k) => k === 'blade' || w[k] === was[k])) return;
    for (const m of worn) { m.removeFromParent(); m.traverse((o) => o.geometry?.dispose()); } worn.length = 0; const F = outfit(w, dye, { who: dye.who, iris: dye.own ? dye.glow : undefined }), put = (into, list, w_ = 0.009) => { if (!list.length) return; const m = new THREE.Mesh(sew(list), into === head ? faceM : skinM); m.castShadow = true; outline(m, w_); into.add(m); worn.push(m); };
    put(torso, F.torso); put(head, F.head, 0.006); put(body, F.body); [[aL, F.upper(-1)], [aR, F.upper(1)], [eL, F.fore(-1)], [eR, F.fore(1)], [lL, F.thigh(-1)], [lR, F.thigh(1)], [kL, F.shin(-1)], [kR, F.shin(1)]].forEach(([g, l]) => put(g, l));
    cutOf = F.skirt; for (const [g, all, cut] of slit) g.setIndex(cutOf.open ? cut : all); const c = rg.attributes.color; for (let j = 0; j < RH; j++) for (let i = 0; i <= RS; i++) { const q = F.skirt.skin(j, i % RS); c.setXYZ(j * (RS + 1) + i, q.r, q.g, q.b); } c.needsUpdate = true; hem.visible = Boolean(F.skirt.hem); if (F.skirt.hem) hemM.color.set(F.skirt.hem); for (const r of sashes) r.mesh.material.color.set(F.skirt.trim); garb?.cape(F.cape); if (aura) aura.c.value.set(F.skirt.aura ?? dye.glow ?? '#ff4a30');
  };

  // 검이 지나간 자리
  const TN = 16, tg = new THREE.BufferGeometry(), tp = new THREE.BufferAttribute(new Float32Array(TN * 6), 3), ta = new THREE.BufferAttribute(new Float32Array(TN * 2), 1); tg.setAttribute('position', tp); tg.setAttribute('a', ta);
  { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); }
  const trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(0.55, 0.95, 1) } }, vertexShader: 'attribute float a; varying float v; void main() { v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; uniform vec3 c; void main() { gl_FragColor = vec4(c * v * 1.3, v); }' }));
  trail.frustumCulled = false; scene.add(trail); const tint = () => { trail.material.uniforms.c.value.set(h.mad > 0 ? '#ff3a3c' : edge === 'iron' ? '#c4f9ff' : EDGE[edge].glow); }, past = Array.from({ length: TN }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), k: 0 }));

  // 자세: [오른어깨x, 오른어깨z, 오른팔꿈치, 왼어깨x, 왼어깨z, 왼팔꿈치, 몸통x, 몸통y, 허리높이]
  const P = {
    stand: [0.15, 0.22, 0.55, 0.1, -0.2, 0.35, 0, -0.12, 0], run: [-0.5, 0.35, 0.5, -0.4, -0.35, 0.5, -0.32, 0, -0.03], wing: [-0.25, 0.95, 0.25, -0.25, -0.95, 0.25, -0.1, 0, 0], fly: [-0.35, 0.75, 0.3, 0.5, -1.05, 0.35, -0.16, -0.3, -0.13], air: [0.5, 1.1, 0.5, 0.4, -1.2, 0.4, -0.12, 0, 0], drop: [-1.15, 0.75, 0.35, -1.15, -0.75, 0.35, -0.45, 0, 0], thud: [0.55, 0.5, 0.35, -0.9, -0.95, 0.5, -0.62, -0.15, -0.42], dash: [-1, 0.4, 0.2, -1, -0.4, 0.2, -0.75, 0, -0.2],
    guard: [1.5, -0.55, 1.1, 1.45, 0.4, 1.2, 0.05, 0.1, -0.1], palm: [-0.4, 0.4, 0.8, 1.6, 0, 0.05, -0.22, -0.5, -0.12], sky: [3, 0.15, 0.1, 0.9, -0.5, 1.4, 0.12, 0, 0], seal: [1.2, -0.45, 1.5, 1.2, 0.45, 1.5, 0, 0, 0], drink: [0.1, 0.25, 0.4, 1.9, 0.3, 1.8, 0.2, 0, 0], hurt: [-0.6, 0.7, 0.4, -0.5, -0.7, 0.4, 0.4, 0.2, -0.08], dead: [0.6, 1.2, 0.2, 0.6, -1.2, 0.2, 0, 0, -0.72],
  };
  Object.assign(P, { twin: [1.5, -0.12, 0.06, 1.5, 0.12, 0.06, -0.06, 0, -0.04], rifle: [0.95, -0.1, 0.75, 1.35, 0.62, 0.25, -0.08, -0.2, -0.05], draw: [1.35, 0.75, 1.5, 1.55, -0.1, 0.02, 0, 0.35, -0.04], tube: [1.5, 0.25, 1.35, 1.7, 0.35, 0.8, -0.05, 0, -0.08] }); P.aim = P.palm;
  Object.assign(P, { maul: [2.75, 0.55, 0.5, 2.75, -0.55, 0.5, 0.28, 0, 0], pound: [0.75, 0.25, 0.15, 0.75, -0.25, 0.15, -0.62, 0, -0.26], roar: [-0.55, 1, 0.6, -0.55, -1, 0.6, 0.18, 0, -0.08], spread: [0.15, 1.55, 0.05, 0.15, -1.55, 0.05, 0, 0, 0] }); P.prowl = [0.55, 0.62, 0.75, 0.55, -0.62, 0.75, -0.12, 0, 0]; P.model = [-0.35, 0.42, 0, 0.12, -0.3, 0.3, 0, 0, 0]; P.rest = [-0.42, 0.36, 0, 0.12, -0.26, 0.2, 0, 0, 0]; P.climb = P.stand.slice(); P.vaulting = [2.9, 0.4, 0.15, 2.9, -0.4, 0.15, -0.1, 0, 0]; P.wallrun = [-0.9, 0.5, 0.6, -0.9, -0.5, 0.6, -0.35, 0, -0.05]; P.skate = [0.5, 1.25, 0.35, -0.3, -1.15, 0.4, 0.1, 0.55, -0.34]; P.swim = P.fly.slice(); P.tread = P.air.slice();
  const cuts = [[[2.7, 0.9, 0.6, 0.3, -0.6, 0.6, 0.1, -0.8, -0.05], [0.6, -0.9, 0.1, -0.5, -0.6, 0.4, -0.3, 0.9, -0.12]], [[0.9, -1.1, 0.9, 0.2, -0.5, 0.6, -0.1, 1, -0.1], [1.7, 1.3, 0.05, -0.4, -0.7, 0.4, -0.12, -0.8, -0.05]], [[3.2, 0.1, 0.9, 2.6, -0.1, 0.9, 0.3, 0, 0.05], [0.4, -0.1, 0.05, 0.4, 0.1, 0.4, -0.55, 0, -0.22]]];
  const jab = [[[-0.9, 0.35, 1.3, 0.9, -0.3, 0.9, -0.1, -0.7, -0.12], [1.35, -0.1, 0.1, -0.4, -0.5, 0.5, -0.35, 0.65, -0.18]], [[-0.6, 0.2, 1.4, 1, -0.3, 0.8, -0.05, -0.6, -0.08], [1.55, 0, 0.05, -0.5, -0.5, 0.5, -0.28, 0.6, -0.12]], [[-1.2, 0.5, 1.5, 1.2, -0.2, 0.8, 0.1, -1, -0.16], [1.4, -0.15, 0, -0.7, -0.6, 0.4, -0.5, 0.9, -0.26]]];
  let fury = 0, stuck = 0; const cur = P.stand.slice(), want = P.stand.slice();

  const v3 = () => new THREE.Vector3(), tmp = v3(), side = v3(), wind = new THREE.Vector3(1, 0, 0.35);
  const h = {
    root, rides, garb, beast, parts: { torso, head, body }, get rideName() { return RIDES[rides.kind][0]; }, get offLine() { return RIDES[rides.kind][1]; }, pos: root.position, vel: v3(), yaw: 0, hp: HERO.hp, qi: HERO.qi, dashes: HERO.dashes, gourds: HERO.gourds, cd: { palm: 0, bolt: 0, array: 0, guard: 0 },
    ground: true, stick: { x: 0, y: 0, s: 0, c: 1 }, cling: 0, skid: 0, slip: false, bound: 0, letgo: 0, grab: 0, jumps: 0, safe: 0, dashT: 0, guardT: -1, castT: 0, cast: '', cutT: 0, cut: 0, chain: 0, queued: 0, stun: 0, dead: false, fly: false, alt: 0, step: 0, swim: false, under: false, breath: 1, lung: 1, hurtT: 0, swift: 1, mad: 0, arm: null, wield, hold, big: 1, dress, get wear() { return wear; }, tip, chest: v3(),
    /** 각성한다: 정해진 시간 동안 이어진다. 0이면 푼다. 혼신의 몸이라 밀려도 멈칫하지 않는다. */
    ascend(sec) { h.mad = mad ? sec : 0; },
    reset() { h.mad = 0; h.cling = h.skid = h.bound = h.letgo = 0; h.slip = false; Object.assign(h, { hp: HERO.hp, qi: HERO.qi, dashes: HERO.dashes, gourds: HERO.gourds, yaw: 0, safe: 0, dashT: 0, guardT: -1, castT: 0, cutT: 0, chain: 0, stun: 0, dead: false, fly: false, alt: 0, ground: true, jumps: 0, hurtT: 0, queued: 0 }); for (const k in h.cd) h.cd[k] = 0; h.swim = h.under = h.deckOn = false; h.deck = -99; h.breath = 1; h.pos.set(0, 0, 44); h.vel.set(0, 0, 0); past.forEach((q) => { q.k = 0; }); },
    get parrying() { return h.guardT >= 0 && h.guardT < HERO.parry; }, get guarding() { return h.guardT >= 0; },
    busy() { return h.dead || h.stun > 0; },
    face(to) { h.yaw = yawTo(to.x - h.pos.x, to.z - h.pos.z); },
    pose(name, t) { h.cast = name; h.castT = t; h.poses = (h.poses ?? 0) + 1; },
    /** 맞았을 때: 'miss' 피함, 'parry' 받아침, 'block' 막음, 'hit' 맞음. */
    strike(dmg, from, { parry = true, push = 9, light = false } = {}) {
      if (h.dead) return 'miss'; if (h.dashT > 0 || h.safe > 0) return h.dashT > 0 ? 'dodge' : 'miss';
      if (parry && h.parrying) { h.safe = 0.5; h.qi = Math.min(HERO.qi, h.qi + 30); h.cd.guard = 0; h.guardT = -1; return 'parry'; }
      if (h.big > 1.5) { h.hp = Math.max(1, h.hp - dmg * (h.soak ?? 1) * 0.25); h.safe = 0.4; h.hurtT = 0.1; return 'block'; } const block = h.guarding, away = tmp.copy(h.pos).sub(from).setY(0).normalize(); /* (사람이 친 잔 것: 휘청이지 않고 바로 또 맞을 수 있다) */ if (light) { h.vel.addScaledVector(away, push * 0.25); h.hp = Math.max(0, h.hp - dmg * (h.soak ?? 1) * (block ? 0.3 : 1) * (h.mad > 0 ? MAD.ward : 1)); h.hurtT = Math.max(h.hurtT, 0.14); if (h.hp <= 0) { h.dead = true; h.mad = 0; h.fly = false; h.guardT = -1; on.dead(); } return block ? 'block' : 'hit'; } h.vel.addScaledVector(away, block ? push * 0.6 : push); h.hp = Math.max(0, h.hp - dmg * (h.soak ?? 1) * (block ? 0.3 : 1) * (h.mad > 0 ? MAD.ward : 1)); h.safe = block ? 0.35 : 0.85;
      if (!block && h.mad > 0) { h.hurtT = 0.16; h.vel.multiplyScalar(0.5); } else if (!block) { h.stun = 0.38; h.hurtT = 0.4; h.cutT = 0; h.castT = 0; h.ground = false; if (h.fly) { h.fly = false; on.fell(); } h.vel.y = 4.5; }
      if (h.hp <= 0) { h.dead = true; h.mad = 0; h.fly = false; h.guardT = -1; on.dead(); } return block ? 'block' : 'hit';
    },
    /** 함께 싸우는 이의 모습: 전해 온 대로 움직인다. 비트: 땅 1, 비행 2, 헤엄 4, 잠수 8, 쓰러짐 16, 경공 32, 호신 64, 맞음 128, 각성 256, 무적 512 */
    get flags() { return (h.ground ? 1 : 0) | (h.fly ? 2 : 0) | (h.swim ? 4 : 0) | (h.under ? 8 : 0) | (h.dead ? 16 : 0) | (h.dashT > 0 ? 32 : 0) | (h.guarding ? 64 : 0) | (h.hurtT > 0 ? 128 : 0) | (h.mad > 0 ? 256 : 0) | (h.safe > 0.3 ? 512 : 0); },
    mirror(dt, s, late, t) {
      const f = s.flags, k = Math.min(late, 0.3); tmp.set(s.x + s.vx * k, s.y + (f & 1 ? 0 : s.vy * k), s.z + s.vz * k); if (h.pos.distanceToSquared(tmp) > 200) h.pos.copy(tmp); else h.pos.lerp(tmp, 1 - Math.exp(-14 * dt)); h.vel.set(s.vx, s.vy, s.vz); h.yaw += wrap(s.yaw - h.yaw) * (1 - Math.exp(-16 * dt));
      h.ground = Boolean(f & 1); h.fly = Boolean(f & 2); h.swim = Boolean(f & 4); h.under = Boolean(f & 8); h.dead = Boolean(f & 16); h.dashT = f & 32 ? 0.1 : 0; h.guardT = f & 64 ? 0.5 : -1; h.hurtT = f & 128 ? 0.1 : 0; if (h.ground && !h.fly && !h.swim && !h.dead && !REALM.f && slope(h.pos.x, h.pos.z, rockface).s > WALK) { h.cling = 1; h.grab += Math.hypot(s.vx, s.vz) * Math.hypot(1, Math.min(rockface.s, 6)) * dt * 2.5; } else h.cling = 0; h.mad = f & 256 ? 1 : 0; h.hp = s.hp; h.cutT -= dt; h.castT -= dt; const now = { cut: false, pose: '' };
      if (h.cuts !== s.cuts) { now.cut = h.cuts !== undefined; h.cuts = s.cuts; h.cut = s.cut; h.cutLen = h.arm.pace[h.cut]; h.cutT = now.cut ? h.cutLen : 0; } if (h.poses !== s.poses) { if (h.poses !== undefined && Object.hasOwn(P, s.pose)) { now.pose = s.pose; h.cast = s.pose; h.castT = 0.5; } h.poses = s.poses; }
      const gy = groundAt(h.pos.x, h.pos.z); if (h.ground && s.y - gy < 3) h.pos.y = damp(h.pos.y, gy, 20, dt); h.alt = h.swim ? Math.max(5, h.pos.y - gy) : Math.max(0, h.pos.y - gy); h.chest.copy(h.pos); h.chest.y += 1.25; animate(dt, t); return now;
    },
    show(v) { root.visible = trail.visible = v; for (const r of [...sashes, ...strings, ...mane]) { r.mesh.visible = v; r.fresh = true; } garb?.show(v); },
    /** 남이 움직여 주는 몸: 자리와 빠르기는 밖에서 정하고, 여기서는 자세만 잡는다. */
    drive(dt, t) { h.cutT -= dt; h.castT -= dt; h.sinceCut = (h.sinceCut ?? 9) + dt; h.chest.copy(h.pos); h.chest.y += 1.25; animate(dt, t); },
    /** move: 화면 기준 { x, y }, camYaw: 보는 방향, foe: 상대의 자리. */
    update(dt, move, camYaw, foe, t, lift = 0) {
      for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - dt * (h.mad > 0 ? MAD.cool : 1) * (h.keen ?? 1)); if (h.mad > 0 && (h.mad -= dt) <= 0) { h.mad = 0; on.calm?.(); }
      h.safe -= dt; h.stun -= dt; h.castT -= dt; h.hurtT -= dt; h.dashT -= dt; h.qi = Math.min(HERO.qi, h.qi + ((h.rest ?? 8) + (h.mad > 0 ? 14 : 0)) * dt * (h.dead || h.fly || h.under ? 0 : 1));
      // 나는 동안 내공이 준다. 다 떨어지면 몸을 숙여 내리꽂힌다 (남이 움직이는 몸은 지치지 않는다)
      if (h.tires && h.fly && !h.dead && h.mad <= 0) { h.qi = Math.max(0, h.qi - HERO.wind * dt); if (h.qi <= 0) { h.fly = false; h.glide = true; h.jumps = 2; on.spent?.(); } } if (h.ground || h.swim || h.fly || h.stun > 0) h.glide = false; if (h.dashes < HERO.dashes) h.dashes = Math.min(HERO.dashes, h.dashes + (dt / 1.25) * (h.light ?? 1));
      if (h.guardT >= 0) { h.guardT += dt; if (h.guardT > HERO.guard) h.guardT = -1; }
      // (어쩌다 셈이 깨지면 마지막으로 멀쩡하던 자리로 되돌린다. 주인공이 사라지지 않게)
      if (!Number.isFinite(h.vel.x + h.vel.y + h.vel.z)) h.vel.set(0, 0, 0); if (!Number.isFinite(h.step)) h.step = 0; if (Number.isFinite(h.pos.x + h.pos.y + h.pos.z)) (h.sane ??= h.pos.clone()).copy(h.pos); else if (h.sane) h.pos.copy(h.sane);
      const m = Math.min(1, Math.hypot(move.x, move.y)), sn = Math.sin(camYaw), cs = Math.cos(camYaw), dx = move.x * cs + move.y * -sn, dz = -move.x * sn - move.y * cs;
      // (화면 위로 미는 것이 보는 쪽으로 가는 것)
      h.wish = m > 0.1 && !h.busy() ? { x: dx, z: dz } : null; h.stick.x = move.x; h.stick.y = move.y; h.stick.s = sn; h.stick.c = cs;
      if (h.dashT > 0) { /* 경공으로 날아가는 동안은 그대로 */ } else {
        const slow = h.castT > 0 ? Math.max(0.4, h.arm.walk - 0.1) : h.cutT > 0 ? h.arm.walk : h.guarding ? 0.35 : 1, sp = h.wish ? (h.fly || h.glide ? HERO.soar * h.swift * Math.max(slow, 0.7) : h.swim ? 10.5 * lerp(1, h.swift, 0.7) * Math.max(slow, 0.6) : HERO.speed * (h.mount ? 2.05 : 1 + (h.big - 1) * 0.16) * h.swift * (h.mount ? Math.max(slow, 0.8) : slow)) : 0, k = h.swim ? 4 : h.ground ? (h.mount ? 6 : 13) : h.fly ? 5 : 4.5;
        h.vel.x = damp(h.vel.x, (h.wish?.x ?? 0) * sp, h.stun > 0 ? 3 : k, dt); h.vel.z = damp(h.vel.z, (h.wish?.z ?? 0) * sp, h.stun > 0 ? 3 : k, dt);
        if (h.wish && h.cutT <= 0 && h.castT <= 0 && !h.guarding) h.yaw += wrap(yawTo(dx, dz) - h.yaw) * (1 - Math.exp(-14 * dt));
        if (h.fly) h.vel.y = damp(h.vel.y, lift * (lift < 0 ? 30 : 17), 7, dt); else if (h.swim) h.vel.y = damp(h.vel.y, h.dead ? -0.8 : h.breath <= 0 ? 7 : lift * 8 + (h.under ? 0 : 0.6), 3.4, dt); else h.vel.y = Math.max(-56, h.vel.y - (h.glide || h.vel.y < -13 ? 58 : 27) * dt); /* (뛰어오른 것은 가볍게, 높은 데서는 무겁게 떨어진다) */
      }
      const stood = h.ground, x0 = h.pos.x, z0 = h.pos.z; if (!scale(dt)) { if (h.fly || h.swim) h.pos.addScaledVector(h.vel, dt); else tread(dt); }
      if (REALM.f) REALM.hold(h.pos, 1.1); else fence(h.pos);
      let bx = h.pos.x - foe.x, bz = h.pos.z - foe.z, bd = Math.hypot(bx, bz) || 1; if (bd < 5) { bx = Math.sin(camYaw); bz = Math.cos(camYaw); bd = 1; } /* (깔리면 시점 쪽으로 밀려난다) */ if (!foe.thin && Math.hypot(h.pos.x - foe.x, h.pos.z - foe.z) < 7.4 && foe.y < 3 && foe.y > -14) { h.pos.x = foe.x + (bx / bd) * 7.4; h.pos.z = foe.z + (bz / bd) * 7.4; }
      const soil = groundAt(h.pos.x, h.pos.z), gy = Math.max(soil, h.deck ?? -99), sea = waterAt(h.pos.x, h.pos.z), wet = sea - gy > 1.5, low = wet ? Math.max(gy, sea) : gy, top = REALM.f ? Math.max(gy + 0.1, REALM.c(h.pos.x, h.pos.z) - 2.6) : Math.max(Math.hypot(h.pos.x, h.pos.z) > 180 ? HERO.sky * 1.9 : h.roof || HERO.sky, gy + 40); if (REALM.f && h.pos.y > top) { h.pos.y = top; h.vel.y = Math.min(0, h.vel.y); } h.deck = -99; /* (거인의 손등이나 어깨: 거인이 매번 적어 준다) */
      if (h.fly) { if (h.pos.y > top) { h.pos.y = h.pos.y - top < 1 ? top : damp(h.pos.y, top, 8, dt); h.vel.y = Math.min(0, h.vel.y); } if (h.pos.y < low + 0.75) { if (lift < 0) { h.fly = false; if (!wet) on.alight(); } else if (h.pos.y > low - 1.5 || !wet) h.pos.y = damp(h.pos.y, low + 0.8, 10, dt); } h.ground = false; h.jumps = 1; }
      // 물: 가슴까지 잠기면 헤엄친다. 머리까지 잠기면 숨이 준다
      const was = h.swim; h.swim = !h.fly && wet && h.pos.y < sea - 0.95; if (h.swim && !was) { h.vel.y *= 0.35; h.jumps = 0; on.splash?.(h.pos, sea); } h.under = (h.swim || h.fly) && h.pos.y + 1.55 < sea;
      if (h.swim && !h.dead) { if (h.pos.y > sea - 1.12 && h.vel.y > 0) { h.pos.y = Math.min(h.pos.y, sea - 1.05); h.vel.y = 0; } h.ground = false; h.breath = h.under ? Math.max(0, h.breath - dt / (HERO.breath * h.lung)) : Math.min(1, h.breath + dt * 0.9); if (h.breath <= 0) { h.hp = Math.max(1, h.hp - 7 * dt); } } else h.breath = Math.min(1, h.breath + dt * 0.9);
      h.alt = h.swim ? Math.max(5, h.pos.y - soil) : h.pos.y - soil; if (stood && !h.fly && !h.swim && h.vel.y <= 0 && h.pos.y > gy && h.pos.y - gy < Math.hypot(h.pos.x - x0, h.pos.z - z0) * 1.3 + 0.03) h.pos.y = gy; /* (내리막에서는 발이 땅에 붙는다) */ if (h.pos.y <= gy) { if (!h.ground && h.vel.y < -4) { on.land(h.vel.y); if (h.vel.y < -22) h.squat = clamp(-h.vel.y / 50, 0.45, 1); } h.pos.y = gy; h.vel.y = Math.max(0, h.vel.y); h.ground = !h.swim; h.jumps = 0; } else if (h.pos.y > gy + 0.05) h.ground = false;
      if (h.cutT > 0) { h.cutT -= dt * (h.mad > 0 ? MAD.haste : 1) * (h.quick ?? 1); if (!h.cutDone && h.cutT < h.arm.early) { h.cutDone = true; on.slash(h.cut); } if (h.cutT <= 0 && h.queued > 0) h.attack(foe); } h.queued -= dt; h.sinceCut = (h.sinceCut ?? 9) + dt;
      h.chest.copy(h.pos); h.chest.y += 1.25 * h.big; animate(dt, t);
    },
    attack(foe) {
      if (h.busy() || h.castT > 0 || h.dashT > 0) return false; if (h.cutT > 0) { h.queued = 0.25; return false; }
      h.chain = h.sinceCut < Math.max(0.75, h.arm.pace[0] + 0.45) ? (h.chain + 1) % 3 : 0; h.cut = h.chain; h.cutLen = h.arm.pace[h.cut]; h.cutT = h.cutLen; h.cutDone = false; h.cuts = (h.cuts ?? 0) + 1; h.sinceCut = 0; h.queued = 0; h.guardT = -1; h.face(foe); if (h.arm.hold !== 'aim') { h.vel.x -= Math.sin(h.yaw) * 5; h.vel.z -= Math.cos(h.yaw) * 5; } return true;
    },
    soar() { if (h.busy() || h.big > 1.5) return false; if (h.tires && !h.fly && h.qi < HERO.lift) { on.weary?.(); return false; } h.fly = !h.fly; h.ground = false; h.guardT = -1; h.vel.y = h.fly ? 9 : 0; if (h.fly) h.pos.y += 0.8; else { h.vel.y = -6; h.glide = true; } return true; },
    jump() { if (h.swim && h.under) return false; if (h.cling && !h.busy()) { const f = rockface, w = h.wish; if (w && w.x * f.x + w.z * f.z > 0.12) { if (h.bound > 0.05 || h.slip || h.tires && h.qi < 6) return false; if (h.tires && h.mad <= 0) h.qi -= 6; h.bound = 0.36; on.kick?.({ x: -f.x, z: -f.z }); return true; } h.cling = 0; h.letgo = 0.4; h.vel.set(-f.x * 11, 9.5, -f.z * 11); h.jumps = 1; h.ground = false; h.pos.y += 0.1; h.yaw = yawTo(-f.x, -f.z); on.kick?.({ x: -f.x, z: -f.z }); return true; } if (h.swim) { if (h.busy()) return false; h.vel.y = 13; h.pos.y += 0.4; h.jumps = 1; h.swim = false; on.splash?.(h.pos, POND.water); return true; } if (h.fly || h.busy()) return false; if (!h.ground && h.wall?.t > 0) { const w = h.wall; h.vel.set(w.x * 14 + h.vel.x * 0.25, 13, w.z * 14 + h.vel.z * 0.25); h.dashT = 0; h.jumps = 1; h.dashes = Math.min(HERO.dashes, h.dashes + 0.5); h.yaw = yawTo(w.x, w.z); w.t = 0; on.kick?.(w); return true; } if (h.jumps >= 2 || h.dashT > 0) return false; h.vel.y = (h.jumps ? 10.5 : 11.5) * (h.mount ? 1.32 : h.big > 1.5 ? 1.75 : 1); h.jumps++; h.ground = false; h.pos.y += 0.06; h.guardT = -1; return true; },
    dash(camYaw) {
      if (h.dead || h.stun > 0.15 || h.dashes < 1 || h.dashT > 0) return false; h.dashes -= 1; h.dashT = 0.3; h.stun = 0; h.cutT = 0; h.castT = 0; h.guardT = -1;
      const d = h.wish ?? { x: Math.sin(camYaw), z: Math.cos(camYaw) }, l = Math.hypot(d.x, d.z) || 1; h.vel.set((d.x / l) * 29, h.swim ? h.vel.y : Math.max(0, h.ground ? 0 : 1.5), (d.z / l) * 29); h.yaw = yawTo(d.x, d.z); return true;
    },
    guard(foe) { if (h.busy() || h.cd.guard > 0 || h.dashT > 0) return false; h.guardT = 0; h.cutT = 0; h.castT = 0; h.cd.guard = 1.25; h.face(foe); return true; },
    drink() { if (h.busy() || h.gourds < 1 || h.castT > 0 || h.hp >= HERO.hp) return false; h.gourds--; h.safe = Math.max(h.safe, 0.7); h.hp = Math.min(HERO.hp, h.hp + HERO.hp * 0.45); h.pose('drink', 0.6); return true; },
  };

  // ---- 산길: 완만하면 걷고, 가파르면 손으로 붙잡고 오르고, 내려올 때는 미끄러져 탄다 ----
  const rockface = { x: 0, z: -1, s: 0 };
  /** 걷기. 비탈을 오르면 느려진다. 낮은 턱은 뛰어넘듯 넘는다. */
  function tread(dt) {
    let k = 1; if (h.wish && h.ground && !REALM.f && h.dashT <= 0) { slope(h.pos.x, h.pos.z, rockface); const a = h.wish.x * rockface.x + h.wish.z * rockface.z; if (a > 0) k = 1 / (1 + a * Math.min(rockface.s, 1.5) * 0.62); }
    const vx = h.vel.x * dt * k, vz = h.vel.z * dt * k, y = groundAt(h.pos.x + vx, h.pos.z + vz) - h.pos.y, most = HERO.climb * (h.dashT > 0 ? 2.2 : 1) * dt; let q = 1; if (y > most && y > Math.hypot(vx, vz) * 0.9) { h.vel.y = Math.max(h.vel.y, 0); q = most / y; } h.pos.x += vx * q; h.pos.z += vz * q; h.pos.y += h.vel.y * dt;
  }
  /** 벼랑. 붙잡았거나 미끄러지는 중이면 직접 움직이고 true를 돌려준다. */
  function scale(dt) {
    h.letgo -= dt; h.bound -= dt; const off = () => { h.cling = h.skid = 0; h.bound = 0; return false; };
    if (h.fly || h.swim || REALM.f || h.mount || h.dead || h.big > 1.5 || h.stun > 0 || h.letgo > 0 || h.pos.y - groundAt(h.pos.x, h.pos.z) > (h.cling || h.ground ? 1 : 0.3) || h.pos.y < (h.deck ?? -99) + 0.2 || h.vel.y > 6 && !h.cling) return off();
    const run = h.dashT > 0, l0 = Math.hypot(h.vel.x, h.vel.z) || 1, w = run ? { x: h.vel.x / l0, z: h.vel.z / l0 } : h.wish, d = h.cling ? 0.35 : 0.5, F = h.cling ? { x: rockface.x, z: rockface.z } : w ?? { x: 0, z: 0 }; slope(h.pos.x + F.x * d, h.pos.z + F.z * d, rockface); const { x: ux, z: uz, s: S } = rockface, K = h.stick, eye = -K.s * ux - K.c * uz, own_ = h.tires && h.cling && h.wish && !run && Math.abs(eye) > 0.35, a = !w ? 0 : own_ ? (eye > 0 ? K.y : -K.y) : w.x * ux + w.z * uz, b = !w ? 0 : own_ ? K.x * (K.c * -uz - K.s * ux < 0 ? -1 : 1) : w.x * -uz + w.z * ux, /* (붙잡은 동안에는 벽을 보고 위로 밀면 곧장 위로 오른다) */ up = (q) => groundAt(h.pos.x + ux * q, h.pos.z + uz * q) - h.pos.y, idle = h.cutT <= 0 && h.castT <= 0 && !h.guarding;
    if (!h.cling) {
      if (S > WALK && a > -0.3 && up(2.6) > 2.6) { h.cling = 1; h.skid = 0; h.slip = false; h.grab ??= 0; on.grab?.(h.pos, -h.vel.y); }
      else if (w && !run && a < -0.3 && S > (h.skid ? 0.6 : 0.85) && S < 5 && h.ground) { // 미끄러져 내려간다
        h.skid = damp(h.skid, 17, 1.6, dt); if (h.skid < 6) h.skid = 6; const c = 1 / Math.hypot(1, S), v = h.skid * c; h.vel.set((-ux * 0.75 + w.x * 0.45) * v, 0, (-uz * 0.75 + w.z * 0.45) * v); h.pos.x += h.vel.x * dt; h.pos.z += h.vel.z * dt; h.pos.y = groundAt(h.pos.x, h.pos.z); on.scrape?.(h.pos, dt); return true;
      } else { h.skid = 0; return false; }
    } else if (run && a < 0) { h.letgo = 0.3; return off(); }
    else if (S < 0.9 || up(1.3) < 0.55) { const top = a > 0 || h.bound > 0; off(); if (top) { h.vel.set(ux * 7, 3.2, uz * 7); h.squat = 0.4; h.letgo = 0.25; h.pos.y += 0.1; h.ground = false; } return false; } // 꼭대기를 짚고 올라선다
    const worn = h.tires && h.mad <= 0, hard = h.tires ? 1 : 1.8, move = w && idle; if (worn && move && !run) h.qi = Math.max(0, h.qi - (HERO.grab + (h.rest ?? 8)) * dt); if (worn && h.qi <= 0 && !h.slip) { h.slip = true; on.slip?.(); } if (h.slip && h.qi > 24) h.slip = false;
    const c = 1 / Math.hypot(1, S); let va = 0, vb = 0; if (h.slip) { va = -8; on.scrape?.(h.pos, dt); } else if (h.bound > 0) { va = 15; } else if (run) { va = 17; on.scrape?.(h.pos, dt * 0.6); } else if (move) { const pull = 0.35 + Math.abs(Math.sin(h.grab)) * 1.0; va = a > 0 ? a * HERO.crag * hard * lerp(1, h.swift, 0.6) * pull : a * 6; vb = b * 3.2 * hard * pull; }
    let dx = (ux * va * c - uz * vb) * dt, dz = (uz * va * c + ux * vb) * dt; const y = groundAt(h.pos.x + dx, h.pos.z + dz) - h.pos.y, cap = (Math.abs(va) + Math.abs(vb) * 0.7) * dt * 1.25; if (Math.abs(y) > cap && cap > 0) { const k = cap / Math.abs(y); dx *= k; dz *= k; }
    const y0 = h.pos.y; h.pos.x += dx; h.pos.z += dz; h.pos.y = groundAt(h.pos.x, h.pos.z); const was = Math.floor(h.grab / Math.PI); h.grab += (Math.hypot(dx, dz, h.pos.y - y0)) * (run ? 1.7 : 2.5); if (!run && h.bound <= 0 && !h.slip && Math.floor(h.grab / Math.PI) !== was) on.hold?.(h.pos);
    if (dt > 0) h.vel.set(dx / dt, 0, dz / dt); /* (타격으로 멈춘 순간에는 시간이 0이다) */ h.ground = true; h.jumps = 0; h.yaw += wrap(yawTo(ux, uz) - h.yaw) * (idle ? 1 - Math.exp(-12 * dt) : 0); return true;
  }
  /** 등에 멘 무기: 두 손을 쓸 때 옮겨 멘다. */
  let slung = null; const sling = (v) => { if (own || bare || held) v = false; if (v === Boolean(slung)) return; if (!v) { slung.removeFromParent(); slung = null; for (const q of kit[h.arm.id].parts) q.g.visible = !held; return; } slung = new THREE.Group(); torso.add(slung); kit[h.arm.id].parts.forEach((q, i) => { if (q.kind === 'glove' || q.side === 'T' || !q.side && q.g.parent === torso) return; const c = q.g.clone(); c.visible = true; c.rotation.set(0, 0, 0); c.position.set(0, 0, 0); const s = i ? -1 : 1, m = new THREE.Group(), pole = q.kind === 'pole' || q.kind === 'maul'; m.add(c); m.position.set(s * (pole ? 0.05 : 0.16), pole ? 0.1 : q.kind === 'stand' ? 0.25 : 0.6, 0.25 + i * 0.05); m.rotation.set(0, 0, q.kind === 'gun' ? s * -0.5 : pole ? -0.55 : q.kind === 'stand' ? 0.5 : Math.PI - s * 0.6); slung.add(m); q.g.visible = false; }); };

  function animate(dt, t) {
    const sp = Math.hypot(h.vel.x, h.vel.z), going = h.ground && !h.skid && (!h.cling || h.dashT > 0) ? clamp((h.cling ? 17 : sp) / HERO.speed) : 0; if (h.cling && h.dashT > 0) h.step += dt * 20; h.step += (sp * dt * 1.35) / (1 + (h.big - 1) * 0.6);
    let to = P.stand, rate = 14; if (h.squat > 0) h.squat = h.dashT > 0 ? 0 : h.squat - dt * 2.4;
    if (h.dead) { to = P.dead; rate = 6; } else if (h.hurtT > 0) to = P.hurt; else if (h.dashT > 0) { to = h.cling ? P.wallrun : P.dash; rate = 30; }
    else if (h.cutT > 0 && h.arm.hold === 'aim') { to = P[h.arm.pose]; rate = 34; }
    else if (h.cutT > 0) { const k = 1 - h.cutT / h.cutLen, c = (h.arm.hold === 'thrust' ? jab : cuts)[h.cut]; for (let i = 0; i < 9; i++) want[i] = lerp(c[0][i], c[1][i], smooth(0.28, 0.62, k)); to = want; rate = 38; }
    else if (h.guarding) { to = P.guard; rate = 28; } else if (h.castT > 0) { to = P[h.cast === 'aim' ? h.arm.pose ?? 'palm' : h.cast]; rate = 24; } else if (h.fly) to = bare ? P.prowl : rides.kind === 'wings' ? P.wing : P.fly; else if (h.cling) { if (h.bound > 0) { to = P.vaulting; rate = 26; } else { const g = Math.sin(h.grab), k = h.slip ? 0 : 1; P.climb.splice(0, 9, 2.35 + g * 0.62 * k, 0.3 - g * 0.1, 0.75 - g * 0.65 * k, 2.35 - g * 0.62 * k, -0.3 - g * 0.1, 0.75 + g * 0.65 * k, 0.02, g * 0.2 * k, 0); to = P.climb; rate = 18; } } else if (h.skid) { to = P.skate; rate = 12; } else if (h.swim) { const st = Math.sin(t * (sp > 2 ? 5 : 2.2)); if (sp > 2) { P.swim.splice(0, 9, 1.75 + st * 1.25, 0.55 - st * 0.4, 0.35 - st * 0.3, 1.75 + st * 1.25, -0.55 + st * 0.4, 0.35 - st * 0.3, 0.25, 0, 0); to = P.swim; } else { P.tread.splice(0, 9, 0.7, 0.8 + st * 0.35, 0.7, 0.7, -0.8 - st * 0.35, 0.7, 0, 0, 0); to = P.tread; } } else if (!h.ground) to = h.vel.y < -16 ? P.drop : P.air; else if (h.squat > 0) { to = P.thud; rate = 40; } else if (going > 0.15) to = P.run; else if ((h.arm.id === 'sword' || h.arm.id === 'dual') && !bare && !dye.own && (h.sinceCut ?? 9) > 2.5) { to = P.rest; rate = 7; } /* (쉴 때는 칼을 내려 들어 얼굴이 보인다) */
    const ready = h.arm.hold === 'aim' && (h.sinceCut < 1.1 || h.cutT > 0 || (h.castT > 0 && h.cast === 'aim')); if (ready && (to === P.stand || to === P.run || to === P.air || to === P.fly || to === P.wing || to === P.prowl)) { to = P[h.arm.pose]; rate = 20; }
    for (let i = 0; i < 9; i++) cur[i] = damp(cur[i], to[i], rate, dt);
    const s = Math.sin(h.step), w = to === P.run ? going : 0, br = Math.sin(t * 2.2) * 0.02;
    aR.rotation.set(cur[0] - s * 0.35 * w, 0, cur[1]); eR.rotation.x = cur[2]; aL.rotation.set(cur[3] + s * 0.7 * w, 0, cur[4]); eL.rotation.x = cur[5];
    torso.rotation.set(cur[6] + br, cur[7] + s * 0.12 * w, 0); head.rotation.set(-cur[6] * 0.75, -cur[7] * 0.8, 0); if (bare) { torso.rotation.x += beast.hunch; head.rotation.x -= beast.hunch * 0.85; beast.update(dt, t, h.fly, h.cutT > 0 || h.castT > 0, sp, h.dead); }
    body.position.y = 0.95 + RISE * (1 + clamp(cur[8] / 0.72, -1, 0)) + cur[8] + Math.abs(Math.cos(h.step)) * 0.06 * w; const hug = h.cling && !h.dead && h.cutT <= 0 && h.castT <= 0 && !h.guarding ? 1 : 0, tilt = Math.PI / 2 - Math.atan(Math.min(rockface.s, 6)); stuck = damp(stuck, hug, 13, dt); sling(stuck > 0.35 && hug > 0); body.position.z = stuck * (-0.95 * Math.sin(tilt) + 0.36 * Math.cos(tilt)); if (stuck > 0.01) { body.position.y = lerp(body.position.y, 0.95 * Math.cos(tilt) + 0.36 * Math.sin(tilt) + RISE * 0.6 + Math.abs(Math.sin(h.grab)) * 0.09, stuck); head.rotation.x += 0.38 * stuck; } body.rotation.y = damp(body.rotation.y, h.skid ? 0.75 : 0, 10, dt);
    body.rotation.x = damp(body.rotation.x, h.dead ? 1.35 : hug ? (h.dashT > 0 ? -tilt - 0.15 : -tilt) : h.skid ? 0.3 : h.fly ? (rides.kind === 'wings' ? -0.058 : -0.022) * Math.min(sp, 16) : h.swim ? -clamp(sp / 8) * (1.3 - clamp(h.vel.y * 0.12, -0.7, 0.9)) : 0, 6, dt);
    // 범을 타면 다리를 벌리고 앉는다
    if (h.mount && !h.dead) { body.position.y = 0.95 + h.mount + (h.saddle ?? 0) + cur[8] * 0.2; astride = 1; } else astride = damp(astride, 0, 12, dt);
    // 총과 창은 팔이 어디 있든 앞을 본다
    for (const q of kit[h.arm.id].parts) if (q.side) { const maul = q.kind === 'maul', act = h.cutT > 0 || h.castT > 0; if (maul) q.loose = damp(q.loose ?? 0, act ? 1 : 0, act ? 26 : 9, dt); const T = torso.rotation.x + body.rotation.x + (q.side === 'R' ? cur[0] - s * 0.35 * w + cur[2] : q.side === 'L' ? cur[3] + s * 0.7 * w + cur[5] : 0); q.tilt = damp(q.tilt ?? 0, q.kind === 'gun' ? (ready ? 0 : q.side === 'T' ? 0 : -0.75) : q.kind === 'pole' || maul ? (act ? maul ? 0.25 : 0.04 : 1.05) : 0, 16, dt); q.g.rotation.x = (q.kind === 'gun' ? Math.PI / 2 : q.kind === 'pole' || maul ? -Math.PI / 2 : 0) + q.tilt - T * (1 - (q.loose ?? 0)); }
    rides.update(dt, t, h.fly, h.arm.id, sp, h.vel.y); if (h.fly) { body.position.y += Math.sin(t * 2.6) * 0.04; board.position.y = -0.08 + Math.sin(t * 2.6) * 0.04; board.rotation.set(-body.rotation.x * 0.5 + clamp(h.vel.y * 0.025, -0.3, 0.3), 0, Math.sin(t * 1.9) * 0.05); }
    const low = -cur[8], kick = h.swim ? Math.sin(t * (sp > 2 ? 9 : 4)) * (sp > 2 ? 0.42 : 0.3) : 0, air = h.ground || h.dead || h.fly || h.swim ? 0 : 1, split = h.cutT > 0 ? 0.45 : h.fly ? (bare ? 0.16 : rides.kind === 'wings' ? -0.12 : 0.38) : 0;
    lL.rotation.x = damp(lL.rotation.x, s * 0.95 * going + air * 0.8 + low * 2.2 + split + kick, 20, dt); lR.rotation.x = damp(lR.rotation.x, -s * 0.95 * going - air * 0.25 + low * 1.2 - split - kick, 20, dt);
    kL.rotation.x = damp(kL.rotation.x, -(0.15 + Math.max(0, -Math.cos(h.step)) * 1.3 * going + air * 1.2 + low * 3.6 + split * 0.6), 20, dt); kR.rotation.x = damp(kR.rotation.x, -(0.15 + Math.max(0, Math.cos(h.step)) * 1.3 * going + air * 0.6 + low * 3.6), 20, dt);
    if (h.mount && !h.dead) { lL.rotation.x = lR.rotation.x = 0.95; kL.rotation.x = kR.rotation.x = -1.25; } if (stuck > 0.05 && h.dashT <= 0) { const g = h.slip ? 0 : Math.sin(h.grab), U = h.bound > 0; lL.rotation.x = lerp(lL.rotation.x, U ? -0.2 : 0.85 + g * 0.6, stuck); lR.rotation.x = lerp(lR.rotation.x, U ? 0.5 : 0.85 - g * 0.6, stuck); kL.rotation.x = lerp(kL.rotation.x, U ? -0.25 : -1.35 - g * 0.55, stuck); kR.rotation.x = lerp(kR.rotation.x, U ? -0.9 : -1.35 + g * 0.55, stuck); } if (h.skid) { lL.rotation.x = 0.95; kL.rotation.x = -0.75; lR.rotation.x = 0.35; kR.rotation.x = -1.35; }
    lL.rotation.z = -0.62 * astride - 0.34 * stuck; lR.rotation.z = 0.62 * astride + 0.34 * stuck;
    if (mad) { const was = mad.k > 0.5; mad.update(dt, t, h.mad > 0); if (mad.k > 0.5 !== was) { garb.awaken(!was); tint(); } } root.scale.setScalar((1 + 0.14 * (mad?.k ?? 0)) * h.big);
    root.rotation.y = h.yaw; root.updateMatrixWorld(true);
    // 자락
    const c = Math.cos(h.yaw), n = Math.sin(h.yaw), vx = h.vel.x * c - h.vel.z * n, vz = h.vel.x * n + h.vel.z * c;
    drag.x = damp(drag.x, clamp(-vx * 0.03, -0.5, 0.5), 9, dt); drag.z = damp(drag.z, clamp(-vz * 0.034, -0.55, 0.55), 9, dt); drag.y = damp(drag.y, clamp(-h.vel.y * 0.03, -0.12, 0.35), 9, dt);
    if (!bare) for (let j = 0; j < RH; j++) for (let i = 0; i <= RS; i++) {
      const k = j / (RH - 1), q = prof[j], a = !cutOf.open ? (i / RS) * Math.PI * 2 : i <= RS / 2 ? (i / RS) * Math.PI * 2 * (1 - cutOf.open * (0.3 + 0.7 * k)) : Math.PI * 2 * (1 - ((RS - i) / (RS - 2)) * (1 - cutOf.open * (0.3 + 0.7 * k))), rr = (0.176 + (q[0] - 0.176) * cutOf.wide) * (1 + k * (0.1 * Math.sin(a * 5) + 0.05 * Math.sin(a * 3 + t * 6)) + drag.y * k * 0.8), stride = k * 0.2 * going * Math.max(0, -Math.cos(a)) * Math.abs(s);
      rp.setXYZ(j * (RS + 1) + i, Math.sin(a) * rr + drag.x * k * k, 0.06 + (q[1] - 0.06) * cutOf.len * LEG + k * k * (Math.abs(drag.z) * 0.4 + drag.y * 0.7 + 0.03 * Math.sin(t * 5 + a * 2)), Math.cos(a) * rr * 0.9 + drag.z * k * k - stride);
    }
    rp.needsUpdate = true; if (garb) { garb.veil(!(rides.kind === 'wings' && rides.open > 0.3)); garb.update(dt, t, h.fly && rides.kind === 'wings' ? 0 : -vz, vx, h.vel.y); }
    side.set(c, 0, -n);
    sashes.forEach((b, i) => { torso.localToWorld(tmp.set(-0.12 + i * 0.05, 0.05, 0.19)); b.update(tmp, side, wind, dt); }); strings.forEach((b, i) => { head.localToWorld(tmp.set((i ? 1 : -1) * 0.12, 0.05, -0.03)); b.update(tmp, side, wind, dt); });
    if (heroic) { mane.forEach((b, i) => { head.localToWorld(tmp.set((i - 1.5) * 0.034, 0.2 - (i % 2) * 0.05, 0.135)); b.update(tmp, side, wind, dt); }); const hot = h.mad > 0 ? 1 : h.dead ? 0 : (h.sinceCut ?? 9) < 3 || h.castT > 0 || h.guarding ? 0.75 : 0; fury = damp(fury, hot, 8, dt); fires.visible = fury > 0.03; if (fires.visible) { fires.scale.setScalar(1); gaze(t, fury * 1.6); } aura.k.value = 0.34 + 0.4 * fury; }
    // 검의 잔상
    const edge = kit[h.arm.id], live = edge.tip && h.cutT > 0 && h.cutT < h.cutLen * 0.78; for (let i = TN - 1; i > 0; i--) { past[i].a.copy(past[i - 1].a); past[i].b.copy(past[i - 1].b); past[i].k = past[i - 1].k; }
    (edge.tip ?? tip).getWorldPosition(past[0].a); (edge.mid ?? mid).getWorldPosition(past[0].b); past[0].k = live ? 1 : 0;
    past.forEach((q, i) => { tp.setXYZ(i * 2, q.a.x, q.a.y, q.a.z); tp.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z); const k = q.k * (1 - i / TN); ta.setX(i * 2, k); ta.setX(i * 2 + 1, k * 0.15); }); tp.needsUpdate = ta.needsUpdate = true;
  }
  dress(dye.wear ?? (plainly ? { robe: 'plain', head: 'gat', armor: null, cape: null, charm: null } : dye.own ? { head: null, charm: null } : {})); wield('sword'); h.reset(); return h;
}
