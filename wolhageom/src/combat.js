// 월하검 — 합(合: 칼끼리 부딪침) · 기세(氣勢) · 일섬(一閃) · 축복 효과
// 적의 막을 수 있는 공격은 하얗게 번쩍이고(◆), 막을 수 없는 공격은 붉게 번쩍인다(危).
// 하얀 공격에 베기를 맞부딪치면 "합" — 공격이 지워지고 적의 기세가 크게 깎인다.
// 기세가 가득 차면 무너지고(빈틈), 그때 베면 일섬으로 크게 벤다.
import { FLOOR, V, clamp, rnd, overlap, hud } from './core.js';
import { sfx } from './audio.js';

const rectOf = h => (typeof h.rect === 'function' ? h.rect() : h.rect);

/* ---------------- 예고 ---------------- */
export function glint(sc, x, y, red = false) {
  const g = sc.add.image(x, y, 'glint').setDepth(60).setBlendMode('ADD').setTint(red ? 0xff3040 : 0xffffff).setScale(0.2).setAngle(0);
  sc.tweens.add({ targets: g, scale: red ? 1.5 : 1.25, angle: 45, duration: 120, ease: 'Back.easeOut' });
  sc.tweens.add({ targets: g, alpha: 0, scale: 0.4, delay: 260, duration: 200, onComplete: () => g.destroy() });
  if (red) { sfx.danger(); sc.popText(x, y - 14, '危', '#ff5060'); }
  else sfx.glint();
}

/* ---------------- 기세 ---------------- */
export function initPosture(e, max, regen, opt = {}) { e.postMax = max; e.post = 0; e.postRegen = regen; e.postIdle = 0; e.isBoss = !!opt.boss; e.broken = false; }
export function addPosture(sc, e, amt) {
  if (!e.postMax || e.dead || e.broken || sc.finishing) return;
  e.post = Math.min(e.postMax, e.post + amt * sc.player.S.postureK); e.postIdle = 0;
  if (e.isBoss) hud.posture(e.post / e.postMax);
  if (e.post >= e.postMax) breakPosture(sc, e);
}
export function breakPosture(sc, e) {
  const hb = e.hurtbox();
  e.broken = true; e.brokenT = e.isBoss ? 2.8 : 2.4; e.post = e.postMax;
  e.onBreak && e.onBreak();
  sfx.break_(); sc.freeze(90); sc.slow(0.45, 0.35); sc.flash(90, 255, 230, 150);
  sc.popText(hb.x + hb.w / 2, hb.y - 12, '기세 붕괴!', '#ffd060');
  sc.fx('ring', hb.x + hb.w / 2, hb.y + hb.h / 2, { tint: 0xffd060, scale: 1.4 });
  e.finMark = sc.add.image(hb.x + hb.w / 2, hb.y - 8, 'glint').setDepth(61).setBlendMode('ADD').setTint(0xffd060).setScale(0.8);
  sc.tweens.add({ targets: e.finMark, angle: 360, duration: 1400, repeat: -1 });
  sc.tweens.add({ targets: e.finMark, scale: 1.1, duration: 220, yoyo: true, repeat: -1 });
  hud.fin(true); if (e.isBoss) hud.posture(1);
}
function unbreak(sc, e) {
  e.broken = false; e.post = e.postMax * 0.45; e.postIdle = 0;
  if (e.finMark) { e.finMark.destroy(); e.finMark = null; }
  if (!sc.targets().some(t => t.broken)) hud.fin(false);
  e.onRecover && e.onRecover();
  if (e.isBoss) hud.posture(e.post / e.postMax);
}
export function tickPosture(sc, e, dt) {
  if (!e.postMax || e.dead) return;
  if (e.broken) {
    e.brokenT -= dt;
    if (e.finMark) { const hb = e.hurtbox(); e.finMark.setPosition(hb.x + hb.w / 2, hb.y - 10); }
    if (e.brokenT <= 0) unbreak(sc, e);
    return;
  }
  e.postIdle += dt;
  if (e.postIdle > 1.8 && e.post > 0) { e.post = Math.max(0, e.post - e.postRegen * dt); if (e.isBoss) hud.posture(e.post / e.postMax); }
  if (!e.isBoss) drawPostBar(sc, e);
}
// 잡몹 머리 위 작은 기세 막대
function drawPostBar(sc, e) {
  if (!e.pbar) {
    e.pbar = [sc.add.rectangle(0, 0, 22, 3, 0x0a0818).setDepth(62).setOrigin(0, 0.5), sc.add.rectangle(0, 0, 0, 1, 0xffb030).setDepth(63).setOrigin(0, 0.5)];
  }
  const hb = e.hurtbox(), on = e.post > 0.5;
  const x = hb.x + hb.w / 2 - 11, y = hb.y - 6;
  e.pbar[0].setPosition(x, y).setVisible(on); e.pbar[1].setPosition(x + 1, y).setVisible(on).setSize(20 * e.post / e.postMax, 1);
}
export function clearPosture(e) { if (e.pbar) e.pbar.forEach(o => o.destroy()); e.pbar = null; if (e.finMark) e.finMark.destroy(); e.finMark = null; }

/* ---------------- 합 ---------------- */
// 플레이어 베기 판정과 적의 막을 수 있는 공격 판정이 겹치면 맞부딪친다.
export function checkClash(sc, dt) {
  // 베기는 판정이 끝난 뒤에도 잠깐(0.24초) 칼끝이 남아 있다: 합 타이밍을 너그럽게
  sc.slashMem = (sc.slashMem || []).filter(m => (m.ttl -= dt) > 0);
  for (const h of sc.hitboxes) if (!h.hostile && h.kind === 'slash' && !h._mem && !(h.delay > 0)) { h._mem = true; sc.slashMem.push({ rect: h.rect, ttl: 0.24 }); }
  const mine = sc.slashMem;
  if (!mine.length) return;
  for (const h of sc.hitboxes) {
    if (!h.hostile || !h.parry || h.clashed || h.delay > 0 || h.ttl <= 0 || h.hit.has(sc.player)) continue;
    const r = rectOf(h), r2 = { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 16 };
    for (const m of mine) { const mr = rectOf(m); if (overlap(r2, mr)) { clash(sc, h, m, r, mr); m.ttl = 0; break; } }
  }
}
function clash(sc, h, m, r, mr) {
  const p = sc.player, S = p.S, run = sc.registry.get('run');
  h.clashed = true; h.ttl = 0; h.hit.add(p);
  const x = (Math.max(r.x, mr.x) + Math.min(r.x + r.w, mr.x + mr.w)) / 2, y = (Math.max(r.y, mr.y) + Math.min(r.y + r.h, mr.y + mr.h)) / 2;
  sfx.clang(); sc.freeze(120); sc.shake(140, 2.6); sc.flash(50, 255, 250, 220);
  sc.fx('spark', x, y, { scale: 2.2 }); sc.fx('spark', x, y, { scale: 1.6, angle: 45 }); sc.fx('ring', x, y, { tint: 0xfff0a0, scale: 0.9 });
  sc.pSpirit.explode(14, x, y); sc.pDot.explode(10, x, y);
  sc.popText(x, y - 16, '합!', '#fff0a0');
  run.clashes = (run.clashes || 0) + 1;
  p.inv = Math.max(p.inv, 0.28); p.spr.body.setVelocityX(-p.face * 110);
  p.sp = Math.min(100, p.sp + 12 + (S.hapHeal ? 15 : 0));
  if (S.hapHeal && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 8); hud.hp(p.hp, p.maxHp); sc.num(p.spr.x, p.spr.y - 44, 8, 'g'); }
  hud.sp(p.sp, S.skillCost);
  const o = h.owner;
  if (o && !o.dead) { addPosture(sc, o, h.postDmg || 24); o.onClash && o.onClash(p.face); }
}

/* ---------------- 일섬 ---------------- */
export function issen(sc, e) {
  if (sc.finishing) return;
  const p = sc.player, s = p.spr, hb = e.hurtbox(), cam = sc.cameras.main;
  sc.finishing = true; e.broken = false; hud.fin(false);
  if (e.finMark) { e.finMark.destroy(); e.finMark = null; }
  sc.physics.world.pause();
  const cx = hb.x + hb.w / 2, cy = hb.y + hb.h * 0.5;
  const dark = sc.add.rectangle(0, 0, V.W + 8, V.H + 8, 0x05030c, 0).setOrigin(0).setScrollFactor(0).setDepth(70);
  sc.tweens.add({ targets: dark, fillAlpha: 0.78, duration: 140 });
  const dS = s.depth, dE = e.spr.depth; s.setDepth(76); e.spr.setDepth(75);
  p.play('skill', true); sfx.skill(); sc.flash(60, 255, 255, 255);
  sc.pSpirit.explode(20, s.x, s.y - 20);
  sc.time.delayedCall(300, () => {
    const x0 = s.x, dir = Math.sign(cx - x0) || p.face, x1 = clamp(cx + dir * (hb.w / 2 + 34), 10, sc.st.width - 10);
    for (let i = 0; i < 6; i++) { const g = sc.add.image(x0 + (x1 - x0) * i / 6, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(dir < 0).setDepth(74).setTint(0xfff0c0).setBlendMode('ADD').setAlpha(0.7 - i * 0.08); sc.tweens.add({ targets: g, alpha: 0, duration: 500, delay: i * 20, onComplete: () => g.destroy() }); }
    s.x = x1; p.face = -dir; s.setFlipX(p.face < 0); p.play('atk3', true);
    const line = sc.add.rectangle(Math.min(x0, x1), cy, Math.abs(x1 - x0), 2, 0xffffff).setOrigin(0, 0.5).setDepth(77).setBlendMode('ADD');
    sc.tweens.add({ targets: line, scaleY: 4, alpha: 0, duration: 520, onComplete: () => line.destroy() });
    sfx.issen(); hud.issen(); sc.shake(120, 2);
  });
  sc.time.delayedCall(820, () => {
    const big = e.isBoss ? Math.round(e.maxHp * 0.16 + 40) : 9999;
    sc.fx('sl3', cx, cy, { scale: 3, angle: -25, tint: 0xfff0c0 }); sc.fx('sl3', cx, cy, { scale: 2.6, angle: 155, flip: true, tint: 0xffffff });
    sc.fx('ring', cx, cy, { tint: 0xffe0a0, scale: 2.4 });
    sc.pPetal.explode(40, cx, cy); sc.pSpirit.explode(30, cx, cy);
    sfx.crit(); sfx.boom(); sc.shake(320, 6); sc.flash(160, 255, 255, 255);
    e.damage(big, p.face * -200, 'issen', { crit: true, issen: true });
    sc.onPlayerHit(e, big, true);
    sc.registry.get('run').issen = (sc.registry.get('run').issen || 0) + 1;
    p.sp = Math.min(100, p.sp + 30); hud.sp(p.sp, p.S.skillCost);
  });
  sc.time.delayedCall(1150, () => {
    sc.tweens.add({ targets: dark, fillAlpha: 0, duration: 250, onComplete: () => dark.destroy() });
    s.setDepth(dS); if (e.spr && e.spr.active) e.spr.setDepth(dE);
    p.state = 'move'; p.inv = Math.max(p.inv, 0.6);
    sc.physics.world.resume(); sc.finishing = false;
    if (!e.dead) { e.post = 0; if (e.isBoss) hud.posture(0); e.onRecover && e.onRecover(true); }
  });
}

/* ---------------- 축복 효과 ---------------- */
export function crescent(sc, lv) {
  const p = sc.player, f = p.face, x = p.spr.x + f * 16, y = p.spr.y - 22;
  const angs = lv > 1 ? [-0.12, 0.12] : [0];
  for (const a of angs) {
    const spr = sc.add.sprite(x, y, 'wave').setDepth(42).setFlipX(f < 0).setBlendMode('ADD').play('wave').setScale(0.55).setTint(0xcfe8ff).setAngle(a * 57.3 * f);
    sc.shot({ spr, vx: f * 300 * Math.cos(a), vy: 300 * Math.sin(a), r: 11, dmg: 12 * p.S.dmg, life: 0.55, hostile: false, pierce: true, hit: new Set(), kind: 'skill' });
  }
}
export function soulBoom(sc, e, lv) {
  const hb = e.hurtbox(), x = hb.x + hb.w / 2, y = hb.y + hb.h / 2, R = 34 + lv * 14;
  sc.time.delayedCall(120, () => {
    sc.fx('ring', x, y, { tint: 0x7cffc8, scale: R / 26 }); sc.fx('ff_g', x, y, { scale: 1.6 + lv * 0.4, repeat: 0 }); sc.pEmber.explode(14, x, y); sfx.fire();
    sc.addHitbox({ rect: { x: x - R, y: y - R, w: R * 2, h: R * 2 }, dmg: 14 * sc.player.S.dmg * lv, kb: 120, ttl: 0.08, hit: new Set([e]), kind: 'fire', quiet: true, radial: x });
  });
}
export function quakeWaves(sc, x) {
  for (const d of [-1, 1]) {
    const spr = sc.add.sprite(x + d * 20, FLOOR - 8, 'ff_b').play('ff_b').setDepth(42).setBlendMode('ADD').setScale(1.4, 1.1).setTint(0xbfe4ff);
    sc.shot({ spr, vx: d * 230, vy: 0, r: 9, dmg: 11 * sc.player.S.dmg, life: 0.5, hostile: false, pierce: true, hit: new Set(), kind: 'fire', ghost: true });
  }
}
export function counterSlash(sc) {
  const p = sc.player, s = p.spr;
  sc.time.delayedCall(90, () => {
    if (p.dead) return;
    sc.fx('sl3', s.x, s.y - 24, { scale: 1.7, tint: 0xfff0a0 }); sc.fx('sl3', s.x, s.y - 24, { scale: 1.7, flip: true, tint: 0xfff0a0 });
    sfx.swing(3); sc.popText(s.x, s.y - 58, '반격!', '#fff0a0');
    sc.addHitbox({ rect: { x: s.x - 46, y: s.y - 52, w: 92, h: 54 }, dmg: 24 * p.S.dmg, kb: 160, ttl: 0.1, hit: new Set(), big: true, crit: true, kind: 'slash', radial: s.x });
  });
}
export function nearestTarget(sc, x, y, maxD = 220) {
  let best = null, bd = maxD;
  for (const e of sc.targets()) { const hb = e.hurtbox(), d = Math.hypot(hb.x + hb.w / 2 - x, hb.y + hb.h / 2 - y); if (d < bd) { bd = d; best = e; } }
  return best;
}
export { rectOf, rnd };
