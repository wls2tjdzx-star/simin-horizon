// 백귀야행: 산만 한 귀문이 열리고 요괴 백 마리가 일곱 밤에 걸쳐 쏟아진다. 백 번째는 어둑시니. 다 잡으면 문이 무너지고 날이 밝는다.
import * as THREE from '../vendor/three.module.min.js';
import { rnd, groundAt, waterAt, clamp, yawTo } from './util.js';
import { PLAN } from './wilds.js';
import { createPortal } from './portal.js';

export const RING = 135;
const TALL = 15, BACK = 78, NIGHT = { haze: '#2a2350', fog: [60, 480], top: '#0b0a1e', mid: '#33245e', sun: '#b9c4ff', sunK: 1.5, sky: '#a49ae8', earth: '#4a3c68', skyK: 1.7 };
/** 밤마다 나오는 수. 다 더하면 아흔아홉, 마지막 하나가 백 번째다. */
export const HOSTS = [8, 10, 12, 14, 16, 18, 21], ALL = 100;
/** 이따금 찾아오는 별난 밤. */
export const OMENS = { gold: ['황금 밤', '냥이 세 배로 쏟아진다'], gale: ['질풍 밤', '요괴가 훨씬 빠르다'], glass: ['유리 밤', '너도 나도 두 배로 아프다'] };
const KO = ['', '첫', '두', '세', '네', '다섯', '여섯', '일곱']; export const nth = (n) => (n >= HOSTS.length ? '마지막 밤' : `${KO[n]} 번째 밤`.replace('첫 번째', '첫째'));

/** W: { hero, mobs, fx, sound, lands, here(), summon(id), king(x, z), foeLeft(), appear(p), solid(x, z), say, news, prize(n), owe(), owed(), shake(k), boom(p), dawn(), ember(p, c) } */
export function createGate(scene, W, low) {
  const U = { t: { value: 0 }, k: { value: 0 } }, wall = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t, k; varying vec2 u; void main() { float a = u.x * 6.2832, w = 0.5 + 0.28 * sin(a * 49.0 + t * 1.7) + 0.16 * sin(a * 113.0 - t * 3.1) + 0.1 * sin(a * 191.0 + t * 5.3), h = u.y / (0.25 + 0.75 * w); float f = smoothstep(1.0, 0.1, h); vec3 c = mix(vec3(0.62, 0.28, 1.0), vec3(0.35, 0.95, 1.0), smoothstep(0.55, 0.0, h)); gl_FragColor = vec4(c * f * f * 0.9 * k, 1.0); }' })); wall.frustumCulled = false; wall.visible = false; scene.add(wall);
  const portal = createPortal(scene, { boom: W.boom, ember: W.ember }), at = { x: 0, z: 0 }; let on = false, wave = 0, phase = 'calm', t = 0, omen = '', dusk = 0, face = 0, past = 0, due = 0, told = 0;
  const wet = (x, z) => waterAt(x, z) > groundAt(x, z) - 0.3;
  /** 물 없는 너른 들을 찾는다. */
  const find = (id) => { let best = null, low_ = 1e9; const [sx, sz] = PLAN[id].sites[0]; for (let i = 0; i < 420; i++) { const a = rnd(6.28), d = rnd(1000, 60), x = sx + Math.sin(a) * d, z = sz + Math.cos(a) * d; if (Math.hypot(x, z) < 270 || PLAN[id].camps.some((c) => Math.hypot(c[0] - x, c[1] - z) < 165) || PLAN[id].sites.some((c) => Math.hypot(c[0] - x, c[1] - z) < 165)) continue; const y = groundAt(x, z); let bad = 0; for (let k = 0; k < 32; k++) { const r = RING * [0.25, 0.5, 0.75, 1][k % 4], qx = x + Math.sin(k * 0.62) * r, qz = z + Math.cos(k * 0.62) * r; bad += Math.min(30, Math.abs(groundAt(qx, qz) - y)); if (wet(qx, qz)) bad += 60; } if (W.solid(x, z)) bad += 40; if (bad < low_) { low_ = bad; best = [x, z]; } } return best ?? [sx, sz]; };
  /** 문을 세울 쪽: 문 앞이 가장 고른 쪽. */
  const front = () => { let best = 0, low_ = 1e9; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, gx = at.x + Math.sin(a) * BACK, gz = at.z + Math.cos(a) * BACK, y = groundAt(gx, gz); let bad = 0; for (let k = -2; k <= 2; k++) for (let j = 0; j < 7; j++) { const x = gx - Math.sin(a) * j * 13 + Math.cos(a) * k * 11, z = gz - Math.cos(a) * j * 13 - Math.sin(a) * k * 11; bad += Math.abs(groundAt(x, z) - y) + (wet(x, z) ? 30 : 0); } if (bad < low_) { low_ = bad; best = a; } } return best; };
  const fence = () => { const N = 288, pos = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, x = at.x + Math.sin(a) * RING, z = at.z + Math.cos(a) * RING, y = groundAt(x, z); pos.push(x, y - 1.5, z, x, y + TALL, z); uv.push(i / N, 0, i / N, 1); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = wall.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); };
  /** n번째 밤에 나올 것들. 두목은 줄 가운데에 선다. */
  const crew = (n) => { const ids = W.lands, a = n === 1 ? W.here() : ids[Math.floor(rnd(ids.length))], b = ids[Math.floor(rnd(ids.length))], ranks = [0, 0, ...(n > 1 ? [1] : []), ...(n > 2 ? [3, 3] : []), ...(n > 3 ? [4] : [])], L = Array.from({ length: HOSTS[n - 1] - (n === 5 ? 1 : 0) }, (_, i) => ({ land: i % 3 === 2 ? b : a, rank: ranks[Math.floor(rnd(ranks.length))] })), bosses = n === 3 ? 1 : n >= 6 ? 2 : 0; for (let i = 0; i < bosses; i++) L[Math.floor((L.length * (i + 1)) / (bosses + 1))] = { land: i ? b : a, rank: 2 }; return L; };
  const left = () => W.foeLeft() + (due > 0 ? 1 : 0), P = new THREE.Vector3();
  const G = {
    at, portal, get on() { return on; }, get wave() { return wave; }, get phase() { return phase; }, get omen() { return omen; }, get face() { return face; }, /** 1이면 문 전체를 올려다본다. */ get gaze() { return on && !wave && phase === 'calm' ? clamp((3.2 - t) / 0.9) : 0; }, mood: () => (on && dusk > 0.7 ? NIGHT : null), find,
    /** 이제까지 잡은 귀신. */
    get got() { return phase === 'dawn' ? ALL : phase === 'king' ? ALL - 1 : past - (phase === 'fight' ? left() : 0); },
    /** 싸움터를 정하고 문과 주인공을 세운다. */
    start() { const [x, z] = find(W.here()); at.x = x; at.z = z; on = true; wave = past = due = told = 0; phase = 'calm'; t = 0; dusk = 0; omen = ''; fence(); wall.visible = true; const a = front(), gx = x + Math.sin(a) * BACK, gz = z + Math.cos(a) * BACK; portal.raise(gx, gz, a + Math.PI); W.hero.pos.set(x - Math.sin(a) * 22, 0, z - Math.cos(a) * 22); W.hero.pos.y = groundAt(W.hero.pos.x, W.hero.pos.z); face = yawTo(gx - W.hero.pos.x, gz - W.hero.pos.z); W.news(['귀신 백 마리를 막으면 날이 밝는다', 'red', 2.6]); },
    stop() { on = false; wall.visible = false; portal.hide(); phase = 'calm'; W.mobs.sweep(); },
    call() {
      wave++; phase = 'fight'; t = 0; past += HOSTS[wave - 1]; const K = Object.keys(OMENS); omen = wave < HOSTS.length && wave % 2 === 0 ? K[Math.floor(rnd(K.length))] : '';
      const hp = (0.42 + 0.13 * (wave - 1)) * (omen === 'glass' ? 0.5 : 1), bite = (0.8 + 0.08 * wave) * (omen === 'glass' ? 2 : 1), d = portal.at, dx = Math.sin(portal.yaw), dz = Math.cos(portal.yaw);
      W.mobs.wave(crew(wave), { x: d.x, z: d.z, dx, dz }, { hp, bite, pace: omen === 'gale' ? 1.4 : 1, room: Math.min(5, 2 + Math.floor(wave / 2)), cap: low ? 10 : 15 }, W.appear); portal.swing(1); W.shake(0.9); W.sound.play('roar', d); W.sound.play('charge'); W.sound.heat(wave % 3 === 0 || wave > 4 ? 2 : 1);
      W.say(omen ? `${nth(wave)}: ${OMENS[omen][0]}` : nth(wave), 'red', 1.8); if (omen) W.news([OMENS[omen][1], 'gold', 1.8]); if (wave === 5) { due = 4; W.summon(W.lands[Math.floor(rnd(W.lands.length))]); }
    },
    update(dt, clock) {
      if (!on) return; U.t.value = clock; portal.update(dt, clock); dusk = phase === 'dawn' && t > 3 ? 0 : dusk + dt; U.k.value = phase === 'dawn' ? clamp(1 - t / 2) : clamp(dusk); t += dt; due = due > 0 ? due - dt : 0; const H = W.hero, dx = H.pos.x - at.x, dz = H.pos.z - at.z, d = Math.hypot(dx, dz); if (d > RING - 1.6) { H.pos.x = at.x + (dx / d) * (RING - 1.6); H.pos.z = at.z + (dz / d) * (RING - 1.6); } { const top = portal.at.y + 95; if (H.pos.y > top) { H.pos.y = top; H.vel.y = Math.min(0, H.vel.y); } } portal.block(H.pos);
      if (H.dead) return;
      if (phase === 'calm' && t > (wave ? 1.4 : 3.6)) G.call();
      else if (phase === 'fight') { if (t > 2 && W.mobs.queue() === 0 && told < wave) { told = wave; portal.swing(0.25); } if (t > 1 && !left()) { t = 0; W.prize(wave); if (wave < HOSTS.length) { phase = 'card'; portal.swing(0); W.owe(); } else { phase = 'king'; told = 0; W.owe(); } } }
      else if (phase === 'card' && t > 1.2 && !W.owed()) { phase = 'calm'; t = 0; }
      else if (phase === 'king') { if (!told && t > 1.6 && !W.owed()) { told = 1; t = 0; portal.swing(1); W.shake(1.4); W.sound.play('roar', portal.at); W.say('백 번째 귀신이 나온다', 'red', 2); portal.world(0, 0, 24, P); W.king(P.x, P.z); } else if (told && t > 3 && !W.foeLeft()) { phase = 'dawn'; t = 0; portal.crumble(); W.shake(1.6); W.sound.play('broken'); W.news(['귀문이 무너진다', 'gold', 2.4]); W.news(['날이 밝았다', 'gold', 2.4]); } }
      else if (phase === 'dawn') { H.safe = 1; if (t > 7) { t = -99; W.dawn(); } }
    },
    text: () => (!on ? '' : phase === 'dawn' ? '백귀야행을 막아 냈다' : wave ? `${nth(wave)} · 백귀 ${G.got}/${ALL}` : '귀문이 열리려 한다'),
  };
  return G;
}
