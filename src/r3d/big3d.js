// 3D pictures for the bigger floors (src/big.js): tiles only where you can walk, tall walls behind a room and low ones in front
// so nothing hides the fight, the gate and the stairs, and the chest, well, idol and cell. Drawing only; nothing changes the game.
import { COLS, ROWS, T as TILE } from '../big.js';
import { g } from '../game.js';
import { store } from '../state.js';
import { THREE, Sph, TAU, basic, canvasTex, hot, mulberry, part, put } from './models.js';
import { staticMesh } from './bake.js';
import { BEAM, DOT, FLAME, GLOW, PUFF, RING, SHADE, STAR } from './fx.js';
import { wx, wz } from './room.js';

const { sin, cos, PI, abs, min, max, hypot } = Math, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), hsh = n => { const s = sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const TALL = 2.3, LOW = .5;
const SIGN = (lines, bg, fg) => canvasTex(384, 120, x => { x.fillStyle = bg; x.fillRect(0, 0, 384, 120); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 8; x.strokeRect(4, 4, 376, 112); x.fillStyle = fg; x.textAlign = 'center'; let z = 62; do { x.font = `700 ${z}px Nunito, sans-serif`; z -= 2; } while (x.measureText(lines).width > 350); x.fillText(lines, 192, 60 + z * .38); });

export function buildBig(t, B) {
  const R = mulberry(B.id * 131 + 77), F = (a, b) => a + R() * (b - a), G = new THREE.Group(), out = { group: G, theme: t, flames: [], lights: [], glints: [], shafts: [], leaves: [], own: [], big: 1, id: B.id }, m = B.map, at = (i, j) => i >= 0 && j >= 0 && i < COLS && j < ROWS && !!m[j * COLS + i], X = i => wx(i * TILE), Z = j => wz(j * TILE);
  // the static parts are cut into nine pieces, so that only what is near the screen gets drawn
  const cells = {}, cell = (x, z) => cells[(Math.floor((x - X(0)) / 15) + ',' + Math.floor((z - Z(0)) / 14))] ||= new THREE.Group();
  const P = (geo, c, x, y, z, o = {}, a = 0, b = 0, d = 0) => put(cell(x, z), part(geo, c, { t: .02, ...o }), x, y, z, a, b, d);
  const flame = (x, y, z, s) => out.flames.push({ x, y, z, s, o: R() * 9 });
  const ex = B.exit.x / TILE, ey = Math.floor(B.exit.y / TILE) - 1, gate = (i, j) => j === ey && abs(i + .5 - ex) < 1.6;
  // ---- walls: which ones stand tall, and where the torches hang ----
  const lamps = [], tall = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    if (at(i, j)) continue; let near = false; for (let v = -1; v < 2 && !near; v++) for (let u = -1; u < 2; u++) if (at(i + u, j + v)) { near = true; break; } if (!near) continue;
    const x = X(i) + .5, z = Z(j) + .5, face = at(i, j + 1), high = face && !at(i, j - 1) && !at(i, j - 2), c = () => new THREE.Color(t.wall).multiplyScalar(F(.86, 1.14)).getHex();
    if (high) {
      tall.push([i, j]); if (gate(i, j)) { P(box(1, .5, .6), t.cap, x, TALL + .55, z + .1); continue; }
      for (let r = 0; r < 4; r++) { const y = .29 + r * .56; if (r % 2) P(box(.97, .53, .8), c(), x, y, z + F(-.03, .03), { t: .012 }); else for (const s of [-1, 1]) P(box(.47, .53, .8), c(), x + s * .25, y, z + F(-.03, .03), { t: .012 }); }
      P(box(1.02, .2, 1.04), t.cap, x, TALL + .05, z); P(box(1, .14, .2), t.cap, x, .06, z + .5, { t: .01 });
    } else { P(box(.97, LOW, .97), c(), x, LOW / 2 - .02, z, { t: .012 }); P(box(1.02, .13, 1.02), t.cap, x, LOW + .02, z, { t: .014 }); }
  }
  // corner posts where a tall wall ends
  for (const [i, j] of tall) for (const s of [-1, 1]) if (!tall.some(q => q[0] === i + s && q[1] === j)) { const x = X(i) + .5 + s * .5, z = Z(j) + .52; P(box(.5, TALL + .35, .66), t.cap, x, (TALL + .35) / 2, z); P(box(.62, .2, .78), t.trim, x, TALL + .4, z); P(box(.62, .2, .78), t.trim, x, .1, z); }
  // torches along the tall walls, five steps apart
  { let run = 0, last = null; for (const [i, j] of tall.sort((a, b) => a[1] - b[1] || a[0] - b[0])) { run = last && last[0] === i - 1 && last[1] === j ? run + 1 : 0; last = [i, j]; if (run % 5 !== 1 || abs(i + .5 - ex) < 2.4 && j === ey) continue; const x = X(i) + .5, z = Z(j) + 1; P(cyl(.05, .07, .5), 0x6b5040, x, 1.35, z, { t: .012 }, .35); P(cyl(.13, .08, .16), 0x3a3444, x, 1.62, z + .1, { t: .012 }, .2); flame(x, 1.68, z + .12, 1.1); lamps.push([x, 1.9, z + .5]); } }
  // lanterns by the gate
  for (const s of [-1, 1]) { const x = X(0) + ex + s * 2.05, z = Z(ey) + 1.35; P(cyl(.26, .32, .5, 10), t.cap, x, .25, z); P(cyl(.28, .18, .2, 10), 0x3a3444, x, .58, z); flame(x, .66, z, 1.25); lamps.push([x, 1.4, z + .2]); }
  out.lights = lamps.length ? lamps : [[0, 2, 0]];
  // ---- the floor: one bevelled tile per step, with the light of the lamps and the shade of the walls painted in ----
  { const pos = [], col = [], idx = [], c = new THREE.Color(), lc = new THREE.Color(t.fl).lerp(new THREE.Color(1, 1, 1), .45), room = (i, j) => B.rooms.find(q => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h), acc = new THREE.Color(t.trim), way = new THREE.Color(t.grout).lerp(new THREE.Color(t.tile[0]), .72);
    const lit = (x, z, k) => { let l = 0; for (const [a, , b] of lamps) { const d2 = (a - x) ** 2 + (b - z) ** 2; if (d2 < 60) l += .95 / (1 + d2 * .3) * (1 - d2 / 60); } let s = 1; const i = Math.floor(x - X(0)), j = Math.floor(z - Z(0)), u = x - X(0) - i, v = z - Z(0) - j; if (!at(i, j - 1)) s *= .6 + .4 * min(1, v * 1.1); if (!at(i - 1, j)) s *= .74 + .26 * min(1, u * 1.4); if (!at(i + 1, j)) s *= .74 + .26 * min(1, (1 - u) * 1.4); return [c.r * k * s * (.78 + l * lc.r * 1.1), c.g * k * s * (.78 + l * lc.g * 1.1), c.b * k * s * (.78 + l * lc.b * 1.1)]; };
    const quad = (vs, k) => { const n = pos.length / 3; for (const v of vs) { pos.push(...v); col.push(...lit(v[0], v[2], k)); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      if (!at(i, j)) continue; const q = room(i, j), rim = q && (i === q.x + 1 || i === q.x + q.w - 2 || j === q.y + 1 || j === q.y + q.h - 2) && i > q.x && j > q.y && i < q.x + q.w - 1 && j < q.y + q.h - 1;
      c.setHex(t.tile[(i + j) % 2]).lerp(new THREE.Color(t.tile[2]), R() * .7); if (!q) c.lerp(way, .55); else if (rim) c.lerp(acc, q.k === 'hall' ? .28 : .5); c.multiplyScalar(F(.92, 1.08));
      const e = .018, b = .06, x0 = X(i) + e, x1 = X(i) + 1 - e, z0 = Z(j) + e, z1 = Z(j) + 1 - e, y = F(-.03, 0) - (R() < .05 ? .04 : 0), w = () => y + F(-.01, .01), T0 = [[x0 + b, w(), z0 + b], [x0 + b, w(), z1 - b], [x1 - b, w(), z1 - b], [x1 - b, w(), z0 + b]], O = [[x0, y - .1, z0], [x0, y - .1, z1], [x1, y - .1, z1], [x1, y - .1, z0]];
      quad(T0, 1); quad([O[0], O[1], T0[1], T0[0]], 1.2); quad([O[1], O[2], T0[2], T0[1]], .7); quad([O[2], O[3], T0[3], T0[2]], .7); quad([O[3], O[0], T0[0], T0[3]], 1.2);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const f = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); f.receiveShadow = true; f.renderOrder = 5; G.add(f);
    // grout under the tiles, and nothing at all beyond the walls
    const gp = [], gi = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (at(i, j)) { const n = gp.length / 3; gp.push(X(i), -.09, Z(j), X(i), -.09, Z(j) + 1, X(i) + 1, -.09, Z(j) + 1, X(i) + 1, -.09, Z(j)); gi.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    // solid rock everywhere else, so the rooms look dug out of something
    { const rp = [], rc = [], ri = [], k = new THREE.Color(t.wall), M = 16; for (let j = -M; j < ROWS + M; j++) for (let i = -M; i < COLS + M; i++) { let near = false; for (let v = -1; v < 2 && !near; v++) for (let u = -1; u < 2; u++) if (at(i + u, j + v)) { near = true; break; } if (near) continue; const n = rp.length / 3, h = (a, b) => LOW + .02 + (hsh(a * 7.3 + b * 3.1) - .5) * .34; for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { rp.push(X(a), h(a, b), Z(b)); const q = .3 + hsh(i * 3.7 + j * 9.1) * .07; rc.push(k.r * q, k.g * q, k.b * q); } ri.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.setIndex(ri); const rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true })); G.add(rm); out.own.push(rg, rm.material); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); const gm = new THREE.Mesh(gg, basic(new THREE.Color(t.grout).multiplyScalar(.7).getHex())); gm.renderOrder = 6; G.add(gm); out.own.push(geo, f.material, gg); }
  // ---- what the diggers left in the rock ----
  for (let j = -3; j < ROWS + 4; j++) for (let i = -3; i < COLS + 4; i++) { if (R() > .055) continue; let d = 9; for (let v = -4; v < 5; v++) for (let u = -4; u < 5; u++) if (at(i + u, j + v)) d = min(d, max(abs(u), abs(v))); if (d < 2 || d > 4) continue; const x = X(i) + F(.2, .8), z = Z(j) + F(.2, .8), k = R(), y = LOW, c = q => new THREE.Color(t.wall).multiplyScalar(q).getHex();
    if (k < .55) { P(new THREE.DodecahedronGeometry(F(.3, .6)), c(F(.42, .55)), x, y + .1, z, { t: .014 }, F(0, 3), F(0, 3)); if (R() < .5) P(new THREE.DodecahedronGeometry(F(.16, .3)), c(.5), x + .5, y + .06, z + .2, { t: .012 }, F(0, 3)); }
    else if (k < .75) for (let n = 0; n < 3; n++) P(new THREE.OctahedronGeometry(F(.14, .3)), 0, x + F(-.3, .3), y + .2, z + F(-.25, .25), { mat: hot(...new THREE.Color(t.acc).multiplyScalar(.8).toArray()) }, F(-.4, .4), F(0, 2), F(-.4, .4)).scale.y = 2;
    else { P(Sph(.2, 10, 8), 0x8f8a80, x, y + .14, z, { t: .012 }); for (const e of [-1, 1]) put(cell(x, z), new THREE.Mesh(Sph(.055, 6, 5), basic(0x120c18)), x + e * .08, y + .14, z + .17); P(cyl(.045, .045, .7, 6), 0x8f8a80, x + .5, y + .05, z + .1, { t: .01 }, PI / 2, 0, F(0, 3)); } }
  // ---- things on the low walls ----
  const DECO = { foyer: 'cpb', pantry: 'sbs', books: 'kkl', peril: 'lpc', lair: 'gcg', cellar: 'mbm', run: 'cbp', chapel: 'lls', counting: 'gkc', deep: 'mml' }[t.n] || 'cbl';
  for (let j = 1; j < ROWS - 1; j++) for (let i = 1; i < COLS - 1; i++) { if (at(i, j) || at(i, j + 1) || !(at(i - 1, j) || at(i + 1, j) || at(i, j - 1)) || R() > .3) continue; const x = X(i) + .5, z = Z(j) + .5, y = LOW + .08, k = DECO[R() * 3 | 0];
    if (k === 'c') { const s = F(.4, .56); P(box(s, s, s), 0x8a5f38, x, y + s / 2, z, {}, 0, F(0, 1)); P(box(s * 1.04, s * .14, s * 1.04), 0x6b4226, x, y + s / 2, z, { t: .008 }); }
    else if (k === 'b') { P(cyl(.24, .24, .54), 0x7a4c2c, x, y + .27, z); P(cyl(.28, .28, .24), 0x7a4c2c, x, y + .27, z); P(cyl(.285, .285, .05), 0x4a4654, x, y + .4, z, { t: .006 }); }
    else if (k === 'p') { P(cyl(.16, .22, .34, 10), 0x5a7a9a, x, y + .17, z); P(cone(.22, .46, 7), 0x4f8a4a, x, y + .54, z); }
    else if (k === 's') { P(Sph(.2, 12, 9), 0xece6d4, x, y + .18, z, { t: .012 }); for (const e of [-1, 1]) put(cell(x, z), new THREE.Mesh(Sph(.055, 6, 5), basic(0x120c18)), x + e * .08, y + .18, z + .17); }
    else if (k === 'k') { let h = y; for (let n = 0; n < 3 + R() * 3; n++) { P(box(.46, .1, .34), [0x9a3a44, 0x3d6f8f, 0x4f8a4a, 0xc9a227, 0x6a4a8a][R() * 5 | 0], x, h + .05, z, { t: .01 }, 0, F(0, 1.6)); h += .11; } }
    else if (k === 'l') { for (let n = 0; n < 3; n++) { const h = F(.18, .44), u = x + F(-.26, .26), v = z + F(-.2, .2); P(cyl(.055, .065, h, 8), 0xf4ead2, u, y + h / 2, v, { t: .01 }); if (!n) flame(u, y + h - .02, v, .45); } }
    else if (k === 'g') { P(Sph(.36, 12, 7), 0xe0a838, x, y - .04, z, { t: .02, e: 0x3a2600 }); for (let n = 0; n < 6; n++) { const a = F(0, TAU), r = F(.1, .4); P(cyl(.1, .1, .03, 10), 0xf2c14e, x + cos(a) * r, y + .24 * (1.2 - r), z + sin(a) * r, { t: .008, e: 0x3a2600 }, F(-.6, .6), 0, F(-.6, .6)); } out.glints.push([x, y + .3, z]); }
    else { for (let n = 0; n < 3; n++) { const s = F(.8, 1.6), u = x + F(-.24, .24), v = z + F(-.24, .24); P(cyl(.05 * s, .07 * s, .26 * s, 7), 0xe8e0d0, u, y + .13 * s, v, { t: .01 }); P(new THREE.SphereGeometry(.17 * s, 10, 5, 0, TAU, 0, PI / 2), 0, u, y + .22 * s, v, { t: .012, mat: hot(...new THREE.Color(0x5fe3c0).multiplyScalar(1.1).toArray()) }); } out.glints.push([x, y + .5, z, 0x5fe3c0]); } }
  // ---- signs on the back walls, banners beside them ----
  B.rooms.forEach((q, n) => { const J = q.y - 1; let best = null; for (let i = q.x + 1; i < q.x + q.w - 2; i++) { const ok = [-1, 0, 1].every(u => tall.some(w => w[0] === i + u && w[1] === J) && !gate(i + u, J)), d = abs(i + .5 - q.x - q.w / 2); if (ok && (!best || d < best[1])) best = [i, d]; } if (!best) return; const x = X(best[0]) + .5, z = Z(J) + 1.02, tx = SIGN(q.joke, ['#6b4226', '#2f4a34', '#5e2430', '#2a3a5a'][n % 4], '#ffe9c4'), me = new THREE.Mesh(new THREE.PlaneGeometry(3, .94), new THREE.MeshBasicMaterial({ map: tx, color: 0xd8d0e4 })); const tilt = F(-.04, .04); me.position.set(x, 1.32, z + .22); me.rotation.set(-.5, 0, tilt); G.add(me); P(box(3.14, 1.08, .06), 0x3a2618, x, 1.3, z + .18, { t: .012 }, -.5, 0, tilt); out.own.push(tx, me.geometry, me.material); });
  // ---- the gate, and the stairs behind it ----
  { const x = X(0) + ex, z = Z(ey) + 1; for (const s of [-1, 1]) { P(box(.42, TALL + .3, 1), t.cap, x + s * 1.55, (TALL + .3) / 2, z - .4); P(box(.56, .2, 1.1), t.trim, x + s * 1.55, TALL + .36, z - .4); } P(box(3.5, .42, .9), t.cap, x, TALL + .3, z - .42); P(box(1.5, .5, .12), t.trim, x, TALL + .32, z + .08, { t: .014 }); for (const s of [-1, 1]) P(cone(.2, .4, 6), 0xc9a227, x + s * 1.55, TALL + .66, z - .4);
    for (let i = 0; i < 4; i++) put(G, new THREE.Mesh(box(2.7, .16, .34), new THREE.MeshLambertMaterial({ color: new THREE.Color(t.cap).multiplyScalar(.95 - i * .22) })), x, -.08 - i * .1, z - .17 - i * .3); const back = put(G, new THREE.Mesh(box(2.8, TALL + .4, .1), basic(0x050309)), x, TALL / 2 - .3, z - 1.35); back.renderOrder = 1;
    const bars = new THREE.Group(); for (let i = 0; i < 7; i++) { put(bars, part(cyl(.065, .065, 2.2, 7), 0x8d93a8, { t: .014 }), (i - 3) * .4, 1.1, 0); put(bars, part(cone(.1, .24, 7), 0x8d93a8, { t: .01 }), (i - 3) * .4, .02, 0, PI); } for (const y of [.5, 1.2, 1.9]) put(bars, part(box(2.7, .11, .1), 0x6d7288, { t: .012 }), 0, y, 0); out.bars = staticMesh(bars); out.own.push(out.bars.userData.geo); out.bars.position.set(x, 0, z - .1); G.add(out.bars); out.gate = [x, z]; }
  // ---- chest, well, idol and cell ----
  out.spots = B.spots.map(o => { const s = new THREE.Group(), q = { o, s, x: wx(o.x), z: wz(o.y) }, D = new THREE.Group(), p2 = (geo, c, x, y, z, e = {}, a = 0, b = 0, d = 0, to = D) => put(to, part(geo, c, { t: .02, ...e }), x, y, z, a, b, d), fin = (d, x = 0, y = 0, z = 0) => { const me = staticMesh(d); out.own.push(me.userData.geo); me.position.set(x, y, z); s.add(me); return me; }; s.position.set(q.x, 0, q.z);
    p2(cyl(1.25, 1.35, .1, 20), t.cap, 0, .02, 0); 
    if (o.k === 'chest') { p2(box(1.5, .62, .95), 0x8a4a2c, 0, .4, 0); for (const u of [-.62, 0, .62]) p2(box(.16, .66, 1), 0xf2c14e, u, .41, 0, { t: .012 }); p2(box(1.3, .1, .75), 0x2a1a10, 0, .68, 0, { t: 0 }); const L = new THREE.Group(); p2(cyl(.5, .5, 1.5, 14).rotateZ(PI / 2).scale(1, .72, 1), 0xa85a34, 0, .02, .48, {}, 0, 0, 0, L); for (const u of [-.62, 0, .62]) p2(cyl(.53, .53, .17, 14).rotateZ(PI / 2).scale(1, .73, 1), 0xf2c14e, u, .02, .48, { t: .012 }, 0, 0, 0, L); p2(box(.3, .34, .12), 0xffe08a, 0, -.02, 1, { t: .014 }, 0, 0, 0, L); q.lid = fin(L, 0, .72, -.48); q.loot = new THREE.Group(); const C = new THREE.Group(); p2(Sph(.6, 12, 7), 0xe0a838, 0, 0, 0, { e: 0x3a2600 }, 0, 0, 0, C).scale.set(1, .4, .6); q.loot = fin(C, 0, .66, 0); }
    else if (o.k === 'well') { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; for (let r = 0; r < 2; r++) p2(box(.48, .28, .3), new THREE.Color(0x9a94ae).multiplyScalar(F(.85, 1.1)).getHex(), sin(a + r * .26) * .85, .2 + r * .29, cos(a + r * .26) * .85, { t: .014 }, 0, a + r * .26); } for (const u of [-1, 1]) p2(box(.16, 2.1, .16), 0x6b4226, u * .98, 1.05, 0); p2(cyl(.07, .07, 2, 8).rotateZ(PI / 2), 0x8a5f38, 0, 1.7, 0); for (const u of [-1, 1]) p2(box(2.5, .1, .85), 0x9a3a44, 0, 2.3, u * .32, {}, u * .62); q.water = new THREE.Mesh(new THREE.CircleGeometry(.74, 20).rotateX(-PI / 2), hot(.45, 1.35, 1.7)); q.water.position.y = .52; s.add(q.water); }
    else if (o.k === 'idol') { p2(box(1.3, .34, 1.1), 0x6a5a68, 0, .2, 0); p2(box(.95, 1.25, .8), 0x7d6a78, 0, 1, 0); p2(box(1.15, .26, .95), 0x6a5a68, 0, 1.72, 0); for (const u of [-1, 1]) { p2(box(.24, .7, .5), 0x7d6a78, u * .62, .9, .12); p2(cone(.18, .5, 6), 0xe8e0d0, u * .46, 2.05, 0, {}, 0, 0, -u * .4); } p2(box(.6, .2, .1), 0x1a0f1c, 0, .78, .42, { t: 0 }); for (let i = 0; i < 4; i++) p2(cone(.07, .16, 4), 0xf4ead2, -.22 + i * .148, .8, .47, { t: .006 }, PI); q.eyes = [-1, 1].map(u => { const e = new THREE.Mesh(box(.24, .16, .08), hot(3, .5, .3)); e.position.set(u * .24, 1.28, .42); e.rotation.z = u * .3; s.add(e); return e; }); }
    else { const C = new THREE.Group(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; p2(cyl(.045, .045, 2, 6), 0x8d93a8, sin(a) * 1.02, 1, cos(a) * 1.02, { t: .012 }, 0, 0, 0, C); } for (const y of [.1, 2]) p2(new THREE.TorusGeometry(1.02, .08, 6, 24).rotateX(PI / 2), 0x6d7288, 0, y, 0, { t: .012 }, 0, 0, 0, C); p2(new THREE.TorusGeometry(.3, .07, 6, 16), 0x6d7288, 0, 2.5, 0, { t: .012 }, 0, 0, 0, C); for (const a of [0, PI / 2]) p2(box(2, .07, .07), 0x6d7288, 0, 2.05, 0, { t: .01 }, 0, a, 0, C); p2(box(.3, .34, .14), 0xf2c14e, 0, .95, 1.06, { t: .014 }, 0, 0, 0, C); q.cage = fin(C); }
    fin(D); G.add(s); return q; });
  for (const k in cells) { const me = staticMesh(cells[k], true); G.add(me); out.own.push(me.userData.geo); }
  return out;
}

// what moves on such a floor; V is the view
export function animBig(V, T, dt) {
  const r = V.room, B = g.big, fx = V.fx, gr = V.ground, rm = store.reduceMotion; if (!B || !r.big) return; const k = 1 - Math.exp(-4 * (dt || .016)), px = V.fol.x, pz = V.fol.z;
  V.gateUp = B.open ? (V.gateUp || 0) + (1 - (V.gateUp || 0)) * k * .7 : 0; r.bars.position.y = V.gateUp * 2.5; r.bars.visible = V.gateUp < .97; const [gx, gz] = r.gate;
  if (B.open) { fx.add(GLOW, gx, 1, gz - .5, 1.7, 1.6, 0xfff0c0, .55 + .1 * sin(T * 3)); gr.add(BEAM, gx, .03, gz + 1.5, 1.5, 1.9, 0xffe8b0, .5, 1, PI); if (!rm) for (let i = 0; i < 3; i++) { const u = (T * .8 + i / 3) % 1; gr.add(RING, gx, .05, gz + .5, .4 + u, .3 + u * .7, 0x7dffa0, 1 - u, 1, 0, .08, 1); } }
  for (const q of r.spots) {
    if (abs(q.x - px) > 11 || abs(q.z - pz) > 17) { q.s.visible = false; continue; } q.s.visible = true; const o = q.o, u = o.used ? min(1, o.t * 2.6) : 0; gr.add(SHADE, q.x, .06, q.z + .2, 1.5, 1.1, 0, .45, 1);
    if (o.k === 'chest') { q.lid.rotation.x = -1.9 * (1 - (1 - u) ** 3); q.loot.visible = !o.used || o.t < .5; if (!o.used) { const j = (T * .5) % 1; if (j < .2 && !rm) q.s.rotation.z = sin(j * 90) * .02; else q.s.rotation.z = 0; } else if (o.t < 1.2) { fx.add(BEAM, q.x, 1.8, q.z, 1, 2, 0xffe08a, 1 - o.t / 1.2); fx.add(GLOW, q.x, 1, q.z, 2.2, 2, 0xffd23d, .8 * (1 - o.t / 1.2)); } }
    else if (o.k === 'well') { q.water.visible = !o.used; if (!o.used && !rm) for (let i = 0; i < 4; i++) { const v = (T * .5 + i / 4) % 1; fx.add(DOT, q.x + sin(i * 2.4) * .5, .6 + v * 1.2, q.z + cos(i * 2.4) * .4, .07, .07, 0x9beeff, 1 - v); } }
    else if (o.k === 'idol') { for (const e of q.eyes) e.visible = !o.used; if (!o.used) for (const s of [-1, 1]) fx.add(FLAME, q.x + s * .24, 1.45 + (rm ? 0 : .03 * sin(T * 9 + s)), q.z + .48, .13, .24, 0xff4a2a, .9, 0, 0, s); }
    else { q.cage.position.y = u * 5; q.cage.visible = u < 1; if (!o.used && o.w) V.captive(q, T); }
    if (!o.used) { gr.add(RING, q.x, .07, q.z, 1.6, 1.45, { chest: 0xf2c14e, well: 0x7fdcff, idol: 0xff5a4a, cage: 0xff9f43 }[o.k], .75, 1, rm ? 0 : T * .4, .07, .86); if (!rm && o.k !== 'idol') { const v = (T * .7) % 1; fx.add(STAR, q.x + sin(Math.floor(T * .7) * 2.3) * .7, 1 + hsh(Math.floor(T * .7)) * .8, q.z + .5, .2 * sin(v * PI), .2 * sin(v * PI), 0xfff3c4, 1); } }
  }
  if (B.rage > 0) { const X = V.hx || 0, z = V.hz || 0; fx.add(GLOW, X, .9, z, 1.5, 1.7, 0xff3a2a, .4); if (!rm) for (let i = 0; i < 4; i++) { const v = (T * 1.4 + hsh(i)) % 1; fx.add(FLAME, X + (hsh(i + 2) - .5), .2 + v * 1.6, z + .1, .13, .26, 0xff5a3a, 1 - v, 0, 0, i); } }
}
// sleepers breathe, and say so
export function snore(V, e, i, T) { if (store.reduceMotion ? i : i % 2) return; const x = wx(e.x), z = wz(e.y), u = store.reduceMotion ? .5 : (T * .5 + hsh(i + e.x)) % 1; V.texts.push([u < .5 ? 'z' : 'Z', e.x + 8 + u * 8, e.y, 1.6 + u * .9, '#cfe0ff', 11 + u * 5]); if (i % 4 === 0) V.fx.add(PUFF, x + .3, 1 + u * .4, z, .12 * u, .12 * u, 0xcfe0ff, .4 * (1 - u)); }
