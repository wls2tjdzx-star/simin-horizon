// 던전 버스트 — 공용 상태와 작은 도구들
import * as THREE from 'three';

export const Q = new URLSearchParams(location.search);
export const $ = id => document.getElementById(id);
export const isTouch = Q.has('touch') || (matchMedia('(pointer: coarse)').matches && !Q.has('mouse'));
export const rand = (a, b) => a + Math.random() * (b - a);
export const irand = (a, b) => Math.floor(rand(a, b + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az); // 모델은 +Z를 본다
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const d2 = (ax, az, bx, bz) => (ax - bx) ** 2 + (az - bz) ** 2;

export const ARENA = 18;       // 방 반 변(미터): 바닥은 -18..18
export const PILLARS = [[-7, -6], [7, -6], [-7, 6], [7, 6]];
export const PILLAR_R = 0.85;

// 게임 전체가 나눠 쓰는 상태
export const G = {
  scene: null, camera: null, renderer: null,
  t: 0,               // 게임 시간(초, 멈춤·히트스톱 제외)
  hitstop: 0, slowT: 0, slowK: 1,
  state: 'load',      // load · title · play · level · pause · over · win
  player: null, enemies: [], shots: [], hazards: [], gems: [], boss: null,
  wave: 0, kills: 0, combo: 0, comboT: 0, maxCombo: 0, dmgDealt: 0, runT: 0,
  shake: 0, aim: new THREE.Vector3(), quality: 1,
};

// 둥근 장애물(기둥)과 방 벽에 막히게
export function collide(p, r) {
  const lim = ARENA - r - 0.4;
  p.x = clamp(p.x, -lim, lim); p.z = clamp(p.z, -lim, lim);
  for (const [px, pz] of PILLARS) {
    const dx = p.x - px, dz = p.z - pz, dd = dx * dx + dz * dz, rr = (PILLAR_R + r) ** 2;
    if (dd < rr && dd > 1e-6) { const k = Math.sqrt(rr / dd); p.x = px + dx * k; p.z = pz + dz * k; }
  }
}

// 살아 있는 적 가운데 조건에 맞는 것들
export function enemiesIn(x, z, r, f) {
  const out = [], rr = r * r;
  for (const e of G.enemies) if (!e.dead && e.ready && d2(x, z, e.pos.x, e.pos.z) < (r + e.r) ** 2 && (!f || f(e))) out.push(e);
  return out;
}
export function enemiesArc(x, z, r, ang, half) {
  return enemiesIn(x, z, r, e => Math.abs(angDiff(ang, angTo(x, z, e.pos.x, e.pos.z))) < half || d2(x, z, e.pos.x, e.pos.z) < 1);
}
export function nearestEnemy(x, z, maxR = 99, skip) {
  let best = null, bd = maxR * maxR;
  for (const e of G.enemies) {
    if (e.dead || !e.ready || (skip && skip.has(e))) continue;
    const d = d2(x, z, e.pos.x, e.pos.z); if (d < bd) { bd = d; best = e; }
  }
  return best;
}
// 선분 근처의 적 (돌진, 광선)
export function enemiesOnLine(x0, z0, x1, z1, w) {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
  return G.enemies.filter(e => {
    if (e.dead || !e.ready) return false;
    let t = ((e.pos.x - x0) * dx + (e.pos.z - z0) * dz) / L2; t = clamp(t, 0, 1);
    return d2(e.pos.x, e.pos.z, x0 + dx * t, z0 + dz * t) < (w + e.r) ** 2;
  });
}

// 화면 좌표로 바꾸기 (데미지 숫자 등)
const _v = new THREE.Vector3();
export function toScreen(x, y, z, out) {
  _v.set(x, y, z).project(G.camera);
  out.x = (_v.x * 0.5 + 0.5) * innerWidth; out.y = (-_v.y * 0.5 + 0.5) * innerHeight; out.vis = _v.z < 1;
  return out;
}

export function fmt(n) { return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(Math.round(n)); }
