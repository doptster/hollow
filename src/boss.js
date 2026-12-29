// Boss fights. Nothing a boss does hurts by touch: every hit is a big attack that is marked on the floor first, never moves
// its mark, and leaves the boss worn out (and easier to hurt) afterwards. The rhythm is always the same:
// walk -> mark ('wind') -> strike -> worn out ('tired') -> walk until the next attack is ready.
// A mark is {k:'spot'|'lane'|'cone', x, y, a, r (spot, cone), w and len (lane), h (cone, half angle), t (seconds left), T, d (damage)}.
import {GARY,LANDLORD,isB} from './data.js';
import {D,burst,g,hurt,maxHp,p,shoot,spawn,txt} from './game.js';
import {X0,X1,Y0,Y1,angd,clamp,pick,rnd,store} from './state.js';
import {buzz,sfx} from './audio.js';
import {hurtHome,struck} from './wild.js';

// dmg: scales every attack. open, guard: how much of your damage a worn-out boss takes, and one that is still on its feet. dodge: ultimate charge for stepping out at the last moment.
export const BS={dmg:1.8,cap:{easy:.45,normal:.7,cursed:.85},side:{easy:2,normal:5,cursed:6},sideD:.75,open:1.6,guard:{gary:.5,landlord:.8},rest:.85,more:{normal:1,cursed:2},dodge:8,late:.45,cd:[.8,.4],pillar:2.6};
// A big attack never takes more than this share of the wearer's full health: there is always a mistake to spare.
export const cap=()=>BS.cap[store.diff]??BS.cap.normal;
const power=(e,k)=>Math.min(e.dmg*ATK[k].d*BS.dmg,maxHp()*cap()*ATK[k].d/1.7);
// d: damage (times the boss's own; 1.7 is the heaviest, which takes the full share), wind: seconds between the mark and the hit, rest: seconds worn out, again: extra goes below half health
export const ATK={
 chomp:{n:'Big bite',d:1.7,wind:.95,rest:1.6,again:1,fast:.68,r:64,say:['Open wide!','One bite. Just one.'],done:['Mmf. Floor.','Lid. Stuck.']},
 charge:{n:'Express delivery',d:1.6,wind:.85,rest:1.6,again:1,fast:.7,say:['Coming THROUGH!','Mind the lid!'],done:['Who put a wall there?','Ow. My hinges.']},
 lash:{n:'Taste test',d:1.4,wind:.85,rest:1.3,again:1,fast:.65,r:150,h:.72,say:['Let me taste that.','Hold still.'],done:['Bleh. Rust.','Tongue cramp.']},
 rain:{n:'Loose change',d:1.2,wind:.9,rest:1.4,again:0,r:40,say:['Keep the change!','Heads or tails?'],done:['I\'m… broke.','That was my rent.']},
 stamp:{n:'Final notice',d:1.5,wind:.95,rest:1.6,again:1,fast:.68,r:60,say:['OVERDUE!','Sign here.'],done:['My wrist…','Out of ink.']},
 notes:{n:'You have mail',d:1.1,wind:.8,rest:1.2,again:0,say:['You have mail.','Read the small print.'],done:['Paper cut!','That was my last copy.']},
 lockout:{n:'Lockout',d:1.1,wind:1.05,rest:2.2,again:0,say:['Find the door.','Locks changed!'],done:['Where are MY keys?','Which key was it…']},
 cane:{n:'Off my lawn',d:1.3,wind:.8,rest:1.3,again:0,r:118,h:1.15,say:['Step back!','Personal space!'],done:['My back…','I\'m too old for this.']},
 bailiffs:{n:'Bailiffs',d:0,wind:.8,rest:0,again:0,say:['Boys? BOYS!'],done:[]}};
const SET={gary:['chomp','charge','lash','rain'],landlord:['stamp','notes','lockout','cane','bailiffs']};
export const mad=e=>e.hp<e.max/2;
export const worn=e=>e.mode==='tired',tough=e=>isB(e)?worn(e)?BS.open:BS.guard[e.type]||1:1;

export const inMark=(z,x,y,pad=0)=>{const dx=x-z.x,dy=y-z.y,d=Math.hypot(dx,dy);if(z.k==='spot')return d<z.r+pad;if(z.k==='cone')return d<z.r+pad&&(d<14||angd(Math.atan2(dy,dx),z.a)<z.h+pad/Math.max(20,d));
 const u=dx*Math.cos(z.a)+dy*Math.sin(z.a),v=-dx*Math.sin(z.a)+dy*Math.cos(z.a);return u>-pad&&u<z.len+pad&&Math.abs(v)<z.w+pad};
const wall=(x,y,a)=>{const c=Math.cos(a),s=Math.sin(a);return Math.min(c>1e-6?(X1-x)/c:c<-1e-6?(X0-x)/c:1e9,s>1e-6?(Y1-y)/s:s<-1e-6?(Y0-y)/s:1e9)};
const mark=(e,z)=>{z.T=z.t;e.z.push(z);return z};

// below half health the floor gets busy: small marks fall around you while the big attack is on its way, a beat later than it
function side(e,x,y,t){const n=mad(e)?BS.side[store.diff]??4:0,r=30,at=[];for(let i=0;i<50&&at.length<n;i++){const a=rnd(0,Math.PI*2),R=rnd(62,128),q=[x+Math.cos(a)*R,y+Math.sin(a)*R];if(q[0]>X0+26&&q[0]<X1-26&&q[1]>Y0+30&&q[1]<Y1-24&&at.every(o=>Math.hypot(o[0]-q[0],o[1]-q[1])>r*2+14))at.push(q)}
 at.forEach((q,i)=>mark(e,{k:'spot',x:q[0],y:q[1],r,t:t+.25+i*.1,d:power(e,'chomp')*BS.sideD,small:1,[e.type==='gary'?'coin':'stamp']:1}))}
function choose(e,d){let o=SET[e.type].filter(k=>k!==e.atk);
 // the close ones only when you are close; no second call for bailiffs while the first two are still working
 o=o.filter(k=>k==='lash'?d<165:k==='cane'?d<125:k==='bailiffs'?g.en.filter(q=>q.type==='beetle').length<2:true);
 return pick(o)}
export function begin(e,k,T,again=0){const A=ATK[k],first=!again,t=first?A.wind:A.fast||A.wind,x=clamp(T.x,X0+12,X1-12),y=clamp(T.y,Y0+16,Y1-10),a=Math.atan2(y-e.y,x-e.x),d=power(e,k);
 e.atk=k;e.mode='wind';e.mt=e.wt=t;e.aim=a;e.z=(e.z||[]).filter(z=>z.small&&!z.done||z.hit>0);if(first){e.again=A.again?(mad(e)?A.again:0)+(BS.more[store.diff]||0):0;e.say={t:t+.3,text:pick(A.say)}}sfx('gary');note(e,0);if(first&&'chomp charge lash stamp cane'.includes(k))side(e,x,y,t);
 if(k==='chomp'){mark(e,{k:'spot',x,y,r:A.r,t,d});e.fx=e.x;e.fy=e.y;e.tx=clamp(x,X0+e.r,X1-e.r);e.ty=clamp(y-6,Y0+e.r,Y1-e.r)}
 else if(k==='stamp')mark(e,{k:'spot',x,y,r:A.r,t,d,stamp:1});
 else if(k==='charge')mark(e,{k:'lane',x:e.x,y:e.y,a,w:e.r+2,len:wall(e.x,e.y,a),t,d,run:1});
 else if(k==='lash'||k==='cane')mark(e,{k:'cone',x:e.x,y:e.y,a,r:A.r,h:A.h,t,d});
 else if(k==='rain'){const n=mad(e)?11:8,at=[[x,y]];for(let i=0;i<60&&at.length<n;i++){const q=[rnd(X0+34,X1-34),rnd(Math.max(Y0+34,y-190),Math.min(Y1-30,y+190))];if(at.every(o=>Math.hypot(o[0]-q[0],o[1]-q[1])>A.r*2+18))at.push(q)}
  at.forEach((q,i)=>mark(e,{k:'spot',x:q[0],y:q[1],r:A.r,t:t+i*.09,d,coin:1}));e.mt=e.wt=t+(at.length-1)*.09}
 else if(k==='notes')e.n=mad(e)?7:5;
 else if(k==='lockout'){e.cx=x;e.cy=y;/* the way out is never inside a wall or behind furniture */const g0=rnd(0,Math.PI*2);for(let i=0;i<72;i++){e.gapA=i<24?rnd(0,Math.PI*2):g0+i*Math.PI/24;const X=x+Math.cos(e.gapA)*150,Y=y+Math.sin(e.gapA)*150;if(X>X0+24&&X<X1-24&&Y>Y0+30&&Y<Y1-20&&!(g.wild&&g.props||[]).some(o=>o.k==='pillar'&&Math.hypot(o.x-X,o.y-Y)<44))break}}}

// what happened in this run's boss fights, for the tests and the balance runs: [times used, times it hit, health lost]
const note=(e,i,v=1)=>{const T=g.tally||={t:0};(T[e.atk]||=[0,0,0])[i]+=v};
const wound=(e,d,x,y)=>{const h=p.hp;e.bite=.35;e.dodged=1;hurt(d,x,y,e.type);note(e,1);note(e,2,h-p.hp)};
const open=()=>p.w&&p.dash<=0&&p.inv<=0;
function strike(e,z){z.hit=.28;const x=z.k==='cone'?z.x+Math.cos(z.a)*z.r*.6:z.x,y=z.k==='cone'?z.y+Math.sin(z.a)*z.r*.6:z.y;
 g.shake=Math.max(g.shake,z.coin||z.small?3:9);sfx(z.coin?'coin':'crit');if(!z.coin)buzz(25);burst(x,y,z.coin?'#f2c14e':z.stamp?'#c94a5a':'#ffb08a',z.coin?6:22,170);if(!z.coin)g.rings.push({x:z.x,y:z.y,r:z.r,t:0,c:z.stamp?'#ff5a6a':'#ffb347'});if(e.atk==='chomp'&&!z.small)g.decals.push({k:'crack',x:z.x,y:z.y+4,t:2});
 const dx=p.x-z.x||.1,dy=p.y-z.y;const under=inMark(z,p.x,p.y);if(under&&open())return wound(e,z.d,dx,dy);
 if(g.home&&inMark(z,g.home.x,g.home.y))hurtHome(z.d,g.home.x-z.x||.1,g.home.y-z.y);
 if(!under||p.dash>0)dodged(e,z)}
// stepping out of a mark at the last moment is worth something
function dodged(e,z){if(!p.w||e.dodged||!(g.t-(z.seen??-9)<BS.late))return;e.dodged=1;g.dodges=(g.dodges||0)+1;txt(p.x,p.y-30,'dodged!','#5fe3c0');if(!(g.ulock>0))g.ult=Math.min(100,g.ult+BS.dodge)}

function tire(e,more=0){const A=ATK[e.atk];if(e.again>0){e.again--;return'again'}e.z=e.z.filter(z=>z.hit>0||z.small&&!z.done);if(!A.rest&&!more){e.mode='walk';return}e.mode='tired';e.mt=e.wt=A.rest*BS.rest+more;if(A.done.length)e.say={t:Math.min(1.6,e.mt),text:pick(A.done)}}
// a new wearer never lands in the middle of an attack
export function calm(e){if(!isB(e))return;e.z=[];e.mode='walk';e.again=0;e.cd=Math.max(e.cd,1.3);e.cdm=Math.max(e.cdm||0,e.cd);e.air=0}

// One step of a boss. T: who it is after. Returns how fast it wants to move.
export function updBoss(e,dt,T,s){const dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1,M=mad(e);e.z||=[];e.cdm||=e.cd;let vx=0,vy=0;(g.tally||={t:0}).t+=dt;
 // out of patience at half health: friends for Gary, once
 if(M&&!e.fed){e.fed=1;if(e.type==='gary')for(let i=0;i<3;i++){spawn('slime',{x:e.x+rnd(-40,40),y:e.y+40});g.en[g.en.length-1].w=1}}
 for(const z of e.z){if(z.hit>0){z.hit-=dt;continue}if(z.done)continue;if(inMark(z,p.x,p.y))z.seen=g.t;if(z.t>0&&(z.t-=dt)<=0&&!z.run){z.done=1;strike(e,z)}}
 if(e.mode==='wind'){e.mt-=dt;
  // the leap: airborne for the last third, landing on the mark however the mark was placed
  if(e.atk==='chomp'){const k=clamp(1-e.mt/.34,0,1);e.air=Math.sin(k*Math.PI);if(k>0){e.x=e.fx+(e.tx-e.fx)*k;e.y=e.fy+(e.ty-e.fy)*k}}
  if(e.mt<=0){e.air=0;const dd=power(e,e.atk);
   if(e.atk==='charge'){e.mode='charge';e.mt=2;e.vx=Math.cos(e.aim)*470;e.vy=Math.sin(e.aim)*470;sfx('swing')}
   else{if(e.atk==='notes')for(let i=0;i<e.n;i++){const a=e.aim+(i-(e.n-1)/2)*.3;shoot(e.x,e.y,Math.cos(a),Math.sin(a),265,'paper',dd)}
    else if(e.atk==='lockout'){const N=22,R=175,v=72;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;if(angd(a,e.gapA)<.45)continue;g.shots.push({x:e.cx+Math.cos(a)*R,y:e.cy+Math.sin(a)*R,vx:-Math.cos(a)*v,vy:-Math.sin(a)*v,kind:'key',d:dd,fr:false,life:R/v-.15})}}
    else if(e.atk==='bailiffs')for(const sx of[X0+18,X1-18]){spawn('beetle');const b=g.en[g.en.length-1];b.x=sx;b.y=clamp(p.y,Y0+40,Y1-40);b.cd=.4;b.age=0}
    if(tire(e)==='again')begin(e,e.atk,T,1)}}}
 else if(e.mode==='charge'){vx=e.vx;vy=e.vy;e.mt-=dt;const z=e.z.find(z=>z.run);
  const c=Math.cos(e.aim),q=Math.sin(e.aim),side=Math.sign((p.y-e.y)*c-(p.x-e.x)*q)||1;
  if(z&&open()&&inMark(z,p.x,p.y)&&Math.hypot(p.x-e.x,p.y-e.y)<e.r+12)wound(e,z.d,-q*side,c*side);
  if(g.home&&Math.hypot(g.home.x-e.x,g.home.y-e.y)<e.r+9)hurtHome(z?z.d:e.dmg,e.vx,e.vy);
  // furniture: crates and kegs fly, a pillar comes down on his own head
  let post=null;for(const o of g.wild?g.props:[])if(!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<e.r+o.r){if(o.k==='pillar')post=o;else if(o.k==='crate'||o.k==='keg')struck(o,e.aim,2)}
  const nx=e.x+vx*dt,ny=e.y+vy*dt,hit=nx<X0+e.r||nx>X1-e.r||ny<Y0+e.r*.6||ny>Y1-e.r;
  if(post||hit||e.mt<=0){vx=vy=0;if(z){z.done=1;dodged(e,z);e.z=e.z.filter(q=>q!==z)}g.shake=Math.max(g.shake,11);sfx('crit');buzz(30);burst(e.x+Math.cos(e.aim)*e.r,e.y+Math.sin(e.aim)*e.r,'#c9b8a0',20,170);if(post){post.cool=0;struck(post,e.aim+Math.PI,9);e.again=0}if(tire(e,post?BS.pillar-1.6:0)==='again')begin(e,'charge',T,1)}}
 else if(e.mode==='tired'){e.z=e.z.filter(z=>z.hit>0||!z.done);if((e.mt-=dt)<=0){e.mode='walk';e.dodged=0;e.cd=e.cdm=BS.cd[M?1:0]/D().spd;if(Math.random()<.35)e.say={t:1.6,text:pick(e.type==='gary'?GARY:LANDLORD)}}}
 else{e.mode='walk';e.z=e.z.filter(z=>z.hit>0||!z.done);if(d>e.r+20){vx=dx/d*s;vy=dy/d*s}
  if((e.cd-=dt)<=0){e.dodged=0;begin(e,choose(e,d),T);if(!ATK[e.atk].rest)e.cd=e.cdm=.8}}
 // you cannot stand inside a boss, but bumping into one costs nothing
 const bx=p.x-e.x,by=p.y-e.y,bd=Math.hypot(bx,by)||1;if(p.w&&p.dash<=0&&!e.air&&e.mode!=='charge'&&bd<e.r+6){const n=Math.min(e.r+6-bd,150*dt);p.x=clamp(p.x+bx/bd*n,X0+10,X1-10);p.y=clamp(p.y+by/bd*n,Y0+12,Y1-10)}
 return[vx,vy]}
