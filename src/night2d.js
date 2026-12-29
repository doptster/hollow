// Pictures for src/fun.js on the flat layer that both views share: darkness, chips under the map, leaders, drops, shrines.
import {TWIST,STEPS,WISH,KEEP,GREED,STR,TW,fun} from './fun.js';
import {g,p} from './game.js';
import {W,H,ctx,store} from './state.js';

const RM=()=>store.reduceMotion,ink='#140e19';
const rr=(x,y,w,h,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
// a small picture of a piece of armour (or a bag), middle at x, y
export function drawGear(s,x,y,k=1){ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.lineJoin='round';ctx.lineWidth=2.2;ctx.strokeStyle=ink;const f=(c,fn)=>{ctx.beginPath();fn();ctx.closePath();ctx.fillStyle=c;ctx.stroke();ctx.fill()};
 if(s==='helm'){f('#aeb7c6',()=>{ctx.moveTo(-8,7);ctx.lineTo(-8,-1);ctx.arc(0,-1,8,Math.PI,0);ctx.lineTo(8,7)});ctx.fillStyle=ink;ctx.fillRect(-5,0,10,2.6);f('#ef6a47',()=>ctx.rect(-1.5,-13,3,5))}
 else if(s==='chest'){f('#aeb7c6',()=>{ctx.moveTo(-9,-8);ctx.lineTo(-3,-8);ctx.lineTo(0,-5);ctx.lineTo(3,-8);ctx.lineTo(9,-8);ctx.lineTo(7,8);ctx.lineTo(-7,8)});ctx.fillStyle='#f2c14e';ctx.fillRect(-6.4,3,12.8,2.4)}
 else if(s==='boots'){for(const d of[-1,1])f('#c98a4a',()=>{ctx.moveTo(d*1.5,-8);ctx.lineTo(d*6,-8);ctx.lineTo(d*6,2);ctx.lineTo(d*10,5);ctx.lineTo(d*10,8);ctx.lineTo(d*1.5,8)})}
 else if(s==='gaunt'){f('#d9dde0',()=>{ctx.moveTo(-2,4);ctx.lineTo(-2,-9);ctx.lineTo(0,-13);ctx.lineTo(2,-9);ctx.lineTo(2,4)});f('#f2c14e',()=>ctx.rect(-6,3,12,3));f('#8a4a2c',()=>ctx.rect(-1.5,6,3,5))}
 else{f('#b07a44',()=>{ctx.moveTo(-3,-6);ctx.lineTo(3,-6);ctx.quadraticCurveTo(11,4,7,9);ctx.lineTo(-7,9);ctx.quadraticCurveTo(-11,4,-3,-6)});f('#f2c14e',()=>ctx.arc(0,3,3.2,0,7))}
 ctx.restore()}
export function crownAt(x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.beginPath();ctx.moveTo(-8,4);ctx.lineTo(-9,-6);ctx.lineTo(-4,-1);ctx.lineTo(0,-8);ctx.lineTo(4,-1);ctx.lineTo(9,-6);ctx.lineTo(8,4);ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.stroke();ctx.fillStyle='#ffd23d';ctx.fill();ctx.restore()}
// bars of a leader: name, health, and what it carries
export function leadBars(e,x,y){const w=70;ctx.textAlign='center';ctx.font='800 11px Nunito, sans-serif';const n=e.lead.n,tw=ctx.measureText(n).width;x=Math.min(W-Math.max(w,tw)/2-20,Math.max(Math.max(w,tw)/2+6,x));y=Math.max(y,58);
 rr(x-w/2-1.5,y-8.5,w+3,9,4,'rgba(16,9,20,.9)');rr(x-w/2,y-7,w,6,3,'#2b2036');const k=Math.max(0,e.hp/e.max);if(k>.01)rr(x-w/2,y-7,Math.max(6,w*k),6,3,'#f2a03d');
 ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.strokeText(n,x,y-12);ctx.fillStyle='#ffe08a';ctx.fillText(n,x,y-12);crownAt(x,y-28,.85);drawGear(e.lead.item,x+w/2+12,y-4,.8);ctx.textAlign='left'}
// before the banners: what lies on top of the world. spot turns a place in the world into one on the screen
export function nightWorld(spot){if(!g.big||g.mode==='title')return;
 if(g.twist==='dark'&&p){const[x,y]=spot(p.x,p.y),r=TW.light+(RM()?0:Math.sin(g.t*3)*2),q=ctx.createRadialGradient(x,y-10,r*.45,x,y-10,r);q.addColorStop(0,'rgba(6,3,12,0)');q.addColorStop(.72,'rgba(6,3,12,.62)');q.addColorStop(1,'rgba(6,3,12,.93)');ctx.fillStyle=q;ctx.fillRect(0,0,W,H);
  // eyes in the dark
  for(const e of g.en){if(e.dead||Math.hypot(e.x-p.x,e.y-p.y)<r*.8)continue;const[a,b]=spot(e.x,e.y);if(a<0||a>W||b<30||b>H)continue;ctx.fillStyle=e.lead?'#ffd23d':'#ff8a6b';for(const d of[-3,3]){ctx.beginPath();ctx.ellipse(a+d,b-14,1.9,e.scare>g.t?2.6:1.5,0,0,7);ctx.fill()}}}
 for(const d of g.drops)if(d.k==='gear'){const[x,y]=spot(d.x,d.y),b=RM()?0:Math.sin(d.t*4)*3,q=ctx.createRadialGradient(x,y-16,2,x,y-16,30);q.addColorStop(0,'rgba(255,224,138,.75)');q.addColorStop(1,'rgba(255,224,138,0)');ctx.fillStyle=q;ctx.fillRect(x-30,y-46,60,60);drawGear(d.s,x,y-16+b,1.35)}
 const o=g.big.spots.find(o=>o.k==='greed');if(o&&!o.used){const[x,y]=spot(o.x,o.y),near=Math.hypot(o.x-p.x,o.y-p.y)<120;if(o.hold>0){ctx.lineCap='round';ctx.lineWidth=7;ctx.strokeStyle=ink;ctx.beginPath();ctx.ellipse(x,y,36,25,0,-Math.PI/2,Math.PI*1.5);ctx.stroke();ctx.lineWidth=4.5;ctx.strokeStyle='#d79bff';ctx.beginPath();ctx.ellipse(x,y,36,25,0,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,o.hold/GREED.hold));ctx.stroke()}
  if(near&&!o.wave&&(!g.en.length||o.hold>0)){const t=o.n?`Again? Worse, but richer (${o.n} of 3)`:'Stand here: a fight now, riches later';ctx.font='800 11px Nunito, sans-serif';ctx.textAlign='center';const w=ctx.measureText(t).width+14,X=Math.min(W-w/2-6,Math.max(w/2+6,x));rr(X-w/2,y+38,w,19,9,'rgba(20,14,25,.86)');ctx.fillStyle='#e6c8ff';ctx.fillText(t,X,y+51.5);ctx.textAlign='left'}}}
// the chips under the map: the streak, the wish, the kind of floor
export function nightChips(){if(g.cheer&&g.cheer.t>0)return;if(!p.w||g.mode!=='play')return;let y=g.big?108:38;const x=6;
 const chip=(t,c,k,sub)=>{ctx.font='800 11px Nunito, sans-serif';const w=ctx.measureText(t).width+14;rr(x,y,w,sub===undefined?18:21,8,'rgba(20,14,25,.72)');ctx.fillStyle=c;ctx.textAlign='left';ctx.fillText(t,x+7,y+13);if(sub!==undefined){rr(x+7,y+16,w-14,2.6,1.3,'rgba(255,255,255,.18)');if(sub>.02)rr(x+7,y+16,Math.max(2.6,(w-14)*Math.min(1,sub)),2.6,1.3,c)}y+=sub===undefined?21:24};
 const s=g.str;if(fun('streak')&&g.big&&s&&s.n>1)chip(`x${s.n} ${STEPS[Math.min(s.n,STR.max)]}`,'#ffd23d',0,s.t/STR.quiet);
 if(g.twist)chip(TWIST[g.twist].n,{dark:'#cbb9ff',tide:'#8fd8ff',quiet:'#cfe0ff',gold:'#ffd23d'}[g.twist]);
 const w=p.wish;if(w&&fun('wish')&&(!w.done||g.t-w.done<2)){const n=Math.min(w.need,Math.floor(w.n)),t=WISH[w.id].t;chip(w.done?`Granted: ${t}`:w.need>1&&w.id!=='rest'?`Wish: ${t} ${n}/${w.need}`:`Wish: ${t}`,w.done?'#7dffa0':'#ffc4ea',0,w.id==='rest'&&w.n?w.n/w.need:undefined)}}
// news during a fight: a small plate at the top, between the map and the pause button, so the fight stays in view
export function nightNote(){const n=g.note;if(!n||g.mode!=='play')return;ctx.save();ctx.globalAlpha=Math.min(1,n.t*3);const x0=g.big?92:12,x1=W-54,w=x1-x0,x=(x0+x1)/2;ctx.textAlign='center';ctx.font='700 11px Nunito, sans-serif';const L=[];let l='';for(const q of n.sub.split(' ')){const t=l?l+' '+q:q;if(ctx.measureText(t).width>w-16&&l){L.push(l);l=q}else l=t}L.push(l);rr(x0,8,w,24+L.length*13,10,'rgba(20,14,25,.86)');let z=15;do ctx.font=`800 ${z--}px Nunito, sans-serif`;while(ctx.measureText(n.text).width>w-16&&z>9);ctx.fillStyle='#ffe08a';ctx.fillText(n.text,x,24);ctx.font='700 11px Nunito, sans-serif';ctx.fillStyle='#f3ecf8';L.forEach((t,i)=>ctx.fillText(t,x,38+i*13));ctx.restore()}
export const keepsakes=()=>Object.entries(g.keep||{}).map(([k,n])=>`${KEEP[k].n}${n>1?' x'+n:''} (${KEEP[k].d})`);
