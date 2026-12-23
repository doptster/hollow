// The adventurers: one jointed figure dressed per wearer, plus the armour pieces you collect.
// Units are game units, feet at y = 0, x to the figure's left, z towards where it looks.
import { mix } from './raster.js';
const { sin, cos, PI, abs, max, min, hypot } = Math;
const STEEL = '#c3ccd8', GOLD = '#f0bf4a', LEATHER = '#8a5630', DARK = '#2a2036';
// hat, hair, clothes and props of every named wearer (skin and hair colours come from data.js)
const W = {
  'Sir Brenda': { top: '#e8ebf5', trim: '#3f6fd0', leg: '#5a6b8c', boot: '#7b8494', tabard: '#3f6fd0', crest: 'cross', hairdo: 'bob', hat: 'sallet', plume: '#e2533f', shield: '#3f6fd0', cape: '#3558b0' },
  Barnaby: { top: '#aeb6c2', trim: '#7d8a99', leg: '#4b5668', boot: '#5b4a3c', tabard: '#6f7f92', crest: 'cross', hairdo: 'short', hat: 'bucket', shield: '#8a94a3', brows: 1 },
  Pip: { top: '#4b3f7a', trim: '#8d6cff', leg: '#2c2740', boot: '#3b3352', sash: '#a13b6a', hairdo: 'messy', scarf: '#e0476f', mask: 0, dagger2: 1, braid: 1 },
  'Brother Gerald': { robe: '#f1e6cd', trim: '#4a7fd0', trim2: GOLD, hairdo: 'tonsure', halo: 1, brows: 1, stole: '#4a7fd0' },
  'Sister Agnes': { robe: '#3b4668', trim: '#f4f2ec', trim2: '#cfd6e8', hairdo: 'none', veil: '#2c3552', halo: 1, stole: '#f4f2ec', lash: 1 },
  Doug: { top: '#4f9140', trim: '#d9b46a', leg: '#4d62a0', boot: '#7a4a26', hairdo: 'short', hat: 'straw', quiver: 1, capelet: '#3f7a34', bib: '#4d62a0' },
  Twig: { top: '#8fbf4a', trim: '#5b7f2e', leg: '#7a5a38', boot: '#5b4026', hairdo: 'messy', hat: 'leaf', quiver: 1, capelet: '#5f8f36' },
  'Lute-ella': { top: '#d9479c', trim: '#ffd27a', leg: '#6a2f78', boot: '#a8326f', hairdo: 'long', hat: 'beret', puff: '#a8326f', lash: 1 },
  'Grandma Edna': { robe: '#2f7a66', trim: '#7dffa0', trim2: '#214f46', hairdo: 'bun', glasses: 1, shawl: '#4b3a6c' },
  'Gravedigger Moss': { robe: '#4a5a48', trim: '#8fae62', trim2: '#31402f', hairdo: 'none', hood: '#3b4a39', beard: 1, lantern: 1 },
  Kevin: { robe: '#5a43bd', trim: '#8fd8ff', trim2: '#3d2d8a', hairdo: 'short', hat: 'wizard', badge: 1 },
  'Madame Fizz': { robe: '#c23f8f', trim: '#ffb84a', trim2: '#7a2467', hairdo: 'long', hat: 'wizard2', goggles: 1, lash: 1 },
  'Chef Bernard': { top: '#c4372d', trim: '#f6f0e4', leg: '#3b3440', boot: '#3a2a22', apron: '#f6f0e4', hairdo: 'short', hat: 'toque', beard: 1, brows: 1 },
};
const HATCOL = { wizard: '#4a36a8', wizard2: '#7a2467' };
export const lookOf = w => W[w.n] || W[{ crusader: 'Sir Brenda', assassin: 'Pip', cleric: 'Brother Gerald', ranger: 'Doug', bard: 'Lute-ella', necro: 'Grandma Edna', mage: 'Kevin', berserker: 'Chef Bernard' }[w.cls]] || W['Sir Brenda'];

export function weapon(P, type, tier, tint) {
  const m = { metal: 1, g: 60 }, wd = { g: 61 }, st = tier ? tint : '#dfe6ee', k = 1 + tier * .07;
  if (type === 'sword') { P.limb('#6a3f22', [[0, -2.5, 0, .9], [0, 1.4, 0, .9]], wd); P.ball(GOLD, 0, -3.2, 0, 1.3, 1.3, 1.3, m); P.box(GOLD, 0, 1.8, 0, 3.6, .8, .9, m); P.box(st, 0, 1.8 + 7.4 * k, 0, 1.5, 7.2 * k, .5, { ...m, tex: u => abs(u) < .22 ? '#8f9db0' : 0 }); P.box(st, 0, 1.8 + 14.8 * k, 0, 1.05, 1.05, .5, { ...m, c: PI / 4 }); }
  else if (type === 'dagger') { P.limb('#3a2a4a', [[0, -1.5, 0, .8], [0, 1, 0, .8]], wd); P.box(GOLD, 0, 1.4, 0, 1.9, .5, .7, m); P.box(st, 0, 1.6 + 3.8 * k, 0, 1, 3.6 * k, .4, m); P.box(st, 0, 1.6 + 7.4 * k, 0, .7, .7, .4, { ...m, c: PI / 4 }); }
  else if (type === 'mace') { P.limb('#9a6a3a', [[0, -4, 0, .8], [0, 12, 0, .8]], wd); P.ball(st, 0, 13.6, 0, 2.9 * k, 2.9 * k, 2.9 * k, m); for (let i = 0; i < 6; i++) P.box(GOLD, sin(i * PI / 3) * 2.9 * k, 13.6, cos(i * PI / 3) * 2.9 * k, .5, 2.4, .5, { ...m, b: i * PI / 3 }); }
  else if (type === 'fork') { P.limb('#a87842', [[0, -8, 0, .8], [0, 14, 0, .8]], wd); P.box(st, 0, 14.4, 0, 3.4, .7, .7, m); for (const x of [-3, 0, 3]) P.limb(st, [[x, 14.6, 0, .7], [x, 14.6 + 6 * k, 0, .35]], m); }
  else if (type === 'lute') { P.limb('#5d3519', [[0, -1, 0, .9], [0, 7, 0, .8]], wd); P.box('#5d3519', 0, -2.6, 0, 1.3, 1.8, .7, wd); P.ball(tier ? mix('#d08a3c', tint, .5) : '#d08a3c', 0, 10.5, 0, 4.4 * k, 5.2 * k, 2, { g: 60, shiny: 1, tex: (x, y, z) => z > 0 && hypot(x * 4.4, y * 5.2 - .6) < 1.5 ? '#3a2015' : z > 0 && abs(x) < .1 ? '#f6e6b8' : 0 }); }
  else if (type === 'pan') { P.limb('#4a2f20', [[0, -2, 0, .9], [0, 5, 0, .9]], wd); P.ball(tier ? tint : '#565b68', 0, 10.4 * k, 0, 5.2 * k, 5.2 * k, 1.3, { ...m, tex: (x, y, z) => hypot(x, y) < .72 ? (tier ? mix(tint, '#20202c', .55) : '#2f323d') : 0 }); }
  else if (type === 'brolly') { P.limb('#4a3524', [[0, -3, 0, .7], [0, 15, 0, .6]], wd); P.limb(GOLD, [[0, -3, 0, .8], [0, -4.6, 1, .8], [0, -4, 2.4, .7]], m); P.cone(tier ? mix('#8e5fd0', tint, .45) : '#8e5fd0', 0, 3.4, 0, 2.7 * k, .6, 11, { g: 60, folds: 6 }); P.ball(st, 0, 15.6, 0, .8, 1.3, .8, m); }
  else { P.limb('#b98a4c', [[0, -8, 0, .75], [0, 11, 0, .75]], wd); P.box(tint && tier ? tint : '#c9405a', 0, 11.4, 0, 2.6, .9, 1.4, wd); P.cone('#ece4cf', 0, 11.6, 0, 2.4, 3.5, 5.2, { g: 60, folds: 9, sz: .6, cap: '#cfc4a8', hem: 0 }); if (tier > 1) P.ball(tint, 0, 11.4, 1.4, 1.2, 1.2, 1.2, { g: 60, glow: 1 }); }
}
const bend = (P, c, a, b, L, dir, r0, r1, o) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = max(.01, hypot(...d)), k = l < L ? Math.sqrt(L * L - l * l) / 2 : 0, m = [a[0] + d[0] / 2 + dir[0] * k, a[1] + d[1] / 2 + dir[1] * k, a[2] + d[2] / 2 + dir[2] * k]; P.limb(c, [[...a, r0], [...m, (r0 + r1) / 2], [...b, r1]], o); return m; };

const EYE = { K: '#1b1024', W: '#ffffff' };
export function face(P, S, iris, o = {}) {
  const y = o.y ?? -.6, s = o.s ?? 3.5, z = 7.4, hi = P.d >= 2;
  for (const k of [-1, 1]) {
    const n = [k * .38, 0, .92];
    if (S.ex === 'blink') P.stamp(k * s, y - .6, z, hi ? ['KKKK'] : ['KKK'], EYE, { n });
    else if (S.ex === 'hurt') P.stamp(k * s, y, z, k < 0 ? ['K  ', ' KK', 'K  '] : ['  K', 'KK ', '  K'], EYE, { n });
    else P.stamp(k * s, y, z, hi ? ['KKKK', 'KWIK', 'KWIK', 'KIIK', 'WIIW', ' WW '] : ['KKK', 'KWK', 'KIK', ' I '], { ...EYE, I: iris }, { n });
    if (o.lash && S.ex !== 'blink') P.stamp(k * (s + 1.5), y + 1.6, z - .8, ['K'], EYE, { n });
    if (o.brows) P.stamp(k * s, y + 3.1, z, [k < 0 ? 'BBB ' : ' BBB'], { B: o.brows }, { n });
    P.stamp(k * (s + 1.6), y - 2.7, z - 1.1, ['PP'], { P: o.blush || '#ef8f86' }, { n });
  }
  if (!o.nomouth) P.stamp(0, y - 3.5, 8, S.ex === 'shout' || S.ex === 'hurt' ? ['MMM', 'MRM', 'MRM'] : ['M  M', ' MM '], { M: '#7a3040', R: '#d85a62' }, { n: [0, 0, 1] });
}

export function person(P, w, S, A, tint, corr) {
  const L = lookOf(w), T = k => tint(k), skin = w.skin, hair = w.hair, cl = c => tint.cloth(c), robe = L.robe;
  P.push(); P.move(S.x || 0, S.y || 0, S.z || 0); if (S.roll) P.turn(0, 0, S.roll);
  // legs and boots
  const bc = A.boots ? T(A.boots) : L.boot || '#6a4a34', bm = { metal: A.boots > 1, g: 8 };
  for (const [k, F] of [[-1, S.fR], [1, S.fL]]) {
    const f = [F[0], F[1] + 2.4, F[2]]; if (!robe) bend(P, cl(L.leg), [k * 2.7, 10.6, 0], f, 9.4, [0, 0, 1], 2.5, 2, { g: 7 });
    P.in(F[0], F[1], F[2], F[3] || 0, 0, 0, () => { P.cone(bc, 0, 1.2, 0, 2.2, 2.5, 3.6, bm); P.ball(bc, 0, 1.4, 1, 2.3, 1.7, 3.4, { ...bm, tex: (x, y) => y < -.55 ? '#33232b' : 0 }); if (A.boots > 2) P.ball(GOLD, 0, 4.8, 0, 2.7, .7, 2.7, { metal: 1, g: 8 }); if (A.boots > 3) for (const s of [-1, 1]) P.plate('#fff6dc', s * 2.6, 4, -1.6, 4, (u, v) => u * s > -.2 && u * s < 3.4 && v < 1 + u * s * .8 && v > -1 + u * s * .55 ? 0 : null, { b: -s * .9, g: 9 }); });
  }
  P.push(); P.move(0, 10.5, 0); P.turn(S.lean || 0, S.twist || 0, S.side || 0); P.move(0, -10.5, 0);
  P.shadeBall(0, 31, .5, 8.6);
  // body
  const plate = A.chest > 1;
  if (robe) {
    const sw = S.sway || 0; P.cone(cl(robe), 0, 1.6, 0, 8.4, 4.6, 14.5, { g: 3, sz: .92, folds: 5, hem: a => .5 + .5 * sin(a * 5 + sw), tex: (a, v) => v < .13 ? cl(L.trim) : v < .17 ? cl(L.trim2 || L.trim) : L.stole && abs(abs(sin(a)) - .3) < .13 && cos(a) > 0 ? cl(v < .3 ? GOLD : L.stole) : 0 });
    P.ball(cl(robe), 0, 18.8, 0, 6, 5.6, 4.8, { g: 3, tex: (x, y, z) => L.stole && z > 0 && abs(abs(x) - .42) < .15 ? cl(L.stole) : !L.stole && z > .3 && abs(x) < .13 ? cl(L.trim) : 0 });
    if (!A.chest) P.cone(cl(L.trim2 || LEATHER), 0, 14.6, 0, 5.7, 5.5, 1.6, { g: 4, sz: .85 });
  } else {
    P.cone(cl(L.top), 0, 7.2, 0, 7, 5, 6.6, { g: 3, sz: .85, folds: 4, hem: a => .3 + .35 * sin(a * 4 + (S.sway || 0)), tex: (a, v) => L.apron && cos(a) > .35 ? L.apron : L.tabard && cos(a) > .55 ? (v < .18 ? GOLD : cl(L.tabard)) : v < .16 ? cl(L.trim) : 0 });
    P.ball(cl(L.top), 0, 18.4, 0, 6.2, 5.8, 4.7, { g: 3, tex: (x, y, z) => { if (L.bib && z > .1 && (y < .1 || abs(abs(x) - .45) < .12)) return cl(L.bib); if (L.apron && z > .2 && y < .5 && abs(x) < .62) return L.apron; if (L.tabard && z > 0 && abs(x) < .66) return abs(x) > .56 ? GOLD : cl(L.tabard); if (L.sash && abs(x + y * .8 - .1) < .16) return cl(L.sash); return 0; } });
    P.cone(L.apron ? '#8a2f26' : LEATHER, 0, 12.8, 0, 5.6, 5.3, 1.8, { g: 4, sz: .86, tex: (a) => cos(a) > .93 ? GOLD : 0 });
  }
  if (L.crest === 'cross' && !A.chest) P.stamp(0, 18.6, 4.8, ['  G  ', '  G  ', 'GGGGG', '  G  ', '  G  ', '  G  '], { G: '#ffe08a' }, { n: [0, 0, 1] });
  if (L.badge && !A.chest) P.stamp(2.8, 19, 4.6, ['WWWW', 'WRRW', 'WWWW'], { W: '#fffaf0', R: '#e2533f' }, { n: [.3, 0, 1] });
  // chest armour by tier: chain vest, iron plate, spiked plate, dragonhide
  if (A.chest) { const c = T(A.chest), t = A.chest; P.ball(c, 0, 18.6, 0, 6.9, 6, 5.4, { g: 5, metal: 1, tex: (x, y, z) => t === 1 ? ((Math.round(x * 7 + (Math.round(y * 7) % 2) * .5) + Math.round(y * 7)) % 2 ? mix(c, '#3a3350', .45) : 0) : t === 4 ? ((sin(x * 16 + (Math.floor(y * 5) % 2) * PI) + 1) * .5 < (y * 5 - Math.floor(y * 5)) - .35 ? mix(c, '#8a3a20', .5) : 0) : z > 0 && abs(x) < .09 ? mix(c, '#2a2040', .4) : y < -.62 ? GOLD : 0 });
    if (t > 1) P.stamp(0, 19.6, 5.6, ['GGG', 'GCG', ' G '], { G: '#fff0b8', C: t > 3 ? '#e2435a' : '#5fe3c0' }, { n: [0, 0, 1] });
    if (t > 1) P.cone(c, 0, 10.6, 0, 7.2, 5.9, 3.4, { g: 6, metal: 1, sz: .86, hem: a => .8 * abs(sin(a * 4)), tex: (a, v) => v < .3 ? mix(c, '#2a2040', .3) : 0 }); }
  // cape and back items
  const back = L.cape || (A.chest > 3 && !L.quiver ? T(4) : 0);
  if (back) { const sw = S.sway || 0, fl = S.flow || 0; P.in(0, 23.4, -4.2, .16 + fl * .7, 0, 0, () => P.plate(cl(back), 0, -9, 0, 17, (u, v) => { const b = -8.4 + sin(u * .9 + sw) * .7; if (v > 9 || v < b || abs(u) > 4.6 + (9 - v) * .2) return null; return v < b + 1.6 ? GOLD : sin(u * 1.5 + sw * .6) > .82 ? mix(cl(back), '#1a1030', .3) : 0; }, { g: 2, bulge: .5 })); }
  if (L.quiver) P.in(-2.5, 17.5, -5.6, 0, 0, -.45, () => { P.cone('#7a4a24', 0, -5, 0, 1.9, 2.3, 9.5, { g: 11, tex: (a, v) => v > .84 || v < .14 ? GOLD : 0 }); for (const x of [-1, .2, 1.2]) { P.limb('#e8dcc0', [[x, 4, 0, .4], [x, 7.4, 0, .4]], { g: 12 }); P.ball(x > 0 ? '#e2533f' : '#f4efe0', x, 7.8, 0, .8, 1.5, .5, { g: 12 }); } });
  if (L.capelet && !plate) P.cone(cl(L.capelet), 0, 18.6, 0, 7.6, 3.2, 5.6, { g: 10, sz: .82, hem: a => .8 + .8 * sin(a * 6), folds: 6 });
  if (L.shawl && !plate) P.cone(cl(L.shawl), 0, 16.4, 0, 7.8, 3, 7.6, { g: 10, sz: .82, hem: a => 1.2 * abs(sin(a * 4)) + max(0, cos(a)) * 2, tex: (a, v) => v < .3 ? mix(cl(L.shawl), '#ffffff', .25) : 0 });
  if (L.hood) P.cone(cl(L.hood), 0, 18.4, 0, 7, 3.4, 5.4, { g: 10, sz: .85 });
  if (L.scarf) { P.cone(cl(L.scarf), 0, 21, 0, 5.6, 4.6, 3, { g: 13, sz: .92, folds: 5 }); const fl = S.flow || 0, sw = S.sway || 0; P.limb(cl(L.scarf), [[2.4, 22, -4, 1.7], [3.4, 20 + fl * 2, -7, 1.6], [4 + sin(sw) * 1, 17 + fl * 5, -10 - fl * 2, 1.9]], { g: 13 }); }
  // arms: shoulders, sleeves, hands
  const gl = A.gaunt ? T(A.gaunt) : skin, sleeve = cl(robe || L.top);
  const arm = (k, H) => { const sh = [k * 6.1, 21.4, 0], el = bend(P, sleeve, sh, H, 11, [k * .75, -.5, -.3], 2.3, robe ? 2.5 : 1.8, { g: k < 0 ? 14 : 15 }); if (L.puff) P.ball(cl(L.puff), k * 6.4, 21, 0, 3.4, 3.2, 3.4, { g: k < 0 ? 16 : 17, tex: (x, y, z) => sin(Math.atan2(x, z) * 6) > .5 ? L.trim : 0 });
    P.limb(A.gaunt ? gl : cl(robe ? L.trim : L.trim || sleeve), [[el[0] + (H[0] - el[0]) * .55, el[1] + (H[1] - el[1]) * .55, el[2] + (H[2] - el[2]) * .55, A.gaunt ? 2.4 : 2], [H[0] + (el[0] - H[0]) * .22, H[1] + (el[1] - H[1]) * .22, H[2] + (el[2] - H[2]) * .22, A.gaunt ? 2.5 : 2.2]], { g: k < 0 ? 18 : 19, metal: !!A.gaunt }); P.ball(gl, H[0], H[1], H[2], 2, 2, 2, { g: k < 0 ? 20 : 21, skin: !A.gaunt, metal: !!A.gaunt });
    if (A.chest > 1) { P.ball(T(A.chest), k * 7, 22.2, 0, 3.7, 3, 3.9, { g: k < 0 ? 16 : 17, metal: 1, tex: (x, y) => y < -.35 ? GOLD : 0 }); if (A.chest > 2) P.cone('#f2ead8', k * 8.2, 23.6, 0, 1.5, .1, 4.4, { c: -k * .7, g: k < 0 ? 22 : 23 }); } };
  arm(1, S.hL); arm(-1, S.hR);
  const wp = S.wr || [0, 0, 0]; P.in(...S.hR, ...wp, () => weapon(P, w.wpn, A.gaunt, A.gaunt ? T(A.gaunt) : 0));
  if (L.dagger2) P.in(...S.hL, ...(S.wl || [1.2, .3, 0]), () => weapon(P, 'dagger', A.gaunt, A.gaunt ? T(A.gaunt) : 0));
  if (L.lantern) P.in(...S.hL, 0, 0, 0, () => { P.limb('#3a3a44', [[0, 0, 0, .5], [0, -2.6, 0, .5]], { g: 24 }); P.box('#4a4a55', 0, -5, 0, 1.9, 2.4, 1.9, { g: 24, tex: (x, y) => abs(x) < .66 && abs(y) < .66 ? '#ffd772' : 0 }); });
  if (L.shield) { const k = 1 + (A.chest || 0) * .09, R = 6.4 * k, sc = A.chest ? T(A.chest) : STEEL; P.in(S.hL[0] + .6, S.hL[1] - .5, S.hL[2] + 1.4, S.sh ? -.1 : 0, S.sh ? -.1 : .75, 0, () => P.plate(cl(L.shield), 0, 0, 0, R * 1.3, (u, v) => { const e = v > 0 ? max(abs(u) / R, v / (R * .95)) : hypot(u / R, 0) + (v * v) / (R * R * 1.6) * 1; if (e > 1) return null; if (e > .8) return sc; return abs(u) < 1.1 * k || abs(v - 1.2) < 1.1 * k ? GOLD : 0; }, { g: 25, metal: 1, bulge: 1 })); }
  // head
  P.push(); P.move(0, 24.4, 0); P.turn(S.hx || 0, S.hy || 0, S.hz || 0); P.move(0, 6.8, .4); P.occ.length = 0;
  P.limb(skin, [[0, -8, 0, 2.2], [0, -5, 0, 2.2]], { g: 30, skin: 1 });
  P.ball(skin, 0, 0, 0, 8.3, 7.9, 7.9, { g: 31, skin: 1 });
  if (!L.hood && !L.veil) for (const s of [-1, 1]) P.ball(skin, s * 8.1, -1.2, -.2, 1.5, 2.1, 1.3, { g: 32, skin: 1 });
  const iris = { 'Sir Brenda': '#3f7fe0', Pip: '#f0a030', Kevin: '#4a86d8', 'Lute-ella': '#c23f9a', Doug: '#4f9140', 'Grandma Edna': '#3f8f7a', 'Madame Fizz': '#b44ad0', 'Chef Bernard': '#7a4a26' }[w.n] || '#4a6fb0';
  const E = corr ? '#5fe3c0' : iris; face(P, S, E, { brows: L.brows && hair, lash: L.lash, nomouth: L.beard, blush: mix(skin, '#e8485a', .38) });
  // hair is a shell around the head with a cut-out for the face
  const H = L.hairdo, fr = (x, z) => .2 + .1 * sin(Math.atan2(x, z) * 7) + abs(x) * -.35;
  const shell = (r, low, o = {}) => P.ball(hair, 0, .5, -.5, r, r * .97, r, { g: 33, shiny: 1, ...o, tex: (x, y, z) => { if (z > -.12 && y < fr(x, z) && abs(x) < .93) return null; if (y < low + .08 * sin(Math.atan2(x, z) * 9)) return null; return sin(Math.atan2(x, z) * 13) > .86 ? mix(hair, '#1a1030', .28) : 0; } });
  if (H === 'short' || H === 'messy') { shell(8.9, -.35); if (H === 'messy') for (const [a, t] of [[-.9, .5], [-.3, .1], [.4, -.2], [1, -.6], [2.2, -.2], [3.4, .3]]) P.cone(hair, sin(a) * 5, 6.2, cos(a) * 4.4, 2.6, .1, 4.6, { a: cos(a) * .9, c: -sin(a) * .9 + t * .4, g: 33, shiny: 1 }); }
  if (H === 'bob') { shell(9.2, -.78); }
  if (H === 'long') { shell(9.2, -.95); const sw = S.sway || 0; for (const s of [-1, 1]) P.limb(hair, [[s * 7.4, -2, -2, 2.6], [s * 7.8, -8, -2.4, 2.6], [s * 7 + sin(sw) * .8, -14, -3, 1.3]], { g: 34, shiny: 1 }); P.limb(hair, [[0, -3, -6, 5], [0, -9, -6.4, 4.4], [sin(sw), -15, -6.6, 2]], { g: 34, shiny: 1 }); }
  if (H === 'bun') { shell(8.8, -.3); P.ball(hair, 0, 9.2, -3, 4.2, 3.9, 4, { g: 35, shiny: 1, tex: (x, y) => abs(sin((x + y) * 5)) < .2 ? mix(hair, '#5a5070', .3) : 0 }); P.limb('#c9405a', [[-5, 10, -3, .5], [5, 8.4, -3, .5]], { g: 36 }); }
  if (H === 'tonsure') { P.ball(hair, 0, -.2, -.5, 8.9, 6.4, 8.9, { g: 33, tex: (x, y, z) => y > .56 || y < -.5 || (z > .05 && y < .3 && abs(x) < .9) ? null : sin(Math.atan2(x, z) * 12) > .7 ? mix(hair, '#403a50', .3) : 0 }); }
  if (L.braid) { const sw = S.sway || 0, f = S.flow || 0; P.limb(hair, [[4, 1, -7.4, 3], [6, -5 + f * 3, -9, 2.6], [7.4 + sin(sw) * 1.2, -11 + f * 6, -10 - f * 3, 2.1], [8 + sin(sw - .6) * 2, -16 + f * 9, -10 - f * 5, 1.1]], { g: 34, shiny: 1, tex: t => abs(sin(t * 7)) < .3 ? mix(hair, '#8d6cff', .35) : 0 }); P.ball(L.trim, 7.8 + sin(sw - .4) * 1.6, -14 + f * 8, -10 - f * 4, 1.7, 1.2, 1.7, { g: 36 }); }
  if (L.beard) { P.ball(hair, 0, -3.8, 2.4, 7.3, 5.4, 6.4, { g: 37, tex: (x, y, z) => (z > .2 && y > .3 - abs(x) * .3) || (y > .5) ? null : sin(Math.atan2(x, z) * 9 + y * 3) > .8 ? mix(hair, '#000000', .25) : 0 }); P.stamp(0, -2.3, 8.4, ['HHH HHH', 'H HHH H'], { H: mix(hair, '#ffffff', .12) }, { n: [0, 0, 1] }); P.stamp(0, -4.1, 9, S.ex === 'shout' ? ['MMM', 'RRR'] : [' M '], { M: '#5a1f28', R: '#d85a62' }, { n: [0, 0, 1] }); }
  if (L.glasses) P.stamp(0, -.8, 8.8, [' GGGGGG    GGGGGG ', 'G      GGGG      G', 'G      G  G      G', 'G      G  G      G', 'G      G  G      G', 'G      G  G      G', ' GGGGGG    GGGGGG '], { G: '#e8b84a' }, { n: [0, 0, 1], tol: 5 });
  if (L.goggles) { P.cone('#5a3a2a', 0, 3.4, 0, 8.9, 8.6, 2, { g: 38 }); for (const s of [-1, 1]) P.ball('#7fe0ff', s * 3.4, 4.6, 7.8, 2.4, 2.2, 1.4, { g: 39, shiny: 1, tex: (x, y) => hypot(x, y) > .7 ? GOLD : 0 }); }
  if (L.veil) { P.ball(cl(L.veil), 0, .6, -.6, 9.6, 9.6, 9.4, { g: 40, tex: (x, y, z) => z > .1 && hypot(x / .86, (y + .12) / .8) < 1 ? null : z > .02 && hypot(x / .98, (y + .1) / .94) < 1 ? '#ffffff' : 0 }); P.cone(cl(L.veil), 0, -14, -2.6, 8.8, 7.6, 11, { g: 40, folds: 5, tex: a => cos(a) > .25 ? null : 0 }); }
  if (L.hood) { P.ball(cl(L.hood), 0, .8, -.8, 9.9, 10, 9.6, { g: 40, back: 1, tex: (x, y, z) => z > .05 && hypot(x / .8, (y + .12) / .84) < 1 ? null : z > 0 && hypot(x / .9, (y + .1) / .95) < 1 ? cl(L.trim) : 0 }); P.cone(cl(L.hood), 0, 7, -5, 4, .2, 6, { a: -1.1, g: 40 }); }
  hat(P, L, cl, S, A, hair);
  if (A.helm) helm(P, A.helm, T(A.helm), S);
  if (L.halo || tint.extra === 'halo') P.in(0, 13.4 + sin((S.t || 0) * 3) * .5, -1, .15, 0, 0, () => ring(P, '#ffe27a', 5.6, .75, { glow: 1, g: 45, noline: 1 }));
  if (tint.extra) extra(P, tint.extra);
  P.pop(); P.pop(); P.pop();
}
export function ring(P, c, R, r, o) { const n = 22, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; pts.push([cos(a) * R, 0, sin(a) * R, r]); } P.limb(c, pts, o); }
function hat(P, L, cl, S, A, hair) {
  const h = L.hat; if (!h) return; const o = { g: 41 };
  if (h === 'sallet') { const c = STEEL; P.ball(c, 0, 1.4, -.6, 9.6, 9.2, 9.4, { g: 41, metal: 1, tex: (x, y, z) => y < .12 - (z < -.2 ? .3 : 0) || (z > .2 && y < .3) ? null : abs(x) < .07 ? GOLD : 0 }); P.cone(c, 0, 3.4, -.4, 9.8, 9.6, 1.5, { g: 42, metal: 1, tex: a => sin(a * 10) > .75 ? GOLD : 0 }); const sw = S.sway || 0; P.limb(cl(L.plume), [[0, 10.4, -1, 1.6], [0, 13.6, -3, 2.2], [sin(sw) * .8, 13.4, -7, 2.3], [sin(sw) * 1.6, 9.4, -10.4, 1.4]], { g: 43, tex: t => sin(t * 16) > .6 ? mix(L.plume, '#3a1020', .35) : 0 }); }
  if (h === 'bucket') { P.cone('#a9b2bf', 0, 2.6, -.2, 9.8, 8, 9.4, { g: 41, metal: 1, cap: '#c3ccd8', tex: (a, v) => v < .12 || abs(v - .7) < .05 ? '#6f7a8a' : 0 }); P.in(0, 6, 0, 0, 0, 0, () => { const pts = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; pts.push([cos(a) * 8.6, sin(a) * 8.6, 2, .55]); } P.limb('#7d8a99', pts, { g: 44, metal: 1 }); }); }
  if (h === 'straw') { P.ball('#f0c55c', 0, 3.6, -.3, 15, 1.7, 14, { g: 42, a: -.06, tex: (x, y, z) => abs(sin(hypot(x, z) * 16)) < .22 ? '#d9a23f' : 0 }); P.ball('#f0c55c', 0, 5.6, -.3, 8, 6.6, 7.8, { g: 41, tex: (x, y) => y < .02 ? null : y < .3 ? '#d0453a' : abs(sin(y * 14)) < .2 ? '#d9a23f' : 0 }); }
  if (h === 'leaf') { P.ball(cl('#5f8f36'), 0, 2.8, -.6, 9.6, 8.2, 9.3, { g: 41, tex: (x, y, z) => y < .16 ? null : abs(sin(Math.atan2(x, z) * 4)) < .12 ? '#3f6a26' : 0 }); P.cone(cl('#5f8f36'), 0, 9.6, -1.6, 3.6, .2, 8, { a: -.7, g: 41 }); for (const s of [-1, 1]) P.limb('#7a5230', [[s * 5, 8, 0, .8], [s * 8.4, 12, 0, .7], [s * 8, 15.6, 0, .4]], { g: 43 }); P.ball('#e2533f', 6, 5.8, 6.4, 1.6, 1.6, 1.6, { g: 44, shiny: 1 }); }
  if (h === 'beret') { P.ball(cl('#a8286f'), 1.2, 6.6, -1, 10.6, 4.2, 10, { g: 41, c: -.16, tex: (x, y) => y < -.45 ? '#7a1f58' : 0 }); P.ball(cl('#a8286f'), 1.6, 10.8, -1, 1.1, 1.3, 1.1, o); const sw = S.sway || 0; P.limb('#ffd27a', [[-6.5, 7, 2, .9], [-10, 12, -1, 2], [-12 + sin(sw), 17, -5, 1.4]], { g: 43, tex: t => sin(t * 18) > .5 ? '#f29a4a' : 0 }); P.ball('#ffd27a', -6.4, 6.8, 4, 1.7, 1.7, 1.7, { g: 44, metal: 1 }); }
  if (h.startsWith('wizard')) { const c = cl(HATCOL[h]), c2 = cl(L.trim), sw = sin(S.sway || 0) * 1.2; P.ball(c, 0, 4, -.4, 14.4, 1.7, 13.6, { g: 42, a: -.07, tex: (x, y, z) => hypot(x, z) > .92 ? c2 : 0 }); P.cone(c, 0, 4.4, -.4, 8.4, 5, 7.4, { g: 41, tex: (a, v) => v < .24 ? c2 : 0, folds: 3 }); P.limb(c, [[0, 11.6, -.6, 4.9], [1.4, 15.6, -1.6, 3.2], [4.4 + sw, 19, -3, 2], [8.6 + sw * 1.6, 19.6, -3.6, .8]], { g: 41 }); P.stamp(0, 8.4, 8.2, ['  G  ', ' GGG ', 'GGGGG', ' GGG ', ' G G '], { G: '#ffe27a' }, { n: [0, .2, 1] }); P.ball('#ffe27a', 9.6 + sw * 1.7, 19.2, -3.6, 1.7, 1.7, 1.7, { g: 44, glow: 1 }); }
  if (h === 'toque') { P.cone('#fbf7ee', 0, 3.6, -.3, 8.8, 8.6, 5, { g: 42, folds: 8 }); for (const [x, y, z, r] of [[0, 11.5, -.4, 7.6], [-5.6, 10.6, 1, 5], [5.6, 10.6, 1, 5], [0, 10.4, 4.6, 5], [0, 10.6, -5, 5], [-3, 14, 0, 4.6], [3.4, 13.8, 0, 4.6]]) P.ball('#fbf7ee', x, y, z, r, r * .82, r, o); }
}
// helm tiers: pot helm, iron helm, horned helm, crown of spite; worn over the wearer's own hat or hair
function helm(P, t, c, S) {
  P.cone(c, 0, 2.7, -.2, 9.9, 9.7, 2.5, { g: 46, metal: 1, tex: (a, v) => t > 1 && (v < .2 || v > .82) ? GOLD : sin(a * 9) > .86 && abs(v - .5) < .3 ? '#fff6d8' : 0 });
  if (t > 1) for (const s of [-1, 1]) P.box(c, s * 8.7, -1.2, 2.2, .7, 4.2, 2.4, { g: 47, metal: 1, b: -s * .35 });
  if (t > 1 && t < 4) P.box(c, 0, 1.4, 9, 1, 2.4, .7, { g: 47, metal: 1 });
  if (t === 3) for (const s of [-1, 1]) P.limb('#f4ead2', [[s * 9, 4.4, 0, 2.4], [s * 13.4, 6, 0, 2], [s * 15.4, 10.4, .4, 1.4], [s * 14.6, 14.6, 1, .4]], { g: 48, tex: q => sin(q * 14) > .8 ? '#c9b48a' : 0 });
  if (t === 4) { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; P.cone(c, sin(a) * 9.5, 4.8, cos(a) * 9.3 - .2, 1.9, .1, i % 3 ? 4 : 7, { g: 48, metal: 1, a: cos(a) * .22, c: -sin(a) * .22 }); } P.ball('#e2435a', 0, 4, 9.7, 1.6, 1.6, 1.1, { g: 49, shiny: 1 }); for (const s of [-1, 1]) P.ball('#5fe3c0', s * 6, 4, 7.6, 1.2, 1.2, 1.1, { g: 49, shiny: 1 }); }
}
function extra(P, x) {
  if (x === 'crown') { P.cone('#b05cff', 0, 9, -.4, 6, 6.4, 2, { g: 50, metal: 1 }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; P.cone('#b05cff', sin(a) * 6.2, 10.8, cos(a) * 6.2 - .4, 1.5, .1, 4.6, { g: 50, metal: 1 }); } }
  if (x === 'bucket') P.cone('#b9c2cc', 0, 6, -.2, 8.6, 7, 8, { g: 50, metal: 1, cap: '#dfe6ee', tex: (a, v) => v < .14 ? '#7d8a99' : 0 });
  if (x === 'plume') P.limb('#ffffff', [[0, 8, -4, 1.4], [0, 16, -6, 2.6], [1, 21, -11, 2.2], [2, 20, -16, .8]], { g: 50, tex: t => sin(t * 15) > .6 ? '#cfd6e8' : 0 });
  if (x === 'keys') { ring(P, GOLD, 3, .5, { g: 50, metal: 1 }); }
}
// The empty suit: plates held together by a teal glow
export function suit(P, S, A, tint) {
  const s1 = tint.cloth('#a9a2bd'), s2 = tint.cloth('#8780a0'), c = (k, d) => A[k] ? tint(A[k]) : d, m = { metal: 1 }, TEAL = '#5fe3c0';
  P.push(); P.move(S.x || 0, S.y || 0, S.z || 0); if (S.pitch) P.turn(S.pitch, 0, S.roll || 0);
  for (const [k, F] of [[-1, S.fR], [1, S.fL]]) { P.cone(c('boots', s2), F[0], F[1] + 2, F[2], 2.4, 2.9, 5.4, { ...m, g: 8 }); P.ball(c('boots', s1), F[0], F[1] + 1.6, F[2] + 1, 2.7, 1.9, 3.8, { ...m, g: 9 }); }
  P.ball(TEAL, 0, 12, 0, 3, 4, 3, { glow: 1, g: 2, noline: 1 }); P.push(); P.turn(S.lean || 0, S.twist || 0, 0);
  P.cone(c('chest', s2), 0, 8.6, 0, 7.6, 5.4, 4.4, { ...m, g: 4, sz: .84, hem: a => abs(sin(a * 4)) }); P.ball(c('chest', s1), 0, 18.4, 0, 7.4, 6.6, 5.6, { ...m, g: 3, tex: (x, y, z) => z > 0 && abs(x) < .08 ? '#c9a86a' : y > .72 ? '#1b1024' : y < -.7 ? '#c9a86a' : 0 }); P.stamp(0, 19, 5.8, [' T ', 'TWT', ' T '], { T: TEAL, W: '#d8fff2' }, { n: [0, 0, 1] });
  for (const [k, H] of [[-1, S.hR], [1, S.hL]]) { P.limb(s2, [[k * 8.4, 19, 0, 2.2], [(k * 9 + H[0]) / 2, (17 + H[1]) / 2, H[2] / 2, 2.1], [...H, 2.3]], { ...m, g: k < 0 ? 14 : 15 }); P.ball(c('gaunt', s1), ...H, 2.6, 2.4, 2.6, { ...m, g: k < 0 ? 16 : 17 }); P.ball(c('chest', s1), k * 8.2, 22, 0, 4, 3.4, 4.2, { ...m, g: k < 0 ? 18 : 19, tex: (x, y) => y < -.3 ? '#c9a86a' : 0 }); }
  P.push(); P.move(0, 25.4 + (S.float || 0), 0); P.turn(S.hx || 0, S.hy || 0, S.hz || 0); P.ball(TEAL, 0, -.6, 0, 3.4, 2, 3.4, { glow: 1, g: 2, noline: 1 });
  P.cone(c('helm', s1), 0, 0, 0, 7.6, 7.9, 9, { ...m, g: 31, back: 1, tex: (a, v) => cos(a) > .25 && v > .34 && v < .64 ? '#140a1c' : abs(a) < .09 && v < .4 ? '#c9a86a' : v < .1 ? '#c9a86a' : 0 }); P.ball(c('helm', s1), 0, 9, 0, 7.9, 4.4, 7.9, { ...m, g: 31, tex: (x, y) => abs(x) < .09 ? '#c9a86a' : 0 });
  for (const s of [-1, 1]) P.stamp(s * 3, 4.6, 7.4, S.ex === 'blink' ? ['TTT'] : ['TTT', 'TWT', 'TTT'], { T: TEAL, W: '#eafff8' }, { n: [s * .35, 0, 1], tol: 4 });
  const sw = S.sway || 0; P.limb('#e2533f', [[0, 13, 0, 1.6], [0, 15.6, -3, 2.4], [sin(sw), 14, -8, 1.8], [sin(sw) * 2, 10, -10.6, .8]], { g: 43 }); if (A.helm > 1) { P.move(0, 4.4, 0); helm(P, A.helm, tint(A.helm), S); }
  P.pop(); P.pop(); P.pop();
}
// A goose is a goose
export function goose(P, w, S, A, tint) {
  const wh = tint.cloth('#fbfaf4'), g2 = '#cfd3e4', O = '#f29a2e', T = tint; P.push(); P.move(S.x || 0, (S.y || 0), S.z || 0);
  for (const [k, F] of [[-1, S.fR], [1, S.fL]]) { P.limb(O, [[k * 2.6, 7, 0, .9], [F[0] * .8, F[1] + .8, F[2], .8]], { g: 7 }); P.ball(A.boots ? T(A.boots) : O, F[0] * .8, F[1] + .8, F[2] + 1.4, 2, .9, 2.8, { g: 8, metal: A.boots > 1 }); }
  P.push(); P.move(0, 11, 0); P.turn((S.lean || 0), S.twist || 0, S.side || 0);
  P.ball(wh, 0, 0, -1, 7.4, 6.4, 9.4, { g: 3, tex: (x, y, z) => y < -.5 && sin(x * 16 + z * 9) > .5 ? g2 : 0 }); for (const s of [-.5, 0, .5]) P.ball(wh, s * 4, 3 + (S.tail || 0), -9.6, 1.8, 1.4, 4, { a: .7, b: -s, g: 4 });
  const f = S.flap || 0; for (const s of [-1, 1]) P.in(s * 6.4, 2.4, -1, 0, 0, s * (f * 1.9), () => P.ball(wh, s * (f * 4.5), f ? 0 : -1.4, -1.6, 1.6 + f * 4, 4.6 - f * 2.8, 6.8, { g: s < 0 ? 5 : 6, tex: (x, y, z) => (z < -.1 && abs(sin(z * 11 + y * 3)) < .3) || z < -.75 ? g2 : 0 }));
  if (A.chest) P.ball(T(A.chest), 0, .2, 1.6, 7.7, 6.5, 7.6, { g: 10, metal: 1, tex: (x, y, z) => z < -.1 || y > .82 ? null : A.chest > 1 && (z < .05 || y > .7) ? GOLD : A.chest === 1 && (Math.round(x * 7) + Math.round(y * 7)) % 2 ? mix(T(1), '#3a3350', .45) : 0 });
  const hz = 7.6 + (S.peck || 0) * 7, hy = 17 - (S.peck || 0) * 8; P.limb(wh, [[0, 2, 5, 3.4], [0, 8, 7.4, 2.7], [0, hy - 3, hz - 1.2, 2.5], [0, hy, hz, 2.6]], { g: 12 }); P.limb(w.n === 'Lady Honk' ? '#4a7fd8' : '#c23f4a', [[0, 6.6, 7.2, 3.2], [0, 7.8, 7.4, 3.1]], { g: 13 }); P.ball(GOLD, 0, 6.6, 10.4, 1.3, 1.3, .9, { g: 14, metal: 1 });
  P.push(); P.move(0, hy + 1.6, hz + .4); P.turn(S.hx || 0, S.hy || 0, S.hz || 0); P.ball(wh, 0, 0, 0, 4.3, 4.1, 4.6, { g: 31 }); const o = S.ex === 'shout' ? .45 : .06; P.cone(O, 0, -.2, 3.4, 2.2, .5, 5.4, { a: PI / 2 - o, sz: .6, g: 32 }); P.cone(mix(O, '#a04a10', .3), 0, -1.2, 3.2, 1.8, .4, 4.6, { a: PI / 2 + o, sz: .5, g: 33 });
  for (const s of [-1, 1]) { P.stamp(s * 2.6, 1, 3, S.ex === 'blink' ? ['KKK'] : S.ex === 'hurt' ? ['K K', ' K ', 'K K'] : ['KKK', 'KWK', 'KKK'], EYE, { n: [s * .75, 0, .66] }); P.stamp(s * 2.6, 3, 3, [s < 0 ? 'KKK ' : ' KKK'], EYE, { n: [s * .75, 0, .66] }); }
  if (A.helm) { P.cone(T(A.helm), 0, 1.7, -.2, 4.9, 4.9, 1.6, { g: 46, metal: 1 }); if (A.helm > 1) P.ball(T(A.helm), 0, 2.4, -.2, 4.8, 3.4, 4.8, { g: 46, metal: 1, tex: (x, y) => y < .1 ? null : abs(x) < .12 ? GOLD : 0 }); if (A.helm === 3) for (const s of [-1, 1]) P.limb('#f4ead2', [[s * 4.4, 3, 0, 1.3], [s * 7, 5, 0, 1], [s * 7.2, 8, 0, .3]], { g: 48 }); if (A.helm > 3) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; P.cone(T(4), sin(a) * 4.7, 3, cos(a) * 4.7, 1.3, .1, 4, { g: 48, metal: 1 }); } }
  else if (w.n === 'Lady Honk') { P.cone(GOLD, 0, 3, -.4, 3.2, 3.4, 1.4, { g: 46, metal: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; P.cone(GOLD, sin(a) * 3.1, 4.2, cos(a) * 3.1 - .4, 1.1, .1, 2.8, { g: 46, metal: 1 }); } } else { P.ball(STEEL, 0, 1.4, -.3, 5, 4.4, 5.1, { g: 46, metal: 1, tex: (x, y, z) => y < .1 || (z > .5 && y < .4) ? null : 0 }); P.limb('#e2533f', [[0, 5.4, -1, 1.1], [0, 7.6, -4, 1.6], [0, 5, -7, .8]], { g: 43 }); }
  if (tint.extra === 'halo') P.in(0, 7.5, 0, .15, 0, 0, () => ring(P, '#ffe27a', 3.6, .6, { glow: 1, g: 45 })); if (tint.extra === 'crown' || tint.extra === 'plume' || tint.extra === 'bucket') { P.move(0, -3.4, 0); extra(P, tint.extra); }
  P.pop(); P.pop(); P.pop();
}
