// Poses: where every joint is this frame, worked out from the state the game already has. Nothing here changes the game.
import { SLIME_FACE, SLIME_HURT, LORD_FACE, LORD_MAD, TAU, clamp, lerp, ss } from './models.js';

const { sin, cos, abs, PI, min, max, exp } = Math;
const ONE = [1, 1];
const caster = (P, S, s, mv, glow) => {
  const st = P.arms[1], off = P.arms[0], c = S.cast;
  st.rotation.set(-.15 - s * .1 * mv + sin(S.T * 2.4) * .03, 0, .5); off.rotation.z = -.22;
  if (S.u >= 0) { const u = S.u; st.rotation.set(.35 * sin(min(1, u * 5) * PI) - .15 - 1.5 * ss(.12, .4, u) * (1 - ss(.65, 1, u)), -.2, .5); P.body.rotation.y += .3 * sin(u * PI); P.body.rotation.x += .16 * sin(clamp((u - .15) / .6, 0, 1) * PI); }
  if (c > 0) { const k = ss(0, .2, c) * (1 - ss(.85, 1, c) * .5); st.rotation.set(lerp(-.15, -2.8, k), 0, .5); off.rotation.set(-2.5 * k, 0, -.35 * k - .1); P.body.rotation.x -= .14 * k; }
  if (glow) glow.scale.setScalar(1 + (S.u >= 0 ? .4 : 0) + (c > 0 ? .7 : 0) + sin(S.T * 5) * .08);
};
const CLASS = {
  crusader(P, S, s, mv) { P.arms[0].rotation.set(-.7 + sin(S.T * 2.4) * .03, .25, -.35); if (S.u < 0) P.arms[1].rotation.set(-.45 - s * .3 * mv, 0, .22); if (S.dash) P.arms[0].rotation.set(-1.5, .6, -.2); if (S.guard) { P.arms[0].rotation.set(-1.4, .7, -.1); P.body.position.y -= .05; } if (S.cast > 0) P.arms[1].rotation.set(-2.9 * ss(0, .3, S.cast), 0, .2); },
  assassin(P, S, s, mv) { if (S.u < 0 && !S.dash) P.arms.forEach((a, i) => { a.rotation.x += -.25; a.rotation.z += (i ? 1 : -1) * .1; }); if (S.u >= 0) { const o = P.arms[S.side > 0 ? 0 : 1]; o.rotation.set(.5 * sin(S.u * PI), 0, (S.side > 0 ? -1 : 1) * .5); } if (S.cast > 0) P.arms.forEach((a, i) => a.rotation.set(-1.5, (i ? 1 : -1) * -1.1 * ss(0, .5, 1 - S.cast), (i ? 1 : -1) * .5)); P.body.rotation.x += .08; },
  mage(P, S, s, mv) { caster(P, S, s, mv, P.orb); if (P.halo) P.halo.material.opacity = .55 + .25 * sin(S.T * 5); },
  ranger(P, S, s, mv) { const a = S.u >= 0 ? sin(min(1, S.u * 1.15) * PI) : 0, r = S.u > .55 ? 1 - ss(.55, .7, S.u) : 1; P.arms[0].rotation.set(-.25 - 1.3 * a - s * .3 * mv * (1 - a), 0, -.2); P.bow.rotation.x = PI / 2 * a; P.arms[1].rotation.set(-.2 - 1.2 * a + s * .3 * mv * (1 - a), -.6 * a * r + .5 * a * (1 - r), .2 + .3 * a); P.body.rotation.y += -.35 * a; if (S.cast > 0) { P.arms[0].rotation.set(-2.6, 0, -.2); P.arms[1].rotation.set(-2.2, -.3, .3); } },
  necro(P, S, s, mv) { caster(P, S, s, mv, P.orb); P.body.position.y += .05 + sin(S.T * 1.8) * .035; P.legs.forEach(l => l.rotation.x *= .35); },
  berserker(P, S, s, mv) { if (S.u < 0) P.arms[1].rotation.set(-.5 - s * .3 * mv, 0, .35); if (S.u >= 0) { P.body.rotation.y = -ss(0, 1, S.u) * TAU; P.arms[1].rotation.set(-1.4, 0, 1.2); P.arms[0].rotation.set(-1.2, 0, -1.1); P.body.rotation.z = .16 * sin(S.u * PI); } if (S.cast > 0) { P.arms.forEach((a, i) => a.rotation.set(-2.2, 0, (i ? 1 : -1) * .9)); P.head.rotation.x = -.4; } },
  cleric(P, S, s, mv) { caster(P, S, s, mv, P.orb); P.halo.position.y = P.HC + .58 + sin(S.T * 2) * .03; P.halo.rotation.z = S.T * .5; },
  bard(P, S, s, mv) { const st = S.u >= 0 ? sin(S.u * TAU) : sin(S.T * 6) * .15; P.arms[0].rotation.set(-1, .5, -.2); P.arms[1].rotation.set(-.75 + st * .45, -.55, .15); if (S.cast > 0) { P.arms[0].rotation.set(-1.4, .5, -.4); P.arms[1].rotation.set(-1.2 + sin(S.T * 34) * .35, -.6, .1); P.body.rotation.x -= .15; } P.lute.rotation.z = .75 + sin(S.T * 2.4) * .03; if (!mv) P.body.rotation.z = sin(S.T * 3) * .05; },
  goose(P, S, s, mv) { P.body.rotation.z = s * .13 * mv; const pk = S.u >= 0 ? sin(min(1, S.u * 1.2) * PI) : 0; P.neck.rotation.x = 1.1 * pk + (1 - pk) * (sin(S.T * 2.4) * .05 + .12 * mv + (S.cast > 0 ? -.4 : 0)); P.body.position.z = .12 * pk; const flap = S.dash || S.cast > 0; P.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (flap ? 1 + sin(S.T * 34) * .5 : .1 + .08 * mv * abs(s)))); },
};
// S: T time, ph walk phase, mv 0-1 how much it is walking, u attack progress (-1 none), side, cast 1-0, jump 0-1 (-1 none),
// dash, guard, hurt 1-0, look (head turn), land 1-0 (squash), blink
export function poseHero(P, cls, S) {
  const s = sin(S.ph), mv = S.mv, T = S.T, j = S.jump >= 0, B = P.body;
  B.rotation.set(.13 * mv + (S.dash ? .4 : 0) - .3 * S.hurt, 0, 0); B.position.set(0, abs(s) * .085 * mv + sin(T * 2.4) * .014 * (1 - mv), 0);
  const br = 1 + sin(T * 2.4) * .012 * (1 - mv), sq = 1 - .22 * S.land + .06 * abs(s) * mv; const bs = P.bs || ONE; B.scale.set(bs[0] / Math.sqrt(sq), bs[1] * sq * br, bs[0] / Math.sqrt(sq));
  if (j) B.rotation.x = -S.jump * TAU;
  P.legs.forEach((l, i) => { const k = i ? -1 : 1; l.rotation.x = s * k * .8 * mv + (j ? (i ? -.4 : -.9) : 0) + (S.dash ? k * .7 : 0); });
  P.arms.forEach((a, i) => { const k = i ? 1 : -1; a.rotation.set(-s * k * .7 * mv + sin(T * 2.4 + i) * .04 + (S.dash ? .9 : 0), 0, k * (.14 + .04 * sin(T * 2.4) + .5 * S.hurt)); });
  if (P.head) P.head.rotation.set(-.1 * mv + .25 * S.hurt, S.look * .55, -s * .03 * mv);
  if (S.u >= 0) { const u = S.u, k = S.side, arm = P.arms[k > 0 ? 1 : 0], sw = u < .2 ? lerp(0, 1.15, u / .2) : lerp(1.15, -1.35, ss(.2, .55, u)), off = 1 - ss(.75, 1, u);
    arm.rotation.set(-1.5 * sin(min(1, u * 1.6) * PI * .5) * off, k * sw * 1.2 * off, k * .2); B.rotation.y = k * (.3 * sin(min(1, u * 5) * PI) - .5 * sin(clamp((u - .2) / .8, 0, 1) * PI)); B.position.z = .1 * sin(clamp((u - .15) / .6, 0, 1) * PI); }
  if (P.braid) P.braid.forEach((b, i) => { b.rotation.x = -.16 * mv - (S.dash ? .4 : 0) + sin(T * 2.2 - i * .5) * .04 + (j ? .3 : 0); b.rotation.z = sin(S.ph * .5 - i * .6) * .18 * mv + sin(T * 1.7 - i * .4) * .03; });
  if (P.tail) P.tail.forEach((g, i) => { g.rotation.x = .28 * mv + (S.dash ? .5 : 0) + sin(T * 4 - i * .9) * (.08 + .12 * mv); g.rotation.y = sin(T * 2.6 - i) * .15; });
  if (P.tails) P.tails.forEach((g, i) => { g.rotation.x = .5 * mv + (S.dash ? .7 : 0) + (S.u >= 0 ? .3 * sin(S.u * PI) : 0) + sin(T * 3.2 + i) * (.04 + .1 * mv); g.rotation.z = (i ? 1 : -1) * .08 * mv; });
  if (CLASS[cls]) CLASS[cls](P, S, s, mv);
  if (P.faces) P.faceMat.map = S.blink || S.hurt > .3 ? P.faces[1] : P.faces[0];
}
// The empty armour: the class pose without a class, plus the glow in its visor.
export function poseArmour(P, S) { poseHero(P, '', S); P.eyes.forEach(e => e.scale.setScalar(S.blink ? .15 : 1 + .15 * sin(S.T * 4))); P.glow.material.opacity = .35 + .15 * sin(S.T * 2.4); }

// ---------- monsters: e is the game's own monster, A the view's small state (ph walk phase, mv, T) ----------
const wind = (e, d) => 1 - max(0, e.mt) / d;
export const MON = {
  slime(P, e, A) { const q = sin(A.T * 7 + A.off), air = max(0, q), sq = 1 + (q > 0 ? .16 * q : .2 * q) - .35 * A.bite * (1 - A.bite) * 4 * .5; P.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); P.body.position.y = air * .32; P.body.position.z = .25 * sin(A.bite * PI); P.faceMat.map = e.flash > -.1 && (e.flash > 0 || e.frz > 0 || e.stun > 0) ? SLIME_HURT : SLIME_FACE; },
  skel(P, e, A) { const s = sin(A.ph), b = sin(A.bite * PI); P.legs[0].rotation.x = s * .7 * A.mv; P.legs[1].rotation.x = -s * .7 * A.mv; P.body.position.y = abs(s) * .06; P.body.rotation.set(.12 * A.mv + .3 * b, 0, s * .06); P.arms[0].rotation.set(-1.25 + s * .15, 0, -.15); P.arms[1].rotation.set(-1.1 - s * .15 - 1.5 * sin(min(1, A.bite * 1.4) * PI), 0, .15); P.head.rotation.set(0, sin(A.T * 3) * .12, sin(A.T * 11) * .05); },
  bat(P, e, A) { const f = sin(A.T * 20 + A.off); P.wings.forEach((w, k) => w.rotation.y = (k ? -1 : 1) * f * .95); P.body.position.y = .75 - f * .09 + sin(A.T * 3 + A.off) * .1 - .35 * sin(A.bite * PI); P.body.rotation.x = .18 + .5 * sin(A.bite * PI); P.body.rotation.z = sin(A.T * 4.5) * .12; },
  gob(P, e, A) { const s = sin(A.ph), k = e.cd < .5 && !(e.stun > 0) && !(e.frz > 0) ? 1 - max(0, e.cd) / .5 : 0, rel = A.shot; P.legs[0].rotation.x = s * .7 * A.mv; P.legs[1].rotation.x = -s * .7 * A.mv; P.body.position.y = abs(s) * .05 * A.mv; const aim = max(k, rel);
    P.arms[0].rotation.set(lerp(-.3 - s * .3, -1.5, aim), lerp(0, -.2, aim), -.1); P.arms[1].rotation.set(lerp(s * .4, -1.35 + rel * .3, aim), lerp(0, .5 - .9 * rel, aim), .15); P.body.rotation.y = -.35 * aim; P.head.rotation.set(0, .3 * aim, sin(A.T * 5) * .06); },
  beetle(P, e, A) { const c = e.mode === 'charge', a = e.mode === 'aim', s = sin(A.ph * (c ? 2.4 : 1)); P.legs.forEach((l, k) => l.rotation.x = (k % 2 ? 1 : -1) * (a ? sin(A.T * 34 + k) * .5 : s * (c ? .95 : .45 * A.mv))); const w = a ? wind(e, .6) : 0; P.body.rotation.x = c ? .2 : a ? -.12 - .14 * w : 0; P.body.position.y = abs(s) * .03 + (a ? abs(sin(A.T * 24)) * .05 : 0); P.body.position.z = a ? -.28 * w : 0; },
  mole(P, e, A) { const s = sin(A.ph), b = sin(A.bite * PI); P.body.rotation.set(.3 * b, 0, s * .1 * A.mv); P.body.position.y = abs(s) * .05 * A.mv; P.feet[0].position.z = .1 + s * .08 * A.mv; P.feet[1].position.z = .1 - s * .08 * A.mv; P.paws.forEach((p, k) => p.rotation.x = -1.5 * b + (k ? 1 : -1) * s * .35); },
  acolyte(P, e, A) { const s = sin(A.ph), c = e.mode === 'cast' ? 1 : 0; P.body.rotation.z = s * .06 * A.mv; P.body.position.y = .04 + sin(A.T * 2.2) * .03; P.arms.forEach((a, k) => a.rotation.set(lerp(-.5, -2.5, A.c = lerp(A.c || 0, c, .2)), 0, (k ? 1 : -1) * .33)); P.flameMat && P.flameMat.color.setRGB(c ? .5 : 1, c ? 1 : .6, c ? .63 : .18); P.flame.scale.set(1 + .1 * sin(A.T * 9), (c ? 1.7 : 1) + .25 * sin(A.T * 13), 1); },
  mimic(P, e, A) { const h = e.under || e.mode === 'hide' || e.mode === 'tell', o = e.mode === 'wind' ? .9 : e.mode === 'lunge' ? .75 : e.mode === 'tell' ? .12 + .1 * abs(sin(A.T * 40)) : h ? 0 : .2 + .15 * sin(A.T * 6); P.lid.rotation.x = -o; P.eyes.forEach(q => q.scale.setScalar(h && e.mode !== 'tell' ? .01 : 1)); P.body.position.y = h ? 0 : abs(sin(A.ph)) * .16 * A.mv + (e.mode === 'lunge' ? .15 : 0); P.body.rotation.x = e.mode === 'lunge' ? .25 : e.mode === 'wind' ? -.2 : 0; P.body.rotation.z = e.mode === 'tell' ? sin(A.T * 45) * .06 : 0; },
  gary(P, e, A) { const c = e.mode === 'charge', k = e.cd < .45 && !c ? 1 - max(0, e.cd) / .45 : 0; P.legs.forEach((l, i) => l.rotation.x = sin(A.ph * (c ? 2.5 : 1) + i * 1.7) * (c ? .8 : .45)); P.tongue.rotation.set(0, sin(A.T * 2.3) * .16, sin(A.T * 3.1) * .05); P.body.position.y = abs(sin(A.ph)) * .07 * A.mv; P.lid.rotation.x = c ? -.7 + sin(A.T * 30) * .3 : -.46 - .12 * sin(A.T * 4) - .8 * k; P.body.rotation.x = c ? .12 : -.14 * k; const m = e.hp < e.max / 2; P.eyeMat && P.eyeMat.color.setRGB(m ? 2.2 : 1.6, m ? .5 : 1.3, .3); },
  landlord(P, e, A) { const s = sin(A.ph), w = e.mode === 'wind', k = w ? ss(0, .4, wind(e, e.atk === 'lockout' ? .85 : .5)) : 0; A.w = lerp(A.w || 0, k, .3); const W = A.w, t = A.shot; P.body.rotation.set(-.12 * W + .3 * t, 0, s * .07 * A.mv); P.body.position.y = abs(s) * .06 * A.mv; const both = e.atk === 'lockout' || e.atk === 'bailiffs';
    P.arms[1].rotation.set(lerp(-s * .35 * A.mv, -2.8, W) + 1.7 * t, 0, .15); P.arms[0].rotation.set(lerp(s * .35 * A.mv, both ? -2.8 : .3, W), 0, -.15); P.head.rotation.set(-.1 * W + sin(A.T * 2) * .03, 0, 0); P.hat.position.y = P.HAT ??= P.hat.position.y; P.hat.rotation.z = -.08 + sin(A.T * 3) * .02; if (P.faceMat) P.faceMat.map = e.hp < e.max / 2 ? LORD_MAD : LORD_FACE; },
};
export const ALLY = {
  skel(P, A) { MON.skel(P, {}, A); }, ghost(P, A) { P.body.position.y = .3 + sin(A.T * 3 + A.off) * .1; P.body.rotation.set(.15 * A.mv, 0, sin(A.T * 2) * .08); },
  goose(P, A) { const s = sin(A.ph); P.legs.forEach((l, i) => l.rotation.x = (i ? -1 : 1) * s * .8); P.body.rotation.z = s * .16; P.body.position.y = abs(s) * .05; if (P.neck) P.neck.rotation.x = .1 + .9 * sin(A.bite * PI); P.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (.25 + .3 * abs(sin(A.T * 16))))); },
};
