// 성장: 싸워서 냥과 경험을 모으고, 옷과 무기를 사서 벼린다. 다음 판에도 이어진다.
import { ITEMS, SLOTS, START, itemOf } from './wardrobe.js';

export const TOP = 30, PLUS = 10, STATS = [['atk', '공격', '%'], ['def', '막기', '%'], ['hp', '체력', ''], ['qi', '내공', ''], ['spd', '빠르기', '%']];
const whole = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a);
export function createGrowth(store) {
  const raw = store.get('growth', null) ?? {}, S = { gold: whole(raw.gold, 0, 1e7), xp: whole(raw.xp, 0, 1e6), lv: whole(raw.lv, 1, TOP), own: new Set(Object.entries(START).map(([s, i]) => `${s}.${i}`)), on: { ...START }, plus: {} };
  // (담긴 것이 어긋나 있으면 아는 것만 받는다)
  for (const q of ITEMS) { const k = `${q.slot}.${q.id}`; if (Array.isArray(raw.own) && raw.own.includes(k)) S.own.add(k); const n = whole(raw.plus?.[k], 0, PLUS); if (n) S.plus[k] = n; } for (const [s] of SLOTS) if (S.own.has(`${s}.${raw.on?.[s]}`)) S.on[s] = raw.on[s];
  const key = (q) => `${q.slot}.${q.id}`, save = () => store.set('growth', { gold: S.gold, xp: S.xp, lv: S.lv, own: [...S.own], on: S.on, plus: S.plus });
  const G = {
    S, save, key, need: (lv = S.lv) => 60 + lv * 45, plus: (q) => S.plus[key(q)] ?? 0, has: (q) => S.own.has(key(q)), worn: (q) => S.on[q.slot] === q.id,
    /** 벼린 만큼 더한 힘. 무기는 한 번에 공격 3%, 나머지는 체력 4와 막기 0.6%. */
    power(q, n = G.plus(q)) { const o = { atk: 0, def: 0, hp: 0, qi: 0, spd: 0, ...q.stats }; if (q.slot === 'blade') o.atk += n * 3; else { o.hp += n * 4; o.def += n * 0.6; } return o; },
    /** 차림 전체의 힘. w를 주면 그 차림으로 셈한다. */
    total(w = S.on) { const o = { atk: (S.lv - 1) * 2, def: 0, hp: (S.lv - 1) * 4, qi: (S.lv - 1) * 2, spd: 0 }; for (const [s] of SLOTS) { const p = G.power(itemOf(s, w[s])); for (const k in o) o[k] += p[k]; } o.def = Math.min(60, o.def); return o; },
    /** 얻는다. 오른 레벨의 수를 돌려준다. */
    earn(gold, xp) { S.gold += gold; let up = 0; if (S.lv < TOP) { S.xp += xp; while (S.lv < TOP && S.xp >= G.need()) { S.xp -= G.need(); S.lv++; up++; } if (S.lv >= TOP) S.xp = 0; } return up; },
    price: (q, off = 1) => Math.ceil(q.price * off), forgePrice: (q, off = 1) => Math.ceil((40 + q.price * 0.14) * (G.plus(q) + 1) * off),
    buy(q, off) { const c = G.price(q, off); if (G.has(q) || S.lv < q.lv || S.gold < c) return false; S.gold -= c; S.own.add(key(q)); save(); return true; },
    wear(q) { if (!G.has(q)) return false; S.on[q.slot] = q.id; save(); return true; },
    forge(q, off) { const c = G.forgePrice(q, off); if (!G.has(q) || G.plus(q) >= PLUS || S.gold < c) return false; S.gold -= c; S.plus[key(q)] = G.plus(q) + 1; save(); return true; },
  };
  return G;
}
