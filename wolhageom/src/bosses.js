// 월하검 — 장수 보스: 1장 끝 도깨비 장수 두두리, 2장 끝 저승 검귀 흑립
// 둘 다 Meshy로 만든 3D 캐릭터를 도트로 렌더한 아틀라스(dok, rep)를 쓴다. 원본은 오른쪽을 본다.
import { FLOOR, ANCHOR, clamp, rnd, hud } from './core.js';
import { sfx, stopMusic } from './audio.js';
import { initPosture, glint } from './combat.js';

class Warlord {
  constructor(sc, x, key, cfg) {
    this.sc = sc; this.key = key; this.cfg = cfg; this.maxHp = cfg.hp; this.hp = this.maxHp; this.phase = 1; this.face = -1; this.inv = true;
    const A = ANCHOR[key];
    this.spr = sc.add.sprite(x, FLOOR, key, 'idle_0').setOrigin(0.5, A.feet / A.h).setDepth(18);
    this.w = cfg.w; this.h = cfg.h; this.vx = 0; this.yOff = 0;
    this.shadow = sc.add.ellipse(x, FLOOR + 1, cfg.w * 1.6, 6, 0x000000, 0.45).setDepth(7);
    this.aura = sc.add.image(x, FLOOR, 'halo').setBlendMode('ADD').setTint(cfg.aura).setScale(0.4).setDepth(17).setAlpha(0);
    initPosture(this, cfg.post, cfg.regen, { boss: true });
    this.co = this.intro(); this.wait = 0; this.t = 0; this.last = ''; this.facePlayer = true; this.hits = [];
  }
  hittable() { return !this.inv && !this.dead && this.spr.alpha > 0.5; }
  hurtbox() { const s = this.spr; return { x: s.x - this.w / 2, y: s.y - this.h, w: this.w, h: this.h }; }
  play(a, keep = false) { this.spr.play(this.key + '_' + a, keep); }
  update(dt) {
    const s = this.spr, sc = this.sc, p = sc.player;
    this.t += dt;
    if (!this.dead) {
      if (this.co) {
        if (this.wait > 0) this.wait -= dt;
        while (this.wait <= 0 && this.co) { const r = this.co.next(); if (r.done) this.co = this.pick(); else this.wait = r.value; }
      }
      if (this.vx) { s.x = clamp(s.x + this.vx * dt, 18, sc.st.width - 18); if (this.vxDecay) this.vx *= Math.pow(this.vxDecay, dt * 60); if (Math.abs(this.vx) < 4) this.vx = 0; }
      if (this.facePlayer && !this.broken) this.face = Math.sign(p.spr.x - s.x) || this.face;
      s.setFlipX(this.face < 0);
    }
    this.shadow.setPosition(s.x, FLOOR + 1).setScale(clamp(1 - (FLOOR - s.y) / 140, 0.3, 1), 1).setAlpha(0.45 * s.alpha);
    this.aura.setPosition(s.x, s.y - this.h * 0.5);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) { s.clearTint(); if (this.tint) s.setTint(this.tint); } }
    if (this.broken && Math.random() < dt * 10) sc.fx('spark', s.x + rnd(-12, 12), s.y - this.h - 4, { tint: 0xffd060, scale: 0.6 });
  }
  pick() {
    const pool = (this.phase === 1 ? this.P1 : this.P2).filter(n => n !== this.last);
    const n = pool[Math.floor(Math.random() * pool.length)]; this.last = n;
    return this[n]();
  }
  // 하얀 별빛 = 합으로 받아칠 수 있다 / 붉은 危 = 피해야 한다
  warn(red, dy = 0.95) { const s = this.spr; glint(this.sc, s.x + this.face * this.w * 0.7, s.y - this.h * dy, red); s.setTintFill(red ? 0xff3040 : 0xffffff); this.flashT = 0.07; }
  strike(rect, dmg, post, extra = {}) { return this.sc.addHitbox({ rect, dmg, ttl: extra.ttl || 0.13, hostile: true, hit: new Set(), dir: this.face, parry: post > 0, owner: this, postDmg: post, ...extra }); }
  front(w, h, back = 4, up = 0) { const s = this.spr, f = this.face; return { x: f > 0 ? s.x - back : s.x + back - w, y: s.y - h - up, w, h }; }
  *idle(sec) { this.play('idle', true); yield sec; }
  *intro() {
    const sc = this.sc, s = this.spr;
    s.setAlpha(0); sc.tweens.add({ targets: s, alpha: 1, duration: 700 });
    yield* this.entrance();
    hud.boss(true, 1); hud.posture(0); this.inv = false; yield 0.3;
  }
  onBreak() {
    this.sc.tweens.killTweensOf(this.spr); this.vx = 0; this.spr.y = FLOOR; this.spr.anims.resume(); this.cleanup && this.cleanup();
    this.co = this.brokenCo(); this.wait = 0;
  }
  *brokenCo() {
    this.play('hurt'); this.spr.anims.stopOnFrame(this.spr.anims.currentAnim.frames[2]);
    while (this.broken || this.sc.finishing) yield 0.1;
    this.play('idle'); yield 0.45;
  }
  onClash(dir) {
    const s = this.spr; this.vx = dir * 120; this.vxDecay = 0.86; s.setTintFill(0xffffff); this.flashT = 0.08; s.anims.resume();
    this.clashCount = (this.clashCount || 0) + 1;
  }
  damage(dmg, kb, kind, opt = {}) {
    if (!this.hittable() && !opt.issen) return;
    const s = this.spr, sc = this.sc;
    if (this.broken && !opt.issen) dmg *= 1.3;
    if (this.dazed) dmg *= 1.4;
    dmg = Math.round(dmg);
    this.hp -= dmg; sc.num(s.x + rnd(-8, 8), s.y - this.h - 6, dmg, opt.crit || this.dazed || opt.issen || kind === 'skill' ? 'g' : '');
    s.setTintFill(0xffffff); this.flashT = 0.06;
    sc.fx('spark', s.x + rnd(-8, 8), s.y - this.h * rnd(0.3, 0.8), { angle: rnd(0, 90), scale: opt.crit ? 1.8 : 1.2 });
    sc.pDot.explode(8, s.x, s.y - this.h * 0.5);
    hud.boss(true, this.hp / this.maxHp);
    if (this.hp <= 0) return this.die();
    if (this.phase === 1 && this.hp <= this.maxHp * 0.5) { this.phase = 2; this.brokenT = 0; this.dazed = false; this.vx = 0; sc.tweens.killTweensOf(s); s.y = FLOOR; this.cleanup && this.cleanup(); this.co = this.enrage(); this.wait = 0; }
  }
  *daze(sec) {
    const sc = this.sc, s = this.spr;
    this.play('hurt'); this.dazed = true; sc.popText(s.x, s.y - this.h - 12, '빈틈!', '#fff0a0');
    yield sec; this.dazed = false; this.play('idle');
  }
  die() {
    if (this.dead) return; this.dead = true; this.inv = true; this.co = null; this.vx = 0;
    const sc = this.sc, s = this.spr;
    this.cleanup && this.cleanup();
    hud.boss(true, 0); hud.fin(false); sc.shots.forEach(o => o.hostile && (o.life = 0));
    sc.hitboxes.forEach(h => h.hostile && (h.ttl = 0));
    sc.enemies.forEach(e => !e.dead && e.damage(999, 0));
    sc.tweens.killTweensOf(s); s.y = FLOOR; s.setAlpha(1); s.clearTint();
    if (this.finMark) { this.finMark.destroy(); this.finMark = null; }
    this.play('die'); sc.slow(0.3, 1.4); sc.flash(260, 255, 255, 255); sfx.roar(); stopMusic();
    let k = 0;
    sc.time.addEvent({ delay: 150, repeat: 10, callback: () => { k++; sc.fx('spark', s.x + rnd(-16, 16), s.y - rnd(6, this.h), { scale: rnd(1, 1.8) }); sc.pEmber.explode(8, s.x, s.y - this.h / 2); sc.shake(90, 2); if (k % 4 === 0) sfx.boom(); } });
    sc.time.delayedCall(1900, () => {
      sc.flash(400, 255, 240, 230); sfx.boom();
      sc.pSpirit.explode(50, s.x, s.y - this.h / 2); sc.pPetal.explode(40, s.x, s.y - this.h / 2);
      sc.dropSouls(s.x, s.y - this.h / 2, this.cfg.souls);
      sc.tweens.add({ targets: [s, this.aura, this.shadow], alpha: 0, duration: 1000 });
      sc.bossDown(this.cfg.name);
    });
  }
}

/* ================= 1장 장수: 도깨비 장수 두두리 ================= */
// 무거운 방망이. 하얀 내려치기는 합으로 받아치고, 붉은 땅울림·도약 찍기·돌진은 뛰거나 질풍으로 피한다.
export class DokBoss extends Warlord {
  constructor(sc, x) {
    super(sc, x, 'dok', { hp: 1250, post: 140, regen: 11, w: 34, h: 62, aura: 0xff6a3a, souls: 70, name: '도깨비 장수 두두리' });
    this.P1 = ['swing', 'swing', 'slam', 'leap', 'fire', 'swing'];
    this.P2 = ['swing', 'slam', 'leap', 'charge', 'gold', 'fire', 'swing'];
  }
  *entrance() {
    const sc = this.sc, s = this.spr;
    s.y = FLOOR - 160; this.play('drop');
    sc.tweens.add({ targets: s, y: FLOOR, duration: 500, ease: 'Quad.easeIn' }); yield 0.5;
    this.play('land'); sfx.boom(); sc.shake(400, 5); sc.pDot.explode(20, s.x, FLOOR - 4);
    sc.fx('puff', s.x - 16, FLOOR - 4, { blend: false, flip: true, scale: 1.6 }); sc.fx('puff', s.x + 16, FLOOR - 4, { blend: false, scale: 1.6 });
    yield 0.6; this.play('slam'); this.spr.anims.stopOnFrame(this.spr.anims.currentAnim.frames[3]); yield 0.4;
    sfx.roar(); sc.flash(120, 255, 160, 120); sc.shake(700, 3); yield 1.0;
  }
  *walkTo(dist, maxT = 1.8) {
    const sc = this.sc, s = this.spr, p = sc.player; let t = 0;
    this.play('run');
    while (Math.abs(p.spr.x - s.x) > dist && t < maxT) { this.face = Math.sign(p.spr.x - s.x) || this.face; this.vx = this.face * (this.phase === 1 ? 72 : 100); this.vxDecay = 0; t += 0.05; yield 0.05; }
    this.vx = 0; this.play('idle');
  }
  *swing() {
    yield* this.walkTo(58);
    const sc = this.sc, s = this.spr, n = this.phase === 1 ? (Math.random() < 0.4 ? 2 : 1) : 2 + (Math.random() < 0.5 ? 1 : 0);
    this.clashCount = 0;
    for (let i = 0; i < n; i++) {
      this.facePlayer = true; yield 0.02; this.facePlayer = false;
      this.play('swing'); yield 0.26;                       // 방망이를 뒤로
      s.anims.pause(); this.warn(false); yield i === 0 ? (this.phase === 1 ? 0.42 : 0.32) : 0.26;   // 머리 위에서 멈칫 (하얀 별빛)
      s.anims.resume(); yield 0.17;
      sfx.thud(); sc.shake(150, 2.6); this.vx = this.face * 60; this.vxDecay = 0.8;
      sc.fx('puff', s.x + this.face * 44, FLOOR - 4, { blend: false, scale: 1.5 });
      this.strike(this.front(66, 74, 6), 20, 30);
      yield 0.35;
      if (this.clashCount >= 2) break;                      // 두 번 받아치면 휘청
    }
    this.facePlayer = true;
    if (this.clashCount >= 2) yield* this.daze(1.0); else yield* this.idle(0.5);
  }
  *slam() {
    const sc = this.sc, s = this.spr; this.facePlayer = false;
    this.play('slam'); yield 0.3; s.anims.pause(); this.warn(true, 1.3);
    for (let i = 0; i < 8; i++) { sc.pEmber.explode(3, s.x + rnd(-20, 20), s.y - rnd(20, 80)); yield 0.06; }
    s.anims.resume(); yield 0.2;
    this.quake(this.phase === 1 ? 1 : 2);
    yield 0.6; this.facePlayer = true; yield* this.daze(0.7);
  }
  quake(waves) {
    const sc = this.sc, s = this.spr;
    sfx.boom(); sc.shake(320, 5); sc.flash(60, 255, 120, 80); sc.pDot.explode(20, s.x, FLOOR - 2);
    sc.fx('ring', s.x, FLOOR - 4, { tint: 0xff8040, scale: 2 });
    this.strike({ x: s.x - 56, y: FLOOR - 26, w: 112, h: 26 }, 20, 0);
    for (let k = 0; k < waves; k++) sc.time.delayedCall(k * 260, () => {
      for (const d of [-1, 1]) {
        const w = sc.add.sprite(s.x + d * 30, FLOOR - 9, 'ff_r').play('ff_r').setDepth(41).setBlendMode('ADD').setScale(1.8, 1.5);
        sc.shot({ spr: w, vx: d * (185 + k * 40), vy: 0, r: 9, dmg: 15, life: 1.8, hostile: true, ghost: true });
        sc.time.addEvent({ delay: 60, repeat: 20, callback: () => w.active && sc.pEmber.explode(1, w.x, FLOOR - 4) });
      }
    });
  }
  *leap() {
    const sc = this.sc, s = this.spr, p = sc.player, times = this.phase === 1 ? 1 : 2;
    for (let i = 0; i < times; i++) {
      this.facePlayer = true; this.play('crouch'); this.warn(true, 0.7); yield 0.38;
      const tx = clamp(p.spr.x, 30, sc.st.width - 30);
      const mk = sc.add.image(tx, FLOOR, 'warn').setDepth(8).setTint(0xff3050).setScale(1.8, 1);
      sc.tweens.add({ targets: mk, alpha: 0.3, duration: 90, yoyo: true, repeat: -1 });
      this.facePlayer = false; this.face = Math.sign(tx - s.x) || this.face; this.play('leap'); sfx.jump();
      sc.fx('puff', s.x, FLOOR - 4, { blend: false, scale: 1.5 });
      const x0 = s.x, T = 0.72;
      sc.tweens.addCounter({ from: 0, to: 1, duration: T * 1000, onUpdate: tw => { const u = tw.getValue(); s.x = x0 + (tx - x0) * u; s.y = FLOOR - Math.sin(u * Math.PI) * 120; } });
      yield T * 0.55; this.play('drop'); yield T * 0.45;
      mk.destroy(); s.y = FLOOR; this.play('land');
      this.quake(this.phase === 1 ? 0 : 1);
      this.strike({ x: s.x - 40, y: FLOOR - 50, w: 80, h: 50 }, 22, 0);
      yield 0.5;
    }
    this.facePlayer = true; yield* this.daze(0.6);
  }
  *charge() {
    const sc = this.sc, s = this.spr, w = sc.st.width;
    this.facePlayer = true; yield 0.05; this.facePlayer = false;
    this.play('crouch'); this.warn(true, 0.8); yield 0.5;
    this.play('run'); sfx.roar();
    const hb = this.strike(() => this.front(40, 56, -6), 18, 0, { ttl: 3 });
    while (s.x > 30 && s.x < w - 30) { this.vx = this.face * 270; this.vxDecay = 0; if (Math.random() < 0.5) sc.pDot.explode(2, s.x, FLOOR - 2); yield 0.03; }
    hb.ttl = 0; this.vx = 0; s.x = clamp(s.x, 30, w - 30);
    sfx.thud(); sc.shake(300, 4.5); sc.fx('ring', s.x + this.face * 14, s.y - 30, { tint: 0xffd060, scale: 1.2 });
    sc.popText(s.x, s.y - this.h - 10, '쿵!', '#ffd060');
    this.facePlayer = true; this.post = Math.min(this.postMax - 1, this.post + 20); hud.posture(this.post / this.postMax);
    yield* this.daze(1.2);
  }
  // 도깨비불: 방망이 끝에서 푸른 불덩이를 흩뿌린다 (베면 되받아친다)
  *fire() {
    const sc = this.sc, s = this.spr, p = sc.player;
    this.play('slam'); s.anims.stopOnFrame(s.anims.currentAnim.frames[2]); yield 0.35;
    const n = this.phase === 1 ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const x = s.x + this.face * 18, y = s.y - this.h - 10, a = Math.atan2(p.spr.y - 20 - y, p.spr.x - x) + (i - (n - 1) / 2) * 0.22;
      sc.enemyShot(x, y, a, 105, 'orb_b', 0x4080ff, 11); sfx.fire(); yield 0.14;
    }
    yield 0.4; yield* this.idle(0.5);
  }
  // 금 나와라 뚝딱! — 하늘에서 금덩이가 쏟아진다. 다 피하면 혼이 떨어진다.
  *gold() {
    const sc = this.sc, s = this.spr, p = sc.player;
    this.play('slam'); yield 0.3; s.anims.pause(); this.warn(true, 1.3);
    sc.popText(s.x, s.y - this.h - 22, '금 나와라 뚝딱!', '#ffd060'); yield 0.45;
    s.anims.resume(); yield 0.2; sfx.thud(); sc.shake(200, 3);
    const xs = []; for (let i = 0; i < 9; i++) xs.push(clamp(p.spr.x + rnd(-150, 150), 16, sc.st.width - 16));
    xs[0] = p.spr.x;
    xs.forEach((x, i) => sc.time.delayedCall(i * 150, () => {
      const mk = sc.add.image(x, FLOOR, 'warn').setDepth(8).setTint(0xffd060);
      sc.time.delayedCall(450, () => {
        mk.destroy();
        const o = sc.add.sprite(x, FLOOR - 220, 'orb_g').play('orb_g').setDepth(41).setBlendMode('ADD').setScale(1.3);
        sc.shot({ spr: o, vx: 0, vy: 380, r: 7, dmg: 12, life: 1.2, hostile: true, ghost: false });
      });
    }));
    yield 2.2;
    sc.dropSouls(sc.st.width / 2, FLOOR - 150, 12);
    yield* this.daze(0.6);
  }
  *enrage() {
    const sc = this.sc, s = this.spr;
    this.inv = true; this.facePlayer = true; sc.shots.forEach(o => o.hostile && (o.life = 0));
    this.play('slam'); s.anims.stopOnFrame(s.anims.currentAnim.frames[3]); yield 0.3;
    sfx.roar(); sc.slow(0.5, 1.0); sc.flash(300, 255, 120, 80); sc.shake(1200, 4);
    this.tint = 0xffb0a0; s.setTint(this.tint);
    sc.tweens.add({ targets: this.aura, alpha: 0.55, scale: 0.7, duration: 800 });
    for (let i = 0; i < 6; i++) { sc.pEmber.explode(14, s.x + rnd(-30, 30), s.y - rnd(0, 70)); yield 0.15; }
    hud.banner('방망이에 불이 붙는다', '노한 두두리', true);
    yield 0.6; this.inv = false; yield* this.idle(0.3);
  }
}

/* ================= 2장 장수: 저승 검귀 흑립 ================= */
// 검과 검의 대결. 하얀 연격은 하나하나 합으로 받아쳐 기세를 무너뜨린다. 붉은 찌르기는 질풍으로 간파한다.
export class RepBoss extends Warlord {
  constructor(sc, x) {
    super(sc, x, 'rep', { hp: 1150, post: 150, regen: 18, w: 24, h: 54, aura: 0x9a60ff, souls: 80, name: '저승 검귀 흑립' });
    this.P1 = ['combo', 'combo', 'thrust', 'rise', 'blink', 'talisman', 'combo'];
    this.P2 = ['combo', 'combo', 'thrust', 'blink', 'talisman', 'rise', 'combo'];
    this.ghosts = [];
  }
  *entrance() {
    const sc = this.sc, s = this.spr;
    this.play('charge'); sc.pSpirit.explode(30, s.x, s.y - 30);
    for (let i = 0; i < 4; i++) { sc.pDot.explode(6, s.x + rnd(-20, 20), s.y - rnd(0, 60)); yield 0.2; }
    this.play('idle'); sfx.blink(); yield 0.5;
  }
  *approach(dist = 46) {
    const sc = this.sc, s = this.spr, p = sc.player; let t = 0;
    this.play('run');
    while (Math.abs(p.spr.x - s.x) > dist && t < 1.4) { this.face = Math.sign(p.spr.x - s.x) || this.face; this.vx = this.face * (this.phase === 1 ? 150 : 185); this.vxDecay = 0; t += 0.04; yield 0.04; }
    this.vx = 0; this.play('idle');
  }
  cut(anim, dmg, post, wide = 58) {
    const sc = this.sc, s = this.spr;
    this.play(anim); sfx.swing(anim === 'cut3' ? 3 : 2); this.vx = this.face * 110; this.vxDecay = 0.8;
    const f = this.face;
    sc.fx(anim === 'cut2' ? 'sl2' : 'sl1', s.x + f * 26, s.y - 30, { flip: f < 0, tint: 0xd070ff, scale: anim === 'cut3' ? 1.3 : 1.1 });
    return this.strike(this.front(wide, 46, 4, 6), dmg, post);
  }
  // 연격: 칼질마다 하얀 별빛. 셋 다 받아치면 크게 휘청인다.
  *combo() {
    yield* this.approach();
    const sc = this.sc, s = this.spr, p1 = this.phase === 1;
    const seq = p1 ? ['cut1', 'cut2', 'cut3'] : ['cut1', 'cut2', 'cut1', 'cut2', 'cut3'];
    this.clashCount = 0; this.facePlayer = false;
    const ghost = !p1 ? this.spawnGhost() : null;
    for (let i = 0; i < seq.length; i++) {
      this.face = Math.sign(sc.player.spr.x - s.x) || this.face;
      // 가끔 한 박자 늦게 (속임수)
      const feint = i > 0 && Math.random() < (p1 ? 0.25 : 0.35);
      this.play('charge'); this.warn(false, 0.8); yield (p1 ? 0.34 : 0.26) + (feint ? 0.3 : 0);
      this.cut(seq[i], 14, 22);
      if (ghost) sc.time.delayedCall(380, () => ghost.cut(seq[i]));
      yield 0.24;
    }
    this.facePlayer = true;
    if (this.clashCount >= seq.length - 1) { sc.popText(s.x, s.y - this.h - 14, '칼이 튕겼다!', '#fff0a0'); yield* this.daze(1.1); }
    else yield* this.idle(0.45);
  }
  // 붉은 찌르기: 막을 수 없다. 질풍으로 파고들면 간파.
  *thrust() {
    const sc = this.sc, s = this.spr, p = sc.player, times = this.phase === 1 ? 1 : 2;
    for (let i = 0; i < times; i++) {
      if (Math.abs(p.spr.x - s.x) < 70) { this.face = Math.sign(s.x - p.spr.x) || 1; this.play('run'); this.vx = this.face * 200; this.vxDecay = 0.85; yield 0.25; }
      this.facePlayer = true; yield 0.02; this.facePlayer = false;
      this.play('thrust'); s.anims.stopOnFrame(s.anims.currentAnim.frames[1]); this.warn(true, 0.7); yield 0.5;
      s.anims.resume(); sfx.dash(); sfx.swing(3);
      const hb = this.strike(() => this.front(44, 22, -10, 22), 20, 0, { ttl: 0.3 });
      this.vx = this.face * 520; this.vxDecay = 0.86;
      for (let k = 0; k < 6; k++) { const g = sc.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setDepth(17).setTint(0x9a60ff).setBlendMode('ADD').setAlpha(0.5); sc.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() }); yield 0.04; }
      hb.ttl = 0; yield 0.35;
    }
    this.facePlayer = true; yield* this.daze(0.6);
  }
  // 올려베기: 하얀 별빛, 높게 벤다
  *rise() {
    yield* this.approach(40);
    const sc = this.sc, s = this.spr;
    this.facePlayer = false; this.play('charge'); this.warn(false, 1.1); yield this.phase === 1 ? 0.36 : 0.28;
    this.play('rise'); sfx.swing(3);
    sc.fx('sl3', s.x + this.face * 16, s.y - 50, { flip: this.face < 0, angle: -70 * this.face, tint: 0xd070ff, scale: 1.2 });
    this.strike(this.front(44, 86, 2, 0), 16, 26);
    yield 0.4; this.play('idle'); this.vx = -this.face * 160; this.vxDecay = 0.85; this.facePlayer = true; yield 0.4;
  }
  // 그림자 걸음: 사라졌다가 등 뒤에서 벤다
  *blink() {
    const sc = this.sc, s = this.spr, p = sc.player, times = this.phase === 1 ? 1 : 2;
    for (let i = 0; i < times; i++) {
      sfx.blink(); this.inv = true; sc.pSpirit.explode(20, s.x, s.y - 30);
      sc.tweens.add({ targets: s, alpha: 0, duration: 160 }); yield 0.5;
      const side = p.face > 0 ? -1 : 1;
      s.x = clamp(p.spr.x + side * 40, 20, sc.st.width - 20); this.face = -side;
      sc.pSpirit.explode(16, s.x, s.y - 30); sc.tweens.add({ targets: s, alpha: 1, duration: 100 }); this.inv = false;
      this.facePlayer = false; this.play('charge'); this.warn(false, 0.8); yield this.phase === 1 ? 0.42 : 0.32;
      this.cut('cut3', 16, 30, 64); yield 0.35; this.facePlayer = true;
    }
    yield* this.idle(0.4);
  }
  // 부적 던지기: 베면 되받아친다
  *talisman() {
    const sc = this.sc, s = this.spr, p = sc.player;
    this.play('run'); this.face = Math.sign(p.spr.x - s.x) || 1; this.vx = -this.face * 170; this.vxDecay = 0.86; this.facePlayer = false; yield 0.3;
    this.facePlayer = true; this.play('charge'); yield 0.3;
    const n = this.phase === 1 ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const x = s.x + this.face * 12, y = s.y - 36, a = Math.atan2(p.spr.y - 24 - y, p.spr.x - x) + (i - (n - 1) / 2) * 0.16;
      sc.enemyShot(x, y, a, 150, 'orb_r', 0xa040ff, 11).spr.setTint(0xd090ff); sfx.fire(); yield 0.1;
    }
    yield* this.idle(0.6);
  }
  // 2페이즈: 그림자 분신이 같은 칼을 조금 늦게 따라 휘두른다
  spawnGhost() {
    const sc = this.sc, s = this.spr, p = sc.player, me = this;
    const g = sc.add.sprite(clamp(p.spr.x + (p.spr.x > s.x ? 46 : -46), 20, sc.st.width - 20), FLOOR, 'rep', 'idle_0').setOrigin(s.originX, s.originY).setDepth(17).setTint(0x7040c0).setAlpha(0).setBlendMode('ADD');
    sc.tweens.add({ targets: g, alpha: 0.75, duration: 200 }); sc.pSpirit.explode(12, g.x, g.y - 30);
    const ghost = {
      g, cut(anim) {
        if (!g.active || me.dead) return;
        const f = Math.sign(p.spr.x - g.x) || 1; g.setFlipX(f < 0); g.play('rep_' + anim);
        glint(sc, g.x + f * 16, g.y - 50);
        sc.time.delayedCall(260, () => {
          if (!g.active || me.dead) return;
          sfx.swing(2); sc.fx('sl1', g.x + f * 26, g.y - 30, { flip: f < 0, tint: 0x9a60ff });
          sc.addHitbox({ rect: { x: f > 0 ? g.x - 4 : g.x + 4 - 54, y: g.y - 52, w: 54, h: 46 }, dmg: 11, ttl: 0.12, hostile: true, hit: new Set(), dir: f, parry: true, owner: me, postDmg: 14 });
        });
      },
    };
    this.ghosts.push(g);
    sc.time.delayedCall(3600, () => { if (g.active) sc.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() }); });
    return ghost;
  }
  cleanup() { this.ghosts.forEach(g => g.active && g.destroy()); this.ghosts = []; }
  *enrage() {
    const sc = this.sc, s = this.spr;
    this.inv = true; this.facePlayer = true; sc.shots.forEach(o => o.hostile && (o.life = 0));
    this.play('charge'); yield 0.3;
    sfx.roar(); sc.slow(0.5, 1.0); sc.flash(300, 160, 90, 255); sc.shake(900, 3);
    sc.tweens.add({ targets: this.aura, alpha: 0.6, scale: 0.6, duration: 800 });
    this.tint = 0xd8c8ff; s.setTint(this.tint);
    for (let i = 0; i < 6; i++) { sc.pSpirit.explode(14, s.x + rnd(-30, 30), s.y - rnd(0, 60)); yield 0.15; }
    hud.banner('저승 명부가 펼쳐진다', '그림자 칼', true);
    yield 0.6; this.inv = false; yield* this.idle(0.3);
  }
}
