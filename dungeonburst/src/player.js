// 던전 버스트 — 주인공: 이동·구르기·기본 공격·기술·성장
import * as THREE from 'three';
import { G, clamp, damp, nearestEnemy, collide, angTo, $ } from './core.js';
import { Actor } from './actor.js';
import { emit, ring, num, shake, hitstop, slowmo, screenFlash, glow } from './fx.js';
import { sfx } from './audio.js';

export const xpNeed = l => Math.round(4 + l * 3 + Math.pow(l, 1.5));

export class Player extends Actor {
  constructor(kit) {
    super(kit.char, 1);
    this.kit = kit; this.r = 0.45; this.isPlayer = true;
    this.st = { maxHp: kit.hp, speed: kit.speed, dmg: 1, atkSpd: 1, crit: kit.crit, critDmg: 1.8, cdr: 0, lifesteal: 0, magnet: 2.6, soul: 0, ultK: 1, dashCd: 0.95, dashMax: 1, armor: 0 };
    this.hp = kit.hp;
    this.skills = { Q: { lv: 1, cd: 0, max: 1 }, E: { lv: 1, cd: 0, max: 1 }, R: { lv: 1, cd: 0, max: 1 }, F: { lv: 1, cd: 0, max: 1 } };
    this.ult = 0; this.pas = {}; this.wpn = {};
    this.lvl = 1; this.xp = 0; this.next = xpNeed(1); this.pendingLv = 0;
    this.dashN = 1; this.dashT = 0; this.dashing = 0; this.dashDir = new THREE.Vector2(0, 1);
    this.inv = 0; this.lock = 0; this.actT = 0; this.moveK = 1; this.channel = 0;
    this.atkCd = 0; this.combo = 0; this.comboT = 0; this.critBuff = 0;
    this.vel = new THREE.Vector2(); this.aim = 0; this.aimTarget = null;
    this.hurtEl = $('hurt');
    kit.equip(this);
    this.loop('Idle_A');
  }
  get ready() { return !this.dead; }

  gainXp(v) {
    this.xp += v;
    while (this.xp >= this.next) { this.xp -= this.next; this.lvl++; this.next = xpNeed(this.lvl); this.pendingLv++; }
  }
  gainUlt(v) { if (this.ult < 100) { this.ult = Math.min(100, this.ult + v * this.st.ultK); if (this.ult >= 100) sfx.pick(); } }
  heal(v, quiet) {
    if (this.dead) return; const before = this.hp; this.hp = Math.min(this.st.maxHp, this.hp + v);
    if (!quiet && this.hp - before >= 1) num(this.pos.x, 2.2, this.pos.z, '+' + Math.round(this.hp - before), 'h');
  }
  hurt(dmg, src) {
    if (this.dead || G.god) return false;
    if (this.inv > 0 || this.dashing > 0) { if (this.dashing > 0 && !this.dodgeShown) { this.dodgeShown = true; num(this.pos.x, 2.2, this.pos.z, '회피!', 'x'); } return false; }
    dmg *= 1 - this.st.armor;
    this.hp -= dmg; this.inv = 0.55; this.hitFlash(0.15);
    num(this.pos.x, 2.1, this.pos.z, dmg, 'p'); sfx.hurt(); shake(0.35); hitstop(0.05);
    this.hurtEl.style.opacity = 1; clearTimeout(this._ht); this._ht = setTimeout(() => (this.hurtEl.style.opacity = 0), 220);
    G.combo = Math.max(0, Math.floor(G.combo * 0.5));
    if (this.hp <= 0) this.die();
    return true;
  }
  die() {
    this.hp = 0; this.dead = true; this.channel = 0; this.lock = 99;
    this.oneShotT = 0; this.once('Death_A', 0.8, 0.1, 99);
    slowmo(0.25, 1.4); screenFlash('#ff2e63', 0.4, 600); sfx.die(); shake(0.8);
    emit(this.pos.x, 1, this.pos.z, { n: 40, color: 0xff3d6e, k: 2.5, speed: 6, size: 0.3, life: 1, grav: 6 });
    setTimeout(() => G.onPlayerDeath && G.onPlayerDeath(), 1600);
  }

  // 조준: 마우스 > 오른쪽 스틱 > 가장 가까운 적 > 바라보는 쪽
  computeAim(inp) {
    if (inp.aimMode === 'mouse') { this.aimTarget = null; return angTo(this.pos.x, this.pos.z, inp.aimX, inp.aimZ); }
    if (inp.aimMode === 'stick') { this.aimTarget = null; return Math.atan2(inp.aimX, inp.aimZ); }
    const e = nearestEnemy(this.pos.x, this.pos.z, this.kit.autoRange ?? 11);
    this.aimTarget = e;
    if (e) return angTo(this.pos.x, this.pos.z, e.pos.x, e.pos.z);
    return this.face;
  }
  aimPoint(maxD, minD = 0) { // 땅 위 목표 지점
    const inp = this._inp;
    if (inp && inp.aimMode === 'mouse') { const dx = inp.aimX - this.pos.x, dz = inp.aimZ - this.pos.z, L = Math.hypot(dx, dz) || 1, d = clamp(L, minD, maxD); return { x: this.pos.x + (dx / L) * d, z: this.pos.z + (dz / L) * d }; }
    if (this.aimTarget && !this.aimTarget.dead) { const e = this.aimTarget, dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, L = Math.hypot(dx, dz) || 1, d = clamp(L, minD, maxD); return { x: this.pos.x + (dx / L) * d, z: this.pos.z + (dz / L) * d }; }
    const d = Math.max(minD, Math.min(maxD, 4.5)); return { x: this.pos.x + Math.sin(this.aim) * d, z: this.pos.z + Math.cos(this.aim) * d };
  }

  cast(key) {
    const s = this.skills[key], def = this.kit.skills[key];
    if (this.dead || this.lock > 0 || s.cd > 0) return false;
    if (key === 'F' && this.ult < 100) return false;
    this.faceNow(this.aim);
    if (def.cast(this, s.lv) === false) return false; // 대상이 없으면 쿨타임 없이 취소
    if (key === 'F') this.ult = 0; else s.cd = s.max = def.cd(s.lv) * (1 - this.st.cdr);
    G.onCast && G.onCast(key);
    return true;
  }

  update(dt, inp) {
    this._inp = inp;
    this.updateBase(dt);
    if (this.dead) return;
    for (const k in this.skills) if (this.skills[k].cd > 0) this.skills[k].cd -= dt;
    if (this.inv > 0) this.inv -= dt;
    if (this.lock > 0) this.lock -= dt;
    if (this.actT > 0) { this.actT -= dt; if (this.actT <= 0) this.moveK = 1; }
    if (this.atkCd > 0) this.atkCd -= dt;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    if (this.critBuff > 0) this.critBuff -= dt;
    if (this.dashN < this.st.dashMax) { this.dashT += dt; if (this.dashT >= this.st.dashCd) { this.dashT = 0; this.dashN++; } }
    if (this.channel > 0) { this.channel -= dt; this.kit.onChannel && this.kit.onChannel(this, dt); if (this.channel <= 0) this.kit.onChannelEnd && this.kit.onChannelEnd(this); }

    this.aim = this.computeAim(inp);
    let mx = inp.mx, mz = inp.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }

    // 구르기
    if (inp.dash && this.dashN > 0 && this.lock <= 0 && this.dashing <= 0) {
      inp.used && inp.used('dash'); this.dashN--; this.dashing = 0.2; this.inv = Math.max(this.inv, 0.32); this.dodgeShown = false; this.actT = 0; this.moveK = 1;
      if (ml > 0.15) this.dashDir.set(mx / Math.max(ml, 1e-3), mz / Math.max(ml, 1e-3)).normalize(); else this.dashDir.set(Math.sin(this.face), Math.cos(this.face));
      this.faceNow(Math.atan2(this.dashDir.x, this.dashDir.y));
      if (this.channel <= 0) { this.oneShotT = 0; this.once('Dodge_Forward', 1.1, 0.05, 0.24); }
      sfx.dash(); ring(this.pos.x, this.pos.z, { r0: 0.3, r1: 1.6, color: this.kit.glow, k: 2, life: 0.25 });
    }
    if (this.dashing > 0) {
      this.dashing -= dt; const sp = 21;
      this.pos.x += this.dashDir.x * sp * dt; this.pos.z += this.dashDir.y * sp * dt;
      emit(this.pos.x, 0.9, this.pos.z, { n: 3, color: this.kit.glow, k: 2.2, speed: 0.8, size: 0.45, life: 0.3, grav: 0, ry: 0.8 });
      collide(this.pos, this.r);
      this.vel.set(this.dashDir.x * 6, this.dashDir.y * 6);
      return;
    }

    // 이동
    const canMove = this.lock <= 0;
    const sp = canMove ? this.st.speed * (this.actT > 0 ? this.moveK : 1) * (this.channel > 0 ? (this.kit.channelMove ?? 0.8) : 1) : 0;
    this.vel.x = damp(this.vel.x, mx * sp, 16, dt); this.vel.y = damp(this.vel.y, mz * sp, 16, dt);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt;
    collide(this.pos, this.r);
    const spd = this.vel.length();

    // 기본 공격
    if (inp.attack && this.lock <= 0 && this.atkCd <= 0 && this.channel <= 0) {
      this.faceNow(this.aim);
      const cd = this.kit.basic(this, this.combo);
      this.combo = (this.combo + 1) % this.kit.comboLen; this.comboT = 0.85;
      this.atkCd = cd / this.st.atkSpd;
    }
    // 기술
    for (const k of ['Q', 'E', 'R', 'F']) if (inp[k] && this.cast(k)) inp.used && inp.used(k);

    // 방향과 동작
    if (this.channel > 0) { /* 회전 등은 기술이 직접 */ }
    else if (this.actT > 0 || this.lock > 0) this.faceTo(this.aim, 20, dt);
    else if (spd > 0.4) this.faceTo(Math.atan2(this.vel.x, this.vel.y), 14, dt);
    if (this.channel <= 0 && this.oneShotT <= 0) {
      if (spd > 0.6) this.loop('Running_A', clamp(spd / 5.2, 0.7, 1.5), 0.12);
      else this.loop(this.kit.idle ?? 'Idle_A', 1, 0.2);
    }
  }
}
