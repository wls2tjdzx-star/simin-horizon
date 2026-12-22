// 월하검 — 성장: 혼(魂) · 검 · 부적 · 수련, 저장, 산신각(상점) 화면
import { screen, hideScreen, esc, hud, Q } from './core.js';
import { sfx } from './audio.js';
import { input } from './input.js';

export const SWORDS = {
  wolha: { name: '월하검', mark: '月', desc: '균형 잡힌 기본 검.', price: 0, dmg: 1, spd: 1, size: 1, kb: 1, sp: 1, tint: 0xbfe4ff },
  cheong: { name: '청룡도', mark: '龍', desc: '크고 무겁다. 피해 ×1.45 · 넉백 큼 · 휘두르기 느림.', price: 140, dmg: 1.45, spd: 0.8, size: 1.25, kb: 1.6, sp: 1, tint: 0x7cffc8 },
  yeon: { name: '연화검', mark: '蓮', desc: '빠르고 가볍다. 피해 ×0.8 · 속도 ×1.35 · 기력 ×1.5.', price: 160, dmg: 0.8, spd: 1.35, size: 0.95, kb: 0.8, sp: 1.5, tint: 0xffa8d8 },
};
export const TALS = {
  heup: { name: '흡혼부', mark: '吸', desc: '벨 때마다 체력 1 회복.', price: 90 },
  noe: { name: '뇌격부', mark: '雷', desc: '3연격 마지막 타·내려찍기에 벼락이 떨어진다.', price: 150 },
  ho: { name: '호령부', mark: '狐', desc: '질풍 자리에 여우불이 남아 적을 태운다.', price: 110 },
  cheol: { name: '철갑부', mark: '鐵', desc: '받는 피해 25% 감소.', price: 120 },
  wol: { name: '월광부', mark: '光', desc: '월광참 기력 50 → 35.', price: 120 },
};
export const UPS = {
  hp: { name: '단전 수련', mark: '心', desc: '최대 체력 +20', price: [60, 110, 170] },
  blade: { name: '검 연마', mark: '刃', desc: '모든 베기 피해 +12%', price: [80, 130, 200] },
  triple: { name: '삼월참', mark: '參', desc: '월광참이 세 갈래로 나간다', price: [180] },
  air: { name: '비연', mark: '燕', desc: '공중 질풍 +1회', price: [100] },
};
const KEY = 'wolhageom.v1';
const fresh = () => ({ soul: 0, swords: ['wolha'], tals: [], up: { hp: 0, blade: 0, triple: 0, air: 0 }, eq: { sword: 'wolha', tal: [] }, cleared: 0, opened: [], stage: 0 });
export let SAVE = fresh();
export function loadSave() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.eq) SAVE = Object.assign(fresh(), d, { up: Object.assign(fresh().up, d.up) }); } catch (e) { /* 저장소 없음: 새로 시작 */ }
  if (Q.has('soul')) SAVE.soul = +Q.get('soul') || 0;
  return SAVE;
}
export function hasSave() { return SAVE.soul > 0 || SAVE.swords.length > 1 || SAVE.tals.length > 0 || Object.values(SAVE.up).some(v => v > 0); }
export function resetSave() { SAVE = fresh(); writeSave(); }
export function writeSave() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { /* 저장 불가 환경 */ } }
export function addSoul(n) { SAVE.soul += n; hud.soul(SAVE.soul, n > 0); }
export function grant(kind, id) { // 보물상자 보상
  if (kind === 'sword' && !SAVE.swords.includes(id)) SAVE.swords.push(id);
  if (kind === 'tal' && !SAVE.tals.includes(id)) { SAVE.tals.push(id); if (SAVE.eq.tal.length < 2) SAVE.eq.tal.push(id); }
  writeSave();
}
export function stats() {
  const s = SAVE, sw = SWORDS[s.eq.sword] || SWORDS.wolha, has = id => s.eq.tal.includes(id);
  return {
    maxHp: 100 + 20 * s.up.hp, dmg: sw.dmg * (1 + 0.12 * s.up.blade), spd: sw.spd, size: sw.size, kb: sw.kb, spGain: sw.sp, tint: sw.tint,
    skillCost: has('wol') ? 35 : 50, triple: s.up.triple > 0, airDash: 1 + s.up.air,
    heal: has('heup'), thunder: has('noe'), foxTrail: has('ho'), armor: has('cheol') ? 0.75 : 1,
  };
}

/* ---------------- 산신각 화면 ---------------- */
let tab = 'up';
export function openShrine(onClose) {
  const cards = () => {
    if (tab === 'up') return Object.entries(UPS).map(([id, u]) => {
      const lv = SAVE.up[id], max = u.price.length, p = u.price[lv];
      return { id, mark: u.mark, name: u.name + (max > 1 ? ` ${'●'.repeat(lv)}${'○'.repeat(max - lv)}` : ''), desc: u.desc, btn: lv >= max ? '다 익힘' : `혼 ${p}`, off: lv >= max || SAVE.soul < p, act: () => { SAVE.soul -= p; SAVE.up[id]++; return `${u.name} 익힘` } };
    });
    if (tab === 'sw') return Object.entries(SWORDS).map(([id, w]) => {
      const own = SAVE.swords.includes(id), on = SAVE.eq.sword === id;
      return { id, mark: w.mark, name: w.name, desc: w.desc, sel: on, btn: on ? '쥐고 있음' : own ? '쥐기' : `혼 ${w.price}`, off: on || (!own && SAVE.soul < w.price),
        act: () => { if (!own) { SAVE.soul -= w.price; SAVE.swords.push(id); } SAVE.eq.sword = id; return `${w.name}을 쥐었다`; } };
    });
    return Object.entries(TALS).map(([id, t]) => {
      const own = SAVE.tals.includes(id), on = SAVE.eq.tal.includes(id);
      return { id, mark: t.mark, name: t.name, desc: t.desc, sel: on, btn: on ? '떼기' : own ? '붙이기' : `혼 ${t.price}`, off: !own && SAVE.soul < t.price,
        act: () => {
          if (!own) { SAVE.soul -= t.price; SAVE.tals.push(id); }
          if (on) { SAVE.eq.tal = SAVE.eq.tal.filter(x => x !== id); return `${t.name}을 뗐다`; }
          if (SAVE.eq.tal.length >= 2) SAVE.eq.tal.shift();
          SAVE.eq.tal.push(id); return `${t.name}을 붙였다`;
        } };
    });
  };
  let sel = 0, msg = '기도를 올리자 체력과 기력이 가득 찼다.';
  const draw = () => {
    const cs = cards();
    const s = screen(`<div class="shop">
      <div class="shead"><b>산신각</b><span class="soulbig"><i></i>${SAVE.soul}</span></div>
      <div class="tabs">${[['up', '수련 修鍊'], ['sw', '검 劍'], ['tal', `부적 符 <small>${SAVE.eq.tal.length}/2</small>`]].map(([k, n]) => `<div class="tab${tab === k ? ' on' : ''}" data-tab="${k}">${n}</div>`).join('')}</div>
      <div class="cards">${cs.map((c, i) => `<div class="card${c.sel ? ' eq' : ''}" data-i="${i}"><span class="mk">${esc(c.mark)}</span><div><b>${esc(c.name)}</b><p>${esc(c.desc)}</p></div><span class="buy${c.off ? ' off' : ''}">${esc(c.btn)}</span></div>`).join('')}</div>
      <div class="sfoot"><span class="msg">${esc(msg)}</span><div class="btn sm" id="shx">길 떠나기</div></div></div>`, 'shopbg');
    const els = [...s.querySelectorAll('.tab'), ...s.querySelectorAll('.card'), s.querySelector('#shx')];
    sel = Math.min(sel, els.length - 1); els.forEach((e, i) => e.classList.toggle('focus', i === sel));
    s.querySelectorAll('.tab').forEach(e => e.onclick = () => { tab = e.dataset.tab; sel = 0; sfx.ui(); draw(); });
    s.querySelectorAll('.card').forEach(e => e.onclick = () => { const c = cs[+e.dataset.i]; if (c.off) { sfx.warn(); return; } msg = c.act(); writeSave(); hud.soul(SAVE.soul); sfx.buy(); draw(); });
    s.querySelector('#shx').onclick = close;
    input.onAny = a => {
      const n = els.length, nt = 3;
      if (a === 'left') sel = (sel - 1 + n) % n; else if (a === 'right') sel = (sel + 1) % n;
      else if (a === 'down') sel = sel < nt ? nt : Math.min(n - 1, sel + 2); else if (a === 'up') sel = sel < nt + 2 ? (sel >= nt ? 0 : sel) : sel - 2;
      else if (a === 'attack' || a === 'jump') { els[sel].click(); return; } else if (a === 'pause' || a === 'dash') { close(); return; } else return;
      sfx.ui(); els.forEach((e, i) => e.classList.toggle('focus', i === sel));
    };
  };
  const close = () => { input.onAny = null; hideScreen(); sfx.ui(); writeSave(); onClose && onClose(); };
  draw();
}
