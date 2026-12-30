// One night of ideas for more fun per minute. Every idea has a switch here (the test panel can turn them off one by one).
// This file holds the rules; pictures are in draw.js (2D) and r3d/night3d.js (3D), music is in audio.js.
import {store} from './state.js';
import {D,burst,g,hurt,log,maxHp,p,say,spawn,txt,voice} from './game.js';
import {EN,SLOTS,SPECIALS,floorAt,isB} from './data.js';
import {buzz,mood,sfx} from './audio.js';
import {pick,rnd,setField,shuffle} from './state.js';
import {GX,T,field,hold,open,sees,wake} from './big.js';
import {inMark} from './boss.js';
import {mend} from './own.js';
import {freeUpgrade,leaveRoom,renderSide} from './ui.js';

export const FUN={aim:1,mage:1,punch:1,streak:1,greed:1,twist:1,lead:1,wish:1,music:1,ride:1};
export const NAMES={aim:['Fairer arrows','Goblins stand still and aim before they shoot, a few at a time, never from off screen'],
 mage:['Chain reactions','Monsters the Mage kills burst and hurt the ones next to them. A hit on the Mage throws everybody nearby back'],
 punch:['Punchier hits','A tiny freeze on big hits, damage numbers that add up, monsters that really fly, and a finish when a pack is beaten'],
 streak:['Ambush and streaks','Open a fight with a skill and the pack panics. Beat packs quickly and you get faster and richer'],
 greed:['Greedy shrines','Stand on it for a wave now and a payout at the end of the floor. Up to three times, each one worse'],
 twist:['Floors with a twist','About one floor in three: lights out, rising water, everybody asleep, or payday'],
 lead:['Pack leaders','One pack per floor has a big leader with a name, a marked attack and something you want'],
 wish:['Last wishes','Every wearer wants one small thing. Grant it and the armour keeps a keepsake for the rest of the run'],
 music:['Music that follows the fight','Quiet while you explore, drums when a pack wakes, tunes of their own for Gary and the Landlord'],
 ride:['Moving Day door','Now and then a third door: a short bonus ride on a wagon, sideways']};
export const fun=k=>!!FUN[k]&&!(store.fun&&store.fun[k]===0);

// ---------------------------------------------------------------- goblins take aim
// aim: seconds between lifting the bow and the shot, lock: the last part, when the line no longer follows you;
// most: how many aim at the same time, gap: seconds between two of them starting, d: arrow damage
export const AIM={aim:.8,lock:.28,most:{easy:2,normal:2,cursed:3},gap:.42,d:1.18,bite:1,x:172,up:330,down:250};
export const inView=(e,m=0)=>!g.big||Math.abs(e.x-p.x)<AIM.x+m&&e.y-p.y>-AIM.up-m&&e.y-p.y<AIM.down+m;
export function mayAim(e){if(!inView(e)||g.t<(g.aimT||0))return false;let n=0;for(const o of g.en)if(o.type==='gob'&&o.mode==='aim'&&!o.dead)n++;if(n>=(AIM.most[store.diff]||2))return false;g.aimT=g.t+AIM.gap;return true}

// ---------------------------------------------------------------- the Mage: chain reactions
// r, d: reach and strength (times weapon damage) of the burst when a monster dies; push, pr, cd: the flare when the Mage is hit
export const SPARK={r:46,d:.5,wait:.07,pr:92,push:430,pd:.6,cd:3.5};
export const isMage=()=>!!p.w&&p.w.cls==='mage'&&!p.w.beast&&fun('mage');

// ---------------------------------------------------------------- punchier hits
// FX only slows the clock of the picture (main.js): it never reaches the rules, and the bot and Reduce motion never see it
export const FX={stop:0,slow:0,at:-9,k:0,kt:-9,nums:[]};
export function freeze(s,slow=0){if(!fun('punch')||store.reduceMotion||Math.abs(g.t-FX.at)<.45)return;FX.at=g.t;FX.stop=s;FX.slow=slow}
export function pace(dt){if(FX.stop>0){FX.stop-=dt;return dt*.03}if(FX.slow>0){FX.slow-=dt;return dt*.4}return dt}
// damage numbers close to each other in space and time become one, and grow
export function num(e,d,c){const y=e.y-e.r-6,s=Math.round(d)+(c?'!':''),col=c?'#f2c14e':'#ffffff';if(!fun('punch'))return txt(e.x,y,s,col);
 const L=FX.nums=FX.nums.filter(q=>q.g===g&&g.t-q.at<.3),q=L.find(q=>Math.hypot(q.ex-e.x,q.ey-e.y)<44);
 if(q){q.num+=d;q.n++;q.c=c||q.c==='#f2c14e'?'#f2c14e':col;q.txt=Math.round(q.num)+(c||q.crit?'!':'');q.crit||=c;q.t=0;q.s=Math.min(2,1+.12*q.n);return}
 txt(e.x,y,s,col);const o=g.parts[g.parts.length-1];Object.assign(o,{num:d,n:0,s:1,crit:c,at:g.t,ex:e.x,ey:e.y});Object.defineProperty(o,'g',{value:g});L.push(o);if(L.length>12)L.shift()}
export function fell(e){if(e.gold)for(let i=0;i<TW.sack;i++)g.drops.push({x:e.x+rnd(-22,22),y:e.y+rnd(-18,18),k:'coin',v:1,t:0});if(e.lead)leaderDown(e);if(isB(e))return freeze(.16,.5);if(e.lead)freeze(.1,.35);if(Math.abs(g.t-FX.kt)>.1){FX.kt=g.t;FX.k=0}if(++FX.k===8)wish('many');if(FX.k===5){freeze(.065);g.shake=Math.max(g.shake,7);buzz(20)}}

// ---------------------------------------------------------------- ambush and streaks
// win: seconds after a pack wakes in which a skill still counts as an ambush, reach: how close, dmg and t: the bonus and how long, scare: how long they run
// quiet: seconds without a fight before a streak ends, max: where it stops growing, then per step: walking, attacking, coins, ultimate charge per pack
export const AMB={win:.4,reach:300,dmg:1.25,t:2.2,scare:1.4};
export const STR={quiet:9,max:5,spd:.035,haste:.03,coin:.15,ult:5};
export const STEPS=['','','Warming up','Rude','Very rude','Unreasonable'];
export const count=(k,v=1)=>{const F=g.fun||(g.fun={});F[k]=(F[k]||0)+v};
export const steps=()=>fun('streak')&&g.str?Math.max(0,Math.min(STR.max,g.str.n)-1):0;
export const brisk=()=>1+STR.spd*steps(),eager=()=>1+STR.haste*steps(),richer=()=>1+STR.coin*steps();
// a skill, the ultimate or a leap is about to happen
export function opener(){if(!fun('streak')||!g.big||!p.w)return;for(const k of g.big.packs){if(k.amb||k.done||k.up&&g.t-k.at>AMB.win)continue;const m=k.mon.filter(e=>!e.dead&&!e.under);if(!m.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<AMB.reach&&sees(p.x,p.y,e.x,e.y)))continue;
 k.amb=1;if(!k.up)wake(k);count('ambush');wish('ambush');for(const e of m){e.amb=g.t+AMB.t;e.stun=0;e.scare=g.t+AMB.scare*rnd(.7,1.2)}g.cheer={t:1.3,text:'AMBUSH!',sub:`+${Math.round(AMB.dmg*100-100)}% damage while they panic`};sfx('crit')}}
export const woke=k=>{k.at=g.t};
// the last one of a pack is down
export function packDown(k){k.done=1;count('packs');wish('packs');if(!((p.hurtT||0)>k.at))wish('clean');
 if(fun('punch')){freeze(.05,.28);const l=k.last||p;g.rings.push({x:l.x,y:l.y,r:120,t:0,c:'#ffe08a'},{x:l.x,y:l.y,r:70,t:.06,c:'#ffffff'});burst(l.x,l.y,'#f2c14e',22,240);sfx('finish')}
 if(!fun('streak'))return;const s=g.str||(g.str={n:0,t:0});s.n++;s.t=STR.quiet;if(!(g.ulock>0))g.ult=Math.min(100,g.ult+STR.ult*Math.min(s.n,STR.max));if(s.n>1){count('streaked');sfx('streak');const n=Math.min(s.n,STR.max);if(s.n<=STR.max||s.n%5===0)g.cheer={t:1.5,text:STEPS[n]+(s.n>STR.max?` x${s.n}`:'!'),sub:`${s.n} packs in a row: faster, richer`}}g.best=Math.max(g.best||0,s.n)}
// every step of the game; the streak's clock only runs while nobody is awake
export function funTick(dt){if(g.note&&(g.note.t-=dt)<=0)g.note=null;twistTick(dt);wishTick(dt);const s=g.str;if(s&&s.n&&g.big&&!g.en.length&&!g.door&&(s.t-=dt)<=0){if(s.n>1)txt(p.x,p.y-40,'streak over','#cbb9da');s.n=0}}
export const mourn=()=>{if(g.str)g.str.n=Math.floor(g.str.n/2)};

// ---------------------------------------------------------------- a new floor
export function funFloor(){g.note=null;g.twist=null;g.tide=0;g.greed=g.greedN=0;if(g.str&&g.str.n)g.str.t=STR.quiet;if(!g.big||!g.crowd)return;
 if(fun('lead')&&g.floor>0)crown();
 if(fun('greed')&&g.floor>0)shrine();
 if(fun('twist')&&g.floor>0&&!g.dare)twist()}

// ---------------------------------------------------------------- greedy shrines
// hold: seconds to stand on it, wave: monsters per touch [first, per touch, per floor], pay: scrap per touch (times 1 + .35 per floor), late: the third touch also gives a free piece of armour
export const GREED={hold:1,wave:[6,2,1.2],pay:[12,20,32],up:.35};
const spotFree=(x,y,r)=>[0,1,2,3,4,5,6,7].every(i=>open(x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r))&&g.props.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r+4)&&g.big.spots.every(o=>Math.hypot(o.x-x,o.y-y)>70);
function shrine(){const B=g.big,H=shuffle(B.rooms.map((q,i)=>i).filter(i=>B.rooms[i].k==='hall'));
 const put=(i,x,y)=>{if(!spotFree(x,y,34))return false;const o={k:'greed',x,y,room:i,t:0,n:0,hold:0,cool:0};o.F=field(x,y);B.spots.push(o);return true};
 for(const i of H){const q=B.rooms[i];for(let n=0;n<30;n++)if(put(i,(q.x+rnd(1.8,q.w-1.8))*T,(q.y+rnd(2,q.h-1.8))*T))return}
 // the furniture left no room for a lucky guess: look everywhere
 for(const i of H){const q=B.rooms[i];for(let y=2;y<=q.h-1.8;y+=.2)for(let x=1.8;x<=q.w-1.8;x+=.2)if(put(i,(q.x+x)*T,(q.y+y)*T))return}}
export function greedTick(o,dt){o.t+=dt;o.cool-=dt;
 if(o.wave){if(o.wave.mon.some(e=>!e.dead&&!e.gone))return;o.wave=null;o.cool=1.2;g.greedN=o.n;g.greed=(g.greed||0)+Math.round(GREED.pay[o.n-1]*(1+GREED.up*g.floor));sfx('coin');g.cheer={t:1.6,text:o.n>2?'ALL IN!':'GREEDY!',sub:o.n>2?`${g.greed} scrap and a free upgrade after this floor`:`${g.greed} scrap after this floor. Again?`};if(o.n>2){o.used=1;o.t=0}return}
 const on=p.w&&!p.beast&&!p.hop&&Math.hypot(o.x-p.x,o.y-p.y)<24&&o.cool<=0;o.hold=on?o.hold+dt:Math.max(0,o.hold-dt*2);if(o.hold<GREED.hold)return;
 o.hold=0;o.n++;count('greed');wish('greed');g.shake=8;sfx('gary');burst(o.x,o.y,'#c06bff',30,200);g.rings.push({x:o.x,y:o.y,r:110,t:0,c:'#c06bff'});voice(pick(o.n>2?['I regret nothing. You might.','ALL of them? All of them.']:['More. MORE.','It wants to pay us. How suspicious.','Never touch a — oh, you did.']));
 const f=floorAt(g.floor).sp.filter(([t])=>!EN[t].boss&&t!=='mimic').map(q=>q[0]),n=Math.round(GREED.wave[0]+GREED.wave[1]*(o.n-1)+GREED.wave[2]*g.floor),k={room:-1,guard:false,mon:[],up:true,at:g.t,amb:1,greed:1};
 for(let i=0;i<n;i++){let x=o.x,y=o.y;for(let j=0;j<24;j++){const a=rnd(0,7),r=rnd(105,165),u=o.x+Math.cos(a)*r,v=o.y+Math.sin(a)*r;if(open(u,v)&&sees(o.x,o.y,u,v)){x=u;y=v;break}}
  spawn(pick(f));const e=g.en[g.en.length-1];e.x=x;e.y=y;e.w/=2;e.dmg*=g.floor>4?GX.bite2:GX.bite;e.age=0;e.under=0;e.pack=k;e.stun=.5+i*.03;if(o.n>2&&i%4===0){e.mod='tough';e.hp*=2;e.max*=2}hold(e,e.r);k.mon.push(e)}
 g.big.packs.push(k);o.wave=k}
// on the way to the loot
export function payGreed(){g.paid='';if(!g.greed)return;const three=g.greedN>2;g.scrap+=g.greed;count('greedy',g.greed);g.paid=`The greedy shrine pays up: <b>+${g.greed} scrap</b>`;if(three){const a={...g.arm},s={...g.sp};freeUpgrade();const k=Object.keys(g.arm).find(k=>g.arm[k]>a[k]),q=Object.keys(g.sp).find(k=>!s[k]);g.paid+=k?` and a free <b>${SLOTS[k].tiers[g.arm[k]]}</b>`:q?` and <b>${SPECIALS[q].name}</b>`:''}g.paid+='.';g.greed=g.greedN=0}

// ---------------------------------------------------------------- floors with a twist
// p: chance per floor, dark: how close monsters notice you, light: radius you can see, quiet: how close is too close on a sleepy floor, tide: seconds to rise, [you, monsters] slowed at high water, gold: more scrap
export const TW={p:.34,dark:135,light:150,quiet:52,tide:[45,.2,.32],gold:2,sack:9,away:11};
export const TWIST={
 dark:{n:'Lights out',s:'They notice you later, too. Ambush them.',say:['Who forgot to pay the candle bill?','I can\'t see. Then again, I have no eyes.']},
 tide:{n:'Rising water',s:'Everybody gets slower. Opening the gate drains it.',say:['My feet are filling up. Literally.','If I rust, I am haunting a plumber.']},
 quiet:{n:'Nap time',s:'Everybody sleeps. Sneak past, or open with a skill.',say:['Shhh. I will try not to clank. I will fail.','Tiptoe. No, the OTHER kind of tiptoe.']},
 gold:{n:'Payday',s:'Double scrap. Catch the golden slimes.',say:['Payday! Everybody here is carrying cash.','I smell money. I smell EVERYTHING, but also money.']}};
function twist(){const seen=g.tws||(g.tws=[]);if(!(Math.random()<TW.p||!seen.length&&g.floor>=2))return;const L=Object.keys(TWIST).filter(k=>!seen.includes(k)),k=pick(L.length?L:Object.keys(TWIST));setTwist(k)}
export function setTwist(k){(g.tws||(g.tws=[])).push(k);g.twist=k;count('twist');const w=TWIST[k];g.note={t:5,text:w.n,sub:w.s};g.twSay=1.2;
 if(k==='gold')for(const q of g.big.packs){if(q.guard)continue;const m=q.mon.filter(e=>!e.lead);if(m.length<3)continue;const o=pick(m);spawn('slime');const e=g.en.pop();e.x=o.x;e.y=o.y;e.plat=true;e.gold=1;e.w=1;e.dmg*=g.floor>4?GX.bite2:GX.bite;e.hp*=2;e.max*=2;e.spd*=1.5;e.pack=q;e.age=1;q.mon.push(e)}}
function twistTick(dt){if(!g.twist||!g.big)return;
 if(g.twist==='gold')for(const e of g.en)if(e.gold&&!e.dead&&(e.loose=(e.loose||0)+dt)>TW.away){e.gone=1;txt(e.x,e.y-20,'got away!','#ffd23d');burst(e.x,e.y,'#f2c14e',12,120)}if(g.twist==='gold')g.en=g.en.filter(e=>!e.gone);
 if(g.twSay>0&&(g.twSay-=dt)<=0)voice(pick(TWIST[g.twist].say));if(g.twist==='tide')g.tide=Math.max(0,Math.min(1,g.tide+(g.big.open?-dt/2.5:dt/TW.tide[0])))}
export const wade=e=>g.tide?1-TW.tide[e?2:1]*(e&&e.type==='bat'?0:g.tide):1;
export const cash=()=>g.twist==='gold'?TW.gold:1;
// does a sleeping pack wake up? null: the usual rule in big.js
export function stirs(k){if(g.twist==='quiet')return k.mon.some(e=>!e.under&&Math.hypot(e.x-p.x,e.y-p.y)<TW.quiet+e.r);if(g.twist==='dark')return k.mon.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<TW.dark&&sees(p.x,p.y,e.x,e.y));return null}

// ---------------------------------------------------------------- pack leaders
// hp, r, dmg, spd: next to an ordinary monster of that kind; wind, rest, cd: the rhythm of the attack; hit: share of the wearer's health at most
export const LEAD={hp:11,r:1.6,dmg:1.25,spd:.8,wind:.9,rest:1.5,cd:2.1,hit:.42,item:.35,coins:12,open:1.5};
const KIN={slime:{a:'drop',n:['Blobert the Damp','Auntie Ooze','Sir Squelch','Puddle Sr.'],s:['I have eaten bigger boots.','Group hug!']},
 skel:{a:'sweep',n:['Lady Marrow','Tibia Ted','Old Rattles','Count Vertebrae'],s:['I have a bone to pick.','Mind my ribs, they are new.']},
 gob:{a:'sweep',n:['Grubnose the Punctual','Miss Chief','Nibs from Accounts','The Deputy Nuisance'],s:['You are late. LATE!','This goes in the minutes.']},
 beetle:{a:'drop',n:['Polished Pam','The Paperweight','Uncle Shell'],s:['Do NOT lean on me.','Freshly waxed.']}};
function crown(){const L=g.big.packs.filter(k=>k.mon.some(e=>KIN[e.type])),far=L.filter(k=>!k.guard),k=pick(far.length?far:L);if(!k)return;const e=pick(k.mon.filter(e=>KIN[e.type])),K=KIN[e.type],used=g.leads||(g.leads=[]),n=pick(K.n.filter(n=>!used.includes(n)))||K.n[0];used.push(n);
 const sl=Object.keys(SLOTS).filter(s=>g.arm[s]<4),item=sl.length&&Math.random()<LEAD.item?pick(sl):'bag';
 e.lead={n,item,a:K.a};e.mod=null;e.hp=e.max=e.max*LEAD.hp;e.r*=LEAD.r;e.dmg*=LEAD.dmg;e.spd*=LEAD.spd;e.w=1;e.cd=1.4;e.z=[];e.age=1;hold(e,e.r+3);k.lead=e;g.big.lead=e}
export const hail=k=>{const e=k.lead;if(!e||e.dead)return;e.say={t:2.4,text:pick(KIN[e.type].s)};g.note={t:3,text:e.lead.n,sub:`Leader of this pack. Carries ${e.lead.item==='bag'?'a fat bag of scrap':'your next '+SLOTS[e.lead.item].label.toLowerCase()}.`};sfx('leader')};
export function leadStep(e,dt,T0,s){const dx=T0.x-e.x,dy=T0.y-e.y,d=Math.hypot(dx,dy)||1;let vx=0,vy=0;
 for(const z of e.z){if(z.hit>0){z.hit-=dt;continue}if(z.done)continue;if(inMark(z,p.x,p.y))z.seen=g.t;if((z.t-=dt)<=0){z.done=1;z.hit=.28;g.shake=Math.max(g.shake,8);sfx('crit');buzz(25);burst(z.x,z.y,'#ffb08a',18,170);if(z.k==='spot')g.rings.push({x:z.x,y:z.y,r:z.r,t:0,c:'#ffb347'});
   if(inMark(z,p.x,p.y)&&p.w){if(p.dash<=0&&p.inv<=0){e.bite=.35;hurt(z.d,p.x-z.x||.1,p.y-z.y,'leader')}}else if(g.t-(z.seen??-9)<.45){txt(p.x,p.y-30,'dodged!','#5fe3c0');if(!(g.ulock>0))g.ult=Math.min(100,g.ult+6)}}}
 e.z=e.z.filter(z=>!z.done||z.hit>0);
 if(e.mode==='wind'){e.mt-=dt;if(e.lead.a==='drop'){const k=Math.max(0,1-e.mt/.34);e.air=Math.sin(Math.min(1,k)*Math.PI);if(k>0){e.x=e.fx+(e.tx-e.fx)*Math.min(1,k);e.y=e.fy+(e.ty-e.fy)*Math.min(1,k)}}if(e.mt<=0){e.air=0;e.mode='tired';e.mt=e.wt=LEAD.rest}}
 else if(e.mode==='tired'){if((e.mt-=dt)<=0){e.mode='walk';e.cd=LEAD.cd/D().spd}}
 else{e.mode='walk';if(d>e.r+16){vx=dx/d*s;vy=dy/d*s}if((e.cd-=dt)<=0&&d<(e.lead.a==='drop'?200:120)&&T0===p){const t=LEAD.wind,q=Math.min(e.dmg*2.2,maxHp()*LEAD.hit);e.mode='wind';e.mt=e.wt=t;e.aim=Math.atan2(dy,dx);sfx('swing');
   if(e.lead.a==='drop'){e.z.push({k:'spot',x:p.x,y:p.y,r:52,t,T:t,d:q});e.fx=e.x;e.fy=e.y;e.tx=p.x;e.ty=p.y-4}else e.z.push({k:'cone',x:e.x,y:e.y,a:e.aim,r:112,h:.95,t,T:t,d:q})}}
 const bx=p.x-e.x,by=p.y-e.y,bd=Math.hypot(bx,by)||1;if(p.w&&p.dash<=0&&!e.air&&bd<e.r+6){const n=Math.min(e.r+6-bd,150*dt);p.x+=bx/bd*n;p.y+=by/bd*n}
 return[vx,vy]}
export const soft=e=>e.lead&&e.mode==='tired'?LEAD.open:1;
function leaderDown(e){count('leaders');wish('lead');const{item,n}=e.lead;for(let i=0;i<(item==='bag'?LEAD.coins+6*g.floor:5);i++)g.drops.push({x:e.x+rnd(-26,26),y:e.y+rnd(-22,22),k:'coin',v:1,t:0});g.drops.push({x:e.x,y:e.y,k:'heart',t:0});if(item!=='bag')g.drops.push({x:e.x,y:e.y+6,k:'gear',s:item,t:0});g.cheer={t:1.5,text:'LEADER DOWN!',sub:n};burst(e.x,e.y,'#f2c14e',40,230)}
export function gear(s){if(g.arm[s]>=4){g.scrap+=20;return}const h=maxHp();g.arm[s]++;p.hp+=maxHp()-h;count('gear');sfx('absorb');g.note={t:3,text:SLOTS[s].tiers[g.arm[s]],sub:`${SLOTS[s].label} · ${SLOTS[s].stat(1)}`};voice(pick(['Fits. Everything fits. I am a cupboard.','They won\'t need it any more.']));renderSide()}

// ---------------------------------------------------------------- last wishes
// need: how often, t: on the screen, say: when they put the armour on, ok: when it came true
export const WISH={
 keg:{need:2,t:'Blow up kegs',say:'I always wanted to blow something up.',ok:'BOOM! Mum was wrong about me!'},
 coin:{need:30,t:'Pick up scrap',say:'Just once I want to feel rich.',ok:'I am RICH! For a dungeon person.'},
 find:{need:1,t:'Find a chest, well or idol',say:'Is there treasure? I was promised treasure.',ok:'Treasure! The brochure was right!'},
 packs:{need:4,t:'Beat packs',say:'I told everybody I was a hero. Help me out here.',ok:'Hero! Hero! Did you see that?'},
 ambush:{need:2,t:'Ambush sleeping packs with a skill',say:'I want to jump out and yell surprise.',ok:'SURPRISE! Hah! Best day ever.'},
 lead:{need:1,t:'Beat a pack leader',say:'I want to speak to whoever is in charge.',ok:'I have spoken to the manager.'},
 many:{need:1,t:'Beat 8 monsters in one blow',say:'I once got two flies with one slipper. I can do better.',ok:'EIGHT! Forget the flies!'},
 leap:{need:1,t:'Wear a monster',say:'I wonder what it is like to be a slime.',ok:'I was a monster! It was itchy!'},
 clean:{need:1,t:'Beat a pack without a scratch',say:'My shirt is new. Please keep it that way.',ok:'Not a scratch! Not a SPOT!'},
 rest:{need:4,t:'Stand still for a moment',say:'My feet hurt. Can we just stand somewhere?',ok:'Ahhh. That was all I wanted.'},
 stairs:{need:1,t:'Take the stairs down',say:'They said nobody ever sees the next floor.',ok:'It looks just the same! I love it!'},
 ult:{need:2,t:'Use your ultimate',say:'I practised my big move in the mirror for weeks.',ok:'It looked EXACTLY like in the mirror!'}};
// what stays in the armour
export const KEEP={might:{n:'lucky spoon',d:'+6% damage',v:.06},heart:{n:'warm scarf',d:'+12 health',v:12},feet:{n:'other shoe',d:'+5% speed',v:.05},luck:{n:'empty wallet',d:'+20% scrap',v:.2},fury:{n:'rude whistle',d:'+12% ultimate charge',v:.12}};
export const kept=k=>g.keep&&g.keep[k]?g.keep[k]*KEEP[k].v:0;
export function newWish(){p.wish=null;if(!fun('wish')||!p.w||g.mode==='title')return;const boss=!g.crowd&&g.mode==='play',ok=k=>k!==g.lastWish&&(boss?['ult','coin','keg'].includes(k):(g.floor>0||k!=='lead')&&(k!=='leap'||g.wild&&g.wild.beast));const id=pick(Object.keys(WISH).filter(ok)),w=WISH[id];g.lastWish=id;p.wish={id,n:0,need:w.need,t:0};g.wishSay=g.t+(g.t?3.4:5)}
export function wish(k,v=1){const w=p&&p.wish;if(!w||w.done||w.id!==k||!p.w||!fun('wish'))return;w.n=Math.min(w.need,w.n+v);w.t=g.t;if(w.n>=w.need-1e-6)grant(w)}
function grant(w){w.done=g.t;count('wishes');const k=pick(Object.keys(KEEP)),K=KEEP[k],h=maxHp();(g.keep||(g.keep={}))[k]=(g.keep[k]||0)+1;(g.kept||(g.kept=[])).push({who:p.w.n,k,w:w.id});p.hp+=maxHp()-h;mend(maxHp()*.06);sfx('wish');say(WISH[w.id].ok);g.cheer={t:2,text:'WISH GRANTED',sub:`${p.w.n}'s ${K.n}: ${K.d}, for good`};burst(p.x,p.y,'#ffd7f0',30,170);log(p.w.n,`Keep my ${K.n}.`);renderSide()}
function wishTick(dt){const w=p.wish;if(!w||!p.w)return;if(g.wishSay&&g.t>g.wishSay){g.wishSay=0;if(!w.done&&!g.bub)say(WISH[w.id].say)}if(!w.done&&w.id==='rest'&&p.run<.05&&!p.beast&&g.big&&!g.en.length)wish('rest',dt)}

// ---------------------------------------------------------------- music: how loud the fight is
export function score(){if(!fun('music')||!g||g.mode==='title')return mood(fun('music')?0:.15,'halls',0);const b=g.en.find(isB);if(b)return mood(b.hp<b.max/2?1:.75,b.type==='gary'?'gary':'landlord',0);
 const n=g.mode==='play'?g.en.length:0;mood(n?Math.min(1,.45+n/26+(g.big&&g.big.lead&&g.en.includes(g.big.lead)?.25:0)):0,'halls',g.str&&g.str.n>1?g.str.n:0)}

// ---------------------------------------------------------------- Moving Day: a bonus ride behind a third door
// p: chance per pair of doors (once per run, never in a daily or a dare), crowd: share of the floor's monsters, pay: scrap [first, per floor], heal: share of full health
export const RIDE={p:.3,crowd:.55,pay:[24,12],heal:.15};
export const rideDoor=()=>fun('ride')&&g.floor>0&&!g.rode&&!g.daily&&!g.dare&&!g.endless&&g.wild&&g.wild.big&&Math.random()<RIDE.p;
export const boarding=()=>{g.rode=1;g.wild0=g.wild;g.wild={room:1,beast:1,ride:1};setField(true);count('rides')};
export const aboard=()=>!!g.wild0;
export function thin(){g.spawnQ=shuffle(g.spawnQ).slice(0,Math.max(8,Math.round(g.spawnQ.length*RIDE.crowd)))}
export function alight(){g.wild=g.wild0;g.wild0=null;g.ride=null;g.home=null;g.props=[];setField(false);const n=RIDE.pay[0]+RIDE.pay[1]*g.floor;g.scrap+=n;mend(maxHp()*RIDE.heal);g.paid=`Tips for the ride: <b>+${n} scrap</b>, and a rest on the way back.`;g.banner=null;renderSide();leaveRoom()}
