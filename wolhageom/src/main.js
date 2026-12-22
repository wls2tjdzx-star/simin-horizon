// 월하검 (月下劍) — 구미호의 사원
// Phaser 3 횡스크롤 보스 액션. 배경·캐릭터는 3D 모델을 도트로 렌더한 아틀라스, 하늘·이펙트는 FastNoiseLite 절차 생성.
import * as G from './gen.js';
import { Phaser, BASE_W, BASE_H, FLOOR, V, ANCHOR, $, clamp, rnd, overlap, isTouch, Q, hud, screen, hideScreen, esc, KEYS_HINT } from './core.js';
import { sfx, initAudio, playMusic, stopMusic, setMuted, isMuted } from './audio.js';
import { input, pollInput, clearInput, bindTouch } from './input.js';
import { STAGES } from './stages.js';
import { SAVE, loadSave, hasSave, resetSave, writeSave, addSoul, grant, stats, openShrine, openBless, SWORDS, TALS, BLESS } from './save.js';
import { checkClash, tickPosture, addPosture, clearPosture, issen, soulBoom, nearestTarget } from './combat.js';
import { DokBoss, RepBoss } from './bosses.js';
import { buildBackdrop, buildLevel, updateWorld, hitProps } from './world.js';
import { Player } from './player.js';
import { spawnEnemy } from './enemies.js';
import { Boss } from './boss.js';

if (isTouch) document.body.classList.add('touch');
loadSave();

/* ============ 화면 배치 (세로: 위 게임/아래 조작부, 가로: 꽉 채움 + 반투명 조작) ============ */
let game = null;
function layout() {
  const W = window.innerWidth, H = window.innerHeight;
  const portrait = isTouch && H > W * 1.05;
  document.body.classList.toggle('land', isTouch && !portrait);
  const stage = $('stage'), view = $('view');
  let sw = W, sh = H;
  if (portrait) {
    sh = H - clamp(H * 0.36, 230, 360);
    // 세로 화면: 조금 당겨 보고(인물이 크게), 남는 높이만큼 하늘을 더 보여 준다 → 아래 빈칸 없이 꽉 찬다
    V.W = 320; V.H = clamp(Math.round(V.W * sh / sw), BASE_H, 440);
  } else { V.H = BASE_H; V.W = clamp(Math.round(BASE_H * sw / sh), BASE_W, 468); }
  const s = Math.min(sw / V.W, sh / V.H);
  const dw = Math.floor(V.W * s), dh = Math.floor(V.H * s);
  stage.style.height = (portrait ? Math.min(sh, dh) : sh) + 'px';
  view.style.width = dw + 'px'; view.style.height = dh + 'px';
  document.documentElement.style.setProperty('--s', s.toFixed(3));
  if (game) { game.scale.setGameSize(V.W, V.H); game.scale.refresh(); game.events.emit('relayout'); }
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 120));

const CREDITS_HTML = `<div class="credits">
<b>엔진</b> Phaser 3.90 (MIT, Phaser Studio Inc.) · <b>노이즈</b> FastNoiseLite (MIT, © 2023 Jordan Peck) · <b>렌더</b> three.js (MIT)<br>
<b>글꼴</b> Galmuri11 (SIL OFL 1.1, © 2019–2025 Lee Minseo)<br>
<b>3D 배경·잡몹 (도트로 다시 렌더, 색 보정·축소·외곽선 변경)</b><br>
Tiered Pagoda · Small Shrine Hall · Andon Floor Lantern · Buddhist Temple Hall · Temple Bell Tower · Cherry Blossom Tree · Torii Gate · Red Fox — Polyfork (polyfork.dev), CC BY 4.0<br>
Five-tier pagoda — Scenario (AI 생성), CC BY 4.0<br>
<b>주인공·구미호 여제·도깨비 장수·저승 검귀</b> — Meshy로 직접 생성·리깅·애니메이션 (도트로 다시 렌더)<br>
<b>청도깨비 졸개</b> — Animated ogre by Patch, made with anymove (AI 생성 메시·동작), CC0 1.0 (색·방망이 바꿔 다시 렌더)<br>
자세한 출처와 링크는 CREDITS.md에 있습니다. 음악·효과음은 WebAudio로 직접 합성했습니다.</div>`;

/* ============ 부팅 ============ */
// 막을 수 있는 공격 예고에 쓰는 네 갈래 별빛
function glintTex() {
  const c = document.createElement('canvas'); c.width = c.height = 23; const g = c.getContext('2d');
  g.fillStyle = '#fff';
  for (let i = 0; i < 11; i++) { const w = Math.max(1, 3 - Math.floor(i / 4)); g.fillRect(11 - Math.floor(w / 2), 11 - i, w, 1); g.fillRect(11 - Math.floor(w / 2), 11 + i, w, 1); g.fillRect(11 - i, 11 - Math.floor(w / 2), 1, w); g.fillRect(11 + i, 11 - Math.floor(w / 2), 1, w); }
  g.fillRect(9, 9, 5, 5);
  return c;
}
const ANIMS = {
  hero: { idle: [5, -1], run: [13, -1], rise: [6, -1], fall: [6, -1], land: [14, 0], atk1: [22, 0], atk2: [22, 0], atk3: [18, 0], dash: [18, 0], hurt: [12, 0], die: [10, 0], skill: [16, 0], air: [20, 0] },
  fox: { idle: [6, -1], run: [14, -1], walk: [10, -1] },
  boss: { idle: [5, -1], cast: [8, -1], raise: [7, 0], shoot: [12, 0], claw: [16, 0], hurt: [10, 0], die: [6, 0], float: [4, -1] },
  dok: { idle: [5, -1], run: [12, -1], swing: [12, 0], slam: [10, 0], crouch: [8, 0], leap: [10, 0], drop: [10, 0], land: [12, 0], hurt: [10, 0], die: [8, 0] },
  rep: { idle: [6, -1], run: [14, -1], cut1: [20, 0], cut2: [20, 0], cut3: [18, 0], thrust: [16, 0], rise: [16, 0], charge: [8, 0], hurt: [12, 0], die: [9, 0] },
  ogre: { idle: [5, -1], walk: [7, -1], smash: [9, 0], slam: [8, 0], hurt: [10, 0] },
};
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    for (const k of ['props', 'hero', 'fox', 'boss', 'dok', 'rep', 'ogre']) this.load.atlas(k, `assets/${k}.png`, `assets/${k}.json`);
  }
  create() {
    const T = this.textures;
    T.addCanvas('sky_night', G.sky([0x05040f, 0x0b0a22, 0x15123a, 0x221a52, 0x33246a, 0x4a2f78, 0x6a3a7c], 480, 480));
    T.addCanvas('sky_dusk', G.sky([0x07051a, 0x120c30, 0x231450, 0x3a1a62, 0x5a2266, 0x86305e, 0xb8505a], 480, 480));
    T.addCanvas('sky_red', G.sky([0x0a0208, 0x1e0612, 0x380a1a, 0x5a0f22, 0x821a26, 0xb02a28, 0xe0582a], 480, 480));
    T.addCanvas('stars', G.stars(480, 300));
    T.addCanvas('moon', G.moon(30, false)); T.addCanvas('moon_red', G.moon(30, true));
    T.addCanvas('halo', G.halo(220, 0xb8c0ff)); T.addCanvas('glow', G.halo(64, 0xffffff));
    T.addCanvas('clouds', G.clouds(512, 110, 3)); T.addCanvas('clouds2', G.clouds(512, 80, 9, [0x3a3478, 0x5e58a6, 0x8e8ad0, 0xc0c0f0], -0.12));
    T.addCanvas('clouds_red', G.clouds(512, 110, 3, [0x3a0a1a, 0x6a1428, 0x9a2a30, 0xd0584a]));
    T.addCanvas('mtn_far', G.mountains(512, 140, 5, 0.62, 0.42, [0x1c1842, 0x252056, 0x342c6c]));
    T.addCanvas('mtn_near', G.mountains(512, 110, 8, 0.45, 0.4, [0x110e28, 0x181436, 0x231c48], false));
    T.addCanvas('mist', G.mist(512, 48, 21)); T.addCanvas('mist_red', G.mist(512, 48, 22, 0xd86070));
    T.addCanvas('ground', G.ground(2048, 96, 31, [0x15111f, 0x221c36, 0x312a4c, 0x433a64, 0x5a5080])); T.addCanvas('lip', G.lip(256, 6)); T.addCanvas('beam', G.beam(256, 9));
    T.addCanvas('warn', G.warnMark()); T.addCanvas('roof', G.roofTile()); T.addCanvas('eave_l', G.eave(-1)); T.addCanvas('eave_r', G.eave(1)); T.addCanvas('spikes', G.spikes(32)); T.addCanvas('vent', G.vent());
    T.addCanvas('glint', glintTex());
    const px = T.addCanvas('px', G.pixels());
    px.add('dot', 0, 0, 0, 2, 2); px.add('petal', 0, 4, 0, 3, 2); px.add('ember', 0, 8, 0, 2, 2); px.add('spirit', 0, 12, 0, 2, 2);
    const sheets = {
      ff_b: G.foxfire(G.PAL_FIRE.blue), ff_r: G.foxfire(G.PAL_FIRE.red, 52), ff_g: G.foxfire(G.PAL_FIRE.gold, 53),
      orb_r: G.orb(G.PAL_FIRE.red), orb_b: G.orb(G.PAL_FIRE.blue, 14, 4, 62), orb_j: G.orb(G.PAL_FIRE.jade, 10, 4, 63), orb_g: G.orb(G.PAL_FIRE.gold, 14, 4, 64),
      sl1: G.slash('sl1'), sl2: G.slash('sl2'), sl3: G.slash('sl3'), air: G.slash('air'), claw: G.claw(), wave: G.crescentWave(),
      spark: G.spark(), puff: G.puff(), pillar: G.pillar(), tail: G.tailSeg(), ring: G.ring(), digits: G.digits(), digits_r: G.digits(0xff7a8a), digits_g: G.digits(0xffe07a),
      chest: G.chest(), tal: G.talisman(), soul: G.soul(),
    };
    for (const [k, s] of Object.entries(sheets)) G.addSheet(this, k, s);
    const fxA = { ff_b: [12, -1], ff_r: [12, -1], ff_g: [12, -1], orb_r: [12, -1], orb_b: [12, -1], orb_j: [12, -1], orb_g: [14, -1], sl1: [26, 0], sl2: [26, 0], sl3: [22, 0], air: [26, 0], claw: [20, 0], wave: [14, -1], spark: [24, 0], puff: [16, 0], pillar: [18, -1], ring: [22, 0], tal: [9, -1], soul: [10, -1] };
    for (const [k, [fr, rep]] of Object.entries(fxA)) this.anims.create({ key: k, frames: this.anims.generateFrameNumbers(k), frameRate: fr, repeat: rep });
    for (const [ch, defs] of Object.entries(ANIMS)) {
      const names = this.textures.get(ch).getFrameNames();
      for (const [an, [fr, rep]] of Object.entries(defs)) {
        const fs = names.filter(n => n.startsWith(an + '_')).sort((a, b) => +a.split('_')[1] - +b.split('_')[1]);
        if (fs.length) this.anims.create({ key: ch + '_' + an, frames: fs.map(f => ({ key: ch, frame: f })), frameRate: fr, repeat: rep });
      }
      const f = this.textures.getFrame(ch, 'idle_0');
      ANCHOR[ch] = { w: f.realWidth, h: f.realHeight, feet: this.textures.get(ch).get('idle_0').data.spriteSourceSize.y + f.cutHeight };
    }
    document.fonts.load('12px Galmuri11').finally(() => {
      $('loading').style.display = 'none';
      // 페이지가 새 버전으로 다시 열리면 하던 장부터 이어 간다
      const go = d => {
        const si = Q.has('stage') ? +Q.get('stage') || 0 : d && Number.isInteger(d.stage) ? d.stage : null;
        if (si !== null && STAGES[si]) { initAudio(); this.scene.start('game', { stage: si, fresh: true }); }
        else this.scene.start('title');
      };
      const h = window.claude?.hot;
      h?.snapshot?.(() => { const g = game.scene.getScene('game'); return g && g.sys.isActive() && !g.ending ? { stage: g.si } : {}; });
      h?.ready ? h.ready(go) : go(h?.data ?? {});
    });
  }
}

/* ============ 타이틀 ============ */
class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    this.st = STAGES[STAGES.length - 1];
    buildBackdrop(this, this.st);
    this.cameras.main.setBounds(0, BASE_H - V.H, 2000, V.H).setScroll(60, BASE_H - V.H);
    hud.show(false);
    const cont = hasSave();
    const s = screen(`<div class="panel">
      <div class="logo">月下劍<small>월하검 · 구미호의 사원</small></div>
      <div class="hint" style="max-width:90%">달이 붉게 물드는 밤, 도깨비 장수와 저승 검귀를 지나 아홉 꼬리 여제를 베어라.</div>
      <div class="row">${cont ? `<div class="btn" id="go">이어 하기</div>` : `<div class="btn" id="go">시 작</div>`}</div>
      ${cont ? `<div class="hint">혼 ${SAVE.soul} · ${esc(SWORDS[SAVE.eq.sword].name)}${SAVE.eq.tal.length ? ' · ' + SAVE.eq.tal.map(t => esc(TALS[t].name)).join(' · ') : ''}${SAVE.stage ? ` · ${esc(STAGES[SAVE.stage].name)}부터` : ''}</div>` : ''}
      <div class="row">${cont ? `<div class="btn sm" id="nw">처음부터</div>` : ''}<div class="btn sm" id="cr">만든 것들</div><div class="btn sm" id="mu">${isMuted() ? '소리 켜기' : '소리 끄기'}</div></div>
      <div class="hint">${KEYS_HINT}</div>
      <div class="hint blink">${isTouch ? '시작을 누르세요' : 'Enter / Z 로 시작'}</div></div>`);
    const start = (st0) => { if (this._go) return; this._go = true; initAudio(); sfx.bell(); hideScreen(); this.cameras.main.fadeOut(500, 0, 0, 0); this.time.delayedCall(520, () => this.scene.start('game', { stage: st0, fresh: true })); };
    s.querySelector('#go').onclick = () => start(cont ? SAVE.stage || 0 : 0);
    if (cont) s.querySelector('#nw').onclick = () => { s.querySelector('#nw').textContent = '정말? 한 번 더'; s.querySelector('#nw').onclick = () => { resetSave(); start(0); }; };
    s.querySelector('#cr').onclick = () => { initAudio(); sfx.ui(); credits(() => this.scene.restart()); };
    s.querySelector('#mu').onclick = e => { initAudio(); setMuted(!isMuted()); e.target.textContent = isMuted() ? '소리 켜기' : '소리 끄기'; };
    input.onAny = a => { if (a === 'attack' || a === 'pause' || a === 'jump') start(cont ? SAVE.stage || 0 : 0); };
    this.events.once('shutdown', () => { input.onAny = null; });
  }
  update(t) { this.cameras.main.scrollX = 60 + Math.sin(t / 4000) * 40; this.bg.update(this, t); }
}
function credits(back) {
  const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(14px*var(--s))">만든 것들</div>${CREDITS_HTML}<div class="btn sm" id="bk">돌아가기</div></div>`);
  s.querySelector('#bk').onclick = () => { sfx.ui(); back(); };
}

/* ============ 게임 ============ */
class Game extends Phaser.Scene {
  constructor() { super('game'); }
  init(d) {
    this.si = d.stage || 0; this.st = STAGES[this.si]; this.cp = d.cp ?? null;
    if (d.fresh || !this.registry.get('run')) this.registry.set('run', { t0: Date.now(), hits: 0, maxCombo: 0, deaths: 0, kills: 0 });
    this.carry = d.carry || null;
    if (this.si > (SAVE.stage || 0)) { SAVE.stage = this.si; writeSave(); }
  }
  create() {
    const st = this.st, cam = this.cameras.main;
    this.ending = false; this.paused = false; this.boss = null; this.inShop = false;
    this.physics.world.gravity.y = 980;
    this.physics.world.setBounds(0, -400, st.width, 800);
    this.physics.world.checkCollision.down = false; this.physics.world.checkCollision.up = false;
    this.sfx = sfx; this.isTouchUI = isTouch; this.genCrack = (w, h) => G.crackWall(w, h); this.genWall = (w, h) => G.templeWall(w, h);
    buildBackdrop(this, st);
    buildLevel(this);
    this.enemies = []; this.shots = []; this.hitboxes = []; this.pickups = [];
    this.hitstopT = 0; this.slowT = 0; this.slowK = 1; this.combo = 0; this.comboT = 0; this.soulSfxT = 0;
    this.player = new Player(this, this.cp ?? st.spawn ?? 40, FLOOR);
    const p = this.player;
    if (this.carry) { p.hp = Math.min(p.maxHp, this.carry.hp); p.sp = this.carry.sp; }
    hud.show(true); hud.hp(p.hp, p.maxHp); hud.sp(p.sp, p.S.skillCost); hud.soul(SAVE.soul); hud.boss(false);
    this.physics.add.collider(p.spr, this.solids);
    this.physics.add.collider(p.spr, this.beams, null, (ps, z) => p.dropT <= 0 && ps.body.velocity.y >= 0 && ps.body.prev.y + ps.body.height <= z.body.top + 4);
    this.enemyGroup = this.physics.add.group();
    this.physics.add.collider(this.enemyGroup, this.solids);
    this.physics.add.collider(this.enemyGroup, this.beams, null, (e) => e.body.velocity.y >= 0);
    cam.startFollow(p.spr, true, 0.12, 0.1, 0, 24);
    cam.setDeadzone(40, 54);
    cam.setRoundPixels(true);
    if (cam.postFX) cam.postFX.addVignette(0.5, 0.48, 0.92, 0.28);
    cam.fadeIn(600, 0, 0, 0);
    this.game.events.on('relayout', this.relayout, this);
    this.events.once('shutdown', () => { this.game.events.off('relayout', this.relayout, this); input.onAny = null; });
    this.pDot = this.add.particles(0, 0, 'px', { frame: 'dot', lifespan: { min: 250, max: 600 }, speed: { min: 40, max: 160 }, scale: { start: 1, end: 0 }, gravityY: 300, emitting: false, blendMode: 'ADD' }).setDepth(45);
    this.pEmber = this.add.particles(0, 0, 'px', { frame: 'ember', lifespan: { min: 500, max: 1200 }, speed: { min: 20, max: 120 }, angle: { min: 200, max: 340 }, gravityY: -40, alpha: { start: 1, end: 0 }, emitting: false, blendMode: 'ADD' }).setDepth(46);
    this.pSpirit = this.add.particles(0, 0, 'px', { frame: 'spirit', lifespan: { min: 400, max: 900 }, speed: { min: 20, max: 90 }, gravityY: -60, alpha: { start: 1, end: 0 }, emitting: false, blendMode: 'ADD' }).setDepth(46);
    this.pPetal = this.add.particles(0, 0, 'px', { frame: 'petal', lifespan: { min: 700, max: 1500 }, speed: { min: 30, max: 140 }, gravityY: 60, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, emitting: false }).setDepth(46);
    for (const e of st.enemies || []) if (this.cp == null || Math.abs(e[1] - this.cp) > 120) this.spawn(e[0], e[1], e[2]);
    this.arenas = (st.arenas || []).map(a => ({ ...a, state: 0, wave: 0 }));
    this.lock = null;
    if (st.boss) this.time.delayedCall(900, () => this.bossIntro());
    else { this.time.delayedCall(400, () => { hud.banner(st.sub, st.name); sfx.bell(); }); playMusic(st.music); }
    $('pausebtn').onclick = () => this.togglePause();
    input.onAny = null; pollInput(); // 타이틀에서 누른 키가 멈춤으로 새지 않게
    this.relayout();
  }
  relayout() {
    const cam = this.cameras.main; if (!cam) return;
    const top = Math.min(BASE_H - V.H, this.st.top ?? (BASE_H - V.H));
    const b = this.lock ? { x: this.lock.l, w: this.lock.r - this.lock.l } : { x: 0, w: this.st.width };
    cam.setBounds(b.x, top, Math.max(b.w, V.W), BASE_H - top);
  }
  // ---------- 공용 효과 ----------
  fx(key, x, y, o = {}) {
    const s = this.add.sprite(x, y, key).setDepth(o.depth ?? 40).setFlipX(!!o.flip).setScale(o.scale || 1).setAngle(o.angle || 0);
    if (o.blend !== false) s.setBlendMode('ADD');
    if (o.tint) s.setTint(o.tint);
    s.play(o.repeat !== undefined ? { key, repeat: o.repeat } : key); s.once('animationcomplete', () => s.destroy());
    if (o.follow) s.update = () => { s.x = o.follow.x + (o.fx || 0); s.y = o.follow.y + (o.fy || 0); };
    return s;
  }
  num(x, y, n, kind = '') {
    const s = String(Math.round(n)), key = kind === 'r' ? 'digits_r' : kind === 'g' ? 'digits_g' : 'digits';
    const c = this.add.container(x, y).setDepth(80);
    [...s].forEach((ch, i) => c.add(this.add.image((i - s.length / 2) * 4 + 2, 0, key, +ch)));
    if (kind === 'g') c.setScale(1.5);
    this.tweens.add({ targets: c, y: y - 14, duration: 450, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 380, duration: 250, onComplete: () => c.destroy() });
  }
  popText(x, y, str, color = '#ffffff') {
    const t = this.add.text(x, y, str, { fontFamily: 'Galmuri11', fontSize: '11px', color, stroke: '#0a0818', strokeThickness: 3 }).setOrigin(0.5).setDepth(85).setScale(1.4);
    this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: y - 16, alpha: 0, delay: 500, duration: 400, onComplete: () => t.destroy() });
  }
  banner(sub, title) { hud.banner(sub, title); }
  freeze(ms) { this.hitstopT = Math.max(this.hitstopT, ms / 1000); }
  slow(k, sec) { this.slowK = k; this.slowT = sec; }
  shake(ms, k) { this.cameras.main.shake(ms, k / 216); }
  flash(ms = 120, r = 255, g = 255, b = 255) { this.cameras.main.flash(ms, r, g, b); }
  addHitbox(h) { this.hitboxes.push(h); return h; }
  shot(o) { this.shots.push(o); return o; }
  inputPressedUp() { return input.pressed('up') && !input.down('attack'); }
  hitProps(r) { return hitProps(this, r); }
  spawn(type, x, y) { const e = spawnEnemy(this, type, x, y); this.enemies.push(e); return e; }
  enemyShot(x, y, ang, spd, key, glowTint, dmg, life = 3.5) {
    const o = this.add.sprite(x, y, key).play(key).setDepth(41).setBlendMode('ADD');
    const g = this.add.image(x, y, 'glow').setBlendMode('ADD').setTint(glowTint).setScale(0.55).setDepth(40).setAlpha(0.7);
    return this.shot({ spr: o, glow: g, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 5, dmg, life, hostile: true, ghost: true, reflectable: true });
  }
  // 베기로 적의 탄을 되받아친다
  deflect(s) {
    const p = this.player, tg = this.targets().sort((a, b) => Math.abs(a.hurtbox().x - s.spr.x) - Math.abs(b.hurtbox().x - s.spr.x))[0];
    let ang = Math.atan2(-s.vy, -s.vx);
    if (tg) { const hb = tg.hurtbox(); ang = Math.atan2(hb.y + hb.h / 2 - s.spr.y, hb.x + hb.w / 2 - s.spr.x); }
    const spd = Math.hypot(s.vx, s.vy) * 1.8 + 60;
    s.vx = Math.cos(ang) * spd; s.vy = Math.sin(ang) * spd; s.hostile = false; s.hit = new Set(); s.dmg = 22 * p.S.dmg; s.life = 2; s.deflected = true; s.r = 7;
    s.spr.setTexture('orb_g').play('orb_g'); s.glow && s.glow.setTint(0xffd060);
    sfx.parry(); this.freeze(60); this.fx('ring', s.spr.x, s.spr.y, { tint: 0xfff0a0, scale: 0.6 }); this.fx('spark', s.spr.x, s.spr.y, { scale: 1.4 });
    p.sp = Math.min(100, p.sp + 6); hud.sp(p.sp, p.S.skillCost);
    this.popText(s.spr.x, s.spr.y - 12, '되받아치기!', '#ffe9a0');
  }
  thunder(x) {
    const p = this.player;
    const pl = this.add.sprite(x, FLOOR + 2, 'pillar').setOrigin(0.5, 1).setDepth(44).setBlendMode('ADD').play('pillar').setTint(0xfff6b0).setScale(0.55, 1.1);
    this.tweens.add({ targets: pl, alpha: 0, delay: 140, duration: 220, onComplete: () => pl.destroy() });
    this.addHitbox({ rect: { x: x - 10, y: FLOOR - 230, w: 20, h: 232 }, dmg: 12 * p.S.dmg, kb: 0, ttl: 0.1, hit: new Set(), kind: 'thunder', quiet: true });
    sfx.pillar(); this.flash(50, 255, 250, 200); this.pSpirit.explode(10, x, FLOOR - 10);
  }
  // ---------- 진행 ----------
  update(time, delta) {
    pollInput();
    if (input.pressed('pause') && !this.ending && !this.inShop) this.togglePause();
    if (this.paused) return;
    if (this.finishing) { this.bg.update(this, time); return; }
    let dt = Math.min(delta, 50) / 1000;
    if (this.hitstopT > 0) {
      this.hitstopT -= dt;
      if (!this.physics.world.isPaused) { this.physics.world.pause(); this.anims.globalTimeScale = 0; }
      return;
    } else if (this.physics.world.isPaused) { this.physics.world.resume(); this.anims.globalTimeScale = this.slowK; }
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowK = 1; }
    const k = this.slowK;
    this.physics.world.timeScale = 1 / k; this.anims.globalTimeScale = k; this.tweens.timeScale = k; this.time.timeScale = k;
    dt *= k;
    this.player.update(dt);
    for (const e of this.enemies) { e.update(dt); tickPosture(this, e, dt); }
    this.enemies = this.enemies.filter(e => !e.gone);
    if (this.boss) { this.boss.update(dt); tickPosture(this, this.boss, dt); }
    this.updateShots(dt);
    this.updateHitboxes(dt);
    this.updatePickups(dt);
    updateWorld(this, dt);
    this.updateArenas();
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.combo = 0; hud.combo(0); } }
    this.children.list.forEach(c => c.update && c.type === 'Sprite' && c.update !== Phaser.GameObjects.Sprite.prototype.update && c.update());
    this.bg.update(this, time);
    const st = this.st, p = this.player;
    if (!st.boss && !this.lock && st.exit && p.spr.x > st.exit && !this.ending) this.nextStage();
  }
  updateShots(dt) {
    const p = this.player, pr = p.hurtbox();
    for (const s of this.shots) {
      s.life -= dt; s.vx += (s.ax || 0) * dt; s.vy += (s.ay || 0) * dt;
      s.spr.x += s.vx * dt; s.spr.y += s.vy * dt;
      if (s.glow) { s.glow.x = s.spr.x; s.glow.y = s.spr.y; }
      const r = { x: s.spr.x - s.r, y: s.spr.y - s.r, w: s.r * 2, h: s.r * 2 };
      if (s.hostile) {
        if (!p.dead && overlap(r, pr) && p.hurt(s.dmg, Math.sign(s.vx) || 1)) { s.life = 0; this.fx('spark', s.spr.x, s.spr.y, { tint: 0xff8090 }); }
      } else {
        for (const e of this.targets()) {
          if (s.hit.has(e) || !overlap(r, e.hurtbox())) continue;
          s.hit.add(e);
          if (e.broken && s.kind === 'skill') { this.issen(e); if (!s.pierce) { s.life = 0; break; } continue; }
          e.damage(s.dmg, Math.sign(s.vx) * 120, s.kind, { crit: s.deflected }); this.onPlayerHit(e, s.dmg, true, null, s.deflected ? 14 : s.kind === 'skill' ? 10 : 2);
          if (s.deflected && p.S.hapHeal && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 8); hud.hp(p.hp, p.maxHp); }
          if (!s.pierce) { s.life = 0; break; }
        }
        if ((s.deflected || s.kind === 'skill') && hitProps(this, r, s.dmg) && !s.pierce) s.life = 0;
      }
      if (s.spr.y > FLOOR + 6 && !s.ghost) { s.life = 0; this.fx('puff', s.spr.x, FLOOR - 4, { tint: 0xff8090 }); }
      const cv = this.cameras.main.worldView;
      if (s.spr.x < cv.x - 80 || s.spr.x > cv.right + 80 || s.spr.y < cv.y - 140 || s.spr.y > FLOOR + 60) s.life = Math.min(s.life, 0);
      if (s.life <= 0) { s.spr.destroy(); s.glow && s.glow.destroy(); s.dead = true; }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  updateHitboxes(dt) {
    const p = this.player;
    checkClash(this, dt);
    for (const h of this.hitboxes) {
      h.ttl -= dt; if (h.delay > 0) { h.delay -= dt; continue; }
      if (h.owner && h.owner.gone) { h.ttl = 0; continue; }
      const r = typeof h.rect === 'function' ? h.rect() : h.rect;
      if (h.hostile) { if (!p.dead && !h.hit.has(p) && overlap(r, p.hurtbox())) { if (p.hurt(h.dmg, h.dir || Math.sign(p.spr.x - (r.x + r.w / 2)) || 1)) h.hit.add(p); } continue; }
      if (h.deflect) for (const s of this.shots) if (s.hostile && s.reflectable && !s.dead && overlap(r, { x: s.spr.x - 6, y: s.spr.y - 6, w: 12, h: 12 })) this.deflect(s);
      if (!h.propsDone && h.kind === 'slash') { h.propsDone = true; hitProps(this, r, h.dmg); }
      for (const e of this.targets()) {
        if (h.hit.has(e) || !overlap(r, e.hurtbox())) continue;
        h.hit.add(e);
        if (e.broken && h.kind === 'slash') { this.issen(e); continue; }
        const dir = h.radial !== undefined ? Math.sign(e.hurtbox().x + 6 - h.radial) || 1 : p.face;
        e.damage(h.dmg, (h.kb || 0) * dir, h.kind, { launch: h.launch, crit: h.crit }); this.onPlayerHit(e, h.dmg, !!h.quiet, h);
      }
    }
    this.hitboxes = this.hitboxes.filter(h => h.ttl > 0);
  }
  targets() { const t = this.enemies.filter(e => !e.dead); if (this.boss && this.boss.hittable()) t.push(this.boss); return t; }
  onPlayerHit(e, dmg, ranged, h, post) {
    const p = this.player, run = this.registry.get('run');
    addPosture(this, e, post ?? (h && h.big ? 7 : ranged ? 2 : 4));
    if (h && h.crit && p.S.leech && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 5); hud.hp(p.hp, p.maxHp); }
    if (p.S.chainBolt && (this.combo + 1) % 10 === 0) { const t = nearestTarget(this, p.spr.x, p.spr.y - 20, 260); if (t) this.thunder(t.hurtbox().x + t.hurtbox().w / 2); }
    this.combo++; this.comboT = 1.8; run.maxCombo = Math.max(run.maxCombo, this.combo); hud.combo(this.combo);
    if (this.combo % 15 === 0) { this.popText(p.spr.x, p.spr.y - 50, `${this.combo}연격!`, '#9ad8ff'); this.dropSouls(p.spr.x, p.spr.y - 40, 5); }
    p.sp = Math.min(100, p.sp + (ranged ? 3 : 8) * p.S.spGain); hud.sp(p.sp, p.S.skillCost);
    if (p.S.heal && !ranged && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 1); hud.hp(p.hp, p.maxHp); }
    if (h && h.crit) { sfx.crit(); this.popText(e.hurtbox().x + 6, e.hurtbox().y - 10, '치명!', '#fff0a0'); this.freeze(120); this.shake(180, 3.5); }
    else if (!ranged) { this.freeze(h && h.big ? 95 : 55); this.shake(h && h.big ? 140 : 80, h && h.big ? 3 : 1.6); }
    if (h && h.thunder && p.S.thunder) this.thunder(e.hurtbox().x + e.hurtbox().w / 2);
    if (!ranged || (h && h.crit)) sfx.hit(h && h.big);
  }
  onKill(e) {
    const p = this.player; this.registry.get('run').kills++;
    if (e) { clearPosture(e); if (p.S.boom) soulBoom(this, e, p.S.boom); }
    if (p.S.killSp) { p.sp = Math.min(100, p.sp + p.S.killSp); hud.sp(p.sp, p.S.skillCost); }
    if (!this.targets().some(t => t.broken)) hud.fin(false);
  }
  issen(e) {
    this.hitstopT = 0; this.slowK = 1; this.slowT = 0; this.anims.globalTimeScale = 1; this.tweens.timeScale = 1; this.time.timeScale = 1; this.physics.world.timeScale = 1;
    issen(this, e);
  }
  // 결계를 풀거나 장수를 쓰러뜨리면: 축복 셋 중 하나
  blessing(title, then) {
    if (Q.has('nobless')) { then && then(); return; }
    this.time.delayedCall(700, () => {
      if (this.player.dead) return;
      this.paused = true; this.inShop = true; this.setFrozen(true); sfx.bell();
      openBless(title, id => {
        const p = this.player, S = p.S = stats(); const dh = S.maxHp - p.maxHp; p.maxHp = S.maxHp; p.hp = clamp(p.hp + Math.max(0, dh), 1, p.maxHp); p.airDashes = S.airDash;
        hud.hp(p.hp, p.maxHp); hud.sp(p.sp, S.skillCost);
        if (id) { hud.banner('축복을 새겼다', BLESS[id].name); this.pSpirit.explode(30, p.spr.x, p.spr.y - 20); this.fx('ring', p.spr.x, p.spr.y - 20, { tint: 0xffd27a, scale: 1.4 }); }
        this.inShop = false; this.paused = false; this.setFrozen(false);
        then && then();
      });
    });
  }
  // ---------- 혼·회복 구슬 ----------
  dropSouls(x, y, n) {
    n = Math.round(n * (this.player ? this.player.S.soulK : 1));
    for (let i = 0; i < n; i++) {
      const s = this.add.sprite(x, y, 'soul').play('soul').setDepth(31).setBlendMode('ADD');
      const a = rnd(-Math.PI * 0.9, -Math.PI * 0.1), v = rnd(60, 160);
      this.pickups.push({ spr: s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: -i * 0.012, kind: 'soul' });
    }
  }
  dropHeal(x, y) {
    const s = this.add.sprite(x, y, 'orb_j').play('orb_j').setDepth(30).setBlendMode('ADD');
    this.pickups.push({ spr: s, vx: rnd(-40, 40), vy: -140, t: 0, kind: 'heal' });
  }
  updatePickups(dt) {
    const p = this.player, px = p.spr.x, py = p.spr.y - 16;
    this.soulSfxT -= dt;
    for (const o of this.pickups) {
      o.t += dt; const s = o.spr;
      if (o.t < 0.45 || p.dead) { o.vy += 420 * dt; o.vx *= 0.97; s.x += o.vx * dt; s.y += o.vy * dt; if (s.y > FLOOR - 4) { s.y = FLOOR - 4; o.vy *= -0.4; } }
      else {
        const dx = px - s.x, dy = py - s.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(520, 120 + (o.t - 0.45) * 900);
        s.x += dx / d * sp * dt; s.y += dy / d * sp * dt;
        if (d < 10) {
          o.done = true; s.destroy();
          if (o.kind === 'soul') { addSoul(1); if (this.soulSfxT <= 0) { sfx.soul(); this.soulSfxT = 0.04; } }
          else { p.hp = Math.min(p.maxHp, p.hp + 10); p.sp = Math.min(100, p.sp + 6); hud.hp(p.hp, p.maxHp); hud.sp(p.sp, p.S.skillCost); this.num(px, py - 24, 10, 'g'); sfx.pickup(); this.pSpirit.explode(10, px, py); }
        }
      }
    }
    this.pickups = this.pickups.filter(o => !o.done);
  }
  // ---------- 탐험 ----------
  openChest(c) {
    c.open = true; c.s.setFrame(1); c.glow && c.glow.destroy();
    SAVE.opened = SAVE.opened || []; SAVE.opened.push(c.id);
    sfx.chest(); this.freeze(80); this.shake(120, 2);
    this.fx('ring', c.x, c.y - 10, { tint: 0xffd27a, scale: 1 }); this.pSpirit.explode(20, c.x, c.y - 10);
    const rw = c.rw || { soul: 20 };
    if (rw.soul) this.dropSouls(c.x, c.y - 14, rw.soul);
    if (rw.sword) { grant('sword', rw.sword); hud.banner('검을 얻었다', SWORDS[rw.sword].name); hud.toast(`<b>${esc(SWORDS[rw.sword].name)}</b> — ${esc(SWORDS[rw.sword].desc)}<br>산신각에서 바꿔 쥘 수 있다`); }
    if (rw.tal) { grant('tal', rw.tal); hud.banner('부적을 얻었다', TALS[rw.tal].name); hud.toast(`<b>${esc(TALS[rw.tal].name)}</b> — ${esc(TALS[rw.tal].desc)}`); this.player.S = stats(); }
    writeSave();
  }
  setFrozen(on) {
    if (on) { this.physics.world.pause(); this.anims.pauseAll(); this.tweens.pauseAll(); this.time.paused = true; }
    else { this.physics.world.resume(); this.anims.resumeAll(); this.tweens.resumeAll(); this.time.paused = false; clearInput(); }
  }
  pray(s) {
    const p = this.player;
    this.cp = s.x; this.paused = true; this.inShop = true; this.setFrozen(true);
    p.hp = p.maxHp; p.sp = 100; sfx.bell(); this.pSpirit.explode(30, s.x, s.y - 20);
    writeSave();
    openShrine(() => {
      const S = p.S = stats(); p.maxHp = S.maxHp; p.hp = p.maxHp; p.airDashes = S.airDash;
      hud.hp(p.hp, p.maxHp); hud.sp(p.sp, S.skillCost); hud.soul(SAVE.soul);
      this.inShop = false; this.paused = false; this.setFrozen(false);
    });
  }
  updateArenas() {
    const p = this.player;
    for (const a of this.arenas) {
      if (a.state === 0 && p.spr.x > a.trigger) {
        a.state = 1; this.lock = a; this.relayout();
        this.walls = [a.l, a.r].map(x => { const w = this.add.sprite(x, FLOOR, 'pillar').setOrigin(0.5, 1).setDepth(35).setBlendMode('ADD').setTint(0xff5070).setAlpha(0).setScale(0.5, 1); w.play('pillar'); this.tweens.add({ targets: w, alpha: 0.55, duration: 300 }); return w; });
        sfx.warn(); this.flash(100, 255, 80, 120); hud.banner('', '결계');
        this.spawnWave(a);
      }
      if (a.state === 1) {
        p.spr.x = clamp(p.spr.x, a.l + 8, a.r - 8);
        if (!this.enemies.some(e => !e.dead && e.arena === a) && !a.pending) {
          if (a.wave < a.waves.length) this.spawnWave(a);
          else { a.state = 2; this.lock = null; this.relayout(); this.walls.forEach(w => this.tweens.add({ targets: w, alpha: 0, duration: 400, onComplete: () => w.destroy() })); sfx.pickup(); hud.banner('', '결계 해제'); this.dropSouls(p.spr.x, p.spr.y - 60, 15); this.blessing(`${this.st.sub} · 결계를 풀었다`); }
        }
      }
    }
  }
  spawnWave(a) {
    const wv = a.waves[a.wave++]; a.pending = wv.length;
    wv.forEach(([type, dx, y], i) => this.time.delayedCall(150 + i * 260, () => {
      const x = clamp(this.player.spr.x + dx, a.l + 20, a.r - 20);
      this.pPetal.explode(14, x, (y || FLOOR) - 14); this.fx('ring', x, (y || FLOOR) - 14, { tint: 0xff9ab0 });
      const e = this.spawn(type, x, y); e.arena = a; e.aggro = true; a.pending--;
    }));
  }
  togglePause() {
    if (this.ending || (this.player && this.player.dead) || this.inShop) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.setFrozen(true); sfx.ui();
      const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(16px*var(--s))">멈춤</div>
        <div class="btn" id="rs">계속하기</div><div class="row"><div class="btn sm" id="mu">${isMuted() ? '소리 켜기' : '소리 끄기'}</div><div class="btn sm" id="qt">처음으로</div></div>
        <div class="hint">${KEYS_HINT}</div></div>`);
      s.querySelector('#rs').onclick = () => this.togglePause();
      s.querySelector('#mu').onclick = e => { setMuted(!isMuted()); e.target.textContent = isMuted() ? '소리 켜기' : '소리 끄기'; };
      s.querySelector('#qt').onclick = () => { hideScreen(); stopMusic(); writeSave(); this.paused = false; this.time.paused = false; this.scene.start('title'); };
    } else { hideScreen(); this.setFrozen(false); }
  }
  nextStage() {
    this.ending = true; const p = this.player;
    writeSave(); this.cameras.main.fadeOut(700, 0, 0, 0); sfx.bell();
    this.time.delayedCall(720, () => this.scene.restart({ stage: this.si + 1, carry: { hp: Math.min(p.maxHp, p.hp + 30), sp: p.sp } }));
  }
  gameOver() {
    const run = this.registry.get('run'); run.deaths++;
    stopMusic(); sfx.die(); this.ending = true; writeSave();
    this.time.delayedCall(1400, () => {
      hud.show(false);
      const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(18px*var(--s));color:#ffb0b8">쓰러졌다</div>
        <div class="hint">달빛은 아직 꺼지지 않았다. 모은 혼과 장비는 그대로다.</div>
        <div class="btn" id="re">${this.cp != null ? '산신각에서 다시' : '다시 일어서기'}</div><div class="btn sm" id="tt">처음으로</div></div>`);
      const retry = () => { input.onAny = null; hideScreen(); this.scene.restart({ stage: this.si, cp: this.cp }); };
      s.querySelector('#re').onclick = retry; s.querySelector('#tt').onclick = () => { input.onAny = null; hideScreen(); this.scene.start('title'); };
      input.onAny = a => { if (a === 'attack' || a === 'jump') retry(); };
    });
  }
  victory() {
    const run = this.registry.get('run'), sec = Math.round((Date.now() - run.t0) / 1000);
    // 다음 여정은 축복 없이 시작한다 (검·부적·수련은 남는다)
    const blessNames = Object.keys(SAVE.bless || {}).map(k => esc(BLESS[k].name)).join(' · ') || '없음';
    SAVE.cleared = (SAVE.cleared || 0) + 1; SAVE.stage = 0; SAVE.bless = {}; writeSave();
    const score = (sec < 420 ? 3 : sec < 720 ? 2 : 1) + (run.hits < 8 ? 2 : run.hits < 18 ? 1 : 0) + (run.deaths === 0 ? 1 : 0) + (run.maxCombo >= 25 ? 1 : 0);
    const rank = score >= 7 ? 'S' : score >= 5 ? 'A' : score >= 3 ? 'B' : 'C';
    this.time.delayedCall(3200, () => {
      stopMusic(); sfx.win(); hud.show(false);
      const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(18px*var(--s))">月下 平定<small>달 아래 사원이 고요해졌다</small></div>
        <div class="rank">${rank}</div>
        <div class="stat">걸린 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초 · 맞은 횟수 ${run.hits} · 최대 연격 ${run.maxCombo} · 쓰러짐 ${run.deaths} · 벤 요괴 ${run.kills}<br>합 ${run.clashes || 0} · 간파 ${run.dodges || 0} · 일섬 ${run.issen || 0} · 모은 혼 ${SAVE.soul}<br>새긴 축복 ${blessNames}</div>
        <div class="row"><div class="btn" id="ag">다시 하기</div><div class="btn sm" id="cr">만든 것들</div></div></div>`);
      s.querySelector('#ag').onclick = () => { hideScreen(); this.scene.start('game', { stage: 0, fresh: true }); };
      s.querySelector('#cr').onclick = () => credits(() => { hideScreen(); this.scene.start('title'); });
    });
  }
  bossIntro() {
    const st = this.st;
    this.lock = { l: 0, r: st.width }; this.relayout();
    const B = { fox: [Boss, 'boss', '구미호 여제', '월희 月姬', '월희'], dok: [DokBoss, 'dok', '도깨비 장수', '두두리 豆豆里', '두두리'], rep: [RepBoss, 'duel', '저승 검귀', '흑립 黑笠', '흑립'] }[st.boss] || [Boss, 'boss', '구미호 여제', '월희 月姬', '월희'];
    playMusic(B[1]); hud.bossName(B[2], B[4]); hud.posture(0);
    this.boss = new B[0](this, st.width * 0.72, 40);
    this.time.delayedCall(1300, () => { hud.banner(B[2], B[3], true); });
  }
  // 장수를 쓰러뜨림 (마지막 장이 아니면): 혼, 축복, 다음 장
  bossDown(name) {
    const p = this.player; hud.boss(false); hud.fin(false); this.lock = null; this.relayout();
    this.time.delayedCall(1200, () => { sfx.win(); hud.banner('쓰러뜨렸다', name); });
    const c = name.charCodeAt(name.length - 1) - 0xac00, josa = c >= 0 && c < 11172 && c % 28 ? '을' : '를';
    this.blessing(`${name}${josa} 베었다`, () => this.time.delayedCall(900, () => { if (!p.dead) this.nextStage(); }));
  }
}

/* ============ 시작 ============ */
layout();
game = new Phaser.Game({
  type: Phaser.WEBGL, parent: 'view', width: V.W, height: V.H, backgroundColor: '#05040f',
  pixelArt: true, roundPixels: true, antialias: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 980 }, debug: false, tileBias: 8 } },
  input: { keyboard: false, gamepad: false, touch: false, mouse: false },
  audio: { noAudio: true },
  fps: { target: 60, smoothStep: true },
  scene: [Boot, Title, Game],
});
window.__game = game;
bindTouch($('ctrl'));
document.addEventListener('pointerdown', () => initAudio(), { passive: true });
document.addEventListener('keydown', () => initAudio(), { passive: true });
document.addEventListener('visibilitychange', () => { const g = game.scene.getScene('game'); if (document.hidden && g && g.sys.isActive() && !g.paused) g.togglePause(); });
