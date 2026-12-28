// Tricks: what a promotion adds to a class (PROMO in data.js, p.pro in play). Six of them come from the shelved second
// wearers, who still carry them as their own (own.id in SHELF, data.js).
// Skills, gems and the ultimate stay those of the class. game.js calls these small hooks.
import {GOO,PROMO,isB} from './data.js';
import {near} from './gems.js';
import {boom,burst,dmg,g,hit,log,maxHp,p,txt,voice} from './game.js';
import {allyUp,healUp,overflow} from './help.js';
import {bite,quick} from './swap.js';
import {sfx} from './audio.js';

export const own=id=>!!p.w&&!!(p.pro&&p.pro.id===id||p.w.own&&p.w.own.id===id);
// Numbers to tune. Nothing outside this table decides how strong a trick is.
export const OWN={rockets:4,rocket:.3,bigD:.8,bigGrow:.25,bigMax:8,clangCd:15,clangR:75,clangT:.8,run:.3,spillR:85,spillMin:8,spillMax:40,spillD:.22,babies:3,babyD:.38,babySnack:.12,babyLeash:140,stopCd:8,stopR:125,stopT:2,crumbleT:6,crumbleR:75,crumbleD:2.4,crumbleS:1.2,rise:.35,aim:1,aimT:.4,aimOff:1.2,
 grudgeFull:60,grudge:2,grudgeR:110,grudgeD:1.5,toxR:55,toxD:.4,toxN:1,dodge:.35,spookT:1.5,batonN:4,batonD:.3,dance:.25,moshT:.4,moshR:22,moshD:.18,moshMax:3,
 rush:.07,rushMax:6,rushT:3,snack:.09,snackHp:8,snackT:2,gold:.01,goldMax:.5,goldSnack:2,bellN:4,bellR:50,bellD:.5,bellS:.6};
const ring=(x,y,r,c)=>g.rings.push({x,y,r,t:0,c});

// ---- Madame Fizz: a fireball ends in little rockets. They do not set off gems, or every gem would count five hits for one ----
export function fizz(s,skip){if(!s.fizz||!p.w||g.ps.length>90)return;const a0=Math.atan2(s.vy,s.vx),n=OWN.rockets,L=near(s.x,s.y,95,skip).sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y));
 for(let i=0;i<n;i++){const e=L[i],a=e?Math.atan2(e.y-s.y,e.x-s.x):a0+(i+.5)/n*Math.PI*2;g.ps.push({x:s.x,y:s.y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,kind:'rocket',hue:i,d:s.d*OWN.rocket,c:false,hits:skip?[skip]:[],pierce:0,life:.32,mini:1,free:1})}}

// ---- Gravedigger Moss: whatever would raise a small skeleton feeds one big one ----
export const bigOne=()=>g.allies.find(a=>a.big);
export function raiseBig(x,y,life){let a=bigOne();if(!a)g.allies.push(a={k:'skel',big:1,n:0,x,y,t:0,cd:.3,spd:92,d:0,walk:0,face:1});
 a.n=Math.min(OWN.bigMax,a.n+1);a.t=Math.max(a.t,life);a.d=dmg()*allyUp()*(OWN.bigD+OWN.bigGrow*(a.n-1));ring(a.x,a.y,26+3*a.n,'#5fe3c0');burst(a.x,a.y,'#5fe3c0',10,90)}
function bigStep(a){for(const s of g.shots)if(!s.fr&&s.kind!=='key'&&Math.hypot(s.x-a.x,s.y-a.y)<20){s.dead=1;burst(s.x,s.y,'#e9e4d4',5,70)}}
function bigHit(a){a.cd=.75/quick(a);ring(a.x,a.y,42,'#cfe9df');for(const e of near(a.x,a.y,42)){hit(e,a.d,false,.6);bite(a,e);e.slow=Math.max(e.slow||0,1.2)}}

// ---- Bonecaller: skeletons on short contracts, which end with a bang ----
export const contract=life=>own('bones')?Math.min(life,OWN.crumbleT):life;
export const crumble=L=>{for(const a of L){for(const e of near(a.x,a.y,OWN.crumbleR))e.stun=Math.max(e.stun||0,isB(e)?.2:OWN.crumbleS);boom(a.x,a.y,OWN.crumbleR,dmg()*allyUp()*OWN.crumbleD,null,'#5fe3c0');sfx('hit')}};

// ---- Chronomancer: time stops for everybody close by. It waits until that is worth something ----
function stopTime(){const L=near(p.x,p.y,OWN.stopR);if(!(L.length>1||L.some(e=>isB(e)||Math.hypot(e.x-p.x,e.y-p.y)<60)))return;p.clk=OWN.stopCd;p.clkT=OWN.stopT;p.clkX=p.x;p.clkY=p.y;
 sfx('freeze');txt(p.x,p.y-34,'TICK…','#ffd98a');ring(p.x,p.y,OWN.stopR,'#ffd98a');for(const e of L){const t=isB(e)?.5:OWN.stopT;e.stun=Math.max(e.stun||0,t);e.clk=t}
 for(const s of g.shots)if(!s.fr&&s.kind!=='key'&&Math.hypot(s.x-p.x,s.y-p.y)<OWN.stopR){s.vx*=.25;s.vy*=.25}}

// ---- Sir Honksalot: goslings that stay near him ----
const babyStep=(a,i,dt)=>{let b=null,bd=1e9;for(const e of g.en){if(e.dead||Math.hypot(e.x-p.x,e.y-p.y)>OWN.babyLeash+e.r)continue;const d=Math.hypot(e.x-a.x,e.y-a.y)*(a.last===e?.7:1);if(d<bd){bd=d;b=e}}
 a.last=b;const back=p.face+Math.PI+(i-1)*.7,tx=b?b.x+Math.cos(i*2.1)*b.r*.7:p.x+Math.cos(back)*38,ty=b?b.y+Math.sin(i*2.1)*b.r*.7:p.y+Math.sin(back)*32,dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy)||1;
 if(d>3)a.face=b?b.x-a.x:dx;if(b&&d<9){if(a.cd<=0){a.cd=.5;hit(b,dmg()*allyUp()*OWN.babyD,false,.12);if(Math.random()<OWN.babySnack){mend(GOO.snack);burst(a.x,a.y-4,'#7ee081',4,50)}}}else if(d>3){const v=Math.min(d,(d>150?320:165)*dt);a.x+=dx/d*v;a.y+=dy/d*v}};

// moves an ally that has its own rules; false: game.js moves it the usual way
export function ownAlly(a,dt){if(a.baby){babyStep(a,a.i,dt);return true}if(a.big)bigStep(a);return false}
// the big skeleton swings at everybody around it instead of pecking at one
export function allyHit(a){if(!a.big)return false;bigHit(a);return true}

// ---- Barnaby: every few seconds a hit does nothing but make a noise ----
export function clang(){if(!own('bucket')||p.clang>0)return false;p.clang=OWN.clangCd;p.inv=Math.max(p.inv,.6);sfx('clang');g.shake=Math.max(g.shake,6);txt(p.x,p.y-34,'CLANG','#dfe8f2');ring(p.x,p.y,OWN.clangR,'#dfe8f2');burst(p.x,p.y,'#dfe8f2',14,170);
 for(const e of near(p.x,p.y,OWN.clangR)){e.stun=Math.max(e.stun||0,isB(e)?.3:OWN.clangT);const a=Math.atan2(e.y-p.y,e.x-p.x),v=isB(e)?20:160;e.kx=Math.cos(a)*v;e.ky=Math.sin(a)*v}return true}

// ---- Sister Agnes: healing at full health builds up, and bursts out when a monster is close enough ----
export function mend(v){if(!(v>0)||!p.w)return;v*=healUp();const m=maxHp(),over=p.hp+v-m;p.hp=Math.min(m,p.hp+v);overflow(over);if(over>0&&own('grace'))p.spill=Math.min(OWN.spillMax,p.spill+over)}
function grace(){if(p.spill<OWN.spillMin)return;const r=OWN.spillR+p.spill*.6,L=near(p.x,p.y,r-20);if(!L.length)return;const d=dmg()*p.spill*OWN.spillD;p.spill=0;ring(p.x,p.y,r,'#fff3a0');burst(p.x,p.y,'#fff3a0',12,190);for(const e of near(p.x,p.y,r))hit(e,d,false,.35)}

// ---- Avenger: every blow that is stopped, and the part of a hit the armour soaks up, goes on the list. Shield Bash pays it back ----
export function blocked(a){if(own('grudge')&&a>0)p.grudge=Math.min(1,p.grudge+a/OWN.grudgeFull)}
export function payback(i){const k=p.grudge;if(i!==0||!own('grudge')||k<.1)return 1;p.grudge=0;boom(p.x,p.y,OWN.grudgeR*(.5+.5*k),dmg()*OWN.grudgeD*k,null,'#ff5236');txt(p.x,p.y-52,'PAID BACK','#ff8a6a');g.shake=Math.max(g.shake,5+4*k);return 1+OWN.grudge*k}

// ---- Toxicologist: a poisoned monster bursts a moment after it dies, so a crowd goes off one after another ----
function toxic(e){if(!(e.pois>0&&e.poisT>0))return;const{x,y}=e,d=dmg()*OWN.toxD,n=OWN.toxN;g.timers.push({t:.13,f:()=>{if(!p.w)return;const R=OWN.toxR,pd=dmg()*.36;for(const o of near(x,y,R)){o.pois=Math.min(5,(o.pois||0)+n);o.poisT=4;o.poisD=Math.max(o.poisD||0,pd)}boom(x,y,R,d,null,'#8fdc5a')}})}

// ---- Phantom: a dodge is a moment as a ghost ----
export const dodgeP=()=>own('ghost')?OWN.dodge:.3;
export function spook(){if(!own('ghost'))return;p.spook=p.stealth=OWN.spookT;p.inv=Math.max(p.inv,OWN.spookT);ring(p.x,p.y,34,'#c9a6ff');burst(p.x,p.y,'#c9a6ff',14,130)}

// ---- Conductor: the fourth attack is for the whole room ----
export function beat(){if(!own('baton'))return;p.beat=(p.beat||0)+1;if(p.beat<OWN.batonN)return;p.beat=0;const L=g.en.filter(e=>!e.dead&&!e.under);if(!L.length)return;ring(p.x,p.y,46,'#ff7ac0');for(const e of L){g.parts.push({x:e.x,y:e.y-e.r-8,vx:0,vy:-46,t:0,life:.6,c:'#ff7ac0',r:0,txt:'♪'});hit(e,dmg()*OWN.batonD,false,.15)}}

// ---- Rockstar: whoever dances bumps into the neighbours. One bruise for each neighbour who dances, all in one hit ----
export const danceP=()=>own('rock')?OWN.dance:.15;
function mosh(dt){if((p.mosh-=dt)>0)return;p.mosh=OWN.moshT;const D=g.en.filter(e=>!e.dead&&e.stun>0);if(D.length)for(const o of g.en.slice()){if(o.dead||o.under)continue;let n=0;for(const e of D)if(e!==o&&Math.hypot(e.x-o.x,e.y-o.y)<e.r+o.r+OWN.moshR&&++n>=OWN.moshMax)break;if(n)hit(o,dmg()*OWN.moshD*n,false,.08)}}

// ---- Butcher: every kill is a bit more speed, all of it lost when the orders stop ----
export const pace=()=>own('rush')?1+OWN.rush*p.rushN:1;
// ---- Head Chef: a snack where a monster was ----
export function eat(){mend(OWN.snackHp);p.rage=Math.max(p.rage||0,OWN.snackT);sfx('heal');txt(p.x,p.y-26,'yum','#ffb347')}

// ---- Golden Goose: scrap picked up since the promotion. Spending it does not take the shine off ----
// what a stolen snack is worth to this Goose
export const snackHp=()=>GOO.snack*(own('gold')?OWN.goldSnack:1);
export const shine=()=>own('gold')?1+Math.min(OWN.goldMax,OWN.gold*p.gold):1;

// ---- Exorcist: every fourth bolt that hits rings a bell (the falling one of the third skill, but small) ----
function smallBell(e){if((p.bolts=(p.bolts||0)+1)<OWN.bellN)return;p.bolts=0;g.orbs.push({k:'bell',mini:OWN.bellS,t:.2,vx:0,vy:0,met:[],gk:1,gd:0,x:e.x,y:e.y,r:OWN.bellR,n:0,max:1,d:dmg()*OWN.bellD,ring:0})}

// what game.js tells the tricks: a basic attack hit, a monster died
export function ownHit(e){if(own('bell'))smallBell(e)}
export function ownKill(e){if(!p.w)return;if(own('toxic'))toxic(e);else if(own('rush')){p.rushN=Math.min(OWN.rushMax,p.rushN+1);p.rushT=OWN.rushT}else if(own('snack')&&!isB(e)&&Math.random()<OWN.snack)g.drops.push({x:e.x,y:e.y,k:'snack',t:0})}
// how full a trick is, for the ring at the wearer's feet: [0 to 1, colour]
export const gauge=()=>own('grudge')?[p.grudge,'#ff5236']:own('baton')?[(p.beat||0)/(OWN.batonN-1),'#ff7ac0']:own('bell')?[(p.bolts||0)/(OWN.bellN-1),'#ffe27a']:own('rush')?[p.rushN/OWN.rushMax,'#ff8a3d']:own('gold')?[Math.min(1,OWN.gold*p.gold/OWN.goldMax),'#ffd23d']:null;

// every frame of play
export function ownTick(dt){if(p.spook>0)p.spook-=dt;if(p.rushT>0&&(p.rushT-=dt)<=0)p.rushN=0;if(own('rock'))mosh(dt);if(own('gold')&&g.scrap>p.scr)p.gold+=g.scrap-p.scr;p.scr=g.scrap;if(p.clang>0)p.clang-=dt;if(p.clkT>0)p.clkT-=dt;for(const e of g.en)if(e.clk>0)e.clk-=dt;if(own('time')&&(p.clk-=dt)<=0)stopTime();
 if(own('grace'))grace();
 if(own('babies')){const L=g.allies.filter(a=>a.baby);for(let i=0;i<OWN.babies;i++)if(!L.some(a=>a.i===i)){g.allies.push({k:'goose',baby:1,i,x:p.x+(i-1)*16,y:p.y+14,t:1e9,cd:.3*i,walk:0,face:1});burst(p.x+(i-1)*16,p.y+14,'#ffe27a',5,70)}}}
// a new wearer: goslings go home, and nothing is left over from the last one
export function ownReset(){p.shield=0;p.flag=p.zip=0;p.clang=0;p.spill=0;p.run=0;p.clk=2;p.clkT=0;p.aim=0;p.grudge=p.spook=p.beat=p.mosh=p.rushN=p.rushT=p.gold=p.bolts=0;p.scr=g.scrap;g.allies=g.allies.filter(a=>!a.baby)}
// ---- Twig: how much faster the bow reloads right now ----
export const haste=()=>(own('run')?1+OWN.run*p.run:1)*pace();
// ---- Sharpshooter: how much harder an arrow hits after standing still ----
export const steady=()=>own('still')?1+OWN.aim*p.aim:1;

// ---- Promotions: clear a floor alive (floorDone sets p.earned), then pick one of two. It is gone when the wearer dies ----
export const promoReady=()=>!!(p.w&&p.earned&&!p.pro&&!g.noPromo&&PROMO[p.w.cls]);
export function promote(i){const o=promoReady()&&PROMO[p.w.cls][i];if(!o)return false;p.pro=o;(g.ttl=g.ttl||{})[p.w.n]=o.n;log(p.w.n,o.hi);voice(`${p.w.n} is a ${o.n} now. The pay is the same.`);return true}
export const demote=()=>{p.pro=null;p.earned=false};
// what to call somebody: the advanced class if they made it that far this run
export const titleOf=w=>g.ttl&&g.ttl[w.n]||w.c;
