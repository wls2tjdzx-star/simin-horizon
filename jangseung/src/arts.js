// 무공 아홉 가지. 단추 세 개에 셋씩 들어 있고, 꾹 누르면 바꿀 수 있다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, rnd, smooth, groundAt, toon, outline } from './util.js';

const svg = (d) => `<svg viewBox="0 0 24 24">${d.split('|').map((p) => `<path d="${p}"/>`).join('')}</svg>`;
export const ARTS = {
  palm: [
    { id: 'jang', name: '장풍', line: '멀리 날아가 크게 터진다', qi: 25, cd: 4, icon: svg('M7 13V7M10 12V4.500M13 12V4.500M16 13V6.500M7 13c-2-2-4-1-3 .5L8 19c2 2 8 2 8-3v-3|M19 8c2 3 2 6 0 9') },
    { id: 'chain', name: '연환장', line: '손바닥 셋을 잇달아 날린다', qi: 28, cd: 5, icon: svg('M4 17c4 0 6-2 6-5s-2-5-6-5|M9 19c4.500-.5 7-3 7-7s-2.500-6.500-7-7|M15 21c4-1.500 6-5 6-9s-2-7.500-6-9') },
    { id: 'gale', name: '회풍장', line: '둘레를 한꺼번에 날려 버린다', qi: 30, cd: 6, icon: svg('M12 12a2 2 0 1 1 2 2c-3 0-5-1.500-5-4.500S11.500 4 15 4.500 21 8 21 12s-3.500 8-9 8-9-3.500-9-8') },
  ],
  bolt: [
    { id: 'bolt', name: '낙뢰', line: '벼락 세 줄기를 부른다', qi: 35, cd: 9, icon: svg('M13.500 2 6 13.500h5L9.500 22 18 10h-5.500z') },
    { id: 'ice', name: '빙백', line: '얼음이 솟아 상대가 느려진다', qi: 35, cd: 10, icon: svg('M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 3.500l3 2.500 3-2.500M9 20.500l3-2.500 3 2.500') },
    { id: 'fire', name: '화룡', line: '불의 용이 쫓아가 태운다', qi: 40, cd: 11, icon: svg('M12 22c-4.500 0-7-2.800-7-6.500 0-5 5-6.500 4.500-13 4 2 5 5 4.500 7.500 1.500-.5 2-1.500 2-3 2 2.500 3 5 3 8 0 4.200-2.500 7-7 7z') },
  ],
  array: [
    { id: 'array', name: '검진', line: '검 여덟 자루가 따라가 꽂힌다', qi: 45, cd: 14, icon: svg('M12 2v17M9.500 16h5M5 6v12M3.500 15.500h3M19 6v12M17.500 15.500h3') },
    { id: 'rain', name: '만검', line: '검 스물네 자루가 비처럼 내린다', qi: 60, cd: 18, icon: svg('M6 2v9M4.500 8.500 6 11l1.500-2.500M12 5v10M10.500 12.500 12 15l1.500-2.500M18 2v9M16.500 8.500 18 11l1.500-2.500M4 20c5-2 11-2 16 0') },
    { id: 'ward', name: '검막', line: '검이 몸을 돌며 두 번 막아 준다', qi: 40, cd: 16, icon: svg('M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5|M12 1.500v5M12 17.500v5M1.500 12h5M17.500 12h5') },
  ],
};

/** g: 싸움판이 넘겨주는 것들 (hero, fx, sound, target, reach, strike, wreck, pit, shake ...). */
export function createArts(scene, g) {
  const { hero, fx } = g, V = () => new THREE.Vector3(), tmp = V(), tmp2 = V(), Z = V();
  const add = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const iceM = toon('#a9e4f2', { transparent: true, opacity: 0.86, emissive: '#2a7f9a' }), ice = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1, 5).translate(0, 0.5, 0), iceM); outline(m, 0.03); m.visible = false; scene.add(m); return { m, t: 9 }; }); let ii = 0;
  const swordG = new THREE.Group(); swordG.add(new THREE.Mesh(new THREE.ConeGeometry(0.17, 2.7, 4).rotateX(Math.PI).scale(1, 1, 0.4), add('#a6efff')), new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.14).translate(0, 1.38, 0), add('#ffe09a')), new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 5).translate(0, 1.7, 0), add('#ffe09a')));
  const falls = Array.from({ length: 24 }, () => { const m = swordG.clone(); m.visible = false; scene.add(m); return { m, on: false }; }), ring = Array.from({ length: 6 }, () => { const m = swordG.clone(); m.scale.setScalar(0.62); m.visible = false; scene.add(m); return m; });
  let dragon = null, ward = { t: 0, n: 0, tick: 0 }, burn = { t: 0, tick: 0 };
  const grow = (x, z, h, tilt) => { const s = ice[ii++ % ice.length]; s.t = 0; s.h = h; s.m.position.set(x, groundAt(x, z) - 0.3, z); s.m.rotation.set(rnd(tilt, -tilt), rnd(6), rnd(tilt, -tilt)); s.m.visible = true; fx.sparks({ x, y: s.m.position.y + 1, z }, 5, '#d8f6ff', 7, 0.3); };
  const palmAt = (dmg, poise, r) => (p) => { g.sound.play('boom'); g.shake(0.4); fx.flash(p, '#ffc04d', 9 + r * 1.5); fx.dust(p, 8, 2); g.wreck(p.x, p.z, r, 5, p.y); if (p.y < 2.5) g.pit(p.x, p.z, r * 0.75, 0.5); if (g.reach(p)) { g.strike(dmg, poise, p, { cls: 'big', n: 26, color: '#ffd27a' }); g.stop(0.05); } };
  const throwPalm = (dmg, poise, r, off = 0) => { const from = hero.chest.clone(); from.x -= Math.sin(hero.yaw) + Math.cos(hero.yaw) * off; from.z -= Math.cos(hero.yaw) - Math.sin(hero.yaw) * off; fx.shoot('palm', from, g.target(from, 38, 0.4 + Math.abs(off)), 42, palmAt(dmg, poise, r), 0, (p) => g.wreck(p.x, p.z, 2, 3, p.y)); };
  const run = {
    jang() { hero.pose('palm', 0.45); g.sound.play('palm'); throwPalm(150, 13, 4); },
    chain() { hero.pose('palm', 0.85); for (let i = 0; i < 3; i++) g.later(0.02 + i * 0.2, () => { g.sound.play('palm'); throwPalm(68, 5.5, 2.8, (i - 1) * 0.9); }); },
    gale() { hero.pose('seal', 0.5); g.sound.play('leap'); g.shake(0.6); const p = hero.pos.clone(); fx.wave({ x: p.x, z: p.z }, 15, 34, '#ffd27a', null); fx.dust(p, 30, 4, 3.4); fx.debris(p, 10, 13, 0.45); fx.flash(hero.chest, '#ffd27a', 16); g.gust(p, 2); g.wreck(p.x, p.z, 11.5, 6, p.y); if (hero.alt < 2) g.pit(p.x, p.z, 5, 0.35); hero.safe = Math.max(hero.safe, 0.5); if (g.near(13.5)) g.strike(190, 20, g.target(hero.chest, 9, 1), { cls: 'big', n: 34, color: '#ffd27a' }); },
    ice() {
      hero.pose('palm', 0.55); g.sound.play('ice'); const to = g.target(hero.chest, 26, 0.5), a = hero.pos.clone(), n = 7; for (let i = 0; i < n; i++) g.later(0.1 + i * 0.055, () => { const k = (i + 1) / (n + 1), x = lerp(a.x, to.x, k), z = lerp(a.z, to.z, k); grow(x, z, 1.6 + k * 2.4, 0.35); g.wreck(x, z, 1.6, 3); });
      g.later(0.52, () => { g.sound.play('crack'); g.sound.play('ice'); g.shake(0.45); for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283; grow(to.x + Math.cos(t) * 2.6, to.z + Math.sin(t) * 2.6, rnd(8.5, 5.5), 0.42); } fx.flash(to, '#9fe9ff', 14); fx.sparks(to, 30, '#d8f6ff', 14, 0.45); g.wreck(to.x, to.z, 4.5, 6); if (g.reach(to)) { g.strike(230, 14, to, { cls: 'big', n: 20, color: '#c9f3ff' }); g.chill(4.5); } });
    },
    fire() { hero.pose('sky', 0.6); g.sound.play('fire'); dragon = { p: hero.chest.clone().add(tmp.set(-Math.sin(hero.yaw), 1, -Math.cos(hero.yaw))), v: V().set(-Math.sin(hero.yaw) * 14, 9, -Math.cos(hero.yaw) * 14), t: 0, to: g.target(hero.chest, 40, 0.5) }; },
    rain() {
      hero.pose('sky', 0.7); g.sound.play('array'); const c = g.target(hero.chest, 24, 0).clone(); for (let i = 0; i < 24; i++) g.later(0.45 + i * 0.065, () => { const f = falls[i], live = g.locked() ? g.aim(tmp) : c, a = rnd(6.28), R = Math.sqrt(Math.random()) * 5.5, x = live.x + Math.cos(a) * R, z = live.z + Math.sin(a) * R; Object.assign(f, { on: true, stuck: 0, x, z, y: live.y + 30, end: Math.max(groundAt(x, z), Math.min(live.y, 40)) }); f.m.visible = true; f.m.rotation.set(rnd(0.12, -0.12), rnd(6), rnd(0.12, -0.12)); if (i % 2) g.sound.play('blade'); });
    },
    ward() { hero.pose('seal', 0.4); g.sound.play('array'); g.sound.play('guard'); ward = { t: 9, n: 2, tick: 0 }; fx.flash(hero.chest, '#8fe9ff', 7); },
  };
  return {
    run, get warded() { return ward.t > 0 && ward.n > 0; },
    /** 검막이 대신 맞는다. */
    absorb() { if (ward.t <= 0 || ward.n <= 0) return false; ward.n--; if (!ward.n) ward.t = 0; g.sound.play('parry'); fx.flash(hero.chest, '#8fe9ff', 9, 0.3); fx.sparks(hero.chest, 24, '#a6efff', 14); hero.safe = Math.max(hero.safe, 0.6); return true; },
    clear() { ward.t = burn.t = 0; dragon = null; falls.forEach((f) => { f.on = false; f.m.visible = false; }); ring.forEach((m) => { m.visible = false; }); ice.forEach((s) => { s.t = 9; s.m.visible = false; }); },
    update(dt, t) {
      for (const s of ice) if (s.t < 5) { s.t += dt; const k = smooth(0, 0.11, s.t) * (1 - smooth(1.5, 2.2, s.t)); s.m.scale.set(0.5 + k * 0.8, Math.max(0.01, k * s.h), 0.5 + k * 0.8); if (s.t > 2.25) { s.t = 9; s.m.visible = false; } }
      if (dragon) {
        const d = dragon; d.t += dt; if (g.locked()) g.aim(d.to); tmp.copy(d.to).sub(d.p); const l = tmp.length(); tmp.multiplyScalar((28 + d.t * 14) / (l || 1)); d.v.lerp(tmp, 1 - Math.exp(-(2.2 + d.t * 3) * dt)); d.p.addScaledVector(d.v, dt); d.p.y = Math.max(d.p.y, groundAt(d.p.x, d.p.z) + 0.8); tmp2.set(-d.v.z, 0, d.v.x).normalize();
        for (let i = 0; i < 5; i++) { const w = Math.sin(d.t * 15 - i * 0.35) * 1.3; fx.emit({ x: d.p.x - d.v.x * dt * i * 0.2 + tmp2.x * w, y: d.p.y + Math.cos(d.t * 12 - i * 0.35) * 1.1, z: d.p.z - d.v.z * dt * i * 0.2 + tmp2.z * w }, Z.set(rnd(1, -1), rnd(2.5), rnd(1, -1)), { life: rnd(0.75, 0.4), size: rnd(2.6, 1.4), color: ['#ff5a1c', '#ff9a2e', '#ffd35a'][i % 3], alpha: 0.85, drag: 1.5 }); } fx.emit(d.p, Z.set(0, 0, 0), { life: 0.12, size: 4.5, color: '#ffe9a0' }); g.wreck(d.p.x, d.p.z, 1.8, 3, d.p.y);
        if (l < 4.6 || g.reach(d.p) || d.t > 3.5) { g.sound.play('boom'); g.shake(0.5); fx.flash(d.p, '#ff8a2e', 18, 0.35); fx.sparks(d.p, 34, '#ffb347', 16, 0.5); g.wreck(d.p.x, d.p.z, 4, 6, d.p.y); if (g.reach(d.p, 3)) { g.strike(150, 9, d.p, { cls: 'big', color: '#ffb347' }); burn = { t: 3.2, tick: 0.3 }; } dragon = null; }
      }
      if (burn.t > 0) { burn.t -= dt; burn.tick -= dt; const p = g.aim(tmp); for (let i = 0; i < 2; i++) fx.emit({ x: p.x + rnd(2.5, -2.5), y: p.y + rnd(3, -3), z: p.z + rnd(2.5, -2.5) }, Z.set(0, rnd(6, 2), 0), { life: 0.5, size: 1.6, color: '#ff7a26' }); if (burn.tick <= 0) { burn.tick = 0.4; g.strike(21, 0.4, p.clone(), { n: 4, color: '#ff9a3a' }); } }
      for (const f of falls) if (f.on) { if (!f.stuck) { f.y -= 78 * dt; if (Math.random() < 0.6) fx.emit({ x: f.x, y: f.y + 2, z: f.z }, Z.set(0, 0, 0), { life: 0.25, size: 0.6, color: '#74dcff' }); if (f.y <= f.end + 1) { f.stuck = 0.001; f.y = f.end + 1; const p = tmp2.set(f.x, f.y, f.z); fx.sparks(p, 5, '#a6efff', 8); if (f.end < 1.5) g.wreck(f.x, f.z, 1.6, 3); g.sound.play('hit'); if (g.reach(p, 5.5)) g.strike(27, 0.9, p.clone(), { n: 5 }); } } else { f.stuck += dt; if (f.stuck > 0.5) { f.on = false; f.m.visible = false; } } f.m.position.set(f.x, f.y, f.z); }
      ward.t -= dt; const on = ward.t > 0; ring.forEach((m, i) => { m.visible = on && i < ward.n * 3; if (m.visible) { const a = t * 4.2 + (i / (ward.n * 3)) * 6.283; m.position.set(hero.pos.x + Math.cos(a) * 1.75, hero.pos.y + 1.2 + Math.sin(t * 3 + i) * 0.15, hero.pos.z + Math.sin(a) * 1.75); m.rotation.set(Math.PI * clamp(0.06), -a, 0); } }); if (on) { ward.tick -= dt; if (ward.tick <= 0 && g.near(8.8)) { ward.tick = 0.42; g.sound.play('blade'); g.strike(24, 0.8, g.target(hero.chest, 7, 1), { n: 5 }); } }
    },
  };
}
