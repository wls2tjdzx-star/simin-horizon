// 던전 버스트 — 움직이는 캐릭터의 바탕: 모델·애니메이션·그림자·번쩍임·상태이상
import * as THREE from 'three';
import { G, damp, angDiff } from './core.js';
import { cloneChar, CLIPS } from './assets.js';
import { TEX } from './fx.js';

const SHADOW_MAT = new THREE.MeshBasicMaterial({ map: null, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
const SHADOW_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const _tint = new THREE.Color();

export class Actor {
  constructor(charName, scale = 1) {
    const { root, mats } = cloneChar(charName);
    this.obj = new THREE.Group(); this.obj.add(root); this.root = root; this.mats = mats;
    this.obj.scale.setScalar(scale); this.scale = scale;
    this.mixer = new THREE.AnimationMixer(root);
    this.acts = {}; this.cur = null; this.curName = ''; this.oneShotT = 0;
    this.pos = this.obj.position; this.face = 0;
    this.kb = new THREE.Vector2();
    this.r = 0.45; this.hp = this.maxHp = 100; this.dead = false;
    this.flashT = 0; this.stun = 0; this.freeze = 0; this.slowT = 0; this.slowK = 1; this.burn = 0; this.burnDps = 0; this.poison = 0;
    this.glowColor = null; this.glowK = 0;
    if (!SHADOW_MAT.map) SHADOW_MAT.map = TEX.glow;
    this.shadow = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT); this.shadow.renderOrder = 1;
    G.scene.add(this.obj); G.scene.add(this.shadow);
  }
  act(name) {
    let a = this.acts[name];
    if (!a) { const c = CLIPS[name] || CLIPS.Idle_A; a = this.mixer.clipAction(c); this.acts[name] = a; }
    return a;
  }
  // 반복 동작
  loop(name, speed = 1, fade = 0.15) {
    if (this.oneShotT > 0) return;
    if (this.curName === name) { this.cur.timeScale = speed; return; }
    const a = this.act(name); a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1);
    if (this.cur) a.crossFadeFrom(this.cur, fade, false); a.play();
    this.cur = a; this.curName = name;
  }
  // 한 번 하는 동작: dur 동안 반복 동작으로 돌아가지 않는다
  once(name, speed = 1, fade = 0.08, hold) {
    const a = this.act(name); a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1);
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, false); a.play();
    this.cur = a; this.curName = name;
    this.oneShotT = hold ?? (a.getClip().duration / speed) * 0.92;
    return a;
  }
  stopOnce() { this.oneShotT = 0; }
  faceTo(ang, k = 18, dt = 0.016) { this.face += angDiff(this.face, ang) * Math.min(1, k * dt); this.obj.rotation.y = this.face; }
  faceNow(ang) { this.face = ang; this.obj.rotation.y = ang; }
  hitFlash(t = 0.12) { this.flashT = t; }
  // 상태이상·번쩍임 색을 재질 발광으로
  updateLook(dt) {
    if (this.flashT > 0) this.flashT -= dt;
    _tint.setRGB(0, 0, 0);
    if (this.glowColor) _tint.copy(this.glowColor).multiplyScalar(this.glowK);
    if (this.freeze > 0) _tint.setRGB(0.25, 0.6, 1.2);
    else if (this.poison > 0) _tint.setRGB(_tint.r + 0.1, _tint.g + 0.45, _tint.b + 0.05);
    else if (this.burn > 0) _tint.setRGB(_tint.r + 0.5, _tint.g + 0.18, _tint.b);
    if (this.flashT > 0) { const f = this.isBoss ? 0.25 : 0.5; _tint.setRGB(f, f * 0.96, f * 0.93); }
    for (const m of this.mats) m.emissive.copy(_tint);
  }
  updateBase(dt) {
    if (this.oneShotT > 0) this.oneShotT -= dt;
    const frozen = this.freeze > 0;
    this.mixer.update(frozen ? 0 : dt * (this.slowT > 0 ? this.slowK : 1));
    if (this.stun > 0) this.stun -= dt; if (this.freeze > 0) this.freeze -= dt; if (this.slowT > 0) this.slowT -= dt;
    if (this.poison > 0) this.poison -= dt;
    // 넉백
    if (this.kb.lengthSq() > 0.0004) { this.pos.x += this.kb.x * dt; this.pos.z += this.kb.y * dt; this.kb.multiplyScalar(Math.exp(-9 * dt)); }
    this.shadow.position.set(this.pos.x, 0.025, this.pos.z);
    const s = this.r * 3.2 * (1 - Math.min(0.5, this.pos.y * 0.15)); this.shadow.scale.set(s, 1, s);
    this.updateLook(dt);
  }
  push(x, z, power) { // (x,z) 에서 밀려난다
    const dx = this.pos.x - x, dz = this.pos.z - z, L = Math.hypot(dx, dz) || 1;
    const k = power * (this.kbRes ?? 1); this.kb.x += (dx / L) * k; this.kb.y += (dz / L) * k;
  }
  remove() { G.scene.remove(this.obj); G.scene.remove(this.shadow); this.mixer.stopAllAction(); }
}
