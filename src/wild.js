// Two things every run has, and a trial that is off unless chosen in the test-panel build ({room:0} turns all of it off, for tests and comparisons):
//   room   powder kegs, spikes, pits and pillars, and monsters that fly when you hit them.
//   beast  Wear the monsters: the armour leaps off its wearer onto a monster and wears that for a few seconds. The wearer waits, and can be attacked.
//   toys   a trial, off in the public game: things in the room to use on purpose. Its rules are in toys.js.
//   ride   Moving Day: the phone is held sideways and the dungeon is a wagon train without walls.
// The rules live here; pictures are in r3d/wild3d.js (3D) and wild2d.js (2D).
import {opener,wish} from './fun.js';
import {buzz,sfx} from './audio.js';
import {dashTo,isB} from './data.js';
import {asleep,bigFloor,hold,nearby,roomy,sees} from './big.js';
import {I,bury,burst,dmg,g,handOver,hit,hurt,joy,keys,kill,maxHp,melee,p,pshot,say,txt,voice} from './game.js';
import {X0,X1,Y0,Y1,angd,clamp,pick,rnd,shuffle} from './state.js';
import {mend,ownReset} from './own.js';
import {renderSide} from './ui.js';
import {insides,mix,pay,popKeg,throwKeg,toyBlast,toysFloor,toysTick} from './toys.js';

export const WILD={
 room:{n:'Rooms that fight back',s:'Rooms',d:'Knock monsters into pits and walls. Run into a keg to kick it'},
 beast:{n:'Wear the monsters',s:'Monsters',d:'New green button: wear a monster, but your wearer can be attacked meanwhile'},
 big:{n:'The Deep (bigger floors)',s:'Bigger',d:'Floors two and a half times as big. Beat the pack at the gate to go down. Chests and more in the side rooms'},
 toys:{n:'Room toys',s:'Toys',d:'Ice, slime and honey kegs, chandeliers, levers, a mine cart and a troll that throws kegs. Use two on the same crowd for a combo'},
 ride:{n:'Moving Day (sideways)',s:'Sideways',d:'Hold the phone sideways. Knock monsters off the train'}};
// what every run on the public site has
export const EVERY={room:1,beast:1,big:1};
export const wild=k=>!!(g&&g.wild&&g.wild[k]);
// a first run ever starts with just the basics: monsters can be worn from its second floor on
export const beast=()=>wild('beast')&&!(g.fresh&&g.floor===0);
// every number a player could feel
export const RX={push:1.6,kick:340,fuse:1.15,kegR:78,kegD:5,kegB:.5,slam:200,slamD:.8,fall:105,bowl:190,bowlD:.5,pillarHp:3,pillarL:150,pillarD:6,spikeUp:.9,spikeCyc:3.6,spikeD:2,spikeYou:9,kegs:6,crackT:1.5,more:.4,moreRide:.35,pillarB:1,stunB:1,bossKegs:3,heart:.05,ult:1};
export const BX={time:6.5,dead:7,max:10,kill:.25,cd:20,hp:.75,first:3,hop:.34,reach:230,burstR:95,burst:2.6,burstK:.25,loose:3.4,auto:1.1,lure:1,homeD:.85,homeInv:.6};
export const VX={every:[7,10],signT:1.7,signV:540,gap:46,signD:3,signYou:13,bumpT:1.2,bump:520};
export const live=e=>!e.dead&&!e.under;const room=()=>wild('room')||wild('ride');

// ---------------------------------------------------------------- floors
// Hand-made rooms (upright field: x 24-336, y 58-616, you start at 180,586). One per floor, mirrored half of the time.
const SETS=[
 [['pit',104,250,30],['pit',256,384,30],['keg',180,190],['keg',74,420],['keg',286,250],['crate',180,330],['crate',208,340],['crate',300,480],['crate',62,140]],
 [['pillar',104,210],['pillar',256,210],['pillar',104,410],['pillar',256,410],['keg',180,310],['keg',60,310],['keg',300,310],['spikes',180,200],['spikes',180,430],['crate',50,540],['crate',310,540],['crate',180,100]],
 [['pit',180,310,46],['keg',76,210],['keg',284,210],['keg',76,430],['keg',284,430],['crate',180,150],['crate',206,160],['crate',154,160],['pillar',70,320],['pillar',290,320]],
 [['spikes',84,300],['spikes',180,300],['spikes',276,300],['pillar',132,190],['pillar',228,190],['pit',84,430,28],['pit',276,430,28],['keg',180,430],['keg',60,130],['keg',300,130],['crate',180,110]]];
const LAIR=[['pillar',84,250],['pillar',276,250],['pillar',84,450],['pillar',276,450],['keg',180,370],['keg',50,350],['keg',310,350],['crate',60,560],['crate',300,560]];
// Wagons (sideways field: x 30-690, y 84-326, you start at the back, on the left)
const DECKS=[
 [['keg',300,205],['keg',470,130],['keg',470,280],['crate',210,120],['crate',210,290],['crate',610,205]],
 [['crate',250,205],['crate',278,196],['keg',360,120],['keg',360,290],['keg',560,205],['crate',520,110],['crate',520,300]],
 [['keg',250,130],['keg',250,280],['crate',400,205],['crate',428,215],['crate',400,232],['keg',560,130],['keg',560,280]],
 [['keg',220,205],['keg',380,110],['keg',380,300],['keg',540,205],['crate',300,150],['crate',300,260],['crate',460,150],['crate',460,260]]];
const DECKB=[['keg',260,120],['keg',260,290],['keg',420,205],['crate',150,110],['crate',150,300]];
const mk=(k,x,y,r)=>({k,x,y,r:r||{keg:12,crate:13,pillar:16,spikes:24,pit:30}[k],t:0,hp:k==='pillar'?RX.pillarHp:1,vx:0,vy:0,off:rnd(0,RX.spikeCyc),s:Math.random(),...k==='keg'&&g.toys?{in:insides()}:null});
export const RIDE_NAMES=['The Luggage Wagon','The Bone Wagon','The Library Wagon','The Wagon of Mild Peril',"Gary's Private Carriage"];
export function wildFloor(){g.props=[];g.toys=wild('toys')?[]:undefined;g.wx={n:0,t:-9};g.tw=0;g.ride=null;g.keg=6;if(g.home)g.home=null;p.beast=p.hop=null;p.leap=BX.first;if(!g.wild)return;
 const boss=!g.crowd,flip=Math.random()<.5;
 // a few monsters from deeper down, so there is more to wear
 if(wild('beast')&&g.room!=='elite')for(const t of[[],['beetle'],['mole','mimic'],['beetle','acolyte']][g.floor]||[])g.spawnQ.splice(Math.floor(Math.random()*g.spawnQ.length*.6),0,t);
 // more of everybody, because the room (or a borrowed body) does part of the work
 if(!boss){const m=g.spawnQ.length*(wild('ride')?RX.moreRide:RX.more);for(let i=0;i<m;i++)g.spawnQ.splice(Math.floor(Math.random()*g.spawnQ.length),0,pick(g.spawnQ))}
 g.wN=g.spawnQ.length;g.k0=g.kills;
 if(wild('ride')){g.ride={d:0,v:1,ev:null,next:7,n:0};p.x=X0+70;p.y=(Y0+Y1)/2;p.face=0;for(const[k,x,y]of boss?DECKB:DECKS[g.floor%4])g.props.push(mk(k,x,flip?Y0+Y1-y:y))}
 else if(wild('big')&&!boss)bigFloor(mk);
 else if(wild('room'))for(const[k,x,y,r]of boss?LAIR:SETS[g.floor%4])g.props.push(mk(k,flip?X0+X1-x:x,y,r));
 if(g.toys)toysFloor();
 // a dare's grave keeps its place
 if(g.graves.length)g.props=g.props.filter(o=>g.graves.every(q=>Math.hypot(o.x-q.x,o.y-q.y)>o.r+24))}
// where a monster comes in: over the side of the wagon, or anywhere that is not a hole
export function wildSpawn(e){
 // the extra monsters share the floor's coins, hearts and ultimate charge, as in every crowd: more to hit, not more to earn
 if(g.crowd&&!isB(e))e.w=(e.w||1)/(1+(wild('ride')?RX.moreRide:RX.more));
 if(wild('ride')){if(isB(e)){e.x=X1-120;e.y=(Y0+Y1)/2;return}e.y=e.y<(Y0+Y1)/2?Y0+16:Y1-16;e.hopT=.5;return}for(const o of g.props)if(o.k==='pit')shove(e,o,o.r+e.r)}
export const shove=(e,o,n)=>{const dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);if(d>=n)return false;const u=d>.5?dx/d:1,v=d>.5?dy/d:0;e.x=clamp(o.x+u*n,X0+e.r,X1-e.r);e.y=clamp(o.y+v*n,Y0+8,Y1-8);return true};

// ---------------------------------------------------------------- what the room does to monsters
const COMBO=[[12,'THE ROOM WINS'],[8,'RAMPAGE!'],[5,'STRIKE!'],[3,'TRIPLE!'],[2,'DOUBLE!']];
// kills made by the room fill the ultimate and pay out in a row
function credit(n,x,y){if(n<=0)return;const w=g.wx,a=w.n;w.n=g.t-w.t<2.4?w.n+n:n;w.t=g.t;g.roomK=(g.roomK||0)+n;if(p.w&&!p.w.beast&&!(g.ulock>0))g.ult=Math.min(100,g.ult+RX.ult*n);
 const c=COMBO.find(c=>w.n>=c[0]);if(c&&(a<c[0]||w.n===n)){if(!(g.cheer&&g.cheer.mix))g.cheer={t:1.3,text:c[1],n:w.n};sfx('coin');for(let i=0;i<Math.min(6,w.n);i++)g.drops.push({x:clamp(x+rnd(-24,24),X0+10,X1-10),y:clamp(y+rnd(-24,24),Y0+10,Y1-10),k:'coin',v:1,t:0})}}
export const by=(x,y,f)=>{const n=g.kills;f();credit(g.kills-n,x,y)};
export const base=()=>g.lastD=p.w?dmg():g.lastD||12;
const BYE=['Wheee—','My haaat!','Tell Gary I—','I can fly!','Not agaaain!','Is that my stop?'],DOWN=['Aaaaa…','There\'s a snack down here!','Mind the gap.','I regret standing there.'];
// a monster leaves the floor: down a pit or over the side
export function drop(e,k){e.fell=k;e.fvx=e.kx;e.fvy=e.ky;by(e.x,e.y,()=>{const x=e.x,y=e.y;kill(e);for(const d of g.drops)if(d.t===0&&d.k!=='soul'&&Math.hypot(d.x-x,d.y-y)<20){const a=Math.atan2(p.y-y,p.x-x),r=k==='pit'?46:26;d.x=clamp(x+Math.cos(a)*r,X0+12,X1-12);d.y=clamp(y+Math.sin(a)*r,Y0+12,Y1-12)}});sfx('swing');if(!g.quip||g.t-g.quip>3){g.quip=g.t;g.lasts={x:e.x,y:e.y,t:1.5,text:pick(k==='pit'?DOWN:BYE),vx:k==='pit'?0:-60}}}
export function blast(x,y,r,d,o={}){burst(x,y,'#ff8a3d',22,r*3);burst(x,y,'#5a4a5e',10,r*1.6);g.rings.push({x,y,r,t:0,c:o.c||'#ffb347'});g.rings.push({x,y,r:r*.6,t:.08,c:'#fff3c4'});g.shake=Math.max(g.shake,9);sfx('kill');
 by(x,y,()=>{for(const e of g.en.slice()){const dx=e.x-x,dy=e.y-y,l=Math.hypot(dx,dy)||1;if(e.dead||e===o.skip||l>r+e.r)continue;const b=isB(e);hit(e,d*(b?RX.kegB:1),false,0);if(!e.dead&&!b){const v=(o.kick||470)*(1-.4*l/(r+e.r));e.kx=dx/l*v;e.ky=dy/l*v;if(o.stun)e.stun=Math.max(e.stun||0,o.stun)}}});
 for(const q of g.props)if(!q.dead&&q!==o.self&&Math.hypot(q.x-x,q.y-y)<r+q.r){const a=Math.atan2(q.y-y,q.x-x);if(q.k==='keg')q.lit=Math.min(q.lit||9,.12);else struck(q,a,2)}
 if(g.toys)toyBlast(x,y,r)}
const kegGo=o=>{o.dead=1;wish('keg');if(o.in)return popKeg(o);if(g.toys)mix('blast',g.en.filter(e=>live(e)&&Math.hypot(e.x-o.x,e.y-o.y)<RX.kegR+e.r),o.x,o.y);blast(o.x,o.y,RX.kegR,base()*RX.kegD,{self:o})};
// something the player did reaches a thing in the room; a is the way it is pushed
export function struck(o,a,pow=1){if(o.dead)return;
 if(o.k==='keg'){if(o.roll||o.h>0)return;o.roll=1;o.lit=RX.fuse;o.vx=Math.cos(a)*RX.kick;o.vy=Math.sin(a)*RX.kick;sfx('hit');burst(o.x,o.y,'#ffb347',6,80)}
 else if(o.k==='crate'){o.dead=1;sfx('hit');burst(o.x,o.y,'#b07a44',18,170);g.decals.push({k:'dirt',x:o.x,y:o.y+6,t:3});const n=1+(o.s<.5?1:0);for(let i=0;i<n;i++)g.drops.push({x:o.x+rnd(-9,9),y:o.y+rnd(-9,9),k:'coin',v:1,t:0});if(o.s>1-RX.heart&&!g.noheal)g.drops.push({x:o.x,y:o.y,k:'heart',t:0});
  by(o.x,o.y,()=>{for(const e of g.en.slice())if(live(e)&&Math.hypot(e.x-o.x,e.y-o.y)<44+e.r)hit(e,base()*.8,false,.6)})}
 else if(o.k==='pillar'){if(g.t<(o.cool||0))return;o.cool=g.t+.22;o.hp-=pow;o.jolt=.25;burst(o.x,o.y,'#a59fb5',7,110);sfx('hit');if(o.hp<=0){o.k='topple';o.t=.5;o.a=a;g.shake=Math.max(g.shake,5);sfx('door')}}}
function crush(o){o.k='rubble';o.t=0;const L=RX.pillarL,c=Math.cos(o.a),s=Math.sin(o.a);g.shake=Math.max(g.shake,12);sfx('crit');for(let i=1;i<7;i++)burst(clamp(o.x+c*i*L/6,X0,X1),clamp(o.y+s*i*L/6,Y0,Y1),'#a59fb5',7,120);
 const on=(q,w)=>{const dx=q.x-o.x,dy=q.y-o.y,u=dx*c+dy*s,v=Math.abs(-dx*s+dy*c);return u>-6&&u<L+8&&v<w+q.r};
 if(g.toys)mix('pillar',g.en.filter(e=>live(e)&&on(e,17)),o.x+c*60,o.y+s*60);
 by(o.x+c*60,o.y+s*60,()=>{for(const e of g.en.slice())if(live(e)&&on(e,17)){hit(e,base()*RX.pillarD*(isB(e)?RX.pillarB:1),true,0);if(!e.dead){e.stun=Math.max(e.stun||0,isB(e)?RX.stunB:1.6);if(isB(e))e.say={t:2,text:pick(['OW. My LID.','Load-bearing! That was LOAD-BEARING!','Who BUILDS like this?'])}}}});
 for(const q of g.props)if(q!==o&&!q.dead&&on(q,14)){if(q.k==='keg')q.lit=Math.min(q.lit||9,.15);else{struck(q,o.a,3);if(g.toys&&q.k==='topple')pay('domino',q.x,q.y)}}}
// melee swings and explosions reach the furniture too
export function wildMelee(ang,range,arc){for(const o of g.props)if(!o.dead&&solid(o)){const d=Math.hypot(o.x-p.x,o.y-p.y);if(d<range+o.r&&angd(Math.atan2(o.y-p.y,o.x-p.x),ang)<Math.max(arc,.6))struck(o,Math.atan2(o.y-p.y,o.x-p.x))}}
export function wildBoom(x,y,r){for(const o of g.props)if(!o.dead&&solid(o)&&Math.hypot(o.x-x,o.y-y)<r*.8+o.r)struck(o,Math.atan2(o.y-y,o.x-x))}
// a walking monster goes around what is in its way, the short way if there is one, and keeps to the side it chose
function around(e,o,n,dt){if(!shove(e,o,n))return false;const dx=(e.x-o.x)/n,dy=(e.y-o.y)/n,to=prey(e)||p,c=dx*(to.y-e.y)-dy*(to.x-e.x);if(!(g.t<(e.goT||0)))e.go=Math.abs(c)>14?Math.sign(c):Math.random()<.5?1:-1;if(g.big&&(e.wx||e.wy)&&e.go*(dx*e.wy-dy*e.wx)<-.2)e.go*=-1;/* an inner wall on that side: the other way */e.goT=g.t+.7;const v=Math.max(60,e.spd*66)*dt;e.x=clamp(e.x-dy*e.go*v,X0+e.r,X1-e.r);e.y=clamp(e.y+dx*e.go*v,Y0+8,Y1-8);
 if(e.x<=X0+e.r||e.x>=X1-e.r||e.y<=Y0+8||e.y>=Y1-8)e.go*=-1;return true}
const solid=o=>o.k==='keg'||o.k==='crate'||o.k==='pillar';
const kv=e=>Math.hypot(e.kx,e.ky);
function knocked(e,dt){if(!live(e)||isB(e))return;const v=kv(e);
 if(wild('ride')){const T=RX.fall;if(e.y<=Y0+e.r*.6+.6&&e.ky<-T||e.y>=Y1-e.r-.6&&e.ky>T||e.x<=X0+e.r+.6&&e.kx<-T||e.x>=X1-e.r-.6&&e.kx>T)return drop(e,'over')}
 else if(v>RX.slam&&g.t>(e.slamT||0)){const nx=e.x<=X0+e.r+.6&&e.kx<0?1:e.x>=X1-e.r-.6&&e.kx>0?-1:0,ny=e.y<=Y0+e.r*.6+.6&&e.ky<0?1:e.y>=Y1-e.r-.6&&e.ky>0?-1:0;
  if(g.big&&(e.wx||e.wy)&&e.kx*e.wx+e.ky*e.wy<-RX.slam*.55){const k=1.3*(e.kx*e.wx+e.ky*e.wy);slam(e,e.kx-k*e.wx,e.ky-k*e.wy)}
  else if(!g.big&&(nx||ny))slam(e,nx?-e.kx*.3:e.kx,ny?-e.ky*.3:e.ky)}
 if(e.dead)return;
 for(const o of g.props){if(o.dead)continue;const d=Math.hypot(e.x-o.x,e.y-o.y);
  if(o.k==='pit'&&!(o.open>0)){if(e.type==='bat')continue;if(d<o.r-2&&(v>RX.fall||e.mode==='charge'||d<o.r*.45))return drop(e,'pit');if(v<=RX.fall&&e.mode!=='charge')around(e,o,o.r+e.r*.5,dt)}
  else if(solid(o)&&d<o.r+e.r){if(v>RX.fall||e.mode==='charge'){if(o.k==='keg'){if(!o.lit)o.lit=.1}else struck(o,Math.atan2(e.ky||e.vy,e.kx||e.vx),2)}else if(around(e,o,o.r+e.r,dt)&&o.k==='crate'&&(o.lean=(o.lean||0)+dt)>1.2){o.dead=1;burst(o.x,o.y,'#b07a44',12,120);sfx('hit')}}}
 // bowling: a flying monster takes the next one along
 if(v>RX.bowl)for(const o of g.en)if(o!==e&&live(o)&&!isB(o)&&g.t>(o.bw||0)&&Math.hypot(o.x-e.x,o.y-e.y)<e.r+o.r+3&&Math.hypot(o.kx-e.kx,o.ky-e.ky)>RX.bowl*.8){o.bw=g.t+.5;const a=e.kx,b=e.ky;by(o.x,o.y,()=>hit(o,base()*RX.bowlD,false,0));if(!o.dead){o.kx=a*.8;o.ky=b*.8}e.kx*=.55;e.ky*=.55;break}}
function slam(e,kx,ky){e.slamT=g.t+.6;by(e.x,e.y,()=>hit(e,base()*RX.slamD,false,0));txt(e.x,e.y-e.r-18,'SLAM','#ffb347');burst(e.x,e.y,'#c9b8a0',10,130);g.shake=Math.max(g.shake,4);sfx('hit');if(!e.dead){e.stun=Math.max(e.stun||0,.6);e.kx=kx;e.ky=ky}}
function props(dt){
 for(const o of g.props){o.t+=o.k==='topple'?-dt:dt;if(o.jolt>0)o.jolt-=dt;if(o.h>0)o.h=Math.max(0,o.h-dt*3.2);
  if(o.k==='topple'){if(o.t<=0)crush(o);continue}
  if(o.k==='pit'){if(o.open>0&&(o.open-=dt)<=0){o.open=0;g.shake=Math.max(g.shake,8);sfx('door');burst(o.x,o.y,'#6b5a4a',20,150);for(const e of g.en.slice())if(live(e)&&!isB(e)&&e.type!=='bat'&&Math.hypot(e.x-o.x,e.y-o.y)<o.r)drop(e,'pit');if(p.w&&Math.hypot(p.x-o.x,p.y-o.y)<o.r&&p.dash<=0&&p.inv<=0)hurt(12,p.x-o.x||1,p.y-o.y,'pit')}
   if(!(o.open>0)&&p.w&&!p.hop&&p.dash<=0)shove(Object.assign(p,{r:10}),o,o.r+7);continue}
  if(o.k==='spikes'){const u=(o.t+o.off)%RX.spikeCyc,up=u>RX.spikeCyc-RX.spikeUp;if(up&&!o.up){o.hits=[];sfx('swing')}o.up=up;o.warn=!up&&u>RX.spikeCyc-RX.spikeUp-.6;if(!up)continue;const in_=q=>Math.abs(q.x-o.x)<o.r+2&&Math.abs(q.y-o.y)<o.r;
   by(o.x,o.y,()=>{for(const e of g.en.slice())if(live(e)&&e.type!=='bat'&&!o.hits.includes(e)&&in_(e)){o.hits.push(e);hit(e,base()*RX.spikeD,false,0);if(!e.dead)e.stun=Math.max(e.stun||0,isB(e)?0:.5)}});
   if(p.w&&!p.hop&&!o.hits.includes(p)&&in_(p)&&p.dash<=0&&p.inv<=0){o.hits.push(p);hurt(RX.spikeYou*(1+g.floor*.1),p.x-o.x||1,p.y-o.y||1,'spikes')}continue}
  if(!solid(o))continue;
  if(o.k==='keg'){if(o.roll){o.x+=o.vx*dt;o.y+=o.vy*dt;const f=Math.exp(-.7*dt);o.vx*=f;o.vy*=f;const out=o.x<X0+6||o.x>X1-6||o.y<Y0+4||o.y>Y1-6;
     if(out&&wild('ride')){o.dead=1;burst(o.x,o.y,'#b07a44',8,90);continue}if(out)o.lit=0;for(const e of g.en)if(live(e)&&Math.hypot(e.x-o.x,e.y-o.y)<e.r+o.r+2)o.lit=0;for(const q of g.props)if(q!==o&&!q.dead&&solid(q)&&Math.hypot(q.x-o.x,q.y-o.y)<q.r+o.r)o.lit=0}
    if(o.lit!==undefined&&(o.lit-=dt)<=0){kegGo(o);continue}}
  // your shots push things along, monsters' shots stop at them
  for(const s of g.ps)if(!s.dead&&!s.hits.includes(o)&&Math.hypot(s.x-o.x,s.y-o.y)<o.r+6+(s.wd||0)){s.hits.push(o);struck(o,Math.atan2(s.vy,s.vx))}
  for(const s of g.shots)if(!s.dead&&s.kind!=='key'&&Math.hypot(s.x-o.x,s.y-o.y)<o.r+2){s.dead=1;burst(s.x,s.y,'#c9a26b',4,60);if(o.k==='crate')struck(o,Math.atan2(s.vy,s.vx))}
  if(p.w&&!p.hop&&!o.dead&&!(o.h>0)&&Math.hypot(p.x-o.x,p.y-o.y)<o.r+11){const a=Math.atan2(o.y-p.y,o.x-p.x);if(o.k==='keg')struck(o,p.dash>0||p.run>.2?blend(a,p.runA||0):a);else if(p.dash>0)struck(o,a,3);else shove(Object.assign(p,{r:10}),o,o.r+10)}}
 g.props=g.props.filter(o=>!o.dead);
 // a fresh keg drops in now and then
 if((g.keg-=dt)<=0){g.keg=RX.kegs;const n=g.props.filter(o=>o.k==='keg').length;if(n<(g.crowd?3:RX.bossKegs)&&(g.en.length||g.spawnQ.length))dropIn('keg')}}
const blend=(a,b)=>Math.atan2(Math.sin(a)+Math.sin(b)*1.6,Math.cos(a)+Math.cos(b)*1.6);
function free(r,far=70){if(g.big)return nearby(r);for(let i=0;i<30;i++){const x=rnd(X0+34,X1-34),y=rnd(Y0+40,Y1-40);if(Math.hypot(x-p.x,y-p.y)>far&&g.props.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r+18))return[x,y]}return null}
function dropIn(k){const at=free(14);if(!at)return null;const o=mk(k,...at);o.h=1;g.props.push(o);return o}
// once per floor, when half of the monsters are gone, two holes open where the crowd stands
function giveWay(){if(g.tw||!wild('room')||wild('ride')||!g.crowd||g.kills-g.k0<g.wN*.5||g.en.length<3)return;g.tw=1;let n=0;for(const e of shuffle(g.en.slice())){if(n>1)break;if(!live(e))continue;const x=clamp(e.x,X0+40,X1-40),y=clamp(e.y,Y0+50,Y1-50);if(g.big&&!roomy(x,y,64)||Math.hypot(x-p.x,y-p.y)<78||g.props.some(o=>o.k!=='rubble'&&Math.hypot(o.x-x,o.y-y)<o.r+44)||g.big&&g.big.spots.some(o=>Math.hypot(o.x-x,o.y-y)<84))continue;const o=mk('pit',x,y,34);o.open=RX.crackT;g.props.push(o);n++}
 if(n){g.shake=Math.max(g.shake,8);sfx('door');voice(pick(['The floor is making a decision.','Was that crack always there?','Step lightly. Or don\'t.']))}}

// ---------------------------------------------------------------- Moving Day
const SIGNS=['LOW BRIDGE','DUCK','NO REFUNDS','GEESE AHEAD','TOLL: 1 GOBLIN'];
function train(dt){const R=g.ride;R.d+=dt*R.v;if(!R.ev){if((R.next-=dt)<=0){R.next=rnd(...VX.every);const r=R.n++%3===1?'bump':Math.random()<.68?'sign':'mail';start(r)}return}
 const E=R.ev;
 if(E.k==='bump'){if((E.t-=dt)<=0){R.ev=null;g.shake=Math.max(g.shake,14);sfx('crit');for(const e of g.en)if(live(e)&&!isB(e)){e.ky=E.s*VX.bump*rnd(.8,1.1);e.kx*=.5}for(const o of g.props)if(o.k==='keg'&&!o.roll)struck(o,E.s*Math.PI/2+rnd(-.3,.3));if(p.w)p.ky=E.s*300}return}
 if(E.t>0){E.t-=dt;return}
 const x0=E.x;E.x-=VX.signV*dt;const over=q=>q.x>E.x-14&&q.x<x0+14&&Math.abs(q.y-E.gap)>VX.gap;
 by(E.x,(Y0+Y1)/2,()=>{for(const e of g.en.slice())if(live(e)&&!E.hits.includes(e)&&over(e)){E.hits.push(e);hit(e,base()*VX.signD*(isB(e)?1.4:1),false,0);if(isB(e)){e.stun=Math.max(e.stun||0,.5);e.say={t:2,text:pick(['WHO put that THERE?','Ow! Signage!'])}}else if(!e.dead){e.kx=-640;e.ky=0}}});
 for(const o of g.props)if(!o.dead&&solid(o)&&!E.hits.includes(o)&&over(o)){E.hits.push(o);struck(o,Math.PI,3)}
 if(p.w&&!p.hop&&!E.hits.includes(p)&&over(p)){E.hits.push(p);if(p.dash<=0&&p.inv<=0){hurt(VX.signYou+g.floor*2,-1,0,'sign');p.kx=-420}}
 if(E.x<X0-60)R.ev=null}
function start(k){const R=g.ride;if(k==='mail'){voice(pick(['Special delivery.','Somebody ordered explosives.']));sfx('coin');for(let i=0;i<2;i++)dropIn('keg');const c=dropIn('crate');if(c)c.s=.95;return}
 if(k==='bump'){R.ev={k,t:VX.bumpT,s:Math.random()<.5?-1:1};voice(pick(['Bump ahead.','Hold on to something.']));return}
 R.ev={k,t:VX.signT,gap:rnd(Y0+60,Y1-60),x:X1+50,hits:[],text:pick(SIGNS)};sfx('gary')}

// ---------------------------------------------------------------- Wear the monsters
// cls: which class the body behaves like where the game asks for one (armour looks, small class perks)
const say3=(hi,kill,hurt,die)=>({hi,kill,hurt,die});
export const BEASTS={
 slime:{n:'Slime',cls:'crusader',hp:95,spd:2.1,dmg:1.1,range:80,cd:.7,t:{n:'Big Splat',d:'jump high and land on everyone',cd:3.6},...say3(['Blorp.','I am the armour and the soup.'],['Splat.'],['Wobble!'],'Blorp…')},
 skel:{n:'Skeleton',cls:'necro',hp:85,spd:2.3,dmg:1,range:230,cd:.48,t:{n:'Fall Apart',d:'throw every bone you have, in all directions',cd:4},...say3(['A bit drafty in here.','Nothing but bones. Roomy!'],['Rattled.'],['That was a rib!'],'I come apart easily.')},
 bat:{n:'Bat',cls:'berserker',hp:65,spd:3.5,dmg:.9,range:62,cd:.27,t:{n:'Screech',d:'stun everything near you',cd:3.6},...say3(['We can FLY.','Everything is upside down!'],['Nibble!'],['Eek!'],'Eeeek…')},
 gob:{n:'Goblin',cls:'ranger',hp:75,spd:2.4,dmg:1,range:290,cd:.5,t:{n:'Whole Quiver',d:'three waves of arrows',cd:3.8},...say3(['So THIS is where they keep the arrows.','Tiny hands. Big plans.'],['Book club is cancelled.'],['Oi!'],'Return my library books…')},
 beetle:{n:'Bull Beetle',cls:'crusader',hp:180,spd:2,dmg:1.2,range:62,cd:.55,t:{n:'Stampede',d:'charge through everyone in the way',cd:1.9},...say3(['Six legs! SIX!','Horn first. Always.'],['Honk honk.'],['Tough shell.'],'On my back again…')},
 mole:{n:'Mole',cls:'assassin',hp:95,spd:2.3,dmg:1.1,range:58,cd:.4,t:{n:'Dig',d:'go under the floor, where nothing can hurt you, and burst up',cd:3.8},...say3(['Dark. Cosy. Dirt.','I can smell their ankles.'],['Dug.'],['My nose!'],'Back to the soil…')},
 acolyte:{n:'Candle Acolyte',cls:'cleric',hp:75,spd:2.1,dmg:1,range:250,cd:.55,t:{n:'Stolen Blessing',d:'heal yourself and your wearer, and burn those near you',cd:4.5},...say3(['Bless me, I suppose.','So many candles.'],['Amen.'],['Sacrilege!'],'Lights out…')},
 mover:{n:'Removal Troll',cls:'berserker',hp:210,spd:1.65,dmg:1.4,range:66,cd:.75,t:{n:'Special Delivery',d:'throw a keg at the biggest crowd you can see',cd:2.6},...say3(['I lift with the legs.','Where do you want it?'],['Moved.','Signed for.'],['Mind the paint!'],'Not insured…')},
 mimic:{n:'Coin Mimic',cls:'goose',hp:140,spd:2.2,dmg:1.3,range:56,cd:.7,t:{n:'Swallow',d:'eat the nearest monster whole',cd:2.2},...say3(['Armour IN a chest. Cosy.','I have teeth. Everywhere.'],['Crunchy.'],['Mind the hinges!'],'Closed for business…')}};
const wearable=e=>live(e)&&!isB(e)&&!!BEASTS[e.type];
export const target=(r=BX.reach)=>{let b=null,bd=r;for(const e of g.en)if(wearable(e)&&(!g.big||sees(p.x,p.y,e.x,e.y))){const d=Math.hypot(e.x-p.x,e.y-p.y)-(e.type==='slime'?0:14);if(d<bd){bd=d;b=e}}return b};
// The button: leap onto the nearest monster, or, while wearing one, pop it early
export function leap(){if(!beast()||g.mode!=='play'||!p.w||p.hop||g.door)return false;/* not on the way downstairs: the wearer would stay behind */if(p.beast)return burstOut();if(p.leap>0)return false;const e=target();if(!e){txt(p.x,p.y-40,'nobody near','#cbb9da');return false}opener();
 g.home={w:p.w,x:p.x,y:p.y,st:{...p},t:0,max:maxHp(),inv:.8,hit:0};p.hop={e,x:p.x,y:p.y,t:0};p.inv=Math.max(p.inv,BX.hop+.3);sfx('swing');burst(p.x,p.y,'#5fe3c0',18,150);say(pick(['Hey! Where are you going?','I\'m in my UNDERWEAR here!','Rude!','Please come back.','Take your time. I\'ll be here. Naked.']),()=>({x:g.home?g.home.x:p.x,y:g.home?g.home.y:p.y}));return true}
function hopping(dt){const h=p.hop;h.t+=dt/BX.hop;p.inv=Math.max(p.inv,.2);if(h.e.dead||h.e.under){const e=target(400);if(!e){p.hop=null;goHome(2);return}h.e=e}
 const k=Math.min(1,h.t);p.x=h.x+(h.e.x-h.x)*k;p.y=h.y+(h.e.y-h.y)*k;if(k>=1){const e=h.e;p.hop=null;possess(e)}}
export function possess(e){const B=BEASTS[e.type];g.en=g.en.filter(o=>o!==e);e.gone=1;wish('leap');p.x=e.x;p.y=e.y;
 const w={n:B.n,c:'borrowed body',col:'#5fe3c0',cls:B.cls,hp:Math.round(B.hp*BX.hp),spd:B.spd,dmg:B.dmg,beast:e.type,perk:B.t.d+'.',hi:B.hi,hurt:B.hurt,kill:B.kill,die:B.die,skin:'#999',hair:'#333',wpn:'none'};
 Object.assign(p,{w,pro:null,holy:0,stealth:0,frenzy:0,bulw:0,rage:0,mom:0,kx:0,ky:0,dash:0,dhit:null,scd:[.25,0,0],atk:.1,inv:.9});ownReset();p.hp=maxHp();const T=g.home?BX.time:BX.dead;p.beast={type:e.type,t:T,max:T,sum:T,k:g.kills,mod:e.mod,air:0,dig:0};
 g.worn=(g.worn||0)+1;sfx('absorb');g.shake=Math.max(g.shake,6);g.flash={t:.18,c:'#5fe3c0'};burst(p.x,p.y,'#5fe3c0',26,190);g.rings.push({x:p.x,y:p.y,r:70,t:0,c:'#5fe3c0'});
 for(const o of g.en)if(live(o)&&!isB(o)){const dx=o.x-p.x,dy=o.y-p.y,l=Math.hypot(dx,dy)||1;if(l<78){o.kx=dx/l*330;o.ky=dy/l*330}}say(pick(B.hi));renderSide()}
export function beastTick(dt){const b=p.beast,n=g.kills-b.k;if(n>(b.got||0)){const more=Math.min((n-(b.got||0))*BX.kill,Math.max(0,BX.max-b.sum));b.got=n;b.sum+=more;b.t=Math.min(b.max,b.t+more)}
 if(b.air>0&&(b.air-=dt)<=0){b.air=0;by(p.x,p.y,()=>blast(p.x,p.y,100,dmg()*3,{c:'#8ae06a',kick:380}));for(const e of g.en)if(live(e)&&Math.hypot(e.x-p.x,e.y-p.y)<120)e.slow=2.5;g.decals.push({k:'crack',x:p.x,y:p.y+8,t:2})}
 if(b.dig>0){p.inv=Math.max(p.inv,.1);if((b.dig-=dt)<=0){b.dig=0;p.inv=.4;blast(p.x,p.y,92,dmg()*3.6,{c:'#c9a06a',kick:420,stun:1})}}
 if((b.t-=dt)<=0||!g.en.length&&!g.spawnQ.length&&!g.under.length)burstOut()}
export function beastFire(ang){const B=BEASTS[p.w.beast],k=p.w.beast;p.face=ang;p.act=1;p.atk=B.cd/(1+.2*g.up.swift);if(p.beast.dig>0||p.beast.air>0)return;const L=g.arm.gaunt,fan=(n,s,f)=>{for(let i=0;i<n;i++)f(ang+(i-(n-1)/2)*s)},n0=g.ps.length;
 if(k==='slime'){sfx('hit');p.kx=Math.cos(ang)*190;p.ky=Math.sin(ang)*190;melee(ang,58+4*L,Math.PI,1.2)}
 else if(k==='skel'){sfx('shoot');fan(1+Math.ceil(L/2),.24,a=>pshot(a,270,'bone',1.05,{sp:54,pierce:1}))}
 else if(k==='bat'){sfx('swing');melee(ang,48+3*L,1.3,.72);mend(1.5)}
 else if(k==='gob'){sfx('shoot');fan(3+Math.floor(L/2),.13,a=>pshot(a,370,'arrow',.6,{pierce:2,sp:26}))}
 else if(k==='beetle'){sfx('swing');melee(ang,58+4*L,1.2,1.5)}
 else if(k==='mole'){sfx('swing');melee(ang,54+4*L,1.4,1.05)}
 else if(k==='mover'){sfx('hit');melee(ang,62+4*L,1.5,1.7)}
 else if(k==='acolyte'){sfx('shoot');fan(1+Math.floor(L/2),.2,a=>pshot(a,270,'holy',1,{sp:48}))}
 else{sfx('hit');melee(ang,54+3*L,1.1,2.2);if(Math.random()<.4)g.scrap++}
 for(let i=n0;i<g.ps.length;i++)g.ps[i].home=1}
export function trick(){const b=p.beast,B=BEASTS[p.w.beast],k=p.w.beast;if(p.scd[0]>0||b.dig>0||b.air>0)return false;p.scd[0]=B.t.cd;sfx('skill');txt(p.x,p.y-46,B.t.n,'#5fe3c0');
 if(k==='slime'){b.air=.55;p.inv=Math.max(p.inv,.75)}
 else if(k==='skel'){p.inv=Math.max(p.inv,1);for(let i=0;i<14;i++)pshot(i/14*Math.PI*2,300,'bone',1.1,{pierce:4})}
 else if(k==='bat'){g.rings.push({x:p.x,y:p.y,r:135,t:0,c:'#c9a2ff'});g.rings.push({x:p.x,y:p.y,r:90,t:.05,c:'#c9a2ff'});for(const e of g.en.slice())if(live(e)&&Math.hypot(e.x-p.x,e.y-p.y)<135+e.r){hit(e,dmg()*1.2,false,.7);e.stun=isB(e)?.6:2}}
 else if(k==='gob'){const a=p.face;for(let w=0;w<3;w++)g.timers.push({t:w*.13,f:()=>{if(p.beast===b)for(let i=0;i<9;i++)pshot(a+(i-4)*.16+w*.05,380,'arrow',.75,{pierce:3})}})}
 else if(k==='beetle'){const t=target(300),a=t?Math.atan2(t.y-p.y,t.x-p.x):p.face;dashTo(a,.55,3.4,e=>{hit(e,dmg()*3,true,1);if(!e.dead&&!isB(e)){const s=Math.sin(Math.atan2(e.y-p.y,e.x-p.x)-a)<0?-1:1;e.kx=Math.cos(a+s*.7)*560;e.ky=Math.sin(a+s*.7)*560}g.shake=Math.max(g.shake,5)},44)}
 else if(k==='mover'){if(!throwKeg()){p.scd[0]=.3;txt(p.x,p.y-60,'nobody to deliver to','#cbb9da');return false}}
 else if(k==='mole'){b.dig=1.15;burst(p.x,p.y+6,'#8a6a45',18,130)}
 else if(k==='acolyte'){mend(maxHp()*.4);if(g.home){const s=g.home.st;s.hp=s.hp+g.home.w.hp*.3;txt(g.home.x,g.home.y-30,'+','#7dffa0')}g.rings.push({x:p.x,y:p.y,r:125,t:0,c:'#ffd76a'});for(const e of g.en.slice())if(live(e)&&Math.hypot(e.x-p.x,e.y-p.y)<125+e.r){hit(e,dmg()*1.6,false,.6);e.burn=Math.max(e.burn||0,4)}}
 else{const e=target(130)||null;if(!e){p.scd[0]=.3;txt(p.x,p.y-60,'nothing to eat','#cbb9da');return false}p.kx=(e.x-p.x)*5;p.ky=(e.y-p.y)*5;kill(e);mend(24);g.scrap+=4;txt(p.x,p.y-30,'GULP +4','#f2c14e');say(pick(['Crunchy.','Tastes like rent.','Needed salt.']))}
 return true}
// The borrowed body gives out and goes off, harder the more it killed; the armour flies back to its wearer
export function burstOut(){const b=p.beast;if(!b)return false;const n=Math.min(12,g.kills-b.k),c=p.w.cls;p.beast=null;blast(p.x,p.y,BX.burstR,dmg()*(BX.burst+BX.burstK*n),{c:'#5fe3c0'});burst(p.x,p.y,'#5fe3c0',22,220);g.parts.push({x:p.x,y:p.y,vx:0,vy:0,t:0,life:.4,c:'rgba(220,210,235,.8)',r:16,poof:1,rot:0});g.wornK=(g.wornK||0)+g.kills-b.k;
 if(g.home){goHome(BX.cd);return true}
 // no wearer to go back to: the next one comes, and if there is none but the room is clear, somebody saw it all
 p.w=null;if(!g.queue.length&&!g.en.length&&!g.spawnQ.length&&!g.under.length&&!asleep().length&&g.pool.length){g.queue.push(g.pool.shift());voice('Somebody was hiding in the cupboard. They saw everything.')}
 handOver();return true}
// The wearer left behind has no armour on. Monsters that are closer to them than to you go for them, and they can die while you are out.
export const prey=e=>{const h=g.home;return h&&!isB(e)&&(!g.big||sees(h.x,h.y,e.x,e.y))&&Math.hypot(h.x-e.x,h.y-e.y)<Math.hypot(p.x-e.x,p.y-e.y)*BX.lure?h:null};
export const homeLow=()=>!!g.home&&g.home.st.hp<g.home.max*.35;
export function hurtHome(a,vx,vy){const h=g.home;if(!h||h.inv>0)return;a*=BX.homeD;h.inv=BX.homeInv;h.hit=.35;h.st.hp-=a;sfx('hurt');buzz(18);const l=Math.hypot(vx,vy)||1;h.x=clamp(h.x+vx/l*7,X0+12,X1-12);h.y=clamp(h.y+vy/l*7,Y0+14,Y1-12);if(g.big)hold(h,10);burst(h.x,h.y,'#ef6a47',10,120);txt(h.x,h.y-30,'-'+Math.round(a),'#ff8a6b');
 if(h.st.hp>0){const lo=homeLow();if(!h.cry||lo&&h.cry<2||!g.bub&&Math.random()<.3){h.cry=lo?2:1;say(pick(['Come BACK!','They found me!','Ow! Armour! NOW!','I have nothing on!']),()=>({x:h.x,y:h.y}))}return}
 g.home=null;g.homeLost=(g.homeLost||0)+1;bury(h.w,h.x,h.y,h.st.pro);txt(h.x,h.y-46,h.w.n+' is gone','#ff8a6b')}
function goHome(cd){const h=g.home;g.home=null;const fx=p.x,fy=p.y;for(const k of Object.keys(p))if(!(k in h.st))delete p[k];Object.assign(p,h.st);p.scd=p.scd.map(c=>c-h.t);p.beast=p.hop=null;p.x=h.x;p.y=h.y;p.kx=p.ky=0;p.dash=0;p.atk=.15;p.inv=1.3;p.hp=Math.min(maxHp(),p.hp);p.leap=cd;p.back={x:fx,y:fy,t:.3};
 for(const o of g.en)if(live(o)&&!isB(o)){const dx=o.x-p.x,dy=o.y-p.y,l=Math.hypot(dx,dy)||1;if(l<80){o.kx=dx/l*360;o.ky=dy/l*360}}burst(p.x,p.y,'#5fe3c0',20,170);if(Math.random()<.6)say(pick(['Oh good, you\'re back.','You smell of goblin.','Never do that again.','We will not speak of this.','Is that… slime?']));renderSide()}
// A wearer has just died with monsters around: the armour is loose. Time nearly stops; steer it onto somebody.
export function letLoose(){if(!beast()||!g.en.some(wearable))return false;g.mode='loose';g.loose={t:0,idle:0,x:p.x,y:p.y};p.kx=p.ky=0;p.beast=p.hop=null;p.inv=9;g.banner={t:BX.loose,text:'Grab somebody!',sub:'Steer onto a monster to wear it.'};renderSide();return true}
export function updLoose(dt){const L=g.loose;L.t+=dt;const mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x,my=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+joy.y,l=Math.hypot(mx,my);let vx=0,vy=0;
 if(l>.15){L.used=1;vx=mx/Math.max(1,l);vy=my/Math.max(1,l)}else if(!L.used&&(L.idle+=dt)>BX.auto){const e=target(900);if(e){const d=Math.hypot(e.x-p.x,e.y-p.y)||1;vx=(e.x-p.x)/d;vy=(e.y-p.y)/d}}
 p.x=clamp(p.x+vx*300*dt,X0+10,X1-10);p.y=clamp(p.y+vy*300*dt,Y0+12,Y1-10);if(g.big)hold(p,10);L.mv=vx||vy?1:0;if(L.mv)p.face=Math.atan2(vy,vx);L.hop=(L.hop||0)+dt*(L.mv?9:4);
 for(const e of g.en){e.t+=dt*.4;const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;if(d<120&&!isB(e)){e.x=clamp(e.x+dx/d*46*dt,X0+e.r,X1-e.r);e.y=clamp(e.y+dy/d*46*dt,Y0+e.r,Y1-e.r);if(g.big)hold(e,e.r*.85);if(!e.say&&Math.random()<dt*.5)e.say={t:1.2,text:pick(['Not me!','Take HIM!','Eep.','I\'m allergic to iron!'])}}if(e.say&&(e.say.t-=dt)<=0)e.say=null}
 const e=g.en.find(e=>wearable(e)&&Math.hypot(e.x-p.x,e.y-p.y)<e.r+15);if(e){g.mode='play';g.loose=null;g.banner=null;g.home=null;possess(e);return}
 if(L.t>BX.loose||!g.en.some(wearable)){g.loose=null;g.banner=null;handOver()}}

// ---------------------------------------------------------------- called by the engine, once a frame, only when a trial is on
export function wildTick(dt){if(g.cheer&&(g.cheer.t-=dt)<=0)g.cheer=null;if(g.lasts){g.lasts.t-=dt;g.lasts.x+=g.lasts.vx*dt;if(g.lasts.t<=0)g.lasts=null}if(p.back&&(p.back.t-=dt)<=0)p.back=null;
 for(const e of g.en)if(e.hopT>0)e.hopT-=dt;
 if(room()){props(dt);for(const e of g.en.slice())knocked(e,dt);giveWay()}
 if(g.toys)toysTick(dt);
 if(g.ride)train(dt);
 if(wild('beast')){p.leap=Math.max(0,(p.leap||0)-(p.beast||p.hop?0:dt));if(g.home){const h=g.home;h.t+=dt;h.inv-=dt;h.hit-=dt}if(I.wantLeap)leap();if(p.hop)hopping(dt);else if(p.beast)beastTick(dt)}I.wantLeap=false}
