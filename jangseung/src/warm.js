// 미리 데우기: 아직 보이지 않는 것들의 셰이더와 그림을 화면이 바쁘지 않을 때 조금씩 준비해 둔다. 싸우다가 처음 보는 것이 나와도 멈칫하지 않게.
export function createWarm(gl, scene, cam, target) {
  const seen = new WeakMap(), queue = []; let next = 0;
  const kind = (o) => (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.receiveShadow ? 8 : 0) | (o.isPoints ? 16 : 0) | (o.isSprite ? 32 : 0) | (o.geometry?.attributes.color?.itemSize === 4 ? 64 : 0);
  const scan = () => scene.traverse((o) => { if (!o.material) return; const k = kind(o); for (const m of [o.material].flat()) { let s = seen.get(m); if (!s) seen.set(m, (s = new Set())); if (!s.has(k)) { s.add(k); queue.push([o, m]); } } });
  /** ms만큼만 일한다. now는 초. 남은 일의 수를 돌려준다. */
  return (ms, now) => {
    if (!queue.length) { if (now < next) return 0; next = now + 2.5; scan(); if (!queue.length) return 0; }
    const end = performance.now() + ms, old = gl.getRenderTarget(); gl.setRenderTarget(target);
    do { const batch = queue.splice(0, 6).filter(([o]) => o.parent); if (batch.length) gl.compile({ traverse(f) { for (const [o] of batch) f(o); }, traverseVisible() {} }, cam, scene); for (const [, m] of batch) if (m.map?.image && m.map.image.complete !== false && !m.map.isRenderTargetTexture) gl.initTexture(m.map); } while (queue.length && performance.now() < end);
    gl.setRenderTarget(old); return queue.length;
  };
}
