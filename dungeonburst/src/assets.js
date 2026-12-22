// 던전 버스트 — 모델 불러오기와 복제
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const M = {};      // 이름 → gltf.scene
export const CLIPS = {};  // 이름 → AnimationClip

const CHARS = ['knight', 'mage', 'rogueHooded', 'skeletonMinion', 'skeletonWarrior', 'skeletonRogue', 'skeletonMage'];
const PROPS = ['sword1handed', 'staff', 'dagger', 'skeletonBlade', 'skeletonAxe', 'skeletonShieldLargeA', 'skeletonStaff', 'skeletonCrossbow',
  'floorTileLarge', 'wall', 'pillar', 'torchMounted', 'bannerRed', 'chestGold', 'barrelLarge', 'candleTriple'];

export async function loadAll(onProgress) {
  const loader = new GLTFLoader();
  const list = ['anims', ...CHARS, ...PROPS];
  let done = 0;
  await Promise.all(list.map(name => new Promise((res, rej) => {
    loader.load(`assets/models/${name}.glb`, g => {
      if (name === 'anims') { for (const c of g.animations) CLIPS[c.name] = c; }
      else {
        g.scene.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; if (o.material) { o.material.side = THREE.FrontSide; } } });
        M[name] = g.scene;
        if (CHARS.includes(name)) mergeSkinned(g.scene);
      }
      done++; onProgress && onProgress(done / list.length); res();
    }, undefined, e => rej(new Error(name + ': ' + (e.message || e))));
  })));
  // 같은 그림(이름이 같은 팔레트 텍스처)을 여러 파일이 따로 들고 온다 → 하나로 합쳐 GPU 메모리를 아낀다
  const canon = {};
  for (const k in M) M[k].traverse(o => {
    if (!o.isMesh || !o.material || !o.material.map) return;
    const t = o.material.map, key = t.name || t.uuid;
    if (!canon[key]) canon[key] = t; else if (canon[key] !== t) { t.dispose(); o.material.map = canon[key]; }
  });
}

// 캐릭터는 팔·다리·몸통이 따로 된 메시 9개쯤으로 되어 있다. 같은 뼈대·같은 재질이니 하나로 합쳐
// 그리기 호출을 줄인다 (해골 40마리면 수백 번 → 수십 번)
function mergeSkinned(root) {
  const groups = new Map();
  root.traverse(o => { if (o.isSkinnedMesh) { const k = o.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const first = list[0];
    if (list.some(m => m.skeleton !== first.skeleton || !m.matrix.equals(first.matrix) || m.parent !== first.parent)) continue;
    const geos = list.map(m => {
      const src = m.geometry, g = new THREE.BufferGeometry();
      for (const [n, T, size] of [['position', Float32Array, 3], ['normal', Float32Array, 3], ['uv', Float32Array, 2], ['skinIndex', Uint16Array, 4], ['skinWeight', Float32Array, 4]]) {
        const a = src.attributes[n]; if (!a) return null;
        const arr = new T(a.count * size);
        for (let i = 0; i < a.count; i++) for (let c = 0; c < size; c++) arr[i * size + c] = a.getComponent(i, c);
        g.setAttribute(n, new THREE.BufferAttribute(arr, size));
      }
      if (src.index) g.setIndex(Array.from(src.index.array));
      return g;
    });
    if (geos.some(g => !g)) continue;
    const merged = mergeGeometries(geos, false); if (!merged) continue;
    const sm = new THREE.SkinnedMesh(merged, first.material); sm.name = first.name + '_merged';
    sm.position.copy(first.position); sm.quaternion.copy(first.quaternion); sm.scale.copy(first.scale);
    first.parent.add(sm); sm.bind(first.skeleton, first.bindMatrix);
    for (const m of list) m.parent.remove(m);
  }
}

// 뼈대가 있는 캐릭터 복제 + 재질은 개체마다 따로 (맞을 때 번쩍이게)
export function cloneChar(name) {
  const root = SkeletonUtils.clone(M[name]);
  const mats = [];
  root.traverse(o => {
    if (o.isMesh || o.isSkinnedMesh) {
      const m = o.material.clone(); m.emissive = new THREE.Color(0, 0, 0); m.emissiveIntensity = 1;
      o.material = m; mats.push(m); o.frustumCulled = false;
    }
  });
  return { root, mats };
}

// 손 뼈에 무기 붙이기: 무기 파일의 피벗 보정을 지우고 손잡이를 손에 맞춘다
export function attach(root, slot, prop, o = {}) {
  const bone = root.getObjectByName(slot === 'r' ? 'handslotr' : 'handslotl');
  if (!bone) return null;
  const w = M[prop].clone(true);
  const inner = w.children[0];
  if (inner) inner.position.set(0, 0, 0);
  if (o.rot) w.rotation.set(...o.rot);
  if (o.pos) w.position.set(...o.pos);
  w.scale.setScalar(o.scale ?? 1);
  w.traverse(m => { if (m.isMesh) m.frustumCulled = false; });
  bone.add(w);
  return w;
}

// 정적 모델 하나 (기둥·상자 등)
export function cloneProp(name) { return M[name].clone(true); }

// 모델 하나의 첫 메시에서 형상·재질 꺼내기 (인스턴싱용)
export function meshParts(name) {
  let mesh = null; M[name].updateMatrixWorld(true);
  M[name].traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld);
  return { geometry: g, material: mesh.material };
}

export { SkeletonUtils };
