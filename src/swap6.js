// Swap gems for the Crusader, Assassin, Ranger, Bard, Berserker and Goose: twelve skills. The rules, names and texts are in swap.js.
// Everything that stays in the room lives in g.orbs; el is the element gem behind the skill and k its strength.
// Plain functions only (they are hoisted), because swap.js lists them while the modules still load.
import {angd,clamp,X0,X1,Y0,Y1} from './state.js';
import {isB} from './data.js';
import {bolt,flames,freeze,ground,heal,near,poison,puddle,sip,spin,strike} from './gems.js';
import {boom,burst,dmg,g,hit,maxHp,nearest,p,txt,withPow} from './game.js';
import {add,crowd,inside,stun,touch} from './third.js';
import {sfx} from './audio.js';

// Numbers to tune (damage as a share of a normal hit, times in seconds)
export const SX={crackD:1.1,crackN:4,crackR:46,flagT:7,flagR:110,flagD:1.35,flagH:.5,knifeD:.8,knifeN:6,markT:6,markD:1.7,markEnd:2.5,markN:4,crowT:8,crowD:.55,crowTick:.55,brT:3,brD:.3,brV:1.4,wormD:.28,wormN:9,discoT:5,discoD:.25,discoR:85,spudD:1.2,spudN:4,spudR:58,chiliT:2.4,chiliD:.45,chiliL:140,flockD:1.1,flockN:5,feaT:4,feaD:.45,feaR:62,feaV:1.2};
function ring(x,y,r,c){g.rings.push({x,y,r,t:0,c})}
function ev(){return g.skL>=1}
function nobody(i){p.scd[i]=.6;txt(p.x,p.y-28,'Nobody near','#ffffff')}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function face(t){return p.face=Math.atan2(t.y-p.y,t.x-p.x)}
function alive(e){return e&&!e.dead&&!e.under&&g.en.includes(e)}
function live(){return g.en.filter(e=>!e.dead&&!e.under)}
function burn(e,t){e.burn=Math.max(e.burn||0,t)}
function zapNear(o,r,n,d){for(const e of near(o.x,o.y,r).filter(e=>!e.under).slice(0,n)){bolt({x:e.x,y:e.y,sky:1},e);strike(e,d)}}

// ---- Crusader: Groundbreaker, a crack that runs away from you ----
export function groundbreaker({g:el,k=1}={}){const t=nearest(300);if(!t)return nobody(0);const a=face(t);p.act=1;g.shake=Math.max(g.shake,6);add({k:'crack',tw:el,gk:k,x:p.x,y:p.y,a,r:SX.crackR,n:SX.crackN+(ev()?2:0),i:0,tick:0,q:[],life:0,d:dmg()*SX.crackD});
 if(el==='iron'){p.bulw=Math.max(p.bulw,.7+.2*k);ring(p.x,p.y,40,'#b9c9d9')}}
export function crackStep(o,dt){o.t+=dt;for(const q of o.q)q.t+=dt;if(o.i<o.n&&(o.tick-=dt)<=0){o.tick=.1;o.i++;const A=g.area||1,d=o.i*44*A,x=o.x+Math.cos(o.a)*d,y=o.y+Math.sin(o.a)*d;
  if(x<X0||x>X1||y<Y0||y>Y1)o.i=o.n;else{o.q.push({x,y,t:0});g.shake=Math.max(g.shake,4);boom(x,y,o.r,o.d,null,'#ffe08a');for(const e of near(x,y,o.r)){stun(e,o.tw==='iron'?1.6:.8);touch(o,e);if(o.tw==='blade')hit(e,o.gd*.5*o.gk,false,.1)}if(o.tw==='holy')ground(x,y,40,3.5)}}
 if(o.i>=o.n&&(o.life+=dt)>.7)o.dead=1}

// ---- Crusader: War Banner. p.flag says until when it helps you (dmg and hurt in game.js) ----
export function warBanner({g:el,k=1}={}){sfx('skill');const[x,y]=inside(p.x+(p.x>(X0+X1)/2?-36:36),p.y-4);ring(x,y,SX.flagR,'#ffe08a');add({k:'flag',tw:el,gk:k,x,y,r:SX.flagR,life:SX.flagT,tick:.3,d:dmg()});
 if(ev())for(const e of near(x,y,SX.flagR)){hit(e,dmg()*.8,false,1.5);stun(e,1)}if(el==='iron')p.bulw=Math.max(p.bulw,1.4+.3*k);if(el==='holy')ground(x,y,SX.flagR,SX.flagT)}
export function flagStep(o,dt){o.t+=dt;if(o.t>o.life){o.dead=1;return}if(dist(p,o)<o.r*(g.area||1))p.flag=g.t+.15;if((o.tick-=dt)>0)return;o.tick=.45;
 if(o.tw==='iron')for(const e of near(o.x,o.y,o.r))e.slow=Math.max(e.slow||0,.8);if(o.tw==='blade')for(const e of near(o.x,o.y,o.r)){hit(e,o.gd*.3*o.gk,false,.1);touch(o,e)}}
export function rally(){return p.flag>g.t}

// ---- Assassin: Boomerknives, out and back ----
export function boomerknives({g:el,k=1}={}){const n=SX.knifeN+(ev()?3:0),t=nearest(260),a=t?face(t):p.face;add({k:'knives',tw:el,gk:k,x:p.x,y:p.y,r:10,d:dmg()*SX.knifeD,q:Array.from({length:n},(_,i)=>({x:p.x,y:p.y,a:a+i/n*Math.PI*2,t:0,back:false,met:[]}))})}
export function knivesStep(o,dt){o.t+=dt;const A=g.area||1;for(const q of o.q){q.t+=dt;if(!q.back){const v=460*Math.max(.12,1-q.t/.42)*A;q.x=clamp(q.x+Math.cos(q.a)*v*dt,X0,X1);q.y=clamp(q.y+Math.sin(q.a)*v*dt,Y0,Y1);if(q.t>.45){q.back=true;q.met=[];if(o.tw==='venom'){puddle(q.x,q.y,34+3*o.gk,o.gd*.25*o.gk)}}}
  else{q.a=Math.atan2(p.y-q.y,p.x-q.x);const v=Math.min(560,150+1500*(q.t-.45))*dt,l=dist(q,p);if(l<v+8){q.dead=1;continue}q.x+=Math.cos(q.a)*v;q.y+=Math.sin(q.a)*v}
  for(const e of near(q.x,q.y,o.r))if(!q.met.includes(e)){q.met.push(e);const c=q.back&&o.tw==='shadow';hit(e,o.d*(c?2:1),c,.2);e.pois=Math.min(5,(e.pois||0)+1);e.poisT=4;e.poisD=Math.max(e.poisD||0,o.d*.5);touch(o,e);if(o.tw==='blood')heal(maxHp()*.006*o.gk)}}
 o.q=o.q.filter(q=>!q.dead);if(!o.q.length||o.t>3)o.dead=1}

// ---- Assassin: Price on Your Head. The toughest monster takes half as much again; its death passes the price on ----
function toughest(x,y,r,not){return live().filter(e=>e!==not&&Math.hypot(e.x-x,e.y-y)<r).sort((a,b)=>b.hp-a.hp)[0]||null}
function marked(o,e){o.e=e;o.x=e.x;o.y=e.y;ring(e.x,e.y,34,'#f2c14e');if(o.tw==='venom')poison(e,5)}
export function priceOnHead({g:el,k=1}={}){const e=toughest(p.x,p.y,300);if(!e)return nobody(1);p.inv=Math.max(p.inv,1);p.stealth=Math.max(p.stealth,1);const o={k:'mark',tw:el,gk:k,x:e.x,y:e.y,r:75,life:SX.markT,n:SX.markN+(ev()?3:0),d:dmg()};add(o);marked(g.orbs[g.orbs.length-1],e);txt(e.x,e.y-e.r-18,'WANTED','#f2c14e')}
export function markStep(o,dt){o.t+=dt;const e=o.e;if(alive(e)){o.x=e.x;o.y=e.y;e.vuln=Math.max(e.vuln||0,.15);if(o.t<o.life)return;o.dead=1;hit(e,o.d*SX.markEnd,true,.6);ring(e.x,e.y,45,'#f2c14e');return}
 boom(o.x,o.y,o.r,o.d*SX.markD,null,'#f2c14e');if(o.tw==='venom')puddle(o.x,o.y,55+4*o.gk,o.gd*.3*o.gk);if(o.tw==='shadow'){p.inv=Math.max(p.inv,.7);p.stealth=Math.max(p.stealth,1);p.amb=Math.max(p.amb||0,1);burst(p.x,p.y,'#a77bff',12,110)}if(o.tw==='blood'){heal(maxHp()*.035*o.gk);sip(o,1)}
 const n=--o.n>0?toughest(o.x,o.y,260):null;if(n){marked(o,n);o.t=Math.min(o.t,o.life-2)}else o.dead=1}

// ---- Ranger: a scarecrow that shoots ----
export function scarecrow({g:el,k=1}={}){const t=nearest(340),a=t?face(t):p.face;for(let i=0;i<(ev()?2:1);i++){const b=a+(i?1.35:-1.35),[x,y]=inside(p.x+Math.cos(b)*46,p.y+Math.sin(b)*46);burst(x,y,'#e8c878',12,110);add({k:'crow',tw:el,gk:k,x,y,r:240,life:SX.crowT,tick:.25+i*.2,n:0,b:0,aim:a,d:dmg()*SX.crowD})}}
export function crowStep(o,dt){o.t+=dt;o.b=Math.max(0,o.b-dt);if(o.t>=o.life){o.dead=1;burst(o.x,o.y,'#e8c878',14,120);if(o.tw==='fire'){boom(o.x,o.y,60,o.gd*.8*o.gk,null,'#ff7a2e');flames(o.x,o.y,60,3)}return}
 if((o.tick-=dt)>0)return;const L=near(o.x,o.y,o.r).filter(e=>!e.under).sort((a,b)=>dist(a,o)-dist(b,o));if(!L.length){o.tick=.15;return}o.tick=SX.crowTick;o.n++;o.b=.2;
 for(const e of L.slice(0,o.tw==='shadow'?2:1)){const a=Math.atan2(e.y-o.y,e.x-o.x),c=o.tw==='shadow';o.aim=a;g.ps.push({x:o.x+Math.cos(a)*10,y:o.y-6+Math.sin(a)*10,vx:Math.cos(a)*400,vy:Math.sin(a)*400,kind:'arrow',d:o.d*(c?1.3:1),c,hits:[],pierce:1,life:.8,free:1,el:o.tw,home:1,tg:e,aoe:o.tw==='fire'?34:0,ac:'#ff7a2e'})}
 if(o.tw==='storm'&&o.n%2===0){bolt({x:L[0].x,y:L[0].y,sky:1},L[0]);strike(L[0],o.gd*.6*o.gk)}}

// ---- Ranger: Bramble Run. p.zip says until when you are fast, p.zipV how fast (spd in game.js) ----
export function brambleRun({g:el,k=1}={}){const T=SX.brT+(ev()?2:0);p.zip=g.t+T;p.zipV=SX.brV;for(const o of g.orbs)if(o.k==='bramble')o.life=0;add({k:'bramble',tw:el,gk:k,x:p.x,y:p.y,r:26,life:T,tick:0,zap:.3,q:[{x:p.x,y:p.y,t:3.5,had:[]}],d:dmg()*SX.brD});if(el==='shadow'){p.inv=Math.max(p.inv,1+.15*k);p.stealth=Math.max(p.stealth,1);p.amb=Math.max(p.amb||0,1+Math.round(k))}burst(p.x,p.y,'#8fce5a',14,120)}
export function brambleStep(o,dt){o.t+=dt;const L=o.q[o.q.length-1];if(o.t<o.life&&(!L||dist(L,p)>24)){o.q.push({x:p.x,y:p.y,t:3.5,had:[]});if(o.tw==='fire')flames(p.x,p.y,26,2)}for(const q of o.q)q.t-=dt;o.q=o.q.filter(q=>q.t>0);
 if((o.tick-=dt)<=0){o.tick=.4;const had=[];for(const q of o.q)for(const e of near(q.x,q.y,o.r)){if(had.includes(e))continue;had.push(e);hit(e,o.d,false,.05);touch(o,e);if(!q.had.includes(e)){q.had.push(e);e.root=Math.max(e.root||0,isB(e)?.15:.6)}e.slow=Math.max(e.slow||0,.8)}}
 if(o.tw==='storm'&&(o.zap-=dt)<=0&&o.q.length){o.zap=.5;const q=o.q.find(q=>near(q.x,q.y,60).length);if(q)zapNear(q,60,2,o.gd*.35*o.gk)}
 if(!o.q.length&&o.t>=o.life)o.dead=1}

// ---- Bard: a worm in the ear, which moves house ----
export function earworm({g:el,k=1}={}){const t=nearest(300);if(!t)return nobody(0);face(t);add({k:'worm',tw:el,gk:k,x:p.x,y:p.y-8,r:170,e:t,fly:.2,n:SX.wormN+(ev()?6:0),here:0,tick:0,seen:[t],d:dmg()*SX.wormD})}
export function wormStep(o,dt){o.t+=dt;if(!alive(o.e)||o.here>=3){const from=o.e,L=near(o.x,o.y,o.r).filter(e=>e!==from&&!e.under).sort((a,b)=>o.seen.filter(x=>x===a).length-o.seen.filter(x=>x===b).length||dist(a,o)-dist(b,o)),n=L[0]||(alive(from)?from:null);if(!n){o.dead=1;burst(o.x,o.y,'#ff9ccf',10,90);return}
  if(n!==from){if(alive(from)){stun(from,.4);if(o.tw==='frost')freeze(from,1+.2*o.gk)}if(o.tw==='storm'){bolt({x:o.x,y:o.y},n);strike(n,o.gd*.55*o.gk)}o.fly=.16;o.seen.push(n)}o.e=n;o.here=0;if(n.dead)return}
 const e=o.e;if(o.fly>0){const u=Math.min(1,dt/o.fly);o.x+=(e.x-o.x)*u;o.y+=(e.y-e.r-o.y)*u;o.fly-=dt;return}o.x=e.x;o.y=e.y-e.r;
 if((o.tick-=dt)>0)return;o.tick=.28;o.here++;hit(e,o.d,false,.1);touch(o,e);for(const q of near(e.x,e.y,40,e))hit(q,o.d*.5,false,.1);if(o.tw==='holy')heal(maxHp()*.007*o.gk);if(o.tw==='frost')e.slow=Math.max(e.slow||0,1);if(--o.n<=0){o.dead=1;burst(o.x,o.y,'#ff9ccf',14,110)}}

// ---- Bard: a disco ball over the crowd ----
export function discoBall({g:el,k=1}={}){const t=nearest(340)&&crowd();if(!t)return nobody(1);face(t);const[x,y]=inside(t.x,t.y);add({k:'disco',tw:el,gk:k,x,y,r:SX.discoR,life:SX.discoT+(ev()?2:0),tick:.35,n:0,b:0,d:dmg()*SX.discoD});if(el==='holy')ground(x,y,SX.discoR,SX.discoT)}
export function discoStep(o,dt){o.t+=dt;o.b=Math.max(0,o.b-dt);if(o.t>=o.life){o.dead=1;burst(o.x,o.y,'#ffffff',18,150);return}if((o.tick-=dt)>0)return;o.tick=.5;o.n++;o.b=.25;const drop=o.n%3===0;for(const e of near(o.x,o.y,o.r)){hit(e,o.d,false,.05);touch(o,e);if(drop){stun(e,.55);txt(e.x,e.y-e.r-14,'♪','#ff7ac0')}if(o.tw==='frost'){e.slow=Math.max(e.slow||0,1);if(drop)freeze(e,.8+.15*o.gk)}}
 if(drop)ring(o.x,o.y,o.r,'#ff7ac0');if(o.tw==='storm')zapNear(o,o.r,2,o.gd*.3*o.gk)}

// ---- Berserker: a potato nobody wants to hold ----
export function hotPotato({g:el,k=1}={}){const t=nearest(260);if(!t)return nobody(0);face(t);p.act=1;add({k:'spud',tw:el,gk:k,x:p.x,y:p.y,fx:p.x,fy:p.y,tx:t.x,ty:t.y,e:t,u:0,r:SX.spudR,n:SX.spudN+(ev()?2:0),d:dmg()*SX.spudD})}
export function spudStep(o,dt){o.t+=dt;if(alive(o.e)){o.tx=o.e.x;o.ty=o.e.y}o.u=Math.min(1,o.u+dt/.36);o.x=o.fx+(o.tx-o.fx)*o.u;o.y=o.fy+(o.ty-o.fy)*o.u;if(o.u<1)return;o.n--;const last=o.n<=0,r=o.r*(last?1.35:1);g.shake=Math.max(g.shake,last?6:3);boom(o.x,o.y,r,o.d*(last?1.6:1),null,'#ff9a3d');for(const e of near(o.x,o.y,r)){burn(e,2.5);touch(o,e);if(o.tw==='blade')hit(e,o.gd*.45*o.gk,false,.1)}
 if(o.tw==='blood')heal(maxHp()*.02*o.gk);if(o.tw==='fire')flames(o.x,o.y,o.r*.8,2.5);if(last){o.dead=1;return}
 const L=near(o.x,o.y,190,o.e).filter(e=>!e.under).sort((a,b)=>Math.abs(dist(a,o)-80)-Math.abs(dist(b,o)-80));o.e=L[0]||(alive(o.e)?o.e:null);if(!o.e&&!(o.e=nearest(300))){o.dead=1;return}o.fx=o.x;o.fy=o.y;o.tx=o.e.x;o.ty=o.e.y;o.u=0}

// ---- Berserker: chili breath ----
export function extraSpicy({g:el,k=1}={}){const t=nearest(SX.chiliL-20);if(!t)return nobody(1);mendSpice();add({k:'chili',tw:el,gk:k,x:p.x,y:p.y,a:face(t),who:p.w,r:SX.chiliL*(el==='fire'?1.3:1),tick:0,n:0,life:SX.chiliT+(ev()?1.2:0),d:dmg()*SX.chiliD});p.rage=Math.max(p.rage,SX.chiliT+(ev()?1.2:0));txt(p.x,p.y-34,'HOT HOT HOT','#ff7a2e')}
function mendSpice(){heal(20)}
export function chiliStep(o,dt){o.t+=dt;if(p.w!==o.who||o.t>o.life){o.dead=1;return}o.x=p.x;o.y=p.y;const t=nearest(260);if(t){let d=Math.atan2(t.y-p.y,t.x-p.x)-o.a;d=Math.atan2(Math.sin(d),Math.cos(d));o.a+=clamp(d,-6*dt,6*dt)}p.face=o.a;if((o.tick-=dt)>0)return;o.tick=.2;o.n++;let n=0;
 for(const e of near(p.x,p.y,o.r)){if(e.under||angd(Math.atan2(e.y-p.y,e.x-p.x),o.a)>.55&&dist(e,p)>e.r+16)continue;n++;hit(e,o.d*(p.rage>0?1.5:1),false,.12);burn(e,2.5);touch(o,e)}
 if(o.tw==='blood'&&n)heal(maxHp()*.004*o.gk*Math.min(4,n));if(o.tw==='blade'&&o.n%3===1)withPow(1,()=>spin(70,.35*o.gk));if(o.tw==='fire'&&o.n%3===1){const u=o.r*.6;flames(p.x+Math.cos(o.a)*u,p.y+Math.sin(o.a)*u,36,2)}}

// ---- Goose: five friends in a hurry ----
export function flockOff({g:el,k=1}={}){const t=nearest(340),a=t?face(t):p.face,n=SX.flockN+(ev()?3:0),c=Math.cos(a),s=Math.sin(a);sfx('honk');txt(p.x,p.y-30,'HONK','#f2c14e');add({k:'flock',tw:el,gk:k,x:p.x,y:p.y,a,r:17,hits:0,d:dmg()*SX.flockD,q:Array.from({length:n},(_,i)=>{const w=(i-(n-1)/2)*24,b=30+(i%2)*22;return{k:'goose',x:p.x-c*b-s*w,y:p.y-s*b+c*w,t:1,cd:0,face:c<0?-1:1,walk:i,met:[]}})});if(el==='iron'){p.bulw=Math.max(p.bulw,.8+.2*k);ring(p.x,p.y,40,'#b9c9d9')}}
export function flockStep(o,dt){o.t+=dt;for(const q of o.q){q.walk+=dt*18;q.x+=Math.cos(o.a)*270*dt;q.y+=Math.sin(o.a)*270*dt;if(o.t>.3&&(q.x<X0||q.x>X1||q.y<Y0||q.y>Y1)){q.gone=1;burst(q.x,q.y,'#ffffff',6,80);continue}
  for(const e of near(q.x,q.y,o.r))if(!q.met.includes(e)){q.met.push(e);q.cd=.6;o.hits++;hit(e,o.d,false,.8);stun(e,o.tw==='iron'?.9:.35);touch(o,e);if(o.tw==='blade')hit(e,o.gd*.4*o.gk,false,.1);if(o.tw==='storm'&&o.hits%2){bolt({x:e.x,y:e.y,sky:1},e);strike(e,o.gd*.45*o.gk)}}q.cd=Math.max(0,q.cd-dt)}
 o.q=o.q.filter(q=>!q.gone);if(!o.q.length||o.t>4)o.dead=1}

// ---- Goose: a storm of feathers that keeps monsters and shots away ----
export function pillowFight({g:el,k=1}={}){const T=SX.feaT+(ev()?2:0);sfx('honk');p.zip=g.t+T;p.zipV=SX.feaV;for(const o of g.orbs)if(o.k==='feather')o.dead=1;add({k:'feather',tw:el,gk:k,x:p.x,y:p.y,who:p.w,r:SX.feaR*(el==='blade'?1.2:1),life:T,tick:0,zap:.2,d:dmg()*SX.feaD});if(el==='iron'){p.bulw=Math.max(p.bulw,1.2+.25*k);ring(p.x,p.y,40,'#b9c9d9')}}
export function featherStep(o,dt){o.t+=dt;if(p.w!==o.who||o.t>o.life){o.dead=1;return}o.x=p.x;o.y=p.y;const R=o.r*(g.area||1);for(const s of g.shots)if(!s.fr&&s.kind!=='key'&&dist(s,p)<R){s.dead=1;burst(s.x,s.y,'#ffffff',5,70)}g.shots=g.shots.filter(s=>!s.dead);
 if((o.tick-=dt)<=0){o.tick=.25;for(const e of near(p.x,p.y,o.r)){hit(e,o.d+(o.tw==='blade'?o.gd*.13*o.gk:0),false,.3);touch(o,e)}}if(o.tw==='storm'&&(o.zap-=dt)<=0){o.zap=.5;zapNear(p,o.r*1.6,2,o.gd*.35*o.gk)}}
