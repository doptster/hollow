# Turns the 3D style demo's sprite-studio renders into a sprite sheet for the canvas game.
#   Heroes: 16 frames (colorNN.png + maskNN.png) -> 8 x 2 sheet plus a faces sheet the armour tint copies back.
#   Monsters: N frames (colorNN.png, no masks) -> one row of N frames.
# Usage: python3 sheet-3d.py <render dir> <out stem> [--size S] [--bottom ROW] [--frame PX]
#   --size and --bottom fix the crop box (shared scale across heroes); by default each sheet is fitted to its frames.
import sys, glob, os
from PIL import Image, ImageFilter, ImageChops
args = sys.argv[1:]; d, out = args[0], args[1]
opt = {args[i][2:]: int(args[i + 1]) for i in range(2, len(args) - 1, 2)}
N = len(glob.glob(f'{d}/color*.png')); F = opt.get('frame', 96); cols = 8 if N == 16 else N
C = [Image.open(f'{d}/color{i:02d}.png').convert('RGBA') for i in range(N)]
masks = os.path.exists(f'{d}/mask00.png'); M = [Image.open(f'{d}/mask{i:02d}.png').convert('L') for i in range(N)] if masks else None
px = C[0].width
boxes = [c.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox() for c in C]
top = min(b[1] for b in boxes); bot = max(b[3] for b in boxes); half = max(max(px / 2 - b[0], b[2] - px / 2) for b in boxes)
S = opt.get('size') or int(max(bot - top, 2 * half) * 1.04) + 2
bot = opt.get('bottom', bot)
assert bot - top <= S - 2 and 2 * half <= S, 'frame does not fit the crop'
x0 = int(px / 2 - S / 2); y0 = bot + 2 - S
def crop(im): return im.crop((x0, y0, x0 + S, y0 + S)).resize((F, F), Image.LANCZOS)
OUTL = (20, 14, 25, 255); rows = (N + cols - 1) // cols
sheet = Image.new('RGBA', (F * cols, F * rows)); faces = Image.new('RGBA', (F * cols, F * rows))
for i in range(N):
    c = crop(C[i]); a = c.getchannel('A'); grown = a.point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MaxFilter(3))
    ol = Image.new('RGBA', (F, F), OUTL); ol.putalpha(grown)
    fr = Image.new('RGBA', (F, F)); fr.alpha_composite(ol); fr.alpha_composite(c)
    pos = ((i % cols) * F, (i // cols) * F); sheet.paste(fr, pos)
    if masks:
        m = crop(M[i]); fa = ImageChops.multiply(a, m.point(lambda v: 255 if v > 140 else 0)); fm = Image.composite(c, Image.new('RGBA', (F, F)), fa); fm.putalpha(fa); faces.paste(fm, pos)
q = lambda im: im.quantize(255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
q(sheet).save(out + '.png', optimize=True)
if masks: q(faces).save(out + '-faces.png', optimize=True)
print(out, 'crop', S, 'frames', N)
