// 난입한 다른 사람을 적으로 삼는다: 산채의 적(mobs.js)과 같은 꼴로 감싸, 모든 무기와 무공과 비기가 그대로 통한다.
// 때린 이는 상대마다 입힌 피해의 합을 알리고, 맞은 이는 늘어난 만큼만 제 화면에서 받는다. 그래서 피하고 막고 받아치는 것은 맞는 쪽이 가린다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from './util.js';

/** 보스의 큰 체력에 맞춘 피해를 사람의 체력(100)으로 줄이는 비율, 한 대의 한도, 이만큼 맞으면 휘청인다. */
export const DUEL = { scale: 0.07, most: 34, heavy: 7, burst: 45, flow: 32, down: 4, safe: 3.5, range: 170, credit: 7 };
const V = () => new THREE.Vector3();

/** m: 다른 사람 하나 { id, s, near, h, dye }. give(id, d): 피해를 쌓는다. spared(p, 말): 맞지 않았다. */
export function createFoe(m, give, spared) {
  const h = m.h, Q = V(), D = V(), W = V(), camp = { land: '', i: 'p', get up() { return b.alive; }, set up(_) {}, x: 0, z: 0, mobs: [] };
  const b = {
    mob: true, foe: true, id: 'mob', rank: 3, camp, max: 100, tough: 1, poise: 0, eye: 1.6, thin: true, phase: 1, lines: {}, down: false, cold: 0, hold: false, state: 'hunt', pos: h.pos, g: h.root, who: m,
    get name() { return `${m.dye.name} 무사`; }, get full() { return `적 ${m.dye.name} 무사`; }, get hp() { return m.s?.hp ?? 0; }, get alive() { return Boolean(m.id && m.near && m.s && !(m.s.flags & 16) && m.s.hp > 0); },
    show() {}, reset() {}, unmark() {}, aim: (o) => o.set(h.pos.x, h.pos.y + 1.25, h.pos.z), spot: (_, k = 0) => b.aim(V()).add(D.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(Math.min(k, 1.6) * 0.4)),
    reach(p, pad = 1) { return b.alive && h.root.visible && Math.hypot(p.x - h.pos.x, p.z - h.pos.z) < 1.1 + pad * 0.62 && p.y > h.pos.y - 1.2 - pad * 0.4 && p.y < h.pos.y + 2.6 + pad * 0.6; },
    graze(a, c) { b.aim(Q); D.copy(c).sub(a); const k = clamp(W.copy(Q).sub(a).dot(D) / (D.lengthSq() || 1)); W.copy(a).addScaledVector(D, k); return h.root.visible && W.distanceTo(Q) < 2.4 ? b.aim(V()) : null; },
    hurt(d) { if (!b.alive || !(d > 0)) return 0; const f = m.s.flags; if (f & 544) { spared(b.aim(V()), f & 32 ? '회피' : '무적'); return 0; } give(m.id, Math.min(DUEL.most, d * DUEL.scale)); return f & 64 ? d * 0.3 : d; },
  }; camp.mobs.push(b); return b;
}

/** 남이 알려 온 피해의 합에서 이번에 새로 받을 만큼을 가려낸다. 처음 본 값은 밑금으로 삼고, 한꺼번에 너무 많이는 받지 않는다. */
export function createTally() {
  const seen = new Map();
  return { drop: (id) => seen.delete(id), clear: () => seen.clear(), take(id, t0, sum, now) {
    const q = seen.get(id); if (!q || q.t0 !== t0 || sum < q.sum) { seen.set(id, { t0, sum, room: DUEL.burst, at: now }); return 0; }
    q.room = Math.min(DUEL.burst, q.room + Math.max(0, now - q.at) * DUEL.flow); q.at = now; const d = Math.min(sum - q.sum, DUEL.most, q.room); q.sum = sum; q.room -= d; return d;
  } };
}

/** 머리 위의 붉은 이름과 체력, 발밑의 붉은 고리. */
export function createTag(scene) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 20; scene.add(s); const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3a26', toneMapped: false, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.visible = false; scene.add(ring); let last = '';
  return { hide() { s.visible = ring.visible = false; }, set(p, far, name, hp) {
    s.visible = ring.visible = true; ring.position.set(p.x, p.y + 0.12, p.z); ring.scale.setScalar(1.25 + 0.12 * Math.sin(performance.now() / 180)); s.position.set(p.x, p.y + 2.7 + (far + 8) * 0.038, p.z); const k = clamp((far + 8) * 0.24, 3.4, 34); s.scale.set(k, k * 80 / 256, 1); const key = `${name}|${hp}`; if (key === last) return; last = key;
    g.clearRect(0, 0, 256, 80); g.font = `400 38px ${getComputedStyle(document.documentElement).getPropertyValue('--title') || 'serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#160606'; g.strokeText(name, 128, 28); g.fillStyle = '#ffd0c4'; g.fillText(name, 128, 28);
    g.fillStyle = '#160606'; g.fillRect(28, 54, 200, 18); g.fillStyle = '#5a1c16'; g.fillRect(32, 58, 192, 10); g.fillStyle = '#ff4632'; g.fillRect(32, 58, 192 * clamp(hp / 100), 10); map.needsUpdate = true;
  } };
}
