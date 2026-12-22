// 월하검 — 주인공 검객
import { FLOOR, ANCHOR, clamp, rnd, Q } from './core.js';
import { sfx } from './audio.js';
import { input } from './input.js';
import { stats } from './save.js';
import { hud } from './core.js';
import { crescent, quakeWaves, counterSlash } from './combat.js';

export class Player {
  constructor(sc, x, y) {
    this.sc = sc; this.S = stats(); this.maxHp = this.S.maxHp; this.hp = this.maxHp; this.sp = 0; this.face = 1;
    const A = ANCHOR.hero;
    const s = this.spr = sc.physics.add.sprite(x, y, 'hero', 'idle_0').setOrigin(0.5, A.feet / A.h).setDepth(20);
    s.body.setSize(12, 30, false); s.body.setOffset(A.w / 2 - 6, A.feet - 30);
    s.body.setMaxVelocity(440, 640);
    s.play('hero_idle');
    this.shadow = sc.add.ellipse(x, y, 18, 4, 0x000000, 0.45).setDepth(8);
    this.state = 'move'; this.t = 0; this.inv = 0; this.coyote = 0; this.buf = 0; this.jumps = 0; this.dashCd = 0; this.airDashes = this.S.airDash;
    this.queued = false; this.dropT = 0; this.safe = { x, y }; this.airAtk = true; this.ghostT = 0; this.critT = 0; this.wallT = 0; this.wallLock = 0; this.wallDir = 0;
  }
  get onGround() { const b = this.spr.body; return b.blocked.down || b.touching.down; }
  hurtbox() { const b = this.spr.body; return { x: b.x, y: b.y, w: b.width, h: b.height }; }
  play(a, force) { this.spr.play('hero_' + a, !force); }
  update(dt) {
    const s = this.spr, b = s.body, sc = this.sc;
    this.t += dt; this.inv -= dt; this.dashCd -= dt; this.dropT -= dt; this.buf -= dt; this.critT -= dt; this.wallT -= dt; this.wallLock -= dt;
    s.alpha = this.inv > 0 && this.state !== 'dash' && this.state !== 'dashatk' ? (Math.floor(this.inv * 20) % 2 ? 0.35 : 1) : 1;
    if (this.critT > 0 && Math.floor(this.t * 12) % 2) s.setTint(0xfff0a0); else if (!this.hurtFlash) s.clearTint();
    if (this.dead) { b.setVelocityX(b.velocity.x * 0.9); this.updShadow(); return; }
    const ground = this.onGround;
    if (ground) {
      this.coyote = 0.09; this.jumps = 0; this.airDashes = this.S.airDash; this.airAtk = true;
      if (!this.wasGround && this.fallSpd > 180) { sfx.land(); sc.fx('puff', s.x, s.y - 4, { blend: false }); }
    } else this.coyote -= dt;
    this.wasGround = ground; this.fallSpd = b.velocity.y;
    if (ground && sc.solids.some(z => !z.crack && Math.abs(z.body.top - b.bottom) < 2 && b.center.x > z.body.left + 4 && b.center.x < z.body.right - 4) && !sc.hazards.some(h => Math.abs(h.x + h.w / 2 - s.x) < h.w / 2 + 26)) this.safe = { x: s.x, y: s.y };
    if (input.pressed('jump')) this.buf = 0.12;
    const ax = input.axis();
    s.x = clamp(s.x, 6, sc.st.width - 6);
    if (s.y > FLOOR + 90) { this.fallBack(15); return; }
    switch (this.state) {
      case 'move': {
        // 벽 미끄러지기 / 벽 차기
        const wd = (b.blocked.left || b.touching.left) ? -1 : (b.blocked.right || b.touching.right) ? 1 : 0;
        if (!ground && wd && ax === wd && b.velocity.y > -40) {
          if (this.wallDir !== wd) sfx.wall();
          this.wallDir = wd; this.wallT = 0.12; b.setVelocityY(Math.min(b.velocity.y, 70)); this.airDashes = this.S.airDash; this.airAtk = true;
          if (Math.random() < dt * 14) sc.pDot.explode(1, s.x + wd * 6, s.y - 20);
        }
        if (this.wallLock <= 0) {
          const tgt = ax * 120 * this.S.move;
          b.setVelocityX(b.velocity.x + (tgt - b.velocity.x) * Math.min(1, dt * (ground ? 16 : Math.sign(tgt) !== Math.sign(b.velocity.x) ? 12 : 7)));
          if (ax) this.face = ax;
        }
        if (this.buf > 0 && input.down('down') && ground && this.onBeam()) { this.dropT = 0.25; this.buf = 0; s.y += 2; }
        else if (this.buf > 0 && this.wallT > 0 && !ground) this.wallJump();
        else if (this.buf > 0 && (this.coyote > 0 || this.jumps < 2)) this.jump();
        if (input.released('jump') && b.velocity.y < -120) b.setVelocityY(b.velocity.y * 0.5);
        if (input.pressed('attack')) this.attack();
        else if (input.pressed('dash')) this.dash();
        else if (input.pressed('skill')) this.skill();
        if (this.state === 'move') {
          if (ground) this.play(Math.abs(b.velocity.x) > 20 ? 'run' : 'idle');
          else if (this.wallT > 0.05) { this.play('fall'); this.face = -this.wallDir; }
          else this.play(b.velocity.y < 0 ? 'rise' : 'fall');
        }
        break;
      }
      case 'atk': {
        const a = this.atk; a.t += dt * this.S.spd;
        b.setVelocityX(a.t < a.lungeT ? this.face * a.lunge : b.velocity.x * 0.8);
        if (!ground && a.air) b.setVelocityY(Math.min(b.velocity.y, 60));
        if (!a.fired && a.t >= a.hit) { a.fired = true; this.swing(a); }
        if (input.pressed('attack') && a.t > a.dur * 0.3) this.queued = true;
        if (input.pressed('dash')) { this.dash(); break; }
        if (input.pressed('jump') && a.t > a.dur * 0.45 && (ground || this.jumps < 2)) { this.state = 'move'; this.jump(); break; }
        if (a.t >= a.dur) {
          if (this.queued && typeof a.step === 'number' && a.step < 3 && !a.air && ground) { this.queued = false; this.attack(a.step + 1); }
          else { this.state = 'move'; this.queued = false; this.comboEnd = 0.35; }
        }
        break;
      }
      case 'plunge': {
        this.dt += dt; b.setVelocity(this.face * 20, 460);
        if (this.dt > 0.05) {
          const r = { x: s.x - 13, y: s.y - 8, w: 26, h: 20 };
          for (const e of sc.targets()) if (!this.pogoHit.has(e) && overlap2(r, e.hurtbox())) { this.pogoHit.add(e); this.pogo(e); return; }
          if (sc.hitProps(r)) { this.pogo(null); return; }
        }
        if (ground) this.plungeLand();
        break;
      }
      case 'dash': {
        this.dt += dt; b.setVelocity(this.face * 330, 0); b.setAllowGravity(false);
        this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.03; this.ghost(); if (this.S.foxTrail) this.foxFlame(); }
        if (input.pressed('attack')) { this.dashAttack(); break; }
        if (input.pressed('jump') && (ground || this.jumps < 2 || this.coyote > 0)) { b.setAllowGravity(true); this.state = 'move'; this.jump(); break; }
        if (this.dt > 0.19) { b.setAllowGravity(true); b.setVelocityX(this.face * 120); this.state = 'move'; }
        break;
      }
      case 'dashatk': {
        this.dt += dt; b.setVelocity(this.face * (this.dt < 0.12 ? 300 : 60), 0); b.setAllowGravity(false);
        if (this.dt > 0.26) { b.setAllowGravity(true); this.state = 'move'; }
        break;
      }
      case 'skill': {
        this.dt += dt; b.setVelocity(0, Math.min(b.velocity.y, 30)); if (!ground) b.setAllowGravity(false);
        if (!this.fired && this.dt > 0.18) { this.fired = true; this.fireWave(); }
        if (this.dt > 0.5) { b.setAllowGravity(true); this.state = 'move'; }
        break;
      }
      case 'hurt': { this.dt += dt; if ((this.dt > 0.3 && ground) || this.dt > 0.55) this.state = 'move'; break; }
    }
    s.setFlipX(this.face < 0);
    this.updShadow();
    this.comboEnd = (this.comboEnd || 0) - dt;
  }
  updShadow() {
    const s = this.spr, b = s.body; let gy = null;
    for (const z of this.sc.solids.concat(this.sc.beams)) { const zb = z.body; if (b.right > zb.left && b.left < zb.right && zb.top >= b.bottom - 2 && (gy === null || zb.top < gy)) gy = zb.top; }
    if (gy === null) { this.shadow.setVisible(false); return; }
    const k = clamp(1 - (gy - b.bottom) / 90, 0.25, 1);
    this.shadow.setVisible(true).setPosition(s.x, gy).setScale(k, 1).setAlpha(0.45 * k * s.alpha);
  }
  onBeam() { const b = this.spr.body; return this.sc.beams.some(z => Math.abs(z.body.top - b.bottom) < 3 && b.right > z.body.left && b.left < z.body.right); }
  jump() {
    const b = this.spr.body, first = this.coyote > 0;
    b.setVelocityY((first ? -335 : -300) * this.S.jumpK); this.coyote = 0; this.buf = 0; this.jumps = first ? 1 : 2;
    sfx.jump();
    if (!first) { this.sc.fx('ring', this.spr.x, this.spr.y, { tint: 0x9ad8ff, scale: 0.6 }); this.sc.pSpirit.explode(8, this.spr.x, this.spr.y); }
    else this.sc.fx('puff', this.spr.x, this.spr.y - 4, { blend: false });
    this.play('rise', true);
  }
  wallJump() {
    const b = this.spr.body, d = this.wallDir;
    // 벽 쪽을 누르고 있으면 위로 기어오르듯 차고, 아니면 멀리 튕겨 나간다
    const climb = input.axis() === d;
    b.setVelocity(-d * (climb ? 95 : 175), climb ? -330 : -300); this.face = -d; this.wallLock = climb ? 0.09 : 0.14; this.wallT = 0; this.buf = 0; this.jumps = 1;
    sfx.wall(); sfx.jump(); this.sc.fx('puff', this.spr.x + d * 6, this.spr.y - 14, { blend: false, angle: 90 * d });
    this.play('rise', true);
  }
  attack(step) {
    const ground = this.onGround, up = input.down('up'), down = input.down('down');
    if (!ground && down) { // 내려찍기
      this.state = 'plunge'; this.dt = 0; this.pogoHit = new Set(); this.play('air', true); sfx.swing(2);
      this.spr.body.setAllowGravity(true); return;
    }
    if (up) { // 올려베기
      if (!ground && !this.airAtk) return;
      if (!ground) this.airAtk = false;
      this.atk = { step: 'up', t: 0, dur: 0.32, hit: 0.05, lunge: 30, lungeT: 0.06, anim: 'atk3' };
      if (ground) this.spr.body.setVelocityY(-150);
    } else if (!ground) {
      if (!this.airAtk) return;
      this.airAtk = false;
      this.atk = { step: 1, air: true, t: 0, dur: 0.3, hit: 0.06, lunge: 0, lungeT: 0, anim: 'air' };
    } else {
      step = step || (this.comboEnd > 0 && this.lastStep < 3 ? this.lastStep + 1 : 1);
      this.lastStep = step;
      this.atk = [null,
        { step: 1, t: 0, dur: 0.25, hit: 0.05, lunge: 70, lungeT: 0.08, anim: 'atk1' },
        { step: 2, t: 0, dur: 0.25, hit: 0.06, lunge: 80, lungeT: 0.08, anim: 'atk2' },
        { step: 3, t: 0, dur: 0.4, hit: 0.13, lunge: 150, lungeT: 0.12, anim: 'atk3' }][step];
    }
    if (input.axis()) this.face = input.axis();
    this.state = 'atk'; this.queued = false; this.play(this.atk.anim, true);
  }
  takeCrit() { if (this.critT > 0) { this.critT = 0; return true; } return false; }
  swing(a) {
    const s = this.spr, sc = this.sc, f = this.face, S = this.S, k = S.size;
    const big = a.step === 3 || a.step === 'up';
    let cfg;
    if (a.step === 'up') cfg = { key: 'sl3', w: 40 * k, h: 58 * k, ox: -14 * k, oy: -66 * k, dmg: 13, kb: 20, launch: -260, angle: -75 };
    else if (a.air) cfg = { key: 'air', w: 50 * k, h: 46 * k, ox: 6, oy: -40, dmg: 11, kb: 90 };
    else cfg = [null, { key: 'sl1', w: 44 * k, h: 34 * k, ox: 4, oy: -36, dmg: 10, kb: 70 }, { key: 'sl2', w: 52 * k, h: 26 * k, ox: 2, oy: -30, dmg: 12, kb: 90 }, { key: 'sl3', w: 56 * k, h: 46 * k, ox: 2, oy: -44, dmg: 20, kb: 190 }][a.step];
    const crit = this.takeCrit();
    const rect = () => ({ x: f > 0 ? s.x + cfg.ox : s.x - cfg.ox - cfg.w, y: s.y + cfg.oy, w: cfg.w, h: cfg.h });
    sc.addHitbox({ rect, dmg: cfg.dmg * S.dmg * (crit ? 2 : 1), kb: cfg.kb * S.kb, launch: cfg.launch, ttl: 0.1, hit: new Set(), big: big || crit, crit, kind: 'slash', thunder: a.step === 3, deflect: true });
    const fx = sc.fx(cfg.key, s.x + f * (cfg.w * 0.42), s.y + cfg.oy + cfg.h / 2, { flip: f < 0, follow: s, fx: f * (cfg.w * 0.42), fy: cfg.oy + cfg.h / 2, scale: k, tint: crit ? 0xfff0a0 : S.tint, angle: (cfg.angle || 0) * f });
    fx.setOrigin(0.32 * (f < 0 ? -1 : 1) + (f < 0 ? 1 : 0), 0.5);
    sfx.swing(a.step === 'up' ? 3 : a.step || 1);
    if (big) sc.shake(60, 1);
    if (a.step === 3 && S.crescent) crescent(sc, S.crescent);
  }
  pogo(e) {
    const s = this.spr, sc = this.sc, b = s.body, crit = this.takeCrit();
    const dmg = 16 * this.S.dmg * (crit ? 2 : 1);
    if (e && e.broken) { sc.issen(e); b.setVelocityY(-260); this.state = 'move'; return; }
    if (e) { e.damage(dmg, 0, 'slash', { launch: 120 }); sc.onPlayerHit(e, dmg, false, { big: true, crit }); if (this.S.thunder) sc.thunder(e.hurtbox().x + 6); }
    b.setVelocityY(-320); this.state = 'move'; this.jumps = 1; this.airDashes = this.S.airDash; this.airAtk = true;
    sc.fx('ring', s.x, s.y + 2, { tint: 0xbfe4ff, scale: 0.7 }); sc.fx('spark', s.x, s.y + 4, { scale: 1.3 }); sfx.crit();
    this.play('rise', true);
  }
  plungeLand() {
    const s = this.spr, sc = this.sc, crit = this.takeCrit();
    this.state = 'move'; sfx.boom(); sc.shake(140, 3);
    sc.fx('ring', s.x, s.y - 2, { tint: 0xbfe4ff, scale: 1.1 }); sc.fx('puff', s.x - 10, s.y - 4, { blend: false, flip: true }); sc.fx('puff', s.x + 10, s.y - 4, { blend: false });
    sc.pDot.explode(12, s.x, s.y - 2);
    sc.addHitbox({ rect: { x: s.x - 34, y: s.y - 18, w: 68, h: 18 }, dmg: 12 * this.S.dmg * (crit ? 2 : 1), kb: 160, launch: -160, ttl: 0.08, hit: new Set(), big: true, crit, kind: 'slash', radial: s.x });
    if (this.S.thunder) sc.thunder(s.x + this.face * 30);
    if (this.S.quake) quakeWaves(sc, s.x);
  }
  dash() {
    if (this.dashCd > 0) return;
    if (!this.onGround) { if (this.airDashes <= 0) return; this.airDashes--; }
    if (input.axis()) this.face = input.axis();
    this.state = 'dash'; this.dt = 0; this.dashCd = 0.4; this.inv = Math.max(this.inv, 0.24); this.ghostT = 0; this.dodged = false;
    this.play('dash', true); sfx.dash();
    this.sc.fx('puff', this.spr.x - this.face * 6, this.spr.y - 4, { blend: false, flip: this.face < 0 });
    if (this.S.dashCut) { const s = this.spr; this.sc.addHitbox({ rect: () => ({ x: s.x - 14, y: s.y - 30, w: 28, h: 30 }), dmg: 9 * this.S.dmg, kb: 60, ttl: 0.2, hit: new Set(), kind: 'cut', quiet: true }); }
  }
  dashAttack() {
    const s = this.spr, sc = this.sc, f = this.face, crit = this.takeCrit();
    this.state = 'dashatk'; this.dt = 0; this.play('atk2', true); sfx.swing(3);
    const rect = () => ({ x: f > 0 ? s.x - 6 : s.x - 58, y: s.y - 34, w: 64, h: 30 });
    sc.addHitbox({ rect, dmg: 17 * this.S.dmg * (crit ? 2 : 1), kb: 160 * this.S.kb, ttl: 0.16, hit: new Set(), big: true, crit, kind: 'slash', deflect: true });
    const fx = sc.fx('sl2', s.x + f * 20, s.y - 20, { flip: f < 0, follow: s, fx: f * 20, fy: -20, scale: 1.25, tint: crit ? 0xfff0a0 : 0x9ad8ff });
    fx.setScale(1.6 * this.S.size, 1);
  }
  ghost() {
    const s = this.spr, g = this.sc.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setDepth(19).setTint(this.dodged ? 0xfff0a0 : 0x6ec8ff).setAlpha(0.6).setBlendMode('ADD');
    this.sc.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }
  foxFlame() {
    const sc = this.sc, x = this.spr.x, y = this.spr.y;
    const f = sc.add.sprite(x, y - 8, 'ff_g').play('ff_g').setBlendMode('ADD').setDepth(21).setScale(0.8);
    sc.tweens.add({ targets: f, alpha: 0, scale: 0.4, delay: 500, duration: 300, onComplete: () => f.destroy() });
    sc.addHitbox({ rect: { x: x - 7, y: y - 20, w: 14, h: 20 }, dmg: 4, kb: 0, ttl: 0.8, hit: new Set(), kind: 'fire', quiet: true });
  }
  skill() {
    const cost = this.S.skillCost;
    if (this.sp < cost) { this.sc.fx('ring', this.spr.x, this.spr.y - 20, { tint: 0x405080, scale: 0.5 }); return; }
    this.sp -= cost; hud.sp(this.sp, cost);
    this.state = 'skill'; this.dt = 0; this.fired = false; this.inv = Math.max(this.inv, 0.5);
    this.play('skill', true); sfx.skill();
    this.sc.slow(0.35, 0.22); this.sc.flash(90, 160, 210, 255);
    this.sc.pSpirit.explode(24, this.spr.x, this.spr.y - 20);
  }
  fireWave() {
    const sc = this.sc, f = this.face, x = this.spr.x + f * 18, y = this.spr.y - 24;
    const angs = this.S.triple ? [0, -0.28, 0.28] : [0];
    for (const a of angs) {
      const spr = sc.add.sprite(x, y, 'wave').setDepth(42).setFlipX(f < 0).setBlendMode('ADD').play('wave').setAngle(a * 57.3 * f);
      if (a) spr.setScale(0.8);
      const glow = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0x6ea8ff).setScale(1.4).setDepth(41).setAlpha(0.7);
      sc.shot({ spr, glow, vx: f * 280 * Math.cos(a), vy: 280 * Math.sin(a), r: a ? 16 : 22, dmg: (a ? 24 : 34) * this.S.dmg, life: 1.1, hostile: false, pierce: true, hit: new Set(), kind: 'skill' });
      sc.time.addEvent({ delay: 40, repeat: 24, callback: () => { if (spr.active) sc.pSpirit.explode(2, spr.x - f * 10, spr.y + rnd(-20, 20)); } });
    }
    sc.shake(120, 2);
  }
  perfectDodge() {
    const sc = this.sc, s = this.spr;
    this.dodged = true; this.critT = this.S.leech ? 3.2 : 2.2; this.inv = Math.max(this.inv, 0.6);
    if (this.S.counter) counterSlash(sc);
    sc.registry.get('run').dodges = (sc.registry.get('run').dodges || 0) + 1;
    this.sp = Math.min(100, this.sp + 25); hud.sp(this.sp, this.S.skillCost);
    sc.slow(0.28, 0.75); sfx.parry(); sc.flash(70, 255, 240, 180);
    sc.fx('ring', s.x, s.y - 16, { tint: 0xfff0a0, scale: 1.2 }); sc.pSpirit.explode(16, s.x, s.y - 16);
    sc.popText(s.x, s.y - 44, '간파!', '#fff0a0');
  }
  fallBack(dmg) {
    if (this.dead || this.fallingBack) return;
    this.fallingBack = true;
    const s = this.spr, b = s.body;
    this.inv = 0; this.hurt(dmg, 0, true);
    this.sc.cameras.main.flash(120, 0, 0, 0);
    s.setPosition(this.safe.x, this.safe.y - 2); b.setVelocity(0, 0); b.setAllowGravity(true); this.state = 'move'; this.inv = 1.2;
    this.sc.time.delayedCall(50, () => { this.fallingBack = false; });
  }
  hurt(dmg, dir, pit = false) {
    if (this.dead) return false;
    if ((this.state === 'dash' || this.state === 'dashatk') && this.dt < 0.18 && !this.dodged && !pit) { this.perfectDodge(); return false; }
    if (this.inv > 0 && !pit) return false;
    if (Q.has('god')) dmg = 0;
    dmg = Math.round(dmg * this.S.armor);
    const sc = this.sc, b = this.spr.body;
    if (this.hp - dmg <= 0 && this.S.lastStand && !this.stood && !pit) { this.stood = true; dmg = this.hp - 1; sc.popText(this.spr.x, this.spr.y - 56, '버텼다!', '#ffd060'); sc.fx('ring', this.spr.x, this.spr.y - 20, { tint: 0xffd060, scale: 1.4 }); }
    this.hp -= dmg; hud.hp(this.hp, this.maxHp); sc.registry.get('run').hits++;
    sc.num(this.spr.x, this.spr.y - 40, dmg, 'r'); sfx.hurt();
    sc.combo = 0; hud.combo(0);
    this.inv = 1.0; this.critT = 0;
    sc.flash(80, 255, 60, 80); sc.shake(160, 3); sc.freeze(70);
    if (this.hp <= 0) { this.hp = 0; this.die(); return true; }
    if (!pit) { this.state = 'hurt'; this.dt = 0; b.setAllowGravity(true); b.setVelocity(dir * 150, -170); this.play('hurt', true); }
    return true;
  }
  die() {
    this.dead = true; this.state = 'dead'; this.spr.body.setAllowGravity(true); this.spr.body.setVelocity(-this.face * 80, -150);
    this.play('die', true); this.sc.slow(0.3, 0.9); this.sc.gameOver();
  }
}
const overlap2 = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
