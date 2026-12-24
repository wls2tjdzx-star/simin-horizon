// 기연: 싸우다 얻는 부적. 세 장 가운데 하나를 고르고, 고른 것이 그 판의 싸움법이 된다. 새 판이면 비운다.
// 연타 등급과 간발의 회피도 여기서 셈한다.

/** 이름: [한자, 이름, 격(0 흔함, 1 귀함, 2 전설), 겹치는 수, 설명(겹)] */
export const CHARMS = {
  thunder: ['雷', '연환뢰', 0, 3, (n) => `${10 - n * 2}번 맞힐 때마다 벼락이 떨어진다`],
  blade: ['劍', '비검술', 0, 3, (n) => `검기를 세 번 쓸 때마다 나는 칼 ${n + 1}자루가 적을 쫓는다`],
  burst: ['爆', '폭살', 0, 3, (n) => `쓰러진 적이 터져 둘레를 친다${n > 1 ? `. 위력 ${n}배` : ''}`],
  drain: ['吸', '흡성대법', 0, 3, (n) => `크게 맞힐 때마다 체력 +${n}`],
  crit: ['穴', '급소 찌르기', 0, 3, (n) => `급소를 칠 확률 +${n * 12}%`],
  ward: ['甲', '금종조', 0, 3, (n) => `받는 피해 -${n * 12}%`],
  swift: ['疾', '쾌검', 0, 3, (n) => `휘두르는 빠르기 +${n * 14}%`],
  breath: ['氣', '운기조식', 0, 3, (n) => `맞힐 때마다 내공 +${n * 2}`],
  keen: ['悟', '깨달음', 0, 3, (n) => `무공이 ${n * 22}% 빨리 돌아온다`],
  light: ['風', '답설무흔', 0, 3, (n) => `경공이 ${n * 35}% 빨리 찬다`],
  stout: ['體', '강골', 0, 3, (n) => `체력 +${n * 30}`],
  gold: ['財', '재물운', 0, 3, (n) => `버는 냥 +${n * 40}%`],
  ice: ['氷', '빙백신장', 1, 3, (n) => `맞은 적이 ${n * 15}% 확률로 얼어 느려진다`],
  shade: ['影', '잔영', 1, 3, (n) => `간발로 피하면 그림자가 남아 ${n * 2 + 1}번 벤다`],
  recoil: ['反', '반탄강기', 1, 3, (n) => `받아치면 둘레가 터진다${n > 1 ? `. 위력 ${n}배` : ''}`],
  trail: ['炎', '불꽃 걸음', 1, 3, (n) => `경공으로 지나간 자리의 적을 태운다${n > 1 ? `. 위력 ${n}배` : ''}`],
  quake: ['重', '천근추', 1, 3, (n) => `높이 뛰었다 내려서면 땅이 터진다${n > 1 ? `. 위력 ${n}배` : ''}`],
  rage: ['逆', '역린', 1, 3, (n) => `체력이 셋에 하나만 남으면 공격 +${n * 40}%`],
  chain: ['連', '연환', 1, 3, (n) => `연타가 ${(n * 0.8).toFixed(1)}초 더 이어지고, 맞아도 절반이 남는다`],
  phoenix: ['生', '불사조', 2, 1, () => '쓰러지면 한 번 되살아나며 둘레를 불태운다'],
  guard: ['衛', '만검호위', 2, 1, () => '칼 여섯 자루가 몸을 돌며 가까운 적을 저절로 벤다'],
  god: ['神', '뇌신강림', 2, 1, () => '벼락이 옆의 적 셋에게 옮겨 붙는다. 5번 맞힐 때마다 친다'],
};
export const GRADES = [[0, '', 0, ''], [10, '몸풀기', 5, '#ffe8b0'], [25, '고수', 12, '#ffd886'], [50, '절정', 22, '#ff9a4a'], [100, '화경', 35, '#ff5a3a'], [200, '천마', 50, '#ff3a6a']];
const CLASS = ['흔한 부적', '귀한 부적', '전설의 부적'];

/** W: { hero, fx, sound, v, foes(r), blow(b, dmg, o), bolt(p), later(t, f), changed(), revive() } */
export function createFate(W, root) {
  const have = {}, n = (k) => have[k] ?? 0; let owed = 0, hits = 0, cuts = 0, deal = [], done = null, orbit = 0, edge = 0, tease = -9, clock = 0, lit = false, rose = false, grade = 0, top = 0;
  const bolt = (b, power) => { const p = b.aim(W.v()); W.bolt(p); W.blow(b, power, { color: '#bfe4ff', n: 12, poise: 2 }); };
  const storm = () => { const L = W.foes(34); if (!L.length) return; const b = L[Math.floor(Math.random() * Math.min(4, L.length))]; bolt(b, 55 + 25 * n('thunder')); if (n('god')) L.filter((q) => q !== b).slice(0, 3).forEach((q, i) => W.later(0.08 + i * 0.07, () => q.alive && bolt(q, 60))); };
  const blast = (p, r, dmg, color, but = null) => { W.fx.flair.ring(p, r, color, 0.4); W.fx.flair.nova(p, r * 0.4, color, 0.45); W.fx.sparks(p, 18, color, 12); for (const b of W.foes(40)) if (b !== but && b.aim(W.v()).distanceTo(p) < r + (b.mob ? 1 : 6)) W.blow(b, dmg, { color, n: 8, poise: 2 }); };
  const dart = (from, k, color, dmg) => { const L = W.foes(34); if (!L.length) return; for (let i = 0; i < k; i++) { const b = L[i % L.length]; W.later(i * 0.07, () => { if (!b.alive) return; const to = b.aim(W.v()); W.fx.shoot('arc', from, to, 60, (p) => { if (b.alive) W.blow(b, dmg, { color, n: 6, at: p }); }, (i % 2 ? 1 : -1) * (0.5 + i * 0.3), null, color); }); } };
  const pool = () => Object.keys(CHARMS).filter((k) => n(k) < CHARMS[k][3]);
  const draw = () => { const L = pool(), out = []; while (out.length < 3 && L.length) { const r = Math.random(), want = r < 0.1 ? 2 : r < 0.42 ? 1 : 0, S = L.filter((k) => CHARMS[k][2] === want), from = S.length ? S : L, k = from[Math.floor(Math.random() * from.length)]; out.push(k); L.splice(L.indexOf(k), 1); } return out; };
  const show = () => {
    root.querySelector('#charms').replaceChildren(...deal.map((k, i) => { const [sign, name, rare, max, line] = CHARMS[k], b = document.createElement('button'), el = (t, c, x) => { const e = document.createElement(t); e.className = c; e.textContent = x; b.append(e); return e; }; b.className = `charm r${rare}`; b.style.setProperty('--i', i); el('i', 'rank', CLASS[rare]); el('b', 'sign', sign); el('strong', '', name); el('span', '', line(n(k) + 1)); el('em', '', max < 2 ? '하나뿐' : n(k) ? `${n(k)}겹에서 ${n(k) + 1}겹으로` : '새 부적'); el('kbd', '', String(i + 1)); b.addEventListener('click', () => F.take(i)); return b; }));
    root.querySelector('#fateLeft').textContent = owed > 1 ? `고를 것이 ${owed}번 남았습니다` : '';
  };
  const F = {
    have, n, get owed() { return owed; }, get on() { return Boolean(done); }, get deal() { return deal; }, get top() { return top; },
    reset() { for (const k in have) delete have[k]; owed = hits = cuts = edge = grade = top = 0; done = null; W.changed(); },
    owe(k = 1) { if (pool().length) owed += k; },
    /** 부적 셋을 펼친다. 다 고르면 f를 부른다. */
    open(f) { deal = draw(); if (!deal.length) { owed = 0; f(); return false; } done = f; lit = false; show(); return true; },
    take(i) { const k = deal[i]; if (!done || !k) return; have[k] = n(k) + 1; owed = Math.max(0, owed - 1); W.changed(); W.sound.play('win'); if (owed && pool().length) { deal = draw(); show(); return; } const f = done; done = null; owed = 0; f(k); },
    list: () => Object.entries(have).map(([k, c]) => `${CHARMS[k][1]}${CHARMS[k][3] > 1 ? ` ${c}겹` : ''}`).join(', '),
    // ---- 힘 ----
    get crit() { return 0.12 * n('crit'); }, get ward() { return 1 - 0.12 * n('ward'); }, get hp() { return 30 * n('stout'); }, get purse() { return 1 + 0.4 * n('gold'); }, get quick() { return 1 + 0.14 * n('swift'); }, get keen() { return 1 + 0.22 * n('keen'); }, get light() { return 1 + 0.35 * n('light'); }, get linger() { return 2.8 + 0.8 * n('chain'); },
    might: (hurt) => (1 + GRADES[grade][2] / 100) * (n('rage') && hurt < 0.34 ? 1 + 0.4 * n('rage') : 1),
    // ---- 연타 등급 ----
    get grade() { return grade; },
    count(c) { top = Math.max(top, c); let g = 0; while (g + 1 < GRADES.length && c >= GRADES[g + 1][0]) g++; const up = g > grade; grade = g; return up ? GRADES[g] : null; },
    /** 맞으면 남는 연타. */
    drop: (c) => (n('chain') ? Math.floor(c / 2) : 0),
    // ---- 때맞춰 벌어지는 일 ----
    /** 간발의 회피. 막 때맞춘 것이면 참. 2초 안의 다음 큰 한 방이 세진다. */
    dodge(p) { if (clock - tease < 2.2) return false; tease = clock; edge = clock + 2; if (n('shade')) for (let i = 0; i < n('shade') * 2 + 1; i++) W.later(0.12 + i * 0.13, () => { W.sound.play('slash'); dart(p, 1, '#a07aff', 42); }); return true; },
    /** 되치기 힘을 꺼내 쓴다. */
    spend() { if (clock > edge) return 1; edge = 0; return 2.5; }, get ready() { return clock <= edge; },
    parry(p) { if (n('recoil')) blast(p, 9, 90 * n('recoil'), '#ffe2a0'); },
    hit(b, dmg) { if (dmg < 5) return; hits++; const every = n('god') ? 5 : n('thunder') ? 10 - n('thunder') * 2 : 0; if (every && hits % every === 0) W.later(0.05, storm); if (dmg >= 12 && n('drain')) W.heal(n('drain')); if (n('breath')) W.breathe(n('breath') * 2); if (n('ice') && Math.random() < 0.15 * n('ice')) { b.cold = Math.max(b.cold ?? 0, 2.4); W.fx.sparks(b.aim(W.v()), 8, '#bff0ff', 6); } },
    slash() { cuts++; if (n('blade') && cuts % 3 === 0) dart(W.hero.chest, n('blade') + 1, '#8fe8ff', 20); },
    slain(p, b) { if (n('burst')) W.later(0.12, () => { W.sound.play('boom', p); blast(p, 6.5, 60 * n('burst'), '#ff9a4a', b); }); },
    dash() { if (!n('trail')) return; const H = W.hero, done_ = new Set(); for (let i = 0; i < 6; i++) W.later(i * 0.05, () => { const p = W.v().copy(H.chest); W.flame(p); for (const b of W.foes(20)) if (!done_.has(b) && b.aim(W.v()).distanceTo(p) < (b.mob ? 3.6 : 8)) { done_.add(b); W.blow(b, 45 * n('trail'), { color: '#ff7a2a', n: 10 }); } }); },
    land(fall) { if (n('quake') && fall < -9) { const p = W.v().copy(W.hero.pos); p.y += 0.4; W.sound.play('slam', p); W.fx.flair.crack(p.x, p.z, 5, '#ffb45a', 2); blast(p, 8, 55 * n('quake'), '#ffb45a'); } },
    /** 쓰러질 때: 불사조가 있으면 되살린다. */
    saved() { if (!n('phoenix')) return false; delete have.phoenix; rose = true; return true; }, get rose() { const r = rose; rose = false; return r; }, flare(p) { blast(p, 14, 260, '#ff7a2a'); },
    update(dt, t, live) { clock += dt; if (!n('guard') || !live) return; orbit -= dt; const H = W.hero; for (let i = 0; i < 6; i++) if (Math.random() < dt * 26) { const a = t * 2.6 + i * 1.047, p = W.v().set(H.pos.x + Math.cos(a) * 2, H.pos.y + 1.2 + Math.sin(t * 2 + i) * 0.2, H.pos.z + Math.sin(a) * 2); W.fx.emit(p, W.v().set(0, 0, 0), { life: 0.3, size: 0.42, color: '#bfe8ff' }); } if (orbit <= 0 && W.foes(12).length) { orbit = 0.75; dart(H.chest, 2, '#dff4ff', 26); } },
  };
  addEventListener('keydown', (e) => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (done && i >= 0 && !e.repeat) { e.preventDefault(); F.take(i); } });
  return F;
}
