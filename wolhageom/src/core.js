// 월하검 — 여러 모듈이 함께 쓰는 값과 도구
export const Phaser = window.Phaser;
export const BASE_W = 384, BASE_H = 216, FLOOR = 192;
export const V = { W: BASE_W, H: BASE_H };           // 지금 내부 해상도 (화면 비율 따라 바뀜)
export const ANCHOR = {};                            // 아틀라스별 발 위치 {w,h,feet}
export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
export const Q = new URLSearchParams(location.search); // 시험용: ?stage=2 &god &soul=999

export const hud = {
  show(on) { $('hud').style.display = on ? '' : 'none'; if (!on) this.hint(null); },
  hp(v, max) { const p = (clamp(v / max, 0, 1) * 100).toFixed(1) + '%'; $('hp').style.width = p; $('hpg').style.width = p; $('hpm').style.width = `calc(${(max / 100 * 96).toFixed(1)}px * var(--s))`; },
  sp(v, cost = 50) {
    $('sp').style.width = clamp(v, 0, 100) + '%'; $('spm').classList.toggle('ready', v >= cost);
    $('sptick').style.left = cost + '%';
    $('sklfill').style.height = clamp(v / cost * 100, 0, 100) + '%'; document.querySelector('.b.skl').classList.toggle('ready', v >= cost);
  },
  soul(n, gain) {
    const e = $('soul'); e.textContent = n;
    if (gain) { const c = $('soulc'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  },
  boss(on, v = 1) { $('bossbar').style.display = on ? 'block' : 'none'; const p = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; $('bhp').style.width = p; $('bhpg').style.width = p; },
  bossName(sub, name) { $('bossname').textContent = name; $('bossbar').querySelector('small').textContent = sub; },
  posture(v) { const e = $('bpost'); $('bpo').style.width = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; e.classList.toggle('full', v >= 1); },
  fin(on) { $('fin').classList.toggle('on', !!on); },
  issen() { const e = $('issen'); e.className = ''; void e.offsetWidth; e.className = 'on'; },
  combo(n) { const c = $('combo'); if (n >= 3) { c.innerHTML = n + '<small>연격</small>'; c.style.opacity = 1; } else c.style.opacity = 0; },
  banner(sub, title, boss = false) { const b = $('banner'); b.querySelector('.s').textContent = sub; b.querySelector('.t').textContent = title; b.className = ''; void b.offsetWidth; b.className = 'show' + (boss ? ' boss' : ''); },
  hint(text) { const h = $('hint'); if (text) { h.textContent = text; h.classList.add('on'); } else h.classList.remove('on'); },
  toast(html) { const t = $('toast'); t.innerHTML = html; t.className = ''; void t.offsetWidth; t.className = 'show'; },
};
export function screen(html, cls = '') { const s = $('screen'); s.className = 'on ' + cls; s.innerHTML = html; return s; }
export function hideScreen() { $('screen').className = ''; $('screen').innerHTML = ''; }
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const KEYS_HINT = isTouch ? '왼쪽 원: 이동 (위로 밀면 기도·올려베기, 아래로 밀면 내려찍기) · 오른쪽: 베기 / 도약 / 질풍 / 월광<br><b>하얀 별빛</b> 공격은 베기로 맞받아쳐 <b>합</b> · <b>붉은 危</b>는 피하기 · 기세가 무너지면 <b>일섬</b>' :
  '<b>←→</b> 이동 · <b>Z/J</b> 베기 · <b>↑+Z</b> 올려베기 · <b>공중 ↓+Z</b> 내려찍기 · <b>질풍 중 Z</b> 돌진베기<br><b>X/K/Space</b> 도약(2단·벽 차기) · <b>C/L/Shift</b> 질풍 · <b>V/I</b> 월광참 · <b>↑</b> 산신각에서 기도 · <b>Esc</b> 멈춤<br><b>하얀 별빛</b> 공격은 그 순간 베어 <b>합</b> · <b>붉은 危</b>는 피하기 · 기세가 무너지면 베어서 <b>일섬</b>';
// 세계 안 안내 글 (키보드/터치에 따라)
export const T = isTouch ? {
  move: '◀ ▶ 이동 · 도약 두 번 = 2단 도약', atk: '베기 연타 = 3연격 · 위로 밀고 베기 = 올려베기', plunge: '공중에서 아래로 밀고 베기 = 내려찍기\n적을 밟으면 다시 튀어 오른다',
  wall: '벽에 붙어 도약 = 벽 차기', parry: '날아오는 여우불을 베면 되받아친다', dodge: '공격 직전에 질풍 = 간파 (느려지고 기력 회복)', pray: '산신각: 위로 밀어 기도', crack: '금 간 벽은 부술 수 있다',
  clash: '하얗게 번쩍이는 공격 = 베기로 맞받아쳐 합!\n붉은 危 = 막을 수 없다, 피하라', fin: '합으로 기세를 무너뜨리면\n베어서 일섬',
} : {
  move: '←→ 이동 · X 두 번 = 2단 도약', atk: 'Z 연타 = 3연격 · ↑+Z = 올려베기', plunge: '공중에서 ↓+Z = 내려찍기\n적을 밟으면 다시 튀어 오른다',
  wall: '벽에 붙어 X = 벽 차기', parry: '날아오는 여우불을 베면 되받아친다', dodge: '공격 직전에 C(질풍) = 간파 (느려지고 기력 회복)', pray: '산신각: ↑ 눌러 기도', crack: '금 간 벽은 부술 수 있다',
  clash: '하얗게 번쩍이는 공격 = 그 순간 Z로 맞받아쳐 합!\n붉은 危 = 막을 수 없다, 피하라', fin: '합으로 기세를 무너뜨리면\n베어서 일섬',
};
