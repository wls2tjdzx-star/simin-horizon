// 월하검 — 입력 (키보드 e.code 기준 · 게임패드 · 터치)
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'skill', 'pause'];
export const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyK: 'jump', KeyX: 'jump',
  KeyJ: 'attack', KeyZ: 'attack',
  KeyL: 'dash', KeyC: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyI: 'skill', KeyV: 'skill', KeyU: 'skill',
  Escape: 'pause', KeyP: 'pause', Enter: 'pause',
};
const src = { key: {}, touch: {}, pad: {} };
const held = {}, prev = {}, pulse = {};
ACTIONS.forEach(a => { held[a] = false; prev[a] = false; src.key[a] = 0; src.touch[a] = 0; src.pad[a] = false; });
export const input = {
  down: a => held[a], pressed: a => held[a] && !prev[a], released: a => !held[a] && prev[a],
  axis: () => (held.right ? 1 : 0) - (held.left ? 1 : 0),
  lastDevice: 'key',
  onAny: null,
};
export function pollInput() {
  for (const a of ACTIONS) prev[a] = held[a];
  readPad();
  for (const a of ACTIONS) { held[a] = src.key[a] > 0 || src.touch[a] > 0 || src.pad[a] || pulse[a]; pulse[a] = false; }
}
export function clearInput() { for (const a of ACTIONS) { src.key[a] = 0; src.touch[a] = 0; held[a] = prev[a] = pulse[a] = false; } }

const downCodes = new Set();
window.addEventListener('keydown', e => {
  const a = KEYMAP[e.code]; if (!a) return;
  e.preventDefault(); input.lastDevice = 'key';
  if (!downCodes.has(e.code)) { downCodes.add(e.code); src.key[a]++; pulse[a] = true; }
  input.onAny && input.onAny(a);
});
window.addEventListener('keyup', e => {
  const a = KEYMAP[e.code]; if (!a) return;
  if (downCodes.has(e.code)) { downCodes.delete(e.code); src.key[a] = Math.max(0, src.key[a] - 1); }
});
window.addEventListener('blur', () => { downCodes.clear(); clearInput(); });

function readPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = pads && [...pads].find(x => x && x.connected);
  for (const a of ACTIONS) src.pad[a] = false;
  if (!p) return;
  const b = i => !!(p.buttons[i] && p.buttons[i].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
  src.pad.left = ax < -0.4 || b(14); src.pad.right = ax > 0.4 || b(15); src.pad.up = ay < -0.5 || b(12); src.pad.down = ay > 0.5 || b(13);
  src.pad.jump = b(0); src.pad.attack = b(2); src.pad.dash = b(1) || b(5) || b(7); src.pad.skill = b(3) || b(4) || b(6); src.pad.pause = b(9);
  if (ACTIONS.some(a => src.pad[a])) input.lastDevice = 'pad';
}

// 터치: data-act 속성을 가진 버튼, #pad(좌우 이동 영역)
export function bindTouch(root) {
  const pointers = new Map(); // id -> action list
  const setFrom = (id, acts) => {
    const old = pointers.get(id) || [];
    old.forEach(a => src.touch[a] = Math.max(0, src.touch[a] - 1));
    acts.forEach(a => { src.touch[a]++; if (!old.includes(a)) pulse[a] = true; });
    pointers.set(id, acts);
  };
  const actsAt = (x, y) => {
    const el = document.elementFromPoint(x, y); if (!el) return [];
    const btn = el.closest('[data-act]');
    if (btn && root.contains(btn)) return btn.dataset.act.split(',');
    const pad = el.closest('.pad');
    if (pad && root.contains(pad)) {
      const r = pad.getBoundingClientRect(), dx = (x - (r.left + r.width / 2)) / (r.width / 2), dy = (y - (r.top + r.height / 2)) / (r.height / 2);
      const acts = []; if (dx < -0.22) acts.push('left'); if (dx > 0.22) acts.push('right'); if (dy > 0.55) acts.push('down'); if (dy < -0.6) acts.push('up');
      pad.style.setProperty('--kx', Math.max(-1, Math.min(1, dx)).toFixed(2)); pad.style.setProperty('--ky', Math.max(-1, Math.min(1, dy)).toFixed(2));
      return acts;
    }
    return [];
  };
  const hl = () => {
    root.querySelectorAll('[data-act]').forEach(b => b.classList.toggle('on', b.dataset.act.split(',').some(a => src.touch[a] > 0)));
  };
  root.addEventListener('pointerdown', e => { e.preventDefault(); input.lastDevice = 'touch'; root.setPointerCapture && root.setPointerCapture(e.pointerId); const a = actsAt(e.clientX, e.clientY); setFrom(e.pointerId, a); a.forEach(x => input.onAny && input.onAny(x)); hl(); }, { passive: false });
  root.addEventListener('pointermove', e => { if (!pointers.has(e.pointerId)) return; e.preventDefault(); const cur = pointers.get(e.pointerId); const a = actsAt(e.clientX, e.clientY); const movable = cur.some(x => x === 'left' || x === 'right' || x === 'down' || x === 'up') || cur.length === 0; if (movable && a.every(x => ['left', 'right', 'down', 'up'].includes(x))) { setFrom(e.pointerId, a); hl(); } }, { passive: false });
  const end = e => { if (!pointers.has(e.pointerId)) return; setFrom(e.pointerId, []); pointers.delete(e.pointerId); root.querySelectorAll('.pad').forEach(p => { p.style.setProperty('--kx', 0); p.style.setProperty('--ky', 0); }); hl(); };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); root.addEventListener('lostpointercapture', end);
  root.addEventListener('contextmenu', e => e.preventDefault());
}
