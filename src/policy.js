// A tunable bot policy. Every decision the bot makes (where to move, when to cast, which card, door, shop item or
// shrine option to take) is driven by the numbers in SPEC. The trainer (tests/train/) evolves those numbers; the
// demo page (src/bot.js) plays with either the trained numbers or the hand-written BASELINE.
// Only included in the test and demo builds.
import {equip,g,maxHp,p,I,joy} from './game.js';
import {SHELF,SK,POWER_TIERS,WEARERS} from './data.js';
import {skAt} from './swap.js';
import {W,X0,X1,Y0,Y1,ov,side} from './state.js';
import {inMark} from './boss.js';
import {beast,homeLow,target} from './wild.js';
import {TX,crowdAt,falling,kegR,railAt} from './toys.js';
import {T,downhill,roomAt,sees,steps} from './big.js';

const CLASSES=['crusader','assassin','mage','necro','ranger','bard','berserker','goose','cleric'];
// [name, low, high, baseline, plain-English meaning]
export const SPEC=[
 ...CLASSES.flatMap(c=>[
  [`${c}.danger`,30,260,140,`${c}: monsters closer than this (px) push the wearer away`],
  [`${c}.approach`,0,320,320,`${c}: if the nearest monster is further than this (px), walk towards it`]]),
 ['attract',0,3,0,'how strongly it walks towards a far monster'],
 ['dodge',0,120,40,'how hard it sidesteps incoming shots'],
 ['centre',0,.6,.15,'how strongly it drifts back to the middle of the room'],
 ['ultMin',1,8,3,'fire the ultimate when at least this many monsters are alive'],
 ...CLASSES.flatMap(c=>[0,1,2].map(i=>[`${c}.skill${i+1}`,0,320,160,`${c}: cast skill ${i+1} when a monster is within this (px)`])),
 ['loot.weapon',-2,2,0,'preference for the Weapon card'],['loot.helm',-2,2,0,'preference for helm cards'],
 ['loot.chest',-2,2,0,'preference for chest cards'],['loot.boots',-2,2,0,'preference for boots cards'],
 ['loot.special',-2,2,0,'preference for special pieces'],['loot.heal',-2,2,-2,'preference for the heal card'],
 ['loot.healBelow',0,1,0,'take the heal card when HP is below this fraction'],
 ['loot.attack',-2,2,0,'preference for attack upgrades (Quick Hands, Keen Edge, Heavy Hitter)'],['loot.skill',-2,2,0,'preference for skill upgrades'],['loot.combo',-2,2,1,'preference for combo cards'],
 ['loot.gem',-2,2,1.2,'preference for skill gem cards (your path)'],
 ['loot.ult',-2,2,0,'preference for ultimate upgrades'],['loot.legendary',-2,2,1.5,'preference for Legendary cards'],['loot.rare',-2,2,.5,'extra preference for Rare cards'],
 ['mini.dmg',-2,2,0,'Absorb level-up: preference for dmg'],['mini.haste',-2,2,0,'Absorb level-up: preference for haste'],['mini.crit',-2,2,0,'Absorb level-up: preference for crit'],['mini.hp',-2,2,0,'Absorb level-up: preference for hp'],['mini.speed',-2,2,0,'Absorb level-up: preference for speed'],['mini.skd',-2,2,0,'Absorb level-up: preference for skd'],['mini.cdr',-2,2,0,'Absorb level-up: preference for cdr'],['mini.ultc',-2,2,0,'Absorb level-up: preference for ultc'],['mini.regen',-2,2,0,'Absorb level-up: preference for regen'],['mini.magnet',-2,2,0,'Absorb level-up: preference for magnet'],
 ['door.fight',-2,2,0,'preference for Fight doors'],['door.elite',-2,2,0,'preference for Elite doors'],
 ['door.shop',-2,2,0,'preference for Shop doors'],['door.shrine',-2,2,0,'preference for Shrine doors'],
 ['shop.heartBelow',0,1,0,'buy the full heal when HP is below this fraction'],
 ['shop.bandageBelow',0,1,0,'buy a bandage when HP is below this fraction'],
 ['shop.hireBelow',0,6,0,'hire a wearer when fewer than this many are waiting'],
 ['shrine.feed',-1,1,.5,'above 0: feed the shrine (free upgrade, +25 corruption); below 0: pray (−20 corruption, maybe a wearer)']];
export const BASELINE=Object.fromEntries(SPEC.map(s=>[s[0],s[3]]));
// The optimiser works on unbounded numbers z; each maps into its range with a sigmoid.
const sig=x=>1/(1+Math.exp(-x)),logit=y=>Math.log(y/(1-y));
export const decode=z=>Object.fromEntries(SPEC.map(([n,lo,hi],i)=>[n,lo+(hi-lo)*sig(z[i])]));
export const encode=P=>SPEC.map(([n,lo,hi])=>logit(Math.min(.999,Math.max(.001,(P[n]-lo)/(hi-lo)))));

// One frame of fighting: sets the joystick and skill/ultimate flags. Returns what it did, for the demo's captions.
// view: what the bot can see (live state by default; humanStep passes a delayed snapshot). apply=false returns intent only.
// a floor bigger than the screen: stay near the middle of the room you fight in; when nobody is around, look into the side
// rooms, nearest first, then take the stairs
function middle(){const q=g.big.rooms[roomAt(p.x,p.y)];return q?[(q.x+q.w/2)*T,(q.y+q.h/2)*T]:[p.x,p.y]}
// a shrine's wave that should have been over by now
const late=o=>o.wave&&g.t-o.wave.at>8;
// the way to somebody in another room: follow their way to you, backwards
function chase(e){let x=e.x,y=e.y;for(let i=0;i<120&&!sees(p.x,p.y,x,y);i++){const v=downhill(g.big.F,x,y);if(!v)return null;x+=v[0]*14;y+=v[1]*14}const d=Math.hypot(x-p.x,y-p.y)||1;return[(x-p.x)/d,(y-p.y)/d]}
function explore(){const B=g.big;let b=null,bd=999;for(const o of B.spots){if(o.used||o.k==='well'&&p.hp>maxHp()*.8||p.beast||o.k==='greed'&&p.hp<maxHp()*(.55+.13*o.n))continue;const d=steps(B.F,o.x,o.y+T);if(d<bd){bd=d;b=o}}
 // the last of a shrine's wave may hang back in the next room: go and get it instead of waiting on the shrine
 if(b&&late(b)){const e=b.wave.mon.find(e=>!e.dead&&!e.gone),d=e&&chase(e);if(d)return d}
 if(b&&b.k==='greed'&&Math.hypot(b.x-p.x,b.y-p.y)<16)return[0,0,1];if(b&&b.k==='greed'&&bd<3)return[(b.x-p.x)/40,(b.y-p.y)/40];if(b&&bd<3)return[(b.x-p.x)/40,(b.y+10-p.y)/40];if(!b&&Math.hypot(p.x-B.exit.x,p.y-B.exit.y)<60)return[(B.exit.x-p.x)/30,(B.exit.y-p.y)/30];return downhill(b?b.F:B.FX,p.x,p.y)}
// walking past furniture instead of into it
// no progress for a second: a few steps back and to the side, then on
const JAM={g:null,t:0,x:0,y:0,till:-1,s:1};
function unstick(vx,vy){if(JAM.g!==g.big)Object.assign(JAM,{g:g.big,t:g.t,x:p.x,y:p.y,till:-1});if(g.t<JAM.till)return[vx*-.4-vy*JAM.s,vy*-.4+vx*JAM.s];if(g.t-JAM.t>1){if(Math.hypot(p.x-JAM.x,p.y-JAM.y)<22){JAM.till=g.t+.7;JAM.s*=-1}JAM.t=g.t;JAM.x=p.x;JAM.y=p.y}return[vx,vy]}
const SIDE=new WeakMap();// which way round, kept for a while: changing sides at every step means standing still
function past(vx,vy){for(const o of g.props){if(o.k==='keg'||o.k==='rubble')continue;const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy)||1,R=o.r+24;if(d>R||vx*dx+vy*dy<0)continue;const k=SIDE.get(o),s=k&&g.t-k.t<1.5&&g.t>=k.t?k.s:Math.sign(vx*dy-vy*dx)||1;SIDE.set(o,{s,t:g.t});return[dy/d*90*s-dx/d*(R-d)*3,-dx/d*90*s-dy/d*(R-d)*3]}return[vx,vy]}
function wildSteer(out,EN,nd,go,apply){if(beast()&&!p.beast&&!p.hop&&!(p.leap>0)&&(EN.length>5||p.hp<p.w.hp*.4)&&target()){out.leap=true;if(apply)I.wantLeap=true}
 // come back when the wearer left behind is in trouble
 if(p.beast&&g.home&&homeLow()&&EN.some(e=>Math.hypot(e.x-g.home.x,e.y-g.home.y)<70)){out.leap=true;if(apply)I.wantLeap=true}
 if(g.toys&&toySteer(go))out.toy=PLAN.q&&PLAN.q.k;
 for(const o of g.props){const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy)||1;if((o.k==='pit'||o.k==='spikes')&&d<o.r+26&&!(g.big&&nd>300))go(dx/d*90,dy/d*90)}
 const E=g.ride&&g.ride.ev;if(E&&E.k==='sign'&&(E.t<1.2||E.x>p.x-30)&&E.x>p.x-40)go(0,(E.gap-p.y)*9)}
// marks on the floor: the shortest way out of the one you stand in (pad: a little further than needed)
function wayOut(z){const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy)||1,o=[];
 if(z.k==='spot')o.push([z.r+16-d,dx/d,dy/d]);
 else if(z.k==='lane'){const v=-dx*Math.sin(z.a)+dy*Math.cos(z.a),s=v<0?-1:1;for(const q of[s,-s])o.push([z.w+16-v*q,-Math.sin(z.a)*q,Math.cos(z.a)*q])}
 else{o.push([z.r+16-d,dx/d,dy/d]);const b=Math.atan2(dy,dx),v=Math.atan2(Math.sin(b-z.a),Math.cos(b-z.a));for(const q of[-1,1])o.push([Math.max(8,(z.h+.12-v*q)*d),-Math.sin(b)*q,Math.cos(b)*q])}
 // a way out that ends in a wall or in another mark is no way out
 return o.map(([l,x,y])=>{const X=p.x+x*l,Y=p.y+y*l;return[l+(X<X0+8||X>X1-8||Y<Y0+10||Y>Y1-8?120:0),x,y]}).sort((a,b)=>a[0]-b[0])[0]}
const marks=()=>g.en.flatMap(e=>(e.z||[]).filter(z=>!z.done&&!(z.hit>0))).concat(g.toys?falling():[]);
// The room toys, on purpose: walks to a lever when monsters stand on its trapdoors, to a rope when they stand under the
// chandelier, into a cart when it is surrounded, and to the far side of a keg to kick it into a crowd. One plan at a time.
const PLAN={g:null,o:null,t:0,x:0,y:0};
const LIVE=e=>!e.dead&&!e.under;
export function toyPlan(){if(p.beast||p.hop||g.cart&&g.cart.on)return null;const near=(x,y,r)=>g.en.reduce((n,e)=>n+(LIVE(e)&&Math.hypot(e.x-x,e.y-y)<r?e.lead||e.boss?2:1:0),0),B=[];const add=(v,k,o,x,y)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<210&&(!g.big||sees(p.x,p.y,x,y)))B.push({v:v-d/70,k,o,x,y})};
 for(const o of g.toys){if(o.k==='lever'&&!o.cd&&!o.in_){const n=o.tr.reduce((a,q)=>a+near(q.x,q.y,q.r+4),0);if(n>1)add(n*1.3+1,'lever',o,o.x,o.y)}else if(o.k==='lamp'&&!o.st){const n=near(o.x,o.y,TX.lampR);if(n>2)add(n,'lamp',o,o.ax,o.ay)}}
 const C=g.cart;if(C&&!C.go&&!C.cool&&g.en.length>4){const[x,y]=railAt(C,C.s);let n=0;for(let s=40;s<Math.min(C.len,420);s+=34){const[u,v]=railAt(C,C.dir>0?C.s+s:C.s-s);n+=near(u,v,26)}if(n>2||near(p.x,p.y,90)>5)add(Math.min(6,n*.7)+2.5,'cart',C,x,y)}
 for(const o of g.props)if(o.k==='keg'&&!o.roll&&!(o.h>0)&&o.lit===undefined){const c=crowdAt(o.x,o.y,250,kegR(o),2);if(!c)continue;const a=Math.atan2(c.y-o.y,c.x-o.x),bx=o.x-Math.cos(a)*30,by=o.y-Math.sin(a)*30;if(Math.hypot(c.x-o.x,c.y-o.y)<24)continue;add(c.n*.9+(o.in?1:0),'keg',{o,a},bx,by)}
 return B.sort((a,b)=>b.v-a.v)[0]||null}
// off: the bot walks past them, as before (to measure what using them on purpose is worth)
export const AIMS={toys:true};
function toySteer(go){if(!AIMS.toys)return false;if(PLAN.g!==g||g.t-PLAN.t>.25||g.t<PLAN.t){const q=toyPlan();Object.assign(PLAN,{g,t:g.t,q:q&&q.v>.8?q:null})}const q=PLAN.q;if(!q)return false;let x=q.x,y=q.y,w=170;
 if(q.k==='keg'){const{o,a}=q.o;if(o.dead||o.roll){PLAN.q=null;return false}const dx=p.x-o.x,dy=p.y-o.y,u=-(dx*Math.cos(a)+dy*Math.sin(a)),v=Math.abs(-dx*Math.sin(a)+dy*Math.cos(a));if(u>14&&v<9){x=o.x;y=o.y}else if(u<10){const s=-dx*Math.sin(a)+dy*Math.cos(a)<0?-1:1;x=o.x-Math.cos(a)*18-Math.sin(a)*s*36;y=o.y-Math.sin(a)*18+Math.cos(a)*s*36}}
 const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)||1;go(dx/d*w,dy/d*w);return true}
export function fightStep(P,view,apply=true){const out={vx:0,vy:0,threats:0,dodges:0,cast:null,ult:false,sk:[false,false,false]};if(!g||g.mode!=='play'||!p.w)return out;
 const EN=(view?view.en:g.en).filter(e=>!g.big||sees(p.x,p.y,e.x,e.y)),SH=view?view.shots:g.shots;
 const c=p.w.cls,R=P[c+'.danger'];let vx=0,vy=0,near=null,nd=1e9;
 for(const e of EN){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<nd){nd=d;near=e}if(d<R){out.threats++;vx+=dx/d*(R-d);vy+=dy/d*(R-d)}}
 if(near&&nd>P[c+'.approach']){const k=Math.min(120,nd-P[c+'.approach'])*P.attract;vx-=(p.x-near.x)/nd*k;vy-=(p.y-near.y)/nd*k}
 for(const s of SH){const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1;if(d<60){out.dodges++;vx+=-s.vy/60*P.dodge;vy+=s.vx/60*P.dodge}}
 const M=g.big?middle():side?[300,205]:[W/2,330];if(!g.big||!g.big.spots.some(late)){vx+=(M[0]-p.x)*P.centre;vy+=(M[1]-p.y)*P.centre}
 if(g.big&&nd>300){const d=explore();if(d)[vx,vy]=past(d[0]*90,d[1]*90);if(d&&d[2])vx=vy=0;else[vx,vy]=unstick(vx,vy)}
 // the trials: leap when crowded or badly hurt, stand in the gap of a low sign, keep off holes and spikes
 if(g.wild)wildSteer(out,EN,nd,(x,y)=>{vx+=x;vy+=y},apply);for(const z of view?view.z:marks())if(inMark(z,p.x,p.y,12)){const[,x,y]=wayOut(z);out.dodges++;vx=vx*.15+x*160;vy=vy*.15+y*160}
 const lk=g.en.find(e=>e.atk==='lockout'&&(e.mode==='wind'||g.shots.some(s=>s.kind==='key'&&!s.fr)));if(lk&&!view||lk&&view.lock){const x=lk.cx+Math.cos(lk.gapA)*150-p.x,y=lk.cy+Math.sin(lk.gapA)*150-p.y,q=Math.hypot(x,y)||1;if(q>14){vx=vx*.2+x/q*160;vy=vy*.2+y/q*160}}
 const l=Math.hypot(vx,vy);
 if(apply){if(l>1){joy.x=vx/l;joy.y=vy/l}else joy.x=joy.y=0}out.vx=vx;out.vy=vy;
 if(g.ult>=100&&EN.length>=Math.round(P.ultMin)){if(apply)I.wantUlt=true;out.ult=true}
 for(let i=0;i<SK[c].length;i++)if(p.scd[i]<=0&&nd<(P[`${c}.skill${i+1}`]??160)){if(apply)I.wantSk[i]=true;out.sk[i]=true;out.cast=skAt(i).n}
 return out}

// Human-like play. A person sees the game ~0.25 s late, re-steers a few times a second, steers imprecisely, misses some
// shots, looks away now and then, presses buttons a beat after deciding, and sometimes picks the "wrong" card.
// Each profile is a set of those limits; "perfect" is the raw bot (exactly the old behaviour).
export const HUMAN={
 perfect:{react:0,every:0,wobble:0,notice:1,lapses:0,lapse:[0,0],press:0,slip:0},
 expert:{react:.15,every:.10,wobble:8,notice:.95,lapses:0,lapse:[0,0],press:.06,slip:.05},
 average:{react:.25,every:.16,wobble:15,notice:.85,lapses:2,lapse:[.3,.6],press:.10,slip:.10},
 casual:{react:.35,every:.25,wobble:25,notice:.70,lapses:4,lapse:[.4,.8],press:.15,slip:.20}};
// Own RNG (seeded from the run seed) so the game's Math.random rolls are identical whatever the profile.
export function makeHuman(name='perfect',seed=1){let s=(seed^0x9E3779B9)>>>0||1;
 const rand=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 return {...HUMAN[name],name,rand,t:0,buf:[],next:0,hold:{x:0,y:0},lapseT:0,pend:[null,null,null,null],seen:new WeakMap(),last:null,state:''}}
// One frame of human-like fighting. Returns what fightStep returns, plus state ('reacting', 'looked away', '').
export function humanStep(P,H,dt=1/60){if(!H||H.name==='perfect'){const r=fightStep(P);if(H)H.last=r;return r}
 const idle={vx:0,vy:0,threats:0,dodges:0,cast:null,ult:false,sk:[false,false]};if(!g||g.mode!=='play'||!p.w){H.buf.length=0;return idle}
 H.t+=dt;
 // what the eyes take in this frame (shots this person never noticed are left out)
 const shots=[];for(const s of g.shots){let n=H.seen.get(s);if(n===undefined){n=H.rand()<H.notice;H.seen.set(s,n)}if(n)shots.push({x:s.x,y:s.y,vx:s.vx,vy:s.vy})}
 H.buf.push({t:H.t,en:g.en.map(e=>({x:e.x,y:e.y})),shots,z:marks().filter(z=>{let n=H.seen.get(z);if(n===undefined){n=H.rand()<1-(1-H.notice)*.4;H.seen.set(z,n)}return n}),lock:g.en.some(e=>e.atk==='lockout'&&e.mode==='wind')||g.shots.some(s=>s.kind==='key'&&!s.fr)});
 while(H.buf.length>1&&H.buf[1].t<=H.t-H.react)H.buf.shift();
 const view=H.buf[0].t<=H.t-H.react+1e-9?H.buf[0]:{en:[],shots:[],z:[]};
 // attention lapses: keep holding the last direction, press nothing
 if(H.lapseT>0){H.lapseT-=dt;joy.x=H.hold.x;joy.y=H.hold.y;H.state='looked away';return H.last||idle}
 if(H.lapses&&H.rand()<H.lapses/60*dt){H.lapseT=H.lapse[0]+(H.lapse[1]-H.lapse[0])*H.rand();H.pend=[null,null,null,null]}
 const r=fightStep(P,view,false);
 // steering: re-decide only every so often, with some wobble
 if(H.t>=H.next){const l=Math.hypot(r.vx,r.vy);if(l>1){const a=Math.atan2(r.vy,r.vx)+(H.rand()*2-1)*H.wobble*Math.PI/180;H.hold={x:Math.cos(a),y:Math.sin(a)}}else H.hold={x:0,y:0};
  H.next=H.t+H.every*(.7+.6*H.rand())}
 joy.x=H.hold.x;joy.y=H.hold.y;
 // buttons: pressed a beat after the moment is seen; cancelled if the moment passes
 if(r.leap&&H.rand()<.05)I.wantLeap=true;const want=[r.sk[0],r.sk[1],r.ult,r.sk[2]];let pressed=null;
 for(let i=0;i<4;i++){if(!want[i]){H.pend[i]=null;continue}if(H.pend[i]===null)H.pend[i]=H.t+H.press*(.5+H.rand());
  if(H.t>=H.pend[i]){H.pend[i]=null;if(i===2)I.wantUlt=true;else{const j=i===3?2:i;I.wantSk[j]=true;pressed=skAt(j).n}}}
 H.state=view.en.length<g.en.length?'reacting':'';H.last={...r,cast:pressed,ult:want[2]&&!H.pend[2]};return H.last}

// Menus: picks the button the policy prefers among those on screen and clicks it.
// Returns {why, key} (a caption and a category for statistics), or null if there was nothing to decide.
// gems: strengthen the path first, then add the second gem. P.path (tests only) plays towards named gems: ['fire','frost'].
const gemScore=(P,o)=>(P['loot.gem']??1.2)+(o.act==='up'?.3:o.act==='set'?.2:o.act==='help'?(P['loot.helper']??.1)+.4*o.j:o.act==='alt'?(P['loot.swapgem']??.1)+.4*o.j:-.6)+(P.path?P.path.includes(o.id)?o.id===P.path[0]?5:4:o.act==='swap'||o.act==='set'?-9:0:0);
const btns=a=>[...ov.querySelectorAll(`[data-act="${a}"]:not([disabled])`)];
export function menuStep(P,rand=Math.random,H=null){const slip=()=>H&&H.slip&&H.rand()<H.slip;if(!ov.classList.contains('on'))return null;const hpf=p.w?p.hp/(p.w.hp+g.arm.chest*50-(g.ws?g.ws.chest:0)*25):1;
 const picks=btns('pick');
 if(picks.length&&g.offers){const score=o=>(o.rar==='r'?P['loot.rare']:0)+(o.k==='gem'?gemScore(P,o):o.k==='leg'?P['loot.legendary']:o.k==='heal'?P['loot.heal']+(hpf<P['loot.healBelow']?5:0):o.k==='sp'?P['loot.special']:o.k==='atk'?P['loot.attack']:o.k==='sk'?P['loot.skill']:o.k==='combo'?P['loot.combo']:o.k==='ult'?P['loot.ult']:o.slot==='gaunt'?P['loot.weapon']:P['loot.'+o.slot]??0);
  let bi=0,bs=-1e9;g.offers.forEach((o,i)=>{const s=score(o)-i*1e-6;if(s>bs){bs=s;bi=i}});
  if(g.offers.length>1&&slip()){const rk=g.offers.map((o,i)=>[score(o)-i*1e-6,i]).sort((a,b)=>b[0]-a[0]);bi=rk[1][0]>-1e9?rk[1][1]:bi}const b=picks.find(x=>+x.dataset.i===bi)||picks[0];b.click();const o=g.offers[bi];return {why:`took "${o.title}"`,key:'loot:'+(o.k==='gem'?'gem':o.k==='leg'?'legendary':o.k==='heal'?'heal':o.k==='sp'?'special':o.k==='atk'?'attack':o.k==='sk'?'skill':o.k==='combo'?'combo':o.k==='ult'?'ult':o.slot==='gaunt'?'weapon':o.slot)}}
 const mn=btns('mini');if(mn.length){let b=mn[0],bs=-1e9;for(const x of mn){const sc=(P['mini.'+x.dataset.id]??0)-mn.indexOf(x)*1e-6;if(sc>bs){bs=sc;b=x}}if(mn.length>1&&slip())b=mn.find(x=>x!==b);b.click();return {why:'absorbed '+b.dataset.id,key:'mini:'+b.dataset.id}}
 // promotions: P.promo (tests only) names the trick to take, otherwise a coin toss
 const pr=btns('promote');if(pr.length){const b=pr.find(x=>x.dataset.id===P.promo)||pr[rand()<.5?0:1];b.click();return {why:'promoted to '+b.dataset.id,key:'promo:'+b.dataset.id}}
 const ws=btns('wearer');if(ws.length){const b=ws.length>1&&slip()?ws[1]:ws[0],w=g.queue[+b.dataset.i];b.click();return {why:`picked ${w?w.n+' the '+w.c:'a wearer'}`}}
 const go=btns('doors')[0]||btns('go')[0];if(go){go.click();return null}
 const rooms=btns('room');if(rooms.length){let best=rooms[0],bs=-1e9;for(const b of rooms){const s=(P['door.'+b.dataset.r]??0)+rand()*1e-3;if(s>bs){bs=s;best=b}}if(rooms.length>1&&slip())best=rooms.find(b=>b!==best);best.click();return {why:`chose the ${best.dataset.r} door`,key:'door:'+best.dataset.r}}
 const shop=btns('shop');if(ov.querySelector('[data-act="leave"]')){const want=id=>shop.find(b=>b.dataset.id===id);
  const q=g.queue?g.queue.length:0;let b=null,why='',key='';
  if(hpf<P['shop.heartBelow']&&want('heal')){b=want('heal');why='bought a full heal';key='shop:heart'}
  else if(hpf<P['shop.bandageBelow']&&want('band')){b=want('band');why='bought a bandage';key='shop:bandage'}
  else if(q<Math.round(P['shop.hireBelow'])&&want('hire')){b=want('hire');why='hired another wearer';key='shop:hire'}
  if(b){b.click();return {why,key}}btns('leave')[0].click();return {why:'left the shop',key:'shop:leave'}}
 const sh=btns('shrine');if(sh.length){const feed=(P['shrine.feed']>0)!==!!slip();sh.find(b=>b.dataset.c===(feed?'feed':'pray')).click();return {why:feed?'fed the shrine':'prayed at the shrine',key:feed?'shrine:feed':'shrine:pray'}}
 const r=btns('resume')[0];if(r){r.click();return null}
 return null}

// Plays one whole run headless and returns the result. Used by the trainer through the test build's window.T.
export function playRun(P,{update,newRun,store,seed,diff='normal',maxMinutes=25,human='perfect',curses={},deeper=false,workshop={},trace=false,cls=null,who=null,plain=false,noGems=false,noPromo=false,noExtra=false,sup=null,alt=null,wild=null}){const H=human==='perfect'?null:makeHuman(human,seed);
 const rnd0=Math.random;let s=seed>>>0||1;Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 try{store.diff=diff;store.manual=false;store.up={helm:0,chest:0,gaunt:0,boots:0,queue:0,cards:0,special:0,scrap:0,...workshop};store.unlocked=[];const cur0=store.curses,w0=store.wins;store.curses=curses;if(Object.keys(curses).length)store.wins=Math.max(1,w0||0);const wl0=store.wild;store.wild=wild;newRun();store.wild=wl0;store.curses=cur0;store.wins=w0;
  // cls: every wearer is a numbered copy of one class (to compare paths); who: the same with one named wearer (plain: without the trick that is theirs alone); sup, alt: start with these helper and swap gems, noExtra: never offer any; noGems: the loot piles from before the gem trial
  if(noGems)g.noGems=true;if(noPromo)g.noPromo=true;if(noExtra)g.noExtra=true;if(sup)g.sup=[sup[0]||null,sup[1]||null];if(alt)g.alt=[...alt];if(cls||who){let b=who?WEARERS.concat(SHELF).find(w=>w.n===who):WEARERS.find(w=>w.cls===cls);if(plain)b={...b,own:null};let k=0;const copy=()=>({...b,n:b.n+' '+ ++k});g.queue=g.queue.map(copy);g.pool=g.pool.map(copy);equip(copy())}
  const wearers=[];let cur=null;const note=()=>{if(p.w&&p.w!==cur){cur=p.w;wearers.push({cls:p.w.cls,from:g.floor,kills0:g.kills})}};
  let steps=0,menuGuard=0;const choices={},rw=[0];const cap=maxMinutes*3600;
  let won1=false;
  // floor on which the suit first reaches each power-look stage (total armour tiers in POWER_TIERS)
  const stageAt=[null,null,null];const stageNote=()=>{const A=g.arm,n=A.helm+A.chest+A.gaunt+A.boots;POWER_TIERS.forEach((t,i)=>{if(stageAt[i]===null&&n>=t)stageAt[i]=g.floor})};
  // trace: opt-in playstyle telemetry (where the suit stands, what it kills, what hurts it), aggregated in-page
  const GX=13,GY=23,cell=(x,y)=>Math.min(GY-1,Math.max(0,Math.floor((y-58)/24)))*GX+Math.min(GX-1,Math.max(0,Math.floor((x-24)/24)));
  const T=trace?{pos:[new Array(GX*GY).fill(0),new Array(GX*GY).fill(0)],kpos:new Array(GX*GY).fill(0),kills:{},deaths:[],dmg:{},near:new Array(16).fill(0),low:0,samples:0,dist:0,ult:0,skills:{},floorT:{},clsT:{},clsK:{},clsDmg:{}}:null;
  const near=()=>{let b=null,d=1e9;for(const e of g.en)if(!e.dead&&!e.under){const k=Math.hypot(e.x-p.x,e.y-p.y)-(e.r||0);if(k<d){d=k;b=e}}return[b,d]};let lastHit='?';
  while(steps<cap&&g.mode!=='over'&&!(g.mode==='won'&&(!deeper||g.act2))){note();if(!(steps%60))stageNote();
   // deeper: after beating Gary, go on into Act II instead of escaping
   if(g.mode==='won'){won1=true;const b=document.querySelector('[data-act="act2"]');if(!b)break;b.click();continue}
   if(ov.classList.contains('on')&&g.mode!=='play'&&g.mode!=='transfer'){const m=menuStep(P,Math.random,H);if(m&&m.key){choices[m.key]=(choices[m.key]||0)+1;if(/^(loot|mini):/.test(m.key))rw.push(steps)}if(++menuGuard>50)break;continue}menuGuard=0;
   let pre=null;if(T&&g.mode==='play'&&p.w){pre={w:p.w,hp:p.hp,x:p.x,y:p.y,lost:g.lost.length,ult:g.ult,scd:p.scd?p.scd.slice():[],live:g.en.filter(e=>!e.dead&&!e.under)}}
   if(H)humanStep(P,H);else fightStep(P);update(1/60);steps++;
   if(pre){const c=pre.w.cls;T.floorT[g.floor]=(T.floorT[g.floor]||0)+1;T.clsT[c]=(T.clsT[c]||0)+1;T.dist+=Math.hypot(p.x-pre.x,p.y-pre.y)>40?0:Math.hypot(p.x-pre.x,p.y-pre.y);
    for(const e of pre.live)if(e.dead){T.kills[e.type]=(T.kills[e.type]||0)+1;T.kpos[cell(e.x,e.y)]++;T.clsK[c]=(T.clsK[c]||0)+1}
    if(p.w===pre.w&&p.hp<pre.hp){const[e,d]=near();lastHit=e&&d<50?e.type:'shot';const a=pre.hp-p.hp;T.dmg[lastHit]=(T.dmg[lastHit]||0)+a;T.clsDmg[c]=(T.clsDmg[c]||0)+a}
    if(g.lost.length>pre.lost)T.deaths.push([Math.round(pre.x),Math.round(pre.y),g.floor,c,lastHit]);
    if(pre.ult>=99&&g.ult<50)T.ult++;
    if(p.w===pre.w&&p.scd)for(let i=0;i<p.scd.length;i++)if(p.scd[i]>(pre.scd[i]||0)+.5)T.skills[c]=(T.skills[c]||0)+1;
    if(!(steps%6)){T.samples++;T.pos[g.act2?1:0][cell(p.x,p.y)]++;const[,d]=near();if(d<1e9)T.near[Math.min(15,Math.max(0,Math.floor(d/20)))]++;if(p.w&&p.hp<.25*(p.w.hp+g.arm.chest*50))T.low++}}}
  const won=won1||(g.mode==='won'&&!g.act2),won2=g.mode==='won'&&!!g.act2;wearers.forEach((w,i)=>{w.to=i<wearers.length-1?wearers[i+1].from:g.floor;w.died=i<g.lost.length;w.kills=(i<wearers.length-1?wearers[i+1].kills0:g.kills)-w.kills0;delete w.kills0});
  stageNote();return {human,gems:g.gems.filter(Boolean).map(s=>s.id+s.lv).join(' '),more:[...g.sup.filter(Boolean),...[0,1].filter(i=>g.alt[i]).map(i=>'swap'+(i+1))].join(' '),floors:g.floor,stageAt,won,won2,act2:!!g.act2,lost:g.lost.length,kills:g.kills,corr:Math.round(g.corr),minutes:+(steps/3600).toFixed(1),timeout:steps>=cap,wearers,choices,
   rewardGaps:rw.concat(steps).slice(1).map((t,i,a2)=>+((t-(i?a2[i-1]:0))/60).toFixed(1)),
   score:g.floor+(won?3:0)+(won2?3:0)-.2*g.lost.length,...(T?{trace:T}:{})}}
 finally{Math.random=rnd0}}
