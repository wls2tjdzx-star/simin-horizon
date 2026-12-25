// 난입: 같은 페이지를 연 사람들과 서로의 모습, 서로에게 입힌 피해, 보스의 움직임을 나눈다. 사람끼리는 모두 적이다.
// 저마다 제 화면에서 판을 돌리고, 가장 먼저 들어온 사람의 보스를 나머지가 따라 한다. 맞았는지는 각자 제 화면에서 가린다.
import { clamp } from './util.js';

export const CREW = 4, num = (v, a = -999, b = 999) => (Number.isFinite(v) ? clamp(v, a, b) : 0), word = (v) => (typeof v === 'string' && /^[a-z0-9]{1,24}$/i.test(v) ? v : '');
const RATE = 1 / 15, STALE = 6000, r2 = (v) => Math.round(v * 100) / 100;

/** 남이 보낸 것은 믿지 않는다: 쓸 것만 골라 틀에 맞춘다. */
function read(j) {
  if (!j || typeof j !== 'object') return null; const p = Array.isArray(j.p) ? j.p : [], c = Array.isArray(j.c) ? j.c : [], B = Array.isArray(j.b) ? j.b.slice(0, 2) : [], d = Array.isArray(j.d) ? j.d : [], u = Array.isArray(j.u) ? j.u.slice(0, CREW) : [], o = Array.isArray(j.o) ? j.o : [];
  return { on: j.on === 1, t0: num(j.t0, 0, 1e15), land: word(j.l), key: word(j.k), level: word(j.lv), x: num(p[0]), y: num(p[1]), z: num(p[2]), vx: num(p[3], -60, 60), vy: num(p[4], -60, 60), vz: num(p[5], -60, 60), yaw: num(p[6], -10, 10), flags: num(p[7], 0, 1023) | 0, arm: word(j.w) || 'sword', wear: word(j.v), hp: num(j.hp, 0, 100), cuts: num(c[0], 0, 1e9), cut: num(c[1], 0, 2) | 0, poses: num(c[2], 0, 1e9), pose: word(c[3]), given: [0, 1].map((i) => [num(d[i * 2], 0, 1e7), num(d[i * 2 + 1], 0, 1e7)]),
    /* 사람마다 입힌 피해의 합, 쓰러진 횟수와 쓰러뜨린 이 */ dealt: u.filter(Array.isArray).map((q) => [word(q[0]), num(q[1], 0, 1e7)]).filter((q) => q[0]), falls: num(o[0], 0, 1e6) | 0, by: word(o[1]),
    bosses: B.map((b) => b && typeof b === 'object' ? { n: num(b.n, 0, 1e9), s: word(b.s), m: word(b.m), sd: num(b.sd, 0, 1e9) | 0, x: num(b.x), y: num(b.y), z: num(b.z), w: num(b.w, -1e4, 1e4), ph: b.ph === 3 ? 3 : b.ph === 2 ? 2 : 1, hp: num(b.hp, 0, 1e6), po: num(b.po, 0, 100), tg: word(b.tg), e: num(b.e, 0, 1e6) } : null) };
}

export function createNet(changed) {
  let room = null, wait = 0, beat = 0, dead = false; const seen = new WeakMap();
  const parse = (p) => { if (!seen.has(p.presence)) seen.set(p.presence, read(p.presence.j)); return seen.get(p.presence); };
  const net = {
    party: false, get ready() { return Boolean(room) && !dead; }, get online() { return net.ready && room.connected(); },
    /** 내 자리의 이름표. 모두의 화면에서 같다. */
    get me() { return net.ready ? room.peers().find((p) => p.sameTab)?.peer ?? '' : ''; },
    /** 지금 싸우고 있는 다른 사람들. */
    others() { if (!net.ready) return []; const out = [], now = Date.now(); for (const p of room.peers()) { if (p.sameTab || p.kind !== 'viewer') continue; const s = parse(p); if (s?.on && word(p.peer) && now - p.updatedAt < STALE) out.push({ id: p.peer, s, at: p.updatedAt }); } return out; },
    get here() { return net.ready ? room.peers().filter((p) => p.kind === 'viewer').length : 0; },
    /** 내 모습을 알린다. 1초에 열다섯 번까지. */
    tell(dt, make, now = false) { wait -= dt; if (!net.ready || !(net.party || now) || (wait > 0 && !now)) return; wait = RATE; const j = make(); j.i = beat = (beat + 1) % 1e6; room.presence({ j }).catch(() => {}); },
  };
  (async () => { try { room = (await window.claude?.use?.('room')) ?? null; } catch { room = null; } if (!room) { changed(); return; } const lost = () => { dead = true; net.party = false; changed(); }; room.onPeers(() => changed(), lost); room.onConnection(() => changed(), lost); changed(); })();
  return net;
}
export const pack3 = (h, flags) => [h.pos.x, h.pos.y, h.pos.z, h.vel.x, h.vel.y, h.vel.z, h.yaw].map(r2).concat(flags);
