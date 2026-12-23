// The frame cache. Frames are painted off the main thread and kept as bitmaps; while one is missing the caller shows
// the nearest frame it already has, so the game never waits for art.
import PW from './worker.js?worker&inline';
import { paint, CLIPS, MOB, D } from './paint.js';
export { CLIPS, MOB, D };
const CAP = 56e6, cache = new Map(), wait = new Map(), hot = [], cold = [];
let bytes = 0, W = null, busy = 0, dead = false, id = 0, seen = 0; const fly = new Map();
export const stats = { painted: 0, sync: 0, get frames() { return cache.size; }, get mb() { return Math.round(bytes / 1e5) / 10; }, get queued() { return hot.length + cold.length; }, get worker() { return !dead && seen > 0; } };
function keep(key, r) {
  let img = r.bmp; if (!img) { img = document.createElement('canvas'); img.width = r.w; img.height = r.h; img.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0); }
  const s = { img, w: r.w, h: r.h, ax: r.ax, ay: r.ay, b: r.w * r.h * 4 }; cache.set(key, s); bytes += s.b; stats.painted++;
  if (bytes > CAP) for (const [k, o] of cache) { if (bytes < CAP * .8) break; if (k === key) continue; cache.delete(k); bytes -= o.b; o.img.close && setTimeout(() => o.img.close(), 500); }
  return s;
}
const fail = () => { if (dead) return; dead = true; try { W && W.terminate(); } catch (e) { } W = null; for (const [, f] of fly) hot.unshift(f); fly.clear(); busy = 0; };
function boot() { if (W || dead) return; try { W = new PW(); W.onerror = e => { e.preventDefault && e.preventDefault(); fail(); }; W.onmessage = e => { const m = e.data, f = fly.get(m.id); seen++; fly.delete(m.id); busy--; if (f) { wait.delete(f.key); if (!cache.has(f.key)) keep(f.key, m); } pump(); }; setTimeout(() => { if (!seen && busy) fail(); }, 4000); } catch (e) { fail(); } }
const next = () => { let f; while ((f = hot.shift() || cold.shift())) { if (!cache.has(f.key)) return f; wait.delete(f.key); } };
function pump() { while (W && busy < 3) { const f = next(); if (!f) return; busy++; fly.set(++id, f); W.postMessage({ id, j: f.j }); } }
// asks for a frame; urgent ones jump the queue
export function want(key, j, urgent) { if (cache.has(key)) return; const w = wait.get(key); if (w) { if (urgent && w.q === cold) { const i = cold.indexOf(w); if (i >= 0) { cold.splice(i, 1); w.q = hot; hot.push(w); } } return; } const f = { key, j, q: urgent ? hot : cold }; wait.set(key, f); f.q.push(f); boot(); pump(); }
export function get(key) { const s = cache.get(key); if (s) { cache.delete(key); cache.set(key, s); } return s; }
export function now(key, j) { const s = get(key); if (s) return s; stats.sync++; wait.delete(key); return keep(key, paint(j)); }
// without a worker, a few milliseconds of painting per drawn frame
export function tick() { if (cold.length > 3000) { for (const f of cold.splice(0, 1500)) wait.delete(f.key); } if (!dead) return; const t = performance.now(); let f; while (performance.now() - t < 4 && (f = next())) { wait.delete(f.key); keep(f.key, paint(f.j)); } }
export function dropCold() { for (const f of cold.splice(0)) wait.delete(f.key); }
