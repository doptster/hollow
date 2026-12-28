// The Big Bite characters: unpacks the sculpts from cast-data.js, hangs them on joints, adds the armour upgrades and the
// skins' extras, and moves them. Nothing here changes the game.
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { EXTRAS, Sph, TAU, THREE, clamp, glowSprite, hot, lerp, part, piece, put, ss, toon } from './models.js';
import { collect } from './bake.js';
import { CAST, NAMES } from './cast-data.js';

const { sin, cos, abs, PI, min, max, sqrt } = Math, STEEL = 0xc3ccd8, IVORY = 0xfff2d6;
// finish: [roughness, metalness] for matte, glossy, metal, glowing and two-sided matte
const FINISH = [[.62, 0], [.2, 0], [.3, .42], [.6, 0], [.62, 0]];
const SHOW_OUTLINE = z => z === 9 ? .008 : .016;

function unpack(who) {
  const bin = atob(CAST[who]), z = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
  const raw = unzlibSync(z), hl = raw[0] | raw[1] << 8, H = JSON.parse(new TextDecoder().decode(raw.subarray(2, 2 + hl))); let o = 2 + hl;
  const planes = (n, step) => { const A = new Int32Array(n), m = n; let at = 0; for (let c = 0; c < step; c++) { let l = 0; for (let i = c; i < n; i += step) { const u = raw[o + at] | raw[o + m + at] << 8; at++; l += u & 1 ? -(u + 1) / 2 : u / 2; A[i] = l; } } o += n * 2; return A; };
  const P = planes(H.v * 3, 3), N = planes(H.v * 2, 2), I = planes(H.i, 1); return { ...H, P, N, I, S: raw.subarray(o) };
}
// ---------- armour upgrades, placed on whatever body this wearer has ----------
function upgrades(P, D) {
  const { arms, hands, legs, head, body } = P, J = n => D.joints.find(j => j[0] === n), top = D.meta.top - J('head')[3], Z = (par, m, z, req, ...a) => put(par, piece(m, z, req), ...a);
  // helm, tier 2: horns, longer at tier 3 (tier 1 colours the rim, tier 4 turns the teeth gold; the shader does those)
  for (const s of [-1, 1]) { const w = D.meta.horn || .6; Z(head, part(new THREE.ConeGeometry(.12, .3, 12), IVORY, { t: .016 }), 1, 2, s * (w + .06), top + .2, .05, 0, 0, -s * 1.1); Z(head, part(Sph(.118, 12, 8), IVORY, { t: .016 }), 1, 2, s * (w + .19), top + .27, .05); Z(head, part(new THREE.ConeGeometry(.115, .42, 12), IVORY, { t: .014 }), 1, 3, s * (w + .25), top + .47, .05, 0, 0, -s * .22); }
  // chest: rounded shoulder plates, a collar, spikes, a gem
  arms.forEach((a, i) => { const s = i ? 1 : -1, q = J(i ? 'armR' : 'armL'), h = J(i ? 'handR' : 'handL'), k = clamp(.75 + (D.meta[i ? 'armR' : 'armL'].ar - .07) * 5, .75, 1.15), dx = h[2] - q[2], dy = h[3] - q[3], dz = h[4], L = Math.hypot(dx, dy, dz) || 1;
    const X = dx * .34, Y = dy * .34 + .02, W = dz * .34; Z(a, part(new THREE.SphereGeometry(.23 * k, 18, 8, 0, TAU, 0, PI * .5), STEEL, { t: .016 }), 2, 1, X, Y, W, 0, 0, -s * .75); Z(a, part(new THREE.TorusGeometry(.225 * k, .035, 7, 20).rotateX(PI / 2), STEEL, { t: .012 }), 2, 1, X, Y, W, 0, 0, -s * .75);
    Z(a, part(new THREE.ConeGeometry(.075 * k, .26, 10), STEEL, { t: .014 }), 2, 3, X + s * .21 * k, Y + .2 * k, W, 0, 0, -s * .8);
    // gauntlets: a cuff just above the hand, wider and spiked at higher tiers
    const r = D.meta[i ? 'armR' : 'armL'].r, C = (m, req, f, ...e) => { const g = Z(a, m, 4, req, dx * f, dy * f, dz * f); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); return g; }, f = 1 - r * 1.0 / L;
    C(part(new THREE.CylinderGeometry(r * 1.05, r * .78, r * 1.1, 16), STEEL, { t: .014 }), 1, f - .06); C(part(new THREE.TorusGeometry(r * 1.02, r * .2, 8, 20).rotateX(PI / 2), STEEL, { t: .012 }), 2, f - .06 - r * .55 / L); for (let n = 0; n < 5; n++) { const b = n / 5 * TAU, c = C(part(new THREE.ConeGeometry(r * .22, r * .6, 8).rotateZ(-PI / 2).translate(r * 1.15, 0, 0).rotateY(b), STEEL, { t: .01 }), 3, f - .06 - r * .5 / L); c.updateMatrix(); }
    if (!i) return; });
  const ny = D.meta.neck; Z(body, part(new THREE.TorusGeometry(D.meta.nr * .82, .06, 8, 26), STEEL, { t: .014 }), 2, 2, 0, ny - .1, 0, PI / 2); Z(body, new THREE.Mesh(new THREE.OctahedronGeometry(.075), hot(.45, 2, 1.6)), 2, 3, 0, ny - .22, D.meta.nr * .86); Z(body, part(new THREE.TorusGeometry(D.meta.nr * .95, .05, 8, 26), 0xf2c14e, { t: .014 }), 2, 4, 0, ny - .2, 0, PI / 2);
  // boots: an ankle ring, a toe cap, little wings
  legs.forEach((l, i) => { const s = i ? 1 : -1, j = J(i ? 'legR' : 'legL'), r = D.meta.leg.r, hid = D.meta.leg.hid; if (r > .08 || !hid) Z(l, part(new THREE.TorusGeometry(r * .82, r * .3, 8, 18), STEEL, { t: .012 }), 3, 1, s * .02, r * 1.5 - j[3] + (hid ? -.02 : .03), hid ? .14 : .01, PI / 2);
    Z(l, part(Sph(r * .86, 12, 8), STEEL, { t: .012 }), 3, 2, s * .025, r * .72 - j[3], (hid ? .27 : .07 + r * .75) - j[4]).scale.set(1.02, .85, .85); for (const n of [0, 1]) Z(l, part(Sph(1, 10, 7), 0xf7f5ee, { t: .01 }), 3, 3, s * (r * .95 + .06 + n * .05), r * 1.4 - j[3] + n * .07, -.1 - n * .05, -.5, 0, -s * .5).scale.set(.03, .06, .14 - n * .03); });
}
// what a skin adds: worn on top of whatever shape the armour took
function extras(P, D) {
  const top = D.meta.crown - D.joints.find(j => j[0] === 'head')[3], hp = P.head, X = (n, m, par, ...a) => put(par, piece(m, 5, EXTRAS.indexOf(n) + 1), ...a);
  X('bucket', part(new THREE.CylinderGeometry(.42, .34, .4, 22, 1, true), 0, { mat: toon(0x9aa6b4, 0, THREE.DoubleSide), t: .016 }), hp, 0, top + .1, -.02, PI, 0, .14); X('bucket', part(new THREE.CylinderGeometry(.34, .34, .03, 22), 0x8a96a4, { t: .014 }), hp, -.028, top + .3, -.02, 0, 0, .14); X('bucket', part(new THREE.TorusGeometry(.42, .02, 6, 22), 0xd8dee6, { t: .008 }), hp, .03, top - .1, -.02, PI / 2, .14, 0);
  X('halo', new THREE.Mesh(new THREE.TorusGeometry(.36, .04, 8, 32), hot(1.9, 1.6, .8)), hp, 0, top + .26, -.05, PI / 2 - .2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; X('crown', part(new THREE.ConeGeometry(.08, .34, 6), 0x5a2a8a, { t: .012 }), hp, sin(a) * .36, top + .16, cos(a) * .36); X('crown', new THREE.Mesh(Sph(.045, 8, 6), hot(1.3, .5, 2.2)), hp, sin(a) * .36, top + .36, cos(a) * .36); } X('crown', part(new THREE.TorusGeometry(.36, .06, 8, 26), 0x5a2a8a, { t: .012 }), hp, 0, top + .02, 0, PI / 2);
  for (let i = 0; i < 4; i++) X('plume', part(Sph(1, 12, 9), 0xf7f7f2, { t: .012 }), hp, .06 + i * .03, top + .12 + i * .15, -.08 - i * i * .055, -.5 - i * .3).scale.set(.07, .17, .13);
  const kx = D.meta.nr * .9; X('keys', part(new THREE.TorusGeometry(.12, .022, 6, 18), 0xc9a227, { t: .008 }), P.body, -kx, D.meta.neck - .34, .24, 0, .5); for (const o of [-.3, 0, .3]) X('keys', part(new THREE.BoxGeometry(.035, .2, .03), 0xf2c14e, { t: .008 }), P.body, -kx + o * .25, D.meta.neck - .54, .27, 0, .5, o);
}
// ---------- one character, ready for a Rig ----------
export const biteOf = w => w ? NAMES[w.n] || 'brenda' : 'empty';
export function makeBite(who) {
  const D = unpack(who), groups = D.joints.map(([n, p, x, y, z]) => { const g = new THREE.Group(); g.name = n; const q = p >= 0 ? D.joints[p] : [0, 0, 0, 0, 0]; g.position.set(x - q[2], y - q[3], z - q[4]); return g; }), G = n => groups[D.joints.findIndex(j => j[0] === n)];
  D.joints.forEach(([, p], i) => { if (p >= 0) groups[p].add(groups[i]); });
  // the highest point of the helm and how wide it is at the brow, for hats and horns; tip is the very top, for speech bubbles
  { let hi = 0, wd = 0, tip = 0, o = 0; for (const [, , j, z, n] of D.parts) { if (z >= 7 && z < 10) for (let i = o; i < o + n; i++) tip = max(tip, D.P[i * 3 + 1] / 1000 - 1.8); if (z === 7 && D.joints[j][0] === 'head') for (let i = o; i < o + n; i++) { const x = D.P[i * 3] / 1000 - 1.8, y = D.P[i * 3 + 1] / 1000 - 1.8, zz = D.P[i * 3 + 2] / 1000 - 1.8; if (abs(x) < .2 && abs(zz) < .3) hi = max(hi, y); if (abs(y - D.meta.top - .15) < .12 && abs(zz) < .2 && abs(x) < .8) wd = max(wd, abs(x)); } o += n; } D.meta.crown = min(hi, D.meta.top + 1.05); D.meta.horn = min(wd || .55, .7); D.meta.tip = tip; D.meta.headY = D.joints.find(j => j[0] === 'head')[3];
    // where a promotion hat sits: the crown, or lower down where a crest, a knot or a horn sticks up. A lid carries its hat with it.
    const li = D.joints.findIndex(j => j[0] === 'lid'); D.meta.hat = { brenda: 2.52, pip: 2.02, lute: 2.06, chef: 2.46 }[who] || D.meta.crown; D.meta.lid = li >= 0 ? [D.joints[li][3], D.joints[li][4], D.joints[li][2]] : null; }
  const P = { bite: who, root: groups[0], body: G('body'), head: G('head'), face: G('face'), wink: G('wink'), eyes: [G('eyeL'), G('eyeR')], arms: [G('armL'), G('armR')], hands: [G('handL'), G('handR')], legs: [G('legL'), G('legR')], tongue: [0, 1, 2].map(i => G('tongue' + i)), lid: G('lid'), lute: G('lute'), worn: true, meta: D.meta };
  for (const a of P.arms) a.rotation.order = 'YXZ'; P.at = { face: P.face?.position.clone(), lid: P.lid?.position.clone(), lute: P.lute?.position.clone() };
  upgrades(P, D); extras(P, D); const g0 = collect(P.root, groups, []), n0 = g0.attributes.position.count, n = D.v + n0, nd = D.parts.reduce((a, p) => a + (p[1] === 4 ? p[4] : 0), 0), id = D.parts.reduce((a, p) => a + (p[1] === 4 ? p[5] : 0), 0);
  const pos = new Float32Array((n + nd) * 3), nor = new Float32Array((n + nd) * 3), col = new Float32Array((n + nd) * 3), aux = new Float32Array((n + nd) * 4), surf = new Float32Array((n + nd) * 2), skin = new Uint8Array((n + nd) * 4), idx = new Uint16Array(g0.index.count + D.i + id), c = new THREE.Color();
  let v = 0, q = 0, b = 0, io = 0, hw = 0, sk = 0;
  for (const [hex, fin, j, z, nv, ni, tongue, fine] of D.parts) { c.setHex(hex); const v0 = v; for (let i = 0; i < nv; i++, v++, b++) { for (let k = 0; k < 3; k++) pos[v * 3 + k] = D.P[b * 3 + k] / 1000 - 1.8; let x = D.N[b * 2] / 127, y = D.N[b * 2 + 1] / 127; const w = 1 - abs(x) - abs(y); if (w < 0) { const a = (1 - abs(y)) * (x < 0 ? -1 : 1), e = (1 - abs(x)) * (y < 0 ? -1 : 1); x = a; y = e; } const l = Math.hypot(x, y, w) || 1; nor[v * 3] = x / l; nor[v * 3 + 1] = y / l; nor[v * 3 + 2] = w / l; col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; aux[v * 4] = fin === 3 || fin === 4 || fine ? 0 : SHOW_OUTLINE(z); aux[v * 4 + 1] = fin === 3 ? 1 : 0; aux[v * 4 + 2] = z; surf[v * 2] = FINISH[fin][0]; surf[v * 2 + 1] = FINISH[fin][1]; if (tongue) { skin[v * 4] = D.S[sk++]; skin[v * 4 + 1] = D.S[sk++]; skin[v * 4 + 2] = D.S[sk++]; } else skin[v * 4] = j; }
    hw = 0; const q0 = q; for (let i = 0; i < ni; i++) { const t = hw - D.I[io++]; if (t === hw) hw++; idx[q++] = v0 + t; }
    if (fin === 4) { const d = v; for (let i = 0; i < nv; i++, v++) { for (let k = 0; k < 3; k++) { pos[v * 3 + k] = pos[(v0 + i) * 3 + k]; nor[v * 3 + k] = -nor[(v0 + i) * 3 + k]; col[v * 3 + k] = col[(v0 + i) * 3 + k]; } for (let k = 0; k < 4; k++) { aux[v * 4 + k] = aux[(v0 + i) * 4 + k]; skin[v * 4 + k] = skin[(v0 + i) * 4 + k]; } surf[v * 2] = .62; } for (let i = 0; i < ni; i += 3) { idx[q++] = idx[q0 + i] - v0 + d; idx[q++] = idx[q0 + i + 2] - v0 + d; idx[q++] = idx[q0 + i + 1] - v0 + d; } } }
  { const A = g0.attributes, v0 = v; for (let i = 0; i < n0; i++, v++) { const j = A.skinIndex.getX(i), J = D.joints[j]; for (let k = 0; k < 3; k++) { pos[v * 3 + k] = A.position.array[i * 3 + k] + J[2 + k]; nor[v * 3 + k] = A.normal.array[i * 3 + k]; col[v * 3 + k] = A.color.array[i * 3 + k]; } for (let k = 0; k < 4; k++) aux[v * 4 + k] = A.aux.array[i * 4 + k]; surf[v * 2] = .28; surf[v * 2 + 1] = .45; skin[v * 4] = j; } for (let i = 0; i < g0.index.count; i++) idx[q++] = v0 + g0.index.getX(i); g0.dispose(); }
  const geo = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aux', aux, 4], ['surf', surf, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(skin, 4)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const glow = glowSprite(who === 'empty' ? 0x5fe3c0 : 0xffcf3a, 1.0, .16); glow.position.set(0, D.meta.top + .32 - D.joints.find(j => j[0] === 'head')[3], D.meta.front + .1); P.head.add(glow); P.glow = glow;
  return { P, joints: groups, geo, toy: true, inv: D.joints.map(j => new THREE.Matrix4().makeTranslation(-j[2], -j[3], -j[4])) };
}

// ---------- how they move ----------
const hump = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return sin(t * PI); };
// Each class swings, throws or waves in its own way. a is [left arm, right arm], h their hands, u the attack from 0 to 1.
// Arms lift out to the side first and then sweep across the front, clear of the helm, so the weapon is always in view.
const sweep = (P, S, off, from, to, lift, twist, back = 0) => { const u = S.u, a = P.arms[1], h = P.hands[1], L = ss(0, .16, u) * off, k = ss(.2, .46, u), y = back ? lerp(to, from, k) : lerp(from, to, k), t = y / (abs(from) + abs(to)) * 2; a.rotation.set(-.1 * L, y * L, lift * L); h.rotation.set(.35 * L, 0, -(1.0 + lift * .6) * L); P.body.rotation.y += t * twist * L; P.body.rotation.x += .16 * k * L; P.body.position.z += .14 * k * L; };
const chop = (P, S, off) => sweep(P, S, off, .75, -1.7, 1.05, .5, S.side < 0);
const wave = (P, S, off) => { const u = S.u, a = P.arms[1], h = P.hands[1], up = ss(0, .2, u) * (1 - ss(.24, .42, u)), dn = ss(.24, .42, u) * off; a.rotation.set(-.35 * dn, .5 * up - .85 * dn, 1.15 * up + .35 * dn); h.rotation.set(-.3 * up + 1.05 * dn, 0, -.45 * up); P.body.rotation.y += .3 * up - .35 * dn; P.body.rotation.x += .16 * dn - .12 * up; P.body.position.z += .1 * dn; };
const HIT = {
  crusader: chop, cleric: wave, necro: wave, mage: wave,
  assassin(P, S, off) { const u = S.u, k = S.side > 0 ? 1 : 0, s = k ? 1 : -1, up = ss(0, .16, u) * (1 - ss(.18, .36, u)), dn = ss(.18, .36, u) * off; P.arms[k].rotation.set(-.2 * dn, s * (.8 * up - 1.35 * dn), s * (1.0 * up + .55 * dn)); P.hands[k].rotation.set(.8 * dn, 0, -s * .5 * up); P.arms[1 - k].rotation.set(.7 * dn, 0, -s * .3 * dn); P.body.rotation.y += s * (.5 * up - .8 * dn); P.body.rotation.x += .26 * dn; P.body.position.z += .2 * dn; },
  berserker(P, S, off) { P.body.rotation.y -= ss(.02, .85, S.u) * TAU; const L = off * ss(0, .15, S.u); P.arms[1].rotation.set(0, 0, 1.0 * L); P.hands[1].rotation.set(.4 * L, 0, -.9 * L); P.arms[0].rotation.set(0, 0, -1.1 * L); P.body.rotation.z += .14 * sin(S.u * PI); },
  ranger(P, S, off) { if (P.bite !== 'twig') { const u = S.u, back = ss(0, .24, u) * (1 - ss(.26, .42, u)), go = ss(.26, .42, u) * off; P.arms[1].rotation.set(-.3 * go, .8 * back - 1.0 * go, 1.35 * back + .5 * go); P.hands[1].rotation.set(1.2 * back + 1.5 * go, 0, -.6 * back); P.arms[0].rotation.set(-.6 * back, 0, -.5 * back); P.body.rotation.y += .6 * back - .5 * go; P.body.rotation.x += .24 * go - .16 * back; return; }
    const u = S.u, d = ss(0, .3, u) * (1 - ss(.42, .52, u)); P.arms[0].rotation.set(-.55 * off, .45 * off, 0); P.arms[1].rotation.set(-.8 * off, -.9 * off + 1.0 * d, .3 * d); P.body.rotation.y -= .35 * off; P.hands[0].rotation.z = .5 * hump(.45, .8, u); },
  bard(P, S) { P.arms[1].rotation.x = -.15 + sin(S.u * TAU) * .5; P.body.rotation.x -= .12 * sin(S.u * PI); P.lute && (P.lute.rotation.z = .16 * sin(S.u * TAU)); },
  goose(P, S, off) { const j = hump(.1, .6, S.u); P.body.rotation.x += .5 * j; P.body.position.z += .3 * j; P.arms.forEach((a, i) => a.rotation.z = (i ? 1 : -1) * .7 * j); P.hands[1].rotation.x = 1.1 * j * off; },
};
export function poseBite(P, cls, S) {
  const T = S.T, mv = S.mv, s = sin(S.ph), up = abs(s), B = P.body, on = P.worn, hop = S.jump >= 0, c = S.cast > 0 ? S.cast : 0, idle = 1 - mv, empty = P.bite === 'empty', wide = P.meta.leg.hid ? .5 : 1;
  // the body bounces, waddles and squashes like a toy with something heavy on its head
  const sq = 1 - .24 * S.land + .07 * (up - .5) * mv + sin(T * 2.4) * .014 * idle; B.scale.set(1 / sqrt(sq), sq, 1 / sqrt(sq)); B.position.set(0, up * .1 * mv, 0); B.rotation.set(.14 * mv + (S.dash ? .42 : 0) - .3 * S.hurt, s * .1 * mv, s * .085 * mv + (idle && cls === 'bard' ? sin(T * 3) * .05 : 0)); if (hop) B.rotation.x = -S.jump * TAU;
  P.legs.forEach((l, i) => { const k = i ? -1 : 1; l.rotation.x = (s * k * .85 * mv + (hop ? (i ? -.4 : -.9) : 0) + (S.dash ? k * .7 : 0)) * wide; if (P.meta.leg.hid) l.position.y = (l.userData.y ??= l.position.y) + max(0, -s * k) * .07 * mv; });
  P.arms.forEach((a, i) => { const k = i ? 1 : -1; a.rotation.set(s * -k * .38 * mv + sin(T * 2.4 + i) * .05 * idle + (S.dash ? .7 : 0), 0, k * (.05 + .05 * sin(T * 2.4) + .55 * S.hurt + .06 * up * mv)); }); P.hands.forEach(h => h.rotation.set(0, 0, 0));
  // the helm lags behind the body, and the curse inside it has opinions
  // (in play it tips up a little when it faces the camera, so you see the mouth and whoever is in it)
  const tip = S.yaw == null ? 0 : -.2 * max(0, cos(S.yaw * .8)), bite = S.u >= 0 ? hump(.2, .6, S.u) : 0, look = S.look * .3; P.head.rotation.set(-.12 * mv * (1 - up) + .28 * S.hurt + sin(T * 2.4 - .7) * .025 * idle + tip, look, -s * .1 * mv); P.head.position.y = (P.head.userData.y ??= P.head.position.y) + (.035 * up * mv);
  if (S.u >= 0) { const off = 1 - ss(.72, 1, S.u); if (HIT[cls]) HIT[cls](P, S, off); P.head.rotation.x += .22 * bite; P.head.rotation.y -= P.body.rotation.y * (cls === 'berserker' ? 0 : .45); }
  if (S.guard) { P.arms[0].rotation.set(-.5, .6, .1); B.position.y -= .05; }
  if (c) { const k = ss(0, .25, c) * (1 - ss(.85, 1, c) * .4); if (cls === 'bard') { P.arms[1].rotation.x = -.2 + sin(T * 34) * .3; B.rotation.x -= .16 * k; } else P.arms.forEach((a, i) => a.rotation.set(-.3 * k, 0, (i ? 1 : -1) * (1.45 + .12 * sin(T * 22)) * k)); if (cls !== 'bard') P.hands.forEach((h, i) => h.rotation.z = (i ? -1.25 : 1.25) * k); P.head.rotation.x -= .3 * k; B.position.y += .08 * k; }
  { const k = 1 + .1 * bite + .13 * c, f = 1 + .2 * bite; P.head.scale.set(k, k * (1 - .1 * bite), k * f); }
  // its eyes: they follow what it wants to eat, blink out of step with the wearer, and go wide when a skill goes off
  P.glow.visible = on; const bl = (T * .23 + .6) % 1 < .03 ? .12 : 1, wd = 1 + .3 * c + .15 * bite; P.eyes.forEach((e, i) => { e.scale.set(wd, wd * bl * (S.hurt > .3 ? .5 : 1), wd); e.rotation.set(sin(T * .7) * .12, S.look * .6 + (empty ? sin(T * .5) * .35 : sin(T * .43) * .15), 0); });
  if (P.face) { const f = P.face, r = P.meta.r || .31; if (on) { f.position.copy(P.at.face); f.scale.setScalar(1); f.rotation.set(sin(T * 2.4) * .04, S.look * .2 + sin(T * .9) * .06, s * .06 * mv); f.position.y += .02 * sin(T * 2.4) - .03 * bite; f.position.z -= .1 * bite + .05 * S.hurt; } else { f.position.set(0, .43, .03); f.scale.setScalar(.5 / r); f.rotation.set(0, 0, 0); } }
  if (P.wink) P.wink.scale.set(1, S.blink ? .1 : S.hurt > .3 ? .35 : 1, 1);
  P.tongue.forEach((g, i) => g.rotation.set((i ? .08 : .1) + (i ? .2 : .32) * mv + (S.dash ? .3 : 0) + sin(T * 5.2 - i * 1.1) * (.07 + .13 * mv) + .35 * c, sin(T * 3.1 - i * .9) * (.16 + .2 * mv) + (S.u >= 0 ? .5 * sin(S.u * TAU) * S.side : 0), 0));
  if (P.lid) { const pop = c > .1 ? sin(min(1, c) * PI) : 0, ch = P.bite === 'chef'; P.lid.rotation.z = -(ch ? abs(sin(T * 8)) * .05 + abs(sin(T * 21)) * .02 + .1 * up * mv : sin(T * 9) * .05); P.lid.position.copy(P.at.lid); P.lid.position.y += (ch ? .4 : .8) * pop + .05 * bite; }
}
