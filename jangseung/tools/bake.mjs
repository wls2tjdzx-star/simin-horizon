// 땅을 빚어 src/land.js에 담는다: node tools/bake.mjs
// 높이는 1/16m로 재고, 왼쪽과 위에서 짐작한 값과의 차이만 적어 눌러 담는다. 푸는 쪽은 src/wilds.js.
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { NX, NZ, GN, GM, sway } from '../src/realm.js';
import { H, worn, lava, frost, PLAN } from './mold.mjs';

const parts = [], fold = (A, w, h, k) => { const q = Int32Array.from(A, (v) => Math.round(v * k)), n = w * h, lo = new Uint8Array(n), hi = new Uint8Array(n); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = j * w + i, a = i ? q[p - 1] : 0, b = j ? q[p - w] : 0, c = i && j ? q[p - w - 1] : 0, d = q[p] - (i && j ? a + b - c : a + b), z = d < 0 ? -d * 2 - 1 : d * 2; if (z > 65535) throw new Error('too steep'); lo[p] = z & 255; hi[p] = z >> 8; } parts.push(lo, hi); };
fold(H, NX, NZ, 16); for (const A of [worn, lava, frost]) { const q = new Uint8Array(NX * NZ); for (let i = 0; i < q.length; i++) q[i] = Math.round(Math.min(1, Math.max(0, A[i])) * 15) * 17; parts.push(q); } for (const A of sway) fold(A, GN, GM, 4);
const raw = Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.length))), z = deflateRawSync(raw, { level: 9 }), r1 = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
writeFileSync(new URL('../src/land.js', import.meta.url), `// tools/bake.mjs가 구운 것. 손으로 고치지 않는다.\nexport const SIZE = ${raw.length};\nexport const PLAN = ${JSON.stringify(PLAN, (_, v) => r1(v))};\nexport const DATA = '${z.toString('base64')}';\n`);
console.log(`raw ${(raw.length / 1e6).toFixed(1)}MB, packed ${(z.length / 1e6).toFixed(2)}MB`);
