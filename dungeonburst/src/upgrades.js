// 던전 버스트 — 레벨업 카드: 기술 강화, 능력치, 자동 무기
import * as THREE from 'three';
import { G, rand, d2, pick, nearestEnemy } from './core.js';
import { hurtEnemy, blast } from './combat.js';
import { emit, ring, lightning, glow, flashLight, TEX } from './fx.js';
import { sfx } from './audio.js';
import { cloneProp } from './assets.js';

// 능력치 (최대 5단계)
export const PASSIVES = {
  might: { ic: '💪', name: '괴력', tag: '능력치', d: l => `주는 피해 +15% (총 +${l * 15}%)`, apply: st => (st.dmg += 0.15) },
  haste: { ic: '⚡', name: '신속', tag: '능력치', d: l => `기본 공격 속도 +14%`, apply: st => (st.atkSpd += 0.14) },
  swift: { ic: '👟', name: '질풍', tag: '능력치', d: l => `이동 속도 +8%, 구르기 쿨타임 −10%`, apply: st => { st.speed *= 1.08; st.dashCd *= 0.9; } },
  vigor: { ic: '❤️', name: '생명력', tag: '능력치', d: l => `최대 체력 +25, 즉시 회복`, apply: (st, p) => { st.maxHp += 25; p.hp = Math.min(st.maxHp, p.hp + 40); } },
  crit: { ic: '🎯', name: '급소', tag: '능력치', d: l => `치명타 확률 +7%, 치명 피해 +20%`, apply: st => { st.crit += 0.07; st.critDmg += 0.2; } },
  focus: { ic: '🌀', name: '집중', tag: '능력치', d: l => `모든 기술 쿨타임 −8%`, apply: st => (st.cdr = 1 - (1 - st.cdr) * 0.92) },
  leech: { ic: '🩸', name: '흡혈', tag: '능력치', d: l => `준 피해의 1.5%만큼 체력 회복`, apply: st => (st.lifesteal += 0.015) },
  magnet: { ic: '🧲', name: '자력', tag: '능력치', d: l => `보석 끌어당기는 거리 +45%`, apply: st => (st.magnet *= 1.45) },
  soul: { ic: '👻', name: '영혼 수확', tag: '능력치', d: l => `적을 쓰러뜨릴 때마다 체력 +1, 궁극기 충전 +20%`, apply: st => { st.soul += 1; st.ultK += 0.2; } },
  dash: { ic: '💨', name: '그림자 걸음', tag: '능력치', max: 2, d: l => `구르기 연속 사용 +1회`, apply: st => (st.dashMax += 1) },
};

// 자동 무기 (누구나): 레벨 0 = 없음
export const WEAPONS = {
  orbit: { ic: '🗡️', name: '수호의 검', tag: '자동 무기', d: l => l === 1 ? '빛나는 검 2자루가 주위를 돌며 벤다' : `검 +1자루, 피해 +25%`, },
  thunder: { ic: '🌩️', name: '천벌 낙뢰', tag: '자동 무기', d: l => l === 1 ? '주기적으로 근처 적에게 벼락이 떨어진다' : `벼락 +1줄기, 더 자주`, },
  flame: { ic: '🔥', name: '화염 고리', tag: '자동 무기', d: l => l === 1 ? '몸 주위로 불꽃 파동이 퍼져 나간다' : `범위 +12%, 피해 +30%`, },
};

/* ---------- 카드 뽑기 ---------- */
export function rollCards(p, n = 3) {
  const pool = [];
  for (const k of ['Q', 'E', 'R', 'F']) { const s = p.skills[k]; if (s.lv < 5) pool.push({ kind: 'skill', key: k, w: k === 'F' ? 1.2 : 2.2 }); }
  for (const k in PASSIVES) { const l = p.pas[k] || 0; if (l < (PASSIVES[k].max ?? 5)) pool.push({ kind: 'pas', key: k, w: 1.2 }); }
  for (const k in WEAPONS) { const l = p.wpn[k] || 0; if (l < 5) pool.push({ kind: 'wpn', key: k, w: l === 0 ? 1.6 : 1.3 }); }
  const out = [];
  while (out.length < n && pool.length) {
    let sum = 0; for (const c of pool) sum += c.w; let r = Math.random() * sum, i = 0;
    for (; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) break; }
    out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
  }
  return out.map(c => describe(p, c));
}
function describe(p, c) {
  if (c.kind === 'skill') {
    const s = p.skills[c.key], def = p.kit.skills[c.key], nl = s.lv + 1;
    return { ...c, ic: def.ic, name: def.name, tag: `${c.key === 'F' ? '궁극기' : '기술 ' + c.key} · Lv.${nl}`, d: def.up(nl), cc: def.color, lv: nl, isNew: false };
  }
  if (c.kind === 'pas') { const d = PASSIVES[c.key], nl = (p.pas[c.key] || 0) + 1; return { ...c, ic: d.ic, name: d.name, tag: `${d.tag} · Lv.${nl}`, d: d.d(nl), cc: '#6ff3ff', lv: nl, isNew: nl === 1 }; }
  const d = WEAPONS[c.key], nl = (p.wpn[c.key] || 0) + 1;
  return { ...c, ic: d.ic, name: d.name, tag: `${d.tag} · Lv.${nl}`, d: d.d(nl), cc: '#ffb347', lv: nl, isNew: nl === 1 };
}
export function applyCard(p, c) {
  if (c.kind === 'skill') { p.skills[c.key].lv++; }
  else if (c.kind === 'pas') { p.pas[c.key] = (p.pas[c.key] || 0) + 1; PASSIVES[c.key].apply(p.st, p); }
  else { p.wpn[c.key] = (p.wpn[c.key] || 0) + 1; if (c.key === 'orbit') buildOrbit(p); }
}

/* ---------- 자동 무기 동작 ---------- */
let orbs = [];
function buildOrbit(p) {
  for (const o of orbs) G.scene.remove(o.obj);
  orbs = [];
  const n = 1 + p.wpn.orbit;
  for (let i = 0; i < n; i++) {
    const obj = new THREE.Group();
    const sw = cloneProp('sword1handed'); sw.children[0] && sw.children[0].position.set(0, -0.45, 0); sw.rotation.set(Math.PI / 2, 0, 0); sw.scale.setScalar(0.9);
    sw.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new THREE.Color(0.4, 0.9, 1.6); } });
    obj.add(sw);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(0.6, 1.6, 3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(1.3); obj.add(g);
    G.scene.add(obj); orbs.push({ obj, hit: new Map() });
  }
}
export function clearWeapons() { for (const o of orbs) G.scene.remove(o.obj); orbs = []; }

export function updateWeapons(p, dt) {
  const W = p.wpn;
  // 수호의 검
  if (W.orbit) {
    const n = orbs.length, R = 2.3, dmg = 16 * (1 + 0.25 * (W.orbit - 1));
    for (let i = 0; i < n; i++) {
      const a = G.t * 3.4 + (i / n) * Math.PI * 2, x = p.pos.x + Math.sin(a) * R, z = p.pos.z + Math.cos(a) * R, o = orbs[i];
      o.obj.position.set(x, 1.0, z); o.obj.rotation.y = a + Math.PI / 2;
      if (Math.random() < 0.5) emit(x, 1, z, { n: 1, color: 0x8fe8ff, k: 2, speed: 0.3, size: 0.25, life: 0.25, grav: 0 });
      for (const e of G.enemies) {
        if (e.dead || !e.ready) continue;
        if (d2(x, z, e.pos.x, e.pos.z) < (0.7 + e.r) ** 2) {
          const last = o.hit.get(e) || 0; if (G.t - last < 0.45) continue; o.hit.set(e, G.t);
          hurtEnemy(e, dmg, { kb: 3, from: p.pos, ult: 0.5 }); emit(e.pos.x, 1, e.pos.z, { n: 5, color: 0x8fe8ff, k: 2.5, speed: 4, size: 0.2, life: 0.25 }); sfx.hit(false);
        }
      }
    }
  }
  // 천벌 낙뢰
  if (W.thunder) {
    p.thT = (p.thT ?? 1) - dt;
    if (p.thT <= 0) {
      p.thT = Math.max(0.7, 2.4 - W.thunder * 0.3);
      const skip = new Set();
      for (let i = 0; i < W.thunder; i++) {
        const e = pickNear(p, 10, skip); if (!e) break; skip.add(e);
        const x = e.pos.x, z = e.pos.z;
        lightning({ x: x + rand(-1, 1), y: 12, z: z - 2 }, { x, y: 0.2, z }, { color: 0xb8a8ff, w: 0.4, life: 0.25 });
        ring(x, z, { r0: 0.2, r1: 2.2, color: 0xb8a8ff, k: 3, life: 0.3 }); glow(x, 0.6, z, { color: 0xb8a8ff, size: 3.5, life: 0.25 });
        emit(x, 0.3, z, { n: 12, color: 0xd0c4ff, k: 3, speed: 6, size: 0.2, life: 0.35 });
        blast(x, z, 1.6, 38 * (1 + 0.25 * (W.thunder - 1)), { stun: 0.3, kb: 2, ult: 0.5 });
        flashLight(x, 2, z, 0xb8a8ff, 40, 8, 0.2);
      }
      sfx.zap();
    }
  }
  // 화염 고리
  if (W.flame) {
    p.flT = (p.flT ?? 1.5) - dt;
    if (p.flT <= 0) {
      p.flT = Math.max(1.4, 3.2 - W.flame * 0.25);
      const r = 3.3 * (1 + 0.12 * (W.flame - 1));
      ring(p.pos.x, p.pos.z, { r0: 0.5, r1: r, color: 0xff7a2a, k: 3.2, life: 0.4 });
      ring(p.pos.x, p.pos.z, { r0: 0.3, r1: r * 0.8, color: 0xffd36b, k: 2, life: 0.3 });
      emit(p.pos.x, 0.4, p.pos.z, { n: 30, color: 0xff7a2a, k: 3, spread: 'ring', speed: r * 3, up: 0.25, size: 0.4, life: 0.4, grav: -1, drag: 4 });
      blast(p.pos.x, p.pos.z, r, 24 * (1 + 0.3 * (W.flame - 1)), { burn: 2, burnDps: 6 * W.flame, kb: 3, ult: 0.5 });
      sfx.fire();
    }
  }
}
function pickNear(p, r, skip) {
  const c = G.enemies.filter(e => !e.dead && e.ready && !skip.has(e) && d2(p.pos.x, p.pos.z, e.pos.x, e.pos.z) < r * r);
  return c.length ? pick(c) : null;
}
