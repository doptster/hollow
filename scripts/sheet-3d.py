# Turns the 3D style demo's sprite-studio renders (colorNN.png and maskNN.png, 16 frames) into a 96 px sprite sheet
# for the canvas game, plus a faces sheet the armour tint copies back. Usage: python3 sheet-3d.py <render dir> <out stem>
import sys
from PIL import Image, ImageFilter, ImageChops
d=sys.argv[1]; out=sys.argv[2]; F=96; N=16
C=[Image.open(f'{d}/color{i:02d}.png').convert('RGBA') for i in range(N)]
M=[Image.open(f'{d}/mask{i:02d}.png').convert('L') for i in range(N)]
px=C[0].width
boxes=[c.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox() for c in C]
top=min(b[1] for b in boxes); bot=max(b[3] for b in boxes); half=max(max(px/2-b[0],b[2]-px/2) for b in boxes)
S=int(max(bot-top, 2*half)*1.04)+2
x0=int(px/2-S/2); y0=bot+2-S
def crop(im): return im.crop((x0,y0,x0+S,y0+S)).resize((F,F),Image.LANCZOS)
OUTL=(20,14,25,255)
sheet=Image.new('RGBA',(F*8,F*2)); faces=Image.new('RGBA',(F*8,F*2))
for i in range(N):
  c=crop(C[i]); m=crop(M[i])
  a=c.getchannel('A'); grown=a.point(lambda v:255 if v>60 else 0).filter(ImageFilter.MaxFilter(3))
  ol=Image.new('RGBA',(F,F),OUTL); ol.putalpha(grown)
  fr=Image.new('RGBA',(F,F)); fr.alpha_composite(ol); fr.alpha_composite(c)
  pos=((i%8)*F,(i//8)*F); sheet.paste(fr,pos)
  fa=ImageChops.multiply(a,m.point(lambda v:255 if v>140 else 0)); fm=Image.composite(c,Image.new('RGBA',(F,F)),fa); fm.putalpha(fa)
  faces.paste(fm,pos)
q=lambda im:im.quantize(255,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
q(sheet).save(out+'.png',optimize=True); q(faces).save(out+'-faces.png',optimize=True)
print('crop',S,'scale',F/S, 'unit px', F/S*512/2.9)
