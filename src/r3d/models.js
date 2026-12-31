// Toon models for the 3D renderer: ten monsters (two of them bosses), allies and projectiles. The wearers and the armour
// are sculpted instead: see art/cast.js and bite.js.
// Everything is original and built from primitives at runtime. Each maker returns its parts by name, so the poses in
// poses.js can move them; bake.js then merges a model into one skinned mesh (two draw calls with the outline).
import * as THREE from 'three';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const TAU = Math.PI * 2;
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

// Per-wearer looks: skin and hair colours (and the wearer's name, for their own accessory), set by makeModel.
// ---------- hero: the Shade (our Assassin, stage II) ----------
// ---------- hero 2: Ember (our Mage) ----------
function starGeo(r, d) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }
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
 const hot = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const ARROW = (() => { const g = new THREE.Group(), w = toon(0x8b5a2b), st = toon(0xdde6ee), fe = toon(0xf4f0e8);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .7, 6).rotateX(Math.PI / 2), w), hd = new THREE.Mesh(new THREE.ConeGeometry(.05, .14, 6).rotateX(Math.PI / 2), st); hd.position.z = .4;
  g.add(sh, hd); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.005, .07, .14), fe); f.position.set(0, s * .03, -.3); f.rotation.z = s * .5; g.add(f); } return g; })();
const BONE = (() => { const g = new THREE.Group(), m = toon(0xf2ecdc); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .55, 8).rotateX(Math.PI / 2), m)); for (const z of [-.28, .28]) for (const x of [-.04, .04]) { const k = new THREE.Mesh(sphere(.05, 8, 6), m); k.position.set(x, 0, z); g.add(k); } return g; })();
// ---- Bastion, the Crusader ----
// ---- Wren, the Ranger ----
// ---- Morrow, the Necromancer ----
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
// ---- Halo, the Cleric ----
// ---- Piper, the Bard ----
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
const M3 = (geo, c, o) => part(geo, c, o);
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
// The Removal Troll: all arms and belly, a flat cap, dungarees, and a keg on its shoulder
function makeMover() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const add = (m, x, y, z, par = body) => { m.position.set(x, y, z); par.add(m); return m; }, SK = 0x7f95b8, SD = 0x66799c, OV = 0xd98a2b;
  const legs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .24, .42, 0); body.add(g); add(M3(new THREE.CapsuleGeometry(.15, .16, 4, 10), OV, { t: .016 }), 0, -.12, 0, g); add(M3(sphere(.19, 12, 9), 0x4a3426, { t: .016 }), 0, -.31, .07, g).scale.set(1, .6, 1.35); return g; });
  const b = add(M3(sphere(.56, 26, 18), SK, { t: .026 }), 0, .92, 0); b.scale.set(1.08, 1, .92);
  add(M3(Sph(.565, 26, 18, 0, TAU, Math.PI * .5, Math.PI * .5), OV, { t: .02 }), 0, .9, .012).scale.set(1.09, 1, .94);
  add(M3(new THREE.BoxGeometry(.5, .36, .1), OV, { t: .016 }), 0, 1, .5).rotation.x = -.12; add(M3(new THREE.BoxGeometry(.24, .13, .05), 0xb86f1c, { t: .01 }), 0, .98, .57).rotation.x = -.12;
  for (const s of [-1, 1]) { add(M3(new THREE.BoxGeometry(.1, .5, .07), OV, { t: .012 }), s * .24, 1.28, .38).rotation.set(-.62, 0, -s * .1); add(M3(sphere(.045, 8, 6), 0xf2d46b, { t: .008 }), s * .2, 1.13, .53); }
  const head = new THREE.Group(); head.position.set(0, 1.46, .2); body.add(head);
  add(M3(sphere(.3, 22, 16), SK, { t: .02 }), 0, .06, 0, head).scale.set(1.02, .92, 1); add(M3(sphere(.115, 12, 9), 0x9db1d0, { t: .014 }), 0, .02, .33, head).scale.set(1, .85, 1.25);
  add(M3(sphere(.24, 16, 10), SD, { t: .014 }), 0, -.13, .08, head).scale.set(1.05, .55, 1); for (const s of [-1, 1]) { add(M3(new THREE.ConeGeometry(.045, .15, 7), 0xf7efdc, { t: .008 }), s * .13, -.05, .29, head); add(new THREE.Mesh(sphere(.062, 10, 8), basic(0xfff6da)), s * .13, .13, .25, head); add(new THREE.Mesh(sphere(.03, 8, 6), basic(0x1a1020)), s * .125, .125, .305, head); const br = add(new THREE.Mesh(new THREE.BoxGeometry(.15, .04, .04), basic(0x2c3650)), s * .13, .215, .27, head); br.rotation.z = -s * .22; add(M3(new THREE.ConeGeometry(.08, .22, 8), SK, { t: .012 }), s * .34, .1, -.02, head).rotation.z = -s * 1.35; }
  add(M3(Sph(.31, 18, 10, 0, TAU, 0, Math.PI * .5), 0xb23a4a, { t: .016 }), 0, .2, -.02, head).scale.set(1.04, .62, 1.06); add(M3(new THREE.BoxGeometry(.42, .045, .24), 0x8a2a3a, { t: .012 }), 0, .23, .31, head).rotation.x = .18; add(M3(sphere(.045, 8, 6), 0xf2d46b, { t: .008 }), 0, .4, -.02, head);
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .56, 1.2, .04); body.add(g); add(M3(sphere(.2, 14, 10), SK, { t: .016 }), 0, 0, 0, g); add(M3(new THREE.CapsuleGeometry(.13, .42, 5, 10), SK, { t: .016 }), s * .04, -.32, 0, g); add(M3(sphere(.2, 14, 10), SD, { t: .018 }), s * .05, -.66, .03, g).scale.set(1, .9, 1.1); return g; });
  const load = new THREE.Group(); load.position.set(0, 1.95, .1); body.add(load); const kg = (geo, c, x, t = .014) => { const m = add(M3(geo, c, { t }), x, 0, 0, load); m.rotation.z = Math.PI / 2; return m; };
  kg(new THREE.CylinderGeometry(.3, .3, .8, 14), 0xb23a2e, 0, .018); kg(new THREE.CylinderGeometry(.34, .34, .4, 14), 0xc94a38, 0); for (const x of [-.28, .28]) kg(new THREE.CylinderGeometry(.33, .33, .07, 14), 0x3a3444, x, .01);
  return { root, body, legs, arms, head, load };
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

// ---- shared with bite.js: small helpers for armour pieces, and the things lying about ----
// userData.zone: which slot recolours a mesh (1 helm, 2 chest, 3 boots, 4 gauntlets, 5 skin extra).
// userData.req: the tier from which the piece shows (for zone 5, the extra's number).
const put = (par, m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
const piece = (m, zone, req) => { m.userData.zone = zone; m.userData.req = req; return m; };
export const EXTRAS = ['bucket', 'halo', 'crown', 'plume', 'keys'];
// Small touches that tell wearers of the same class apart (names from WEARERS and EXTRA in data.js).
// how far a skin's halo, crown or plume has to rise to clear somebody's own hat
// The empty armour: what you are when nobody wears you. Hollow plates held together by a teal glow.
export const MONSTERS = {
  slime: () => makeSlime(0x7bd35a), platino: () => { const P = makeSlime(0xdfe8f4); put(P.body, part(new THREE.ConeGeometry(.1, .16, 5), 0xf2c14e, { t: .01, e: 0x3a2600 }), 0, .78, 0); return P; }, skel: makeSkel, bat: makeBat, gob: makeGob, beetle: () => makeBeetle(0x2f6fa8, 0x1f3d5a, 0xe8e2c8, 0xf2c14e), mole: makeMole, acolyte: makeAcolyte, mimic: makeMimic, mover: makeMover, gary: makeGary, landlord: makeLandlord,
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
  snack: () => G1(g => { put(g, part(Sph(.15, 14, 10), 0xc8742c, { t: .014, e: 0x2a1000 }), 0, .06, 0).scale.set(1, 1.2, .9); put(g, part(new THREE.CylinderGeometry(.03, .035, .2, 8), 0xf4edd8, { t: .01 }), 0, -.17, 0); for (const s of [-1, 1]) put(g, part(Sph(.045, 8, 6), 0xf4edd8, { t: .01 }), s * .035, -.27, 0); }),
  heart: () => G1(g => { for (const s of [-1, 1]) put(g, part(Sph(.12, 12, 9), 0xff5a5a, { t: .014, e: 0x5a1010 }), s * .085, .07, 0); put(g, part(new THREE.ConeGeometry(.175, .26, 14), 0xff5a5a, { t: .014, e: 0x5a1010 }), 0, -.09, 0, Math.PI).scale.z = .62; }),
  grave: () => G1(g => { put(g, part(new THREE.BoxGeometry(.6, .6, .18), 0x8a8398, { t: .022 }), 0, .3, 0); const t = put(g, part(new THREE.CylinderGeometry(.3, .3, .18, 18), 0x8a8398, { t: .022 }), 0, .6, 0, Math.PI / 2); put(g, new THREE.Mesh(new THREE.BoxGeometry(.06, .3, .03), basic(0x4a4358)), 0, .5, .09); put(g, new THREE.Mesh(new THREE.BoxGeometry(.2, .06, .03), basic(0x4a4358)), 0, .55, .09); put(g, part(Sph(1, 14, 8), 0x5a4632, { t: .014 }), 0, .02, .3).scale.set(.42, .1, .34); }),
  shard: () => G1(g => { put(g, new THREE.Mesh(new THREE.OctahedronGeometry(.1), hot(.7, 1.5, 2)), 0, 0, 0).scale.set(.55, 1.4, .55); }),
  // the third skills: an orb per gem (radius 1, scaled to its size) and the thrown shield
  orb: () => G1(g => { put(g, part(Sph(1, 20, 14), 0x9b7bff, { t: .03, e: 0x2c1470 }), 0, 0, 0); for (const [a, b, s] of [[.4, .5, .3], [2.3, -.4, .24], [4.2, .3, .34], [5.4, -.7, .2], [1.4, 1.1, .2], [3.3, -1.1, .22]]) put(g, new THREE.Mesh(Sph(s, 8, 6), hot(1.7, 1.45, 2.2)), Math.cos(a) * Math.cos(b) * .86, Math.sin(b) * .86, Math.sin(a) * Math.cos(b) * .86); }),
  sun: () => G1(g => { put(g, new THREE.Mesh(Sph(.94, 18, 12), hot(2.2, 1.1, .28)), 0, 0, 0); for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 7, r = Math.sqrt(1 - y * y), a = i * 2.4; put(g, part(new THREE.IcosahedronGeometry(.33, 0), 0x7a2412, { t: 0, e: 0x3a0c02 }), Math.cos(a) * r * .84, y * .84, Math.sin(a) * r * .84, a, i, 0); } }),
  snow: () => G1(g => { put(g, part(Sph(.95, 18, 12), 0xd6efff, { t: .03, e: 0x24507a }), 0, 0, 0); for (let i = 0; i < 9; i++) { const y = 1 - (i + .5) / 4.5, r = Math.sqrt(1 - y * y), a = i * 2.4; put(g, part(Sph(.34, 9, 7), i % 2 ? 0xd2edfb : 0xffffff, { t: 0, e: 0x1e3a52 }), Math.cos(a) * r * .74, y * .74, Math.sin(a) * r * .74); }
    put(g, part(new THREE.CylinderGeometry(.06, .06, .6, 6), 0xf4ecd8, { t: .02 }), .5, .95, .1, 0, 0, -.5); for (const s of [-.07, .07]) put(g, part(Sph(.09, 8, 6), 0xf4ecd8, { t: .02 }), .64 + s, 1.21 - s * .5, .1); put(g, part(new THREE.CylinderGeometry(.16, .16, .05, 12), 0xf2c14e, { t: .02, e: 0x4a3000 }), -.72, -.1, .7, 1.2, 0, .8); }),
  shield: () => G1(g => { put(g, part(new THREE.CylinderGeometry(.44, .5, .1, 22), 0xf2c14e, { t: .02, e: 0x3a2600 }), 0, 0, 0); put(g, part(new THREE.CylinderGeometry(.36, .38, .14, 22), 0x4d7bd1, { t: 0, e: 0x10204a }), 0, .02, 0); for (const r of [0, Math.PI / 2]) put(g, part(new THREE.BoxGeometry(.13, .05, .6), 0xfff3c4, { t: 0, e: 0x3a3010 }), 0, .1, 0, 0, r, 0); }),
  saw: () => G1(g => { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; put(g, part(new THREE.ConeGeometry(.12, .34, 4), 0xe8eef6, { t: .018, e: 0x1c2436 }), Math.cos(a) * .58, 0, Math.sin(a) * .58, 0, -a, -Math.PI / 2 - .5).scale.z = .35; } }),
  // a bony arm reaching up, a pumpkin with a grudge, a drum, an egg in a bad mood, a church bell (radius about 1), and a laid table
  hand: () => G1(g => { const c = 0xeeeadf, o = { t: .02, e: 0x1c3a30 }; put(g, part(new THREE.CylinderGeometry(.075, .1, .62, 7), c, o), 0, .3, 0); put(g, part(Sph(.15, 9, 7), c, o), 0, .66, 0).scale.set(1, .9, .6); for (const [x, r, h] of [[-.15, .55, .24], [-.06, .16, .34], [.05, -.12, .36], [.15, -.42, .28]]) put(g, part(new THREE.CapsuleGeometry(.036, h, 3, 6), c, o), x * 1.5, .84 + h * .28, .04, .35, 0, r); put(g, part(Sph(.34, 10, 6), 0x5a4030, { t: .02 }), 0, 0, 0).scale.y = .35; }),
  pumpkin: () => G1(g => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(g, part(Sph(.62, 10, 8), i % 2 ? 0xff8a2a : 0xf5761a, { t: .02, e: 0x4a1a00 }), Math.cos(a) * .36, .6, Math.sin(a) * .36).scale.set(.85, .95, .85); } put(g, part(new THREE.CylinderGeometry(.08, .14, .36, 6), 0x4f8a3a, { t: .02 }), .04, 1.26, 0, 0, 0, -.3);
    for (const s of [-1, 1]) put(g, new THREE.Mesh(new THREE.ConeGeometry(.15, .22, 3), hot(2.6, 1.9, .5)), s * .27, .76, .9, -.1, 0, s * .35).scale.z = .35; for (const [x, y] of [[-.34, .5], [-.17, .39], [0, .46], [.17, .39], [.34, .5]]) put(g, new THREE.Mesh(new THREE.BoxGeometry(.17, .13, .08), hot(2.6, 1.9, .5)), x, y, .96 - Math.abs(x) * .22, 0, x * .6, x * 1.2); }),
  drum: () => G1(g => { put(g, part(new THREE.CylinderGeometry(.78, .7, .95, 18), 0xd83a6a, { t: .025, e: 0x3a0818 }), 0, .5, 0); for (const y of [.06, .96]) put(g, part(new THREE.CylinderGeometry(.84, .84, .13, 18), 0xf2c14e, { t: .02, e: 0x3a2600 }), 0, y, 0); put(g, part(new THREE.CylinderGeometry(.74, .74, .06, 18), 0xfff3dc, { t: 0, e: 0x3a3020 }), 0, 1.02, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(g, new THREE.Mesh(new THREE.BoxGeometry(.05, .84, .05), basic(0xfff3dc)), Math.cos(a) * .77, .5, Math.sin(a) * .77, 0, -a, i % 2 ? .34 : -.34); } }),
  stick: () => G1(g => { put(g, part(new THREE.CylinderGeometry(.045, .06, .8, 6), 0xc98a4a, { t: .018 }), 0, .4, 0); put(g, part(Sph(.13, 9, 7), 0xfff3dc, { t: .02 }), 0, .02, 0); }),
  egg: () => G1(g => { put(g, part(Sph(.7, 18, 14), 0xfff6e2, { t: .028, e: 0x3a3020 }), 0, .86, 0).scale.set(1, 1.24, 1); for (const [a, y, r] of [[.9, .5, .13], [2.6, 1.1, .15], [4, .6, .12], [5.2, 1.25, .1], [3.4, 1.5, .1]]) put(g, part(Sph(r, 8, 6), 0xf2a94e, { t: 0, e: 0x3a2000 }), Math.sin(a) * .62, y, Math.cos(a) * .62).scale.z = .5;
    for (const s of [-1, 1]) { put(g, new THREE.Mesh(Sph(.12, 9, 7), basic(0x1a1020)), s * .24, .98, .62).scale.z = .5; put(g, new THREE.Mesh(new THREE.BoxGeometry(.32, .075, .08), basic(0x1a1020)), s * .25, 1.17, .62, 0, 0, s * .42); } put(g, new THREE.Mesh(new THREE.BoxGeometry(.24, .06, .08), basic(0x1a1020)), 0, .72, .68); }),
  bell: () => G1(g => { const pts = [[.98, 0], [.92, .12], [.74, .3], [.62, .75], [.52, 1.1], [.3, 1.34], [0, 1.4]].map(([x, y]) => new THREE.Vector2(x, y)); put(g, part(new THREE.LatheGeometry(pts, 22), 0xf2b93e, { t: .03, e: 0x4a3000 }), 0, 0, 0); put(g, part(new THREE.TorusGeometry(.66, .05, 6, 22), 0xc9862a, { t: 0, e: 0x3a2000 }), 0, .6, 0, Math.PI / 2); put(g, part(new THREE.TorusGeometry(.18, .06, 6, 12), 0xc9862a, { t: .02 }), 0, 1.52, 0); put(g, part(Sph(.2, 10, 8), 0x8a5a2a, { t: .02 }), 0, .02, 0);
    for (const [w, h] of [[.12, .5], [.36, .12]]) put(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), hot(2, 1.8, 1)), 0, .92 + (h < .2 ? .06 : 0), .62, -.12); }),
  cloth: () => G1(g => { put(g, part(new THREE.CylinderGeometry(1, 1.02, .05, 28), 0xf6efe2, { t: .014 }), 0, .03, 0); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if ((i + j) % 2 === 0 && Math.hypot(i, j) < 4.4) put(g, new THREE.Mesh(new THREE.BoxGeometry(.2, .012, .2), basic(0xd8423a)), i * .205, .062, j * .205);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, x = Math.cos(a) * .7, z = Math.sin(a) * .7; put(g, part(new THREE.CylinderGeometry(.17, .12, .04, 14), 0xffffff, { t: .008 }), x, .09, z); put(g, new THREE.Mesh(new THREE.BoxGeometry(.03, .02, .26), basic(0xaab4c4)), x + .23, .08, z); } }),
  star: () => G1(g => { put(g, new THREE.Mesh(starGeo(.13, .05), hot(1.6, 1.35, .4)), 0, 0, 0); }),
  // for the swap skills of the other six classes: a rock, a banner, a scarecrow, a worm with headphones, a disco ball, a potato, a feather and a thorn bush
  rock: () => G1(g => { put(g, part(new THREE.IcosahedronGeometry(.3, 0), 0x9a8478, { t: .024, e: 0x2a1c14 }), 0, .18, 0).scale.set(.8, 1.5, .8); put(g, part(new THREE.IcosahedronGeometry(.17, 0), 0xb39c8c, { t: .02, e: 0x2a1c14 }), .26, .1, .08); put(g, part(new THREE.IcosahedronGeometry(.15, 0), 0x84705f, { t: .02, e: 0x2a1c14 }), -.24, .1, .1); }),
  banner: () => G1(g => { put(g, part(new THREE.CylinderGeometry(.05, .06, 2.3, 8), 0x8a5a2a, { t: .02 }), 0, 1.15, 0); put(g, part(Sph(.12, 10, 8), 0xf2c14e, { t: .02, e: 0x4a3000 }), 0, 2.36, 0); put(g, part(new THREE.CylinderGeometry(.035, .035, 1.05, 6), 0x8a5a2a, { t: .016 }), 0, 2.05, .06, 0, 0, Math.PI / 2); put(g, part(new THREE.BoxGeometry(.92, 1, .05), 0xd83a4a, { t: .024, e: 0x3a0810 }), 0, 1.52, .08); put(g, part(new THREE.BoxGeometry(.92, .13, .06), 0xf2c14e, { t: 0, e: 0x4a3000 }), 0, 1.08, .085); for (const s of [-1, 0, 1]) put(g, part(new THREE.ConeGeometry(.15, .26, 4), 0xd83a4a, { t: .018, e: 0x3a0810 }), s * .3, .92, .08, Math.PI); put(g, new THREE.Mesh(new THREE.BoxGeometry(.34, .3, .07), basic(0xffe9b0)), 0, 1.62, .1); for (const s of [-1, 1]) put(g, new THREE.Mesh(new THREE.BoxGeometry(.1, .055, .09), basic(0x3a0810)), s * .085, 1.65, .1); put(g, part(new THREE.CylinderGeometry(.28, .34, .12, 10), 0x7a6a60, { t: .02 }), 0, .05, 0); }),
  crow: () => G1(g => { const w = 0x9a6a34, st = 0xe8c878, o = { t: .022, e: 0x3a2a08 }; put(g, part(new THREE.CylinderGeometry(.055, .065, 1.2, 7), w, { t: .02 }), 0, .6, 0); put(g, part(new THREE.CylinderGeometry(.24, .34, .62, 10), 0x5a8a4a, { t: .026, e: 0x12260c }), 0, .92, 0); put(g, part(new THREE.CylinderGeometry(.09, .1, 1.25, 8), 0x5a8a4a, { t: .024, e: 0x12260c }), 0, 1.08, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) for (const r of [-.4, 0, .4]) put(g, part(new THREE.ConeGeometry(.045, .26, 5), st, o), s * .72, 1.08 + r * .14, 0, 0, 0, s * (-Math.PI / 2 + r)); put(g, part(Sph(.29, 14, 11), st, o), 0, 1.5, 0); put(g, part(new THREE.CylinderGeometry(.5, .52, .05, 16), 0x8a5a2a, { t: .022 }), 0, 1.68, 0); put(g, part(new THREE.ConeGeometry(.27, .5, 12), 0x8a5a2a, { t: .024 }), .03, 1.92, 0, 0, 0, -.16); for (const s of [-1, 1]) for (const q of [-1, 1]) put(g, new THREE.Mesh(new THREE.BoxGeometry(.12, .032, .04), basic(0x1a1020)), s * .11, 1.53, .275, 0, 0, q * .8); put(g, new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .04), basic(0x1a1020)), 0, 1.38, .27); put(g, part(new THREE.ConeGeometry(.045, .2, 7), 0xff8a2a, { t: .012, e: 0x4a1a00 }), 0, 1.46, .36, Math.PI / 2); put(g, part(new THREE.TorusGeometry(.36, .032, 5, 14, Math.PI), 0xc9864a, { t: .014 }), .1, 1.08, .32, Math.PI / 2, 0, 0); }),
  worm: () => G1(g => { const c = 0xff8ac4, o = { t: .02, e: 0x5a1038 }; for (let i = 0; i < 5; i++) put(g, part(Sph(.15 - i * .012, 10, 8), i % 2 ? 0xffa8d4 : c, o), Math.sin(i * 1.25) * .11, .5 - i * .1, -i * .11); put(g, part(Sph(.21, 14, 10), c, o), 0, .62, .06); for (const s of [-1, 1]) { put(g, new THREE.Mesh(Sph(.055, 8, 6), basic(0xffffff)), s * .085, .67, .23); put(g, new THREE.Mesh(Sph(.03, 7, 5), basic(0x1a1020)), s * .085, .67, .275); put(g, part(new THREE.CylinderGeometry(.095, .095, .09, 10), 0x5fe3c0, { t: .016, e: 0x0c3a2e }), s * .22, .64, .04, 0, 0, Math.PI / 2); } put(g, part(new THREE.TorusGeometry(.22, .03, 5, 14, Math.PI), 0x2a2036, { t: .012 }), 0, .66, .04); }),
  disco: () => G1(g => { put(g, part(new THREE.IcosahedronGeometry(.5, 2), 0xb9c4de, { t: .026, e: 0x2a3050 }), 0, 0, 0); for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.4; const m = put(g, new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .03), basic([0xffffff, 0xff9ccf, 0x8fe8ff, 0xffe48a][i % 4])), Math.cos(a) * r * .49, y * .49, Math.sin(a) * r * .49); m.lookAt(m.position.clone().multiplyScalar(2)); } put(g, part(new THREE.CylinderGeometry(.09, .11, .13, 10), 0x4a3a66, { t: .016 }), 0, .55, 0); }),
  spud: () => G1(g => { put(g, part(Sph(.3, 14, 11), 0xc98a4a, { t: .024, e: 0x3a1c04 }), 0, 0, 0).scale.set(1.3, .95, .95); for (const [x, y, z] of [[.24, .12, .2], [-.28, -.02, .17], [.02, .24, .14], [-.1, -.16, .22], [.18, -.1, -.24]]) put(g, part(Sph(.035, 6, 5), 0x7a4a1c, { t: 0 }), x, y, z); for (const s of [-1, 1]) put(g, new THREE.Mesh(Sph(.04, 7, 5), basic(0x1a1020)), s * .1, .05, .285); put(g, new THREE.Mesh(Sph(.05, 8, 6), basic(0x1a1020)), 0, -.09, .275); }),
  feather: () => G1(g => { put(g, part(Sph(.1, 9, 7), 0xffffff, { t: .014, e: 0x4a4a5a }), 0, 0, 0).scale.set(.85, .25, 2.7); put(g, part(new THREE.CylinderGeometry(.012, .016, .3, 5), 0xf2c14e, { t: .008 }), 0, 0, -.36, Math.PI / 2); }),
  thorn: () => G1(g => { for (let i = 0; i < 3; i++) put(g, part(new THREE.TorusGeometry(.26 + i * .05, .045, 5, 12, Math.PI * 1.15), i % 2 ? 0x4f8a3a : 0x3f7430, { t: .018, e: 0x0c2408 }), (i - 1) * .14, .06, (i - 1) * .12, 0, i * 1.1, .1); for (let i = 0; i < 9; i++) { const a = i * 2.4; put(g, part(new THREE.ConeGeometry(.04, .2, 4), 0xd8e8a0, { t: .01 }), Math.cos(a) * .27, .18 + (i % 3) * .08, Math.sin(a) * .24, Math.sin(a) * .8, 0, -Math.cos(a) * .8); } put(g, part(Sph(.07, 8, 6), 0xff5a7a, { t: .014, e: 0x5a1020 }), .1, .36, .06); }),
  // the Mage's stand-in (a candle that tries to look like somebody) and the Cleric's candle
  wax: () => G1(g => { const c = 0xffe9c2, o = { t: .026, e: 0x4a3410 }; put(g, part(new THREE.CylinderGeometry(.34, .46, 1.15, 14), c, o), 0, .58, 0); put(g, part(Sph(.4, 16, 12), c, o), 0, 1.36, 0); put(g, part(new THREE.CylinderGeometry(.62, .7, .1, 16), c, o), 0, .05, 0); for (const [a, y, h] of [[.4, 1.02, .4], [1.9, .9, .55], [3.2, 1, .45], [4.6, .85, .5], [5.6, 1.02, .3]]) put(g, part(new THREE.CapsuleGeometry(.07, h, 3, 6), 0xfff6e2, { t: .014, e: 0x4a3a20 }), Math.sin(a) * .37, y - h * .3, Math.cos(a) * .37);
    for (const s of [-1, 1]) { put(g, part(new THREE.CapsuleGeometry(.1, .4, 4, 8), c, o), s * .52, .92, .06, 0, 0, s * 1); put(g, new THREE.Mesh(Sph(.075, 9, 7), basic(0x1a1020)), s * .15, 1.42, .36).scale.z = .5; } put(g, new THREE.Mesh(new THREE.TorusGeometry(.13, .028, 5, 12, Math.PI), basic(0x1a1020)), 0, 1.28, .38, 0, 0, Math.PI); put(g, new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .2, 5), basic(0x1a1020)), 0, 1.82, 0); }),
  candle: () => G1(g => { const c = 0xfff3dc, o = { t: .026, e: 0x4a3a18 }; put(g, part(new THREE.CylinderGeometry(.5, .58, .14, 16), 0xf2b93e, { t: .024, e: 0x4a3000 }), 0, .07, 0); put(g, part(new THREE.CylinderGeometry(.3, .34, .95, 14), c, o), 0, .58, 0); for (const [a, h] of [[.3, .4], [1.5, .28], [2.8, .5], [4.1, .3], [5.3, .42]]) put(g, part(new THREE.CapsuleGeometry(.065, h, 3, 6), 0xffffff, { t: .014, e: 0x4a3a20 }), Math.sin(a) * .29, 1 - h * .55, Math.cos(a) * .29); put(g, part(new THREE.TorusGeometry(.17, .045, 6, 12), 0xf2b93e, { t: .02, e: 0x4a3000 }), .62, .22, 0); put(g, new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .16, 5), basic(0x1a1020)), 0, 1.12, 0); }),
  ice: () => G1(g => { for (const [x, z, h, r] of [[0, 0, 1.3, .32], [.3, .1, .8, .2], [-.28, .14, .9, .22], [.05, -.3, .85, .22], [-.1, .32, .6, .18]]) put(g, part(new THREE.ConeGeometry(r, h, 5), 0xa8e8ff, { t: .014, e: 0x1a4a66 }), x, h / 2, z, z * .5, 0, -x * .5); }),
};
export { THREE, mulberry, clamp, lerp, ss, grad, toon, basic, hot, part, piece, Sph, put, canvasTex, SLIME_FACE, SLIME_HURT, LORD_FACE, LORD_MAD, glowSprite, starGeo };
