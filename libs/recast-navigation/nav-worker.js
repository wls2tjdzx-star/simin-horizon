// 심인 호라이즌 · 내비 메시 굽기 Worker. 메인 스레드가 보낸 지형·장애물 삼각형으로 Recast 내비 메시를 굽고 바이트로 돌려준다.
import { init, generateSoloNavMesh, exportNavMesh } from './recast-navigation.js';
const ready = init();
self.onmessage = async e => {
  const { id, positions, indices, config } = e.data;
  try {
    await ready;
    const t0 = performance.now();
    const res = generateSoloNavMesh(positions, indices, config);
    if (!res.success) throw new Error(res.error || 'navmesh 실패');
    const data = exportNavMesh(res.navMesh);
    res.navMesh.destroy();
    self.postMessage({ id, data, ms: performance.now() - t0 }, [data.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};
