// Plain 2D pictures of the room toys (src/toys.js), for the sprite view. The 3D view has its own (r3d/toys3d.js).
import {circ,ell,rect,rr} from './draw.js';
import {g} from './game.js';
import {ctx,store} from './state.js';
import {TX,railAt} from './toys.js';
const line=(a,b,c,d,w,col)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()},ring=(x,y,r,col,w=2)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke()};
export function drawToys2D(){const rm=store.reduceMotion,C=g.cart;
 if(C){for(let s=5;s<C.len;s+=11){const[x,y,a]=railAt(C,s),c=Math.cos(a),n=Math.sin(a);line(x-n*15,y+c*15,x+n*15,y-c*15,4,'#6b4a34')}for(const q of[-10,10]){ctx.strokeStyle='#a6b2c6';ctx.lineWidth=2.5;ctx.beginPath();for(let s=0;s<=C.len;s+=6){const[x,y,a]=railAt(C,s);ctx.lineTo(x-Math.sin(a)*q,y+Math.cos(a)*q)}ctx.stroke()}
  const[x,y]=railAt(C,C.s);rr(x-15,y-12,30,24,4,'#6d7a90');rr(x-11,y-8,22,14,3,'#1e1828');circ(x-10,y+13,4,'#3a3444');circ(x+10,y+13,4,'#3a3444');if(!C.go&&!C.cool)ring(x,y,22,'#ffd23d')}
 for(const o of g.toys){const{x,y}=o;
  if(o.k==='goo'){ctx.globalAlpha=Math.min(1,(TX.gooT-o.t)*2)*.75;circ(x,y,o.r*Math.min(1,o.t*7),'#7bd35a');ctx.globalAlpha=1}
  else if(o.k==='trap'){const l=o.lv,r=o.r;if(l.w==='door'){if(l.st==='go'){circ(x,y,r+3,'#6b4626');circ(x,y,r,'#06030a')}else{rr(x-r+4,y-r+4,r*2-8,r*2-8,3,'#9a6a3c');line(x,y-r+4,x,y+r-4,2,'#3a2414')}}
    else{rr(x-r,y-r,r*2,r*2,3,'#6a4a3a');for(let i=0;i<9;i++){const X=x+(i%3-1)*16,Y=y+(Math.floor(i/3)-1)*16;if(l.st==='go'){ctx.fillStyle='#d6dfea';ctx.beginPath();ctx.moveTo(X-4,Y+4);ctx.lineTo(X+4,Y+4);ctx.lineTo(X,Y-13);ctx.fill()}else circ(X,Y,2,'#1a1424')}}if(l.st==='creak')ring(x,y,r,'#ff5236',3)}
  else if(o.k==='lever'){rr(x-11,y-3,22,11,3,'#5a5468');const s=o.on?1:-1;line(x,y,x+s*9,y-17,4,'#b9b4cc');circ(x+s*9,y-18,5,'#e8453c');ring(x,y,20,o.cd>0?'#8a7f9a':'#ff9f43')}
  else if(o.k==='lob'){const k=o.t/o.T,X=o.x0+(x-o.x0)*k,Y=o.y0+(y-o.y0)*k-Math.sin(k*Math.PI)*80;ring(x,y,o.r,o.mine?'#5fe3c0':'#ff5236',3);rr(X-9,Y-11,18,22,6,'#c94a38');rect(X-9,Y-2,18,3,'#3a3444')}
  else if(o.k==='lamp'){rr(o.ax-9,o.ay-10,18,10,3,'#6b4a34');if(o.st==='down'){ell(x,y,30,16,'#5a4a3c');continue}ring(o.ax,o.ay,20,'#ffd76a');const f=o.st==='fall'?1-o.t/TX.lampFall:0,Y=y-86*(1-f*f);ring(x,y,TX.lampR,f?'#ff5236':'rgba(255,215,106,.45)');if(!f)line(x,Y-14,o.ax,o.ay-8,2.5,'#e0b878');ctx.strokeStyle='#7a684e';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,Y,30,13,0,0,7);ctx.stroke();for(let i=0;i<6;i++){const a=i*1.047;circ(x+Math.cos(a)*30,Y+Math.sin(a)*13-7,3.4,!rm&&Math.sin(g.t*17+i*2)>.3?'#fff3a0':'#ffb347')}}}
 if(g.honey>g.t)for(const e of g.en)if(e.honey>g.t){ctx.globalAlpha=.55;circ(e.x,e.y+3,e.r+5,'#ffc23d');ctx.globalAlpha=1}}
