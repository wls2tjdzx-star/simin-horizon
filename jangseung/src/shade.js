// 비침: 주인공이 보스나 언덕에 가리면, 가린 자리에만 금빛 윤곽을 그려 언제나 어디 있는지 보이게 한다.
import * as THREE from '../vendor/three.module.min.js';

const LAYER = 9, PULL = 1.5;
export function createShade(gl) {
  const mat = new THREE.MeshBasicMaterial({ color: '#ffcf6a', side: THREE.DoubleSide, depthWrite: false, fog: false }); mat.depthFunc = THREE.GreaterDepth;
  // (깊이만 앞으로 당겨 견준다. 제 몸에 가린 제 팔은 비치지 않는다)
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 q = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${PULL.toFixed(1)}, 0.0)); gl_Position.z = q.z / max(q.w, 0.01) * gl_Position.w; }`); };
  const stage = new THREE.Scene(), eye = new THREE.PerspectiveCamera(); stage.overrideMaterial = mat; stage.matrixWorldAutoUpdate = false; eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false; let tick = 0;
  const mark = (o) => { if (o.isMesh) { const m = [o.material].flat()[0]; if (!m || m.transparent || m.side === THREE.BackSide || o.isInstancedMesh) o.layers.disable(LAYER); else o.layers.enable(LAYER); } for (const c of o.children) mark(c); };
  return (root, cam) => {
    if (!root.visible) return; if (tick-- <= 0) { mark(root); tick = 20; } eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse); eye.matrixWorld.copy(cam.matrixWorld); eye.matrixWorldInverse.copy(cam.matrixWorldInverse); eye.layers.set(LAYER);
    const keep = gl.autoClear, sh = gl.shadowMap.autoUpdate; gl.autoClear = false; gl.shadowMap.autoUpdate = false; stage.children[0] = root; stage.children.length = 1; gl.render(stage, eye); gl.autoClear = keep; gl.shadowMap.autoUpdate = sh;
  };
}
