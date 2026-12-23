// Chooses which painted frame every character shows, and draws it. Reads the game, never changes it; all animation
// memory lives in the WeakMaps here.
import { CL, MODC, SKINS } from '../data.js';
import { g, p } from '../game.js';
import { ctx, store, view } from '../state.js';
import { CLIPS, D, MOB, dropCold, get, now, stats, tick, want } from './sprites.js';
import { paint } from './paint.js';
const { PI, abs, atan2, cos, floor, max, min, round, sin } = Math, TAU = PI * 2, RM = () => store.reduceMotion;
export { D, stats, tick };
export const pxOn = () => store.px !== false && store.sprites !== false;
let lastT = 0, dt = 0; export function clock(t) { dt = t < lastT ? 0 : min(.05, t - lastT); lastT = t; tick(); }
// eight facings, with a little stickiness so a wearer on the edge between two does not flicker
const dirOf = (face, st) => { const y = ((PI / 2 - face) / (PI / 4) + 80) % 8; if (st.dir !== undefined) { const d = abs(((y - st.dir + 12) % 8) - 4); if (d < .62) return st.dir; } return st.dir = round(y) % 8; };
const NONE = { helm: 0, chest: 0, gaunt: 0, boots: 0 };
const lookKey = (w, A, sk, corr) => (w ? w.n : 'suit') + '|' + A.helm + A.chest + A.gaunt + A.boots + '|' + sk + (corr ? 'c' : '');
const job = (w, A, sk, corr, dir, c, f) => { const S = SKINS[sk]; return { k: 'hero', w: w && { n: w.n, cls: w.cls, skin: w.skin, hair: w.hair, wpn: w.wpn }, arm: { helm: A.helm || 0, chest: A.chest || 0, gaunt: A.gaunt || 0, boots: A.boots || 0 }, skin: S && (S.mix || S.rainbow || S.extra) ? { mix: S.mix, rainbow: S.rainbow, extra: S.extra } : 0, corr, yaw: dir * PI / 4, c, f, n: (CLIPS[c] || CLIPS.idle)[0] }; };
let warm = '';
function prewarm(w, A, sk, corr, base) { if (warm === base) return; warm = base; dropCold(); for (const c of ['walk', 'idle', ...(w && CL[w.cls].melee ? ['swing', 'wswing'] : ['shoot', 'wshoot']), 'cast', 'ult', 'hurt', 'dash', 'guard']) for (let d = 0; d < 8; d++) for (let f = 0; f < CLIPS[c][0]; f++) want(base + '|' + d + c + f, job(w, A, sk, corr, d, c, f)); }
// the best frame we can show right now for this actor
function pickHero(st, w, A, sk, corr, dir, c, u) {
  const n = CLIPS[c][0], f = min(n - 1, floor(((u % 1) + 1) % 1 * n)), base = lookKey(w, A, sk, corr), key = base + '|' + dir + c + f; let s = get(key);
  if (!s) { const j = job(w, A, sk, corr, dir, c, f); if (gone0(st.last)) s = now(key, j); else { want(key, j, true); if (st.base && st.base !== base) s = get(st.base + '|' + dir + c + f); for (let i = 1; !s && i < 4; i++) s = get(base + '|' + dir + c + (f + i) % n) || get(base + '|' + dir + c + (f - i + n) % n); s = s || get(base + '|' + dir + 'idle0') || st.last; } } else st.base = base;
  return st.last = s;
}
// a frame that has left the cache has no picture any more
const gone0 = s => !s || !s.img.width;
export const put = (s, x, y, X = ctx) => gone0(s) || X.drawImage(s.img, x - s.ax / D, y - s.ay / D, s.w / D, s.h / D);
const actors = new WeakMap(), stOf = o => { let s = actors.get(o); if (!s) actors.set(o, s = {}); return s; };
const H = { act: 0, scd: [0, 0], ulock: 0, hp: 0, walk: 0, idle: 0 };// the worn hero's animation memory
export const heroMem = H;
export function drawPxHero(w, face, walk, moving, dropped) {
  const A = g.arm, sk = SKINS[store.skin] ? store.skin : 'plain', corr = g.corr >= 40; let c = 'idle', u;
  if (H.w !== w) { H.w = w; H.last = null; H.act = p.act || 0; H.hp = p.hp; H.scd = [...p.scd]; H.ulock = g.ulock || 0; H.at = null; H.land = w ? .25 : 0; H.dir = undefined; }
  if (!w) { const s = pickHero(H, null, A, sk, corr, 0, 'idle', g.t / 1.6); warm = ''; put(s, 0, 13); return 1; }
  if ((p.act || 0) > H.act + .3) H.at = { c: CL[w.cls].melee ? 'swing' : 'shoot', t: .06, d: max(.24, min(.36, (p.atk || .4) * .9)) }; H.act = p.act || 0;
  p.scd.forEach((v, i) => { if (v > (H.scd[i] || 0) + .5) H.at = { c: 'cast', t: 0, d: .42 }; H.scd[i] = v; }); if ((g.ulock || 0) > H.ulock + 1) H.at = { c: 'ult', t: 0, d: .7 }; H.ulock = g.ulock || 0;
  if (p.hp < H.hp - 1) H.hurt = .16; H.hp = p.hp; H.hurt = max(0, (H.hurt || 0) - dt); H.land = max(0, H.land - dt); if (H.at && (H.at.t += dt) >= H.at.d) H.at = null;
  u = g.t / 1.6; if (moving) { c = 'walk'; u = walk / TAU; }
  if (H.land > 0 && !moving) { c = 'land'; u = 1 - H.land / .25; } if (H.at) { c = H.at.c; u = min(.999, H.at.t / H.at.d); if (moving && (c === 'swing' || c === 'shoot')) c = 'w' + c; } if (H.hurt > 0 && !H.at) { c = 'hurt'; u = 0; } if (p.bulw > 0 && !H.at) { c = 'guard'; u = 0; } if (p.dash > 0) { c = 'dash'; u = (p.dash * 6) % 1; }
  if ((c === 'swing' || c === 'wswing') && p.swAng !== undefined) face = p.swAng;
  const s = pickHero(H, w, A, sk, corr, dirOf(face, H), c, u); prewarm(w, A, sk, corr, lookKey(w, A, sk, corr)); put(s, 0, 13); return s;
}
// a wearer without the armour, for entrances
export function drawPxPerson(w, walk, face = PI / 2, cl) { const st = stOf(w), c = cl || (walk ? 'walk' : 'idle'), s = pickHero(st, w, NONE, 'plain', false, dirOf(face, st), c, walk ? walk / TAU : g ? g.t / 1.6 : 0); put(s, 0, 13); return s; }
function pickMob(st, t, dir, c, u, o) {
  const M = MOB[t], n = c === 'wind' ? M.wind : c === 'atk' ? M.atk : M.move, f = min(n - 1, floor(((u % 1) + 1) % 1 * n)), base = t + (o.ally ? 'a' : '') + (o.rim || '') + (o.s || '') + (o.ex || '') + '|', J = (d, c, f, n) => ({ k: 'mob', t, c, f, n, yaw: d * PI / 4, ex: o.ex, rim: o.rim, s: o.s, ally: o.ally }), key = base + dir + c + f; let s = get(key);
  if (!s) { if (gone0(st.last)) { s = now(key, J(dir, c, f, n)); if (!o.ex) for (let d = 0; d < 8; d++) for (let i = 0; i < M.move; i++) want(base + d + 'move' + i, J(d, 'move', i, M.move)); } else { want(key, J(dir, c, f, n), true); for (let i = 1; !s && i < 4; i++) s = get(base + dir + c + (f + i) % n) || get(base + dir + c + (f - i + n) % n); s = s || (o.ex ? get(base.replace(o.ex, '') + dir + c + f) : null) || st.last; } }
  return st.last = s;
}
export const has = t => !!MOB[t];
export function drawPxMob(e) {
  const M = MOB[e.type], st = stOf(e), T = e.t || 0, rm = RM(), held = e.stun > 0 || e.frz > 0; let c = 'move', face = atan2(p.y - e.y, p.x - e.x), u, m = e.mode;
  if (e.type === 'gob' && st.cd !== undefined && e.cd > st.cd + .5) st.at = .3; st.cd = e.cd; st.at = max(0, (st.at || 0) - dt);
  if (m === 'wind' || m === 'aim' || m === 'cast' || m === 'tell' || (e.type === 'gob' && e.cd < .4) || (e.type === 'gary' && e.cd < .45 && m !== 'charge')) c = 'wind'; if (m === 'charge' || m === 'lunge') { c = 'atk'; if (e.ax || e.ay) face = atan2(e.ay, e.ax); }
  if (e.type === 'gary' && sin(face) < .25) face = cos(face) < 0 ? PI - .26 : .26;// Gary never turns his face away from you, the player
  if (!held) st.ph = (st.ph ?? T % 1) + dt * M.fps / (c === 'wind' ? M.wind * .8 : c === 'atk' ? M.atk * .8 : M.move) * (c === 'move' ? min(1.7, max(.75, (e.spd || 1) / .9)) : 1); u = st.ph || 0;
  if (e.bite > 0) { c = 'atk'; u = 1 - e.bite / .35; } if (st.at > 0) { c = 'atk'; u = 1 - st.at / .3; }
  const s = pickMob(st, e.type, dirOf(face, st), c, u, { ex: e.flash > 0 || held ? 'hurt' : '', rim: e.mod ? MODC[e.mod] : '' }); let ox = 0;
  if (!rm && c === 'wind') ox = sin(T * 70) * .9; if (!rm && e.stun > 0) ctx.rotate(sin(T * 6) * .1);
  const y = e.r * .85 + 3; put(s, ox, y); if (e.flash > 0) { const op = ctx.globalCompositeOperation, al = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .7; put(s, ox, y); ctx.globalCompositeOperation = op; ctx.globalAlpha = al; }
  return s;
}
export function drawPxAlly(a) { const st = stOf(a), dir = dirOf(a.face || 0, st), u = (a.walk || 0) / TAU;
  if (a.k === 'goose') { const w = GOOSE, s = pickHero(st, w, NONE, 'plain', false, dir, 'walk', u); ctx.save(); ctx.translate(0, 9); ctx.scale(.75, .75); put(s, 0, 0); ctx.restore(); return s; }
  const s = pickMob(st, a.k, dir, 'move', a.k === 'ghost' ? g.t : u, { s: .68, ally: a.k === 'skel' ? 1 : 0 }); if (a.k === 'ghost') ctx.globalAlpha *= .8; put(s, 0, 9); return s; }
const GOOSE = { n: 'Ally Goose', cls: 'goose', skin: '#ffffff', hair: '#f29a2e', wpn: 'beak' };
// still furniture and flames for the rooms
export function prop(t, o, w, h, f = 0, n = 1, yaw = 0, sync = 1) { const key = 'P' + t + (o && o.c || '') + yaw + '|' + f, j = { k: 'prop', t, o, w, h, f, n, yaw }; return get(key) || (sync ? now(key, j) : (want(key, j, true), null)); }
export function drawDrop(d, shine) { const rm = RM(), t = d.t || 0, b = rm ? 0 : sin(t * 6 + d.x) * 1.5; if (d.k === 'coin') { const f = rm ? 0 : floor(t * 12 + d.x) % 8; put(prop('coin', 0, 16, 16, 0, 1, f * PI / 8 - PI / 2 + .01), d.x, d.y + 5 + b); } else { const soul = d.k === 'soul', f = rm ? 0 : floor(t * 10 + d.x) % 8; if (soul) shine('#9be7ff', d.x, d.y, 13, .8); put(prop(soul ? 'soul' : 'heart', 0, 20, 20, f, 8), d.x, d.y + 5 + b); } }
// Things that just died: monsters break into chunks, wearers leave as a ghost with a halo. Purely for show.
const live = new Map(), gone = [];
export function watch(list) { const seen = new Set(list); for (const [e, s] of live) if (!seen.has(e)) { live.delete(e); if (e.dead && gone.length < 26) gone.push({ s, x: e.x, y: e.y + e.r * .85 + 3, t: 0, big: e.r > 20 }); } for (const e of list) { const s = actors.get(e); if (s && s.last) live.set(e, s.last); } if (H.w !== p.w && H.w && H.last && !p.w) gone.push({ s: H.last, x: p.x, y: p.y + 13, t: 0, soul: 1 }); }
export function drawGone(shine) { const rm = RM(); for (let i = gone.length - 1; i >= 0; i--) { const q = gone[i], L = q.soul ? 1.6 : q.big ? .8 : .42, k = (q.t += dt) / L; if (k >= 1 || gone0(q.s)) { gone.splice(i, 1); continue; }
  const { s } = q, W = s.w / D, h = s.h / D, x0 = q.x - s.ax / D, y0 = q.y - s.ay / D; ctx.save();
  if (q.soul) { const y = -k * 74, x = rm ? 0 : sin(k * 9) * 7; ctx.globalAlpha = .75 * (1 - k * k); shine('#b8f0ff', q.x + x, q.y - 22 + y, 36, .8); ctx.globalAlpha = .55 * (1 - k); ctx.drawImage(s.img, x0 + x, y0 + y, W, h); ctx.globalAlpha = .9 * (1 - k); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q.x + x, y0 + y - 3, 9, 2.8, 0, 0, 7); ctx.stroke(); }
  else if (rm) { ctx.globalAlpha = 1 - k; ctx.drawImage(s.img, x0, y0, W, h); }
  else { const n = q.big ? 6 : 4, cw = s.w / n, ch = s.h / n; ctx.globalAlpha = k < .5 ? 1 : 2 - 2 * k; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const dx = (a + .5) / n - .5, dy = (b + .5) / n - .5, j = sin(a * 12.9 + b * 78.2) * 6, z = (1 - k * .75); ctx.drawImage(s.img, a * cw, b * ch, cw, ch, x0 + a * cw / D + dx * k * 46 + j * k + cw / D * (1 - z) / 2, y0 + b * ch / D + dy * k * 16 - sin(k * PI) * (16 + j) + k * k * 14 * (1 - b / n) + ch / D * (1 - z) / 2, cw / D * z, ch / D * z); } if (k < .3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k / .3; ctx.drawImage(s.img, x0, y0, W, h); } }
  ctx.restore(); } }
// in a pile of monsters the wearer shows through whatever stands in front
export function seeThrough(n) { if (n > 1 && p.w && H.last && H.w === p.w) { ctx.save(); ctx.globalAlpha = n > 3 ? .6 : .45; put(H.last, p.x, p.y + 13); ctx.restore(); } }
// close-up portrait for the wearer cards (a data URL)
const PT = {};
export function portrait(w) { if (PT[w.n]) return PT[w.n]; const goose = w.cls === 'goose', r = paint({ k: 'hero', head: 1, d: 3, turn: .42, w, c: 'idle', f: 0, n: 12 }), c = document.createElement('canvas'), N = 96; c.width = c.height = N * 2; const x = c.getContext('2d'), col = CL[w.cls].col, t = document.createElement('canvas'); t.width = r.w; t.height = r.h; t.getContext('2d').putImageData(new ImageData(r.data, r.w, r.h), 0, 0);
  const gr = x.createLinearGradient(0, 0, 0, N * 2); gr.addColorStop(0, '#3a2d52'); gr.addColorStop(1, '#1c1428'); x.fillStyle = gr; x.fillRect(0, 0, N * 2, N * 2); x.globalAlpha = .28; x.fillStyle = col; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(N, N * 1.1); const a = i / 9 * TAU; x.arc(N, N * 1.1, N * 2, a, a + .32); x.fill(); } x.globalAlpha = 1; x.imageSmoothingEnabled = false; const head = goose ? 25 : 35, k = goose ? 2 : 1.6; x.drawImage(t, N - r.ax * k, N * .86 - (r.ay - head * 3) * k, r.w * k, r.h * k); return PT[w.n] = c.toDataURL(); }
view.portrait = w => pxOn() ? portrait(w) : '';

// The title screen: a wearer runs in, puts the armour on, shows off, comes to a bad end; the graves add up.
const OHNO = ['Barely used.', 'Oh well. Next!', 'It was like that when I got here.', 'Five stars. Would wear again.', 'Nobody look at me.', 'They knew the risks. Probably.', 'Finders, keepers.'], HT = {}, ss = (a, b, t) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
let t0 = 0;
export function drawTitle(cast, shine, fx) {
  const n0 = performance.now() / 1000; t0 = t0 || n0; const rm = RM(), T = rm ? 0 : n0 - t0 + (view.titleT || 0), L = 8.5, n = floor(T / L), t = T - n * L, w = cast[n % cast.length], side = n % 2 ? 1 : -1, on = t > 2.9 && t < 7.1, ti = 1 + n % 4, col = fx[w.cls], X = 180, Y = 300, Z = 2.4, tier = { helm: ti, chest: ti, gaunt: ti, boots: ti };
  const at = (s, x, y, k = Z, r = 0) => { ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r); ctx.scale(k, k); ctx.imageSmoothingEnabled = false; put(s, 0, 0); ctx.restore(); ctx.imageSmoothingEnabled = true; }, txt = (s, x, y, c, z = 13) => { ctx.font = `700 ${z}px Pixelify Sans, monospace`; ctx.textAlign = 'center'; ctx.fillStyle = '#0d0910'; ctx.fillText(s, x + 1.5, y + 1.5); ctx.fillStyle = c; ctx.fillText(s, x, y); };
  const G = min(12, n + (t > 7 ? 1 : 0)); for (let i = 0; i < G; i++) { const up = i === n && t < 7.6 ? ss(7, 7.5, t) : 1, x = X + (i % 2 ? -1 : 1) * (64 + floor(i / 2) % 3 * 34), y = Y - 62 + floor(i / 6) * 34 + (i % 3) * 5; ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - 80, 80, 82); ctx.clip(); at(prop('stone', 0, 40, 52), x, y + (1 - up) * 50, 1.7, sin(i * 9) * .06); ctx.restore(); }
  shine(on ? col : '#5fe3c0', X, Y, 130, .55 + .12 * sin(T * 2)); shine(on ? col : '#5fe3c0', X, Y - 60, 90, .4); ctx.fillStyle = 'rgba(4,1,10,.45)'; ctx.beginPath(); ctx.ellipse(X, Y, 40, 11, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = on ? col : '#5fe3c0'; ctx.lineWidth = 2; ctx.globalAlpha = .55; for (const [r, a] of [[52, .7], [62, -.5]]) { ctx.beginPath(); ctx.ellipse(X, Y, r, r * .27, 0, T * a, T * a + 4.6); ctx.stroke(); } ctx.globalAlpha = 1;
  const suitS = () => pickHero(HT, null, NONE, 'plain', false, 0, 'idle', T / 1.6);
  if (!on) { const k = t > 7.1 ? min(1, (t - 7.1) * 4) : t > 2.6 ? max(.01, 1 - (t - 2.6) * 3) : 1; at(suitS(), X, Y - 4 - (rm ? 0 : 3 * sin(T * 1.6)), Z * k); }
  if (t > 1.2 && t < 7.1 && !rm) { const st = stOf(w), run = min(1, (t - 1.2) / 1.3), hop = max(0, min(1, (t - 2.45) / .45)), fall = ss(6.3, 7, t); let c = 'idle', u = T / 1.6, face = on ? PI / 2 - sin((t - 3) * 1.6) * .8 : side > 0 ? PI : 0; if (run < 1) { c = 'walk'; u = t * 2.4; } if (t > 3 && t < 3.25) { c = 'land'; u = (t - 3) * 4; } if (t > 3.7 && t < 4.2) { c = CL[w.cls].melee ? 'swing' : 'shoot'; u = (t - 3.7) * 2; } if (t > 4.7 && t < 5.7) { c = 'ult'; u = t - 4.7; } if (t > 5.9) { c = 'hurt'; u = 0; }
    const s = pickHero(st, w, on ? tier : NONE, 'plain', false, dirOf(face, st), c, min(.999, u % 1)); if (c === 'ult') { const z = sin((t - 4.7) * PI); shine(col, X, Y - 70, 120 * z + 1, z); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + T * 2; ctx.fillStyle = i % 2 ? '#fff' : col; ctx.fillRect(X + cos(a) * 80 * z - 2, Y - 60 + sin(a) * 60 * z - 2, 4, 4); } }
    const x = X + side * 230 * (1 - run) + side * 40 * run * (1 - hop); at(s, x, Y - sin(hop * PI) * 44 - (on ? 0 : 0), Z, -side * 1.45 * fall); if (t > 5.9 && t < 6.05) { ctx.globalCompositeOperation = 'lighter'; at(s, x, Y, Z); ctx.globalCompositeOperation = 'source-over'; }
    if (t > 1.4 && t < 6.2) txt(w.n, x, Y - 158 - sin(hop * PI) * 44, '#ffffff', 15); }
  if (t > 2.75 && t < 3.3 && !rm) { const k = (t - 2.75) / .55; shine('#b8fff0', X, Y - 50, 40 + 150 * k, 1 - k); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * (1 - k); ctx.beginPath(); ctx.arc(X, Y - 50, 110 * k, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (t > 6.9 && t < 7.8 && !rm) { const k = (t - 6.9) / .9; ctx.globalAlpha = 1 - k; for (let i = 0; i < 14; i++) { const a = i * .9, r = 16 + k * (46 + i % 4 * 12), z = 9 * (1 - k) + 2; ctx.fillStyle = i % 2 ? '#e8dff0' : '#b9acc8'; ctx.fillRect(X + cos(a) * r - z / 2, Y - 16 + sin(a) * r * .5 - k * 22 - z / 2, z, z); } ctx.globalAlpha = 1; }
  if (t > 6.9 && !rm) txt('“' + OHNO[n % OHNO.length] + '”', X, Y - 158, '#5fe3c0', 15);
}
