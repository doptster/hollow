"""Redraw the DawnLike atlas (16x16 frames, 2 per row) at 6x with smooth outlines and soft shading.
Usage: python3 scripts/hd-sprites.py src/sprites/dawnlike.png src/sprites
Writes dawnlike-hd.png (96 px frames) and dawnlike-hd-faces.png (the skin pixels only, used to keep
faces and hands untinted under armour colours). Needs numpy and Pillow.
Steps per frame: Scale3x, then each colour's mask is blurred at 2x and the strongest colour kept
(rounded edges, same palette), then a soft top-left light, a light rim and a lower-edge shadow."""
import sys, numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
A = np.array(Image.open(src).convert('RGBA'))

def scale3x(img):
    h, w, _ = img.shape
    o = np.zeros((h*3, w*3, 4), img.dtype)
    key = lambda y, x: tuple(img[y, x]) if 0 <= y < h and 0 <= x < w else (0, 0, 0, 0)
    for y in range(h):
        for x in range(w):
            a,b,c = key(y-1,x-1),key(y-1,x),key(y-1,x+1)
            d,e,f = key(y,x-1),key(y,x),key(y,x+1)
            g,hh,i = key(y+1,x-1),key(y+1,x),key(y+1,x+1)
            E = [e]*9
            if b != hh and d != f:
                E[0] = d if d == b else e
                E[1] = b if (d == b and e != c) or (b == f and e != a) else e
                E[2] = f if b == f else e
                E[3] = d if (d == b and e != g) or (d == hh and e != a) else e
                E[5] = f if (b == f and e != i) or (hh == f and e != c) else e
                E[6] = d if d == hh else e
                E[7] = hh if (d == hh and e != i) or (hh == f and e != g) else e
                E[8] = f if hh == f else e
            for k in range(9):
                o[y*3 + k//3, x*3 + k%3] = E[k]
    return o

def blur(m, s):
    r = int(s*3); k = np.exp(-(np.arange(-r, r+1)**2)/(2*s*s)); k /= k.sum()
    m = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, m)
    return np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, m)

def smooth(tile, n=6, s=2.2):
    """Round the shapes: blur each colour's mask at n-x and keep the strongest colour per pixel.
    The palette is unchanged, so it still reads as the same sprite, only with smooth edges."""
    h, w, _ = tile.shape
    flat = tile.reshape(-1, 4)
    flat = np.where(flat[:, 3:4] < 128, 0, flat)
    cols, idx = np.unique(flat, axis=0, return_inverse=True)
    idx = idx.reshape(h, w)
    up = np.kron(idx, np.ones((n, n), int))
    # pad so blurring does not clip at the tile border
    P = n*2; up = np.pad(up, P, constant_values=np.where((cols == 0).all(1))[0][0] if (cols == 0).all(1).any() else -1)
    best = np.full(up.shape, -1.0); lab = np.zeros(up.shape, int)
    for c in range(len(cols)):
        m = blur((up == c).astype(float), s)
        if cols[c][3] == 0: m *= 0.92  # let colour win ties against transparency, so thin parts survive
        sel = m > best; best[sel] = m[sel]; lab[sel] = c
    o = cols[lab][P:-P, P:-P].astype(np.uint8)
    return o

def shift(m, dy, dx):
    """Shift without wrap-around: what is at (y-dy, x-dx) lands at (y, x); outside counts as empty."""
    o = np.zeros_like(m); h, w = m.shape[:2]
    ys, yd = (slice(0, h-dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h+dy))
    xs, xd = (slice(0, w-dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w+dx))
    o[yd, xd] = m[ys, xs]; return o

def shade(t):
    """Soft light from the top-left: brighter top, darker base, a light rim just inside the
    sprite's own dark outline and a little shadow inside its bottom-right edge."""
    o = t.astype(float); a = o[..., 3] > 0; h, w = a.shape
    lum = o[..., :3].mean(-1); line = a & (lum < 70)          # DawnLike's own dark outline
    fill = a & ~line
    g = np.linspace(1.12, .86, h)[:, None]
    o[..., :3] = np.where(fill[..., None], o[..., :3]*g[..., None], o[..., :3])
    edge = lambda dy, dx: fill & ~shift(fill, dy, dx)
    rim = edge(2, 2)
    o[rim, :3] = o[rim, :3]*.8 + 255*.2
    sh = edge(-2, -2) & ~rim
    o[sh, :3] *= .8
    return np.clip(o, 0, 255).astype(np.uint8)

rows, F, T = A.shape[0]//16, 2, 96
HD = np.zeros((rows*T, F*T, 4), np.uint8); FA = HD.copy()
SKIN = np.array([211, 170, 154])
for r in range(rows):
    for f in range(F):
        t = A[r*16:(r+1)*16, f*16:(f+1)*16]
        s = smooth(scale3x(t), n=2, s=1.25); h = shade(s)
        HD[r*T:(r+1)*T, f*T:(f+1)*T] = h
        skin = (s[..., 3] > 0) & (np.abs(s[..., :3].astype(int) - SKIN).sum(-1) <= 12)
        FA[r*T:(r+1)*T, f*T:(f+1)*T] = np.where(skin[..., None], h, 0)
Image.fromarray(HD).save(f'{out}/dawnlike-hd.png', optimize=True)
Image.fromarray(FA).save(f'{out}/dawnlike-hd-faces.png', optimize=True)
print('frames', rows*F)
