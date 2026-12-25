// 허공섭물: 손을 뻗어 바위와 나무와 졸개를 통째로 들어 올리고, 던진다. 각성하면 석탑과 집과 돌기둥까지 든다.
import * as THREE from '../vendor/three.module.min.js';
import { groundAt, clamp, lerp, damp, rnd } from './util.js';

const COST = 9, HOLD = 9;

/** on: { hero, solid, mobs, target, reach, strike, own, number, topple, take(it), fx, sound, shake, pause, say, stir, spare() } */
export function createGrip(scene, on) {
  const { hero, fx, sound } = on, root = new THREE.Group(); scene.add(root); root.visible = false; const v = () => new THREE.Vector3(), P = v(), D = v(); let held = null, shot = null, look = 0, near = null;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), new THREE.MeshBasicMaterial({ color: '#9fe9ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); ring.visible = false; scene.add(ring);
  /** 들 수 있나. 한 손에는 사람 키만 한 것, 각성하면 집채만 한 것까지. */
  const fits = (it) => !it.fixed && !it.shard && !it.hall && it.kind !== 'st' && it.kind !== 'cp' && it.kind !== 'gl' && (hero.mad > 0 ? it.name !== '금당' && it.name !== '산문' : it.tree || (it.S ? it.r < 2.7 && it.h < 9.5 : !it.big && it.name !== '석탑'));
  /** 보는 쪽에서 가장 잡기 좋은 것. 졸개가 코앞이면 졸개부터. */
  const seek = (yaw) => {
    const fx_ = -Math.sin(yaw), fz = -Math.cos(yaw); let best = null, low = 1e9; const look_ = (x, y, z, r, what, bias) => { const dx = x - hero.pos.x, dz = z - hero.pos.z, d = Math.hypot(dx, dz), far = Math.max(0, d - r), c = d < 0.1 ? 1 : (dx * fx_ + dz * fz) / d; if (far > 13 || Math.abs(y - hero.pos.y) > 9 || c < 0.1 && far > 3) return; const s = far * (1.9 - c) + bias; if (s < low) { low = s; best = what; } };
    on.solid.near(hero.pos.x, hero.pos.z, 13, (it, a, b) => { if (!fits(it) || it.small && it.r < 0.75) return; look_(it.x + a, it.y ?? it.base?.y ?? it.g.position.y, it.z + b, it.r, { it, x: it.x + a, z: it.z + b }, it.tree ? 2.5 : 0); });
    for (const m of on.mobs.near(hero.pos, 13, true)) if (m.camp?.mobs && m.rank !== 2 && !m.foe && !m.held) look_(m.pos.x, m.pos.y, m.pos.z, 0.6, { m, x: m.pos.x, z: m.pos.z }, 1.5); return best;
  };
  const drop = () => { if (held?.m) on.mobs.reel(held.m); held = null; root.clear(); root.visible = false; };
  const burst = (s, p) => {
    const big = s.big, gy = groundAt(p.x, p.z), stuff = s.stuff; if (s.m) on.mobs.reel(s.m); root.clear(); root.visible = false; shot = null;
    sound.play(s.m ? 'thump' : stuff === 'clay' ? 'clay' : stuff === 'wood' ? 'timber' : 'crack', p); sound.play('boom', p); on.shake(clamp(0.35 + big * 0.14, 0, 1.2)); fx.flash(p, '#ffe2a0', 7 + big * 2.4); fx.dust({ x: p.x, y: Math.max(gy, p.y - 1), z: p.z }, 10 + big * 4, 1 + big * 0.6, 2.4 + big * 0.3); if (!s.m) fx.debris(p, clamp(6 + big * 3, 6, 18) | 0, 9 + big, 0.3 + big * 0.07); fx.flair.ring(p, 5 + big * 2.2, '#ffe2a0', 0.45);
    on.topple(p.x, p.z, 1.4 + big * 0.7, 2 + big, p.y); const dmg = (s.m ? 95 : 70 + 34 * big) * (hero.mad > 0 ? 1.25 : 1), r = 3 + big * 1.1, got = on.reach(p, 2.2 + big * 0.8); if (got) on.strike(dmg, 5 + big * 3, p.clone(), { cls: 'big', n: 20, color: '#ffe2a0', qi: 4 });
    let n = got ? 1 : 0; if (s.m?.alive) { on.hurt(s.m, 70, p); n++; } for (const m of on.mobs.near(p, r + 1.5, true)) if (m !== s.m && m !== got && m.alive) { on.hurt(m, dmg * 0.6, p); n++; }
    if (n > 1) { on.say(`한 번에 ${n}!`, 'gold', 0.9); on.pause(0.25, 0.3); on.stir(2 * n); }
  };
  const X = {
    get held() { return held; }, get shot() { return shot; }, get near() { return near; },
    reset() { drop(); if (shot?.m) on.mobs.reel(shot.m); shot = null; near = null; ring.visible = false; },
    /** 비었으면 잡고, 들고 있으면 던진다. */
    use(yaw) { if (held) return X.toss(); if (shot || hero.dead || hero.stun > 0 || hero.swim) return false; const w = seek(yaw); if (!w) { on.say('들 만한 것이 없다', '', 0.8); return false; } if (hero.qi < COST) { on.say('내공이 모자란다', '', 0.8); return false; }
      hero.qi -= COST; hero.pose('sky', 0.4); sound.play('charge'); sound.play('leap'); const from = v(), H = held = { t: 0, from, yaw: rnd(6.28) };
      if (w.m) { const m = w.m; Object.assign(H, { m, big: 0.6, stuff: 'flesh', half: 0.9, k: 1 }); m.held = { lean: 0 }; m.push.set(0, 0, 0); from.copy(m.pos); }
      else { const { it } = w, S = on.solid.shapeOf(it), y0 = Math.min(...S.parts.map((q) => q.y0)), y1 = Math.max(...S.parts.map((q) => q.y1)), half = Math.max(0.5, (y1 - y0) / 2, Math.min(S.far, it.r * 1.3)), g = on.take(it), base = it.tree ? it.base.y : it.S ? it.y : it.g.position.y; if (!it.S && !it.tree) g.rotation.y = it.g.rotation.y; const mid = (y0 + y1) / 2 - base; g.position.y = -mid; root.clear(); root.add(g); root.visible = true; Object.assign(H, { big: clamp(it.r * 0.8 + it.h * 0.08, 0.7, 5), stuff: it.stuff, half, k: Math.min(1, 1.25 / half), tall: it.tree || half > it.r * 1.8 }); from.set(w.x, base + mid, w.z); const p = { x: w.x, y: base + 0.3, z: w.z }; fx.dust(p, 5, it.r, 1.5); fx.debris(p, 5, 7, 0.25); on.shake(0.25 + 0.08 * H.big); sound.play(it.stuff === 'wood' ? 'timber' : 'rock', p); }
      H.pos = from.clone(); return true; },
    toss(to = null) { if (!held || held.t < 0.18 || hero.dead) return false; const H = held; held = null; hero.pose('palm', 0.4); hero.face?.(on.foe()); to ??= on.locked() ? on.target(H.pos, 46, 0.3) : on.pick(H.pos); D.copy(to).sub(H.pos); const d = D.length() || 1; sound.play('palm'); sound.play('sweep'); on.shake(0.2); shot = { ...H, t: 0, vel: D.clone().multiplyScalar(58 / d), left: d + 14, grow: H.k, homing: on.locked() }; shot.vel.y += d * 0.06; return true; },
    update(dt, t, yaw, idle) {
      if (held) {
        const H = held; H.t += dt; if (hero.dead || H.m && !(H.m.alive && H.m.held)) { if (H.m) drop(); else { const p = H.pos.clone(); held = null; burst(H, p); } return; } if (H.t > HOLD) { X.toss(P.set(hero.pos.x - Math.sin(yaw) * 9, groundAt(hero.pos.x, hero.pos.z), hero.pos.z - Math.cos(yaw) * 9)); return; }
        const s = Math.sin(yaw), c = Math.cos(yaw), k = clamp(H.t / 0.4), r = H.half * H.k; P.set(hero.pos.x + c * (0.5 + r * 0.6) - s * 1.8, hero.pos.y + 2.1 + r * 0.9 + Math.sin(t * 3) * 0.14, hero.pos.z - s * (0.5 + r * 0.6) - c * 1.8); if (H.m) P.y -= 0.6; H.pos.lerpVectors(H.from, P, 1 - (1 - k) ** 3); if (k >= 1) H.from.copy(P);
        H.yaw += dt * 1.1; if (H.m) { H.m.pos.copy(H.pos); H.m.yaw = H.yaw; H.m.held.lean = 0.5 + Math.sin(t * 9) * 0.25; } else { root.position.copy(H.pos); root.rotation.set(H.tall ? 1.15 * k : 0.25 * k, H.yaw, 0); root.scale.setScalar(lerp(1, H.k, k)); }
        if (Math.random() < dt * 40) { const a = rnd(6.28); fx.emit(D.set(H.pos.x + Math.cos(a) * r, H.pos.y + rnd(r, -r), H.pos.z + Math.sin(a) * r), P.set(-Math.cos(a), rnd(2), -Math.sin(a)), { life: 0.4, size: 0.6, color: '#9fe9ff' }); }
      }
      if (shot) {
        const S = shot, p = S.pos; S.t += dt; if (S.homing && on.locked()) { on.aim(P).sub(p); const l = P.length() || 1; S.vel.lerp(P.multiplyScalar(62 / l), 1 - Math.exp(-7 * dt)); } else S.vel.y -= 9 * dt; const n = Math.max(1, Math.ceil(S.vel.length() * dt / 0.9)); let hit = S.t > 2.6 || (S.left -= S.vel.length() * dt) < 0;
        for (let i = 0; i < n && !hit; i++) { p.addScaledVector(S.vel, dt / n); if (p.y - 0.3 < groundAt(p.x, p.z) || on.reach(p, 0.8 + S.big * 0.5)) hit = true; else if (S.t > 0.06) { D.copy(p); if (on.solid.push(D, 0.4, 0.8, { step: 0, stand: false }).hit) hit = true; } }
        if (S.m) { if (S.m.alive) { S.m.pos.copy(p); S.m.yaw += dt * 22; if (S.m.held) S.m.held.lean = 1.4; } } else { S.grow = damp(S.grow, 1, 6, dt); root.position.copy(p); root.rotation.x += dt * 9; root.rotation.y += dt * 3; root.scale.setScalar(S.grow); } if (Math.random() < 0.8) fx.dust(p, 1, 0.5, 1.6); if (hit) burst(S, p.clone());
      }
      // 들 수 있는 것에 고리를 두른다
      if ((look -= dt) < 0) { look = 0.12; near = !held && !shot && idle ? seek(yaw) : null; } const w = near && !held ? near : null; ring.visible = Boolean(w); if (w) { const it = w.it, r = it ? clamp(it.r + 0.3, 0.8, 5) : 1; ring.position.set(w.m ? w.m.pos.x : w.x, (w.m ? w.m.pos.y : groundAt(w.x, w.z)) + 0.35, w.m ? w.m.pos.z : w.z); ring.scale.setScalar(r * (1 + Math.sin(t * 6) * 0.05)); ring.rotation.set(Math.PI / 2, 0, 0); }
    },
  };
  return X;
}
