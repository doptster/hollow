// The marks a boss puts on the floor, and what lands on them (rules: src/boss.js). Drawing only.
import { p } from '../game.js';
import { X0, X1, Y0, Y1, clamp, store } from '../state.js';
import { BEAM, DASH, DISC, GAP, GLOW, LANE, PUFF, RING, SECTOR, SHADE, STAR } from './fx.js';
import { K, wx, wz } from './room.js';

const { sin, cos, PI, max } = Math, HOT = 0xff5236;
export class Boss3D {
  constructor(V) { this.V = V; }
  tells(e, A, x, z, T) {
    const { fx, ground: gr, wild } = this.V, rm = store.reduceMotion, U = e.mode === 'wind' ? 1 - max(0, e.mt) / e.wt : 0;
    for (const m of e.z || []) {
      if (m.done && !(m.hit > 0)) continue; const X = wx(m.x), Z = wz(m.y), done = m.hit > 0, k = done ? 1 : 1 - max(0, m.t) / m.T, al = done ? m.hit / .28 : 1, R = m.r * K, soon = !done && m.t < .25 && !rm ? .5 + .5 * sin(T * 50) : 0;
      if (m.k === 'spot') { gr.add(DISC, X, .05, Z, R, R, done ? 0xffe0c0 : HOT, al, 1, 0, k); if (!done) gr.add(RING, X, .055, Z, R * 1.04, R * 1.04, soon > .5 ? 0xffffff : 0xffb08a, .9, 1, 0, .07, 0); }
      else if (m.k === 'cone') gr.add(SECTOR, X, .05, Z, R, R, done ? 0xffd0dc : HOT, al, 1, -m.a, k, m.h);
      else { const L = m.len * K; for (const y of [.05, .052]) gr.add(LANE, X + cos(m.a) * L / 2, y, Z + sin(m.a) * L / 2, m.w * K, L / 2, y > .051 ? 0xff8a5a : HOT, 1, 1, -m.a - PI / 2, k); }
      // what comes down from above: its shadow first, then the thing itself
      if (m.stamp || m.coin) { const fall = done ? 0 : max(0, m.t - .02), y = fall * 42; if (!done) gr.add(SHADE, X, .06, Z, R * (.3 + .6 * k), R * (.3 + .6 * k), 0, .35 + .3 * k, 1); if (y < 12) wild.boss(m.stamp ? 'stamp' : 'penny', X, y, Z, R * (m.stamp ? .82 : .6), m.stamp ? .3 : 0, m.coin && !done ? T * 9 + m.x : 0); }
      if (m.k === 'cone' && done) { const u = 1 - m.hit / .28, a = m.a - m.h + 2 * m.h * u; if (e.type === 'gary') wild.boss('tongue', X, .55, Z, 1, PI / 2 - a, 0, R * .95); for (let i = 1; i < 7; i++) fx.add(GLOW, X + cos(a - i * .1) * R * .85, .55, Z + sin(a - i * .1) * R * .85, .55 - i * .06, .5 - i * .05, e.type === 'gary' ? 0xff8ab0 : 0xffe08a, .7 - i * .09); }
    }
    if (U > 0) {
      if (e.atk === 'notes') for (let i = 0; i < e.n; i++) { const a = e.aim + (i - (e.n - 1) / 2) * .3, L = 1.4 + 7 * U; gr.add(DASH, x + cos(a) * (.9 + L / 2), .05, z + sin(a) * (.9 + L / 2), .13, L / 2, 0xffe9c8, .5 + .5 * U, 1, -a - PI / 2, 1, 1, 0, 1.4); }
      else if (e.atk === 'bailiffs') { const zz = wz(clamp(p.y, Y0 + 40, Y1 - 40)); for (const q of [X0 + 8, X1 - 8]) { gr.add(DISC, wx(q), .05, zz, .75, .75, HOT, 1, 1, 0, U); fx.add(STAR, wx(q), 1.2 + .15 * sin(T * 12), zz, .4, .4, 0xffd27a, 1); } }
      else if (e.atk === 'lockout') { const cx = wx(e.cx), cz = wz(e.cy); gr.add(GAP, cx, .05, cz, 175 * K, 175 * K, 0xf2c14e, .55 + .45 * U, 1, 0, -e.gapA); const dx = cx + cos(e.gapA) * 150 * K, dz = cz + sin(e.gapA) * 150 * K; fx.add(BEAM, dx, 1.3, dz, .5, 1.4, 0x7dffa0, .95); gr.add(DISC, dx, .05, dz, .55, .55, 0x7dffa0, .95, 1, 0, .5 + .5 * sin(T * 8)); }
    }
    // worn out: a gold ring that runs out as the chance to strike does, and little puffs
    if (e.mode === 'tired') { const k = max(0, e.mt) / e.wt, r = (e.r + 12) * K; gr.add(DISC, x, .045, z, r, r, 0xffe08a, .9, 1, 0, k); if (!rm) for (let i = 0; i < 2; i++) { const u = (T * 1.4 + i * .5) % 1; fx.add(PUFF, x + (i ? .8 : -.8) * (1 + u * .4), 1.6 + u * 1.1, z + .5, .22 + .16 * u, .18 + .14 * u, 0xf4ead2, .8 * (1 - u), 0, 0, i); } }
    if (e.mode === 'charge' && !rm) for (let i = 1; i < 6; i++) fx.add(GLOW, x - cos(e.aim) * i * .55, .8, z - sin(e.aim) * i * .55, 1.3 - i * .15, 1.1 - i * .12, 0xff7a4a, .5 - i * .08);
  }
}
