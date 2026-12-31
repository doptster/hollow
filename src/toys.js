// Toys: things in the room you use on purpose. A trial: the public game has none of it unless `toys` is switched on in WILD
// (g.toys is then a list; everywhere else it is undefined and nothing in here runs).
//   kegs     with ice, slime or honey inside
//   lamp     a chandelier on a rope: run into the rope and it falls, then burns for a while
//   lever    run into it and the trapdoors (or spikes) it belongs to go off
//   cart     a mine cart: step in, and it races along its rails and flattens what is in the way
//   mover    the Removal Troll, a big monster that throws kegs, and that you can wear
//   MIX      named combos, for using two of them on the same monsters
// The rules live here; pictures are in r3d/toys3d.js (3D) and toys2d.js (2D).
import {sfx} from './audio.js';
import {isB} from './data.js';
import {COLS,ROWS,T,hold,open,roomy,sees,wake} from './big.js';
import {D,burst,dmg,g,hit,hurt,p,say,spawn,txt,voice} from './game.js';
import {flames} from './gems.js';
import {X0,X1,Y0,Y1,clamp,pick,rnd,shuffle,store} from './state.js';
import {RX,base,blast,by,drop,shove,struck,wild} from './wild.js';

// every number a player could feel
export const TX={iceR:88,iceD:1.5,ice:2.6,gooR:70,gooT:5,gooHold:3.2,gooPace:.62,honeyR:74,honey:5.5,honeyFar:240,bite:.7,biteCd:.55,
 lampR:64,lampD:6,lampFall:.45,lampBurn:5,lampYou:14,lampB:.6,
 creak:.35,door:2.4,spikeT:.9,spikeD:4,leverCd:8,doorLead:.2,
 cartV:400,cartA:620,cartD:4,cartR:20,cartKick:560,cartCool:2.5,
 lobT:.85,lobR:58,lobD:2,lobYou:1.15,throwD:4,throwR:82,reach:330,
 pay:[12,4],ult:10,shatter:1};
export const INS={ice:{n:'Ice keg',c:'#9be7ff',d:'Freezes everybody near it'},slime:{n:'Slime keg',c:'#8ae06a',d:'Glues everybody near it to the floor'},honey:{n:'Honey keg',c:'#ffc23d',d:'Whoever gets covered is chased and bitten by the others'}};
export const insides=()=>{const r=Math.random();return r<.44?'':r<.64?'ice':r<.82?'slime':'honey'};
export const kegR=o=>o.in==='ice'?TX.iceR:o.in==='slime'?TX.gooR:o.in==='honey'?TX.honeyR:RX.kegR;
// need: how many monsters it takes
export const MIX={
 rocks:{n:'ON THE ROCKS',d:'Drop a pillar or a chandelier on frozen monsters',need:2},
 cubes:{n:'ICE CUBES',d:'Blow up frozen monsters',need:3},
 freight:{n:'COLD FREIGHT',d:'Ride the cart through frozen monsters',need:2},
 cold:{n:'COLD DROP',d:'Open a trapdoor under frozen monsters',need:2},
 fondue:{n:'FONDUE',d:'Set fire to monsters stuck in slime',need:2},
 sticky:{n:'STICKY ENDING',d:'Open a trapdoor under monsters stuck in slime',need:2},
 bumps:{n:'SPEED BUMPS',d:'Ride the cart through monsters stuck in slime',need:2},
 roast:{n:'HONEY ROAST',d:'Set fire to monsters covered in honey, or blow them up',need:2},
 bees:{n:'BEE LINE',d:'Open a trapdoor under monsters that chase honey',need:2},
 group:{n:'GROUP BOOKING',d:'Catch four monsters with one lever',need:4},
 bright:{n:'BRIGHT IDEA',d:'Drop a chandelier on five monsters',need:5},
 domino:{n:'DOMINOES',d:'Knock one pillar over with another',need:1},
 express:{n:'EXPRESS DELIVERY',d:'Beat six monsters in one cart ride',need:6}};
const live=e=>!e.dead&&!e.under,near=(x,y,r)=>g.en.filter(e=>live(e)&&Math.hypot(e.x-x,e.y-y)<r+e.r),count=k=>{const n=g.toyN||(g.toyN={});n[k]=(n[k]||0)+1};
const icy=e=>e.frz>0,stuck=e=>e.goo>g.t,sweet_=e=>e.honey>g.t;

// ---------------------------------------------------------------- combos
const RULES={pillar:[[icy,'rocks']],lamp:[[icy,'rocks'],[stuck,'fondue'],[sweet_,'roast'],[()=>1,'bright']],blast:[[icy,'cubes'],[stuck,'fondue'],[sweet_,'roast']],trap:[[icy,'cold'],[stuck,'sticky'],[sweet_,'bees'],[()=>1,'group']],cart:[[icy,'freight'],[stuck,'bumps']]};
// called with the monsters that are about to be hit; frozen ones shatter: they take half as much again
export function mix(src,L,x,y){if(!g.toys)return;for(const e of L)if(icy(e)&&src!=='trap')e.vuln=Math.max(e.vuln||0,.15);for(const[f,id]of RULES[src]){const n=L.filter(f).length;if(n>=MIX[id].need){pay(id,x,y);break}}
 // fire and slime do not go together
 if(src==='lamp'||src==='blast')for(const o of g.toys)if(o.k==='goo'&&!o.dead&&Math.hypot(o.x-x,o.y-y)<o.r+60){o.dead=1;flames(o.x,o.y,o.r,3);burst(o.x,o.y,'#ff8a3d',20,150)}}
export function pay(id,x,y){const M=MIX[id],R=g.mixes||(g.mixes={}),L=g.mixAt||(g.mixAt={});if(g.t-(L[id]??-9)<4)return;L[id]=g.t;const first=!R[id];R[id]=(R[id]||0)+1;count('mix');const F=g.choose?store.mixes||(store.mixes={}):null,fresh=F&&!F[id];if(F)F[id]=1;
 const n=TX.pay[first?0:1];for(let i=0;i<n;i++){const d={x:clamp(x+rnd(-34,34),X0+10,X1-10),y:clamp(y+rnd(-28,28),Y0+10,Y1-10),k:'coin',v:1,t:0};if(g.big)hold(d,4);g.drops.push(d)}
 if(p.w&&!p.w.beast&&!(g.ulock>0))g.ult=Math.min(100,g.ult+TX.ult);sfx('wish');g.shake=Math.max(g.shake,6);g.cheer={t:1.9,text:M.n,sub:fresh?`New combo! ${Object.keys(F).filter(k=>MIX[k]).length} of ${Object.keys(MIX).length} found`:`+${n} scrap`,mix:id}}

// ---------------------------------------------------------------- kegs
export function popKeg(o){const{x,y}=o;count(o.in);if(o.in==='ice'){const L=near(x,y,TX.iceR);blast(x,y,TX.iceR*.8,base()*TX.iceD,{self:o,c:'#9be7ff',kick:110});for(const e of L)if(!e.dead)e.frz=Math.max(e.frz||0,isB(e)?.5:TX.ice);burst(x,y,'#e8fbff',26,190);g.flash={t:.15,c:'#9be7ff'}}
 else if(o.in==='slime'){blast(x,y,TX.gooR*.8,base()*1.2,{self:o,c:'#8ae06a',kick:60});burst(x,y,'#7bd35a',30,210);g.toys.push({k:'goo',x,y,r:TX.gooR,t:0})}
 else{const L=near(x,y,TX.honeyR);blast(x,y,TX.honeyR*.7,base()*.8,{self:o,c:'#ffc23d',kick:60});burst(x,y,'#ffc23d',30,200);let n=0;for(const e of L)if(!e.dead&&!isB(e)){e.honey=g.t+TX.honey;n++}if(n){g.honey=g.t+TX.honey;voice(pick(['They smell delicious.','Dinner is served. It is each other.','Sticky, sweet, doomed.']))}}}
// the nearest monster covered in honey, for one that can smell it
export function sweet(e){if(!(g.honey>g.t)||isB(e)||e.lead)return null;let b=null,bd=TX.honeyFar;for(const o of g.en)if(o!==e&&live(o)&&o.honey>g.t){const d=Math.hypot(o.x-e.x,o.y-e.y);if(d<bd&&(!g.big||sees(e.x,e.y,o.x,o.y))){bd=d;b=o}}return b}
const nibble=dt=>{if(g.honey>g.t)for(const e of g.en.slice()){if(!live(e)||icy(e)||e.stun>0||e.root>0)continue;const o=sweet(e);if(!o||Math.hypot(o.x-e.x,o.y-e.y)>e.r+o.r+9||(e.hb=(e.hb||0)-dt)>0)continue;e.hb=TX.biteCd;e.bite=.35;by(o.x,o.y,()=>hit(o,base()*TX.bite,false,0))}};
const goo=(o,dt)=>{if((o.t+=dt)>TX.gooT){o.dead=1;return}for(const e of g.en)if(live(e)&&Math.hypot(e.x-o.x,e.y-o.y)<o.r){if(isB(e)||e.lead||e.big){e.slow=Math.max(e.slow||0,.3);continue}if((e.gooT=(e.gooT||0)+dt)>TX.gooHold)continue;e.goo=g.t+.3;e.root=Math.max(e.root||0,.12)}};
export const toyPace=()=>p.dash<=0&&g.toys.some(o=>o.k==='goo'&&Math.hypot(o.x-p.x,o.y-p.y)<o.r)?TX.gooPace:1;

// whoever still sleeps there wakes up just in time
const rouse=(x,y,r)=>{if(g.big)for(const k of g.big.packs)if(!k.up&&k.mon.some(e=>Math.hypot(e.x-x,e.y-y)<r))wake(k)};

// ---------------------------------------------------------------- chandelier
export function cut(o){if(o.st)return;o.st='fall';o.t=TX.lampFall;sfx('chain');count('lamp');rouse(o.x,o.y,TX.lampR);burst(o.ax,o.ay,'#c9a26b',8,90)}
function lamp(o,dt){if(o.st==='down'){o.t+=dt;return}if(!o.st){o.sw=(o.sw||0)+dt;if(p.w&&!p.hop&&Math.hypot(p.x-o.ax,p.y-o.ay)<21)cut(o);return}
 if((o.t-=dt)>0)return;o.st='down';o.t=0;const{x,y}=o,r=TX.lampR,L=near(x,y,r-4);g.shake=Math.max(g.shake,13);sfx('crit');sfx('kill');burst(x,y,'#ffd76a',34,240);burst(x,y,'#8b7f6a',14,130);g.rings.push({x,y,r,t:0,c:'#ffd76a'});mix('lamp',L,x,y);
 by(x,y,()=>{for(const e of L){const b=isB(e);hit(e,base()*TX.lampD*(b?TX.lampB:1),true,0);if(!e.dead){e.stun=Math.max(e.stun||0,b?.8:1.4);if(b)e.say={t:2,text:pick(['WHO hung THAT?','My good chandelier!','OW. Lights OUT.'])}}}});
 for(const q of g.props)if(!q.dead&&Math.hypot(q.x-x,q.y-y)<r+q.r-6){if(q.k==='keg')q.lit=Math.min(q.lit||9,.15);else struck(q,Math.atan2(q.y-y,q.x-x),2)}
 if(p.w&&!p.hop&&p.dash<=0&&p.inv<=0&&Math.hypot(p.x-x,p.y-y)<r-8)hurt(TX.lampYou*(1+g.floor*.1),p.x-x||1,p.y-y,'lamp');
 flames(x,y,r*.92,TX.lampBurn);if(!L.length)voice(pick(['That was antique.','And nobody was under it. Superb.','We never liked that lamp.']))}

// ---------------------------------------------------------------- levers, trapdoors and spikes
export function pull(o){if(o.cd>0||o.st)return false;o.st='creak';o.t=TX.creak;o.cd=TX.leverCd;o.on=1;sfx('lever');count('lever');for(const q of o.tr)rouse(q.x,q.y,q.r+6);return true}
function lever(o,dt){o.cd=Math.max(0,o.cd-dt);const in_=p.w&&!p.hop&&Math.hypot(p.x-o.x,p.y-o.y)<22;if(in_&&!o.in_)pull(o);o.in_=in_;if(!o.cd)o.on=0;if(!o.st)return;o.t-=dt;
 if(o.st==='creak'){if(o.t>0)return;o.st='go';o.t=o.w==='door'?TX.door:TX.spikeT;g.shake=Math.max(g.shake,7);sfx('door');const L=[...new Set(o.tr.flatMap(q=>g.en.filter(e=>live(e)&&!isB(e)&&e.type!=='bat'&&Math.hypot(e.x-q.x,e.y-q.y)<q.r)))];o.got=[];const c=o.tr.reduce((a,q)=>[a[0]+q.x/o.tr.length,a[1]+q.y/o.tr.length],[0,0]);if(L.length)mix('trap',L,...c);else if(Math.random()<.4)voice(pick(['Nobody home.','Timing. We will work on the timing.','It does work, then.']));for(const q of o.tr)burst(q.x,q.y,'#6b5a4a',10,110)}
 for(const q of o.tr){if(o.w==='door'){for(const e of g.en.slice())if(live(e)&&!isB(e)&&e.type!=='bat'&&Math.hypot(e.x-q.x,e.y-q.y)<q.r-(e.type==='mover'?8:1)){if(e.lead){if(!o.got.includes(e)){o.got.push(e);by(e.x,e.y,()=>hit(e,e.max*TX.doorLead,true,0));if(!e.dead){e.stun=.25;e.say={t:1.6,text:pick(['I am HOLDING ON.','Rude!','That is my GOOD foot!'])}}}}else drop(e,'pit')}
    for(const k of g.props)if(k.k==='keg'&&!k.dead&&Math.hypot(k.x-q.x,k.y-q.y)<q.r-6)k.dead=1;if(p.w&&!p.hop&&p.dash<=0)shove(Object.assign(p,{r:10}),q,q.r+7)}
  else{by(q.x,q.y,()=>{for(const e of g.en.slice())if(live(e)&&e.type!=='bat'&&!o.got.includes(e)&&Math.hypot(e.x-q.x,e.y-q.y)<q.r+4){o.got.push(e);hit(e,base()*TX.spikeD*(isB(e)?.5:1),false,0);if(!e.dead)e.stun=Math.max(e.stun||0,isB(e)?0:.8)}});if(p.w&&!p.hop&&!o.got.includes(p)&&Math.hypot(p.x-q.x,p.y-q.y)<q.r&&p.dash<=0&&p.inv<=0){o.got.push(p);hurt(RX.spikeYou*(1+g.floor*.1),p.x-q.x||1,p.y-q.y||1,'spikes')}}}
 if(o.t<=0){o.st=null;if(o.w==='door')sfx('hit')}}

// ---------------------------------------------------------------- the mine cart
// where the cart is after s pixels along the rails
export function railAt(C,s){s=clamp(s,0,C.len);let a=0,b=C.at.length-1;while(b-a>1){const m=a+b>>1;C.at[m]<=s?a=m:b=m}const[x,y]=C.pts[a],[u,v]=C.pts[b],k=(s-C.at[a])/(C.at[b]-C.at[a]||1);return[x+(u-x)*k,y+(v-y)*k,Math.atan2(v-y,u-x)]}
const railD=(C,x,y)=>{let b=1e9;for(let s=0;s<=C.len;s+=9){const q=railAt(C,s);b=Math.min(b,Math.hypot(q[0]-x,q[1]-y))}return b};
export const offRail=(x,y,r)=>!g.cart||railD(g.cart,x,y)>r;
// the cheapest way over the floor: long straights, away from walls and from what stands around
function rails(ax,ay,bx,by_){const m=g.big.map,N=COLS*ROWS,cost=new Int16Array(N),dir=[1,COLS,-1,-COLS],sh=(k,o)=>m[k+o]?0:1;
 for(let k=0;k<N;k++){if(!m[k])continue;const x=(k%COLS+.5)*T,y=(Math.floor(k/COLS)+.5)*T;let c=2+6*Math.min(2,sh(k,1)+sh(k,-1)+sh(k,COLS)+sh(k,-COLS))+(sh(k,COLS+1)+sh(k,COLS-1)+sh(k,-COLS+1)+sh(k,-COLS-1)?1:0);for(const o of g.props)if(o.k!=='keg'&&o.k!=='crate'&&Math.hypot(o.x-x,o.y-y)<o.r+20)c+=60;for(const o of g.big.spots)if(Math.hypot(o.x-x,o.y-y)<56)c+=60;if(Math.hypot(g.big.exit.x-x,g.big.exit.y-y)<70)c+=60;cost[k]=c}
 const id=(x,y)=>Math.floor(y/T)*COLS+Math.floor(x/T),S=id(ax,ay),E=id(bx,by_),best=new Int32Array(N*4).fill(1e9),from=new Int32Array(N*4).fill(-1),Q=[];const add=(c,s)=>(Q[c]||(Q[c]=[])).push(s);for(let d=0;d<4;d++){best[S*4+d]=0;add(0,S*4+d)}
 let end=-1;for(let c=0;c<Q.length&&end<0;c++)for(const s of Q[c]||[]){if(best[s]<c)continue;const k=s>>2,d=s&3;if(k===E){end=s;break}for(let n=0;n<4;n++){if((n+2)%4===d)continue;const q=k+dir[n];if(!m[q])continue;const v=c+cost[q]+(n===d?0:7),t=q*4+n;if(v<best[t]){best[t]=v;from[t]=s;add(v,t)}}}
 if(end<0)return null;const P=[];for(let s=end;s>=0;s=from[s]){const k=s>>2,x=(k%COLS+.5)*T,y=(Math.floor(k/COLS)+.5)*T,l=P[P.length-1];if(!l||l[0]!==x||l[1]!==y)P.push([x,y])}P.reverse();if(P.length<12)return null;
 // only the corners matter; each one becomes a curve as wide as the straights on both sides allow
 const V=P.filter((q,i)=>!i||i===P.length-1||P[i-1][0]+P[i+1][0]!==q[0]*2||P[i-1][1]+P[i+1][1]!==q[1]*2),pts=[V[0]],gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),to=(a,b,r)=>{const l=gap(a,b)||1;return[a[0]+(b[0]-a[0])/l*r,a[1]+(b[1]-a[1])/l*r]};
 for(let i=1;i<V.length-1;i++){const b=V[i],r=Math.min(40,gap(V[i-1],b)/2,gap(V[i+1],b)/2),u=to(b,V[i-1],r),v=to(b,V[i+1],r);for(let j=0;j<=8;j++){const k=j/8,w=1-k;pts.push([w*w*u[0]+2*w*k*b[0]+k*k*v[0],w*w*u[1]+2*w*k*b[1]+k*k*v[1]])}}pts.push(V[V.length-1]);
 const at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,at,len:at[at.length-1]}}
function layRails(){const B=g.big,way=B.rooms.filter(q=>q.k!=='side'),n=way.length,i=n>4&&Math.random()<.4?1:0,A=way[i],Z=way[Math.min(n-1,i+(n>3?2:1))];
 const stop=q=>{let b=null,bd=1e9;for(let v=q.y+1;v<q.y+q.h-1;v++)for(let u=q.x+1;u<q.x+q.w-1;u++){const x=(u+.5)*T,y=(v+.5)*T,d=Math.hypot(x-(q.x+q.w/2)*T,y-(q.y+q.h/2)*T);if(d<bd&&Math.hypot(x-p.x,y-p.y)>58&&g.props.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+30)&&Math.hypot(x-B.exit.x,y-B.exit.y)>80&&B.spots.every(o=>Math.hypot(o.x-x,o.y-y)>60)){bd=d;b=[x,y]}}return b},a=stop(A),z=stop(Z);if(!a||!z)return;
 const R=rails(...a,...z);if(!R)return;g.cart={...R,s:0,v:0,dir:1,on:false,go:false,cool:1,n:0};g.props=g.props.filter(o=>o.k==='keg'||o.k==='crate'||railD(g.cart,o.x,o.y)>o.r+17)}
function cart(dt){const C=g.cart;C.cool=Math.max(0,C.cool-dt);let[x,y,a]=railAt(C,C.s);
 if(!C.go){if(p.w&&!p.hop&&C.cool<=0&&Math.hypot(p.x-x,p.y-y)<21){if(p.beast){if(!(g.t<(C.nag||0))){C.nag=g.t+3;txt(x,y-34,'no monsters on board','#cbb9da')}return}C.go=C.on=true;C.v=130;C.k0=g.kills;C.n++;C.ice=C.gl=0;C.sp=0;sfx('cart');count('cart');say(pick(['Is this thing SAFE?','Weeeeee!','Where are the BRAKES?','Hands inside the cart!','I want to get OFF!']))}else return}
 if(C.on&&(p.hop||!p.w||p.beast))C.on=false;
 C.v=Math.min(TX.cartV,C.v+TX.cartA*dt);C.s+=C.dir*C.v*dt;C.sp+=C.v*dt;[x,y,a]=railAt(C,C.s);if(C.dir<0)a+=Math.PI;C.a=a;
 if(C.on){p.x=x;p.y=y;p.kx=p.ky=0;p.dash=0;p.inv=Math.max(p.inv,.2);p.runA=p.face=a}if((C.rat=(C.rat||0)-dt)<=0){C.rat=.16;sfx('rail');rouse(x+Math.cos(a)*50,y+Math.sin(a)*50,60)}
 const ca=Math.cos(a),sa=Math.sin(a);by(x,y,()=>{for(const e of g.en.slice()){if(!live(e)||e.ct>g.t||Math.hypot(e.x-x,e.y-y)>TX.cartR+e.r)continue;e.ct=g.t+.6;const b=isB(e);if(icy(e)){C.ice++;e.vuln=Math.max(e.vuln||0,.15)}else if(stuck(e))C.gl++;hit(e,base()*TX.cartD*(b?.5:1),true,0);g.shake=Math.max(g.shake,5);if(!e.dead&&!b){const s=(e.x-x)*-sa+(e.y-y)*ca<0?-1:1;e.kx=(ca*.8-sa*s)*TX.cartKick;e.ky=(sa*.8+ca*s)*TX.cartKick;e.stun=Math.max(e.stun||0,.3)}}});
 if(C.ice>=MIX.freight.need){C.ice=-99;pay('freight',x,y)}if(C.gl>=MIX.bumps.need){C.gl=-99;pay('bumps',x,y)}if(C.k0!==null&&g.kills-C.k0>=MIX.express.need){C.k0=null;pay('express',x,y)}
 for(const o of g.props)if(!o.dead&&Math.hypot(o.x-x,o.y-y)<TX.cartR+o.r){if(o.k==='keg'){o.h=0;o.lit=Math.min(o.lit??9,.02)}else struck(o,a,3)}
 if(C.dir>0?C.s>=C.len:C.s<=0){C.s=C.dir>0?C.len:0;C.dir*=-1;C.go=false;C.v=0;C.cool=TX.cartCool;g.shake=Math.max(g.shake,7);sfx('hit');burst(x,y,'#ffd76a',14,170);if(C.on){C.on=false;p.inv=Math.max(p.inv,.6);const[ex,ey]=[Math.cos(a),Math.sin(a)];p.kx=ex*330;p.ky=ey*330;if(C.n<3)voice(pick(['End of the line.','Thank you for travelling with us.','Please collect your limbs.']))}}}

// ---------------------------------------------------------------- the Removal Troll
export function moverStep(e,dt,T0,s,free){const dx=T0.x-e.x,dy=T0.y-e.y,d=Math.hypot(dx,dy)||1;
 for(const o of g.props)if((o.k==='pillar'||o.k==='crate')&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<o.r+e.r+2)struck(o,Math.atan2(o.y-e.y,o.x-e.x),3);
 if(e.mode==='wind'){if(e.mt>.3&&free){e.tx=p.x;e.ty=p.y;e.aim=Math.atan2(p.y-e.y,p.x-e.x)}if((e.mt-=dt)<=0){e.mode='walk';e.cd=rnd(3,4)/D().spd;e.bite=.35;lob(e.x,e.y,e.tx,e.ty,e.dmg)}return[0,0]}
 if((e.cd-=dt)<=0&&free&&d<290&&d>60&&!(p.hop)){e.mode='wind';e.mt=e.wt=.8;e.tx=p.x;e.ty=p.y;e.aim=Math.atan2(dy,dx);if(Math.random()<.3)e.say={t:1.2,text:pick(['FRAGILE!','This way up!','Catch!','Sign for it!'])}}
 return[dx/d*s,dy/d*s]}
const lob=(x0,y0,x,y,d,mine)=>{if(!g.toys)return;sfx('swing');g.toys.push({k:'lob',x0,y0,x,y,t:0,T:TX.lobT,r:mine?TX.throwR:TX.lobR,d,mine})};
function flying(o,dt){if((o.t+=dt)<o.T)return;o.dead=1;const L=near(o.x,o.y,o.r);mix('blast',L,o.x,o.y);blast(o.x,o.y,o.r,o.mine?o.d:base()*TX.lobD,{});if(!o.mine&&p.w&&!p.hop&&p.dash<=0&&p.inv<=0&&Math.hypot(p.x-o.x,p.y-o.y)<o.r)hurt(o.d*TX.lobYou,p.x-o.x||1,p.y-o.y,'mover')}
// wearing one: where the most monsters stand together
export function crowdAt(x,y,far,r,least=1){let b=null,bn=least-1;for(const e of g.en)if(live(e)&&Math.hypot(e.x-x,e.y-y)<far&&(!g.big||sees(x,y,e.x,e.y))){let n=0;for(const o of g.en)if(live(o)&&Math.hypot(o.x-e.x,o.y-e.y)<r)n+=isB(o)?3:1;if(n>bn){bn=n;b={x:e.x,y:e.y,n}}}return b}
export function throwKeg(){const c=crowdAt(p.x,p.y,TX.reach,TX.throwR);if(!c)return false;p.face=Math.atan2(c.y-p.y,c.x-p.x);lob(p.x,p.y,c.x,c.y,dmg()*TX.throwD,1);return true}
function heavy(){for(const o of g.props)if(!o.dead&&(o.k==='pillar'||o.k==='crate')&&Math.hypot(o.x-p.x,o.y-p.y)<o.r+15){if(o.k==='pillar')count('pillar');struck(o,Math.atan2(o.y-p.y,o.x-p.x),3)}
 by(p.x,p.y,()=>{for(const e of g.en.slice())if(live(e)&&!isB(e)&&!(e.ct>g.t)&&Math.hypot(e.x-p.x,e.y-p.y)<e.r+18){e.ct=g.t+.5;hit(e,dmg()*.6,false,1)}})}

// ---------------------------------------------------------------- a new floor
const boxes=()=>g.big?g.big.rooms.map((q,i)=>({q,i,x0:q.x*T,y0:q.y*T,x1:(q.x+q.w)*T,y1:(q.y+q.h)*T,mon:(g.big.packs.find(k=>k.room===i)||{mon:[]}).mon})).filter(b=>b.q.k==='hall'||b.q.k==='exit'):[{x0:X0,y0:Y0,x1:X1,y1:Y1,mon:[]}];
const inside=(x,y)=>g.big?open(x,y):x>X0&&x<X1&&y>Y0&&y<Y1;
const clear=(x,y,r)=>g.props.every(o=>o.k==='rubble'||Math.hypot(o.x-x,o.y-y)>o.r+r)&&g.toys.every(o=>Math.hypot(o.x-x,o.y-y)>(o.r||12)+r&&(o.k!=='lamp'||Math.hypot(o.ax-x,o.ay-y)>12+r))&&offRail(x,y,r+16)&&(!g.big||g.big.spots.every(o=>Math.hypot(o.x-x,o.y-y)>r+34)&&Math.hypot(g.big.exit.x-x,g.big.exit.y-y)>r+50)&&Math.hypot(p.x-x,p.y-y)>r+44;
// a place against a wall of the room: at the back (top) or at the sides
function onWall(b,top){const L=[];for(let x=b.x0+30;x<b.x1-29;x+=13)L.push([x,b.y0+15,0,-1]);if(!top)for(let y=b.y0+40;y<b.y1-30;y+=13)L.push([b.x0+13,y,-1,0],[b.x1-13,y,1,0]);
 return shuffle(L).find(([x,y,u,v])=>inside(x,y)&&[-1,0,1].every(k=>!inside(x+u*20+k*v*22,y+v*20+k*u*22))&&clear(x,y,16))}
const middle=b=>b.mon.length?[b.mon.reduce((a,e)=>a+e.x,0)/b.mon.length,b.mon.reduce((a,e)=>a+e.y,0)/b.mon.length]:[(b.x0+b.x1)/2,(b.y0+b.y1)/2-20];
function hangLamp(b){const w=onWall(b,1);if(!w)return;const[mx,my]=middle(b),x=clamp(mx+rnd(-20,20),b.x0+50,b.x1-50),y=clamp(my+rnd(-14,14),b.y0+66,b.y1-46);if(Math.hypot(x-w[0],y-w[1])<TX.lampR-6)return;g.toys.push({k:'lamp',x,y,ax:w[0],ay:w[1],r:0,t:0})}
function setLever(b){const w=onWall(b),kind=Math.random()<.65?'door':'spike',r=kind==='door'?33:28;if(!w)return;const o={k:'lever',x:w[0],y:w[1],r:12,w:kind,cd:0,on:0,tr:[]};g.toys.push(o);const[mx,my]=middle(b),C=[];
 for(let i=0;i<70;i++){const x=rnd(b.x0+r+12,b.x1-r-12),y=rnd(b.y0+r+12,b.y1-r-12);if(clear(x,y,r+8)&&(!g.big||roomy(x,y,r+15)))C.push([x,y,Math.hypot(x-mx,y-my)])}C.sort((a,b)=>a[2]-b[2]);
 for(const[x,y]of C){if(o.tr.length>=(kind==='door'?2:3))break;if(clear(x,y,r+8)){const q={k:'trap',x,y,r,lv:o};o.tr.push(q);g.toys.push(q)}}
 if(!o.tr.length)g.toys=g.toys.filter(q=>q!==o)}
function bigOne(){const n=g.floor<1?0:g.floor<3?1:2,L=shuffle(g.big.packs.filter(k=>k.mon.length&&g.big.rooms[k.room].k!=='side'));for(let i=0;i<n&&L[i];i++){const k=L[i],m=k.mon[0],n0=g.en.length;spawn('mover');const e=g.en.splice(n0,1)[0];if(!e)return;e.dmg*=1.2;e.x=m.x+rnd(-20,20);e.y=m.y+rnd(-20,20);hold(e,e.r+2);for(const q of g.props)if(q.k==='pit'){const l=Math.hypot(e.x-q.x,e.y-q.y)||1;if(l<q.r+e.r+4){e.x=q.x+(e.x-q.x)/l*(q.r+e.r+4);e.y=q.y+(e.y-q.y)/l*(q.r+e.r+4)}}e.pack=k;e.age=1;e.big=1;k.mon.push(e)}}
export function toysFloor(){g.toys=[];g.cart=null;g.honey=0;if(g.ride)return;const boss=!g.crowd;if(boss&&!g.big){hangLamp({x0:X0,y0:Y0,x1:X1,y1:Y1,mon:[]});return}
 if(g.big)layRails();const L=shuffle(boxes()),a=Math.random()<.5?0:1;L.forEach((b,i)=>{const two=Math.random()<.35||L.length<2;if(i%2===a||two)setLever(b);if(i%2!==a||two)hangLamp(b)});
 if(g.big&&g.room!=='elite')bigOne()}

// ---------------------------------------------------------------- told once a run, the first few runs
const HINT={lamp:['A chandelier','Run into the rope to drop it on them.'],door:['A lever','Run into it when they stand on the trapdoors.'],spike:['A lever','Run into it when they stand on the spikes.'],cart:['A mine cart','Step in. Nothing on the rails survives.'],ice:['Ice keg','Freezes everybody near it. Kick it by walking into it.'],slime:['Slime keg','Glues everybody near it to the floor.'],honey:['Honey keg','Covered monsters get bitten by the others.'],mover:['Removal Troll','Throws kegs. Wear it, and so do you.']};
function hints(dt){if((g.hintT=(g.hintT??2.5)-dt)>0||g.note||!g.choose&&!g.hintAll)return;const S=g.hinted||(g.hinted={}),H=store.toyHint||(store.toyHint={}),tell=(k,x,y,r=125)=>{if(S[k]||H[k]>2||Math.hypot(x-p.x,y-p.y)>r||g.big&&!sees(p.x,p.y,x,y))return false;S[k]=1;H[k]=(H[k]||0)+1;g.note={t:3.4,text:HINT[k][0],sub:HINT[k][1]};g.hintT=5;return true};
 for(const o of g.toys)if(o.k==='lamp'&&!o.st&&tell('lamp',o.ax,o.ay,150)||o.k==='lever'&&tell(o.w,o.x,o.y,150))return;if(g.cart&&!g.cart.go&&tell('cart',...railAt(g.cart,g.cart.s)))return;for(const o of g.props)if(o.k==='keg'&&o.in&&tell(o.in,o.x,o.y))return;for(const e of g.en)if(e.type==='mover'&&tell('mover',e.x,e.y,220))return}
export function toysTick(dt){if(g.toys.length){for(const o of g.toys.slice()){if(o.k==='goo')goo(o,dt);else if(o.k==='lamp')lamp(o,dt);else if(o.k==='lever')lever(o,dt);else if(o.k==='lob')flying(o,dt)}if(g.toys.some(o=>o.dead))g.toys=g.toys.filter(o=>!o.dead)}
 nibble(dt);if(p.beast&&p.beast.type==='mover'&&!p.hop)heavy();if(g.cart)cart(dt);if(g.mode==='play'&&p.w)hints(dt)}
// an explosion reaches ropes and levers too
export function toyBlast(x,y,r){for(const o of g.toys)if(o.k==='lamp'&&!o.st&&Math.hypot(o.ax-x,o.ay-y)<r)cut(o);else if(o.k==='lever'&&Math.hypot(o.x-x,o.y-y)<r)pull(o)}
// what is about to land, for the bot's eyes
export const falling=()=>g.toys.filter(o=>o.k==='lob'&&!o.mine||o.k==='lamp'&&o.st==='fall').map(o=>o.mk||(o.mk={k:'spot',x:o.x,y:o.y,r:o.k==='lob'?o.r:TX.lampR}));
