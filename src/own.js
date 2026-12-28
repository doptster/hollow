// Tricks: what a promotion adds to a class (PROMO in data.js, p.pro in play). The shelved second wearers of each class have
// one of their own too (own.id in SHELF, data.js).
// Skills, gems and the ultimate stay those of the class. game.js calls these small hooks.
import {PROMO,isB} from './data.js';
import {near} from './gems.js';
import {boom,burst,dmg,g,hit,log,maxHp,p,txt,voice} from './game.js';
import {sfx} from './audio.js';

export const own=id=>!!p.w&&!!(p.pro&&p.pro.id===id||p.w.own&&p.w.own.id===id);
// Numbers to tune. Nothing outside this table decides how strong a trick is.
export const OWN={rockets:4,rocket:.3,bigD:.8,bigGrow:.25,bigMax:8,clangCd:15,clangR:75,clangT:.8,run:.3,spillR:85,spillMin:8,spillMax:40,spillD:.12,babies:3,babyD:.38,babyLeash:140,stopCd:8,stopR:125,stopT:2,crumbleT:6,crumbleR:75,crumbleD:2.4,crumbleS:1.2,rise:.35,aim:1,aimT:.4,aimOff:1.2};
const ring=(x,y,r,c)=>g.rings.push({x,y,r,t:0,c});

// ---- Madame Fizz: a fireball ends in little rockets. They do not set off gems, or every gem would count five hits for one ----
export function fizz(s,skip){if(!s.fizz||!p.w||g.ps.length>90)return;const a0=Math.atan2(s.vy,s.vx),n=OWN.rockets,L=near(s.x,s.y,95,skip).sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y));
 for(let i=0;i<n;i++){const e=L[i],a=e?Math.atan2(e.y-s.y,e.x-s.x):a0+(i+.5)/n*Math.PI*2;g.ps.push({x:s.x,y:s.y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,kind:'rocket',hue:i,d:s.d*OWN.rocket,c:false,hits:skip?[skip]:[],pierce:0,life:.32,mini:1,free:1})}}

// ---- Gravedigger Moss: whatever would raise a small skeleton feeds one big one ----
export const bigOne=()=>g.allies.find(a=>a.big);
export function raiseBig(x,y,life){let a=bigOne();if(!a)g.allies.push(a={k:'skel',big:1,n:0,x,y,t:0,cd:.3,spd:92,d:0,walk:0,face:1});
 a.n=Math.min(OWN.bigMax,a.n+1);a.t=Math.max(a.t,life);a.d=dmg()*(OWN.bigD+OWN.bigGrow*(a.n-1));ring(a.x,a.y,26+3*a.n,'#5fe3c0');burst(a.x,a.y,'#5fe3c0',10,90)}
function bigStep(a){for(const s of g.shots)if(!s.fr&&s.kind!=='key'&&Math.hypot(s.x-a.x,s.y-a.y)<20){s.dead=1;burst(s.x,s.y,'#e9e4d4',5,70)}}
function bigHit(a){a.cd=.75;ring(a.x,a.y,42,'#cfe9df');for(const e of near(a.x,a.y,42)){hit(e,a.d,false,.6);e.slow=Math.max(e.slow||0,1.2)}}

// ---- Bonecaller: skeletons on short contracts, which end with a bang ----
export const contract=life=>own('bones')?Math.min(life,OWN.crumbleT):life;
export const crumble=L=>{for(const a of L){for(const e of near(a.x,a.y,OWN.crumbleR))e.stun=Math.max(e.stun||0,isB(e)?.2:OWN.crumbleS);boom(a.x,a.y,OWN.crumbleR,dmg()*OWN.crumbleD,null,'#5fe3c0');sfx('hit')}};

// ---- Chronomancer: time stops for everybody close by. It waits until that is worth something ----
function stopTime(){const L=near(p.x,p.y,OWN.stopR);if(!(L.length>1||L.some(e=>isB(e)||Math.hypot(e.x-p.x,e.y-p.y)<60)))return;p.clk=OWN.stopCd;p.clkT=OWN.stopT;p.clkX=p.x;p.clkY=p.y;
 sfx('freeze');txt(p.x,p.y-34,'TICK…','#ffd98a');ring(p.x,p.y,OWN.stopR,'#ffd98a');for(const e of L){const t=isB(e)?.5:OWN.stopT;e.stun=Math.max(e.stun||0,t);e.clk=t}
 for(const s of g.shots)if(!s.fr&&s.kind!=='key'&&Math.hypot(s.x-p.x,s.y-p.y)<OWN.stopR){s.vx*=.25;s.vy*=.25}}

// ---- Sir Honksalot: goslings that stay near him ----
const babyStep=(a,i,dt)=>{let b=null,bd=1e9;for(const e of g.en){if(e.dead||Math.hypot(e.x-p.x,e.y-p.y)>OWN.babyLeash+e.r)continue;const d=Math.hypot(e.x-a.x,e.y-a.y)*(a.last===e?.7:1);if(d<bd){bd=d;b=e}}
 a.last=b;const back=p.face+Math.PI+(i-1)*.7,tx=b?b.x+Math.cos(i*2.1)*b.r*.7:p.x+Math.cos(back)*38,ty=b?b.y+Math.sin(i*2.1)*b.r*.7:p.y+Math.sin(back)*32,dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy)||1;
 if(d>3)a.face=b?b.x-a.x:dx;if(b&&d<9){if(a.cd<=0){a.cd=.5;hit(b,dmg()*OWN.babyD,false,.12)}}else if(d>3){const v=Math.min(d,(d>150?320:165)*dt);a.x+=dx/d*v;a.y+=dy/d*v}};

// moves an ally that has its own rules; false: game.js moves it the usual way
export function ownAlly(a,dt){if(a.baby){babyStep(a,a.i,dt);return true}if(a.big)bigStep(a);return false}
// the big skeleton swings at everybody around it instead of pecking at one
export function allyHit(a){if(!a.big)return false;bigHit(a);return true}

// ---- Barnaby: every few seconds a hit does nothing but make a noise ----
export function clang(){if(!own('bucket')||p.clang>0)return false;p.clang=OWN.clangCd;p.inv=Math.max(p.inv,.6);sfx('clang');g.shake=Math.max(g.shake,6);txt(p.x,p.y-34,'CLANG','#dfe8f2');ring(p.x,p.y,OWN.clangR,'#dfe8f2');burst(p.x,p.y,'#dfe8f2',14,170);
 for(const e of near(p.x,p.y,OWN.clangR)){e.stun=Math.max(e.stun||0,isB(e)?.3:OWN.clangT);const a=Math.atan2(e.y-p.y,e.x-p.x),v=isB(e)?20:160;e.kx=Math.cos(a)*v;e.ky=Math.sin(a)*v}return true}

// ---- Sister Agnes: healing at full health builds up, and bursts out when a monster is close enough ----
export function mend(v){if(!(v>0)||!p.w)return;const m=maxHp(),over=p.hp+v-m;p.hp=Math.min(m,p.hp+v);if(over>0&&own('grace'))p.spill=Math.min(OWN.spillMax,p.spill+over)}
function grace(){if(p.spill<OWN.spillMin)return;const r=OWN.spillR+p.spill*.6,L=near(p.x,p.y,r-20);if(!L.length)return;const d=dmg()*p.spill*OWN.spillD;p.spill=0;ring(p.x,p.y,r,'#fff3a0');burst(p.x,p.y,'#fff3a0',12,190);for(const e of near(p.x,p.y,r))hit(e,d,false,.35)}

// every frame of play
export function ownTick(dt){if(p.clang>0)p.clang-=dt;if(p.clkT>0)p.clkT-=dt;for(const e of g.en)if(e.clk>0)e.clk-=dt;if(own('time')&&(p.clk-=dt)<=0)stopTime();
 if(own('grace'))grace();
 if(own('babies')){const L=g.allies.filter(a=>a.baby);for(let i=0;i<OWN.babies;i++)if(!L.some(a=>a.i===i)){g.allies.push({k:'goose',baby:1,i,x:p.x+(i-1)*16,y:p.y+14,t:1e9,cd:.3*i,walk:0,face:1});burst(p.x+(i-1)*16,p.y+14,'#ffe27a',5,70)}}}
// a new wearer: goslings go home, and nothing is left over from the last one
export function ownReset(){p.clang=0;p.spill=0;p.run=0;p.clk=2;p.clkT=0;p.aim=0;g.allies=g.allies.filter(a=>!a.baby)}
// ---- Twig: how much faster the bow reloads right now ----
export const haste=()=>own('run')?1+OWN.run*p.run:1;
// ---- Sharpshooter: how much harder an arrow hits after standing still ----
export const steady=()=>own('still')?1+OWN.aim*p.aim:1;

// ---- Promotions: clear a floor alive (floorDone sets p.earned), then pick one of two. It is gone when the wearer dies ----
export const promoReady=()=>!!(p.w&&p.earned&&!p.pro&&!g.noPromo&&PROMO[p.w.cls]);
export function promote(i){const o=promoReady()&&PROMO[p.w.cls][i];if(!o)return false;p.pro=o;(g.ttl=g.ttl||{})[p.w.n]=o.n;log(p.w.n,o.hi);voice(`${p.w.n} is a ${o.n} now. The pay is the same.`);return true}
export const demote=()=>{p.pro=null;p.earned=false};
// what to call somebody: the advanced class if they made it that far this run
export const titleOf=w=>g.ttl&&g.ttl[w.n]||w.c;
