// Toon models for the 3D renderer: nine heroes, ten monsters (two of them bosses), allies and projectiles.
// Everything is original and built from primitives at runtime. Each maker returns its parts by name, so the poses in
// poses.js can move them; bake.js then merges a model into one skinned mesh (two draw calls with the outline).
import * as THREE from 'three';
import { dressOf, giveHead, hasHead } from './heads.js';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const V3 = THREE.Vector3, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Fewer segments than a close-up model needs: these are seen at about 50 px tall, twenty at a time.
const LOD = .62, lod = (n, m) => Math.max(m, Math.round((n || m) * LOD));
const Sph = (r, w = 20, h = 14, ...a) => new THREE.SphereGeometry(r, lod(w, 8), lod(h, 6), ...a);
// ---------- shared materials ----------
const grad = new THREE.DataTexture(new Uint8Array([84, 84, 84, 255, 165, 165, 165, 255, 230, 230, 230, 255, 255, 255, 255, 255]), 4, 1);
grad.needsUpdate = true; grad.minFilter = grad.magFilter = THREE.NearestFilter;
const TM = {};
const toon = (c, e = 0, side = THREE.FrontSide) => TM[c + '|' + e + '|' + side] ||= new THREE.MeshToonMaterial({ color: c, emissive: e, gradientMap: grad, side });
const OL = {};
const olMat = t => OL[t] ||= new THREE.ShaderMaterial({
  uniforms: { t: { value: t } }, side: THREE.BackSide,
  vertexShader: 'uniform float t;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);mv.xyz+=n*t;gl_Position=projectionMatrix*mv;}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.12,.08,.16,1.);}',
});
const BM = {}; const basic = (c, o = {}) => BM[c + JSON.stringify(o)] ||= new THREE.MeshBasicMaterial({ color: c, ...o });
function part(geo, color, { t = .022, e = 0, mat = null, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat || toon(color, e)); m.castShadow = shadow;
  if (t) { const o = new THREE.Mesh(geo, olMat(t)); o.userData.outline = true; m.add(o); }
  return m;
}
const sphere = (r, w = 20, h = 14) => Sph(r, w, h);
const EYE = Sph(1, 16, 12);
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; Object.assign(t, opts); return t;
}
const sparkTex = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const runeTex = canvasTex(512, 512, (x) => {
  x.translate(256, 256); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineCap = 'round';
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(.7, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-256, -256, 512, 512); x.fillStyle = '#fff';
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
  ring(244, 7); ring(228, 3); ring(176, 4); ring(112, 3);
  for (let i = 0; i < 24; i++) { x.save(); x.rotate(i / 24 * TAU); x.translate(0, -202); x.lineWidth = 4; x.beginPath();
    const k = i % 4; if (k === 0) { x.moveTo(-8, 10); x.lineTo(0, -12); x.lineTo(8, 10); } else if (k === 1) { x.moveTo(0, -12); x.lineTo(0, 12); x.moveTo(-7, -2); x.lineTo(7, -2); } else if (k === 2) { x.arc(0, 0, 8, 0, TAU); } else { x.moveTo(-8, -8); x.lineTo(8, 8); x.moveTo(8, -8); x.lineTo(-8, 8); }
    x.stroke(); x.restore(); }
  x.lineWidth = 4; for (const off of [0, Math.PI / 3]) { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + i / 3 * TAU - Math.PI / 2; x.lineTo(Math.cos(a) * 170, Math.sin(a) * 170); } x.stroke(); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.arc(Math.cos(a) * 144, Math.sin(a) * 144, 6, 0, TAU); x.fill(); }
});
function faceTex(closed, pal = {}) {
  const BROW = pal.brow || '#2a3474', IR = pal.ir || ['#4a1c0c', '#b4581a', '#ffc65a', '#3a140a', '#26100a', 'rgba(255,220,150,.55)'];
  return canvasTex(512, 256, (x) => {
    const K = 1.39, E = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx * K, ry, 0, 0, TAU); };
    for (const s of [-1, 1]) { const cx = 256 + s * 152, cy = 150, g = x.createRadialGradient(cx, cy, 0, cx, cy, 44); g.addColorStop(0, 'rgba(255,118,140,.55)'); g.addColorStop(1, 'rgba(255,118,140,0)');
      x.fillStyle = g; x.save(); x.translate(cx, cy); x.scale(K, 1); x.beginPath(); x.arc(0, 0, 44, 0, TAU); x.restore(); x.fill();
      x.strokeStyle = 'rgba(226,86,108,.55)'; x.lineWidth = 3; x.lineCap = 'round'; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(cx + i * 17 - 6, cy + 7); x.lineTo(cx + i * 17 + 6, cy - 7); x.stroke(); } }
    for (const s of [-1, 1]) { const cx = 256 + s * 123, cy = 88;
      x.strokeStyle = BROW; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.ellipse(cx + s * 4, cy - 52, 40 * K, 14, 0, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
      if (closed) { x.strokeStyle = '#24131f'; x.lineWidth = 10; x.beginPath(); x.ellipse(cx, cy + 6, 38 * K, 22, 0, Math.PI * .12, Math.PI * .88); x.stroke(); continue; }
      E(cx, cy + 4, 38, 50); x.fillStyle = '#ece5ef'; x.fill();
      x.save(); E(cx, cy + 4, 38, 50); x.clip();
      const ig = x.createLinearGradient(0, cy - 36, 0, cy + 54); ig.addColorStop(0, IR[0]); ig.addColorStop(.45, IR[1]); ig.addColorStop(1, IR[2]);
      E(cx - s * 3, cy + 12, 28, 44); x.fillStyle = ig; x.fill(); x.lineWidth = 5; x.strokeStyle = IR[3]; x.stroke();
      E(cx - s * 3, cy + 6, 12, 22); x.fillStyle = IR[4]; x.fill();
      x.fillStyle = IR[5]; E(cx - s * 3, cy + 40, 18, 8); x.fill();
      x.fillStyle = 'rgba(60,20,40,.35)'; x.fillRect(cx - 80, cy - 50, 160, 22);
      x.restore();
      x.fillStyle = '#fbf8ff'; E(cx - s * 14, cy - 12, 10, 13); x.fill(); E(cx + s * 12, cy + 30, 4, 5); x.fill();
      x.strokeStyle = '#24131f'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.ellipse(cx, cy + 6, 38 * K + 3, 54, 0, Math.PI * 1.06, Math.PI * 1.94); x.stroke();
      x.lineWidth = 7; x.beginPath(); x.moveTo(cx + s * 52, cy - 24); x.lineTo(cx + s * 70, cy - 36); x.stroke();
      x.strokeStyle = 'rgba(120,60,70,.7)'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy + 4, 38 * K - 4, 52, 0, Math.PI * .3, Math.PI * .7); x.stroke(); }
    x.strokeStyle = 'rgba(210,130,120,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 146); x.lineTo(252, 152); x.stroke();
    x.strokeStyle = '#8a3440'; x.lineWidth = 4; x.beginPath(); x.ellipse(256, 178, 16, 8, 0, Math.PI * .15, Math.PI * .85); x.stroke();
  });
}
const FACE = faceTex(false), FACE_BLINK = faceTex(true);
const EMBER_PAL = { brow: '#9a4a1e', ir: ['#0c2446', '#2f7fd0', '#a8ecff', '#0b1c38', '#081428', 'rgba(200,245,255,.6)'] };
const FACE_E = faceTex(false, EMBER_PAL), FACE_E_BLINK = faceTex(true, EMBER_PAL);
function slimeFace(hurt) {
  return canvasTex(256, 128, (x) => {
    x.lineCap = 'round';
    for (const s of [-1, 1]) { const cx = 128 + s * 46, cy = 56;
      const g = x.createRadialGradient(cx, cy + 20, 0, cx, cy + 20, 24); g.addColorStop(0, 'rgba(255,110,140,.5)'); g.addColorStop(1, 'rgba(255,110,140,0)'); x.fillStyle = g; x.fillRect(cx - 30, cy - 4, 60, 50);
      if (hurt) { x.strokeStyle = '#2a1a2e'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - s * 10, cy - 12); x.lineTo(cx + s * 8, cy); x.lineTo(cx - s * 10, cy + 12); x.stroke(); continue; }
      x.fillStyle = '#2a1a2e'; x.beginPath(); x.ellipse(cx, cy, 12, 18, 0, 0, TAU); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx + 4, cy - 7, 5, 6, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(cx - 4, cy + 8, 2.5, 0, TAU); x.fill(); }
    x.strokeStyle = '#2a1a2e'; x.lineWidth = 4; x.beginPath();
    if (hurt) { x.moveTo(110, 92); for (let i = 0; i <= 4; i++) x.lineTo(110 + i * 9, 92 + (i % 2 ? -5 : 5)); } else x.ellipse(128, 80, 10, 7, 0, Math.PI * .1, Math.PI * .9);
    x.stroke();
  });
}
const SLIME_FACE = slimeFace(false), SLIME_HURT = slimeFace(true);
const starTex = canvasTex(128, 128, (x) => { x.translate(64, 64); const g = x.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
  for (const r of [0, Math.PI / 2]) { x.save(); x.rotate(r); x.beginPath(); x.moveTo(-64, 0); x.quadraticCurveTo(0, -6, 64, 0); x.quadraticCurveTo(0, 6, -64, 0); x.fill(); x.restore(); }
  x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill(); });
const pillarTex = canvasTex(4, 128, (x) => { const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); });

// Per-wearer looks: skin and hair colours (and the wearer's name, for their own accessory), set by makeModel.
let LOOK = {};
// ---------- hero: the Shade (our Assassin, stage II) ----------
const C0 = { skin: 0xffd8c0, hair: 0x34418c, coat: 0x40365c, coat2: 0x2c2542, scarf: 0xd43d62, steel: 0xe2ebf4, boot: 0xeee2cc, belt: 0x8b5631, eye: 0xe8962a, gold: 0xf2c14e };
function makeHero() {
  const C = { ...C0, ...LOOK };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hip = new THREE.Group(); hip.position.y = .44; body.add(hip);
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.x = s * .12; hip.add(g);
    const th = part(new THREE.CapsuleGeometry(.085, .14, 4, 10), C.coat2); th.position.y = -.14; g.add(th);
    const wrap = part(new THREE.CylinderGeometry(.095, .095, .05, 12), C.coat, { t: .01 }); wrap.position.y = -.22; g.add(wrap);
    const bt = part(sphere(.12, 14, 10), C.boot); bt.scale.set(.9, .85, 1.25); bt.position.set(0, -.34, .04); g.add(bt); return g; });
  const skirt = part(new THREE.CylinderGeometry(.22, .32, .28, 18, 1, true), 0, { mat: toon(C.coat, 0, THREE.DoubleSide) }); skirt.position.y = .47; body.add(skirt);
  const torso = part(new THREE.CapsuleGeometry(.21, .2, 6, 14), C.coat); torso.position.y = .7; torso.scale.z = .84; body.add(torso);
  const lapel = part(new THREE.BoxGeometry(.05, .34, .03), C.coat2, { t: .008 }); lapel.position.set(.04, .72, .18); lapel.rotation.z = -.35; body.add(lapel);
  const belt = part(new THREE.CylinderGeometry(.236, .236, .06, 20), C.belt, { t: .012 }); belt.position.y = .56; belt.scale.z = .86; body.add(belt);
  const buckle = part(new THREE.BoxGeometry(.08, .07, .03), C.gold, { t: .01 }); buckle.position.set(0, .56, .205); body.add(buckle);
  const strap = part(new THREE.BoxGeometry(.055, .5, .03), C.belt, { t: .01 }); strap.position.set(-.02, .74, .17); strap.rotation.z = .62; body.add(strap);
  for (let i = 0; i < 3; i++) { const kn = part(new THREE.BoxGeometry(.03, .1, .02), C.steel, { t: .006 }); kn.position.set(-.1 + i * .08, .67 + i * .06, .19); kn.rotation.z = .62; body.add(kn); }
  const scarf = part(new THREE.TorusGeometry(.16, .078, 10, 22), C.scarf); scarf.rotation.x = Math.PI / 2; scarf.position.y = .9; body.add(scarf);
  const tail = []; { let par = new THREE.Group(); par.position.set(.1, .9, -.17); body.add(par);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(); if (i) g.position.z = -.17; par.add(g); const seg = part(new THREE.BoxGeometry(.11 - i * .015, .03, .19), C.scarf, { t: .012 }); seg.position.z = -.08; g.add(seg); tail.push(g); par = g; } }
  // head
  const head = new THREE.Group(); head.position.y = .97; body.add(head);
  const HR = .44, HC = HR * .93;
  const skinGrad = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 3, 1); skinGrad.needsUpdate = true; skinGrad.minFilter = skinGrad.magFilter = THREE.LinearFilter;
  const skull = part(sphere(HR, 32, 24), 0, { mat: new THREE.MeshToonMaterial({ color: C.skin, gradientMap: skinGrad }) }); skull.position.y = HC; head.add(skull);
  const cap = part(Sph(HR + .04, 32, 16, 0, TAU, 0, Math.PI * .42), C.hair, { t: .018 }); cap.position.y = HC + .02; head.add(cap);
  const back = part(Sph(HR + .045, 32, 16, Math.PI / 2 + .95, TAU - 1.9, Math.PI * .3, Math.PI * .45), C.hair, { t: .018 }); back.position.y = HC + .02; head.add(back);
  [[-.22, .12, -.35], [-.06, .06, -.05], [.1, .08, .25], [.25, .14, .55]].forEach(([x, yo, rz]) => { const b = part(new THREE.ConeGeometry(.12, .34, 10), C.hair, { t: .014 }); b.position.set(x, HC + .2 + yo, Math.sqrt(Math.max(0, HR * HR - x * x - .04)) - .01); b.rotation.set(.3, 0, rz + Math.PI); head.add(b); });
  [-1, 1].forEach(s => { const l = part(sphere(1, 12, 10), C.hair, { t: .014 }); l.scale.set(.085, .25, .1); l.position.set(s * .37, HC - .1, .13); l.rotation.z = s * .12; head.add(l); });
  [-.9, -.45, 0, .45, .9].forEach((a, i) => { const l = part(new THREE.ConeGeometry(.1, .3, 8), C.hair, { t: .014 }); l.position.set(Math.sin(Math.PI + a) * .4, HC - .2 - (i % 2) * .04, Math.cos(Math.PI + a) * .4); l.rotation.set(Math.cos(a) * -.35, 0, Math.PI + Math.sin(a) * .35); head.add(l); });
  const pin = part(new THREE.OctahedronGeometry(.06), C.gold, { t: .01, e: 0x6a4a10 }); pin.position.set(.3, HC + .3, .22); head.add(pin);
  // braid over the near shoulder
  const braid = []; { let par = new THREE.Group(); par.position.set(-.3, HC - .22, .06); head.add(par);
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(); if (i) g.position.set(0, -.12, .025); par.add(g); const b = part(sphere(.088 - i * .006, 12, 10), C.hair, { t: .014 }); b.scale.set(1, 1.15, 1); b.position.x = i % 2 ? .02 : -.02; g.add(b); braid.push(g); par = g; }
    const tie = part(new THREE.TorusGeometry(.04, .022, 8, 14), C.scarf, { t: .008 }); tie.rotation.x = Math.PI / 2; tie.position.y = -.1; par.add(tie);
    const tuft = part(new THREE.ConeGeometry(.06, .16, 8), C.hair, { t: .01 }); tuft.position.y = -.2; tuft.rotation.x = Math.PI; par.add(tuft); }
  // painted face on a patch of the head
  const faceMat = new THREE.MeshBasicMaterial({ map: FACE, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(Sph(HR + .004, 40, 24, Math.PI / 2 - .75, 1.5, Math.PI * .4, Math.PI * .36), faceMat); face.position.y = HC; head.add(face);
  // hair shine band
  const shine = new THREE.Mesh(new THREE.TorusGeometry(.405, .022, 6, 40, Math.PI), basic(0x6d7fd6)); shine.rotation.x = Math.PI / 2; shine.rotation.z = Math.PI; shine.scale.z = .6; shine.position.y = HC + .23; head.add(shine);
  // coat tails at the back
  const tails = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .1, .55, -.17); body.add(g); const t = part(new THREE.BoxGeometry(.15, .34, .035), C.coat, { t: .012 }); t.position.y = -.16; g.add(t); return g; });
  // arms with katars
  const katars = [];
  const arms = [-1, 1].map(s => { const sh = new THREE.Group(); sh.rotation.order = 'YXZ'; sh.position.set(s * .25, .83, 0); body.add(sh);
    const up = part(new THREE.CapsuleGeometry(.07, .2, 4, 10), C.coat); up.position.y = -.15; sh.add(up);
    const cuff = part(new THREE.CylinderGeometry(.082, .082, .07, 12), C.belt, { t: .01 }); cuff.position.y = -.27; sh.add(cuff);
    const hand = part(sphere(.085, 12, 10), C.skin); hand.scale.set(1, .9, 1.1); hand.position.y = -.34; sh.add(hand);
    const glove = part(new THREE.CylinderGeometry(.088, .08, .08, 12), C.coat2, { t: .01 }); glove.position.y = -.3; sh.add(glove);
    const blade = part(new THREE.BoxGeometry(.06, .5, .018), C.steel, { t: .01, e: 0x1c2436 }); blade.rotation.x = Math.PI / 2; blade.position.set(0, -.35, .25); sh.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(.012, .44, .02), basic(0xcfe6ff)); edge.rotation.x = Math.PI / 2; edge.position.set(s * .026, -.35, .26); sh.add(edge);
    const guard = part(new THREE.BoxGeometry(.14, .04, .05), C.gold, { t: .01 }); guard.position.set(0, -.33, .06); sh.add(guard); katars.push(blade, edge, guard);
    return sh; });
  root.traverse(o => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  return { root, body, legs, arms, head, braid, tail, tails, faceMat, faces: [FACE, FACE_BLINK], katars };
}
// ---------- hero 2: Ember (our Mage) ----------
const MC0 = { skin: 0xffd8c0, hair: 0xd9783a, hair2: 0xb85d2a, robe: 0x4b3a9f, robe2: 0x34287a, trim: 0x8fd8ff, mantle: 0xf3ecda, gold: 0xf2c14e, wood: 0x8b5a2b, boot: 0x5a3a2a };
function starGeo(r, d) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }
function makeMage() {
  const MC = { ...MC0, ...LOOK, hair2: LOOK.hair ?? MC0.hair2 };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hip = new THREE.Group(); hip.position.y = .3; body.add(hip);
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.x = s * .1; hip.add(g);
    const bt = part(sphere(.11, 14, 10), MC.boot); bt.scale.set(.9, .8, 1.3); bt.position.set(0, -.2, .05); g.add(bt); return g; });
  // long A-line robe with a pale hem and a centre stripe, as in the game's Mage
  const robe = part(new THREE.CylinderGeometry(.21, .4, .5, 22, 1, true), 0, { mat: toon(MC.robe, 0, THREE.DoubleSide) }); robe.position.y = .37; robe.scale.z = .9; body.add(robe);
  const hem = part(new THREE.TorusGeometry(.4, .03, 8, 30), MC.trim, { t: .008 }); hem.rotation.x = Math.PI / 2; hem.position.y = .125; hem.scale.y = .9; body.add(hem);
  const stripe = part(new THREE.BoxGeometry(.06, .48, .02), MC.trim, { t: .006 }); stripe.position.set(0, .37, .315); stripe.rotation.x = -.33; body.add(stripe);
  const torso = part(new THREE.CapsuleGeometry(.2, .18, 6, 14), MC.robe); torso.position.y = .68; torso.scale.z = .86; body.add(torso);
  const sash = part(new THREE.CylinderGeometry(.226, .226, .07, 20), MC.trim, { t: .01 }); sash.position.y = .58; sash.scale.z = .88; body.add(sash);
  // capelet with a gold clasp
  const mantle = part(new THREE.CylinderGeometry(.17, .34, .2, 22), MC.mantle, { t: .014 }); mantle.position.y = .84; mantle.scale.z = .85; body.add(mantle);
  const medge = part(new THREE.TorusGeometry(.34, .022, 6, 30), MC.trim, { t: .006 }); medge.rotation.x = Math.PI / 2; medge.position.y = .745; medge.scale.y = .85; body.add(medge);
  const clasp = part(new THREE.OctahedronGeometry(.055), MC.trim, { t: .008, e: 0x1a4a6a }); clasp.position.set(0, .86, .2); clasp.scale.z = .6; body.add(clasp);
  // sash tail at the side (animated like the Shade's scarf)
  const tail = []; { let par = new THREE.Group(); par.position.set(.17, .57, -.12); par.rotation.x = -1.15; body.add(par);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(); if (i) g.position.z = -.15; par.add(g); const seg = part(new THREE.BoxGeometry(.08 - i * .01, .025, .16), MC.trim, { t: .01 }); seg.position.z = -.07; g.add(seg); tail.push(g); par = g; } }
  // cloak at the back
  const tails = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .11, .8, -.2); body.add(g); const t = part(new THREE.BoxGeometry(.21, .62, .03), MC.robe2, { t: .012 }); t.position.y = -.3; g.add(t);
    const tt = part(new THREE.BoxGeometry(.21, .035, .035), MC.trim, { t: .006 }); tt.position.y = -.6; g.add(tt); return g; });
  // head
  const head = new THREE.Group(); head.position.y = .95; body.add(head);
  const HR = .44, HC = HR * .93;
  const skinGrad = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 3, 1); skinGrad.needsUpdate = true; skinGrad.minFilter = skinGrad.magFilter = THREE.LinearFilter;
  const skull = part(sphere(HR, 32, 24), 0, { mat: new THREE.MeshToonMaterial({ color: MC.skin, gradientMap: skinGrad }) }); skull.position.y = HC; head.add(skull);
  const cap = part(Sph(HR + .04, 32, 16, 0, TAU, Math.PI * .34, Math.PI * .1), MC.hair, { t: .018 }); cap.position.y = HC + .02; head.add(cap);
  const back = part(Sph(HR + .05, 32, 16, Math.PI / 2 + .95, TAU - 1.9, Math.PI * .36, Math.PI * .44), MC.hair, { t: .018 }); back.position.y = HC + .02; head.add(back);
  // swept fringe and a chin-length bob
  [[-.24, .1, -.5], [-.08, .04, -.35], [.08, .06, -.2], [.23, .1, .1]].forEach(([x, yo, rz]) => { const b = part(new THREE.ConeGeometry(.13, .32, 10), MC.hair, { t: .014 }); b.position.set(x, HC + .18 + yo, Math.sqrt(Math.max(0, HR * HR - x * x - .04)) - .01); b.rotation.set(.3, 0, rz + Math.PI); head.add(b); });
  [-1, 1].forEach(s => { const l = part(sphere(1, 14, 10), MC.hair, { t: .014 }); l.scale.set(.11, .27, .15); l.position.set(s * .38, HC - .14, .1); l.rotation.z = s * .18; head.add(l);
    const c = part(new THREE.ConeGeometry(.08, .2, 8), MC.hair2, { t: .01 }); c.position.set(s * .43, HC - .38, .1); c.rotation.set(0, 0, Math.PI - s * .3); head.add(c); });
  [-.8, -.3, .3, .8].forEach((a, i) => { const l = part(new THREE.ConeGeometry(.11, .28, 8), MC.hair, { t: .014 }); l.position.set(Math.sin(Math.PI + a) * .41, HC - .22 - (i % 2) * .04, Math.cos(Math.PI + a) * .41); l.rotation.set(Math.cos(a) * -.35, 0, Math.PI + Math.sin(a) * .35); head.add(l); });
  const faceMat = new THREE.MeshBasicMaterial({ map: FACE_E, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(Sph(HR + .004, 40, 24, Math.PI / 2 - .75, 1.5, Math.PI * .4, Math.PI * .36), faceMat); face.position.y = HC; head.add(face);
  // wide pointed hat; its tip flops (animated like the Shade's braid)
  const hat = new THREE.Group(); hat.position.set(0, HC + .27, -.03); hat.rotation.set(-.12, 0, .1); head.add(hat);
  const brim = part(new THREE.CylinderGeometry(.66, .7, .035, 36), MC.robe2, { t: .016 }); hat.add(brim);
  const crown = part(new THREE.ConeGeometry(.4, .52, 28, 1, true), 0, { mat: toon(MC.robe, 0, THREE.DoubleSide), t: .018 }); crown.position.y = .26; hat.add(crown);
  const band = part(new THREE.CylinderGeometry(.365, .4, .08, 28), MC.trim, { t: .008 }); band.position.y = .06; hat.add(band);
  const charm = part(starGeo(.075, .03), MC.gold, { t: .008, e: 0x4a3000 }); charm.position.set(.13, .07, .37); charm.rotation.y = .35; hat.add(charm);
  const braid = []; { let par = new THREE.Group(); par.position.y = .48; hat.add(par);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(); par.add(g); const bend = new THREE.Group(); bend.rotation.x = -.42; g.add(bend);
      const r0 = .14 - i * .045, c = part(new THREE.CylinderGeometry(Math.max(.012, r0 - .045), r0, .17, 14), MC.robe, { t: .012 }); c.position.y = .08; bend.add(c); braid.push(g);
      const nx = new THREE.Group(); nx.position.y = .16; bend.add(nx); par = nx; }
    const star = part(starGeo(.09, .035), MC.gold, { t: .008, e: 0x5a3c00 }); star.position.y = .07; par.add(star); }
  // arms in bell sleeves; the far hand holds the staff
  const arms = [-1, 1].map(s => { const sh = new THREE.Group(); sh.rotation.order = 'YXZ'; sh.position.set(s * .25, .82, 0); body.add(sh);
    const up = part(new THREE.CylinderGeometry(.065, .115, .26, 14), MC.robe); up.position.y = -.15; sh.add(up);
    const cuff = part(new THREE.TorusGeometry(.112, .02, 6, 18), MC.trim, { t: .006 }); cuff.rotation.x = Math.PI / 2; cuff.position.y = -.28; sh.add(cuff);
    const hand = part(sphere(.08, 12, 10), MC.skin); hand.position.y = -.33; sh.add(hand); return sh; });
  const staff = new THREE.Group(); staff.position.set(0, -.33, .04); staff.rotation.z = -.68; arms[1].add(staff);
  const shaft = part(new THREE.CylinderGeometry(.028, .034, 1.15, 10), MC.wood, { t: .01 }); shaft.position.y = .22; staff.add(shaft);
  const curl = part(new THREE.TorusGeometry(.11, .03, 8, 20, Math.PI * 1.5), MC.wood, { t: .01 }); curl.position.set(0, .9, 0); curl.rotation.z = -.6; staff.add(curl);
  const orb = new THREE.Mesh(sphere(.08, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.05, .35) })); orb.position.set(0, .9, 0); staff.add(orb);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color: 0xff9a4a, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(.5); orb.add(halo);
  const gem = part(new THREE.OctahedronGeometry(.04), MC.trim, { t: .006 }); gem.position.set(0, .58, 0); staff.add(gem);
  root.traverse(o => { if (o.isMesh && !o.userData.outline && o !== orb) o.castShadow = true; });
  return { root, body, legs, arms, head, braid, tail, tails, faceMat, faces: [FACE_E, FACE_E_BLINK], orb, halo, staff };
}
function makeSlime(color) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: grad, emissive: 0 });
  const geo = sphere(.5, 28, 20); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .35); geo.computeVertexNormals();
  const m = part(geo, 0, { t: .03, mat }); m.position.y = .18; body.add(m);
  const drop = part(new THREE.ConeGeometry(.12, .26, 12), 0, { t: .02, mat }); drop.position.set(.05, .72, 0); drop.rotation.z = -.3; body.add(drop);
  const faceMat = new THREE.MeshBasicMaterial({ map: SLIME_FACE, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(Sph(.505, 32, 12, Math.PI / 2 - .9, 1.8, Math.PI * .3, Math.PI * .26), faceMat); m.add(face);
  const sh = new THREE.Mesh(EYE, basic(0xffffff, { transparent: true, opacity: .75 })); sh.scale.set(.1, .05, .04); sh.position.set(-.2, .5, .34); sh.rotation.z = .6; body.add(sh);
  return { root, body, mats: [mat], faceMat };
}
function makeBeetle(shellC = 0xb04a30, darkC = 0x3a2828, hornC = 0xeadcc0, eyeC = 0xffd23a) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = new THREE.MeshToonMaterial({ color: shellC, gradientMap: grad }), dark = new THREE.MeshToonMaterial({ color: darkC, gradientMap: grad });
  const under = part(sphere(.5, 20, 14), 0, { t: .03, mat: dark }); under.scale.set(1, .45, 1.25); under.position.y = .42; body.add(under);
  [1, -1].forEach(s => { const h = part(Sph(.56, 24, 16, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI * .55), 0, { t: .03, mat: shell }); h.scale.set(1, .7, 1.3); h.position.set(s * .025, .44, -.04); body.add(h);
    const spot = new THREE.Mesh(EYE, basic(0xffd9a0, { transparent: true, opacity: .55 })); spot.scale.set(.1, .04, .14); spot.position.set(s * .25, .8, -.1); body.add(spot); });
  const hd = part(sphere(.3, 16, 12), 0, { t: .03, mat: dark }); hd.position.set(0, .4, .66); body.add(hd);
  const horn = part(new THREE.ConeGeometry(.1, .55, 10), hornC, { t: .02 }); horn.position.set(0, .62, .86); horn.rotation.x = .75; body.add(horn);
  [-1, 1].forEach(s => { const e = new THREE.Mesh(EYE, basic(eyeC)); e.scale.set(.05, .06, .04); e.position.set(s * .14, .46, .9); body.add(e); });
  const legs = []; [-1, 1].forEach(s => [-.4, 0, .4].forEach(z => { const g = new THREE.Group(); g.position.set(s * .42, .32, z); body.add(g); const l = part(new THREE.CapsuleGeometry(.04, .32, 3, 6), 0, { t: .015, mat: dark }); l.position.set(s * .12, -.12, 0); l.rotation.z = s * .9; g.add(l); legs.push(g); }));
  return { root, body, mats: [shell], legs };
}
function glowSprite(color, size, op = .8) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; }
// ---------- seven more classes, built from a shared chibi body ----------
const FACES = {}; const facePair = (k, pal) => FACES[k] ||= [faceTex(false, pal), faceTex(true, pal)];
const skinMat = (() => { const m = {}; return c => m[c] ||= (() => { const g = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 3, 1); g.needsUpdate = true; g.minFilter = g.magFilter = THREE.LinearFilter; return new THREE.MeshToonMaterial({ color: c, gradientMap: g }); })(); })();
function chibi(c0) {
  const c = { ...c0, ...LOOK }; if (c0.sleeve === c0.skin) c.sleeve = c.skin;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const G = c.girth || 1;
  const hip = new THREE.Group(); hip.position.y = .44; body.add(hip);
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.x = s * .12 * G; hip.add(g);
    const th = part(new THREE.CapsuleGeometry(.085 * G, .14, 4, 10), c.legs); th.position.y = -.14; g.add(th);
    const bt = part(sphere(.12, 14, 10), c.boots); bt.scale.set(.9 * G, .85, 1.25); bt.position.set(0, -.34, .04); g.add(bt); return g; });
  if (c.skirt) { const k = c.skirt, sk = part(new THREE.CylinderGeometry(.21 * G, (k.w || .32) * G, k.h || .28, 20, 1, true), 0, { mat: toon(k.color, 0, THREE.DoubleSide) }); sk.position.y = k.y || .47; sk.scale.z = .9; body.add(sk);
    if (k.trim) { const hm = part(new THREE.TorusGeometry((k.w || .32) * G, .028, 8, 30), k.trim, { t: .008 }); hm.rotation.x = Math.PI / 2; hm.position.y = (k.y || .47) - (k.h || .28) / 2; hm.scale.y = .9; body.add(hm); } }
  const torso = part(new THREE.CapsuleGeometry(.21 * G, .2, 6, 14), c.top); torso.position.y = .7; torso.scale.z = .84; body.add(torso);
  if (c.belt) { const b = part(new THREE.CylinderGeometry(.236 * G, .236 * G, .06, 20), c.belt, { t: .012 }); b.position.y = .56; b.scale.z = .86; body.add(b); const bk = part(new THREE.BoxGeometry(.08, .07, .03), C0.gold, { t: .01 }); bk.position.set(0, .56, .205 * G); body.add(bk); }
  const head = new THREE.Group(); head.position.y = .97; body.add(head); const HR = .44, HC = HR * .93;
  const skull = part(sphere(HR, 32, 24), 0, { mat: skinMat(c.skin) }); skull.position.y = HC; head.add(skull);
  const H = c.hair, add = (par, m, x, y, z) => { m.position.set(x, y, z); par.add(m); return m; };
  if (c.hairStyle !== 'none') {
    add(head, part(Sph(HR + .04, 32, 16, 0, TAU, 0, Math.PI * .42), H, { t: .018 }), 0, HC + .02, 0);
    add(head, part(Sph(HR + .045, 32, 16, Math.PI / 2 + .95, TAU - 1.9, Math.PI * .3, Math.PI * (c.hairLen || .45)), H, { t: .018 }), 0, HC + .02, 0);
    (c.fringe || [[-.22, .12, -.35], [-.06, .06, -.05], [.1, .08, .25], [.25, .14, .55]]).forEach(([x, yo, rz]) => { const b = part(new THREE.ConeGeometry(.12, .34, 10), H, { t: .014 }); b.position.set(x, HC + .2 + yo, Math.sqrt(Math.max(0, HR * HR - x * x - .04)) - .01); b.rotation.set(.3, 0, rz + Math.PI); head.add(b); });
    [-1, 1].forEach(s => { const l = part(sphere(1, 12, 10), H, { t: .014 }); l.scale.set(.085, c.hairStyle === 'wavy' ? .3 : .22, .11); l.position.set(s * .38, HC - .1, .12); l.rotation.z = s * .12; head.add(l);
      if (c.hairStyle === 'wavy') { const cu = part(sphere(.1, 12, 10), H, { t: .012 }); cu.position.set(s * .4, HC - .36, .02); head.add(cu); } });
    if (c.hairStyle === 'spiky') [[0, .5, -.1, 0], [-.2, .42, -.05, .5], [.2, .42, -.05, -.5], [-.1, .4, -.28, .3], [.12, .42, -.26, -.3]].forEach(([x, y, z, rz]) => { const k = part(new THREE.ConeGeometry(.1, .3, 8), H, { t: .012 }); k.position.set(x, HC + y, z); k.rotation.set(-.4, 0, rz); head.add(k); });
    if (c.hairStyle === 'bun') { add(head, part(sphere(.17, 16, 12), H, { t: .014 }), 0, HC + .38, -.24); const rb = add(head, part(new THREE.TorusGeometry(.1, .025, 6, 16), c.trim, { t: .006 }), 0, HC + .32, -.2); rb.rotation.x = 1.1; }
    if (!c.hood) [-.9, -.45, 0, .45, .9].forEach((a, i) => { const l = c.hairStyle === 'wavy' ? part(sphere(.13, 12, 10), H, { t: .014 }) : part(new THREE.ConeGeometry(.1, .3, 8), H, { t: .014 }); if (c.hairStyle === 'wavy') l.scale.set(1, 1.5, .8); l.position.set(Math.sin(Math.PI + a) * .4, HC - .2 - (i % 2) * .04 - (c.hairStyle === 'wavy' ? .08 : 0), Math.cos(Math.PI + a) * .4); l.rotation.set(Math.cos(a) * -.35, 0, Math.PI + Math.sin(a) * .35); head.add(l); });
    if (c.shine) { const sh = new THREE.Mesh(new THREE.TorusGeometry(.405, .022, 6, 40, Math.PI), basic(c.shine)); sh.rotation.x = Math.PI / 2; sh.rotation.z = Math.PI; sh.scale.z = .6; sh.position.y = HC + .23; head.add(sh); }
  }
  const faces = facePair(c.key, c.face), faceMat = new THREE.MeshBasicMaterial({ map: faces[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  add(head, new THREE.Mesh(Sph(HR + .004, 40, 24, Math.PI / 2 - .75, 1.5, Math.PI * .4, Math.PI * .36), faceMat), 0, HC, 0);
  const braid = [];
  if (c.pony) { let par = new THREE.Group(); par.position.set(0, HC + .1, -.4); par.rotation.x = .5; head.add(par);
    for (let i = 0; i < (c.pony.n || 4); i++) { const g = new THREE.Group(); if (i) g.position.set(0, -.11, -.02); par.add(g); const b = part(sphere(.09 - i * .008, 12, 10), H, { t: .014 }); b.scale.set(1, 1.2, 1); g.add(b); braid.push(g); par = g; } }
  const tails = c.cape ? [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .11 * G, .84, -.19 * G); body.add(g); const t = part(new THREE.BoxGeometry(.22, c.cape.len || .5, .03), c.cape.color, { t: .012 }); t.position.y = -(c.cape.len || .5) / 2; g.add(t);
    if (c.cape.trim) { const tt = part(new THREE.BoxGeometry(.22, .035, .035), c.cape.trim, { t: .006 }); tt.position.y = -(c.cape.len || .5); g.add(tt); } return g; }) : [];
  const arms = [-1, 1].map(s => { const sh = new THREE.Group(); sh.rotation.order = 'YXZ'; sh.position.set(s * .25 * G, .83, 0); body.add(sh);
    const up = part(c.bell ? new THREE.CylinderGeometry(.065, .11, .26, 14) : new THREE.CapsuleGeometry(.07 * G, .2, 4, 10), c.sleeve || c.top); up.position.y = -.15; sh.add(up);
    const cuff = part(new THREE.CylinderGeometry(.082 * G, .082 * G, .06, 12), c.trim, { t: .01 }); cuff.position.y = -.27; sh.add(cuff);
    const hand = part(sphere(.085, 12, 10), c.glove || c.skin); hand.scale.set(1, .9, 1.1); hand.position.y = -.34; sh.add(hand); return sh; });
  const R = { root, body, legs, arms, head, HC, HR, braid, tail: [], tails, faceMat, faces, add };
  R.c = c; if (c.extra) c.extra(R);
  root.traverse(o => { if (o.isMesh && !o.userData.outline && o.material !== faceMat && !o.userData.noShadow) o.castShadow = true; });
  return R;
}
const hot = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
function staffOn(arm, wood, len = 1.15) { const st = new THREE.Group(); st.position.set(0, -.33, .04); st.rotation.z = -.68; arm.add(st); const sh = part(new THREE.CylinderGeometry(.028, .034, len, 10), wood, { t: .01 }); sh.position.y = .22; st.add(sh); return st; }
const ARROW = (() => { const g = new THREE.Group(), w = toon(0x8b5a2b), st = toon(0xdde6ee), fe = toon(0xf4f0e8);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .7, 6).rotateX(Math.PI / 2), w), hd = new THREE.Mesh(new THREE.ConeGeometry(.05, .14, 6).rotateX(Math.PI / 2), st); hd.position.z = .4;
  g.add(sh, hd); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.005, .07, .14), fe); f.position.set(0, s * .03, -.3); f.rotation.z = s * .5; g.add(f); } return g; })();
const BONE = (() => { const g = new THREE.Group(), m = toon(0xf2ecdc); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .55, 8).rotateX(Math.PI / 2), m)); for (const z of [-.28, .28]) for (const x of [-.04, .04]) { const k = new THREE.Mesh(sphere(.05, 8, 6), m); k.position.set(x, 0, z); g.add(k); } return g; })();
// ---- Bastion, the Crusader ----
function makeBastion() {
  return chibi({ key: 'bastion', skin: 0xffd8c0, hair: 0xe8c060, shine: 0xfff0b8, hairStyle: 'short', top: 0xc8d0dc, sleeve: 0xb8c2d2, trim: 0xf2d46b, legs: 0x8a94a6, boots: 0xb8c2d2, belt: 0x6b4a2b, glove: 0x8a94a6,
    skirt: { color: 0x3d63b8, h: .26, trim: 0xf2d46b }, face: { brow: '#a0782a', ir: ['#0e2450', '#3d7fe0', '#b8e0ff', '#0a1a3a', '#06122a', 'rgba(220,240,255,.6)'] }, cape: { color: 0x2c4a8c, len: .6, trim: 0xf2d46b },
    extra(R) { const { body, head, arms, HC, HR, add } = R;
      const tab = add(body, part(new THREE.BoxGeometry(.3, .36, .03), R.c.acc ?? 0x3d63b8, { t: .01 }), 0, .7, .19); tab.rotation.x = -.08;
      const em = add(body, part(starGeo(.075, .02), 0xf2d46b, { t: .006, e: 0x4a3000 }), 0, .74, .21);
      [-1, 1].forEach(s => { const pd = add(arms[s > 0 ? 1 : 0], part(Sph(.13, 16, 10, 0, TAU, 0, Math.PI / 2), 0xa9b4c6, { t: .014 }), 0, .01, 0); pd.scale.set(1.15, .8, 1.1); });
      const helm = add(head, part(Sph(HR + .07, 32, 16, 0, TAU, 0, Math.PI * .37), 0xd0d8e4, { t: .018 }), 0, HC + .02, 0);
      const band = add(head, part(new THREE.TorusGeometry(.47, .03, 8, 36), 0xf2d46b, { t: .008 }), 0, HC + .2, 0); band.rotation.x = Math.PI / 2;
      [-1, 1].forEach(s => { const ch = add(head, part(new THREE.BoxGeometry(.06, .24, .2), 0xd0d8e4, { t: .01 }), s * .44, HC - .02, .02); ch.rotation.z = s * .1; });
      let par = new THREE.Group(); par.position.set(0, HC + .5, -.04); head.add(par);
      for (let i = 0; i < 4; i++) { const g = new THREE.Group(); par.add(g); const bend = new THREE.Group(); bend.rotation.x = -.5; g.add(bend); const f = part(sphere(.09 - i * .012, 12, 10), 0xf4f0ea, { t: .01 }); f.scale.set(.8, 1.5, 1); f.position.y = .08; bend.add(f); R.braid.push(g); const nx = new THREE.Group(); nx.position.y = .14; bend.add(nx); par = nx; }
      const sw = new THREE.Group(); sw.position.set(0, -.34, 0); arms[1].add(sw); R.sword = sw;
      const blade = part(new THREE.BoxGeometry(.13, .86, .03), 0xe6eef6, { t: .016, e: 0x1a2232 }); blade.rotation.x = Math.PI / 2; blade.position.z = .54; const tip = part(new THREE.ConeGeometry(.092, .16, 4), 0xe6eef6, { t: .012, e: 0x1a2232 }); tip.rotation.x = Math.PI / 2; tip.scale.set(1, 1, .24); tip.position.z = 1.04; sw.add(tip); sw.add(blade);
      const fuller = new THREE.Mesh(new THREE.BoxGeometry(.035, .7, .036), basic(0x9fb4d0)); fuller.rotation.x = Math.PI / 2; fuller.position.z = .5; sw.add(fuller);
      add(sw, part(new THREE.BoxGeometry(.34, .07, .08), 0xf2d46b, { t: .01 }), 0, 0, .1); add(sw, part(sphere(.04, 8, 6), 0xf2d46b, { t: .006 }), 0, 0, -.06);
      const sg = new THREE.Group(); sg.position.set(-.07, -.28, .1); sg.rotation.set(0, -.35, 0); arms[0].add(sg); R.shield = sg;
      const sd = part(new THREE.CylinderGeometry(.3, .3, .06, 28), R.c.acc ?? 0x3d63b8, { t: .014 }); sd.rotation.z = Math.PI / 2; sg.add(sd);
      const rim = part(new THREE.TorusGeometry(.3, .03, 8, 28), 0xf2d46b, { t: .006 }); rim.rotation.y = Math.PI / 2; sg.add(rim);
      const bs = add(sg, part(starGeo(.13, .03), 0xf2d46b, { t: .006, e: 0x4a3000 }), -.04, 0, 0); bs.rotation.y = -Math.PI / 2;
    } });
}
// ---- Wren, the Ranger ----
function makeWren() {
  return chibi({ key: 'wren', skin: 0xffd8c0, hair: 0x8a5a32, shine: 0xc08a5a, hairStyle: 'short', hood: 1, top: 0x3f7a34, sleeve: 0x356a2c, trim: 0xd9b46a, legs: 0x5a4632, boots: 0x6b4a2b, belt: 0x6b4a2b,
    skirt: { color: 0x3f7a34, h: .24, trim: 0xd9b46a }, face: { brow: '#6a4020', ir: ['#0c2a14', '#3a9a4a', '#c8f4a8', '#08200e', '#061a0a', 'rgba(220,255,200,.6)'] }, cape: { color: 0x2f5f2a, len: .55 },
    extra(R) { const { body, head, arms, HC, HR, add } = R;
      const hood = add(head, part(Sph(HR + .075, 32, 16, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .58), 0x2f5f2a, { t: .02 }), 0, HC + .02, 0);
      const tip = add(head, part(new THREE.ConeGeometry(.16, .4, 12), 0x2f5f2a, { t: .014 }), 0, HC + .2, -.5); tip.rotation.x = -1.9;
      if (R.c.bib) { const bb = add(body, part(new THREE.BoxGeometry(.3, .24, .04), R.c.bib, { t: .01 }), 0, .68, .19); bb.rotation.x = -.08; [-1, 1].forEach(s => { add(body, part(new THREE.BoxGeometry(.05, .24, .03), R.c.bib, { t: .008 }), s * .13, .83, .16).rotation.x = -.4; add(body, part(sphere(.024, 7, 5), 0xf2c14e, { t: .006 }), s * .12, .78, .22); }); }
      const q = new THREE.Group(); q.position.set(.12, .78, -.24); q.rotation.set(-.3, 0, -.5); body.add(q);
      add(q, part(new THREE.CylinderGeometry(.08, .07, .42, 12), 0x7a4a26, { t: .012 }), 0, 0, 0); add(q, part(new THREE.TorusGeometry(.08, .015, 6, 14), 0xd9b46a, { t: .005 }), 0, .2, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) { const a = add(q, part(new THREE.CylinderGeometry(.012, .012, .2, 5), 0x8b5a2b, { t: .004 }), Math.cos(i * 1.6) * .04, .3, Math.sin(i * 1.6) * .04); const f = add(q, part(new THREE.BoxGeometry(.05, .07, .01), i % 2 ? 0xe85a4a : 0xf4f0e8, { t: .004 }), Math.cos(i * 1.6) * .04, .38, Math.sin(i * 1.6) * .04); f.rotation.y = i * 1.6; }
      const bh = new THREE.Group(); bh.position.set(0, -.34, .06); arms[0].add(bh); R.bow = bh; const bi = new THREE.Group(); bi.rotation.y = -Math.PI / 2; bi.position.z = -.45; bh.add(bi);
      const arc = part(new THREE.TorusGeometry(.45, .028, 8, 28, Math.PI * .9), 0x7a4a26, { t: .01 }); arc.rotation.z = -Math.PI * .45; bi.add(arc);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .89, 4), basic(0xf4f0e8)); str.position.x = .45 * Math.cos(Math.PI * .45); bi.add(str);
      const grip = part(new THREE.CylinderGeometry(.035, .035, .12, 8), 0xd9b46a, { t: .006 }); grip.position.x = .45; bi.add(grip);
      [-1, 1].forEach(s => { const br = add(arms[s > 0 ? 1 : 0], part(new THREE.CylinderGeometry(.08, .085, .1, 10), 0x7a4a26, { t: .008 }), 0, -.26, 0); });
    } });
}
// ---- Morrow, the Necromancer ----
function makeMorrow() {
  return chibi({ key: 'morrow', skin: 0xeee2da, hair: 0xd8dcea, shine: 0xffffff, hairStyle: 'wavy', hood: 1, hairLen: .52, top: 0x2c6b5e, sleeve: 0x2c6b5e, trim: 0x7dffa0, legs: 0x1f3e38, boots: 0x1a2a28, bell: true,
    skirt: { color: 0x2c6b5e, h: .5, w: .4, y: .37, trim: 0x7dffa0 }, face: { brow: '#5a6070', ir: ['#06241a', '#22a070', '#b8ffd8', '#04180f', '#031008', 'rgba(200,255,225,.6)'] }, cape: { color: 0x1a3a34, len: .66, trim: 0x7dffa0 },
    extra(R) { const { body, head, arms, HC, HR, add } = R;
      const hood = add(head, part(Sph(HR + .085, 32, 16, Math.PI / 2 + .95, TAU - 1.9, 0, Math.PI * .62), 0x1f3e38, { t: .02 }), 0, HC + .02, 0);
      const col = add(body, part(new THREE.CylinderGeometry(.17, .3, .18, 20), R.c.acc ?? 0x1f3e38, { t: .012 }), 0, .86, 0); col.scale.z = .85;
      const st = staffOn(arms[1], 0x3a2a3a, 1.2); R.staff = st;
      const sk = add(st, part(sphere(.11, 14, 10), 0xeeeadf, { t: .01 }), 0, .9, 0); sk.scale.set(1, .95, 1.05);
      add(st, part(new THREE.BoxGeometry(.13, .05, .1), 0xeeeadf, { t: .006 }), 0, .8, .02);
      const glow = new THREE.Group(); glow.position.set(0, .9, 0); st.add(glow); R.orb = glow;
      for (const x of [-.04, .04]) { const e = new THREE.Mesh(sphere(.022, 8, 6), hot(.5, 2.4, 1.3)); e.position.set(x, .005, .095); glow.add(e); }
      glow.add(glowSprite(0x7dffa0, .5, .55));
      const pr = add(st, part(new THREE.TorusGeometry(.15, .018, 6, 16, Math.PI * 1.2), 0x3a2a3a, { t: .006 }), 0, .9, 0); pr.rotation.z = -.3;
    } });
}
function makeSkel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const bone = 0xeeeadf, add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .09, .3, 0); body.add(g); add(part(new THREE.CapsuleGeometry(.035, .2, 4, 6), bone, { t: .01 }), 0, -.14, 0, g); add(part(sphere(.06, 8, 6), bone, { t: .008 }), 0, -.29, .03, g); return g; });
  add(part(new THREE.TorusGeometry(.1, .03, 6, 14), bone, { t: .008 }), 0, .34, 0).rotation.x = Math.PI / 2;
  add(part(new THREE.CylinderGeometry(.025, .025, .3, 6), bone, { t: .008 }), 0, .5, -.02);
  for (let i = 0; i < 3; i++) { const r = add(part(new THREE.TorusGeometry(.13 - i * .015, .022, 6, 16), bone, { t: .006 }), 0, .48 + i * .07, 0); r.rotation.x = Math.PI / 2; r.scale.y = .8; }
  const head = new THREE.Group(); head.position.y = .78; body.add(head);
  add(part(sphere(.2, 16, 12), bone, { t: .014 }), 0, .02, 0, head); add(part(new THREE.BoxGeometry(.2, .07, .14), bone, { t: .01 }), 0, -.15, .05, head);
  for (const x of [-.075, .075]) { add(new THREE.Mesh(sphere(.055, 10, 8), basic(0x101418)), x, .01, .16, head); add(new THREE.Mesh(sphere(.022, 6, 6), hot(.5, 2.4, 1.3)), x, .01, .2, head); }
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .15, .6, 0); body.add(g); add(part(new THREE.CapsuleGeometry(.03, .2, 4, 6), bone, { t: .008 }), 0, -.13, 0, g); return g; });
  const sw = add(part(new THREE.BoxGeometry(.04, .34, .015), 0x9a8a7a, { t: .008 }), 0, -.3, .15, arms[1]); sw.rotation.x = Math.PI / 2;
  root.traverse(o => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  return { root, body, legs, arms, head };
}

// ---- Ruck, the Berserker ----
function makeRuck() {
  return chibi({ key: 'ruck', skin: 0xf0c8a0, hair: 0xd8642a, hairStyle: 'none', top: 0xa8322a, sleeve: 0xf0c8a0, trim: 0xffb36b, legs: 0x5a3a2a, boots: 0x4a3022, belt: 0x4a3022, girth: 1.15,
    skirt: { color: 0x7a2a22, h: .24, trim: 0x4a3022 }, face: { brow: '#a04a1a', ir: ['#3a1a04', '#c86a1a', '#ffd080', '#2a1002', '#1a0a00', 'rgba(255,230,180,.6)'] },
    extra(R) { const { body, head, arms, HC, HR, add } = R;
      add(head, part(Sph(HR + .06, 32, 16, 0, TAU, 0, Math.PI * .4), 0xb8c0cc, { t: .018 }), 0, HC + .02, 0);
      const bd = add(head, part(new THREE.TorusGeometry(.48, .035, 8, 36), 0x7a5a3a, { t: .008 }), 0, HC + .2, 0); bd.rotation.x = Math.PI / 2;
      [-1, 1].forEach(s => { const h1 = add(head, part(new THREE.ConeGeometry(.09, .28, 12), 0xf2e6cc, { t: .01 }), s * .5, HC + .3, 0); h1.rotation.z = -s * 1.1; const h2 = add(head, part(new THREE.ConeGeometry(.05, .2, 10), 0xf2e6cc, { t: .008 }), s * .66, HC + .48, 0); h2.rotation.z = -s * .2; });
      [-1, 1].forEach(s => add(head, part(sphere(1, 12, 10), R.c.hair, { t: .012 }), s * .36, HC - .05, .14).scale.set(.09, .2, .12));
      const beard = add(head, part(sphere(1, 18, 14), R.c.hair, { t: .016 }), 0, HC - .3, .25); beard.scale.set(.3, .2, .2);
      [-1, 1].forEach(s => { const m = add(head, part(sphere(1, 12, 10), R.c.hair, { t: .01 }), s * .1, HC - .15, .41); m.scale.set(.1, .045, .05); m.rotation.z = s * -.3; });
      let par = new THREE.Group(); par.position.set(0, HC - .45, .3); head.add(par);
      for (let i = 0; i < 3; i++) { const g = new THREE.Group(); if (i) g.position.y = -.09; par.add(g); g.add(part(sphere(.065 - i * .01, 10, 8), R.c.hair, { t: .01 })); R.braid.push(g); par = g; }
      const ring1 = part(new THREE.TorusGeometry(.035, .012, 6, 12), 0xffb36b, { t: .004 }); ring1.rotation.x = Math.PI / 2; ring1.position.y = -.04; par.add(ring1);
      const fur = add(body, part(new THREE.TorusGeometry(.24, .09, 10, 22), 0x7a5a3a, { t: .016 }), 0, .88, 0); fur.rotation.x = Math.PI / 2; fur.scale.set(1.1, .9, 1);
      const strap = add(body, part(new THREE.BoxGeometry(.06, .52, .03), 0x4a3022, { t: .008 }), .02, .72, .2); strap.rotation.z = .6;
      [-1, 1].forEach(s => add(arms[s > 0 ? 1 : 0], part(new THREE.CylinderGeometry(.09, .09, .12, 10), 0xa8322a, { t: .008 }), 0, -.24, 0));
      const pg = new THREE.Group(); pg.position.set(0, -.34, 0); pg.rotation.x = Math.PI / 2; arms[1].add(pg); R.pan = pg;
      add(pg, part(new THREE.CylinderGeometry(.028, .03, .36, 8), 0x5a3a2a, { t: .008 }), 0, .16, 0);
      const pan = add(pg, part(new THREE.CylinderGeometry(.27, .24, .06, 24), 0x34343e, { t: .014 }), 0, .56, 0); pan.rotation.x = Math.PI / 2;
      const inner = add(pg, new THREE.Mesh(new THREE.CircleGeometry(.23, 24), toon(0x5a5a66)), 0, .56, -.032); inner.rotation.x = Math.PI / 2; inner.rotation.y = Math.PI;
      const rim = add(pg, part(new THREE.TorusGeometry(.27, .02, 6, 24), 0x4a4a56, { t: .004 }), 0, .56, .03);
    } });
}
// ---- Halo, the Cleric ----
function makeHalo() {
  return chibi({ key: 'halo', skin: 0xffdcc6, hair: 0xe0a84a, shine: 0xffe6a0, hairStyle: 'bun', top: 0xe2d8bc, sleeve: 0xe2d8bc, trim: 0xd9a830, legs: 0xc8bc9a, boots: 0x8a6a3a, bell: true,
    skirt: { color: 0xe2d8bc, h: .5, w: .4, y: .37, trim: 0x4a78c8 }, face: { brow: '#b09040', ir: ['#3a2400', '#c88a18', '#ffe9a0', '#2a1800', '#1a1000', 'rgba(255,245,200,.6)'] }, cape: { color: 0x4a78c8, len: .6, trim: 0xd9a830 },
    extra(R) { const { body, head, arms, HC, add } = R;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(.28, .028, 8, 36), hot(1.9, 1.5, .5)); halo.rotation.x = Math.PI / 2 - .25; halo.position.set(0, HC + .58, -.12); head.add(halo); R.halo = halo; halo.userData.noShadow = true;
      const cir = add(head, part(new THREE.TorusGeometry(.455, .02, 6, 36), 0xe0b84a, { t: .005 }), 0, HC + .12, 0); cir.rotation.x = Math.PI / 2 - .1;
      add(head, part(new THREE.OctahedronGeometry(.045), 0x8fd8ff, { t: .005 }), 0, HC + .16, .45);
      [-1, 1].forEach(s => { const st = add(body, part(new THREE.BoxGeometry(.075, .5, .02), R.c.stole ?? 0x4a78c8, { t: .006 }), s * .08, .55, .25); st.rotation.set(-.28, 0, s * .06); add(body, part(starGeo(.035, .012), 0xd9a830, { t: .004 }), s * .085, .38, .31); });
      const sc = staffOn(arms[1], 0xe0b84a, 1.0); R.staff = sc; const sun = new THREE.Group(); sun.position.y = .78; sc.add(sun); R.orb = sun;
      sun.add(new THREE.Mesh(sphere(.075, 12, 10), hot(1.8, 1.4, .6))); sun.add(glowSprite(0xffe08a, .38, .45));
      for (let i = 0; i < 8; i++) { const r = part(new THREE.ConeGeometry(.025, .1, 6), 0xe0b84a, { t: .004 }); const a = i / 8 * TAU; r.position.set(Math.cos(a) * .13, Math.sin(a) * .13, 0); r.rotation.z = a - Math.PI / 2; sun.add(r); }
    } });
}
// ---- Piper, the Bard ----
function makePiper() {
  return chibi({ key: 'piper', skin: 0xffd8c0, hair: 0x5a2a7a, shine: 0x9a6ac0, hairStyle: 'wavy', pony: { n: 4 }, top: 0xc43f8e, sleeve: 0xc43f8e, trim: 0xffd27a, legs: 0x3a2a4a, boots: 0x5a3a2a, belt: 0x5a3a2a,
    skirt: { color: 0x9a2f6e, h: .26, trim: 0xffd27a }, face: { brow: '#4a2060', ir: ['#3a0a28', '#d04a9a', '#ffc8e6', '#2a0418', '#1a020e', 'rgba(255,220,240,.6)'] }, cape: { color: 0x7a1f5a, len: .48, trim: 0xffd27a },
    extra(R) { const { body, head, HC, add } = R;
      const ber = add(head, part(sphere(1, 24, 14), 0x7a1f5a, { t: .016 }), .05, HC + .36, -.02); ber.scale.set(.48, .16, .46); ber.rotation.z = -.25;
      add(head, part(sphere(.04, 8, 6), 0xffd27a, { t: .006 }), .1, HC + .52, -.02);
      const fe = add(head, part(new THREE.ConeGeometry(.05, .5, 8), 0xffd27a, { t: .008 }), .32, HC + .55, -.1); fe.rotation.set(-.3, 0, -.9); fe.scale.z = .3;
      const ruf = add(body, part(new THREE.TorusGeometry(.17, .06, 8, 20), 0xf8f0f4, { t: .01 }), 0, .9, 0); ruf.rotation.x = Math.PI / 2;
      const lu = new THREE.Group(); lu.position.set(.02, .66, .3); lu.rotation.set(.2, .1, .75); body.add(lu); R.lute = lu;
      const bod = part(sphere(.2, 18, 14), 0xc08040, { t: .012 }); bod.scale.set(1, 1.2, .42); lu.add(bod);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(.055, 16), basic(0x2a1408)); hole.position.set(0, .05, .086); lu.add(hole);
      add(lu, part(new THREE.BoxGeometry(.06, .42, .04), 0x6a3a1a, { t: .008 }), 0, .42, .03); const hd = add(lu, part(new THREE.BoxGeometry(.08, .12, .05), 0x6a3a1a, { t: .008 }), 0, .66, .0); hd.rotation.x = -.4;
      const strs = new THREE.Mesh(new THREE.BoxGeometry(.03, .6, .005), basic(0xf4e8c8)); strs.position.set(0, .3, .09); lu.add(strs);
    } });
}
// ---- the Goose ----
function makeGoose(mini) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const W = 0xf6f4ee, O = 0xf29a2e, add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  const hip = new THREE.Group(); hip.position.y = .3; body.add(hip);
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.x = s * .12; hip.add(g); add(part(new THREE.CylinderGeometry(.025, .025, .26, 6), O, { t: .008 }), 0, -.12, 0, g); const ft = add(part(new THREE.ConeGeometry(.09, .16, 3), O, { t: .008 }), 0, -.26, .06, g); ft.rotation.x = Math.PI / 2; ft.scale.y = .5; return g; });
  const bd = add(part(sphere(.34, 24, 18), W, { t: .02 }), 0, .52, -.04); bd.scale.set(1, .85, 1.3);
  const tl = add(part(new THREE.ConeGeometry(.14, .28, 10), W, { t: .012 }), 0, .62, -.48); tl.rotation.x = -2.1;
  const neck = new THREE.Group(); neck.position.set(0, .7, .26); body.add(neck);
  const n1 = add(part(new THREE.CapsuleGeometry(.1, .28, 6, 12), W, { t: .014 }), 0, .18, 0, neck); n1.rotation.x = .25;
  const head = new THREE.Group(); head.position.set(0, .4, .08); neck.add(head);
  add(part(sphere(.16, 18, 14), W, { t: .014 }), 0, 0, 0, head); add(part(sphere(.07, 10, 8), O, { t: .01 }), 0, .01, .17, head).scale.set(1, .7, 1);
  const bk = add(part(new THREE.ConeGeometry(.07, .2, 10), O, { t: .01 }), 0, -.02, .28, head); bk.rotation.x = Math.PI / 2; bk.scale.set(1, 1, .7);
  for (const s of [-1, 1]) { add(new THREE.Mesh(sphere(.035, 10, 8), basic(0x141018)), s * .1, .05, .1, head); add(new THREE.Mesh(sphere(.012, 6, 6), basic(0xffffff)), s * .11, .065, .125, head); }
  const sc = add(part(new THREE.TorusGeometry(.12, .045, 8, 18), mini ? 0xf2c14e : 0x3d63b8, { t: .008 }), 0, .08, .02, neck); sc.rotation.x = Math.PI / 2 + .3;
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.position.set(s * .3, .62, -.02); body.add(g); const w = part(sphere(1, 14, 10), 0xe8e4da, { t: .012 }); w.scale.set(.07, .2, .3); w.position.set(s * .02, -.08, -.08); w.rotation.x = .4; g.add(w); return g; });
  const braid = [new THREE.Group()]; tl.add(braid[0]);
  root.traverse(o => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  const P = { root, body, legs, arms, head, neck, braid, tail: [], tails: [], faceMat: null, faces: null };
  return P;
}
function lordFace(mad) {
  return canvasTex(512, 256, (x) => {
    const K = 1.39; x.lineCap = 'round';
    if (mad) for (const s of [-1, 1]) { const cx = 256 + s * 150, g = x.createRadialGradient(cx, 150, 0, cx, 150, 50); g.addColorStop(0, 'rgba(230,60,60,.6)'); g.addColorStop(1, 'rgba(230,60,60,0)'); x.fillStyle = g; x.fillRect(cx - 80, 90, 160, 120); }
    for (const s of [-1, 1]) { const cx = 256 + s * 123, cy = 92;
      x.strokeStyle = '#5a5060'; x.lineWidth = 16; x.beginPath(); x.moveTo(cx - s * 58, cy - (mad ? 70 : 52)); x.lineTo(cx + s * 52, cy - (mad ? 30 : 40)); x.stroke();
      x.fillStyle = '#1a1220'; x.beginPath(); x.ellipse(cx, cy, 11 * K, 14, 0, 0, TAU); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 4, cy - 5, 4, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(120,70,70,.55)'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy + 22, 18 * K, 8, 0, Math.PI * .15, Math.PI * .85); x.stroke(); }
    x.fillStyle = '#e0a890'; x.beginPath(); x.ellipse(256, 150, 20 * K, 18, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(150,80,70,.6)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#6e6470'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256, 172); x.quadraticCurveTo(256 + s * 60, 160, 256 + s * 92, 186); x.quadraticCurveTo(256 + s * 70, 182, 256 + s * 60, 194); x.quadraticCurveTo(256 + s * 30, 186, 256, 182); x.fill(); }
    x.strokeStyle = '#3a1820'; x.lineWidth = 6; x.beginPath(); x.ellipse(256, 222, 26, mad ? 16 : 10, 0, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
  });
}
const LORD_FACE = lordFace(false), LORD_MAD = lordFace(true);
const paperTex = canvasTex(64, 84, (x) => { x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, 64, 84); x.fillStyle = '#b8ad98'; for (let y = 20; y < 74; y += 8) x.fillRect(8, y, 40 + (y % 16 ? 8 : 0), 2); x.fillStyle = '#c8323a'; x.font = 'bold 13px sans-serif'; x.fillText('DUE', 8, 15); x.strokeStyle = '#c8323a'; x.lineWidth = 3; x.beginPath(); x.arc(46, 64, 11, 0, TAU); x.stroke(); });
const PAPER = new THREE.PlaneGeometry(.5, .66), paperMat = new THREE.MeshLambertMaterial({ map: paperTex, side: THREE.DoubleSide });
const KEY = (() => { const g = new THREE.Group(), m = toon(0xf2c14e, 0x3a2600);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.13, .04, 8, 18), m), shaft = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .42), m), t1 = new THREE.Mesh(new THREE.BoxGeometry(.12, .05, .05), m), t2 = t1.clone();
  ring.position.z = -.25; ring.rotation.x = Math.PI / 2; shaft.position.z = .04; t1.position.set(.07, 0, .2); t2.position.set(.07, 0, .1); g.add(ring, shaft, t1, t2);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.sharedGeo = o.userData.sharedMat = true; } }); return g; })();
function makeLandlord() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const suit = new THREE.MeshToonMaterial({ color: 0x45355a, gradientMap: grad }), vest = new THREE.MeshToonMaterial({ color: 0x9a3040, gradientMap: grad });
  const skinGrad = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 3, 1); skinGrad.needsUpdate = true;
  const skin = new THREE.MeshToonMaterial({ color: 0xf0d2b4, gradientMap: skinGrad }), dark = 0x221c2a, gold = 0xf2c14e;
  const add = (par, m, x, y, z) => { m.position.set(x, y, z); par.add(m); return m; };
  [-1, 1].forEach(s => { add(body, part(new THREE.CapsuleGeometry(.1, .4, 4, 10), dark), s * .22, .35, 0); add(body, part(sphere(.15, 14, 10), 0x15101a), s * .22, .08, .08).scale.set(1, .6, 1.5); });
  add(body, part(sphere(.66, 28, 20), 0, { mat: suit, t: .03 }), 0, 1.05, 0).scale.set(1, 1.02, .88);
  add(body, part(sphere(.5, 24, 18), 0, { mat: vest, t: .02 }), 0, 1.02, .28).scale.set(.62, .95, .58);
  [1.3, 1.08, .86].forEach(y => add(body, part(sphere(.045, 10, 8), gold, { t: .01, e: 0x3a2600 }), 0, y, .58));
  add(body, part(new THREE.TorusGeometry(.2, .018, 6, 18, Math.PI), gold, { t: .008 }), .2, 1.0, .5).rotation.set(-.4, .5, Math.PI);
  [-1, 1].forEach(s => { const l = add(body, part(new THREE.BoxGeometry(.12, .62, .06), 0, { mat: suit, t: .012 }), s * .24, 1.22, .5); l.rotation.set(-.25, 0, s * -.35); });
  const arms = [-1, 1].map(s => { const sh = new THREE.Group(); sh.rotation.order = 'YXZ'; sh.position.set(s * .62, 1.42, 0); body.add(sh);
    add(sh, part(new THREE.CapsuleGeometry(.13, .32, 4, 10), 0, { mat: suit }), 0, -.24, 0); add(sh, part(new THREE.CylinderGeometry(.15, .15, .08, 12), 0xf0ead8, { t: .01 }), 0, -.46, 0);
    add(sh, part(sphere(.13, 12, 10), 0, { mat: skin }), 0, -.56, 0); return sh; });
  const book = new THREE.Group(); book.position.set(0, -.62, .14); arms[1].add(book);
  add(book, part(new THREE.BoxGeometry(.5, .62, .14), 0x6b4a2b, { t: .02 }), 0, 0, 0); add(book, part(new THREE.BoxGeometry(.46, .58, .12), 0xf2ead6, { t: 0 }), .03, 0, 0);
  add(book, part(new THREE.BoxGeometry(.06, .62, .15), gold, { t: 0 }), -.24, 0, 0);
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head); const HR = .5, HC = .46;
  add(head, part(sphere(HR, 32, 24), 0, { mat: skin }), 0, HC, 0);
  const faceMat = new THREE.MeshBasicMaterial({ map: LORD_FACE, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  add(head, new THREE.Mesh(Sph(HR + .004, 40, 24, Math.PI / 2 - .75, 1.5, Math.PI * .4, Math.PI * .36), faceMat), 0, HC, 0);
  [-1, 1].forEach(s => add(head, part(sphere(1, 12, 10), 0x8a8090, { t: .012 }), s * .44, HC - .05, .05).scale.set(.09, .2, .14));
  const mono = add(head, part(new THREE.TorusGeometry(.105, .02, 8, 24), gold, { t: .008, e: 0x3a2600 }), .176, HC - .038, .48); mono.rotation.y = .36;
  add(head, new THREE.Mesh(new THREE.CircleGeometry(.1, 20), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: .25 })), .176, HC - .038, .478).rotation.y = .36;
  const hat = new THREE.Group(); hat.position.set(0, HC + .4, -.02); hat.rotation.z = -.08; head.add(hat);
  add(hat, part(new THREE.CylinderGeometry(.66, .66, .06, 32), dark, { t: .02 }), 0, 0, 0); add(hat, part(new THREE.CylinderGeometry(.4, .44, .76, 28), dark, { t: .025 }), 0, .4, 0);
  add(hat, part(new THREE.CylinderGeometry(.445, .445, .14, 28), 0x9a3040, { t: 0 }), 0, .1, 0);
  root.traverse(o => { if (o.isMesh && !o.userData.outline && o.material !== faceMat) o.castShadow = true; });
  return { root, body, arms, head, hat, book, faceMat, mats: [suit, vest] };
}
const BIGCOIN = new THREE.CylinderGeometry(.22, .22, .06, 18).rotateX(Math.PI / 2);
function makeGary() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wood = new THREE.MeshToonMaterial({ color: 0x9a5a2e, gradientMap: grad }), wood2 = new THREE.MeshToonMaterial({ color: 0x7a4422, gradientMap: grad }), gold = 0xf2c14e, add = (par, m, x, y, z) => { m.position.set(x, y, z); par.add(m); return m; };
  const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => { const g = new THREE.Group(); g.position.set(sx * .58, .32, sz * .36); body.add(g); add(g, part(new THREE.CapsuleGeometry(.09, .16, 4, 8), 0x3a2418, { t: .014 }), 0, -.12, 0); add(g, part(sphere(.13, 10, 8), 0x2a1a12, { t: .012 }), 0, -.27, .05).scale.set(1, .6, 1.3); return g; });
  const box = add(body, part(new THREE.BoxGeometry(1.6, .82, 1.06), 0, { mat: wood, t: .03 }), 0, .72, 0);
  for (const y of [.42, 1.02]) add(body, part(new THREE.BoxGeometry(1.66, .08, 1.12), 0, { mat: wood2, t: .01 }), 0, y, 0);
  for (const x of [-.62, .62]) add(body, part(new THREE.BoxGeometry(.12, .84, 1.12), gold, { t: .012, e: 0x2a1a00 }), x, .72, 0);
  for (const [x, z] of [[-.8, .53], [.8, .53], [-.8, -.53], [.8, -.53]]) add(body, part(new THREE.BoxGeometry(.1, .86, .1), gold, { t: .008, e: 0x2a1a00 }), x, .72, z);
  // mouth: dark inside, tongue, lower teeth
  add(body, new THREE.Mesh(new THREE.BoxGeometry(1.5, .04, .96), basic(0x2a0a14)), 0, 1.12, 0);
  // a long tongue that hangs over the front, and teeth big enough to count from across the room
  const tongue = new THREE.Group(); tongue.position.set(.12, 1.14, .12); body.add(tongue); add(tongue, part(sphere(1, 16, 10), 0xe04a62, { t: .016 }), 0, 0, .18).scale.set(.32, .09, .5); add(tongue, part(sphere(1, 16, 10), 0xe04a62, { t: .016 }), 0, -.2, .56).scale.set(.29, .32, .09); add(tongue, part(sphere(1, 14, 9), 0xe04a62, { t: .016 }), .03, -.46, .6).scale.set(.23, .2, .08); add(tongue, new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .02), basic(0xa82a44)), 0, -.24, .655);
  for (let i = 0; i < 7; i++) { const t = add(body, part(new THREE.ConeGeometry(.105, .27, 5), 0xfff6e6, { t: .014 }), -.63 + i * .21, 1.22, .47); }
  // lid on a hinge at the back
  const lid = new THREE.Group(); lid.position.set(0, 1.14, -.53); body.add(lid);
  const top2 = part(new THREE.CylinderGeometry(.53, .53, 1.6, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0, { mat: wood, t: .03 }); top2.position.set(0, 0, .53); lid.add(top2);
  for (const x of [-.62, .62]) { const b = part(new THREE.CylinderGeometry(.56, .56, .12, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), gold, { t: .01, e: 0x2a1a00 }); b.position.set(x, 0, .53); lid.add(b); }
  for (let i = 0; i < 7; i++) { const t = add(lid, part(new THREE.ConeGeometry(.105, .27, 5), 0xfff6e6, { t: .014 }), -.63 + i * .21, -.1, 1.0); t.rotation.x = Math.PI; }
  const plate = add(lid, part(new THREE.BoxGeometry(.32, .34, .06), gold, { t: .012, e: 0x2a1a00 }), 0, .02, 1.08);
  add(plate, new THREE.Mesh(new THREE.CircleGeometry(.05, 12), basic(0x1a0c06)), 0, .04, .035); add(plate, new THREE.Mesh(new THREE.PlaneGeometry(.04, .1), basic(0x1a0c06)), 0, -.04, .035);
  // eyes on the lid, with angry brows
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, .3) }), eyes = [];
  for (const s of [-1, 1]) { const e = add(lid, new THREE.Mesh(sphere(.17, 14, 10), eyeMat), s * .36, .3, .92); e.scale.set(1, .75, .5); eyes.push(e);
    add(e, new THREE.Mesh(sphere(.085, 10, 8), basic(0x140a04)), 0, -.01, .13).scale.set(.7, 1.2, .5);
    const br = add(lid, part(new THREE.BoxGeometry(.36, .1, .1), 0x3a2418, { t: .012 }), s * .36, .47, .88); br.rotation.z = s * .35; }
  add(lid, new THREE.Mesh(new THREE.BoxGeometry(1.56, .04, 1.02), basic(0x4a1828)), 0, -.02, .53);
  for (const s of [-1, 1]) { const ie = add(lid, new THREE.Mesh(sphere(.11, 14, 10), eyeMat), s * .3, -.05, .62); ie.scale.set(1.1, .35, .7); eyes.push(ie); add(ie, new THREE.Mesh(sphere(.05, 10, 8), basic(0x140a04)), 0, -.09, .02).scale.set(1.2, .5, 1.6); }
  const glow = glowSprite(0xffd27a, 1.3, .35); glow.position.set(0, 1.2, .1); body.add(glow);
  root.traverse(o => { if (o.isMesh && !o.userData.outline && o.material !== eyeMat) o.castShadow = true; });
  return { root, body, lid, legs, eyes, eyeMat, glow, tongue, mats: [wood, wood2] };
}
// ---------- monster models for the sprite studio (the canvas game's monsters, in the 3D style) ----------
// Colours follow the canvas game's own drawn monsters. Each maker returns the parts the studio poses.
const tm = c => toon(c), M3 = (geo, c, o) => part(geo, c, o);
function makeBat() {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = .55; root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  const b = add(M3(sphere(.3, 24, 18), 0x55397f, { t: .02 }), 0, 0, 0); b.scale.set(1, .95, .9);
  [-1, 1].forEach(s => { const e = add(M3(new THREE.ConeGeometry(.09, .22, 8), 0x55397f, { t: .012 }), s * .15, .3, 0); e.rotation.z = -s * .35;
    add(new THREE.Mesh(sphere(.06, 10, 8), hot(1.6, .25, .4)), s * .11, .05, .26); add(M3(new THREE.ConeGeometry(.025, .07, 6), 0xf4f0ea, { t: .004 }), s * .05, -.12, .26).rotation.x = Math.PI; });
  const wing = new THREE.Shape(); wing.moveTo(0, .1); wing.lineTo(.75, .32); wing.lineTo(.62, .02); wing.lineTo(.5, .1); wing.lineTo(.42, -.12); wing.lineTo(.28, -.02); wing.lineTo(.12, -.18); wing.lineTo(0, -.08);
  const wings = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .2, .05, -.05); body.add(g); const w = part(new THREE.ShapeGeometry(wing), 0, { mat: toon(0x6b4b9a, 0, THREE.DoubleSide), t: 0 }); w.scale.x = s; g.add(w);
    const ol = new THREE.Mesh(new THREE.ShapeGeometry(wing), new THREE.MeshBasicMaterial({ color: 0x1f1429, side: THREE.DoubleSide })); ol.scale.set(s * 1.06, 1.08, 1); ol.position.z = -.01; g.add(ol); return g; });
  return { root, body, wings };
}
function makeGob() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .1, .28, 0); body.add(g); add(M3(new THREE.CapsuleGeometry(.06, .12, 4, 8), 0x5a8a3f, { t: .012 }), 0, -.1, 0, g); add(M3(sphere(.08, 10, 8), 0x4a3022, { t: .01 }), 0, -.24, .03, g).scale.set(1, .7, 1.3); return g; });
  const t = add(M3(new THREE.CapsuleGeometry(.17, .16, 6, 12), 0x7a5a33, { t: .016 }), 0, .45, 0); t.scale.z = .85;
  add(M3(new THREE.CylinderGeometry(.18, .18, .05, 16), 0x4a3022, { t: .008 }), 0, .38, 0);
  const head = new THREE.Group(); head.position.y = .78; body.add(head);
  add(M3(sphere(.27, 24, 18), 0x6aa84f, { t: .018 }), 0, 0, 0, head);
  [-1, 1].forEach(s => { const e = add(M3(new THREE.ConeGeometry(.08, .42, 8), 0x6aa84f, { t: .012 }), s * .32, .08, -.02, head); e.rotation.z = -s * 1.2;
    add(new THREE.Mesh(sphere(.06, 10, 8), basic(0xf2c14e)), s * .1, .03, .23, head); add(new THREE.Mesh(sphere(.028, 8, 6), basic(0x1a1020)), s * .1, .03, .28, head); });
  add(new THREE.Mesh(new THREE.BoxGeometry(.14, .025, .02), basic(0x2a1f33)), 0, -.1, .26, head);
  add(M3(new THREE.ConeGeometry(.05, .14, 8), 0x5a8a3f, { t: .008 }), 0, -.02, .28, head).rotation.x = Math.PI / 2;
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .2, .56, 0); body.add(g); add(M3(new THREE.CapsuleGeometry(.05, .14, 4, 8), 0x6aa84f, { t: .01 }), 0, -.11, 0, g); return g; });
  const bow = new THREE.Group(); bow.position.set(0, -.22, .08); arms[0].add(bow);
  const arc = part(new THREE.TorusGeometry(.3, .025, 6, 20, Math.PI * .9), 0xc9a26b, { t: .008 }); arc.rotation.set(0, Math.PI / 2, Math.PI / 2 + Math.PI * .05); bow.add(arc);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .58, 4), basic(0xefe6d6)); bow.add(str); str.position.z = -.0;
  return { root, body, legs, arms, head, bow };
}
function makeMole() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  const b = add(M3(sphere(.46, 28, 20), 0x8a6a45, { t: .024 }), 0, .44, 0); b.scale.set(1, .92, .95);
  add(M3(sphere(.3, 20, 14), 0xb38d63, { t: .014 }), 0, .34, .2).scale.set(1, 1, .7);
  add(M3(sphere(.09, 12, 10), 0xf29ab0, { t: .012 }), 0, .5, .44);
  [-1, 1].forEach(s => { const e = add(new THREE.Mesh(new THREE.BoxGeometry(.11, .025, .02), basic(0x1a1020)), s * .14, .62, .4); e.rotation.z = s * .15; });
  const paws = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .38, .3, .2); body.add(g); add(M3(sphere(.1, 10, 8), 0xb38d63, { t: .01 }), 0, 0, 0, g);
    for (const o of [-.06, 0, .06]) { const c = add(M3(new THREE.ConeGeometry(.025, .14, 6), 0xe8e2c8, { t: .005 }), s * .07, -.03 + o * .5, .06 + o, g); c.rotation.set(Math.PI / 2, 0, -s * .5); } return g; });
  const feet = [-1, 1].map(s => add(M3(sphere(.09, 10, 8), 0x6b5032, { t: .01 }), s * .2, .05, .1));
  return { root, body, paws, feet };
}
function makeAcolyte() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  add(M3(new THREE.CylinderGeometry(.16, .4, .82, 20), 0x7a2f3a, { t: .02 }), 0, .41, 0);
  add(M3(new THREE.TorusGeometry(.4, .03, 6, 24), 0x5e2430, { t: .006 }), 0, .02, 0).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.y = .98; body.add(head);
  add(M3(sphere(.27, 24, 18), 0x5e2430, { t: .018 }), 0, 0, 0, head);
  add(new THREE.Mesh(new THREE.CircleGeometry(.17, 24), basic(0x140e19)), 0, -.02, .262, head);
  [-1, 1].forEach(s => add(new THREE.Mesh(sphere(.032, 8, 6), hot(1.6, 1.3, .4)), s * .065, 0, .27, head));
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .2, .74, 0); body.add(g); const sl = add(M3(new THREE.CylinderGeometry(.06, .1, .3, 10), 0x7a2f3a, { t: .01 }), 0, -.14, 0, g); return g; });
  add(M3(new THREE.CylinderGeometry(.05, .05, .26, 12), 0xefe6d6, { t: .008 }), 0, .38, -.02, head);
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .6, .18), toneMapped: false });
  const flame = add(new THREE.Mesh(new THREE.ConeGeometry(.06, .18, 10), flameMat), 0, .6, -.02, head);
  const core = add(new THREE.Mesh(sphere(.035, 8, 6), basic(0xfff3c4)), 0, .55, .02, head);
  return { root, body, head, arms, flame, flameMat };
}
function makeMimic() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  const base = add(M3(Sph(.55, 28, 14, 0, TAU, Math.PI / 2, Math.PI / 2), 0xa07d1e, { t: .02 }), 0, .2, 0); base.scale.set(1, .4, .8);
  add(new THREE.Mesh(Sph(.5, 24, 12), basic(0x2a0f14)), 0, .2, 0).scale.set(.95, .12, .72);
  const lid = new THREE.Group(); lid.position.set(0, .2, -.38); body.add(lid);
  const top = add(M3(Sph(.55, 28, 14, 0, TAU, 0, Math.PI / 2), 0xa07d1e, { t: .02 }), 0, 0, .38, lid); top.scale.set(1, .55, .8);
  const C = [[-.25, .27, .3], [0, .35, .4], [.25, .27, .32], [-.13, .36, .6], [.15, .35, .58], [0, .4, .2], [-.36, .16, .62], [.36, .16, .6], [-.4, .2, .3], [.4, .2, .28], [-.08, .3, .76], [.2, .26, .74], [0, .44, .45]];
  for (const [x, y, z] of C) { const c = add(M3(new THREE.CylinderGeometry(.12, .12, .05, 18), 0xf2c14e, { t: .01, e: 0x2a1a00 }), x, y, z, lid); c.rotation.set(-.5 + x * .8 + (z - .4), 0, x * .9); }
  for (const [x, z] of [[-.5, .3], [.52, .1], [-.35, .55], [.42, .5]]) { const c = add(M3(new THREE.CylinderGeometry(.1, .1, .04, 16), 0xf2c14e, { t: .008, e: 0x2a1a00 }), x, .03, z); c.rotation.set(.1, 0, x * .3); }
  for (let i = -3; i <= 3; i++) { add(M3(new THREE.ConeGeometry(.04, .1, 6), 0xefe6d6, { t: .004 }), i * .1, -.04, .78, lid).rotation.x = Math.PI;
    add(M3(new THREE.ConeGeometry(.035, .08, 6), 0xefe6d6, { t: .004 }), i * .1 + .05, .26, .38); }
  const eyes = [-1, 1].map(s => add(new THREE.Mesh(sphere(.06, 10, 8), hot(1.6, .3, .45)), s * .16, .2, .78, lid));
  return { root, body, lid, eyes };
}
function makeGhost() {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = .2; root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; };
  add(M3(sphere(.34, 24, 18), 0xbfe8ff, { t: .02 }), 0, .62, 0);
  const g = new THREE.CylinderGeometry(.34, .44, .62, 24, 4, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -.3) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + Math.sin(a * 6) * .06); } g.computeVertexNormals();
  add(part(g, 0, { mat: toon(0xbfe8ff, 0, THREE.DoubleSide), t: .02 }), 0, .32, 0);
  [-1, 1].forEach(s => { add(new THREE.Mesh(sphere(.06, 10, 8), basic(0x1a2a3a)), s * .12, .66, .3).scale.set(1, 1.4, .6); add(M3(sphere(.08, 10, 8), 0xbfe8ff, { t: .01 }), s * .36, .38, .06); });
  add(new THREE.Mesh(sphere(.04, 8, 6), basic(0x1a2a3a)), 0, .52, .32).scale.set(1.2, .8, .6);
  return { root, body };
}
// One row of six frames per monster: walk 0-3, wind-up or tell, attack. All face right in a 3/4 view.

// ---- additions for the game: the empty armour, tiered armour pieces, skin extras, wearer accessories, loot ----
// userData.zone: which slot recolours a mesh (1 helm, 2 chest, 3 boots, 4 gauntlets, 5 skin extra).
// userData.req: the tier from which the piece shows (for zone 5, the extra's number).
const put = (par, m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
const piece = (m, zone, req) => { m.userData.zone = zone; m.userData.req = req; return m; };
const STEEL = 0xaab2c0;
export const EXTRAS = ['bucket', 'halo', 'crown', 'plume', 'keys'];
function armourPieces(P, goose, worn) {
  const { head, body, arms, legs } = P, hy = goose ? .02 : P.HC ?? .41, k = goose ? .4 : (P.hk || 1) * 1.02, hp = new THREE.Group(); hp.position.y = hy; hp.scale.setScalar(k); head.add(hp);
  const H = (req, m, x, y, z, a, b, c) => put(hp, piece(m, 1, req), x, y, z, a, b, c), hatY = P.hatY || 0;
  // the armour itself, always there once somebody is inside it (shown from tier .25, which only a worn suit has)
  if (worn) { const A1 = 0x8d86a6, A2 = 0x6f6888, B = (par, m, z, x, y, zz, a, b, c) => put(par, piece(m, z, .25), x, y, zz, a, b, c), cy = goose ? .5 : .75, cz = goose ? .27 : .1;
    B(body, part(Sph(1, 18, 12), A1, { t: .018 }), 2, 0, cy, cz).scale.set(goose ? .25 : .225, .2, goose ? .13 : .135); B(body, part(new THREE.BoxGeometry(.035, .3, .03), 0xc9a86a, { t: .006 }), 2, 0, cy, cz + (goose ? .13 : .13)); B(body, new THREE.Mesh(new THREE.OctahedronGeometry(.062), hot(.4, 1.9, 1.5)), 2, 0, cy + .04, cz + (goose ? .15 : .155));
    if (!goose) B(body, part(new THREE.TorusGeometry(.19, .05, 6, 20), A2, { t: .012 }), 2, 0, .92, 0, Math.PI / 2);
    arms.forEach((a, i) => { const s = i ? 1 : -1, sc = goose ? .7 : 1; B(a, part(new THREE.SphereGeometry(.165, 12, 6, 0, TAU, 0, Math.PI * .55), A1, { t: .016 }), 2, s * .03, .015, 0, 0, 0, -s * .3).scale.set(1.1 * sc, .9 * sc, 1.1 * sc); if (!goose) B(a, part(new THREE.CylinderGeometry(.108, .092, .15, 10), A2, { t: .012 }), 4, 0, -.25, 0); });
    legs.forEach(l => { if (!goose) B(l, part(new THREE.CylinderGeometry(.115, .125, .15, 10), A2, { t: .012 }), 3, 0, -.23, 0); }); }
  // helm: brow band, cheek plates, horns, crown
  H(1, part(new THREE.TorusGeometry(.475, .04, 6, 28), STEEL, { t: .01 }), 0, .14, 0, Math.PI / 2 - .08);
  H(1, part(new THREE.BoxGeometry(.1, .15, .05), STEEL, { t: .01 }), 0, .2, .47, -.2);
  for (const s of [-1, 1]) { H(2, part(new THREE.BoxGeometry(.06, .3, .22), STEEL, { t: .012 }), s * .465, 0, .06, 0, 0, s * .12);
    H(3, part(new THREE.ConeGeometry(.085, .3, 8), 0xf2e6cc, { t: .012 }), s * .55, .24, 0, 0, 0, -s * 1.15); H(3, part(new THREE.ConeGeometry(.055, .28, 8), 0xf2e6cc, { t: .01 }), s * .72, .42, 0, 0, 0, -s * .15); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; H(4, part(new THREE.ConeGeometry(.06, .2, 4), 0xf2c14e, { t: .01, e: 0x3a2600 }), Math.sin(a) * .47, .28, Math.cos(a) * .47); }
  // chest: breastplate, pauldrons, spikes, collar
  const cy = goose ? .5 : .73, cz = goose ? .3 : .13, bp = put(body, piece(part(Sph(1, 18, 12), STEEL, { t: .014 }), 2, 1), 0, cy, cz); bp.scale.set(goose ? .24 : .2, .19, .11);
  put(body, piece(new THREE.Mesh(new THREE.OctahedronGeometry(.055), hot(.45, 2, 1.6)), 2, 3), 0, cy + .02, cz + .11);
  arms.forEach((a, i) => { const s = i ? 1 : -1, sc = goose ? .7 : 1;
    const pd = put(a, piece(part(new THREE.SphereGeometry(.15, 12, 6, 0, TAU, 0, Math.PI / 2), STEEL, { t: .014 }), 2, 2), s * .03 * sc, .02, 0, 0, 0, -s * .3); pd.scale.set(1.15 * sc, .85 * sc, 1.15 * sc);
    put(a, piece(part(new THREE.ConeGeometry(.045, .2, 6), STEEL, { t: .01 }), 2, 3), s * .14 * sc, .15 * sc, 0, 0, 0, -s * .7);
    if (!goose) { put(a, piece(part(new THREE.CylinderGeometry(.115, .09, .14, 10), STEEL, { t: .012 }), 4, 1), 0, -.25, 0); put(a, piece(part(new THREE.TorusGeometry(.115, .025, 5, 14), STEEL, { t: .008 }), 4, 2), 0, -.18, 0, Math.PI / 2);
      for (const o of [-.05, .05]) put(a, piece(part(new THREE.ConeGeometry(.025, .11, 5), STEEL, { t: .006 }), 4, 3), o, -.34, .1, Math.PI / 2); } });
  if (!goose) put(body, piece(part(new THREE.TorusGeometry(.2, .05, 6, 20), 0xf2c14e, { t: .01, e: 0x3a2600 }), 2, 4), 0, .93, 0, Math.PI / 2);
  // boots: greaves, knee plates, ankle wings
  legs.forEach((l, i) => { const s = i ? 1 : -1, y = goose ? -.12 : -.24, r = goose ? .05 : .115; put(l, piece(part(new THREE.CylinderGeometry(r, r * 1.05, .14, 10), STEEL, { t: .01 }), 3, 1), 0, y, 0);
    put(l, piece(part(Sph(r * .8, 8, 6), STEEL, { t: .008 }), 3, 2), 0, y + .1, r * .8); for (const o of [0, 1]) put(l, piece(part(new THREE.BoxGeometry(.015, .07, .2 - o * .05), 0xf4f0ea, { t: .006 }), 3, 3 + (o > 0 ? 0 : 0)), s * r * 1.15, y + .03 + o * .06, -.12, .5 + o * .2); });
  // skins' extras
  const X = (n, m, par, x, y, z, a, b, c) => put(par, piece(m, 5, EXTRAS.indexOf(n) + 1), x, y, z, a, b, c);
  X('bucket', part(new THREE.CylinderGeometry(.5, .4, .42, 18, 1, true), 0, { mat: toon(0x9aa6b4, 0, THREE.DoubleSide), t: .014 }), hp, 0, .36, -.02, Math.PI, 0, .06); X('bucket', part(new THREE.CylinderGeometry(.4, .4, .03, 18), 0x8a96a4, { t: .012 }), hp, 0, .56, -.02, 0, 0, .06); X('bucket', part(new THREE.TorusGeometry(.5, .018, 5, 20, Math.PI), 0xd8dee6, { t: .006 }), hp, 0, .18, 0, 0, 0, 0);
  X('halo', new THREE.Mesh(new THREE.TorusGeometry(.3, .03, 6, 28), hot(1.9, 1.6, .8)), hp, 0, .82 + hatY, -.05, Math.PI / 2 - .2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; X('crown', part(new THREE.ConeGeometry(.07, .3, 4), 0x3a1a5a, { t: .01 }), hp, Math.sin(a) * .4, .42 + hatY, Math.cos(a) * .4); X('crown', new THREE.Mesh(Sph(.03, 6, 5), hot(1.3, .5, 2.2)), hp, Math.sin(a) * .4, .6 + hatY, Math.cos(a) * .4); }
  X('crown', part(new THREE.TorusGeometry(.4, .045, 6, 24), 0x3a1a5a, { t: .01 }), hp, 0, .3 + hatY, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) X('plume', part(Sph(1, 10, 8), 0xf7f7f2, { t: .01 }), hp, .1 + i * .03, .5 + i * .14 + hatY, -.12 - i * i * .05, -.5 - i * .3).scale.set(.05, .14, .1);
  X('keys', part(new THREE.TorusGeometry(.09, .016, 5, 16), 0xc9a227, { t: .006 }), body, goose ? .3 : .27, .5, .05, 0, Math.PI / 2); for (const o of [-.3, 0, .3]) X('keys', part(new THREE.BoxGeometry(.02, .16, .03), 0xf2c14e, { t: .006 }), body, goose ? .31 : .28, .36, .05 + o * .15, o);
}
// Small touches that tell wearers of the same class apart (names from WEARERS and EXTRA in data.js).
const WEAR = {
  'Chef Bernard'(P) { put(P.body, part(new THREE.BoxGeometry(.4, .46, .03), 0xe6e0d4, { t: .012 }), 0, .54, .3, -.15); put(P.body, part(new THREE.CircleGeometry(.05, 8), 0xb8432e, { t: 0 }), .1, .5, .325, -.15); },
  // geese get a bigger head and an opinion
  'Sir Honksalot'(P) { gooseFace(P); put(P.head, part(new THREE.SphereGeometry(.19, 14, 7, 0, TAU, 0, Math.PI * .5), 0x98a4b8, { t: .014 }), 0, .035, -.01); put(P.head, part(new THREE.TorusGeometry(.19, .018, 5, 20), 0xe0b448, { t: .008 }), 0, .04, -.01, Math.PI / 2); put(P.head, part(new THREE.BoxGeometry(.03, .1, .03), 0x98a4b8, { t: .008 }), 0, .02, .185); for (let i = 0; i < 3; i++) put(P.head, part(Sph(1, 9, 7), 0xd43d62, { t: .012 }), 0, .27 + i * .07, -.03 - i * .055, -.5 - i * .35).scale.set(.045, .1, .075); },
  'Lady Honk'(P) { gooseFace(P, 1); put(P.head, part(new THREE.CylinderGeometry(.1, .09, .05, 14, 1, true), 0xf2c14e, { t: .008, e: 0x3a2600 }), 0, .165, -.01); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(P.head, part(new THREE.ConeGeometry(.03, .1, 5), 0xf2c14e, { t: .008, e: 0x3a2600 }), Math.sin(a) * .1, .22, Math.cos(a) * .1 - .01); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; put(P.neck, part(Sph(.035, 7, 5), 0xf2eef8, { t: .008 }), Math.sin(a) * .13, .2 + Math.cos(a) * -.03, Math.cos(a) * .13 + .04); } },
};
function gooseFace(P, lash) { P.head.scale.setScalar(1.45); for (const s of [-1, 1]) { put(P.head, new THREE.Mesh(Sph(.055, 10, 8), basic(0xfdfaf4)), s * .092, .055, .095).scale.set(.8, 1, .8); put(P.head, new THREE.Mesh(Sph(.034, 8, 6), basic(0x141018)), s * .1, .052, .13).scale.set(.8, 1, .6); put(P.head, part(new THREE.BoxGeometry(.1, .026, .04), 0x3a2a2a, { t: .006 }), s * .088, .115, .125, .2, s * .3, s * .42); if (lash) for (const a of [.3, .8]) put(P.head, part(new THREE.CylinderGeometry(.006, .009, .07, 4), 0x141018, { t: .004 }), s * .16, .07 + a * .03, .1, 0, 0, -s * a - s * .5); } }
const HEROES = { crusader: makeBastion, assassin: makeHero, mage: makeMage, ranger: makeWren, necro: makeMorrow, berserker: makeRuck, cleric: makeHalo, bard: makePiper, goose: () => makeGoose(false) };
const num = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
export function makeWearer(w) {
  const goose = w.cls === 'goose'; LOOK = goose || !w.skin ? {} : { skin: num(w.skin), hair: num(w.hair), ...dressOf(w.n) };
  let P; try { P = HEROES[w.cls](); } finally { LOOK = {}; }
  if (P.HC === undefined && !goose) { P.HC = .44 * .93; P.HR = .44; } P.keep = goose ? [] : [num(w.skin), num(w.hair)];
  if (hasHead(w.n)) giveHead(P, w, num); P.hatY = HATS[w.n] || 0;
  if (WEAR[w.n]) WEAR[w.n](P); armourPieces(P, goose, true); return P;
}
// how far a skin's halo, crown or plume has to rise to clear somebody's own hat
const HATS = { Doug: .3, 'Chef Bernard': .62, Barnaby: .42, Kevin: .5, 'Madame Fizz': .5, 'Grandma Edna': .4, 'Lute-ella': .24, 'Sir Brenda': .22, Twig: .2, 'Gravedigger Moss': .1 };
// The empty armour: what you are when nobody wears you. Hollow plates held together by a teal glow.
export function makeArmour() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const Z = (m, z) => { m.userData.zone = z; return m; }, S1 = 0x9a93ac, S2 = 0x7c7590, G = 0xc9a86a;
  const hip = new THREE.Group(); hip.position.y = .46; body.add(hip);
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.x = s * .15; hip.add(g); put(g, Z(part(new THREE.CylinderGeometry(.11, .1, .2, 12), S2), 3), 0, -.12, 0); const b = put(g, Z(part(Sph(.15, 14, 10), S1), 3), 0, -.34, .05); b.scale.set(.95, .75, 1.35); return g; });
  const torso = put(body, Z(part(new THREE.CylinderGeometry(.33, .22, .46, 18, 1, true), 0, { mat: toon(S1, 0, THREE.DoubleSide) }), 2), 0, .78, 0); torso.scale.z = .8;
  put(body, Z(part(new THREE.CylinderGeometry(.22, .34, .16, 18, 1, true), 0, { mat: toon(S2, 0, THREE.DoubleSide) }), 2), 0, .5, 0).scale.z = .85;
  put(body, part(new THREE.TorusGeometry(.225, .03, 6, 22), G, { t: .01 }), 0, .57, 0, Math.PI / 2).scale.y = .85; put(body, part(new THREE.BoxGeometry(.05, .4, .03), G, { t: .008 }), 0, .8, .235, .12);
  put(body, new THREE.Mesh(new THREE.OctahedronGeometry(.06), hot(.4, 1.9, 1.5)), 0, .84, .27);
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.position.set(s * .4, .96, 0); body.add(g); put(g, Z(part(new THREE.SphereGeometry(.18, 14, 7, 0, TAU, 0, Math.PI * .55), S1), 2), 0, 0, 0, 0, 0, -s * .3); put(g, part(new THREE.TorusGeometry(.17, .022, 5, 18), G, { t: .006 }), 0, -.02, 0, Math.PI / 2, s * .3);
    put(g, Z(part(new THREE.CylinderGeometry(.1, .08, .2, 10), S2), 4), 0, -.3, 0); put(g, Z(part(Sph(.11, 12, 8), S1), 4), 0, -.44, .01); return g; });
  const head = new THREE.Group(); head.position.y = 1.12; body.add(head);
  put(head, Z(part(new THREE.CylinderGeometry(.34, .36, .42, 22, 1, true), 0, { mat: toon(S1, 0, THREE.DoubleSide) }), 1), 0, .3, 0); put(head, Z(part(new THREE.SphereGeometry(.345, 22, 9, 0, TAU, 0, Math.PI / 2), S1), 1), 0, .5, 0).scale.y = .75;
  put(head, new THREE.Mesh(new THREE.BoxGeometry(.5, .11, .2), basic(0x07040a)), 0, .34, .265); put(head, new THREE.Mesh(new THREE.BoxGeometry(.045, .3, .2), basic(0x07040a)), 0, .22, .265);
  put(head, part(new THREE.TorusGeometry(.355, .028, 6, 26), G, { t: .008 }), 0, .47, 0, Math.PI / 2); put(head, part(new THREE.TorusGeometry(.365, .028, 6, 26), G, { t: .008 }), 0, .1, 0, Math.PI / 2); put(head, part(new THREE.BoxGeometry(.05, .3, .05), G, { t: .008 }), 0, .62, .24, -.6);
  const eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .11, .345, .37); head.add(e); put(e, new THREE.Mesh(Sph(.045, 10, 8), hot(.6, 2.6, 2)), 0, 0, 0); return e; });
  const braid = []; { let par = new THREE.Group(); par.position.set(0, .74, -.02); head.add(par); for (let i = 0; i < 4; i++) { const g = new THREE.Group(); par.add(g); const b = new THREE.Group(); b.rotation.x = -.5; g.add(b); put(b, part(Sph(1, 10, 8), 0xb8432e, { t: .01 }), 0, .08, 0).scale.set(.07 - i * .008, .13, .09 - i * .01); braid.push(g); const n = new THREE.Group(); n.position.y = .14; b.add(n); par = n; } }
  const glow = glowSprite(0x5fe3c0, 1.1, .5); glow.position.set(0, .95, 0); body.add(glow);
  const P = { root, body, legs, arms, head, eyes, braid, glow, tails: [], tail: [], HC: .3 }; armourPieces(P, false); return P;
}
export const MONSTERS = {
  slime: () => makeSlime(0x7bd35a), platino: () => { const P = makeSlime(0xdfe8f4); put(P.body, part(new THREE.ConeGeometry(.1, .16, 5), 0xf2c14e, { t: .01, e: 0x3a2600 }), 0, .78, 0); return P; }, skel: makeSkel, bat: makeBat, gob: makeGob, beetle: () => makeBeetle(0x2f6fa8, 0x1f3d5a, 0xe8e2c8, 0xf2c14e), mole: makeMole, acolyte: makeAcolyte, mimic: makeMimic, gary: makeGary, landlord: makeLandlord,
  ghost: makeGhost, minigoose: () => makeGoose(true),
};
// Things drawn many at a time (instanced): projectiles, coins, hearts, gravestones.
const G1 = f => { const g = new THREE.Group(); f(g); return g; };
export const THINGS = {
  arrow: () => ARROW, bone: () => BONE, key: () => KEY,
  dagger: () => G1(g => { put(g, part(new THREE.BoxGeometry(.05, .02, .36), 0xe2ebf4, { t: .012, e: 0x1c2436 }), 0, 0, .1); put(g, part(new THREE.BoxGeometry(.05, .05, .16), 0x4a8a3a, { t: .01 }), 0, 0, -.16); put(g, part(new THREE.BoxGeometry(.16, .03, .03), 0xf2c14e, { t: .008 }), 0, 0, -.07); }),
  fire: () => G1(g => { put(g, new THREE.Mesh(Sph(.17, 12, 9), hot(2.2, 1, .3)), 0, 0, 0); put(g, new THREE.Mesh(Sph(.1, 10, 8), hot(3, 2.4, 1.2)), 0, .04, .08); }),
  holy: () => G1(g => { put(g, new THREE.Mesh(new THREE.OctahedronGeometry(.16), hot(2, 1.8, .9)), 0, 0, 0).scale.set(.7, .7, 1.4); }),
  note: () => G1(g => { put(g, part(Sph(.12, 10, 8), 0xff7ac0, { t: .016, e: 0x5a1038 }), 0, 0, 0).scale.set(1.2, .8, .8); put(g, part(new THREE.CylinderGeometry(.022, .022, .4, 5), 0xff7ac0, { t: .012 }), .12, .2, 0); put(g, part(new THREE.BoxGeometry(.18, .07, .04), 0xff7ac0, { t: .012 }), .2, .38, 0, 0, 0, -.5); }),
  coin: () => G1(g => { const c = part(new THREE.CylinderGeometry(.17, .17, .05, 16), 0xf2c14e, { t: .014, e: 0x4a3000 }); c.rotation.x = Math.PI / 2; g.add(c); put(g, new THREE.Mesh(new THREE.BoxGeometry(.05, .16, .065), basic(0xb8862a)), 0, 0, 0); }),
  paper: () => G1(g => { put(g, part(new THREE.BoxGeometry(.4, .52, .025), 0xf4ecd8, { t: .014 }), 0, 0, 0); for (const y of [.14, .04, -.06]) put(g, new THREE.Mesh(new THREE.BoxGeometry(.28, .03, .034), basic(0xa89a84)), 0, y, 0); put(g, new THREE.Mesh(new THREE.BoxGeometry(.12, .1, .036), basic(0xc0392b)), .08, -.17, 0); }),
  heart: () => G1(g => { for (const s of [-1, 1]) put(g, part(Sph(.12, 12, 9), 0xff5a5a, { t: .014, e: 0x5a1010 }), s * .085, .07, 0); put(g, part(new THREE.ConeGeometry(.175, .26, 14), 0xff5a5a, { t: .014, e: 0x5a1010 }), 0, -.09, 0, Math.PI).scale.z = .62; }),
  grave: () => G1(g => { put(g, part(new THREE.BoxGeometry(.6, .6, .18), 0x8a8398, { t: .022 }), 0, .3, 0); const t = put(g, part(new THREE.CylinderGeometry(.3, .3, .18, 18), 0x8a8398, { t: .022 }), 0, .6, 0, Math.PI / 2); put(g, new THREE.Mesh(new THREE.BoxGeometry(.06, .3, .03), basic(0x4a4358)), 0, .5, .09); put(g, new THREE.Mesh(new THREE.BoxGeometry(.2, .06, .03), basic(0x4a4358)), 0, .55, .09); put(g, part(Sph(1, 14, 8), 0x5a4632, { t: .014 }), 0, .02, .3).scale.set(.42, .1, .34); }),
  shard: () => G1(g => { put(g, new THREE.Mesh(new THREE.OctahedronGeometry(.1), hot(.7, 1.5, 2)), 0, 0, 0).scale.set(.55, 1.4, .55); }),
  star: () => G1(g => { put(g, new THREE.Mesh(starGeo(.13, .05), hot(1.6, 1.35, .4)), 0, 0, 0); }),
  ice: () => G1(g => { for (const [x, z, h, r] of [[0, 0, 1.3, .32], [.3, .1, .8, .2], [-.28, .14, .9, .22], [.05, -.3, .85, .22], [-.1, .32, .6, .18]]) put(g, part(new THREE.ConeGeometry(r, h, 5), 0xa8e8ff, { t: .014, e: 0x1a4a66 }), x, h / 2, z, z * .5, 0, -x * .5); }),
};
export { THREE, mulberry, clamp, lerp, ss, grad, toon, basic, hot, part, Sph, put, canvasTex, sparkTex, runeTex, starTex, pillarTex, SLIME_FACE, SLIME_HURT, LORD_FACE, LORD_MAD, glowSprite, starGeo };
