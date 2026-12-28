// The third skill of every class (trial). It has no gem socket of its own; it takes its shape from your first gem
// (TWIST in gems.js calls these with a gem name g and its strength k).
// Whatever stays in the room (orbs, shields, graves, pumpkins, a drum, an egg, a bell) lives in g.orbs.
import {isB} from './data.js';
import {bolt,flames,freeze,gemHit,ground,heal,near,poison,puddle,sip,spin,strike,D,pw} from './gems.js';
import {ally,boom,burst,dmg,g,hit,maxHp,melee,nearest,onHit,p,pshot,txt,withPow} from './game.js';
import {STEP2} from './swap.js';
import {widen} from './help.js';
import {X0,X1,Y0,Y1,clamp} from './state.js';

const later=(t,f)=>g.timers.push({t,f}),ring=(x,y,r,c)=>g.rings.push({x,y,r,t:0,c}),ev=()=>g.skL>=1;
const live=()=>g.en.filter(e=>!e.dead&&!e.under),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// nobody in reach: the skill is ready again almost at once
const nobody=()=>{p.scd[2]=.6;txt(p.x,p.y-28,'Nobody near','#ffffff')};

// ---- Mage: a slow orb that rolls at the biggest crowd ----
const ORB={v:105,r:32,life:2.8,tick:.3};
export function crowd(){let b=null,bs=-1e9;const L=live();for(const e of L){const s=L.filter(o=>dist(o,e)<80).length*90-dist(e,p);if(s>bs){bs=s;b=e}}return b}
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
 const home={x:p.x,y:p.y},who=p.w,w=g.pow,L=live().sort((a,b)=>dist(a,p)-dist(b,p)),M=[3];if(ev())M.push(3);if(el==='shadow')for(let i=0;i<4;i++)M.push(.28*k*pw('shadow'));
 const ok=()=>p.w===who&&g.mode==='play',stab=(e,m)=>{if(!ok())return;if(e.dead||e.under){e=nearest(300);if(!e)return}
  const a=Math.atan2(e.y-p.y,e.x-p.x);burst(p.x,p.y,'#8a63c4',10,110);p.x=clamp(e.x+Math.cos(a)*(e.r+16),X0+10,X1-10);p.y=clamp(e.y+Math.sin(a)*(e.r+16),Y0+12,Y1-10);p.face=a+Math.PI;p.act=1;ring(e.x,e.y,55,el==='venom'?'#8fdc5a':el==='blood'?'#ff4d6a':'#a77bff');
  withPow(w,()=>{for(const o of near(e.x,e.y,55,e))hit(o,dmg()*m*.4,false,.4);hit(e,dmg()*m,true,.3);onHit(e);if(e.dead)return;e.pois=Math.min(5,(e.pois||0)+1);e.poisT=4;e.poisD=Math.max(e.poisD||0,dmg()*.35);
   if(el==='venom')poison(e,5);if(el==='blood'&&!isB(e)&&e.hp<e.max*.25)hit(e,e.hp+1,true,.3)});
  if(el==='venom')withPow(w,()=>{puddle(e.x,e.y,46+4*k,D('venom')*.3*k);for(const o of near(e.x,e.y,46))poison(o,2)});
  if(el==='blood'){sip(e,maxHp()*.025*k);if(e.dead)p.scd[2]=Math.min(p.scd[2],1.5)}};
 const T=.11*(M.length-1)+.24;p.inv=Math.max(p.inv,T+.3);stab(L[0],M[0]);M.slice(1).forEach((m,i)=>later((i+1)*.11,()=>stab(L[(i+1)%L.length],m)));
 later(T,()=>{if(!ok())return;burst(p.x,p.y,'#8a63c4',10,110);p.x=home.x;p.y=home.y;burst(p.x,p.y,'#8a63c4',10,110)})}

// ---- Crusader: a shield that bounces from monster to monster, or off you and back when there is only one ----
export function shieldToss({g:el,k=1}={}){const t=nearest(320);if(!t)return nobody();p.face=Math.atan2(t.y-p.y,t.x-p.x);
 g.orbs.push({k:'shield',tw:el,gk:k,x:p.x,y:p.y,vx:0,vy:0,t:0,n:5+(ev()?3:0)+(el==='blade'?3:0),v:el==='blade'?640:540,d:dmg()*.6,gd:el?D(el):0,tg:t,last:null,seen:[],cut:[]})}
const again=(o,from,r)=>live().filter(e=>e!==o.last&&dist(e,from)<r).sort((a,b)=>o.seen.filter(x=>x===a).length-o.seen.filter(x=>x===b).length||dist(a,from)-dist(b,from))[0]||null;
function shieldStep(o,dt){o.t+=dt;if(o.tg&&(o.tg.dead||o.tg.under))o.tg=again(o,o,200);
 const q=o.tg||p,dx=q.x-o.x,dy=q.y-o.y,l=Math.hypot(dx,dy)||1,s=Math.min(l,o.v*dt);o.vx=dx/l*o.v;o.vy=dy/l*o.v;o.x+=dx/l*s;o.y+=dy/l*s;
 if(o.tw==='blade')for(const e of near(o.x,o.y,14))if(e!==o.tg&&e!==o.last&&!o.cut.includes(e)){o.cut.push(e);hit(e,o.d*.5,false,.1);gemHit(e,o)}
 if(l-s>(o.tg?o.tg.r+6:12)&&o.t<6)return;
 if(o.tg&&o.t<6){const e=o.tg;o.n--;o.last=e;o.seen.push(e);o.cut=[];ring(e.x,e.y,28,'#ffe08a');hit(e,o.d*(o.seen.length>1&&o.seen.every(q=>q===e)?.5:1),false,.4);gemHit(e,o);e.stun=Math.max(e.stun||0,isB(e)?.1:.25);
  if(o.tw==='iron'){ring(e.x,e.y,55,'#b9c9d9');g.shake=Math.max(g.shake,4);for(const b of near(e.x,e.y,55,e)){hit(b,o.gd*.25*o.gk,false,.4);b.stun=Math.max(b.stun||0,isB(b)?.1:.35)}}
  if(o.tw==='holy'){ground(e.x,e.y,34,1.6)}
  o.tg=o.n>0?again(o,o,200):null;return}
 // back in your hands: off again if it has bounces left and there is somebody to hit
 o.last=null;const t=o.n>0&&o.t<6?nearest(320):null;if(t){o.tg=t;return}
 o.dead=1;burst(p.x,p.y,'#ffe08a',8,90);if(o.tw==='iron'){p.bulw=Math.max(p.bulw,.25+.1*o.gk);ring(p.x,p.y,40,'#b9c9d9')}}

// ==== The other six: things that stay in the room (graves, pumpkins, a drum, an egg, a bell) and one that pulls ====
const spot=()=>{const t=nearest(320)&&crowd();return t&&dist(t,p)<340?t:null};
export const add=o=>g.orbs.push({t:0,vx:0,vy:0,met:[],...o,gd:o.tw?D(o.tw):0});
// like the orb: a thing that hits again and again sets off your gems only once per monster
export const touch=(o,e)=>{if(!o.met.includes(e)){o.met.push(e);onHit(e,o)}};
const struck=(o,r,n,d)=>{for(const e of near(o.x,o.y,r).sort((a,b)=>dist(a,o)-dist(b,o)).slice(0,n)){bolt({x:e.x,y:e.y,sky:1},e);strike(e,d)}};
export const stun=(e,t)=>{e.stun=Math.max(e.stun||0,isB(e)?t*.25:t)};
export const inside=(x,y)=>[clamp(x,X0+16,X1-16),clamp(y,Y0+20,Y1-16)];

// a place on the way to the nearest crowd, between lo and hi away from you
const ahead=(lo,hi)=>{const t=spot();if(!t)return null;const a=Math.atan2(t.y-p.y,t.x-p.x),l=clamp(dist(t,p),lo,hi);p.face=a;return inside(p.x+Math.cos(a)*l,p.y+Math.sin(a)*l)};

// ---- Necromancer: hands hold the crowd, then a skeleton climbs out ----
export function openGrave({g:el,k=1}={}){const t=spot();if(!t)return nobody();p.face=Math.atan2(t.y-p.y,t.x-p.x);const[x,y]=inside(t.x,t.y);add({k:'grave',tw:el,gk:k,x,y,r:64,tick:0,n:ev()?3:1,d:dmg()*.35})}
function graveStep(o,dt){if(!o.t){ring(o.x,o.y,o.r,'#5fe3c0');burst(o.x,o.y,'#6b5038',18,130);for(const e of near(o.x,o.y,o.r)){if(o.tw==='frost')freeze(e,1.5+.2*o.gk);else e.root=Math.max(e.root||0,isB(e)?.4:1.6);if(o.tw==='venom')poison(e,4)}}
 o.t+=dt;if((o.tick-=dt)<=0&&o.t<1.6){o.tick=.4;for(const e of near(o.x,o.y,o.r)){hit(e,o.d,false,0);touch(o,e);if(o.tw==='blood'&&!e.dead){hit(e,o.gd*.09*o.gk,false,0);sip(e,maxHp()*.004*o.gk)}}}
 if(o.t<1.6)return;o.dead=1;if(o.tw==='venom')puddle(o.x,o.y,60+5*o.gk,o.gd*.3*o.gk);if(o.tw==='frost'){ring(o.x,o.y,75,'#7fdcff');burst(o.x,o.y,'#e4fbff',22,220);for(const e of near(o.x,o.y,75))hit(e,o.gd*1.1*o.gk,false,.4)}
 for(let i=0;i<o.n&&g.allies.filter(a=>a.k==='skel').length<8;i++)ally('skel',o.x+(i-1)*18,o.y,15)}

// ---- Ranger: pumpkins that wait for somebody to step on them ----
export function pumpkins({g:el,k=1}={}){const t=spot();if(!t)return nobody();const n=ev()?5:3,a=Math.atan2(t.y-p.y,t.x-p.x),l=clamp(dist(t,p)-20,45,150);p.face=a;
 for(let i=0;i<n;i++){const b=a+(i-(n-1)/2)*.62,[x,y]=inside(p.x+Math.cos(b)*l,p.y+Math.sin(b)*l);add({k:'pumpkin',tw:el,gk:k,x,y,fx:p.x,fy:p.y,r:62,d:dmg()*1.1})}}
function pumpkinStep(o,dt){o.t+=dt;if(o.t<.4||(o.t<9&&!near(o.x,o.y,22).length))return;o.dead=1;g.shake=Math.max(g.shake,4);boom(o.x,o.y,o.r,o.d,null,o.tw==='shadow'?'#a77bff':'#ff9a3d');
 if(o.tw==='fire'){flames(o.x,o.y,52,2.5);for(const e of near(o.x,o.y,o.r)){hit(e,o.gd*.55*o.gk,false,.2);e.burn=Math.max(e.burn||0,3)}}
 if(o.tw==='storm')struck(o,150,3,o.gd*.2*o.gk);
 if(o.tw==='shadow'){p.amb=Math.min(6,(p.amb||0)+1);for(let i=0;i<6;i++)pshot(i/6*Math.PI*2,330,'dagger',.22*o.gk*pw('shadow'),{life:.3,x:o.x,y:o.y,el:'shadow',free:1})}}

// ---- Bard: a drum that plays by itself ----
export function bigDrum({g:el,k=1}={}){const[x,y]=ahead(20,150)||[];if(!x)return nobody();add({k:'drum',tw:el,gk:k,x,y,r:90,tick:.15,b:9,n:0,max:ev()?8:5,d:dmg()*.5});if(el==='holy')ground(x,y,72,(ev()?8:5)*.6)}
function drumStep(o,dt){o.t+=dt;o.b+=dt;if((o.tick-=dt)>0)return;if(o.n>=o.max){o.dead=1;burst(o.x,o.y,'#ff7ac0',12,110);return}o.tick=.6;o.b=0;o.n++;ring(o.x,o.y,o.r,'#ff7ac0');g.shake=Math.max(g.shake,2);
 for(const e of near(o.x,o.y,o.r)){hit(e,o.d,false,0);touch(o,e);const a=Math.atan2(e.y-o.y,e.x-o.x),v=isB(e)?30:190;e.kx=Math.cos(a)*v;e.ky=Math.sin(a)*v;if(o.tw==='frost'&&o.n%2===0){hit(e,o.gd*.3*o.gk,false,0);freeze(e,.8+.15*o.gk)}}
 if(o.tw==='storm')struck(o,140,2,o.gd*.15*o.gk);if(o.tw==='holy')heal(maxHp()*.02*o.gk)}

// ---- Berserker: everybody to the table, then the pan ----
export function dinnerTime({g:el,k=1}={}){if(!nearest(190))return nobody();const w=g.pow,who=p.w;add({k:'cloth',tw:el,gk:k,x:p.x,y:p.y,r:78});ring(p.x,p.y,190,'#ef6a47');ring(p.x,p.y,110,'#ffb347');g.shake=Math.max(g.shake,4);
 for(const e of near(p.x,p.y,190)){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,v=Math.max(0,d-e.r-26)*8*(isB(e)?.15:1);e.kx=dx/d*v;e.ky=dy/d*v;stun(e,.6)}
 if(ev())p.rage=Math.max(p.rage,2.5);
 later(.38,()=>{if(p.w!==who||g.mode!=='play')return;withPow(w,()=>{melee(p.face,78,Math.PI+.01,1.5);
  if(el==='blood')for(const e of near(p.x,p.y,85)){hit(e,D('blood')*.22*k,false,0);sip(e,maxHp()*.008*k)}
  if(el==='fire'){boom(p.x,p.y,85,D('fire')*.5*k,null,'#ff7a2e');flames(p.x,p.y,78,3);for(const e of near(p.x,p.y,85))e.burn=Math.max(e.burn||0,3)}})});
 if(el==='blade')for(const t of[.55,.72,.89])later(t,()=>{if(p.w===who&&g.mode==='play')withPow(w,()=>spin(80,.8+.4*k))})}

// ---- Goose: an egg with a temper ----
export function angryEgg({g:el,k=1}={}){const[x,y]=ahead(26,75)||[];if(!x)return nobody();txt(p.x,p.y-30,'Plop','#f2c14e');add({k:'egg',tw:el,gk:k,x,y,r:ev()?100:78,geese:ev()?2:1,d:dmg()*2.2})}
function eggStep(o,dt){o.t+=dt;if(o.t<1.1)return;o.dead=1;g.shake=Math.max(g.shake,6);boom(o.x,o.y,o.r,o.d,null,'#f2c14e');for(let i=0;i<o.geese;i++)ally('goose',o.x+i*14,o.y,8);
 if(o.tw==='blade')for(let i=0;i<10;i++)pshot(i/10*Math.PI*2,340,'dagger',.9*o.gk*pw('blade'),{life:.4,pierce:1,x:o.x,y:o.y,el:'blade',free:1});
 if(o.tw==='iron'){p.bulw=Math.max(p.bulw,.8+.2*o.gk);ring(p.x,p.y,40,'#b9c9d9');for(const e of near(o.x,o.y,o.r)){hit(e,o.gd*.6*o.gk,false,.3);stun(e,1)}}
 if(o.tw==='storm')struck(o,190,5,o.gd*.22*o.gk)}

// ---- Cleric: a church bell on the crowd ----
const FALL=.5;
export function fallingBell({g:el,k=1}={}){const t=spot();if(!t)return nobody();p.face=Math.atan2(t.y-p.y,t.x-p.x);const[x,y]=inside(t.x,t.y);add({k:'bell',tw:el,gk:k,x,y,r:84,n:0,max:ev()?2:1,d:dmg()*1.6,ring:0});if(el==='iron'){p.bulw=Math.max(p.bulw,1.1+.25*k);ring(p.x,p.y,40,'#b9c9d9')}}
function bellStep(o,dt){o.t+=dt;if(o.n<o.max&&o.t>=FALL){o.t=0;o.n++;if(o.n<o.max)o.t=.05;g.shake=Math.max(g.shake,o.mini?2:7);boom(o.x,o.y,o.r,o.d,null,'#fff3a0');
  for(const e of near(o.x,o.y,o.r)){if(e.type==='skel')hit(e,o.d,false,0);stun(e,o.mini||1)}if(o.tw==='holy'){ground(o.x,o.y,85,5);for(const e of near(o.x,o.y,85))hit(e,o.gd*.6*o.gk,false,0)};if(o.tw==='fire')flames(o.x,o.y,64,2);return}
 if(o.n<o.max)return;if(o.tw==='fire'&&o.ring<3&&o.t>=.4){o.t=0;o.ring++;boom(o.x,o.y,o.r+6,o.gd*.28*o.gk,null,'#ff7a2e');for(const e of near(o.x,o.y,o.r))e.burn=Math.max(e.burn||0,3);return}
 if(o.t>.7){o.dead=1;burst(o.x,o.y,'#fff3a0',12,110)}}
const STEP={cloth:(o,dt)=>{o.t+=dt;if(o.t>1.1)o.dead=1},orb:orbStep,shield:shieldStep,grave:graveStep,pumpkin:pumpkinStep,drum:drumStep,egg:eggStep,bell:bellStep};
export function updOrbs(dt){if(!p.w)return;for(const o of g.orbs.slice())widen(o.ar,()=>(STEP[o.k]||STEP2[o.k])(o,dt));g.orbs=g.orbs.filter(o=>!o.dead)}
