// 월하검 — 잡몹: 여우 정령·푸른 여우·붉은 여우 대장 / 도깨비불 / 등롱 귀신 / 부적 요괴
import { FLOOR, ANCHOR, clamp, rnd, overlap } from './core.js';
import { sfx } from './audio.js';
import { initPosture, glint, clearPosture } from './combat.js';

export function spawnEnemy(sc, type, x, y) {
  if (type === 'wisp') return new Wisp(sc, x, y || 120);
  if (type === 'lamp') return new Lamp(sc, x, y || FLOOR);
  if (type === 'tal') return new Talisman(sc, x, y || 110);
  if (type === 'ogre') return new Ogre(sc, x, y || FLOOR);
  return new Fox(sc, x, y || FLOOR, type);
}
// 공통: 맞으면 하얗게 번쩍, 숫자, 불꽃
function hitFx(sc, e, x, y, dmg, opt) {
  sc.num(x, y, dmg, opt && opt.crit ? 'g' : '');
  e.spr.setTintFill(0xffffff); e.flashT = 0.07;
  sc.fx('spark', x + rnd(-5, 5), y + 10 + rnd(-4, 4), { angle: rnd(0, 90), scale: opt && opt.crit ? 1.6 : 1 });
  sc.pDot.explode(6, x, y + 10);
}

/* ---------------- 여우 ---------------- */
class Fox {
  constructor(sc, x, y, type) {
    this.sc = sc; this.type = type; this.blue = type === 'bfox'; this.elite = type === 'rfox';
    this.hp = this.maxHp = this.elite ? 130 : this.blue ? 42 : 32; this.face = -1; this.souls = this.elite ? 30 : this.blue ? 7 : 5;
    const A = ANCHOR.fox, k = this.elite ? 1.5 : 1;
    const s = this.spr = sc.enemyGroup.create(x, y, 'fox', 'idle_0');
    s.setOrigin(0.5, A.feet / A.h).setDepth(15).setScale(k);
    s.body.setSize(26, 15, false); s.body.setOffset(A.w / 2 - 13, A.feet - 15);
    s.body.setMaxVelocity(420, 600);
    this.baseTint = this.elite ? 0xff9a7a : this.blue ? 0x9fd8ff : null;
    if (this.baseTint) s.setTint(this.baseTint);
    if (this.blue) this.aura = sc.add.sprite(x, y, 'ff_b').play('ff_b').setBlendMode('ADD').setAlpha(0.55).setScale(1.6, 1).setDepth(14);
    if (this.elite) this.aura = sc.add.sprite(x, y, 'ff_r').play('ff_r').setBlendMode('ADD').setAlpha(0.5).setScale(2.6, 1.4).setDepth(14);
    s.play('fox_idle');
    this.shadow = sc.add.ellipse(x, y, 26 * k, 4, 0x000000, 0.4).setDepth(8);
    this.state = 'patrol'; this.t = rnd(0, 1); this.home = x; this.dir = Math.random() < 0.5 ? -1 : 1; this.cool = rnd(0.3, 1.0); this.chain = 0;
    if (this.elite) initPosture(this, 55, 12);
  }
  onBreak() { if (this.hb) this.hb.ttl = 0; this.state = 'broken'; this.t = 0; this.spr.body.setVelocityX(0); this.spr.play('fox_idle', true); }
  onRecover() { if (!this.dead) { this.state = 'chase'; this.cool = 0.5; } }
  hurtbox() { const b = this.spr.body; return { x: b.x - 2, y: b.y - 6, w: b.width + 4, h: b.height + 6 }; }
  update(dt) {
    if (this.gone) return;
    const s = this.spr, b = s.body, p = this.sc.player, sc = this.sc;
    if (this.aura) this.aura.setPosition(s.x, s.y - 4 * s.scaleY);
    if (this.shadow) this.shadow.setPosition(s.x, s.y).setVisible(!!(b.blocked.down || b.touching.down) && !this.dead);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) { s.clearTint(); if (this.baseTint) s.setTint(this.baseTint); } }
    if (this.dead) return;
    this.t += dt; this.cool -= dt;
    const dx = p.spr.x - s.x, adx = Math.abs(dx), dy = p.spr.y - s.y;
    const ground = b.blocked.down || b.touching.down;
    const spd = this.elite ? 96 : this.blue ? 96 : 80;
    switch (this.state) {
      case 'patrol':
        if (adx < (this.aggro ? 420 : 190) && Math.abs(dy) < 70 && !p.dead) { this.state = 'chase'; sfx.yelp(); break; }
        b.setVelocityX(this.dir * 34); this.face = this.dir; s.play('fox_walk', true);
        if (Math.abs(s.x - this.home) > 50) this.dir = Math.sign(this.home - s.x);
        if (b.blocked.left || b.blocked.right) this.dir *= -1;
        break;
      case 'chase':
        this.face = Math.sign(dx) || 1;
        b.setVelocityX(this.face * spd); s.play('fox_run', true);
        if (b.blocked.left || b.blocked.right) { if (ground) b.setVelocityY(-260); }
        if (this.cool <= 0 && adx < (this.elite ? 130 : this.blue ? 120 : 96) && ground) { this.crouch(); }
        else if (this.blue && this.cool <= 0 && adx > 120 && adx < 260 && ground) { this.state = 'cast'; this.t = 0; b.setVelocityX(0); s.play('fox_idle', true); }
        if (adx > 460 && !this.aggro) this.state = 'patrol';
        break;
      case 'crouch':
        b.setVelocityX(0); s.x += Math.sin(this.t * 80) * 0.4;
        if (this.t > (this.elite ? (this.chain ? 0.16 : 0.42) : this.blue ? 0.26 : 0.34)) {
          this.face = Math.sign(dx) || this.face;
          this.state = 'lunge'; this.t = 0; b.setVelocity(this.face * (this.elite ? 300 : this.blue ? 280 : 250), this.elite ? -120 : -150); s.play('fox_run', true);
          this.hb = sc.addHitbox({ rect: () => this.hurtbox(), dmg: this.elite ? 18 : this.blue ? 13 : 11, ttl: 0.5, hostile: true, hit: new Set(), dir: this.face });
          if (this.elite) sc.pEmber.explode(8, s.x, s.y - 8);
        }
        break;
      case 'lunge':
        if (this.elite && this.t > 0.05) sc.pEmber.explode(1, s.x, s.y - 6);
        if (this.t > 0.15 && ground) {
          if (this.hb) this.hb.ttl = 0;
          if (this.elite && this.chain < 2) { this.chain++; this.crouch(); break; }
          this.chain = 0; this.state = 'recover'; this.t = 0; this.cool = this.elite ? rnd(0.7, 1.1) : rnd(0.6, 1.2);
        }
        break;
      case 'recover':
        b.setVelocityX(b.velocity.x * 0.85); s.play('fox_idle', true);
        if (this.t > (this.elite ? 0.7 : 0.45)) this.state = 'chase';
        break;
      case 'cast':
        if (this.t > 0.4) {
          const ang = Math.atan2(p.spr.y - 20 - (s.y - 10), dx);
          sc.enemyShot(s.x, s.y - 10, ang, 130, 'orb_b', 0x4080ff, 10);
          sfx.fire(); this.state = 'recover'; this.t = 0; this.cool = rnd(1.2, 2.0);
        }
        break;
      case 'hurt':
        if (this.t > (this.launched ? 0.5 : 0.26) && ground) { this.state = 'chase'; this.launched = false; }
        break;
      case 'broken':
        b.setVelocityX(0); if (Math.random() < dt * 8) sc.fx('spark', s.x + rnd(-8, 8), s.y - 26 * s.scaleY, { tint: 0xffd060, scale: 0.6 });
        break;
    }
    if (this.state !== 'lunge' && this.state !== 'hurt' && this.state !== 'broken' && overlap(this.hurtbox(), p.hurtbox())) p.hurt(this.elite ? 10 : 6, Math.sign(dx) || 1);
    s.setFlipX(this.face < 0);
  }
  crouch() {
    const s = this.spr; this.state = 'crouch'; this.t = 0; s.body.setVelocityX(0); s.play('fox_idle', true);
    s.setTintFill(this.elite ? 0xff5040 : 0xffffff); this.flashT = 0.08; sfx.warn();
  }
  damage(dmg, kb, kind, opt = {}) {
    if (this.dead) return;
    const s = this.spr, sc = this.sc;
    this.hp -= dmg; hitFx(sc, this, s.x, s.y - 22 * s.scaleY, dmg, opt);
    if (this.hp <= 0) return this.die(kb);
    if (this.state === 'broken') return;
    const armor = this.elite && (this.state === 'lunge' || this.state === 'crouch');
    if (armor) return; // 대장은 덮치는 중엔 밀리지 않는다
    if (this.hb) this.hb.ttl = 0;
    this.state = 'hurt'; this.t = 0; this.chain = 0;
    const k = this.elite ? 0.4 : 1;
    if (opt.launch) { s.body.setVelocity((kb || 0) * 0.3 * k, opt.launch * k); this.launched = true; }
    else s.body.setVelocity((kb || 0) * k, -90 * k);
  }
  die(kb) {
    this.dead = true; const s = this.spr, sc = this.sc;
    if (this.hb) this.hb.ttl = 0;
    s.body.setVelocity((kb || 0) * 1.3, -160); s.body.checkCollision.none = true;
    sc.onKill(this);
    sc.time.delayedCall(240, () => {
      sc.pSpirit.explode(18, s.x, s.y - 10); sc.pEmber.explode(10, s.x, s.y - 10);
      sc.fx('ff_b', s.x, s.y - 12, { scale: 1.6, repeat: 0 });
      sfx.fire(); sc.dropSouls(s.x, s.y - 12, this.souls);
      if (Math.random() < (this.elite ? 1 : 0.3)) sc.dropHeal(s.x, s.y - 12);
      s.destroy(); this.aura && this.aura.destroy(); this.shadow && this.shadow.destroy(); this.gone = true;
    });
    sc.tweens.add({ targets: s, alpha: 0.3, duration: 230 });
  }
}

/* ---------------- 도깨비불 ---------------- */
class Wisp {
  constructor(sc, x, y) {
    this.sc = sc; this.hp = 14; this.t = rnd(0, 6); this.souls = 3;
    this.spr = sc.add.sprite(x, y, 'ff_b').play('ff_b').setDepth(16).setBlendMode('ADD').setScale(1.2);
    this.glow = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0x3a6cff).setScale(0.9).setDepth(15).setAlpha(0.6);
    this.vx = 0; this.vy = 0; this.state = 'drift';
  }
  hurtbox() { const s = this.spr; return { x: s.x - 7, y: s.y - 10, w: 14, h: 18 }; }
  update(dt) {
    if (this.gone || this.dead) return;
    const s = this.spr, p = this.sc.player; this.t += dt;
    const dx = p.spr.x - s.x, dy = p.spr.y - 22 - s.y, d = Math.hypot(dx, dy);
    if (this.state === 'drift') {
      const sp = d < 220 || this.aggro ? 52 : 0;
      this.vx += ((dx / (d || 1)) * sp - this.vx) * dt * 2; this.vy += ((dy / (d || 1)) * sp - this.vy) * dt * 2;
      s.x += this.vx * dt; s.y += this.vy * dt + Math.sin(this.t * 3) * 0.4;
      if (d < 28 && !p.dead) { this.state = 'prime'; this.pt = 0; sfx.warn(); }
    } else {
      this.pt += dt; s.setTint(Math.floor(this.pt * 16) % 2 ? 0xffffff : 0xff8080); s.setScale(1.2 + this.pt);
      if (this.pt > 0.45) this.explode();
    }
    this.glow.setPosition(s.x, s.y);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) s.clearTint(); }
  }
  explode() {
    const s = this.spr, sc = this.sc;
    sc.fx('ring', s.x, s.y, { tint: 0x7cc6ff, scale: 1.3 }); sc.pEmber.explode(14, s.x, s.y); sc.pSpirit.explode(14, s.x, s.y);
    sc.addHitbox({ rect: { x: s.x - 24, y: s.y - 24, w: 48, h: 48 }, dmg: 14, ttl: 0.1, hostile: true, hit: new Set() });
    sfx.boom(); sc.shake(120, 2); this.kill();
  }
  damage(dmg, kb, kind, opt = {}) {
    const s = this.spr, sc = this.sc; this.hp -= dmg; hitFx(sc, this, s.x, s.y - 14, dmg, opt);
    this.vx = (kb || 0) * 0.8; this.vy = (opt.launch || -40) * 0.5;
    if (this.hp <= 0) { sc.pSpirit.explode(16, s.x, s.y); sfx.fire(); sc.onKill(this); sc.dropSouls(s.x, s.y, this.souls); this.kill(); }
  }
  kill() { this.dead = true; this.spr.destroy(); this.glow.destroy(); this.gone = true; }
}

/* ---------------- 등롱 귀신: 깡충 다가와 불을 뿜는다 ---------------- */
class Lamp {
  constructor(sc, x, y) {
    this.sc = sc; this.hp = this.maxHp = 52; this.face = -1; this.souls = 9;
    const s = this.spr = sc.enemyGroup.create(x, y, 'props', 'near_lantern');
    s.setOrigin(0.5, 1).setScale(0.8).setDepth(15).setTint(0xffd0b0);
    s.body.setSize(16, 28, false); s.body.setOffset(s.frame.realWidth / 2 - 8, s.frame.realHeight - 28);
    this.eyeL = sc.add.rectangle(x, y, 2, 2, 0xff3020).setDepth(16); this.eyeR = sc.add.rectangle(x, y, 2, 2, 0xff3020).setDepth(16);
    this.glow = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0xff7030).setScale(0.8).setDepth(14).setAlpha(0.6);
    this.state = 'idle'; this.t = rnd(0, 0.6); this.cool = 0.6;
  }
  hurtbox() { const b = this.spr.body; return { x: b.x, y: b.y, w: b.width, h: b.height }; }
  update(dt) {
    if (this.gone) return;
    const s = this.spr, b = s.body, p = this.sc.player, sc = this.sc;
    const top = s.y - s.displayHeight;
    this.eyeL.setPosition(s.x - 3 + this.face, top + 13); this.eyeR.setPosition(s.x + 3 + this.face, top + 13);
    this.glow.setPosition(s.x, top + 14).setAlpha(0.45 + Math.sin(this.t * 10) * 0.1);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) s.setTint(0xffd0b0); }
    if (this.dead) return;
    this.t += dt; this.cool -= dt;
    const dx = p.spr.x - s.x, adx = Math.abs(dx), ground = b.blocked.down || b.touching.down;
    switch (this.state) {
      case 'idle':
        b.setVelocityX(b.velocity.x * 0.9);
        if (ground && this.t > 0.7 && adx < 260 && !p.dead) {
          this.face = Math.sign(dx) || 1; this.t = 0;
          if (adx < 80 && this.cool <= 0) { this.state = 'wind'; sfx.warn(); }
          else { b.setVelocity(this.face * 90, -190); sfx.land(); }
        }
        break;
      case 'wind':
        s.x += Math.sin(this.t * 90) * 0.6; s.setTintFill(Math.floor(this.t * 14) % 2 ? 0xff8040 : 0xffd0b0); this.flashT = 0.02;
        if (this.t > 0.5) { this.state = 'breathe'; this.t = 0; sfx.fire(); }
        break;
      case 'breathe':
        if (Math.floor(this.t / 0.06) !== Math.floor((this.t - dt) / 0.06)) {
          const f = sc.add.sprite(s.x + this.face * 8, top + 16, 'ff_r').play('ff_r').setBlendMode('ADD').setDepth(41).setScale(0.9).setAngle(this.face * 90);
          sc.tweens.add({ targets: f, x: f.x + this.face * 80, y: f.y + rnd(-6, 10), scale: 1.6, alpha: 0, duration: 420, onComplete: () => f.destroy() });
        }
        if (!this.hb) this.hb = sc.addHitbox({ rect: () => ({ x: this.face > 0 ? s.x + 6 : s.x - 86, y: top + 4, w: 80, h: 24 }), dmg: 12, ttl: 0.7, hostile: true, hit: new Set(), dir: this.face });
        if (this.t > 0.7) { this.hb = null; this.state = 'idle'; this.t = 0; this.cool = 1.4; }
        break;
      case 'hurt': if (this.t > 0.3 && ground) { this.state = 'idle'; this.t = 0.3; } break;
    }
    s.setFlipX(this.face < 0);
  }
  damage(dmg, kb, kind, opt = {}) {
    if (this.dead) return;
    const s = this.spr, sc = this.sc; this.hp -= dmg; hitFx(sc, this, s.x, s.y - 34, dmg, opt);
    if (this.hp <= 0) return this.die();
    if (this.state === 'breathe') return;
    if (this.hb) { this.hb.ttl = 0; this.hb = null; }
    this.state = 'hurt'; this.t = 0; s.body.setVelocity((kb || 0) * 0.8, opt.launch || -100);
  }
  die() {
    this.dead = true; const s = this.spr, sc = this.sc; sc.onKill(this);
    if (this.hb) this.hb.ttl = 0;
    sc.pEmber.explode(24, s.x, s.y - 20); sc.fx('ring', s.x, s.y - 20, { tint: 0xff9040 }); sfx.boom();
    sc.dropSouls(s.x, s.y - 20, this.souls); if (Math.random() < 0.4) sc.dropHeal(s.x, s.y - 20);
    sc.tweens.add({ targets: s, alpha: 0, angle: this.face * 40, duration: 300, onComplete: () => { s.destroy(); } });
    [this.eyeL, this.eyeR, this.glow].forEach(o => o.destroy()); this.gone = true;
  }
}

/* ---------------- 부적 요괴: 떠다니다 사라졌다 나타나 여우불 세 발 ---------------- */
class Talisman {
  constructor(sc, x, y) {
    this.sc = sc; this.hp = 26; this.souls = 7; this.t = rnd(0, 2); this.cool = rnd(1.2, 2.2); this.base = { x, y };
    this.spr = sc.add.sprite(x, y, 'tal').play('tal').setDepth(16);
    this.glow = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0xffd060).setScale(0.6).setDepth(15).setAlpha(0.4);
    this.vx = 0; this.vy = 0;
  }
  hurtbox() { const s = this.spr; return { x: s.x - 7, y: s.y - 13, w: 14, h: 26 }; }
  update(dt) {
    if (this.gone || this.dead) return;
    const s = this.spr, p = this.sc.player, sc = this.sc; this.t += dt; this.cool -= dt;
    const dx = p.spr.x - s.x, d = Math.abs(dx);
    if (d < 320 || this.aggro) {
      const want = p.spr.x - Math.sign(dx || 1) * 110, wy = p.spr.y - 70;
      this.vx += ((want - s.x) * 1.2 - this.vx) * dt * 2; this.vy += ((wy - s.y) * 1.2 - this.vy) * dt * 2;
      if (this.cool <= 0 && !p.dead) this.cast();
    }
    this.vx *= 0.98; s.x += this.vx * dt; s.y += this.vy * dt + Math.sin(this.t * 2.6) * 0.3;
    s.y = Math.max(s.y, -60); s.setFlipX(dx < 0);
    this.glow.setPosition(s.x, s.y);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) s.clearTint(); }
  }
  cast() {
    const s = this.spr, sc = this.sc, p = sc.player;
    this.cool = rnd(2.0, 2.8);
    sc.fx('ring', s.x, s.y, { tint: 0xffd060, scale: 0.6 }); sfx.warn(); s.setTintFill(0xff4040); this.flashT = 0.35;
    sc.time.delayedCall(380, () => {
      if (this.dead) return;
      const a = Math.atan2(p.spr.y - 18 - s.y, p.spr.x - s.x);
      for (const o of [-0.22, 0, 0.22]) sc.enemyShot(s.x, s.y, a + o, 120, 'orb_r', 0xff2050, 10);
      sfx.fire();
      sc.time.delayedCall(700, () => { // 자리 옮기기
        if (this.dead) return;
        sc.tweens.add({ targets: s, alpha: 0, duration: 150, onComplete: () => { if (this.dead) return; s.x = clamp(p.spr.x + rnd(-140, 140), 20, sc.st.width - 20); s.y = p.spr.y - rnd(60, 100); sc.tweens.add({ targets: s, alpha: 1, duration: 150 }); sfx.blink(); } });
      });
    });
  }
  damage(dmg, kb, kind, opt = {}) {
    const s = this.spr, sc = this.sc; this.hp -= dmg; hitFx(sc, this, s.x, s.y - 18, dmg, opt);
    this.vx = (kb || 0) * 1.2; this.vy = opt.launch ? opt.launch * 0.6 : -30;
    if (this.hp <= 0) {
      this.dead = true; sc.onKill(this);
      for (let i = 0; i < 10; i++) { const q = sc.add.rectangle(s.x + rnd(-5, 5), s.y + rnd(-10, 10), 3, 3, i % 3 ? 0xf2d070 : 0xc8202a).setDepth(30); sc.tweens.add({ targets: q, x: q.x + rnd(-40, 40), y: q.y + rnd(10, 50), angle: rnd(-300, 300), alpha: 0, duration: rnd(500, 900), onComplete: () => q.destroy() }); }
      sfx.fire(); sc.dropSouls(s.x, s.y, this.souls); s.destroy(); this.glow.destroy(); this.gone = true;
    }
  }
}

/* ---------------- 청도깨비 졸개: 무겁고 느리다. 하얀 내려치기는 합으로, 붉은 땅울림은 도약으로 ---------------- */
class Ogre {
  constructor(sc, x, y) {
    this.sc = sc; this.hp = this.maxHp = 170; this.face = -1; this.souls = 20;
    const A = ANCHOR.ogre;
    const s = this.spr = sc.enemyGroup.create(x, y, 'ogre', 'idle_0');
    s.setOrigin(0.5, A.feet / A.h).setDepth(15);
    s.body.setSize(28, 54, false); s.body.setOffset(A.w / 2 - 14, A.feet - 54); s.body.setMaxVelocity(300, 600);
    s.play('ogre_idle');
    this.shadow = sc.add.ellipse(x, y, 40, 5, 0x000000, 0.45).setDepth(8);
    this.state = 'patrol'; this.t = 0; this.cool = rnd(0.4, 1.0); this.home = x;
    initPosture(this, 70, 14);
  }
  hurtbox() { const b = this.spr.body; return { x: b.x - 3, y: b.y - 4, w: b.width + 6, h: b.height + 4 }; }
  play(a) { this.spr.play('ogre_' + a, true); }
  update(dt) {
    if (this.gone) return;
    const s = this.spr, b = s.body, p = this.sc.player, sc = this.sc;
    this.shadow.setPosition(s.x, s.y).setVisible(!this.dead);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) s.clearTint(); }
    if (this.dead) return;
    this.t += dt; this.cool -= dt;
    const dx = p.spr.x - s.x, adx = Math.abs(dx), dy = p.spr.y - s.y;
    switch (this.state) {
      case 'patrol':
        b.setVelocityX(0); this.play('idle');
        if ((adx < 230 || this.aggro) && Math.abs(dy) < 90 && !p.dead) { this.state = 'walk'; this.t = 0; }
        break;
      case 'walk':
        this.face = Math.sign(dx) || this.face;
        b.setVelocityX(this.face * 40); this.play('walk');
        if (b.blocked.left || b.blocked.right) b.setVelocityX(0);
        if (this.cool <= 0 && adx < 66 && Math.abs(dy) < 50) this.windup('smash');
        else if (this.cool <= 0 && adx > 90 && adx < 200 && Math.random() < dt * 1.2) this.windup('slam');
        break;
      case 'smash': {
        b.setVelocityX(0);
        if (!this.g1 && this.t > 0.12) { this.g1 = true; glint(sc, s.x + this.face * 10, s.y - 66); s.setTintFill(0xffffff); this.flashT = 0.07; }
        if (!this.fired && this.t > 0.56) {
          this.fired = true; sfx.thud(); sc.shake(140, 2.4);
          const f = this.face; sc.fx('puff', s.x + f * 40, s.y - 4, { blend: false, scale: 1.4 });
          sc.addHitbox({ rect: { x: f > 0 ? s.x + 2 : s.x - 66, y: s.y - 70, w: 64, h: 70 }, dmg: 18, ttl: 0.12, hostile: true, hit: new Set(), dir: f, parry: true, owner: this, postDmg: 30 });
        }
        if (this.t > 1.25) this.recover();
        break;
      }
      case 'slam': {
        b.setVelocityX(0);
        if (!this.g1 && this.t > 0.1) { this.g1 = true; glint(sc, s.x, s.y - 70, true); s.setTintFill(0xff4050); this.flashT = 0.08; }
        if (this.t > 0.3 && this.t < 0.6 && Math.random() < dt * 20) sc.pEmber.explode(2, s.x + rnd(-14, 14), s.y - rnd(10, 60));
        if (!this.fired && this.t > 0.66) {
          this.fired = true; sfx.boom(); sc.shake(260, 4.5); sc.pDot.explode(16, s.x, s.y - 2);
          sc.fx('ring', s.x, s.y - 4, { tint: 0x7ce8ff, scale: 1.6 });
          sc.addHitbox({ rect: { x: s.x - 50, y: s.y - 22, w: 100, h: 22 }, dmg: 16, ttl: 0.1, hostile: true, hit: new Set() });
          for (const d of [-1, 1]) {
            const w = sc.add.sprite(s.x + d * 26, FLOOR - 8, 'ff_b').play('ff_b').setDepth(41).setBlendMode('ADD').setScale(1.6, 1.3);
            sc.shot({ spr: w, vx: d * 175, vy: 0, r: 8, dmg: 13, life: 1.4, hostile: true, ghost: true });
          }
        }
        if (this.t > 1.5) this.recover();
        break;
      }
      case 'recover':
        b.setVelocityX(0); if (this.t > 0.55) { this.state = 'walk'; this.t = 0; }
        break;
      case 'stagger':
        b.setVelocityX(b.velocity.x * 0.85); if (this.t > 0.6) { this.state = 'walk'; this.t = 0; this.cool = rnd(0.5, 0.9); }
        break;
      case 'broken':
        b.setVelocityX(0); if (Math.random() < dt * 8) sc.fx('spark', s.x + rnd(-10, 10), s.y - 60, { tint: 0xffd060, scale: 0.7 });
        break;
    }
    if ((this.state === 'walk' || this.state === 'patrol') && overlap(this.hurtbox(), p.hurtbox())) p.hurt(8, Math.sign(dx) || 1);
    s.setFlipX(this.face < 0);
  }
  windup(kind) {
    this.state = kind; this.t = 0; this.fired = false; this.g1 = false; this.spr.body.setVelocityX(0);
    this.face = Math.sign(this.sc.player.spr.x - this.spr.x) || this.face; this.play(kind);
  }
  recover() { this.state = 'recover'; this.t = 0; this.cool = rnd(1.0, 1.8); this.play('idle'); }
  onClash(dir) { this.state = 'stagger'; this.t = 0; this.play('hurt'); this.spr.body.setVelocityX(dir * 120); this.spr.setTintFill(0xffffff); this.flashT = 0.08; }
  onBreak() { this.state = 'broken'; this.t = 0; this.play('hurt'); this.spr.anims.stopOnFrame(this.spr.anims.currentAnim.frames[2]); }
  onRecover() { if (!this.dead) { this.state = 'walk'; this.t = 0; this.cool = 0.6; } }
  damage(dmg, kb, kind, opt = {}) {
    if (this.dead) return;
    const s = this.spr, sc = this.sc;
    if (this.state === 'broken' && !opt.issen) dmg *= 1.2;
    this.hp -= dmg; hitFx(sc, this, s.x, s.y - 50, dmg, opt);
    if (this.hp <= 0) return this.die(kb);
    // 무겁다: 공격 중엔 꿈쩍도 않고, 평소엔 살짝 밀린다
    if (this.state === 'walk' || this.state === 'patrol' || this.state === 'recover') { s.body.setVelocityX((kb || 0) * 0.25); if (this.state === 'patrol') { this.state = 'walk'; this.t = 0; } }
  }
  die(kb) {
    this.dead = true; const s = this.spr, sc = this.sc;
    s.body.setVelocity((kb || 0) * 0.5, -80); s.body.checkCollision.none = true; s.body.setAllowGravity(false);
    clearPosture(this); sc.onKill(this); this.play('hurt');
    sc.tweens.add({ targets: s, angle: -this.face * 80, y: s.y + 6, alpha: 0.2, duration: 520, ease: 'Quad.easeIn' });
    sc.time.delayedCall(520, () => {
      sc.pSpirit.explode(24, s.x, s.y - 20); sc.fx('ff_b', s.x, s.y - 20, { scale: 2.2, repeat: 0 }); sfx.boom(); sc.shake(160, 2.5);
      sc.dropSouls(s.x, s.y - 20, this.souls); if (Math.random() < 0.6) sc.dropHeal(s.x, s.y - 20);
      s.destroy(); this.shadow.destroy(); this.gone = true;
    });
  }
}
