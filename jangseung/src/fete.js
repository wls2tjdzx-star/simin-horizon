// 놀거리 셋 더: 흥부 박 타기, 도깨비방망이로 거인 되기, 널뛰기.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, damp, lerp, wrap, yawTo, rnd, groundAt, toon, outline } from './util.js';
import { meld, loft, ball, cyl, cone, many } from './bestiary.js';
import { GANGS } from './mobs.js';
import { PLAN } from './wilds.js';

const PI = Math.PI, BIG = 5, LONG = 25, FALL = 24, V = () => new THREE.Vector3(), $ = (s) => document.querySelector(s);
/** 널뛰기에서 이 시간(초) 안에 누르면 딱 맞은 것, 괜찮은 것. */
const SHARP = 0.11, FAIR = 0.26;

/** on: { hero, revel, calm(), away(), smash(x, z, r, power, y), smite(x, y, z, r, dmg), foes(x, z), feast(), high(m), … } */
export function createFete(scene, on) {
  const H = on.hero, mat = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), P = V(), box = $('#tug'), bar = $('#tug s'), note = $('#tug span'); let site = null, from = null; const told = new Set();
  const part = (geo, into, line = 0.014) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (line) outline(m, line); into.add(m); return m; };
  const board = (phase, k, w) => { box.hidden = false; box.dataset.phase = phase; bar.style.width = `${clamp(k) * 100}%`; if (note.textContent !== w) note.textContent = w; };

  // ==== 거인 되기 ====
  const club = (() => { const g = new THREE.Group(); part(meld([[loft([[0, 0.12, 0, 0.035], [0, -0.2, 0, 0.04], [0, -0.5, 0, 0.09], [0, -0.9, 0, 0.135], [0, -1.15, 0, 0.12], [0, -1.24, 0, 0.05]], 10, 3), (p, n, o) => o.set(p.y > -0.16 ? '#c8302c' : '#6a4426')], ...many(20, (i) => { const a = i * 2.4, y = -0.5 - (i % 5) * 0.15, r = 0.09 + (i % 5) * 0.012; return [cone(0.028, 0.09, 6), '#ffd24a', [Math.sin(a) * (r + 0.03), y, Math.cos(a) * (r + 0.03)], [Math.cos(a) * PI / 2, 0, -Math.sin(a) * PI / 2]]; })]), g, 0.008); return g; })();
  const giant = { t: 0, on: false, broke: 0, foot: 0 };
  const swell = () => { if (giant.on) return; on.revel.dismount(false); Object.assign(giant, { on: true, t: LONG, broke: 0, foot: 0, k: 1 }); H.fly = false; H.hold(club); on.sound('roar'); on.shake(1); on.buzz([60, 40, 160]); on.ring(H.chest, '#ffd24a'); on.dust(H.pos, 16); on.card('거인이 되었다!', '걸으면 다 부서지고, 공격하면 땅이 울린다'); };
  const shrink = (quiet) => { if (!giant.on) return; giant.on = false; box.hidden = true; H.hold(null); if (quiet) { H.big = 1; return; } on.sound('jet'); on.dust(H.pos, 16); on.ring(H.chest, '#ffd24a'); if (giant.broke) on.earn(Math.min(300, 40 + giant.broke * 4), Math.min(240, 30 + giant.broke * 2), H.chest); on.card('거인 소동 끝!', `${giant.broke}개를 부쉈다`); };
  /** 방망이를 내리친다. */
  const pound = () => { if (!giant.on || H.big < 2) return; const x = H.pos.x - Math.sin(H.yaw) * 7, z = H.pos.z - Math.cos(H.yaw) * 7, y = groundAt(x, z); giant.broke += on.smash(x, z, 7, 60, y + 1) + on.smash(x, z, 5, 60, y + 7); on.dig(x, z, 5); on.smite(x, y + 2, z, 11, 150); on.ring(P.set(x, y + 1, z), '#ffd24a'); on.dust(P, 12); on.shake(0.7); on.buzz(40); on.sound('slam'); };
  /** 뛰었다가 내려앉을 때. */
  const thud = (fall) => { if (!giant.on || H.big < 2 || fall > -7) return; giant.broke += on.smash(H.pos.x, H.pos.z, 9, 60, H.pos.y + 1); on.smite(H.pos.x, H.pos.y + 1, H.pos.z, 13, 170); on.ring(H.pos, '#ffd24a'); on.dust(H.pos, 14); on.shake(1); on.sound('boom'); };
  const loom = (dt) => {
    H.big = giant.on ? damp(H.big, BIG, 3.4, dt) : H.big > 1.01 ? damp(H.big, 1, 7, dt) : 1; if (!giant.on) return; if (on.away() || H.dead) { shrink(true); return; } if (H.fly) H.fly = false;
    if ((giant.t -= dt) <= 0) { shrink(); return; } H.qi = 100; if (giant.t < LONG - 2.4) board('gap', giant.t / LONG, `거인 ${Math.ceil(giant.t)}초 · 부순 것 ${giant.broke}`);
    const sp = Math.hypot(H.vel.x, H.vel.z); if (H.ground && sp > 2) { giant.foot += sp * dt; if (giant.foot > 5.5) { giant.foot = 0; on.shake(0.28); on.sound('thump'); on.dust(H.pos, 5); on.smite(H.pos.x, H.pos.y + 1, H.pos.z, 5, 70); } }
  };
  /** 지나가는 길에 있는 것은 부순다(부딪힘을 재기 바로 전에 부른다). */
  const plow = () => { if (H.big < 1.5) return; const r = 0.5 * H.big; for (let y = 1; y < 1.8 * H.big; y += 3) giant.broke += on.smash(H.pos.x, H.pos.z, r, 60, H.pos.y + y); };

  // ==== 박 타기 ====
  const rind = (p, n, o) => { const a = Math.atan2(p.x, p.z); o.set(Math.sin(a * 9) > 0.35 ? '#8fb04a' : '#c9d884'); if (p.y > 1.02) o.set('#a8bc5c'); };
  const half = (s) => { const g = new THREE.Group(); part(meld([[new THREE.SphereGeometry(1.3, 14, 14, s > 0 ? PI / 2 : -PI / 2, PI).scale(1, 0.88, 1), rind], [new THREE.CircleGeometry(1.22, 24).scale(1, 0.88, 1).rotateY(s > 0 ? -PI / 2 : PI / 2), '#fff3cf', [s * 0.012, 0, 0]], [new THREE.CircleGeometry(0.72, 20).scale(1, 0.88, 1).rotateY(s > 0 ? -PI / 2 : PI / 2), '#ffb84a', [s * 0.006, 0, 0]]]), g, 0.018); return g; };
  const gourds = [0, 1, 2].map((i) => { const g = new THREE.Group(), L = half(-1), R = half(1), stem = part(meld([[loft([[0, 1.1, 0, 0.1], [0.05, 1.4, 0.05, 0.07], [0.25, 1.6, 0.1, 0.05], [0.6, 1.5, 0.3, 0.04]], 7, 3), '#5c7a34'], ...many(3, (j) => [ball(0.34, 1, 0.12, 0.8), '#4f7a34', [0.3 + j * 0.28, 1.5 - j * 0.12, 0.1 + j * 0.2], [0.3, j, 0.2]])]), g); g.add(L, R); g.visible = false; scene.add(g); return { i, g, L, R, stem, x: 0, z: 0, y: 0, state: 'gone', t: 0, turn: i * 2.1 }; });
  let bag = [], opened = 0, saw = null, regrow = 0; const deal = () => { if (!opened) return 'club'; if (!bag.length) bag = ['gold', 'club', 'foes', 'sky', 'feast', 'gold', 'club'].sort(() => Math.random() - 0.5); return bag.pop(); };
  const begin = (q) => { on.revel.dismount(false); saw = { q, t: 0, n: 0 }; q.state = 'saw'; H.vel.set(0, 0, 0); };
  const spill = (q, kind) => {
    q.state = 'open'; q.t = 0; opened++; P.set(q.x, q.y + 1.3, q.z); on.sound('broken'); on.shake(0.5); on.buzz([30, 20, 80]); on.dust(P, 12); on.ring(P, kind === 'foes' ? '#ff5a3a' : '#ffd24a'); q.kind = kind;
    if (kind === 'club') swell(); else if (kind === 'gold') { for (let i = 0; i < 40; i++) on.coin(P); on.sound('win'); on.earn(260, 90, P); on.card('금은보화가 쏟아졌다!', '흥부가 부럽지 않다'); } else if (kind === 'foes') { on.foes(q.x, q.z); on.sound('roar'); on.card('아이고, 놀부 박이다!', '박에서 요괴가 튀어나왔다'); } else if (kind === 'sky') { H.vel.y = 40; H.ground = false; H.jumps = 1; on.sound('leap'); for (let i = 0; i < 14; i++) on.coin(P); on.earn(60, 30, P); on.card('펑! 하늘로 솟았다', '박 속에 바람이 꽉 차 있었다'); } else { on.feast(); on.card('잔칫상이 나왔다!', '배불리 먹고 기운이 펄펄 난다'); }
  };
  const patch = (dt, t) => {
    if (gourds.every((q) => q.state === 'gone') && site?.patch && (regrow -= dt) <= 0) for (const q of gourds) { const a = q.i * 2.094 + 0.4; q.x = site.patch.x + Math.sin(a) * 2.7; q.z = site.patch.z + Math.cos(a) * 2.7; q.y = groundAt(q.x, q.z); q.state = 'ripe'; q.t = 0; }
    if (saw) { const q = saw.q; saw.t += dt; if (H.dead || !on.calm() || Math.hypot(H.pos.x - q.x, H.pos.z - q.z) > 4.6) { q.state = 'ripe'; saw = null; if (!H.dead) on.say('박 타기를 멈췄다', '', 1.2); } else { H.face(q); H.safe = Math.max(H.safe, 0.1); if (saw.t > saw.n * 0.36) { saw.n++; H.pose(saw.n % 2 ? 'maul' : 'pound', 0.3); on.sound('rock'); on.buzz(15); on.sparks(P.set(q.x, q.y + 1.9, q.z), 4, '#fff3cf', 5); if (saw.n === 1) on.say('슬근슬근 톱질하세!', 'gold', 1.4); } if (saw.t > 1.75) { saw = null; spill(q, deal()); if (gourds.every((g) => g.state !== 'ripe')) regrow = 95; } } }
    for (const q of gourds) {
      const far = Math.hypot(q.x - H.pos.x, q.z - H.pos.z); q.g.visible = q.state !== 'gone' && !on.away() && far < 240; if (q.state === 'gone') continue; q.t += dt; const wob = q.state === 'saw' ? Math.sin(t * 42) * 0.05 : Math.sin(t * 1.6 + q.i) * 0.012, open = q.state === 'open' ? 1 - Math.exp(-q.t * 6) : 0, k = q.state === 'open' ? clamp((6 - q.t) / 0.6) : q.state === 'ripe' ? Math.min(1, 0.05 + q.t * 1.4) : 1;
      q.g.position.set(q.x, q.y + 1.06 * k, q.z); q.g.rotation.set(wob, q.turn, wob); q.g.scale.setScalar(Math.max(0.01, k)); q.L.rotation.z = open * 1.25; q.R.rotation.z = -open * 1.25; q.L.position.x = -open * 1.15; q.R.position.x = open * 1.15; q.L.position.y = q.R.position.y = -open * 0.2; q.stem.visible = !open; if (q.state === 'open' && q.t > 6) q.state = 'gone';
    }
  };

  // ==== 널뛰기 ====
  const pal = on.revel.figure({ ...GANGS.dok, skin: '#7fb0d8', belly: '#dff0ff', hair: '#2a1a14', top: ['#e86a9a', '#e86a9a', '#e86a9a'], low: '#f4d24a', trim: '#e8402e', arm: 'claw' }, 'neol', 1, 1.05), seat = new THREE.Group(), plank = new THREE.Group(), HALF = 2.5; part(meld([[cyl(0.42, 0.42, 1.3, 14), '#d8b45a', [0, 0.36, 0], [0, 0, PI / 2]], ...[-0.45, 0, 0.45].map((x) => [cyl(0.44, 0.44, 0.07, 14), '#8a5a2a', [x, 0.36, 0], [0, 0, PI / 2]])]), seat); part(meld([[new THREE.BoxGeometry(0.95, 0.12, 5.8), '#b87a42'], ...[-1, 1].map((s) => [new THREE.BoxGeometry(0.98, 0.13, 0.6), '#c8302c', [0, 0, s * 2.5]])]), plank); plank.position.y = 0.82; seat.add(plank); seat.visible = false; scene.add(seat);
  let jump = null, tilt = 0.25, peak = 0; const TIP = 0.25, air = (h) => 2 * Math.sqrt((2 * h) / FALL), high = (h, T, t) => { const v = Math.sqrt(2 * FALL * h); return Math.max(0, v * t - (FALL / 2) * t * t); };
  const hop = () => { if (giant.on) return; on.revel.dismount(false); jump = { who: 'pal', h: 2.4, t: 0, T: air(1.6), ph: 1.6, press: null, n: 0, top: 0, miss: 0 }; H.fly = false; on.sound('array'); H.vel.set(0, 0, 0); };
  const quit = (why) => { if (!jump) return; const top = Math.round(jump.top), rec = top > peak && jump.n > 1; jump = null; box.hidden = true; const s = Math.sin(seat.rotation.y), c = Math.cos(seat.rotation.y); H.pos.x += c * 1.6 + s * 0.6; H.pos.z += -s * 1.6 + c * 0.6; H.pos.y = groundAt(H.pos.x, H.pos.z) + 0.05; if (why) { on.sound('slam'); on.dust(H.pos, 10); on.shake(0.3); } if (rec) { peak = top; on.high(top); on.sound('win'); } if (top > 3) on.card(rec ? `새 기록 ${top}미터!` : `${top}미터까지 솟았다`, why || (rec ? '널뛰기 으뜸이다' : `지금까지 가장 높이 ${peak}미터`)); };
  const press = () => { if (!jump) return; if (jump.who === 'hero' && jump.press === null && jump.t > jump.T * 0.35) { jump.press = jump.T - jump.t; on.buzz(15); on.sound('jump'); } };
  const seesaw = (dt, t) => {
    const s = site?.neol, near = s && !on.away() && Math.hypot(s.x - H.pos.x, s.z - H.pos.z) < 230; seat.visible = pal.g.visible = Boolean(near); if (!near) { if (jump) quit(); return; }
    if (Math.hypot(s.x - H.pos.x, s.z - H.pos.z) < 22 + H.alt) on.bare(s.x, s.z, 3.6); const y0 = groundAt(s.x, s.z), sn = Math.sin(s.yaw), cs = Math.cos(s.yaw); seat.position.set(s.x, y0, s.z); seat.rotation.y = s.yaw; let me = 0, her = 0;
    if (jump) {
      const j = jump; if (!on.calm() || H.dead) { quit(); return; } j.leave = H.wish ? (j.leave ?? 0) + dt : 0; if (j.leave > 0.35) { quit(); return; } j.t += dt; const late = j.T + 0.09;
      if (j.who === 'hero') {
        me = high(j.h, j.T, Math.min(j.t, j.T)); const left = j.T - j.t; board(left < FAIR && j.press === null ? 'gap' : 'pull', j.t / j.T, left < FAIR && j.press === null ? '지금 눌러!' : `${me.toFixed(0)}미터 · ${j.n}번째 뜀`); H.pose('spread', 0.1);
        if (j.t >= (j.press === null ? late : j.T)) {
          const e = j.press; j.n++; if (e !== null && e < SHARP) { j.h = Math.min(120, j.h * 1.32 + 2.2); j.miss = 0; on.say('딱 맞았다!', 'gold', 0.8); on.sparks(H.chest, 14, '#ffe08a', 9); on.sound('win'); on.earn(6 + j.h * 0.7, 6, H.chest); } else if (e !== null && e < FAIR) { j.h = Math.min(120, j.h * 1.13 + 0.9); on.say('좋다!', '', 0.6); on.sound('hit'); on.earn(4 + j.h * 0.3, 3, H.chest); } else { j.h = Math.max(1.8, j.h * 0.55); j.miss++; on.say(e === null ? '늦었다!' : '너무 일렀다!', 'red', 0.8); on.sound('hurt'); if (j.miss > 2) { quit('엉덩방아를 찧었다'); return; } }
          on.shake(Math.min(0.6, 0.15 + j.h * 0.01)); on.dust({ x: s.x, y: y0 + 0.3, z: s.z }, 4); j.who = 'pal'; j.t = 0; j.ph = Math.min(5, 1.2 + j.h * 0.12); j.T = air(j.ph); }
      } else { her = high(j.ph, j.T, j.t); board('pull', 0, j.n ? `다음은 ${j.h.toFixed(0)}미터` : '내려앉을 때 공격 누르기 · 걸으면 내리기'); if (j.t >= j.T) { j.who = 'hero'; j.t = 0; j.T = air(j.h); j.press = null; j.top = Math.max(j.top, j.h); her = 0; on.sound(j.h > 14 ? 'leap' : 'jump'); on.shake(0.2); } }
      tilt = damp(tilt, j.who === 'hero' ? -TIP : TIP, 26, dt); const lift = 0.82 + Math.sin(tilt) * -HALF; H.pos.set(s.x + sn * HALF, y0 + Math.max(0.3, lift) + me, s.z + cs * HALF); H.vel.set(0, 0, 0); H.yaw = s.yaw; H.ground = me < 0.05; H.safe = Math.max(H.safe, 0.2);
    } else tilt = damp(tilt, -TIP, 6, dt);
    plank.rotation.x = tilt; const down = 0.88 + Math.sin(tilt) * HALF; pal.g.position.set(s.x - sn * HALF, y0 + Math.max(0.12, down) + her, s.z - cs * HALF); pal.g.rotation.y = s.yaw + PI; const w = jump ? (her > 0.1 ? 2.5 : 0.5) : 0.9 + Math.sin(t * 5) * 0.9; pal.arm.rotation.x = damp(pal.arm.rotation.x, w, 12, dt); pal.armL.rotation.x = damp(pal.armL.rotation.x, jump ? w : 0.1, 12, dt); pal.legs[0].rotation.x = pal.legs[1].rotation.x = damp(pal.legs[0].rotation.x, her > 0.3 ? 0.5 : 0, 10, dt);
  };

  // ==== 자리: 마을마다 범과 씨름판의 반대쪽 ====
  const place = () => { const r = on.revel.site; if (!r || r === from || saw || jump) return; from = r; const p = PLAN[on.here()].sites[r.i], s = r.i, apart = (x, z, d) => [r.cat, r.ring].every((q) => !q || Math.hypot(q.x - x, q.z - z) > d); site = { patch: on.revel.spot(p, 0.9 + s, 4.4, 20, (x, z) => apart(x, z, 11)), neol: null }; const a = site.patch; const n = on.revel.spot(p, 3.9 + s, 3.4, 18, (x, z) => apart(x, z, 10) && !(a && Math.hypot(a.x - x, a.z - z) < 10)); if (n) site.neol = { ...n, yaw: Math.atan2(n.x - p[0], n.z - p[1]) + PI / 2 }; for (const q of gourds) q.state = 'gone'; regrow = 0; };
  const hint = (k, q, d, w) => { if (q && !told.has(k) && Math.hypot(q.x - H.pos.x, q.z - H.pos.z) < d) { told.add(k); on.news([w, 'gold', 2.4]); } };
  const X = {
    get on() { return jump !== null; }, get busy() { return jump !== null || saw !== null; }, get site() { return site; }, get jump() { return jump; }, get giant() { return giant; }, gourds, seat, press, swell, shrink, pound, thud, plow, spill, stop: () => quit(), set peak(v) { peak = v; },
    near(p) {
      if (jump || saw || giant.on || on.away()) return null; for (const q of gourds) if (q.state === 'ripe' && q.t > 0.7 && Math.hypot(p.x - q.x, p.z - q.z) < 3.3 && Math.abs(p.y - q.y) < 3) return { name: '커다란 박', hint: () => '박 타기', use: () => begin(q) };
      if (site?.neol && seat.visible && Math.hypot(p.x - site.neol.x, p.z - site.neol.z) < 4.6 && Math.abs(p.y - seat.position.y) < 4) return { name: peak ? `널뛰기 · 기록 ${peak}미터` : '널뛰기', hint: () => '같이 뛰기', use: hop }; return null;
    },
    bodies: () => { const L = gourds.filter((q) => q.g.visible && q.state !== 'open').map((q) => [q.x, q.z, 1.2]); if (seat.visible && !jump) { const s = site.neol; for (const k of [-2.2, -1.1, 0, 1.1, 2.2]) L.push([s.x + Math.sin(s.yaw) * k, s.z + Math.cos(s.yaw) * k, 0.5]); } return L; },
    /** 지도에 찍을 곳: [x, z, 이름] */
    dens: () => (site ? [[site.patch, '박'], [site.neol, '널']].filter(([q]) => q).map(([q, n]) => [q.x, q.z, n]) : []),
    shift() { if (jump) { jump = null; box.hidden = true; } saw = null; site = from = null; for (const q of gourds) { q.state = 'gone'; q.g.visible = false; } seat.visible = pal.g.visible = false; }, reset() { X.shift(); shrink(true); opened = 0; bag = []; },
    update(dt, t, live) { if (live) place(); patch(dt, t); seesaw(dt, t); loom(dt); if (live) { hint('gourd', site?.patch, 26, '커다란 박이다. 타면 무엇이 나올까?'); hint('neol', site?.neol, 24, '널이 놓여 있다. 도깨비와 같이 뛸 수 있다'); } },
  }; return X;
}
