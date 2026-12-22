// 던전 버스트 — 화려함 담당: 입자, 베기 궤적, 충격파, 번개, 빛기둥, 경고 표시, 데미지 숫자
import * as THREE from 'three';
import { G, rand, $, toScreen } from './core.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const live = [];               // 갱신되는 메시 효과들
export const TEX = {};

/* ---------- 캔버스로 만든 텍스처 ---------- */
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeTextures() {
  TEX.glow = canvasTex(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TEX.spark = canvasTex(32, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TEX.circle = canvasTex(512, magicCircle);
}
// 마법진: 동심원, 육망성, 절차로 그린 룬
function magicCircle(g, s) {
  const c = s / 2; g.translate(c, c); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  ring(c * 0.97, 6); ring(c * 0.9, 2); ring(c * 0.66, 4); ring(c * 0.6, 1.5); ring(c * 0.22, 3);
  for (let k = 0; k < 2; k++) { g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2; const x = Math.cos(a) * c * 0.6, y = Math.sin(a) * c * 0.6; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 36; i++) { // 룬 글자
    const a = (i / 36) * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -c * 0.78); g.lineWidth = 2.4; g.beginPath();
    const n = 2 + Math.floor(rnd() * 3); for (let j = 0; j < n; j++) { const x0 = (rnd() - 0.5) * 16, y0 = (rnd() - 0.5) * 20, x1 = (rnd() - 0.5) * 16, y1 = (rnd() - 0.5) * 20; g.moveTo(x0, y0); g.lineTo(x1, y1); }
    g.stroke(); g.restore();
  }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * c * 0.935, Math.sin(a) * c * 0.935, 6, 0, Math.PI * 2); g.fill(); }
}

/* ---------- 입자 ---------- */
const PN = 5000;
let P = null;
export function initParticles(scene) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(PN * 3), col = new Float32Array(PN * 3), size = new Float32Array(PN), alpha = new Float32Array(PN);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('pcolor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('psize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('palpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: TEX.spark }, uScale: { value: 600 } },
    vertexShader: `attribute float psize; attribute float palpha; attribute vec3 pcolor; varying vec3 vC; varying float vA; uniform float uScale;
      void main(){ vC=pcolor; vA=palpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=psize*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t=texture2D(map,gl_PointCoord); if(vA<=0.003) discard; gl_FragColor=vec4(vC*t.r, t.r*vA); }`,
    ...ADD,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 10; scene.add(pts);
  P = { geo, mat, pos, col, size, alpha, vel: new Float32Array(PN * 3), life: new Float32Array(PN), max: new Float32Array(PN), s0: new Float32Array(PN), s1: new Float32Array(PN), grav: new Float32Array(PN), drag: new Float32Array(PN), c: new Float32Array(PN * 3), head: 0 };
}
export function setParticleScale(h, fov) { if (P) P.mat.uniforms.uScale.value = h / (2 * Math.tan((fov * Math.PI) / 360)); }
const _c = new THREE.Color();
// o: n, color, k(밝기), speed, up, size, size1, life, grav, drag, spread('sphere'|'ring'|'up'|'dir'), dir:[x,z], cone, r(시작 반경)
export function emit(x, y, z, o = {}) {
  if (!P) return; const n = Math.round((o.n || 10) * G.quality);
  _c.set(o.color ?? 0xffffff); const k = o.k ?? 2;
  for (let j = 0; j < n; j++) {
    const i = P.head; P.head = (P.head + 1) % PN;
    const sp = (o.speed ?? 4) * rand(0.35, 1);
    let vx, vy, vz;
    const sh = o.spread || 'sphere';
    if (sh === 'ring') { const a = Math.random() * Math.PI * 2; vx = Math.sin(a) * sp; vz = Math.cos(a) * sp; vy = (o.up ?? 0.5) * rand(0, 1) * sp; }
    else if (sh === 'dir') { const a = Math.atan2(o.dir[0], o.dir[1]) + rand(-1, 1) * (o.cone ?? 0.5); vx = Math.sin(a) * sp; vz = Math.cos(a) * sp; vy = rand(-0.2, 1) * (o.up ?? 0.4) * sp; }
    else if (sh === 'up') { vx = rand(-1, 1) * sp * 0.3; vz = rand(-1, 1) * sp * 0.3; vy = sp * rand(0.5, 1); }
    else { const u = rand(-1, 1), a = Math.random() * Math.PI * 2, q = Math.sqrt(1 - u * u); vx = q * Math.cos(a) * sp; vz = q * Math.sin(a) * sp; vy = (u * 0.5 + (o.up ?? 0.35)) * sp; }
    const rr = o.r || 0, ra = Math.random() * Math.PI * 2;
    P.pos[i * 3] = x + (rr ? Math.sin(ra) * rr * Math.random() : 0); P.pos[i * 3 + 1] = y + (o.ry ? rand(0, o.ry) : 0); P.pos[i * 3 + 2] = z + (rr ? Math.cos(ra) * rr * Math.random() : 0);
    P.vel[i * 3] = vx; P.vel[i * 3 + 1] = vy; P.vel[i * 3 + 2] = vz;
    const l = (o.life ?? 0.6) * rand(0.6, 1.2); P.life[i] = l; P.max[i] = l;
    P.s0[i] = (o.size ?? 0.25) * rand(0.6, 1.3); P.s1[i] = o.size1 ?? 0;
    P.grav[i] = o.grav ?? 4; P.drag[i] = o.drag ?? 2.5;
    const v = o.vary ?? 0.15; P.c[i * 3] = _c.r * k * rand(1 - v, 1 + v); P.c[i * 3 + 1] = _c.g * k * rand(1 - v, 1 + v); P.c[i * 3 + 2] = _c.b * k * rand(1 - v, 1 + v);
  }
}
function updateParticles(dt) {
  const p = P; if (!p) return;
  for (let i = 0; i < PN; i++) {
    if (p.life[i] <= 0) { if (p.alpha[i] !== 0) { p.alpha[i] = 0; p.size[i] = 0; } continue; }
    p.life[i] -= dt; const t = 1 - p.life[i] / p.max[i], dr = Math.exp(-p.drag[i] * dt);
    p.vel[i * 3] *= dr; p.vel[i * 3 + 2] *= dr; p.vel[i * 3 + 1] = p.vel[i * 3 + 1] * dr - p.grav[i] * dt;
    p.pos[i * 3] += p.vel[i * 3] * dt; p.pos[i * 3 + 1] += p.vel[i * 3 + 1] * dt; p.pos[i * 3 + 2] += p.vel[i * 3 + 2] * dt;
    if (p.pos[i * 3 + 1] < 0.03) { p.pos[i * 3 + 1] = 0.03; p.vel[i * 3 + 1] *= -0.3; }
    p.size[i] = p.s0[i] + (p.s1[i] - p.s0[i]) * t;
    p.alpha[i] = t < 0.1 ? t * 10 : 1 - (t - 0.1) / 0.9;
    p.col[i * 3] = p.c[i * 3]; p.col[i * 3 + 1] = p.c[i * 3 + 1]; p.col[i * 3 + 2] = p.c[i * 3 + 2];
  }
  const a = p.geo.attributes; a.position.needsUpdate = a.pcolor.needsUpdate = a.psize.needsUpdate = a.palpha.needsUpdate = true;
}

/* ---------- 기하: 바닥(XZ)에 놓이는 부채꼴·고리 ---------- */
// 각도 a 의 방향 = (sin a, cos a) — 모델이 보는 쪽과 같다
function arcGeo(r0, r1, a0, a1, seg = 28) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, a = a0 + (a1 - a0) * t, s = Math.sin(a), c = Math.cos(a);
    pos.push(s * r0, 0, c * r0, s * r1, 0, c * r1); uv.push(t, 0, t, 1);
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const RING = arcGeo(0.72, 1, 0, Math.PI * 2, 64);
const DISC = arcGeo(0, 1, 0, Math.PI * 2, 48);

const vsUv = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const col3 = (c, k) => new THREE.Color(c).multiplyScalar(k);

function add(mesh, upd) { G.scene.add(mesh); live.push({ mesh, upd, t: 0 }); return mesh; }
function kill(m) { G.scene.remove(m); if (m.geometry && m.geometry.userData.own) m.geometry.dispose(); if (m.material) m.material.dispose(); }

// 칼 궤적: 부채꼴을 머리부터 그려 나가며 사라진다
export function slash(x, y, z, ang, o = {}) {
  const r = o.r || 2.6, half = o.arc || 1.3, dir = o.rev ? -1 : 1;
  const g = arcGeo(r * (o.inner ?? 0.35), r, ang - half * dir, ang + half * dir, 32); g.userData.own = true;
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: col3(o.color ?? 0xbfe8ff, o.k ?? 3) }, uP: { value: 0 }, uO: { value: 1 } }, vertexShader: vsUv,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uP, uO;
      void main(){ float d=uP-vUv.x; if(d<0.) discard; float tail=smoothstep(.75,0.,d);
        float edge=smoothstep(.0,.9,vUv.y)*(1.-smoothstep(.9,1.,vUv.y)); float core=smoothstep(.7,.97,vUv.y)*(1.-smoothstep(.97,1.,vUv.y));
        float a=(edge*.55+core*1.6)*tail*uO; gl_FragColor=vec4(uC*(edge*.6+core*1.8)*tail*uO, a); }` });
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); if (o.tilt) m.rotation.z = o.tilt; m.renderOrder = 11;
  const life = o.life || 0.28;
  return add(m, (L, dt) => { L.t += dt; const t = L.t / life; mat.uniforms.uP.value = Math.min(1.4, t * 2.2); mat.uniforms.uO.value = 1 - Math.max(0, (t - 0.45) / 0.55); m.scale.setScalar(1 + t * 0.12); return t < 1; });
}
// 바닥 충격파 고리
export function ring(x, z, o = {}) {
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: col3(o.color ?? 0xffffff, o.k ?? 2.5) }, uO: { value: 1 } }, vertexShader: vsUv,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uO; void main(){ float a=smoothstep(0.,1.,vUv.y)*(1.-smoothstep(.82,1.,vUv.y)); gl_FragColor=vec4(uC*a*uO,a*uO); }` });
  const m = new THREE.Mesh(RING, mat); m.position.set(x, o.y ?? 0.06, z); m.renderOrder = 11;
  const r0 = o.r0 ?? 0.3, r1 = o.r1 ?? 4, life = o.life ?? 0.45;
  return add(m, (L, dt) => { L.t += dt; const t = L.t / life, e = 1 - Math.pow(1 - Math.min(1, t), 3); m.scale.setScalar(r0 + (r1 - r0) * e); mat.uniforms.uO.value = 1 - t; return t < 1; });
}
// 빛기둥
const CYL = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
export function pillar(x, z, o = {}) {
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: col3(o.color ?? 0xffe3a0, o.k ?? 2.5) }, uO: { value: 1 }, uT: { value: 0 } }, vertexShader: vsUv,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uO,uT; void main(){ float f=pow(1.-vUv.y,1.6); float s=.75+.25*sin(vUv.x*40.+uT*12.-vUv.y*8.); gl_FragColor=vec4(uC*f*s*uO,f*uO); }` });
  const m = new THREE.Mesh(CYL, mat); m.position.set(x, 0, z); const r = o.r ?? 1, h = Math.min(o.h ?? 6, 7.5), life = o.life ?? 0.7; // 카메라를 뚫지 않게 높이 제한
  return add(m, (L, dt) => { L.t += dt; const t = L.t / life; mat.uniforms.uT.value = L.t; m.scale.set(r * (1 - t * 0.6), h * Math.min(1, t * 6), r * (1 - t * 0.6)); mat.uniforms.uO.value = 1 - t; return t < 1; });
}
// 떠 있는 빛 (스프라이트)
export function glow(x, y, z, o = {}) {
  // 화면을 하얗게 덮지 않도록 크기·밝기를 제한하고, 바닥에 잘리지 않게 깊이 검사를 끈다
  const mat = new THREE.SpriteMaterial({ map: TEX.glow, color: col3(o.color ?? 0xffffff, Math.min(o.k ?? 1.8, 2.2)), ...ADD, depthTest: false });
  const s = new THREE.Sprite(mat); s.position.set(x, y, z); const sz = Math.min(o.size ?? 3, 6.5) * 0.85, life = o.life ?? 0.3; s.scale.setScalar(sz); s.renderOrder = 12;
  return add(s, (L, dt) => { L.t += dt; const t = L.t / life; s.scale.setScalar(sz * (1 + t * (o.grow ?? 0.5))); mat.opacity = 1 - t; return t < 1; });
}
// 번개: 꺾인 띠를 잠깐 여러 번 다시 그린다
export function lightning(a, b, o = {}) {
  const life = o.life ?? 0.22, w = o.w ?? 0.35, c = col3(o.color ?? 0xa8e6ff, o.k ?? 4);
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: c }, uO: { value: 1 } }, vertexShader: vsUv,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uO; void main(){ float d=abs(vUv.y-.5)*2.; float a=pow(1.-d,2.2); gl_FragColor=vec4(mix(uC,vec3(4.),pow(1.-d,8.))*a*uO,a*uO); }` });
  const m = new THREE.Mesh(boltGeo(a, b, w), mat); m.renderOrder = 12;
  return add(m, (L, dt) => { L.t += dt; L.k = (L.k || 0) + dt; if (L.k > 0.045) { L.k = 0; m.geometry.dispose(); m.geometry = boltGeo(a, b, w); } mat.uniforms.uO.value = 1 - L.t / life; return L.t < life; });
}
function boltGeo(a, b, w) {
  const n = 12, pts = [], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1;
  const px = -dz / L, pz = dx / L;
  for (let i = 0; i <= n; i++) { const t = i / n, j = i === 0 || i === n ? 0 : rand(-1, 1) * Math.min(0.9, L * 0.12); pts.push([a.x + dx * t + px * j, a.y + dy * t + rand(-0.15, 0.15) * (i % n ? 1 : 0), a.z + dz * t + pz * j]); }
  const pos = [], uv = [], idx = [];
  pts.forEach((p, i) => { pos.push(p[0] - px * w, p[1], p[2] - pz * w, p[0] + px * w, p[1], p[2] + pz * w); uv.push(i / n, 0, i / n, 1); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.own = true; return g;
}
// 바닥 마법진 (소환·궁극기·레벨업)
export function sigil(x, z, o = {}) {
  const mat = new THREE.MeshBasicMaterial({ map: TEX.circle, color: col3(o.color ?? 0xb47cff, o.k ?? 2), ...ADD });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); m.geometry.userData.own = true;
  m.position.set(x, 0.05, z); const r = o.r ?? 2, life = o.life ?? 1;
  return add(m, (L, dt) => { L.t += dt; const t = L.t / life; const sIn = Math.min(1, L.t / 0.18); m.scale.setScalar(r * 2 * (0.6 + 0.4 * sIn)); m.rotation.y += dt * (o.spin ?? 1.5); mat.opacity = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25; if (o.follow) m.position.set(o.follow.x, 0.05, o.follow.z); return t < 1; });
}
// 경고 표시: 원 / 부채꼴 / 선. 안쪽이 차오르면 터진다.
export function warn(kind, x, z, o = {}) {
  let g;
  if (kind === 'line') { g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5); }
  else g = o.arc ? arcGeo(0, 1, -o.arc, o.arc, 32) : DISC;
  if (g !== DISC) g.userData.own = true;
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: col3(o.color ?? 0xff2a4a, 1.3) }, uP: { value: 0 }, uO: { value: 1 }, uL: { value: kind === 'line' ? 1 : 0 } }, vertexShader: vsUv,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uP,uO,uL;
      void main(){ float r = uL>.5 ? vUv.y : vUv.y; float side = uL>.5 ? abs(vUv.x-.5)*2. : 0.;
        float edge = uL>.5 ? smoothstep(.8,1.,side) : smoothstep(.9,1.,r);
        float fill = step(r,uP)*.45 + .12; float a=(fill+edge*.9)*uO; gl_FragColor=vec4(uC*a,a); }` });
  const m = new THREE.Mesh(g, mat); m.position.set(x, 0.07, z); m.renderOrder = 9;
  if (kind === 'line') { m.scale.set(o.w ?? 1, 1, o.len ?? 10); m.rotation.y = o.ang || 0; }
  else { m.scale.setScalar(o.r ?? 2); m.rotation.y = o.ang || 0; }
  const life = o.life ?? 1;
  const L = add(m, (L, dt) => { L.t += dt; const t = L.t / life; mat.uniforms.uP.value = Math.min(1, t); if (o.follow) { m.position.x = o.follow.x; m.position.z = o.follow.z; if (o.followAng) m.rotation.y = o.followAng(); } mat.uniforms.uO.value = t > 1 ? 0 : 0.75 + 0.25 * Math.sin(L.t * 30); return t < 1 && !L.dead; });
  return { mesh: m, cancel() { const r = live.find(q => q.mesh === m); if (r) r.dead = true; } };
}
// 매 프레임 따라가는 장판 (독 구름, 불바닥 등) — dur 동안
export function zone(x, z, o = {}) {
  const mat = new THREE.MeshBasicMaterial({ map: TEX.glow, color: col3(o.color ?? 0x7dff6a, o.k ?? 0.9), ...ADD });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); m.geometry.userData.own = true;
  m.position.set(x, 0.06, z); m.scale.setScalar((o.r ?? 3) * 2.4); const life = o.life ?? 3;
  return add(m, (L, dt) => { L.t += dt; const t = L.t / life; mat.opacity = Math.min(1, L.t * 5) * (t > 0.8 ? (1 - t) / 0.2 : 1) * (0.85 + 0.15 * Math.sin(L.t * 6)); return t < 1; });
}
// 오래 남는 회전 마법진 (방 가운데 장식 등)
export function persistentSigil(x, z, r, color, k) {
  const mat = new THREE.MeshBasicMaterial({ map: TEX.circle, color: col3(color, k), ...ADD, opacity: 0.85 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), mat); m.position.set(x, 0.04, z); G.scene.add(m); return m;
}

/* ---------- 순간 빛 ---------- */
const lights = []; let li = 0;
export function initLights(scene) { for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.position.set(0, -50, 0); scene.add(l); lights.push({ l, t: 0, life: 1, i0: 0 }); } }
export function flashLight(x, y, z, color, intensity = 30, dist = 10, life = 0.25) {
  const L = lights[li]; li = (li + 1) % lights.length; L.l.color.set(color); L.l.position.set(x, y, z); L.l.distance = dist; L.i0 = intensity; L.t = 0; L.life = life; L.l.intensity = intensity;
}

/* ---------- 화면 ---------- */
const flashEl = () => $('flash');
export function screenFlash(color = '#fff', a = 0.6, ms = 180) {
  const f = flashEl(); f.style.background = color; f.style.transition = 'none'; f.style.opacity = a;
  requestAnimationFrame(() => { f.style.transition = `opacity ${ms}ms ease-out`; f.style.opacity = 0; });
}
export function shake(a) { G.shake = Math.min(1.2, G.shake + a); }
export function hitstop(s) { G.hitstop = Math.max(G.hitstop, s); }
export function slowmo(k, s) { G.slowK = k; G.slowT = s; }

/* ---------- 데미지 숫자 ---------- */
const nums = []; let numEl = null;
export function num(x, y, z, v, cls = '') {
  if (!numEl) numEl = $('dmg');
  let n = nums.find(q => !q.on);
  if (!n) { if (nums.length > 90) n = nums[0]; else { const el = document.createElement('div'); numEl.appendChild(el); n = { el }; nums.push(n); } }
  n.on = true; n.x = x + rand(-0.3, 0.3); n.y = y; n.z = z + rand(-0.3, 0.3); n.t = 0; n.life = cls === 'c' ? 0.9 : 0.7; n.vx = rand(-0.6, 0.6);
  n.el.className = cls; n.el.textContent = typeof v === 'number' ? Math.round(v) : v; n.el.style.display = 'block';
}
const _s = {};
function updateNums(dt) {
  for (const n of nums) {
    if (!n.on) continue; n.t += dt; if (n.t > n.life) { n.on = false; n.el.style.display = 'none'; continue; }
    const k = n.t / n.life; toScreen(n.x + n.vx * k, n.y + 1.2 * Math.sqrt(k), n.z, _s);
    const sc = k < 0.12 ? 1.6 - k * 5 : 1; n.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
    n.el.style.transform = `translate(${_s.x}px,${_s.y}px) translate(-50%,-50%) scale(${sc})`;
  }
}

/* ---------- 매 프레임 ---------- */
export function updateFx(dt, rdt) {
  updateParticles(dt);
  for (let i = live.length - 1; i >= 0; i--) { const L = live[i]; if (!L.upd(L, dt)) { kill(L.mesh); live.splice(i, 1); } }
  for (const L of lights) { if (L.l.intensity <= 0) continue; L.t += dt; L.l.intensity = Math.max(0, L.i0 * (1 - L.t / L.life)); }
  updateNums(rdt);
}
export function clearFx() { for (const L of live) kill(L.mesh); live.length = 0; if (P) P.life.fill(0); for (const n of nums) { n.on = false; n.el.style.display = 'none'; } }
