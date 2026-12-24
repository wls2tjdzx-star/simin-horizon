// 세상 곳곳의 일거리: 마을의 방(임무)과 종(곤 부르기), 길가의 궤짝·온천·돌개바람·돌탑·바위에 박힌 검.
// 자리는 땅마다 정해져 있고(같은 땅은 늘 같은 자리), 가까이 갈 때 짓는다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, rnd, groundAt, waterAt, toon, shape, outline } from './util.js';
import { ORG, PLAN } from './wilds.js';
import { fuse, cyl, ball, box } from './folk.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), lit = (c) => new THREE.MeshBasicMaterial({ color: c });
const KIND = { board: { name: '마을 방', r: 4 }, bell: { name: '구름 종', r: 4 }, chest: { name: '잠긴 궤짝', r: 3.6 }, spring: { name: '온천', r: 6 }, gale: { name: '돌개바람', r: 5 }, cairn: { name: '소원 돌탑', r: 4 }, blade: { name: '바위에 박힌 검', r: 4 } };
const SPREAD = ['chest', 'gale', 'spring', 'chest', 'cairn', 'blade', 'gale', 'chest', 'spring', 'gale', 'chest', 'cairn'];

/** on: { hero, here(), org(), quiet(x, z), call(x, z), camps(), prize(kind), roc(p), say, news, sound, sparks, flash, dust, ring } */
export function createDeeds(scene, on) {
  const paint = toon('#ffffff', { vertexColors: true }), towns = {}, root = new THREE.Group(); scene.add(root); let list = [], here = '', job = null, seen = 0; const used = new Set(), geo = {};
  // ---- 생김새 ----
  const G = (k, f) => geo[k] ??= fuse(f()), swirl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t; varying vec2 u; void main() { float s = 0.5 + 0.5 * sin(u.x * 25.1 + u.y * 15.0 - t * 9.0); gl_FragColor = vec4(vec3(0.75, 1.0, 0.92) * (0.06 + 0.34 * s * s) * (1.0 - u.y) * smoothstep(0.0, 0.08, u.y), 1.0); }' }), pool = new THREE.MeshBasicMaterial({ color: '#7fe6e0', transparent: true, opacity: 0.8 });
  const BUILD = {
    board: () => [[cyl(0.13, 0.15, 3.2, 7), '#6d4a34', [-1.3, 1.6, 0]], [cyl(0.13, 0.15, 3.2, 7), '#6d4a34', [1.3, 1.6, 0]], [box(2.9, 1.7, 0.14), '#8a5f3e', [0, 2, 0]], [box(3.5, 0.18, 0.9), '#35506b', [0, 3.2, 0]], ...[[-0.8, 2.2, '#f4ecd8'], [0, 1.9, '#efe0b8'], [0.8, 2.15, '#f4ecd8']].flatMap(([x, y, c]) => [[box(0.62, 0.9, 0.05), c, [x, y, 0.1]], [box(0.4, 0.05, 0.02), '#241f22', [x, y + 0.2, 0.14]], [box(0.4, 0.05, 0.02), '#241f22', [x, y, 0.14]], [box(0.16, 0.16, 0.02), '#c8402f', [x + 0.12, y - 0.28, 0.14]]])],
    bell: () => [[cyl(0.2, 0.24, 4.4, 8), '#a3402f', [-1.6, 2.2, 0]], [cyl(0.2, 0.24, 4.4, 8), '#a3402f', [1.6, 2.2, 0]], [box(4.6, 0.3, 0.4), '#7a3024', [0, 4.3, 0]], [cone(3.2, 1.3, 4), '#35506b', [0, 5.1, 0], [0, PI / 4, 0]], [cyl(0.55, 0.85, 1.6, 14), '#b8893a', [0, 2.7, 0]], [ball(0.55, 1, 0.6, 1), '#b8893a', [0, 3.5, 0]], [cyl(0.88, 0.9, 0.16, 14), '#e8c46a', [0, 1.95, 0]], [cyl(0.14, 0.14, 2, 7), '#6d4a34', [0, 2.3, 1.7], [PI / 2, 0, 0]]],
    chest: () => [[box(1.8, 0.9, 1.1), '#7a4a2c', [0, 0.45, 0]], [box(1.9, 0.16, 1.2), '#d6a53a', [0, 0.25, 0]], [cyl(0.55, 0.55, 1.82, 10), '#8c5632', [0, 0.92, 0], [0, 0, PI / 2]], [box(0.34, 0.4, 0.14), '#e8b84a', [0, 0.85, 0.58]]],
    spring: () => Array.from({ length: 13 }, (_, i) => [new THREE.DodecahedronGeometry(0.8 + (i % 3) * 0.25, 0).scale(1.2, 0.8, 1), i % 2 ? '#8b9296' : '#74797c', [Math.cos(i * 0.4833) * 4.2, 0.2, Math.sin(i * 0.4833) * 4.2], [i, i * 2, 0]]),
    gale: () => Array.from({ length: 6 }, (_, i) => [box(0.8, 1.6 + (i % 2) * 0.8, 0.6), '#7f8f8a', [Math.cos(i * 1.047) * 3.4, 0.7, Math.sin(i * 1.047) * 3.4], [0.1, i, 0.12]]),
    cairn: () => Array.from({ length: 7 }, (_, i) => [new THREE.DodecahedronGeometry(1.25 - i * 0.15, 0).scale(1.2, 0.55, 1.1), ['#9a978c', '#8b9296', '#a8a294'][i % 3], [Math.sin(i * 2) * 0.12, 0.4 + i * 0.72 - i * i * 0.03, Math.cos(i * 2) * 0.12], [0, i * 1.3, 0]]),
    blade: () => [[new THREE.DodecahedronGeometry(1.5, 0).scale(1.4, 0.8, 1.2), '#6b747c', [0, 0.5, 0]], [box(0.26, 2.6, 0.07), '#dfe8f0', [0, 2.4, 0]], [box(0.95, 0.14, 0.2), '#d6a53a', [0, 3.6, 0]], [cyl(0.07, 0.07, 0.8, 7), '#8c2f2a', [0, 4.05, 0]], [ball(0.14), '#d6a53a', [0, 4.5, 0]]],
  };
  function build(kind) {
    const g = new THREE.Group(), m = new THREE.Mesh(G(kind, BUILD[kind]), paint); m.castShadow = true; m.receiveShadow = true; outline(m, 0.03); g.add(m); if (kind === 'spring') shape(new THREE.CircleGeometry(4, 20), pool, g, { at: [0, 0.35, 0], rot: [-PI / 2, 0, 0], cast: false });
    if (kind === 'gale') { const s = new THREE.Mesh(geo.gust ??= new THREE.CylinderGeometry(5.5, 2.4, 60, 14, 1, true).translate(0, 30, 0), swirl); s.frustumCulled = false; g.add(s); } if (kind === 'blade' || kind === 'cairn') shape(ball(0.2), lit(kind === 'blade' ? '#7fe0ff' : '#ffd27a'), g, { at: [0, kind === 'blade' ? 3.6 : 4.5, kind === 'blade' ? 0.12 : 0], cast: false }); g.visible = false; root.add(g); return g;
  }
  // ---- 자리 잡기 ----
  const flat = (x, z, k = 1.1) => { const y = groundAt(x, z); return waterAt(x, z) < y - 0.6 && Math.abs(groundAt(x + 2.5, z) - y) < k && Math.abs(groundAt(x, z + 2.5) - y) < k; }, spot = (x, z, k) => { for (let r = 0; r < 60; r += 4) for (let a = 0; a < 6.28; a += r ? 0.8 : 7) { const p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (flat(p, q, k) && !on.solid(p, q)) return [p, q]; } return null; };
  function found(id) {
    const L = [], add = (kind, x, z, k) => { const p = spot(x, z, k); if (!p || L.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < 7)) return; L.push({ id: `${id}${L.length}`, kind, x: p[0], z: p[1], g: null }); }; const S = PLAN[id].sites;
    for (const [i, [x, z]] of S.entries()) { add('board', x - 14, z - 5); add('bell', x + 15, z - 9); if (i > 7) break; }
    let s = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973; const R = () => (s = (s * 7919 + 104729) % 99991) / 99991; SPREAD.forEach((kind, i) => { for (let n = 0; n < 12; n++) { const a = (i / SPREAD.length) * 6.28 + R() * 0.5, d = 210 + R() * (S.length > 7 ? 760 : 330), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!flat(x, z, 1.4) || S.some((q) => Math.hypot(q[0] - x, q[1] - z) < 45) || PLAN[id].camps.some((q) => Math.hypot(q[0] - x, q[1] - z) < 60)) continue; add(kind, x, z, 1.4); break; } }); return L;
  }
  const settle = () => { const id = on.here(); if (id === here) return; for (const q of list) if (q.g) q.g.visible = false; here = id; list = towns[id] ??= found(id); };
  // ---- 만지기 ----
  const spent = (q) => used.has(q.id), USE = {
    board(q) { if (job) { if (job.sure > 0) { fail('임무를 그만두었다'); return; } job.sure = 2.5; on.say('한 번 더 누르면 임무를 그만둔다', '', 2.2); return; } start(q); },
    bell(q) { on.sound('win'); on.ring(q, '#ffd98a'); on.roc(q); on.news(['종소리에 구름이 갈라진다. 곤이 이리로 온다', 'gold', 2.6]); },
    chest(q) { used.add(q.id); if (Math.random() < 0.45 && on.call(q.x + 9, q.z + 9)) { on.news(['궤짝을 지키던 것들이 나타났다!', 'red', 1.8]); } on.prize('chest', q); },
    spring(q) { if ((q.wait ?? 0) > 0) return; q.wait = 40; on.prize('spring', q); }, cairn(q) { used.add(q.id); on.prize('cairn', q); },
    blade(q) { q.pull = (q.pull ?? 0) + 1; q.slip = 0.9; on.sound('block'); on.sparks({ x: q.x, y: groundAt(q.x, q.z) + 1.6, z: q.z }, 8, '#cfe8ff', 6); if (q.pull >= 8) { used.add(q.id); on.prize('blade', q); } },
  }, HINT = { board: () => (job ? '그만두기' : '임무 받기'), bell: () => '종 치기', chest: () => '열기', spring: (q) => (q.wait > 0 ? `${Math.ceil(q.wait)}초 뒤` : '몸 담그기'), cairn: () => '돌 얹기', blade: (q) => (q.pull ? `뽑는 중 ${q.pull}/8` : '뽑기') };
  // ---- 임무: 자리는 온 세계의 좌표로 적는다 ----
  const local = (p) => { const [ox, oz] = on.org(); return [p[0] - ox, p[1] - oz]; }, world = (x, z) => { const [ox, oz] = on.org(); return [x + ox, z + oz]; };
  const hoops = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(geo.hoop ??= new THREE.TorusGeometry(5, 0.34, 7, 30), lit('#ffd27a')); m.visible = false; scene.add(m); return m; }), fires = Array.from({ length: 3 }, () => { const g = new THREE.Group(); shape(geo.fire ??= fuse([[cyl(0.9, 1.4, 2.6, 8), '#7d8088', [0, 1.3, 0]], [cyl(1.3, 0.9, 0.7, 8), '#5c5f66', [0, 2.9, 0]], [cyl(0.8, 0.8, 0.3, 8), '#2a2320', [0, 3.2, 0]]]), paint, g, { line: 0.05 }); g.visible = false; scene.add(g); return g; }), beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 2.4, 90, 10, 1, true).translate(0, 45, 0), new THREE.MeshBasicMaterial({ color: '#7fe0ff', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.frustumCulled = false; beam.visible = false; scene.add(beam);
  const around = (x, z, lo, hi) => { for (let i = 0; i < 40; i++) { const a = rnd(6.28), d = rnd(hi, lo), p = x + Math.sin(a) * d, q = z + Math.cos(a) * d; if (flat(p, q, 1.6) && !on.quiet(p, q)) return [p, q]; } return null; };
  const JOBS = {
    hunt(q) { const p = around(q.x, q.z, 150, 260); return p && { title: '사나운 무리 쫓기', brief: '마을을 덮치는 무리를 세 번 쓸어 내라', left: 240, need: 3, spots: [world(...p)] }; },
    rings(q) { const a0 = rnd(6.28), L = []; let x = q.x, z = q.z, a = a0, y = groundAt(x, z) + 12; for (let i = 0; i < 8; i++) { a += rnd(0.7, -0.7); x += Math.sin(a) * 42; z += Math.cos(a) * 42; y = Math.max(groundAt(x, z) + 9, y + rnd(9, -6), waterAt(x, z) + 9); L.push([...world(x, z), y, a]); } return { title: '바람 고리 넘기', brief: '하늘의 고리 여덟 개를 차례로 지나라', left: 60, need: 8, spots: L }; },
    parcel(q) { const S = PLAN[here].sites.filter((s) => { const d = Math.hypot(s[0] - q.x, s[1] - q.z); return d > 160 && d < 900; }).sort((a, b) => Math.hypot(a[0] - q.x, a[1] - q.z) - Math.hypot(b[0] - q.x, b[1] - q.z)), s = S[Math.floor(rnd(Math.min(3, S.length)))]; if (!s) return null; return { title: '약 나르기', brief: '식기 전에 다음 마을로 약을 날라라', left: Math.round(22 + Math.hypot(s[0] - q.x, s[1] - q.z) / 9), need: 1, spots: [world(s[0], s[1])] }; },
    beacon(q) { const L = []; for (let i = 0; i < 30 && L.length < 3; i++) { const p = around(q.x, q.z, 90, 260); if (p && L.every((s) => Math.hypot(s[2] - p[0], s[3] - p[1]) > 90)) L.push([...world(...p), ...p]); } return L.length === 3 && { title: '봉화 올리기', brief: '봉화대 세 곳에 불을 붙여라', left: 150, need: 3, spots: L, lit: [0, 0, 0] }; },
    camp() { const n = on.camps(); return n > 0 && { title: '산채 치기', brief: '가까운 산채 하나를 비워라', left: 300, need: 1, spots: [], base: n }; },
  }, ORDER = Object.keys(JOBS); let turn = Math.floor(rnd(5));
  function start(q, kind) { for (let i = 0; i < 6; i++) { const k = kind ?? ORDER[turn++ % ORDER.length], j = JOBS[k](q); if (!j) continue; job = { ...j, kind: k, done: 0, land: here, sure: 0 }; on.sound('array'); on.news([job.title, 'gold', 1.6]); on.news([job.brief, '', 2.6]); return job; } on.say('지금은 맡길 일이 없다', '', 1.4); return null; }
  const clean = () => { for (const m of [...hoops, ...fires]) m.visible = false; beam.visible = false; }, fail = (text) => { job = null; clean(); on.sound('lose'); on.say(text, '', 1.8); }, win = () => { const j = job; job = null; clean(); seen++; on.prize('job', j); };
  const tick = () => { job.done++; if (job.done >= job.need) win(); else on.say(`${job.title} ${job.done}/${job.need}`, 'gold', 1); };
  function labour(dt, t, live) {
    const H = on.hero; if (!live) return; job.left -= dt; job.sure -= dt; if (job.left <= 0) { fail('때를 놓쳤다. 방에서 다시 받을 수 있다'); return; } if (H.dead) return; const at = job.kind === 'rings' ? job.spots[job.done] : job.kind === 'beacon' ? null : job.spots[0]; beam.visible = false;
    if (at) { const [x, z] = local(at), d = Math.hypot(x - H.pos.x, z - H.pos.z); if (job.kind !== 'rings') { beam.visible = d > 12; beam.position.set(x, groundAt(x, z) - 2, z); }
      if (job.kind === 'rings') { hoops.forEach((m, i) => { const s = job.spots[i]; m.visible = Boolean(s) && i >= job.done && i < job.done + 3; if (!m.visible) return; const [a, b] = local(s); m.position.set(a, s[2], b); m.rotation.set(0, s[3], 0); m.material.color.set(i === job.done ? '#ffd27a' : '#6f8f9a'); m.scale.setScalar(i === job.done ? 1 + 0.06 * Math.sin(t * 6) : 0.8); }); if (d < 5.6 && Math.abs(H.chest.y - at[2]) < 5.8) { on.sound('glint'); on.ring({ x, y: at[2], z }, '#ffd27a'); H.qi = Math.min(100, H.qi + 35); tick(); } }
      else if (job.kind === 'parcel') { if (d < 16 && H.alt < 7) tick(); }
      else if (job.kind === 'hunt') { if (job.herd && job.herd.mobs.every((m) => !m.alive && (m.hp <= 0 || !m.gone))) { job.herd = null; if (job.done + 1 < job.need) { const p = around(x, z, 40, 90); if (p) job.spots[0] = world(...p); } tick(); } else if (job.herd && job.herd.mobs.every((m) => m.gone)) job.herd = null; else if (!job.herd && d < 85) job.herd = on.call(x, z); } }
    if (job?.kind === 'beacon') fires.forEach((g, i) => { const [x, z] = local(job.spots[i]), y = groundAt(x, z), d = Math.hypot(x - H.pos.x, z - H.pos.z); g.position.set(x, y - 0.2, z); g.visible = d < 420; if (job.lit[i]) { if (Math.random() < dt * 40) on.flame({ x: x + rnd(0.6, -0.6), y: y + 3.3, z: z + rnd(0.6, -0.6) }); } }); if (job?.kind === 'camp' && on.camps() < job.base) tick();
  }
  const fireAt = (p) => { if (job?.kind !== 'beacon') return null; for (let i = 0; i < 3; i++) if (!job.lit[i]) { const [x, z] = local(job.spots[i]); if (Math.hypot(x - p.x, z - p.z) < 4.5 && p.y - groundAt(x, z) < 6) return { name: '봉화대', hint: () => '불 붙이기', use() { job.lit[i] = 1; on.sound('boom'); on.flash({ x, y: groundAt(x, z) + 4, z }, '#ff9a4a', 12, 0.5); tick(); } }; } return null; };
  return {
    get job() { return job; }, get done() { return seen; }, get list() { return list; }, start, JOBS: ORDER, settle,
    reset() { job = null; used.clear(); clean(); for (const id in towns) for (const q of towns[id]) { q.wait = q.pull = 0; } }, drop() { if (job) { job = null; clean(); } },
    near(p) { const f = fireAt(p); if (f) return f; let best = null, low = 9; for (const q of list) { if (spent(q) || q.kind === 'gale') continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < KIND[q.kind].r && d < low && Math.abs(p.y - groundAt(q.x, q.z)) < 4) { low = d; best = q; } } return best && { q: best, name: KIND[best.kind].name, hint: () => HINT[best.kind](best), use: () => USE[best.kind](best) }; },
    lead() { if (!job) return null; let s = job.kind === 'rings' ? job.spots[job.done] : job.spots[0]; const H = on.hero.pos; if (job.kind === 'beacon') s = job.spots.filter((_, i) => !job.lit[i]).sort((a, b) => { const p = local(a), q = local(b); return Math.hypot(p[0] - H.x, p[1] - H.z) - Math.hypot(q[0] - H.x, q[1] - H.z); })[0]; if (!s) return null; return [...local(s), { hunt: '무리', rings: '고리', parcel: '전할 곳', beacon: '봉화대' }[job.kind]]; },
    text: () => (job ? `${job.title} ${job.need > 1 ? `${job.done}/${job.need} · ` : ''}${Math.ceil(job.left)}초` : ''), boards: () => list.filter((q) => q.kind === 'board').map((q) => world(q.x, q.z)),
    update(dt, t, live) {
      settle(); swirl.uniforms.t.value = t; const H = on.hero, p = H.pos; for (const q of list) { const d = Math.hypot(q.x - p.x, q.z - p.z), v = d < (q.kind === 'gale' ? 420 : 210); if (v && !q.g) { q.g = build(q.kind); q.g.rotation.y = q.kind === 'board' ? 0.4 : (q.x * 7) % 6.28; } if (!q.g) continue; q.g.visible = v; if (!v) continue; const y = groundAt(q.x, q.z); q.g.position.set(q.x, y - 0.1, q.z); if (q.wait > 0) q.wait -= dt; if (q.slip > 0 && (q.slip -= dt) <= 0) q.pull = 0;
        if (spent(q)) { if (q.kind === 'chest' || q.kind === 'blade') q.g.visible = false; } if (q.kind === 'blade') q.g.children[0].position.x = q.slip > 0.7 ? Math.sin(t * 60) * 0.05 : 0; if (q.kind === 'spring' && d < 90 && Math.random() < dt * 7) on.steam({ x: q.x + rnd(3, -3), y: y + 0.6, z: q.z + rnd(3, -3) });
        if (q.kind === 'gale' && live && !H.dead && d < 5 && p.y - y < 46) { H.vel.y = Math.max(H.vel.y, 26); H.ground = false; H.fly = false; H.glide = false; H.jumps = 0; H.qi = Math.min(100, H.qi + 40 * dt); if (!(q.wait > 0)) { q.wait = 2; on.sound('jet', p); on.say('돌개바람이 솟는다', '', 1.1); } } }
      if (job) labour(dt, t, live);
    },
  };
}
