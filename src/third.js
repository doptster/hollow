// The third skill (trial): Spell Orb, Backstab and Shield Toss. It has no gem socket of its own; it takes its shape from
// your first gem (TWIST in gems.js calls these with a gem name g and its strength k).
// Orbs and shields live in g.orbs, because they stay in the room and hit many times.
import {isB} from './data.js';
import {bolt,flames,freeze,gemHit,ground,near,poison,puddle,sip,strike,D,POW} from './gems.js';
import {boom,burst,dmg,g,hit,maxHp,nearest,onHit,p,txt,withPow} from './game.js';
import {X0,X1,Y0,Y1,clamp} from './state.js';

const later=(t,f)=>g.timers.push({t,f}),ring=(x,y,r,c)=>g.rings.push({x,y,r,t:0,c}),ev=()=>g.skL>=1;
const live=()=>g.en.filter(e=>!e.dead&&!e.under),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// nobody in reach: the skill is ready again almost at once
const nobody=()=>{p.scd[2]=.6;txt(p.x,p.y-28,'Nobody near','#ffffff')};

// ---- Mage: a slow orb that rolls at the biggest crowd ----
const ORB={v:105,r:26,life:2.8,tick:.3};
function crowd(){let b=null,bs=-1e9;const L=live();for(const e of L){const s=L.filter(o=>dist(o,e)<80).length*90-dist(e,p);if(s>bs){bs=s;b=e}}return b}
export function spellOrb({g:el,k=1}={}){const t=crowd(),a=t?Math.atan2(t.y-p.y,t.x-p.x):p.face;p.face=a;
 for(let i=0;i<(ev()?2:1);i++){const b=a+i*Math.PI;g.orbs.push({k:'orb',tw:el,gk:k,x:p.x+Math.cos(b)*16,y:p.y+Math.sin(b)*16,vx:Math.cos(b)*ORB.v,vy:Math.sin(b)*ORB.v,r:ORB.r,t:0,roll:0,tick:0,zap:0,met:[],d:dmg()*.6,gd:el?D(el):0})}}
// it hits again and again, but sets off your gems (every third hit, every fourth hit...) only once per monster
function orbStep(o,dt){o.t+=dt;o.roll+=ORB.v*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.x<X0+14||o.x>X1-14){o.vx*=-1;o.x=clamp(o.x,X0+14,X1-14)}if(o.y<Y0+14||o.y>Y1-14){o.vy*=-1;o.y=clamp(o.y,Y0+14,Y1-14)}
 if(o.tw==='frost')o.r=22+24*Math.min(1,o.t/ORB.life);
 if((o.tick-=dt)<=0){o.tick=ORB.tick;for(const e of near(o.x,o.y,o.r)){hit(e,o.d,false,.25);if(!o.met.includes(e)){o.met.push(e);onHit(e,o);if(o.tw==='frost')freeze(e,.6+.2*o.gk)}}if(o.tw==='fire')flames(o.x,o.y,34,1.5)}
 if(o.tw==='storm'&&(o.zap-=dt)<=0){o.zap=.5;const at={x:o.x,y:o.y};for(const e of near(o.x,o.y,130).sort((a,b)=>dist(a,o)-dist(b,o)).slice(0,2)){bolt(at,e);strike(e,o.gd*.11*o.gk)}}
 if(o.t<ORB.life)return;o.dead=1;
 if(o.tw==='fire')boom(o.x,o.y,80,o.gd*1.2*o.gk,null,'#ff7a2e');
 else if(o.tw==='frost'){ring(o.x,o.y,80,'#7fdcff');burst(o.x,o.y,'#e4fbff',26,260);for(const e of near(o.x,o.y,80)){hit(e,o.gd*.5*o.gk,false,.6);freeze(e,.7)}}
 else burst(o.x,o.y,o.tw==='storm'?'#ffe14a':'#c9b2ff',16,160)}

// ---- Assassin: appear behind a monster, stab, and be back where you stood ----
export function backstab({g:el,k=1}={}){if(!nearest(300))return nobody();
 const home={x:p.x,y:p.y},who=p.w,w=g.pow,L=live().sort((a,b)=>dist(a,p)-dist(b,p)),M=[3];if(ev())M.push(3);if(el==='shadow')for(let i=0;i<4;i++)M.push(.28*k*POW.shadow);
 const ok=()=>p.w===who&&g.mode==='play',stab=(e,m)=>{if(!ok())return;if(e.dead||e.under){e=nearest(300);if(!e)return}
  const a=Math.atan2(e.y-p.y,e.x-p.x);burst(p.x,p.y,'#8a63c4',10,110);p.x=clamp(e.x+Math.cos(a)*(e.r+16),X0+10,X1-10);p.y=clamp(e.y+Math.sin(a)*(e.r+16),Y0+12,Y1-10);p.face=a+Math.PI;p.act=1;ring(e.x,e.y,26,el==='venom'?'#8fdc5a':el==='blood'?'#ff4d6a':'#a77bff');
  withPow(w,()=>{hit(e,dmg()*m,true,.3);onHit(e);if(e.dead)return;e.pois=Math.min(5,(e.pois||0)+1);e.poisT=4;e.poisD=Math.max(e.poisD||0,dmg()*.35);
   if(el==='venom')poison(e,5);if(el==='blood'&&!isB(e)&&e.hp<e.max*.25)hit(e,e.hp+1,true,.3)});
  if(el==='venom')withPow(w,()=>{puddle(e.x,e.y,46+4*k,D('venom')*.3*k);for(const o of near(e.x,e.y,46))poison(o,2)});
  if(el==='blood'){sip(e,maxHp()*.025*k);if(e.dead)p.scd[2]=Math.min(p.scd[2],1.5)}};
 const T=.11*(M.length-1)+.24;p.inv=Math.max(p.inv,T+.3);stab(L[0],M[0]);M.slice(1).forEach((m,i)=>later((i+1)*.11,()=>stab(L[(i+1)%L.length],m)));
 later(T,()=>{if(!ok())return;burst(p.x,p.y,'#8a63c4',10,110);p.x=home.x;p.y=home.y;burst(p.x,p.y,'#8a63c4',10,110)})}

// ---- Crusader: a shield that bounces from monster to monster, or off you and back when there is only one ----
export function shieldToss({g:el,k=1}={}){const t=nearest(320);if(!t)return nobody();p.face=Math.atan2(t.y-p.y,t.x-p.x);
 g.orbs.push({k:'shield',tw:el,gk:k,x:p.x,y:p.y,vx:0,vy:0,t:0,n:3+(ev()?3:0)+(el==='blade'?3:0),v:el==='blade'?540:430,d:dmg()*.6,gd:el?D(el):0,tg:t,last:null,seen:[],cut:[]})}
const again=(o,from,r)=>live().filter(e=>e!==o.last&&dist(e,from)<r).sort((a,b)=>o.seen.filter(x=>x===a).length-o.seen.filter(x=>x===b).length||dist(a,from)-dist(b,from))[0]||null;
function shieldStep(o,dt){o.t+=dt;if(o.tg&&(o.tg.dead||o.tg.under))o.tg=again(o,o,200);
 const q=o.tg||p,dx=q.x-o.x,dy=q.y-o.y,l=Math.hypot(dx,dy)||1,s=Math.min(l,o.v*dt);o.vx=dx/l*o.v;o.vy=dy/l*o.v;o.x+=dx/l*s;o.y+=dy/l*s;
 if(o.tw==='blade')for(const e of near(o.x,o.y,14))if(e!==o.tg&&e!==o.last&&!o.cut.includes(e)){o.cut.push(e);hit(e,o.d*.5,false,.1);gemHit(e,o)}
 if(l-s>(o.tg?o.tg.r+6:12)&&o.t<6)return;
 if(o.tg&&o.t<6){const e=o.tg;o.n--;o.last=e;o.seen.push(e);o.cut=[];ring(e.x,e.y,28,'#ffe08a');hit(e,o.d,false,.4);gemHit(e,o);e.stun=Math.max(e.stun||0,isB(e)?.1:.25);
  if(o.tw==='iron'){ring(e.x,e.y,55,'#b9c9d9');g.shake=Math.max(g.shake,4);for(const b of near(e.x,e.y,55,e)){hit(b,o.gd*.25*o.gk,false,.4);b.stun=Math.max(b.stun||0,isB(b)?.1:.35)}}
  if(o.tw==='holy'){ground(e.x,e.y,34,1.6)}
  o.tg=o.n>0?again(o,o,200):null;return}
 // back in your hands: off again if it has bounces left and there is somebody to hit
 o.last=null;const t=o.n>0&&o.t<6?nearest(320):null;if(t){o.tg=t;return}
 o.dead=1;burst(p.x,p.y,'#ffe08a',8,90);if(o.tw==='iron'){p.bulw=Math.max(p.bulw,.25+.1*o.gk);ring(p.x,p.y,40,'#b9c9d9')}}
export function updOrbs(dt){for(const o of g.orbs)(o.k==='orb'?orbStep:shieldStep)(o,dt);g.orbs=g.orbs.filter(o=>!o.dead)}
