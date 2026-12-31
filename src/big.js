// Bigger floors: every ordinary floor is two to three screens big, with rooms, halls and dead ends. Packs of
// monsters sleep until you come close. Kill the pack at the stairs to go down; everything else is up to you: chests, wells,
// idols and trapped adventurers wait in the side rooms. Boss floors keep their usual arena.
// Rules and numbers live here; pictures are in r3d/big3d.js (3D) and at the end of this file (map and 2D).
import {sfx} from './audio.js';
import {SPECIALS,isB} from './data.js';
import {burst,g,maxHp,p,say,spawn,txt,voice} from './game.js';
import {mend} from './own.js';
import {greedTick,hail,packDown,stirs,wish,woke} from './fun.js';
import {H,W,clamp,pick,rnd,setWorld,shuffle,store} from './state.js';
import {renderSide} from './ui.js';

// one tile is 26 game pixels, which is one unit in 3D
export const T=26,COLS=41,ROWS=38,CW=13,CH=12;
// every number a player could feel
export const GX={wake:215,more:.65,bite:1.82,bite2:1.2,guard:1.35,vault:.8,chest:[9,3],special:.15,cage:.35,well:.5,rage:25,rageD:.4,see:9,grace:2.5,jog:1.5,away:360,ends:2};
const N=COLS*ROWS,at=(i,j)=>j*COLS+i,FAR=9999;
export const open=(x,y)=>{const i=Math.floor(x/T),j=Math.floor(y/T);return i>=0&&j>=0&&i<COLS&&j<ROWS&&!!g.big.map[at(i,j)]};

// ---------------------------------------------------------------- the map
const FIND={chest:{n:'Vault',s:'DEFINITELY NO CHEST'},well:{n:'Well',s:'NO DIVING'},idol:{n:'Idol',s:'DO NOT TOUCH'},cage:{n:'Cell',s:'QUIET PLEASE'}};
const JOKES=['MIND THE SLIME','NO RUNNING','THIS WAY (MAYBE)','WET FLOOR. ALWAYS.','LOST? GOOD.','STAFF ONLY','YOU WERE WARNED','NICE ARMOUR'];
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function carve(m,x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>0&&j>0&&i<COLS-1&&j<ROWS-1)m[at(i,j)]=1}
function layout(){
 // a way up from the bottom row to the top row of a 3 by 3 grid, with a few steps sideways; the first floor is a small one
 const seen=new Set(),way=[],turns=g.floor?2:1,most=g.floor?GX.ends:1;let c=ri(0,2),side=0;const go=(c,r)=>{way.push([c,r]);seen.add(c+','+r)};
 for(let r=2;r>=0;r--){go(c,r);if(r===2)continue;if(side<turns||Math.random()<.4&&turns>1){const d=c===0?1:c===2?-1:pick([-1,1]);if(r>0||side<turns){c+=d;go(c,r);side++}}}
 const rooms=way.map(([c,r],i)=>({c,r,k:i===0?'start':i===way.length-1?'exit':'hall',from:i?i-1:-1}));
 // dead ends next to the way: that is where the good things are
 const ends=shuffle([0,1,2].flatMap(c=>[0,1,2].map(r=>[c,r])).filter(([c,r])=>!seen.has(c+','+r)));let n=0;
 for(const[c,r]of ends){if(n>=most)break;const nb=rooms.map((q,i)=>[q,i]).filter(([q])=>q.k!=='exit'&&q.k!=='side'&&Math.abs(q.c-c)+Math.abs(q.r-r)===1);if(!nb.length)continue;rooms.push({c,r,k:'side',from:pick(nb)[1]});n++}
 for(const q of rooms){const small=q.k==='start'||q.k==='side';q.w=small?ri(8,9):ri(10,11);q.h=small?ri(7,8):ri(9,10);q.x=1+q.c*CW+1+ri(0,11-q.w);q.y=1+q.r*CH+1+ri(0,10-q.h)}
 const m=new Uint8Array(N);
 for(const q of rooms)carve(m,q.x,q.y,q.w,q.h);
 for(const q of rooms){if(q.from<0)continue;const a=rooms[q.from];
  if(a.r===q.r){const y0=Math.max(a.y,q.y),y1=Math.min(a.y+a.h,q.y+q.h),y=y0+Math.floor((y1-y0-4)/2),[l,r]=a.x<q.x?[a,q]:[q,a];carve(m,l.x+l.w-1,y,r.x-l.x-l.w+2,4)}
  else{const x0=Math.max(a.x,q.x),x1=Math.min(a.x+a.w,q.x+q.w),x=x0+Math.floor((x1-x0-4)/2),[u,d]=a.y<q.y?[a,q]:[q,a];carve(m,x,u.y+u.h-1,4,d.y-u.y-u.h+2)}}
 return{rooms,map:m}}
const mid=q=>[(q.x+q.w/2)*T,(q.y+q.h/2)*T];
export const roomAt=(x,y)=>{const i=x/T,j=y/T;return g.big.rooms.findIndex(q=>i>=q.x&&i<q.x+q.w&&j>=q.y&&j<q.y+q.h)};

// how many steps every tile is from a point (walls in between count)
const Q=new Int16Array(N);
export function field(x,y,out=new Int16Array(N)){const m=g.big.map;out.fill(FAR);const s=at(clamp(Math.floor(x/T),0,COLS-1),clamp(Math.floor(y/T),0,ROWS-1));let a=0,b=0;Q[b++]=s;out[s]=0;
 while(a<b){const k=Q[a++],d=out[k]+1;for(const o of[1,-1,COLS,-COLS]){const q=k+o;if(q>=0&&q<N&&m[q]&&out[q]>d){out[q]=d;Q[b++]=q}}}return out}
export const steps=(F,x,y)=>{const i=Math.floor(x/T),j=Math.floor(y/T);return i<0||j<0||i>=COLS||j>=ROWS?FAR:F[at(i,j)]};
// the direction that leads down a field; corners are not cut
export function downhill(F,x,y){const i=clamp(Math.floor(x/T),1,COLS-2),j=clamp(Math.floor(y/T),1,ROWS-2),k=at(i,j),m=g.big.map;let b=F[k],bx=0,by=0;
 for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){if(!u&&!v)continue;const q=k+u+v*COLS;if(!m[q]||u&&v&&(!m[k+u]||!m[k+v*COLS]))continue;const f=F[q]+(u&&v?.4:0);if(f<b){b=f;bx=u;by=v}}
 if(!bx&&!by)return null;const dx=(i+bx+.5)*T-x,dy=(j+by+.5)*T-y,l=Math.hypot(dx,dy)||1;return[dx/l,dy/l]}
// nothing but floor between two points
export function sees(ax,ay,bx,by){const dx=bx-ax,dy=by-ay,n=Math.ceil(Math.hypot(dx,dy)/11);for(let i=1;i<n;i++)if(!open(ax+dx*i/n,ay+dy*i/n))return false;return true}

// keeps something with radius r out of the walls; returns the way it was pushed, or null
export function hold(o,r){const m=g.big.map;
 if(!open(o.x,o.y)){const i0=Math.floor(o.x/T),j0=Math.floor(o.y/T);let b=null,bd=1e9;for(let d=1;d<14&&!b;d++)for(let j=j0-d;j<=j0+d;j++)for(let i=i0-d;i<=i0+d;i++){if(i<1||j<1||i>=COLS-1||j>=ROWS-1||!m[at(i,j)])continue;const x=clamp(o.x,i*T+1,(i+1)*T-1),y=clamp(o.y,j*T+1,(j+1)*T-1),l=Math.hypot(x-o.x,y-o.y);if(l<bd){bd=l;b=[x,y]}}
  if(!b)return null;const nx=b[0]-o.x,ny=b[1]-o.y,l=Math.hypot(nx,ny)||1;[o.x,o.y]=b;push(o,r);return[nx/l,ny/l]}
 return push(o,r)}
function push(o,r){const m=g.big.map;let ax=0,ay=0;for(let k=0;k<2;k++){let hit=0;for(let j=Math.floor((o.y-r)/T);j<=Math.floor((o.y+r)/T);j++)for(let i=Math.floor((o.x-r)/T);i<=Math.floor((o.x+r)/T);i++){if(i>=0&&j>=0&&i<COLS&&j<ROWS&&m[at(i,j)])continue;
   const x=clamp(o.x,i*T,(i+1)*T),y=clamp(o.y,j*T,(j+1)*T),dx=o.x-x,dy=o.y-y,l=Math.hypot(dx,dy);if(l>=r||!l)continue;o.x+=dx/l*(r-l);o.y+=dy/l*(r-l);ax+=dx/l;ay+=dy/l;hit=1}if(!hit)break}
 const l=Math.hypot(ax,ay);return l?[ax/l,ay/l]:null}

// ---------------------------------------------------------------- a new floor
// furniture per room, measured from its middle
const SETS=[[['pit',0,-8,30],['keg',-84,-56],['keg',84,52],['crate',80,-70],['crate',-86,66]],
 [['pillar',-62,-46],['pillar',62,-46],['pillar',-62,46],['pillar',62,46],['keg',0,0],['crate',-100,0]],
 [['spikes',-56,0],['spikes',56,0],['keg',0,-64],['keg',0,64],['crate',100,-70],['crate',100,-44]],
 [['pit',-70,36,26],['pit',70,-36,26],['keg',-60,-60],['keg',60,60],['crate',0,0],['pillar',0,-74]]];
let nth=0;
export function bigFloor(mk){const B=g.big={id:++nth,...layout(),packs:[],spots:[],open:false,rage:0,quiet:0,seen:new Uint8Array(N),tile:-1,F:null,shown:0};setWorld([T,(COLS-1)*T,T,(ROWS-1)*T]);
 const types=g.spawnQ.splice(0);for(let i=0,n=types.length*GX.more;i<n;i++)types.push(pick(types));shuffle(types);const S=B.rooms[0],E=B.rooms.find(q=>q.k==='exit');
 [p.x,p.y]=mid(S);p.y+=26;p.face=-Math.PI/2;B.exit={x:(E.x+E.w/2)*T,y:(E.y+.75)*T,room:B.rooms.indexOf(E)};
 B.F=field(p.x,p.y);B.FX=field(B.exit.x,B.exit.y+T);
 // finds: a chest on every floor, then a well or an idol, and now and then somebody to rescue
 const kinds=['chest'];if(Math.random()<GX.cage&&g.pool.length)kinds.push('cage');kinds.push(...shuffle(['well','idol']));
 B.rooms.forEach((q,i)=>{q.joke=q.k==='start'?'MIND YOUR HELM':q.k==='exit'?'WAY DOWN (ISH)':pick(JOKES);if(q.k!=='side')return;const k=kinds.shift();if(!k)return;const[x,y]=mid(q),o={k,x,y:y-T*.8,room:i,t:0};q.joke=FIND[k].s;if(k==='cage')o.w=g.pool[0];o.F=field(o.x,o.y+T);B.spots.push(o)});
 // furniture
 g.props=[];let s=ri(0,3);B.rooms.forEach((q,i)=>{if(q.k==='start'||q.k==='side')return;const[x,y]=mid(q),fx=Math.random()<.5?-1:1,L=SETS[s++%4];for(const[k,dx,dy,r]of L){const o=mk(k,x+dx*fx,y+dy,r),R=k==='pit'||k==='spikes'?o.r+T*.9:o.r+3;if(q.k==='exit'&&dy<-50||![[R,0],[-R,0],[0,R],[0,-R]].every(([u,v])=>open(o.x+u,o.y+v)))continue;g.props.push(o)}});
 // the floor's monsters, split over the rooms; the stairs get the most, side rooms have guards too
 const R=B.rooms.map((q,i)=>({q,i,w:q.k==='start'?0:q.k==='exit'?GX.guard:q.k==='side'?(B.spots.some(o=>o.room===i)?GX.vault:0):1})).filter(o=>o.w),W=R.reduce((a,o)=>a+o.w,0);let left=types.length,wl=W;
 for(const o of R){const n=Math.min(left,Math.max(3,Math.round(left*o.w/wl)));left-=n;wl-=o.w;const pk={room:o.i,guard:o.q.k==='exit',mon:[],up:false};let c=null;
  for(let i=0;i<n;i++){if(i%5===0)c=place(o.q);spawn(types.pop());const e=g.en.pop();e.w/=1+GX.more;e.dmg*=(g.floor>4?GX.bite2:GX.bite);e.x=clamp(c[0]+rnd(-34,34),(o.q.x+.7)*T,(o.q.x+o.q.w-.7)*T);e.y=clamp(c[1]+rnd(-34,34),(o.q.y+.7)*T,(o.q.y+o.q.h-.7)*T);hold(e,e.r);offPit(e);e.pack=pk;e.age=1;pk.mon.push(e)}
  // nobody sleeps on top of anybody else, or over a pit they would drop into on waking
  for(let n=0;n<14;n++)for(const a of pk.mon){for(const b of pk.mon){if(a===b)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,o=a.r+b.r+5-d;if(o>0){a.x-=dx/d*o/2;a.y-=dy/d*o/2;b.x+=dx/d*o/2;b.y+=dy/d*o/2}}if(n>9||n%3===2)hold(a,a.r+4);offPit(a)}
  B.packs.push(pk)}
 g.parts=[];look()}
function offPit(e){for(const q of g.props)if(q.k==='pit'){const dx=e.x-q.x,dy=e.y-q.y,l=Math.hypot(dx,dy)||1;if(l<q.r+e.r){e.x=q.x+dx/l*(q.r+e.r);e.y=q.y+dy/l*(q.r+e.r)}}}
function place(q){for(let i=0;i<20;i++){const x=(q.x+rnd(2,q.w-2))*T,y=(q.y+rnd(2,q.h-2))*T;if(g.props.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+26)&&g.big.spots.every(o=>Math.hypot(o.x-x,o.y-y)>50))return[x,y]}return mid(q)}
// what has been seen, for the map
function look(){const B=g.big,i=Math.floor(p.x/T),j=Math.floor(p.y/T);for(let k=0;k<N;k++)if(B.F[k]<=GX.see)B.seen[k]=1;const r=roomAt(p.x,p.y);if(r>=0){const q=B.rooms[r];q.been=1;for(let v=q.y;v<q.y+q.h;v++)for(let u=q.x;u<q.x+q.w;u++)B.seen[at(u,v)]=1}B.shown++}

// ---------------------------------------------------------------- playing it
export const asleep=()=>g.big?g.big.packs.filter(k=>!k.up):[];
export function wake(k){if(k.up)return;k.up=true;woke(k);sfx('swing');k.mon.forEach((e,i)=>{e.stun=rnd(.15,.7);if(i<3)txt(e.x,e.y-e.r-20,'!','#ffd23d');g.en.push(e)});hail(k);if(k.guard)voice(pick(['They have the stairs.','Those ones look important.','That is a lot of guards for one staircase.']))}
// where a walking monster heads: the wearer if there is nothing in between, otherwise the way around
const WAY={x:0,y:0};
export function around(e){if(isB(e)||sees(e.x,e.y,p.x,p.y))return null;const d=downhill(g.big.F,e.x,e.y);if(!d)return null;WAY.x=e.x+d[0]*205;WAY.y=e.y+d[1]*205;return WAY}
// somebody who walks but gets nowhere (wedged between a keg and a wall, say) backs off to one side for a moment, then to the other
const OFF={x:0,y:0};
export function jammed(e,dt,to){if(isB(e)||e.mode!=='walk'||e.type==='acolyte'||e.type==='bat')return null;const dx=to.x-e.x,dy=to.y-e.y,d=Math.hypot(dx,dy)||1;
 if(e.jam>0){e.jam-=dt;OFF.x=e.x+(dx*Math.cos(1.9)-dy*Math.sin(1.9)*e.js)/d*205;OFF.y=e.y+(dy*Math.cos(1.9)+dx*Math.sin(1.9)*e.js)/d*205;return OFF}
 if((e.jt=(e.jt||0)+dt)<1)return null;const m=Math.hypot(e.x-(e.jx??-99),e.y-(e.jy??-99));e.jt=0;e.jx=e.x;e.jy=e.y;
 if(m<9&&Math.hypot(p.x-e.x,p.y-e.y)>(e.type==='gob'?196:64)){e.jam=.8;e.js=-(e.js||(Math.random()<.5?1:-1));e.goT=0}return null}
export function bigTick(dt){const B=g.big,i=Math.floor(p.x/T)+Math.floor(p.y/T)*COLS;
 if(!p.hop)hold(p,10);
 if(i!==B.tile){B.tile=i;field(p.x,p.y,B.F);look()}
 // walls: monsters (a hard knock against one is a slam, see knocked in wild.js), allies, shots, kegs and orbs
 for(const e of g.en){const n=e.under?null:hold(e,e.r*.85);e.wx=n?n[0]:0;e.wy=n?n[1]:0;if(n&&e.mode==='charge'&&!isB(e)&&(e.vx||0)*n[0]+(e.vy||0)*n[1]<-90){e.mode='walk';e.stun=1.2;e.cd=rnd(2.4,3.2);burst(e.x,e.y,'#c9b8a0',10,110)}}
 for(const a of g.allies){hold(a,7);if(Math.hypot(a.x-p.x,a.y-p.y)>GX.away){a.x=p.x+rnd(-20,20);a.y=p.y+rnd(-20,20);hold(a,7);burst(a.x,a.y,'#5fe3c0',6,60)}}
 for(const s of g.ps)if(!open(s.x,s.y))s.life=Math.min(s.life,0);
 g.shots=g.shots.filter(s=>open(s.x,s.y)||(burst(s.x,s.y,'#c9a26b',3,50),false));
 for(const o of g.props)if(o.roll&&hold(o,8))o.lit=0;
 for(const o of g.orbs)if(o.vx!==undefined&&!open(o.x,o.y)){const x=o.x-o.vx*dt,y=o.y-o.vy*dt;if(!open(o.x,y))o.vx*=-1;if(!open(x,o.y))o.vy*=-1;o.x=x;o.y=y;hold(o,6)}
 // sleepers wake when you walk in, or when you stand where they can see you
 B.age=(B.age||0)+dt;const r=roomAt(p.x,p.y);for(const k of B.packs)if(!k.up){const q=stirs(k);if(q===null?k.room===r&&!p.hop||B.age>GX.grace&&k.mon.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<GX.wake&&sees(p.x,p.y,e.x,e.y)):q)wake(k)}
 for(const k of B.packs)if(k.up&&!k.done&&k.mon.every(e=>e.dead||e.gone))packDown(k);
 B.quiet=g.en.length||g.under.length?0:B.quiet+dt;
 if(B.rage>0&&(B.rage-=dt)<=0)txt(p.x,p.y-40,'calm again','#cbb9da');
 for(const o of B.spots){if(o.k==='greed'){if(!o.used)greedTick(o,dt);else o.t+=dt;continue}o.t+=dt;if(!o.used&&p.w&&!p.hop&&Math.hypot(o.x-p.x,o.y+10-p.y)<34)find(o)}
 if(!B.open&&B.packs.every(k=>!k.guard||k.up&&k.mon.every(e=>e.dead||e.gone))){B.open=true;sfx('door');g.shake=Math.max(g.shake,6);const n=B.spots.filter(o=>!o.used).length;g.banner={t:3.2,text:'The stairs are open!',sub:n?`Go down, or look around: ${n===1?'one more thing':n+' more things'} to find.`:'Go down when you are ready.'};voice(pick(['After you. Well, us.','Down. It is always down.','Stairs! My old enemy.']))}}
// true once: the wearer walks down the open stairs
export function leaving(){const B=g.big;if(!B.open||!p.w||p.hop||Math.hypot(p.x-B.exit.x,p.y-B.exit.y)>30)return false;if(p.beast){if(!(g.t<(B.nag||0))){B.nag=g.t+3;txt(p.x,p.y-46,g.home?'your wearer is still back there':'not in this body','#ffb347')}return false}p.inv=9;return true}
const coins=(x,y,n)=>{for(let i=0;i<n;i++){const a=rnd(0,7),r=rnd(18,46),d={x:x+Math.cos(a)*r,y:y+16+Math.sin(a)*r*.7,k:'coin',v:1,t:0};hold(d,4);g.drops.push(d)}};
function find(o){if(o.k==='well'&&p.hp>=maxHp()&&!g.noheal){if(!(g.t<(o.nag||0))){o.nag=g.t+6;txt(o.x,o.y-34,'come back hurt','#9be7ff')}return}
 if(p.beast){if(!(g.t<(o.nag||0))){o.nag=g.t+3;txt(o.x,o.y-34,'no hands','#cbb9da')}return}
 o.used=1;o.t=0;if(o.k!=='cage')wish('find');g.found=(g.found||0)+1;g.shake=Math.max(g.shake,4);
 if(o.k==='chest'){sfx('coin');sfx('door');coins(o.x,o.y,GX.chest[0]+GX.chest[1]*g.floor);burst(o.x,o.y,'#f2c14e',30,190);const left=Object.keys(SPECIALS).filter(k=>!g.sp[k]);
  if(left.length&&Math.random()<GX.special){const k=pick(left);g.sp[k]=1;g.banner={t:3,text:SPECIALS[k].name,sub:`Found in the chest. ${SPECIALS[k].desc}`};renderSide()}else voice(pick(['Finders, keepers.','There WAS a chest.','Shiny. Ours.']))}
 else if(o.k==='well'){sfx('heal');if(g.noheal)g.ult=100;else mend(maxHp()*GX.well);burst(o.x,o.y,'#7fdcff',26,150);voice(pick(['Tastes of pennies.','Do not ask what is in it.']))}
 else if(o.k==='idol'){sfx('gary');B_rage();burst(o.x,o.y,'#ff5a4a',26,170);g.banner={t:2.4,text:'Idol of Rage',sub:`+${GX.rageD*100}% damage for ${GX.rage} seconds. Do not waste it.`}}
 else{sfx('door');const w=g.pool.shift();if(w){o.w=w;g.queue.push(w);say(pick(['You came! ...Oh. You\'re just armour.','I was only looking for the toilet!','Free! I\'ll wear anything. Anything!']),()=>({x:o.x,y:o.y-44}));g.banner={t:3,text:`${w.n} is free`,sub:'One more wearer waits in line.'};renderSide()}burst(o.x,o.y,'#5fe3c0',22,150)}}
const B_rage=()=>{g.big.rage=GX.rage};
// nobody around: the armour jogs
export const jog=()=>g.big&&g.big.quiet>.4?GX.jog:1;
export const rage=()=>g.big&&g.big.rage>0?1+GX.rageD:1;
// a place near the wearer for a keg to drop in
export function nearby(r){for(let i=0;i<30;i++){const a=rnd(0,7),d=rnd(80,170),x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if([[0,0],[r+8,0],[-r-8,0],[0,r+8],[0,-r-8]].every(([u,v])=>open(x+u,y+v))&&sees(p.x,p.y,x,y)&&g.props.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r+18))return[x,y]}return null}
// a hole must leave room to walk around it
export const roomy=(x,y,r)=>[0,1,2,3,4,5,6,7].every(i=>open(x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r));
// the way to go when nobody is around: to the stairs, along the rooms (also what the bot follows)
export const lead=()=>downhill(g.big.FX,p.x,p.y);

// ---------------------------------------------------------------- the map in the corner
let mini=null,mk0='';
export function drawMap(ctx,S){const B=g.big,k=1.75,w=Math.round(COLS*k),h=Math.round(ROWS*k),x0=8,y0=32,key=B.id+'|'+B.shown;
 if(!mini)mini=document.createElement('canvas');
 if(mk0!==key){mk0=key;mini.width=COLS*4;mini.height=ROWS*4;const c=mini.getContext('2d');for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){if(!B.map[at(i,j)]||!B.seen[at(i,j)])continue;const r=B.rooms.findIndex(q=>i>=q.x&&i<q.x+q.w&&j>=q.y&&j<q.y+q.h);c.fillStyle=r<0?'#8d7fa6':B.rooms[r].been?'#c9bfe0':'#75688c';c.fillRect(i*4,j*4,4,4)}}
 ctx.save();ctx.globalAlpha=.62;ctx.fillStyle='#140e19';ctx.beginPath();ctx.roundRect(x0-4,y0-4,w+8,h+8,7);ctx.fill();ctx.globalAlpha=.8;ctx.imageSmoothingEnabled=false;ctx.drawImage(mini,x0,y0,w,h);ctx.globalAlpha=1;
 const dot=(x,y,r,c)=>{ctx.fillStyle='#140e19';ctx.beginPath();ctx.arc(x0+x/T*k,y0+y/T*k,r+1.2,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(x0+x/T*k,y0+y/T*k,r,0,7);ctx.fill()},sn=o=>B.seen[at(Math.floor(o.x/T),Math.floor(o.y/T))];
 // the rails of the mine cart, as far as you have seen them
 if(g.cart){const C=g.cart;ctx.strokeStyle='#5a3f2c';ctx.lineWidth=1.3;ctx.beginPath();let on=0;for(const[x,y]of C.pts.flatMap((q,i)=>{const n=C.pts[i+1];return n?[0,1,2,3,4,5,6,7].map(j=>[q[0]+(n[0]-q[0])*j/8,q[1]+(n[1]-q[1])*j/8]):[q]})){if(sn({x,y})){const X=x0+x/T*k,Y=y0+y/T*k;on?ctx.lineTo(X,Y):ctx.moveTo(X,Y);on=1}else on=0}ctx.stroke();const c=C.pts[C.dir>0?0:C.pts.length-1];if(!C.go&&sn({x:c[0],y:c[1]}))dot(c[0],c[1],2.3,'#e9eef7')}
 for(const o of B.spots)if(!o.used&&sn(o))dot(o.x,o.y,2.6,{chest:'#f2c14e',well:'#7fdcff',idol:'#ff5a4a',cage:'#ff9f43',greed:'#c06bff'}[o.k]);if(B.lead&&!B.lead.dead){const e=B.lead,X=x0+e.x/T*k,Y=y0+e.y/T*k;if(sn(e)){ctx.fillStyle='#140e19';ctx.beginPath();ctx.moveTo(X-5.5,Y+4);ctx.lineTo(X-6,Y-5);ctx.lineTo(X,Y-3);ctx.lineTo(X+6,Y-5);ctx.lineTo(X+5.5,Y+4);ctx.fill();ctx.fillStyle='#ffd23d';ctx.beginPath();ctx.moveTo(X-4,Y+2.6);ctx.lineTo(X-4.4,Y-3);ctx.lineTo(X-1.8,Y-.6);ctx.lineTo(X,Y-3.8);ctx.lineTo(X+1.8,Y-.6);ctx.lineTo(X+4.4,Y-3);ctx.lineTo(X+4,Y+2.6);ctx.fill()}}
 if(sn(B.exit)||B.open){const X=x0+B.exit.x/T*k,Y=y0+B.exit.y/T*k;ctx.fillStyle='#140e19';ctx.fillRect(X-4.5,Y-3.5,9,8);ctx.fillStyle=B.open?'#7dffa0':'#ffffff';ctx.fillRect(X-3.2,Y+1,6.4,1.8);ctx.fillRect(X-3.2,Y-1,4.4,1.8);ctx.fillRect(X-3.2,Y-3,2.4,1.8)}
 for(const e of g.en)dot(e.x,e.y,1.1,'#ff6a5a');if(g.home)dot(g.home.x,g.home.y,2.2,'#ff9f43');dot(p.x,p.y,2.8,'#5fe3c0');ctx.restore()}

// once the stairs are open and out of sight, an arrow at the edge of the screen points along the way there
export function drawArrow(ctx,at){const B=g.big;if(!B.open||!p.w)return;const[ex,ey]=at(B.exit.x,B.exit.y);if(ex>16&&ex<W-16&&ey>40&&ey<H-20)return;const d=downhill(B.FX,p.x,p.y);if(!d)return;const a=Math.atan2(d[1],d[0]),k=store.reduceMotion?0:Math.sin(g.t*6)*3,[px,py]=at(p.x,p.y),x=clamp(px+Math.cos(a)*(92+k),22,W-22),y=clamp(py-14+Math.sin(a)*(92+k),60,H-40);
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-8,-12);ctx.lineTo(-3,0);ctx.lineTo(-8,12);ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle='#140e19';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#7dffa0';ctx.fill();ctx.restore()}

// ---------------------------------------------------------------- the floor in 2D (the sprites view)
let bg=null,bgId=0;
export function drawBig2D(ctx,cam){const B=g.big;if(bgId!==B.id){bgId=B.id;bg=bg||document.createElement('canvas');bg.width=COLS*T;bg.height=ROWS*T;const c=bg.getContext('2d');c.fillStyle='#0e0914';c.fillRect(0,0,bg.width,bg.height);
  for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){const o=B.map[at(i,j)],n=(i*7+j*13)%5;if(o){c.fillStyle=(i+j)%2?'#3b3148':'#41364f';c.fillRect(i*T,j*T,T-1,T-1);if(!n){c.fillStyle='rgba(0,0,0,.14)';c.fillRect(i*T+4,j*T+6,T-11,2)}}else if(j<ROWS-1&&B.map[at(i,j+1)]){c.fillStyle='#6a5d80';c.fillRect(i*T,j*T-10,T,T+10);c.fillStyle='#55496a';for(let y=0;y<3;y++)c.fillRect(i*T+(y%2?0:3),j*T-2+y*9,T-4,7)}else if(B.map[at(Math.max(0,i-1),j)]||B.map[at(Math.min(COLS-1,i+1),j)]||j&&B.map[at(i,j-1)]){c.fillStyle='#4a3f5c';c.fillRect(i*T,j*T,T,T);c.fillStyle='#5b4f70';c.fillRect(i*T+2,j*T+2,T-4,T-4)}}
  c.textAlign='center';c.font='700 15px Pixelify Sans, monospace';c.fillStyle='rgba(255,255,255,.12)';for(const q of B.rooms)c.fillText(q.joke,(q.x+q.w/2)*T,(q.y+q.h-1.2)*T)}
 ctx.fillStyle='#0e0914';ctx.fillRect(cam.x-20,cam.y-20,400,680);ctx.drawImage(bg,0,0);const X=B.exit,box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 box(X.x-24,X.y-22,48,32,'#07040c');for(let i=0;i<4;i++)box(X.x-22,X.y+4-i*7,44,5,['#8b7fa6','#6f6488','#524866','#3a3149'][i]);if(!B.open)for(let i=0;i<6;i++)box(X.x-22+i*8.4,X.y-24,3,34,'#a59fb5');
 for(const o of B.spots){if(o.k==='chest'){box(o.x-14,o.y-8,28,18,'#8a5f38');box(o.x-15,o.y-(o.used?20:13),30,8,o.used?'#5a4030':'#a8743e');box(o.x-3,o.y-5,6,7,'#f2c14e')}
  else if(o.k==='well'){ctx.fillStyle='#8b85a0';ctx.beginPath();ctx.ellipse(o.x,o.y,20,13,0,0,7);ctx.fill();ctx.fillStyle=o.used?'#3a3444':'#5fc8ee';ctx.beginPath();ctx.ellipse(o.x,o.y,14,8,0,0,7);ctx.fill()}
  else if(o.k==='idol'){box(o.x-11,o.y-26,22,36,'#6a5a68');box(o.x-7,o.y-20,4,4,o.used?'#3a3444':'#ff5a4a');box(o.x+3,o.y-20,4,4,o.used?'#3a3444':'#ff5a4a');box(o.x-6,o.y-10,12,3,'#2a2030')}
  else if(o.k==='greed'){ctx.strokeStyle=o.used?'#5a4a6a':'#c06bff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(o.x,o.y,26,18,0,0,7);ctx.stroke();box(o.x-12,o.y-38,24,20,'#8d7f9e');box(o.x-5,o.y-28,10,6,'#c9bcd6');box(o.x-8,o.y-34,3,3,o.used?'#3a3444':'#e08bff');box(o.x+5,o.y-34,3,3,o.used?'#3a3444':'#e08bff')}
  else if(!o.used)for(let i=0;i<5;i++)box(o.x-17+i*8,o.y-28,3,40,'#a59fb5')}}
