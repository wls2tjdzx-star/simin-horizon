// 월하검 — 보스: 구미호 여제 월희
import { FLOOR, ANCHOR, clamp, rnd, hud } from './core.js';
import { sfx, playMusic, stopMusic } from './audio.js';
import { initPosture, glint } from './combat.js';

export class Boss {
  constructor(sc, x, y) {
    this.sc = sc; this.maxHp = 1100; this.hp = this.maxHp; this.phase = 1; this.face = -1; this.inv = true;
    const A = ANCHOR.boss;
    this.spr = sc.add.sprite(x, y - 120, 'boss', 'idle_0').setOrigin(0.5, A.feet / A.h).setDepth(18).play('boss_float');
    this.h = A.feet * 0.8;
    this.aura = sc.add.image(x, y, 'halo').setBlendMode('ADD').setTint(0xff6a8a).setScale(0.55).setDepth(17).setAlpha(0.35);
    if (this.spr.postFX) this.glowFx = this.spr.postFX.addGlow(0xff6a8a, 2, 0, false, 0.1, 6);
    this.tails = []; this.tailGrow = 0; this.tailSpread = 1; this.tailAim = null;
    this.home = { x, y: FLOOR }; this.wait = 0; this.co = this.intro(); this.t = 0; this.last = '';
    this.shadow = sc.add.ellipse(x, FLOOR + 1, 40, 6, 0x000000, 0.4).setDepth(7);
    this.facePlayer = true; this.dazed = false;
    initPosture(this, 150, 9, { boss: true });
  }
  // 기세가 무너지면 땅에 내려앉아 무릎 꿇는다 → 일섬 기회
  onBreak() {
    const sc = this.sc, s = this.spr;
    sc.tweens.killTweensOf(s); this.tailAim = null; this.tailReach = 1; this.facePlayer = true; this.dazed = false; s.anims.resume();
    this.co = this.brokenCo(); this.wait = 0;
  }
  *brokenCo() {
    const sc = this.sc, s = this.spr;
    this.play('hurt'); sc.tweens.add({ targets: s, y: FLOOR - 2, duration: 200, ease: 'Quad.easeIn' }); s.setAlpha(1);
    while (this.broken || this.sc.finishing) yield 0.1;
    this.play('float'); yield 0.5;
  }
  onClash(dir) {
    const sc = this.sc, s = this.spr;
    sc.tweens.add({ targets: s, x: clamp(s.x + dir * 26, 30, sc.st.width - 30), duration: 160, ease: 'Quad.easeOut' });
    s.setTintFill(0xffffff); this.flashT = 0.08; s.anims.resume();
  }
  hittable() { return !this.inv && !this.dead && this.spr.alpha > 0.5; }
  hurtbox() { const s = this.spr; return { x: s.x - 14, y: s.y - this.h, w: 28, h: this.h }; }
  play(a) { this.spr.play('boss_' + a, true); }
  update(dt) {
    const s = this.spr, sc = this.sc, p = sc.player;
    this.t += dt;
    if (!this.dead) {
      if (this.co) {
        if (this.wait > 0) this.wait -= dt;
        while (this.wait <= 0 && this.co) { const r = this.co.next(); if (r.done) { this.co = this.pick(); } else this.wait = r.value; }
      }
      if (this.facePlayer) this.face = Math.sign(p.spr.x - s.x) || this.face;
      s.setFlipX(this.face > 0); // 원본은 왼쪽을 봄
    }
    this.aura.setPosition(s.x, s.y - this.h * 0.55).setAlpha(this.spr.alpha * (0.3 + Math.sin(this.t * 3) * 0.08));
    this.shadow.setPosition(s.x, FLOOR + 1).setScale(clamp(1 - (FLOOR - s.y) / 160, 0.3, 1), 1).setAlpha(0.4 * s.alpha);
    if (this.dazed && Math.random() < dt * 10) sc.fx('spark', s.x + rnd(-14, 14), s.y - this.h - 4, { tint: 0xfff0a0, scale: 0.6 });
    this.updateTails(dt);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) s.clearTint(); }
  }
  pick() {
    const P1 = ['fan', 'blink', 'pillars', 'fan', 'blink', 'summon'], P2 = ['sweep', 'spiral', 'stabs', 'blink2', 'fan7', 'clones', 'pillars'];
    const pool = (this.phase === 1 ? P1 : P2).filter(n => n !== this.last && !(n === 'summon' && this.sc.enemies.filter(e => !e.dead).length > 1));
    const n = pool[Math.floor(Math.random() * pool.length)]; this.last = n;
    return this[n]();
  }
  moveTo(x, y, sec, ease = 'Sine.easeInOut') { this.sc.tweens.add({ targets: this.spr, x, y, duration: sec * 1000, ease }); }
  telegraph(col = 0xff4060) { this.spr.setTintFill(col); this.flashT = 0.08; this.sc.fx('ring', this.spr.x, this.spr.y - this.h * 0.6, { tint: col, scale: 0.8 }); sfx.warn(); }
  *intro() {
    const sc = this.sc, s = this.spr;
    s.setAlpha(0); sc.tweens.add({ targets: s, alpha: 1, duration: 900 });
    this.moveTo(this.home.x, FLOOR - 26, 1.6, 'Cubic.easeOut');
    for (let i = 0; i < 6; i++) { sc.pPetal.explode(10, s.x + rnd(-30, 30), s.y - rnd(0, 60)); yield 0.2; }
    this.play('raise'); yield 0.5; sfx.roar(); sc.shake(600, 3); sc.flash(160, 255, 140, 170);
    hud.boss(true, 1); yield 1.2; this.play('float'); this.inv = false; yield 0.4;
  }
  // 큰 기술 뒤 빈틈: 땅에 내려앉아 비틀거린다 (피해 ×1.5)
  *daze(sec) {
    const sc = this.sc, s = this.spr;
    this.play('hurt'); sc.tweens.add({ targets: s, y: FLOOR - 2, duration: 220, ease: 'Quad.easeIn' });
    yield 0.22; sc.shake(80, 1.5); sc.fx('puff', s.x, FLOOR - 4, { blend: false, scale: 1.4 });
    this.dazed = true; sc.popText(s.x, s.y - this.h - 10, '빈틈!', '#fff0a0');
    yield sec; this.dazed = false; this.play('float');
  }
  *glide() {
    const p = this.sc.player, side = p.spr.x < this.sc.st.width / 2 ? 1 : -1;
    const tx = clamp(p.spr.x + side * rnd(90, 150), 40, this.sc.st.width - 40);
    this.play('float'); this.moveTo(tx, FLOOR - rnd(18, 50), 0.8); yield 0.85;
  }
  *fan(n = 5, vol = 2) {
    yield* this.glide();
    this.play('cast'); this.telegraph(); yield 0.5;
    for (let v = 0; v < vol; v++) { this.fireFan(n + v, 120 + v * 15); this.play('shoot'); yield 0.45; }
    this.play('float'); yield 0.6;
  }
  *fan7() { yield* this.fan(7, 3); }
  fireFan(n, spd, sx, sy) {
    const s = this.spr, p = this.sc.player; sx = sx ?? s.x + this.face * 10; sy = sy ?? s.y - this.h * 0.6;
    const base = Math.atan2(p.spr.y - 20 - sy, p.spr.x - sx), spread = 0.16;
    for (let i = 0; i < n; i++) this.orb(sx, sy, base + (i - (n - 1) / 2) * spread, spd);
    sfx.fire();
  }
  orb(x, y, ang, spd, life = 4) { return this.sc.enemyShot(x, y, ang, spd, 'orb_r', 0xff2050, 12, life); }
  *blink(times = 1) {
    const sc = this.sc, s = this.spr;
    for (let k = 0; k < times; k++) {
      sfx.blink(); sc.pPetal.explode(26, s.x, s.y - 30); this.inv = true;
      sc.tweens.add({ targets: s, alpha: 0, duration: 180 }); yield 0.45;
      const p = sc.player, side = p.face > 0 ? -1 : 1;
      s.x = clamp(p.spr.x + side * 46, 30, sc.st.width - 30); s.y = FLOOR - 4; this.face = -side;
      sc.pPetal.explode(20, s.x, s.y - 30); sc.tweens.add({ targets: s, alpha: 1, duration: 120 }); this.inv = false;
      this.facePlayer = false; this.play('claw'); s.anims.pause(); this.telegraph(0xffffff); glint(sc, s.x + this.face * 20, s.y - this.h * 0.8); yield this.phase === 1 ? 0.5 : 0.36;
      s.anims.resume(); sfx.swing(3);
      const f = this.face, x = s.x;
      sc.fx('claw', x + f * 34, s.y - 34, { flip: f < 0 });
      sc.addHitbox({ rect: { x: f > 0 ? x : x - 74, y: s.y - 60, w: 74, h: 60 }, dmg: 18, ttl: 0.14, hostile: true, hit: new Set(), dir: f, parry: true, owner: this, postDmg: 34 });
      sc.shake(120, 2); yield 0.4; this.facePlayer = true;
    }
    yield* this.daze(this.phase === 1 ? 1.3 : 0.9);
    yield 0.2;
  }
  *blink2() { yield* this.blink(2); }
  *pillars(n) {
    yield* this.glide();
    const sc = this.sc, p = sc.player; n = n || (this.phase === 1 ? 4 : 6);
    this.play('raise'); this.telegraph(0x9ad8ff); yield 0.35;
    const xs = [p.spr.x]; for (let i = 1; i < n; i++) xs.push(clamp(p.spr.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rnd(52, 70), 16, sc.st.width - 16));
    xs.forEach((x, i) => this.pillar(x, 0.75 + i * 0.12));
    yield 1.4; this.play('float'); yield 0.4;
  }
  pillar(x, delay, red = false) {
    const sc = this.sc;
    const w = sc.add.image(x, FLOOR, 'warn').setDepth(8).setTint(red ? 0xff3050 : 0x9ad8ff).setAlpha(0.9);
    sc.tweens.add({ targets: w, alpha: 0.3, duration: 120, yoyo: true, repeat: -1 });
    sc.time.delayedCall(delay * 1000, () => {
      w.destroy();
      const pl = sc.add.sprite(x, FLOOR + 2, 'pillar').setOrigin(0.5, 1).setDepth(43).setBlendMode('ADD').play('pillar');
      if (red) pl.setTint(0xff6a7a);
      sc.tweens.add({ targets: pl, scaleX: { from: 0.2, to: 1 }, duration: 80 });
      sc.tweens.add({ targets: pl, alpha: 0, scaleX: 0.2, delay: 260, duration: 220, onComplete: () => pl.destroy() });
      sc.addHitbox({ rect: { x: x - 11, y: FLOOR - 230, w: 22, h: 232 }, dmg: 16, ttl: 0.25, hostile: true, hit: new Set() });
      sc.pDot.explode(10, x, FLOOR - 4); sc.shake(100, 2); sfx.pillar();
    });
  }
  *summon() {
    yield* this.glide();
    const sc = this.sc; this.play('raise'); this.telegraph(0xffb0c8); yield 0.5;
    for (const dx of [-70, 70]) { const x = clamp(this.spr.x + dx, 30, sc.st.width - 30); sc.pPetal.explode(16, x, FLOOR - 14); sc.fx('ring', x, FLOOR - 14, { tint: 0xff9ab0 }); const e = sc.spawn(this.phase === 1 ? 'fox' : 'bfox', x, FLOOR); e.aggro = true; }
    sfx.yelp(); yield 1.0; this.play('float'); yield 0.4;
  }
  damage(dmg, kb, kind, opt = {}) {
    if (!this.hittable() && !opt.issen) return;
    const s = this.spr, sc = this.sc;
    if (this.dazed) dmg *= 1.5;
    this.hp -= dmg; sc.num(s.x + rnd(-8, 8), s.y - this.h - 4, dmg, opt.crit || this.dazed || kind === 'skill' ? 'g' : '');
    s.setTintFill(0xffffff); this.flashT = 0.06;
    sc.fx('spark', s.x + rnd(-10, 10), s.y - this.h * rnd(0.3, 0.8), { angle: rnd(0, 90), scale: opt.crit ? 1.8 : 1.2 });
    sc.pDot.explode(8, s.x, s.y - this.h * 0.5);
    hud.boss(true, this.hp / this.maxHp);
    if (this.phase === 1 && this.hp <= this.maxHp * 0.5) { this.phase = 2; this.dazed = false; this.brokenT = 0; this.co = this.transform(); this.wait = 0; sc.tweens.killTweensOf(s); }
    if (this.hp <= 0) this.die();
  }
  *transform() {
    const sc = this.sc, s = this.spr, L = sc.bg;
    this.inv = true; this.facePlayer = true;
    sc.shots.forEach(o => o.life = 0);
    this.play('raise'); this.moveTo(sc.st.width / 2, FLOOR - 70, 1.0, 'Cubic.easeOut'); yield 1.0;
    stopMusic(); sfx.roar(); sc.slow(0.5, 1.2);
    sc.flash(400, 255, 255, 255); sc.shake(1400, 4);
    sc.tweens.add({ targets: [L.skyRed, L.moonRed, L.cl1r], alpha: 1, duration: 1600 });
    sc.tweens.add({ targets: [L.moon, L.stars], alpha: 0, duration: 1600 });
    L.halo.setTint(0xff4a5a); L.mist1.setTexture('mist_red'); L.mist2.setTexture('mist_red');
    if (this.glowFx) this.glowFx.color = 0xff3050;
    this.aura.setTint(0xff3050).setScale(0.8);
    for (let i = 0; i < 9; i++) this.tails.push({ segs: [], ph: rnd(0, 6) });
    sc.tweens.add({ targets: this, tailGrow: 1, duration: 1800, ease: 'Back.easeOut' });
    const p = sc.player; p.spr.body.setVelocity(Math.sign(p.spr.x - s.x) * 260, -200);
    sc.fx('ring', s.x, s.y - 30, { tint: 0xff6a7a, scale: 3 });
    for (let i = 0; i < 8; i++) { sc.pEmber.explode(14, s.x + rnd(-60, 60), s.y - rnd(0, 80)); yield 0.18; }
    hud.banner('아홉 꼬리가 깨어난다', '구미 九尾', true);
    playMusic('boss2'); yield 0.8; this.inv = false; this.play('float'); yield 0.3;
  }
  updateTails() {
    if (!this.tails.length) return;
    const s = this.spr, sc = this.sc, n = 9, segN = 10;
    const bx = s.x - this.face * 6, by = s.y - this.h * 0.38;
    this.tails.forEach((tl, i) => {
      while (tl.segs.length < segN) tl.segs.push(sc.add.image(bx, by, 'tail').setDepth(17).setBlendMode(tl.segs.length > 6 ? 'ADD' : 'NORMAL'));
      const u = (i / (n - 1)) - 0.5;
      let ang = -Math.PI / 2 - this.face * 0.6 + u * 2.4 * this.tailSpread;
      if (this.tailAim) ang = this.tailAim(i, ang);
      let x = bx, y = by;
      tl.segs.forEach((sg, k) => {
        const kk = k / segN;
        const a = ang + Math.sin(this.t * 2.4 + tl.ph + k * 0.55) * 0.28 * kk + (this.tailAim ? 0 : u * kk * 0.7);
        const step = 5.6 * this.tailGrow * (this.tailReach || 1);
        x += Math.cos(a) * step; y += Math.sin(a) * step;
        sg.setPosition(x, y).setScale((1 - kk * 0.55) * (0.4 + 0.6 * this.tailGrow)).setAlpha(this.spr.alpha);
      });
    });
  }
  *sweep() {
    const sc = this.sc, s = this.spr, w = sc.st.width;
    const fromLeft = s.x > w / 2;
    this.play('float'); this.moveTo(fromLeft ? 40 : w - 40, FLOOR - 40, 0.7); yield 0.75;
    this.face = fromLeft ? 1 : -1; this.facePlayer = false;
    this.play('raise'); this.telegraph(0xff8040);
    const line = sc.add.rectangle(0, FLOOR - 3, w, 3, 0xff4030, 0.7).setOrigin(0, 0).setDepth(9);
    sc.tweens.add({ targets: line, alpha: 0.15, duration: 100, yoyo: true, repeat: 5 });
    this.tailAim = (i) => (fromLeft ? 0.25 : Math.PI - 0.25) + (i - 4) * 0.04; this.tailReach = 1.8;
    yield 0.7; line.destroy();
    sfx.roar();
    const dir = fromLeft ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const f = sc.add.sprite(fromLeft ? -10 : w + 10, FLOOR, 'ff_r').play('ff_r').setOrigin(0.5, 1).setScale(2.4, 1.6).setDepth(43).setBlendMode('ADD');
      sc.tweens.add({ targets: f, x: fromLeft ? w + 40 : -40, duration: (w + 50) / 250 * 1000, onComplete: () => f.destroy() });
      sc.addHitbox({ rect: () => ({ x: f.x - 14, y: FLOOR - 22, w: 28, h: 22 }), dmg: 15, ttl: 2.4, hostile: true, hit: new Set(), dir });
      sc.time.addEvent({ delay: 50, repeat: 40, callback: () => f.active && sc.pEmber.explode(2, f.x, FLOOR - 6) });
      yield 0.12;
    }
    yield 1.4; this.tailAim = null; this.tailReach = 1; this.facePlayer = true;
    yield* this.daze(1.1);
  }
  *spiral() {
    const sc = this.sc, s = this.spr;
    this.play('float'); this.moveTo(sc.st.width / 2, FLOOR - 92, 0.8); yield 0.85;
    this.play('cast'); this.telegraph(0xff3050); this.tailSpread = 1.5; yield 0.4;
    let a = 0;
    for (let i = 0; i < 26; i++) {
      for (let arm = 0; arm < 3; arm++) this.orb(s.x, s.y - this.h * 0.55, a + arm * Math.PI * 2 / 3, 86, 5);
      a += 0.27; if (i % 3 === 0) sfx.fire(); yield 0.1;
    }
    this.tailSpread = 1; this.play('float'); yield 0.6;
  }
  *stabs() {
    const sc = this.sc, p = sc.player; yield* this.glide();
    this.play('raise'); this.telegraph(0xff5060); this.tailReach = 1.4; yield 0.3;
    for (let i = 0; i < 6; i++) { const x = clamp(p.spr.x + rnd(-24, 24), 16, sc.st.width - 16); this.pillar(x, 0.55, true); yield 0.3; }
    yield 0.8; this.tailReach = 1; this.play('float'); yield 0.4;
  }
  // 분신: 양옆에 환영이 나타나 여우불을 쏘고, 그 사이 진짜가 뒤로 파고든다
  *clones() {
    const sc = this.sc, p = sc.player, s = this.spr, w = sc.st.width;
    this.play('raise'); this.telegraph(0xff80c0); yield 0.35;
    const ghosts = [-110, 110].map(dx => {
      const g = sc.add.sprite(clamp(p.spr.x + dx, 30, w - 30), FLOOR - 40, 'boss', 'idle_0').setOrigin(s.originX, s.originY).setDepth(18).setTint(0xff70b0).setAlpha(0).setBlendMode('ADD').play('boss_cast');
      g.setFlipX(g.x < p.spr.x); sc.tweens.add({ targets: g, alpha: 0.75, duration: 250 }); sc.pPetal.explode(14, g.x, g.y - 30); return g;
    });
    sfx.blink(); yield 0.7;
    for (let v = 0; v < 2; v++) { ghosts.forEach(g => this.fireFan(4, 115, g.x, g.y - this.h * 0.6)); yield 0.55; }
    ghosts.forEach(g => sc.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() }));
    yield* this.blink(1);
  }
  die() {
    if (this.dead) return; this.dead = true; this.inv = true;
    const sc = this.sc, s = this.spr;
    hud.boss(true, 0); sc.shots.forEach(o => o.hostile && (o.life = 0));
    sc.enemies.forEach(e => !e.dead && e.damage(999, 0));
    sc.tweens.killTweensOf(s); this.co = null; this.play('hurt');
    sc.slow(0.25, 1.6); sc.flash(300, 255, 255, 255); sfx.roar(); stopMusic();
    let k = 0;
    sc.time.addEvent({ delay: 140, repeat: 14, callback: () => {
      k++; sc.fx('spark', s.x + rnd(-20, 20), s.y - rnd(10, this.h), { scale: rnd(1, 2) }); sc.pEmber.explode(10, s.x, s.y - this.h / 2); sc.pPetal.explode(10, s.x, s.y - this.h / 2); sc.shake(100, 2);
      if (k % 4 === 0) sfx.boom();
    } });
    sc.time.delayedCall(2200, () => {
      sc.flash(600, 255, 240, 230); sfx.boom();
      sc.pPetal.explode(80, s.x, s.y - this.h / 2); sc.pSpirit.explode(60, s.x, s.y - this.h / 2);
      sc.dropSouls(s.x, s.y - this.h / 2, 120);
      sc.tweens.add({ targets: [s, this.aura, this.shadow], alpha: 0, duration: 900 });
      this.tails.forEach(t => t.segs.forEach(sg => sc.tweens.add({ targets: sg, alpha: 0, y: sg.y - rnd(20, 60), x: sg.x + rnd(-40, 40), duration: rnd(600, 1400) })));
      sc.tweens.add({ targets: [sc.bg.skyRed, sc.bg.moonRed, sc.bg.cl1r], alpha: 0, duration: 2500 });
      sc.tweens.add({ targets: [sc.bg.moon, sc.bg.stars], alpha: 1, duration: 2500 });
      sc.bg.halo.setTint(0xb8c0ff);
      hud.boss(false); sc.ending = true;
      sc.victory();
    });
  }
}
