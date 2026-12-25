// 가게와 옷장: 왼쪽에서 입어 보고 오른쪽에서 산다. 견본 그림은 진짜 모양을 찍어 만든다.
import * as THREE from '../vendor/three.module.min.js';
import { ITEMS, SLOTS, itemOf, sample } from './wardrobe.js';
import { PLUS, STATS, TOP } from './growth.js';
import { forge } from './smithy.js';
import { sew } from './people.js';
import { createHero } from './hero.js';
import { damp, toon, outline } from './util.js';

const esc = (n) => (Math.round(n * 10) / 10).toString();
export function createShop(gl, { G, hero, sound, root, close, changed, post }) {
  const $ = (s) => root.querySelector(s), room = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40), mat = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), no = () => {}; let doll = null, slot = 'robe', pick = null, t = 0, turn = 0.35, spin = 0, held = null, cut = 1;
  const light = (into) => { into.add(new THREE.HemisphereLight('#fff4e0', '#6a6480', 2.1)); const s = new THREE.DirectionalLight('#fff2d8', 2.4); s.position.set(2.5, 3.5, -4); into.add(s); const b = new THREE.DirectionalLight('#8fb4ff', 1.2); b.position.set(-3, 2, 4); into.add(b); };
  const build = () => {
    light(room); room.background = new THREE.Color('#33291f'); doll = createHero(room, { land: no, dead: no, fell: no, alight: no, slash: no }); doll.pos.set(0, 0, 0);
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.16, 40).translate(0, -0.08, 0), toon('#7a4a2c')), rim = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.035, 8, 48).rotateX(Math.PI / 2), toon('#d2a043')), floor = new THREE.Mesh(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2).translate(0, -0.16, 0), toon('#4a3828')); room.add(wood, rim, floor);
    // 뒤에 선 병풍
    const c = document.createElement('canvas'); c.width = 768; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#efe0bd'; x.fillRect(0, 0, 768, 320); const sun = x.createRadialGradient(560, 90, 10, 560, 90, 46); sun.addColorStop(0, '#c8402c'); sun.addColorStop(0.92, '#c8402c'); sun.addColorStop(1, 'rgba(200,64,44,0)'); x.fillStyle = sun; x.fillRect(500, 30, 120, 120);
    for (let k = 0; k < 4; k++) { x.fillStyle = ['rgba(120,140,140,.35)', 'rgba(86,112,112,.5)', 'rgba(58,84,82,.65)', 'rgba(36,54,52,.85)'][k]; x.beginPath(); x.moveTo(0, 320); for (let i = 0; i <= 768; i += 8) x.lineTo(i, 175 + k * 34 - Math.abs(Math.sin(i * 0.011 + k * 1.7)) * (92 - k * 16) - Math.sin(i * 0.07 + k) * 5); x.lineTo(768, 320); x.fill(); } for (let i = 1; i < 8; i++) { x.fillStyle = 'rgba(60,34,18,.6)'; x.fillRect(i * 96 - 2, 0, 4, 320); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const N = 8, g = new THREE.BufferGeometry(), pos = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * 1.5, r = 4.4 + (i % 2) * 0.34; for (const y of [0, 1]) { pos.push(Math.sin(a) * r * 1.35, y * 3.3 - 0.15, Math.cos(a) * r); uv.push(1 - i / N, y); } if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); room.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, color: '#c9bfae' })));
  };
  // ---- 견본 그림 ----
  const Z = 160, pics = new Map(), wait = []; let booth = null; const lut = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
  const develop = (q, arm) => {
    booth ??= (() => { const s = new THREE.Scene(); light(s); return { s, rt: new THREE.WebGLRenderTarget(Z, Z, { samples: 4 }), cam: new THREE.PerspectiveCamera(22, 1, 0.1, 50), px: new Uint8Array(Z * Z * 4) }; })();
    const g = new THREE.Group(); if (q.slot === 'blade') { const e = { eR: new THREE.Group(), eL: new THREE.Group(), torso: new THREE.Group(), sword: new THREE.Group() }; forge(arm, e, q.id); g.add(e.sword, e.eR); if (arm === 'bow') g.add(e.eL); if (arm === 'dual' || arm === 'claw') { e.eL.position.x = 0.34; if (arm === 'dual') { e.eL.position.set(0.3, 0.31, 0); e.eL.rotation.x = 1.25; e.eL.children[0].position.y = 0; } g.add(e.eL); } if (arm === 'dual') g.rotation.set(0, 1.15, -0.6); if (arm === 'rocket') g.add(e.torso); g.rotation.z = -0.7; if (arm === 'bow') g.rotation.set(0, 1.2, 0); if (arm === 'scythe' || arm === 'hammer') { g.rotation.set(0, 1.25, 0); g.children[1].rotation.x = 0.65; } if (arm === 'claw') g.rotation.set(0, 2.7, 0.5); } else { const m = new THREE.Mesh(sew(sample(q.slot, q.id)), mat); outline(m, q.slot === 'charm' ? 0.004 : 0.008); g.add(m); }
    g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2; g.position.sub(c); const h = new THREE.Group(); h.add(g); h.rotation.y = q.slot === 'blade' ? 0.3 : q.slot === 'cape' ? 2.75 : 0.45; booth.s.add(h); booth.cam.position.set(0, r * 0.35, -r * (q.slot === 'blade' ? 4.6 : 4.9)); booth.cam.lookAt(0, 0, 0);
    const old = gl.getRenderTarget(), color = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(); gl.setClearColor('#000000', 0); gl.setRenderTarget(booth.rt); gl.clear(); gl.render(booth.s, booth.cam); gl.readRenderTargetPixels(booth.rt, 0, 0, Z, Z, booth.px); gl.setRenderTarget(old); gl.setClearColor(color, alpha); booth.s.remove(h); h.traverse((o) => o.geometry?.dispose());
    const out = document.createElement('canvas'); out.width = out.height = Z; const x = out.getContext('2d'), d = x.createImageData(Z, Z); for (let y = 0; y < Z; y++) for (let i = 0; i < Z; i++) { const a = ((Z - 1 - y) * Z + i) * 4, o = (y * Z + i) * 4, k = booth.px[a + 3] || 1; for (let n = 0; n < 3; n++) d.data[o + n] = lut[Math.min(255, Math.round((booth.px[a + n] * 255) / k))]; d.data[o + 3] = booth.px[a + 3]; } x.putImageData(d, 0, 0); return out.toDataURL();
  };
  const picture = (q, img) => { const arm = hero.arm.id, k = q.slot === 'blade' ? `${q.id}.${arm}` : `${q.slot}.${q.id}`; if (pics.has(k)) img.src = pics.get(k); else wait.push(() => { if (!img.isConnected) return false; if (!pics.has(k)) pics.set(k, develop(q, arm)); img.src = pics.get(k); return true; }); };

  // ---- 판 ----
  const tabs = $('#wareTabs'), list = $('#wares'), line = (o) => STATS.filter(([k]) => o[k]).map(([k, n, u]) => `${n} +${esc(o[k])}${u}`).join(' · ') || '더해지는 힘 없음';
  tabs.innerHTML = SLOTS.map(([s, n]) => `<button data-slot="${s}" role="tab">${n}</button>`).join(''); tabs.addEventListener('click', (e) => { const s = e.target.dataset?.slot; if (s) { slot = s; pick = itemOf(s, G.S.on[s]); fill(); } });
  const fill = () => { wait.length = 0; for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.slot === slot)); list.replaceChildren(...ITEMS.filter((q) => q.slot === slot).map((q) => { const b = document.createElement('button'), img = document.createElement('img'), n = document.createElement('b'), s = document.createElement('span'); b.dataset.id = q.id; img.alt = ''; n.textContent = q.name; b.append(img, n, s); picture(q, img); b.addEventListener('click', () => { pick = q; sound.play('glint'); refresh(); }); return b; })); list.scrollTop = 0; refresh(); };
  const refresh = () => {
    const S = G.S; $('#purseIn').textContent = `${S.gold.toLocaleString()}냥`; $('#lvIn').textContent = `레벨 ${S.lv}`; $('#xpIn').style.width = `${S.lv >= TOP ? 100 : (S.xp / G.need()) * 100}%`; $('#deal').hidden = cut === 1;
    for (const b of list.children) { const q = itemOf(slot, b.dataset.id), has = G.has(q), n = G.plus(q); b.className = `${pick === q ? 'at ' : ''}${G.worn(q) ? 'worn ' : ''}${has ? 'has' : S.lv < q.lv ? 'shut' : ''}`; b.setAttribute('aria-pressed', String(pick === q)); b.lastChild.textContent = G.worn(q) ? `입는 중${n ? ` +${n}` : ''}` : has ? `가진 것${n ? ` +${n}` : ''}` : S.lv < q.lv ? `레벨 ${q.lv}` : `${G.price(q, cut).toLocaleString()}냥`; if (G.worn(q) && slot === 'blade') b.lastChild.textContent = `드는 중${n ? ` +${n}` : ''}`; }
    const q = pick, has = G.has(q), n = G.plus(q), wear = { ...S.on, [slot]: q.id }, now = G.total(), then = G.total(wear); $('#wareName').textContent = `${q.name}${n ? ` +${n}` : ''}`; $('#wareLine').textContent = `${q.line}. ${line(G.power(q))}${slot === 'blade' ? '. 찾은 무기 모두에 입혀진다' : ''}`;
    $('#wareStats').innerHTML = STATS.map(([k, name, u]) => { const base = k === 'hp' || k === 'qi' ? 100 : 0, d = then[k] - now[k]; return `<div><dt>${name}</dt><dd>${esc(base + then[k])}${u}${Math.abs(d) > 0.05 ? `<i class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'}${esc(Math.abs(d))}</i>` : ''}</dd></div>`; }).join('');
    const buy = $('#buy'), up = $('#forge'), c = G.price(q, cut), f = G.forgePrice(q, cut); buy.disabled = has ? G.worn(q) : S.lv < q.lv || S.gold < c; buy.textContent = has ? (G.worn(q) ? (slot === 'blade' ? '들고 있다' : '입고 있다') : slot === 'blade' ? '들기' : '입기') : S.lv < q.lv ? `레벨 ${q.lv}부터` : S.gold < c ? `${(c - S.gold).toLocaleString()}냥 모자람` : `${c.toLocaleString()}냥에 사기`;
    up.hidden = !has; up.disabled = n >= PLUS || S.gold < f; up.textContent = n >= PLUS ? '다 벼렸다' : `강화 +${n + 1} (${f.toLocaleString()}냥)`; doll?.dress(wear);
  };
  $('#buy').addEventListener('click', () => { if (!pick) return; if (!G.has(pick)) { if (!G.buy(pick, cut)) return; sound.play('win'); } else sound.play('forge'); G.wear(pick); spin = 6.28; changed(); refresh(); });
  $('#forge').addEventListener('click', () => { if (!pick || !G.forge(pick, cut)) return; sound.play('forge'); spin = 6.28; changed(); refresh(); }); $('#shut').addEventListener('click', close);
  const view = $('#mirror'); view.addEventListener('pointerdown', (e) => { held = [e.clientX, turn]; view.setPointerCapture(e.pointerId); }); view.addEventListener('pointermove', (e) => { if (held) turn = held[1] + (e.clientX - held[0]) * 0.012; }); for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => { held = null; });
  return {
    get on() { return root.classList.contains('open'); }, get doll() { return doll; }, wait, pics,
    open(sale) { if (!doll) build(); cut = sale ? 0.8 : 1; root.classList.add('open'); doll.wield(hero.arm.id); turn = 0.35; pick = itemOf(slot, G.S.on[slot]); fill(); }, close() { root.classList.remove('open'); wait.length = 0; },
    /** 이 화면이 열려 있는 동안 세상 대신 그린다. */
    draw(dt) {
      t += dt; while (wait.length) if (wait.shift()()) break; if (!held && !spin) turn += dt * 0.12; if (spin) { const k = Math.min(spin, dt * 9); spin -= k; turn += k; } doll.pos.set(0, 0, 0); doll.vel.set(0, 0, 0); doll.ground = true; doll.yaw = turn; doll.show_ = true; if (doll.castT < 0.2) doll.pose('model', 9); doll.drive(dt, t);
      const W = innerWidth, H = innerHeight, b = view.getBoundingClientRect(), w = Math.max(60, b.width), h = Math.max(60, b.height), a = w / h, far = 2.5 / Math.min(1, a * 1.35) / Math.tan(0.262) / 2 + 0.6; cam.aspect = W / H; cam.fov = 2 * Math.atan(Math.tan(0.262) * (H / h)) * 57.2958; cam.position.set(0, 1.25, -far); cam.lookAt(0, 1.12, 0); cam.setViewOffset(W, H, W / 2 - (b.left + w / 2), H / 2 - (b.top + h / 2), W, H); cam.updateProjectionMatrix(); Object.assign(post.U.zoom, { value: 0 }); post.U.sunK.value = post.U.deep.value = post.U.ink.value = 0; for (const q of post.U.sh.value) q.set(0, 0, 0, 0); post.render(room, cam);
    },
  };
}
