// 던전 버스트 — 영웅 셋: 기사 · 마법사 · 도적. 기본 공격, 기술 Q·E·R, 궁극기 F
import * as THREE from 'three';
import { G, rand, clamp, d2, angTo, enemiesArc, enemiesIn, enemiesOnLine, nearestEnemy, collide, ARENA, pick } from './core.js';
import { attach, SkeletonUtils, M } from './assets.js';
import { emit, ring, slash, pillar, glow, lightning, sigil, zone, shake, hitstop, slowmo, screenFlash, flashLight, num } from './fx.js';
import { hurtEnemy, blast, shoot, later, every, addZone } from './combat.js';
import { sfx } from './audio.js';
import { Actor } from './actor.js';

const fwd = (p, d) => ({ x: p.pos.x + Math.sin(p.aim) * d, z: p.pos.z + Math.cos(p.aim) * d });
const lvK = lv => 1 + (lv - 1) * 0.22;           // 단계마다 피해 +22%
const cdK = lv => 1 - (lv - 1) * 0.07;           // 단계마다 쿨타임 −7%

/* ======================= 기사 ======================= */
const knight = {
  id: 'knight', name: '기사', title: '성검의 수호자', char: 'knight', color: '#7fd4ff', glow: 0x7fd4ff, icon: '🛡️',
  hp: 150, speed: 5.6, crit: 0.08, comboLen: 3, autoRange: 9, atkRange: 3.0,
  blurb: '넓게 베고, 돌진하고, 땅을 내리찍는 근접 전사. 단단하고 시원하다.',
  equip(p) { attach(p.root, 'r', 'sword1handed'); },
  basic(p, i) {
    const A = [['Melee_1H_Attack_Slice_Diagonal', 1.9, 22, false], ['Melee_1H_Attack_Slice_Horizontal', 2.1, 22, true], ['Melee_1H_Attack_Chop', 1.8, 38, false]][i];
    p.oneShotT = 0; p.once(A[0], A[1] * p.st.atkSpd, 0.05, 0.32 / p.st.atkSpd);
    p.actT = 0.2; p.moveK = 0.45; sfx.swing();
    later(0.08, () => {
      const r = 2.7, big = i === 2;
      slash(p.pos.x, 1.0, p.pos.z, p.aim, { r: r + 0.3, arc: 1.25, rev: A[3], color: big ? 0xffe08a : 0xbfe8ff, k: big ? 3.6 : 3, tilt: big ? 0 : (A[3] ? 0.25 : -0.25) });
      const hits = enemiesArc(p.pos.x, p.pos.z, r, p.aim, 1.25);
      for (const e of hits) { hurtEnemy(e, A[2], { kb: big ? 8 : 3.5, from: p.pos, big }); emit(e.pos.x, 1, e.pos.z, { n: 6, color: 0xbfe8ff, k: 2.5, spread: 'dir', dir: [Math.sin(p.aim), Math.cos(p.aim)], speed: 7, size: 0.22, life: 0.3 }); }
      if (hits.length) { sfx.hit(big); hitstop(big ? 0.06 : 0.025); shake(big ? 0.22 : 0.08); }
      if (big) { const f = fwd(p, 1.6); ring(f.x, f.z, { r0: 0.3, r1: 2.6, color: 0xffe08a, k: 2.5, life: 0.3 }); emit(f.x, 0.2, f.z, { n: 14, color: 0xd8c7a8, k: 1.2, spread: 'ring', speed: 5, up: 0.6, size: 0.3, life: 0.5, grav: 8 }); }
    });
    return [0.34, 0.34, 0.5][i];
  },
  channelMove: 0.85,
  onChannel(p, dt) {
    p.obj.rotation.y += dt * 22; p.face = p.obj.rotation.y;
    p.spinAcc = (p.spinAcc || 0) + dt;
    if (p.spinAcc >= 0.13) {
      p.spinAcc = 0; const lv = p.skills.Q.lv, r = 3.1 + (lv >= 3 ? 0.6 : 0);
      slash(p.pos.x, 0.9 + rand(-0.15, 0.25), p.pos.z, rand(0, Math.PI * 2), { r: r + 0.2, arc: 1.6, color: 0xa8e4ff, k: 2.8, life: 0.22, tilt: rand(-0.2, 0.2) });
      for (const e of enemiesIn(p.pos.x, p.pos.z, r)) {
        hurtEnemy(e, 13 * lvK(lv), { noNum: Math.random() < 0.4, ult: 0.7 });
        if (lv >= 3) { const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, L = Math.hypot(dx, dz) || 1; e.kb.x += (dx / L) * 2.2; e.kb.y += (dz / L) * 2.2; }
      }
      emit(p.pos.x, 0.3, p.pos.z, { n: 6, color: 0xbfe8ff, k: 2, spread: 'ring', speed: 6, up: 0.2, size: 0.25, life: 0.3, grav: 0 });
      sfx.swing(1.3);
    }
  },
  onChannelEnd(p) {
    p.oneShotT = 0;
    if (p.skills.Q.lv >= 5) { ring(p.pos.x, p.pos.z, { r0: 0.5, r1: 5.5, color: 0xbfe8ff, k: 3, life: 0.4 }); blast(p.pos.x, p.pos.z, 5.5, 60, { kb: 9 }); shake(0.4); sfx.boom(0.7); }
  },
  skills: {
    Q: { name: '회오리 베기', ic: '🌪️', color: '#8fe0ff', cd: lv => 7 * cdK(lv), desc: '칼을 휘두르며 회전, 주변을 계속 벤다. 움직일 수 있다.',
      up: lv => lv === 3 ? '범위 증가 + 적을 빨아들인다' : lv === 5 ? '끝날 때 거대한 충격파' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) { p.channel = lv >= 3 ? 2.0 : 1.5; p.spinAcc = 0.13; p.oneShotT = 0; p.loop('Melee_2H_Attack_Spinning', 1.4, 0.05); p.oneShotT = p.channel; sfx.dash(); } },
    E: { name: '방패 돌진', ic: '🐗', color: '#ffd36b', cd: lv => 6 * cdK(lv), desc: '앞으로 돌진해 길 위의 적을 날려 버리고 기절시킨다.',
      up: lv => lv === 3 ? '돌진 끝에 폭발' : lv === 5 ? '돌진 거리 +40%' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) {
        const D = lv >= 5 ? 9.8 : 7, T = 0.26, x0 = p.pos.x, z0 = p.pos.z, ang = p.aim;
        p.lock = T + 0.12; p.inv = Math.max(p.inv, T + 0.2); p.oneShotT = 0; p.once('Melee_1H_Attack_Stab', 2.4, 0.04, T + 0.15); sfx.dash();
        const hit = new Set(), t0 = G.t;
        const step = () => {
          const k = Math.min(1, (G.t - t0) / T);
          p.pos.x = x0 + Math.sin(ang) * D * k; p.pos.z = z0 + Math.cos(ang) * D * k; collide(p.pos, p.r);
          emit(p.pos.x, 0.9, p.pos.z, { n: 4, color: 0xffd36b, k: 2.5, speed: 1.5, size: 0.5, life: 0.35, grav: 0, ry: 0.8 });
          for (const e of enemiesIn(p.pos.x, p.pos.z, 1.6)) if (!hit.has(e)) {
            hit.add(e); const side = Math.sign(Math.sin(angTo(x0, z0, e.pos.x, e.pos.z) - ang)) || 1;
            hurtEnemy(e, 48 * lvK(lv), { stun: 1.2, big: true });
            e.kb.x += Math.sin(ang) * 10 + Math.cos(ang) * side * 7; e.kb.y += Math.cos(ang) * 10 - Math.sin(ang) * side * 7;
            sfx.hit(true); hitstop(0.03); emit(e.pos.x, 1, e.pos.z, { n: 10, color: 0xffd36b, k: 3, speed: 8, size: 0.25, life: 0.35 });
          }
          if (k < 1) later(0, step);
          else {
            ring(p.pos.x, p.pos.z, { r0: 0.3, r1: 3, color: 0xffd36b, k: 2.5, life: 0.35 }); shake(0.3);
            if (lv >= 3) { const f = fwd(p, 0.8); glow(f.x, 1, f.z, { color: 0xffb040, size: 6, life: 0.3 }); blast(f.x, f.z, 3.2, 45 * lvK(lv), { kb: 8, stun: 0.6 }); sfx.boom(0.6); flashLight(f.x, 2, f.z, 0xffb040, 50, 10, 0.3); }
          }
        };
        step();
      } },
    R: { name: '대지 강타', ic: '🌋', color: '#ff9a4a', cd: lv => 10 * cdK(lv), desc: '높이 뛰어 목표 지점을 내리찍는다. 여진이 세 번 퍼진다.',
      up: lv => lv === 3 ? '충격 범위 +20%' : lv === 5 ? '여진 피해 2배' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) {
        const tgt = p.aimPoint(7, 0), x0 = p.pos.x, z0 = p.pos.z, T = 0.5;
        p.lock = T + 0.25; p.inv = Math.max(p.inv, T + 0.1); p.oneShotT = 0; p.once('Melee_1H_Attack_Jump_Chop', 1.25, 0.04, T + 0.4); sfx.dash();
        const t0 = G.t;
        const step = () => {
          const k = Math.min(1, (G.t - t0) / T);
          p.pos.x = x0 + (tgt.x - x0) * k; p.pos.z = z0 + (tgt.z - z0) * k; p.pos.y = Math.sin(k * Math.PI) * 2.6; collide(p.pos, p.r);
          if (k < 1) later(0, step);
          else {
            p.pos.y = 0; const r = 4.2 * (lv >= 3 ? 1.2 : 1), x = p.pos.x, z = p.pos.z;
            blast(x, z, r, 110 * lvK(lv), { kb: 11, stun: 1.5, big: true });
            ring(x, z, { r0: 0.4, r1: r + 0.8, color: 0xff9a4a, k: 3.5, life: 0.45 }); ring(x, z, { r0: 0.2, r1: r * 0.7, color: 0xffe0a0, k: 3, life: 0.3 });
            glow(x, 0.5, z, { color: 0xff8a3a, size: 9, life: 0.35 }); pillar(x, z, { r: 1.6, h: 5, color: 0xffa050, life: 0.4 });
            emit(x, 0.2, z, { n: 50, color: 0x9c8466, k: 1.2, spread: 'ring', speed: 9, up: 0.9, size: 0.35, life: 0.8, grav: 14, drag: 1.5 });
            emit(x, 0.3, z, { n: 40, color: 0xff9a4a, k: 3, spread: 'ring', speed: 11, up: 0.3, size: 0.3, life: 0.5, grav: 2 });
            shake(0.75); hitstop(0.09); sfx.boom(1.2); flashLight(x, 2, z, 0xff9a4a, 80, 14, 0.4);
            for (let i = 1; i <= 3; i++) later(0.22 * i, () => {
              const rr = r + i * 2; ring(x, z, { r0: rr - 1.5, r1: rr + 0.5, color: 0xff7a3a, k: 2.5, life: 0.35 });
              emit(x, 0.2, z, { n: 24, color: 0xff9a4a, k: 2.5, spread: 'ring', speed: rr * 2.5, up: 0.4, size: 0.3, life: 0.35, grav: 4, r: 0.5 });
              for (const e of enemiesIn(x, z, rr + 0.5)) if (d2(x, z, e.pos.x, e.pos.z) > (rr - 2) ** 2) hurtEnemy(e, 28 * lvK(lv) * (lv >= 5 ? 2 : 1), { kb: 5, from: { x, z }, stun: 0.4 });
              shake(0.2); sfx.boom(0.4);
            });
          }
        };
        step();
      } },
    F: { name: '성검 심판', ic: '⚔️', color: '#ffe08a', cd: () => 0, desc: '하늘에서 빛의 검이 연달아 내리꽂힌다. 마지막엔 거대한 심판.',
      up: lv => `빛의 검 +3자루, 피해 +22%`,
      cast(p, lv) {
        ultIntro(p, 0xffe08a, 'Ranged_Magic_Raise');
        const n = 12 + (lv - 1) * 3;
        every(0.13, n, i => {
          const e = pickTarget(p, 11); const x = e ? e.pos.x + rand(-0.6, 0.6) : p.pos.x + rand(-8, 8), z = e ? e.pos.z + rand(-0.6, 0.6) : p.pos.z + rand(-8, 8);
          holySword(x, z, 2.3, 150 * lvK(lv));
        });
        later(0.13 * n + 0.35, () => {
          const x = p.pos.x, z = p.pos.z;
          pillar(x, z, { r: 3, h: 7, color: 0xfff0b0, k: 2.2, life: 0.9 }); ring(x, z, { r0: 0.5, r1: 9, color: 0xffe08a, k: 3.5, life: 0.6 });
          glow(x, 2, z, { color: 0xfff0b0, size: 11, k: 2, life: 0.5 }); screenFlash('#fff6d0', 0.45, 450);
          blast(x, z, 8, 260 * lvK(lv), { kb: 14, stun: 1.5, big: true, ult: 0 });
          emit(x, 0.5, z, { n: 120, color: 0xffe08a, k: 3, spread: 'ring', speed: 16, up: 0.6, size: 0.35, life: 0.8, grav: 3 });
          shake(1); hitstop(0.12); sfx.boom(1.6); flashLight(x, 3, z, 0xfff0b0, 120, 20, 0.6);
        });
      } },
  },
};
function holySword(x, z, r, dmg) {
  const w = { x, z };
  ring(x, z, { r0: r * 0.9, r1: r, color: 0xffe08a, k: 2, life: 0.2 });
  later(0.12, () => {
    pillar(x, z, { r: 0.6, h: 7, color: 0xfff0b0, k: 2.8, life: 0.45 }); glow(x, 0.8, z, { color: 0xffe08a, size: 3.5, k: 2.2, life: 0.3 });
    ring(x, z, { r0: 0.2, r1: r + 0.6, color: 0xffe08a, k: 3, life: 0.35 });
    emit(x, 0.3, z, { n: 20, color: 0xffe08a, k: 3, speed: 7, up: 0.8, size: 0.25, life: 0.45, grav: 5 });
    blast(x, z, r, dmg, { kb: 6, stun: 0.5, ult: 0 }); shake(0.18); sfx.boom(0.5); flashLight(x, 2, z, 0xffe08a, 40, 9, 0.2);
  });
}

/* ======================= 마법사 ======================= */
const mage = {
  id: 'mage', name: '마법사', title: '원소의 대마도사', char: 'mage', color: '#c08bff', glow: 0xb47cff, icon: '🔮',
  hp: 105, speed: 5.4, crit: 0.1, comboLen: 4, autoRange: 13, atkRange: 12,
  blurb: '멀리서 불·번개·얼음을 퍼붓는다. 몸은 약하지만 화면이 가장 화려하다.',
  equip(p) { attach(p.root, 'r', 'staff'); },
  basic(p, i) {
    p.oneShotT = 0; p.once('Ranged_Magic_Shoot', 2.2 * p.st.atkSpd, 0.05, 0.3 / p.st.atkSpd); p.actT = 0.16; p.moveK = 0.6;
    later(0.07, () => {
      const f = fwd(p, 0.9), shots = i === 3 ? [-0.22, 0, 0.22] : [0];
      for (const o of shots) {
        const a = p.aim + o;
        shoot({ x: f.x, z: f.z, y: 1.2, vx: Math.sin(a) * 19, vz: Math.cos(a) * 19, r: 0.35, dmg: 19, life: 0.9, team: 'p', color: 0xc08bff, k: 3.2, size: 0.75, homing: 3.5, target: p.aimTarget,
          onHit(e, s) { hurtEnemy(e, s.dmg, { kb: 2.5, from: { x: s.x - s.vx, z: s.z - s.vz } }); emit(s.x, 1.1, s.z, { n: 8, color: 0xc08bff, k: 3, speed: 5, size: 0.22, life: 0.3 }); sfx.hit(false); } });
      }
      glow(f.x, 1.2, f.z, { color: 0xc08bff, size: 1.6, life: 0.15 }); sfx.bolt();
    });
    return 0.36;
  },
  skills: {
    Q: { name: '화염구', ic: '☄️', color: '#ff8a3a', cd: lv => 3.6 * cdK(lv), desc: '폭발하는 불덩이. 터진 자리는 한동안 불탄다.',
      up: lv => lv === 3 ? '폭발하면 작은 불덩이 3개로 갈라진다' : lv === 5 ? '불바닥 범위·시간 2배' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) {
        p.oneShotT = 0; p.once('Ranged_Magic_Shoot', 1.8, 0.05, 0.3); p.actT = 0.25; p.moveK = 0.5; sfx.fire();
        const f = fwd(p, 1), a = p.aim;
        shoot({ x: f.x, z: f.z, y: 1.2, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, r: 0.6, dmg: 0, life: 1.0, team: 'p', color: 0xff7a2a, k: 3.5, size: 1.8, trailColor: 0xffb040, trailRate: 1, homing: 1.5, target: p.aimTarget,
          onHit(e, s) { s.life = 0; }, onEnd(s) { fireBurst(s.x, s.z, 3, 85 * lvK(lv), lv, true); } });
      } },
    E: { name: '연쇄 번개', ic: '⚡', color: '#8fd8ff', cd: lv => 5 * cdK(lv), desc: '번개가 적에서 적으로 튀며 감전시킨다.',
      up: lv => `튀는 횟수 +1, 피해 +22%`,
      cast(p, lv) {
        p.oneShotT = 0; p.once('Ranged_Magic_Spellcasting', 2, 0.05, 0.3); p.actT = 0.22; p.moveK = 0.5;
        let cur = p.aimTarget && !p.aimTarget.dead ? p.aimTarget : nearestEnemy(p.pos.x, p.pos.z, 12);
        const hit = new Set(); let from = { x: p.pos.x + Math.sin(p.aim) * 0.8, y: 1.6, z: p.pos.z + Math.cos(p.aim) * 0.8 };
        const n = 5 + lv; let dmg = 58 * lvK(lv);
        if (!cur) { const t = fwd(p, 7); lightning(from, { x: t.x, y: 0.3, z: t.z }, { w: 0.4 }); sfx.zap(); return; }
        for (let i = 0; i < n && cur; i++) {
          const tgt = cur, fr = from, dm = dmg;
          later(i * 0.06, () => {
            if (tgt.dead && i > 0) return;
            const to = { x: tgt.pos.x, y: 1.1 * tgt.scale, z: tgt.pos.z };
            lightning(fr, to, { w: 0.42, life: 0.3 }); glow(to.x, to.y, to.z, { color: 0x8fd8ff, size: 3, life: 0.25 });
            emit(to.x, to.y, to.z, { n: 10, color: 0xbfe8ff, k: 3.5, speed: 6, size: 0.2, life: 0.3 });
            hurtEnemy(tgt, dm, { stun: 0.5, kb: 1.5, from: fr }); sfx.zap(); flashLight(to.x, 2, to.z, 0x8fd8ff, 30, 7, 0.15);
          });
          hit.add(cur); from = { x: cur.pos.x, y: 1.1 * cur.scale, z: cur.pos.z }; dmg *= 0.92;
          cur = nearestEnemy(cur.pos.x, cur.pos.z, 7, hit);
        }
      } },
    R: { name: '서리 폭발', ic: '❄️', color: '#9ff4ff', cd: lv => 9 * cdK(lv), desc: '주위를 얼려 버린다. 언 적은 30% 더 아프게 맞는다.',
      up: lv => lv === 3 ? '범위 +20%' : lv === 5 ? '얼리는 시간 +1.5초' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) {
        p.oneShotT = 0; p.once('Ranged_Magic_Raise', 3, 0.05, 0.35); p.lock = 0.2;
        const x = p.pos.x, z = p.pos.z, r = 5.6 * (lv >= 3 ? 1.2 : 1);
        blast(x, z, r, 48 * lvK(lv), { freeze: 2.6 + (lv >= 5 ? 1.5 : 0), kb: 3 });
        ring(x, z, { r0: 0.5, r1: r, color: 0x9ff4ff, k: 3.5, life: 0.5 }); ring(x, z, { r0: 0.3, r1: r * 0.8, color: 0xffffff, k: 2, life: 0.35 });
        sigil(x, z, { r: r * 0.95, color: 0x6fe3ff, k: 1.8, life: 1.1, spin: 2 });
        emit(x, 0.4, z, { n: 70, color: 0x9ff4ff, k: 2.2, spread: 'ring', speed: r * 2.6, up: 0.4, size: 0.26, life: 0.7, grav: 1.5, drag: 3 });
        emit(x, 0.3, z, { n: 30, color: 0xcff8ff, k: 1.6, spread: 'up', speed: 3, size: 0.16, life: 1.1, grav: -0.5, r });
        glow(x, 1, z, { color: 0x9ff4ff, size: 5, life: 0.35 }); screenFlash('#c8f6ff', 0.12, 250); shake(0.35); sfx.ice(); flashLight(x, 2, z, 0x9ff4ff, 70, 14, 0.5);
      } },
    F: { name: '메테오 폭풍', ic: '🌠', color: '#ff6a3a', cd: () => 0, desc: '하늘이 찢어지고 운석이 비처럼 쏟아진다.',
      up: lv => `운석 +4개, 피해 +22%`,
      cast(p, lv) {
        ultIntro(p, 0xff7a2a, 'Ranged_Magic_Summon');
        const n = 18 + (lv - 1) * 4;
        every(0.12, n, i => {
          const e = pickTarget(p, 13); const x = e ? e.pos.x + rand(-1, 1) : p.pos.x + rand(-9, 9), z = e ? e.pos.z + rand(-1, 1) : p.pos.z + rand(-9, 9);
          meteor(x, z, 2.5, 95 * lvK(lv));
        });
      } },
  },
};
function fireBurst(x, z, r, dmg, lv, split) {
  blast(x, z, r, dmg, { kb: 7, burn: 2.5, burnDps: dmg * 0.15 });
  ring(x, z, { r0: 0.4, r1: r + 0.6, color: 0xff7a2a, k: 3.5, life: 0.35 }); glow(x, 1, z, { color: 0xff8a3a, size: r * 2.6, life: 0.35 });
  emit(x, 0.6, z, { n: 40, color: 0xff7a2a, k: 3.5, speed: 9, up: 0.6, size: 0.4, life: 0.55, grav: 2 });
  emit(x, 0.6, z, { n: 14, color: 0x3a2a2a, k: 0.6, spread: 'up', speed: 3, size: 0.9, size1: 1.6, life: 0.9, grav: -1 });
  shake(0.3); sfx.boom(0.8); flashLight(x, 2, z, 0xff7a2a, 60, 10, 0.3); hitstop(0.03);
  const zr = r * 0.85 * (lv >= 5 ? 1.4 : 1), dur = 2.4 * (lv >= 5 ? 2 : 1);
  zone(x, z, { r: zr, color: 0xff5a1a, k: 1.1, life: dur });
  addZone({ dur, tick: 0.3, onTick() { emit(x, 0.2, z, { n: 3, color: 0xff7a2a, k: 3, spread: 'up', speed: 2.5, size: 0.35, life: 0.5, grav: -2, r: zr }); for (const e of enemiesIn(x, z, zr)) hurtEnemy(e, dmg * 0.09, { noNum: true, ult: 0.3 }); } });
  if (split && lv >= 3) for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rand(0, 1);
    shoot({ x, z, y: 1, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, r: 0.4, life: 0.45, team: 'p', color: 0xff8a3a, k: 3, size: 1, ghost: true, onHit(e, s) { s.life = 0; }, onEnd(s) { fireBurst(s.x, s.z, 2, dmg * 0.4, 1, false); } });
  }
}
function meteor(x, z, r, dmg) {
  ring(x, z, { r0: r, r1: r * 0.9, color: 0xff5a2a, k: 1.8, life: 0.35 });
  shoot({ x: x - 3, z: z - 5, y: 12, vx: 3 / 0.35, vz: 5 / 0.35, vy: -11.5 / 0.35, r: 0, dmg: 0, life: 0.35, team: 'x', color: 0xffa050, k: 4, size: 2.2, trailRate: 1, trailColor: 0xff6a2a, ghost: true });
  later(0.35, () => {
    blast(x, z, r, dmg, { kb: 6, burn: 2, burnDps: dmg * 0.1, ult: 0 });
    pillar(x, z, { r: 1, h: 6, color: 0xff8a3a, k: 3, life: 0.35 }); ring(x, z, { r0: 0.3, r1: r + 0.8, color: 0xff7a2a, k: 3.5, life: 0.35 });
    glow(x, 0.8, z, { color: 0xff8a3a, size: 6, life: 0.3 });
    emit(x, 0.4, z, { n: 26, color: 0xff7a2a, k: 3.5, speed: 9, up: 0.8, size: 0.35, life: 0.5, grav: 6 });
    emit(x, 0.4, z, { n: 6, color: 0x2a1a1a, k: 0.6, spread: 'up', speed: 2, size: 1, size1: 1.8, life: 1, grav: -1 });
    shake(0.22); sfx.boom(0.6); flashLight(x, 2, z, 0xff7a2a, 50, 10, 0.25);
  });
}

/* ======================= 도적 ======================= */
const rogue = {
  id: 'rogue', name: '도적', title: '그림자 칼날', char: 'rogueHooded', color: '#9dff8a', glow: 0x8a6bff, icon: '🗡️',
  hp: 120, speed: 6.3, crit: 0.25, comboLen: 3, autoRange: 9, atkRange: 2.8,
  blurb: '빠르고 치명적인 쌍단검. 순간이동 연속 베기와 분신술로 휩쓴다.',
  equip(p) { attach(p.root, 'r', 'dagger'); attach(p.root, 'l', 'dagger'); },
  basic(p, i) {
    const A = [['Melee_Dualwield_Attack_Slice', 2.6], ['Melee_Dualwield_Attack_Chop', 2.6], ['Melee_Dualwield_Attack_Stab', 2.8]][i];
    p.oneShotT = 0; p.once(A[0], A[1] * p.st.atkSpd, 0.04, 0.24 / p.st.atkSpd); p.actT = 0.14; p.moveK = 0.6; sfx.swing(1.4);
    for (let h = 0; h < 2; h++) later(0.04 + h * 0.07, () => {
      slash(p.pos.x, 1.0 + h * 0.15, p.pos.z, p.aim, { r: 2.5, arc: 1.05, rev: h === 1, color: 0xb59bff, k: 3, tilt: h ? 0.4 : -0.4, life: 0.2 });
      const hits = enemiesArc(p.pos.x, p.pos.z, 2.3, p.aim, 1.05);
      for (const e of hits) { hurtEnemy(e, 12, { kb: 1.5, from: p.pos }); emit(e.pos.x, 1, e.pos.z, { n: 4, color: 0xb59bff, k: 3, speed: 6, size: 0.2, life: 0.25 }); }
      if (hits.length) { sfx.hit(false); hitstop(0.015); }
    });
    return 0.27;
  },
  skills: {
    Q: { name: '칼날 부채', ic: '🌀', color: '#b59bff', cd: lv => 3.2 * cdK(lv), desc: '단검 여러 자루를 부채꼴로 던진다. 적을 꿰뚫는다.',
      up: lv => lv === 3 ? '사방으로 던진다 (단검 14자루)' : lv === 5 ? '단검이 돌아온다' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) {
        p.oneShotT = 0; p.once('Throw', 2.6, 0.04, 0.3); p.actT = 0.2; p.moveK = 0.5; sfx.knife();
        const n = lv >= 3 ? 14 : 9, spread = lv >= 3 ? Math.PI * 2 : 1.7;
        for (let i = 0; i < n; i++) {
          const a = p.aim + (lv >= 3 ? (i / n) * spread : (i / (n - 1) - 0.5) * spread);
          const mk = (x, z, ang, back) => shoot({ x, z, y: 1.1, vx: Math.sin(ang) * 21, vz: Math.cos(ang) * 21, r: 0.4, dmg: 32 * lvK(lv), life: 0.5, team: 'p', pierce: 3, color: 0xb59bff, k: 3.2, size: 0.6, spin: 20,
            onEnd: lv >= 5 && !back ? s => mk(s.x, s.z, ang + Math.PI, true) : null });
          mk(p.pos.x, p.pos.z, a, false);
        }
        ring(p.pos.x, p.pos.z, { r0: 0.3, r1: 2, color: 0xb59bff, k: 2, life: 0.25 });
      } },
    E: { name: '그림자 습격', ic: '👤', color: '#8a6bff', cd: lv => 7 * cdK(lv), desc: '가까운 적들 사이를 순간이동하며 치명타로 벤다. 그동안 무적.',
      up: lv => `대상 +1, 피해 +22%`,
      cast(p, lv) {
        const n = 4 + lv, hit = new Set(); const tg = [];
        let from = p.pos;
        for (let i = 0; i < n; i++) { const e = nearestEnemy(from.x, from.z, 10, hit); if (!e) break; hit.add(e); tg.push(e); from = e.pos; }
        if (!tg.length) return false;
        const T = 0.1; p.lock = tg.length * T + 0.15; p.inv = Math.max(p.inv, p.lock + 0.2); slowmo(0.6, tg.length * T + 0.1);
        tg.forEach((e, i) => later(i * T, () => {
          if (e.dead) return;
          const a = rand(0, Math.PI * 2);
          emit(p.pos.x, 1, p.pos.z, { n: 12, color: 0x8a6bff, k: 2.5, speed: 3, size: 0.4, life: 0.4, grav: 0 });
          p.pos.x = e.pos.x + Math.sin(a) * 1.1; p.pos.z = e.pos.z + Math.cos(a) * 1.1; collide(p.pos, p.r);
          p.faceNow(angTo(p.pos.x, p.pos.z, e.pos.x, e.pos.z)); p.oneShotT = 0; p.once(i % 2 ? 'Melee_Dualwield_Attack_Chop' : 'Melee_Dualwield_Attack_Stab', 3.5, 0.02, T + 0.1);
          slash(e.pos.x, 1.1, e.pos.z, a + 0.8, { r: 1.8, arc: 0.9, color: 0xc0a8ff, k: 4, life: 0.25, inner: 0.1 });
          slash(e.pos.x, 1.0, e.pos.z, a - 0.8, { r: 1.8, arc: 0.9, color: 0xc0a8ff, k: 4, life: 0.25, inner: 0.1, rev: true });
          hurtEnemy(e, 78 * lvK(lv), { crit: true, kb: 3, from: p.pos, big: true });
          emit(e.pos.x, 1, e.pos.z, { n: 14, color: 0xc0a8ff, k: 3.5, speed: 7, size: 0.25, life: 0.35 });
          sfx.hit(true); sfx.knife(); hitstop(0.03); shake(0.15);
        }));
      } },
    R: { name: '독무 폭탄', ic: '☠️', color: '#7dff6a', cd: lv => 8 * cdK(lv), desc: '독안개를 퍼뜨린다. 안의 적은 느려지고 계속 피해를 입는다.',
      up: lv => lv === 3 ? '안개 범위 +20%' : lv === 5 ? '안개 속 내 치명타 +100%' : '피해 +22%, 쿨타임 −7%',
      cast(p, lv) {
        p.oneShotT = 0; p.once('Throw', 2.4, 0.04, 0.3); p.actT = 0.2; p.moveK = 0.5;
        const tgt = p.aimPoint(8, 2), x0 = p.pos.x, z0 = p.pos.z;
        shoot({ x: x0, z: z0, y: 1.2, vx: (tgt.x - x0) / 0.4, vz: (tgt.z - z0) / 0.4, vy: 3.5, g: 30, r: 0, life: 0.4, team: 'x', color: 0x7dff6a, k: 3, size: 0.8, ghost: true });
        later(0.4, () => {
          const r = 3.9 * (lv >= 3 ? 1.2 : 1), x = tgt.x, z = tgt.z, dur = 4.5;
          zone(x, z, { r, color: 0x3aff3a, k: 0.55, life: dur }); ring(x, z, { r0: 0.3, r1: r, color: 0x7dff6a, k: 3, life: 0.4 });
          emit(x, 0.5, z, { n: 30, color: 0x7dff6a, k: 1.2, spread: 'ring', speed: r * 2, up: 0.3, size: 0.45, size1: 0.8, life: 0.8, grav: -0.5 });
          sfx.boom(0.5); sfx.fire();
          addZone({ dur, tick: 0.25, onTick() {
            emit(x, 0.3, z, { n: 3, color: 0x5aff4a, k: 0.7, spread: 'up', speed: 1.2, size: 0.5, size1: 0.9, life: 1, grav: -0.6, r });
            for (const e of enemiesIn(x, z, r)) hurtEnemy(e, 9 * lvK(lv), { noNum: Math.random() < 0.6, poison: 0.4, slow: 0.4, slowK: 0.55, ult: 0.5 });
            if (lv >= 5 && d2(x, z, p.pos.x, p.pos.z) < r * r) p.critBuff = Math.max(p.critBuff, 0.3);
          } });
        });
      } },
    F: { name: '그림자 분신', ic: '👥', color: '#a07bff', cd: () => 0, desc: '분신 셋을 불러 함께 싸운다. 그동안 모든 공격이 치명타.',
      up: lv => `분신 지속 +2초, 분신 피해 +22%`,
      cast(p, lv) {
        ultIntro(p, 0x8a6bff, 'Cheering');
        p.critBuff = 6 + lv;
        for (let i = 0; i < 3; i++) later(0.25 + i * 0.12, () => spawnClone(p, (i / 3) * Math.PI * 2, 8 + (lv - 1) * 2, 22 * lvK(lv)));
      } },
  },
};

/* ---------- 분신 ---------- */
const clones = [];
const cloneMat = new THREE.MeshStandardMaterial({ color: 0x120a24, emissive: new THREE.Color(0.22, 0.1, 0.55), transparent: true, opacity: 0.88, roughness: 0.6 });
function spawnClone(p, ang, dur, dmg) {
  const c = new Actor('rogueHooded', 1);
  c.root.traverse(o => { if (o.isMesh) o.material = cloneMat; }); c.mats = [];
  attach(c.root, 'r', 'dagger'); attach(c.root, 'l', 'dagger');
  c.pos.set(p.pos.x + Math.sin(ang) * 1.5, 0, p.pos.z + Math.cos(ang) * 1.5);
  c.t = dur; c.dmg = dmg; c.atk = 0; c.isClone = true; c.loop('Idle_A');
  sigil(c.pos.x, c.pos.z, { r: 1.2, color: 0x8a6bff, k: 2.5, life: 0.7 }); emit(c.pos.x, 1, c.pos.z, { n: 20, color: 0x8a6bff, k: 3, speed: 4, size: 0.4, life: 0.5 });
  clones.push(c);
}
export function updateClones(dt) {
  for (let i = clones.length - 1; i >= 0; i--) {
    const c = clones[i]; c.t -= dt; c.updateBase(dt);
    if (Math.random() < 0.3) emit(c.pos.x, rand(0.3, 1.6), c.pos.z, { n: 1, color: 0x8a6bff, k: 2, speed: 0.5, size: 0.35, life: 0.4, grav: -1 });
    if (c.t <= 0 || G.player.dead) { emit(c.pos.x, 1, c.pos.z, { n: 20, color: 0x8a6bff, k: 3, speed: 4, size: 0.4, life: 0.5 }); c.remove(); clones.splice(i, 1); continue; }
    const e = nearestEnemy(c.pos.x, c.pos.z, 14); c.atk -= dt;
    if (e) {
      const dx = e.pos.x - c.pos.x, dz = e.pos.z - c.pos.z, L = Math.hypot(dx, dz);
      c.faceTo(Math.atan2(dx, dz), 16, dt);
      if (L > 1.6) { c.pos.x += (dx / L) * 8 * dt; c.pos.z += (dz / L) * 8 * dt; collide(c.pos, 0.4); c.loop('Running_A', 1.4); }
      else if (c.atk <= 0) {
        c.atk = 0.32; c.oneShotT = 0; c.once(pick(['Melee_Dualwield_Attack_Slice', 'Melee_Dualwield_Attack_Chop']), 3, 0.04, 0.25);
        slash(c.pos.x, 1, c.pos.z, c.face, { r: 2.2, arc: 1, color: 0x9a7bff, k: 3, life: 0.2, rev: Math.random() < 0.5 });
        for (const t of enemiesArc(c.pos.x, c.pos.z, 2.1, c.face, 1.1)) hurtEnemy(t, c.dmg, { kb: 1.5, from: c.pos, ult: 0 });
        sfx.swing(1.5);
      }
    } else {
      const p = G.player, dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, L = Math.hypot(dx, dz);
      if (L > 2.5) { c.pos.x += (dx / L) * 6 * dt; c.pos.z += (dz / L) * 6 * dt; c.faceTo(Math.atan2(dx, dz), 10, dt); c.loop('Running_A', 1.2); } else c.loop('Idle_A');
    }
  }
}
export function clearClones() { for (const c of clones) c.remove(); clones.length = 0; }

/* ---------- 공용 ---------- */
function pickTarget(p, r) {
  const c = enemiesIn(p.pos.x, p.pos.z, r); return c.length ? pick(c) : null;
}
function ultIntro(p, color, anim) {
  p.oneShotT = 0; p.once(anim, 2.2, 0.05, 0.6); p.lock = 0.55; p.inv = Math.max(p.inv, 1.2);
  slowmo(0.3, 0.6); screenFlash('#' + new THREE.Color(color).getHexString(), 0.3, 350); sfx.ult(); shake(0.4);
  sigil(p.pos.x, p.pos.z, { r: 6.5, color, k: 1.6, life: 2.6, spin: 1.2, follow: p.pos });
  pillar(p.pos.x, p.pos.z, { r: 1.1, h: 7, color, k: 1.6, life: 0.8 });
  emit(p.pos.x, 0.5, p.pos.z, { n: 60, color, k: 2.5, spread: 'up', speed: 8, size: 0.3, life: 1, grav: -1, r: 1.5 });
  glow(p.pos.x, 1.5, p.pos.z, { color, size: 5, k: 2, life: 0.45 });
  G.onUlt && G.onUlt(p.kit.skills.F.name);
}

export const KITS = { knight, mage, rogue };
