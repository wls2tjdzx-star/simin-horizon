// 사람 모델에서 손만 따서 models/faces.js로 굽는다. 놀이에서는 쓰지 않는다.
// 쓰는 법: node tools/faces.mjs <glb가 있는 폴더> models/faces.js   (@gltf-transform/core, @gltf-transform/extensions, meshoptimizer, sharp가 있어야 한다)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptSimplifier as MS } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
await MS.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), [dir, out] = process.argv.slice(2);
/** 이름: [파일, (안 씀), 손 삼각형 수, 살빛 밝기, 진하기] */
const WHO = { hero: ['0428', 0, 300, 1.12] };
const S = 1.3, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const spin = (p, o, k, a) => { const v = sub(p, o), c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = dot(k, v) * (1 - c); return v.map((q, i) => q * c + x[i] * s + k[i] * d + o[i]); };
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/** 점을 합치고 줄여서 적는다. */
function pack(pos, col, tris, want) {
  const key = new Map(), P = [], C = [], n = [], ix = []; for (const i of tris) { const p = pos[i], k = p.map((v) => Math.round(v * 2e4)).join(); let j = key.get(k); if (j === undefined) { j = P.length; key.set(k, j); P.push(p); C.push([0, 0, 0]); n.push(0); } for (let q = 0; q < 3; q++) C[j][q] += col[i][q]; n[j]++; ix.push(j); }
  const clean = []; for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) clean.push(ix[i], ix[i + 1], ix[i + 2]);
  const fp = new Float32Array(P.flat()), fc = new Float32Array(C.flatMap((c, i) => c.map((v) => v / n[i] / 255))), [r] = MS.simplifyWithAttributes(new Uint32Array(clean), fp, 3, fc, 3, [0.35, 0.35, 0.35], null, want * 3, 0.2, ['Prune']);
  const map = new Map(), I = [], V = [], K = []; for (const i of r) { if (!map.has(i)) { map.set(i, V.length / 3); V.push(...P[i]); K.push(...C[i].map((v) => Math.min(255, Math.round(v / n[i])))); } I.push(map.get(i)); }
  const lo = [0, 1, 2].map((a) => Math.min(...V.filter((_, i) => i % 3 === a))), hi = [0, 1, 2].map((a) => Math.max(...V.filter((_, i) => i % 3 === a))); console.log('  ', I.length / 3, '면', V.length / 3, '점', lo.map((v) => v.toFixed(3)).join(), hi.map((v) => v.toFixed(3)).join());
  return { lo: lo.map((v) => +v.toFixed(4)), hi: hi.map((v) => +v.toFixed(4)), pos: b64(new Uint16Array(V.map((v, i) => Math.round(((v - lo[i % 3]) / (hi[i % 3] - lo[i % 3])) * 65535)))), col: b64(new Uint8Array(K)), ix: b64(new Uint16Array(I)) };
}
const all = {}; for (const [id, [file, nf, nh, glow, sat = 1.12]] of Object.entries(WHO)) {
  const root = (await io.read(`${dir}/${file}.glb`)).getRoot(), joints = root.listSkins()[0].listJoints(), J = joints.map((j) => j.getName()), nodes = root.listNodes().filter((n) => n.getMesh()), part = (re) => nodes.find((n) => re.test(n.getMesh().listPrimitives()[0].getMaterial().getName()))?.getMesh().listPrimitives()[0];
  const read = (p, k) => { const a = p.getAttribute(k); return Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])); }, body = part(/\.body$/), P = read(body, 'POSITION'), U = read(body, 'TEXCOORD_0'), ji = read(body, 'JOINTS_0'), jw = read(body, 'WEIGHTS_0'), ix = [...body.getIndices().getArray()];
  const { data, info } = await sharp(Buffer.from(body.getMaterial().getBaseColorTexture().getImage())).blur(2.2).removeAlpha().raw().toBuffer({ resolveWithObject: true }), pick = ([u, v]) => { const x = Math.min(info.width - 1, Math.max(0, Math.floor(u * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor(v * info.height))), o = (y * info.width + x) * 3, c = [data[o], data[o + 1], data[o + 2]], g = (c[0] + c[1] + c[2]) / 3; return c.map((q) => Math.max(0, (g + (q - g) * sat) * glow)); };
  const C = U.map(pick), share = (re) => P.map((_, i) => ji[i].reduce((s, j, k) => s + (re.test(J[j]) ? jw[i][k] : 0), 0)), some = (w, t) => { const r = []; for (let i = 0; i < ix.length; i += 3) if (w[ix[i]] > t && w[ix[i + 1]] > t && w[ix[i + 2]] > t) r.push(ix[i], ix[i + 1], ix[i + 2]); return r; };
  // 눈알: 양쪽의 가운데와 크기. 눈의 가운데가 원점 앞에 오도록 머리를 옮긴다.
  const E = read(part(/high-poly/), 'POSITION'), eye = [-1, 1].map((s) => { const q = E.filter((p) => p[0] * s > 0), a = [0, 1, 2].map((k) => [Math.min(...q.map((p) => p[k])), Math.max(...q.map((p) => p[k]))]); return [...a.map(([l, h]) => (l + h) / 2), (a[1][1] - a[1][0]) / 2]; }), ey = (eye[0][1] + eye[1][1]) / 2, ez = (eye[0][2] + eye[1][2]) / 2;
  const put = (p) => [-p[0] * S, (p[1] - ey) * S + 0.131, -(p[2] - ez) * S - 0.088], W = share(/^(head|neck_01)$/); console.log(id, file); const H = P.map(put);
  all[id] = {}; if (!nh) continue;
  // 손: 손목을 원점에, 손가락은 -y, 검지는 -z(앞), 손바닥은 -x(안쪽). 쥔 손과 편 손.
  const at = (n) => joints[J.indexOf(n)].getWorldTranslation(), off = nodes[0].getWorldTranslation(), L = (n) => sub(at(n), off), w = L('hand_r'), f = unit(sub(L('middle_01_r'), w)), t0 = unit(sub(L('index_01_r'), L('pinky_01_r'))), n0 = unit(cross(f, t0)), t = unit(cross(n0, f)), hw = share(/^(hand|index|middle|ring|pinky|thumb)_?(0\d_)?r$/), ht = some(hw, 0.45);
  for (const [name, curl, thumb] of [['fist', [1.45, 1.7, 1.0], 0.95], ['open', [0.22, 0.32, 0.22], 0.2]]) {
    const chains = ['index', 'middle', 'ring', 'pinky'].map((q) => [1, 2, 3].map((i) => `${q}_0${i}_r`)), base = Object.fromEntries(J.map((q) => [q, L(q)])); const moved = P.map((p) => p.slice()), sign = dot(n0, [1, 0, 0]);
    const turn = (chain, axis, ang) => { const o = chain.map((q) => base[q].slice()), pose = chain.map(() => (p) => p); let acc = []; chain.forEach((q, i) => { const c = acc.reduce((p, s) => spin(p, ...s), o[i]); acc = [...acc, [c, axis, ang[i]]]; const all_ = acc.slice(); pose[i] = (p) => all_.reduce((v, s) => spin(v, ...s), p); }); return pose; };
    const palm = n0, poses = {}; for (const c of chains) turn(c, unit(cross(f, palm)), curl).forEach((g, i) => { poses[c[i]] = g; }); { const c = ['thumb_01_r', 'thumb_02_r', 'thumb_03_r'], d = unit(sub(base.thumb_02_r, base.thumb_01_r)), to = unit(palm.map((v, i) => v - t[i] * 0.35)); turn(c, unit(cross(d, to)), [thumb * 0.7, thumb * 0.6, thumb * 0.7]).forEach((g, i) => { poses[c[i]] = g; }); }
    P.forEach((p, i) => { if (hw[i] < 0.02) return; let s = 0; const o = [0, 0, 0]; ji[i].forEach((j, k) => { const q = jw[i][k]; if (!q) return; const v = (poses[J[j]] ?? ((x) => x))(p); s += q; for (let a = 0; a < 3; a++) o[a] += v[a] * q; }); moved[i] = o.map((v) => v / s); });
    all[id][name] = pack(moved.map((p) => { const v = sub(p, w); return [-dot(v, n0) * S * 0.94, -dot(v, f) * S * 0.94, -dot(v, t) * S * 0.94]; }), C, ht, nh); void sign;
  }
}
fs.writeFileSync(out, `// 손. MakeHuman(MPFB)의 CC0 사람 모델에서 tools/faces.mjs로 따서 구웠다. 손으로 고치지 않는다.\nexport default ${JSON.stringify(all)};\n`); console.log(fs.statSync(out).size);
