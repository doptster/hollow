// A small pixel-art painter. Characters are built from a few solid shapes (balls, limbs, cones, boxes, flat plates);
// each frame is painted pixel by pixel with a handful of hand-tuned colour steps per material, a dark outline, and
// inner lines where one part passes in front of another. No image files, so any pose, facing or armour can be drawn.
const TILT = .3, CT = Math.cos(TILT), ST = Math.sin(TILT);// how far we look down on the characters
const LX = -.5, LY = .68, LZ = .54;// light: from the upper left, in front
const hx = h => typeof h === 'number' ? [h >> 16, h >> 8 & 255, h & 255] : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sat = (c, k) => { const l = .3 * c[0] + .59 * c[1] + .11 * c[2]; return c.map(v => Math.max(0, Math.min(255, l + (v - l) * k))); };
const MIX = new Map();
export const mix = (a, b, t) => { const k = a + b + t; let r = MIX.get(k); if (!r) { if (MIX.size > 4000) MIX.clear(); MIX.set(k, r = '#' + mixc(hx(a), hx(b), t).map(v => Math.round(v).toString(16).padStart(2, '0')).join('')); } return r; };
// Six steps per colour: line, deep, shade, base, light, shine. Shadows drift to violet and lights to warm yellow.
const RAMPS = new Map();
export function ramp(h) {
  let r = RAMPS.get(h); if (r) return r; const c = hx(h), dark = (c[0] + c[1] + c[2]) < 170, S = [34, 16, 58];
  r = [mixc(sat(c, 1.1), [18, 8, 28], dark ? .72 : .8), mixc(sat(c, 1.25), S, dark ? .46 : .56), mixc(sat(c, 1.2), S, dark ? .24 : .3), c, mixc(sat(c, 1.05), [255, 240, 200], dark ? .16 : .3), mixc(c, [255, 252, 240], dark ? .4 : .68)].map(v => v.map(Math.round));
  if (RAMPS.size > 900) RAMPS.clear(); RAMPS.set(h, r); return r;
}
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
export const rot = (x = 0, y = 0, z = 0) => { let m = I3; if (y) { const c = Math.cos(y), s = Math.sin(y); m = mul(m, [c, 0, s, 0, 1, 0, -s, 0, c]); } if (x) { const c = Math.cos(x), s = Math.sin(x); m = mul(m, [1, 0, 0, 0, c, -s, 0, s, c]); } if (z) { const c = Math.cos(z), s = Math.sin(z); m = mul(m, [c, -s, 0, s, c, 0, 0, 0, 1]); } return m; };

export class Painter {
  // w,h in pixels; d = pixels per game unit; the point (ox,oy) px is where the feet stand
  constructor(w, h, d) { this.w = w; this.h = h; this.d = d; this.ox = w / 2; this.oy = h - 10 * d; const n = w * h; this.z = new Float32Array(n); this.tone = new Int8Array(n); this.col = new Array(n); this.grp = new Int16Array(n); this.line = new Uint8Array(n); this.out = new Uint8ClampedArray(n * 4); this.stack = []; }
  begin(yaw = 0) { this.z.fill(-1e9); this.grp.fill(0); this.line.fill(1); this.R = mul([1, 0, 0, 0, CT, -ST, 0, ST, CT], rot(0, yaw)); this.T = [0, 0, 0]; this.stack.length = 0; this.g = 1; this.occ = []; this.stamps = []; this.sx = this.sy = 1; this.fade = 1; }
  push() { this.stack.push([this.R, this.T]); } pop() { [this.R, this.T] = this.stack.pop(); }
  at(x, y, z) { const R = this.R, T = this.T; return [T[0] + R[0] * x + R[1] * y + R[2] * z, T[1] + R[3] * x + R[4] * y + R[5] * z, T[2] + R[6] * x + R[7] * y + R[8] * z]; }
  move(x, y, z) { this.T = this.at(x, y, z); } turn(x, y, z) { this.R = mul(this.R, rot(x, y, z)); }
  in(x, y, z, a, b, c, f) { this.push(); this.move(x, y, z); if (a || b || c) this.turn(a, b, c); f(); this.pop(); }
  group(n) { this.g = n; }
  shadeBall(x, y, z, r) { this.occ.push([...this.at(x, y, z), r]); }
  // colour step for a surface: n = normal in view space
  lit(nx, ny, nz, o, vx, vy, vz) {
    if (o.glow) return nz > .55 ? 5 : nz > .2 ? 4 : 3; let t = nx * LX + ny * LY + nz * LZ;
    if (t > .1) for (const s of this.occ) { const dx = vx - s[0], dy = vy - s[1], dz = vz - s[2], b = dx * LX + dy * LY + dz * LZ, c = dx * dx + dy * dy + dz * dz - s[3] * s[3]; if (b < 0 && c > .5 && b * b - c > 0) { t = Math.min(t, .12); break; } }
    if (o.metal) { const s = 2 * t * nz - LZ; return s > .8 ? 5 : t > .66 ? 4 : t > .34 ? 3 : t > .1 ? 2 : t > -.15 ? 1 : nx > .5 ? 2 : 1; }
    if (o.skin) return t > .02 ? 3 : t > -.3 ? 2 : 1;
    if (o.shiny && 2 * t * nz - LZ > .86) return 5; return t > .72 ? 4 : t > .24 ? 3 : t > -.12 ? 2 : 1;
  }
  px(i, z, tone, c, o) { this.z[i] = z; this.tone[i] = tone; this.col[i] = c; this.grp[i] = o.g || this.g; this.line[i] = o.noline ? 0 : 1; }
  // shared pixel loop: `hit(ox,oy,ax..)` gets the ray in local space and returns [t, nx,ny,nz] or null
  scan(cx, cy, r, fn) { const d = this.d, x0 = Math.max(0, Math.floor(this.ox + (cx - r) * d)), x1 = Math.min(this.w - 1, Math.ceil(this.ox + (cx + r) * d)), y0 = Math.max(0, Math.floor(this.oy - (cy + r) * d)), y1 = Math.min(this.h - 1, Math.ceil(this.oy - (cy - r) * d)); for (let y = y0; y <= y1; y++) { const vy = (this.oy - y - .5) / d; for (let x = x0; x <= x1; x++) fn((x + .5 - this.ox) / d, vy, y * this.w + x); } }
  // o: {g, metal, skin, shiny, glow, noline, tex(px,py,pz,nx,ny,nz)->colour|null(discard)|undefined(keep), a,b,c rotation}
  ball(c, x, y, z, rx, ry = rx, rz = rx, o = {}) {
    const C = this.at(x, y, z), M = o.a || o.b || o.c ? mul(this.R, rot(o.a, o.b, o.c)) : this.R, dx = M[6] / rx, dy = M[7] / ry, dz = M[8] / rz, A = dx * dx + dy * dy + dz * dz;
    this.scan(C[0], C[1], Math.max(rx, ry, rz) + .1, (vx, vy, i) => { const px = vx - C[0], py = vy - C[1], ox = (M[0] * px + M[3] * py) / rx, oy = (M[1] * px + M[4] * py) / ry, oz = (M[2] * px + M[5] * py) / rz, B = ox * dx + oy * dy + oz * dz, D = B * B - A * (ox * ox + oy * oy + oz * oz - 1); if (D < 0) return;
      const q = Math.sqrt(D); for (let k = 0; k < (o.back ? 2 : 1); k++) { const t = (-B + (k ? -q : q)) / A, vz = C[2] + t; if (vz <= this.z[i]) return; const lx = ox + dx * t, ly = oy + dy * t, lz = oz + dz * t; let nx = lx / rx, ny = ly / ry, nz = lz / rz, col = c; if (o.tex) { const T = o.tex(lx, ly, lz); if (T === null) continue; if (T) col = T; }
        let X = M[0] * nx + M[1] * ny + M[2] * nz, Y = M[3] * nx + M[4] * ny + M[5] * nz, Z = M[6] * nx + M[7] * ny + M[8] * nz; const L = (k ? -1 : 1) / Math.hypot(X, Y, Z); this.px(i, vz, k ? 1 : Math.max(1, this.lit(X * L, Y * L, Z * L, o, vx, vy, vz) + (o.t || 0)), col, o); return; } });
  }
  // a limb: balls strung along points [x,y,z,r]
  limb(c, pts, o = {}) {
    const P = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(L / (Math.min(a[3], b[3]) * .45 + .15))); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, v = this.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); v.push(a[3] + (b[3] - a[3]) * t, i + t); P.push(v); } }
    for (const s of P) { const r = s[3], r2 = r * r; this.scan(s[0], s[1], r + .1, (vx, vy, i) => { const x = vx - s[0], y = vy - s[1], q = r2 - x * x - y * y; if (q < 0) return; const z = Math.sqrt(q), vz = s[2] + z; if (vz <= this.z[i]) return; let col = c; if (o.tex) { const T = o.tex(s[4], x / r, y / r); if (T) col = T; } this.px(i, vz, Math.max(1, this.lit(x / r, y / r, z / r, o, vx, vy, vz) + (o.t || 0)), col, o); }); }
  }
  // a cone standing on (x,y,z), radius r0 at the bottom and r1 at height h; sz flattens it front to back; hem(angle) lifts the lower edge
  cone(c, x, y, z, r0, r1, h, o = {}) {
    const C = this.at(x, y, z), M = o.a || o.b || o.c ? mul(this.R, rot(o.a, o.b, o.c)) : this.R, sz = o.sz || 1, k = (r1 - r0) / h, dx = M[6], dy = M[7], dz = M[8] / sz, A = dx * dx + dz * dz - k * k * dy * dy, m = this.mid(C, M, h);
    this.scan(m[0], m[1], Math.hypot(Math.max(r0, r1), h / 2) + .2, (vx, vy, i) => { const px = vx - C[0], py = vy - C[1], ox = M[0] * px + M[3] * py, oy = M[1] * px + M[4] * py, oz = (M[2] * px + M[5] * py) / sz, r = r0 + k * oy, B = ox * dx + oz * dz - k * dy * r, D = B * B - A * (ox * ox + oz * oz - r * r);
      if (D >= 0 && Math.abs(A) > 1e-6) { const q = Math.sqrt(D); for (let s = 0; s < 2; s++) { const t = (-B + (A > 0 ? (s ? -q : q) : (s ? q : -q))) / A, ly = oy + dy * t; if (ly < 0 || ly > h) continue; const lx = ox + dx * t, lz = oz + dz * t; if (r0 + k * ly < 0) continue; const vz = C[2] + t; if (vz <= this.z[i]) return; const an = Math.atan2(lx, lz); if (o.hem && ly < o.hem(an)) continue; if (s && !o.back) continue; let col = c; if (o.tex) { const T = o.tex(an, ly / h, lx, lz); if (T === null) continue; if (T) col = T; }
        const R = r0 + k * ly || .01; let nx = lx / R, ny = -k, nz = lz / R / sz; if (o.folds) nx += Math.sin(an * o.folds) * .35; const X = M[0] * nx + M[1] * ny + M[2] * nz, Y = M[3] * nx + M[4] * ny + M[5] * nz, Z = M[6] * nx + M[7] * ny + M[8] * nz, L = (s ? -1 : 1) / Math.hypot(X, Y, Z); this.px(i, vz, s ? 1 : Math.max(1, this.lit(X * L, Y * L, Z * L, o, vx, vy, vz) + (o.t || 0)), col, o); return; } }
      if (o.cap && dy > .01) { const t = (h - oy) / dy, lx = ox + dx * t, lz = oz + dz * t, vz = C[2] + t; if (lx * lx + lz * lz <= r1 * r1 && vz > this.z[i]) this.px(i, vz, 4, o.cap === true ? c : o.cap, o); } });
  }
  mid(C, M, h) { return [C[0] + M[1] * h / 2, C[1] + M[4] * h / 2]; }
  box(c, x, y, z, hx, hy, hz, o = {}) {
    const C = this.at(x, y, z), M = o.a || o.b || o.c ? mul(this.R, rot(o.a, o.b, o.c)) : this.R, H = [hx, hy, hz];
    this.scan(C[0], C[1], Math.hypot(hx, hy, hz) + .1, (vx, vy, i) => { const px = vx - C[0], py = vy - C[1]; let best = 1e9, ax = -1, lo = -1e9; for (let a = 0; a < 3; a++) { const p = M[a] * px + M[3 + a] * py, d = M[6 + a]; if (Math.abs(d) < 1e-4) { if (Math.abs(p) > H[a]) return; continue; } const t1 = (H[a] - p) / d, t2 = (-H[a] - p) / d, hi = Math.max(t1, t2), l = Math.min(t1, t2); if (hi < best) { best = hi; ax = a; } if (l > lo) lo = l; } if (lo > best) return; const vz = C[2] + best; if (vz <= this.z[i]) return;
      const l = [0, 1, 2].map(a => M[a] * px + M[3 + a] * py + M[6 + a] * best), s = l[ax] > 0 ? 1 : -1; let col = c; if (o.tex) { const T = o.tex(l[0] / hx, l[1] / hy, l[2] / hz, ax * s); if (T === null) return; if (T) col = T; } this.px(i, vz, Math.max(1, this.lit(M[ax] * s, M[3 + ax] * s, M[6 + ax] * s, o, vx, vy, vz) + (o.t || 0)), col, o); });
  }
  // a thin plate in the local x-y plane: tex(u,v) returns its colour, null outside the shape; bulge rounds the shading
  plate(c, x, y, z, r, tex, o = {}) {
    const C = this.at(x, y, z), M = o.a || o.b || o.c ? mul(this.R, rot(o.a, o.b, o.c)) : this.R, dz = M[8]; if (Math.abs(dz) < .06) return;
    this.scan(C[0], C[1], r + .1, (vx, vy, i) => { const px = vx - C[0], py = vy - C[1], t = -(M[2] * px + M[5] * py) / dz, u = M[0] * px + M[3] * py + M[6] * t, v = M[1] * px + M[4] * py + M[7] * t, vz = C[2] + t; if (u * u + v * v > r * r || vz <= this.z[i]) return; const T = tex(u, v); if (T === null) return; const s = dz > 0 ? 1 : -1, b = o.bulge || 0, nx = u / r * b, ny = v / r * b; const X = (M[0] * nx + M[1] * ny + M[2]) * s, Y = (M[3] * nx + M[4] * ny + M[5]) * s, Z = (M[6] * nx + M[7] * ny + M[8]) * s, L = 1 / Math.hypot(X, Y, Z); this.px(i, vz, Math.max(1, this.lit(X * L, Y * L, Z * L, o, vx, vy, vz) + (o.t || 0) - (s < 0 ? 1 : 0)), T || c, o); });
  }
  // small hand-placed pixels (eyes, buttons): rows of characters, colours by key; shown when the spot faces us
  stamp(x, y, z, rows, cols, o = {}) { const p = this.at(x, y, z), n = o.n ? [this.R[0] * o.n[0] + this.R[1] * o.n[1] + this.R[2] * o.n[2], this.R[6] * o.n[0] + this.R[7] * o.n[1] + this.R[8] * o.n[2]] : [0, 1]; if (n[1] < (o.min ?? .12)) return; this.stamps.push([p, rows, cols, n, o]); }
  paintStamps() { const { w, h, d, out } = this; for (const [p, rows, cols, n, o] of this.stamps) { const W = Math.max(...rows.map(r => r.length)), cx = this.ox + p[0] * d, cy = this.oy - p[1] * d, i0 = Math.floor(cy) * w + Math.floor(cx); if (this.z[i0] > p[2] + (o.tol ?? 2)) continue; const sq = o.flat ? 1 : Math.min(1, .35 + n[1] * .75), m = this.sk || 1, nh = Math.round(rows.length * m), nw = Math.max(1, Math.round(W * sq * m)), x0 = Math.round(cx - nw / 2), y0 = Math.round(cy - nh / 2);
      for (let y = 0; y < nh; y++) for (let k = 0; k < nw; k++) { const ch = rows[Math.floor((y + .5) / nh * rows.length)][Math.floor((k + .5) / nw * W)] || ' ', c = cols[ch]; if (!c) continue; const X = x0 + k, Y = y0 + y; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = Y * w + X; if (!this.grp[i] || this.z[i] > p[2] + (o.tol ?? 2)) continue; const v = hx(c); out[i * 4] = v[0]; out[i * 4 + 1] = v[1]; out[i * 4 + 2] = v[2]; out[i * 4 + 3] = 255; } } }
  // colours, inner lines, outline and rim light
  end(o = {}) {
    const { w, h, z, tone, col, grp, line, out } = this, th = o.line ?? 1.5, n = w * h; out.fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!grp[i]) continue; let t = tone[i]; const R = ramp(col[i]);
      if (line[i]) { let cut = 0; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && grp[j] && grp[j] !== grp[i] && z[j] > z[i] + th) cut = 1; if (cut) t = t > 2 ? 1 : 0; else if (t < 5 && t > 1 && ((x && !grp[i - 1]) || (y && !grp[i - w])) && !o.norim) t++; }
      const c = R[t]; out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255; }
    this.paintStamps();
    const O = hx(o.outline || '#150c1e'), k = o.thick ?? 1; for (let pass = 0; pass < k; pass++) { const add = []; for (let i = 0; i < n; i++) if (!out[i * 4 + 3]) { const x = i % w; if ((x && out[i * 4 - 1]) || (x < w - 1 && out[i * 4 + 7]) || (i >= w && out[(i - w) * 4 + 3]) || (i < n - w && out[(i + w) * 4 + 3])) add.push(i); } for (const i of add) { out[i * 4] = O[0]; out[i * 4 + 1] = O[1]; out[i * 4 + 2] = O[2]; out[i * 4 + 3] = 255; } }
    return out;
  }
}
