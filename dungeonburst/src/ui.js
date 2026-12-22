// 던전 버스트 — 화면과 HUD
import { G, $, isTouch, fmt } from './core.js';
import { KITS } from './heroes.js';
import { PASSIVES, WEAPONS } from './upgrades.js';
import { sfx, isMuted, setMuted } from './audio.js';
import { inp, touchBtns } from './input.js';
import { CREDITS_HTML } from './credits.js';

const scr = $('screen');
let keyNav = null; // 화면별 키보드 조작
export const best = JSON.parse(localStorage.getItem('db.best') || '{}');
export function saveBest(id, wave) { if ((best[id] || 0) < wave) { best[id] = wave; localStorage.setItem('db.best', JSON.stringify(best)); return true; } return false; }

function show(html, dim = true) { scr.innerHTML = html; scr.className = 'on' + (dim ? ' dim' : ''); }
export function hideScreen() { scr.className = ''; scr.innerHTML = ''; keyNav = null; }
addEventListener('keydown', e => { if (keyNav && scr.classList.contains('on')) keyNav(e); });

/* ---------- 타이틀 ---------- */
export function titleScreen(onPick, onFocus) {
  const ids = ['knight', 'mage', 'rogue'];
  const card = id => {
    const k = KITS[id], b = best[id] ? `최고 ${best[id]}웨이브` : '';
    return `<div class="hero" data-id="${id}" style="--hc:${k.color}"><span class="best">${b}</span><h3 class="bhs">${k.icon} ${k.name}</h3><h4>${k.title}</h4>
      <ul>${['Q', 'E', 'R', 'F'].map(s => `<li><span>${s === 'F' ? '궁' : s}</span>${k.skills[s].ic} <em>${k.skills[s].name}</em></li>`).join('')}</ul></div>`;
  };
  show(`<div style="width:100%;max-width:980px;align-self:stretch;display:flex;flex-direction:column;justify-content:space-between;min-height:100%">
    <div class="logo bhs" style="margin-top:2vh"><i>DUNGEON BURST</i><b>던전 버스트</b><small>해골왕의 지하 성채</small></div>
    <div><div id="blurb"></div><div class="heroes">${ids.map(card).join('')}</div>
    <div class="row"><span class="btn ghost" data-a="help">조작법</span><span class="btn ghost" data-a="auto">자동 공격: ${inp.auto ? '켬' : '끔'}</span><span class="btn ghost" data-a="sound">소리: ${isMuted() ? '끔' : '켬'}</span><span class="btn ghost" data-a="credits">만든 재료</span></div>
    <div class="hint">${isTouch ? '영웅을 고르고 한 번 더 누르면 시작' : '영웅을 눌러 시작'} · ${isTouch ? '왼손으로 이동, 오른손 버튼으로 공격·기술' : '<b>WASD</b> 이동 · <b>마우스/J</b> 공격 · <b>Space</b> 구르기 · <b>Q E R</b> 기술 · <b>F</b> 궁극기'}</div></div></div>`, false);
  let f = 1;
  const els = [...scr.querySelectorAll('.hero')];
  const focus = i => { const nf = (i + 3) % 3, same = nf === f && els[f].classList.contains('focus'); f = nf; els.forEach((e, j) => e.classList.toggle('focus', j === f)); scr.querySelector('#blurb').textContent = KITS[ids[f]].blurb; if (!same) onFocus && onFocus(ids[f]); };
  els.forEach((el, i) => { el.onmouseenter = () => { if (!isTouch) focus(i); }; el.onclick = () => { if (isTouch && f !== i) { focus(i); sfx.ui(); return; } sfx.pick(); onPick(ids[i]); }; });
  focus(1);
  scr.querySelector('[data-a=help]').onclick = () => helpScreen(() => titleScreen(onPick, onFocus));
  scr.querySelector('[data-a=credits]').onclick = () => creditsScreen(() => titleScreen(onPick, onFocus));
  scr.querySelector('[data-a=sound]').onclick = e => { setMuted(!isMuted()); e.target.textContent = '소리: ' + (isMuted() ? '끔' : '켬'); sfx.ui(); };
  scr.querySelector('[data-a=auto]').onclick = e => { inp.auto = !inp.auto; localStorage.setItem('db.auto', inp.auto ? '1' : '0'); e.target.textContent = '자동 공격: ' + (inp.auto ? '켬' : '끔'); sfx.ui(); };
  keyNav = e => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { focus(f - 1); sfx.ui(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { focus(f + 1); sfx.ui(); }
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ') { e.preventDefault(); sfx.pick(); onPick(ids[f]); }
  };
  return { focus: d => { focus(f + d); sfx.ui(); }, pickFocused: () => { sfx.pick(); onPick(ids[f]); } };
}

export function helpScreen(back) {
  show(`<div class="panel" style="max-width:640px;text-align:left"><h2 class="bhs" style="text-align:center;font-size:40px">조작법</h2>
    <div class="credits" style="max-height:60vh">
    <h3>키보드 · 마우스</h3>WASD/방향키 이동 · 마우스 왼쪽(또는 J) 기본 공격 · Space/Shift/마우스 오른쪽 구르기(무적)<br>Q · E · R 기술 · F 궁극기(게이지가 차면) · T 자동 공격 켜고 끄기 · Esc 멈춤<br>마우스를 움직이면 커서 쪽으로, J로 치면 가까운 적을 자동으로 조준한다.
    <h3>게임패드</h3>왼쪽 스틱 이동 · 오른쪽 스틱 조준 · A/RT 공격 · B/LT 구르기 · X=Q · Y=E · RB=R · LB=궁극기 · Start 멈춤
    <h3>터치</h3>화면 왼쪽 아무 곳이나 눌러 끌면 이동 · 오른쪽 큰 ⚔ 공격(자동 공격이 켜져 있으면 적이 가까이 오면 알아서 친다) · 💨 구르기 · 기술 버튼은 가장 가까운 적을 향해 쓴다.
    <h3>요령</h3>빨간 표시는 곧 공격이 온다는 뜻. 구르는 동안엔 무적이다.<br>보석을 모아 레벨을 올리고 카드를 골라 기술을 키우자. 정예(붉게 빛나는 해골)는 보물 상자를 떨군다.<br>5웨이브마다 보스. 10웨이브의 리치를 쓰러뜨리면 승리!
    </div><div class="row"><span class="btn" data-a="back">돌아가기</span></div></div>`);
  scr.querySelector('[data-a=back]').onclick = () => { sfx.ui(); back(); };
  keyNav = e => { if (e.code === 'Escape' || e.code === 'Enter') back(); };
}
export function creditsScreen(back) {
  show(`<div class="panel" style="max-width:760px"><h2 class="bhs" style="font-size:40px">만든 재료</h2><div class="credits">${CREDITS_HTML}</div><div class="row"><span class="btn" data-a="back">돌아가기</span></div></div>`);
  scr.querySelector('[data-a=back]').onclick = () => { sfx.ui(); back(); };
  keyNav = e => { if (e.code === 'Escape' || e.code === 'Enter') back(); };
}

/* ---------- 레벨업 ---------- */
export function levelScreen(cards, onPick, title = 'LEVEL UP!', sub = '하나를 고르세요') {
  show(`<div class="lvl"><h2 class="bhs">${title}</h2><p>${sub}</p><div class="cards">${cards.map((c, i) => `
    <div class="card" data-i="${i}" style="--cc:${c.cc}">${c.isNew ? '<span class="new">NEW</span>' : ''}<div class="ic">${c.ic}</div><h3>${c.name}</h3><div class="tag">${c.tag}</div><p>${c.d}</p>
    <div class="pips">${'◆'.repeat(c.lv)}${'◇'.repeat(Math.max(0, (c.kind === 'pas' && PASSIVES[c.key].max ? PASSIVES[c.key].max : 5) - c.lv))}</div>
    ${isTouch ? '' : `<div style="position:absolute;left:10px;top:8px;font:900 11px system-ui;opacity:.6">${i + 1}</div>`}</div>`).join('')}</div></div>`);
  let f = 0, done = false; const els = [...scr.querySelectorAll('.card')];
  const choose = i => { if (done) return; done = true; sfx.pick(); onPick(cards[i]); };
  const focus = i => { f = (i + els.length) % els.length; els.forEach((e, j) => e.classList.toggle('focus', j === f)); };
  // 실수로 바로 눌리지 않게 잠깐 막는다
  const t0 = performance.now();
  els.forEach((el, i) => { el.onclick = () => { if (performance.now() - t0 > 350) choose(i); }; el.onmouseenter = () => focus(i); });
  keyNav = e => {
    if (performance.now() - t0 < 350) return;
    if (/^Digit[1-3]$/.test(e.code)) choose(+e.code.slice(5) - 1);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') focus(f - 1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') focus(f + 1);
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); choose(f); }
  };
  focus(0);
  return { choose, focus: d => focus(f + d), pickFocused: () => choose(f) };
}

/* ---------- 멈춤 · 결과 ---------- */
export function pauseScreen(p, onResume, onQuit) {
  const build = [...['Q', 'E', 'R', 'F'].map(k => `${p.kit.skills[k].ic} ${p.kit.skills[k].name} Lv.${p.skills[k].lv}`),
    ...Object.keys(p.pas).map(k => `${PASSIVES[k].ic} ${PASSIVES[k].name} Lv.${p.pas[k]}`), ...Object.keys(p.wpn).map(k => `${WEAPONS[k].ic} ${WEAPONS[k].name} Lv.${p.wpn[k]}`)];
  show(`<div class="panel"><h2 class="bhs">멈춤</h2><div class="hint" style="margin-top:6px">${build.join(' · ')}</div>
    <div class="row"><span class="btn" data-a="go">계속하기</span><span class="btn ghost" data-a="snd">소리: ${isMuted() ? '끔' : '켬'}</span><span class="btn ghost" data-a="auto">자동 공격: ${inp.auto ? '켬' : '끔'}</span><span class="btn ghost" data-a="quit">처음으로</span></div></div>`);
  scr.querySelector('[data-a=go]').onclick = onResume;
  scr.querySelector('[data-a=quit]').onclick = onQuit;
  scr.querySelector('[data-a=snd]').onclick = e => { setMuted(!isMuted()); e.target.textContent = '소리: ' + (isMuted() ? '끔' : '켬'); };
  scr.querySelector('[data-a=auto]').onclick = e => { inp.auto = !inp.auto; localStorage.setItem('db.auto', inp.auto ? '1' : '0'); e.target.textContent = '자동 공격: ' + (inp.auto ? '켬' : '끔'); };
  keyNav = e => { if (e.code === 'Enter') onResume(); };
}
export function resultScreen(win, s, onRetry, onTitle, onEndless) {
  const t = Math.floor(s.time), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
  show(`<div class="panel"><h2 class="bhs" style="${win ? 'background:linear-gradient(#fff,#ffd36b 50%,#ff7b3a);-webkit-background-clip:text;background-clip:text;color:transparent' : 'color:#ff6b8a'}">${win ? '승리!' : '쓰러졌다…'}</h2>
    <div class="hint" style="margin-top:4px">${win ? '리치 모르가스가 무너졌다. 지하 성채에 다시 빛이 든다.' : `${s.hero} · ${s.wave}웨이브에서`}${s.record ? ' · <b>최고 기록!</b>' : ''}</div>
    <div class="stats"><span>도달 웨이브</span><b>${s.wave}</b><span>처치</span><b>${s.kills}</b><span>최대 콤보</span><b>${s.combo}</b><span>레벨</span><b>${s.lvl}</b><span>준 피해</span><b>${fmt(s.dmg)}</b><span>시간</span><b>${mm}:${ss}</b></div>
    <div class="row">${win && onEndless ? '<span class="btn" data-a="end">무한 모드 계속</span>' : ''}<span class="btn ${win ? 'ghost' : ''}" data-a="retry">다시 하기</span><span class="btn ghost" data-a="title">영웅 고르기</span></div></div>`);
  scr.querySelector('[data-a=retry]').onclick = onRetry;
  scr.querySelector('[data-a=title]').onclick = onTitle;
  const e = scr.querySelector('[data-a=end]'); if (e) e.onclick = onEndless;
  keyNav = ev => { if (ev.code === 'Enter') (win && onEndless ? onEndless : onRetry)(); };
}

/* ---------- 배너 · 토스트 ---------- */
export function banner(big, small = '', cls = '') {
  const b = $('banner'); b.className = 'bhs ' + cls; b.querySelector('b').textContent = big; b.querySelector('small').textContent = small;
  void b.offsetWidth; b.classList.add('on');
}
export function toast(msg) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);background:#0b0618d0;border:1px solid #ffffff30;padding:8px 16px;border-radius:12px;font-weight:800;z-index:30;pointer-events:none;transition:opacity .4s';
  d.textContent = msg; document.body.appendChild(d); setTimeout(() => (d.style.opacity = 0), 1200); setTimeout(() => d.remove(), 1700);
}

/* ---------- HUD ---------- */
const H = {};
export function buildHud(p) {
  for (const id of ['hpb', 'hpl', 'hpt', 'xpb', 'lvl', 'wv', 'wsub', 'kc', 'combo', 'cb', 'bossbar', 'bname', 'bhp', 'skills', 'passives', 'pf']) H[id] = $(id);
  H.pf.firstChild.textContent = p.kit.icon; H.pf.style.borderColor = p.kit.color;
  const keys = { Q: 'Q', E: 'E', R: 'R', F: 'F' };
  H.skills.innerHTML = `<div class="sk" data-k="dash" style="width:46px;height:46px;font-size:20px">💨<div class="cd"></div><div class="t"></div><span class="k">Space</span></div>` +
    ['Q', 'E', 'R', 'F'].map(k => `<div class="sk ${k === 'F' ? 'ult' : ''}" data-k="${k}" style="border-color:${p.kit.skills[k].color}">${p.kit.skills[k].ic}<div class="cd"></div><div class="t"></div><span class="k">${keys[k]}</span><span class="lv"></span></div>`).join('');
  H.sk = {}; for (const el of H.skills.querySelectorAll('.sk')) H.sk[el.dataset.k] = { el, cd: el.querySelector('.cd'), t: el.querySelector('.t'), lv: el.querySelector('.lv'), last: -1 };
  H.lastPas = '';
}
export function flashSkill(k) { const s = H.sk && H.sk[k]; if (s) { s.el.classList.remove('flash'); void s.el.offsetWidth; s.el.classList.add('flash'); } }
let comboShown = 0;
export function updateHud(p) {
  if (!H.hpb) return;
  const hpk = Math.max(0, p.hp / p.st.maxHp);
  H.hpb.style.transform = `scaleX(${hpk})`; H.hpl.style.transform = `scaleX(${hpk})`; H.hpt.textContent = `${Math.ceil(Math.max(0, p.hp))} / ${Math.round(p.st.maxHp)}`;
  H.xpb.style.transform = `scaleX(${p.xp / p.next})`; H.lvl.textContent = p.lvl;
  H.kc.textContent = G.kills;
  // 콤보
  if (G.combo >= 5) { H.combo.classList.add('on'); if (G.combo !== comboShown) { H.cb.textContent = G.combo; H.combo.classList.remove('pop'); void H.combo.offsetWidth; H.combo.classList.add('pop'); comboShown = G.combo; } }
  else H.combo.classList.remove('on');
  // 보스
  if (G.boss && !G.boss.dead && G.boss.ready !== undefined) { H.bossbar.classList.add('on'); H.bname.textContent = G.boss.title + (G.boss.p2 ? ' · 분노' : ''); H.bhp.style.transform = `scaleX(${Math.max(0, G.boss.hp / G.boss.maxHp)})`; }
  else H.bossbar.classList.remove('on');
  // 기술
  for (const k of ['Q', 'E', 'R', 'F', 'dash']) {
    const s = H.sk[k]; let a = 0, txt = '';
    if (k === 'dash') { a = p.dashN > 0 ? 0 : 1 - p.dashT / p.st.dashCd; txt = p.st.dashMax > 1 ? String(p.dashN) : ''; }
    else if (k === 'F') { a = 1 - p.ult / 100; txt = p.ult >= 100 ? '' : Math.floor(p.ult) + '%'; s.el.classList.toggle('ready', p.ult >= 100); s.lv.textContent = 'Lv' + p.skills[k].lv; }
    else { const sk = p.skills[k]; a = sk.cd > 0 ? sk.cd / sk.max : 0; txt = sk.cd > 0 ? Math.ceil(sk.cd) : ''; s.lv.textContent = 'Lv' + sk.lv; }
    const key = Math.round(a * 60) + txt;
    if (key !== s.last) { s.last = key; s.cd.style.setProperty('--a', a * 360 + 'deg'); s.t.textContent = txt; const tb = touchBtns[k === 'dash' ? 'dash' : k]; if (tb) { tb.querySelector('.cd').style.setProperty('--a', a * 360 + 'deg'); tb.querySelector('.t').textContent = txt; tb.style.boxShadow = k === 'F' && p.ult >= 100 ? '0 0 26px #ffcf6a' : ''; } }
  }
  // 능력 아이콘
  const ps = JSON.stringify([p.pas, p.wpn]);
  if (ps !== H.lastPas) { H.lastPas = ps; H.passives.innerHTML = [...Object.keys(p.wpn).map(k => `<div title="${WEAPONS[k].name}">${WEAPONS[k].ic}<b>${p.wpn[k]}</b></div>`), ...Object.keys(p.pas).map(k => `<div title="${PASSIVES[k].name}">${PASSIVES[k].ic}<b>${p.pas[k]}</b></div>`)].join(''); }
}
export function setWave(n, sub) { if (H.wv) { H.wv.textContent = `WAVE ${n}`; H.wsub.textContent = sub; } }
export function showHud(on) { $('hud').classList.toggle('on', !!on); }
