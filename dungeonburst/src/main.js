// 던전 버스트 — 시작점: 렌더러·카메라·블룸, 타이틀, 웨이브 진행, 매 프레임
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { G, Q, $, isTouch, rand, irand, clamp, damp, d2, ARENA, PILLARS } from './core.js';
import { loadAll } from './assets.js';
import { makeTextures, initParticles, initLights, setParticleScale, updateFx, clearFx, emit, ring, pillar, glow, sigil, shake, screenFlash, slowmo } from './fx.js';
import { buildWorld, updateWorld, W } from './world.js';
import { initAudio, sfx, playMusic } from './audio.js';
import { initInput, pollInput, inp, onPausePress, setTouchIcons, showTouch, clearInput } from './input.js';
import { Actor } from './actor.js';
import { attach } from './assets.js';
import { Player } from './player.js';
import { KITS, updateClones, clearClones } from './heroes.js';
import { spawnEnemy, spawnBoss, updateEnemies, clearEnemies, prewarm } from './enemies.js';
import { updateShots, clearShots, updateTimers, clearTimers, updateZones, clearZones, initGems, updateGems, clearGems, updateChests, setOnChest, magnetAll, later, blast } from './combat.js';
import { rollCards, applyCard, updateWeapons, clearWeapons } from './upgrades.js';
import * as UI from './ui.js';

/* ---------- 렌더러 ---------- */
const app = $('app');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
let PR = Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.75); if (Q.has('pr')) PR = +Q.get('pr');
renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.5, 120);
G.scene = scene; G.camera = camera; G.renderer = renderer; G.cap = isTouch ? 30 : 42;
renderer.info.autoReset = false;
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.5, 0.9);
if (!Q.has('nobloom')) composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix(); setParticleScale(h * renderer.getPixelRatio(), camera.fov);
}
addEventListener('resize', resize);

/* ---------- 불러오기 ---------- */
makeTextures(); initParticles(scene); initLights(scene);
const lbar = $('lbar');
loadAll(k => (lbar.style.width = Math.round(k * 100) + '%')).then(boot).catch(e => { $('ltext').textContent = '불러오기 실패: ' + e.message; console.error(e); });

let showcase = [], titleCtl = null;
function boot() {
  buildWorld(scene); initGems(scene); resize(); initInput();
  prewarm();
  G.onPlayerDeath = gameOver; G.onBossDown = bossDown; G.onPhase = (b, name) => UI.banner(name, '2페이즈', 'boss');
  G.onUlt = name => UI.banner(name, 'ULTIMATE');
  G.onCast = k => UI.flashSkill(k); G.onToast = UI.toast;
  G.onCombo = n => { const p = G.player; p.gainUlt(12); UI.banner(`${n} COMBO!`, '궁극기 +12%', 'combo'); sfx.pick(); ring(p.pos.x, p.pos.z, { r0: 0.5, r1: 4, color: 0xffd36b, k: 2.5, life: 0.4 }); };
  setOnChest(openChest);
  onPausePress.f = togglePause;
  $('pausebtn').onclick = togglePause;
  const unlock = () => { initAudio(); if (G.state === 'title') playMusic('title'); };
  addEventListener('pointerdown', unlock, { once: false }); addEventListener('keydown', unlock, { once: false });
  // 첫 화면에서 셰이더를 미리 컴파일해 두면 첫 전투가 매끄럽다
  renderer.compile(scene, camera);
  $('loading').classList.add('done');
  if (Q.has('hero')) startRun(Q.get('hero'));
  else toTitle();
  requestAnimationFrame(frame);
}

/* ---------- 타이틀: 세 영웅이 서 있다 ---------- */
function toTitle() {
  resetRun(); G.state = 'title'; UI.showHud(false); showTouch(false);
  for (const s of showcase) s.remove(); showcase = [];
  ['knight', 'mage', 'rogue'].forEach((id, i) => {
    const a = new Actor(KITS[id].char, 1); KITS[id].equip(a); a.pos.set((i - 1) * 2.3, 0, 3.2); a.faceNow(0.12 * (1 - i)); a.loop('Idle_A', 1);
    a.id = id; a.mixer.update(rand(0, 2)); showcase.push(a);
  });
  titleCtl = UI.titleScreen(startRun, id => {
    for (const a of showcase) if (a.id === id) { a.oneShotT = 0; a.once('Cheering', 1.3, 0.15); sigil(a.pos.x, a.pos.z, { r: 1.3, color: new THREE.Color(KITS[id].color).getHex(), k: 2, life: 1.6 }); }
    G.titleFocus = id;
  });
  playMusic('title');
}

/* ---------- 한 판 ---------- */
let wave = { st: 'idle', budget: 0, t: 0, elites: 0, endless: false };
let heroId = 'knight';
function resetRun() {
  clearEnemies(); clearShots(); clearTimers(); clearZones(); clearGems(); clearFx(); clearClones(); clearWeapons(); clearInput();
  if (G.player) { G.player.remove(); G.player = null; }
  G.kills = 0; G.combo = 0; G.maxCombo = 0; G.dmgDealt = 0; G.runT = 0; G.wave = 0; G.boss = null; G.hitstop = 0; G.slowT = 0; G.shake = 0;
  wave = { st: 'idle', budget: 0, t: 0, elites: 0, endless: false };
}
function startRun(id) {
  titleCtl = null; initAudio(); heroId = KITS[id] ? id : 'knight';
  for (const s of showcase) s.remove(); showcase = [];
  resetRun(); UI.hideScreen();
  const p = new Player(KITS[heroId]); G.player = p; p.pos.set(0, 0, 6); p.faceNow(Math.PI);
  if (Q.has('god')) G.god = true;
  UI.buildHud(p); UI.showHud(true); setTouchIcons(p.kit); showTouch(true);
  sigil(0, 6, { r: 2.2, color: p.kit.glow, k: 2.5, life: 1.4 }); pillar(0, 6, { r: 1, h: 12, color: p.kit.glow, life: 0.9 });
  emit(0, 0.5, 6, { n: 50, color: p.kit.glow, k: 3, spread: 'up', speed: 6, size: 0.35, life: 1, grav: -1, r: 1 });
  p.once('Spawn_Ground', 1.2, 0, 1.0);
  G.state = 'play'; camSnap = true;
  playMusic('battle');
  const w0 = Q.has('wave') ? +Q.get('wave') : 1;
  if (Q.has('lv')) { for (let i = 1; i < +Q.get('lv'); i++) { p.lvl++; p.next = 10; } }
  later(1.2, () => startWave(w0));
}
function startWave(n) {
  G.wave = n; wave.n = n;
  G.hpK = 1 + (n - 1) * 0.17 + Math.max(0, n - 10) * 0.12; G.dmgK = 1 + (n - 1) * 0.07;
  if (n % 5 === 0) {
    const lich = n % 10 === 0;
    wave.st = 'boss';
    UI.setWave(n, '보스 출현');
    UI.banner(lich ? '리치 모르가스' : '해골왕 그림본', `WAVE ${n} · BOSS`, 'boss');
    playMusic('boss'); sfx.roar(); shake(0.4);
    later(2.0, () => { const b = spawnBoss(lich ? 'lich' : 'king', { hpK: 1 + Math.max(0, n - 10) * 0.12 + (n > 10 ? 0.6 : 0), dmgK: 1 + Math.max(0, n - 10) * 0.05 }); });
  } else {
    wave.st = 'fight'; wave.budget = Math.round(10 + n * 5 + Math.max(0, n - 10) * 3); wave.t = 0.3; wave.elites = n >= 3 ? (n >= 7 ? 2 : 1) + Math.floor(Math.max(0, n - 10) / 3) : 0; wave.total = wave.budget;
    UI.setWave(n, n < 3 ? '해골 병사들이 깨어난다' : n < 5 ? '해골 군단' : n < 8 ? '저주받은 회랑' : '리치의 근위대');
    UI.banner(`WAVE ${n}`, n === 1 ? '해골들이 깨어난다' : '', '');
    if (n !== 1) playMusic('battle');
  }
}
function pickType(n) {
  const w = [['minion', 10], ['rogue', n >= 2 ? 3 + n * 0.4 : 0], ['warrior', n >= 3 ? 2 + n * 0.45 : 0], ['mage', n >= 4 ? 1.4 + n * 0.3 : 0]];
  let s = 0; for (const x of w) s += x[1]; let r = Math.random() * s;
  for (const x of w) { r -= x[1]; if (r <= 0) return x[0]; } return 'minion';
}
function spawnPoint(p) {
  for (let i = 0; i < 20; i++) {
    const a = rand(0, Math.PI * 2), d = rand(8, 14);
    const x = clamp(p.pos.x + Math.sin(a) * d, -ARENA + 1.5, ARENA - 1.5), z = clamp(p.pos.z + Math.cos(a) * d, -ARENA + 1.5, ARENA - 1.5);
    if (d2(x, z, p.pos.x, p.pos.z) < 36) continue;
    if (PILLARS.some(([px, pz]) => d2(x, z, px, pz) < 4)) continue;
    return { x, z };
  }
  return { x: rand(-ARENA + 2, ARENA - 2), z: -ARENA + 2 };
}
function updateWave(dt) {
  const p = G.player; if (!p || p.dead) return;
  if (wave.st === 'fight') {
    wave.t -= dt;
    const alive = G.enemies.filter(e => !e.dead).length;
    if (wave.t <= 0 && wave.budget > 0 && alive < G.cap) {
      const n = wave.n, grp = Math.min(wave.budget, irand(3, 4 + Math.floor(n / 2)), G.cap - alive);
      const c = spawnPoint(p);
      for (let i = 0; i < grp; i++) {
        const elite = wave.elites > 0 && wave.budget <= wave.total * (wave.elites === 2 ? 0.7 : 0.45) && i === 0;
        if (elite) wave.elites--;
        spawnEnemy(elite ? (n >= 5 ? pickType(n) : 'warrior') : pickType(n), c.x + rand(-2, 2), c.z + rand(-2, 2), { hpK: G.hpK, dmgK: G.dmgK, elite });
        wave.budget--;
      }
      wave.t = rand(1.3, 2.3) * Math.max(0.55, 1 - n * 0.04);
    }
    if (wave.budget <= 0 && alive === 0) waveClear();
  }
}
function waveClear() {
  wave.st = 'clear'; sfx.clear(); magnetAll();
  UI.banner('WAVE CLEAR', `+${Math.round(G.player.st.maxHp * 0.15)} 체력`, '');
  G.player.heal(G.player.st.maxHp * 0.15);
  later(3.2, () => { if (G.state === 'play' || G.state === 'level') startWave(G.wave + 1); else later(1, () => startWave(G.wave + 1)); });
}
function bossDown(b) {
  if (G.player.dead) return;
  if (b.type === 'lich' && !wave.endless) {
    G.state = 'win'; UI.showHud(false); showTouch(false); sfx.level();
    const rec = UI.saveBest(heroId, G.wave);
    UI.resultScreen(true, stats(rec), () => startRun(heroId), toTitle, () => { wave.endless = true; UI.hideScreen(); UI.showHud(true); showTouch(true); G.state = 'play'; waveClear(); });
    return;
  }
  waveClear();
}
function stats(record) { const p = G.player; return { hero: p.kit.name, wave: G.wave, kills: G.kills, combo: G.maxCombo, lvl: p.lvl, dmg: G.dmgDealt, time: G.runT, record }; }
function gameOver() {
  if (G.state !== 'play') return;
  G.state = 'over'; UI.showHud(false); showTouch(false);
  const rec = UI.saveBest(heroId, G.wave);
  UI.resultScreen(false, stats(rec), () => startRun(heroId), toTitle);
}

/* ---------- 레벨업 · 상자 ---------- */
let pick = null;
function openLevel(title, sub, n = 3, after) {
  const p = G.player; G.state = 'level'; clearInput();
  const cards = rollCards(p, n);
  if (!cards.length) { G.state = 'play'; after && after(); return; }
  pick = UI.levelScreen(cards, c => {
    applyCard(p, c); UI.hideScreen(); pick = null; G.state = 'play';
    p.inv = Math.max(p.inv, 0.8);
    after && after();
  }, title, sub);
}
function levelUp() {
  const p = G.player; p.pendingLv--;
  sfx.level(); screenFlash('#9ff4ff', 0.3, 300);
  pillar(p.pos.x, p.pos.z, { r: 1.2, h: 14, color: 0x6ff3ff, k: 2.5, life: 0.8 }); ring(p.pos.x, p.pos.z, { r0: 0.5, r1: 6, color: 0x6ff3ff, k: 3, life: 0.5 });
  emit(p.pos.x, 0.5, p.pos.z, { n: 60, color: 0x9ff4ff, k: 3, spread: 'up', speed: 7, size: 0.3, life: 1, grav: -1, r: 1 });
  blast(p.pos.x, p.pos.z, 5, 25, { kb: 10, ult: 0 });
  openLevel('LEVEL UP!', `레벨 ${p.lvl} · 하나를 고르세요`, 3);
}
function openChest() {
  const p = G.player;
  later(0.25, () => openLevel('보물 상자!', '전설의 보물 — 하나를 고르세요', 3));
}

/* ---------- 멈춤 ---------- */
function togglePause() {
  if (G.state === 'play') { G.state = 'pause'; UI.pauseScreen(G.player, togglePause, () => { UI.hideScreen(); toTitle(); }); }
  else if (G.state === 'pause') { UI.hideScreen(); G.state = 'play'; clearInput(); }
}
addEventListener('blur', () => { if (G.state === 'play' && !Q.has('hero')) togglePause(); });

/* ---------- 카메라 ---------- */
const camTarget = new THREE.Vector3(0, 0, 4), camOff = new THREE.Vector3(0, 13.6, 9.9); let camSnap = true, titleCamX = 0;
function updateCamera(dt, rdt) {
  const p = G.player;
  if (G.state === 'title' || !p) {
    const t = performance.now() / 1000, port = camera.aspect < 1.15;
    const fx = port ? ({ knight: -2.3, mage: 0, rogue: 2.3 }[G.titleFocus] ?? 0) : 0, D = port ? 8.2 : 7.6;
    titleCamX = damp(titleCamX, fx + Math.sin(t * 0.2) * 0.25, 4, rdt);
    camera.position.set(titleCamX, port ? 1.35 : 1.75, 3.2 + D); camera.lookAt(titleCamX, port ? 0.3 : 0.85, 3.2);
    return;
  }
  const visW = 2 * camOff.length() * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
  const k = clamp(14 / visW, 1, 1.8);
  let tx = p.pos.x + p.vel.x * 0.18, tz = p.pos.z + p.vel.y * 0.18;
  if (G.boss && !G.boss.dead) { tx = tx * 0.82 + G.boss.pos.x * 0.18; tz = tz * 0.82 + G.boss.pos.z * 0.18; }
  tx = clamp(tx, -ARENA + 4, ARENA - 4); tz = clamp(tz, -ARENA + 5, ARENA - 2);
  if (camSnap) { camTarget.set(tx, 0, tz); camSnap = false; }
  camTarget.x = damp(camTarget.x, tx, 5, rdt); camTarget.z = damp(camTarget.z, tz, 5, rdt);
  G.shake *= Math.exp(-7 * rdt);
  const s = G.shake * 0.5;
  camera.position.set(camTarget.x + camOff.x * k + rand(-s, s), camOff.y * k + rand(-s, s) * 0.5, camTarget.z + camOff.z * k + rand(-s, s));
  camera.lookAt(camTarget.x, 0.8, camTarget.z);
}

/* ---------- 매 프레임 ---------- */
let last = performance.now(), fpsAcc = 0, fpsN = 0, hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  let dt = 0;
  pollInput(rdt);
  if (G.state === 'play') {
    if (G.hitstop > 0) { G.hitstop -= rdt; dt = 0; }
    else { dt = rdt * (G.slowT > 0 ? G.slowK : 1); if (G.slowT > 0) G.slowT -= rdt; }
    if (dt > 0) step(dt);
  } else if (G.state === 'level' && pick) {
    // 게임패드로 카드 고르기
    padNav(pick);
  } else if (G.state === 'title') {
    padNav(titleCtl && document.querySelector('#screen .hero') ? titleCtl : null);
    for (const a of showcase) { a.updateBase(rdt); if (a.oneShotT <= 0) a.loop('Idle_A', 1, 0.3); }
    G.t += rdt * 0.2;
  } else if (G.state === 'over' || G.state === 'win' || G.state === 'pause') {
    padNav(null);
    if (G.state === 'pause') { /* 멈춤 */ } else {
    const sdt = rdt * 0.3; G.t += sdt; updateEnemies(sdt); if (G.player) G.player.updateBase(sdt); }
  }
  const fdt = G.state === 'play' ? dt : G.state === 'title' || G.state === 'over' || G.state === 'win' ? rdt * 0.5 : 0;
  updateFx(fdt, rdt);
  updateWorld(rdt, now / 1000, G.player ? G.player.pos : camTarget);
  if (G.player) { W.playerLight.position.set(G.player.pos.x, 3.2, G.player.pos.z + 0.8); }
  updateCamera(dt, rdt);
  renderer.info.reset(); composer.render(); G.drawCalls = renderer.info.render.calls;
  bossArrow();
  hudT -= rdt; if (G.player && hudT <= 0 && (G.state === 'play' || G.state === 'level')) { hudT = 0.05; UI.updateHud(G.player); }
  // 느리면 화질을 낮춘다
  fpsAcc += rdt; fpsN++;
  if (fpsAcc > 2.5) { const avg = fpsAcc / fpsN; fpsAcc = 0; fpsN = 0; if (avg > 0.028 && renderer.getPixelRatio() > 0.8 && !Q.has('pr')) { renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() - 0.25)); G.quality = Math.max(0.5, G.quality - 0.15); resize(); } }
}
function step(dt) {
  G.t += dt; G.runT += dt;
  const p = G.player;
  updateTimers();
  p.update(dt, inp);
  updateWeapons(p, dt);
  updateClones(dt);
  updateEnemies(dt);
  updateShots(dt);
  updateZones(dt);
  updateGems(dt);
  updateChests(dt);
  updateWave(dt);
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  if (p.pendingLv > 0 && !p.dead && G.state === 'play' && p.lock <= 0) levelUp();
}
// 보스가 화면 밖에 있으면 가장자리에 화살표
const arrowEl = $('bossarrow'), _bv = new THREE.Vector3();
function bossArrow() {
  const b = G.boss;
  if (!b || b.dead || !b.ready || G.state !== 'play') { arrowEl.classList.remove('on'); return; }
  _bv.set(b.pos.x, 1.5 * b.scale, b.pos.z).project(camera);
  const inside = Math.abs(_bv.x) < 0.92 && Math.abs(_bv.y) < 0.88 && _bv.z < 1;
  if (inside) { arrowEl.classList.remove('on'); return; }
  let x = _bv.x, y = _bv.y; if (_bv.z > 1) { x = -x; y = -y; }
  const k = 0.9 / Math.max(Math.abs(x), Math.abs(y), 1e-3); x *= k; y *= k;
  const sx = (x * 0.5 + 0.5) * innerWidth, sy = (-y * 0.5 + 0.5) * innerHeight, ang = Math.atan2(x * innerWidth, y * innerHeight);
  arrowEl.style.transform = `translate(${sx}px,${sy}px) rotate(${ang}rad)`; arrowEl.classList.add('on');
}
let padLast = {};
// 게임패드로 화면 고르기: 좌우로 고르고 A로 정한다. ctl이 없으면 화면의 첫 버튼을 누른다
function padNav(ctl) {
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (!gp) return;
  const b = i => gp.buttons[i] && gp.buttons[i].pressed, e = i => { const v = b(i) && !padLast[i]; padLast[i] = b(i); return v; };
  const ax = gp.axes[0] || 0;
  const L = e(14) || (ax < -0.6 && !padLast.l), R = e(15) || (ax > 0.6 && !padLast.r); padLast.l = ax < -0.6; padLast.r = ax > 0.6;
  const A = e(0), S = e(9);
  if (ctl) { if (L) ctl.focus(-1); if (R) ctl.focus(1); if (A) ctl.pickFocused(); return; }
  if (A) { const btn = document.querySelector('#screen .btn:not(.ghost)') || document.querySelector('#screen .btn'); btn && btn.click(); }
  if (S && G.state === 'pause') togglePause();
}

// 시험용 손잡이
window.DB = { G, startRun, startWave, spawnEnemy, spawnBoss, KITS, inp, levelUp: () => { G.player.pendingLv++; }, toTitle };
