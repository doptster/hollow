// Rebuilds the characters: node art/sculpt.mjs [names...]
// Sculpts every solid in art/cast.js, slims each mesh down for phones, packs everything into src/r3d/cast-data.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier as MS } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { zlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { Color } from 'three';
import { sculpt } from './sdf.js';
import { ALL, NAMES, character } from './cast.js';

const OUT = fileURLToPath(new URL('../src/r3d/cast-data.js', import.meta.url)), BUDGET = 15000, Q = 1000, BIAS = 1800; // positions are whole thousandths
const hyp = Math.hypot;
function slim(m, err) { // fewer triangles, with the shading direction counted as part of the shape
  const [idx] = MS.simplifyWithAttributes(m.idx, m.pos, 3, m.nor, 3, [.35, .35, .35], null, 0, err, ['ErrorAbsolute']); return idx; }
function pack(who) {
  const t = character(who), t0 = Date.now(), M = t.parts.map(p => ({ p, m: sculpt(p.f, p.h) })).filter(q => q.m.idx.length), full = M.reduce((a, q) => a + q.m.idx.length / 3, 0);
  // the largest error that still fits the budget is found by halving, so a plain character is not cut more than it needs
  let lo = .0008, hi = .02, best; for (let i = 0; i < 7; i++) { const e = i ? Math.sqrt(lo * hi) : lo; best = M.map(q => slim(q.m, e * (q.p.h < .0125 ? .6 : 1))); const n = best.reduce((a, x) => a + x.length / 3, 0); if (n > BUDGET) lo = e; else { hi = e; if (!i) break; } best.n = n; best.e = e; }
  if (best.n > BUDGET) { best = M.map(q => slim(q.m, hi * (q.p.h < .0125 ? .6 : 1))); best.n = best.reduce((a, x) => a + x.length / 3, 0); best.e = hi; }
  const pos = [], nor = [], idx = [], skin = [], parts = []; let base = 0;
  M.forEach(({ p, m }, k) => { const map = new Map(), I = best[k]; let hw = 0; const dbl = p.k === 'd';
    for (const v of I) { let j = map.get(v); if (j === undefined) { map.set(v, j = map.size); for (let c = 0; c < 3; c++) pos.push(Math.max(0, Math.min(8191, Math.round((m.pos[v * 3 + c] + BIAS / Q) * Q)))); let [x, y, z] = m.nor.subarray(v * 3, v * 3 + 3); const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1), b = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; y = b; } nor.push(Math.round(x * 127), Math.round(y * 127));
        if (p.tongue) { const P = [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]]; let bd = 9, bu = 0; p.tongue.forEach((q, i) => { const d = hyp(P[0] - q[0], P[1] - q[1], P[2] - q[2]); if (d < bd) { bd = d; bu = i / 160; } }); const J = n => t.joints.findIndex(q => q[0] === n), chain = [[0, 'head'], [.15, 'head'], [.32, 'body'], [.66, 'body'], [.75, 'tongue0'], [.85, 'tongue1'], [.96, 'tongue2'], [1.01, 'tongue2']]; let i = 0; while (bu > chain[i + 1][0]) i++; skin.push(J(chain[i][1]), J(chain[i + 1][1]), Math.round((bu - chain[i][0]) / (chain[i + 1][0] - chain[i][0]) * 255)); } }
      idx.push(hw - j); if (j === hw) hw++; }
    parts.push([new Color(p.c).getHex(), 'vsmgd'.indexOf(p.k), p.j, p.z, map.size, I.length, p.tongue ? 1 : 0, p.h < .0125 ? 1 : 0]); base += map.size; });
  // every stream is written as differences, low and high bytes apart, because that is what deflate shrinks best
  const zz = v => v < 0 ? -v * 2 - 1 : v * 2, planes = (A, step) => { const lo = [], hi = []; for (let c = 0; c < step; c++) { let l = 0; for (let i = c; i < A.length; i += step) { const d = zz(A[i] - l); l = A[i]; lo.push(d & 255); hi.push(d >> 8); } } return [...lo, ...hi]; };
  const head = new TextEncoder().encode(JSON.stringify({ v: base, i: idx.length, parts, joints: t.joints.map(([n, p, x, y, z]) => [n, p, ...[x, y, z].map(q => +q.toFixed(4))]), meta: t.meta })), raw = new Uint8Array([head.length & 255, head.length >> 8, ...head, ...planes(pos, 3), ...planes(nor, 2), ...planes(idx, 1).map(x => x), ...skin]);
  const z = zlibSync(raw, { level: 9 }); return { who, b64: Buffer.from(z).toString('base64'), log: `${who.padEnd(8)} ${full} -> ${best.n} triangles, error ${best.e.toFixed(4)}, ${(z.length / 1024).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(1)} s` }; }

if (isMainThread) {
  const want = process.argv.slice(2), list = want.length ? want : ALL, got = {}; let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, list.length) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: 1 }), go = () => next < list.length ? w.postMessage(list[next++]) : (w.terminate(), ok()); w.on('message', r => { console.log(r.log); got[r.who] = r.b64; go(); }); w.on('error', no); go(); })));
  let old = {}; if (want.length) try { old = JSON.parse(readFileSync(OUT, 'utf8').match(/CAST = (\{.*\});/s)[1]); } catch {}
  const all = {}; for (const k of ALL) if (got[k] || old[k]) all[k] = got[k] || old[k];
  writeFileSync(OUT, `// Made by art/sculpt.mjs from art/cast.js. Do not edit by hand.\nexport const NAMES = ${JSON.stringify(NAMES)};\nexport const CAST = ${JSON.stringify(all)};\n`); console.log('total', (readFileSync(OUT).length / 1024).toFixed(0), 'KB');
} else { await MS.ready; parentPort.on('message', who => parentPort.postMessage(pack(who))); }
