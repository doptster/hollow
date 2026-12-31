// Plain 2D pictures for the overnight trials (src/wild.js), for the sprite view. The 3D view has its own (r3d/wild3d.js).
import {circ,drawEnemy,drawHero,ell,rect,rr} from './draw.js';
import {g,p} from './game.js';
import {H,W,X0,X1,Y0,Y1,ctx,store} from './state.js';
import {BX,RX,VX} from './wild.js';
import {INS,kegR} from './toys.js';
import {drawToys2D} from './toys2d.js';
export function drawDeck(){ctx.fillStyle='#24433a';ctx.fillRect(0,0,W,H);const d=store.reduceMotion?0:g.ride.d*300;ctx.fillStyle='#335c4c';for(let i=0;i<26;i++){const x=((i*61-d)%(W+80)+W+80)%(W+80)-40;ctx.fillRect(x,i%2?14+i%5*9:H-24+i%3*6,26,5)}
 rr(X0-12,Y0-12,X1-X0+24,Y1-Y0+30,8,'#4a2c28');ctx.fillStyle='#a8784c';ctx.fillRect(X0-6,Y0-6,X1-X0+12,Y1-Y0+12);ctx.fillStyle='rgba(40,20,10,.25)';for(let y=Y0-6;y<Y1;y+=26)ctx.fillRect(X0-6,y,X1-X0+12,2);ctx.strokeStyle='#c9962e';ctx.lineWidth=4;ctx.strokeRect(X0-6,Y0-6,X1-X0+12,Y1-Y0+12);
 const E=g.ride.ev;if(!E)return;if(E.k==='bump'){ctx.fillStyle='rgba(255,210,61,.6)';for(let x=X0+60;x<X1;x+=110){const y=(Y0+Y1)/2;ctx.beginPath();ctx.moveTo(x-16,y);ctx.lineTo(x+16,y);ctx.lineTo(x,y+E.s*34);ctx.fill()}return}
 if(E.t>0){ctx.fillStyle='rgba(255,82,54,.25)';ctx.fillRect(X0,Y0,X1-X0,E.gap-VX.gap-Y0);ctx.fillRect(X0,E.gap+VX.gap,X1-X0,Y1-E.gap-VX.gap);ctx.fillStyle='rgba(95,227,138,.25)';ctx.fillRect(X0,E.gap-VX.gap,X1-X0,VX.gap*2)}else{ctx.fillStyle='#ffd23d';ctx.fillRect(E.x-5,Y0-20,10,E.gap-VX.gap-Y0+20);ctx.fillRect(E.x-5,E.gap+VX.gap,10,Y1-E.gap-VX.gap+20)}}
export function drawProps(){if(g.toys)drawToys2D();for(const o of g.props){const{x,y,r}=o;
 if(o.k==='pit'){if(o.open>0){ctx.strokeStyle='#ff5236';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke()}else{circ(x,y,r+3,'#6f6878');circ(x,y,r,'#06030a')}}
 else if(o.k==='keg'){const l=o.lit!==undefined;ell(x,y+10,13,5,'rgba(0,0,0,.35)');rr(x-10,y-14-(o.h||0)*200,20,25,6,l&&Math.sin(g.t*40)>0?'#ff8a3d':o.in?INS[o.in].c:'#c94a38');rect(x-10,y-9-(o.h||0)*200,20,3,'#3a3444');rect(x-10,y+4-(o.h||0)*200,20,3,'#3a3444');if(l){ctx.strokeStyle='rgba(255,138,61,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,kegR(o),0,7);ctx.stroke()}}
 else if(o.k==='crate'){rr(x-13,y-15,26,26,3,'#a8743e');ctx.strokeStyle='#7a4c2c';ctx.lineWidth=3;ctx.strokeRect(x-11,y-13,22,22)}
 else if(o.k==='pillar'){ell(x,y+8,20,8,'rgba(0,0,0,.35)');rr(x-16,y-2,32,14,3,'#8b85a0');rr(x-12,y-46,24,48,3,o.hp<2?'#7a7488':'#a9a3bd');rr(x-16,y-54,32,10,3,'#8b85a0')}
 else if(o.k==='topple'||o.k==='rubble'){ctx.save();ctx.translate(x,y);ctx.rotate(o.a);ctx.fillStyle=o.k==='topple'?'rgba(255,138,61,.4)':'rgba(120,112,138,.7)';ctx.fillRect(0,-14,RX.pillarL,28);ctx.restore()}
 else if(o.k==='spikes'){rr(x-r,y-r,r*2,r*2,3,o.warn?'#8a3a3a':'#4a4458');for(let i=0;i<9;i++){const X=x+(i%3-1)*14,Y=y+(Math.floor(i/3)-1)*14;if(o.up){ctx.fillStyle='#d6dfea';ctx.beginPath();ctx.moveTo(X-4,Y+4);ctx.lineTo(X+4,Y+4);ctx.lineTo(X,Y-12);ctx.fill()}else circ(X,Y,2,'#1a1424')}}}
 if(g.lasts){ctx.font='700 11px Nunito, sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(g.lasts.text,g.lasts.x,g.lasts.y-20)}}
export function drawBorrowed(){const b=p.beast;if(b.dig>0){circ(p.x,p.y,12,'#6b5238');return}const h=b.air>0?Math.sin((1-b.air/.55)*Math.PI)*70:0;ctx.strokeStyle='#5fe3c0';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.x,p.y+4,20,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,b.t/b.max));ctx.stroke();ctx.save();ctx.translate(0,-h);
 drawEnemy({type:b.type,x:p.x,y:p.y,r:13,hp:1,max:1,flash:0,t:g.t,bite:0,cd:9,kx:0,ky:0,mode:'walk',mod:null,age:9});ctx.translate(p.x,p.y-20);ctx.scale(.55,.55);ctx.translate(-p.x,-p.y);drawHero(p.x,p.y,p.face,null,0,p.walk,false);ctx.restore()}
