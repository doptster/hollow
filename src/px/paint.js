// Paints one frame from a plain description. No DOM in here, so it runs in a worker, on the page, or in Node.
import { Painter, mix } from './raster.js';
import { person, goose, suit } from './people.js';
import { heroPose, suitPose, CLIPS } from './anim.js';
import { mobs, MOB } from './mobs.js';
import { props } from './props.js';
export const D = 2; // art pixels per game unit
export const FIG = 1.2; // the whole cast is drawn this much bigger, all by the same amount, so nobody is lost on a phone
const TC = ['', '#b9c2cc', '#6fa8dc', '#a27bff', '#f2c14e'], pool = {};
// side views lean towards the camera so faces stay readable from every direction
const TURN = [0, .7, 1.22, 2.45, Math.PI, -2.45, -1.22, -.7];
const hue = h => { const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (.6 - .22 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
// skin: {mix:[colour, amount], rainbow, extra}. Armour takes the full colour, clothes a little less, faces none.
function tints(skin, u) { const m = skin && (skin.rainbow ? [hue(u), .55] : skin.mix), t = k => m ? mix(TC[k], m[0], m[1]) : TC[k]; t.cloth = m ? c => mix(c, m[0], m[1] * .85) : c => c; t.extra = skin && skin.extra; return t; }
export function paint(j) {
  const M = j.k === 'mob' ? MOB[j.t] : null, d = j.d || D, fig = j.k === 'prop' || j.head ? 1 : FIG, sc = (j.s || 1) * (M ? M.s || 1 : 1) * fig, w = Math.ceil((M ? M.size[0] * sc : j.k === 'prop' ? j.w : j.head ? 40 : 92 * fig) * d), h = Math.ceil((M ? M.size[1] * sc + 12 : j.k === 'prop' ? j.h : j.head ? 66 : 74 * fig + 10) * d), key = w + 'x' + h + 'x' + d, P = pool[key] || (pool[key] = new Painter(w, h, d));
  P.d = d * sc; P.sk = sc * d / D; P.oy = h - 10 * d; P.begin(j.turn ?? (j.yaw ? TURN[Math.round(j.yaw / (Math.PI / 4)) & 7] : 0)); const u = j.n > 1 ? j.f / j.n : 0;
  try {
    if (M) mobs[j.t](P, { u, clip: j.c, ex: j.ex }, j.ally);
    else if (j.k === 'prop') props[j.t](P, u, j.o || {});
    else { const A = j.arm || { helm: 0, chest: 0, gaunt: 0, boots: 0 }, T = tints(j.skin, u); if (!j.w) suit(P, suitPose('idle', u), A, T); else { const w2 = { ...j.w, wpn: j.w.cls === 'goose' ? 'beak' : j.w.wpn }, S = heroPose(j.c, u, w2); if (j.ex) S.ex = j.ex; (j.w.cls === 'goose' ? goose : person)(P, w2, S, A, T, j.corr); } }
  } finally { P.d = d; }
  const o = P.end({ outline: j.rim || '#150c1e' }); let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (o[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { w: 1, h: 1, ax: 0, ay: 0, data: new Uint8ClampedArray(4) };
  const W = x1 - x0 + 1, H = y1 - y0 + 1, data = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) data.set(o.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + W) * 4), y * W * 4);
  return { w: W, h: H, ax: P.ox - x0, ay: P.oy - y0, data };
}
export { CLIPS, MOB };
