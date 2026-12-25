// 조작: 손가락, 마우스, 자판. 기기를 미리 단정하지 않고, 실제로 닿은 것을 보고 화면의 단추를 바꾼다.
// (어떤 휴대폰은 손가락도 '올려둘 수 있다'고 말해서, 기기 정보만 믿으면 단추가 아예 안 나올 수 있다)
export function createInput(field, act) {
  const root = document.documentElement, keys = new Set(), move = { x: 0, y: 0 }, look = { x: 0, y: 0 }, fingers = new Map(), stick = document.querySelector('#stick'), knob = stick.firstElementChild, RING = 52;
  const I = { move, look, touch: false, firing: false, lookedAt: -9, live: false, sens: 1 };
  const mode = (touch) => { if (I.touch !== touch || !root.dataset.mode) { I.touch = touch; root.dataset.mode = touch ? 'touch' : 'keys'; } };
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; mode(navigator.maxTouchPoints > 0 && (coarse || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)));
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') mode(true); else if (e.pointerType === 'mouse') mode(false); }, true);
  const home = () => { stick.style.cssText = ''; knob.style.transform = ''; stick.classList.remove('on'); move.x = move.y = 0; };
  const turn = (dx, dy, k) => { look.x += dx * k * I.sens; look.y += dy * k * I.sens; if (Math.abs(dx) + Math.abs(dy) > 0.5) I.lookedAt = performance.now() / 1000; };
  field.addEventListener('pointerdown', (e) => {
    if (!I.live) return; e.preventDefault(); if (I.picking) { act('shut'); return; }
    if (e.pointerType === 'mouse') { if (document.pointerLockElement !== field) { try { field.requestPointerLock?.()?.catch?.(() => {}); } catch { /* 잠글 수 없으면 끌어서 돌린다 */ } } if (e.button === 0) { I.firing = true; act('attack'); } else if (e.button === 2) act('guard'); fingers.set(e.pointerId, { kind: 'mouse', x: e.clientX, y: e.clientY }); return; }
    const f = { kind: 'look', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    if (e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.28 && ![...fingers.values()].some((q) => q.kind === 'stick')) { f.kind = 'stick'; stick.style.left = `${f.x}px`; stick.style.top = `${f.y}px`; stick.style.bottom = 'auto'; stick.classList.add('on'); }
    fingers.set(e.pointerId, f);
  });
  // 무공 단추: 짧게 누르면 쓰고, 꾹 누르면 종류를 고른다
  const HOLD = 270, SKILL = ['palm', 'bolt', 'array', 'ult']; let held = null, timer = 0;
  const press = (a, key = null) => { drop(); held = { a, key, open: false }; timer = setTimeout(() => { if (held) { held.open = true; act('menu', a); } }, HOLD); }, drop = () => { clearTimeout(timer); const h = held; held = null; return h; };
  const over = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-pick]');
  for (const el of document.querySelectorAll('[data-pick]')) el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); act('pick', +el.dataset.pick); });
  addEventListener('pointermove', (e) => { if (held?.open) act('aim', over(e) ? +over(e).dataset.pick : -1); });
  addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === field) { turn(e.movementX, e.movementY, 0.0024); return; } const f = fingers.get(e.pointerId); if (!f) return;
    if (f.kind === 'stick') { const dx = e.clientX - f.x0, dy = e.clientY - f.y0, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / RING), v = d < 6 ? 0 : 0.25 + 0.75 * k; move.x = (dx / d) * v; move.y = -(dy / d) * v; knob.style.transform = `translate(${(dx / d) * k * RING}px, ${(dy / d) * k * RING}px)`; }
    else { turn(e.clientX - f.x, e.clientY - f.y, f.kind === 'mouse' ? 0.004 : 0.0062); f.x = e.clientX; f.y = e.clientY; }
  });
  const lift = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.kind === 'skill' && held?.a === f.a) { const h = drop(); if (e.type === 'pointercancel') act('shut'); else if (!h.open) act(f.a); else if (over(e)) act('pick', +over(e).dataset.pick); } if (f.kind === 'stick') home(); if (f.kind === 'mouse' || f.kind === 'fire') I.firing = false; f.el?.classList.remove('down'); };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  for (const el of document.querySelectorAll('[data-act]')) {
    el.addEventListener('pointerdown', (e) => { if (!I.live) return; e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') mode(true); el.releasePointerCapture?.(e.pointerId); el.classList.add('down'); const a = el.dataset.act; fingers.set(e.pointerId, { kind: SKILL.includes(a) ? 'skill' : a === 'attack' ? 'fire' : 'press', a, el, x: e.clientX, y: e.clientY }); if (SKILL.includes(a)) { press(a); return; } if (a === 'attack') I.firing = true; act(a); });
    el.addEventListener('keydown', (e) => { if (e.code === 'Enter') act(el.dataset.act); });
  }
  addEventListener('contextmenu', (e) => { if (I.live) e.preventDefault(); }); for (const t of ['touchstart', 'touchmove']) document.addEventListener(t, (e) => { if (I.live && e.target.closest?.('#field, #hud')) e.preventDefault(); }, { passive: false });
  const K = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyQ: 'palm', KeyE: 'bolt', KeyR: 'array', KeyF: 'drink', KeyC: 'guard', KeyK: 'guard', KeyJ: 'attack', KeyT: 'lock', KeyG: 'fly', KeyV: 'weapon', KeyB: 'talk', KeyL: 'grab', KeyZ: 'ult', KeyH: 'mad' };
  addEventListener('keydown', (e) => { if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) act('pause'); return; } if (e.code === 'KeyM') { if (!e.repeat) act('map'); return; } if (e.code === 'KeyI') { if (!e.repeat) act('bag'); return; } if (!I.live) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); keys.add(e.code); if (e.repeat) return; mode(false); if (I.picking && /^(Digit|Numpad)[0-9]$/.test(e.code)) { drop(); act('pick', (+e.code.slice(-1) + 9) % 10); return; } if (/^Digit[0-9]$/.test(e.code)) { act('arm', (+e.code.slice(-1) + 9) % 10); return; } if (SKILL.includes(K[e.code])) { press(K[e.code], e.code); return; } if (K[e.code]) { if (K[e.code] === 'attack') I.firing = true; act(K[e.code]); } });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (held?.key === e.code) { const h = drop(); if (!h.open) act(h.a); } if (e.code === 'KeyJ') I.firing = false; });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== field && I.live && I.locked) act('pause'); I.locked = document.pointerLockElement === field; });
  I.drop = () => { drop(); act('shut'); keys.clear(); fingers.forEach((f) => f.el?.classList.remove('down')); fingers.clear(); I.firing = false; home(); };
  addEventListener('blur', I.drop);
  /** 비행 중 오르내림: 누르고 있는 동안 1, -1. */
  I.lift = () => { const f = (a) => [...fingers.values()].some((q) => q.a === a); return (keys.has('Space') || f('jump') ? 1 : 0) - (keys.has('KeyX') || f('sink') ? 1 : 0); };
  I.read = () => { const k = (...a) => a.some((c) => keys.has(c)), x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0); if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; } return move; };
  return I;
}
