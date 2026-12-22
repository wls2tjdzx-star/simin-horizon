// 던전 버스트 — 무대: 지하 성채의 방 하나 (KayKit 던전 조각으로 쌓는다)
import * as THREE from 'three';
import { G, ARENA, PILLARS, rand } from './core.js';
import { meshParts, cloneProp } from './assets.js';
import { TEX, persistentSigil } from './fx.js';

export const W = { torches: [], torchLights: [], playerLight: null, sigil: null, embers: null, pillars: [] };

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x07040d);
  scene.fog = new THREE.FogExp2(0x0b0617, 0.022);

  // 빛
  scene.add(new THREE.HemisphereLight(0x7f72c8, 0x1a0f24, 1.25));
  const key = new THREE.DirectionalLight(0xc8d0ff, 1.5); key.position.set(-8, 18, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7a4a, 0.55); rim.position.set(10, 6, -14); scene.add(rim);
  W.playerLight = new THREE.PointLight(0xffc48a, 28, 11, 1.6); W.playerLight.position.set(0, 3.2, 0); scene.add(W.playerLight);

  // 바닥: 3m 타일 12×12 (+ 아래쪽은 어둠 속으로 두 줄 더)
  const T = 3, N = Math.round((ARENA * 2) / T);
  const fl = meshParts('floorTileLarge');
  const floorMat = fl.material.clone(); floorMat.color.setRGB(0.78, 0.74, 0.9);
  const cnt = N * (N + 3);
  const floor = new THREE.InstancedMesh(fl.geometry, floorMat, cnt);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), col = new THREE.Color();
  let k = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N + 3; j++) {
    p.set(-ARENA + T / 2 + i * T, -0.02, -ARENA + T / 2 + j * T);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.floor(Math.random() * 4) * Math.PI) / 2);
    m4.compose(p, q, s); floor.setMatrixAt(k, m4);
    const v = rand(0.78, 1.04); col.setRGB(v, v * rand(0.95, 1), v * rand(1, 1.08)); floor.setColorAt(k, col); k++;
  }
  floor.instanceMatrix.needsUpdate = true; scene.add(floor);

  // 벽: 위(북)·좌·우. 아래(남)는 카메라를 가리니 비워 두고 어둠으로 넘긴다
  const wl = meshParts('wall');
  const walls = new THREE.InstancedMesh(wl.geometry, wl.material, N * 3 + 2);
  k = 0;
  const putWall = (x, z, ang) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang); p.set(x, 0, z); m4.compose(p, q, s); walls.setMatrixAt(k++, m4); };
  for (let i = 0; i < N; i++) {
    const c = -ARENA + T / 2 + i * T;
    putWall(c, -ARENA - 0.375, 0);
    putWall(-ARENA - 0.375, c, Math.PI / 2);
    putWall(ARENA + 0.375, c, Math.PI / 2);
  }
  walls.count = k; walls.instanceMatrix.needsUpdate = true; scene.add(walls);

  // 기둥 (부딪힘 있음) + 기둥 밑 촛불
  for (const [x, z] of PILLARS) {
    const pl = cloneProp('pillar'); pl.position.set(x, 0, z); scene.add(pl);
    const mats = []; pl.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; mats.push(o.material); } });
    W.pillars.push({ x, z, mats, op: 1 });
    const cd = cloneProp('candleTriple'); cd.position.set(x + 0.75, 0, z + 0.7); scene.add(cd);
    addFlame(scene, x + 0.82, 0.92, z + 0.75, 0.42, 0xff9a40);
  }
  // 모서리 기둥 장식
  for (const [x, z] of [[-ARENA + 0.6, -ARENA + 0.6], [ARENA - 0.6, -ARENA + 0.6]]) { const pl = cloneProp('pillar'); pl.position.set(x, 0, z); pl.scale.set(1.1, 1.3, 1.1); scene.add(pl); }

  // 횃불과 깃발 (북쪽 벽)
  for (let i = 0; i < 6; i++) {
    const x = -ARENA + 3 + i * ((ARENA * 2 - 6) / 5);
    if (i % 2 === 0) { const b = cloneProp('bannerRed'); b.position.set(x, 0.2, -ARENA - 0.35); scene.add(b); }
    else torch(scene, x, -ARENA + 0.05, 0);
  }
  for (const zz of [-8, 8]) { torch(scene, -ARENA + 0.05, zz, Math.PI / 2); torch(scene, ARENA - 0.05, zz, -Math.PI / 2); }

  // 소품
  const props = [['barrelLarge', -ARENA + 1.4, -ARENA + 2.6, 0.7], ['barrelLarge', -ARENA + 2.6, -ARENA + 1.3, 0.6], ['barrelLarge', ARENA - 1.5, -ARENA + 2.4, 0.65],
    ['candleTriple', ARENA - 2.6, -ARENA + 1.2, 1], ['candleTriple', -ARENA + 1.2, ARENA - 3, 1], ['candleTriple', ARENA - 1.2, ARENA - 3, 1]];
  for (const [n, x, z, sc] of props) { const o = cloneProp(n); o.position.set(x, 0, z); o.scale.setScalar(sc); o.rotation.y = rand(0, 6); scene.add(o); if (n === 'candleTriple') addFlame(scene, x + 0.08 * sc, 0.92 * sc, z + 0.05, 0.42, 0xff9a40); }

  // 방 가운데 마법진 (보스가 이것으로 나온다)
  W.sigil = persistentSigil(0, 0, 6.5, 0x7d4dff, 0.55);
  W.sigil2 = persistentSigil(0, 0, 3.2, 0xff4d8a, 0.35);

  // 남쪽 끝: 바닥이 어둠 속으로 사라지게 검은 막
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(80, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07040d, transparent: true, opacity: 1, depthWrite: false,
    alphaMap: gradTex() }));
  veil.position.set(0, 0.03, ARENA + 7.5); veil.renderOrder = 2; scene.add(veil);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07040d })); under.position.y = -0.2; scene.add(under);

  // 떠다니는 불티
  const n = 140, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), sp = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = rand(-ARENA, ARENA); pos[i * 3 + 1] = rand(0, 6); pos[i * 3 + 2] = rand(-ARENA, ARENA); sp[i] = rand(0.2, 0.7); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const em = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.spark, color: new THREE.Color(1.6, 0.8, 0.45), size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  em.userData.sp = sp; scene.add(em); W.embers = em;
}

function gradTex() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(0.45, '#fff'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}

function torch(scene, x, z, ang) {
  const t = cloneProp('torchMounted'); t.position.set(x, 1.6, z); t.rotation.y = ang; scene.add(t);
  const fx = x + Math.sin(ang) * 0.45, fz = z + Math.cos(ang) * 0.45;
  const f = addFlame(scene, fx, 2.35, fz, 1.6, 0xff9040);
  if (W.torchLights.length < 4 && Math.abs(z + ARENA) < 1) {
    const l = new THREE.PointLight(0xff8a3a, 18, 12, 1.8); l.position.set(fx, 2.6, fz + 0.6); scene.add(l); W.torchLights.push({ l, base: 18, ph: rand(0, 9) });
  }
  return f;
}
function addFlame(scene, x, y, z, size, color) {
  const mat = new THREE.SpriteMaterial({ map: TEX.glow, color: new THREE.Color(color).multiplyScalar(2.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.setScalar(size); scene.add(s);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, color: new THREE.Color(4, 3, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  core.position.set(x, y - size * 0.05, z); core.scale.setScalar(size * 0.4); scene.add(core);
  W.torches.push({ s, size, ph: rand(0, 9), core });
  return s;
}

export function updateWorld(dt, t, focus) {
  for (const f of W.torches) { const k = 1 + Math.sin(t * 9 + f.ph) * 0.08 + Math.sin(t * 23 + f.ph * 2) * 0.05; f.s.scale.setScalar(f.size * k); f.core.scale.setScalar(f.size * 0.4 * k); }
  for (const L of W.torchLights) L.l.intensity = L.base * (0.85 + Math.sin(t * 11 + L.ph) * 0.08 + Math.sin(t * 27 + L.ph) * 0.07);
  if (W.sigil) { W.sigil.rotation.y += dt * 0.12; W.sigil2.rotation.y -= dt * 0.3; }
  // 카메라와 주인공 사이의 기둥은 반투명하게
  for (const P of W.pillars) {
    const hide = G.state !== 'title' && P.z > focus.z - 0.8 && P.z < focus.z + 9 && Math.abs(P.x - focus.x) < 3.2;
    P.op += ((hide ? 0.28 : 1) - P.op) * Math.min(1, dt * 8);
    for (const m of P.mats) { m.opacity = P.op; m.depthWrite = P.op > 0.95; }
  }
  if (W.embers) {
    const a = W.embers.geometry.attributes.position, sp = W.embers.userData.sp;
    for (let i = 0; i < sp.length; i++) { a.array[i * 3 + 1] += sp[i] * dt; a.array[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.2; if (a.array[i * 3 + 1] > 6.5) { a.array[i * 3 + 1] = 0; a.array[i * 3] = focus.x + rand(-14, 14); a.array[i * 3 + 2] = focus.z + rand(-12, 10); } }
    a.needsUpdate = true;
  }
}
