// 던전 버스트 — 입력: 키보드·마우스, 게임패드, 터치(떠다니는 스틱 + 오른손 버튼)
import * as THREE from 'three';
import { G, $, isTouch, clamp } from './core.js';

export const inp = { mx: 0, mz: 0, aimX: 0, aimZ: 0, aimMode: 'auto', attack: false, dash: false, Q: false, E: false, R: false, F: false, pause: false, auto: false };
const keys = new Set();
const buf = { Q: 0, E: 0, R: 0, F: 0, dash: 0 };
let mouseDown = false, mouseUsed = false, mouseNX = 0, mouseNY = 0, lastPad = {}, padActive = false;
const touch = { stickId: null, ox: 0, oy: 0, x: 0, y: 0, btn: {} };
export const onPausePress = { f: null };

const KEYMAP = { KeyQ: 'Q', KeyU: 'Q', Digit1: 'Q', KeyE: 'E', KeyI: 'E', Digit2: 'E', KeyR: 'R', KeyO: 'R', Digit3: 'R', KeyF: 'F', KeyL: 'F', Digit4: 'F', Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyK: 'dash' };
export function used(k) { buf[k] = 0; inp[k] = false; }
inp.used = used;

export function initInput() {
  inp.auto = localStorage.getItem('db.auto') ? localStorage.getItem('db.auto') === '1' : isTouch;
  addEventListener('keydown', e => {
    if (e.repeat) { if (KEYMAP[e.code]) e.preventDefault(); return; }
    keys.add(e.code);
    const k = KEYMAP[e.code]; if (k) { buf[k] = k === 'dash' ? 0.15 : 0.25; e.preventDefault(); }
    if (e.code === 'KeyJ') mouseUsed = false; // 키보드로 치면 자동 조준
    if (e.code === 'Escape' || e.code === 'KeyP') onPausePress.f && onPausePress.f();
    if (e.code === 'KeyT') { inp.auto = !inp.auto; localStorage.setItem('db.auto', inp.auto ? '1' : '0'); G.onToast && G.onToast(inp.auto ? '자동 공격 켜짐' : '자동 공격 꺼짐'); }
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); mouseDown = false; });
  const cv = G.renderer.domElement;
  cv.addEventListener('mousemove', e => { mouseNX = (e.clientX / innerWidth) * 2 - 1; mouseNY = -(e.clientY / innerHeight) * 2 + 1; if (!isTouch) mouseUsed = true; });
  cv.addEventListener('mousedown', e => { if (isTouch) return; mouseUsed = true; mouseNX = (e.clientX / innerWidth) * 2 - 1; mouseNY = -(e.clientY / innerHeight) * 2 + 1; if (e.button === 0) mouseDown = true; if (e.button === 2) buf.dash = 0.15; });
  addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('gamepadconnected', () => { padActive = true; });
  if (isTouch) { document.body.classList.add('touch'); initTouch(); }
  addEventListener('resize', layoutTouch);
}

/* ---------- 터치 ---------- */
const TB = [['atk', '⚔'], ['dash', '💨'], ['Q', ''], ['E', ''], ['R', ''], ['F', '']];
export const touchBtns = {};
function initTouch() {
  const root = $('touch');
  for (const [id, ic] of TB) {
    const b = document.createElement('div'); b.className = 'tb'; b.innerHTML = `<span class="ic">${ic}</span><div class="cd"></div><div class="t"></div>`;
    root.appendChild(b); touchBtns[id] = b;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); touch.btn[id] = true; b.classList.add('on'); if (id !== 'atk') buf[id] = id === 'dash' ? 0.15 : 0.3; G.onTouchAny && G.onTouchAny(); });
    const up = e => { touch.btn[id] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  }
  const stick = $('stick'), knob = stick.querySelector('i');
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || touch.stickId !== null || G.state !== 'play') return;
    if (e.target.closest('.tb') || e.target.closest('#pausebtn')) return;
    if (e.clientX > innerWidth * 0.6) return;
    touch.stickId = e.pointerId; touch.ox = touch.x = e.clientX; touch.oy = touch.y = e.clientY;
    stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); knob.style.transform = '';
  });
  document.addEventListener('pointermove', e => {
    if (e.pointerId !== touch.stickId) return;
    touch.x = e.clientX; touch.y = e.clientY;
    let dx = touch.x - touch.ox, dy = touch.y - touch.oy; const L = Math.hypot(dx, dy), R = 55;
    if (L > R * 1.6) { touch.ox += dx * (1 - (R * 1.6) / L); touch.oy += dy * (1 - (R * 1.6) / L); stick.style.left = touch.ox + 'px'; stick.style.top = touch.oy + 'px'; dx = touch.x - touch.ox; dy = touch.y - touch.oy; }
    const k = Math.min(1, R / (Math.hypot(dx, dy) || 1)); knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  });
  const end = e => { if (e.pointerId !== touch.stickId) return; touch.stickId = null; stick.classList.remove('on'); };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  layoutTouch();
}
export function layoutTouch() {
  if (!isTouch || !touchBtns.atk) return;
  const W = innerWidth, H = innerHeight, u = clamp(Math.min(W, H) / 6.4, 54, 86);
  const sr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sar')) || 0;
  const cx = W - 1.05 * u - 10 - sr, cy = H - 1.05 * u - 14;
  const place = (id, ang, r, size) => {
    const b = touchBtns[id], a = (ang * Math.PI) / 180, x = cx + Math.cos(a) * r * u, y = cy - Math.sin(a) * r * u, s = size * u;
    b.style.width = b.style.height = s + 'px'; b.style.left = x - s / 2 + 'px'; b.style.top = y - s / 2 + 'px'; b.style.fontSize = s * 0.42 + 'px';
  };
  place('atk', 0, 0, 1.4); place('Q', 180, 1.62, 0.98); place('E', 135, 1.62, 0.98); place('R', 90, 1.62, 0.98); place('F', 112, 2.9, 1.12); place('dash', 180, 2.95, 0.95);
}
export function setTouchIcons(kit) {
  if (!isTouch) return;
  for (const k of ['Q', 'E', 'R', 'F']) touchBtns[k].querySelector('.ic').textContent = kit.skills[k].ic;
}
export function showTouch(on) { $('touch').classList.toggle('on', !!on); }

/* ---------- 매 프레임 ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
export function pollInput(dt) {
  let mx = 0, mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  let atk = keys.has('KeyJ') || mouseDown;
  inp.aimMode = mouseUsed && !isTouch ? 'mouse' : 'auto';
  // 터치 스틱
  if (touch.stickId !== null) { const dx = touch.x - touch.ox, dy = touch.y - touch.oy, L = Math.hypot(dx, dy); if (L > 8) { const k = Math.min(1, L / 55); mx = (dx / L) * k; mz = (dy / L) * k; } }
  if (touch.btn.atk) atk = true;
  // 게임패드
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const gp of pads) {
    if (!gp) continue;
    const ax = gp.axes, bt = i => gp.buttons[i] && gp.buttons[i].pressed;
    if (Math.hypot(ax[0], ax[1]) > 0.18) { mx = ax[0]; mz = ax[1]; padActive = true; }
    if (ax.length > 3 && Math.hypot(ax[2], ax[3]) > 0.35) { inp.aimMode = 'stick'; inp.aimX = ax[2]; inp.aimZ = ax[3]; mouseUsed = false; }
    if (bt(12)) mz = -1; if (bt(13)) mz = 1; if (bt(14)) mx = -1; if (bt(15)) mx = 1;
    if (bt(0) || bt(7)) atk = true;
    const edge = (i, k, t) => { if (bt(i) && !lastPad[i]) buf[k] = t; lastPad[i] = bt(i); };
    edge(1, 'dash', 0.15); edge(6, 'dash', 0.15); edge(2, 'Q', 0.25); edge(3, 'E', 0.25); edge(5, 'R', 0.25); edge(4, 'F', 0.25);
    if (bt(9) && !lastPad[9]) onPausePress.f && onPausePress.f(); lastPad[9] = bt(9);
    break;
  }
  inp.mx = mx; inp.mz = mz;
  // 마우스 조준: 화면 → 바닥(높이 1)
  if (inp.aimMode === 'mouse' && G.camera) {
    ndc.set(mouseNX, mouseNY); ray.setFromCamera(ndc, G.camera);
    if (ray.ray.intersectPlane(plane, hit)) { inp.aimX = hit.x; inp.aimZ = hit.z; }
  }
  // 자동 공격: 사거리 안에 적이 있으면
  if (!atk && inp.auto && G.player && !G.player.dead) {
    const p = G.player, R = p.kit.atkRange;
    for (const e of G.enemies) if (!e.dead && e.ready && (e.pos.x - p.pos.x) ** 2 + (e.pos.z - p.pos.z) ** 2 < (R + e.r) ** 2) { atk = true; break; }
  }
  inp.attack = atk;
  for (const k in buf) { if (buf[k] > 0) buf[k] -= dt; inp[k] = buf[k] > 0; }
}
export function clearInput() { for (const k in buf) buf[k] = 0; mouseDown = false; for (const k in touch.btn) touch.btn[k] = false; }
