// 3D pictures for the overnight trials (src/wild.js): furniture that breaks, holes in the floor, the wagon train with the
// country rushing past, and the armour riding a monster. Drawing only; nothing here changes the game.
import { BX, VX, RX } from '../wild.js';
import { g, p } from '../game.js';
import { store } from '../state.js';
import { THREE, Sph, TAU, basic, canvasTex, hot, mulberry, part, put } from './models.js';
import { Things, staticMesh } from './bake.js';
import { BEAM, CRACK, DISC, DOT, FLAME, GLOW, LANE, PUFF, RING, SHADE, STAR } from './fx.js';
import { K, wx, wz } from './room.js';
import { TOYCAP, TOYS, kegLook, kegModel } from './toys3d.js';

const { sin, cos, PI, abs, min, max } = Math, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), hsh = n => { const s = sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const G = f => { const o = new THREE.Group(); f((geo, c, x, y, z, o2 = {}, a = 0, b = 0, d = 0) => put(o, part(geo, c, { t: .02, ...o2 }), x, y, z, a, b, d), o); return o; };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), e3 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3();

// ---------- things that stand in a room ----------
const MODELS = {
  keg: () => G(P => { P(cyl(.36, .36, .86, 14), 0xb23a2e, 0, .43, 0); P(cyl(.42, .42, .42, 14), 0xc94a38, 0, .43, 0); for (const y of [.12, .74]) P(cyl(.4, .4, .07, 14), 0x3a3444, 0, y, 0, { t: .012 }); P(cyl(.33, .33, .04, 14), 0xe0a65a, 0, .87, 0, { t: .012 }); P(cyl(.03, .03, .24, 6), 0xf4ead2, .05, .98, 0, { t: .01 }, 0, 0, -.35); for (const a of [0, PI]) { P(new THREE.OctahedronGeometry(.15), 0xffd23d, sin(a) * .41, .43, cos(a) * .41, { t: .012, e: 0x5a3c00 }).scale.set(1, 1.3, .3); } }),
  box: () => G(P => { P(box(.84, .74, .84), 0xa8743e, 0, .37, 0); for (const y of [.07, .67]) P(box(.92, .13, .92), 0x7a4c2c, 0, y, 0, { t: .014 }); for (const s of [-1, 1]) { P(box(.12, .72, .95), 0x7a4c2c, s * .36, .37, 0, { t: .012 }); P(box(.95, .72, .12), 0x7a4c2c, 0, .37, s * .36, { t: .012 }); } }),
  pillar: () => G(P => { P(box(1.24, .26, 1.24), 0x8b85a0, 0, .13, 0); P(cyl(.52, .56, .2, 14), 0xa9a3bd, 0, .34, 0); for (let i = 0; i < 4; i++) P(cyl(.44, .46, .66, 14), i % 2 ? 0x9a94ae : 0xaaa4be, 0, .77 + i * .66, 0, { t: .016 }); P(cyl(.6, .46, .22, 14), 0xa9a3bd, 0, 3.15, 0); P(box(1.2, .24, 1.2), 0x8b85a0, 0, 3.38, 0); }),
  chunk: () => G(P => { P(cyl(.44, .46, .5, 10), 0x9a94ae, 0, .3, 0, { t: .018 }, PI / 2 - .2); P(new THREE.DodecahedronGeometry(.24), 0xaaa4be, .5, .16, .2, { t: .014 }); P(new THREE.DodecahedronGeometry(.17), 0x8b85a0, -.46, .12, -.22, { t: .014 }); }),
  plate: () => G(P => { P(box(1.9, .05, 1.9), 0x4a4458, 0, .02, 0, { t: .02 }); P(box(1.66, .05, 1.66), 0x322c3e, 0, .035, 0, { t: 0 }); }),
  teeth: () => G(P => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P(cone(.15, .95, 7), 0xd6dfea, (i - 1) * .56, .47, (j - 1) * .56, { t: .016 }); }),
  // boss attacks
  stamp: () => G(P => { P(cyl(1, 1, .34, 26), 0xc4384a, 0, .17, 0); P(cyl(1.06, 1.06, .36, 26), 0x7a4a2c, 0, .52, 0); P(cyl(.24, .34, 1.1, 14), 0x9a6238, 0, 1.2, 0); P(Sph(.42, 16, 12), 0xb0743f, 0, 1.95, 0); }),
  penny: () => G(P => { P(cyl(1, 1, .3, 24), 0xf2c14e, 0, .15, 0); P(cyl(.76, .76, .34, 24), 0xffdf7a, 0, .15, 0, { t: 0 }); P(box(.2, .37, .72), 0xc9912a, 0, .15, 0, { t: 0 }); }),
  tongue: () => G(P => { P(box(.34, .1, 1), 0xe86a8a, 0, 0, .5, { t: .012 }); P(Sph(.24, 12, 9), 0xf08aa4, 0, 0, 1, { t: .012 }).scale.set(1, .4, .5); }),
  // Moving Day
  plank: () => G(P => { P(box(.34, .34, .62), 0xd9a441, 0, 0, 0, { t: .02 }); P(box(.36, .36, .2), 0x2a2030, 0, 0, 0, { t: 0 }); }),
  post: () => G(P => { P(cyl(.17, .2, 5, 9), 0x6b4a34, 0, 0, 0); }),
  wheel: () => G(P => { P(cyl(.78, .78, .2, 18), 0x4a4458, 0, 0, 0, {}, PI / 2); P(cyl(.6, .6, .24, 18), 0x6b5a4a, 0, 0, 0, { t: 0 }, PI / 2); P(cyl(.16, .16, .32, 10), 0xc9a227, 0, 0, 0, { t: .012 }, PI / 2); for (let i = 0; i < 3; i++) P(box(1.2, .13, .27), 0x3a3444, 0, 0, 0, { t: 0 }, 0, 0, i * PI / 3); }),
  sleeper: () => G(P => { P(box(.42, .14, 3.2), 0x5a4334, 0, 0, 0, { t: .016 }); }),
  tree: () => G(P => { P(cyl(.16, .22, 1.2, 7), 0x5a4030, 0, .6, 0); P(Sph(1, 12, 9), 0x3f7a4a, 0, 1.9, 0); P(Sph(.7, 10, 8), 0x4f9058, .5, 2.5, .2); P(Sph(.6, 10, 8), 0x356b42, -.6, 2.2, .1); }),
  pine: () => G(P => { P(cyl(.14, .18, .8, 7), 0x5a4030, 0, .4, 0); for (let i = 0; i < 3; i++) { P(cone(1.05 - i * .27, 1.2, 9), 0x3a6a62, 0, 1.2 + i * .72, 0); P(cone(.7 - i * .2, .5, 9), 0xeaf4ff, 0, 1.64 + i * .72, 0, { t: 0 }); } }),
  bush: () => G(P => { P(Sph(.5, 10, 8), 0x4f9058, 0, .3, 0); P(Sph(.36, 9, 7), 0x3f7a4a, .5, .24, .1); }),
  pumpkin: () => G(P => { for (let i = 0; i < 5; i++) P(Sph(.34, 9, 7), i % 2 ? 0xf08a2c : 0xe0741c, cos(i * 1.257) * .2, .34, sin(i * 1.257) * .2, { t: .014 }).scale.set(.8, 1, .8); P(cyl(.05, .08, .26, 6), 0x5a7a3a, 0, .72, 0, { t: .012 }, .2); }),
  scare: () => G(P => { P(cyl(.07, .07, 2, 6), 0x6b4a34, 0, 1, 0); P(box(1.7, .1, .1), 0x6b4a34, 0, 1.5, 0); P(box(.66, .8, .3), 0x8a4a5a, 0, 1.35, 0); P(Sph(.3, 10, 8), 0xe0b46a, 0, 2.05, 0); P(cyl(.5, .5, .06, 12), 0x5a4030, 0, 2.26, 0, { t: .014 }); P(cone(.28, .5, 10), 0x5a4030, 0, 2.5, 0); }),
  rock: () => G(P => { P(new THREE.DodecahedronGeometry(.8), 0x6a5a68, 0, .5, 0); P(new THREE.DodecahedronGeometry(.45), 0x7a6a78, .8, .3, .3); }),
  spire: () => G(P => { P(cone(.8, 3.6, 6), 0x5a3a44, 0, 1.6, 0); P(cone(.45, 2, 6), 0x6a444e, .8, .9, .3); }),
  house: () => G((P, o) => { P(box(2.2, 2.4, 1.6), 0x6a5478, 0, 1.2, 0); P(box(2.5, .2, 1.9), 0x4a3a58, 0, 2.45, 0); P(cone(1.75, 1.3, 4), 0x8a4458, 0, 3.1, 0, {}, 0, PI / 4); P(box(.34, .9, .34), 0x7a5a5a, .7, 3.4, -.2, { t: .016 }); for (const [x, y] of [[-.6, 1.6], [.1, 1.6], [.7, 1.6], [-.6, .7], [.7, .7]]) put(o, new THREE.Mesh(box(.36, .46, .06), hot(1.7, 1.2, .5)), x, y, .82); }),
  lamp: () => G((P, o) => { P(cyl(.06, .08, 2.6, 7), 0x3a3444, 0, 1.3, 0); P(box(.36, .1, .36), 0x3a3444, 0, 2.62, 0); put(o, new THREE.Mesh(Sph(.18, 10, 8), hot(2.4, 1.7, .7)), 0, 2.4, 0); }),
  fence: () => G(P => { for (const x of [-.8, .8]) P(box(.16, 1, .16), 0x8a6a4a, x, .5, 0, { t: .014 }); for (const y of [.4, .78]) P(box(2.3, .13, .1), 0x9a7a56, 0, y, .06, { t: .014 }); }),
};
Object.assign(MODELS, TOYS);
const CAP = { sleeper: 60, plank: 40, bush: 40, fence: 30, ...TOYCAP };

// a brick shaft seen from above, darker the deeper it goes
let shaftTex = null;
const brickTex = () => shaftTex ||= canvasTex(256, 128, x => { x.fillStyle = '#4a4158'; x.fillRect(0, 0, 256, 128); for (let r = 0; r < 6; r++) for (let i = -1; i < 9; i++) { const c = 70 + (r * 7 + i * 13) % 26; x.fillStyle = `rgb(${c + 14},${c},${c + 30})`; x.fillRect(i * 32 + (r % 2 ? 16 : 0) + 1, r * 21 + 1, 30, 19); } const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(6,3,10,.1)'); gr.addColorStop(.8, 'rgba(6,3,10,1)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128); });
class Pit {
  constructor() {
    const o = this.group = new THREE.Group(), wall = new THREE.Mesh(new THREE.CylinderGeometry(1, .92, 2.6, 26, 1, true), new THREE.MeshBasicMaterial({ map: brickTex(), side: THREE.BackSide })); wall.position.y = -1.3;
    const bot = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-PI / 2), basic(0x06030a)); bot.position.y = -2.6;
    // cuts the hole: writes depth only, after the shaft (order 0) and before the floor (order 5)
    const cut = new THREE.Mesh(new THREE.CircleGeometry(1, 30).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false })); cut.position.y = .004; cut.renderOrder = 4;
    const R = new THREE.Group(); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, s = .9 + hsh(i) * .2; put(R, part(box(.4 * s, .12, .22), i % 3 ? 0x8b85a0 : 0x757089, { t: .016 }), cos(a) * 1.07, .035, sin(a) * 1.07, 0, -a + PI / 2, 0); }
    this.rim = staticMesh(R); o.add(wall, bot, cut, this.rim);
  }
}
export class Wild3D {
  constructor(view) { this.v = view; this.things = {}; this.pits = []; this.signs = null; this.dust = []; }
  thing(k) { let t = this.things[k]; if (!t) { t = this.things[k] = new Things(MODELS[k](), CAP[k] || 24); this.v.scene.add(t.group); t.begin(); } return t; }
  begin() { for (const k in this.things) this.things[k].begin(); this.np = 0; }
  end() { for (const k in this.things) this.things[k].end(); for (let i = this.np; i < this.pits.length; i++) this.pits[i].group.visible = false; if (!g.ride && this.sign) this.sign.visible = false; }
  pit() { const P = this.pits[this.np] ||= (q => { this.v.scene.add(q.group); return q; })(new Pit()); this.np++; P.group.visible = P.rim.visible = true; return P; }
  // falling stamps and coins, a tongue as long as it needs to be
  boss(k, x, y, z, s, ry = 0, rx = 0, len = s) { m4.compose(v1.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, 0, 'YXZ')), v2.set(s, s, len)); this.thing(k).push(m4); }
  put(k, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { m4.compose(v1.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz, 'YXZ')), v2.setScalar(s)); this.thing(k).push(m4); }
  // tip a standing thing over by `lean` radians in the direction `a` (game angle)
  lean(k, x, y, z, a, lean, spin = 0, s = 1) { AX.set(sin(a), 0, -cos(a)); q4.setFromAxisAngle(AX, -lean).multiply(q5.setFromAxisAngle(UPV, spin)); m4.compose(v1.set(x, y, z), q4, v2.setScalar(s)); this.thing(k).push(m4); }
  props(T, dt) {
    const V = this.v, fx = V.fx, gr = V.ground, rm = store.reduceMotion;
    for (const o of g.props) {
      const x = wx(o.x), z = wz(o.y), j = o.jolt > 0 && !rm ? sin(o.jolt * 60) * .05 : 0;
      if (o.k === 'pit') { const op = o.open > 0 ? 1 - o.open / RX.crackT : 1; if (o.open > 0) { gr.add(CRACK, x, .05, z, o.r * K * 1.5, o.r * K * 1.5, 0x0a0510, .5 + .5 * op, 1, 0, .3); gr.add(RING, x, .055, z, o.r * K, o.r * K, 0xff5236, .95, 1, 0, .07, op); gr.add(DISC, x, .04, z, o.r * K, o.r * K, 0xff5236, .5, 1, 0, op); if (!rm) for (let i = 0; i < 4; i++) { const k = (T * 2 + i / 4) % 1, a = i * 1.7 + Math.floor(T * 2 + i / 4); fx.add(PUFF, x + cos(a) * o.r * K * .8, .1 + k * .6, z + sin(a) * o.r * K * .8, .2 * (1 - k), .2 * (1 - k), 0x9b8b78, .8 * (1 - k)); } continue; }
        const P = this.pit(); if (o.open === 0) o.born ??= o.t; const s = o.r * K * (o.born === undefined ? 1 : min(1, .3 + (o.t - o.born) * 5)); P.group.position.set(x, 0, z); P.group.scale.set(s, 1, s); continue; }
      if (o.k === 'keg') { const [kc, kr] = kegLook(o), drop = o.h > 0 ? o.h * o.h * 9 : 0, lit = o.lit !== undefined && !o.h, k = lit ? 1 - max(0, o.lit) / RX.fuse : 0; if (o.roll) { const a = Math.atan2(o.vy, o.vx), d = (o.dd = (o.dd || 0) + Math.hypot(o.vx, o.vy) * K * dt); AX.set(cos(a), 0, sin(a)); m4.compose(v1.set(x, .42, z), q4.setFromAxisAngle(UPV, -a).multiply(q5.setFromEuler(e3.set(PI / 2, 0, 0))).multiply(new THREE.Quaternion().setFromAxisAngle(UPV, d / .42)), v2.setScalar(1.12)); m4.multiply(new THREE.Matrix4().makeTranslation(0, -.43, 0)); this.thing(kegModel(o)).push(m4); } else this.put(kegModel(o), x, drop, z, j, o.s * 6, j, 1.12);
        gr.add(SHADE, x, .02, z, .62, .48, 0, .5, 1); if (drop) { gr.add(RING, x, .05, z, .7, .7, 0xffb347, 1 - o.h, 1, 0, .1, 1); } if (lit) { fx.add(STAR, x + .1, 1.1, z, .3, .3, 0xfff3a0, 1, 0, T * 12); fx.add(GLOW, x, .7, z, 1.1 + k, 1.1 + k, 0xff8a3d, .5 + .3 * sin(T * 40)); gr.add(RING, x, .045, z, kr * K, kr * K, kc, .55 * min(1, k * 5), 1, 0, .03, 1); } else gr.add(RING, x, .03, z, .66, .66, o.in ? kc : 0xffb347, .5 + (rm ? 0 : .25 * sin(T * 4 + o.s * 6)), 1, 0, .08, 1); }
      else if (o.k === 'crate') { this.put('box', x, o.h > 0 ? o.h * o.h * 9 : 0, z, 0, o.s * 1.2 - .6, j, 1.08); gr.add(SHADE, x, .02, z, .74, .56, 0, .5, 1); }
      else if (o.k === 'pillar') { this.lean('pillar', x, 0, z, (o.lastA ||= 0), j + (o.hp < 2 ? .05 : 0), 0, 1); gr.add(SHADE, x + .5, .02, z - .5, 1.3, .9, 0, .5, 1); if (o.hp < RX.pillarHp) for (let i = 0; i < RX.pillarHp - o.hp; i++) fx.add(CRACK, x + (i ? .1 : -.08), 1.1 + i * .9, z + .56, .42, .5, 0x2a2438, .95, 0, i * 2, i * .4 + .2); }
      else if (o.k === 'topple') { const k = 1 - max(0, o.t) / .5, L = RX.pillarL * K; this.lean('pillar', x, .1 * k, z, o.a, PI / 2 * k * k * k, 0, 1); const cx = x + cos(o.a) * L / 2, cz = z + sin(o.a) * L / 2; gr.add(LANE, cx, .045, cz, 17 * K, L / 2, 0xff8a3d, .95, 1, -o.a - PI / 2, k); }
      else if (o.k === 'rubble') { const f = 1; for (let i = 0; i < 4; i++) { const u = (.4 + i * 1.35) * f; this.put('chunk', x + cos(o.a) * u, -.12 - min(.25, o.t * .02), z + sin(o.a) * u, 0, -o.a + i * 1.1, 0, .92 - i * .06); } if (o.t < .5 && !rm) for (let i = 0; i < 8; i++) { const u = i / 7 * RX.pillarL * K, k = o.t / .5; fx.add(PUFF, x + cos(o.a) * u + (hsh(i) - .5), .3 + k * .8, z + sin(o.a) * u + (hsh(i + 4) - .5), .6 * (1 - k * .5), .5 * (1 - k * .5), 0xa59fb5, .9 * (1 - k)); } }
      else if (o.k === 'spikes') { this.put('plate', x, 0, z); const u = (o.t + o.off) % RX.spikeCyc, a = RX.spikeCyc - RX.spikeUp, h = o.up ? min(1, (u - a) * 14) * (1 - max(0, (u - RX.spikeCyc + .16) / .16)) : o.warn ? .16 + (rm ? 0 : .04 * sin(T * 50)) : 0; if (h > .02) this.put('teeth', x, .04 - .95 * (1 - h), z); if (o.warn) gr.add(DISC, x, .075, z, 1.05, 1.05, 0xff5236, .8, 1, 0, 1 - (a - u) / .6); else if (!o.up) for (let i = 0; i < 9; i++) gr.add(SHADE, x + (i % 3 - 1) * .56, .07, z + (Math.floor(i / 3) - 1) * .56, .15, .13, 0, 1, 1); }
    }
  }
  // ---------- Moving Day: the sign across the track, the bump, the wheels, the country ----------
  board(text) { if (!this.sign) { const c = document.createElement('canvas'); c.width = 512; c.height = 160; this.sc = c; this.st = new THREE.CanvasTexture(c); this.st.colorSpace = THREE.SRGBColorSpace; this.sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), new THREE.MeshBasicMaterial({ map: this.st, transparent: true })); this.v.scene.add(this.sign); } if (this.said !== text) { this.said = text; const x = this.sc.getContext('2d'); x.clearRect(0, 0, 512, 160); x.fillStyle = '#ffd23d'; x.beginPath(); x.roundRect(6, 6, 500, 148, 22); x.fill(); x.lineWidth = 12; x.strokeStyle = '#2a2030'; x.stroke(); x.fillStyle = '#2a2030'; x.textAlign = 'center'; let s = 74; do { x.font = `700 ${s}px Pixelify Sans, monospace`; s -= 2; } while (x.measureText(text).width > 450); x.fillText(text, 256, 82 + s * .33); this.st.needsUpdate = true; } return this.sign; }
  ride(T, dt, HX, HZ) {
    const R = g.ride, V = this.v, fx = V.fx, gr = V.ground, rm = store.reduceMotion, D = R.d * (rm ? 1.5 : PACE), th = V.room.wag; if (!th) return;
    for (const x of [-HX + 1.7, -HX * .36, HX * .36, HX - 1.7]) this.put('wheel', x, -1.55, HZ + .55, 0, 0, -D / .78);
    for (let i = 0; i < 30; i++) this.put('sleeper', wrap(i * 1.5 - D, 45), -2.36, HZ + 1.5);
    th.rows.forEach(([k, z, n, gap, s, y = -2.4], r) => { const L = n * gap; for (let i = 0; i < n; i++) { const u = hsh(i * 3.7 + r * 11); this.put(k, wrap(i * gap + u * gap * .7 - D * (z < -14 ? .8 : 1), L), y, z + (hsh(i + r * 5) - .5) * 1.6, 0, k === 'house' || k === 'fence' ? 0 : u * 6, 0, s * (.8 + hsh(i * 1.3 + r) * .45)); } });
    if (V.room.scroll) V.room.scroll.offset.x = D / 12 % 1;
    if (!rm) { for (let i = 0; i < 5; i++) { const k = (T * .3 + hsh(i)) % 1; fx.add(BEAM, 16 - k * 34, .2 + hsh(i + 5) * 3, (hsh(i + 9) - .5) * 16, .05, 1, 0xffffff, .12 * sin(k * PI), 0, PI / 2); }
      if (th.fly) for (let i = 0; i < 46; i++) { const k = (T * (.14 + hsh(i) * .12) + hsh(i + 20)) % 1; fx.add(th.fly === 'snow' ? DOT : FLAME, 17 - k * 36, 4.4 - k * 3.4 * hsh(i + 3) + sin(T * 3 + i) * .2, (hsh(i + 7) - .5) * 17, .06, th.fly === 'snow' ? .06 : .12, th.fly === 'snow' ? 0xffffff : 0xff8a3d, .9, 0, 0, i); } }
    const E = R.ev; if (this.sign) this.sign.visible = false; if (!E) return;
    if (E.k === 'bump') { const k = 1 - max(0, E.t) / VX.bumpT; for (let i = 0; i < 6; i++) gr.add(LANE, -HX + 2.1 + i * (HX * 2 - 4.2) / 5, .05, 0, .5, HZ * .8, 0xffd23d, .95, 1, E.s > 0 ? PI : 0, k); return; }
    const gz = wz(E.gap), gw = VX.gap * K; if (E.t > 0) { const k = 1 - E.t / VX.signT; gr.add(LANE, 0, .05, gz, gw * .86, HX, 0x5fe38a, .95, 1, PI / 2, 1); for (const s of [-1, 1]) { const a = s < 0 ? -HZ : gz + gw, b = s < 0 ? gz - gw : HZ; if (b - a > .3) gr.add(LANE, 0, .045, (a + b) / 2, (b - a) / 2, HX, 0xff5236, .3 + .35 * k, 1, PI / 2, k); } }
    const X = E.t > 0 ? HX + 3.4 + E.t * 2.5 : wx(E.x); for (const s of [-1, 1]) this.put('post', X, -.2, s * (HZ + .75)); for (let z = -HZ - .5; z < HZ + .6; z += .6) if (abs(z - gz) > gw - .1) this.put('plank', X, 1.25, z); for (const s of [-1, 1]) fx.add(GLOW, X, 1.25, gz + s * gw, .7, .7, 0x5fe38a, .8); const B = this.board(E.text); B.visible = true; B.position.set(X, 3.05, -HZ - .7); B.rotation.x = -.35;
    if (E.t <= 0 && !rm) for (let i = 1; i < 5; i++) for (let z = -HZ; z < HZ; z += 1.6) if (abs(z - gz) > gw) fx.add(GLOW, X + i * .7, 1.1, z, .9 - i * .12, .5, 0xffd23d, .28 - i * .05);
  }
}
// how fast the country goes by, in tiles a second: 13 made people dizzy. Only what you see; signs and monsters keep their own speed
const PACE = 4.5;
const wrap = (x, L) => ((x % L) + L) % L - L / 2;

// ---------- the wagon ----------
const W1 = { sky: 0x9fb6ff, sun: 0xffe6c0, gnd: 0x3a4a5a };
const LANDS = [
  { ...W1, n: 'meadow', land: ['#2f5a48', '#376a52', '#29503f'], back: 0x16283a, rows: [['tree', -9.2, 9, 5, 1], ['tree', -12.5, 9, 4.6, 1.25], ['tree', -17, 10, 5, 1.6], ['fence', -7.1, 16, 2.6, 1], ['bush', HZF(3.4), 12, 3.4, .8]] },
  { ...W1, sky: 0xffc9a0, sun: 0xffc48a, n: 'pumpkins', land: ['#6a5230', '#7a5f38', '#5a4528'], back: 0x4a2a38, rows: [['pumpkin', -7.4, 14, 2.6, 1.15], ['pumpkin', -9.2, 14, 2.8, 1.25], ['scare', -10.6, 6, 7.2, 1.15], ['tree', -15, 9, 5.2, 1.4], ['pumpkin', HZF(3.3), 14, 3, 1]] },
  { ...W1, sky: 0xd8e8ff, sun: 0xffffff, n: 'snow', land: ['#c8d8ea', '#d8e6f4', '#b8cade'], back: 0x5a7a9a, fly: 'snow', rows: [['pine', -8.6, 10, 4.4, 1.05], ['pine', -11.6, 10, 4.2, 1.3], ['pine', -16, 11, 4.6, 1.7], ['rock', -7, 6, 7.4, .7], ['bush', HZF(3.4), 8, 5.2, .5]] },
  { ...W1, sky: 0xffb0a0, sun: 0xffd0a0, n: 'lava', land: ['#3a2430', '#46303a', '#2e1c28'], back: 0x5a1c1c, fly: 'ember', lava: 1, rows: [['spire', -8.8, 9, 5, 1], ['spire', -12.4, 9, 5, 1.5], ['spire', -17, 9, 5.4, 2], ['rock', -7, 8, 5.4, .8], ['rock', HZF(3.5), 8, 5.4, .6]] },
  { ...W1, sky: 0xffd8c0, sun: 0xffe0b0, n: 'town', land: ['#4a4258', '#544c64', '#403a4e'], back: 0x2a1c3a, rows: [['house', -10, 10, 4.2, 1.1], ['house', -14.4, 10, 4.4, 1.5], ['lamp', -7.1, 7, 6, 1], ['lamp', HZF(3.6), 5, 9, .8]] }];
function HZF(a) { return 4.65 + a; }
export function buildWagon(floor, theme, HX, HZ) {
  const L = LANDS[floor < 5 ? floor : (floor - 5) % 5], R = mulberry(floor * 31 + 7), F = (a, b) => a + R() * (b - a), S = new THREE.Group(), out = { group: new THREE.Group(), theme: { ...theme, sky: L.sky, sun: L.sun, gnd: L.gnd, grout: L.back }, flames: [], lights: [], glints: [], shafts: [], leaves: [], own: [], wag: L, ride: 1 }, P = (geo, c, x, y, z, o = {}, a = 0, b = 0, d = 0) => put(S, part(geo, c, { t: .02, ...o }), x, y, z, a, b, d);
  // deck: long boards, a carpet strip in the floor's accent colour, brass trim, no walls
  const wood = [0xa8784c, 0xb58656, 0x9a6c42]; const nz = 9, bz = HZ * 2 / nz; for (let j = 0; j < nz; j++) for (let x = -HX; x < HX - .1;) { const w = min(HX - x, F(2.6, 4.6)); P(box(w - .04, .22, bz - .04), new THREE.Color(wood[R() * 3 | 0]).multiplyScalar(F(.88, 1.06)).getHex(), x + w / 2, -.11, -HZ + (j + .5) * bz, { t: 0 }); x += w; }
  for (const s of [-1, 1]) { P(box(HX * 2 + .5, .3, .24), 0xc9962e, 0, -.1, s * (HZ + .12), { t: .02, e: 0x2a1c00 }); P(box(.24, .3, HZ * 2 + .5), 0xc9962e, s * (HX + .12), -.1, 0, { t: .02, e: 0x2a1c00 }); }
  P(box(HX * 2 + .3, 1.1, HZ * 2 - .4), 0x6b3a34, 0, -.8, 0); P(box(HX * 2 + .36, .2, HZ * 2 - .3), theme.acc, 0, -.62, 0, { t: .012 }); P(box(HX * 2 - 1, .4, HZ * 2 - 1.4), 0x2c2434, 0, -1.6, 0);
  for (const s of [-1, 1]) for (const z of [-1, 1]) { P(cyl(.1, .13, 1.5, 8), 0x4a4458, s * (HX - .1), .6, z * (HZ - .1)); P(box(.34, .42, .34), 0x3a3444, s * (HX - .1), 1.5, z * (HZ - .1), { t: .014 }); out.flames.push({ x: s * (HX - .1), y: 1.42, z: z * (HZ - .1) + .1, s: .9, o: R() * 9 }); out.lights.push([s * (HX - .6), 1.9, z * (HZ - .7)]); }
  // the wagons before and after, and the couplings
  for (const s of [-1, 1]) { P(box(1.9, .24, .4), 0x3a3444, s * (HX + 1), -1.2, 0); P(new THREE.TorusGeometry(.3, .1, 6, 12), 0x5a5468, s * (HX + 1), -1, 0, { t: .014 }, PI / 2); P(box(7, .3, HZ * 2), 0x7a4c2c, s * (HX + 5.5), -.16, 0); P(box(7, 1.1, HZ * 2 - .4), 0x3f4a6a, s * (HX + 5.5), -.86, 0); for (let i = 0; i < 6; i++) { const z = -HZ + 1 + i * 1.5; R() < .5 ? P(box(1.1, 1.1, 1.1), 0xa8743e, s * (HX + 3 + F(0, .6)), .55, z, {}, 0, F(-.3, .3)) : P(cyl(.5, .5, 1.1, 12), 0x8a5f38, s * (HX + 3 + F(0, .6)), .55, z); } }
  { const tx = canvasTex(256, 256, x => { x.fillStyle = L.land[0]; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { x.fillStyle = L.land[1 + (R() * 2 | 0)]; x.globalAlpha = .7; x.fillRect(F(0, 250), F(0, 256), F(8, 40), F(2, 6)); } x.globalAlpha = 1; if (L.lava) for (let i = 0; i < 9; i++) { x.strokeStyle = i % 2 ? '#ff7a2e' : '#ffb347'; x.lineWidth = F(3, 8); x.beginPath(); const y = F(20, 236); x.moveTo(0, y); x.bezierCurveTo(80, y + F(-30, 30), 170, y + F(-30, 30), 256, y); x.stroke(); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(8, 6); out.scroll = tx; const m = new THREE.Mesh(new THREE.PlaneGeometry(96, 72).rotateX(-PI / 2), L.lava ? new THREE.MeshBasicMaterial({ map: tx, color: 0xb0a0a0 }) : new THREE.MeshLambertMaterial({ map: tx })); m.position.set(0, -2.42, -8); m.receiveShadow = !L.lava; out.group.add(m); out.own.push(tx, m.geometry, m.material);
    for (const z of [HZ + .75, HZ + 2.2]) { const r = new THREE.Mesh(box(60, .14, .12), new THREE.MeshLambertMaterial({ color: 0x9aa6b8 })); r.position.set(0, -2.24, z); out.group.add(r); out.own.push(r.geometry, r.material); } }
  const st = staticMesh(S, true); out.group.add(st); out.own.push(st.userData.geo); return out;
}
