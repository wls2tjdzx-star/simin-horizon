// 떠도는 짐승과 요괴에게 입히는 자료실 모델. 싸움의 셈은 prowl.js가 그대로 하고, 여기서는 그 몸짓을 모델의 뼈에 옮긴다.
import * as THREE from '../vendor/three.module.min.js';
import { pet, puppet, stripes } from './puppet.js';
import { hide, coatOf, drape } from './skin.js';
import { damp } from './util.js';

const PI = Math.PI, sin = Math.sin, FOUR = { idle: 'Idle', walk: 'Walk', run: 'Run', jaw: ['Jaw', 0.6], neck: 'Neck', head: 'Head', legs: ['LeftFrontUpLeg', 'RightFrontUpLeg', 'LeftHindUpLeg', 'RightHindUpLeg'] }, FISH = { idle: 'Idle', walk: 'Swim', run: 'Swim fast', jaw: ['Jaw', 0.7], sea: true };
/** n 모델, k 크기의 몫(옛 몸에 견주어), pal 빛깔 옮기기(F 털, B 배, E 눈), rate 걸음 빠르기 */
const WEAR = {
  wolf: { n: 'wolf', k: 1.08, ...FOUR, pal: { f9f6f1: 'B', '635f5c': 'F .8', a29c96: 'F 1.3', '837e79': 'F', e0d8cd: 'B .9', ede7df: 'B .95', c1bab2: 'F 1.5', '292725': 'F .3', 575350: 'F .6', '4a4644': 'F .5', eae3da: 'B', de9a2c: 'E' } },
  boar: { n: 'pig', k: 1, ...FOUR, tusk: true, pal: { efb1aa: 'F', '765139': 'F .5', '513725': '#1c1816', '9c6860': 'B', e4a399: 'B 1.2', '24180f': 'E', '66382b': '#1c1816' } },
  tiger: { n: 'cat', k: 1.1, ...FOUR, tail: -0.95, lines: '#1c1614', pal: { d6d2c7: 'B', '927961': 'F', c69a98: 'B', '608a9c': 'E', '85adb9': 'E 1.2' } },
  bear: { n: 'bear', k: 1.06, ...FOUR, stand: 1.05, pal: { 191816: 'F .75', '503a2b': 'F 1.35', '342820': 'F', b99a70: 'B', '2b211b': 'F .8', '100f0d': '#141012' } },
  hawk: { n: 'crow', k: 1.12, idle: 'Fly', walk: 'Fly', run: 'Fly', jaw: ['Jaw', 0.5], wings: 'Wing', air: true, pal: { '2c3147': 'F', '2f3440': 'F .8', '484c57': 'B', '2d3245': 'F 1.15', '433e5c': 'F 1.3', '4b4666': 'F 1.4', '2f334a': 'F', '514c6e': 'B .8', '35364f': 'F .7', '5e656f': '#e8b23a', '77746c': '#d89a3a', '34364e': 'F .7', '404465': 'B', '383d54': 'B', '040405': 'E' } },
  moth: { n: 'butterfly', k: 1.25, idle: 'Fly', walk: 'Fly', run: 'Fly fast', wings: 'ForeWing', air: true, pal: { 262523: 'F .55', f79a3a: 'B', e6ddc4: 'E', '353431': 'F', '62615e': 'F 1.5', '2c3036': 'E', a2582c: 'E', '6e4a38': 'F' } },
  shark: { n: 'reef-shark', k: 1.1, ...FISH, pal: { 909093: 'F', f6f4f0: 'B', 272626: 'F .4', a8a8a7: 'F 1.3', fbfaf7: 'B', '666564': 'F .7' } },
  sword: { n: 'barracuda', k: 1.12, ...FISH, pal: { dbe7f2: 'B', ccd5dd: 'B .85', '9aa7ac': 'F 1.6', '465862': 'F', '79868d': 'F 1.3', '566970': 'F .8', c7d0d2: 'B .8', b4c0c7: 'F 1.9', '9daaaf': 'F 1.5', '4e626c': 'F .9', '737d80': 'F .8', ccd1b8: 'E' } },
  ray: { n: 'stingray', k: 1.12, ...FISH, pal: { cbb99b: 'B', '3d6788': 'F', '23435f': 'F .6', '141416': 'E', '353a42': 'F .5' } },
  maw: { n: 'grouper', k: 1.05, ...FISH, jaw: ['Jaw', 1], auto: 0.3, lamp: true }, jelly: { n: 'jellyfish', k: 1.05, ...FISH, rate: 1.2, pal: { e6abcb: 'B', '4bdde3': 'F', c9c7da: 'B .8', ecb3d6: 'F 1.2', e0a8c8: 'B .9', e5ffff: 'E' }, glow: 0.35 },
  octo: { n: 'octopus', k: 1.02, ...FISH, jaw: null, arms: true, pal: { f18357: 'F', ffc59f: 'B', ffe3ce: 'B 1.2', '282d30': 'E', ffb181: 'F 1.3' } },
  eel: { n: 'moray-eel', k: 0.62, ...FISH, rise: 0.5, pal: { b29460: 'B', '80603b': 'F', '394738': 'F .5', '52615a': 'E .8', '303536': 'E' }, long: true }, snake: { n: 'moray-eel', k: 0.7, ...FISH, sea: false, rise: 1.5, long: true, pal: { b29460: 'B', '80603b': 'F', '394738': 'F .45', '52615a': 'F 1.6', '303536': 'E' } },
  crab: { n: 'reef-crab', k: 1.02, idle: 'Idle', walk: 'Walk', run: 'Run', claw: ['LeftClaw', 'RightClaw'], pal: { c54b30: 'F', cbb083: 'B', 513424: 'F .4', '24221b': 'E', '755237': 'F .6' } }, mantis: { n: 'praying-mantis', k: 1.1, idle: 'Idle', walk: 'Walk', run: 'Run', head: 'Head', blade: true, pal: { '8daf66': 'F', '9bb972': 'F 1.25', c4b064: 'B', a9c46e: 'E', '4e3b2a': 'F .4' } },
  frog: { n: 'beelzebufo', k: 1.05, idle: 'Idle', walk: 'Walk', run: 'Run', jaw: ['Jaw', 0.55], head: 'Head', legs: FOUR.legs, pal: { '8f784a': 'F', f4e1b0: 'B', cdb892: 'B .8', '5a4130': 'F .45', f6e4b6: 'B', '22201d': 'E' } }, salam: { n: 'crocodile', k: 1.18, ...FOUR, ember: true, pal: { 777860: 'F', ede4bf: 'B', '605c48': 'F .5', b88a78: 'B .7', '99956a': 'F 1.5', '8a7e76': 'F .8', d0bc38: 'E' } },
  scorp: { n: 'scorpion', k: 1.12, idle: 'Jump', walk: 'Jump', run: 'Jump', still: true, scorp: true, tint: true }, bones: { n: 'minion', k: 1.12, idle: 'Skeletons_Idle', walk: 'Skeletons_Walking', run: 'Running_A', heap: true, man: true, tint: true }, shroom: { n: 'bonnet', k: 0.86, cap: true, pal: { bbb8b5: 'F', e8e5de: 'B', edebe7: 'E' } },
  golem: { skin: 'golem' }, imp: { skin: 'troll' },
};
const SKINS = { '얼음 바위귀신': 'crystal', '용암 바위귀신': 'golem', '붉은 도깨비': 'ogre' }, LIT = { '용암 바위귀신': '#ff9a70', '이끼 바위귀신': '#b8e0a0', '천둥 바위귀신': '#a8b0e0', '바위귀신': '#e8dcc0', '장난 도깨비': '#80c0ff', '얼음 바위귀신': '#ffffff', '붉은 도깨비': '#ff8878' }, coats = new Map(), HOT = new THREE.MeshBasicMaterial({ color: '#fff3df' }), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(), one = new THREE.Box3();
const span = (B) => { box.makeEmpty(); for (const q of B.parts) { q.geometry.computeBoundingBox(); box.union(one.copy(q.geometry.boundingBox).translate(q.position)); } return box; };
/** 짐승 갈래가 쓸 모델을 미리 풀어 둔다. */
export const stock = (kinds) => { for (const k of kinds) { const w = WEAR[k[0]]; if (!w) continue; (w.skin ? hide(SKINS[k[1]] ?? w.skin) : pet(w.n)).catch(() => {}); } };
/** 몸 B에 모델을 입힌다. 되면 B.pup이 생긴다. */
export async function wear(B, kind, S) {
  const w = WEAR[kind[0]]; if (!w) return; const tall = S.tall / S.size;
  if (w.skin) {
    const name = SKINS[kind[1]] ?? w.skin, H = await hide(name), key = name + kind[1]; if (!coats.has(key)) coats.set(key, coatOf(H, { color: new THREE.Color(LIT[kind[1]] ?? '#ffffff').multiplyScalar(1.3) })); const G = () => { const g = new THREE.Group(); B.tilt.add(g); return g; }, body = G(), m = { body, armL: G(), arm: G(), legs: [G(), G()], g: B.tilt }, coat = coats.get(key), q = drape(H, m, tall * 1.02, coat); for (const o of B.parts) o.visible = false;
    B.pup = { flash(on) { const k = on ? HOT : coat; if (q.mesh.material !== k) q.mesh.material = k; }, drive(M, o, d, t, walk) { const a = o.arm + (o.rear ?? 0), s = sin(M.stride) * 0.6 * walk; m.arm.rotation.x = damp(m.arm.rotation.x, a + s, 20, d); m.armL.rotation.x = damp(m.armL.rotation.x, a - s, 20, d); m.arm.rotation.z = 0.12; m.armL.rotation.z = -0.12; m.legs[0].rotation.x = sin(M.stride) * 0.7 * walk + (o.leap ? 0.6 : 0); m.legs[1].rotation.x = -sin(M.stride) * 0.7 * walk - (o.leap ? 0.6 : 0); body.position.y = sin(t * 1.8 + M.seed) * 0.01; } }; B.pup.flash(false); return;
  }
  const H = await pet(w.n), b = span(B), s = b.getSize(size), c = b.getCenter(mid), P = H.hi.map((v, i) => v - H.lo[i]), k = (w.long ? s.z / P[2] : w.cap || w.man ? tall / P[1] : (s.y / P[1]) * 0.45 + (s.z / P[2]) * 0.55) * w.k, low = w.sea || w.air ? c.y - ((H.lo[1] + H.hi[1]) / 2) * k : -H.lo[1] * k;
  const q = puppet(H, { k, y: low, color: w.tint ? new THREE.Color(kind[2]).lerp(new THREE.Color('#ffffff'), 0.45).multiplyScalar(1.5) : '#ffffff', dye: w.pal || w.auto ? { pal: w.pal ?? {}, auto: w.auto, F: kind[2], B: kind[3], E: kind[4], fur: kind[2], belly: kind[3] } : {}, lines: w.lines ? stripes(kind[1] === '눈호랑이' ? '#38424e' : w.lines) : null }), keep = [], T = { r: 0, mouth: 0, arm: 0, pinch: 0, sting: 0, rear: 0 };
  if (w.glow) { q.mat.emissive.set(kind[2]); q.mat.emissiveIntensity = w.glow; } if (w.ember) { q.mat.emissive.set(kind[3]); q.mat.emissiveIntensity = 0.12; }
  if (w.tusk) { const g = new THREE.ConeGeometry(0.035, 0.24, 6).translate(0, 0.12, 0), m = new THREE.MeshLambertMaterial({ color: '#f4ead2' }); for (const x of [-1, 1]) { const o = new THREE.Mesh(g, m); o.position.set(x * 0.1, -0.1, 0.27); o.rotation.set(0.35, 0, x * -0.5); q.b.Head.add(o); } }
  if (w.tusk) { const g = new THREE.ConeGeometry(0.05, 0.26, 4), m = new THREE.MeshLambertMaterial({ color: '#171210' }); for (const [n, y, z] of [['Neck', 0.24, 0.02], ['Chest', 0.36, 0.1], ['Chest', 0.38, -0.06], ['Spine', 0.4, 0.06], ['Spine', 0.4, -0.1]]) { const o = new THREE.Mesh(g, m); o.position.set(0, y, z); o.rotation.x = -0.7; q.b[n].add(o); } }
  if (w.cap) { q.top.scale.set(k * 1.75, k, k * 1.75); const face = B.limbs.filter((e) => e.name === 'arm' || e.name === 'leg'); for (const e of face) keep.push(e.q); const eye = new THREE.SphereGeometry(0.05, 8, 6), em = new THREE.MeshBasicMaterial({ color: kind[4] }), dk = new THREE.MeshBasicMaterial({ color: '#17131c' }); for (const x of [-1, 1]) { const a = new THREE.Mesh(eye, dk), e = new THREE.Mesh(eye, em); a.scale.set(1.5, 1.7, 0.6); a.position.set(x * 0.12, tall * 0.42, -0.2); e.position.set(x * 0.12, tall * 0.42, -0.23); q.g.add(a, e); } }
  if (w.lamp) { const u = 1 / k, stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.34, 0.02], [0, 0.5, 0.3], [0, 0.34, 0.52]].map((v) => new THREE.Vector3(...v).multiplyScalar(u))), 12, 0.022 * u, 5), new THREE.MeshLambertMaterial({ color: kind[2] })), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09 * u, 10, 8), new THREE.MeshBasicMaterial({ color: kind[4] })), halo = new THREE.Mesh(new THREE.SphereGeometry(0.17 * u, 10, 8), new THREE.MeshBasicMaterial({ color: kind[4], transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); lamp.position.set(0, 0.34 * u, 0.52 * u); halo.position.copy(lamp.position); stem.add(lamp, halo); stem.position.set(0, 0.16, 0.1); q.b.Head.add(stem); }
  if (kind[0] === 'frog') for (const e of B.limbs) if (e.name === 'tongue') keep.push(e.q);
  for (const o of B.parts) o.visible = keep.includes(o); B.tilt.add(q.g); let from = '';
  // (굽은 채로 구워진 몸은, 헤엄치는 꼴로 펴서 높이를 다시 잰다)
  if (w.long) { q.play('Swim'); q.tick(0.01); q.g.position.set(0, 0, 0); const at = new THREE.Vector3(), up = new THREE.Matrix4(); let y = 0, z = 0; for (const n of ['Hips', 'Spine4', 'Spine8']) { up.identity(); for (let o = q.b[n]; o !== q.g; o = o.parent) { o.updateMatrix(); up.premultiply(o.matrix); } at.setFromMatrixPosition(up); y += at.y / 3; z += at.z / 3; } q.g.position.set(0, (w.sea ? c.y : 0.2) - y, c.z - z); }
  B.pup = {
    q, flash(on) { const m = on ? HOT : q.mat; if (q.mesh.material !== m) q.mesh.material = m; },
    drive(M, o, d, t, walk) {
      const st = M.state, dead = st === 'die' || st === 'fallen', go = dead || (w.air && o.glide) ? w.idle : walk < 0.12 ? w.idle : walk > 0.85 || o.walk > 1.1 ? w.run : w.walk; const e = 1 - Math.exp(-16 * d);
      if (H.clips[go]) q.play(go, dead ? 0.15 : w.still ? 0 : (go === w.idle && !w.air ? 1 : w.air ? o.beat / 12 : 0.75 + 0.55 * o.walk) * (w.rate ?? 1), from && from !== go ? 0.16 : 0); from = go; T.mouth += (o.mouth - T.mouth) * e; T.pinch += (o.pinch - T.pinch) * e; T.sting += (o.sting - T.sting) * e; T.arm += (o.arm - T.arm) * e; const paw = o.paw ?? 0;
      if (w.jaw) q.turn(w.jaw[0], Math.max(0, T.mouth) * w.jaw[1]); if (w.neck) q.turn(w.neck, -o.lean * -0.35, o.roll * 0.4).turn(w.head, T.mouth * -0.25);
      if (w.legs) { if (o.leap) q.turn(w.legs[0], -0.8).turn(w.legs[1], -0.8).turn(w.legs[2], 0.7).turn(w.legs[3], 0.7); if (paw) q.turn(w.legs[0], paw > 0 ? -1.5 * paw : 0.3).turn(w.legs[1], paw < 0 ? 1.5 * paw : 0.3); else if (T.arm > 0.6 && !o.leap) q.turn(w.legs[0], -0.28 * T.arm); }
      if (w.wings && o.glide) q.turn('Left' + w.wings, 0, 0.5, 0.35).turn('Right' + w.wings, 0, -0.5, -0.35);
      if (w.claw) for (const [i, n] of w.claw.entries()) { const s = i ? -1 : 1; q.turn(n + 'Shoulder', -0.7 * T.pinch, s * -0.35 * T.pinch).turn(n + 'Finger', 0, 0, s * 0.55 * Math.abs(sin(t * 3 + i)) * (0.3 + T.pinch)); }
      if (w.blade) { const u = Math.min(1.3, Math.max(0, T.arm) * 0.5); for (const n of ['Left', 'Right']) q.turn(n + 'RaptorCoxa', -1.1 * u).turn(n + 'RaptorTibia', 0.9 * u); if (T.arm < -0.1) q.turn('Prothorax', 0.35); }
      if (w.arms && (o.flail || o.stretch)) for (let i = 1; i < 5; i++) for (const [j, n] of ['Left', 'Right'].entries()) q.turn(`${n}Arm${i}`, o.stretch && i === 1 ? -0.9 * Math.min(1, o.stretch) : sin(t * 9 + i * 1.3 + j) * 0.5 - 0.3, 0, sin(t * 8 + i + j * 2) * 0.4);
      if (w.rise) { const u = w.rise * (0.7 + 0.5 * Math.min(1, T.mouth) - 0.6 * Math.max(0, o.lean) * 1.4); q.turn('Neck', -u * 0.8).turn('Neck2', -u * 0.3).turn('Head', u * 0.55); }
      if (w.tail) q.turn('Tail', w.tail, sin(t * 2.3 + M.seed) * 0.3);
      if (w.long && o.curlUp) for (let i = 1; i < 16; i++) q.turn('Spine' + i, 0, 0.42);
      if (w.scorp) { const g = M.stride * 1.6, u = walk; for (let i = 1; i < 5; i++) for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const a = g + i * PI * 0.5 + (s > 0 ? 0 : PI); q.turn(`femur${i}_${n}`, 0, sin(a) * 0.35 * u, s * Math.max(0, Math.cos(a)) * 0.3 * u); } for (const [s, n] of [[1, 'L'], [-1, 'R']]) q.turn(`pedi_upper_${n}`, -0.35 * T.pinch, s * (0.25 - 0.55 * T.pinch)).turn(`finger_move_${n}`, 0, s * 0.35 * Math.abs(sin(t * 4 + s))); const z = Math.max(0, T.sting); q.turn('tail1', -0.12 * z + sin(t * 1.7) * 0.05).turn('tail3', 0.1 * z).turn('tail5', 0.25 * z).turn('stinger', 0.3 * z); }
      if (w.man) { q.turn('upperarm_r', -1.0 * T.arm).turn('upperarm_l', -0.25 * T.arm).turn('head', 0, sin(t * 1.3 + M.seed) * 0.2); }
      q.tick(d);
    },
  }; B.pup.flash(false);
}
export { WEAR };
