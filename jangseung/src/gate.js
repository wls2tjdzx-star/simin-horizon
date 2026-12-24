// 백귀야행: 달 없는 밤, 요괴가 떼로 몰려오는 끝없는 판. 한 밤을 넘기면 부적을 하나 고른다.
import * as THREE from '../vendor/three.module.min.js';
import { rnd, groundAt, waterAt, clamp } from './util.js';
import { PLAN } from './wilds.js';

export const RING = 36;
const TALL = 6, NIGHT = { haze: '#2a2350', fog: [26, 230], top: '#0b0a1e', mid: '#33245e', sun: '#b9c4ff', sunK: 1.5, sky: '#a49ae8', earth: '#4a3c68', skyK: 1.7 };
/** 이따금 찾아오는 별난 밤. */
export const OMENS = { gold: ['황금 밤', '냥이 세 배로 쏟아진다'], gale: ['질풍 밤', '요괴가 훨씬 빠르다'], glass: ['유리 밤', '너도 나도 두 배로 아프다'], horde: ['떼의 밤', '약하지만 아주 많다'] };
const KO = ['', '첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']; export const nth = (n) => `${KO[n] ? `${KO[n]} ` : n}번째 밤`.replace('첫 번째', '첫째');

/** W: { hero, mobs, fx, sound, lands, here(), summon(id), foeLeft(), appear(p), solid(x, z), say, news, prize(n), owe() } */
export function createGate(scene, W, low) {
  const U = { t: { value: 0 }, k: { value: 0 } }, wall = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t, k; varying vec2 u; void main() { float a = u.x * 6.2832, w = 0.5 + 0.28 * sin(a * 19.0 + t * 1.7) + 0.16 * sin(a * 43.0 - t * 3.1) + 0.1 * sin(a * 71.0 + t * 5.3), h = u.y / (0.25 + 0.75 * w); float f = smoothstep(1.0, 0.1, h); vec3 c = mix(vec3(0.62, 0.28, 1.0), vec3(0.35, 0.95, 1.0), smoothstep(0.55, 0.0, h)); gl_FragColor = vec4(c * f * f * 0.9 * k, 1.0); }' })); wall.frustumCulled = false; wall.visible = false; scene.add(wall);
  const at = { x: 0, z: 0 }; let on = false, wave = 0, phase = 'calm', t = 0, omen = '', big = false, dusk = 0;
  /** 넓고 고른 빈터를 찾는다. */
  const find = (id) => { let best = null, low_ = 1e9; const [sx, sz] = PLAN[id].sites[0]; for (let i = 0; i < 260; i++) { const a = rnd(6.28), d = rnd(620, 90), x = sx + Math.sin(a) * d, z = sz + Math.cos(a) * d, y = groundAt(x, z); if (Math.hypot(x, z) < 190 || PLAN[id].camps.some((c) => Math.hypot(c[0] - x, c[1] - z) < 130) || PLAN[id].sites.some((c) => Math.hypot(c[0] - x, c[1] - z) < 75)) continue; let bad = 0; for (let k = 0; k < 24; k++) { const r = k % 3 ? RING : RING * 0.5, g = groundAt(x + Math.sin(k * 0.262) * r, z + Math.cos(k * 0.262) * r); bad += Math.abs(g - y); if (waterAt(x + Math.sin(k * 0.262) * r, z + Math.cos(k * 0.262) * r) > g - 0.3) bad += 40; } if (W.solid(x, z)) bad += 90; if (bad < low_) { low_ = bad; best = [x, z]; } } return best ?? [sx, sz]; };
  const fence = () => { const N = 96, pos = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, x = at.x + Math.sin(a) * RING, z = at.z + Math.cos(a) * RING, y = groundAt(x, z); pos.push(x, y - 0.6, z, x, y + TALL, z); uv.push(i / N, 0, i / N, 1); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = wall.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); };
  /** n번째 밤에 나올 것들. */
  const crew = (n) => { const ids = W.lands, a = n === 1 ? W.here() : ids[Math.floor(rnd(ids.length))], b = ids[Math.floor(rnd(ids.length))], cap = low ? 8 : 11, many = omen === 'horde' ? cap : Math.min(cap - 1, 3 + Math.floor(n * 0.8)), ranks = [0, 0, ...(n > 1 ? [1] : []), ...(n > 2 ? [3, 3] : []), ...(n > 3 ? [4] : [])], L = Array.from({ length: many }, (_, i) => ({ land: i % 3 === 2 ? b : a, rank: ranks[Math.floor(rnd(ranks.length))] })); if (n % 4 === 0) for (let i = 0; i < (n >= 16 ? 2 : 1); i++) L[i] = { land: a, rank: 2 }; return big ? L.slice(0, 3) : L; };
  const G = {
    at, get on() { return on; }, get wave() { return wave; }, get phase() { return phase; }, get omen() { return omen; }, mood: () => (on && dusk > 0.7 ? NIGHT : null), find,
    /** 싸움터를 정하고 주인공을 세운다. */
    start() { const [x, z] = find(W.here()); at.x = x; at.z = z; on = true; wave = 0; phase = 'calm'; t = 0; dusk = 0; omen = ''; big = false; fence(); wall.visible = true; W.hero.pos.set(x, groundAt(x, z), z); W.news(['백귀야행. 살아서 밤을 넘겨라', 'red', 2.2]); },
    stop() { on = false; wall.visible = false; phase = 'calm'; W.mobs.sweep(); },
    call() {
      wave++; phase = 'fight'; t = 0; big = wave % 5 === 0; const K = Object.keys(OMENS); omen = !big && wave >= 3 && wave % 3 === 0 ? K[Math.floor(rnd(K.length))] : '';
      const hp = (0.5 + 0.13 * (wave - 1)) * (omen === 'horde' ? 0.45 : omen === 'glass' ? 0.5 : 1), bite = (0.8 + 0.05 * wave) * (omen === 'glass' ? 2 : 1);
      W.mobs.wave(crew(wave), at.x, at.z, { hp, bite, pace: omen === 'gale' ? 1.4 : 1, room: Math.min(4, 2 + Math.floor(wave / 4)) }, W.appear); W.sound.play('charge'); W.sound.heat(big || wave % 4 === 0 ? 2 : 1);
      W.say(omen ? `${nth(wave)}: ${OMENS[omen][0]}` : nth(wave), 'red', 1.8); if (omen) W.news([OMENS[omen][1], 'gold', 1.8]); if (big) W.summon(W.lands[Math.floor(rnd(W.lands.length))]);
    },
    update(dt, clock) {
      if (!on) return; U.t.value = clock; dusk += dt; U.k.value = clamp(dusk); t += dt; const H = W.hero, dx = H.pos.x - at.x, dz = H.pos.z - at.z, d = Math.hypot(dx, dz); if (d > RING - 1.2) { H.pos.x = at.x + (dx / d) * (RING - 1.2); H.pos.z = at.z + (dz / d) * (RING - 1.2); } { const top = groundAt(at.x, at.z) + 26; if (H.pos.y > top) { H.pos.y = top; H.vel.y = Math.min(0, H.vel.y); } }
      if (H.dead) return; if (phase === 'calm' && t > (wave ? 1.6 : 2.6)) G.call(); else if (phase === 'fight' && t > 1 && !W.foeLeft()) { phase = 'card'; t = 0; W.prize(wave); W.owe(); } else if (phase === 'card' && t > 1.4 && !W.owed()) { phase = 'calm'; t = 0; }
    },
    text: () => (!on ? '' : phase === 'fight' ? `${nth(wave)}. 남은 요괴 ${W.foeLeft()}` : wave ? `${nth(wave)}을 넘겼다` : '요괴가 모여든다'),
  };
  return G;
}
