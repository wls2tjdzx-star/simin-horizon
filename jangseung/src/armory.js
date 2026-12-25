// 잠든 무기: 처음에는 검 한 자루뿐이다. 나머지 다섯은 아홉 땅의 제단에 하나씩 잠들어 있고, 지키는 것들을 쓰러뜨려야 뽑을 수 있다.
import * as THREE from '../vendor/three.module.min.js';
import { rnd, groundAt, waterAt, toon, shape } from './util.js';
import { ORG, PLAN } from './wilds.js';
import { ARMS, armOf } from './arms.js';
import { forge } from './smithy.js';
import { HERDS } from './prowl.js';

/** 땅마다 잠든 무기 하나. 이미 가진 무기를 또 찾으면 벼려서 힘을 올린다. */
export const LAIR = { cheon: 'spear', san: 'bow', yeo: 'pistol', bul: 'rifle', dok: 'rocket', yong: 'dual', gu: 'scythe', sa: 'claw', noe: 'hammer' };
const HUE = { dual: '#7dffd8', scythe: '#c9a0ff', claw: '#ff8a5a', hammer: '#a8c8ff', spear: '#7fe0ff', bow: '#8affa0', pistol: '#ffc85a', rifle: '#ff8a4a', rocket: '#ff5a6a' };

/** on: { hero, here(), have, solid(x, z), quiet(x, z), call(kind, x, z), gain(id, fresh, p), wake(id, p), say, news } */
export function createArmory(scene, on) {
  const rock = toon('#7d8088'), dark = toon('#3b3d46'), at = {}, made = {}, taken = new Set(), told = new Set(); let q = null, here = '';
  const flat = (x, z) => { const y = groundAt(x, z); return y > 1 && waterAt(x, z) < y - 0.6 && Math.abs(groundAt(x + 5, z) - y) < 1.7 && Math.abs(groundAt(x, z + 5) - y) < 1.7 && Math.abs(groundAt(x - 5, z) - y) < 1.7 && !on.solid(x, z) && !on.quiet(x, z); };
  /** 마을에서 걸어갈 만한 곳에, 늘 같은 자리로 놓는다. */
  const site = (id) => { if (at[id]) return at[id]; const S = PLAN[id].sites; let s = [...id].reduce((a, c) => a * 37 + c.charCodeAt(0), 11) % 9973; const R = () => (s = (s * 7919 + 104729) % 99991) / 99991; for (let n = 0; n < 900; n++) { const [x0, z0] = S[Math.floor(R() * S.length)], a = R() * 6.28, d = 130 + R() * 130 + n * 0.3, x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d; if (S.every((p) => Math.hypot(p[0] - x, p[1] - z) > 85) && flat(x, z)) return (at[id] = [x, z]); } return (at[id] = [S[0][0] + 60, S[0][1] + 60]); };
  const build = (id) => {
    const arm = LAIR[id], g = new THREE.Group(), c = HUE[arm], glow = (o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); scene.add(g);
    for (const [r, h, y] of [[4.4, 0.7, 0.1], [3.2, 0.7, 0.7], [1.5, 1.1, 1.5]]) shape(new THREE.CylinderGeometry(r * 0.94, r, h, 8), r > 4 ? dark : rock, g, { at: [0, y, 0], line: 0.05 });
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; shape(new THREE.BoxGeometry(0.8, 4.6, 0.8), rock, g, { at: [Math.cos(a) * 5.2, 2, Math.sin(a) * 5.2], rot: [Math.sin(a) * 0.12, -a, -Math.cos(a) * 0.12], line: 0.05 }); shape(new THREE.BoxGeometry(0.3, 1.9, 0.86), glow(0.9), g, { at: [Math.cos(a) * 5.2, 2.3, Math.sin(a) * 5.2], rot: [Math.sin(a) * 0.12, -a, -Math.cos(a) * 0.12], cast: false }); }
    const show = new THREE.Group(); show.userData.air = true; const e = { eR: new THREE.Group(), eL: new THREE.Group(), torso: new THREE.Group(), sword: new THREE.Group() }; show.add(e.eR, e.eL, e.torso, e.sword); g.add(show); forge(arm, e); e.eL.position.x = arm === 'pistol' || arm === 'claw' || arm === 'dual' ? 0.5 : 0; if (arm === 'rocket') e.torso.position.set(-0.27, -0.68, 0.12); show.scale.setScalar(['spear', 'scythe', 'hammer'].includes(arm) ? 1.7 : 2.5);
    const seal = shape(new THREE.TorusGeometry(2.4, 0.09, 6, 40).rotateX(Math.PI / 2), glow(0.9), g, { at: [0, 1.2, 0], cast: false }), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.7, 130, 12, 1, true).translate(0, 65, 0), glow(0.26)); beam.frustumCulled = false; g.add(beam);
    const [x, z] = site(id); g.position.set(x, groundAt(x, z), z); return { id, arm, g, show, seal, beam, x, z, herd: null, free: false, c };
  };
  const open = () => { for (const k in made) made[k].g.visible = false; here = on.here(); q = taken.has(here) ? null : (made[here] ??= build(here)); };
  return {
    LAIR, taken, get at() { return q; }, site,
    reset() { taken.clear(); told.clear(); for (const k in made) { made[k].herd = null; made[k].free = false; } here = ''; },
    dens: () => (q ? [[q.x + ORG[here][0], q.z + ORG[here][1], q.c, on.have.has(q.arm) ? '벼림' : '잠든 무기']] : []),
    near(p) { if (!q || !q.free || Math.hypot(p.x - q.x, p.z - q.z) > 5.5 || Math.abs(p.y - q.g.position.y) > 5) return null; const A = armOf(q.arm); return { name: `잠든 ${A.name}`, hint: () => (on.have.has(q.arm) ? '기운 흡수' : '뽑아 들기'), use() { const s = q, fresh = !on.have.has(s.arm); taken.add(here); on.have.add(s.arm); s.g.visible = false; q = null; on.gain(s.arm, fresh, { x: s.x, y: s.g.position.y + 3, z: s.z }, s.c); } }; },
    update(dt, t, live) {
      if (on.here() !== here) open(); if (!q) return; const H = on.hero, d = Math.hypot(H.pos.x - q.x, H.pos.z - q.z), v = d < 620; q.g.visible = v; if (!v) return; q.g.position.y = groundAt(q.x, q.z); q.show.visible = d < 260; q.show.position.y = 4.2 + Math.sin(t * 1.6) * 0.25; q.show.rotation.y = t * 0.8; q.seal.scale.setScalar(q.free ? 1 + 0.06 * Math.sin(t * 5) : 1); q.seal.visible = q.free; q.beam.material.opacity = (q.free ? 0.34 : 0.2) + 0.05 * Math.sin(t * 3);
      if (!live || H.dead) return; if (d < 330 && !told.has(here)) { told.add(here); on.news([on.have.has(q.arm) ? '빛기둥 아래에서 힘이 울린다' : '무기의 울림이 들린다. 빛기둥을 찾아가라', 'gold', 2.6]); }
      if (!q.free && !q.herd && d < 34) { const L = HERDS[here], kind = L.find((k) => ['tiger', 'golem', 'scorp'].includes(k[0])) ?? L[0]; q.herd = [on.call(kind, q.x + 6, q.z + 6), on.call(L.find((k) => k !== kind && k[0] !== 'hawk') ?? L[0], q.x - 8, q.z + 3)]; on.wake(q.arm, { x: q.x, y: q.g.position.y + 2, z: q.z }, q.c); }
      if (q.herd && !q.free) { const M = q.herd.flatMap((h) => h.mobs); if (M.every((m) => !m.alive && m.hp <= 0)) { q.free = true; on.free({ x: q.x, y: q.g.position.y + 2, z: q.z }, q.c); } else if (d > 170 || M.every((m) => m.gone || !m.alive)) { q.herd = null; } }
    },
  };
}
export const ALL = ARMS.map((a) => a.id);
