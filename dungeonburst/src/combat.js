// 던전 버스트 — 피해 계산, 투사체, 예약 실행, 경험치 보석, 상자
import * as THREE from 'three';
import { G, rand, d2, clamp, collide, ARENA, PILLARS, PILLAR_R, nearestEnemy } from './core.js';
import { emit, ring, glow, num, shake, hitstop, flashLight, TEX, pillar as pillarFx, screenFlash } from './fx.js';
import { sfx } from './audio.js';
import { cloneProp } from './assets.js';

/* ---------- 예약 실행 (게임 시간 기준) ---------- */
const timers = [];
export function later(sec, fn) { timers.push({ t: G.t + sec, fn }); }
export function every(sec, times, fn) { for (let i = 0; i < times; i++) later(sec * i, () => fn(i)); }
export function updateTimers() {
  for (let i = timers.length - 1; i >= 0; i--) if (G.t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); try { f(); } catch (e) { console.error(e); } }
}
export function clearTimers() { timers.length = 0; }

/* ---------- 적에게 피해 ---------- */
// o: crit(true/false/undefined=굴림), kb, from{x,z}, stun, freeze, slow, burn, poison, color, big, noNum, ult(충전 배율)
export function hurtEnemy(e, base, o = {}) {
  if (!e || e.dead || !e.ready) return 0;
  const p = G.player, st = p.st;
  let dmg = base * st.dmg;
  const crit = o.crit ?? (Math.random() < st.crit + (p.critBuff > 0 ? 1 : 0));
  if (crit) dmg *= st.critDmg;
  if (e.freeze > 0) dmg *= 1.3;
  if (e.armor) dmg *= 1 - e.armor;
  dmg *= rand(0.92, 1.08);
  e.hp -= dmg; G.dmgDealt += dmg;
  e.hitFlash(o.big ? 0.16 : 0.1);
  if (!o.noNum) num(e.pos.x, 1.6 * e.scale + 0.3, e.pos.z, dmg, crit ? 'c' : '');
  if (crit && !o.noNum) sfx.crit();
  // 상태이상
  if (o.kb && o.from) e.push(o.from.x, o.from.z, o.kb);
  if (o.stun) e.stun = Math.max(e.stun, o.stun * (e.ccRes ?? 1));
  if (o.freeze) e.freeze = Math.max(e.freeze, o.freeze * (e.ccRes ?? 1));
  if (o.slow) { e.slowT = Math.max(e.slowT, o.slow); e.slowK = Math.min(e.slowK < 1 && e.slowT > 0 ? e.slowK : 1, o.slowK ?? 0.5); }
  if (o.burn) { e.burn = Math.max(e.burn, o.burn); e.burnDps = Math.max(e.burnDps, o.burnDps ?? base * 0.3); }
  if (o.poison) e.poison = Math.max(e.poison, o.poison);
  e.onHurt && e.onHurt(dmg, o);
  // 연타·궁극기 충전·흡혈
  G.combo++; G.comboT = 2.6; if (G.combo > G.maxCombo) G.maxCombo = G.combo;
  if (G.combo % 50 === 0) G.onCombo && G.onCombo(G.combo);
  p.gainUlt(dmg * 0.03 * (o.ult ?? 1));
  if (st.lifesteal > 0) p.heal(dmg * st.lifesteal, true);
  if (e.hp <= 0) killEnemy(e, o);
  return dmg;
}

export function killEnemy(e, o = {}) {
  if (e.dead) return;
  e.dead = true; e.hp = 0;
  G.kills++;
  const p = G.player; p.gainUlt(1.5);
  if (p.st.soul > 0) p.heal(p.st.soul, true);
  const x = e.pos.x, z = e.pos.z, y = 1 * e.scale;
  // 뼈 조각과 영혼
  emit(x, y, z, { n: 14 + (e.elite ? 20 : 0), color: 0xe8e0d0, k: 1.4, speed: 7, up: 0.8, size: 0.22, life: 0.8, grav: 14, drag: 1.5 });
  emit(x, y, z, { n: 10, color: e.soulColor ?? 0x9b6bff, k: 3, speed: 2.5, spread: 'up', size: 0.35, life: 0.9, grav: -2, drag: 2 });
  ring(x, z, { r0: 0.2, r1: 2.2 * e.scale, color: e.soulColor ?? 0x9b6bff, k: 2, life: 0.35 });
  sfx.bone();
  // 보석
  if (!e.isBoss) dropGems(x, z, e.xp ?? 1);
  if (Math.random() < (e.elite ? 0.6 : 0.025)) dropHeart(x + rand(-0.5, 0.5), z + rand(-0.5, 0.5));
  if (e.elite) dropChest(x, z);
  e.die(o);
}

/* ---------- 투사체 ---------- */
// s: x,z,y, vx,vz, r, dmg, life, team('p'|'e'), pierce, color, k, size, homing, onHit(e|player), onEnd, trail
const shotPool = [];
function shotSprite(color, k, size) {
  let s = shotPool.pop();
  if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); }
  s.material.color.set(color).multiplyScalar(k); s.material.opacity = 1; s.scale.setScalar(size); G.scene.add(s); return s;
}
export function shoot(o) {
  const s = { y: 1.1, r: 0.3, life: 2, pierce: 0, k: 3, size: 0.8, hit: new Set(), t: 0, ...o };
  s.spr = shotSprite(s.color ?? 0xffffff, s.k, s.size);
  s.spr.position.set(s.x, s.y, s.z);
  G.shots.push(s); return s;
}
function endShot(s, i) { G.scene.remove(s.spr); shotPool.push(s.spr); G.shots.splice(i, 1); s.onEnd && s.onEnd(s); }
export function updateShots(dt) {
  const p = G.player;
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.t += dt; s.life -= dt;
    if (s.homing) {
      const tgt = s.team === 'p' ? (s.target && !s.target.dead ? s.target : (s.target = nearestEnemy(s.x, s.z, 8))) : p;
      if (tgt) {
        const sp = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vx, s.vz), b = Math.atan2(tgt.pos.x - s.x, tgt.pos.z - s.z);
        let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        const na = a + clamp(d, -s.homing * dt, s.homing * dt); s.vx = Math.sin(na) * sp; s.vz = Math.cos(na) * sp;
      }
    }
    if (s.accel) { s.vx *= 1 + s.accel * dt; s.vz *= 1 + s.accel * dt; }
    s.x += s.vx * dt; s.z += s.vz * dt;
    if (s.vy !== undefined) { s.vy -= (s.g || 0) * dt; s.y += s.vy * dt; }
    s.spr.position.set(s.x, s.y, s.z);
    if (s.spin) s.spr.material.rotation += s.spin * dt;
    if (s.trail !== false && Math.random() < (s.trailRate ?? 0.9)) emit(s.x, s.y, s.z, { n: 1, color: s.trailColor ?? s.color, k: s.k * 0.7, speed: 0.6, size: s.size * 0.45, life: 0.3, grav: 0, drag: 3 });
    let dead = s.life <= 0;
    // 벽·기둥
    if (!s.ghost && (Math.abs(s.x) > ARENA + 0.2 || Math.abs(s.z) > ARENA + 0.2)) dead = true;
    if (!s.ghost) for (const [px, pz] of PILLARS) if (d2(s.x, s.z, px, pz) < (PILLAR_R + 0.1) ** 2) dead = true;
    if (!dead) {
      if (s.team === 'p') {
        for (const e of G.enemies) {
          if (e.dead || !e.ready || s.hit.has(e)) continue;
          if (d2(s.x, s.z, e.pos.x, e.pos.z) < (s.r + e.r) ** 2) {
            s.hit.add(e); s.onHit ? s.onHit(e, s) : hurtEnemy(e, s.dmg, { kb: s.kb ?? 2, from: { x: s.x - s.vx, z: s.z - s.vz } });
            if (s.pierce-- <= 0) { dead = true; break; }
          }
        }
      } else if (s.team === 'e' && !p.dead && !s.hit.has(p) && d2(s.x, s.z, p.pos.x, p.pos.z) < (s.r + p.r) ** 2) {
        s.hit.add(p); // 구르기로 피하면 그대로 지나간다
        if (p.hurt(s.dmg, s)) { s.onHit && s.onHit(p, s); dead = true; }
      }
    }
    if (dead) endShot(s, i);
  }
}
export function clearShots() { for (let i = G.shots.length - 1; i >= 0; i--) { G.scene.remove(G.shots[i].spr); shotPool.push(G.shots[i].spr); } G.shots.length = 0; }

/* ---------- 범위 피해 도우미 ---------- */
export function blast(x, z, r, dmg, o = {}) {
  let n = 0;
  for (const e of G.enemies) if (!e.dead && e.ready && d2(x, z, e.pos.x, e.pos.z) < (r + e.r) ** 2) { hurtEnemy(e, dmg, { from: { x, z }, kb: 5, ...o }); n++; }
  return n;
}
// 적의 범위 공격 → 플레이어
export function enemyBlast(x, z, r, dmg, src) {
  const p = G.player; if (p.dead) return false;
  if (d2(x, z, p.pos.x, p.pos.z) < (r + p.r * 0.6) ** 2) return p.hurt(dmg, src || { x, z });
  return false;
}

/* ---------- 지속 장판 (불바닥, 독안개) ---------- */
const zones = [];
export function addZone(o) { zones.push({ t: 0, acc: 0, tick: 0.25, ...o }); }
export function updateZones(dt) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t += dt; z.acc += dt;
    if (z.acc >= z.tick) { z.acc -= z.tick; z.onTick(z); }
    if (z.t >= z.dur) zones.splice(i, 1);
  }
}
export function clearZones() { zones.length = 0; }

/* ---------- 경험치 보석 (인스턴싱) ---------- */
const GEM_MAX = 500;
let gemMesh = null; const gems = [];
const GEM_TIER = [{ v: 1, c: new THREE.Color(0.3, 2.2, 3), s: 0.22 }, { v: 5, c: new THREE.Color(2.2, 0.7, 3.2), s: 0.3 }, { v: 25, c: new THREE.Color(3.4, 2.4, 0.6), s: 0.42 }];
export function initGems(scene) {
  const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(0.7, 1, 0.7);
  gemMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: true }), GEM_MAX);
  gemMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); gemMesh.count = 0; gemMesh.frustumCulled = false;
  gemMesh.setColorAt(0, GEM_TIER[0].c); scene.add(gemMesh);
}
export function dropGems(x, z, xp) {
  let left = xp;
  while (left > 0) {
    const tier = left >= 25 ? 2 : left >= 5 ? 1 : 0; left -= GEM_TIER[tier].v;
    if (gems.length >= GEM_MAX) { gems[0].v += GEM_TIER[tier].v; continue; }
    const a = rand(0, Math.PI * 2), sp = rand(1.5, 4);
    gems.push({ x, z, y: 0.6, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: rand(3, 6), tier, v: GEM_TIER[tier].v, mag: false, ph: rand(0, 6), t: 0 });
  }
}
export function magnetAll() { for (const g of gems) g.mag = true; for (const h of hearts) h.mag = true; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
export function updateGems(dt) {
  const p = G.player, mr = p.st.magnet;
  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i]; g.t += dt;
    if (g.vy !== 0 || g.y > 0.45) { g.vy -= 18 * dt; g.y += g.vy * dt; g.x += g.vx * dt; g.z += g.vz * dt; g.vx *= Math.exp(-3 * dt); g.vz *= Math.exp(-3 * dt); if (g.y < 0.45) { g.y = 0.45; g.vy = 0; } }
    const dd = d2(g.x, g.z, p.pos.x, p.pos.z);
    if (!p.dead && (g.mag || dd < mr * mr) && g.t > 0.35) {
      g.mag = true; g.sp = (g.sp || 4) + 30 * dt; const L = Math.sqrt(dd) || 1;
      g.x += ((p.pos.x - g.x) / L) * g.sp * dt; g.z += ((p.pos.z - g.z) / L) * g.sp * dt;
      if (dd < 0.5) { p.gainXp(g.v); sfx.gem(); emit(g.x, 1, g.z, { n: 3, color: GEM_TIER[g.tier].c.getHex(), k: 1, speed: 2, size: 0.18, life: 0.25, grav: 0 }); gems.splice(i, 1); continue; }
    }
  }
  updateHearts(dt);
  if (!gemMesh) return;
  gemMesh.count = gems.length;
  for (let i = 0; i < gems.length; i++) {
    const g = gems[i], T = GEM_TIER[g.tier];
    _e.set(0, G.t * 3 + g.ph, 0); _q.setFromEuler(_e); _s.setScalar(T.s); _p.set(g.x, g.y + Math.sin(G.t * 4 + g.ph) * 0.08, g.z);
    _m.compose(_p, _q, _s); gemMesh.setMatrixAt(i, _m); gemMesh.setColorAt(i, T.c);
  }
  gemMesh.instanceMatrix.needsUpdate = true; if (gemMesh.instanceColor) gemMesh.instanceColor.needsUpdate = true;
}
export function clearGems() { gems.length = 0; for (const h of hearts) G.scene.remove(h.s); hearts.length = 0; for (const c of chests) G.scene.remove(c.obj), G.scene.remove(c.g); chests.length = 0; if (gemMesh) gemMesh.count = 0; }

/* ---------- 회복 구슬 ---------- */
const hearts = [];
function dropHeart(x, z) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(3, 0.5, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(0.9); s.position.set(x, 0.7, z); G.scene.add(s); hearts.push({ s, x, z, t: 0, mag: false });
}
function updateHearts(dt) {
  const p = G.player;
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i]; h.t += dt; h.s.position.y = 0.7 + Math.sin(h.t * 3) * 0.15; h.s.scale.setScalar(0.9 + Math.sin(h.t * 6) * 0.1);
    const dd = d2(h.x, h.z, p.pos.x, p.pos.z);
    if (h.mag || dd < (p.st.magnet * 0.7) ** 2) { const L = Math.sqrt(dd) || 1; h.x += ((p.pos.x - h.x) / L) * 9 * dt; h.z += ((p.pos.z - h.z) / L) * 9 * dt; h.s.position.x = h.x; h.s.position.z = h.z; }
    if (dd < 0.6) { p.heal(p.st.maxHp * 0.2); sfx.heal(); emit(p.pos.x, 1, p.pos.z, { n: 16, color: 0x6bff9c, k: 2, spread: 'up', speed: 3, size: 0.3, life: 0.7, grav: -1 }); G.scene.remove(h.s); hearts.splice(i, 1); }
    else if (h.t > 25) { G.scene.remove(h.s); hearts.splice(i, 1); }
  }
}

/* ---------- 보물 상자 (정예가 떨군다) ---------- */
const chests = [];
export let onChest = null; export function setOnChest(f) { onChest = f; }
export function dropChest(x, z) {
  x = clamp(x, -ARENA + 2, ARENA - 2); z = clamp(z, -ARENA + 2, ARENA - 2);
  const obj = cloneProp('chestGold'); obj.scale.setScalar(0.62); obj.position.set(x, 0, z); obj.rotation.y = rand(-0.5, 0.5); G.scene.add(obj);
  const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(2.4, 1.7, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.position.set(x, 0.6, z); g.scale.setScalar(2.6); G.scene.add(g);
  pillarFx(x, z, { r: 0.9, h: 9, color: 0xffd36b, life: 1 });
  chests.push({ obj, g, x, z, t: 0 });
}
export function updateChests(dt) {
  const p = G.player;
  for (let i = chests.length - 1; i >= 0; i--) {
    const c = chests[i]; c.t += dt; c.g.scale.setScalar(2.4 + Math.sin(c.t * 4) * 0.4);
    if (Math.random() < 0.3) emit(c.x, 0.5, c.z, { n: 1, color: 0xffd36b, k: 2, spread: 'up', speed: 1.5, size: 0.2, life: 0.8, grav: -1, r: 0.6 });
    if (!p.dead && d2(c.x, c.z, p.pos.x, p.pos.z) < 1.4) {
      G.scene.remove(c.obj); G.scene.remove(c.g); chests.splice(i, 1);
      sfx.chest(); screenFlash('#ffe39a', 0.35, 300);
      emit(c.x, 0.8, c.z, { n: 50, color: 0xffd36b, k: 3, speed: 9, up: 1, size: 0.3, life: 1, grav: 10 });
      pillarFx(c.x, c.z, { r: 1.4, h: 12, color: 0xffd36b, life: 0.8 });
      onChest && onChest();
    }
  }
}
export function chestCount() { return chests.length; }
