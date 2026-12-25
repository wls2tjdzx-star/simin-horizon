// 온 세계의 지도: 구석의 작은 지도와, 누르면 펼쳐지는 큰 지도. 한 번 그린 그림 위에 지금 자리만 얹는다.
import { MAP, NX, NZ, X0, Z0, CELL, ORG, SHARE, PLAN, shares } from './wilds.js';
import { LANDS } from './lands.js';
import { groundOf, noise, plotting, ARENA } from './util.js';

const S = 4, W = Math.floor(NX / S), H = Math.floor(NZ / S), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** 온 세계의 자리를 그림 위의 0..1로. */
export const spot = (X, Z) => [(X - X0) / CELL / NX, (Z - Z0) / CELL / NZ];
let sheet = null, brush = null;
/** ms만큼만 이어 그린다. 다 그렸으면 그림을, 아직이면 null을 돌려준다. */
function draw(ms = Infinity) { if (sheet) return sheet; brush ??= paint(); const end = performance.now() + ms; do { const r = brush.next(); if (r.done) { brush = null; return (sheet = r.value); } } while (performance.now() < end); return null; }
function* paint() {
  const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; const x = sheet.getContext('2d'), im = x.createImageData(W, H), d = im.data, w = [], ink = { cheon: '#cdb26c', yeo: '#c67442', yong: '#8fb57a', bul: '#5f504c', gu: '#e9eff8', san: '#9ab35a', dok: '#6a6596', sa: '#ecd08a', noe: '#59667c' }, C = SHARE.map((id) => rgb(ink[id]));
  // (싸움터 안의 둔덕과 못은 다른 그림에 적혀 있어서 따로 얹는다)
  const T = MAP.H.slice(); for (const id of SHARE) { yield* plotting(id); const g = groundOf(id), [X, Z] = ORG[id], n = Math.ceil(ARENA / CELL); for (let b = -n; b <= n; b++, yield) for (let a = -n; a <= n; a++) if (Math.hypot(a, b) * CELL <= ARENA) T[((Z - Z0) / CELL + b) * NX + (X - X0) / CELL + a] = g(a * CELL, b * CELL) + 9 * noise((X + a * CELL) * 0.03, (Z + b * CELL) * 0.03, 2) * Math.min(1, (ARENA - Math.hypot(a, b) * CELL) / 20); }
  for (let j = 0; j < H; j++, yield) for (let i = 0; i < W; i++) {
    const a = i * S, b = j * S, k = b * NX + a, h = T[k], o = (j * W + i) * 4; let c = [0, 0, 0];
    if (h < -0.42) { const q = Math.min(1, (-h - 0.4) / 9), deep = Math.min(1, Math.max(0, (-h - 10) / 45)); c = MAP.lava[k] > 102 ? [255, 128, 32] : [(120 - 72 * q) * (1 - 0.6 * deep), (170 - 72 * q) * (1 - 0.6 * deep), (178 - 50 * q) * (1 - 0.42 * deep)]; }
    else { shares(X0 + a * CELL, Z0 + b * CELL, w); for (let n = 0; n < SHARE.length; n++) if (w[n]) for (let m = 0; m < 3; m++) c[m] += C[n][m] * w[n]; if (MAP.frost[k] > 127) c = [168, 208, 232]; const r = Math.min(k + 1, NX * NZ - 1), u = Math.min(k + NX, NX * NZ - 1), sx = (T[r] - h) / CELL, sz = (T[u] - h) / CELL, l = Math.min(1.25, Math.max(0.45, (1 + 0.8 * sx + 0.8 * sz) / Math.sqrt(1 + sx * sx + sz * sz))); c = c.map((v) => v * l); if (MAP.worn[k] > 127) c = [240, 222, 178]; }
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  } x.putImageData(im, 0, 0); return sheet;
}

/** on: { me() -> {X, Z, yaw}, state(id) -> '' | 'here' | 'dead', mates() -> [[X, Z, color]], goal() -> [X, Z] | null, go(id) } */
export function createAtlas(on) {
  const mini = document.querySelector('#mini'), big = document.querySelector('#chart'), names = document.querySelector('#names'), m = mini.getContext('2d'), b = big.getContext('2d'); let wait = 0;
  const arrow = (x, px, py, yaw, s) => { x.save(); x.translate(px, py); x.rotate(-yaw); x.beginPath(); x.moveTo(0, -s); x.lineTo(s * 0.7, s * 0.8); x.lineTo(0, s * 0.35); x.lineTo(-s * 0.7, s * 0.8); x.closePath(); x.lineWidth = s * 0.5; x.strokeStyle = '#1d2024'; x.lineJoin = 'round'; x.stroke(); x.fillStyle = '#ff5a3a'; x.fill(); x.restore(); };
  const dot = (x, px, py, r, c) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = '#1d2024'; x.fill(); x.beginPath(); x.arc(px, py, r * 0.68, 0, 7); x.fillStyle = c; x.fill(); };
  let opened = 0; // (작은 지도를 누른 손가락이 막 펼쳐진 큰 지도의 단추까지 누르지 않게)
  const btn = {}; for (const id of SHARE) { const e = document.createElement('button'), [u, v] = spot(ORG[id][0], ORG[id][1]); e.style.left = `${u * 100}%`; e.style.top = `${v * 100}%`; e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = LANDS[id].name; e.addEventListener('click', () => { if (performance.now() - opened > 400) on.go(id); }); names.append(e); btn[id] = e; }
  return {
    draw,
    /** 구석의 지도: 나를 가운데 두고 둘레 몇백 미터만 보인다. */
    tick(dt) { if ((wait -= dt) > 0) return; wait = 0.12; const im = draw(3); if (!im) { wait = 0; return; } const p = on.me(), [u, v] = spot(p.X, p.Z), z = 1.7, cw = mini.width, ch = mini.height, sw = cw / z / 2, sh = ch / z / 2, cx = Math.min(W - sw, Math.max(sw, u * W)), cy = Math.min(H - sh, Math.max(sh, v * H)); m.imageSmoothingEnabled = true; m.drawImage(im, cx - sw, cy - sh, sw * 2, sh * 2, 0, 0, cw, ch); const to = (X, Z) => { const [a, c] = spot(X, Z); return [(a * W - cx) * z + cw / 2, (c * H - cy) * z + ch / 2]; }, held = ([x, y]) => [Math.min(cw - 9, Math.max(9, x)), Math.min(ch - 9, Math.max(9, y))];
      for (const s of PLAN[p.id].sites) dot(m, ...to(s[0] + ORG[p.id][0], s[1] + ORG[p.id][1]), 5, '#fff2cf'); const g = on.goal(); if (g) dot(m, ...held(to(...g)), 7, '#ffc83a'); for (const [X, Z, c] of on.dens()) dot(m, ...to(X, Z), 6, c); for (const [X, Z, c] of on.mates()) dot(m, ...held(to(X, Z)), 6, c); arrow(m, ...to(p.X, p.Z), p.yaw, 11); },
    /** 큰 지도를 편다. */
    open() { opened = performance.now(); const im = draw(), p = on.me(); big.width = W * 2; big.height = H * 2; b.imageSmoothingQuality = 'high'; b.drawImage(im, 0, 0, W * 2, H * 2); const to = (X, Z) => { const [a, c] = spot(X, Z); return [a * W * 2, c * H * 2]; }; for (const id of SHARE) { for (const s of PLAN[id].sites) dot(b, ...to(s[0] + ORG[id][0], s[1] + ORG[id][1]), 6, '#fff2cf'); const s = on.state(id); btn[id].className = s; btn[id].disabled = s === 'here'; btn[id].lastChild.textContent = s === 'dead' ? `${LANDS[id].foe} 잠듦` : s === 'here' ? '지금 여기' : LANDS[id].foe; } const g = on.goal(); if (g) dot(b, ...to(...g), 9, '#ffc83a'); for (const [X, Z, c, n] of on.dens()) { const [x, y] = to(X, Z); dot(b, x, y, 10, c); b.font = '900 17px sans-serif'; b.textAlign = 'center'; b.lineWidth = 5; b.lineJoin = 'round'; b.strokeStyle = '#1d2024'; b.strokeText(n, x, y - 14); b.fillStyle = c; b.fillText(n, x, y - 14); } for (const [X, Z, c] of on.mates()) dot(b, ...to(X, Z), 8, c); const e = document.querySelector('#meAt'), [u, v] = spot(p.X, p.Z); e.style.cssText = `left: ${u * 100}%; top: ${v * 100}%; transform: rotate(${-p.yaw}rad)`; },
  };
}
