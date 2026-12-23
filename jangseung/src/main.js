// 심인 호라이즌 외전 〈돌장승〉: 판을 열고, 이기고 지는 일을 맡는다.
import * as THREE from '../vendor/three.module.min.js';
import { ARENA, CROSS, POND, waterAt, clamp, lerp, damp, wrap, smooth, rnd, groundAt } from './util.js';
import { createWorld } from './world.js';
import { createHero, HERO } from './hero.js';
import { createBoss } from './boss.js';
import { createYeo } from './yeo.js';
import { createImugi } from './imugi.js';
import { createBeast } from './beast.js';
import { createNet, pack3, CREW } from './net.js';
import { ARTS, createArts } from './arts.js';
import { LANDS, ORDER, PASS } from './lands.js';
import { deepSpot } from './wilds.js';
import { createPost } from './post.js';
import { createFx } from './fx.js';
import { createRuins } from './ruins.js';
import { ARMS, armOf } from './arms.js';
import { createArsenal } from './arsenal.js';
import { createFolk } from './folk.js';
import { ULTS, createUltimates } from './ultimate.js';
import { createSound } from './sound.js';
import { createInput } from './input.js';

const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search);
// power 맞는 아픔, pace 보스의 빠르기, might 내 힘, luck 쓰러져도 다시 일어서는 횟수
const LEVELS = { easy: { name: '유람', power: 0.3, pace: 0.72, might: 1.7, luck: 2 }, normal: { name: '강호', power: 0.6, pace: 0.86, might: 1.35, luck: 1 }, hard: { name: '고수', power: 1, pace: 1, might: 1.05, luck: 0 } };
const DYES = [{ name: '쪽빛', cloth: '#8fb4d4', trim: '#23466b' }, { name: '치자', cloth: '#efcf86', trim: '#8a5a22' }, { name: '연지', cloth: '#e6a0a4', trim: '#7d2c3c' }];
const STORY = { cheon: '무너진 산문 너머, 천 년을 잠들었던 천하대장군이 눈을 떴다. 검 한 자루로 다시 재워야 한다.', yeo: '짝이 쓰러진 것을 안 지하여장군이 땅속에서 깨어났다. 발밑이 꺼지고 뿌리가 솟는다. 땅을 믿지 마라.', yong: '두 장승이 누르고 있던 것이 풀려났다. 깊은 못에서 이무기가 용이 되려 한다. 물속까지 쫓아가라.', bul: '밥풀로 빚은 작은 짐승이 온 나라의 쇠를 다 먹었다. 이제 산만 해진 불가사리가 네 검을 노린다.', gu: '달이 지지 않는 고개에 꼬리 아홉 달린 여우가 산다. 눈보라로 흩어지면, 등 뒤를 조심하라.' };
const SKILL = ['palm', 'bolt', 'array'];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(`jangseung.${k}`)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`jangseung.${k}`, JSON.stringify(v)); } catch { /* 저장할 수 없는 곳 */ } } };

function boot() {
  const canvas = $('#field'), input = createInput(canvas, (a, x) => act(a, x)), phone = input.touch || q.get('q') === 'phone', low = q.get('q') === 'low';
  const Q = low ? { grass: 900, field: 44, shadow: 0, trees: 10, mist: 2, dpr: 0.5, parts: 260, leaves: 16 } : phone ? { grass: 5200, field: 60, shadow: 1024, trees: 28, mist: 5, dpr: 1.6, parts: 420, leaves: 36 } : { grass: 17000, field: 100, shadow: 2048, trees: 56, mist: 12, dpr: 2, parts: 900, leaves: 80, rich: true };
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); gl.shadowMap.enabled = Boolean(Q.shadow); gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.18, 1900), v = () => new THREE.Vector3(), tmp = v(), tmp2 = v(), aim = v();
  const sound = createSound(), world = createWorld(scene, Q), post = createPost(gl, Q), fx = createFx(scene, world, Q);
  post.on = !low; gl.info.autoReset = true; const root = document.documentElement; let mode = 'title', level = store.get('level', 'normal'), clock = 0, elapsed = 0, slow = 1, slowT = 0, stop = 0, shakeA = 0, rule = LEVELS.normal, luck = 0, down = 0, lock = true, parries = 0, taken = 0, combo = 0, comboT = 0, wrecked = 0, note = 0, after = 0, ratio = Math.min(devicePixelRatio || 1, Q.dpr), intro = 0;
  if (!LEVELS[level]) level = 'normal';
  const view = { yaw: 0, pitch: 0.1, pos: v(), look: v(), dist: 6.4 };

  // ---- 화면의 글자 ----
  const numbers = Array.from({ length: 18 }, () => { const e = document.createElement('b'); $('#numbers').append(e); return e; }); let ni = 0;
  const number = (p, text, cls = '') => { tmp.copy(p).project(cam); if (tmp.z > 1) return; const e = numbers[ni++ % numbers.length]; e.className = ''; e.textContent = text; e.style.left = `${clamp((tmp.x * 0.5 + 0.5) * 100 + rnd(3, -3), 6, 92)}%`; e.style.top = `${clamp((-tmp.y * 0.5 + 0.5) * 100 + rnd(3, -3), 14, 84)}%`; void e.offsetWidth; e.className = `up ${cls}`; };
  const say = (text, cls = '', time = 1.3) => { const e = $('#say'); e.textContent = text; e.className = ''; void e.offsetWidth; e.className = `on ${cls}`; note = time; };
  const shake = (a) => { shakeA = Math.min(1.6, shakeA + a); }, pause = (s, t) => { slow = s; slowT = t; };
  const buzz = (n) => { try { if (input.touch) navigator.vibrate?.(n); } catch { /* 진동 없음 */ } };

  // ---- 부서지는 것들 ----
  const heard = {}, zones = {}, broken = {
    chip: (it) => { fx.dust(tmp.set(it.x, 1.2, it.z).clone(), 3, 0.8, 1.2); fx.debris({ x: it.x, y: 1.2, z: it.z }, 3, 5, 0.22); sound.play('hit'); },
    broke(it) {
      const p = { x: it.x, y: groundAt(it.x, it.z) + Math.min(it.h * 0.35, 3), z: it.z }; if (clock - (heard[it.stuff] ?? -9) > 0.05) { heard[it.stuff] = clock; sound.play(it.stuff === 'clay' ? 'clay' : it.stuff === 'wood' ? 'timber' : 'crack'); } fx.dust(p, it.big ? 26 : 9, it.r, it.big ? 3.8 : 2.2); fx.debris(p, it.big ? 14 : 7, it.big ? 11 : 8, it.stuff === 'clay' ? 0.2 : 0.4); shake(it.big ? 0.5 : 0.14);
      if (mode !== 'fight') return; wrecked++; hero.qi = Math.min(HERO.qi, hero.qi + (it.qi ?? 6)); if (it.heal && !hero.dead && Math.hypot(it.x - hero.pos.x, it.z - hero.pos.z) < 16) { hero.hp = Math.min(HERO.hp, hero.hp + it.heal); number(tmp2.set(p.x, p.y + 1, p.z), `약술 +${it.heal}`, 'heal'); }
    },
    felled: (it) => { if (it.thin) { fx.dust({ x: it.x + it.axis.z * -5, y: 0.4, z: it.z + it.axis.x * 5 }, 2, 2, 1.6); return; } sound.play('thump'); shake(0.2); fx.dust({ x: it.x + it.axis.z * -5, y: 0.5, z: it.z + it.axis.x * 5 }, 12, 3, 2.6); },
  }; let ruins = null;
  /** 그 지역의 땅을 깔고, 놓인 것들을 꺼낸다. (처음 가는 곳은 이때 만든다) */
  let here = ''; const settle = (id) => { if (here === id) return; here = id; world.theme(id); for (const k in zones) zones[k].show(k === id); zones[id] ??= createRuins(scene, Q, broken, LANDS[id]); ruins = zones[id]; ruins.reset(); fx.tint(LANDS[id].look.leaf); folk?.settle(id); }; let folk = null;
  folk = null; settle(LANDS[store.get('foe', 'cheon')] ? store.get('foe', 'cheon') : 'cheon');
  const splash = (p, k = 1, y = null) => { const sea = y ?? waterAt(p.x, p.z), n = Math.round(9 + 12 * k); if (clock - (heard.splash ?? -9) > 0.12) { heard.splash = clock; sound.play('splash'); } for (let i = 0; i < n; i++) { const a = rnd(6.283), sp = rnd(3.4, 0.6) * Math.sqrt(k); fx.emit({ x: p.x + Math.cos(a) * k * 0.8, y: Math.max(sea < -50 ? p.y : sea, -90) + 0.1, z: p.z + Math.sin(a) * k * 0.8 }, new THREE.Vector3(Math.cos(a) * sp, rnd(8, 3) * Math.sqrt(k), Math.sin(a) * sp), { life: rnd(1, 0.5), size: rnd(0.9, 0.35) * Math.sqrt(k), color: '#eef8f2', add: false, alpha: 0.85, fall: 15, drag: 0.8 }); } }, wetAt = (p) => waterAt(p.x, p.z) - groundAt(p.x, p.z) > 0.4;
  /** 연못을 걸으면 물이 튄다. */
  let wet = 0; const wade = (dt) => { const sp = Math.hypot(hero.vel.x, hero.vel.z); wet -= dt; if (hero.swim ? hero.under || sp < 5 : hero.pos.y > POND.water || sp < 2 || wet > 0 || Math.hypot(hero.pos.x - POND.x, hero.pos.z - POND.z) > POND.r * 1.05) return; wet = 0.07; for (let i = 0; i < 3; i++) fx.emit({ x: hero.pos.x + rnd(0.5, -0.5), y: POND.water + 0.1, z: hero.pos.z + rnd(0.5, -0.5) }, tmp.set(rnd(2.5, -2.5), rnd(4.5, 2), rnd(2.5, -2.5)), { life: 0.5, size: 0.3, color: '#e6f2ea', add: false, alpha: 0.8, fall: 12, drag: 1 }); };
  const wreck = (x, z, r, power, y = 0) => { for (const b of pack) b.swat?.(x, z, r, y); return ruins.smash(x, z, r, power, y); }, pit = (x, z, r, d) => { if (Math.hypot(x, z) < ARENA) world.dent(x, z, r, d); };
  // (시점을 풀어 두면 보는 쪽을 벤다)
  const ahead = (d) => new THREE.Vector3(hero.chest.x - Math.sin(view.yaw) * Math.cos(view.pitch) * d, Math.max(groundAt(hero.pos.x, hero.pos.z) + 0.9, hero.chest.y + Math.sin(view.pitch - 0.1) * d), hero.chest.z - Math.cos(view.yaw) * Math.cos(view.pitch) * d), foe = () => (lock || mode !== 'fight' ? boss.pos : ahead(20)), near = () => { if (lock) for (const b of pack) { const p = b.alive && b.prey?.(hero.pos); if (p) return p; } return null; };
  // ---- 여럿이 덤빌 때 ----
  // boss는 지금 겨누는 상대, pack은 이 땅에 나와 있는 모두. dozing은 아직 잠든 이 땅의 주인이다.
  let pack = [], dozing = null, hit = null, struck = null, wounds = {}; const dead = new Set(), awake = () => pack.filter((b) => b.alive && b !== dozing);
  const touches = (b, p, pad) => b.reach ? b.reach(p, pad) : Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < 6.5 && p.y > b.pos.y - 1 && p.y < b.pos.y + 26, within = (b, r) => b.reach ? b.reach(hero.chest, r - 1.5) : Math.hypot(hero.pos.x - b.pos.x, hero.pos.z - b.pos.z) < r && hero.pos.y < b.pos.y + 26;
  /** 겨눈 상대부터 살피고, 맞은 이를 기억해 둔다. */
  const pickOut = (f) => { hit = f(boss) ? boss : pack.find((b) => b !== boss && b.alive && f(b)) ?? null; return Boolean(hit); }, reach = (p, pad) => pickOut((b) => touches(b, p, pad)), close = (r) => pickOut((b) => within(b, r));
  /** 그 보스의 차례로 삼아 일을 시킨다: 하는 말과 받아친 값이 제 주인에게 간다. */
  const own = (b, f) => { const keep = boss; boss = b; try { return f(); } finally { boss = keep; } };
  /** 겨눈 곳과, 가는 길에 장승이 있으면 그 몸. */
  const target = (from, d, spread) => { if (lock && boss.alive) return onBoss(from, spread); const to = ahead(d); let best = to, far = 1e9; for (const b of pack) { if (!b.alive) continue; let g = null; if (b.graze) g = b.graze(from, to); else { const dx = to.x - from.x, dz = to.z - from.z, k = clamp(((b.pos.x - from.x) * dx + (b.pos.z - from.z) * dz) / (dx * dx + dz * dz)), n = from.clone().lerp(to, k); if (k > 0 && k < 1 && touches(b, n)) g = n.lerp(from, clamp(4.2 / Math.max(from.distanceTo(n), 4.3))); } if (g && from.distanceTo(g) < far) { far = from.distanceTo(g); best = g; } } return best; };

  /** 땅을 타고 번지는 고리. 발이 땅에 있으면 맞는다. */
  const ripple = (p, max, speed, dmg, spent = false) => fx.wave(p, max, speed, '#ff7a35', (w) => { for (const it of ruins.list) if (it.alive && it.hp <= 1 && Math.abs(Math.hypot(it.x - w.x, it.z - w.z) - w.r) < 0.9) ruins.smash(it.x, it.z, 0.1, 1); if (spent) return; const e = Math.hypot(hero.pos.x - w.x, hero.pos.z - w.z); if (Math.abs(e - w.r) < 0.8) { spent = true; if (hero.alt < 0.8) touch(dmg, p, { push: 8 }); } });

  // ---- 맞고 때리기 ----
  const touch = (dmg, from, o) => {
    if (mode !== 'fight' || !boss.alive) return 'miss'; if (hero.safe <= 0 && hero.dashT <= 0 && !hero.guarding && arts.absorb()) { say('검막이 막았다', '', 0.7); return 'block'; } const r = hero.strike(dmg * rule.power, from, o);
    if (r === 'parry') { parries++; stir(12); fx.flair.star(hero.chest, 16, '#ffe6a0'); fx.flair.ring(hero.chest, 9, '#ffe6a0'); sound.play('parry'); fx.flash(hero.chest, '#ffe6a0', 9, 0.3); fx.sparks(hero.chest, 30, '#ffe9a8', 17, 0.4); pause(0.22, 0.42); shake(0.5); say('받아치기', 'gold', 0.9); buzz(40); const d = boss.hurt(60 * might(), 28 / crowd()); if (d) number(boss.aim(aim), Math.round(d), 'gold'); settleDead(); }
    else if (r === 'block') { sound.play('block'); fx.flash(hero.chest, '#7fe6ff', 5); shake(0.3); buzz(20); taken += dmg * 0.3; } else if (r === 'hit') { sound.play('hurt'); shake(0.7); fx.sparks(hero.chest, 10, '#ff6a3a', 9); $('#hurt').className = ''; void $('#hurt').offsetWidth; $('#hurt').className = 'on'; stop = 0.06; combo = 0; buzz(70); }
    else if (r === 'dodge' && clock - (touch.at ?? -9) > 0.8) { touch.at = clock; stir(4); hero.qi = Math.min(HERO.qi, hero.qi + 14); number(hero.chest, '회피', 'qi'); } return r;
  };
  const strike = (dmg, poise, p, { cls = '', qi = 0, n = 8, color = '#a9efff' } = {}) => {
    const b = struck = hit?.alive ? hit : boss; hit = null; const d = own(b, () => b.hurt(dmg * rnd(1.08, 0.92) * might(), poise / crowd())); settleDead(); if (!d) return; combo++; comboT = 2.4; hero.qi = Math.min(HERO.qi, hero.qi + qi); if (!ults?.active) stir(d / 42); fx.sparks(p, n, color, 13); if (cls) fx.flair.star(p, cls === 'gold' ? 13 : 7, color); if (Math.random() < 0.5) fx.debris(p, 2, 6, 0.28); number(p, Math.round(d), b.down ? 'gold' : cls);
  };
  /** 기세: 때리고 받아치고 피할수록 차오르고, 다 차면 비기를 쓴다. */
  let zeal = 0, zoomA = 0, ults = null; const stir = (n) => { if (zeal >= 100) return; zeal = Math.min(100, zeal + n); if (zeal >= 100) { sound.play('charge'); say('기세가 찼다', 'gold', 1.1); fx.flair.ring(hero.chest, 7, ULTS[hero.arm.id].color); } };
  const onBoss = (p, spread = 1.6) => { if (boss.spot) return boss.spot(p, spread); boss.aim(aim); tmp.copy(p).sub(aim).setY(0).normalize(); return new THREE.Vector3(aim.x + tmp.x * 4.2 + rnd(spread, -spread), clamp(p.y + 1 + rnd(3.4), 1.2, 11) + aim.y - 9.5, aim.z + tmp.z * 4.2 + rnd(spread, -spread)); };

  /** 기본 공격. h는 휘두르는 이, k는 세기: 나는 1, 동료는 그보다 약하다. */
  const swing = (h, i, k) => { const kid = near(), to = kid ? v().copy(kid).setY(kid.y + 1.2) : target(h.chest, 42, 1.6); if (h.arm.id !== 'sword') { arsenal.basic(h.arm.id, h, i, k, to); return; } const tight = k === 1 && close(14); sound.play('slash'); fx.shoot('arc', h.chest, to, 68, (p) => { if (!reach(p)) { fx.sparks(p, 6, '#a9efff', 7); return; } sound.play('hit'); strike((i === 2 ? 40 : 21) * (tight ? 1.4 : 1) * k, (i === 2 ? 1.5 : 0.7) * k, p, { qi: k < 1 ? 0 : i === 2 ? 5 : 3, n: i === 2 ? 14 : 7 }); if (i === 2 && k === 1) shake(0.12); }, [0.7, -0.75, 1.57][i], (p) => wreck(p.x, p.z, 1.1, i === 2 ? 2 : 1, p.y)); };
  const hero = createHero(scene, {
    splash: (p, sea) => { splash({ x: p.x, y: sea, z: p.z }, 1.6, sea); },
    land: () => { sound.play('land'); fx.dust(hero.pos, 4, 0.5, 1); },
    dead: () => { if (luck > 0 || mates.some((m) => m.near && !m.h.dead)) { const own = luck > 0; if (own) luck--; down = own ? 1.5 : 7; helped = !own; sound.play('hurt'); shake(0.6); say(own ? '이를 악문다' : '쓰러졌다. 동료가 버티면 다시 일어난다', 'red', own ? 1.3 : 3); return; } lose(); },
    fell: () => { say('검에서 떨어졌다', '', 0.9); }, alight: () => { sound.play('land'); fx.dust(hero.pos, 6, 0.8, 1.2); },
    slash: (i) => swing(hero, i, 1),
  });
  const on = {
    mark: (...a) => { const m = fx.mark(...a); m.who = boss.id; return m; }, free: (m) => fx.free(m), unmark: () => fx.unmark(boss.id), glint: (p) => { fx.glint(p); sound.play('glint'); }, dust: (p, n) => fx.dust(p, n, 2.6, 3), fan: (...a) => fx.fan(...a), touch, sound: (n) => sound.play(n), shake,
    wind: (p, power) => { Object.assign(world.gust, { at: 2, x: p.x, z: p.z, power }); },
    smash: wreck, raise: (...a) => { ruins.raise(...a); sound.play('crack'); }, warn: (p) => { fx.flash(p, '#ff4a22', 10, 0.35); },
    clap: (p) => { sound.play('clap'); shake(0.7); fx.flash(p, '#ffb066', 12, 0.22); fx.dust(p, 14, 2, 2.6); fx.debris(p, 8, 9, 0.35); if (p.y < 5) wreck(p.x, p.z, 4, 6); },
    dig: (p) => { sound.play('rock'); shake(0.3); fx.dust(p, 12, 2.5, 2.6); fx.debris(p, 6, 8, 0.4); pit(p.x, p.z, 3, 0.7); wreck(p.x, p.z, 3, 6); }, lift: (hold) => fx.lift(hold),
    hurl(rk, h) {
      sound.play('sweep'); const T = rk.m.position.distanceTo(h.chest) / 40; let back = false; fx.hurl(rk, new THREE.Vector3(h.chest.x + h.vel.x * T * 0.55, Math.max(0.8, h.chest.y + (h.fly ? h.vel.y * T * 0.4 : 0)), h.chest.z + h.vel.z * T * 0.55), 40, (f) => {
        const p = f.m.position; if (back) { if (reach(p)) { sound.play('boom'); shake(0.7); fx.flash(p, '#ffd48a', 16); fx.debris(p, 14, 12, 0.6); strike(260, 16, p, { cls: 'gold', n: 24, color: '#ffe2a0' }); return true; } return false; }
        if (p.distanceTo(hero.chest) < 2.7) { const r = touch(22, p, { push: 14 }); if (r === 'parry') { back = true; f.t = 0; f.vel.copy(boss.aim(aim)).sub(p).normalize().multiplyScalar(62); return false; } if (r === 'hit' || r === 'block') { fx.debris(p, 12, 10, 0.5); fx.dust(p, 10, 1.5, 2.4); return true; } }
        if (p.y < groundAt(p.x, p.z) + 1) { sound.play('rock'); shake(0.4); fx.dust(p, 14, 2.4, 2.8); fx.debris(p, 12, 11, 0.55); pit(p.x, p.z, 3.4, 0.8); wreck(p.x, p.z, 3.6, 6); return true; } if (wreck(p.x, p.z, 1.7, 6, p.y)) f.vel.multiplyScalar(0.9); return false;
      });
    },
    impact(p, r, dmg, { big = false, deep = false } = {}) {
      pit(p.x, p.z, r * 0.92, big ? 1.35 : 0.75); wreck(p.x, p.z, r + 0.8, 9);
      if (wetAt(p)) { splash(p, r * 0.7); splash(p, r * 0.3); } sound.play('slam'); if (!wetAt(p)) fx.flair.crack(p.x, p.z, r * 1.5, '#ff7a35', big ? 7 : 4.5); const d = Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z); shake(clamp(1.3 - d * 0.02, 0.4, 1.2) * (big ? 1.2 : 1)); fx.dust(p, big ? 34 : 20, r * 0.7, 3.6); fx.debris(p, big ? 16 : 9, big ? 14 : 10, big ? 0.7 : 0.5); fx.flash(tmp.copy(p).setY(1).clone(), '#ff9a4a', r * 1.3, 0.16); Object.assign(world.gust, { at: r * 0.6, x: p.x, z: p.z, power: 1.6 });
      const res = d < r + 0.4 && (hero.alt < 4 || (deep && hero.swim)) ? touch(dmg, p, { push: 13 }) : 'far'; if (res === 'parry') return; const done = res === 'hit' || res === 'block';
      ripple(p, big ? 34 : 23, big ? 21 : 18, 13, done);
    },
    rock: (x, z, time) => fx.drop(x, z, time, (p) => { sound.play('rock'); if (wetAt(p)) splash(p, 1.6); fx.dust(p, 6, 1.4, 2); fx.debris(p, 5, 8, 0.4); shake(0.12); pit(p.x, p.z, 2.4, 0.5); wreck(p.x, p.z, 2.6, 4); if (Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z) < 3.2 && hero.alt < 3) touch(15, p, { push: 7 }); }),
    burn: (p) => { wreck(p.x, p.z, 1.8, 4); if (Math.random() < 0.12) pit(p.x, p.z, 1.8, 0.22); fx.emit(p, tmp.set(rnd(3, -3), rnd(6, 2), rnd(3, -3)), { life: 0.5, size: 1.5, color: '#ff6a26' }); if (Math.random() < 0.4) fx.dust(p, 1, 0.5, 1.8); shake(0.03); },
    thump: (p) => { wreck(p.x, p.z, 5.5, 9); pit(p.x, p.z, 6, 0.25); sound.play('thump'); shake(0.35); fx.dust(p, 12, 5, 2.6); },
    broken: () => { sound.play('broken'); say('무너졌다! 몰아쳐라', 'gold', 2); pause(0.25, 0.5); shake(0.9); fx.dust(boss.pos, 22, 7, 3.5); buzz([30, 40, 30]); },
    rage: () => { label(); say(boss.lines.rage, 'red', 2.2); sound.heat(2); pause(0.4, 0.5); },
    wake: () => { say(boss.lines.wake, '', 2.6); },
    fell: () => { dead.add(boss.id); fallen = boss; if (pack.some((b) => b.alive)) { say(`${boss.name} 쓰러졌다`.replace('이무기 ', '이무기가 ').replace('장군 ', '장군이 '), 'gold', 2.4); pause(0.25, 0.8); sound.play('broken'); shake(1.2); fx.flash(boss.aim(aim), '#ffd48a', 46, 0.7); buzz([60, 60, 120]); return; } mode = 'won'; after = 0; pause(0.18, 1.6); sound.play('broken'); sound.heat(0); shake(1.4); fx.flash(boss.aim(aim), '#ffd48a', 46, 0.7); buzz([60, 60, 120]); },
    // 불가사리와 구미호의 것들
    flame: (from, to) => { for (let i = 0; i < 4; i++) { tmp.copy(to).sub(from).normalize(); const sp = rnd(44, 28); fx.emit(from, tmp2.set(tmp.x * sp + rnd(3, -3), tmp.y * sp + rnd(3, -2), tmp.z * sp + rnd(3, -3)), { life: rnd(0.75, 0.45), size: rnd(1.9, 0.9), grow: 1.6, color: i % 2 ? '#ff5a1c' : '#ffb03a', drag: 0.9 }); } shake(0.03); },
    puff: (p) => { sound.play('dash'); for (let i = 0; i < 34; i++) fx.emit({ x: p.x + rnd(4, -4), y: p.y + rnd(5, -6), z: p.z + rnd(4, -4) }, tmp.set(rnd(9, -9), rnd(6, -1), rnd(9, -9)), { life: rnd(1.2, 0.5), size: rnd(2.6, 0.9), color: i % 4 ? '#f4f8ff' : '#8fdcff', add: i % 4 === 0, alpha: 0.75, drag: 1.6 }); },
    // 지하여장군의 것들
    hole: (p, r, d) => { sound.play('rock'); shake(0.5); fx.dust(p, 22, r * 0.7, 3); fx.debris(p, 8, 9, 0.45); pit(p.x, p.z, r, d); wreck(p.x, p.z, r * 0.8, 6); },
    trail: (x, z) => { fx.dust(tmp2.set(x, 0.3, z), 5, 2.4, 2.4); if (Math.random() < 0.5) fx.debris(tmp2, 2, 6, 0.35); pit(x, z, 2.6, 0.16); wreck(x, z, 2.6, 5); shake(0.07); },
    stab: (x, z) => { sound.play('crack'); shake(0.13); fx.dust(tmp2.set(x, 0.2, z), 6, 1.2, 2.2); fx.debris(tmp2, 3, 8, 0.3); pit(x, z, 2, 0.35); wreck(x, z, 1.8, 4); },
    pull: (c, r, k, any = false) => { const dx = c.x - hero.pos.x, dz = c.z - hero.pos.z, d = Math.hypot(dx, dz); if (mode === 'fight' && d < r && d > 0.4 && (hero.alt < 2.5 || (any && hero.swim)) && hero.dashT <= 0) { const s = Math.min(d, k * (hero.alt > 0.4 ? 0.55 : 1)); hero.pos.x += (dx / d) * s; hero.pos.z += (dz / d) * s; } },
    swirl: (c, r) => { for (let i = 0; i < 2; i++) { const a = rnd(6.283), x = Math.cos(a), z = Math.sin(a); fx.emit({ x: c.x + x * r, y: groundAt(c.x + x * r, c.z + z * r) + 0.4, z: c.z + z * r }, tmp.set(-x * 9 - z * 8, 0.5, -z * 9 + x * 8), { life: 0.9, size: 1.9, color: '#b99c74', add: false, alpha: 0.5, drag: 0.4 }); } shake(0.035); },
    beat: (p, i) => { sound.play(i % 2 ? 'thump' : 'slam'); shake(0.45); fx.dust(p, 12, 2, 2.6); fx.debris(p, 5, 8, 0.4); pit(p.x, p.z, 3.4, 0.35); wreck(p.x, p.z, 3.4, 6); ripple(p, 34, 18, 12); },
    counter: (p, dmg, poise) => { if (!reach(p)) return false; sound.play('boom'); fx.flash(p, '#ffd48a', 8); strike(dmg, poise, p, { cls: 'gold', n: 14, color: '#ffe2a0' }); return true; },
    gleam: (p, color = '#ffc44a') => fx.emit(p, tmp.set(0, 0, 0), { life: 0.22, size: 0.7, color }), tick: (p) => { fx.dust(p, 3, 0.4, 1.1); },
    popped: (p, wet) => { sound.play(wet ? 'splash' : 'timber'); fx.dust(p, 8, 0.8, 1.8); fx.debris(p, 6, 8, 0.28); fx.sparks(p, 8, '#ffd98a', 8); if (mode !== 'fight') return; wrecked++; hero.qi = Math.min(HERO.qi, hero.qi + 8); number(tmp2.copy(p).setY(p.y + 2), '내공 +8', 'qi'); },
    // 이무기의 것들
    splash: (p, k) => { if (wetAt(p) && Math.abs(p.y - POND.water) < 6) splash(p, k); else if (k > 1) { sound.play('rock'); fx.dust(p, 8 * k, 2 * k, 2.6); fx.debris(p, 5, 8, 0.4); } else fx.sparks(p, 10, '#bff2f5', 7); },
    wake2: (p) => { const sea = waterAt(p.x, p.z); if (Math.abs(p.y - sea) < 2.6) splash(p, 0.7, sea); else if (p.y - groundAt(p.x, p.z) < 2.6) fx.dust({ x: p.x, y: groundAt(p.x, p.z) + 0.2, z: p.z }, 2, 1.2, 2); },
    cloud: (p, gold) => { fx.emit({ x: p.x + rnd(1.5, -1.5), y: p.y + rnd(1, -1.6), z: p.z + rnd(1.5, -1.5) }, tmp.set(rnd(1, -1), rnd(0.6, -0.2), rnd(1, -1)), { life: rnd(1.6, 0.9), size: rnd(4.6, 2.4), color: '#f2f6f4', add: false, alpha: 0.3, drag: 0.6 }); if (gold) fx.emit(p, tmp.set(rnd(3, -3), rnd(2, -3), rnd(3, -3)), { life: rnd(1.1, 0.5), size: rnd(0.55, 0.25), color: '#ffd35a', drag: 0.8, fall: 2 }); },
    wash: (p) => { wreck(p.x, p.z, 1.7, 3, p.y); for (let i = 0; i < 3; i++) fx.emit(p, tmp.set(rnd(7, -7), rnd(9, 2), rnd(7, -7)), { life: 0.6, size: 0.9, color: '#e6f8f6', add: false, alpha: 0.8, fall: 14 }); if (Math.random() < 0.08) pit(p.x, p.z, 1.7, 0.2); shake(0.025); },
    zap: (x, z, r, dmg, at = null) => { const y = at ? at.y : Math.max(groundAt(x, z), waterAt(x, z)) + 0.2, p = { x, y, z }; sound.play('bolt'); fx.bolt(new THREE.Vector3(x, y, z), cam.position); shake(0.35); if (at) return; if (wetAt(p)) splash(p, 2); else pit(x, z, 2.2, 0.4); wreck(x, z, r, 5); if (Math.hypot(hero.pos.x - x, hero.pos.z - z) < r + (hero.swim ? 1.6 : 0) && hero.alt < 30) touch(dmg, p, { push: 7 }); },
    petals: (p) => { for (let i = 0; i < 2; i++) fx.emit({ x: p.x + rnd(9, -9), y: rnd(24, 6), z: p.z + rnd(9, -9) }, tmp.set(rnd(3, -3), rnd(1, -1), rnd(3, -3)), { life: rnd(3, 1.6), size: rnd(0.55, 0.3), color: '#ffb3c4', add: false, alpha: 0.95, drag: 0.8, fall: 1.2 }); },
  };
  // ---- 보스들 ----
  const all = { cheon: createBoss(scene, on, fx.glow), yeo: createYeo(scene, on, fx.glow), yong: createImugi(scene, on, fx.glow), bul: createBeast(scene, on, fx.glow, 'bul'), gu: createBeast(scene, on, fx.glow, 'gu') }; let boss = all[store.get('foe', 'cheon')] ?? all.cheon;
  let fallen = null; const label = () => { $('#foe b').textContent = boss.full; };
  /** 겨누던 이가 쓰러졌으면 남은 이를 본다. */
  const settleDead = () => { if (mode === 'won') { boss = fallen; return; } if (boss.alive) return; const n = awake()[0] ?? dozing; if (n && n !== boss) { boss = n; label(); if (n === dozing) { lock = false; $('#lockBtn').textContent = '자유'; sound.heat(0); } } };
  // ---- 함께 싸우기 ----
  const known = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
  // chief는 이 땅의 보스를 맡은 사람(''이면 나), key는 이번 싸움의 이름, given은 내가 입힌 피해의 합.
  const lose = () => { mode = 'lost'; after = 0; pause(0.3, 1.2); sound.heat(0); sound.play('lose'); };
  const mates = [], given = { dealt: 0, poise: 0 }, tally = new Map(), token = () => Math.random().toString(36).slice(2, 10); let key = '', chief = '', since = 0, order = null, orderN = -1, beatN = -1, prey = '', helped = false;
  const net = createNet(() => partyLabel()), partners = () => (net.party ? net.others() : []), inside = () => mates.filter((m) => m.near), crowd = () => (net.party ? 1 + 0.55 * inside().length : 1), might = () => (rule.might * (1 + 0.08 * boons + 0.1 * edges)) / crowd();
  const partyLabel = () => { const e = $('#party'); e.hidden = !net.ready; if (e.hidden) return; const n = net.others().length; e.textContent = n ? `함께 싸우기 (${n}명)` : '함께 싸우기'; $('#partyLine').textContent = n >= CREW ? '지금은 자리가 다 찼습니다.' : n ? '친구가 싸우고 있습니다. 누르면 그 자리로 갑니다.' : net.here > 1 ? `${net.here}명이 이 화면을 보고 있습니다.` : '친구가 이 화면을 열고 함께 싸우기를 누르면 만납니다.'; };
  /** 그 땅에서 이미 싸우고 있는 사람 가운데 맨 먼저 온 이. */
  const elder = (land = '') => partners().filter((p) => p.s.key && known(LANDS, p.s.land) && (!land || p.s.land === land)).sort((a, b) => a.s.t0 - b.s.t0 || (a.id < b.id ? -1 : 1))[0];
  const stamp = () => { since = Math.max(Date.now(), ...partners().map((p) => p.s.t0 + 1)); }, fresh = () => { key = token(); tally.clear(); given.dealt = given.poise = 0; beatN = -1; order = null; prey = ''; };
  const quarry = (id) => { if (!id || id === net.me) return hero; const m = mates.find((q) => q.id === id && q.near); return m ? m.h : hero; };
  /** 동료의 모습을 세우고 움직인다. */
  const greet = (dt) => {
    const list = partners(); for (const m of mates) if (m.id && !list.some((p) => p.id === m.id)) { m.id = ''; m.near = false; m.h.show(false); }
    for (const p of list) { let m = mates.find((q) => q.id === p.id); if (!m) { m = mates.find((q) => !q.id); if (!m) { if (mates.length >= CREW - 1) continue; m = { dye: DYES[mates.length], h: createHero(scene, { land() {}, dead() {}, fell() {}, alight() {}, slash() {} }, DYES[mates.length]) }; m.h.show(false); mates.push(m); } m.id = p.id; m.near = false; m.h.cuts = m.h.poses = undefined; }
      m.s = p.s; const near = p.s.land === here && mode !== 'title'; if (near !== m.near) { m.near = near; m.h.show(near); if (near) { m.h.pos.set(p.s.x, p.s.y, p.s.z); if (mode === 'fight') say(`${m.dye.name} 동료가 왔다`, 'gold', 1.2); } } if (!near) continue;
      if (m.h.arm.id !== p.s.arm) m.h.wield(p.s.arm); const did = m.h.mirror(dt, p.s, (Date.now() - p.at) / 1000, clock); if (!boss.alive || !pack.length) continue; const to = () => { boss.aim(aim); return aim.clone().add(tmp.copy(m.h.chest).sub(aim).setY(0).normalize().multiplyScalar(4)); };
      if ((did.cut || did.pose === 'aim') && m.h.arm.id !== 'sword') arsenal.basic(m.h.arm.id, m.h, m.h.cut, 0, to()); else if (did.cut) { sound.play('slash'); fx.shoot('arc', m.h.chest, to(), 68, (q) => fx.sparks(q, 5, '#a9efff', 8), [0.7, -0.75, 1.57][m.h.cut]); } if (did.pose === 'sky') { sound.play('bolt'); fx.bolt(to(), cam.position); } else if (did.pose === 'palm') fx.shoot('palm', m.h.chest, to(), 52, (q) => fx.flash(q, '#ffca5a', 6)); else if (did.pose === 'seal') fx.flash(m.h.chest, '#a6efff', 6, 0.4); }
  };
  /** 보스를 누가 맡는지 정하고, 맡은 이는 동료의 피해를 셈하고, 아닌 이는 전해 온 대로 따라 한다. */
  const confer = () => {
    const b = all[here], old = chief, first = elder(here), mine = Boolean(key) && (!first || since < first.s.t0 || (since === first.s.t0 && net.me < first.id)); chief = mine || !first ? '' : first.id;
    if (!chief) {
      if (!key) { b.reset(rule.power, rule.pace); fresh(); pack = [b]; dozing = b; boss = b; dead.delete(here); show(); label(); }
      if (old) { b.puppet = null; if (b.alive && b.state === 'sleep') dozing = b; b.next = Math.max(b.next ?? 0, b.t + 0.6); beatN = -1; tally.clear(); } b.puppet = null;
      for (const p of partners()) { if (p.s.land !== here || p.s.key !== key) continue; const was = tally.get(p.id); if (was && b.alive && p.s.dealt > was[0]) { own(b, () => b.hurt(Math.min(4000, p.s.dealt - was[0]), Math.min(60, Math.max(0, p.s.poise - was[1])))); settleDead(); } tally.set(p.id, [p.s.dealt, p.s.poise]); }
      if (prey && !mates.some((m) => m.id === prey && m.near && !m.h.dead)) prey = ''; if (b.beat !== beatN) { beatN = b.beat; if (b.state === 'idle') { const up = [...(hero.dead || Math.hypot(hero.pos.x, hero.pos.z) > FAR ? [] : ['']), ...inside().filter((m) => !m.h.dead && Math.hypot(m.h.pos.x, m.h.pos.z) < FAR).map((m) => m.id)]; prey = up.length ? up[Math.floor(Math.random() * up.length)] : ''; } order = { n: b.beat ?? 0, s: b.state, m: b.state === 'move' ? b.move : '', sd: b.seed ?? 0, x: b.pos.x, y: b.pos.y, z: b.pos.z, w: b.yaw }; } else if (!prey && hero.dead) { const m = inside().find((q) => !q.h.dead); if (m) prey = m.id; } return;
    }
    const o = first.s.boss; if (!o || !b) return; prey = o.tg; dozing = null; b.puppet = (d, p) => { given.dealt += d; given.poise += p; };
    if (first.s.key !== key) { if (o.s === 'die') return; key = first.s.key; rule = known(LEVELS, first.s.level) ?? rule; given.dealt = given.poise = 0; orderN = -1; b.reset(rule.power, rule.pace); b.cold = 0; pack = [b]; boss = b; dead.delete(here); show(); label(); elapsed = o.e; lock = true; $('#lockBtn').textContent = '고정'; sound.heat(1); }
    if (b.alive && o.s !== 'die') { b.hp = clamp(o.hp, 1, b.max ?? 1e6); b.poise = o.po; } if (old !== chief) { if (old) orderN = o.n; } if (o.n !== orderN) { orderN = o.n; own(b, () => b.obey(o, quarry(prey))); }
  };
  const busy = () => ['intro', 'fight', 'won', 'lost'].includes(mode);
  const report = () => { const on = net.party && busy() && mode !== 'lost', b = all[here]; if (!on) return { on: 0 }; return { on: 1, t0: since, l: here, k: pack.length ? key : '', lv: Object.keys(LEVELS).find((l) => LEVELS[l] === rule), p: pack3(hero, hero.flags), w: hero.arm.id, hp: Math.round(hero.hp), c: [hero.cuts ?? 0, hero.cut, hero.poses ?? 0, hero.cast], d: [Math.round(given.dealt), Math.round(given.poise * 10) / 10], b: !chief && order && pack.length ? { ...order, x: +order.x.toFixed(2), y: +order.y.toFixed(2), z: +order.z.toFixed(2), w: +order.w.toFixed(3), ph: b.phase, hp: Math.round(b.hp), po: Math.round(b.poise), tg: prey || net.me, e: Math.round(elapsed) } : null }; };
  /** 쓰러진 뒤: 스스로, 또는 동료 덕에 일어난다. */
  const recover = (dt) => { if (!hero.dead || mode !== 'fight') return; if (helped && !inside().some((m) => !m.h.dead)) { lose(); return; } down -= dt; if (down > 0) return; hero.dead = false; hero.hp = helped ? 55 : 65; hero.stun = 0; hero.safe = 2.8; hero.qi = HERO.qi; sound.play('array'); fx.flash(hero.chest, '#ffe6a0', 9, 0.4); fx.sparks(hero.chest, 26, '#ffe9a8', 9); say('다시 일어섰다', 'gold', 1.2); };
  const show = () => { for (const b of Object.values(all)) b.show(pack.includes(b)); };
  const face = (id) => { boss = all[id] ?? all.cheon; settle(boss.id); for (const b of Object.values(all)) { b.puppet = null; b.reset(1, 1); b.cold = 0; } pack = [boss]; dozing = null; wounds = {}; dead.clear(); show(); store.set('foe', boss.id); label(); $('#story').textContent = STORY[boss.id]; root.dataset.foe = boss.id; for (const e of document.querySelectorAll('[data-foe]')) if (e !== root) e.setAttribute('aria-pressed', String(e.dataset.foe === boss.id)); };

  // ---- 무공 ----
  const jobs = [], picked = store.get('arts', {}), slot = (n) => (hero.arm.id === 'sword' ? n : `${hero.arm.id}.${n}`), kinds = (n) => (n === 'arm' ? ARMS : hero.arm.arts[n]), art = (n) => kinds(n).find((a) => a.id === picked[slot(n)]) ?? kinds(n)[0], wait = (n) => art(n).cd * 0.88 ** sages;
  const cast = (n) => { const A = art(n); if (hero.busy() || hero.castT > 0 || hero.cd[n] > 0) return false; if (hero.qi < A.qi) { say('내공이 모자라다', '', 0.8); return false; } hero.qi -= A.qi; hero.cd[n] = wait(n); hero.cutT = 0; hero.guardT = -1; hero.face(foe()); if (n !== 'palm') fx.flair.seal(hero.pos.x, hero.pos.z, n === 'array' ? 4.2 : 2.8, ULTS[hero.arm.id].color, n === 'array' ? 1.3 : 0.85, hero.alt > 2 ? hero.pos.y - 0.1 : null); return true; };
  const G = { bolt: (p) => { sound.play('bolt'); fx.bolt(p, cam.position); }, pause: (s, T) => pause(s, T), hero, fx, sound, target, reach, strike, wreck, pit, shake, near: close, later: (t, f) => jobs.push({ t, f }), stop: (t) => { stop = t; }, gust: (p, power) => Object.assign(world.gust, { at: 1, x: p.x, z: p.z, power }), locked: () => lock && boss.alive, aim: (o) => boss.aim(o), thin: () => Boolean(boss.thin), front: (p) => { if (boss.thin || !boss.alive || !lock) return p; const x = hero.pos.x - p.x, z = hero.pos.z - p.z, l = Math.hypot(x, z) || 1, k = Math.min(l * 0.5, 4.6); p.x += (x / l) * k; p.z += (z / l) * k; return p; }, blade: (from, dmg, n = 5) => { const kid = near(); fx.shoot('arc', from, kid ? v().copy(kid).setY(kid.y + 1.2) : target(from, 42, 1.4), 68, (p) => { if (reach(p)) strike(dmg, 0.35, p, { n }); }, rnd(1.6, -1.6), (p) => wreck(p.x, p.z, 1, 1, p.y)); }, heal: (n) => { if (!hero.dead) hero.hp = Math.min(HERO.hp, hero.hp + n); }, note: (p, t, c) => number(p, t, c), fight: () => mode === 'fight', splash: (p, k) => { if (wetAt(p)) splash(p, k); }, chill: (t) => { (struck ?? boss).cold = t; say('느려졌다', '', 1); } }, arts = createArts(scene, G), arsenal = createArsenal(scene, G);
  ults = createUltimates(scene, { ...G, zoom: (k) => { zoomA = Math.max(zoomA, k); }, locked: () => lock && boss.alive && hero.pos.distanceTo(boss.pos) < 95, sure: (dmg, poise, p, o) => { if (lock && boss.alive && hero.pos.distanceTo(boss.pos) < 110) { if (hidden()) { owed.d += dmg; owed.p += poise; return; } hit = boss; } else if (!reach(p, 9)) return; strike(dmg, poise, p, o); } }, arsenal.kit);
  /** 사라진 상대에게 꽂힌 비기는 다시 나타날 때 한꺼번에 터진다. */
  const owed = { d: 0, p: 0 }, hidden = () => Boolean(boss.gone || boss.buried), collect = () => { if (!owed.d || hidden()) return; if (boss.alive) { hit = boss; const p = boss.aim(v()); fx.flash(p, ULTS[hero.arm.id].color, 24, 0.4); strike(owed.d, owed.p, p, { cls: 'gold', n: 24 }); } owed.d = owed.p = 0; };
  /** 비기를 터뜨린다. */
  const unleash = () => { if (zeal < 100) { say(`기세 ${Math.floor(zeal)}%. 때릴수록 찬다`, '', 0.9); return; } if (ults.active || hero.dead || hero.stun > 0) return; const U = ULTS[hero.arm.id], e = $('#ult'); zeal = 0; hero.cutT = 0; hero.guardT = -1; hero.face(foe()); e.children[0].textContent = U.name; e.children[1].textContent = U.line; e.style.setProperty('--c', U.color); e.className = ''; void e.offsetWidth; e.className = 'on'; pause(0.3, 0.45); shake(0.4); buzz([20, 30, 60]); fx.flash(hero.chest, U.color, 9, 0.4); fx.flair.ring(hero.chest, 12, U.color, 0.6); if (hero.alt < 3) fx.flair.crack(hero.pos.x, hero.pos.z, 5, U.color, 3); ults.run[hero.arm.id](); };
  { const { clear, update } = arts; Object.assign(arts.run, arsenal.run); arts.clear = () => { clear(); ults.clear(); arsenal.clear(); owed.d = owed.p = 0; }; arts.update = (dt, time) => { update(dt, time); arsenal.update(dt); ults.update(dt); collect(); }; }
  arts.run.bolt = () => { hero.pose('sky', 0.6); for (let i = 0; i < 3; i++) jobs.push({ t: 0.25 + i * 0.17, f: () => { if (!lock || !boss.alive) { const g = ahead(17 + i * 5); g.y = groundAt(g.x, g.z) + 0.3; let at = null; for (const b of pack) at ??= (b.alive && b.graze?.(ahead(2), ahead(34))) || null; if (at) g.copy(at); if (!reach(g)) { sound.play('bolt'); fx.bolt(g, cam.position); shake(0.4); if (wetAt(g)) splash(g, 2); pit(g.x, g.z, 3, 0.7); wreck(g.x, g.z, 3.6, 5); fx.debris(g, 6, 9, 0.35); return; } } const p = boss.aim(v()); if (!boss.thin) { p.x += rnd(3, -3); p.z += rnd(3, -3); p.y += rnd(13, 6); } sound.play('bolt'); fx.bolt(p, cam.position); shake(0.35); if (lock) hit = null; strike(85, 3, p, { cls: 'big', color: '#bfe4ff' }); } }); };
  arts.run.array = () => { hero.pose('seal', 0.5); sound.play('array'); const to = Array.from({ length: 8 }, () => ({ a: rnd(6.28), y: rnd(6, -5) })), free = !lock || !boss.alive; let k = 0; fx.array(hero, (o) => { const s = to[k++ % 8]; if (free) return o.copy(target(hero.chest, 30, 1)); boss.aim(o); if (boss.thin) return o; tmp2.copy(hero.pos).sub(o).setY(0).normalize(); return o.set(o.x + tmp2.x * 3.8 + Math.cos(s.a), Math.max(1, o.y + s.y), o.z + tmp2.z * 3.8 + Math.sin(s.a)); }, (p) => { sound.play('blade'); if (reach(p, 3)) strike(50, 1.1, p, { cls: 'big', n: 6 }); else { wreck(p.x, p.z, 1.2, 2, p.y); fx.sparks(p, 5, '#a6efff', 7); } }); };
  const wear = () => { for (const n of SKILL) { const A = art(n), b = E.btn[n]; b.querySelector('svg').outerHTML = A.icon; b.querySelector('span').textContent = A.name; b.setAttribute('aria-label', `${A.name}: 꾹 누르면 다른 무공을 고른다`); } const W = hero.arm, b = E.btn.attack; b.querySelector('svg').outerHTML = W.icon; b.querySelector('span').textContent = W.hit; b.setAttribute('aria-label', W.hit); E.btn.ult.querySelector('span').textContent = ULTS[W.id].name; E.btn.ult.setAttribute('aria-label', `비기 ${ULTS[W.id].name}: 기세가 다 차면 쓴다`); $('#armBtn').innerHTML = `${W.icon}${W.name}`; $('#armBtn').setAttribute('aria-label', `무기 바꾸기: 지금은 ${W.name}`); };
  const wield = (id, quiet = false) => { if (hero.arm.id === id) return; hero.wield(id); store.set('arm', id); wear(); if (!quiet) { sound.play(hero.arm.hold === 'aim' ? 'beep' : 'blade'); say(hero.arm.name, 'gold', 0.8); } };
  /** 꾹 누르면 그 자리 위로 세 가지가 펼쳐진다. 그동안 시간은 느리게 흐른다. */
  let menu = ''; const cards = [...document.querySelectorAll('[data-pick]')];
  const unfold = (n) => { if (mode !== 'fight') return; menu = n; input.picking = true; sound.play('open'); buzz(15); const K = kinds(n); $('#pick').dataset.n = K.length; cards.forEach((c, i) => { const A = K[i]; c.hidden = !A; if (!A) return; c.innerHTML = `${A.icon}<b>${A.name}</b><span>${A.line}</span>${n === 'arm' ? '' : `<i>내공 ${A.qi} · ${Math.round(A.cd * 0.88 ** sages * 10) / 10}초</i>`}<kbd>${i + 1}</kbd>`; c.setAttribute('aria-pressed', String(n === 'arm' ? A === hero.arm : A === art(n))); c.classList.remove('aim'); }); const box = $('#pick'); box.hidden = false; const r = (n === 'arm' ? $('#armBtn') : E.btn[n]).getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; box.style.left = `${clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8)}px`; box.style.top = `${n === 'arm' ? r.bottom + 12 : Math.max(8, r.top - h - 14)}px`; };
  const fold = () => { menu = ''; input.picking = false; $('#pick').hidden = true; };
  function act(a, x) {
    if (a === 'shut') { if (menu) fold(); return; } if (a === 'menu') { unfold(x); return; } if (a === 'aim') { cards.forEach((c, i) => c.classList.toggle('aim', i === x)); return; } if (a === 'pick') { if (menu === 'arm') { if (ARMS[x]) wield(ARMS[x].id); } else if (menu && kinds(menu)[x]) { const n = menu; picked[slot(n)] = kinds(n)[x].id; store.set('arts', picked); wear(); sound.play('glint'); say(art(n).name, 'gold', 0.8); } fold(); return; }
    if (a === 'pause') { if (mode === 'fight' || mode === 'intro') { open('pause'); } else if (mode === 'pause') resume(); return; } if (a === 'mute') { sound.mute(!sound.muted); $('#mute').textContent = sound.muted ? '소리 켜기' : '소리 끄기'; return; }
    if (mode === 'intro' && intro > 0.6 && a === 'attack') { intro = 99; return; } if (mode !== 'fight') return;
    if (a === 'weapon') { if (menu) fold(); else unfold('arm'); return; } if (a === 'arm') { if (ARMS[x]) wield(ARMS[x].id); return; } if (a === 'talk') { talk(); return; } if (a === 'ult') { unleash(); return; }
    if (a === 'attack') hero.attack(near() ?? foe()); else if (a === 'fly') { if (hero.soar()) { sound.play('soar'); if (hero.fly) { if (wetAt(hero.pos)) splash(hero.pos, 2.2); else fx.dust(hero.pos, 12, 1, 1.8); Object.assign(world.gust, { at: 0.5, x: hero.pos.x, z: hero.pos.z, power: 1.1 }); } } } else if (a === 'jump') { if (hero.jump()) { sound.play('jump'); if (!wetAt(hero.pos)) fx.dust(hero.pos, 3, 0.4, 0.9); } } else if (a === 'dash') { if (hero.dash(view.yaw)) { sound.play('dash'); if (!hero.swim) fx.dust(hero.pos, 5, 0.5, 1.1); } }
    else if (a === 'guard') { if (hero.guard(foe())) sound.play('guard'); } else if (a === 'drink') { if (hero.drink()) { sound.play('drink'); number(hero.chest, '+45', 'heal'); fx.sparks(hero.chest, 16, '#9ff0a8', 5); } } else if (a === 'lock') { const L = awake(), n = L[lock ? L.indexOf(boss) + 1 : 0]; lock = Boolean(n); if (n) { boss = n; label(); } $('#lockBtn').textContent = lock ? '고정' : '자유'; say(lock ? `${boss.name}${(boss.name.charCodeAt(boss.name.length - 1) - 44032) % 28 ? '을' : '를'} 겨눈다` : '보는 쪽을 벤다', '', 0.9); } else if (SKILL.includes(a) && cast(a)) arts.run[art(a).id]();
  }

  // ---- 사람들 ----
  let chat = null; const hush = () => { chat = null; };
  folk = createFolk(scene, { ruins: () => ruins, swing }); folk.settle(here);
  const DIRS = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
  /** 아직 못 찾은 가까운 영약이 어디 있는지. */
  const rumor = () => { let best = null, far = 1e9; herbs.forEach((q, i) => { if (q.land !== here || picked_.has(`${here}${i}`)) return; const x = q.g.position.x - hero.pos.x, z = q.g.position.z - hero.pos.z, d = Math.hypot(x, z); if (d < far) { far = d; best = `영약은 ${DIRS[(Math.round(Math.atan2(x, -z) / 0.7854) + 8) % 8]}으로 ${Math.round(d / 10) * 10}m쯤 가면 있대요.`; } }); return best ?? '이 땅의 영약은 다 찾으셨네요.'; };
  const GIFT = {
    cook: () => { hero.hp = HERO.hp; hero.gourds = Math.min(9, hero.gourds + 2); sound.play('drink'); fx.sparks(hero.chest, 20, '#9ff0a8', 6); return ['체력이 다 찼다. 호리병 +2', rumor()]; }, smith: () => { edges++; sound.play('forge'); fx.sparks(hero.chest, 26, '#ffb347', 9); return [`무기를 벼렸다. 힘 +${edges * 10}%`]; },
    sage: () => { sages++; hero.qi = HERO.qi; sound.play('array'); fx.sparks(hero.chest, 26, '#a6efff', 8); return ['깨달음을 얻었다. 무공이 더 빨리 돌아온다']; }, diver: () => { hero.lung += 2; hero.breath = 1; sound.play('bubble'); fx.sparks(hero.chest, 20, '#9ff5dd', 7); return ['숨이 훨씬 길어졌다']; },
    ally: (n) => { folk.join(n); sound.play('win'); return [`${n.name}, 함께 싸운다`]; },
  };
  function talk() {
    const n = chat?.n ?? folk.near(hero.pos); if (!n) return; if (!chat) { const again = n.job !== 'folk' && !folk.has(n) && n.job !== 'ally'; chat = { n, i: 0, lines: again ? [n.job === 'cook' ? rumor() : { smith: '더는 벼릴 데가 없네. 가서 이기고 오게.', sage: '배운 것을 써 보거라.', diver: '숨이 차면 올라와. 욕심내지 말고.' }[n.job]] : n.lines, again }; } else chat.i++;
    if (chat.i >= chat.lines.length) { chat = null; return; } sound.play('talk'); if (chat.i === chat.lines.length - 1 && GIFT[n.job] && !chat.again) { folk.spent.add(folk.key(n)); const [text, more] = GIFT[n.job](n); say(text, 'gold', 2.2); if (more) chat.lines = [...chat.lines, more]; chat.again = true; }
  }
  const chatter = () => { if (chat && (mode !== 'fight' || trip || hero.dead || (chat.n !== folk.ally && Math.hypot(chat.n.x - hero.pos.x, chat.n.z - hero.pos.z) > 8))) chat = null; const n = mode === 'fight' && !trip && !hero.dead && !menu ? chat?.n ?? folk.near(hero.pos) : null; css('tk', E.talk, 'visibility', n ? 'visible' : 'hidden'); if (!n) return; css('tkn', E.talk.children[0], 'text', n.name); css('tkl', E.talk.children[1], 'text', chat ? chat.lines[chat.i] : ''); css('tkg', E.talk.children[2], 'text', chat ? (chat.i < chat.lines.length - 1 ? '다음' : '닫기') : '말 걸기'); };

  // ---- 판의 흐름 ----
  let from = 'fight';
  const set = (m) => { mode = m; root.dataset.state = m; input.live = m === 'fight' || m === 'intro'; if (!input.live) { input.drop(); if (document.pointerLockElement) { input.locked = false; document.exitPointerLock(); } } };
  const open = (m) => { from = mode; set(m); net.tell(0, report, true); if (m === 'pause') sound.hold(true); $('#resume')?.focus?.({ preventScroll: true }); }, resume = () => { sound.hold(false); if (net.party && elder(here)) { stamp(); orderN = -1; from = 'fight'; } set(from === 'intro' ? 'intro' : 'fight'); };
  const place = () => { const [x, z] = LANDS[here].start; hero.pos.set(x, groundAt(x, z), z); }, next = (d) => ORDER[(ORDER.indexOf(here) + d + ORDER.length) % ORDER.length];
  let trip = null; const begin = (skip = false) => { const lead = net.party ? elder() : null; if (lead && known(LANDS, lead.s.land)) here !== lead.s.land && settle(lead.s.land); rule = known(LEVELS, lead?.s.level ?? '') ?? LEVELS[level]; luck = rule.luck; down = 0; helped = false; boons = edges = sages = zeal = 0; hero.lung = 1; folk.fresh(); hush(); picked_.clear(); hero.swift = 1; chief = ''; fold(); arts.clear(); face(here); stamp(); fresh(); trip = null; root.dataset.roam = ''; $('#veil').className = ''; sound.start(); sound.hold(false); fx.clear(); ruins.reset(); world.heal(); $('#lockBtn').textContent = '고정'; wrecked = 0; view.keep = 8.5; jobs.length = 0; hero.reset(); place(); boss.reset(rule.power, rule.pace); world.uRage.value = 0; elapsed = parries = taken = combo = 0; view.yaw = 0; view.pitch = 0.12; intro = 0; lock = true; if (lead) { key = ''; pack = []; show(); hero.pos.x += rnd(5, -5); set('fight'); say('동료의 싸움에 끼어든다', 'gold', 1.6); return; } set('intro'); boss.start(); sound.heat(0); if (skip) intro = 1.9; };
  /** 산을 넘는다: 화면이 먹으로 덮이는 사이에 땅이 바뀐다. dir 1이면 해 뜨는 쪽, -1이면 지는 쪽. */
  const cross = (dir) => { if (trip) return; const id = next(dir); trip = { t: 0, id, x: hero.pos.x, z: hero.pos.z, done: false }; sound.play('cross'); sound.heat(0); $('#veil b').textContent = LANDS[id].name; $('#veil span').textContent = LANDS[id].line; $('#veil').className = 'on'; };
  const arrive = () => {
    const fly = hero.fly, L = rule, id = trip.id;
    // 싸우던 이는 따라오지 않고 제자리로 돌아간다. 입힌 상처는 남아 있어서 돌아오면 이어서 싸운다.
    for (const b of awake()) wounds[b.id] = b.hp;
    fx.clear(); arts.clear(); fold(); jobs.length = 0; hit = struck = null; ruins.reset(); world.heal(); settle(id); hero.reset(); elapsed = parries = taken = wrecked = combo = 0; world.uRage.value = 0;
    if (dead.size === ORDER.length) dead.clear(); const home = all[id]; home.reset(L.power, L.pace); home.cold = 0; home.puppet = null; luck = rule.luck; chief = ''; stamp(); fresh(); if (net.party && elder(id)) { key = ''; pack = []; dozing = null; } else if (dead.has(id)) { home.alive = false; pack = []; dozing = null; } else { home.hp = wounds[id] ?? home.max; pack = [home]; dozing = home; }
    boss = home; show(); label(); const x = -Math.sign(trip.x || 1) * PASS[0][0] * 300, z = PASS[0][1] * 300; hero.pos.set(x, groundAt(x, z) + (fly ? 9 : 0), z); hero.fly = fly; hero.ground = !fly; hush(); folk.beside(hero); view.yaw = hero.yaw = Math.atan2(x, z); view.pitch = -0.12; view.pos.set(x * 1.05, hero.pos.y + 4, z * 1.05); lock = false; $('#lockBtn').textContent = '자유'; store.set('foe', id);
  };
  // ---- 싸움터 밖 ----
  const FAR = 200; let alone = 0, boons = 0, edges = 0, sages = 0; const herbs = Array.from({ length: 5 }, () => { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.45, 0.6) })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: fx.glow, color: '#ffc65a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })), ray = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.3, 70, 10, 1, true).translate(0, 35, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying float u; void main() { u = position.y / 70.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float u; void main() { gl_FragColor = vec4(vec3(1.0, 0.72, 0.28) * pow(1.0 - u, 1.6) * 0.34, 1.0); }' })); halo.scale.setScalar(6); g.add(core, halo, ray); g.visible = false; scene.add(g); return { g, core, land: '', got: false }; }), picked_ = new Set();
  /** 멀리 있는 영약: 찾아서 닿으면 그 판 내내 힘이 세진다. */
  const forage = (dt) => { if (herbs[0].land !== here) herbs.forEach((q, i) => { const [x, z] = LANDS[here].boons[i] ?? deepSpot(here), y = groundAt(x, z); q.land = here; q.g.position.set(x, y + (i === 0 || i === 1 ? 2 : Math.max(2, waterAt(x, z) > -50 && i === 2 ? POND.water - y + 1.6 : 2)), z); if (i === 0) { q.g.position.x += 4.5; q.g.position.y = groundAt(x + 4.5, z) + 2; } });
    herbs.forEach((q, i) => { const id = `${here}${i}`; q.g.visible = mode !== 'title' && !picked_.has(id); if (!q.g.visible) return; q.core.rotation.y += dt * 1.5; if (mode === 'fight' && !hero.dead && hero.chest.distanceTo(q.g.position) < 3.6) { picked_.add(id); boons++; hero.hp = HERO.hp; hero.qi = HERO.qi; hero.gourds = Math.min(9, hero.gourds + 1); sound.play('win'); fx.flash(q.g.position, '#ffd98a', 12, 0.5); fx.sparks(q.g.position, 30, '#ffe2a0', 9); say(`영약을 얻었다. 힘 +${boons * 8}%`, 'gold', 2.4); } }); };
  /** 멀리 떠나면 보스가 제자리로 돌아가 잔다. 입힌 상처는 남는다. */
  const settleDown = (dt) => { const r = Math.hypot(hero.pos.x, hero.pos.z), up = awake().length > 0; hero.swift = damp(hero.swift, up && r < ARENA + 25 ? 1 : 1.9, 1.6, dt); if (!up || chief || trip || r < FAR || inside().some((m) => Math.hypot(m.h.pos.x, m.h.pos.z) < FAR)) { alone = 0; return; } alone += dt; if (alone < 1.5) return; const b = boss, hp = b.hp; own(b, () => b.reset(rule.power, rule.pace)); b.hp = hp; b.beat = (b.beat ?? 0) + 1; dozing = b; lock = false; $('#lockBtn').textContent = '자유'; world.uRage.value = 0; sound.heat(0); fx.unmark?.(); say('상대가 제자리로 돌아갔다', '', 1.8); };
  /** 다가가면 깨어난다. */
  const rouse = () => { const b = dozing; dozing = null; own(b, () => b.start()); b.t = 0; sound.heat(1); boss = b; label(); lock = true; $('#lockBtn').textContent = '고정'; };
  const stroll = () => { fold(); hero.dead = false; hero.hp = HERO.hp; hero.gourds = HERO.gourds; lock = false; $('#lockBtn').textContent = '자유'; world.uRage.value = 0; set('fight'); say('빛기둥마다 영약이 있다', '', 2.4); };
  const time = (s) => `${Math.floor(s / 60)}분 ${String(Math.floor(s % 60)).padStart(2, '0')}초`;
  const bestKey = () => `best.${boss.id === 'cheon' ? '' : `${boss.id}.`}${level}`;
  function finish(won) {
    fold(); $('#next').hidden = $('#roam').hidden = !won; $('#next').textContent = `${LANDS[next(1)].name}로 넘어가기`; $('#again').className = won ? 'plain' : 'go'; if (won) { const b = store.get('beaten', []); if (!b.includes(boss.id)) store.set('beaten', [...b, boss.id]); }
    set(won ? 'win' : 'lose'); const best = store.get(bestKey(), null); if (won) { if (!best || elapsed < best) store.set(bestKey(), elapsed); sound.play('win'); }
    $('#endTitle').textContent = won ? boss.lines.won : '쓰러졌다'; $('#endLine').textContent = won ? dead.size === ORDER.length ? '다섯 땅을 모두 잠재웠습니다.' : (!best || elapsed < best ? '가장 빠른 기록입니다.' : `가장 빠른 기록은 ${time(best)}입니다.`) : `${boss.lines.left} ${Math.ceil((boss.hp / boss.max) * 100)}% 남았습니다.`;
    $('#endStats').innerHTML = [['경지', LEVELS[level].name], ['시간', time(elapsed)], ['받아치기', `${parries}번`], ['부순 것', `${wrecked}개`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  }
  const levels = () => { for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === level)); };
  for (const b of document.querySelectorAll('[data-level]')) b.addEventListener('click', () => { level = b.dataset.level; store.set('level', level); levels(); }); levels();
  $('#start').addEventListener('click', () => { net.party = false; begin(); }); $('#party').addEventListener('click', () => { if (net.others().length >= CREW) { partyLabel(); return; } net.party = true; begin(); }); $('#again').addEventListener('click', () => begin(true)); $('#next').addEventListener('click', () => { const id = next(1); if (!elder()) face(id); begin(); }); $('#roam').addEventListener('click', stroll); for (const b of document.querySelectorAll('button[data-foe]')) b.addEventListener('click', () => face(b.dataset.foe)); $('#resume').addEventListener('click', resume); $('#mute').addEventListener('click', () => act('mute')); for (const b of document.querySelectorAll('.toTitle')) b.addEventListener('click', () => { net.party = false; net.tell(0, report, true); for (const m of mates) { m.id = ''; m.near = false; m.h.show(false); } sound.hold(false); sound.heat(0); fold(); arts.clear(); trip = null; $('#veil').className = ''; root.dataset.roam = ''; fx.clear(); ruins.reset(); world.heal(); hero.reset(); face(here); place(); world.uRage.value = 0; set('title'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'fight' || mode === 'intro')) open('pause'); });

  // ---- 보는 눈 ----
  function camera(dt, real) {
    if (mode === 'title' || !hero) { const a = clock * 0.05, w = innerWidth / innerHeight; const lake = here === 'yong'; cam.position.set(Math.sin(a) * 3 + 4, lake ? 3 : 2.6, lake ? 47 : 51.5); view.look.set(w > 1 ? -5.5 : 0, w > 1 ? (lake ? 7 : 9.5) : lake ? 4 : 6, 10); cam.lookAt(view.look); view.pos.copy(cam.position); return; }
    if (mode === 'intro') { const k = smooth(0.2, 3.1, intro), a = lerp(0.55, 0, k); tmp.set(Math.sin(a) * lerp(20, 1, k), lerp(4, 2.2, k), lerp(24, hero.pos.z + 6.6, k)); cam.position.copy(tmp); view.look.set(0, lerp(boss.eye ? 9 : 16, 6.5, k), 0); if (boss.thin) view.look.lerp(boss.pos, smooth(0.5, 1.3, intro) * 0.8); shaken(real); cam.lookAt(view.look); view.pos.copy(cam.position); view.yaw = 0; return; }
    view.yaw -= input.look.x; view.pitch = clamp(view.pitch - input.look.y, -0.45, 0.85); input.look.x = input.look.y = 0; const dx = boss.pos.x - hero.pos.x, dz = boss.pos.z - hero.pos.z, d = Math.hypot(dx, dz), idle = performance.now() / 1000 - input.lookedAt;
    const high = boss.thin ? boss.pos.y + 1.5 : 0; if (lock && boss.alive && idle > 0.7 && d > (boss.thin ? 5 : boss.buried ? 9 : 1)) { view.yaw += wrap(Math.atan2(-dx, -dz) - view.yaw) * (1 - Math.exp(-4.2 * dt)); view.pitch = damp(view.pitch, clamp((boss.thin ? 1.4 : 1) * Math.atan2(boss.thin ? high - hero.pos.y - 2 : Math.max(boss.pos.y, 0) * 0.7 + (boss.buried ? 5 : boss.eye ?? 11) - hero.pos.y * 0.95, d) * 0.62, -0.42, boss.thin ? 0.66 : 0.33), 3, dt); }
    const tall = innerHeight > innerWidth, dist = (tall ? 8.4 : 6.4) + (hero.fly ? 1.6 : 0) + (view.cine = damp(view.cine ?? 0, ults.active ? 1 : 0, ults.active ? 5 : 3, dt)) * (tall ? 13 : 10) + (boss.thin ? 1 + 3.2 * smooth(10, 26, boss.pos.y - hero.pos.y) : ((view.keep ?? 8.5) - 8.5) * 0.7 + clamp((14 - d) * 0.14, 0, 1.4)), pt = lerp(view.pitch, lock && boss.alive ? clamp(Math.atan2(boss.aim(tmp2).y + 9 - hero.pos.y, d + 12), 0.05, 0.6) * (tall ? 0.62 : 0.4) : view.pitch, view.cine), cp = Math.cos(pt), fxv = tmp.set(-Math.sin(view.yaw) * cp, Math.sin(pt), -Math.cos(view.yaw) * cp);
    view.look.set(hero.pos.x, hero.pos.y - clamp(hero.pos.y, 0, 3) * 0.15 + (hero.swim ? 1.7 : 2.15), hero.pos.z); const px = view.look.x - fxv.x * dist + Math.cos(view.yaw) * 0.9, pz = view.look.z - fxv.z * dist - Math.sin(view.yaw) * 0.9, py = Math.max(groundAt(px, pz) + 0.55 + view.cine * 2.6, view.look.y - fxv.y * dist);
    const k = 1 - Math.exp(-16 * dt); view.pos.x = lerp(view.pos.x, px, k); view.pos.z = lerp(view.pos.z, pz, k); view.pos.y = lerp(view.pos.y, py, 1 - Math.exp(-10 * dt));
    // (시점이 장승의 몸속에 들어가지 않게 밀어낸다)
    const keep = boss.thin ? 0 : view.keep = damp(view.keep ?? 8.5, boss.far || (boss.state === 'move' && boss.move === 'leap') ? 17 : 8.5, boss.far || boss.move === 'leap' ? 5 : 1.6, dt);
    for (const b of pack) { if (b.thin) continue; const kp = b === boss ? keep : 8.5, ox = view.pos.x - b.pos.x, oz = view.pos.z - b.pos.z, od = Math.hypot(ox, oz) || 1; if (od < kp && view.pos.y > b.pos.y - 2 && view.pos.y < b.pos.y + 26) { view.pos.x = b.pos.x + (ox / od) * kp; view.pos.z = b.pos.z + (oz / od) * kp; } }
    { const sea = waterAt(view.pos.x, view.pos.z); if (sea > -50 && sea - groundAt(view.pos.x, view.pos.z) > 0.8) view.pos.y = hero.under ? Math.min(view.pos.y, sea - 0.45) : Math.max(view.pos.y, sea + 0.4); view.pos.y = Math.max(view.pos.y, groundAt(view.pos.x, view.pos.z) + 0.4); }
    // (비탈이 시점을 밀어 올리면 그만큼 굽어본다)
    { const up = Math.max(0, view.pos.y - (hero.pos.y + 2.15 - fxv.y * dist)); if (up > 0.3 && view.cine < 0.05) { fxv.y -= Math.min(0.55, ((up - 0.3) / dist) * 0.8); fxv.normalize(); } }
    cam.position.copy(view.pos); view.look.copy(cam.position).add(fxv.multiplyScalar(20)); shaken(real); cam.lookAt(view.look);
    if (hero.dead || mode === 'won') cam.fov = damp(cam.fov, base * 0.86, 1.5, real); else cam.fov = damp(cam.fov, base * (hero.dashT > 0 ? 1.1 : 1), 9, real); cam.updateProjectionMatrix();
  }
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shaken = (dt) => { shakeA = Math.max(0, shakeA - dt * 1.9); const s = shakeA * shakeA * (calm ? 0.1 : 0.42), t = performance.now() * 0.001; cam.position.x += Math.sin(t * 71) * s; cam.position.y += Math.sin(t * 83 + 1) * s * 0.8; view.look.x += Math.sin(t * 63 + 2) * s * 0.6; };
  let base = 60; const size = () => { const w = innerWidth, h = innerHeight; gl.setPixelRatio(ratio); gl.setSize(w, h, false); post.size(Math.round(w * ratio), Math.round(h * ratio)); cam.aspect = w / h; base = w > h ? 60 : 74; cam.fov = base; cam.updateProjectionMatrix(); fx.uH.value = (h * ratio) / (2 * Math.tan((base * Math.PI) / 360)); }; addEventListener('resize', size); size();

  // ---- 막대와 단추 ----
  const E = { hp: $('#hp i'), hp2: $('#hp s'), qi: $('#qi i'), dash: [...document.querySelectorAll('#dashes i')], gourd: $('#gourds'), bhp: $('#bhp i'), bhp2: $('#bhp s'), poise: $('#poise i'), combo: $('#combo'), air: $('#air'), talk: $('#talk'), airI: $('#air i'), ways: [...document.querySelectorAll('#ways span')], mates: [...document.querySelectorAll('#mates div')], btn: Object.fromEntries([...document.querySelectorAll('[data-act]')].map((b) => [b.dataset.act, b])) }; let ghost = 1, bghost = 1; const seen = {};
  const css = (k, el, prop, val) => { if (seen[k] !== val) { seen[k] = val; if (prop === 'text') el.textContent = val; else if (prop === 'dim' || prop === 'cool') el.classList.toggle(prop, val); else el.style.setProperty(prop, val); } };
  /** 고개를 가리키는 이정표: 거닐 때나 산자락에 가까울 때 보인다. */
  function ways() { const show = mode === 'fight' && !trip && note <= 0 && !ults.active && (!awake().length || elapsed < 9 || Math.hypot(hero.pos.x, hero.pos.z) > 84); PASS.forEach(([px, pz], i) => { const el = E.ways[i], x = px * CROSS - hero.pos.x, z = pz * CROSS - hero.pos.z, a = wrap(Math.atan2(-x, -z) - view.yaw), half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), k = clamp(-a / half, -1, 1); css(`w${i}`, el, 'visibility', show ? 'visible' : 'hidden'); if (!show) return; css(`wt${i}`, el, 'text', `${Math.abs(k) < 1 ? '▲' : k > 0 ? '▶' : '◀'} ${LANDS[next(i ? -1 : 1)].name} ${Math.round(Math.hypot(x, z) / 5) * 5}m`); css(`wl${i}`, el, 'left', `clamp(82px, ${(50 + k * 50).toFixed(1)}%, calc(100% - 82px))`); }); }
  function hud(dt) {
    for (let i = 0; i < CREW - 1; i++) { const m = mates[i], el = E.mates[i], up = Boolean(net.party && m?.id); css(`mv${i}`, el, 'display', up ? 'grid' : 'none'); if (!up) continue; css(`mn${i}`, el.children[0], 'text', m.near ? (m.h.dead ? `${m.dye.name} (쓰러짐)` : m.dye.name) : `${m.dye.name} (${known(LANDS, m.s.land)?.name ?? '다른 땅'})`); css(`mh${i}`, el.children[1].firstChild, 'width', `${m.s.hp}%`); }
   
    const lift = hero.fly || hero.swim, how = `${hero.fly}${hero.swim}`; if (seen.fly !== how) { seen.fly = how; root.dataset.fly = lift ? '1' : ''; root.dataset.swim = hero.swim ? '1' : ''; $('.jump span').textContent = lift ? '상승' : '도약'; $('.sink span').textContent = hero.swim ? '잠수' : '하강'; $('.fly span').textContent = hero.fly ? '내리기' : '비행'; }
    css('airv', E.air, 'visibility', hero.breath < 0.995 ? 'visible' : 'hidden'); css('airw', E.airI, 'width', `${(hero.breath * 100).toFixed(0)}%`); ways(); chatter();
    const hp = hero.hp / HERO.hp, bh = boss.hp / boss.max; ghost = Math.max(hp, damp(ghost, hp, 3, dt)); bghost = Math.max(bh, damp(bghost, bh, 2.5, dt)); const pc = (x) => `${(x * 100).toFixed(1)}%`;
    css('hp', E.hp, 'width', pc(hp)); css('hp2', E.hp2, 'width', pc(ghost)); css('qi', E.qi, 'width', pc(hero.qi / HERO.qi)); E.dash.forEach((e, i) => css(`d${i}`, e, '--k', clamp(hero.dashes - i).toFixed(2))); css('g', E.gourd, 'text', String(hero.gourds)); css('bh', E.bhp, 'width', pc(bh)); css('bh2', E.bhp2, 'width', pc(bghost)); css('po', E.poise, 'width', pc(boss.poise / boss.tough));
    for (const n of SKILL) { const A = art(n); css(`c${n}`, E.btn[n], '--cd', clamp(hero.cd[n] / wait(n)).toFixed(3)); css(`t${n}`, E.btn[n].querySelector('em'), 'text', hero.cd[n] > 0 ? String(Math.ceil(hero.cd[n])) : ''); css(`k${n}`, E.btn[n], 'cool', hero.cd[n] > 0); css(`q${n}`, E.btn[n], 'dim', hero.qi < A.qi); } css('ul', E.btn.ult, '--cd', (1 - zeal / 100).toFixed(2)); if (seen.full !== (zeal >= 100)) { seen.full = zeal >= 100; E.btn.ult.classList.toggle('full', seen.full); } css('cg', E.btn.guard, '--cd', (hero.cd.guard / 1.25).toFixed(2)); css('gd', E.btn.drink, 'dim', hero.gourds < 1);
    if (mode === 'fight' && seen.roam !== !awake().length) { seen.roam = !awake().length; root.dataset.roam = seen.roam ? '1' : ''; } if (seen.boss !== boss) { seen.boss = boss; bghost = bh; }
    comboT -= dt; if (comboT <= 0) combo = 0; css('co', E.combo, 'text', combo > 4 ? `${combo} 연타` : ''); note -= dt; if (note <= 0 && $('#say').className) $('#say').className = '';
  }

  // ---- 한 걸음 ----
  const pond = (p) => { const x = p.x - POND.x, z = p.z - POND.z, d = Math.hypot(x, z) || 1, R = POND.r + 7, r = Math.hypot(p.x, p.z); if (p.y < 4 && d < R) { p.x = POND.x + (x / d) * R; p.z = POND.z + (z / d) * R; } if (r > ARENA - 5) { p.x *= (ARENA - 5) / r; p.z *= (ARENA - 5) / r; } };
  let bub = 0, gasp = 0; function step(dt, real) {
    if (trip) { trip.t += real; if (!trip.done && trip.t > 0.75) { trip.done = true; arrive(); } if (trip.t > 2.5) { $('#veil').className = ''; trip = null; } }
    clock += dt; forage(dt); if (net.party) { greet(dt); if (mode === 'intro' || mode === 'fight' || mode === 'won') { if (!trip || trip.done) confer(); recover(dt); } } else recover(dt); if (mode === 'title') { folk.update(dt, clock, hero, boss, false, null, true); boss.update(dt, hero, clock); hero.update(dt, { x: 0, y: 0 }, 0, boss.pos, clock); } else if (mode === 'pause') return; else {
      if (mode === 'intro') { intro += dt; if (intro > 3.3) { set('fight'); if (boss.state === 'wake') { boss.t = 9; } boss.wake = 1; sound.heat(1); view.pitch = 0.18; say('싸워라', 'red', 1); } } if (mode === 'fight') { if (awake().length) elapsed += dt; const far = Math.hypot(hero.pos.x, hero.pos.z); if (dozing && !trip && (far < (dozing.thin ? 92 : 74) || (hero.fly && far < 96) || inside().some((m) => Math.hypot(m.h.pos.x, m.h.pos.z) < 74))) rouse(); settleDown(dt); if (!trip && far > CROSS) cross(hero.pos.x > 0 ? 1 : -1); if (input.firing && hero.cutT <= 0.08) hero.attack(near() ?? foe()); }
      for (const j of [...jobs]) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.f(); }
      const m = mode === 'fight' && !(trip && !trip.done) ? input.read() : { x: 0, y: 0 }; hero.update(dt, m, view.yaw, boss.pos, clock, mode === 'fight' ? input.lift() : 0); if (hero.dashT > 0 && hero.alt < 2.5) wreck(hero.pos.x, hero.pos.z, 0.7, 1); for (const b of [...pack]) {
        b.cold = Math.max(0, (b.cold ?? 0) - dt); if (b.cold > 0 && b.alive && Math.random() < 0.5) { const p = b.aim(tmp2); fx.emit({ x: p.x + rnd(4, -4), y: p.y + rnd(6, -6), z: p.z + rnd(4, -4) }, tmp.set(0, -1.5, 0), { life: 0.7, size: 0.8, color: '#bff0ff' }); }
        own(b, () => b.update(b.cold > 0 ? dt * 0.55 : dt, net.party ? quarry(prey) : hero, clock, hero)); if (!b.thin) pond(b.pos);
      } settleDead(); arts.update(dt, clock); folk.update(dt, clock, hero, boss, awake().length > 0, chat?.n ?? null, false); world.uRage.value = damp(world.uRage.value, awake().some((b) => b.phase === 2) ? 1 : 0, 1.2, dt);
      if (mode === 'won' || mode === 'lost') { after += real; if (after > (mode === 'won' ? 6.2 : 2.6)) finish(mode === 'won'); }
    }
    if (hero.under && !hero.dead) { bub -= dt; if (bub < 0) { bub = rnd(0.5, 0.18); if (Math.random() < 0.3) sound.play('bubble'); for (let i = 0; i < 3; i++) fx.emit({ x: hero.chest.x + rnd(0.3, -0.3), y: hero.chest.y + 0.3, z: hero.chest.z + rnd(0.3, -0.3) }, tmp.set(rnd(0.5, -0.5), rnd(3, 1.6), rnd(0.5, -0.5)), { life: rnd(1.6, 0.8), size: rnd(0.34, 0.14), color: '#d8fff6', alpha: 0.8, drag: 0.3 }); } gasp -= dt; if (hero.breath < 0.22 && gasp < 0) { gasp = 5; say('숨이 모자라다. 올라가라', 'red', 1.4); } }
    world.water.update(clock, dt, mode === 'title' ? cam.position : hero.pos, world.deep, mode === 'fight' ? hero.chest : null);
    fx.update(dt, clock, hero); fx.flair.update(dt, cam); zoomA = Math.max(0, zoomA - real * 1.8); ruins.update(dt, mode === 'title' ? cam.position : hero.pos); if (mode === 'fight') wade(dt);
  }
  world.water.got = (p) => { hero.breath = 1; hero.qi = Math.min(HERO.qi, hero.qi + 30); hero.hp = Math.min(HERO.hp, hero.hp + 10); sound.play('drink'); fx.sparks(p, 18, '#9ff5dd', 6, 0.4); number(hero.chest, '물구슬: 숨과 내공', 'heal'); };
  const paint = () => { post.U.deep.value = world.deep; post.U.time.value = clock % 100; post.U.zoom.value = calm ? 0 : zoomA; post.U.ink.value = damp(post.U.ink.value, ults.active ? 0.62 : 0, 5, 0.016); if (!calm) fx.flair.screen(cam, post.U.sh.value); { tmp.set(0.62, 0.5, -0.9).multiplyScalar(900).add(cam.position).project(cam); const front = tmp.z < 1, off = Math.max(Math.abs(tmp.x), Math.abs(tmp.y)); post.sun.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5); post.U.sunK.value = front ? 0.75 * smooth(2.1, 0.9, off) * (1 - world.deep) * (1 - world.uRage.value * 0.5) : 0; } post.render(scene, cam); };
  let last = performance.now(), slowFrames = 0, frames = 0, sum = 0;
  function frame(now) {
    requestAnimationFrame(frame); const ms = now - last, real = Math.min(0.05, ms / 1000); last = now; if (q.has('manual')) return;
    let dt = real; if (inside().length) { slowT = stop = 0; } else { if (menu) dt *= 0.18; if (slowT > 0) { slowT -= real; dt *= slow; } if (stop > 0) { stop -= real; dt = 0; } } step(dt, real); net.tell(real, report); camera(dt, real); world.update(clock, dt, hero.pos, cam.position, boss.pos); hud(real); paint();
    // 느린 기기에서는 해상도를 조금씩 낮춘다
    if (ms < 200) { sum += ms; if (++frames >= 50) { const avg = sum / frames; frames = sum = 0; if (avg > 24 && post.on) { post.on = false; size(); } else if (avg > 24 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.85); slowFrames++; size(); if (slowFrames === 3 && phone) { if (fx.flair.lamp) fx.flair.lamp.visible = false; gl.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; if (o.isDirectionalLight) o.castShadow = false; }); } } } }
  }
  hero.update(0.016, { x: 0, y: 0 }, 0, boss.pos, 0); face(boss.id); place(); if (armOf(store.get('arm', 'sword')).id !== 'sword') hero.wield(store.get('arm')); wear(); set('title'); root.dataset.ready = '1';
  if (q.has('manual') || q.has('debug')) window.game = { ults, ULTS, get zeal() { return zeal; }, set zeal(v) { zeal = v; }, folk, arsenal, ARMS, wield, talk, get chat() { return chat; }, get edges() { return edges; }, get sages() { return sages; }, net, mates, report, get chief() { return chief; }, get key() { return key; }, get rule() { return rule; }, set luck(v) { luck = v; }, get luck() { return luck; },  get info() { return post.on ? post.info : gl.info.render; }, get ruins() { return ruins; }, arts, wear, picked, cross, stroll, post, POND, waterAt, get here() { return here; }, get trip() { return trip; }, get asleep() { return Boolean(dozing); }, get pack() { return pack; }, get dead() { return [...dead]; }, own, get lock() { return lock; }, get menu() { return menu; }, herbs, get boons() { return boons; }, paint, all, groundAt, hero, get boss() { return boss; }, face, step, camera, act, begin, input, cam, view, fx, world, hud, finish, get mode() { return mode; }, get elapsed() { return elapsed; }, get parries() { return parries; }, set level(l) { level = l; }, draw() { camera(0.016, 0.016); world.update(clock, 0.016, hero.pos, cam.position, boss.pos); hud(0.016); paint(); } };
  requestAnimationFrame(frame);
}
try { boot(); } catch (e) { console.error(e); document.documentElement.dataset.state = 'error'; }
