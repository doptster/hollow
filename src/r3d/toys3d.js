// 3D pictures for the room toys (src/toys.js): kegs with something inside, the chandelier and its rope, levers with their
// trapdoors and spikes, the mine cart on its rails, flying kegs, slime and honey. Drawing only; nothing here changes the game.
import { INS, TX, kegR, railAt } from '../toys.js';
import { g, p } from '../game.js';
import { store } from '../state.js';
import { THREE, Sph, TAU, hot, part, put } from './models.js';
import { CRACK, DASH, DISC, DOT, FLAME, GLOW, PUFF, RING, SHADE, STAR } from './fx.js';
import { K, wx, wz } from './room.js';

const { sin, cos, PI, abs, min, max, hypot, atan2, asin, floor } = Math, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), tor = (R, r, a = 6, b = 20, l = TAU) => new THREE.TorusGeometry(R, r, a, b, l), hsh = n => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };
const G = f => { const o = new THREE.Group(); f((geo, c, x, y, z, o2 = {}, a = 0, b = 0, d = 0) => put(o, part(geo, c, { t: .02, ...o2 }), x, y, z, a, b, d), o); return o; };
const barrel = (P, a, b, hoop, lid) => { P(cyl(.36, .36, .86, 14), a, 0, .43, 0); P(cyl(.42, .42, .42, 14), b, 0, .43, 0); for (const y of [.12, .74]) P(cyl(.4, .4, .07, 14), hoop, 0, y, 0, { t: .012 }); P(cyl(.33, .33, .04, 14), lid, 0, .87, 0, { t: .012 }); };
export const TOYS = {
  kegice: () => G(P => { barrel(P, 0x4f8fc0, 0x6fb4e0, 0xe8f8ff, 0xd8f4ff); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, h = .22 + hsh(i) * .2; P(cone(.075, h, 5), 0xe8fbff, cos(a) * .36, .72 - h / 2, sin(a) * .36, { t: .01, e: 0x2a4a5a }, PI); } for (const [x, z, h] of [[0, 0, .46], [.16, .08, .3], [-.15, .06, .34], [.02, -.17, .28]]) P(new THREE.OctahedronGeometry(h * .5), 0xbdf0ff, x, .86 + h * .4, z, { t: .012, e: 0x2a5a78 }).scale.set(.45, 1.1, .45); }),
  kegslime: () => G(P => { barrel(P, 0x3f7a34, 0x57a045, 0x2a4a2a, 0x8ae06a); P(Sph(.34, 14, 10), 0x8ae06a, 0, .86, 0, { t: .016, e: 0x1a3a10 }).scale.y = .5; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, h = .2 + hsh(i + 3) * .3; P(new THREE.CapsuleGeometry(.07, h, 4, 8), 0x8ae06a, cos(a) * .37, .8 - h / 2, sin(a) * .37, { t: .01, e: 0x1a3a10 }); } for (const s of [-1, 1]) P(Sph(.075, 10, 8), 0xffffff, s * .13, .98, .22, { t: .012 }), P(Sph(.034, 8, 6), 0x1a1024, s * .13, .98, .29, { t: 0 }); }),
  keghoney: () => G(P => { barrel(P, 0xc07a1c, 0xe09a2a, 0x6b3f16, 0xffd45a); P(Sph(.35, 14, 10), 0xffc23d, 0, .86, 0, { t: .016, e: 0x5a3400 }).scale.y = .42; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .8, h = .16 + hsh(i + 6) * .32; P(new THREE.CapsuleGeometry(.075, h, 4, 8), 0xffc23d, cos(a) * .37, .8 - h / 2, sin(a) * .37, { t: .01, e: 0x5a3400 }); } P(cyl(.03, .035, .62, 7), 0x8a5a30, .16, 1.12, 0, { t: .01 }, 0, 0, -.45); for (let i = 0; i < 3; i++) P(tor(.075, .028, 5, 10), 0xa8703a, .3 + i * .03, 1.33 + i * .06, 0, { t: .008 }, PI / 2, .45); }),
  lamp: () => G((P, o) => { P(tor(1.15, .1, 7, 26), 0x6a5a48, 0, 0, 0, { t: .026 }, PI / 2); P(tor(.62, .07, 6, 20), 0x7a684e, 0, .3, 0, { t: .02 }, PI / 2); for (let i = 0; i < 3; i++) P(box(2.3, .1, .12), 0x5a4a3c, 0, 0, 0, { t: .016 }, 0, i * PI / 3); P(cyl(.12, .2, .7, 8), 0x5a4a3c, 0, .3, 0, { t: .018 }); P(Sph(.2, 10, 8), 0xf2c14e, 0, -.12, 0, { t: .016, e: 0x3a2600 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; P(cyl(.022, .022, 1.25, 5), 0x3a3444, cos(a) * .5, .55, sin(a) * .5, { t: .01 }, sin(a) * .72, 0, -cos(a) * .72 * -1); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = cos(a) * 1.15, z = sin(a) * 1.15; P(cyl(.15, .1, .09, 9), 0xf2c14e, x, .13, z, { t: .012 }); P(cyl(.075, .085, .34, 8), 0xf7efdc, x, .33, z, { t: .012 }); put(o, new THREE.Mesh(cone(.06, .2, 7), hot(2.6, 1.6, .5)), x, .6, z); } }),
  chain: () => G(P => { for (let i = 0; i < 7; i++) P(tor(.1, .032, 5, 9), 0x4a4458, 0, i * .22, 0, { t: .01 }, 0, i % 2 ? PI / 2 : 0); }),
  rope: () => G(P => { P(box(.085, .085, 1), 0xe0b878, 0, 0, .5, { t: .02 }); }),
  cleat: () => G(P => { P(box(.62, .2, .16), 0x6b4a34, 0, .9, 0); P(cyl(.055, .055, .4, 7), 0xc9a227, -.16, .92, .16, { t: .012 }, PI / 2 - .3); P(cyl(.055, .055, .4, 7), 0xc9a227, .16, .92, .16, { t: .012 }, PI / 2 - .3); for (let i = 0; i < 4; i++) P(tor(.21 - i * .012, .05, 6, 14), i % 2 ? 0xe0b878 : 0xcda468, 0, .72 - i * .07, .16, { t: .012 }, .25); P(box(.13, .95, .13), 0x5a3e2c, 0, .45, 0, { t: .016 }); P(box(.7, .12, .5), 0x4a4458, 0, .05, 0, { t: .016 }); }),
  leverbase: () => G(P => { P(box(.86, .26, .6), 0x5a5468, 0, .13, 0); P(box(.7, .16, .46), 0x757089, 0, .32, 0, { t: .016 }); P(box(.44, .1, .12), 0x1a1424, 0, .4, 0, { t: 0 }); for (const s of [-1, 1]) P(cyl(.09, .09, .12, 9), 0xc9a227, s * .33, .4, .12, { t: .01 }, PI / 2); }),
  leverarm: () => G(P => { P(cyl(.05, .065, 1.02, 8), 0xb9b4cc, 0, .5, 0, { t: .016 }); P(Sph(.19, 12, 9), 0xe8453c, 0, 1.1, 0, { t: .02, e: 0x3a0800 }); P(Sph(.06, 8, 6), 0xffb0a4, -.06, 1.18, .13, { t: 0 }); }),
  hatch: () => G(P => { P(box(2.3, .06, 2.3), 0x3a3444, 0, .02, 0, { t: .02 }); for (const s of [-1, 1]) { P(box(1, .07, 2.02), 0x9a6a3c, s * .52, .05, 0, { t: .014 }); for (let i = 0; i < 3; i++) P(box(.05, .08, 2.02), 0x6b4626, s * (.27 + i * .25), .053, 0, { t: 0 }); for (const z of [-.72, .72]) P(box(1.02, .1, .17), 0x4a4458, s * .52, .06, z, { t: .01 }); P(tor(.12, .03, 5, 12), 0xf2c14e, s * .2, .12, 0, { t: .01 }, PI / 2); } }),
  flap: () => G(P => { P(box(1, .08, 2.02), 0x9a6a3c, 0, -.5, 0, { t: .014 }, 0, 0, PI / 2); for (const z of [-.72, .72]) P(box(1.02, .11, .17), 0x4a4458, 0, -.5, z, { t: .01 }, 0, 0, PI / 2); }),
  hatchrim: () => G(P => { for (const s of [-1, 1]) { P(box(.16, .1, 2.36), 0x5a5468, s * 1.12, .03, 0, { t: .016 }); P(box(2.36, .1, .16), 0x5a5468, 0, .03, s * 1.12, { t: .016 }); } }),
  tplate: () => G(P => { P(box(2.05, .05, 2.05), 0x6a4a3a, 0, .02, 0); P(box(1.8, .05, 1.8), 0x3a2430, 0, .035, 0, { t: 0 }); for (const x of [-1, 1]) for (const z of [-1, 1]) P(cyl(.08, .08, .08, 8), 0xc9a227, x * .92, .05, z * .92, { t: .01 }); }),
  tie: () => G(P => { P(box(1.24, .07, .2), 0x6b4a34, 0, .035, 0, { t: .014 }); }),
  track: () => G(P => { for (const s of [-1, 1]) P(box(.09, .09, .56), 0xa6b2c6, s * .4, .1, 0, { t: .012 }); }),
  bend: () => G(P => { for (const s of [-1, 1]) P(box(.09, .09, .31), 0xa6b2c6, s * .4, .1, 0, { t: .012 }); }),
  bumper: () => G(P => { P(box(1.3, .22, .2), 0xc4384a, 0, .52, 0); for (const s of [-1, 1]) { P(box(.16, .6, .16), 0x5a3e2c, s * .42, .3, 0); P(box(.26, .24, .22), 0xf7efdc, s * .32, .52, .01, { t: 0 }); } }),
  cart: () => G(P => { P(box(1.02, .5, 1.24), 0x6d7a90, 0, .58, 0); P(box(1.18, .16, 1.42), 0x8896ae, 0, .86, 0); P(box(.9, .1, 1.12), 0x1e1828, 0, .92, 0, { t: 0 }); for (const y of [.42, .72]) P(box(1.08, .06, 1.3), 0x4a5468, 0, y, 0, { t: 0 }); P(box(.7, .16, 1.36), 0x3a3444, 0, .26, 0); for (const s of [-1, 1]) for (const z of [-.38, .38]) { P(cyl(.2, .2, .1, 14), 0x3a3444, s * .46, .2, z, { t: .014 }, 0, 0, PI / 2); P(cyl(.08, .08, .13, 9), 0xc9a227, s * .47, .2, z, { t: 0 }, 0, 0, PI / 2); } P(cyl(.13, .13, .14, 12), 0xffd23d, 0, .66, .68, { t: .014, e: 0x6a4a00 }, PI / 2); }),
  goop: () => G(P => { P(Sph(1, 18, 8), 0x7bd35a, 0, 0, 0, { t: .03, e: 0x16300c }).scale.y = .12; }),
};
export const TOYCAP = { track: 110, tie: 110, bend: 180, hatch: 16, flap: 24, goop: 40, chain: 16 };

const flat = o => o.k === 'goo';
export function drawToys(W, T, dt) {
  const V = W.v, fx = V.fx, gr = V.ground, rm = store.reduceMotion, far = o => g.big && (abs(o.x - p.x) > 330 || abs(o.y - p.y) > 420), seen = (o, r) => p.w && hypot(p.x - o.x, p.y - o.y) < r;
  const C = g.cart; if (C) {
    // where every tie and piece of rail lies, worked out once a floor: long pieces on the straights, short ones in the bends
    const R = C.look ||= (() => { const L = []; for (let s = 6; s < C.len; s += 13.2) L.push(['tie', ...railAt(C, s)]); for (let s = 0; s < C.len;) { const [x, y, a] = railAt(C, s + 6.6), a0 = railAt(C, max(0, s - 7))[2], a1 = railAt(C, min(C.len, s + 21))[2]; if (abs(a0 - a) < .01 && abs(a1 - a) < .01) { L.push(['track', x, y, a]); s += 13.2; } else { L.push(['bend', ...railAt(C, s + 3)]); s += 5.5; } } return L; })();
    for (const [k, x, y, a] of R) if (abs(x - p.x) < 330 && abs(y - p.y) < 420) W.put(k, wx(x), 0, wz(y), 0, PI / 2 - a, 0, 1);
    for (const s of [0, C.len]) { const [x, y, a] = railAt(C, s), q = s ? 1 : -1; W.put('bumper', wx(x + cos(a) * 21 * q), 0, wz(y + sin(a) * 21 * q), 0, PI / 2 - a, 0, 1); }
    const [x, y, a0] = railAt(C, C.s), a = C.dir < 0 ? a0 + PI : a0, X = wx(x), Z = wz(y), k = C.go ? min(1, C.v / 400) : 0, b = rm || !C.go ? 0 : sin(T * 46) * .03; W.put('cart', X, b, Z, b * .8, PI / 2 - a, b, 1.12); gr.add(SHADE, X, .11, Z, .95, .8, 0, .5, 1);
    fx.add(GLOW, X + cos(a) * .9, .75, Z + sin(a) * .9, .6 + k * .4, .6 + k * .4, 0xffd23d, .55 + k * .3);
    if (!C.go && C.cool <= 0) { const u = rm ? .5 : .5 + .5 * sin(T * 4); gr.add(RING, X, .13, Z, 1.05 + .08 * u, 1.05 + .08 * u, 0xffd23d, .55 + .4 * u, 1, 0, .08, 1); }
    if (C.go) for (let i = 0; i < 12; i++) { const u = (T * 5 + hsh(i)) % 1, s = i % 2 ? 1 : -1, d = .4 + u * 1.7; fx.add(i % 3 ? STAR : DOT, X - cos(a) * d - sin(a) * s * (.5 + u * .4), .15 + sin(u * PI) * .35, Z - sin(a) * d + cos(a) * s * (.5 + u * .4), .16 * (1 - u), .16 * (1 - u), i % 2 ? 0xffd23d : 0xff8a3d, 1 - u * .5, 0, T * 9 + i); }
    if (C.go && !rm) for (let i = 1; i < 6; i++) gr.add(GLOW, X - cos(a) * i * .5, .14, Z - sin(a) * i * .5, .9, .7, 0xffb347, .4 - i * .06, 1);
  }
  for (const o of g.toys) { if (far(o) && o.k !== 'lamp') continue; const x = wx(o.x), z = wz(o.y);
    if (o.k === 'lamp') {
      const X = wx(o.ax), Z = wz(o.ay), R = TX.lampR * K, H = 3.35; if (far(o) && far({ x: o.ax, y: o.ay })) continue;
      if (o.st !== 'down') { const f = o.st === 'fall' ? 1 - max(0, o.t) / TX.lampFall : 0, y = H * (1 - f * f) + .12, sw = rm || f ? 0 : sin(T * 1.3 + o.x) * .05; W.put('lamp', x + sw * 2, y, z, sw, T * .1, sw * .6 + f * .35, 1.12); if (!f) W.put('chain', x + sw, y + 1, z, 0, 0, 0, 1);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - T * .1; fx.add(GLOW, x + sw * 2 + cos(a) * 1.29, y + .7, z + sin(a) * 1.29, .3, .36, 0xffb347, .5); } gr.add(GLOW, x, .03, z, R * 1.25, R * 1.1, 0xffb347, .26, 1); gr.add(SHADE, x, .035, z, 1.15 + f * .5, .95 + f * .4, 0, .34 + f * .4, 1);
        if (f) { gr.add(DISC, x, .05, z, R, R, 0xff5236, .8, 1, 0, f); } else { const n = seen({ x: o.ax, y: o.ay }, 190) ? 1 : .35; gr.add(RING, x, .045, z, R, R, 0xffd76a, .5 * n, 1, 0, .035, 1); }
        // the rope: up over the beam and down to the wall
        if (!f) { const ty = H + 1.05, dx = X - x, dz = Z + .16 - z, dy = 1 - ty, L = hypot(dx, dy, dz); W.boss('rope', x, ty, z, 1, atan2(dx, dz), -asin(dy / L), L); } }
      else { const y = .16; W.put('lamp', x, y, z, .12, o.x, .07, 1.12); for (let i = 0; i < 5; i++) if (o.t < 5) fx.add(FLAME, x + cos(i * 2.4) * 1.1, .5, z + sin(i * 2.4) * .9, .26, .55, 0xff8a3d, min(1, 5 - o.t), 0, 0, i); if (o.t < .5) for (let i = 0; i < 9; i++) { const k = o.t / .5, a = i * .7; fx.add(PUFF, x + cos(a) * R * (.4 + k * .8), .25 + k * .5, z + sin(a) * R * (.4 + k * .8), .5 * (1 - k * .5), .4 * (1 - k * .5), 0xc9b48a, .8 * (1 - k), 0, 0, i); } }
      W.put('cleat', X, 0, Z, 0, 0, 0, 1); if (!o.st) { const u = rm ? .5 : .5 + .5 * sin(T * 4 + o.x); gr.add(RING, X, .05, Z + .15, .72 + .08 * u, .72 + .08 * u, 0xffd76a, .6 + .35 * u, 1, 0, .1, 1); }
    }
    else if (o.k === 'lever') {
      W.put('leverbase', x, 0, z, 0, 0, 0, 1.15); const t = o.on ? 1 : 0; o.la = rm ? t : (o.la ?? 0) + (t - (o.la ?? 0)) * (1 - Math.exp(-14 * (dt || .016))); W.put('leverarm', x, .42, z, .1, 0, .62 - 1.24 * o.la, 1.15); gr.add(SHADE, x, .02, z, .8, .55, 0, .5, 1);
      const rdy = !(o.cd > 0), u = rm ? .5 : .5 + .5 * sin(T * 4 + o.x), c = o.w === 'door' ? 0xff9f43 : 0xff6a5a; gr.add(RING, x, .05, z, .78, .78, rdy ? c : 0x8a7f9a, rdy ? .6 + .35 * u : .8, 1, 0, .1, rdy ? 1 : 1 - o.cd / TX.leverCd);
      const n = seen(o, 200); for (const q of o.tr) { const X = wx(q.x), Z = wz(q.y), L = hypot(X - x, Z - z), a = atan2(Z - z, X - x); if (n || o.st) gr.add(DASH, (x + X) / 2, .045, (z + Z) / 2, o.st ? .07 : .045, max(.1, L / 2 - q.r * K * .5), c, o.st ? 1 : rdy ? .55 : .2, 1, -a - PI / 2, 1, 1.1); }
    }
    else if (o.k === 'trap') {
      const l = o.lv, r = o.r * K, n = seen(o, 200), hot_ = l.st === 'creak';
      if (l.w === 'door') { const s = r * .87;
        if (l.st === 'go') { const P = W.pit(); P.group.position.set(x, 0, z); P.group.scale.set(r * .99, 1, r * .99); P.rim.visible = false; W.put('hatchrim', x, 0, z, 0, 0, 0, s); for (const q of [-1, 1]) W.put('flap', x + q * s * 1.02, .02, z, 0, 0, 0, s); gr.add(RING, x, .06, z, r * 1.08, r * 1.08, 0xff9f43, .9, 1, 0, .05, max(0, l.t / TX.door)); }
        else { W.put('hatch', x, hot_ && !rm ? .03 * abs(sin(T * 60)) : 0, z, 0, 0, 0, s); if (hot_) gr.add(DISC, x, .12, z, r, r, 0xff5236, .8, 1, 0, 1 - l.t / TX.creak); else if (n) gr.add(RING, x, .12, z, r, r, 0xff9f43, .4, 1, 0, .04, 1); } }
      else { W.put('tplate', x, 0, z, 0, 0, 0, r / 1.02); const u = l.st === 'go' ? 1 - l.t / TX.spikeT : 0, h = l.st === 'go' ? min(1, u * 9) * min(1, (1 - u) * 6) : hot_ ? .2 : .06; W.put('teeth', x, .04 - .95 * (1 - h), z, 0, 0, 0, r / .95); if (hot_) gr.add(DISC, x, .08, z, r, r, 0xff5236, .8, 1, 0, 1 - l.t / TX.creak); else if (n && !l.st) gr.add(RING, x, .08, z, r, r, 0xff6a5a, .4, 1, 0, .04, 1); }
    }
    else if (flat(o)) {
      const R = o.r * K, k = rm ? 1 : min(1, o.t * 7), left = min(1, (TX.gooT - o.t) * 2), L = [[0, 0, .62], [.5, .2, .42], [-.48, .26, .44], [.16, -.5, .42], [-.3, -.42, .36], [.24, .56, .36], [.68, -.28, .24], [-.7, -.14, .24]];
      gr.add(DISC, x, .035, z, R, R, 0x8ae06a, .34 * left, 1, 0, 1); for (const [u, v, s] of L) W.put('goop', x + u * R * k, .02, z + v * R * k, 0, u * 9, 0, R * s * k * (.25 + .75 * left)); if (!rm) for (let i = 0; i < 6; i++) { const q = (T * .7 + hsh(i)) % 1, a = hsh(i + floor(T * .7 + hsh(i)) * 7) * TAU, d = R * .7 * hsh(i + 5); fx.add(DOT, x + cos(a) * d, .1 + q * .25, z + sin(a) * d, .14 * sin(q * PI), .14 * sin(q * PI), 0xc6f7a0, .9 * left); }
    }
    else if (o.k === 'lob') { const k = min(1, o.t / o.T), X = wx(o.x0) + (x - wx(o.x0)) * k, Z = wz(o.y0) + (z - wz(o.y0)) * k, y = .9 * (1 - k) + sin(k * PI) * 3.2 + .3; W.put('keg', X, y, Z, rm ? 0 : k * 8, 0, rm ? 0 : k * 3, 1.1); fx.add(STAR, X, y + .9, Z, .3, .3, 0xfff3a0, 1, 0, T * 12); gr.add(SHADE, X, .04, Z, .5, .4, 0, .6, 1); const c = o.mine ? 0x5fe3c0 : 0xff5236; gr.add(DISC, x, .05, z, o.r * K, o.r * K, c, .8, 1, 0, k); }
  }
  // honey on the ones that are covered in it
  if (g.honey > g.t) for (const e of g.en) if (!e.dead && e.honey > g.t) { const x = wx(e.x), z = wz(e.y), r = e.r * K; gr.add(DISC, x, .05, z, r * 1.7, r * 1.5, 0xffc23d, .5, 1, 0, 1); for (let i = 0; i < 6; i++) { const u = rm ? .4 : (T * .5 + hsh(i + e.r)) % 1, a = i * 1.05; fx.add(DOT, x + cos(a) * r * 1.15, 1.25 - u * 1.05, z + sin(a) * r * .8 + .12, .13 * (1 - u * .5), .19 * (1 - u * .3), 0xffb61e, .95); } fx.add(GLOW, x, .8, z, r * 2.1, r * 2.1, 0xffc23d, .35); if (!rm) for (let i = 0; i < 2; i++) { const a = T * 5 + i * PI; fx.add(DOT, x + cos(a) * .75, 1.5 + sin(T * 9 + i) * .15, z + sin(a) * .45, .07, .07, 0x2a1c0a, 1); } }
}
// a keg that stands or rolls around: its own model, its own warning ring
export const kegModel = o => 'keg' + (o.in || '');
export const kegLook = o => o.in ? [INS[o.in].c, kegR(o)] : ['#ff8a3d', kegR(o)];
