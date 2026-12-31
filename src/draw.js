// Everything drawn on the canvas: room, wearer, monsters, projectiles, effects and HUD.
import {GEMS} from './gems.js';
import {AIM,fun} from './fun.js';
import {leadBars,nightChips,nightNote,nightWorld} from './night2d.js';
import {BIOME,CL,EB,FLOORS,FLOORS2,floorAt,isB,FEAT,soulNeed,MODC,SKINS,SLOTS,TC,POWER_TIERS} from './data.js';
import {D,I,entPos,g,maxHp,p} from './game.js';
import {OWN,gauge,own} from './own.js';
import {drawBorrowed,drawDeck,drawProps} from './wild2d.js';
import {drawArrow,drawBig2D,drawMap} from './big.js';
import {side,H,S,TOP,W,X0,X1,Y0,Y1,clamp,ctx,cv,rnd,store,view} from './state.js';
// DawnLike redrawn at 6x with smooth outlines and soft shading (scripts/hd-sprites.py makes both from sprites/dawnlike.png)
import dlURL from './sprites/dawnlike-hd.png';
import dlFacesURL from './sprites/dawnlike-hd-faces.png';
// Sprite art (Settings > Sprite art, on by default): heroes, monsters and allies from DawnLike by DragonDePlatino and
// DawnBringer (CC-BY-SA 3.0, src/sprites/CREDITS.md). One 16 x 16 row per character with its two animation frames.
const DL=new Image();DL.src=dlURL;const DLF=new Image();DLF.src=dlFacesURL;
// name: [row, scale, faces left]. Heroes and regular monsters share 3x (48 px); the two bosses are 4x.
const SP={crusader:[0,3],ranger:[1,3],mage:[2,3],assassin:[3,3],necro:[4,3],berserker:[5,3],cleric:[6,3],bard:[7,3],goose:[8,3,1],
 slime:[9,3],skel:[10,3],bat:[11,3],gob:[12,3],beetle:[13,3,1],mole:[14,3,1],acolyte:[15,3],mimic:[16,3],gary:[17,4],landlord:[18,4],ghost:[19,3,1],platino:[20,3]};
const dlReady=()=>DL.complete&&DL.naturalWidth>0;
// frame size in the atlas: 16 px for the original DawnLike art, larger for a redrawn high-resolution atlas
const TS=()=>DL.naturalWidth/2||16,HD=()=>TS()>16;
const blitDL=(k,fr,x,y,sc,img=DL)=>{const t=TS();ctx.imageSmoothingEnabled=HD();ctx.imageSmoothingQuality='high';ctx.drawImage(img,fr*t,SP[k][0]*t,t,t,x,y,16*sc,16*sc)};
export let monFrames=0,allyFrames=0;// monster and ally frames drawn with sprites (read by the tests)
export const spritesOn=()=>store.sprites!==false;// on by default; Settings > Sprite art turns it off
const spriteMon=e=>!!(spritesOn()&&SP[e.type]&&dlReady());
// DawnLike asks for its artist's own sprite, Platino, to be hidden in the game: a slime that first shows up while
// your lifetime kill count ends in 777 is him.
// Motion on top of the two-frame sprites: hops and squash while walking, a tremble and swell while winding up, a
// stretch while charging, a forward snap when biting or shooting, and a squash when hit. Reduce motion keeps only the frames.
function monSprite(e,lx){if(e.type==='slime'&&e.plat===undefined)e.plat=(store.kills||0)%1000===777;
 const k=e.plat?'platino':e.type,[,sc,left]=SP[k],t=e.t||0,chest=k==='mimic'||k==='gary';let fr;
 const still=e.stun>0||e.frz>0||e.mode==='aim'||e.mode==='wind'||e.mode==='cast'||e.mode==='tell';
 if(chest)fr=(k==='mimic'?e.mode==='wind'||e.mode==='lunge':e.mode==='charge'||e.mode==='wind')?1:0;else fr=Math.floor(t*(still?2:5))%2;
 const d=16*sc,by=e.r*.85+(e.type==='gary'?6:2),fwd=left?-1:1;let ox=0,oy=0,sx=1,sy=1,rot=0;
 if(!RM()&&!(e.frz>0)){
  if(k==='slime'||k==='platino'){const q=Math.sin(t*7);sx=1+.1*q;sy=1-.1*q}
  else if(k==='bat'||k==='ghost'){oy=-3-Math.sin(t*9)*3;rot=Math.sin(t*4.5)*.08}
  else if(!still&&!chest&&e.mode!=='charge'&&e.mode!=='lunge'){const sp=k==='landlord'?5:9,ph=t*sp,land=1-Math.abs(Math.sin(ph));oy=-Math.abs(Math.sin(ph))*(k==='landlord'?3:2.5);sx=1+.08*land;sy=1-.08*land;rot=.06*Math.sin(ph)}
  if(e.mode==='wind'||e.mode==='aim'||e.mode==='cast'||e.mode==='tell'||(chest&&fr)){ox+=Math.sin(t*70)*1.2;const sw=1+.06*(.5+.5*Math.sin(t*14));sx*=sw;sy*=sw}
  if(e.mode==='charge'||e.mode==='lunge'){sx*=1.18;sy*=.86;rot+=fwd*.12}
  if(e.bite>0){const q=Math.sin((1-e.bite/.35)*Math.PI);ox+=fwd*5*q;sx*=1+.15*q;sy*=1-.1*q;rot+=fwd*.1*q}
  if(e.flash>0){sx*=1.12;sy*=.88}
  if(e.stun>0)rot+=Math.sin(t*6)*.15}
 const blit=()=>blitDL(k,fr,-d/2,-d,sc);
 ctx.save();if((lx<0)!==!!left)ctx.scale(-1,1);ctx.translate(ox,by+oy);ctx.rotate(rot);ctx.scale(sx,sy);ctx.imageSmoothingEnabled=false;blit();if(e.flash>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.75;blit()}ctx.restore();monFrames++}
// footstep dust behind moving heroes (world positions, fade in 0.35 s)
const DUST=[];let lastStep=-1;
export let spriteFrames=0;// frames drawn with the sprite (read by the tests)
// Skins and armour on the sprites: each frame is copied to a small canvas, then the helm, chest and boots bands are
// recoloured with the piece's tier colour and the whole suit is blended towards the skin colour, like the drawn armour.
const TINT=document.createElement('canvas');TINT.width=16;TINT.height=16;let tctx=TINT.getContext('2d');
const BANDS=[['helm',0,6],['chest',6,6],['boots',12,4]];
export let tintFrames=0;
// faces and hands (DawnLike's skin colour) are copied back after the armour tint so the heroes stay recognisable
let FACES=null;
function faces(){if(FACES!==null)return FACES;if(HD())return DLF.complete&&DLF.naturalWidth?(FACES=DLF):false;try{const c=document.createElement('canvas');c.width=DL.naturalWidth;c.height=DL.naturalHeight;const x=c.getContext('2d');x.drawImage(DL,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;
 for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-211)+Math.abs(a[i+1]-170)+Math.abs(a[i+2]-154)>12)a[i+3]=0;x.putImageData(d,0,0);FACES=c}catch(e){FACES=false}return FACES}
function heroFrame(cls,fr,SK){const A=g.arm,t=TS(),z=t/16;if(TINT.width!==t){TINT.width=TINT.height=t;tctx=TINT.getContext('2d')}const src=()=>tctx.drawImage(DL,fr*t,SP[cls][0]*t,t,t,0,0,t,t);tctx.globalCompositeOperation='source-over';tctx.globalAlpha=1;tctx.clearRect(0,0,t,t);src();
 tctx.globalCompositeOperation='source-atop';let tinted=false;
 for(const[k,y,h]of BANDS)if(A[k]){tctx.globalCompositeOperation='color';tctx.globalAlpha=.55+.1*A[k];tctx.fillStyle=TC[A[k]];tctx.fillRect(0,y*z,t,h*z);
  tctx.globalCompositeOperation='source-atop';tctx.globalAlpha=.12+.05*A[k];tctx.fillRect(0,y*z,t,h*z);tinted=true}
 if(tinted){tctx.globalCompositeOperation='destination-in';tctx.globalAlpha=1;src();const F=faces();tctx.globalCompositeOperation='source-over';if(F)tctx.drawImage(F,fr*t,SP[cls][0]*t,t,t,0,0,t,t);tctx.globalCompositeOperation='source-atop'}
 if(SK.rainbow){tctx.globalAlpha=.45;tctx.fillStyle=`hsl(${(g.t*50)%360},55%,60%)`;tctx.fillRect(0,0,t,t);tinted=true}
 else if(SK.mix){tctx.globalAlpha=SK.mix[1]*.85;tctx.fillStyle=SK.mix[0];tctx.fillRect(0,0,t,t);tinted=true}
 tctx.globalCompositeOperation='source-over';tctx.globalAlpha=1;if(tinted)tintFrames++;return TINT}
export const spriteHero=w=>!!(spritesOn()&&w&&SP[w.cls]&&SP[w.cls][0]<9&&dlReady());
export const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},ell=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill()},circ=(x,y,r,c)=>ell(x,y,r,r,c);
export const rr=(x,y,w,h,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
export const seed=[];
const RM=()=>store.reduceMotion;
// soft round shadow, drawn from one cached gradient sprite
let SHD=null;function softShadow(x,y,rx,ry,a){if(!SHD){SHD=document.createElement('canvas');SHD.width=SHD.height=64;const c=SHD.getContext('2d'),gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.55,'rgba(0,0,0,.75)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(0,0,64,64)}
 ctx.globalAlpha*=a/.75;ctx.drawImage(SHD,x-rx*1.25,y-ry*1.25,rx*2.5,ry*2.5);ctx.globalAlpha/=a/.75}
const ol=(w=1.3)=>{ctx.strokeStyle='#140e19';ctx.lineWidth=w;ctx.stroke()};
// Class looks: each class's accent colour (swing trail, hit spark) and the marks drawn on the armour.
export const CLS_FX={crusader:'#f2d46b',assassin:'#b9a2ff',cleric:'#fff1a8',ranger:'#c7ef7a',bard:'#ff9ccf',necro:'#7dffa0',mage:'#8fd8ff',berserker:'#ff8a66',goose:'#ffd27a'};
export const CLS_LOOK={crusader:['#3d63b8','#f2d46b'],assassin:['#2e2640','#9b7bff'],cleric:['#f1ead2','#e0b84a'],ranger:['#3f7a34','#d9b46a'],bard:['#c43f8e','#ffd27a'],necro:['#2c6b5e','#7dffa0'],mage:['#4b3a9f','#8fd8ff'],berserker:['#a8322a','#ffb36b'],goose:['#f4f2ea','#f29a2e']};
// A class emblem, about 8px across at s=1, centred on (x,y).
const gctx=()=>ctx;
export function emblem(cls,x,y,s,c,X){const ctx=X||gctx();ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=1.6;const B=()=>ctx.beginPath(),F=()=>ctx.fill(),K=()=>ctx.stroke();
 if(cls==='crusader'){ctx.fillRect(-.9,-4,1.8,8);ctx.fillRect(-3,-1.6,6,1.8)}
 else if(cls==='assassin'){B();ctx.moveTo(0,-4.5);ctx.lineTo(1.6,1);ctx.lineTo(-1.6,1);F();ctx.fillRect(-2.6,1,5.2,1.2);ctx.fillRect(-.6,2,1.2,2.4)}
 else if(cls==='cleric'){B();ctx.arc(0,0,1.9,0,7);F();for(let i=0;i<8;i++){const a=i*Math.PI/4;B();ctx.moveTo(Math.cos(a)*2.9,Math.sin(a)*2.9);ctx.lineTo(Math.cos(a)*4.2,Math.sin(a)*4.2);ctx.lineWidth=1.1;K()}}
 else if(cls==='ranger'){ctx.lineWidth=1.2;B();ctx.moveTo(-3.5,3.5);ctx.lineTo(3,-3);K();B();ctx.moveTo(4,-4);ctx.lineTo(.6,-3.4);ctx.lineTo(3.4,-.6);F();B();ctx.moveTo(-3.5,3.5);ctx.lineTo(-3.8,1);ctx.moveTo(-3.5,3.5);ctx.lineTo(-1,3.8);K()}
 else if(cls==='bard'){B();ctx.ellipse(-1.4,2.6,1.9,1.4,-.4,0,7);F();ctx.fillRect(.1,-4,1.1,6.8);B();ctx.moveTo(1.2,-4);ctx.quadraticCurveTo(4.2,-3,3.2,-.4);ctx.lineWidth=1.1;K()}
 else if(cls==='necro'){B();ctx.arc(0,-.8,3.4,0,7);F();ctx.fillRect(-2,1.6,4,2.4);ctx.fillStyle='#140e19';B();ctx.arc(-1.3,-1,1,0,7);ctx.arc(1.3,-1,1,0,7);F()}
 else if(cls==='mage'){B();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?1.8:4.4;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}F()}
 else if(cls==='berserker'){ctx.lineWidth=1.3;for(const o of[-2.4,0,2.4]){B();ctx.moveTo(o-1.4,-3.6);ctx.lineTo(o+1.4,3.6);K()}}
 else if(cls==='goose'){B();ctx.arc(0,1.4,1.4,0,7);F();for(const a of[-2.2,-1.57,-.94]){B();ctx.moveTo(0,1.4);ctx.lineTo(Math.cos(a)*4.4,1.4+Math.sin(a)*4.4);ctx.lineWidth=1.3;K()}}
 ctx.restore()}
const darken=(h,t)=>{const n=parseInt(h.slice(1),16),f=v=>Math.round(v*(1-t)).toString(16).padStart(2,'0');return'#'+f(n>>16)+f(n>>8&255)+f(n&255)};
// A class chip (class cloth colour with the emblem), cached as a canvas, for menus and postcards.
const EMB={};export function emblemCanvas(cls,px=32){const k=cls+px;if(EMB[k])return EMB[k];const L=CLS_LOOK[cls]||['#444','#fff'],c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d'),f=px/16;x.fillStyle=L[0];x.beginPath();x.roundRect(f,f,px-2*f,px-2*f,4*f);x.fill();x.strokeStyle='#140e19';x.lineWidth=f;x.stroke();emblem(cls,px/2,px/2,f*1.25,L[1],x);return EMB[k]=c}
export const emblemURL=cls=>{const k='u'+cls;return EMB[k]||(EMB[k]=emblemCanvas(cls,32).toDataURL())};
const hexA=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
function cape(w,back,walk){const sw=RM()?0:Math.sin(walk)*1.5,b=back?13:12,o=back?10:13;ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(8,-6);ctx.lineTo(o-sw,b);ctx.quadraticCurveTo(0,b+3,-o-sw,b);ctx.closePath();const L=CLS_LOOK[w.cls]||[w.col,'#ffffff'];ctx.fillStyle=L[0];ctx.fill();ol();ctx.save();ctx.clip();ctx.fillStyle=L[1];ctx.fillRect(-14,b-2.2,28,4);ctx.restore();if(back){circ(0,7,4.8,'#140e19');emblem(w.cls,0,7,.95,L[1])}if(back){ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(-4-sw,b);ctx.moveTo(3,-2);ctx.lineTo(4-sw,b);ctx.stroke()}}
// Class suits: the cursed armour reshapes to each wearer. Shapes come from the class; armour parts keep the looted colours.
const CHEST_W={crusader:20,berserker:20,assassin:14,mage:16,necro:16};
function skirt(cls,L,walk){const sw=RM()?0:Math.sin(walk)*1;ctx.beginPath();ctx.moveTo(-8,1);ctx.lineTo(8,1);
 if(cls==='necro'){ctx.lineTo(13-sw,14);for(let i=0;i<6;i++){const x=13-sw-(i+1)*26/6;ctx.lineTo(x+26/12,i%2?14:10.5);ctx.lineTo(x,i%2?10.5:14)}}
 else{ctx.lineTo(12-sw,13);ctx.quadraticCurveTo(0,15.5,-12-sw,13)}
 ctx.closePath();ctx.fillStyle=L[0];ctx.fill();ol();ctx.save();ctx.clip();if(cls==='mage'){ctx.fillStyle=L[1];ctx.fillRect(-14,11.2,28,3);ctx.fillRect(-.7,1,1.4,13)}else{ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(-14,1,28,2.5)}ctx.restore()}
function gooseTail(){ctx.fillStyle='#f4f2ea';for(const a of[-.5,0,.5]){ctx.save();ctx.translate(0,7);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,5,2.6,6,0,0,7);ctx.fill();ol(1.1);ctx.restore()}}
function suitOver(cls,L,cc,back){
 if(cls==='crusader'){for(const s of[-1,1]){rr(s>0?5:-13,-9,8,6,3,cc);ol(1.2);rect(s>0?6:-12,-8,6,1.6,'rgba(255,255,255,.3)')}}
 else if(cls==='berserker'){for(const s of[-1,1]){circ(s*9.5,-5,3.8,cc);ol(1.2);ctx.fillStyle='#efe6d6';ctx.beginPath();ctx.moveTo(s*8,-8);ctx.lineTo(s*9,-14);ctx.lineTo(s*11,-8.5);ctx.moveTo(s*11,-6.5);ctx.lineTo(s*16,-9);ctx.lineTo(s*12.5,-3.5);ctx.fill();ol(1)}}
 else if(cls==='bard'){for(const s of[-1,1]){circ(s*9.5,-3.5,4.6,L[0]);ol(1.2);ctx.save();ctx.beginPath();ctx.arc(s*9.5,-3.5,4.6,0,7);ctx.clip();rect(s*9.5-.8,-9,1.6,11,L[1]);rect(s*9.5-3.6,-9,1.3,11,L[1]);rect(s*9.5+2.3,-9,1.3,11,L[1]);ctx.restore()}}
 else if(cls==='cleric'){rr(-5.5,-6,11,20,2,L[0]);ol(1.2);rect(-5.5,-6,1.6,20,L[1]);rect(3.9,-6,1.6,20,L[1]);emblem('cleric',0,back?2:10,back?.9:.6,L[1])}
 else if(cls==='ranger'){ctx.beginPath();ctx.moveTo(-10.5,-7);ctx.lineTo(10.5,-7);ctx.lineTo(10,-1);ctx.quadraticCurveTo(0,2,-10,-1);ctx.closePath();ctx.fillStyle=L[0];ctx.fill();ol(1.2);if(!back){ctx.fillStyle='#2c5a26';ctx.beginPath();ctx.ellipse(0,-7,6,2,0,0,7);ctx.fill()}}
 else if(cls==='assassin'){ctx.save();ctx.beginPath();ctx.rect(-7,-6,14,14);ctx.clip();ctx.strokeStyle=L[1];ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(8,8);ctx.stroke();ctx.restore();rect(-7,3,14,2,'#140e19')}}
function hood(L,back){if(back){rr(-10,-27,20,19,8,L);ol()}else{ctx.beginPath();ctx.moveTo(-11,-9);ctx.quadraticCurveTo(-12,-28,0,-31);ctx.quadraticCurveTo(12,-28,11,-9);ctx.closePath();ctx.fillStyle=L;ctx.fill();ol()}}
function quiver(){ctx.save();ctx.translate(6,-6);ctx.rotate(.45);rr(-2.5,-11,5,15,2,'#7a4a24');ol(1.1);for(const x of[-1.2,0,1.2]){rect(x-.5,-15,1,4,'#e8e2c8');rect(x-.9,-16,1.8,2,'#c8402e')}ctx.restore()}
function classMark(cls,fx,back,t){ctx.save();ctx.translate(0,-22);ctx.scale(1.3,1.3);ctx.translate(0,22);classMark0(cls,fx,back,t);ctx.restore()}
function classMark0(cls,fx,back,t){const lx=fx>=0?1:-1,bob=RM()?0:Math.sin(t*3)*1;
 if(cls==='mage'){ell(0,-22,9,2.2,'#3a2d73');ol(1.1);ctx.beginPath();ctx.moveTo(-6,-22);ctx.lineTo(6,-22);ctx.lineTo(3*lx,-37);ctx.closePath();ctx.fillStyle='#4b3a8f';ctx.fill();ol(1.1);circ(3*lx,-37,1.8,'#f2c14e')}
 else if(cls==='cleric'){ctx.strokeStyle='#f2d46b';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,-30+bob,7,2.2,0,0,7);ctx.stroke()}
 else if(cls==='bard'){ctx.beginPath();ctx.moveTo(1,-22);ctx.quadraticCurveTo(3,-35,12*lx,-38);ctx.quadraticCurveTo(8*lx,-30,4*lx,-22);ctx.closePath();ctx.fillStyle='#e2534f';ctx.fill();ol(1.1)}
 else if(cls==='goose'){rr(-2.5,-36,5,14,2.5,'#f7f7f2');ol(1.1);circ(0,-37,4.2,'#f7f7f2');ol(1.1);ctx.beginPath();ctx.moveTo(3*lx,-38.5);ctx.lineTo(10*lx,-36.8);ctx.lineTo(3*lx,-35.2);ctx.closePath();ctx.fillStyle='#f29a2e';ctx.fill();ol(1);if(!back)circ(1.5*lx,-38.3,.9,'#140e19')}
 else if(cls==='berserker'){const f=RM()?0:Math.sin(t*7)*1.5;rr(-8.5,-10.5,17,3.5,1.5,'#c8402e');ol(1.1);ctx.beginPath();ctx.moveTo(-lx*6,-8);ctx.lineTo(-lx*15,-5+f);ctx.lineTo(-lx*13,-2+f);ctx.lineTo(-lx*4,-7);ctx.closePath();ctx.fillStyle='#c8402e';ctx.fill();ol(1.1)}
 else if(cls==='assassin'){rr(-8.5,back?-15:-12.5,17,4,1.5,'#2a2533');ol(1.1);ctx.fillStyle='#2a2533';ctx.beginPath();ctx.moveTo(-lx*8,-11);ctx.lineTo(-lx*13,-14);ctx.lineTo(-lx*12,-8);ctx.closePath();ctx.fill();ol(1)}}
// the static part of the room (tiles, floor details, wall bricks, edge shadow, vignette) is drawn once per floor
let ROOM=null,ROOMK='';
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function roomStatic(b){const k=g.floor+'|'+(b||'');if(ROOM&&ROOMK===k)return ROOM;ROOMK=k;ROOM=ROOM||document.createElement('canvas');ROOM.width=W*2;ROOM.height=H*2;
 const c=ROOM.getContext('2d'),r=mulberry(1234+g.floor*97);c.setTransform(2,0,0,2,0,0);const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 R(0,0,W,H,'#120c17');
 for(let y=Y0;y<Y1;y+=32)for(let x=X0;x<X1;x+=32){R(x,y,32,32,((x+y)/32)%2?'#2e2537':'#2a2133');R(x,y,32,1,'rgba(255,255,255,.03)');R(x,y+31.5,32,.5,'rgba(0,0,0,.35)');R(x+31.5,y,.5,32,'rgba(0,0,0,.35)')}
 if(b)R(X0,Y0,X1-X0,Y1-Y0,b);
 c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;for(const s of seed.slice(0,18)){c.beginPath();const x=X0+s[0]*(X1-X0),y=Y0+s[1]*(Y1-Y0);c.moveTo(x,y);c.lineTo(x+8,y+5*s[2]);c.lineTo(x+12,y+9);c.stroke()}
 // details: cracked tiles, moss, pebbles, a bone or two
 for(let i=0;i<3;i++){const tx=X0+Math.floor(r()*((X1-X0)/32))*32,ty=Y0+Math.floor(r()*((Y1-Y0)/32))*32;R(tx+1,ty+1,30,30,'rgba(8,4,12,.28)');c.fillStyle='rgba(255,255,255,.07)';c.beginPath();c.moveTo(tx+20,ty+1);c.lineTo(tx+31,ty+1);c.lineTo(tx+31,ty+11);c.closePath();c.fill();c.strokeStyle='rgba(8,4,12,.6)';c.lineWidth=1;c.beginPath();c.moveTo(tx+20,ty+1);c.lineTo(tx+31,ty+11);c.stroke()}
 for(let i=0;i<10;i++){const x=X0+16+r()*(X1-X0-32),y=Y0+16+r()*(Y1-Y0-32);c.strokeStyle='rgba(10,6,14,.7)';c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+7+r()*8,y+4);c.lineTo(x+13,y+12+r()*5);c.lineTo(x+16,y+18);c.moveTo(x+7,y+3);c.lineTo(x+4,y-8);c.stroke()}
 for(let i=0;i<14;i++){const x=X0+8+r()*(X1-X0-16),y=Y0+8+r()*(Y1-Y0-16);for(let j=0;j<9;j++){c.fillStyle=j%3===0?'rgba(140,190,90,.45)':j%2?'rgba(100,155,70,.5)':'rgba(72,118,58,.5)';c.beginPath();c.ellipse(x+(r()-.5)*12,y+(r()-.5)*6,1.5+r()*2.5,1+r()*1.5,0,0,7);c.fill()}}
 for(let i=0;i<28;i++){const x=X0+6+r()*(X1-X0-12),y=Y0+6+r()*(Y1-Y0-12),s=1+r()*1.8;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x+.6,y+.8,s,s*.7,0,0,7);c.fill();c.fillStyle='#4a3f56';c.beginPath();c.ellipse(x,y,s,s*.7,0,0,7);c.fill();c.fillStyle='rgba(255,255,255,.12)';c.beginPath();c.ellipse(x-s*.3,y-s*.25,s*.4,s*.25,0,0,7);c.fill()}
 for(let i=0;i<4;i++){const x=X0+30+r()*(X1-X0-60),y=Y0+30+r()*(Y1-Y0-60),a=r()*3;c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#8f8577';c.fillRect(-6,-1,12,2);for(const s of[-1,1])for(const t of[-1,1]){c.beginPath();c.arc(s*6,t*1.3,1.5,0,7);c.fill()}c.restore()}
 // walls: bricks on the side and bottom walls, a shadow where walls meet the floor
 R(0,Y1,W,H-Y1,'#1d1526');R(0,0,X0,H,'#1d1526');R(X1,0,W-X1,H,'#1d1526');
 c.fillStyle='rgba(0,0,0,.28)';for(let y=TOP;y<H;y+=10){const o=(y/10)%2?0:8;for(const[x0,x1]of[[0,X0],[X1,W]])for(let x=x0-o;x<x1;x+=16){c.fillRect(Math.max(x0,x),y,1,10)}c.fillRect(0,y,X0,1);c.fillRect(X1,y,W-X1,1)}
 for(let y=Y1;y<H;y+=10){const o=(y/10)%2?0:8;for(let x=-o;x<W;x+=16)c.fillRect(x,y,1,10);c.fillRect(0,y,W,1)}
 for(const[x,y,w,h,gx0,gy0,gx1,gy1]of[[X0,Y0,X1-X0,22,0,Y0,0,Y0+22],[X0,Y0,18,Y1-Y0,X0,0,X0+18,0],[X1-18,Y0,18,Y1-Y0,X1,0,X1-18,0],[X0,Y1-12,X1-X0,12,0,Y1,0,Y1-12]]){const gr=c.createLinearGradient(gx0,gy0,gx1,gy1);gr.addColorStop(0,'rgba(5,2,8,.75)');gr.addColorStop(1,'rgba(5,2,8,0)');c.fillStyle=gr;c.fillRect(x,y,w,h)}
 R(0,0,W,TOP,'#140e19');R(0,TOP-4,W,4,'#3b2c48');c.fillStyle='#0d0910';c.fillRect(W/2-22,Y1,44,H-Y1);
 const vg=c.createRadialGradient(W/2,(Y0+Y1)/2,(X1-X0)*.3,W/2,(Y0+Y1)/2,(Y1-Y0)*.62);vg.addColorStop(0,'rgba(8,4,12,0)');vg.addColorStop(1,'rgba(8,4,12,.6)');c.fillStyle=vg;c.fillRect(X0,Y0,X1-X0,Y1-Y0);
 return ROOM}
for(let i=0;i<60;i++)seed.push([Math.random(),Math.random(),Math.random()]);
export function drawRoom(){
 const b=g.floor>=EB()?BIOME[1+Math.floor((g.floor-EB())/5)%(BIOME.length-1)]:g.floor>=FLOORS.length?'rgba(150,105,45,.16)':null;
 ctx.drawImage(roomStatic(b),0,0,W,H);
 for(const[tx,ty]of[[X0-8,H*.36],[X1+8,H*.36],[X0-8,H*.74],[X1+8,H*.74]]){const f=.8+Math.sin(g.t*13+ty+tx)*.1+Math.random()*.05;const gr=ctx.createRadialGradient(tx,ty,4,tx,ty,110*f);gr.addColorStop(0,'rgba(255,170,80,.2)');gr.addColorStop(1,'rgba(255,170,80,0)');ctx.fillStyle=gr;ctx.fillRect(tx-120,ty-120,240,240);rect(tx-2,ty,4,12,'#6b5040');ell(tx,ty-3,4*f,7*f,'#ffb347');ell(tx,ty-2,2,4,'#fff3c4')}
 if(!RM())for(let i=0;i<14;i++){const s=seed[20+i],tx=s[0]<.5?X0+6:X1-6,ty=H*(s[1]<.5?.36:.74),k=(g.t*.06+s[2])%1,mx=tx+(tx<W/2?1:-1)*(10+s[1]*60)+Math.sin(g.t*.7+i)*6,my=ty+40-k*90;ctx.globalAlpha=Math.sin(k*Math.PI)*.45;circ(mx,my,.9+s[2]*.6,'#ffd9a0')}ctx.globalAlpha=1;
 for(const gv of g.graves){rr(gv.x-7,gv.y-10,14,18,[7,7,1,1],'#6f6878');ctx.fillStyle='#2a2133';ctx.font='700 6px Nunito, sans-serif';ctx.textAlign='center';ctx.fillText('RIP',gv.x,gv.y);ell(gv.x,gv.y+8,10,3,'rgba(0,0,0,.3)')}
 for(const d of g.decals||[])drawDecal(d);
 for(const e of g.en)if(isB(e)||e.lead)drawMarks(e);
}
export function weapon(t){ctx.lineCap='round';const L=(c,w,x1,x2)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,0);ctx.lineTo(x2,0);ctx.stroke()};
 if(t==='sword'){L('#8a5a2b',3,0,5);rect(5,-4,2,8,'#c9a227');L('#e3e7ea',3,7,22)}
 else if(t==='dagger'){L('#3a2a1a',3,0,4);L('#d9dde0',2.5,5,13)}
 else if(t==='mace'){L('#7a5a3a',3,0,13);circ(16,0,4.5,'#9aa3ab');circ(15,-1,1.5,'#d0d6db')}
 else if(t==='fork'){L('#a07a4a',2.5,0,26);ctx.strokeStyle='#bfc6cc';ctx.lineWidth=1.5;for(const o of[-3,0,3]){ctx.beginPath();ctx.moveTo(26,o);ctx.lineTo(33,o);ctx.stroke()}ctx.beginPath();ctx.moveTo(26,-3);ctx.lineTo(26,3);ctx.stroke()}
 else if(t==='lute'){L('#6b3f1f',2.5,0,10);ell(15,0,7,5.5,'#c98a3e');circ(15,0,1.8,'#3a2412')}
 else if(t==='pan'){L('#3a2a1a',3,0,9);circ(15,0,6.5,'#2b2b30');circ(14,-1,4.5,'#45454c')}
 else if(t==='beak'){ctx.fillStyle='#f29a2e';ctx.beginPath();ctx.moveTo(2,-3);ctx.lineTo(13,0);ctx.lineTo(2,3);ctx.fill()}
 else if(t==='brolly'){L('#2a2133',2,0,20);ctx.fillStyle='#8e6fc2';ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(18,-4);ctx.lineTo(20,0);ctx.lineTo(18,4);ctx.fill()}
 else{L('#b07a40',2.5,0,20);for(let i=-3;i<=3;i+=1.5){ctx.strokeStyle='#c9c4b8';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(20,i);ctx.lineTo(26,i*1.6);ctx.stroke()}}}
let lastWalk=0;
// Power looks: effects that stack up as the wearer's armour grows (total tiers of helm, chest, weapon and boots, out of 16).
// Stage 1 (POWER_TIERS[0] = 3 tiers): soul aura. Stage 2 (6): plus orbiting shards. Stage 3 (10): plus ghost wings.
export const powerStage=()=>{const A=g.arm||{},n=(A.helm||0)+(A.chest||0)+(A.gaunt||0)+(A.boots||0);return POWER_TIERS.filter(t=>n>=t).length};
const phash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
export let powerFrames=0,allyPowerFrames=0;let allyPh=0;
// Drawn in local space with the feet at (0,foot): k=.6 scales the sample sheet's 80 px hero to the game's 48 px hero,
// k=.3 to a 24 px ally. ph offsets the animation so a crowd of allies does not move in step.
function powerFx(front,st,foot=13,k=.6,ph=0){const t=(RM()?1.3:g.t)+ph,ba=ctx.globalAlpha;ctx.save();ctx.translate(0,foot);ctx.scale(k,k);
 if(!front){
  if(st>=3){const flap=Math.sin(t*2.6)*.28;for(const s of[-1,1]){ctx.save();ctx.translate(s*6,-52);ctx.scale(s*1.25,1.25);ctx.rotate(-.25-flap);
   for(let i=0;i<5;i++){const a=-.15+i*.32,len=58-i*7;ctx.save();ctx.rotate(a);const gr=ctx.createLinearGradient(0,0,len,0);gr.addColorStop(0,'rgba(220,255,246,.85)');gr.addColorStop(1,'rgba(95,227,192,.05)');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,-3);ctx.quadraticCurveTo(len*.55,-12,len,0);ctx.quadraticCurveTo(len*.55,5,0,4);ctx.fill();ctx.restore()}ctx.restore()}}
  const pu=.5+.5*Math.sin(t*2.4),gr=ctx.createRadialGradient(0,-6,4,0,-6,58);gr.addColorStop(0,`rgba(95,227,192,${.38+.18*pu})`);gr.addColorStop(1,'rgba(95,227,192,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,-4,58,24,0,0,7);ctx.fill();
  ctx.strokeStyle=`rgba(95,227,192,${.5+.3*pu})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-2,30+4*pu,10+1.5*pu,0,0,7);ctx.stroke()}
 else for(let i=0;i<9;i++){const u=(t*.35+phash(i))%1,px=(phash(i+9)-.5)*56+Math.sin(t*2+i)*4,py=-4-u*92;ctx.globalAlpha=ba*(1-u)*.9;ctx.fillStyle=i%3?'#5fe3c0':'#c9fff0';ctx.fillRect(Math.round(px),Math.round(py),3,3)}
 ctx.globalAlpha=ba;
 if(st>=2)for(let i=0;i<3;i++){const a=t*1.6+i*2.094,z=Math.sin(a);if((z>0)!==front)continue;const px=Math.cos(a)*46,py=-40+z*14;ctx.save();ctx.translate(px,py);ctx.rotate(t*3+i);const k=front?1:.8;ctx.scale(k,k);
   ctx.fillStyle=front?'#bfe9ff':'#7fb5d6';ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,0);ctx.lineTo(0,9);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(-1,-6,2,5);ctx.restore();
   ctx.fillStyle='rgba(127,200,255,.18)';ctx.beginPath();ctx.arc(px,py,10,0,7);ctx.fill()}
 ctx.restore();if(front){if(k<.6)allyPowerFrames++;else powerFrames++}}
export function drawHero(x,y,face,w,sw,walk,dropped){
 const A=g.arm,fx=Math.cos(face),fy=Math.sin(face),SK=SKINS[store.skin]||SKINS.plain,col=k=>skinCol(A[k]?TC[A[k]]:SLOTS[k].c0,SK),glow=!w||g.corr>=40;
 ctx.save();ctx.translate(x,y);softShadow(0,12,12,4,.35);
 const moving=w&&walk!==lastWalk;lastWalk=walk;if(moving&&!RM()){const q=Math.sin(walk*2)*.04;ctx.translate(0,12-Math.abs(Math.sin(walk))*1.6);ctx.rotate(fx*.07);ctx.scale(1+q,1-q);ctx.translate(0,-12)}
 if(dropped){ctx.translate(0,8);ctx.rotate(-1.45);ctx.translate(0,-8)}
 if(p.inv>0&&w&&Math.floor(g.t*20)%2)ctx.globalAlpha=.55;if(p.stealth>0&&w)ctx.globalAlpha=.3;
 const st=w?Math.sin(walk)*2.5:0,back=fy<-.3,cls=w&&w.cls;
 const pst=w&&w===p.w&&!dropped?powerStage():0;if(pst)powerFx(false,pst);
 if(spriteHero(w)){const hurt=p.inv>0&&Math.floor(g.t*20)%2,step=Math.floor(walk/Math.PI),fr=moving?step%2:Math.floor(g.t*2)%2,sc=SP[w.cls][1],rm=RM(),hop=moving&&!rm?-Math.abs(Math.sin(walk))*3:0,
  C=CL[w.cls]||{},melee=!!C.melee,a=w===p.w&&!rm?p.act||0:0,q=Math.sin(Math.min(1,(1-a)/.85)*Math.PI)*(a>0?1:0);let lo=0,rot=0,ssx=1,ssy=1;
  if(a>0){if(melee){const pre=1-a<.15?-(1-a)/.15:0;lo=pre*2+q*5;rot=.18*q;ssx=1+.1*q;ssy=1-.07*q}else{lo=-3*q;rot=-.08*q;ssx=1-.06*q;ssy=1+.05*q}}
  if(moving&&!rm&&step!==lastStep&&w===p.w){lastStep=step;DUST.push({x:x-fx*6+(step%2?3:-3),y:y+12,t:g.t});if(DUST.length>8)DUST.shift()}
  for(const u of DUST){const age=g.t-u.t;if(age<0||age>.35)continue;ctx.fillStyle=`rgba(190,170,150,${.35*(1-age/.35)})`;ctx.beginPath();ctx.ellipse(u.x-x,u.y-y-age*8,3+age*12,1.5+age*4,0,0,7);ctx.fill()}
  ctx.translate(fx*lo,fy*lo*.6);ctx.translate(0,13);ctx.rotate(rot*(fx<0?-1:1));ctx.scale(ssx,ssy);ctx.translate(0,-13);
  const wa=face+(sw>0?-1.25+(1-sw)*2.5:.6),hx=fx*10,hy=2+fy*5;
  const sword=()=>{ctx.save();ctx.translate(hx,hy);ctx.rotate(wa);if(w.cls==='crusader'){const k=1+g.arm.gaunt*.18;ctx.scale(k,k)}weapon(w.wpn);ctx.restore()};
  if(back)sword();ctx.save();if((fx<0)!==!!SP[w.cls][2])ctx.scale(-1,1);ctx.imageSmoothingEnabled=HD();ctx.imageSmoothingQuality='high';if(A.helm>=4||A.chest>=4){ctx.shadowColor=TC[4];ctx.shadowBlur=RM()?4:5+2*Math.sin(g.t*4)}const hf=heroFrame(w.cls,fr,SK),hb=()=>ctx.drawImage(hf,0,0,TS(),TS(),-8*sc,13-16*sc+hop,16*sc,16*sc);hb();if(hurt){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.7;hb()}ctx.restore();if(SK.extra){ctx.save();ctx.translate(fx<0?-1:1,-5);skinExtra(SK.extra);ctx.restore()}if(!back)sword();if(!melee&&a>.55){const r=7*(a-.55)/.45,col={mage:'#8fd3ff',necro:'#7dffa0',cleric:'#ffe08a',bard:'#ff9ad5'}[w.cls]||'#fff7d0';ctx.globalCompositeOperation='lighter';ctx.fillStyle=col;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(hx*1.7,hy*1.7-4,r,0,7);ctx.fill();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}spriteFrames++;
  ctx.restore();if(pst){ctx.save();ctx.translate(x,y);powerFx(true,pst);ctx.restore()}swingFx(x,y,sw,w);return}
 if(cls==='necro'){const a=RM()?.1:.07+.05*Math.sin(g.t*3);circ(0,-4,14,`rgba(125,255,160,${a})`)}
 const L=cls?CLS_LOOK[cls]||['#444','#fff']:null;
 if(w&&!back){if(cls==='crusader')cape(w,false,walk);if(cls==='ranger')quiver();if(cls==='goose')gooseTail()}
 if(cls==='mage'||cls==='necro')skirt(cls,L,walk);
 rr(-7,5+st,6,7,2,col('boots'));ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();rr(1,5-st,6,7,2,col('boots'));ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();
 if(g.sp.rocket){rect(-7,11+st,6,2,'#ff6b2b');rect(1,11-st,6,2,'#ff6b2b')}
 const wa=face+(sw>0?-1.25+(1-sw)*2.5:.6),hx=fx*11,hy=1+fy*5;
 const wpn=()=>{if(!w)return;ctx.save();ctx.translate(hx,hy);ctx.rotate(wa);if(w.cls==='crusader'||w.cls==='berserker'){const sc=1+g.arm.gaunt*.18;ctx.scale(sc,sc)}weapon(w.wpn);ctx.restore()};
 if(fy<-.3)wpn();
 const cw=CHEST_W[cls]||18,ch=cw/2,chestC=A.chest?col('chest'):(L?darken(L[0],cls==='goose'||cls==='cleric'?.18:.3):skinCol('#6b6475',SK));rr(-ch,-6,cw,14,cls==='goose'?7:4,chestC);ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();
 if(!A.chest){rect(-ch+1,-1,cw-2,1,'rgba(0,0,0,.25)');rect(-ch+1,3,cw-2,1,'rgba(0,0,0,.25)');rect(-ch+1,-6,cw-2,2,'rgba(255,255,255,.14)')}else{rect(-ch+(cls==='goose'?2:0),-6,cw-(cls==='goose'?4:0),3,'rgba(255,255,255,.25)');rect(-1,-4,2,10,'rgba(0,0,0,.15)')}
 if(cls)suitOver(cls,L,A.chest?col('chest'):'#8d8d8d',back);
 if(A.chest>=4)for(let i=-6;i<=6;i+=4)for(let j=-2;j<=5;j+=4)circ(i,j,1.2,'rgba(0,0,0,.25)');
 if(g.sp.thorns){ctx.fillStyle='#d9dde0';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(s*9,-6);ctx.lineTo(s*14,-9);ctx.lineTo(s*8,-2);ctx.fill()}}
 const gc=col('gaunt');circ(-fx*9,2-fy*2,4,gc);ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();if(w&&w.cls==='crusader'){ctx.save();ctx.translate(-fx*10,1-fy*3);const sk=1+.2*g.arm.chest;ctx.scale(sk,sk);rr(-5,-6,10,12,[2,2,5,5],'#d9dde0');ctx.strokeStyle='#140e19';ctx.lineWidth=1.2/sk;ctx.stroke();rect(-.8,-4,1.6,8,'#c9a227');rect(-3,-1.5,6,1.6,'#c9a227');ctx.restore()}
 if(w&&back){if(cls==='crusader')cape(w,true,walk);else if(cls!=='cleric'){circ(0,4.5,4.4,'#140e19');emblem(cls,0,4.5,.85,L[1])}if(cls==='ranger')quiver();if(cls==='goose')gooseTail()}
 if(fy>=-.3)wpn();
 circ(hx,hy,4.2,gc);ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();if(g.sp.fire){const f=Math.random()*2;circ(hx,hy-3,2.5+f,'rgba(255,140,40,.7)')}
 const hc=col('helm');
 const hoodC=cls==='necro'?'#2b2236':cls==='assassin'?L[0]:null;if(hoodC&&!back)hood(hoodC,false);
 if(!A.helm){rr(-8,-24,16,15,2,hc);ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();rect(-9,-11,18,2,'#6e6e6e');ctx.strokeStyle='#6e6e6e';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,-24,7,Math.PI,0);ctx.stroke()}
 else{circ(0,-15,9,hc);ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;ctx.stroke();ctx.fillStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.arc(-2,-17,6,3.6,4.8);ctx.lineTo(-2,-17);ctx.fill()}
 if(hoodC&&back)hood(hoodC,true);
 if(A.helm>=3){ctx.fillStyle='#efe6d6';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(s*7,-19);ctx.lineTo(s*14,-28);ctx.lineTo(s*9,-15);ctx.fill()}}
 if(A.helm>=4){ctx.fillStyle='#f2c14e';ctx.beginPath();ctx.moveTo(-7,-22);for(let i=0;i<5;i++){ctx.lineTo(-7+i*3.5+1.75,-29);ctx.lineTo(-7+(i+1)*3.5,-23)}ctx.fill()}
 if(g.sp.mirror)rect(-6,-21,12,2,'#ffffff');
 if(SK.extra)skinExtra(SK.extra);
 if(fy>-.3){const vx=fx*2.5;rect(-6+vx,-16,12,4,'#140e19');if(w&&!glow)rect(-4+vx,-15,8,2,w.skin);if(glow){const gl=(Math.sin(g.t*4)+1)/2;circ(-3+vx,-14,1.6,`rgba(95,227,192,${.6+gl*.4})`);circ(3+vx,-14,1.6,`rgba(95,227,192,${.6+gl*.4})`)}}
 else if(w)ell(0,-9,5,2.5,w.hair);
 if(cls&&!back){const vx=fx*2.5;emblem(cls,vx,-20,.72,(CLS_LOOK[cls]||[0,'#fff'])[1])}
 if(cls)classMark(cls,fx,back,g.t);
 if(pst)powerFx(true,pst);
 ctx.restore();
 swingFx(x,y,sw,w)}
function swingFx(x,y,sw,w){if(sw>0&&w){const a0=p.swAng-p.swA,tip=a0+(1-sw*sw)*2*p.swA,n=7;ctx.lineCap='round';for(let i=0;i<n;i++){const u0=i/n,u1=(i+1)/n;ctx.strokeStyle=hexA(CLS_FX[w.cls]||'#ffffff',sw*.6*u1);ctx.lineWidth=1+3*u1;ctx.beginPath();ctx.arc(x,y-2,p.swR,a0+(tip-a0)*u0,a0+(tip-a0)*u1);ctx.stroke()}ctx.lineCap='butt'}}
export function drawPerson(x,y,w,walk){ctx.save();ctx.translate(x,y);softShadow(0,12,9,3,.35);const s=Math.sin(walk)*2.5;rect(-5,4+s,3,8,'#3a2a1a');rect(2,4-s,3,8,'#3a2a1a');rr(-7,-6,14,12,3,w.col);const L=CLS_LOOK[w.cls];if(L){ctx.save();ctx.beginPath();ctx.roundRect(-7,-6,14,12,3);ctx.clip();ctx.strokeStyle=L[0];ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(-8,-7);ctx.lineTo(8,7);ctx.stroke();ctx.strokeStyle=L[1];ctx.lineWidth=.8;ctx.stroke();ctx.restore()}circ(0,-12,6.5,w.skin);ctx.fillStyle=w.hair;ctx.beginPath();ctx.arc(0,-13,7,Math.PI,0);ctx.fill();circ(-2,-11,1,'#140e19');circ(2,-11,1,'#140e19');if(L&&w.cls!=='goose'){ctx.save();ctx.translate(0,4);classMark0(w.cls,1,false,g?g.t:0);ctx.restore()}ctx.translate(8,0);ctx.rotate(-1.2);weapon(w.wpn);ctx.restore()}
// What is left visible of a burrowed mole (a moving dirt mound, then a growing crack) or a hidden mimic (a scrap pile that twitches).
export function drawUnder(e){ctx.save();ctx.translate(e.x,e.y);
 if(e.type==='mimic'){const tw=e.mode==='tell'&&!RM()?Math.sin(e.t*50)*1.5:0;ctx.translate(tw,0);for(const[cx,cy]of[[-5,3],[0,1],[5,3],[-2,-1],[3,-2]]){circ(cx,cy,4,'#f2c14e');circ(cx-1,cy-1,1.5,'#fff3c4')}
  if(e.mode==='tell'){const k=1-Math.max(0,e.mt)/.5;ctx.strokeStyle=`rgba(255,255,255,${.5+.5*k})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(6,-8-k*3);ctx.lineTo(6,-2-k*3);ctx.moveTo(3,-5-k*3);ctx.lineTo(9,-5-k*3);ctx.stroke();ctx.fillStyle='#efe6d6';for(const i of[-1,0,1]){ctx.beginPath();ctx.moveTo(i*3-1,4);ctx.lineTo(i*3+1,4);ctx.lineTo(i*3,6);ctx.fill()}}}
 else if(e.mode==='dig'){ell(0,4,9,4,'#6b5238');ell(0,2,6,3,'#8a6a45');ol(1)}
 else{const k=1-Math.max(0,e.mt)/.7,r=8+k*16;ctx.strokeStyle=`rgba(239,106,71,${.35+.55*k})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,4,r,r*.5,0,0,7);ctx.stroke();ctx.strokeStyle='#3a2b20';ctx.lineWidth=1.6;ctx.beginPath();for(let i=0;i<5;i++){const a=i*1.26+.4;ctx.moveTo(0,4);ctx.lineTo(Math.cos(a)*r*.8,4+Math.sin(a)*r*.4)}ctx.stroke();ell(0,4,5+k*3,2.5+k,'#6b5238')}
 ctx.restore()}
export function modIcon(e,ix,iy){const c=MODC[e.mod]||'#fff';circ(ix,iy,5.2,'#140e19');ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=1.5;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  if(e.mod==='fast'){for(const o of[-1.6,1.6]){ctx.moveTo(ix+o-1.4,iy-2.4);ctx.lineTo(ix+o+1,iy);ctx.lineTo(ix+o-1.4,iy+2.4)}ctx.stroke()}
  else if(e.mod==='tough'){ctx.moveTo(ix-3,iy-2.8);ctx.lineTo(ix+3,iy-2.8);ctx.lineTo(ix+3,iy);ctx.quadraticCurveTo(ix+2.6,iy+2.6,ix,iy+3.4);ctx.quadraticCurveTo(ix-2.6,iy+2.6,ix-3,iy);ctx.closePath();ctx.fill()}
  else{for(const[ox,oy]of[[0,-1.8],[-2.2,1.6],[2.2,1.6]]){ctx.moveTo(ix+ox+1.3,iy+oy);ctx.arc(ix+ox,iy+oy,1.3,0,7)}ctx.fill()}ctx.lineCap='butt'}
// Boss attacks in 2D: where the next hit lands, filling up until it does. The 3D version is src/r3d/boss3d.js.
function drawMarks(e){const wk=e.mode==='wind'?1-Math.max(0,e.mt)/e.wt:0;ctx.save();
 for(const z of e.z||[]){const k=z.hit>0?1:1-Math.max(0,z.t)/z.T,al=z.hit>0?z.hit/.28:1,shape=q=>{ctx.beginPath();if(z.k==='spot')ctx.arc(0,0,z.r*q,0,7);else if(z.k==='cone'){ctx.moveTo(0,0);ctx.arc(0,0,z.r*q,-z.h,z.h);ctx.closePath()}else ctx.rect(0,-z.w,z.len*q,z.w*2)};if(z.done&&!(z.hit>0))continue;
  ctx.save();ctx.translate(z.x,z.y);ctx.rotate(z.a||0);shape(1);ctx.fillStyle=`rgba(239,82,54,${.16*al})`;ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=`rgba(255,110,80,${.9*al})`;ctx.stroke();shape(k);ctx.fillStyle=z.hit>0?`rgba(255,240,220,${.6*al})`:'rgba(239,82,54,.3)';ctx.fill();ctx.restore();
  if((z.coin||z.stamp)&&!(z.hit>0)&&z.t<.4){const y=z.y-z.t*420;if(z.coin){circ(z.x,y,15,'#f2c14e');circ(z.x,y,10,'#ffdf7a')}else{rr(z.x-9,y-46,18,30,4,'#9a6238');rr(z.x-34,y-18,68,14,4,'#7a4a2c');rect(z.x-32,y-6,64,8,'#c4384a')}}
  if(z.k==='cone'&&z.hit>0){const a=z.a+z.h*(1-2*z.hit/.28);ctx.lineCap='round';ctx.lineWidth=e.type==='gary'?13:6;ctx.strokeStyle=e.type==='gary'?'#e86a8a':'#c9a227';ctx.beginPath();ctx.moveTo(z.x,z.y);ctx.lineTo(z.x+Math.cos(a)*z.r*.95,z.y+Math.sin(a)*z.r*.95);ctx.stroke()}}
 if(wk){if(e.atk==='notes'){ctx.strokeStyle=`rgba(255,233,200,${.35+.55*wk})`;ctx.lineWidth=3;ctx.setLineDash([7,6]);ctx.beginPath();for(let i=0;i<e.n;i++){const a=e.aim+(i-(e.n-1)/2)*.3;ctx.moveTo(e.x+Math.cos(a)*30,e.y+Math.sin(a)*30);ctx.lineTo(e.x+Math.cos(a)*(30+200*wk),e.y+Math.sin(a)*(30+200*wk))}ctx.stroke()}
  else if(e.atk==='bailiffs'){ctx.fillStyle=`rgba(239,106,71,${.15+.4*wk})`;const y=clamp(p.y,Y0+40,Y1-40);ctx.fillRect(X0,y-18,10,36);ctx.fillRect(X1-10,y-18,10,36)}
  else if(e.atk==='lockout'){ctx.strokeStyle=`rgba(242,193,78,${.3+.5*wk})`;ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.beginPath();ctx.arc(e.cx,e.cy,175,e.gapA+.45,e.gapA-.45+Math.PI*2);ctx.stroke();ctx.setLineDash([]);const dx=e.cx+Math.cos(e.gapA)*150,dy=e.cy+Math.sin(e.gapA)*150;rr(dx-6,dy-9,12,17,2,'#7dffa0');ctx.strokeStyle='#140e19';ctx.lineWidth=1.2;ctx.strokeRect(dx-6,dy-9,12,17);circ(dx+3,dy,1.2,'#140e19')}}
 ctx.restore()}
export function drawEnemy(e){const F=c=>e.flash>0?'#ffffff':c,lx=Math.sign(p.x-e.x)||1;ctx.save();ctx.translate(e.x,e.y-(e.air||0)*46);if(e.lead)ctx.scale(1.6,1.6);
 if(!isB(e))softShadow(0,e.r*.85,e.r,e.r*.35,.4);
 if(!RM()){const a=e.age??1,pop=a<.32?1-Math.pow(1-a/.32,3)*.9+Math.sin(a/.32*Math.PI)*.25:1,k=e.flash>0?e.flash/.12:0,f=isB(e)?.12:.32,v=k>0?f*Math.cos((1-k)*Math.PI*1.5)*(1-(1-k)*.6):0;if(pop!==1||k>0){ctx.translate(0,e.r*.85);ctx.scale(pop*(1+v),pop*(1-v));ctx.translate(0,-e.r*.85)}}
 if(e.mod){ctx.strokeStyle=MODC[e.mod];ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,e.r*.85,e.r+5,e.r*.45+3,0,0,7);ctx.stroke()}
 if(spriteMon(e))monSprite(e,lx);
 else if(e.type==='slime'){const q=Math.sin(e.t*6)*.12;ell(0,2,e.r*(1.15+q),e.r*(.9-q),F('#7bd35a'));ol();ell(-4,-3,3,2,'rgba(255,255,255,.45)');circ(-4,0,3,'#fff');circ(4,0,3,'#fff');circ(-4+lx,0,1.5,'#140e19');circ(4+lx,0,1.5,'#140e19')}
 else if(e.type==='skel'){const b=Math.sin(e.t*8);ctx.strokeStyle=F('#e9e4d4');ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-3,6);ctx.lineTo(-4,12+b);ctx.moveTo(3,6);ctx.lineTo(4,12-b);ctx.moveTo(-5,-1);ctx.lineTo(-9,5);ctx.moveTo(5,-1);ctx.lineTo(9,5);ctx.stroke();rr(-5,-3,10,10,2,F('#e9e4d4'));ol(1);for(let i=-1;i<6;i+=3)rect(-4,i,8,1,'#5b5266');circ(0,-9,7,F('#f3efe3'));ol();circ(-2.5+lx,-10,1.8,'#2a1f33');circ(2.5+lx,-10,1.8,'#2a1f33');rect(-3,-5,6,2,'#c9c2b0');ctx.strokeStyle='#bfc6cc';ctx.beginPath();ctx.moveTo(lx*9,5);ctx.lineTo(lx*9,-6);ctx.stroke()}
 else if(e.type==='bat'){const f=Math.sin(e.t*22)*5;ctx.fillStyle=F('#6b4b9a');for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(s*3,0);ctx.lineTo(s*15,-5+f);ctx.lineTo(s*11,1);ctx.lineTo(s*8,5);ctx.closePath();ctx.fill();ol(1)}circ(0,0,6,F('#55397f'));ol();circ(-2,-1,1.3,'#ff5470');circ(2,-1,1.3,'#ff5470')}
 else if(e.type==='gob'){rr(-6,-2,12,11,3,F('#7a5a33'));ol();for(const s of[-1,1]){ctx.fillStyle=F('#6aa84f');ctx.beginPath();ctx.moveTo(s*5,-10);ctx.lineTo(s*14,-14);ctx.lineTo(s*6,-6);ctx.closePath();ctx.fill();ol(1)}circ(0,-9,7,F('#6aa84f'));ol();circ(-2.5+lx,-10,1.6,'#f2c14e');circ(2.5+lx,-10,1.6,'#f2c14e');rect(-3,-5,6,1.5,'#2a1f33');ctx.strokeStyle='#c9a26b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(lx*6,2,9,lx>0?-1.2:Math.PI-1.2,lx>0?1.2:Math.PI+1.2);ctx.stroke()}
 else if(e.type==='beetle'){const sh=e.mode==='aim'&&!RM()?Math.sin(e.t*60)*1.2:0,lg=e.mode==='charge'?Math.sin(e.t*40)*2:Math.sin(e.t*9)*1.2;ctx.translate(sh,0);ctx.strokeStyle='#140e19';ctx.lineWidth=1.6;for(const s of[-1,1])for(const o of[-5,0,5]){ctx.beginPath();ctx.moveTo(s*8,o+2);ctx.lineTo(s*15,o+4+(o?lg:-lg)*s);ctx.stroke()}
  ell(0,1,14,11,F(e.mode==='aim'?'#4a7fb0':'#2f5d86'));ol(1.6);ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(0,11);ctx.stroke();ell(-5,-4,3,2,'rgba(255,255,255,.3)');
  ell(lx*10,-6,6,5,F('#1f3d5a'));ol(1.2);ctx.fillStyle=F('#e8e2c8');ctx.beginPath();ctx.moveTo(lx*13,-9);ctx.quadraticCurveTo(lx*22,-16,lx*20,-24);ctx.quadraticCurveTo(lx*17,-14,lx*11,-11);ctx.closePath();ctx.fill();ol(1);circ(lx*12,-6,1.4,e.mode==='aim'?'#ff5470':'#f2c14e')}
 else if(e.type==='mole'){const w=Math.sin(e.t*10)*1.5;ell(0,2,11,10,F('#8a6a45'));ol(1.5);ell(0,5,6,5,F('#b38d63'));for(const s of[-1,1]){ctx.fillStyle=F('#e8e2c8');for(const o of[-2,0,2]){ctx.beginPath();ctx.moveTo(s*9,6+o+w*s*.3);ctx.lineTo(s*14,7+o+w*s*.3);ctx.lineTo(s*9,8+o+w*s*.3);ctx.fill()}}
  ctx.strokeStyle='#140e19';ctx.lineWidth=1.3;for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(s*5-2,-3);ctx.lineTo(s*5+2,-3);ctx.stroke()}circ(lx*1.5,0,2.6,F('#f29ab0'));ol(1)}
 else if(e.type==='acolyte'){const fl=RM()?0:Math.sin(e.t*13)*1.2;ctx.fillStyle=F('#7a2f3a');ctx.beginPath();ctx.moveTo(-10,12);ctx.lineTo(10,12);ctx.lineTo(5,-6);ctx.lineTo(-5,-6);ctx.closePath();ctx.fill();ol(1.4);circ(0,-8,6.5,F('#5e2430'));ol(1.3);circ(0,-7,3.6,'#140e19');circ(-1.3+lx*.6,-7.5,.9,'#f2d46b');circ(1.3+lx*.6,-7.5,.9,'#f2d46b');
  rect(-2,-21,4,8,'#efe6d6');ctx.strokeStyle='#140e19';ctx.lineWidth=1;ctx.strokeRect(-2,-21,4,8);const c=e.mode==='cast';ell(0,-24+fl*.3,c?3.4:2.4,c?5.4:4,c?'#7dffa0':'#ffb347');ell(0,-23.5,1.2,2,'#fff3c4');if(c)circ(0,-23,9,'rgba(125,255,160,.18)')}
 else if(e.type==='mover'){for(const s of[-1,1])rr(s*7-4,8,8,9,3,F('#4a3426'));circ(0,0,15,F('#7f95b8'));ol();rr(-12,0,24,14,6,F('#d98a2b'));ol(1);for(const s of[-1,1])circ(s*15,2,5.5,F('#66799c'));circ(0,-14,8,F('#7f95b8'));ol();rr(-9,-23,18,6,3,F('#b23a4a'));circ(-3+lx,-14,1.8,'#fff6da');circ(3+lx,-14,1.8,'#fff6da');circ(lx,-10,2.6,F('#9db1d0'));if(e.mode==='wind'){rr(-9,-44,18,20,6,'#c94a38')}else{rr(8,-22,13,17,5,'#c94a38')}}
 else if(e.type==='mimic'){const o=e.mode==='wind'?1:e.mode==='lunge'?.7:.25+.15*Math.sin(e.t*6);ell(0,6,13,8,F('#a07d1e'));ol(1.4);for(const[cx,cy]of[[-6,3],[0,1],[6,3],[-3,-1],[3,-1]]){circ(cx,cy-o*4,3.6,F('#f2c14e'));ol(.8)}
  ctx.fillStyle='#140e19';ctx.beginPath();ctx.ellipse(0,6,9,1.5+o*4,0,0,7);ctx.fill();ctx.fillStyle='#efe6d6';for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*2.4-1.1,6-o*3.5);ctx.lineTo(i*2.4+1.1,6-o*3.5);ctx.lineTo(i*2.4,8-o*2);ctx.fill()}circ(-4+lx,-5-o*4,1.8,'#ff5470');circ(4+lx,-5-o*4,1.8,'#ff5470')}
 else if(e.type==='landlord'){const w=e.mode==='wind',bob=RM()?0:Math.sin(e.t*3)*1.2;softShadow(0,26,26,7,.45);
  ctx.strokeStyle='#140e19';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-7,14);ctx.lineTo(-8,26);ctx.moveTo(7,14);ctx.lineTo(8,26);ctx.stroke();
  rr(-15,-8+bob,30,26,6,F('#3b2f4a'));ol(1.6);rr(-8,-8+bob,16,24,3,F('#8b2f3a'));ol(1.1);for(const y of[-3,3,9])circ(0,y+bob,1.4,'#f2c14e');
  ctx.strokeStyle='#c9a227';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(3,0+bob);ctx.quadraticCurveTo(8,6+bob,4,10+bob);ctx.stroke();
  circ(0,-18+bob,11,F('#e8c9a8'));ol(1.5);ctx.strokeStyle='#140e19';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-7,-12+bob);ctx.quadraticCurveTo(0,-9+bob,7,-12+bob);ctx.stroke();
  circ(-4+lx,-19+bob,1.6,'#140e19');ctx.strokeStyle='#c9a227';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(4+lx,-19+bob,3.4,0,7);ctx.stroke();circ(4+lx,-19+bob,1.4,'#140e19');
  rr(-12,-31+bob,24,3.5,1.5,'#1f1a26');rr(-8,-46+bob,16,16,2,'#1f1a26');ol(1.2);rect(-8,-35+bob,16,3,'#8b2f3a');
  const hx=-lx*17,hy=2+bob-(w?6:0);ctx.save();ctx.translate(hx,hy);ctx.rotate(w?-lx*.5:0);rr(-6,-8,12,15,1.5,F('#6b4a2b'));ol(1.2);rect(-4,-5,8,1.2,'#efe6d6');rect(-4,-2,8,1.2,'#efe6d6');rect(-4,1,6,1.2,'#efe6d6');ctx.restore();}
 else{const o=e.mode==='charge'?1:.3+.25*Math.sin(e.t*4);softShadow(0,26,34,8,.45);rr(-30,-4,60,30,4,F('#8a5a2b'));ol(1.6);rect(-30,4,60,4,'#c9a227');rect(-4,-4,8,12,'#c9a227');rect(-26,-4-o*16,52,o*16+2,'#2a0f14');ctx.fillStyle='#ffffff';for(let i=-24;i<24;i+=8){ctx.beginPath();ctx.moveTo(i,-4);ctx.lineTo(i+4,-10);ctx.lineTo(i+8,-4);ctx.fill()}ell(0,-4-o*4,10,3+o*3,'#e86a8a');rr(-31,-22-o*16,62,18,[8,8,2,2],F('#9b6634'));ol(1.6);rect(-31,-12-o*16,62,3,'#c9a227');circ(-10,-16-o*16,4.5,'#fff3c4');circ(10,-16-o*16,4.5,'#fff3c4');circ(-10+lx*2,-16-o*16,2,'#140e19');circ(10+lx*2,-16-o*16,2,'#140e19')}
 ctx.restore();
 // Readability: an icon for each modifier (not colour alone), and a short tell before a goblin shot or a Gary attack.
 if(e.mod&&!e.dead)modIcon(e,e.x,e.y-e.r-(e.type==='bat'?14:e.type==='gob'?18:10));
 if(e.type==='beetle'&&e.mode==='aim'&&!(e.stun>0)&&!(e.frz>0)){const k=1-Math.max(0,e.mt)/.6;ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(e.ay,e.ax));ctx.fillStyle=`rgba(239,106,71,${.1+.25*k})`;ctx.fillRect(0,-e.r,320,e.r*2);ctx.strokeStyle=`rgba(239,106,71,${.35+.5*k})`;ctx.lineWidth=1.5;ctx.setLineDash([6,5]);ctx.strokeRect(0,-e.r,320,e.r*2);ctx.setLineDash([]);ctx.restore()}
 if(e.type==='acolyte'&&e.mode==='cast'&&e.tg&&!e.tg.dead){ctx.strokeStyle='rgba(125,255,160,.75)';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(e.x,e.y-24);ctx.lineTo(e.tg.x,e.tg.y);ctx.stroke();ctx.setLineDash([])}
 if(e.type==='gob'&&e.mode==='aim'&&!(e.frz>0)&&!(e.stun>0)&&!(e.root>0)){const lk=e.mt<AIM.lock,L=lk?230:60+170*(1-e.mt/AIM.aim),c=Math.cos(e.aim),s=Math.sin(e.aim);ctx.strokeStyle=lk?'rgba(255,90,74,.95)':'rgba(242,193,78,.6)';ctx.lineWidth=lk?3:1.5;ctx.setLineDash(lk?[]:[6,5]);ctx.beginPath();ctx.moveTo(e.x+c*12,e.y+s*12);ctx.lineTo(e.x+c*L,e.y+s*L);ctx.stroke();ctx.setLineDash([])}
 else if(e.type==='gob'&&!fun('aim')&&e.cd<.4&&!(e.frz>0)&&!(e.stun>0)&&!(e.root>0)){const k=1-Math.max(0,e.cd)/.4,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;ctx.strokeStyle=`rgba(242,193,78,${.25+.6*k})`;ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(e.x+dx/d*10,e.y+dy/d*10);ctx.lineTo(e.x+dx/d*(10+26*k),e.y+dy/d*(10+26*k));ctx.stroke();ctx.setLineDash([])}
 if(!isB(e))monsterBars(e,e.x,e.y+e.r+11);else monsterBars(e,e.x,e.y-e.r-22);
 if(e.frz>0){ctx.globalAlpha=.45;circ(e.x,e.y,e.r+3,'#9be7ff');ctx.globalAlpha=1}
 if(e.stun>0||e.mode==='tired'){ctx.fillStyle='#ff7ac0';ctx.font='700 11px sans-serif';ctx.textAlign='center';for(let i=0;i<2;i++){const a=g.t*4+i*Math.PI;ctx.fillText('♪',e.x+Math.cos(a)*(e.r+4),e.y-e.r-6+Math.sin(a)*4)}}
 if(e.say)bubble(e.x,e.y-48,e.say.text,false)}
// Promotions without the 3D view: a dial that fills, aim marks that close in, and the circle where time has stopped
function promoSigns(){ctx.save();ctx.lineWidth=2;const el=(x,y,r,c,a,f=1)=>{ctx.globalAlpha=a;ctx.strokeStyle=c;ctx.beginPath();ctx.ellipse(x,y,r,r*.45,0,-Math.PI/2,-Math.PI/2+f*Math.PI*2);ctx.stroke()};
 if(own('time'))el(p.x,p.y+10,19,'#ffd98a',.8,Math.max(.02,Math.min(1,1-p.clk/OWN.stopCd)));if(p.clkT>0)el(p.clkX,p.clkY,OWN.stopR,'#ffd98a',Math.min(.9,p.clkT*2));
 const G=gauge();if(G&&G[0]>0)el(p.x,p.y+10,19,G[1],.85,G[0]);if(p.spook>0)el(p.x,p.y+10,20,'#c9a6ff',.9,p.spook/OWN.spookT);
 if(own('rock'))for(const e of g.en)if(e.stun>0)el(e.x,e.y+e.r*.6,e.r+13,'#ff7ac0',.7);
 if(own('still')&&p.aim>.05)el(p.x,p.y+10,32-15*p.aim,p.aim>=1?'#ff5236':'#ffd98a',.3+.6*p.aim);ctx.restore()}
export const ROCKET=['#ff5ad0','#ffe14a','#5fe3ff','#8fff7a'];
export function drawAlly(a){ctx.save();ctx.translate(a.x,a.y-(a.h||0));if(a.rat>0){ctx.globalAlpha=.4;circ(0,0,13,a.el?GEMS[a.el].col:'#5fe3c0');ctx.globalAlpha=1}if(a.big||a.baby){const k=a.big?1.5+.09*a.n:.8;ctx.translate(0,8*(1-k));ctx.scale(k,k)}softShadow(0,8,7,2.5,.3);ctx.globalAlpha=Math.min(1,a.t);
 // allies share the wearer's power look, at their own smaller size
 const pst=p.w?powerStage():0;if(pst&&a.ph===undefined)a.ph=(allyPh=(allyPh+2.39)%100);if(pst)powerFx(false,pst,9,.3,a.ph);
 if(spritesOn()&&dlReady()&&(a.k==='skel'||a.k==='ghost'||a.k==='goose')){const k=a.k==='goose'?'goose':a.k,fr=Math.floor(a.walk*.8)%2,sc=k==='goose'?1.5:1.5;ctx.save();if((a.face<0)!==!!SP[k][2])ctx.scale(-1,1);ctx.imageSmoothingEnabled=false;if(k==='skel'){ctx.shadowColor='#5fe3c0';ctx.shadowBlur=6}if(k==='ghost')ctx.globalAlpha*=.75;blitDL(k,fr,-8*sc,9-16*sc+(RM()||k==='ghost'?0:-Math.abs(Math.sin(a.walk*.8*Math.PI/2))*2),sc);ctx.restore();allyFrames++}
 else if(a.k==='skel'){const b=Math.sin(a.walk);rect(-3,2,2,6+b,'#cfe9df');rect(1,2,2,6-b,'#cfe9df');rr(-4,-4,8,7,2,'#e3f5ee');circ(0,-8,5.5,'#eafaf4');circ(-2,-9,1.4,'#5fe3c0');circ(2,-9,1.4,'#5fe3c0')}
 else if(a.k==='ghost'){const s=a.face<0?-1:1,b=Math.sin(a.walk*.6)*2;ctx.globalAlpha*=.6;ctx.fillStyle='#bfe8ff';ctx.beginPath();ctx.moveTo(-7,6+b);ctx.lineTo(-7,-6);ctx.arc(0,-6,7,Math.PI,0);ctx.lineTo(7,6-b);ctx.lineTo(3,3);ctx.lineTo(0,7);ctx.lineTo(-3,3);ctx.fill();circ(s*2-2,-7,1.3,'#140e19');circ(s*2+2,-7,1.3,'#140e19')}
 else{const s=a.face<0?-1:1;ell(0,0,8,6,'#f7f7f2');ctx.strokeStyle='#f7f7f2';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(s*4,-2);ctx.lineTo(s*6,-12);ctx.stroke();circ(s*6,-13,3.5,'#f7f7f2');ctx.fillStyle='#f29a2e';ctx.beginPath();ctx.moveTo(s*9,-14);ctx.lineTo(s*14,-12);ctx.lineTo(s*9,-11);ctx.fill();circ(s*7,-14,1,'#140e19')}
 if(pst)powerFx(true,pst,9,.3,a.ph);
 ctx.restore()}
export function bubble(x,y,text,arm){if(!view.on&&view.cam.y){const c=view.cam;ctx.save();ctx.translate(c.x,c.y);view.cam={x:0,y:0};bubble(x-c.x,y-c.y,text,arm);view.cam=c;ctx.restore();return}ctx.font=(arm?'italic 700 ':'700 ')+'11px Nunito, sans-serif';ctx.textAlign='left';const w=Math.min(ctx.measureText(text).width+14,W-8),h=19,bx=clamp(x-w/2,4,W-w-4),by=Math.max(4,y-h);rr(bx,by,w,h,7,arm?'rgba(12,30,26,.94)':'#fffaf0');ctx.beginPath();ctx.moveTo(clamp(x,bx+8,bx+w-8)-4,by+h);ctx.lineTo(clamp(x,bx+8,bx+w-8),by+h+5);ctx.lineTo(clamp(x,bx+8,bx+w-8)+4,by+h);ctx.fill();if(arm){ctx.strokeStyle='#5fe3c0';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(bx,by,w,h,7);ctx.stroke()}ctx.fillStyle=arm?'#5fe3c0':'#2a1f33';ctx.fillText(text,bx+7,by+13.5,w-14)}
// Floating letters: whole pixel sizes only, so the browser can reuse the letters it has already drawn
export function stampText(t,x,y,px,col){ctx.font=`700 ${Math.round(px)}px Pixelify Sans, monospace`;ctx.textAlign='center';ctx.fillStyle='#0d0910';ctx.fillText(t,x+1,y+1);ctx.fillStyle=col;ctx.fillText(t,x,y)}
export function drawPart2D(q,x,y){const crit=q.c==='#f2c14e',pop=(q.s||1)*(RM()?1:1+(crit?.9:.45)*Math.max(0,1-q.t/.14));ctx.globalAlpha=1-q.t/q.life;stampText(String(q.txt),x,y,(crit?14:12)*pop,q.c)}
export function draw(){ctx.setTransform(S,0,0,S,0,0);if(!g)return;ctx.save();if(g.shake&&!store.reduceMotion)ctx.translate(rnd(-g.shake,g.shake)*.5,rnd(-g.shake,g.shake)*.5);
 const cam=view.cam,B=g.big&&g.mode!=='title'?g.big:null;cam.x=B?p.x-W/2:0;cam.y=B?p.y-H*.48:0;if(B){ctx.translate(-cam.x,-cam.y);drawBig2D(ctx,cam);for(const k of B.packs)if(!k.up)k.mon.forEach((e,i)=>{if(Math.abs(e.x-p.x)>200||Math.abs(e.y-p.y)>360||e.under)return;drawEnemy(e);if(i%2){ctx.globalAlpha=.8;ctx.fillStyle='#cfe0ff';ctx.font='700 13px Pixelify Sans, monospace';ctx.textAlign='center';ctx.fillText('z',e.x+12,e.y-20-(RM()?0:(g.t*8+i*5)%12));ctx.globalAlpha=1}})}else if(side)drawDeck();else drawRoom();if(g.wild)drawProps();
 for(const d of g.drops){const b=Math.sin(d.t*6+d.x)*1.5;if(d.k==='soul'){ctx.globalAlpha=.35;circ(d.x,d.y+b,5,'#9be7ff');ctx.globalAlpha=1;circ(d.x,d.y+b,2.4,'#e8fbff')}else if(d.k==='coin'){circ(d.x,d.y+b,4,'#f2c14e');circ(d.x-1,d.y+b-1,1.5,'#fff3c4')}else if(d.k==='gear'){}else if(d.k==='snack'){ctx.fillStyle='#f4edd8';ctx.fillRect(d.x-1,d.y+b+2,3,6);circ(d.x,d.y+b-1,4.5,'#c8742c');circ(d.x-1.5,d.y+b-2.5,1.4,'#eaa765')}else{ctx.fillStyle='#ef6a47';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('♥',d.x,d.y+4+b)}}
 const items=g.en.map(e=>({y:e.y,f:()=>drawEnemy(e)}));for(const e of g.under||[])items.push({y:e.y-40,f:()=>drawUnder(e)});for(const a of g.allies)items.push({y:a.y,f:()=>drawAlly(a)});if(p.w&&p.pro)promoSigns();if(p.w&&(own('bucket')&&p.clang<=0||p.spill>0)){ctx.globalAlpha=.75;ctx.strokeStyle=p.spill>0?'#fff3a0':'#dfe8f2';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+10,16+p.spill*.5,6+p.spill*.2,0,0,7);ctx.stroke();ctx.globalAlpha=1}if(p.bulw>0&&p.w){ctx.globalAlpha=.55+Math.sin(g.t*14)*.15;ctx.strokeStyle='#ffe08a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y-4,22,0,7);ctx.stroke();ctx.globalAlpha=1}if(p.holy>0&&p.w){ctx.globalAlpha=.18+Math.sin(g.t*10)*.05;circ(p.x,p.y,75,'#ffe08a');ctx.globalAlpha=1}
 for(const c of g.clouds){const[c1,c2]=c.fire?['#ff6b2b','#ffb347']:c.holy?['#ffd76a','#fff0b8']:c.drain?['#d8284a','#ff7d92']:c.heal?['#8a63c4','#b89be6']:['#7bd35a','#a6ef7a'];ctx.globalAlpha=Math.min(1,c.t)*.28;circ(c.x,c.y,c.r,c1);ctx.globalAlpha=Math.min(1,c.t)*.5;circ(c.x+Math.sin(g.t*2+c.x)*c.r*.3,c.y,c.r*.45,c2);ctx.globalAlpha=1}
 for(const b of g.bombs){const k=1-b.t/b.max;ell(b.x,b.y,20*k+6,8*k+3,'rgba(255,90,40,.3)')}
 items.push({y:p.y,f:()=>p.beast?drawBorrowed():drawHero(p.x,p.y,p.face,p.w,p.sw,p.walk,!p.w)});if(g.home)items.push({y:g.home.y,f:()=>drawPerson(g.home.x,g.home.y,g.home.w,0)});if(g.tr&&g.tr.nw&&g.tr.ent){const T=g.tr;if(T.ent)items.push({y:T.y,f:()=>drawEntrance(T)})}
 if(g.tr&&g.tr.ent)drawEntranceBack(g.tr);
 items.sort((a,b)=>a.y-b.y).forEach(i=>i.f());
 for(const b of g.bolts){ctx.globalAlpha=1-b.t/.22;const x1=b.sky?b.x2+12:b.x1,y1=b.sky?b.y2-190:b.y1,n=7;ctx.beginPath();ctx.moveTo(x1,y1);for(let i=1;i<=n;i++){const k=i/n,j=i<n?Math.sin(i*12.9+b.x2+Math.floor(g.t*28)*3.7)*9:0;ctx.lineTo(x1+(b.x2-x1)*k+j,y1+(b.y2-y1)*k-j*.5)}ctx.strokeStyle=b.c;ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.stroke()}ctx.globalAlpha=1;
 if(p.w)g.gems.filter(Boolean).forEach((s,i)=>{const a=(RM()?1:g.t*1.9)+i*Math.PI;circ(p.x+Math.cos(a)*20,p.y-6+Math.sin(a)*8,2.4+s.lv*.6,GEMS[s.id].col)});
 for(const o of g.orbs){const c=o.el?GEMS[o.el].col:THIRD_COL[o.k];ctx.save();if(o.k==='orb'){const R=o.r*(o.ar||1)*.72;ell(o.x,o.y+R*.8,R,R*.35,'rgba(0,0,0,.3)');ctx.translate(o.x,o.y);ctx.globalAlpha=.3;circ(0,0,o.r,c);ctx.globalAlpha=1;circ(0,0,R,c);ctx.rotate(o.roll/R);circ(R*.35,-R*.3,R*.3,'rgba(255,255,255,.75)');circ(-R*.4,R*.3,R*.18,'rgba(255,255,255,.4)');ctx.strokeStyle='rgba(20,14,25,.45)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,R*.62,.6,2.4);ctx.stroke()}
  else if(o.k!=='shield')drawThird(o,c);
  else{ell(o.x,o.y+12,10,4,'rgba(0,0,0,.3)');ctx.translate(o.x,o.y-4);ctx.rotate(o.t*18);if(o.tw==='blade')for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);rect(9,-2,6,4,'#d9dde0')}circ(0,0,11,'#f2c14e');circ(0,0,8.5,c);rect(-1.5,-6,3,12,'#fff3c4');rect(-6,-1.5,12,3,'#fff3c4')}ctx.restore()}
 for(const s of g.ps){const a=Math.atan2(s.vy,s.vx);ctx.save();ctx.translate(s.x,s.y);ctx.rotate(a);if(s.big)ctx.scale(2,2);if(s.el){ctx.globalAlpha=.35;circ(0,0,7,GEMS[s.el].col);ctx.globalAlpha=1}
  if(s.kind==='rocket'){const c=ROCKET[s.hue%4];rect(-9,-1,8,2,c);circ(0,0,3,c);circ(1,-1,1.3,'#fff')}else if(s.kind==='wave'){ctx.strokeStyle=GEMS[s.el].col;ctx.lineWidth=4;ctx.beginPath();ctx.arc(-14,0,24,-.8,.8);ctx.stroke()}else if(s.el&&s.el!=='fire'&&s.kind==='fire'){circ(0,0,5,GEMS[s.el].col);circ(1,-1,2,'#fff')}else
  if(s.kind==='fire'){circ(0,0,7,'rgba(255,120,40,.35)');circ(0,0,4.5,'#ff8a3d');circ(1,-1,2,'#fff3c4')}
  else if(s.kind==='dagger'){rect(-5,-1,10,2,'#d9dde0');rect(-7,-1.5,3,3,'#4a8a3a')}
  else if(s.kind==='bone'){rect(-5,-1.2,10,2.4,'#efe9d8');for(const[bx,by]of[[-5,-1.5],[-5,1.5],[5,-1.5],[5,1.5]])circ(bx,by,1.8,'#efe9d8')}
  else if(s.kind==='arrow'){rect(-8,-1,13,2,'#c9a26b');rect(4,-2,4,4,'#d9dde0');rect(-9,-2.5,3,5,'#5fe3c0')}
  else if(s.kind==='holy'){circ(0,0,6,'rgba(255,240,150,.35)');circ(0,0,3.5,'#fff3a0')}
  else{ctx.rotate(-a);ctx.fillStyle='#ff7ac0';ctx.font='700 14px sans-serif';ctx.textAlign='center';ctx.fillText('♪',0,5)}
  ctx.restore()}
 for(const b of g.bombs){const fx=b.x+b.t*60,fy=b.y-b.t*320;circ(fx,fy,8,'rgba(255,120,40,.4)');circ(fx,fy,5,'#ff8a3d');circ(fx,fy,2.5,'#fff3c4')}
 for(const r of g.rings){const k=r.t/.4;ctx.globalAlpha=1-k;ctx.strokeStyle=r.c;ctx.lineWidth=3;ctx.beginPath();ctx.arc(r.x,r.y,r.r*(.3+.7*k),0,7);ctx.stroke()}ctx.globalAlpha=1;
 for(const s of g.shots){if(s.kind==='coin'){circ(s.x,s.y,4,s.fr?'#5fe3c0':'#f2c14e')}else if(s.kind==='paper'){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(g.t*(RM()?0:6)+s.x*.1);rr(-5,-6,10,12,1,s.fr?'#5fe3c0':'#efe6d6');ctx.strokeStyle='#140e19';ctx.lineWidth=1;ctx.strokeRect(-5,-6,10,12);rect(-3,-3,6,1,'#8b2f3a');rect(-3,0,6,1,'#9a8f7d');ctx.restore()}
  else if(s.kind==='key'){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));ctx.strokeStyle=s.fr?'#5fe3c0':'#f2c14e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-4,0,3,0,7);ctx.moveTo(-1,0);ctx.lineTo(7,0);ctx.moveTo(4,0);ctx.lineTo(4,3);ctx.moveTo(6,0);ctx.lineTo(6,2.5);ctx.stroke();ctx.restore()}else{ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));rect(-7,-1,12,2,s.fr?'#5fe3c0':'#c9a26b');rect(4,-2,4,4,'#d9dde0');ctx.restore()}}
 for(const q of g.parts){const a=1-q.t/q.life;ctx.globalAlpha=a;
  if(q.txt)drawPart2D(q,q.x,q.y);
  else if(q.spark){const k=q.t/q.life,r=q.r*(.6+k*.8);ctx.fillStyle=(p.w&&CLS_FX[p.w.cls])||'#ffffff';ctx.beginPath();for(let i=0;i<8;i++){const an=i/8*Math.PI*2+q.rot,rr2=i%2?r*.35:r;ctx.lineTo(q.x+Math.cos(an)*rr2,q.y+Math.sin(an)*rr2)}ctx.closePath();ctx.fill()}
  else if(q.poof){const k=q.t/q.life;ctx.globalAlpha=a*.7;for(let i=0;i<6;i++){const an=i/6*Math.PI*2+q.rot,d=q.r*(.3+k*1.1);circ(q.x+Math.cos(an)*d,q.y-2+Math.sin(an)*d*.6,q.r*(.55-.25*k),q.c)}}
  else circ(q.x,q.y,q.r,q.c)}ctx.globalAlpha=1;
 if(g.tide>0){ctx.fillStyle=`rgba(70,150,215,${.26*g.tide})`;ctx.fillRect(cam.x,cam.y,W,H)}
 if(g.bub){const at=g.bub.at?g.bub.at():{x:p.x,y:p.y-30-HERO_BARS};bubble(at.x,at.y,g.bub.text,false)}
 if(g.home)homeBar(g.home.x,g.home.y-38);if(p.w&&g.mode==='play')heroBars(p.x,p.y-26);if(g.abub)bubble(p.x,p.y-(g.bub&&!g.bub.at?54:30)-HERO_BARS,g.abub.text,true);
 ctx.restore();drawHUD()}
// The HUD: flash, corruption edge, bars, banner, joystick. Shared by the 2D and the 3D view.
// Tips at the top of the room step back while the wearer is behind them, and a marker finds the wearer in a crowd
const spot=(x,y)=>view.on&&view.at?view.at(x,y):[x-view.cam.x,y-view.cam.y],heroAt=()=>spot(p.x,p.y);
function hudFade(){const bs=!!g.en.some(isB),under=p.w&&g.mode!=='title'&&g.mode!=='choose'&&heroAt()[1]<(g.big?58:Y0)+(bs?112:74);cv.parentNode.classList.toggle('boss',bs);cv.parentNode.classList.toggle('top',!!under)}
export function crowded(){if(!p.w)return 0;let n=0;for(const e of g.en){if(e.dead)continue;const dx=Math.abs(e.x-p.x),dy=e.y-p.y,big=isB(e)?26:0;if(dx<e.r+16&&dy>-26&&dy<34+e.r+big)n+=dy>-4?big?3:2:1}return n}
// ---- Bars on the characters. Red (green for the wearer) is HP. Blue is what is charging: the wearer's ultimate, or a
// monster's next special attack (0 to 1). Monsters that only bite have nothing to charge, so they have no blue bar.
const CHARGE={gob:2.6,beetle:3.2,mole:3,acolyte:3.6,mimic:1.3,mover:3.6,gary:2.5,landlord:2.9};
export function charge(e){const m=CHARGE[e.type];if(!m)return null;if(e.mode==='aim'||e.mode==='cast'||e.mode==='wind')return 1;if(e.mode==='charge'||e.mode==='lunge'||e.mode==='tired')return 0;if(isB(e))return clamp(1-e.cd/(e.cdm||e.cd||1),0,1);
 const full=e.type==='gob'?m/D().spd:m;return clamp(1-(e.type==='mole'?e.up:e.cd)/full,0,1)}
const HPW='#5fd66a',HPM='#ff5f4a',MANA='#4aa8ff';
const bar=(x,y,w,h,k,c)=>{if(h<5){ctx.fillStyle='#2b2036';ctx.fillRect(x,y,w,h);if(k>.01){ctx.fillStyle=c;ctx.fillRect(x,y,w*Math.min(1,k),h)}return}rr(x,y,w,h,h/2,'#2b2036');if(k>.01)rr(x,y,Math.max(h,w*Math.min(1,k)),h,h/2,c)};
// x: middle, y: bottom edge of the bars
export function monsterBars(e,x,y){if(e.pack&&!e.pack.up)return;if(e.lead)return leadBars(e,x,y);const b=isB(e),w=b?96:26,h=b?7:3.5,q=charge(e),mh=q===null?0:b?4:2.5,H2=h+(mh?mh+1:0);if(b){x=clamp(x,w/2+8,W-w/2-8);y=Math.max(y,50)}y-=H2;
 if(b)rr(x-w/2-1.2,y-1.2,w+2.4,H2+2.4,3,'rgba(16,9,20,.88)');else{ctx.fillStyle='rgba(16,9,20,.88)';ctx.fillRect(x-w/2-1.2,y-1.2,w+2.4,H2+2.4)}bar(x-w/2,y,w,h,Math.max(0,e.hp/e.max),b?'#f2a03d':HPM);if(mh)bar(x-w/2,y+h+1,w,mh,q,MANA);
 if(b){ctx.textAlign='center';ctx.font='800 11px Nunito, sans-serif';const n=g.floor>=EB()?floorAt(g.floor).name.toUpperCase():e.type==='landlord'?'THE LANDLORD (RENT IS DUE)':'GARY, A MIMIC (ALLEGEDLY)',tx=clamp(x,ctx.measureText(n).width/2+6,W-ctx.measureText(n).width/2-6);ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#140e19';ctx.strokeText(n,tx,y-5);ctx.fillStyle='#f3ecf8';ctx.fillText(n,tx,y-5);ctx.textAlign='left'}}
export const HERO_BARS=19;// how much room they take above the head
export function heroBars(x,y){const w=54,hp=clamp(p.hp/maxHp(),0,1),full=g.ult>=100,low=hp<.3,X=clamp(x+(FEAT.perks?8:0),w/2+(FEAT.perks?22:6),W-w/2-6)-w/2,rm=RM();y=Math.max(y,32)-16;
 rr(X-1.5,y-1.5,w+3,16.5,4,'rgba(16,9,20,.9)');bar(X,y,w,8.5,hp,low?(rm||Math.sin(g.t*9)>-.2?'#ff4a4a':'#ff9a8a'):g.corr>50?'#b05cff':HPW);
 if(p.shield>0){ctx.globalAlpha=.92;rect(X,y,w*clamp(p.shield/maxHp(),0,1),3.2,'#fff3c4');ctx.globalAlpha=1}
 bar(X,y+9.8,w,3.7,g.ulock>0?0:g.ult/100,full?(rm?'#8ff0ff':`hsl(195,100%,${68+Math.sin(g.t*8)*14}%)`):MANA);
 ctx.textAlign='center';ctx.font='800 9px Nunito, sans-serif';ctx.lineJoin='round';ctx.lineWidth=2.4;ctx.strokeStyle='rgba(16,9,20,.85)';const t=String(Math.ceil(Math.max(0,p.hp)));ctx.strokeText(t,X+w/2,y+7.6);ctx.fillStyle='#fff';ctx.fillText(t,X+w/2,y+7.6);
 // level: the ring fills with soul wisps
 if(!FEAT.perks){ctx.textAlign='left';return}const cx=X-9,cy=y+6.8;circ(cx,cy,9,'rgba(16,9,20,.95)');ctx.lineWidth=2;ctx.strokeStyle='#33424f';ctx.beginPath();ctx.arc(cx,cy,7.3,0,7);ctx.stroke();ctx.strokeStyle='#9be7ff';ctx.beginPath();ctx.arc(cx,cy,7.3,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(g.soul/soulNeed(g.soulLv),0,1));ctx.stroke();ctx.fillStyle='#e8fbff';ctx.fillText(g.soulLv+1,cx,cy+3.2);ctx.textAlign='left'}
// the wearer left behind: how long they can still wait
export function homeBar(x,y){const h=g.home,w=50,k=clamp(h.st.hp/h.max,0,1),X=clamp(x,w/2+6,W-w/2-6)-w/2,low=k<.35,blink=low&&!RM()&&Math.sin(g.t*14)<0;y=Math.max(y,32);rr(X-1.5,y-1.5,w+3,11,4,h.hit>0?'#ffffff':'rgba(16,9,20,.9)');bar(X,y,w,8,k,blink?'#ffd0c4':low?'#ff4a4a':'#ff9f43')}
let markA=0;export function crowdMark(x,y){markA+=((crowded()>2&&!g.bub&&!g.abub?1:0)-markA)*.2;if(markA<.05)return;const b=RM()?0:Math.sin(g.t*7)*2;ctx.save();ctx.globalAlpha=markA;ctx.translate(x,y+b);ctx.beginPath();ctx.moveTo(-8,-7);ctx.lineTo(8,-7);ctx.lineTo(0,4);ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle='#140e19';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#5fe3c0';ctx.fill();ctx.strokeStyle='#eafff8';ctx.lineWidth=1.4;ctx.stroke();ctx.restore()}
// the trials: what the room just did, in big letters
function cheer(){const c=g.cheer,k=1-c.t/1.3,s=RM()?1:1+.5*Math.max(0,1-k*6);ctx.save();ctx.globalAlpha=Math.min(1,c.t*3);ctx.translate(W/2+(g.big?36:0),side?64:Y0+70);const wide=W-(g.big?84:16);let q=32;do ctx.font=`700 ${q}px Pixelify Sans, monospace`;while(ctx.measureText(c.text).width>wide&&--q>14);const s1=Math.min(s,Math.max(1,wide/ctx.measureText(c.text).width));ctx.scale(s1,s1);if(!RM())ctx.rotate(-.05);ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle='#140e19';ctx.strokeText(c.text,0,0);ctx.fillStyle='#ffd23d';ctx.fillText(c.text,0,0);ctx.lineWidth=4;const t=c.sub?c.sub:g.props.length||g.ride?`${c.n} in a row, all by the room`:`${c.n} in a row`;/* long lines get smaller instead of running off the screen */let z=14;do ctx.font=`800 ${z}px Nunito, sans-serif`;while(ctx.measureText(t).width>W-(g.big?92:20)&&--z>9);ctx.strokeText(t,0,19);ctx.fillStyle='#fff';ctx.fillText(t,0,19);ctx.restore()}
export function drawHUD(){ctx.letterSpacing='.02px';if(g.cheer&&g.mode==='play')cheer();
 if(g.flash&&!store.reduceMotion){ctx.globalAlpha=g.flash.t*.5;ctx.fillStyle=g.flash.c;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
 if(g.corr>0){const gr=ctx.createRadialGradient(W/2,H/2,W*.42,W/2,H/2,Math.hypot(W,H)/2);gr.addColorStop(0,'rgba(95,227,192,0)');gr.addColorStop(1,`rgba(120,60,200,${g.corr/100*.35})`);ctx.fillStyle=gr;ctx.fillRect(0,0,W,H)}
 hudFade();nightWorld(spot);nightChips();nightNote();if(g.big&&(g.mode==='play'||g.mode==='transfer'||g.mode==='loose')){drawMap(ctx);drawArrow(ctx,spot)}
 if(g.banner){ctx.globalAlpha=Math.min(1,g.banner.t);ctx.textAlign='center';let sz=28;do{ctx.font=`700 ${sz}px Pixelify Sans, monospace`;sz--}while(ctx.measureText(g.banner.text).width>W-30&&sz>12);const by=H*.36;ctx.fillStyle='#0d0910';ctx.fillText(g.banner.text,W/2+2,by+2);ctx.fillStyle='#5fe3c0';ctx.fillText(g.banner.text,W/2,by);
  if(g.banner.sub){ctx.font='700 13px Nunito, sans-serif';const ws=g.banner.sub.split(' '),ls=[];let l='';for(const w of ws){const t=l?l+' '+w:w;if(ctx.measureText(t).width>W-44&&l){ls.push(l);l=w}else l=t}ls.push(l);ls.forEach((t,i)=>{ctx.fillStyle='#0d0910';ctx.fillText(t,W/2+1,by+27+i*17);ctx.fillStyle='#f3ecf8';ctx.fillText(t,W/2,by+26+i*17)})}ctx.globalAlpha=1}
 if(I.fj){ctx.globalAlpha=.22;circ(I.fj.ox,I.fj.oy,42,'#ffffff');ctx.globalAlpha=.65;circ(I.fj.x,I.fj.y,16,'#5fe3c0');ctx.globalAlpha=1}}

// Ground marks left by entrances (cracks, a tombstone, skid marks); they fade over 6 s
export function drawDecal(d){ctx.save();ctx.globalAlpha=Math.min(1,(6-d.t)/1.5);ctx.translate(d.x,d.y);
 if(d.k==='crack'){ell(0,0,46,13,'rgba(0,0,0,.3)');ctx.strokeStyle='#120c17';ctx.lineWidth=2;ctx.lineCap='round';for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.3;ctx.beginPath();ctx.moveTo(0,0);let x=0,y=0;for(let j=1;j<4;j++){x=Math.cos(a+(j%2?.25:-.2))*j*16;y=Math.sin(a+(j%2?.25:-.2))*j*6;ctx.lineTo(x,y)}ctx.stroke()}}
 else if(d.k==='tomb'){const r=Math.min(1,d.t*4);ctx.beginPath();ctx.rect(-16,-40,32,42);ctx.clip();ctx.translate(0,(1-r)*34);rr(-11,-30,22,32,[11,11,1,1],'#77708a');rect(-11,-2,22,2,'#4f4858');ctx.fillStyle='#2a2133';ctx.font='700 8px Nunito, sans-serif';ctx.textAlign='center';ctx.fillText('RIP',0,-13)}
 else if(d.k==='dirt'){ell(0,0,24,8,'#3a2a1a');ell(0,-1,17,5,'#4a3624')}
 else if(d.k==='skid'){ctx.strokeStyle='rgba(20,12,23,.55)';ctx.lineWidth=3;for(const o of[-4,4]){ctx.beginPath();ctx.moveTo(0,o);ctx.lineTo(d.dir*60,o);ctx.stroke()}}
 ctx.restore()}
// Things behind the arriving wearer: falling shadow, portal, light beam, spotlight
export function drawEntranceBack(T){const E=T.ent,u=Math.min(1,E.t/E.dur),x=T.x,y=T.y;
 if(E.k==='crusader'&&u<.5){const v=clamp(u/.45,0,1);ctx.globalAlpha=.25+.4*v;ell(x,y+12,6+16*v,2+5*v,'#000');ctx.globalAlpha=1}
 else if(E.k==='mage'){const o=u<.3?u/.3:u<.8?1:Math.max(0,1-(u-.8)/.2);ctx.save();ctx.translate(x,y-4);ctx.globalAlpha=.85;ell(0,0,34*o,42*o,'#2a0f4a');for(let i=0;i<3;i++){ctx.strokeStyle=['#7d4fd6','#b88cff','#e0ccff'][i];ctx.lineWidth=3-i*.7;ctx.beginPath();ctx.ellipse(0,0,(34-i*8)*o,(42-i*9)*o,0,g.t*(4+i*2)+i,g.t*(4+i*2)+i+4.5);ctx.stroke()}ctx.restore();ctx.globalAlpha=1}
 else if(E.k==='bard'){const o=u<.15?u/.15:u>.85?(1-u)/.15:1;ctx.globalAlpha=.55*o;rect(X0,Y0,X1-X0,Y1-Y0,'#05030a');ctx.globalAlpha=.32*o;ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.moveTo(x-10,Y0);ctx.lineTo(x+10,Y0);ctx.lineTo(x+34,y+14);ctx.lineTo(x-34,y+14);ctx.fill();ell(x,y+12,34,8,'#fff3c4');ctx.globalAlpha=1}
 else if(E.k==='cleric'){const o=u<.15?u/.15:u>.85?(1-u)/.15:1,w=26*o;const gr=ctx.createLinearGradient(0,Y0,0,y+12);gr.addColorStop(0,'rgba(255,240,160,0)');gr.addColorStop(1,'rgba(255,240,160,.55)');ctx.fillStyle=gr;ctx.globalAlpha=o;ctx.fillRect(x-w/2,Y0,w,y+12-Y0);ell(x,y+12,w*.9,6,'rgba(255,240,160,.5)');ctx.globalAlpha=1}
 else if(E.k==='necro'){ctx.globalAlpha=.45*(1-u*.5);ell(x,y+8,44,14,'#2f6b3f');ell(x,y+8,26,8,'#4fae66');ctx.globalAlpha=1}}
export function drawEntrance(T){const E=T.ent,u=Math.min(1,E.t/E.dur),w=T.nw,q=entPos(E,T),x=T.x,y=T.y;ctx.save();
 switch(E.k){
 case'crusader':{if(u<.2){ctx.restore();return}const kneel=u>.45&&u<.78;if(kneel){ctx.translate(x,y+12);ctx.scale(1.12,.72);drawPerson(0,-12,w,0)}else drawPerson(q.x,q.y,w,0);break}
 case'mage':{if(u<.3){ctx.restore();return}const v=clamp((u-.3)/.45,0,1),s=.3+.7*v;ctx.globalAlpha=v;ctx.translate(x,y+12);ctx.scale(s,s);drawPerson(0,-12-(1-v)*6,w,T.walk);break}
 case'necro':{if(u<.22){ctx.restore();return}const v=clamp((u-.3)/.55,0,1);if(u<.35){ctx.fillStyle=w.skin;ctx.beginPath();ctx.arc(x+3,y+8-(u-.22)*90,3,0,7);ctx.fill();ctx.restore();return}ctx.beginPath();ctx.rect(x-30,y-60,60,72);ctx.clip();drawPerson(x,y+(1-v)*34,w,Math.sin(u*30)*.4);break}
 case'assassin':{const v=clamp((u-.2)/.55,0,1);ctx.globalAlpha=v;ctx.translate(x,y+12);if(u<.8)ctx.scale(1.05,.85);drawPerson(0,-12,w,0);break}
 case'ranger':{const v=clamp((u-.7)/.2,0,1);ctx.translate(q.x,q.y);if(u>.7&&u<.9){ctx.rotate(v*Math.PI*2*(T.side<0?1:-1))}drawPerson(0,0,w,u<.7?0:T.walk);break}
 case'bard':{const v=clamp((u-.2)/.4,0,1),pose=u>.6&&u<.8?1+Math.sin((u-.6)/.2*Math.PI)*.18:1;ctx.globalAlpha=Math.min(1,u/.2);ctx.translate(x+(1-v)*130*T.side,y+12);ctx.scale(pose,pose);drawPerson(0,-12,w,v<1?T.walk:0);break}
 case'berserker':{const v=Math.min(1,u/.55);ctx.translate(q.x,q.y);if(u>.5&&u<.65)ctx.rotate(-T.side*.35);drawPerson(0,0,w,v<1?T.walk*1.6:0);if(u>.62&&u<.9){ctx.fillStyle='#ef6a47';ctx.font='800 13px Nunito, sans-serif';ctx.textAlign='center';ctx.fillText('RAAAH!',0,-28)}break}
 case'goose':{const v=Math.min(1,u/.72),f=Math.sin(E.t*28)*(v<1?9:2);drawPerson(q.x,q.y,w,0);ctx.fillStyle='#f7f7f2';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(q.x+s*6,q.y-4);ctx.lineTo(q.x+s*22,q.y-10+f);ctx.lineTo(q.x+s*14,q.y+2);ctx.fill()}break}
 case'cleric':{drawPerson(q.x,q.y,w,0);ctx.globalAlpha=Math.min(1,u*4)*(u>.85?(1-u)/.15:1);ctx.strokeStyle='#ffe08a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(q.x,q.y-22,8,2.5,0,0,7);ctx.stroke();break}}
 ctx.restore()}

// Armour skins (cosmetic): blend every piece towards the skin's colour, plus an optional extra (bucket handle, halo, crown, plume)
const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
export function skinCol(c,SK){if(!SK||!c||c[0]!=='#'||c.length!==7)return c;let m=SK.mix;if(SK.rainbow){const h=(g.t*50)%360;return`hsl(${h},55%,60%)`}if(!m)return c;const a=hex(c),b=hex(m[0]),t=m[1];return`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`}
function skinExtra(k){ctx.lineWidth=1.5;
 if(k==='bucket'){ctx.strokeStyle='#bfc6cc';ctx.beginPath();ctx.arc(0,-14,12,Math.PI*1.05,Math.PI*1.95);ctx.stroke()}
 else if(k==='halo'){const q=RM()?1:.75+.25*Math.sin(g.t*5);ctx.fillStyle='#fffbe8';for(const[x,y,r]of[[5.5,-21,4.2*q],[-4.5,-8,2.6*q]]){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.25,y-r*.25);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.25,y+r*.25);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.25,y+r*.25);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.25,y-r*.25);ctx.closePath();ctx.fill()}}
 else if(k==='keys'){ctx.strokeStyle='#c9a227';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(9,4,4,0,7);ctx.stroke();for(const[a,l]of[[.6,7],[1.2,6],[1.9,7]]){const x=9+Math.cos(a)*4,y=4+Math.sin(a)*4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke()}}
 else if(k==='crown'){ctx.fillStyle='#3a1a5a';ctx.beginPath();ctx.moveTo(-8,-23);for(let i=0;i<4;i++){ctx.lineTo(-8+i*4+2,-31);ctx.lineTo(-8+(i+1)*4,-24)}ctx.fill();circ(0,-27,1.2,'#b05cff')}
 else if(k==='plume'){ctx.fillStyle='#f7f7f2';ctx.beginPath();ctx.moveTo(2,-24);ctx.quadraticCurveTo(12,-40,18,-30);ctx.quadraticCurveTo(10,-30,4,-22);ctx.fill();ctx.strokeStyle='#d9d9d0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(3,-23);ctx.quadraticCurveTo(10,-32,16,-31);ctx.stroke()}}

// the third skills in the pixel view: an orb and a shield (drawn with the shots), and the things that stand in the room
const THIRD_COL={orb:'#b9a2ff',shield:'#6f9be8',grave:'#5fe3c0',pumpkin:'#ff9a3d',drum:'#ff7ac0',egg:'#f2c14e',bell:'#fff3a0',cloth:'#ef6a47',hail:'#9fe4ff',wax:'#ffb347',sermon:'#ffe08a',candle:'#ffd76a',crack:'#ffb35a',flag:'#ffd76a',knives:'#9fe27a',mark:'#f2c14e',crow:'#e8c878',bramble:'#8fce5a',worm:'#ff8ac4',disco:'#ff9ccf',spud:'#ff8a3d',chili:'#ff6a2a',flock:'#f2c14e',feather:'#ffffff'};
function drawThird(o,c){const area=(r,al)=>{ctx.globalAlpha=al;circ(o.x,o.y,r,c);ctx.globalAlpha=.8;ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x,o.y,r,0,7);ctx.stroke();ctx.globalAlpha=1},P=(x,y,w,h,q)=>rect(o.x+x,o.y+y,w,h,q),R0=o.r*(o.ar||1);
 if(o.k==='hail'){area(R0,.12);for(const s of o.q){const k=Math.max(0,s.t/.28),b=s.big?2:1,x=s.x+k*18,y=s.y-k*120;ell(s.x,s.y+3,6*b,2.5*b,`rgba(0,0,0,${.35*(1-k)})`);ctx.globalAlpha=.5;rect(x-1.500*b,y-22*b,3*b,18*b,c);ctx.globalAlpha=1;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y+6*b);ctx.lineTo(x-4.500*b,y-4*b);ctx.lineTo(x,y-10*b);ctx.lineTo(x+4.500*b,y-4*b);ctx.fill();rect(x-1*b,y-6*b,1.500*b,7*b,'#ffffff')}}
 else if(o.k==='wax'){const l=Math.max(0,1-o.t/o.life),w=RM()?0:Math.sin(o.t*(10+30*(1-l)))*2*(1.2-l),q='#ffe9c2';area(R0*(1-l),.14);ell(o.x,o.y+10,13,5,'rgba(0,0,0,.35)');ell(o.x,o.y+8,12,4,q);P(w-7,-10,14,18,q);P(w-12,-7,5,9,q);P(w+7,-7,5,9,q);circ(o.x+w,o.y-14,8.500,q);P(w-6,-6,2,8,'#fff6e2');P(w+3,-7,2,11,'#fff6e2');P(w-4.500,-16,2.500,3,'#1a1020');P(w+2,-16,2.500,3,'#1a1020');P(w-3,-11,6,1.500,'#1a1020');P(w-.7,-26,1.500,5,'#1a1020');ell(o.x+w,o.y-29,3,5,'#ff9a3d');ell(o.x+w,o.y-28,1.500,3,'#fff3a0')}
 else if(o.k==='candle'){area(R0,.12);ell(o.x,o.y+9,13,5,'rgba(0,0,0,.35)');ell(o.x,o.y+7,12,4.500,'#f2b93e');P(-7,-14,14,21,'#fff3dc');P(-7,-14,3,12,'#ffffff');P(2,-14,2.500,9,'#ffffff');P(-.7,-18,1.500,4,'#1a1020');const f=RM()?0:Math.sin(o.t*19);ell(o.x,o.y-22,3.600,6+f,'#ff9a3d');ell(o.x,o.y-21,1.800,3.500,'#fff3a0')}
 else if(o.k==='sermon'){const w=o.w*(o.ar||1),k=Math.min(1,o.t*8,Math.max(.01,(o.life-o.t)*6));ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.globalAlpha=.35*k;rect(8,-w,R0,w*2,c);ctx.globalAlpha=.8*k;rect(8,-w*.5,R0,w,c);ctx.globalAlpha=k;rect(8,-w*.2,R0,w*.4,'#ffffff');circ(R0+8,0,w*.7,c);circ(10,0,w*.6,'#ffffff');ctx.restore()}
 else if(o.k==='crack'){const out=Math.min(1,Math.max(.01,(.7-o.life)*4));ctx.globalAlpha=out;for(const q of o.q){const u=Math.min(1,q.t*9);ell(q.x,q.y+3,R0*.8,R0*.45,'#1a0c08');for(const[x,y,h]of[[-14,2,14],[4,-4,20],[16,6,12]]){ctx.fillStyle='#9a8478';ctx.beginPath();ctx.moveTo(q.x+x-7,q.y+y+4);ctx.lineTo(q.x+x,q.y+y-h*u);ctx.lineTo(q.x+x+7,q.y+y+4);ctx.fill();rect(q.x+x-1,q.y+y-h*u*.5,2,h*u*.4,'#c9b4a4')}if(o.tw==='blade'){rect(q.x-1.500,q.y-24*u,3,22*u,'#e2ebf4');rect(q.x-5,q.y-4,10,3,'#f2c14e')}ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(q.x,q.y+3,R0*.8,R0*.45,0,0,7);ctx.stroke()}ctx.globalAlpha=1}
 else if(o.k==='flag'){area(R0,p.flag>g.t?.16:.08);const y=RM()?0:-(1-Math.min(1,o.t*6))*60,w=RM()?0:Math.sin(g.t*4)*2;ell(o.x,o.y+8,9,3.500,'rgba(0,0,0,.35)');P(-1.500,y-42,3,50,'#8a5a2a');circ(o.x,o.y+y-44,3.500,'#f2c14e');P(-13+w,y-39,26,24,'#d83a4a');P(-13+w,y-19,26,3,'#f2c14e');P(-5+w,y-34,10,9,'#ffe9b0');P(-3+w,y-31,2,2,'#3a0810');P(1+w,y-31,2,2,'#3a0810');if(o.tw==='blade')for(let i=0;i<3;i++){const a=i*2.09+(RM()?0:g.t*2.6);circ(o.x+Math.cos(a)*R0*.72,o.y+Math.sin(a)*R0*.72,8,'#d9dde0');circ(o.x+Math.cos(a)*R0*.72,o.y+Math.sin(a)*R0*.72,3,'#5a4a6a')}}
 else if(o.k==='knives'){for(const q of o.q){ctx.save();ctx.translate(q.x,q.y);ctx.globalAlpha=.35;circ(0,0,9,c);ctx.globalAlpha=1;ctx.rotate(RM()?q.a:o.t*24+q.a);rect(-9,-1.500,15,3,'#e2ebf4');rect(-10,-1.500,5,3,'#4a8a3a');rect(-5,-4,2,8,'#f2c14e');ctx.restore()}}
 else if(o.k==='mark'){const r=19+(RM()?0:Math.sin(g.t*8)*1.500);ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.arc(o.x,o.y,r,-1.57,-1.57+6.28*Math.max(0,1-o.t/o.life));ctx.stroke();for(let i=0;i<4;i++){const a=i*1.571+.785;ctx.beginPath();ctx.moveTo(o.x+Math.cos(a)*(r+3),o.y+Math.sin(a)*(r+3));ctx.lineTo(o.x+Math.cos(a)*(r+9),o.y+Math.sin(a)*(r+9));ctx.stroke()}P(12,-40,16,19,'#140e19');P(13,-39,14,17,'#f4ecd8');P(16,-36,8,6,'#a89a84');P(15,-28,10,2,'#c0392b')}
 else if(o.k==='crow'){const b=o.b/.2*2,s=Math.cos(o.aim)<0?-1:1;ell(o.x,o.y+8,9,3.500,'rgba(0,0,0,.35)');P(-1.500,-8,3,16,'#9a6a34');P(-7,-14,14,14,'#5a8a4a');P(-17,-13,34,5,'#5a8a4a');P(-21,-13,4,5,'#e8c878');P(17,-13,4,5,'#e8c878');circ(o.x,o.y-20-b*.3,7.500,'#e8c878');P(-12,-27,24,3,'#8a5a2a');P(-6,-36,12,10,'#8a5a2a');P(-4,-22,2.500,2.500,'#1a1020');P(2,-22,2.500,2.500,'#1a1020');P(-3,-17,6,1.500,'#1a1020');ctx.strokeStyle='#c9864a';ctx.lineWidth=2.500;ctx.beginPath();ctx.arc(o.x+s*(10+b),o.y-10,9,s>0?-1.400:1.740,s>0?1.400:4.540);ctx.stroke();P(-10,11,20*Math.max(0,1-o.t/o.life),2.500,c)}
 else if(o.k==='bramble'){for(const q of o.q){const k=Math.min(1,(3.5-q.t)*6,q.t*3);ctx.globalAlpha=.25*k;circ(q.x,q.y,R0,c);ctx.globalAlpha=k;ctx.strokeStyle='#3f7430';ctx.lineWidth=3;for(const[x,r]of[[-7,8],[5,10]]){ctx.beginPath();ctx.arc(q.x+x,q.y+3,r,3.100,6.300);ctx.stroke()}for(const[x,y]of[[-13,-4],[-6,-9],[1,-6],[8,-11],[14,-3]])rect(q.x+x,q.y+y,2,4,'#d8e8a0');circ(q.x+2,q.y-5,2.500,'#ff5a7a')}ctx.globalAlpha=1}
 else if(o.k==='worm'){const b=RM()?0:Math.abs(Math.sin(g.t*9))*3;for(let i=4;i>=0;i--)circ(o.x+Math.sin(i*1.300+(RM()?0:g.t*8))*3,o.y-6-b+i*3,4.500-i*.4,i%2?'#ffa8d4':'#ff8ac4');circ(o.x,o.y-11-b,6.500,'#ff8ac4');P(-3.500,-14-b,2.500,3,'#1a1020');P(1,-14-b,2.500,3,'#1a1020');P(-9,-14-b,4,7,'#5fe3c0');P(5,-14-b,4,7,'#5fe3c0');ctx.strokeStyle='#2a2036';ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x,o.y-12-b,7.500,3.300,6.100);ctx.stroke();if(o.el){ctx.globalAlpha=.35;circ(o.x,o.y-10-b,12,c);ctx.globalAlpha=1}}
 else if(o.k==='disco'){const L=['#ff5ab0','#5fe3ff','#ffe14a','#8fff7a'];area(R0,.08);ctx.globalAlpha=.4;for(let i=0;i<10;i++){const a=i*2.400+(RM()?0:g.t*(i%2?.9:-.7)),d=R0*.82*Math.sqrt((i+.5)/10);circ(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d,9,L[(i+(RM()?0:o.n))%4])}ctx.globalAlpha=1;const y=-62-(RM()?0:(1-Math.min(1,o.t*4))*60);circ(o.x,o.y+y,13+o.b*8,'#b9c4de');for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<7)P(i*5-2,y+j*5-2,3.500,3.500,(i+j)%2?'#ffffff':L[(i+j*2+12+(RM()?0:Math.floor(g.t*5)))%4]);P(-2,y-18,4,5,'#4a3a66')}
 else if(o.k==='spud'){const h=Math.sin(o.u*Math.PI)*40;ell(o.x,o.y+6,8,3,'rgba(0,0,0,.35)');ctx.globalAlpha=.2;circ(o.tx,o.ty,R0*o.u,'#ff5a28');ctx.globalAlpha=1;ctx.save();ctx.translate(o.x,o.y-h);ell(0,-9,4,8,'#ff8a3d');ell(0,-7,2,5,'#fff3a0');ctx.rotate(RM()?0:o.t*10);ell(0,0,10,7.500,'#c98a4a');rect(-4,-2,2.500,2.500,'#1a1020');rect(2,-2,2.500,2.500,'#1a1020');circ(0,3,1.800,'#1a1020');circ(-7,2,1.200,'#7a4a1c');circ(6,3,1.200,'#7a4a1c');ctx.restore()}
 else if(o.k==='chili'){for(let i=0;i<22;i++){const f=Math.sin(i*127.1)*43758.5,r1=f-Math.floor(f),u=RM()?(i+.5)/22:(r1+o.t*2.300)%1,h=Math.sin(i*311.7)*43758.5,b=o.a+(h-Math.floor(h)-.5)*1.020,d=12+u*(R0-10);ctx.globalAlpha=.85*(1-u*u);circ(o.x+Math.cos(b)*d,o.y+Math.sin(b)*d,4+u*10,i%3?'#ff6a2a':'#ffb347')}ctx.globalAlpha=1}
 else if(o.k==='flock'){for(const q of o.q)drawAlly(q)}
 else if(o.k==='feather'){area(R0,.06);for(let i=0;i<16;i++){const f=Math.sin(i*127.1)*43758.5,r1=f-Math.floor(f),d=R0*(.45+.55*r1),a=i*1.963+(RM()?0:g.t*(5.5-2.5*r1));ctx.save();ctx.translate(o.x+Math.cos(a)*d,o.y+Math.sin(a)*d-6);ctx.rotate(a+1.900);ell(0,0,7,2.300,'#ffffff');rect(5,-.6,4,1.200,'#f2c14e');ctx.restore()}}
 else if(o.k==='grave'){area(R0,.22);const up=Math.min(1,o.t*6)*Math.min(1,Math.max(0,1.7-o.t)*6)*13;for(let i=0;i<9;i++){const a=i*2.4+1,d=R0*.82*Math.sqrt((i+.4)/9),x=Math.cos(a)*d+Math.sin(o.t*7+i)*2,y=Math.sin(a)*d*.8;P(x-6,y-1,12,4,'#4a3428');P(x-1.5,y-up,3,up,'#efe9d8');if(up>6)for(const f of[-4,-1,2])P(x+f,y-up-4,2,5,'#efe9d8')}}
 else if(o.k==='pumpkin'){const k=Math.min(1,o.t/.4),x=(o.fx-o.x)*(1-k),y=(o.fy-o.y)*(1-k)-Math.sin(k*Math.PI)*34;ell(o.x+x,o.y+(o.fy-o.y)*(1-k)+7,10,4,'rgba(0,0,0,.3)');ell(o.x+x-4,o.y+y,7,8,'#d9661a');ell(o.x+x+4,o.y+y,7,8,'#d9661a');ell(o.x+x,o.y+y,6,8.500,'#ff8a2a');P(x-1,y-12,3,4,'#4f8a3a');for(const s of[-5,2])P(x+s,y-3,3,3,'#fff3a0');P(x-5,y+2,10,2,'#fff3a0');P(x-3,y+4,2,1.500,'#fff3a0');P(x+1,y+4,2,1.500,'#fff3a0');if(o.el){ctx.globalAlpha=.8;ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x+x,o.y+y,13,0,7);ctx.stroke();ctx.globalAlpha=1}}
 else if(o.k==='drum'){area(R0,.07);const b=Math.max(0,1-o.b/.25)*2;ell(o.x,o.y+9,14,5,'rgba(0,0,0,.35)');P(-12,-6-b,24,15+b,'#d83a6a');for(let i=0;i<4;i++)P(-10+i*6,-5,1.500,13,'#fff3dc');P(-13,6,26,3,'#f2c14e');ell(o.x,o.y-6-b,13,5,'#f2c14e');ell(o.x,o.y-7-b,11,4,'#fff3dc');for(const s of[-1,1]){const u=b?0:s>0===o.n%2>0?7:3;P(s*6-1,-20-u,2.5,11,'#c98a4a');circ(o.x+s*6,o.y-9-u,2.5,'#fff')}}
 else if(o.k==='egg'){const k=Math.min(1,o.t/1.1),w=store.reduceMotion?0:Math.sin(o.t*(12+26*k))*3*k;area(R0*k,.15);ell(o.x,o.y+9,10,4,'rgba(0,0,0,.35)');ell(o.x+w,o.y-3,9,12,'#fff6e2');for(const[x,y]of[[-5,4],[4,-10],[5,3]])P(x+w,y-1,3,3,'#f2a94e');P(w-5,-5,3,3,'#1a1020');P(w+2,-5,3,3,'#1a1020');P(w-6,-8,4,1.500,'#1a1020');P(w+2,-8,4,1.500,'#1a1020')}
 else if(o.k==='bell'){const fall=o.n<o.max&&!o.ring&&o.t<.5,k=Math.min(1,o.t/.5),y=fall?-(1-k*k)*220:0;area(R0*(fall?k:1),.14);P(-9,y-22,18,9,'#f2b93e');P(-12,y-14,24,14,'#f2b93e');P(-16,y-2,32,6,'#c9862a');P(-2,y-27,4,5,'#c9862a');P(-1.500,y-18,3,12,'#fff3c4');P(-4.5,y-15,9,3,'#fff3c4');P(-2,y+4,4,3,'#8a5a2a')}
 else{const r=R0*Math.min(1,o.t*7)*Math.min(1,Math.max(0,1.1-o.t)*6);ctx.save();ctx.beginPath();ctx.arc(o.x,o.y,Math.max(.1,r),0,7);ctx.clip();rect(o.x-r,o.y-r,r*2,r*2,'#f6efe2');for(let i=-5;i<5;i++)for(let j=-5;j<5;j++)if((i+j)%2===0)P(i*16,j*16,16,16,'#d8423a');ctx.restore()}}
