// 던전 버스트 — 해골 군단: 졸개 · 전사 · 석궁병 · 마법사, 정예, 그리고 보스 둘 (해골왕, 리치)
import * as THREE from 'three';
import { G, rand, clamp, d2, angTo, angDiff, collide, ARENA, pick } from './core.js';
import { Actor } from './actor.js';
import { attach, M } from './assets.js';
import { emit, ring, slash, warn, glow, pillar, sigil, shake, hitstop, slowmo, screenFlash, flashLight, num, TEX } from './fx.js';
import { hurtEnemy, shoot, later, enemyBlast, dropGems, dropChest, magnetAll } from './combat.js';
import { sfx } from './audio.js';

export const TYPES = {
  minion: { char: 'skeletonMinion', hp: 32, speed: 2.9, r: 0.42, dmg: 9, xp: 1, wr: 'skeletonBlade', kind: 'melee', range: 1.6, wind: 0.5, arc: 0.9, atk: 'Melee_1H_Attack_Chop', move: 'Running_A', ms: 1.0 },
  warrior: { char: 'skeletonWarrior', hp: 105, speed: 2.1, r: 0.55, dmg: 17, xp: 3, wr: 'skeletonAxe', wl: 'skeletonShieldLargeA', kind: 'melee', range: 2.2, wind: 0.8, arc: 1.0, atk: 'Melee_2H_Attack_Chop', move: 'Skeletons_Walking', ms: 1.25, armor: 0.2, kbRes: 0.45 },
  rogue: { char: 'skeletonRogue', hp: 38, speed: 3.1, r: 0.42, dmg: 11, xp: 2, wr: 'skeletonCrossbow', kind: 'ranged', range: 9, move: 'Running_A', ms: 1.05 },
  mage: { char: 'skeletonMage', hp: 48, speed: 2.3, r: 0.45, dmg: 12, xp: 3, wr: 'skeletonStaff', kind: 'caster', range: 10, move: 'Skeletons_Walking', ms: 1.3 },
};
const NAMES = { minion: '해골 졸개', warrior: '해골 전사', rogue: '해골 석궁병', mage: '해골 마법사' };
const pools = {};

export class Enemy extends Actor {
  constructor(type, scale = 1) {
    const T = TYPES[type] || TYPES.minion;
    super(T.char, scale);
    this.type = type; this.T = T;
    if (T.wr) attach(this.root, 'r', T.wr);
    if (T.wl) attach(this.root, 'l', T.wl);
  }
  reset(x, z, o = {}) {
    const T = this.T, el = !!o.elite;
    this.elite = el; this.scale = el ? 1.35 : 1; this.obj.scale.setScalar(this.scale);
    this.maxHp = this.hp = T.hp * (o.hpK ?? 1) * (el ? 6 : 1); this.dmg = T.dmg * (o.dmgK ?? 1) * (el ? 1.4 : 1);
    this.speed = T.speed * (el ? 1.08 : 1) * rand(0.92, 1.08); this.r = T.r * this.scale; this.xp = T.xp * (el ? 10 : 1);
    this.armor = T.armor ?? 0; this.kbRes = (T.kbRes ?? 1) * (el ? 0.4 : 1); this.ccRes = el ? 0.6 : 1;
    this.dead = false; this.ready = false; this.st = 'spawn'; this.t = 1.45; this.cd = rand(0.4, 1.4); this.casts = 0;
    this.stun = this.freeze = this.slowT = this.burn = this.poison = 0; this.burnAcc = 0; this.kb.set(0, 0); this.flashT = 0;
    this.glowColor = el ? new THREE.Color(1, 0.25, 0.1) : null; this.glowK = el ? 0.5 : 0;
    this.pos.set(x, 0, z); this.face = angTo(x, z, G.player.pos.x, G.player.pos.z); this.obj.rotation.y = this.face;
    this.obj.visible = true; this.shadow.visible = true;
    if (!this.obj.parent) { G.scene.add(this.obj); G.scene.add(this.shadow); }
    this.oneShotT = 0; this.curName = ''; this.mixer.stopAllAction(); this.cur = null;
    this.once('Skeletons_Awaken_Floor', 1.6, 0, 1.45);
    sigil(x, z, { r: 1.1 * this.scale, color: el ? 0xff5a2a : 0xb03aff, k: 2.2, life: 1.6, spin: 2 });
    emit(x, 0.2, z, { n: 10, color: 0x6a4a8a, k: 1, spread: 'up', speed: 2, size: 0.5, life: 0.9, grav: -0.5, r: 0.8 });
    if (this.warnObj) { this.warnObj.cancel(); this.warnObj = null; }
    return this;
  }
  get name() { return (this.elite ? '정예 ' : '') + NAMES[this.type]; }
  onHurt(dmg, o) {
    if (this.st === 'wind' && this.type === 'minion' && (o.big || o.stun)) this.cancelWind();
    if (!this.elite && this.st !== 'wind' && this.oneShotT <= 0 && Math.random() < 0.35) { this.once(Math.random() < 0.5 ? 'Hit_A' : 'Hit_B', 2.2, 0.04, 0.18); }
  }
  cancelWind() { if (this.warnObj) { this.warnObj.cancel(); this.warnObj = null; } this.st = 'chase'; this.cd = 0.8; this.oneShotT = 0; }
  die(o) {
    this.cancelWind(); this.st = 'dead'; this.ready = false; this.deadT = 0; this.oneShotT = 0;
    this.once(Math.random() < 0.5 ? 'Skeletons_Death' : 'Death_A', 1.5, 0.05, 99);
    this.glowK = 0; this.freeze = 0;
  }
  update(dt) {
    const p = G.player;
    this.updateBase(dt);
    if (this.st === 'dead') {
      this.deadT += dt;
      if (this.deadT > 1.1) this.pos.y -= dt * 0.9;
      if (this.deadT > 2.2) { this.obj.visible = false; this.shadow.visible = false; this.gone = true; }
      return;
    }
    if (this.st === 'spawn') { this.t -= dt; if (this.t <= 0) { this.ready = true; this.st = 'chase'; } return; }
    // 화상
    if (this.burn > 0) { this.burn -= dt; this.burnAcc += dt; if (this.burnAcc >= 0.5) { this.burnAcc = 0; hurtEnemy(this, this.burnDps * 0.5, { noNum: true, crit: false, ult: 0.2 }); emit(this.pos.x, 1, this.pos.z, { n: 3, color: 0xff7a2a, k: 3, spread: 'up', speed: 2, size: 0.3, life: 0.4, grav: -2 }); if (this.dead) return; } }
    if (this.freeze > 0 || this.stun > 0) { if (this.st === 'wind') this.cancelWind(); if (this.stun > 0 && Math.random() < 0.1) emit(this.pos.x, 2 * this.scale, this.pos.z, { n: 1, color: 0xffe08a, k: 2.5, speed: 1, size: 0.2, life: 0.4, grav: 0 }); return; }
    const sp = this.speed * (this.slowT > 0 ? this.slowK : 1);
    const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, dist = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    this.cd -= dt;
    const T = this.T;
    if (this.st === 'chase') {
      if (p.dead) { this.loop('Skeletons_Idle', 1); return; }
      if (T.kind === 'melee') {
        if (dist < T.range * this.scale + 0.3 && this.cd <= 0) this.startMelee(ang);
        else this.moveDir(ang, sp, dt);
      } else {
        const want = T.kind === 'ranged' ? 7.5 : 8.5;
        if (this.cd <= 0 && dist < T.range + 3) { this.startRanged(ang); }
        else if (dist > want + 1.5) this.moveDir(ang, sp, dt);
        else if (dist < want - 2.5) this.moveDir(ang + Math.PI, sp * 0.8, dt, ang);
        else this.moveDir(ang + (this.strafe ?? (this.strafe = Math.random() < 0.5 ? 1.4 : -1.4)), sp * 0.5, dt, ang);
      }
    } else if (this.st === 'wind') {
      this.t -= dt;
      if (this.track) this.faceTo(ang, 6, dt);
      if (this.t <= 0) this.strike();
    } else if (this.st === 'rec') {
      this.t -= dt; if (this.t <= 0) this.st = 'chase';
      if (this.oneShotT <= 0) this.loop('Skeletons_Idle', 1);
    }
  }
  moveDir(a, sp, dt, look) {
    this.pos.x += Math.sin(a) * sp * dt; this.pos.z += Math.cos(a) * sp * dt; collide(this.pos, this.r);
    this.faceTo(look ?? a, 8, dt);
    this.loop(this.T.move, (sp / this.T.speed) * this.T.ms, 0.2);
  }
  startMelee(ang) {
    const T = this.T; this.faceNow(ang); this.st = 'wind'; this.t = T.wind; this.track = true;
    const r = T.range * this.scale + 0.7;
    this.warnObj = warn('arc', this.pos.x, this.pos.z, { r, arc: T.arc, ang: this.face, life: T.wind, follow: this.pos, followAng: () => this.face, color: this.elite ? 0xff6a2a : 0xff2a4a });
    this.oneShotT = 0; this.once(T.atk, this.type === 'warrior' ? 1.05 : 1.15, 0.08, T.wind + 0.35);
  }
  strike() {
    const p = G.player, T = this.T; this.warnObj = null; this.track = false;
    if (T.kind === 'melee') {
      const r = T.range * this.scale + 0.7;
      slash(this.pos.x, 0.9 * this.scale, this.pos.z, this.face, { r: r + 0.2, arc: T.arc, color: this.elite ? 0xff8a3a : 0xff3a5a, k: 2.2, life: 0.22 });
      const dd = d2(this.pos.x, this.pos.z, p.pos.x, p.pos.z);
      if (dd < (r + p.r) ** 2 && Math.abs(angDiff(this.face, angTo(this.pos.x, this.pos.z, p.pos.x, p.pos.z))) < T.arc + 0.25) p.hurt(this.dmg, this.pos);
      if (this.type === 'warrior') { shake(0.12); emit(this.pos.x + Math.sin(this.face) * 1.6, 0.2, this.pos.z + Math.cos(this.face) * 1.6, { n: 10, color: 0x9c8466, k: 1, speed: 4, up: 0.8, size: 0.3, life: 0.5, grav: 10 }); }
      if (this.elite && this.type === 'warrior') { const x = this.pos.x + Math.sin(this.face) * 1.8, z = this.pos.z + Math.cos(this.face) * 1.8; ring(x, z, { r0: 0.3, r1: 3.6, color: 0xff6a2a, k: 2.5, life: 0.35 }); enemyBlast(x, z, 3.4, this.dmg * 0.7, { x, z }); }
      this.st = 'rec'; this.t = this.type === 'warrior' ? 0.7 : 0.45; this.cd = rand(0.9, 1.6);
    } else if (T.kind === 'ranged') {
      this.once('Ranged_1H_Shoot', 2, 0.04, 0.4);
      const fx = this.pos.x + Math.sin(this.face) * 0.8, fz = this.pos.z + Math.cos(this.face) * 0.8;
      const shots = this.elite ? [-0.25, 0, 0.25] : [0];
      for (const o of shots) shoot({ x: fx, z: fz, y: 1.2 * this.scale, vx: Math.sin(this.face + o) * 15, vz: Math.cos(this.face + o) * 15, r: 0.3, dmg: this.dmg, life: 1.4, team: 'e', color: 0xff3a3a, k: 3.2, size: 0.7, trailColor: 0xff5a3a });
      sfx.shoot(); this.st = 'rec'; this.t = 0.5; this.cd = rand(2.0, 3.0);
    } else {
      this.casts++;
      if (this.casts % 3 === 0 && G.enemies.filter(e => !e.dead).length < G.cap - 2) {
        this.once('Ranged_Magic_Summon', 3, 0.05, 1.1);
        for (let i = 0; i < 2; i++) { const a = rand(0, 6.28); later(0.3, () => spawnEnemy('minion', this.pos.x + Math.sin(a) * 2.2, this.pos.z + Math.cos(a) * 2.2, { hpK: G.hpK, dmgK: G.dmgK })); }
        this.st = 'rec'; this.t = 1.1; this.cd = rand(2.5, 3.5); return;
      }
      this.once('Ranged_Magic_Shoot', 1.8, 0.04, 0.5);
      const fx = this.pos.x + Math.sin(this.face) * 0.9, fz = this.pos.z + Math.cos(this.face) * 0.9;
      const list = this.elite ? Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2) : [-0.4, 0, 0.4].map(o => this.face + o);
      for (const a of list) shoot({ x: fx, z: fz, y: 1.3 * this.scale, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, r: 0.4, dmg: this.dmg, life: 3.4, team: 'e', color: 0xd04aff, k: 3, size: 1, homing: this.elite ? 0 : 0.7 });
      glow(fx, 1.3, fz, { color: 0xd04aff, size: 2.5, life: 0.25 }); sfx.bolt();
      this.st = 'rec'; this.t = 0.6; this.cd = rand(2.6, 3.6);
    }
  }
  startRanged(ang) {
    const T = this.T; this.faceNow(ang); this.st = 'wind'; this.track = true;
    if (T.kind === 'ranged') {
      this.t = this.elite ? 0.75 : 0.7;
      this.warnObj = warn('line', this.pos.x, this.pos.z, { w: 0.5, len: 13, ang: this.face, life: this.t, follow: this.pos, followAng: () => this.face, color: 0xff3a3a });
      this.oneShotT = 0; this.once('Ranged_2H_Aiming', 1.5, 0.08, this.t);
    } else {
      this.t = 0.55; this.oneShotT = 0; this.once('Ranged_Magic_Spellcasting', 1.2, 0.08, this.t);
      emit(this.pos.x, 1.6, this.pos.z, { n: 10, color: 0xd04aff, k: 2.5, speed: 2, size: 0.3, life: 0.5, grav: -1 });
    }
  }
}

export function spawnEnemy(type, x, z, o = {}) {
  x = clamp(x, -ARENA + 1.2, ARENA - 1.2); z = clamp(z, -ARENA + 1.2, ARENA - 1.2);
  const pool = pools[type] || (pools[type] = []);
  const e = pool.pop() || new Enemy(type);
  e.gone = false; e.reset(x, z, o);
  G.enemies.push(e); sfx.spawn();
  return e;
}
export function updateEnemies(dt) {
  const list = G.enemies;
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i]; e.update(dt);
    if (e.gone) { list.splice(i, 1); if (e.isBoss) e.remove(); else (pools[e.type] || (pools[e.type] = [])).push(e); }
  }
  // 서로 밀어내기
  const p = G.player;
  for (let i = 0; i < list.length; i++) {
    const a = list[i]; if (a.dead) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j]; if (b.dead) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, rr = a.r + b.r, dd = dx * dx + dz * dz;
      if (dd < rr * rr && dd > 1e-5) {
        const L = Math.sqrt(dd), o = (rr - L) / L * 0.5;
        const wa = a.isBoss ? 0 : b.isBoss ? 2 : 1, wb = b.isBoss ? 0 : a.isBoss ? 2 : 1;
        a.pos.x -= dx * o * wa; a.pos.z -= dz * o * wa; b.pos.x += dx * o * wb; b.pos.z += dz * o * wb;
      }
    }
    if (!p.dead && a.ready) {
      const dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z, rr = a.r + p.r, dd = dx * dx + dz * dz;
      if (dd < rr * rr && dd > 1e-5) { const L = Math.sqrt(dd), o = (rr - L) / L; if (a.isBoss) { p.pos.x -= dx * o; p.pos.z -= dz * o; collide(p.pos, p.r); } else { a.pos.x += dx * o; a.pos.z += dz * o; } }
    }
  }
}
export function clearEnemies() {
  for (const e of G.enemies) { if (e.warnObj) e.warnObj.cancel(); if (e.isBoss) e.remove(); else { e.obj.visible = false; e.shadow.visible = false; e.dead = true; (pools[e.type] || (pools[e.type] = [])).push(e); } }
  G.enemies.length = 0; G.boss = null;
}
// 미리 만들어 두기 (첫 웨이브에서 끊기지 않게)
export function prewarm(n = { minion: 14, rogue: 6, warrior: 6, mage: 4 }) {
  for (const k in n) { const pool = pools[k] || (pools[k] = []); while (pool.length < n[k]) { const e = new Enemy(k); e.obj.visible = false; e.shadow.visible = false; e.dead = true; e.pos.set(0, -20, 0); pool.push(e); } }
}

/* ======================= 보스 ======================= */
class Boss extends Enemy {
  constructor(type, char, scale) {
    TYPES[type] = TYPES[type] || { char, hp: 1, speed: 2.4, r: 1, dmg: 20, xp: 80, kind: 'boss', move: 'Skeletons_Walking', ms: 1.2 };
    super(type, scale);
    this.isBoss = true; this.waits = [];
  }
  setup(x, z, o) {
    this.elite = false; this.scale = this.bossScale; this.obj.scale.setScalar(this.scale);
    this.maxHp = this.hp = this.baseHp * (o.hpK ?? 1); this.dmgK = o.dmgK ?? 1; this.r = this.bossR; this.xp = this.T.xp;
    this.armor = 0; this.kbRes = 0.05; this.ccRes = 0.15; this.dead = false; this.ready = false; this.st = 'spawn'; this.t = 2.4;
    this.pos.set(x, 0, z); this.faceNow(angTo(x, z, G.player.pos.x, G.player.pos.z)); this.p2 = false; this.waits = [];
    this.once('Skeletons_Awaken_Floor', 1.0, 0, 2.3);
    sigil(x, z, { r: 4.5, color: this.color, k: 2.5, life: 2.6, spin: 2.5 }); pillar(x, z, { r: 2.5, h: 18, color: this.color, k: 2, life: 2.4 });
    emit(x, 0.3, z, { n: 80, color: this.color, k: 2.5, spread: 'up', speed: 6, size: 0.5, life: 1.5, grav: -1, r: 3 });
    shake(0.6); sfx.roar(); G.boss = this;
  }
  w(sec) { return new Promise(res => this.waits.push({ t: sec, res })); }
  update(dt) {
    if (this.st === 'dead') return Enemy.prototype.update.call(this, dt);
    this.updateBase(dt);
    if (this.st === 'spawn') { this.t -= dt; if (this.t <= 0) { this.ready = true; this.st = 'fight'; this.brain().catch(e => console.error(e)); } return; }
    if (this.burn > 0) { this.burn -= dt; this.burnAcc += dt; if (this.burnAcc >= 0.5) { this.burnAcc = 0; hurtEnemy(this, this.burnDps * 0.5, { noNum: true, crit: false, ult: 0.2 }); } }
    const k = this.freeze > 0 ? 0.25 : this.stun > 0 ? 0.5 : 1; // 보스는 잠깐 느려질 뿐
    for (let i = this.waits.length - 1; i >= 0; i--) { const w = this.waits[i]; w.t -= dt * k; if (w.t <= 0) { this.waits.splice(i, 1); w.res(dt * k); } }
    this.tick && this.tick(dt * k);
    if (!this.p2 && this.hp < this.maxHp * 0.5) this.wantP2 = true;
  }
  onHurt() {}
  pl() { return G.player; }
  angP() { const p = G.player; return angTo(this.pos.x, this.pos.z, p.pos.x, p.pos.z); }
  distP() { const p = G.player; return Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); }
  async chase(range, maxT, speed) {
    let t = 0;
    while (t < maxT && this.distP() > range && !this.dead) {
      const dt = await this.w(0); t += dt;
      const a = this.angP(); this.faceTo(a, 6, dt);
      this.pos.x += Math.sin(a) * speed * dt; this.pos.z += Math.cos(a) * speed * dt; collide(this.pos, this.r);
      this.loop(this.T.move, speed / 2 * this.T.ms, 0.2);
    }
  }
  die(o) {
    this.st = 'dead'; this.ready = false; this.deadT = -1.6; this.oneShotT = 0; this.waits = [];
    this.once('Skeletons_Death', 0.8, 0.05, 99); G.boss = null;
    slowmo(0.2, 2.2); screenFlash('#ffffff', 0.8, 900); shake(1.2); sfx.roar(); sfx.boom(2);
    const x = this.pos.x, z = this.pos.z;
    for (let i = 0; i < 8; i++) later(i * 0.12, () => {
      const ex = x + rand(-2, 2), ez = z + rand(-2, 2);
      ring(ex, ez, { r0: 0.3, r1: rand(3, 6), color: this.color, k: 3, life: 0.5 }); glow(ex, 1.5, ez, { color: this.color, size: 7, life: 0.4 });
      emit(ex, 1.5, ez, { n: 40, color: i % 2 ? 0xffffff : this.color, k: 3, speed: 12, size: 0.4, life: 0.9, grav: 4 }); sfx.boom(0.8);
    });
    later(1.0, () => { pillar(x, z, { r: 3, h: 24, color: 0xffffff, k: 3, life: 1.2 }); dropGems(x, z, this.xp); dropChest(x + 2, z); if (this.drops2) dropChest(x - 2, z); magnetAll(); });
    later(2.4, () => G.onBossDown && G.onBossDown(this));
  }
}

/* ---------- 해골왕 ---------- */
export class KingBoss extends Boss {
  constructor() {
    super('king', 'skeletonWarrior', 2.3);
    attach(this.root, 'r', 'skeletonAxe'); attach(this.root, 'l', 'skeletonShieldLargeA');
    this.bossScale = 2.3; this.bossR = 1.15; this.baseHp = 2800; this.color = 0xff3a5a; this.title = '해골왕 그림본'; this.drops2 = true;
    this.T.xp = 90; this.T.move = 'Skeletons_Walking';
    const head = this.root.getObjectByName('head');
    if (head) for (const s of [-1, 1]) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(4, 0.6, 0.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(0.22); g.position.set(s * 0.09, 0.22, 0.2); head.add(g); }
  }
  tick(dt) { if (this.p2 && Math.random() < 0.4) emit(this.pos.x, rand(0.5, 3.5), this.pos.z, { n: 1, color: 0xff3a3a, k: 2.5, speed: 1, size: 0.5, life: 0.6, grav: -2, r: 1 }); }
  async brain() {
    await this.w(0.4);
    let n = 0;
    while (!this.dead) {
      if (G.player.dead) { this.loop('Skeletons_Taunt_Longer'); await this.w(1); continue; }
      if (this.wantP2 && !this.p2) { await this.phase2(); continue; }
      n++;
      const d = this.distP();
      const r = Math.random();
      if (n % 5 === 0) await this.summon();
      else if (this.p2 && r < 0.25) await this.spikes();
      else if (d > 9 || r < 0.25) await this.leap(this.p2 ? 3 : 1);
      else if (r < 0.55) await this.spin();
      else { await this.chase(3.6, 1.8, this.p2 ? 3.6 : 3.0); await this.combo(); }
      this.loop('Skeletons_Idle'); await this.w(this.p2 ? 0.45 : 0.8);
    }
  }
  async combo() {
    const anims = ['Melee_2H_Attack_Chop', 'Melee_2H_Attack_Slice', 'Melee_2H_Attack_Chop'];
    for (let i = 0; i < 3 && !this.dead; i++) {
      this.faceNow(this.angP()); const T = this.p2 ? 0.48 : 0.6, R = 4.4;
      const w = warn('arc', this.pos.x, this.pos.z, { r: R, arc: 1.15, ang: this.face, life: T, follow: this.pos, followAng: () => this.face });
      this.oneShotT = 0; this.once(anims[i], 1.25, 0.06, T + 0.3); sfx.warn();
      let t = 0; while (t < T * 0.5) { const dt = await this.w(0); t += dt; this.faceTo(this.angP(), 5, dt); }
      await this.w(T * 0.5); if (this.dead) return;
      slash(this.pos.x, 2.2, this.pos.z, this.face, { r: R + 0.4, arc: 1.15, color: 0xff4a5a, k: 3, life: 0.3, rev: i === 1 });
      const p = G.player;
      if (d2(this.pos.x, this.pos.z, p.pos.x, p.pos.z) < (R + p.r) ** 2 && Math.abs(angDiff(this.face, this.angP())) < 1.35) p.hurt(24 * this.dmgK, this.pos);
      shake(0.35); sfx.swing(0.6); sfx.hit(true);
      const fx = this.pos.x + Math.sin(this.face) * 3, fz = this.pos.z + Math.cos(this.face) * 3;
      emit(fx, 0.2, fz, { n: 16, color: 0x9c8466, k: 1.1, speed: 6, up: 0.8, size: 0.35, life: 0.6, grav: 12 });
      this.pos.x += Math.sin(this.face) * 0.8; this.pos.z += Math.cos(this.face) * 0.8; collide(this.pos, this.r);
      await this.w(0.22);
    }
  }
  async leap(times) {
    for (let i = 0; i < times && !this.dead; i++) {
      const p = G.player, tx = clamp(p.pos.x, -ARENA + 2, ARENA - 2), tz = clamp(p.pos.z, -ARENA + 2, ARENA - 2), x0 = this.pos.x, z0 = this.pos.z;
      const T = i === 0 ? 1.0 : 0.8, R = 4.3;
      warn('circle', tx, tz, { r: R, life: T }); sfx.warn();
      this.faceNow(angTo(x0, z0, tx, tz)); this.oneShotT = 0; this.once('Melee_1H_Attack_Jump_Chop', 1.33 / (T + 0.2), 0.05, T + 0.2);
      let t = 0;
      while (t < T) { t += await this.w(0); const k = Math.min(1, t / T), e = k * k * (3 - 2 * k); this.pos.x = x0 + (tx - x0) * e; this.pos.z = z0 + (tz - z0) * e; this.pos.y = Math.sin(k * Math.PI) * 5; }
      if (this.dead) return;
      this.pos.y = 0;
      enemyBlast(tx, tz, R, 32 * this.dmgK, { x: tx, z: tz });
      ring(tx, tz, { r0: 0.5, r1: R + 1.5, color: 0xff4a5a, k: 3, life: 0.45 }); glow(tx, 0.6, tz, { color: 0xff6a4a, size: 10, life: 0.35 });
      emit(tx, 0.2, tz, { n: 60, color: 0x9c8466, k: 1.2, spread: 'ring', speed: 10, up: 0.9, size: 0.4, life: 0.8, grav: 14 });
      emit(tx, 0.3, tz, { n: 30, color: 0xff5a4a, k: 3, spread: 'ring', speed: 12, up: 0.3, size: 0.3, life: 0.5 });
      shake(0.8); hitstop(0.06); sfx.boom(1.3); flashLight(tx, 2, tz, 0xff4a3a, 80, 14, 0.4);
      await this.w(0.35);
    }
    await this.w(0.4);
  }
  async spin() {
    const dur = this.p2 ? 3.4 : 2.8, R = 3.3, sp = this.p2 ? 4.4 : 3.6;
    const w = warn('circle', this.pos.x, this.pos.z, { r: R, life: 0.7, follow: this.pos }); sfx.warn();
    this.oneShotT = 0; this.loop('Skeletons_Taunt', 1.6); await this.w(0.7); if (this.dead) return;
    this.oneShotT = 0; this.loop('Melee_2H_Attack_Spinning', 1.5, 0.05); this.oneShotT = dur;
    let t = 0, acc = 0;
    while (t < dur && !this.dead) {
      const dt = await this.w(0); t += dt; acc += dt;
      const a = this.angP(); this.pos.x += Math.sin(a) * sp * dt; this.pos.z += Math.cos(a) * sp * dt; collide(this.pos, this.r);
      this.obj.rotation.y += dt * 16; this.face = this.obj.rotation.y;
      if (acc > 0.22) {
        acc = 0; slash(this.pos.x, 1.6, this.pos.z, rand(0, 6.28), { r: R + 0.3, arc: 1.6, color: 0xff3a4a, k: 2.5, life: 0.22 });
        enemyBlast(this.pos.x, this.pos.z, R, 13 * this.dmgK, this.pos); sfx.swing(0.7);
        emit(this.pos.x, 0.2, this.pos.z, { n: 6, color: 0x9c8466, k: 1, spread: 'ring', speed: 5, up: 0.4, size: 0.3, life: 0.4, grav: 8 });
      }
    }
    // 어지러움: 때릴 기회
    this.oneShotT = 0; this.once('Hit_B', 0.6, 0.1, 1.3); num(this.pos.x, 5, this.pos.z, '비틀!', 'x');
    for (let i = 0; i < 6; i++) later(i * 0.2, () => emit(this.pos.x, 5.2, this.pos.z, { n: 2, color: 0xffe08a, k: 3, spread: 'ring', speed: 1.5, up: 0, size: 0.3, life: 0.4, grav: 0 }));
    this.armor = -0.3; await this.w(1.4); this.armor = 0;
  }
  async summon() {
    this.oneShotT = 0; this.once('Skeletons_Taunt_Longer', 1.6, 0.08, 1.4); sfx.roar(); shake(0.3);
    ring(this.pos.x, this.pos.z, { r0: 1, r1: 7, color: 0xb03aff, k: 2.5, life: 0.6 });
    const list = this.p2 ? ['minion', 'minion', 'warrior', 'warrior', 'rogue'] : ['minion', 'minion', 'minion', 'rogue'];
    list.forEach((t, i) => { const a = (i / list.length) * Math.PI * 2 + rand(0, 1); spawnEnemy(t, this.pos.x + Math.sin(a) * 5, this.pos.z + Math.cos(a) * 5, { hpK: G.hpK, dmgK: G.dmgK }); });
    await this.w(1.4);
  }
  async spikes() {
    const x = this.pos.x, z = this.pos.z;
    this.oneShotT = 0; this.once('Melee_2H_Attack_Chop', 1, 0.06, 1.3);
    for (let s = 0; s < 2; s++) {
      const off = s * Math.PI / 8 + rand(0, 0.3), L = 17;
      for (let i = 0; i < 8; i++) warn('line', x, z, { w: 1.3, len: L, ang: off + (i / 8) * Math.PI * 2, life: 0.85 });
      sfx.warn(); await this.w(0.85); if (this.dead) return;
      const p = G.player;
      for (let i = 0; i < 8; i++) {
        const a = off + (i / 8) * Math.PI * 2;
        for (let k = 1; k < 9; k++) later(k * 0.03, () => { const px = x + Math.sin(a) * k * 2, pz = z + Math.cos(a) * k * 2; emit(px, 0.2, pz, { n: 5, color: 0xf0e6d0, k: 1.6, spread: 'up', speed: 6, size: 0.35, life: 0.45, grav: 14 }); glow(px, 0.6, pz, { color: 0xff5a4a, size: 1.6, life: 0.2 }); });
        // 선 위에 있으면 맞는다
        const rx = p.pos.x - x, rz = p.pos.z - z, t = rx * Math.sin(a) + rz * Math.cos(a), perp = Math.abs(rx * Math.cos(a) - rz * Math.sin(a));
        if (t > 0 && t < L && perp < 0.65 + p.r) p.hurt(22 * this.dmgK, { x, z });
      }
      shake(0.45); sfx.boom(0.9); sfx.bone(); await this.w(0.3);
    }
  }
  async phase2() {
    this.p2 = true; this.wantP2 = false;
    this.oneShotT = 0; this.once('Skeletons_Taunt_Longer', 1.2, 0.08, 2.2); sfx.roar(); shake(0.9); screenFlash('#ff2e63', 0.45, 600);
    G.onPhase && G.onPhase(this, '분노한 해골왕');
    this.glowColor = new THREE.Color(1, 0.1, 0.1); this.glowK = 0.35;
    for (let i = 0; i < 3; i++) later(i * 0.3, () => { ring(this.pos.x, this.pos.z, { r0: 1, r1: 9, color: 0xff2a3a, k: 3, life: 0.5 }); enemyBlast(this.pos.x, this.pos.z, 5, 8, this.pos); });
    const p = G.player; const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, L = Math.hypot(dx, dz) || 1; if (L < 7) { p.vel.set(0, 0); p.pos.x += (dx / L) * 2.5; p.pos.z += (dz / L) * 2.5; collide(p.pos, p.r); }
    await this.w(2.2); await this.summon();
  }
}

/* ---------- 리치 ---------- */
export class LichBoss extends Boss {
  constructor() {
    super('lich', 'skeletonMage', 2.1);
    attach(this.root, 'r', 'skeletonStaff');
    this.bossScale = 2.1; this.bossR = 1.0; this.baseHp = 4600; this.color = 0xb04aff; this.title = '리치 모르가스';
    this.T.xp = 150; this.T.move = 'Skeletons_Walking';
    const head = this.root.getObjectByName('head');
    if (head) for (const s of [-1, 1]) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(1.6, 0.6, 4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.setScalar(0.24); g.position.set(s * 0.09, 0.2, 0.2); head.add(g); }
    this.glowColor = new THREE.Color(0.4, 0.1, 0.8); this.glowK = 0.5;
  }
  tick(dt) {
    if (this.ready) this.pos.y = 0.5 + Math.sin(G.t * 2) * 0.18;
    if (Math.random() < 0.5) emit(this.pos.x + rand(-0.8, 0.8), rand(0.2, 1.2), this.pos.z + rand(-0.8, 0.8), { n: 1, color: this.p2 ? 0x6affc0 : 0xb04aff, k: 2.5, speed: 0.5, size: 0.6, size1: 1.2, life: 0.8, grav: -1 });
  }
  async brain() {
    await this.w(0.5);
    let n = 0;
    while (!this.dead) {
      if (G.player.dead) { this.loop('Skeletons_Idle'); await this.w(1); continue; }
      if (this.wantP2 && !this.p2) { await this.phase2(); continue; }
      n++;
      const d = this.distP(), r = Math.random();
      if (d < 4) await this.nova();
      else if (n % 6 === 0) await this.summon();
      else if (n % 4 === 0) await this.blink();
      else if (r < 0.35) await this.spiral();
      else if (r < 0.65) await this.meteors();
      else if (this.p2) await this.beams();
      else await this.volley();
      this.loop('Skeletons_Idle'); await this.w(this.p2 ? 0.5 : 0.85);
    }
  }
  orb(a, sp, o = {}) {
    const x = this.pos.x + Math.sin(a) * 1.2, z = this.pos.z + Math.cos(a) * 1.2;
    shoot({ x, z, y: 1.4, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, r: 0.42, dmg: (o.dmg ?? 14) * this.dmgK, life: o.life ?? 4.5, team: 'e', color: o.color ?? (this.p2 ? 0x6affc0 : 0xd04aff), k: 3, size: 1.05, homing: o.homing ?? 0, trailRate: 0.5 });
  }
  async spiral() {
    this.oneShotT = 0; this.loop('Ranged_Magic_Spellcasting', 1.2); this.oneShotT = 3.4;
    const arms = this.p2 ? 4 : 3, base = rand(0, 6.28); let t = 0, acc = 0;
    while (t < 3.2 && !this.dead) { const dt = await this.w(0); t += dt; acc += dt; if (acc >= 0.11) { acc = 0; for (let k = 0; k < arms; k++) this.orb(base + t * 2.1 + (k / arms) * Math.PI * 2, 6); sfx.bolt(); } }
    this.oneShotT = 0;
  }
  async volley() {
    for (let i = 0; i < 3 && !this.dead; i++) {
      this.faceNow(this.angP()); this.oneShotT = 0; this.once('Ranged_Magic_Shoot', 1.6, 0.05, 0.45);
      await this.w(0.25); const a = this.angP();
      for (let k = -3; k <= 3; k++) this.orb(a + k * 0.16, 8.5, { life: 3 });
      sfx.bolt(); await this.w(0.4);
    }
  }
  async meteors() {
    this.oneShotT = 0; this.once('Ranged_Magic_Raise', 1.3, 0.08, 1.6); sfx.warn();
    const n = this.p2 ? 10 : 6;
    for (let i = 0; i < n && !this.dead; i++) {
      const p = G.player, x = clamp(p.pos.x + rand(-2.5, 2.5) * (i ? 1 : 0.2), -ARENA + 1, ARENA - 1), z = clamp(p.pos.z + rand(-2.5, 2.5) * (i ? 1 : 0.2), -ARENA + 1, ARENA - 1);
      warn('circle', x, z, { r: 2.3, life: 1.05, color: 0xd04aff });
      later(1.05, () => {
        pillar(x, z, { r: 1.2, h: 14, color: this.p2 ? 0x6affc0 : 0xc04aff, k: 3, life: 0.4 }); ring(x, z, { r0: 0.3, r1: 3, color: 0xd04aff, k: 3, life: 0.35 });
        emit(x, 0.4, z, { n: 22, color: 0xd04aff, k: 3, speed: 8, up: 0.8, size: 0.32, life: 0.5, grav: 6 }); glow(x, 0.8, z, { color: 0xb04aff, size: 5, life: 0.3 });
        enemyBlast(x, z, 2.3, 26 * this.dmgK, { x, z }); shake(0.2); sfx.boom(0.6);
      });
      await this.w(0.22);
    }
    await this.w(0.8);
  }
  async blink() {
    const x0 = this.pos.x, z0 = this.pos.z;
    emit(x0, 1.5, z0, { n: 50, color: 0xb04aff, k: 3, speed: 5, size: 0.5, life: 0.7, grav: -1 }); ring(x0, z0, { r0: 0.3, r1: 4, color: 0xb04aff, k: 3, life: 0.4 }); sfx.dash();
    this.obj.visible = false; this.shadow.visible = false; this.ready = false;
    await this.w(0.6); if (this.dead) return;
    const p = G.player; let x, z, tries = 0;
    do { const a = rand(0, 6.28), d = rand(9, 13); x = clamp(p.pos.x + Math.sin(a) * d, -ARENA + 2.5, ARENA - 2.5); z = clamp(p.pos.z + Math.cos(a) * d, -ARENA + 2.5, ARENA - 2.5); } while (d2(x, z, p.pos.x, p.pos.z) < 49 && ++tries < 12);
    this.pos.x = x; this.pos.z = z; this.obj.visible = true; this.shadow.visible = true; this.ready = true; this.faceNow(this.angP());
    emit(x, 1.5, z, { n: 50, color: 0xb04aff, k: 3, speed: 5, size: 0.5, life: 0.7, grav: -1 }); sigil(x, z, { r: 2.5, color: 0xb04aff, k: 2.5, life: 0.8 });
    await this.w(0.3);
  }
  async summon() {
    this.oneShotT = 0; this.once('Ranged_Magic_Summon', 2.4, 0.08, 1.6); sfx.roar();
    const list = this.p2 ? ['mage', 'rogue', 'warrior', 'minion', 'minion'] : ['rogue', 'minion', 'minion', 'mage'];
    list.forEach((t, i) => later(0.2 + i * 0.15, () => { const a = rand(0, 6.28), d = rand(4, 7); spawnEnemy(t, this.pos.x + Math.sin(a) * d, this.pos.z + Math.cos(a) * d, { hpK: G.hpK, dmgK: G.dmgK }); }));
    await this.w(1.6);
  }
  async nova() {
    const R = 5.2;
    warn('circle', this.pos.x, this.pos.z, { r: R, life: 0.8, color: 0xd04aff, follow: this.pos }); sfx.warn();
    this.oneShotT = 0; this.once('Ranged_Magic_Raise', 2.6, 0.05, 0.8); await this.w(0.8); if (this.dead) return;
    ring(this.pos.x, this.pos.z, { r0: 0.5, r1: R + 1, color: 0xd04aff, k: 3.5, life: 0.45 }); glow(this.pos.x, 1.5, this.pos.z, { color: 0xd04aff, size: 11, life: 0.35 });
    emit(this.pos.x, 0.5, this.pos.z, { n: 60, color: 0xd04aff, k: 3, spread: 'ring', speed: 14, up: 0.2, size: 0.35, life: 0.5 });
    if (enemyBlast(this.pos.x, this.pos.z, R, 24 * this.dmgK, this.pos)) { const p = G.player, dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, L = Math.hypot(dx, dz) || 1; p.pos.x += (dx / L) * 3; p.pos.z += (dz / L) * 3; collide(p.pos, p.r); }
    shake(0.5); sfx.boom(1); await this.w(0.3); await this.blink();
  }
  async beams() {
    for (let i = 0; i < 3 && !this.dead; i++) {
      this.faceNow(this.angP()); const a = this.face, x = this.pos.x, z = this.pos.z, L = 26;
      warn('line', x, z, { w: 1.6, len: L, ang: a, life: 0.75, color: 0x6affc0 }); sfx.warn();
      this.oneShotT = 0; this.once('Ranged_Magic_Shoot', 1, 0.05, 0.9); await this.w(0.75); if (this.dead) return;
      for (let k = 1; k <= 13; k++) { const px = x + Math.sin(a) * k * 2, pz = z + Math.cos(a) * k * 2; glow(px, 1.2, pz, { color: 0x6affc0, size: 3.2, life: 0.35 }); emit(px, 1.2, pz, { n: 3, color: 0x6affc0, k: 3, speed: 3, size: 0.3, life: 0.4, grav: 0 }); }
      const p = G.player, rx = p.pos.x - x, rz = p.pos.z - z, t = rx * Math.sin(a) + rz * Math.cos(a), perp = Math.abs(rx * Math.cos(a) - rz * Math.sin(a));
      if (t > 0 && t < L && perp < 0.8 + p.r) p.hurt(30 * this.dmgK, { x, z });
      shake(0.35); sfx.zap(); flashLight(x + Math.sin(a) * 6, 2, z + Math.cos(a) * 6, 0x6affc0, 60, 14, 0.3);
      await this.w(0.3);
    }
  }
  async phase2() {
    this.p2 = true; this.wantP2 = false;
    this.oneShotT = 0; this.once('Ranged_Magic_Summon', 1.8, 0.08, 2.2); sfx.roar(); shake(0.8); screenFlash('#6affc0', 0.4, 600);
    G.onPhase && G.onPhase(this, '각성한 리치');
    this.glowColor = new THREE.Color(0.1, 0.8, 0.5); this.glowK = 0.5;
    pillar(this.pos.x, this.pos.z, { r: 3, h: 22, color: 0x6affc0, k: 2.5, life: 1.6 });
    for (let k = 0; k < 16; k++) this.orb((k / 16) * Math.PI * 2, 5.5, { color: 0x6affc0 });
    await this.w(2.2); await this.summon();
  }
}

export function spawnBoss(kind, o) {
  const b = kind === 'lich' ? new LichBoss() : new KingBoss();
  b.setup(0, -2, o); b.gone = false; G.enemies.push(b);
  return b;
}
