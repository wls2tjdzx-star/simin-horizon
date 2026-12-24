// 큰 임팩트: patch.gg 자료실의 Effekseer 이펙트 스물아홉. 장면을 다 그린 끝에 같은 깊이로 그려서 산이나 몸 뒤로 가려지고 번쩍임도 번진다.
// 못 켜는 기기에서는 at()이 null을 돌려주고, 부르는 쪽이 blaze.js의 그림으로 대신한다.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from './util.js';

/** 이름: [원래 너비(미터), 가운데 높이, 끊을 때까지의 초, 빠르기] */
const SIZE = { fireball: [21, 0, 1.5, 1.7], flame: [20, 0, 2.6, 1.6], burst: [3.9, 3, 1.2, 1.2], meteor: [3.7, 0, 2, 1.5], water: [7, 0.9, 2, 1.4], spout: [26, 3, 2.6, 1.5], frost: [7.5, 0.5, 2, 1.4], mist: [29, 0, 2, 1.8], tornado: [10, 0, 2.4, 1.3], thunder: [8, 0, 1.1, 1.2], ember: [41, 0, 5, 2.4], moon: [40, 0, 5, 2.4], slash: [4.4, 1, 0.9, 1.7], cuts: [24, 0, 3, 2], bless: [28, 0, 2.4, 1.6], heal: [9, 0, 2.6, 1.6], rise: [9.2, 0, 2.6, 1.6], power: [3, 0, 1.6, 1.5], lance: [20, 0, 3, 2], phantoms: [43, 0, 3.5, 1.6], phantom: [14.7, 0, 2.4, 1.8], herald: [3, 3.3, 2, 1.3], aura: [6.2, 0, 1.6, 1.4], hex: [11.4, 0, 2.6, 1.3], molten: [10, 0, 1.6, 1.2], spark: [11.4, 0, 1, 1.9], redhit: [5.7, 0, 0.9, 1.3], boom: [18, 0, 1.6, 2], feather: [25, 0, 2.4, 1.5] };
/** 뜸 들이는 앞부분을 건너뛸 장면 수(60분의 1초). at()에 from을 주면 그 값을 쓴다. */
const SKIP = { fireball: 146, flame: 104, frost: 34, heal: 42, lance: 104, mist: 10, phantom: 134, phantoms: 60, rise: 84, moon: 150, ember: 140, cuts: 20, feather: 26, water: 6 };
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function createEfk(gl, scene, Q) {
  const low = !Q.shadow, ROOM = Q.rich ? 22 : low ? 6 : 12, live = [], fx = {}, ctx = gl.getContext(); let c = null, cam = null, now = 0;
  const F = {
    get on() { return Boolean(c); }, get count() { return live.length; }, ready: null, dim: 0.62,
    /** size미터 너비로 한 번 튼다. 자리가 없으면 null. follow를 주면 따라다니고, soft면 붐빌 때 양보한다. */
    at(id, p, size, o = {}) {
      if (!c || !fx[id] || (live.length >= ROOM * (o.soft ? 0.6 : 1))) return null; if (cam && cam.position.distanceToSquared(p) > (90 + size * 6) ** 2) return null;
      const S = SIZE[id], k = size / S[0], y = p.y + S[1] * k + (o.up ?? 0), h = c.play(fx[id], p.x, y, p.z); if (!h) return null; h.setScale(k, k, k); h.setSpeed((o.speed ?? 1) * S[3]); if (o.yaw !== undefined || o.tilt) h.setRotation(o.tilt ?? 0, o.yaw ?? 0, o.roll ?? 0);
      const t = o.tint ? new THREE.Color(o.tint) : null, d = F.dim * (size > 18 ? Math.max(0.45, 18 / size) : 1), q = (v) => Math.round(255 * clamp((0.35 + 0.65 * v) * d)); h.setAllColor(...(t ? [q(t.r), q(t.g), q(t.b)] : [255 * d, 255 * d, 255 * d].map(Math.round)), 255);
      const from = o.from ?? SKIP[id] ?? 0; if (from) { for (const q of live) q.h.setPaused(true); c.update(from / ((o.speed ?? 1) * S[3])); for (const q of live) q.h.setPaused(false); }
      const e = { h, x: p.x, y, z: p.z, end: now + (o.life ?? S[2]), off: false, follow: o.follow ?? null, dy: y - p.y }; live.push(e); return e;
    },
    stop(e) { if (e && !e.off) { e.off = true; e.h.stopRoot(); e.end = now + 1; } },
    shift(dx, dz) { for (const e of live) { e.x += dx; e.z += dz; e.h.setLocation(e.x, e.y, e.z); } },
    clear() { c?.stopAll(); live.length = 0; },
    update(dt, eye) {
      if (eye) cam = eye; now += dt; if (!c) return; for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; if (now > e.end) { if (e.off || !e.h.exists) { if (e.h.exists) e.h.stop(); live.splice(i, 1); continue; } e.off = true; e.h.stopRoot(); e.end = now + 1; } else if (!e.h.exists) { live.splice(i, 1); continue; } if (e.follow) { const p = e.follow; e.x = p.x; e.y = p.y + e.dy; e.z = p.z; e.h.setLocation(e.x, e.y, e.z); } }
      if (dt > 0) c.update(Math.min(dt, 0.1) * 60);
    },
  };
  const peg = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); peg.frustumCulled = false; peg.renderOrder = 9999; scene.add(peg); F.peg = peg;
  peg.onAfterRender = (r, s, eye) => { if (!c || !live.length) return; const to = r.getRenderTarget(); c.setProjectionMatrix(eye.projectionMatrix.elements); c.setCameraMatrix(eye.matrixWorldInverse.elements); ctx.useProgram(null); c.draw(); r.resetState(); r.setRenderTarget(to); };
  const load = async () => {
    if (low || new URLSearchParams(location.search).has('noefk')) return; if (!window.effekseer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/effekseer/effekseer.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
    const [{ default: wasm }, { FX, RES }] = await Promise.all([import('../vendor/effekseer/effekseer.wasm.js'), import('../models/efk.js')]), E = window.effekseer;
    await new Promise((ok, no) => E.initRuntime(bytes(wasm).buffer, ok, () => no(new Error('effekseer')))); const k = E.createContext(); k.init(ctx, { instanceMaxCount: Q.rich ? 8000 : 4000, squareMaxCount: Q.rich ? 16000 : 8000 });
    const pics = {}, norm = (p) => { const o = []; for (const s of p.split('/')) if (s === '..') o.pop(); else if (s && s !== '.') o.push(s); return o.join('/'); };
    k.setResourceLoader((path, ok, no) => { const b = RES[norm(path)]; if (!b) { no?.('not found', path); return; } if (/\.png$/i.test(path)) { const have = pics[path]; if (have) { setTimeout(() => ok(have), 0); return; } const i = new Image(); i.onload = () => { pics[path] = i; ok(i); }; i.onerror = () => no?.('bad', path); i.src = `data:image/${b.startsWith('UklG') ? 'webp' : 'png'};base64,${b}`; } else { const u = bytes(b).buffer; setTimeout(() => ok(u), 0); } });
    for (const id in FX) { try { await new Promise((ok, no) => { ctx.pixelStorei(ctx.UNPACK_FLIP_Y_WEBGL, false); ctx.pixelStorei(ctx.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); ctx.pixelStorei(ctx.UNPACK_COLORSPACE_CONVERSION_WEBGL, ctx.NONE); const [dir, b] = FX[id], e = k.loadEffect(bytes(b).buffer, 1, () => ok(), (why, path) => no(new Error(`${id} ${why} ${path}`)), (path) => `${dir}/${path}`); fx[id] = e; }); } catch (e) { console.warn('efk', e.message); } gl.resetState(); }
    c = F.ctx = k;
  };
  F.ready = load().catch((e) => { console.warn('efk', e?.message ?? e); });
  return F;
}
