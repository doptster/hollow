// Merges a model made of dozens of small meshes into one mesh, so a crowd costs a few draw calls per monster instead of
// a hundred. Every group a pose can move becomes a bone (each vertex follows exactly one), and the per-mesh colours,
// outline widths, glow and armour zones become vertex attributes read by one shared toon shader.
import { THREE, grad, hot } from './models.js';

const isDecal = o => o.isSprite || (o.isMesh && o.material.map);
export function collect(root, joints, keep) {
  const V = { pos: [], nor: [], col: [], aux: [], idx: [], skin: [] }, m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color(), gone = [];
  const jOf = o => { for (let q = o; q; q = q.parent) { const i = joints.indexOf(q); if (i >= 0) return i; } return 0; };
  const nth = (o, name) => { for (let q = o; q; q = q.parent) if (q.userData.part === name) return true; return false; };
  root.traverse(o => {
    if (!o.isMesh || o.userData.outline || isDecal(o) || o.isSkinnedMesh) return; let q = o; while (q) { if (!q.visible) return; q = q.parent; }
    gone.push(o); const j = jOf(o); m4.identity(); for (let k = o; k && k !== joints[j]; k = k.parent) { k.updateMatrix(); m4.premultiply(k.matrix); } n3.getNormalMatrix(m4);
    const M = o.material, geo = o.geometry, P = geo.attributes.position, N = geo.attributes.normal, base = V.pos.length / 3, basicM = M.isMeshBasicMaterial;
    c.copy(M.color || c.set(0xffffff)); const hx = c.getHex(), e = M.emissive && M.emissive.getHex() ? .12 : 0, glow = basicM ? (M.transparent ? .5 : 1) : e;
    let ol = 0; for (const k of o.children) if (k.userData.outline) ol = k.material.uniforms.t.value;
    let zone = o.userData.zone || 0, req = o.userData.req || 0; if (!zone && !basicM && !keep.includes(hx)) zone = nth(o, 'head') ? 1 : nth(o, 'legs') ? 3 : nth(o, 'arms') ? 4 : 2;
    const emit = flip => { const b = V.pos.length / 3; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); V.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); if (flip) v.negate(); V.nor.push(v.x, v.y, v.z); V.col.push(c.r, c.g, c.b); V.aux.push(flip ? 0 : ol, glow, zone, req); V.skin.push(j, 0, 0, 0); }
      const I = geo.index, n = I ? I.count : P.count, neg = (m4.determinant() < 0) !== flip; for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, d = I ? I.getX(i + 1) : i + 1, f = I ? I.getX(i + 2) : i + 2; V.idx.push(b + a, b + (neg ? f : d), b + (neg ? d : f)); } };
    emit(false); if (M.side === THREE.DoubleSide) emit(true); });
  for (const o of gone) { if (joints.includes(o)) continue; // keep faces and glows that hung on a merged mesh
    for (const k of [...o.children]) if (isDecal(k) || k.isGroup) { o.updateMatrix(); k.updateMatrix(); m4.multiplyMatrices(o.matrix, k.matrix); m4.decompose(k.position, k.quaternion, k.scale); o.parent.add(k); }
    o.removeFromParent(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(V.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(V.col, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(V.aux, 4));
  if (joints.length > 1 || keep.rig) g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(V.skin, 4)); g.setIndex(V.idx); return g;
}

// ---------- shaders ----------
const RIG_PARS = '\nattribute vec4 aux;uniform vec4 uTier;uniform float uExtra;varying float vGlow;varying float vTier;varying float vPiece;\n';
// aux.z says what a vertex belongs to: 0 nothing, 1-4 a piece of the helm, chest, boots or gauntlets shown from tier aux.w,
// 5 a skin's extra; 6 is only seen without the armour, 7-10 only with it: 7 the armour itself, 8 its trim (takes the
// helm's tier colour), 9 the teeth (gold at the top tier), 10 the parts nothing may tint
const HIDE = `float hid=0.;{float z=aux.z,on=step(.1,uTier.x),tr=z<.5?9.:z<1.5?uTier.x:z<2.5?uTier.y:z<3.5?uTier.z:z<4.5?uTier.w:0.;bool show=z>6.5?on>.5:z>5.5?on<.5:z>4.5?abs(uExtra-aux.w)<.5:tr>=aux.w;if(!show){transformed=vec3(0.);hid=1.;}vGlow=aux.y;vTier=(z>.5&&z<4.5)?tr:z>6.5&&z<7.5?0.:z>7.5&&z<8.5?uTier.x:z>8.5&&z<9.5&&uTier.x>3.9?4.:-1.;vPiece=(aux.w>.5&&z<4.5)||(z>7.5&&z<8.5&&uTier.x>.9)||(z>8.5&&z<9.5&&uTier.x>3.9)?1.:0.;}`;
// one bone per vertex, or two blended by skinIndex.z (only the tongue needs that)
const ONE_BONE = s => s.replace('#include <skinbase_vertex>', '#ifdef USE_SKINNING\nmat4 oneBone=getBoneMatrix(skinIndex.x);if(skinIndex.z>0.)oneBone=oneBone*(1.-skinIndex.z/255.)+getBoneMatrix(skinIndex.y)*(skinIndex.z/255.);\n#endif')
  .replace('#include <skinnormal_vertex>', '#ifdef USE_SKINNING\nobjectNormal=mat3(oneBone)*objectNormal;\n#endif').replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\ntransformed=(oneBone*vec4(transformed,1.)).xyz;\n#endif');
const patchV = s => ONE_BONE(s).replace('#include <common>', '#include <common>' + RIG_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + HIDE);
const DITHER = 'uniform float uAlpha;float bayer(vec2 p){vec2 q=mod(floor(p),4.);float a=q.x+q.y*4.;return fract(sin(a*12.9898+3.1)*43758.5453);}';
const TC = ['#8a8398', '#c3ccd8', '#5fa4ea', '#a77bff', '#ffc53d'].map(c => new THREE.Color(c));
export function rigUniforms() { return { uTier: { value: new THREE.Vector4() }, uExtra: { value: 0 }, uTC: { value: TC }, uSkin: { value: new THREE.Vector4(1, 1, 1, 0) }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1, 1, 1) }, uRim: { value: new THREE.Vector4(.75, .85, 1, .55) }, uAlpha: { value: 1 }, uCold: { value: 0 }, uFront: { value: 0 } }; }
const FRAG_PARS = `#include <common>\n${DITHER}\nuniform vec3 uTC[5];uniform vec4 uSkin;uniform float uFlash;uniform vec3 uFlashC;uniform vec4 uRim;uniform float uCold;varying float vGlow;varying float vTier;varying float vPiece;`;
// uFront draws a character as if it stood that much nearer the camera: a boss can't hide the wearer (they only change places on screen)
const FRONT = '{vec4 fP=projectionMatrix*(mvPosition+vec4(0.,0.,uFront,0.));gl_Position.z=fP.z/fP.w*gl_Position.w;}';
// The characters' own finish: smooth painted plastic and metal, lit by a small studio reflected in it.
const TOY_COL = `#include <color_fragment>
      if(uAlpha<.995&&bayer(gl_FragCoord.xy)>uAlpha)discard;
      if(vTier>-.5){int ti=int(vTier+.5);vec3 tc=ti==1?uTC[1]:ti==2?uTC[2]:ti==3?uTC[3]:ti>=4?uTC[4]:uTC[0];float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        if(vPiece>.5)diffuseColor.rgb=tc*(.8+.3*lu);diffuseColor.rgb=mix(diffuseColor.rgb,uSkin.rgb*(.4+.9*lu),uSkin.a);}`;
export const studio = { env: null };
export function toyMat(U = rigUniforms()) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMap: studio.env, envMapIntensity: .7 }); m.U = U;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = patchV(s.vertexShader).replace('#include <common>', '#include <common>\nattribute vec2 surf;varying vec2 vSurf;uniform float uFront;').replace('#include <project_vertex>', '#include <project_vertex>\n' + FRONT).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf=surf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_PARS + 'varying vec2 vSurf;').replace('#include <color_fragment>', TOY_COL).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vPiece>.5?.26:vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vPiece>.5?.45:vSurf.y;')
      .replace('#include <opaque_fragment>', `vec3 V_=normalize(vViewPosition);float rim_=pow(1.-clamp(dot(normal,V_),0.,1.),3.);float hl_=smoothstep(-.25,.9,dot(normal,vec3(-.42,.55,.72)));outgoingLight*=mix(vec3(.5,.45,.66),vec3(.92),hl_);float mx_=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight*=mx_>.5?(.5+(mx_-.5)*.36)/mx_:1.;outgoingLight+=uRim.rgb*rim_*uRim.a*.3*(1.-vGlow);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.1,vGlow);outgoingLight=mix(outgoingLight,vec3(.55,.86,1.)*(.45+rim_*1.2),uCold);outgoingLight=mix(outgoingLight,uFlashC,uFlash);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'hollow-toy'; return m;
}
// The four torches only light the room itself, in this material (the floor has them baked in). As real lamps they would
// be worked out again for every pixel of every monster and wearer, where they hardly show.
export const torch = { uTP: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uTL: { value: new THREE.Color() } };
export function bodyMat(U = rigUniforms(), room = false) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }); m.U = U;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = patchV(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DITHER}\nuniform vec3 uTC[5];uniform vec4 uSkin;uniform float uFlash;uniform vec3 uFlashC;uniform vec4 uRim;uniform float uCold;varying float vGlow;varying float vTier;varying float vPiece;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(uAlpha<.995&&bayer(gl_FragCoord.xy)>uAlpha)discard;
      if(vTier>-.5){int ti=int(vTier+.5);vec3 tc=ti==1?uTC[1]:ti==2?uTC[2]:ti==3?uTC[3]:ti>=4?uTC[4]:uTC[0];float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        if(vPiece>.5)diffuseColor.rgb=tc*(.75+.35*lu);else if(ti>0)diffuseColor.rgb=mix(diffuseColor.rgb,tc*(.35+1.1*lu),.1+.055*vTier);
        diffuseColor.rgb=mix(diffuseColor.rgb,uSkin.rgb*(.45+.8*lu),uSkin.a);}`)
      .replace('#include <opaque_fragment>', `vec3 V_=normalize(vViewPosition);float rim_=pow(1.-clamp(dot(normal,V_),0.,1.),2.6);
        /* rounder shapes: a soft second shade, tinted plum, and highlights that never burn out */
        float hl_=smoothstep(-.1,.95,dot(normal,vec3(-.42,.55,.72)));outgoingLight*=mix(vec3(.6,.55,.72),vec3(1.),hl_);float mx_=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight*=mx_>.62?(.62+(mx_-.62)*.42)/mx_:1.;outgoingLight+=uRim.rgb*rim_*uRim.a*(1.-vGlow);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb,vGlow);outgoingLight=mix(outgoingLight,vec3(.55,.86,1.)*(.45+rim_*1.2),uCold);outgoingLight=mix(outgoingLight,uFlashC,uFlash);\n#include <opaque_fragment>`); };
  if (room) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); Object.assign(s.uniforms, torch); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTw,vTn;').replace('#include <project_vertex>', '#include <project_vertex>\nvTw=(modelMatrix*vec4(transformed,1.)).xyz;vTn=mat3(modelMatrix)*objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTP[4],uTL;varying vec3 vTw,vTn;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{vec3 tn_=normalize(vTn),ts_=vec3(0.);for(int i=0;i<4;i++){vec3 td_=uTP[i]-vTw;float tl_=length(td_),tq_=tl_/8.5;tq_*=tq_;tq_=clamp(1.-tq_*tq_,0.,1.);ts_+=getGradientIrradiance(tn_,td_/tl_)*tq_*tq_/(tl_*sqrt(tl_));}reflectedLight.directDiffuse+=ts_*uTL*RECIPROCAL_PI*diffuseColor.rgb;}'); }; }
  m.customProgramCacheKey = () => room ? 'hollow-room' : 'hollow-body'; return m;
}
const olUniform = { uOL: { value: 1 } };
export const setOutline = k => { olUniform.uOL.value = k; };
export function lineMat(U = rigUniforms()) {
  const m = new THREE.MeshBasicMaterial({ color: 0x1d1226, side: THREE.BackSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, olUniform);
    s.vertexShader = patchV(s.vertexShader).replace('#include <common>', '#include <common>\nuniform float uOL,uFront;').replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1')
      .replace('#include <project_vertex>', 'vec4 oP=vec4(transformed,1.);vec3 oNn=objectNormal;\n#ifdef USE_INSTANCING\noP=instanceMatrix*oP;oNn=mat3(instanceMatrix)*oNn;\n#endif\nvec3 oN=normalize(normalMatrix*oNn);vec4 mvPosition=modelViewMatrix*oP;mvPosition.xyz+=oN*aux.x*uOL;gl_Position=projectionMatrix*mvPosition;' + FRONT + 'if(aux.x<=0.||hid>.5)gl_Position=vec4(2.,2.,2.,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DITHER).replace('#include <color_fragment>', '#include <color_fragment>\nif(uAlpha<.995&&bayer(gl_FragCoord.xy)>uAlpha)discard;'); };
  m.customProgramCacheKey = () => 'hollow-line'; return m;
}
// The wearer's outline seen through whatever stands in front. The depth test is moved towards the camera, so their own body never counts.
function seeMat(U) {
  const m = lineMat(U), f = m.onBeforeCompile; m.color.setHex(0x5fe3c0); m.transparent = true; m.depthFunc = THREE.GreaterDepth; m.depthWrite = false; m.fog = false;
  m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('if(aux.x<=0.||hid>.5)', 'vec4 bP=projectionMatrix*(mvPosition+vec4(0.,0.,2.5,0.));gl_Position.z=bP.z/bP.w*gl_Position.w;if(aux.x<=0.||hid>.5)'); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(mod(gl_FragCoord.x+gl_FragCoord.y,5.)>3.2)discard;'); };
  m.customProgramCacheKey = () => 'hollow-see'; return m;
}
function depthMat(U) { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = patchV(s.vertexShader); }; m.customProgramCacheKey = () => 'hollow-depth'; return m; }

// ---------- rigs ----------
// A baked template; new Rig(template) makes an instance that shares the geometry.
export function bakeRig(P) {
  const joints = []; P.root.updateMatrixWorld(true); if (P.head) P.head.userData.part = 'head'; for (const k of ['legs', 'arms']) (P[k] || []).forEach(o => o.userData.part = k);
  P.root.traverse(o => { if (o.isGroup) joints.push(o); }); const direct = [].concat(...Object.values(P).map(v => Array.isArray(v) ? v : [v])).filter(o => o && o.isMesh && !isDecal(o)); joints.push(...direct);
  if (P.root.traverse) P.root.traverse(o => { if (o.isMesh && !o.userData.outline && direct.includes(o.parent) && !direct.includes(o)) o.userData.sub = 1; });
  const keep = P.keep || []; keep.rig = 1; const geo = collect(P.root, joints, keep);
  // a mesh the pose moves directly becomes an empty group with the same transform
  const map = new Map(); for (const o of direct) { const g = new THREE.Group(); g.position.copy(o.position); g.rotation.copy(o.rotation); g.scale.copy(o.scale); for (const k of [...o.children]) if (!k.userData.outline) g.add(k); o.parent && o.parent.add(g); o.removeFromParent(); map.set(o, g); }
  const swap = v => Array.isArray(v) ? v.map(swap) : map.get(v) || v; const Q = {}; for (const k in P) Q[k] = swap(P[k]);
  return { P: Q, joints: joints.map(o => map.get(o) || o), geo };
}
// models lean back a little, so the high camera sees faces instead of the tops of heads
const LEAN = -.36;
const ID = new THREE.Matrix4();
export class Rig {
  constructor(T, first) {
    if (first) { this.P = T.P; this.joints = T.joints; } else { const root = T.P.root.clone(true), m = new Map(), walk = (a, b) => { m.set(a, b); a.children.forEach((c, i) => walk(c, b.children[i])); }; walk(T.P.root, root); const cp = v => Array.isArray(v) ? v.map(cp) : v && v.isObject3D ? m.get(v) || v : v; this.P = {}; for (const k in T.P) this.P[k] = cp(T.P[k]); this.joints = T.joints.map(o => m.get(o)); }
    if (this.P.faceMat) { const old = this.P.faceMat, fm = this.P.faceMat = old.clone(); fm.map = old.map; this.P.root.traverse(o => { if (o.isMesh && o.material === old) o.material = fm; }); this.face = fm; }
    this.root = this.P.root; const U = this.U = rigUniforms(), sk = new THREE.Skeleton(this.joints, T.inv || this.joints.map(() => ID)), mk = mat => { const s = new THREE.SkinnedMesh(T.geo, mat); s.bindMode = 'detached'; s.bind(sk, ID); s.matrixAutoUpdate = false; s.frustumCulled = false; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); s.boundingBox = new THREE.Box3(); return s; };
    this.mesh = mk((T.toy ? toyMat : bodyMat)(U)); this.mesh.castShadow = true; this.mesh.customDepthMaterial = depthMat(U); this.line = mk(lineMat(U)); this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.tilt = new THREE.Group(); this.tilt.rotation.x = LEAN; this.tilt.add(this.root); this.at = this.tilt.position; this.group.add(this.tilt, this.mesh, this.line); this.mk = mk; }
  see(v) { if (v && !this.ghost) { this.ghost = this.mk(seeMat(this.U)); this.ghost.renderOrder = 8; this.group.add(this.ghost); } if (this.ghost) this.ghost.visible = v; }
  set alpha(a) { this.U.uAlpha.value = a; if (this.face) this.face.opacity = a; }
  show(v) { this.group.visible = v; }
  dispose() { this.mesh.material.dispose(); this.line.material.dispose(); this.ghost?.material.dispose(); this.mesh.customDepthMaterial.dispose(); this.mesh.skeleton.dispose(); if (this.face) this.face.dispose(); }
}
// Static scenery and instanced things share the same shader without bones.
const statU = rigUniforms(); statU.uRim.value.w = .16; const thingU = rigUniforms(); thingU.uRim.value.w = .5;
export const statMats = { body: bodyMat(statU, true), line: lineMat(statU) }, thingMats = { body: bodyMat(thingU), line: lineMat(thingU) };
export function bakeStatic(obj) { obj.updateMatrixWorld(true); const wrap = new THREE.Group(); wrap.add(obj); return collect(wrap, [wrap], []); }
export function staticMesh(obj, shadow = true) { const geo = bakeStatic(obj), g = new THREE.Group(), a = new THREE.Mesh(geo, statMats.body), b = new THREE.Mesh(geo, statMats.line); a.receiveShadow = true; a.castShadow = shadow; g.add(a, b); g.userData.geo = geo; return g; }
export class Things {
  constructor(obj, cap = 96) { const geo = bakeStatic(obj); this.a = new THREE.InstancedMesh(geo, thingMats.body, cap); this.b = new THREE.InstancedMesh(geo, thingMats.line, cap); this.b.instanceMatrix = this.a.instanceMatrix; this.a.castShadow = true; for (const m of [this.a, this.b]) { m.frustumCulled = false; m.count = 0; } this.a.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.cap = cap; this.n = 0; this.group = new THREE.Group(); this.group.add(this.a, this.b); }
  begin() { this.n = 0; }
  push(m) { if (this.n < this.cap) this.a.setMatrixAt(this.n++, m); }
  end() { this.a.count = this.b.count = this.n; this.group.visible = this.n > 0; if (this.n) this.a.instanceMatrix.needsUpdate = true; }
}
