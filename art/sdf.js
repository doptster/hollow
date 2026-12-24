// A small sculpting kit: smooth solids (signed distance functions) turned into meshes with surface nets. Only used by
// art/sculpt.mjs when the characters are rebuilt; none of this ships in the game.
import * as THREE from 'three';
const { sqrt, abs, max, min, sin, cos, hypot, PI, atan2 } = Math;
export { THREE };
export const sph = r => (x, y, z) => hypot(x, y, z) - r;
export const ell = (a, b, c) => { const m = min(a, b, c); return (x, y, z) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / a / a, y / b / b, z / c / c); return g < 1e-6 ? -m : k * (k - 1) / g; }; };
export const box = (a, b, c, r = .05) => (x, y, z) => { const X = abs(x) - a + r, Y = abs(y) - b + r, Z = abs(z) - c + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; };
export const cap = (a, b, r1, r2 = r1) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L = ux * ux + uy * uy + uz * uz; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = min(1, max(0, (px * ux + py * uy + pz * uz) / L)); return hypot(px - ux * h, py - uy * h, pz - uz * h) - (r1 + (r2 - r1) * h); }; };
export const tor = (R, r) => (x, y, z) => hypot(hypot(x, z) - R, y) - r; // lies flat
export const cyl = (R, h, r = .03) => (x, y, z) => { const a = hypot(x, z) - R + r, b = abs(y) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };
export const plane = (nx, ny, nz, d) => { const l = hypot(nx, ny, nz); return (x, y, z) => (x * nx + y * ny + z * nz) / l - d; };
export const at = (f, X, Y, Z) => (x, y, z) => f(x - X, y - Y, z - Z);
export const rot = (f, a = 0, b = 0, c = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a, b, c)).invert().elements; return (x, y, z) => f(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z); };
export const sym = f => (x, y, z) => f(abs(x), y, z);
const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const U = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = k ? sm(d, f[i](x, y, z), k) : min(d, f[i](x, y, z)); return d; };
export const S = (k, a, ...f) => (x, y, z) => { let d = a(x, y, z); for (const g of f) { const e = -g(x, y, z); d = k ? -sm(-d, -e, k) : max(d, e); } return d; };
export const I = (k, a, b) => (x, y, z) => k ? -sm(-a(x, y, z), -b(x, y, z), k) : max(a(x, y, z), b(x, y, z));
export const shell = (f, t) => (x, y, z) => abs(f(x, y, z)) - t;
export const grow = (f, t) => (x, y, z) => f(x, y, z) - t;
// a tapering curve through points [x,y,z,r]; flat<1 squashes it along the given up axis
export const curve = (P, n = 24) => { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), q = [], rr = i => { const t = i / n * (P.length - 1), j = min(P.length - 2, t | 0), f = t - j; return P[j][3] + (P[j + 1][3] - P[j][3]) * f; }; for (let i = 0; i <= n; i++) { const v = c.getPoint(i / n); q.push([v.x, v.y, v.z, rr(i)]); } const s = []; for (let i = 0; i < n; i++) s.push(cap(q[i], q[i + 1], q[i][3], q[i + 1][3])); return U(.02, ...s); };

export function sculpt(f, h = .02, B = [-1.7, -.12, -1.7, 1.7, 3.1, 1.7]) {
  const N = 8, C = h * N, nx = Math.ceil((B[3] - B[0]) / C), ny = Math.ceil((B[4] - B[1]) / C), nz = Math.ceil((B[5] - B[2]) / C), V = [], Ix = [], W = nx * N + 2, H = ny * N + 2, vid = new Map(), D = N + 2, d = new Float32Array(D * D * D), key = (i, j, k) => i + W * (j + H * k);
  const quad = []; for (let c = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) {
    if (abs(f(B[0] + (a + .5) * C, B[1] + (b + .5) * C, B[2] + (c + .5) * C)) > C * 1.6) continue;
    for (let k = 0; k < D; k++) for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) d[i + D * (j + D * k)] = f(B[0] + a * C + i * h, B[1] + b * C + j * h, B[2] + c * C + k * h);
    const g = (i, j, k) => d[i + D * (j + D * k)];
    for (let k = 0; k <= N; k++) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const K = key(a * N + i, b * N + j, c * N + k); if (!vid.has(K)) { let s = 0, x = 0, y = 0, z = 0; const E = (i0, j0, k0, i1, j1, k1) => { const p = g(i + i0, j + j0, k + k0), q = g(i + i1, j + j1, k + k1); if (p < 0 !== q < 0) { const t = p / (p - q); s++; x += i0 + (i1 - i0) * t; y += j0 + (j1 - j0) * t; z += k0 + (k1 - k0) * t; } };
        for (const u of [0, 1]) for (const v of [0, 1]) { E(0, u, v, 1, u, v); E(u, 0, v, u, 1, v); E(u, v, 0, u, v, 1); } if (s) { vid.set(K, V.length / 3); V.push(B[0] + a * C + (i + x / s) * h, B[1] + b * C + (j + y / s) * h, B[2] + c * C + (k + z / s) * h); } }
      if (i < N && j < N && k < N) { const o = g(i, j, k) < 0, G = [a * N + i, b * N + j, c * N + k]; if (o !== g(i + 1, j, k) < 0) quad.push([G, 0, o]); if (o !== g(i, j + 1, k) < 0) quad.push([G, 1, o]); if (o !== g(i, j, k + 1) < 0) quad.push([G, 2, o]); } } }
  for (const [G, ax, o] of quad) { const u = (ax + 1) % 3, v = (ax + 2) % 3, t = (p, q) => { const e = [...G]; e[u] -= p; e[v] -= q; return vid.get(key(...e)); }, A = t(0, 0), Bq = t(1, 0), Cq = t(1, 1), Dq = t(0, 1); if (A == null || Bq == null || Cq == null || Dq == null) continue; o ? Ix.push(A, Bq, Cq, A, Cq, Dq) : Ix.push(A, Cq, Bq, A, Dq, Cq); }
  const nor = new Float32Array(V.length), e = h * .6; for (let i = 0; i < V.length; i += 3) { const x = V[i], y = V[i + 1], z = V[i + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l; }
  return { pos: new Float32Array(V), nor, idx: new Uint32Array(Ix) }; }

// A character is a list of solids, each with a colour, a finish, the joint it hangs on and the rule for when it shows.
// finish: v matte, s glossy, m metal, g glowing, d matte and seen from both sides
// show:   0 always, 6 only out of the armour, 7 armour (skins tint it), 8 armour trim (takes the helm's tier colour),
//         9 teeth (gold at the top tier), 10 only in the armour, never tinted
export class Toy {
  constructor() { this.parts = []; this.joints = [['root', -1, 0, 0, 0]]; this.meta = {}; this.J = 0; this.Z = 0; }
  joint(n, par, x, y, z) { this.joints.push([n, this.joints.findIndex(j => j[0] === par), x, y, z]); return this; }
  on(n, z = 0) { this.J = this.joints.findIndex(j => j[0] === n); if (this.J < 0) throw Error('no joint ' + n); this.Z = z; return this; }
  z(z) { this.Z = z; return this; }
  put(f, c, k = 'v', h = .02) { this.parts.push({ f, c, k, h, j: this.J, z: this.Z }); return this; }
}
