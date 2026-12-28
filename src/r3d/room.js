// The dungeon rooms: real stone tiles, walls you can see over, and a themed set of props per floor. Everything stands
// outside the area the game uses (walls, ledges, hung on the back wall), so nothing here can block a fight.
import { THREE, Sph, TAU, basic, canvasTex, hot, mulberry, part, put, starGeo, toon } from './models.js';
import { staticMesh } from './bake.js';
import { floorArt, fontsReady } from './floor.js';

export const K = 1 / 26, wx = x => (x - CX) * K, wz = y => (y - CY) * K;
// half the room's width and depth in world units, and the game point in its middle; a sideways run (Moving Day) swaps them
export let HX = 6, HZ = 10.73, CX = 180, CY = 337;
export function turnRoom(on) { [HX, HZ, CX, CY] = on ? [12.7, 4.65, 360, 205] : [6, 10.73, 180, 337]; }
const { sin, cos, PI, abs } = Math, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
// tiles, grout, wall, cap, trim, accent, light colour (sky, ground, sun), flame colour, props
const TH = [
  { n: 'foyer', tile: [0x676b84, 0x70758f, 0x5c6078], grout: 0x2c2c44, wall: 0x4d4a6e, cap: 0x747aa0, trim: 0x8b5e3c, acc: 0x3d8fb8, sky: 0x9fb6ff, gnd: 0x4a3a5a, sun: 0xfff0dc, fl: 0xffa445 },
  { n: 'pantry', tile: [0x7a6a5c, 0x857566, 0x6e5e52], grout: 0x352a2c, wall: 0x5e4c4c, cap: 0x93826e, trim: 0x6b4a34, acc: 0xe9e2cc, sky: 0xc8c0e8, gnd: 0x5a4238, sun: 0xffeccc, fl: 0xffa445 },
  { n: 'books', tile: [0x7d5a44, 0x8a654c, 0x704e3c], grout: 0x33202a, wall: 0x4a5a48, cap: 0x8a6a48, trim: 0x6b4226, acc: 0x9a3a44, sky: 0xb8d8b8, gnd: 0x5a3a30, sun: 0xffe6b8, fl: 0xffbf5a },
  { n: 'peril', tile: [0x5a4a78, 0x645486, 0x50406c], grout: 0x281c3c, wall: 0x46365f, cap: 0x7a66a0, trim: 0x9a3a44, acc: 0xd43d62, sky: 0xc0a8ff, gnd: 0x4a2c58, sun: 0xffe4d8, fl: 0xff8a4a },
  { n: 'lair', tile: [0x6a5a5c, 0x756466, 0x5c4e52], grout: 0x2a2024, wall: 0x54424a, cap: 0x8a7470, trim: 0xc9962e, acc: 0xf2c14e, sky: 0xffdca0, gnd: 0x6a4020, sun: 0xffe9b8, fl: 0xffb545 },
  { n: 'cellar', tile: [0x486a72, 0x50757c, 0x406068], grout: 0x1c3038, wall: 0x3c565e, cap: 0x688c90, trim: 0x5a4030, acc: 0x5fe3c0, sky: 0x9fe6e6, gnd: 0x2c4a50, sun: 0xe8fff4, fl: 0x7dffc8 },
  { n: 'run', tile: [0x8a6a4c, 0x96755a, 0x7c5e44], grout: 0x3a2a22, wall: 0x6a4a3c, cap: 0xa88460, trim: 0x2f6fa8, acc: 0x2f6fa8, sky: 0xffd8b0, gnd: 0x5a3c2c, sun: 0xfff0d0, fl: 0xffa445 },
  { n: 'chapel', tile: [0x6a5468, 0x765e74, 0x5e4a5c], grout: 0x2c1c2c, wall: 0x543c50, cap: 0x9a7a8a, trim: 0x7a2f3a, acc: 0xf2c14e, sky: 0xffc8d0, gnd: 0x5a3040, sun: 0xffe0c0, fl: 0xffc060 },
  { n: 'counting', tile: [0x3f5a50, 0x48665a, 0x374f46], grout: 0x18282a, wall: 0x3a3348, cap: 0x8a6e3c, trim: 0xc9a227, acc: 0xf2c14e, sky: 0xc8e8c8, gnd: 0x3a3030, sun: 0xffeebc, fl: 0xffc850 },
  { n: 'deep', tile: [0x4a3c6a, 0x544678, 0x40345c], grout: 0x140c28, wall: 0x32264c, cap: 0x6a54a0, trim: 0x5fe3c0, acc: 0x5fe3c0, sky: 0xa8a0ff, gnd: 0x2c1c4c, sun: 0xe0e8ff, fl: 0x5fe3c0 },
];
const DEEP = [0x4a3c6a, 0x34587a, 0x7a3a3a, 0x3a6a4a, 0x6a3a7a];
export function themeFor(floor, EB, act1) { if (floor < 5) return TH[floor]; if (floor < EB && floor < 9) return TH[floor]; const c = new THREE.Color(DEEP[Math.floor((floor - EB) / 5) % 5 | 0] || DEEP[0]), t = TH[9], f = k => c.clone().multiplyScalar(k).getHex(); return { ...t, tile: [f(1), f(1.14), f(.88)], grout: f(.28), wall: f(.72), cap: f(1.45) }; }

function sign(lines, bg = '#6b4226', fg = '#ffe9c4', w = 256, h = 128) { return canvasTex(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = fg; x.textAlign = 'center'; const s = Math.min(46, (h - 26) / lines.length); lines.forEach((t, i) => { let z = s; do { x.font = `700 ${z}px Nunito, sans-serif`; z -= 2; } while (x.measureText(t).width > w - 26); x.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * s * 1.05 + s * .33); }); }); }
export function buildRoom(t, seed) {
  const R = mulberry(seed * 97 + 1234), F = (a, b) => a + R() * (b - a), G = new THREE.Group(), S = new THREE.Group(), out = { group: G, theme: t, flames: [], lights: [], glints: [], shafts: [], door: null, own: [] };
  // ---- tiles: one bevelled block each, slightly uneven, merged into a single mesh ----
  { const pos = [], col = [], idx = [], c = new THREE.Color(), nx = 10, nz = 16, tw = 1.5, tz = HZ * 2 / 14;
    const quad = (a, b, d, e, cc) => { const n = pos.length / 3; for (const v of [a, b, d, e]) { pos.push(...v); col.push(cc.r, cc.g, cc.b); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = -7.5 + i * tw, z0 = -HZ - tz + j * tz, g = .018, b = .06, y = F(-.03, .0) - (R() < .05 ? .05 : 0), x1 = x0 + tw - g, z1 = z0 + tz - g, X0 = x0 + g, Z0 = z0 + g, tilt = [F(-.012, .012), F(-.012, .012), F(-.012, .012), F(-.012, .012)];
      c.setHex(t.tile[(i + j) % 2]).lerp(new THREE.Color(t.tile[2]), R() * .7).multiplyScalar(F(.9, 1.08)); const e = c.clone().multiplyScalar(1.18), d = c.clone().multiplyScalar(.72);
      const T = [[X0 + b, y + tilt[0], Z0 + b], [X0 + b, y + tilt[1], z1 - b], [x1 - b, y + tilt[2], z1 - b], [x1 - b, y + tilt[3], Z0 + b]], O = [[X0, y - .1, Z0], [X0, y - .1, z1], [x1, y - .1, z1], [x1, y - .1, Z0]];
      quad(T[0], T[1], T[2], T[3], c); quad(O[0], O[1], T[1], T[0], e); quad(O[1], O[2], T[2], T[1], d); quad(O[2], O[3], T[3], T[2], d); quad(O[3], O[0], T[0], T[3], e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); out.floor = m;
    const under = new THREE.Mesh(new THREE.PlaneGeometry(40, 60).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: t.grout })); under.position.y = -.11; under.renderOrder = 6; G.add(under); out.own.push(g, m.material, under.geometry, under.material); }
  const P = (g, c, x, y, z, o = {}, a = 0, b = 0, d = 0) => put(S, part(g, c, { t: .022, ...o }), x, y, z, a, b, d);
  const flame = (x, y, z, s = 1) => out.flames.push({ x, y, z, s, o: R() * 9 });
  // ---- walls ----
  const brick = (x, y, z, w, h, d) => P(box(w - .03, h - .03, d), new THREE.Color(t.wall).multiplyScalar(F(.86, 1.14)).getHex(), x, y, z, { t: .012 });
  for (let r = 0; r < 6; r++) { const y = .28 + r * .56, off = r % 2 ? .55 : 0; for (let x = -8 + off; x < 8; x += 1.1) if (abs(x + .55) > 1.15 || y > 2.95) brick(x + .55, y, -HZ - .45 + F(-.03, .03), 1.1, .56, .6); }
  P(box(17, .26, .86), t.cap, 0, 3.47, -HZ - .4); P(box(17, .16, .74), t.cap, 0, .02, -HZ - .32);
  for (const s of [-1, 1]) { for (let i = 0; i < 20; i++) { const z = -HZ + .1 + (i + .5) * 1.1; brick(s * (HX + .55), .22, z, 1, .5, 1.07); } P(box(1.2, .16, HZ * 2 + 1.4), t.cap, s * (HX + .62), .52, .5); P(box(.12, .1, HZ * 2 + .6), t.trim, s * (HX + .03), .55, .1, { t: .012 }); }
  P(box(15, .3, 1.4), t.cap, 0, .02, HZ + .85); P(box(12.2, .1, .12), t.trim, 0, .18, HZ + .16, { t: .012 });
  for (const s of [-1, 1]) { P(box(.86, 3.9, .96), t.cap, s * 6.15, 1.85, -HZ - .2); P(box(1.06, .3, 1.16), t.trim, s * 6.15, 3.8, -HZ - .2); P(box(1.06, .3, 1.16), t.trim, s * 6.15, .16, -HZ - .2); }
  // ---- the door: an arch in the back wall; the view swings it open when a floor is cleared ----
  for (const s of [-1, 1]) P(box(.32, 2.6, .7), t.cap, s * 1.16, 1.25, -HZ - .3); P(new THREE.TorusGeometry(1.16, .19, 6, 18, PI), t.cap, 0, 2.5, -HZ - .12, {}, 0, 0, 0); P(box(.4, .5, .5), t.trim, 0, 3.62, -HZ - .02);
  put(S, new THREE.Mesh(box(2.3, 3.4, .1), basic(0x07040c)), 0, 1.6, -HZ - .6);
  out.leaves = [-1, 1].map(s => { const piv = new THREE.Group(), in_ = new THREE.Group(); for (let i = 0; i < 3; i++) put(in_, part(box(.33, 3.05, .12), i % 2 ? 0x7a4c2c : 0x6b4226, { t: .014 }), -s * (.17 + i * .34), 1.5, 0); for (const y of [.6, 1.9]) put(in_, part(box(1.02, .12, .16), 0x3a3444, { t: .01 }), -s * .5, y, 0); put(in_, part(Sph(.07, 8, 6), 0xf2c14e, { t: .01 }), -s * .9, 1.25, .12);
    const m = staticMesh(in_); out.own.push(m.userData.geo); piv.position.set(s * 1.0, 0, -HZ - .22); piv.add(m); G.add(piv); return piv; });
  // ---- torches: two on the back wall, four on the ledges ----
  for (const s of [-1, 1]) { P(cyl(.05, .07, .5), 0x6b5040, s * 2.05, 1.75, -HZ + .02, { t: .012 }, .35); P(cyl(.13, .08, .16), 0x3a3444, s * 2.05, 2.02, -HZ + .12, { t: .012 }, .2); flame(s * 2.05, 2.08, -HZ + .14, 1.25);
    for (const z of [-2.6, 5.2]) { P(cyl(.2, .26, .5, 10), t.cap, s * 6.52, .8, z); P(cyl(.28, .18, .2, 10), 0x3a3444, s * 6.52, 1.12, z); flame(s * 6.52, 1.2, z, 1.35); out.lights.push([s * 6.3, 1.7, z]); } }
  // ---- small props, reused by several themes ----
  const skull = (x, y, z, s = 1, ry = 0) => { P(Sph(.17 * s, 12, 9), 0xece6d4, x, y + .15 * s, z, { t: .012 }); P(box(.15 * s, .07 * s, .13 * s), 0xece6d4, x + sin(ry) * .05 * s, y + .03 * s, z + cos(ry) * .05 * s, { t: .01 }, 0, ry); for (const e of [-1, 1]) put(S, new THREE.Mesh(Sph(.045 * s, 6, 5), basic(0x120c18)), x + sin(ry + e * .42) * .15 * s, y + .15 * s, z + cos(ry + e * .42) * .15 * s); };
  const candle = (x, y, z, h = .3, c = 0xf4ead2) => { P(cyl(.055, .065, h, 8), c, x, y + h / 2, z, { t: .01 }); flame(x, y + h - .02, z, .42); };
  const barrel = (x, y, z, s = 1, c = 0x7a4c2c) => { P(cyl(.3 * s, .3 * s, .66 * s, 12), c, x, y + .33 * s, z); P(cyl(.34 * s, .34 * s, .3 * s, 12), c, x, y + .33 * s, z); for (const o of [.14, .52]) P(cyl(.345 * s, .345 * s, .05, 12), 0x4a4654, x, y + o * s, z, { t: .006 }); };
  const crate = (x, y, z, s = .5, r = 0) => { P(box(s, s, s), 0x8a5f38, x, y + s / 2, z, {}, 0, r); P(box(s * 1.04, s * .14, s * 1.04), 0x6b4226, x, y + s * .5, z, { t: .008 }, 0, r); };
  const pile = (x, y, z, s = 1, n = 9) => { P(Sph(.5 * s, 12, 7), 0xe0a838, x, y - .1 * s, z, { t: .02, e: 0x3a2600 }).scale.y = .7; for (let i = 0; i < n; i++) { const a = F(0, TAU), r = F(.1, .5) * s; P(cyl(.1, .1, .03, 10), 0xf2c14e, x + cos(a) * r, y + .26 * s * (1.1 - r / s), z + sin(a) * r, { t: .008, e: 0x3a2600 }, F(-.6, .6), 0, F(-.6, .6)); } out.glints.push([x, y + .35 * s, z]); };
  const banner = (x, c, c2, h = 1.9, y = 2.2) => { P(box(.72, .06, .06), 0xc9a227, x, y + h / 2, -HZ - .08, { t: .01 }); P(box(.62, h, .03), c, x, y, -HZ - .1, { t: .014 }); P(box(.62, .12, .04), c2, x, y - h / 2 + .2, -HZ - .1, { t: 0 }); P(starGeo(.17, .03), c2, x, y + .15, -HZ - .06, { t: .008 }); };
  const text = (lines, x, y, z, w, h, bg, fg, rz = 0, rx = 0) => { const tx = sign(lines, bg, fg, 256, Math.round(256 * h / w)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, color: 0xcfc6d8 })); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); G.add(m); P(box(w + .08, h + .08, .05), 0x3a2618, x, y, z - .035, { t: .012 }, rx, 0, rz); out.own.push(tx, m.geometry, m.material); };
  const shelf = (x, w, y0, fill) => { for (const s of [-1, 1]) P(box(.1, 2.5, .4), t.trim, x + s * w / 2, 1.35 + y0, -HZ - .02); for (let i = 0; i < 4; i++) { P(box(w, .08, .42), t.trim, x, .2 + i * .78 + y0, -HZ - .02, { t: .014 }); if (i < 3) fill(x, .24 + i * .78 + y0, w, i); } };
  const mush = (x, y, z, s, c = 0x5fe3c0) => { P(cyl(.05 * s, .07 * s, .26 * s, 7), 0xe8e0d0, x, y + .13 * s, z, { t: .01 }); P(new THREE.SphereGeometry(.17 * s, 10, 5, 0, TAU, 0, PI / 2), 0, x, y + .22 * s, z, { t: .012, mat: hot(...(new THREE.Color(c).multiplyScalar(1.1).toArray())) }); out.glints.push([x, y + .3 * s, z, c]); };
  const flat = (g, c, x, y, z, r = 0) => { const m = put(S, new THREE.Mesh(g, toon(c)), x, y, z, 0, r); return m; };
  const L = (s, z) => [s * F(6.45, 6.75), .6, z], sides = f => { for (const s of [-1, 1]) for (const z of [-8.6, -6.6, -4.6, -.8, 1.2, 3.2, 7.2, 9]) f(s, z + F(-.4, .4)); };
  // ---- the nine floors and the Endless ones ----
  if (t.n === 'foyer') { text(['Please wipe', 'your feet'], -3.6, 1.9, -HZ - .1, 1.6, .8, '#6b4226', '#ffe9c4', -.05); P(box(.08, 1.7, .08), 0x6b4226, 4, .95, -HZ + .1); P(cyl(.3, .36, .08), 0x6b4226, 4, .06, -HZ + .12); for (const [a, c] of [[-.5, 0x9a3a44], [.5, 0x3d6f8f]]) { P(box(.4, .05, .05), 0x6b4226, 4 + a * .35, 1.72, -HZ + .1, { t: .01 }, 0, 0, a); P(new THREE.ConeGeometry(.24, .85, 8), c, 4 + a * .7, 1.35, -HZ + .12); }
    sides((s, z) => { const [x, y] = L(s, z), k = R(); k < .35 ? P(cyl(.16, .22, .34, 10), 0x5a7a9a, x, y + .17, z) && P(new THREE.ConeGeometry(.2, .4, 7), 0x4f8a4a, x, y + .5, z) : k < .7 ? crate(x, y, z, .46, F(0, 1)) : barrel(x, y, z, .75); }); for (let i = 0; i < 5; i++) out.drips = [...out.drips || [], [F(-5, 5), F(-8, 9)]]; }
  if (t.n === 'pantry') { const jar = (x, y, w) => { for (let u = -w / 2 + .22; u < w / 2 - .1; u += .34) { const k = R(); k < .4 ? skull(x + u, y + .02, -HZ + .04, .8, F(-.4, .4)) : k < .8 ? (P(cyl(.12, .12, .3, 9), [0x9ad0b0, 0xd8a0b8, 0xe8c878][R() * 3 | 0], x + u, y + .17, -HZ + .04, { t: .01 }), P(cyl(.1, .1, .06, 9), 0x8a5f38, x + u, y + .35, -HZ + .04, { t: .008 })) : P(cyl(.04, .04, .4, 6), 0xece6d4, x + u, y + .22, -HZ + .04, { t: .01 }, 0, 0, F(-.4, .4)); } }; shelf(-3.95, 2.6, .1, jar); shelf(3.95, 2.6, .1, jar);
    sides((s, z) => { const [x, y] = L(s, z), k = R(); k < .5 ? (skull(x, y, z, 1.25, -s * 1.4), R() < .5 && skull(x + .1, y + .28, z + .06, 1, -s * 1.2)) : k < .75 ? barrel(x, y, z, .8, 0x8a7a60) : P(cyl(.06, .06, .8, 7), 0xece6d4, x, y + .1, z, {}, PI / 2, 0, F(0, 2)); }); text(['BONES', '(assorted)'], 0, 3.05 + .85, -HZ + .1, 1.5, .6, '#e9e2cc', '#5a4238'); }
  if (t.n === 'books') { const bk = (x, y, w) => { for (let u = -w / 2 + .12; u < w / 2 - .1; u += F(.1, .16)) P(box(.09, F(.36, .56), .28), [0x9a3a44, 0x3d6f8f, 0x4f8a4a, 0xc9a227, 0x6a4a8a, 0xd8c8a8][R() * 6 | 0], x + u, y + .26, -HZ, { t: .008 }, 0, 0, R() < .15 ? .2 : 0); }; shelf(-3.95, 3, .1, bk); shelf(3.95, 3, .1, bk); text(["Tonight: 'Fifty", "Shades of Slime'"], 0, 3.95, -HZ + .1, 2.1, .72, '#2f4a34', '#f4ead2');
    sides((s, z) => { const [x, y] = L(s, z); if (R() < .6) { let h = y; for (let i = 0; i < 3 + R() * 3; i++) { P(box(.44, .1, .34), [0x9a3a44, 0x3d6f8f, 0x4f8a4a, 0xc9a227, 0x6a4a8a][R() * 5 | 0], x, h + .05, z, { t: .01 }, 0, F(0, 1.6)); h += .11; } if (R() < .6) candle(x, h, z, .22); } else { P(cyl(.22, .22, .1, 12), 0x6b4226, x, y + .35, z); P(cyl(.05, .05, .35, 6), 0x6b4226, x, y + .16, z); P(cyl(.08, .06, .12, 9), 0xf4ead2, x, y + .46, z, { t: .01 }); } }); }
  if (t.n === 'peril') { banner(-3.3, 0x8a2a44, 0xf2c14e); banner(3.3, 0x8a2a44, 0xf2c14e); banner(-4.7, 0x3a2a6a, 0xd8c8ff, 1.6, 2.3); banner(4.7, 0x3a2a6a, 0xd8c8ff, 1.6, 2.3); text(['Caution:', 'mild peril'], 0, 3.95, -HZ + .1, 1.8, .74, '#f2c14e', '#2a1a1e');
    sides((s, z) => { const [x, y] = L(s, z), k = R(); if (k < .4) { P(cyl(.2, .24, .16, 9), t.cap, x, y + .08, z); P(cyl(.16, .1, .5, 9), 0x9aa6b8, x, y + .42, z); P(Sph(.15, 10, 8), 0x9aa6b8, x, y + .8, z); P(new THREE.ConeGeometry(.04, .24, 6), 0xd43d62, x, y + 1.02, z, { t: .01 }); } else if (k < .7) for (let i = 0; i < 4; i++) P(new THREE.ConeGeometry(.07, .5, 6), 0xb8c0cc, x + F(-.2, .2), y + .24, z - .3 + i * .2, { t: .012 }, F(-.2, .2)); else skull(x, y, z, 1.2, -s * 1.4); }); }
  if (t.n === 'lair') { for (const [x, s] of [[-4.6, 1.5], [-3.3, 1.05], [4.7, 1.5], [3.5, 1.1]]) pile(x, .05, -HZ + .1, s, 13); sides((s, z) => { const [x, y] = L(s, z); R() < .7 ? pile(x, y, z, F(.7, 1.05)) : (crate(x, y, z, .5, F(0, 1)), pile(x, y + .5, z, .5, 5)); }); text(["GARY'S. DO NOT TOUCH."], 0, 3.95, -HZ + .1, 2.6, .55, '#6b4226', '#ffd27a');
    for (let i = 0; i < 26; i++) flat(cyl(.1, .1, .025, 10), 0xf2c14e, (R() < .5 ? -1 : 1) * F(4.6, 5.8), .02, F(-10, 10.4), 0); }
  if (t.n === 'cellar') { for (const x of [-5, -3.9, -2.95, 2.95, 3.9, 5]) barrel(x, .02, -HZ + .1, F(.95, 1.25)); for (const x of [-4.4, 4.4]) barrel(x, .72, -HZ + .02, .95); sides((s, z) => { const [x, y] = L(s, z); if (R() < .55) for (let i = 0; i < 3; i++) mush(x + F(-.2, .2), y, z + F(-.3, .3), F(.8, 1.7)); else barrel(x, y, z, .8, 0x5a4a3a); }); text(['Mind the puddles.', '(They mind you.)'], 0, 3.95, -HZ + .1, 2.2, .72, '#1c3038', '#9fe6e6'); out.pools = []; for (let i = 0; i < 8; i++) out.pools.push([F(-5, 5), F(-9, 9), F(.7, 1.5), F(0, 3)]); }
  if (t.n === 'run') { for (const s of [-1, 1]) { banner(s * 3.4, 0x2f6fa8, 0xf4ead2, 1.5); for (let i = 0; i < 4; i++) P(new THREE.TorusGeometry(.28, .11, 6, 14), i % 2 ? 0xf4ead2 : 0x3a3444, s * 5, .14 + i * .2, -HZ + .15, {}, PI / 2); }
    sides((s, z) => { const [x, y] = L(s, z), k = R(); if (k < .5) { for (const o of [-.22, .22]) { P(Sph(.14, 10, 7), [0x2f6fa8, 0xb04a30, 0x4f8a4a][R() * 3 | 0], x, y + .14, z + o * 1.6, { t: .012 }).scale.set(1, .85, 1.1); P(new THREE.ConeGeometry(.03, .16, 6), 0xe8e2c8, x - s * .14, y + .24, z + o * 1.6, { t: .008 }, 0, 0, s * .8); } } else if (k < .8) for (let i = 0; i < 3; i++) P(new THREE.TorusGeometry(.22, .09, 6, 12), 0x3a3444, x, y + .1 + i * .16, z, {}, PI / 2); else crate(x, y, z, .5, F(0, 1)); }); text(['BEETLE DERBY', 'no refunds'], 0, 3.95, -HZ + .1, 2.2, .74, '#2f6fa8', '#ffffff'); }
  if (t.n === 'chapel') { for (const s of [-1, 1]) { const gl = [[0xff6b8a, 0], [0xffc850, 1], [0x6bb8ff, 2], [0x9bdc5a, 3], [0xc08aff, 4]]; P(box(1.7, 2.5, .1), 0x2c1c2c, s * 3.6, 1.95, -HZ - .12); for (const [c, i] of gl) for (let j = 0; j < 3; j++) put(S, new THREE.Mesh(box(.46, .7, .06), hot(...new THREE.Color(gl[(i + j * 2) % 5][0]).multiplyScalar(1).toArray())), s * 3.6 + (i % 3 - 1) * .52, 1.15 + j * .78, -HZ - .05); out.shafts.push([s * 3.6, 2, -HZ + .2, s]); for (let i = 0; i < 5; i++) candle(s * (1.7 + i * .17), .02, -HZ + .35 + (i % 2) * .12, .2 + (i % 3) * .16); }
    sides((s, z) => { const [x, y] = L(s, z); for (let i = 0; i < 4; i++) candle(x + F(-.22, .22), y, z - .36 + i * .24, F(.16, .5)); }); text(['Quiet please.', 'Prayers in progress.'], 0, 3.95, -HZ + .1, 2.2, .72, '#5e2430', '#ffe9c4'); }
  if (t.n === 'counting') { const pig = (x, y, w, i) => { for (let u = -w / 2 + .2; u < w / 2 - .1; u += .3) R() < .55 ? P(box(.2, .44, .3), [0x6b4a2b, 0x4a2f3a, 0x2f4a44][R() * 3 | 0], x + u, y + .24, -HZ, { t: .008 }) : [0, 1, 2, 3].slice(0, 1 + R() * 4).forEach(k => P(cyl(.1, .1, .06, 10), 0xf2c14e, x + u, y + .06 + k * .07, -HZ + .04, { t: .006, e: 0x3a2600 })); }; shelf(-3.95, 2.8, .1, pig); shelf(3.95, 2.8, .1, pig); text(['RENT IS DUE', 'it is always due'], 0, 3.95, -HZ + .1, 2.2, .76, '#8b2f3a', '#ffe9c4');
    sides((s, z) => { const [x, y] = L(s, z), k = R(); k < .5 ? pile(x, y, z, F(.6, .85), 7) : k < .8 ? (P(box(.56, .5, .56), 0x4a4654, x, y + .25, z), P(cyl(.12, .12, .06, 14), 0xc9a227, x - s * .3, y + .26, z, { t: .01 }, 0, 0, PI / 2)) : [0, 1, 2, 3, 4].forEach(i => P(box(.4, .05, .3), i % 2 ? 0xf4ecd8 : 0xe0d4b8, x, y + .03 + i * .055, z, { t: .006 }, 0, F(-.3, .3))); }); }
  if (t.n === 'deep') { for (const x of [-4.9, -3.4, 3.4, 4.9]) for (let i = 0; i < 3; i++) P(new THREE.OctahedronGeometry(F(.2, .42)), 0, x + F(-.35, .35), F(.3, 1.2), -HZ + .05, { mat: hot(.3, 1.2, 1) }, F(-.4, .4), F(0, 2), F(-.4, .4)).scale.y = 2; sides((s, z) => { const [x, y] = L(s, z), k = R(); if (k < .5) for (let i = 0; i < 3; i++) P(new THREE.OctahedronGeometry(F(.12, .26)), 0, x + F(-.2, .2), y + .2, z + F(-.3, .3), { mat: hot(.3, 1.1, .95), t: .014 }, F(-.4, .4), 0, F(-.4, .4)).scale.y = 2.1; else if (k < .8) skull(x, y, z, 1.3, -s * 1.4); else P(cyl(.24, .3, F(.6, 1.6), 8), t.cap, x, y + .4, z); }); text(['No wifi', 'past this point'], 0, 3.95, -HZ + .1, 1.8, .74, '#140c28', '#5fe3c0'); }
  const art = out.art = floorArt(t.n, seed); out.own.push(art.geometry, art.material, art.material.map); out.wet = !fontsReady();
  // floor dressing everywhere: cracks and moss clumps, kept clear of the lettering
  for (let i = 0; i < 16; i++) { const x = F(-5.8, 5.8), z = F(-10.3, 10.3), n = 2 + R() * 3 | 0; if (abs(x) < 4.9 && abs(z) < 6.4) continue; for (let j = 0; j < n; j++) flat(new THREE.CylinderGeometry(F(.05, .13), F(.09, .17), .04, 7), i % 3 ? 0x5c7050 : new THREE.Color(t.tile[1]).multiplyScalar(1.2).getHex(), x + F(-.28, .28), .008, z + F(-.2, .2)); }
  const st = staticMesh(S, true); G.add(st); out.own.push(st.userData.geo); return out;
}
// ---------- the floor, lit once ----------
// The floor fills the screen, so it is the costliest thing to draw: three layers (grout, tiles, painted art), each lit by
// every lamp in the room for every pixel. None of that changes from frame to frame, so it is drawn once from above into two
// pictures, with and without the art, and the game shows one flat plane that only adds the moving shadows and the wearer's glow.
const BX = 7.5, BZ = HZ + HZ * 2 / 14, TX = 896, TY = 1464;
const FLOOR_V = `#include <common>
#include <shadowmap_pars_vertex>
varying vec2 vUv;varying vec3 vW;
void main(){vUv=uv;
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vW=(modelMatrix*vec4(transformed,1.)).xyz;}`;
const FLOOR_F = `uniform sampler2D uBare,uArt;uniform float uMix;uniform vec3 uShade,uLamp,uLampC;varying vec2 vUv;varying vec3 vW;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main(){vec3 c=mix(texture2D(uBare,vUv).rgb,texture2D(uArt,vUv).rgb,uMix);vec3 d=uLamp-vW;float l=length(d),f=pow(max(l,.01),-1.6)*pow(clamp(1.-pow(l/7.,4.),0.,1.),2.)*d.y/l;
c*=mix(uShade,vec3(1.),getShadowMask())+uLampC*f*.2;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function bakeFloor(R, r, lights) {
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-BX, BX, BZ, -BZ, 1, 30); cam.up.set(0, 0, -1); cam.position.set(0, 12, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); s.background = new THREE.Color(r.theme.grout).multiplyScalar(1.2); s.add(r.floor, r.art);
  for (const l of lights) { const c = l.clone(); c.castShadow = false; if (l.isPointLight) c.intensity = 13; s.add(c); if (c.target) s.add(c.target); }
  const old = R.getRenderTarget(), au = R.shadowMap.autoUpdate, op = r.art.material.opacity; R.shadowMap.autoUpdate = false;
  if (!r.lit) { r.lit = [0, 1].map(() => new THREE.WebGLRenderTarget(TX, TY, { type: THREE.HalfFloatType, depthBuffer: true, samples: 4 })); const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { uBare: { value: null }, uArt: { value: null }, uMix: { value: 1 }, uShade: { value: new THREE.Color() }, uLamp: { value: new THREE.Vector3() }, uLampC: { value: new THREE.Color(0, 0, 0) } }]); u.uBare.value = r.lit[0].texture; u.uArt.value = r.lit[1].texture; r.litU = u;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BX * 2, BZ * 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: FLOOR_V, fragmentShader: FLOOR_F, lights: true })); m.position.y = -.012; m.receiveShadow = true; m.renderOrder = 5; r.group.add(m); r.own.push(...r.lit, m.geometry, m.material); }
  const [h, sun] = lights, a = h.color.clone().multiplyScalar(h.intensity), b = sun.color.clone().multiplyScalar(sun.intensity * .796); r.litU.uShade.value.setRGB(a.r / (a.r + b.r), a.g / (a.g + b.g), a.b / (a.b + b.b)); r.art.material.opacity = 1;
  r.lit.forEach((t, i) => { r.art.visible = !!i; R.setRenderTarget(t); R.render(s, cam); }); r.art.material.opacity = op; R.setRenderTarget(old); R.shadowMap.autoUpdate = au;
}
export function dropRoom(r) { r.group.removeFromParent(); r.own.forEach(o => o.dispose()); }
