// 월하검 (月下劍) — 구미호의 사원
// Phaser 3 횡스크롤 보스 액션. 배경·캐릭터는 3D 모델을 도트로 렌더한 아틀라스, 하늘·이펙트는 FastNoiseLite 절차 생성.
import * as G from './gen.js';
import { sfx, initAudio, playMusic, stopMusic, setMuted, isMuted } from './audio.js';
import { input, pollInput, clearInput, bindTouch } from './input.js';
import { STAGES } from './stages.js';

const Phaser = window.Phaser;
const BASE_W = 384, BASE_H = 216, FLOOR = 192;
let VW = BASE_W, VH = BASE_H;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const Q = new URLSearchParams(location.search); // 테스트용: ?stage=2 &god
if (isTouch) document.body.classList.add('touch');

/* ============ 화면 배치 (세로: 위 게임/아래 조작부, 가로: 꽉 채움 + 반투명 조작) ============ */
let game = null;
function layout() {
  const W = window.innerWidth, H = window.innerHeight;
  const portrait = isTouch && H > W * 1.05;
  document.body.classList.toggle('land', isTouch && !portrait);
  const stage = $('stage'), view = $('view');
  let sw = W, sh = H;
  if (portrait) {
    const ctrlH = clamp(H * 0.36, 230, 360);
    sh = H - ctrlH;
    VW = BASE_W;
    VH = clamp(Math.round(BASE_W * sh / sw), BASE_H, 400); // 세로 화면은 하늘을 더 보여 준다
  } else {
    VH = BASE_H;
    VW = clamp(Math.round(BASE_H * sw / sh), BASE_W, 468);
  }
  const s = Math.min(sw / VW, sh / VH);
  const dw = Math.floor(VW * s), dh = Math.floor(VH * s);
  stage.style.height = (portrait ? Math.min(sh, dh) : sh) + 'px';
  view.style.width = dw + 'px'; view.style.height = dh + 'px';
  document.documentElement.style.setProperty('--s', (s).toFixed(3));
  if (game) { game.scale.setGameSize(VW, VH); game.scale.refresh(); game.events.emit('relayout'); }
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 120));

/* ============ HUD / 화면 (DOM) ============ */
const hud = {
  show(on) { $('hud').style.display = on ? '' : 'none'; },
  hp(v, max) { const p = (clamp(v / max, 0, 1) * 100).toFixed(1) + '%'; $('hp').style.width = p; $('hpg').style.width = p; },
  sp(v) { $('sp').style.width = clamp(v, 0, 100) + '%'; $('spm').classList.toggle('ready', v >= 50); $('sklfill').style.height = clamp(v, 0, 100) + '%'; document.querySelector('.b.skl').classList.toggle('ready', v >= 50); },
  boss(on, v = 1) { $('bossbar').style.display = on ? 'block' : 'none'; const p = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; $('bhp').style.width = p; $('bhpg').style.width = p; },
  combo(n) { const c = $('combo'); if (n >= 3) { c.innerHTML = n + '<small>연격</small>'; c.style.opacity = 1; } else c.style.opacity = 0; },
  banner(sub, title, boss = false) { const b = $('banner'); b.querySelector('.s').textContent = sub; b.querySelector('.t').textContent = title; b.className = ''; void b.offsetWidth; b.className = 'show' + (boss ? ' boss' : ''); },
};
const KEYS_HINT = isTouch ? '' : '<b>←→</b> 이동 · <b>Z/J</b> 베기 · <b>X/K/Space</b> 도약(2단) · <b>C/L/Shift</b> 질풍 · <b>V/I</b> 월광참 · <b>↓+도약</b> 들보 내려가기 · <b>Esc</b> 멈춤';
function screen(html, cls = '') { const s = $('screen'); s.className = 'on ' + cls; s.innerHTML = html; return s; }
function hideScreen() { $('screen').className = ''; $('screen').innerHTML = ''; }
const CREDITS_HTML = `<div class="credits">
<b>엔진</b> Phaser 3.90 (MIT, Phaser Studio Inc.) · <b>노이즈</b> FastNoiseLite (MIT, © 2023 Jordan Peck) · <b>렌더</b> three.js (MIT)<br>
<b>글꼴</b> Galmuri11 (SIL OFL 1.1, © 2019–2025 Lee Minseo)<br>
<b>3D 배경·잡몹 (도트로 다시 렌더, 색 보정·축소·외곽선 변경)</b><br>
Tiered Pagoda · Small Shrine Hall · Andon Floor Lantern · Buddhist Temple Hall · Temple Bell Tower · Cherry Blossom Tree · Torii Gate · Red Fox — Polyfork (polyfork.dev), CC BY 4.0<br>
Five-tier pagoda — Scenario (AI 생성), CC BY 4.0<br>
Mannequin medium (임시 캐릭터) — KayKit / Kay Lousberg, CC0<br>
자세한 출처와 링크는 CREDITS.md에 있습니다. 음악·효과음은 WebAudio로 직접 합성했습니다.</div>`;

/* ============ 부팅 ============ */
const ANIMS = {
  hero: { idle: [8, -1], run: [14, -1], rise: [8, -1], fall: [8, -1], land: [14, 0], atk1: [20, 0], atk2: [20, 0], atk3: [16, 0], dash: [18, 0], hurt: [12, 0], die: [10, 0], skill: [16, 0], air: [18, 0] },
  fox: { idle: [6, -1], run: [14, -1], walk: [10, -1] },
  boss: { idle: [8, -1], cast: [10, -1], raise: [7, 0], shoot: [12, 0], claw: [16, 0], hurt: [10, 0], die: [6, 0], float: [6, -1] },
};
const ANCHOR = {};

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    this.load.atlas('props', 'assets/props.png', 'assets/props.json');
    this.load.atlas('hero', 'assets/hero.png', 'assets/hero.json');
    this.load.atlas('fox', 'assets/fox.png', 'assets/fox.json');
    this.load.atlas('boss', 'assets/boss.png', 'assets/boss.json');
  }
  create() {
    const t0 = performance.now();
    const T = this.textures;
    T.addCanvas('sky_night', G.sky([0x05040f, 0x0b0a22, 0x15123a, 0x221a52, 0x33246a, 0x4a2f78, 0x6a3a7c], 480, 420));
    T.addCanvas('sky_dusk', G.sky([0x07051a, 0x120c30, 0x231450, 0x3a1a62, 0x5a2266, 0x86305e, 0xb8505a], 480, 420));
    T.addCanvas('sky_red', G.sky([0x0a0208, 0x1e0612, 0x380a1a, 0x5a0f22, 0x821a26, 0xb02a28, 0xe0582a], 480, 420));
    T.addCanvas('stars', G.stars(480, 300));
    T.addCanvas('moon', G.moon(30, false)); T.addCanvas('moon_red', G.moon(30, true));
    T.addCanvas('halo', G.halo(220, 0xb8c0ff)); T.addCanvas('glow', G.halo(64, 0xffffff));
    T.addCanvas('clouds', G.clouds(512, 110, 3)); T.addCanvas('clouds2', G.clouds(512, 80, 9, [0x3a3478, 0x5e58a6, 0x8e8ad0, 0xc0c0f0], -0.12));
    T.addCanvas('clouds_red', G.clouds(512, 110, 3, [0x3a0a1a, 0x6a1428, 0x9a2a30, 0xd0584a]));
    T.addCanvas('mtn_far', G.mountains(512, 140, 5, 0.62, 0.42, [0x1c1842, 0x252056, 0x342c6c]));
    T.addCanvas('mtn_near', G.mountains(512, 110, 8, 0.45, 0.4, [0x110e28, 0x181436, 0x231c48], false));
    T.addCanvas('mist', G.mist(512, 48, 21)); T.addCanvas('mist_red', G.mist(512, 48, 22, 0xd86070));
    T.addCanvas('ground', G.ground(2048, 96)); T.addCanvas('lip', G.lip(256, 6)); T.addCanvas('beam', G.beam(256, 9));
    T.addCanvas('warn', G.warnMark());
    const px = T.addCanvas('px', G.pixels());
    px.add('dot', 0, 0, 0, 2, 2); px.add('petal', 0, 4, 0, 3, 2); px.add('ember', 0, 8, 0, 2, 2); px.add('spirit', 0, 12, 0, 2, 2);
    const sheets = {
      ff_b: G.foxfire(G.PAL_FIRE.blue), ff_r: G.foxfire(G.PAL_FIRE.red, 52), ff_g: G.foxfire(G.PAL_FIRE.gold, 53),
      orb_r: G.orb(G.PAL_FIRE.red), orb_b: G.orb(G.PAL_FIRE.blue, 14, 4, 62), orb_j: G.orb(G.PAL_FIRE.jade, 10, 4, 63),
      sl1: G.slash('sl1'), sl2: G.slash('sl2'), sl3: G.slash('sl3'), air: G.slash('air'), claw: G.claw(), wave: G.crescentWave(),
      spark: G.spark(), puff: G.puff(), pillar: G.pillar(), tail: G.tailSeg(), ring: G.ring(), digits: G.digits(), digits_r: G.digits(0xff7a8a), digits_g: G.digits(0xffe07a),
    };
    for (const [k, s] of Object.entries(sheets)) G.addSheet(this, k, s);
    const fxA = { ff_b: [12, -1], ff_r: [12, -1], ff_g: [12, -1], orb_r: [12, -1], orb_b: [12, -1], orb_j: [12, -1], sl1: [26, 0], sl2: [26, 0], sl3: [22, 0], air: [26, 0], claw: [20, 0], wave: [14, -1], spark: [24, 0], puff: [16, 0], pillar: [18, -1], ring: [22, 0] };
    for (const [k, [fr, rep]] of Object.entries(fxA)) this.anims.create({ key: k, frames: this.anims.generateFrameNumbers(k), frameRate: fr, repeat: rep });
    for (const [ch, defs] of Object.entries(ANIMS)) {
      const names = this.textures.get(ch).getFrameNames();
      for (const [an, [fr, rep]] of Object.entries(defs)) {
        const fs = names.filter(n => n.startsWith(an + '_')).sort((a, b) => +a.split('_')[1] - +b.split('_')[1]);
        if (fs.length) this.anims.create({ key: ch + '_' + an, frames: fs.map(f => ({ key: ch, frame: f })), frameRate: fr, repeat: rep });
      }
      // 발 위치(불투명 최하단)를 기준점으로
      const f = this.textures.getFrame(ch, 'idle_0');
      const bottom = f.y + f.cutHeight; // trimmed 시 f.y = spriteSourceSize.y
      ANCHOR[ch] = { w: f.realWidth, h: f.realHeight, feet: f.realHeight > 0 ? (this.textures.get(ch).get('idle_0').data.spriteSourceSize.y + f.cutHeight) : bottom };
    }
    console.log('textures baked in', Math.round(performance.now() - t0), 'ms');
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
    buildBackdrop(this, STAGES[2], true);
    this.cameras.main.setScroll(60, BASE_H - VH);
    hud.show(false);
    const s = screen(`<div class="panel">
      <div class="logo">月下劍<small>월하검 · 구미호의 사원</small></div>
      <div class="hint" style="max-width:90%">달이 붉게 물드는 밤, 여우 사원의 아홉 꼬리 여제를 베어라.</div>
      <div class="row"><div class="btn" id="go">시 작</div></div>
      <div class="row"><div class="btn sm" id="cr">만든 것들</div><div class="btn sm" id="mu">${isMuted() ? '소리 켜기' : '소리 끄기'}</div></div>
      <div class="hint">${KEYS_HINT || '왼쪽 원: 이동 · 오른쪽: 베기 / 도약 / 질풍 / 월광참'}</div>
      <div class="hint blink">${isTouch ? '시작을 누르세요' : 'Enter / Z 로 시작'}</div></div>`);
    const start = () => { if (this._go) return; this._go = true; initAudio(); sfx.bell(); hideScreen(); this.cameras.main.fadeOut(500, 0, 0, 0); this.time.delayedCall(520, () => this.scene.start('game', { stage: 0, fresh: true })); };
    s.querySelector('#go').onclick = start;
    s.querySelector('#cr').onclick = () => { initAudio(); sfx.ui(); credits(() => this.scene.restart()); };
    s.querySelector('#mu').onclick = e => { initAudio(); setMuted(!isMuted()); e.target.textContent = isMuted() ? '소리 켜기' : '소리 끄기'; };
    input.onAny = a => { if (a === 'attack' || a === 'pause' || a === 'jump') start(); };
    this.events.once('shutdown', () => { input.onAny = null; });
  }
  update(t) { this.cameras.main.scrollX = 60 + Math.sin(t / 4000) * 40; updateBackdrop(this, 16); }
}
function credits(back) {
  const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(14px*var(--s))">만든 것들</div>${CREDITS_HTML}<div class="btn sm" id="bk">돌아가기</div></div>`);
  s.querySelector('#bk').onclick = () => { sfx.ui(); back(); };
}

/* ============ 배경 ============ */
function buildBackdrop(sc, st, title = false) {
  const L = sc.bg = { tiles: [] };
  const red = false;
  L.sky = sc.add.image(0, BASE_H, st.sky || 'sky_night').setOrigin(0, 1).setScrollFactor(0, 1).setDepth(-100);
  L.skyRed = sc.add.image(0, BASE_H, 'sky_red').setOrigin(0, 1).setScrollFactor(0, 1).setDepth(-99).setAlpha(0);
  L.stars = sc.add.image(0, BASE_H - 150, 'stars').setOrigin(0, 1).setScrollFactor(0, 1).setDepth(-98).setAlpha(0.9);
  const mx = st.moon ? st.moon[0] : 0.72, my = st.moon ? st.moon[1] : 62, ms = st.moon ? st.moon[2] : 1;
  L.halo = sc.add.image(0, my, 'halo').setScrollFactor(0, 1).setDepth(-97).setBlendMode('ADD').setScale(ms).setAlpha(0.8);
  L.moon = sc.add.image(0, my, 'moon').setScrollFactor(0, 1).setDepth(-96).setScale(ms);
  L.moonRed = sc.add.image(0, my, 'moon_red').setScrollFactor(0, 1).setDepth(-95).setScale(ms).setAlpha(0);
  L.moonFx = mx;
  const ts = (key, y, h, d, f, a = 1) => { const o = sc.add.tileSprite(0, y, 512, h, key).setOrigin(0, 0).setScrollFactor(0, 1).setDepth(d).setAlpha(a); L.tiles.push([o, f]); return o; };
  L.cl1 = ts('clouds', 4, 110, -97.5, 0.04, 0.85);
  L.cl1r = ts('clouds_red', 4, 110, -97.4, 0.04, 0); L.cl1r.setAlpha(0);
  L.mtf = ts('mtn_far', 58, 140, -90, 0.08);
  L.mtn = ts('mtn_near', 92, 110, -86, 0.14);
  L.cl2 = ts('clouds2', 96, 80, -84, 0.2, 0.4);
  L.mist1 = ts('mist', 150, 48, -80, 0.22, 0.9);
  for (const [k, x, y] of st.far || []) sc.add.image(x, y || 178, 'props', k).setOrigin(0.5, 1).setScrollFactor(0.3, 1).setDepth(-78);
  L.mist2 = ts('mist', 162, 48, -70, 0.42, 0.8);
  for (const [k, x, y, fl] of st.mid || []) sc.add.image(x, y || 190, 'props', k).setOrigin(0.5, 1).setScrollFactor(0.55, 1).setDepth(-60).setFlipX(!!fl).setTint(0x9890c8);
  L.mist3 = ts('mist', 172, 48, -55, 0.7, 0.55);
  // 가까운 배경(플레이어 뒤, 1배속)
  for (const [k, x, y, fl] of st.back || []) {
    const im = sc.add.image(x, y || FLOOR, 'props', k).setOrigin(0.5, 1).setDepth(-30).setFlipX(!!fl);
    if (k !== 'near_lantern') im.setTint(k === 'near_tree' ? 0x7a70a8 : 0xb0a8d8);
    if (k === 'near_lantern') { const g = sc.add.image(x, (y || FLOOR) - 14, 'glow').setBlendMode('ADD').setTint(0xffa040).setScale(1.0).setDepth(-29).setAlpha(0.55); sc.tweens.add({ targets: g, alpha: 0.3, duration: rnd(300, 600), yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3] }); }
  }
  // 전경 실루엣
  for (const [k, x, y, sf] of st.fore || []) sc.add.image(x, y || 236, 'props', k).setOrigin(0.5, 1).setScrollFactor(sf || 1.3, 1).setDepth(60).setTint(0x0b0818).setAlpha(0.95);
  // 꽃잎
  L.petals = sc.add.particles(0, 0, 'px', { frame: 'petal', x: { min: -20, max: 500 }, y: BASE_H - VH - 10, lifespan: 9000, speedX: { min: -24, max: -8 }, speedY: { min: 10, max: 22 }, rotate: { min: 0, max: 360 }, frequency: st.petals || 380, alpha: { start: 1, end: 0.4 } }).setScrollFactor(0, 1).setDepth(55);
  L.update = (sc2, t) => {
    const cam = sc2.cameras.main;
    L.moon.x = L.moonRed.x = L.halo.x = VW * L.moonFx - cam.scrollX * 0.02;
    for (const [o, f] of L.tiles) { o.width = VW + 4; o.tilePositionX = cam.scrollX * f + (o === L.cl1 || o === L.cl1r ? t * 0.004 : o === L.cl2 ? t * 0.009 : o.texture.key.startsWith('mist') ? t * 0.006 : 0); }
  };
  if (title) { sc.cameras.main.setBounds(0, BASE_H - VH, 2000, VH); }
  return L;
}
function updateBackdrop(sc, t) { sc.bg && sc.bg.update(sc, sc.time.now); }

/* ============ 게임 ============ */
class Game extends Phaser.Scene {
  constructor() { super('game'); }
  init(d) {
    this.si = d.stage || 0; this.st = STAGES[this.si];
    if (d.fresh || !this.registry.get('run')) this.registry.set('run', { t0: Date.now(), hits: 0, maxCombo: 0, deaths: 0 });
    this.carry = d.carry || null;
  }
  create() {
    const st = this.st, cam = this.cameras.main;
    this.physics.world.gravity.y = 980;
    this.physics.world.setBounds(0, -400, st.width, 800);
    this.physics.world.checkCollision.down = false; this.physics.world.checkCollision.up = false;
    buildBackdrop(this, st);
    this.buildLevel();
    this.enemies = []; this.shots = []; this.hitboxes = []; this.timers = [];
    this.hitstopT = 0; this.slowT = 0; this.slowK = 1; this.combo = 0; this.comboT = 0;
    this.player = new Player(this, st.spawn || 40, FLOOR);
    if (this.carry) { this.player.hp = this.carry.hp; this.player.sp = this.carry.sp; }
    hud.show(true); hud.hp(this.player.hp, this.player.maxHp); hud.sp(this.player.sp); hud.boss(false);
    this.physics.add.collider(this.player.spr, this.solids);
    this.physics.add.collider(this.player.spr, this.beams, null, (p) => this.player.dropT <= 0 && p.body.velocity.y >= 0);
    this.enemyGroup = this.physics.add.group();
    this.physics.add.collider(this.enemyGroup, this.solids);
    this.physics.add.collider(this.enemyGroup, this.beams);
    // 카메라
    cam.setBounds(0, BASE_H - VH, st.width, VH);
    cam.startFollow(this.player.spr, true, 0.12, 0.12, 0, 30);
    cam.setDeadzone(40, 60);
    cam.setRoundPixels(true);
    if (cam.postFX) cam.postFX.addVignette(0.5, 0.48, 0.92, 0.28);
    cam.fadeIn(600, 0, 0, 0);
    this.events.on('relayout', this.relayout, this); this.game.events.on('relayout', this.relayout, this);
    this.events.once('shutdown', () => { this.game.events.off('relayout', this.relayout, this); });
    // 파티클 풀
    this.pDot = this.add.particles(0, 0, 'px', { frame: 'dot', lifespan: { min: 250, max: 600 }, speed: { min: 40, max: 160 }, scale: { start: 1, end: 0 }, gravityY: 300, emitting: false, blendMode: 'ADD' }).setDepth(45);
    this.pEmber = this.add.particles(0, 0, 'px', { frame: 'ember', lifespan: { min: 500, max: 1200 }, speed: { min: 20, max: 120 }, angle: { min: 200, max: 340 }, gravityY: -40, alpha: { start: 1, end: 0 }, emitting: false, blendMode: 'ADD' }).setDepth(46);
    this.pSpirit = this.add.particles(0, 0, 'px', { frame: 'spirit', lifespan: { min: 400, max: 900 }, speed: { min: 20, max: 90 }, gravityY: -60, alpha: { start: 1, end: 0 }, emitting: false, blendMode: 'ADD' }).setDepth(46);
    this.pPetal = this.add.particles(0, 0, 'px', { frame: 'petal', lifespan: { min: 700, max: 1500 }, speed: { min: 30, max: 140 }, gravityY: 60, rotate: { min: 0, max: 360 }, alpha: { start: 1, end: 0 }, emitting: false }).setDepth(46);
    // 적 배치
    for (const e of st.enemies || []) this.spawn(e[0], e[1], e[2]);
    this.arenas = (st.arenas || []).map(a => ({ ...a, state: 0, wave: 0 }));
    this.lock = null;
    if (st.boss) this.time.delayedCall(900, () => this.bossIntro());
    else { this.time.delayedCall(400, () => { hud.banner(st.sub, st.name); sfx.bell(); }); playMusic(st.music); }
    this.paused = false;
    $('pausebtn').onclick = () => this.togglePause();
    input.onAny = null;
    this.relayout();
  }
  relayout() {
    const cam = this.cameras.main; if (!cam) return;
    const b = this.lock ? { x: this.lock.l, w: this.lock.r - this.lock.l } : { x: 0, w: this.st.width };
    cam.setBounds(b.x, BASE_H - VH, Math.max(b.w, VW), VH);
    if (this.bg && this.bg.petals) this.bg.petals.setPosition(0, 0);
  }
  buildLevel() {
    const st = this.st;
    this.solids = []; this.beams = [];
    for (const [x, y, w, h] of st.solids) {
      const z = this.add.zone(x + w / 2, y + h / 2, w, h); this.physics.add.existing(z, true); this.solids.push(z);
      this.add.tileSprite(x, y, w, h + 40, 'ground').setOrigin(0, 0).setTilePosition(x, y - FLOOR).setDepth(5);
      this.add.tileSprite(x, y - 1, w, 6, 'lip').setOrigin(0, 0).setTilePosition(x, 0).setDepth(6);
      // 옆면 어둡게
      this.add.rectangle(x, y, 2, h + 40, 0x0a0816).setOrigin(0, 0).setDepth(6);
      this.add.rectangle(x + w - 2, y, 2, h + 40, 0x0a0816).setOrigin(0, 0).setDepth(6);
    }
    for (const [x, y, w] of st.beams || []) {
      const z = this.add.zone(x + w / 2, y + 3, w, 6); this.physics.add.existing(z, true);
      z.body.checkCollision.down = false; z.body.checkCollision.left = false; z.body.checkCollision.right = false; this.beams.push(z);
      this.add.tileSprite(x, y, w, 9, 'beam').setOrigin(0, 0).setTilePosition(x, 0).setDepth(6);
      // 기둥
      this.add.rectangle(x + 4, y + 9, 3, FLOOR - y - 9, 0x3a0c18).setOrigin(0, 0).setDepth(4);
      this.add.rectangle(x + w - 7, y + 9, 3, FLOOR - y - 9, 0x3a0c18).setOrigin(0, 0).setDepth(4);
    }
    // 낭떠러지 아래 어둠
    this.add.rectangle(0, FLOOR + 30, st.width, 200, 0x05040c).setOrigin(0, 0).setDepth(3);
  }
  // ---------- 공용 효과 ----------
  fx(key, x, y, o = {}) {
    const s = this.add.sprite(x, y, key).setDepth(o.depth ?? 40).setFlipX(!!o.flip).setScale(o.scale || 1).setAngle(o.angle || 0);
    if (o.blend !== false) s.setBlendMode('ADD');
    if (o.tint) s.setTint(o.tint);
    if (o.origin) s.setOrigin(...o.origin);
    s.play(key); s.once('animationcomplete', () => s.destroy());
    if (o.follow) s.update = () => { s.x = o.follow.x + (o.fx || 0); s.y = o.follow.y + (o.fy || 0); };
    return s;
  }
  num(x, y, n, kind = '') {
    const s = String(Math.round(n)), key = kind === 'r' ? 'digits_r' : kind === 'g' ? 'digits_g' : 'digits';
    const c = this.add.container(x, y).setDepth(80);
    [...s].forEach((ch, i) => c.add(this.add.image((i - s.length / 2) * 4 + 2, 0, key, +ch)));
    this.tweens.add({ targets: c, y: y - 14, duration: 450, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 380, duration: 250, onComplete: () => c.destroy() });
  }
  freeze(ms) { this.hitstopT = Math.max(this.hitstopT, ms / 1000); }
  slow(k, sec) { this.slowK = k; this.slowT = sec; }
  shake(ms, k) { this.cameras.main.shake(ms, k / 216); }
  flash(ms = 120, r = 255, g = 255, b = 255) { this.cameras.main.flash(ms, r, g, b); }
  addHitbox(h) { this.hitboxes.push(h); return h; } // {rect, dmg, ttl, hostile, kb, from, hit:Set}
  shot(o) { this.shots.push(o); return o; }
  spawn(type, x, y) {
    const e = type === 'wisp' ? new Wisp(this, x, y || 120) : new Fox(this, x, y || FLOOR, type === 'bfox');
    this.enemies.push(e); return e;
  }
  // ---------- 진행 ----------
  update(time, delta) {
    pollInput();
    if (input.pressed('pause') && !this.ending) this.togglePause();
    if (this.paused) return;
    let dt = Math.min(delta, 50) / 1000;
    if (this.hitstopT > 0) {
      this.hitstopT -= dt;
      if (!this.physics.world.isPaused) { this.physics.world.pause(); this.anims.globalTimeScale = 0; }
      return;
    } else if (this.physics.world.isPaused && !this.paused) { this.physics.world.resume(); this.anims.globalTimeScale = this.slowK; }
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowK = 1; }
    const k = this.slowK;
    this.physics.world.timeScale = 1 / k; this.anims.globalTimeScale = k; this.tweens.timeScale = k; this.time.timeScale = k;
    dt *= k;
    this.player.update(dt);
    for (const e of this.enemies) e.update(dt);
    this.enemies = this.enemies.filter(e => !e.gone);
    if (this.boss) this.boss.update(dt);
    this.updateShots(dt);
    this.updateHitboxes(dt);
    this.updateArenas();
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.combo = 0; hud.combo(0); } }
    this.children.list.forEach(c => c.update && c.type === 'Sprite' && c.update !== Phaser.GameObjects.Sprite.prototype.update && c.update());
    updateBackdrop(this, time);
    // 출구
    const st = this.st, p = this.player;
    if (!st.boss && !this.lock && st.exit && p.spr.x > st.exit && !this.ending) this.nextStage();
  }
  updateShots(dt) {
    const p = this.player, pr = p.hurtbox();
    for (const s of this.shots) {
      s.life -= dt; s.vx += (s.ax || 0) * dt; s.vy += (s.ay || 0) * dt;
      s.spr.x += s.vx * dt; s.spr.y += s.vy * dt;
      if (s.glow) { s.glow.x = s.spr.x; s.glow.y = s.spr.y; }
      if (s.spin) s.spr.rotation += s.spin * dt;
      const r = { x: s.spr.x - s.r, y: s.spr.y - s.r, w: s.r * 2, h: s.r * 2 };
      if (s.hostile) {
        if (!p.dead && overlap(r, pr) && p.hurt(s.dmg, Math.sign(s.vx) || 1)) { s.life = 0; this.fx('spark', s.spr.x, s.spr.y, { tint: 0xff8090 }); }
      } else {
        for (const e of this.targets()) {
          if (s.hit.has(e) || !overlap(r, e.hurtbox())) continue;
          s.hit.add(e); e.damage(s.dmg, Math.sign(s.vx) * 120, s.kind); this.onPlayerHit(e, s.dmg, true);
          if (!s.pierce) { s.life = 0; break; }
        }
      }
      if (s.spr.y > FLOOR + 6 && s.hostile && !s.ghost) { s.life = 0; this.fx('puff', s.spr.x, FLOOR - 4, { tint: 0xff8090 }); }
      const cam = this.cameras.main.worldView;
      if (s.spr.x < cam.x - 80 || s.spr.x > cam.right + 80 || s.spr.y < cam.y - 120) s.life = Math.min(s.life, 0);
      if (s.life <= 0) { s.spr.destroy(); s.glow && s.glow.destroy(); s.dead = true; }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  updateHitboxes(dt) {
    const p = this.player;
    for (const h of this.hitboxes) {
      h.ttl -= dt; if (h.delay > 0) { h.delay -= dt; continue; }
      const r = typeof h.rect === 'function' ? h.rect() : h.rect;
      if (h.hostile) { if (!p.dead && !h.hit.has(p) && overlap(r, p.hurtbox())) { if (p.hurt(h.dmg, h.dir || Math.sign(p.spr.x - (r.x + r.w / 2)) || 1)) h.hit.add(p); } }
      else for (const e of this.targets()) {
        if (h.hit.has(e) || !overlap(r, e.hurtbox())) continue;
        h.hit.add(e); e.damage(h.dmg, h.kb * p.face, h.kind); this.onPlayerHit(e, h.dmg, false, h);
      }
    }
    this.hitboxes = this.hitboxes.filter(h => h.ttl > 0);
  }
  targets() { const t = this.enemies.filter(e => !e.dead); if (this.boss && this.boss.hittable()) t.push(this.boss); return t; }
  onPlayerHit(e, dmg, ranged, h) {
    const p = this.player, run = this.registry.get('run');
    this.combo++; this.comboT = 1.6; run.maxCombo = Math.max(run.maxCombo, this.combo); hud.combo(this.combo);
    p.sp = Math.min(100, p.sp + (ranged ? 3 : 8)); hud.sp(p.sp);
    if (!ranged) { this.freeze(h && h.big ? 95 : 55); this.shake(h && h.big ? 140 : 80, h && h.big ? 3 : 1.6); }
    sfx.hit(h && h.big);
  }
  updateArenas() {
    const p = this.player;
    for (const a of this.arenas) {
      if (a.state === 0 && p.spr.x > a.trigger) {
        a.state = 1; this.lock = a; this.relayout();
        this.walls = [a.l, a.r].map(x => { const w = this.add.sprite(x, FLOOR, 'pillar').setOrigin(0.5, 1).setDepth(35).setBlendMode('ADD').setTint(0xff5070).setAlpha(0).setScale(0.5, 1); w.play('pillar'); this.tweens.add({ targets: w, alpha: 0.55, duration: 300 }); return w; });
        sfx.warn(); this.flash(100, 255, 80, 120);
        this.spawnWave(a);
      }
      if (a.state === 1) {
        p.spr.x = clamp(p.spr.x, a.l + 8, a.r - 8);
        if (!this.enemies.some(e => !e.dead && e.arena === a)) {
          if (a.wave < a.waves.length) this.spawnWave(a);
          else { a.state = 2; this.lock = null; this.relayout(); this.walls.forEach(w => this.tweens.add({ targets: w, alpha: 0, duration: 400, onComplete: () => w.destroy() })); sfx.pickup(); hud.banner('', '결계 해제'); }
        }
      }
    }
  }
  spawnWave(a) {
    const wv = a.waves[a.wave++];
    wv.forEach(([type, dx, y], i) => this.time.delayedCall(150 + i * 260, () => {
      const x = clamp(this.player.spr.x + dx, a.l + 20, a.r - 20);
      this.pPetal.explode(14, x, (y || FLOOR) - 14); this.fx('ring', x, (y || FLOOR) - 14, { tint: 0xff9ab0 });
      const e = this.spawn(type, x, y); e.arena = a; e.aggro = true;
    }));
  }
  togglePause() {
    if (this.ending || (this.player && this.player.dead)) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.world.pause(); this.anims.pauseAll(); this.tweens.pauseAll(); this.time.paused = true; sfx.ui();
      const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(16px*var(--s))">멈춤</div>
        <div class="btn" id="rs">계속하기</div><div class="row"><div class="btn sm" id="mu">${isMuted() ? '소리 켜기' : '소리 끄기'}</div><div class="btn sm" id="qt">처음으로</div></div>
        <div class="hint">${KEYS_HINT}</div></div>`);
      s.querySelector('#rs').onclick = () => this.togglePause();
      s.querySelector('#mu').onclick = e => { setMuted(!isMuted()); e.target.textContent = isMuted() ? '소리 켜기' : '소리 끄기'; };
      s.querySelector('#qt').onclick = () => { hideScreen(); stopMusic(); this.paused = false; this.time.paused = false; this.scene.start('title'); };
    } else { hideScreen(); this.physics.world.resume(); this.anims.resumeAll(); this.tweens.resumeAll(); this.time.paused = false; clearInput(); }
  }
  nextStage() {
    this.ending = true; const p = this.player;
    this.cameras.main.fadeOut(700, 0, 0, 0); sfx.bell();
    this.time.delayedCall(720, () => this.scene.restart({ stage: this.si + 1, carry: { hp: Math.min(p.maxHp, p.hp + 30), sp: p.sp } }));
  }
  gameOver() {
    const run = this.registry.get('run'); run.deaths++;
    stopMusic(); sfx.die(); this.ending = true;
    this.time.delayedCall(1400, () => {
      hud.show(false);
      const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(18px*var(--s));color:#ffb0b8">쓰러졌다</div>
        <div class="hint">달빛은 아직 꺼지지 않았다.</div>
        <div class="btn" id="re">다시 일어서기</div><div class="btn sm" id="tt">처음으로</div></div>`);
      const retry = () => { hideScreen(); this.scene.restart({ stage: this.si }); };
      s.querySelector('#re').onclick = retry; s.querySelector('#tt').onclick = () => { hideScreen(); this.scene.start('title'); };
      input.onAny = a => { if (a === 'attack' || a === 'jump') { input.onAny = null; retry(); } };
    });
  }
  victory() {
    const run = this.registry.get('run'), sec = Math.round((Date.now() - run.t0) / 1000);
    const score = (sec < 240 ? 3 : sec < 420 ? 2 : 1) + (run.hits < 6 ? 2 : run.hits < 14 ? 1 : 0) + (run.deaths === 0 ? 1 : 0) + (run.maxCombo >= 20 ? 1 : 0);
    const rank = score >= 7 ? 'S' : score >= 5 ? 'A' : score >= 3 ? 'B' : 'C';
    this.time.delayedCall(2600, () => {
      stopMusic(); sfx.win(); hud.show(false);
      const s = screen(`<div class="panel"><div class="logo" style="font-size:calc(18px*var(--s))">月下 平定<small>달 아래 사원이 고요해졌다</small></div>
        <div class="rank">${rank}</div>
        <div class="stat">걸린 시간 ${Math.floor(sec / 60)}분 ${sec % 60}초 · 맞은 횟수 ${run.hits} · 최대 연격 ${run.maxCombo} · 쓰러짐 ${run.deaths}</div>
        <div class="row"><div class="btn" id="ag">다시 하기</div><div class="btn sm" id="cr">만든 것들</div></div></div>`, '');
      s.querySelector('#ag').onclick = () => { hideScreen(); this.scene.start('game', { stage: 0, fresh: true }); };
      s.querySelector('#cr').onclick = () => credits(() => { hideScreen(); this.scene.start('title'); });
    });
  }
  // ---------- 보스 ----------
  bossIntro() {
    const st = this.st;
    this.lock = { l: 0, r: st.width }; this.relayout();
    playMusic('boss');
    this.boss = new Boss(this, st.width * 0.72, 40);
    this.time.delayedCall(1300, () => { hud.banner('구미호 여제', '월희 月姬', true); });
  }
}

/* ============ 플레이어 ============ */
class Player {
  constructor(sc, x, y) {
    this.sc = sc; this.maxHp = 100; this.hp = 100; this.sp = 0; this.face = 1;
    const A = ANCHOR.hero;
    const s = this.spr = sc.physics.add.sprite(x, y, 'hero', 'idle_0').setOrigin(0.5, A.feet / A.h).setDepth(20);
    s.body.setSize(12, 30, false); s.body.setOffset(A.w / 2 - 6, A.feet - 30);
    s.body.setMaxVelocity(420, 620);
    s.play('hero_idle');
    this.shadow = sc.add.ellipse(x, y, 18, 4, 0x000000, 0.45).setDepth(8);
    this.state = 'move'; this.t = 0; this.inv = 0; this.coyote = 0; this.buf = 0; this.jumps = 0; this.dashCd = 0; this.airDash = true;
    this.combo = 0; this.queued = false; this.dropT = 0; this.safe = { x, y }; this.airAtk = true; this.ghostT = 0;
    s.on('animationcomplete', a => this.onAnimDone(a.key));
  }
  get onGround() { const b = this.spr.body; return b.blocked.down || b.touching.down; }
  hurtbox() { const b = this.spr.body; return { x: b.x, y: b.y, w: b.width, h: b.height }; }
  play(a, force) { this.spr.play('hero_' + a, !force); }
  update(dt) {
    const s = this.spr, b = s.body, sc = this.sc;
    this.t += dt; this.inv -= dt; this.dashCd -= dt; this.dropT -= dt; this.buf -= dt;
    s.alpha = this.inv > 0 && this.state !== 'dash' ? (Math.floor(this.inv * 20) % 2 ? 0.35 : 1) : 1;
    if (this.dead) { b.setVelocityX(b.velocity.x * 0.9); this.updShadow(); return; }
    const ground = this.onGround;
    if (ground) { this.coyote = 0.09; this.jumps = 0; this.airDash = true; this.airAtk = true; if (!this.wasGround && b.velocity.y >= 0 && this.fallSpd > 180) { sfx.land(); sc.fx('puff', s.x, s.y - 4, { blend: false }); } }
    else this.coyote -= dt;
    this.wasGround = ground; this.fallSpd = b.velocity.y;
    if (ground && sc.solids.some(z => Math.abs(z.body.top - b.bottom) < 2 && b.center.x > z.body.left && b.center.x < z.body.right)) this.safe = { x: s.x, y: s.y };
    if (input.pressed('jump')) this.buf = 0.12;
    const ax = input.axis();
    // 낭떠러지
    if (s.y > FLOOR + 90) { this.hurt(15, 0, true); s.setPosition(this.safe.x, this.safe.y - 2); b.setVelocity(0, 0); this.inv = 1.2; return; }
    switch (this.state) {
      case 'move': {
        const tgt = ax * 118;
        b.setVelocityX(b.velocity.x + (tgt - b.velocity.x) * Math.min(1, dt * (ground ? 16 : 7)));
        if (ax) this.face = ax;
        if (this.buf > 0 && input.down('down') && ground && this.onBeam()) { this.dropT = 0.25; this.buf = 0; s.y += 2; }
        else if (this.buf > 0 && (this.coyote > 0 || this.jumps < 2)) this.jump();
        if (input.released('jump') && b.velocity.y < -120) b.setVelocityY(b.velocity.y * 0.5);
        if (input.pressed('attack')) this.attack();
        else if (input.pressed('dash')) this.dash();
        else if (input.pressed('skill')) this.skill();
        if (this.state === 'move') {
          if (ground) this.play(Math.abs(b.velocity.x) > 20 ? 'run' : (this.landT > 0 ? 'land' : 'idle'));
          else this.play(b.velocity.y < 0 ? 'rise' : 'fall');
        }
        break;
      }
      case 'atk': {
        const a = this.atk; a.t += dt;
        b.setVelocityX(a.t < a.lungeT ? this.face * a.lunge : b.velocity.x * 0.8);
        if (!ground && a.air) b.setVelocityY(Math.min(b.velocity.y, 60));
        if (!a.fired && a.t >= a.hit) { a.fired = true; this.swing(a); }
        if (input.pressed('attack') && a.t > a.dur * 0.35) this.queued = true;
        if (input.pressed('dash')) { this.dash(); break; }
        if (input.pressed('jump') && ground && a.t > a.dur * 0.5) { this.state = 'move'; this.jump(); break; }
        if (a.t >= a.dur) {
          if (this.queued && a.step < 3 && !a.air) { this.queued = false; this.attack(a.step + 1); }
          else { this.state = 'move'; this.queued = false; this.comboEnd = 0.35; }
        }
        break;
      }
      case 'dash': {
        this.dt += dt; b.setVelocity(this.face * 330, 0); b.setAllowGravity(false);
        this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = 0.03; this.ghost(); }
        if (this.dt > 0.19) { b.setAllowGravity(true); b.setVelocityX(this.face * 120); this.state = 'move'; }
        break;
      }
      case 'skill': {
        this.dt += dt; b.setVelocity(0, Math.min(b.velocity.y, 30)); if (!ground) b.setAllowGravity(false);
        if (!this.fired && this.dt > 0.18) { this.fired = true; this.fireWave(); }
        if (this.dt > 0.5) { b.setAllowGravity(true); this.state = 'move'; }
        break;
      }
      case 'hurt': { this.dt += dt; if (this.dt > 0.32 && ground) this.state = 'move'; if (this.dt > 0.6) this.state = 'move'; break; }
    }
    s.setFlipX(this.face < 0);
    this.updShadow();
    this.landT = (this.landT || 0) - dt;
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
    b.setVelocityY(first ? -335 : -300); this.coyote = 0; this.buf = 0; this.jumps = first ? 1 : 2;
    sfx.jump();
    if (!first) { this.sc.fx('ring', this.spr.x, this.spr.y, { tint: 0x9ad8ff, scale: 0.6 }); this.sc.pSpirit.explode(8, this.spr.x, this.spr.y); }
    else this.sc.fx('puff', this.spr.x, this.spr.y - 4, { blend: false });
    this.play('rise', true);
  }
  attack(step) {
    const ground = this.onGround;
    if (!ground) {
      if (!this.airAtk) return;
      this.airAtk = false;
      this.atk = { step: 1, air: true, t: 0, dur: 0.3, hit: 0.06, lunge: 0, lungeT: 0, anim: 'air' };
    } else {
      step = step || (this.comboEnd > 0 && this.lastStep < 3 ? this.lastStep + 1 : 1);
      this.lastStep = step;
      this.atk = [null,
        { step: 1, t: 0, dur: 0.26, hit: 0.05, lunge: 70, lungeT: 0.08, anim: 'atk1' },
        { step: 2, t: 0, dur: 0.26, hit: 0.06, lunge: 80, lungeT: 0.08, anim: 'atk2' },
        { step: 3, t: 0, dur: 0.42, hit: 0.13, lunge: 150, lungeT: 0.12, anim: 'atk3' }][step];
    }
    if (input.axis()) this.face = input.axis();
    this.state = 'atk'; this.queued = false; this.play(this.atk.anim, true);
  }
  swing(a) {
    const s = this.spr, sc = this.sc, f = this.face;
    const big = a.step === 3;
    const cfg = a.air ? { key: 'air', w: 50, h: 46, ox: 6, oy: -40, dmg: 11, kb: 90 } :
      [null, { key: 'sl1', w: 44, h: 34, ox: 4, oy: -36, dmg: 10, kb: 70 }, { key: 'sl2', w: 52, h: 26, ox: 2, oy: -30, dmg: 12, kb: 90 }, { key: 'sl3', w: 56, h: 46, ox: 2, oy: -44, dmg: 20, kb: 190 }][a.step];
    const rect = () => ({ x: f > 0 ? s.x + cfg.ox : s.x - cfg.ox - cfg.w, y: s.y + cfg.oy, w: cfg.w, h: cfg.h });
    sc.addHitbox({ rect, dmg: cfg.dmg, kb: cfg.kb, ttl: 0.1, hit: new Set(), big, kind: 'slash' });
    const fx = sc.fx(cfg.key, s.x + f * (cfg.w * 0.42), s.y + cfg.oy + cfg.h / 2, { flip: f < 0, follow: s, fx: f * (cfg.w * 0.42), fy: cfg.oy + cfg.h / 2 });
    fx.setOrigin(0.32 * (f < 0 ? -1 : 1) + (f < 0 ? 1 : 0), 0.5);
    sfx.swing(a.step || 1);
    if (big) { sc.shake(60, 1); }
  }
  dash() {
    if (this.dashCd > 0) return;
    if (!this.onGround) { if (!this.airDash) return; this.airDash = false; }
    if (input.axis()) this.face = input.axis();
    this.state = 'dash'; this.dt = 0; this.dashCd = 0.42; this.inv = Math.max(this.inv, 0.24); this.ghostT = 0;
    this.play('dash', true); sfx.dash();
    this.sc.fx('puff', this.spr.x - this.face * 6, this.spr.y - 4, { blend: false, flip: this.face < 0 });
  }
  ghost() {
    const s = this.spr, g = this.sc.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setDepth(19).setTint(0x6ec8ff).setAlpha(0.6).setBlendMode('ADD');
    this.sc.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }
  skill() {
    if (this.sp < 50) { this.sc.fx('ring', this.spr.x, this.spr.y - 20, { tint: 0x405080, scale: 0.5 }); return; }
    this.sp -= 50; hud.sp(this.sp);
    this.state = 'skill'; this.dt = 0; this.fired = false; this.inv = Math.max(this.inv, 0.5);
    this.play('skill', true); sfx.skill();
    this.sc.slow(0.35, 0.22); this.sc.flash(90, 160, 210, 255);
    this.sc.pSpirit.explode(24, this.spr.x, this.spr.y - 20);
  }
  fireWave() {
    const sc = this.sc, f = this.face, x = this.spr.x + f * 18, y = this.spr.y - 24;
    const spr = sc.add.sprite(x, y, 'wave').setDepth(42).setFlipX(f < 0).setBlendMode('ADD').play('wave');
    if (spr.postFX) spr.postFX.addGlow(0x7cc6ff, 3, 0, false, 0.1, 8);
    const glow = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0x6ea8ff).setScale(1.4).setDepth(41).setAlpha(0.7);
    sc.shot({ spr, glow, vx: f * 280, vy: 0, r: 22, dmg: 34, life: 1.1, hostile: false, pierce: true, hit: new Set(), kind: 'skill' });
    sc.shake(120, 2);
    const trail = sc.time.addEvent({ delay: 40, repeat: 24, callback: () => { if (spr.active) sc.pSpirit.explode(2, spr.x - f * 10, spr.y + rnd(-20, 20)); } });
  }
  hurt(dmg, dir, pit = false) {
    if ((this.inv > 0 && !pit) || this.dead) return false;
    if (Q.has('god')) dmg = 0;
    const sc = this.sc, b = this.spr.body;
    this.hp -= dmg; hud.hp(this.hp, this.maxHp); sc.registry.get('run').hits++;
    sc.num(this.spr.x, this.spr.y - 40, dmg, 'r'); sfx.hurt();
    sc.combo = 0; hud.combo(0);
    this.inv = 1.0;
    sc.flash(80, 255, 60, 80); sc.shake(160, 3); sc.freeze(70);
    if (this.hp <= 0) { this.hp = 0; this.die(); return true; }
    if (!pit) { this.state = 'hurt'; this.dt = 0; b.setAllowGravity(true); b.setVelocity(dir * 150, -170); this.play('hurt', true); }
    return true;
  }
  die() {
    this.dead = true; this.state = 'dead'; this.spr.body.setAllowGravity(true); this.spr.body.setVelocity(-this.face * 80, -150);
    this.play('die', true); this.sc.slow(0.3, 0.9); this.sc.gameOver();
  }
  onAnimDone(key) { if (key === 'hero_land') this.landT = 0; }
}

/* ============ 여우 정령 ============ */
class Fox {
  constructor(sc, x, y, blue) {
    this.sc = sc; this.blue = blue; this.hp = this.maxHp = blue ? 42 : 30; this.face = -1;
    const A = ANCHOR.fox;
    const s = this.spr = sc.enemyGroup.create(x, y, 'fox', 'idle_0');
    s.setOrigin(0.5, A.feet / A.h).setDepth(15);
    s.body.setSize(26, 15, false); s.body.setOffset(A.w / 2 - 13, A.feet - 15);
    s.body.setMaxVelocity(400, 600);
    if (blue) { s.setTint(0x9fd8ff); this.aura = sc.add.sprite(x, y, 'ff_b').play('ff_b').setBlendMode('ADD').setAlpha(0.55).setScale(1.6, 1).setDepth(14); }
    s.play('fox_idle');
    this.shadow = sc.add.ellipse(x, y, 26, 4, 0x000000, 0.4).setDepth(8);
    this.state = 'patrol'; this.t = rnd(0, 1); this.home = x; this.dir = Math.random() < 0.5 ? -1 : 1; this.cool = rnd(0.5, 1.5);
  }
  hurtbox() { const b = this.spr.body; return { x: b.x - 2, y: b.y - 6, w: b.width + 4, h: b.height + 6 }; }
  update(dt) {
    if (this.gone) return;
    const s = this.spr, b = s.body, p = this.sc.player, sc = this.sc;
    if (this.aura) { this.aura.setPosition(s.x, s.y - 4); }
    if (this.shadow) this.shadow.setPosition(s.x, s.y).setVisible(!!(s.body.blocked.down || s.body.touching.down) && !this.dead);
    if (this.dead) return;
    this.t += dt; this.cool -= dt;
    const dx = p.spr.x - s.x, adx = Math.abs(dx), dy = p.spr.y - s.y;
    const ground = b.blocked.down || b.touching.down;
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) { s.clearTint(); if (this.blue) s.setTint(0x9fd8ff); } }
    switch (this.state) {
      case 'patrol':
        if (adx < (this.aggro ? 400 : 150) && Math.abs(dy) < 60 && !p.dead) { this.state = 'chase'; break; }
        b.setVelocityX(this.dir * 34); this.face = this.dir; s.play('fox_walk', true);
        if (Math.abs(s.x - this.home) > 50) this.dir = Math.sign(this.home - s.x);
        if (b.blocked.left || b.blocked.right) this.dir *= -1;
        break;
      case 'chase':
        this.face = Math.sign(dx) || 1;
        b.setVelocityX(this.face * (this.blue ? 92 : 72)); s.play('fox_run', true);
        if (this.cool <= 0 && adx < (this.blue ? 120 : 90) && ground) { this.state = 'crouch'; this.t = 0; b.setVelocityX(0); s.play('fox_idle', true); s.setTintFill(0xffffff); this.flashT = 0.06; sfx.yelp(); }
        else if (this.blue && this.cool <= 0 && adx > 120 && adx < 260 && ground) { this.state = 'cast'; this.t = 0; b.setVelocityX(0); s.play('fox_idle', true); }
        if (adx > 420 && !this.aggro) this.state = 'patrol';
        break;
      case 'crouch':
        b.setVelocityX(0);
        if (this.t > (this.blue ? 0.28 : 0.38)) {
          this.state = 'lunge'; this.t = 0; b.setVelocity(this.face * (this.blue ? 280 : 240), -150); s.play('fox_run', true);
          this.hb = sc.addHitbox({ rect: () => this.hurtbox(), dmg: this.blue ? 13 : 11, ttl: 0.5, hostile: true, hit: new Set(), dir: this.face });
        }
        break;
      case 'lunge':
        if (this.t > 0.15 && ground) { this.state = 'recover'; this.t = 0; this.cool = rnd(0.9, 1.6); if (this.hb) this.hb.ttl = 0; }
        break;
      case 'recover':
        b.setVelocityX(b.velocity.x * 0.85); s.play('fox_idle', true);
        if (this.t > 0.5) this.state = 'chase';
        break;
      case 'cast':
        if (this.t > 0.4) {
          const ang = Math.atan2(p.spr.y - 20 - (s.y - 10), dx);
          const o = sc.add.sprite(s.x, s.y - 10, 'orb_b').play('orb_b').setDepth(41).setBlendMode('ADD');
          const g = sc.add.image(o.x, o.y, 'glow').setBlendMode('ADD').setTint(0x4080ff).setScale(0.5).setDepth(40).setAlpha(0.7);
          sc.shot({ spr: o, glow: g, vx: Math.cos(ang) * 130, vy: Math.sin(ang) * 130, r: 5, dmg: 10, life: 3, hostile: true });
          sfx.fire(); this.state = 'recover'; this.t = 0; this.cool = rnd(1.4, 2.2);
        }
        break;
      case 'hurt':
        if (this.t > 0.28) { this.state = 'chase'; }
        break;
    }
    // 몸통 접촉 피해 (약함)
    if (this.state !== 'lunge' && this.state !== 'hurt' && overlap(this.hurtbox(), p.hurtbox())) p.hurt(6, Math.sign(dx) || 1);
    s.setFlipX(this.face < 0);
  }
  damage(dmg, kb) {
    if (this.dead) return;
    const s = this.spr, sc = this.sc;
    this.hp -= dmg; sc.num(s.x, s.y - 22, dmg);
    s.setTintFill(0xffffff); this.flashT = 0.07;
    sc.fx('spark', s.x + rnd(-6, 6), s.y - 10 + rnd(-4, 4), { angle: rnd(0, 90) });
    sc.pDot.explode(6, s.x, s.y - 10);
    if (this.hb) this.hb.ttl = 0;
    if (this.hp <= 0) return this.die(kb);
    this.state = 'hurt'; this.t = 0; s.body.setVelocity(kb || 0, -90);
  }
  die(kb) {
    this.dead = true; const s = this.spr, sc = this.sc;
    s.body.setVelocity((kb || 0) * 1.3, -160); s.body.checkCollision.none = true;
    sc.time.delayedCall(260, () => {
      sc.pSpirit.explode(18, s.x, s.y - 10); sc.pEmber.explode(10, s.x, s.y - 10);
      sc.fx('ff_b', s.x, s.y - 12, { scale: 1.6 }).anims.repeat = 0;
      sfx.fire();
      if (Math.random() < 0.45 || this.blue) dropOrb(sc, s.x, s.y - 12);
      s.destroy(); this.aura && this.aura.destroy(); this.shadow && this.shadow.destroy(); this.gone = true;
    });
    sc.tweens.add({ targets: s, alpha: 0.3, duration: 250 });
  }
}
function dropOrb(sc, x, y) {
  const o = sc.add.sprite(x, y, 'orb_j').play('orb_j').setDepth(30).setBlendMode('ADD');
  let vy = -120, life = 8;
  const ev = sc.time.addEvent({ delay: 16, loop: true, callback: () => {
    const p = sc.player; life -= 0.016;
    vy = Math.min(vy + 6, 90); if (o.y < FLOOR - 8 || vy < 0) o.y += vy * 0.016;
    const d = Math.hypot(p.spr.x - o.x, p.spr.y - 16 - o.y);
    if (d < 60) { o.x += (p.spr.x - o.x) * 0.12; o.y += (p.spr.y - 16 - o.y) * 0.12; }
    if (d < 10 && !p.dead) { p.hp = Math.min(p.maxHp, p.hp + 8); p.sp = Math.min(100, p.sp + 6); hud.hp(p.hp, p.maxHp); hud.sp(p.sp); sc.num(p.spr.x, p.spr.y - 40, 8, 'g'); sfx.pickup(); sc.pSpirit.explode(10, o.x, o.y); life = 0; }
    if (life <= 0) { ev.remove(); o.destroy(); }
  } });
}

/* ============ 도깨비불 ============ */
class Wisp {
  constructor(sc, x, y) {
    this.sc = sc; this.hp = 14; this.y0 = y; this.t = rnd(0, 6);
    this.spr = sc.add.sprite(x, y, 'ff_b').play('ff_b').setDepth(16).setBlendMode('ADD').setScale(1.2);
    this.glow = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0x3a6cff).setScale(0.9).setDepth(15).setAlpha(0.6);
    this.vx = 0; this.vy = 0; this.state = 'drift';
  }
  hurtbox() { const s = this.spr; return { x: s.x - 7, y: s.y - 10, w: 14, h: 18 }; }
  update(dt) {
    if (this.gone || this.dead) return;
    const s = this.spr, p = this.sc.player, sc = this.sc; this.t += dt;
    const dx = p.spr.x - s.x, dy = p.spr.y - 22 - s.y, d = Math.hypot(dx, dy);
    if (this.state === 'drift') {
      const sp = d < 200 || this.aggro ? 46 : 0;
      this.vx += ((dx / (d || 1)) * sp - this.vx) * dt * 2; this.vy += ((dy / (d || 1)) * sp - this.vy) * dt * 2;
      s.x += this.vx * dt; s.y += this.vy * dt + Math.sin(this.t * 3) * 0.4;
      if (d < 26 && !p.dead) { this.state = 'prime'; this.pt = 0; sfx.warn(); }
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
  damage(dmg) {
    const s = this.spr, sc = this.sc; this.hp -= dmg; sc.num(s.x, s.y - 14, dmg); s.setTintFill(0xffffff); this.flashT = 0.06;
    sc.fx('spark', s.x, s.y);
    if (this.hp <= 0) { sc.pSpirit.explode(16, s.x, s.y); sfx.fire(); if (Math.random() < 0.35) dropOrb(sc, s.x, s.y); this.kill(); }
  }
  kill() { this.dead = true; this.spr.destroy(); this.glow.destroy(); this.gone = true; }
}

/* ============ 보스: 구미호 여제 월희 ============ */
class Boss {
  constructor(sc, x, y) {
    this.sc = sc; this.maxHp = 860; this.hp = this.maxHp; this.phase = 1; this.face = -1; this.inv = true;
    const A = ANCHOR.boss;
    this.spr = sc.add.sprite(x, y - 120, 'boss', 'idle_0').setOrigin(0.5, A.feet / A.h).setDepth(18).play('boss_float');
    this.h = A.feet * 0.8;
    this.aura = sc.add.image(x, y, 'halo').setBlendMode('ADD').setTint(0xff6a8a).setScale(0.55).setDepth(17).setAlpha(0.35);
    if (this.spr.postFX) this.glowFx = this.spr.postFX.addGlow(0xff6a8a, 2, 0, false, 0.1, 6);
    this.tails = []; this.tailGrow = 0; this.tailSpread = 1; this.tailAim = null;
    this.home = { x, y: FLOOR }; this.wait = 0; this.co = this.intro(); this.t = 0; this.last = '';
    this.shadow = sc.add.ellipse(x, FLOOR + 1, 40, 6, 0x000000, 0.4).setDepth(7);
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
      if (this.facePlayer !== false) this.face = Math.sign(p.spr.x - s.x) || this.face;
      s.setFlipX(this.face > 0); // 보스 원본은 왼쪽을 봄
    }
    this.aura.setPosition(s.x, s.y - this.h * 0.55).setAlpha(this.spr.alpha * (0.3 + Math.sin(this.t * 3) * 0.08));
    this.shadow.setPosition(s.x, FLOOR + 1).setScale(clamp(1 - (FLOOR - s.y) / 160, 0.3, 1), 1).setAlpha(0.4 * s.alpha);
    this.updateTails(dt);
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) s.clearTint(); }
  }
  // ---- 패턴 선택 ----
  pick() {
    const P1 = ['fan', 'blink', 'pillars', 'fan', 'blink', 'summon'], P2 = ['sweep', 'spiral', 'stabs', 'blink2', 'fan7', 'pillars'];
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
  *glide() {
    const p = this.sc.player, side = p.spr.x < this.sc.st.width / 2 ? 1 : -1;
    const tx = clamp(p.spr.x + side * rnd(90, 150), 40, this.sc.st.width - 40);
    this.play('float'); this.moveTo(tx, FLOOR - rnd(18, 50), 0.8); yield 0.85;
  }
  *fan(n = 5, vol = 2) {
    yield* this.glide();
    this.play('cast'); this.telegraph(); yield 0.5;
    for (let v = 0; v < vol; v++) { this.fireFan(n + v, 120 + v * 15); this.play('shoot'); yield 0.45; }
    this.play('float'); yield 0.7;
  }
  *fan7() { yield* this.fan(7, 3); }
  fireFan(n, spd) {
    const s = this.spr, p = this.sc.player, sx = s.x + this.face * 10, sy = s.y - this.h * 0.6;
    const base = Math.atan2(p.spr.y - 20 - sy, p.spr.x - sx), spread = 0.16;
    for (let i = 0; i < n; i++) this.orb(sx, sy, base + (i - (n - 1) / 2) * spread, spd);
    sfx.fire();
  }
  orb(x, y, ang, spd, key = 'orb_r', life = 4) {
    const sc = this.sc, o = sc.add.sprite(x, y, key).play(key).setDepth(41).setBlendMode('ADD');
    const g = sc.add.image(x, y, 'glow').setBlendMode('ADD').setTint(0xff2050).setScale(0.55).setDepth(40).setAlpha(0.7);
    return sc.shot({ spr: o, glow: g, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 5, dmg: 12, life, hostile: true, ghost: true });
  }
  *blink(times = 1) {
    const sc = this.sc, s = this.spr;
    for (let k = 0; k < times; k++) {
      sfx.blink(); sc.pPetal.explode(26, s.x, s.y - 30); this.inv = true;
      sc.tweens.add({ targets: s, alpha: 0, duration: 180 }); yield 0.45;
      const p = sc.player, side = p.face > 0 ? -1 : 1;
      s.x = clamp(p.spr.x + side * 46, 30, sc.st.width - 30); s.y = FLOOR - 4; this.face = -side;
      sc.pPetal.explode(20, s.x, s.y - 30); sc.tweens.add({ targets: s, alpha: 1, duration: 120 }); this.inv = false;
      this.facePlayer = false; this.play('claw'); s.anims.pause(); this.telegraph(0xffffff); yield this.phase === 1 ? 0.42 : 0.3;
      s.anims.resume(); sfx.swing(3);
      const f = this.face, x = s.x;
      sc.fx('claw', x + f * 34, s.y - 34, { flip: f < 0, scale: 1 });
      sc.addHitbox({ rect: { x: f > 0 ? x : x - 74, y: s.y - 60, w: 74, h: 60 }, dmg: 18, ttl: 0.14, hostile: true, hit: new Set(), dir: f });
      sc.shake(120, 2); yield 0.5; this.facePlayer = true;
    }
    this.play('float'); yield 0.6;
  }
  *blink2() { yield* this.blink(2); }
  *pillars(n) {
    yield* this.glide();
    const sc = this.sc, p = sc.player; n = n || (this.phase === 1 ? 4 : 6);
    this.play('raise'); this.telegraph(0x9ad8ff); yield 0.35;
    const xs = [p.spr.x]; for (let i = 1; i < n; i++) xs.push(clamp(p.spr.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * rnd(52, 70), 16, sc.st.width - 16));
    xs.forEach((x, i) => this.pillar(x, 0.75 + i * 0.12));
    yield 1.4; this.play('float'); yield 0.5;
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
  // ---- 2페이즈 ----
  damage(dmg, kb, kind) {
    if (!this.hittable()) return;
    const s = this.spr, sc = this.sc;
    this.hp -= dmg; sc.num(s.x + rnd(-8, 8), s.y - this.h - 4, dmg, kind === 'skill' ? 'g' : '');
    s.setTintFill(0xffffff); this.flashT = 0.06;
    sc.fx('spark', s.x + rnd(-10, 10), s.y - this.h * rnd(0.3, 0.8), { angle: rnd(0, 90), scale: 1.2 });
    sc.pDot.explode(8, s.x, s.y - this.h * 0.5);
    hud.boss(true, this.hp / this.maxHp);
    if (this.phase === 1 && this.hp <= this.maxHp * 0.5) { this.phase = 2; this.co = this.transform(); this.wait = 0; this.sc.tweens.killTweensOf(s); }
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
    L.petals.setConfig ? null : null;
    if (this.glowFx) this.glowFx.color = 0xff3050;
    this.aura.setTint(0xff3050).setScale(0.8);
    for (let i = 0; i < 9; i++) this.tails.push({ segs: [], ph: rnd(0, 6) });
    sc.tweens.add({ targets: this, tailGrow: 1, duration: 1800, ease: 'Back.easeOut' });
    // 충격파로 밀어내기
    const p = sc.player; p.spr.body.setVelocity(Math.sign(p.spr.x - s.x) * 260, -200);
    sc.fx('ring', s.x, s.y - 30, { tint: 0xff6a7a, scale: 3 });
    for (let i = 0; i < 8; i++) { sc.pEmber.explode(14, s.x + rnd(-60, 60), s.y - rnd(0, 80)); yield 0.18; }
    hud.banner('아홉 꼬리가 깨어난다', '구미 九尾', true);
    playMusic('boss2'); yield 0.8; this.inv = false; this.play('float'); yield 0.3;
  }
  updateTails(dt) {
    if (!this.tails.length) return;
    const s = this.spr, sc = this.sc, n = 9, segN = 10;
    const bx = s.x - this.face * 6, by = s.y - this.h * 0.38;
    this.tails.forEach((tl, i) => {
      while (tl.segs.length < segN) tl.segs.push(sc.add.image(bx, by, 'tail').setDepth(17).setBlendMode(tl.segs.length > 6 ? 'ADD' : 'NORMAL'));
      const u = (i / (n - 1)) - 0.5;
      let ang = -Math.PI / 2 - this.face * 0.6 + u * 2.4 * this.tailSpread; // 등 뒤로 부채꼴
      if (this.tailAim) ang = this.tailAim(i, ang);
      let x = bx, y = by;
      tl.segs.forEach((sg, k) => {
        const kk = k / segN;
        const a = ang + Math.sin(this.t * 2.4 + tl.ph + k * 0.55) * 0.28 * kk + (this.tailAim ? 0 : u * kk * 0.7);
        const step = 5.6 * this.tailGrow * (this.tailReach || 1);
        x += Math.cos(a) * step; y += Math.sin(a) * step;
        sg.setPosition(x, y).setScale((1 - kk * 0.55) * (0.4 + 0.6 * this.tailGrow)).setAlpha(this.spr.alpha);
      });
      tl.tip = { x, y };
    });
  }
  *sweep() {
    const sc = this.sc, s = this.spr, w = sc.st.width;
    const fromLeft = s.x > w / 2; // 반대편 끝에서 휩쓸기
    this.play('float'); this.moveTo(fromLeft ? 40 : w - 40, FLOOR - 40, 0.7); yield 0.75;
    this.face = fromLeft ? 1 : -1; this.facePlayer = false;
    this.play('raise'); this.telegraph(0xff8040);
    const line = sc.add.rectangle(0, FLOOR - 3, w, 3, 0xff4030, 0.7).setOrigin(0, 0).setDepth(9);
    sc.tweens.add({ targets: line, alpha: 0.15, duration: 100, yoyo: true, repeat: 5 });
    this.tailAim = (i, a) => (fromLeft ? 0.25 : Math.PI - 0.25) + (i - 4) * 0.04; this.tailReach = 1.8;
    yield 0.7; line.destroy();
    sfx.roar();
    const dir = fromLeft ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const f = sc.add.sprite(fromLeft ? -10 : w + 10, FLOOR, 'ff_r').play('ff_r').setOrigin(0.5, 1).setScale(2.4, 1.6).setDepth(43).setBlendMode('ADD');
      sc.shot({ spr: f, vx: dir * 250, vy: 0, r: 0, dmg: 0, life: 3, hostile: false, pierce: true, hit: new Set([...sc.targets()]) });
      sc.addHitbox({ rect: () => ({ x: f.x - 14, y: FLOOR - 22, w: 28, h: 22 }), dmg: 15, ttl: 2.4, hostile: true, hit: new Set(), dir });
      sc.time.addEvent({ delay: 50, repeat: 40, callback: () => f.active && sc.pEmber.explode(2, f.x, FLOOR - 6) });
      yield 0.12;
    }
    yield 1.6; this.tailAim = null; this.tailReach = 1; this.facePlayer = true; this.play('float'); yield 0.4;
  }
  *spiral() {
    const sc = this.sc, s = this.spr;
    this.play('float'); this.moveTo(sc.st.width / 2, FLOOR - 92, 0.8); yield 0.85;
    this.play('cast'); this.telegraph(0xff3050); this.tailSpread = 1.5; yield 0.4;
    let a = 0;
    for (let i = 0; i < 26; i++) {
      for (let arm = 0; arm < 3; arm++) this.orb(s.x, s.y - this.h * 0.55, a + arm * Math.PI * 2 / 3, 86, 'orb_r', 5);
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

/* ============ 시작 ============ */
layout();
game = new Phaser.Game({
  type: Phaser.WEBGL, parent: 'view', width: VW, height: VH, backgroundColor: '#05040f',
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
document.addEventListener('pointerdown', () => initAudio(), { once: false, passive: true });
document.addEventListener('keydown', () => initAudio(), { passive: true });
document.addEventListener('visibilitychange', () => { const g = game.scene.getScene('game'); if (document.hidden && g && g.sys.isActive() && !g.paused) g.togglePause(); });
