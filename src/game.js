// The simulation: run and floor flow, spawning, movement, combat, class effects, ultimate, damage, death and loot.
import {buzz,sfx} from './audio.js';
import {dareLine,wearerOf} from './dare.js';
import {GOO,CROWD,CROWD_DMG,ON_SCREEN,BONDS,bondLv,CURSES,heatOf,LEG,RARE,ARM,ATK,CL,COMBOS,DIFF,EN,EXTRA,FLOORS,MI,FEAT,soulNeed,MUTS,dailyMut,daySeed,floorAt,floorUp,seeded,HIT,ROMAN,SK,SLOTS,SPECIALS,ULOCK,ULTL,WEARERS,WPN,inR,nb,skill,EB,FLOORS2,isB} from './data.js';
import {H,W,X0,X1,Y0,Y1,angd,clamp,cv,logEl,pick,rnd,save,setField,setWorld,shuffle,store} from './state.js';
import {GEMS,burnRate,gemAt,gemAmbush,gemAttack,gemBlock,gemCloud,gemHaste,gemHit,gemHurt,gemKill,gemMul,gemReach,pile,poisonDrink,poisonRate} from './gems.js';
import {updOrbs} from './third.js';
import {allyStay,allyUp,fork,helpDmg,on,panic,soak} from './help.js';
import {SX,rally} from './swap6.js';
import {bite,gnaw,hopStep,lure,quick,skillsOf} from './swap.js';
import {calm,tough,updBoss} from './boss.js';
import {AIM,AMB,SPARK,aboard,alight,boarding,thin,brisk,eager,fell,fun,funFloor,funTick,gear,isMage,kept,leadStep,mayAim,mourn,newWish,num,opener,payGreed,richer,soft,wade,wish} from './fun.js';
import {around,bigTick,hold,jammed,jog,leaving,rage,sees} from './big.js';
import {moverStep,sweet,toyPace} from './toys.js';
import {BEASTS,beast,beastFire,burstOut,hurtHome,prey,letLoose,updLoose,wild,wildBoom,wildFloor,wildMelee,wildSpawn,wildTick,EVERY,RX,RIDE_NAMES} from './wild.js';
import {OWN,snackHp,allyHit,beat,blocked,clang,danceP,dodgeP,eat,ownHit,ownKill,pace,payback,shine,spook,contract,crumble,demote,fizz,haste,mend,own,ownAlly,ownReset,ownTick,raiseBig,steady,titleOf} from './own.js';
import {checkAch,gameOver,hide,renderSide,showBetween,showChoose,showShop,showShrine,win,winAct2} from './ui.js';
export const D=()=>g&&g.dd?g.dd:DIFF[store.diff]||DIFF.normal;
// g.pow: a temporary multiplier while a skill or the ultimate is being cast (skill and ultimate upgrades); see withPow
export const withPow=(w,f)=>{const o=g.pow;g.pow=w||1;try{return f()}finally{g.pow=o}};
export const BB=()=>g.choose&&p.w?1+.05*bondLv(p.w.n):1;
export const maxHp=()=>Math.round((p.w.hp+kept('heart')+g.arm.chest*50-(g.ws?g.ws.chest:0)*25)*(1+.04*MI('hp'))*BB()),dmg=()=>(1+kept('might'))*(10*p.w.dmg+g.arm.gaunt*2-(g.ws?g.ws.gaunt:0))*(1+g.corr/200)*(1+.15*g.up.heavy)*(CL[p.w.cls].dm||1)*(g.pow||1)*(g.dmgX||1)*(1+.04*MI('dmg'))*BB()*shine()*helpDmg()*(rally()?SX.flagD:1)*rage(),crit=()=>.05+g.arm.helm*.15+.1*g.up.keen+(p.w.crit||0)+.03*MI('crit'),spd=()=>(1+kept('feet'))*p.w.spd*60*(1+g.arm.boots*.12)*(p.w.cls==='bard'?1.15:1)*(1+.04*MI('speed'))*pace()*(p.zip>g.t?p.zipV:1),reach=()=>30*(p.w.reach||1)+g.arm.gaunt*2;
export let g,p;
export const joy={x:0,y:0,id:null},I={fj:null,touchAtk:false,wantAtk:false,wantUlt:false,mouseHeld:false,wantDash:false,wantLeap:false,wantSk:[false,false,false]};
export const keys={};
export function blank(mode,opt={}){// rooms that fight back, wearing monsters and bigger floors are part of every run; Moving Day never joins a daily or a dare
 const wl=mode==='title'?null:opt.daily||opt.dare?EVERY:opt.wild||store.wild||EVERY,wd=wl&&(wl.room||wl.beast||wl.ride||wl.big)?{...wl,...wl.big&&!wl.ride?EVERY:{}}:null;setField(!!(wd&&wd.ride));setWorld(null);g={wild:wd,big:null,props:[],home:null,ride:null,wx:{n:0,t:-9},mode,floor:0,scrap:0,corr:0,arm:{helm:store.up.helm,chest:store.up.chest,gaunt:store.up.gaunt,boots:store.up.boots},ws:{chest:store.up.chest||0,gaunt:store.up.gaunt||0},sp:{},up:{swift:0,keen:0,heavy:0,sk:[0,0,0],ult:0},combo:{},gems:[null,null],sup:[null,null],alt:[0,0],area:1,hx:1,gc:{zap:0,holy:0,kills:0,n:0},bolts:[],orbs:[],leg:{},bondUps:[],mini:{},soul:0,soulLv:0,pendingMini:0,pow:1,lost:[],en:[],under:[],shots:[],parts:[],drops:[],graves:[],spawnQ:[],spT:0,door:false,shake:0,t:0,bub:null,abub:null,tr:null,kills:0,ult:0,ps:[],clouds:[],allies:[],bombs:[],rings:[],decals:[],timers:[],flash:null,banner:null,picked:false,paused:false};p={x:W/2,y:H/2+20,face:-Math.PI/2,hp:0,inv:0,atk:0,sw:0,dash:0,dcd:0,walk:0,w:null,kx:0,ky:0,holy:0,stealth:0,frenzy:0,clang:0,spill:0,run:0,clk:0,clkT:0,grudge:0,spook:0,beat:0,mosh:0,rushN:0,rushT:0,gold:0,scr:0,bolts:0,aim:0,pro:null,earned:false,scd:[0,0,0],bulw:0,rage:0,mom:0,dashA:null,dashV:3.4,swR:30,swA:1.1,swAng:0};
 // Daily Curse: Normal difficulty plus the day's twist; the wearer line-up is seeded from the date so everyone gets the same one
 const r0=Math.random;if(opt.dare){g.dare=opt.dare;g.dd=DIFF[opt.dare.diff]}
 else if(opt.daily){const M=MUTS[g.mut=dailyMut(opt.daily)],b=DIFF.normal,m=M.diff||{};g.daily=opt.daily;g.dd={...b,n:'Daily Curse',hp:b.hp*(m.hp||1),dm:b.dm*(m.dm||1),cnt:b.cnt*(m.cnt||1),spd:b.spd*(m.spd||1),w:b.w+(m.w||0),heart:M.noheal?0:b.heart};g.dmgX=M.dmg||1;g.noheal=!!M.noheal;g.corr=M.corr||0;Math.random=seeded(daySeed(opt.daily))}
 else if(mode!=='title'&&store.wins&&heatOf(store.curses)>0){const c=g.cur={...store.curses},q=k=>Math.min(c[k]||0,CURSES[k].max),b=DIFF[store.diff]||DIFF.normal;g.heat=heatOf(c);g.dd={...b,n:`${b.n} · Heat ${g.heat}`,hp:b.hp*(1+.15*q('thick')),dm:b.dm*(1+.1*q('teeth')),cnt:b.cnt*(1+.2*q('swarm')),w:Math.max(2,b.w-q('queue')),rust:b.rust*(1+.1*g.heat)};g.noheal=!!q('fragile')}
 try{let all=shuffle(WEARERS.concat(opt.daily?[]:EXTRA.filter(w=>(store.unlocked||[]).includes(w.n))));if(opt.dare)all=dareLine(opt.dare,all);g.line=all.map(w=>w.n);const n=Math.min(all.length,D().w+store.up.queue);g.queue=all.slice(0,n);g.pool=all.slice(n);g.room='fight';g.garyDead=false;if(store.up.special)g.sp[pick(Object.keys(SPECIALS))]=1}finally{Math.random=r0}}
export function newRun(){blank('play');sfx('door');logEl.innerHTML='';hide();equip(g.queue.shift());startFloor();cv.focus()}
export function say(t,at){g.bub={t:3,text:t,at};log(p.w?p.w.n:'?',t)}
export function voice(t){g.abub={t:3,text:t};log(null,t)}
export function log(who,t){const li=document.createElement('li');if(who){li.innerHTML='<b></b> ';li.firstChild.textContent=who+':';li.append(t)}else{li.className='arm';li.textContent='You: '+t}logEl.prepend(li);while(logEl.children.length>40)logEl.lastChild.remove()}
export function equip(w){p.w=w;newWish();p.holy=p.stealth=p.frenzy=p.bulw=p.rage=p.amb=p.rip=p.blkT=p.spikes=0;p.ambOn=false;demote();ownReset();p.scd=[1.5,3,4];p.hp=maxHp();p.inv=1.6;if(g.leg&&g.leg.skin&&g.lost.length)g.ult=100;const bl=g.choose&&BONDS[w.n]?bondLv(w.n):0;say(bl&&Math.random()<.6?BONDS[w.n][Math.min(bl,2)-1]:pick(w.hi));setTimeout(()=>g.mode!=='title'&&voice(pick(ARM.new)),900);for(const e of g.en){calm(e);const a=Math.atan2(e.y-p.y,e.x-p.x),d=Math.hypot(e.x-p.x,e.y-p.y);if(d<150){e.kx=Math.cos(a)*420;e.ky=Math.sin(a)*420}}burst(p.x,p.y,'#5fe3c0',24,160);renderSide()}
// A dared run: the friend's wearer lies where they fell, still complaining
function dareGrave(){const d=g.dare;if(!d||g.floor!==d.floor-1)return;const w=wearerOf(d.who),[x,y]=g.big?[p.x+58,p.y-46]:[W/2+62,250];g.graves.push({x,y,n:d.who});g.bub={t:5,text:w.die,at:()=>({x,y})};log(d.who+' (the dare)',w.die)}
export function startFloor(){const f=floorAt(g.floor);g.big=null;setWorld(null);g.en=[];g.under=[];g.shots=[];g.ps=[];g.clouds=[];g.allies=[];g.bombs=[];g.timers=[];g.bolts=[];g.orbs=[];g.drops=[];g.graves=[];g.decals=[];g.door=false;g.spawnQ=[];g.mult=(1+g.floor*.3)*(g.floor>=EB()?1.12**(g.floor-EB()+1):1);if(g.room==='ride')boarding();p.x=W/2;p.y=Y1-30;p.face=-Math.PI/2;g.banner=null;
 if(g.room==='shop'||g.room==='shrine'){g.mode='between';renderSide();return g.room==='shop'?showShop():showShrine()}
 g.crowd=!f.sp.some(([t])=>EN[t].boss);
 for(const[t,n]of f.sp)for(let i=0;i<Math.round(n*(EN[t].boss?1:D().cnt*floorUp(D(),g.floor,g.act2)[2]*(g.crowd?CROWD[t][0]:1)));i++)g.spawnQ.push(t);shuffle(g.spawnQ);if(aboard())thin();const el=g.room==='elite';if(el)g.spawnQ=g.spawnQ.slice(0,Math.max(2,Math.round(g.spawnQ.length*.7)));
 g.spT=1;g.mode='play';const tip=g.floor===0&&store.mourned===0;g.banner={t:tip||el?4.5:2.6,text:`Floor ${g.floor+1}: ${f.name}${el?' (Elite)':''}`,sub:tip?(matchMedia('(pointer:coarse)').matches?'Drag anywhere to move. You attack automatically. Tap your three skill buttons, and Ult when the blue bar over your head is full.':'Move with WASD. You attack automatically. E, R and F cast your class skills. Space unleashes your ultimate when the blue bar over your head is full.'):el?'Teal ring: fast. Red ring: tough. Green ring: splits.':''};if(g.wild){wildFloor();dareGrave();funFloor();if(aboard()){g.banner.text='Moving Day';g.banner.sub='Bonus ride! Knock them over the side.';g.banner.t=4}else if(g.ride&&g.floor<5)g.banner.text=g.banner.text.replace(f.name,RIDE_NAMES[g.floor]);if(g.big&&g.choose&&!tip&&!el&&(store.sawBig||0)<2){store.sawBig=(store.sawBig||0)+1;save();g.banner.t=5;g.banner.sub='Find the gate. Its guards hold it shut. The rest of the floor is up to you.'}else if(g.choose&&!tip&&!store.sawKeg&&g.floor===0&&g.props.some(o=>o.k==='keg')){store.sawKeg=1;save();g.banner.t=4.5;g.banner.sub='New: walk into a powder keg to kick it at the monsters. Hit them into pits.'}else if(g.choose&&!tip&&!el&&!store.sawLeap&&beast()){store.sawLeap=1;save();g.banner.t=5;g.banner.sub='New: the green button lets you wear a monster. Hurry back, your wearer is left without armour!'}}if(g.choose&&!g.crowd&&(store.sawBoss||0)<2){store.sawBoss=(store.sawBoss||0)+1;save();g.banner.t=5.5;g.banner.sub='Red marks show where the next big attack lands. Step out in time, then strike while the boss is worn out.'}renderSide()}
// at: a pack's meeting point, so a wave arrives in groups worth one big swing
export function spawn(type,at){const d=EN[type],cr=g.crowd&&CROWD[type],up=floorUp(D(),g.floor,g.act2),m=up[0]*(cr?cr[1]:1)*(d.boss&&g.floor>=EB()?g.mult/2.2:type==='gary'?1:g.mult)*D().hp;let x,y,k=0;do{x=rnd(X0+20,X1-20);y=rnd(Y0+20,Y1-20);k++}while(Math.hypot(x-p.x,y-p.y)<170&&k<40);if(at&&!d.boss){if(at.x===undefined){at.x=x;at.y=y}else{x=clamp(at.x+rnd(-42,42),X0+20,X1-20);y=clamp(at.y+rnd(-42,42),Y0+20,Y1-20)}}if(d.boss){x=W/2;y=Y0+70}g.en.push({type,x,y,hp:d.hp*m,max:d.hp*m,spd:d.spd*D().spd,r:d.r,dmg:d.dmg*(1+g.floor*.1)*D().dm*up[1]*(cr?CROWD_DMG:1),w:cr?1/cr[0]:1,t:rnd(0,3),cd:rnd(1.2,2.6),kx:0,ky:0,burn:0,flash:0,vx:0,vy:0,mode:'walk',mt:0,say:null,age:0});const e=g.en[g.en.length-1];if(type==='beetle')e.cd=rnd(1.5,2.5);else if(type==='mole')e.up=rnd(1.2,2.2);else if(type==='acolyte')e.cd=rnd(1.5,2.5);else if(type==='mimic'){e.under=1;e.mode='hide'}if(type==='gary'&&g.cur&&g.cur.gary){const k=1+.25*g.cur.gary;e.hp*=k;e.max*=k;e.spd*=k}const ce=!d.boss&&g.room!=='elite'&&g.cur&&Math.random()<.25*(g.cur.elite||0);if(!d.boss&&(g.room==='elite'||ce)){e.mod=pick(['fast','tough','splits']);if(e.mod==='fast')e.spd*=1.6;if(e.mod==='tough'){e.hp*=2;e.max*=2}if(ce){e.hp*=1.5;e.max*=1.5;e.dmg*=1.2;e.ce=1}}if(g.wild)wildSpawn(g.en[g.en.length-1]);burst(x,y,'#b08bd1',10,80)}
// cosmetic-only randomness, kept off Math.random so seeded runs (bot, tests) are unchanged
let cseed=7;const crnd=()=>(cseed=(cseed*16807)%2147483647)/2147483647;
export function burst(x,y,c,n,s){for(let i=0;i<n;i++){const a=rnd(0,7),v=rnd(.3,1)*s;g.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:rnd(.3,.7),c,r:rnd(1.5,3)})}}
export function txt(x,y,s,c){g.parts.push({x,y,vx:0,vy:-40,t:0,life:.8,c,txt:s})}
export function shoot(x,y,ux,uy,v,kind,d){g.shots.push({x,y,vx:ux*v,vy:uy*v,kind,d,fr:false})}
export function update(dt){
 g.t+=dt;if(g.corr>=100&&g.choose&&!store.maxCorr)store.maxCorr=1;g.shake=Math.max(0,g.shake-dt*30);if(g.banner&&(g.banner.t-=dt)<=0)g.banner=null;
 if(g.bub&&(g.bub.t-=dt)<=0)g.bub=null;if(g.abub&&(g.abub.t-=dt)<=0)g.abub=null;
 if(g.flash&&(g.flash.t-=dt)<=0)g.flash=null;for(const r of g.rings)r.t+=dt;g.rings=g.rings.filter(r=>r.t<.4);for(const b of g.bolts)b.t+=dt;g.bolts=g.bolts.filter(b=>b.t<.22);for(const d of g.decals)d.t+=dt;g.decals=g.decals.filter(d=>d.t<6);
 for(const q of g.parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.92;q.vy*=.92}g.parts=g.parts.filter(q=>q.t<q.life);if(g.parts.length>500)g.parts.splice(0,g.parts.length-500);
 if(g.mode==='transfer')return updTransfer(dt);if(g.mode==='loose')return updLoose(dt);
 if(g.mode!=='play'){I.wantUlt=false;I.wantSk=[false,false,false];I.fj=null;joy.x=joy.y=0;return}
 if(g.spawnQ.length&&((g.spT-=dt)<=0||g.en.length<(g.crowd?4:2))){const n=Math.min(g.spawnQ.length,(3+g.floor)*(g.crowd?2:1),Math.max(1,ON_SCREEN-g.en.length));let at={};for(let i=0;i<n;i++){if(i%4===0)at={};spawn(g.spawnQ.pop(),g.crowd?at:null)}g.spT=4.5}
 let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x,my=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+joy.y;
 if(p.hop)mx=my=0;const ml=Math.hypot(mx,my);if(ml>.15){mx/=Math.max(1,ml);my/=Math.max(1,ml);p.face=Math.atan2(my,mx);p.walk+=dt*12;p.runA=p.face;p.run=Math.min(1,p.run+dt*4);p.aim=Math.max(0,p.aim-dt/OWN.aimOff)}else{mx=my=0;p.run=Math.max(0,p.run-dt*6);p.aim=Math.min(1,p.aim+dt/OWN.aimT)}
 if(I.wantDash&&g.sp.rocket&&p.dcd<=0){p.dash=.22;p.dcd=.9;p.dashA=null;p.dashV=3.4;p.dhit=null;burst(p.x,p.y+8,'#ffb347',14,120)}I.wantDash=false;
 const v=spd()*(p.dash>0?p.dashV:1)*jog()*brisk()*wade()*(g.toys?toyPace():1);
 if(p.dash>0&&(p.dashA!=null||!ml)){const a=p.dashA!=null?p.dashA:p.face;mx=Math.cos(a);my=Math.sin(a)}else if(p.dash<=0)p.dashA=null;
 p.x=clamp(p.x+mx*v*dt+p.kx*dt,X0+10,X1-10);p.y=clamp(p.y+my*v*dt+p.ky*dt,Y0+12,Y1-10);p.kx*=Math.exp(-9*dt);p.ky*=Math.exp(-9*dt);if(p.dash>0&&p.dhit){for(const e of inR(p.dhit.r))if(!p.dhit.hits.includes(e)){p.dhit.hits.push(e);withPow(p.dhit.pow,()=>p.dhit.fn(e))}}else if(p.dash<=0)p.dhit=null;
 if(p.dash>0&&g.combo.spiked){p.spk=p.spk||[];for(const e of inR(16))if(!p.spk.includes(e)){p.spk.push(e);hit(e,(15+g.arm.chest*4)*3,false,1)}}else if(p.dash<=0)p.spk=null;
 p.inv-=dt;p.atk-=dt*haste()*eager();p.mom-=dt;p.sw=Math.max(0,p.sw-dt*4.5);p.act=Math.max(0,(p.act||0)-dt*4);p.dash-=dt;p.dcd-=dt;
 if(p.dash>0&&Math.random()<.6)g.parts.push({x:p.x+rnd(-4,4),y:p.y+10,vx:0,vy:20,t:0,life:.3,c:'#ffb347',r:2.5});
 if(I.wantUlt)ult();I.wantUlt=false;for(let i=0;i<3;i++){p.scd[i]-=dt;if(I.wantSk[i]){if(!(p.scd[i]>0))opener();skill(i)}I.wantSk[i]=false}
 if(p.hop)p.atk=Math.max(p.atk,.05);if(p.atk<=0){if(store.manual){if(keys.KeyJ||I.mouseHeld||I.wantAtk)fire(p.face)}else{const t=nearest(p.w.beast?BEASTS[p.w.beast].range:CL[p.w.cls].range);if(t)fire(Math.atan2(t.y-p.y,t.x-p.x))}}I.wantAtk=false;
 classTick(dt);updAllies(dt);
 for(const t of g.timers){t.t-=dt;if(t.t<=0){t.done=1;t.f()}}g.timers=g.timers.filter(t=>!t.done);
 for(const b of g.bombs){b.t-=dt;if(b.t<=0){b.dead=1;boom(b.x,b.y,50,b.d);g.shake=Math.max(g.shake,6);sfx('kill')}}g.bombs=g.bombs.filter(b=>!b.dead);
 for(const s of g.ps){if(s.home)steer(s,dt);s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.life<=0||s.x<X0||s.x>X1||s.y<Y0||s.y>Y1){fizz(s);if(s.aoe)boom(s.x,s.y,s.aoe,s.d*.6,null,s.ac);if(s.land)s.land(s.x,s.y);s.dead=1;continue}
  for(const e of g.en){if(e.dead||s.hits.includes(e))continue;if(Math.hypot(e.x-s.x,e.y-s.y)<e.r+5+(s.wd||0)){s.hits.push(e);if(s.raise)e.raise=1;if(s.pois){e.pois=Math.min(5,(e.pois||0)+1);e.poisT=4;e.poisD=s.d*.65}hit(e,s.d*(s.kind==='holy'&&e.type==='skel'?2:1),s.c,s.mini||s.thin?.12:.35);if(s.mini){s.dead=1;break}if(!s.thin)onHit(e,s);if(s.pierce<=0)fizz(s,e);if(s.aoe)boom(s.x,s.y,s.aoe,s.d*.6,e,s.ac);if(s.sp)splash(s,e);if(s.land)s.land(s.x,s.y);if(s.cloud)addCloud(e.x,e.y,s.cloud,s.cloudD||s.d*.65);if(s.kind==='fire'&&(!s.el||s.el==='fire'))e.burn=Math.max(e.burn,3);if(s.pierce--<=0){s.dead=1;break}}}}
 g.ps=g.ps.filter(s=>!s.dead);updOrbs(dt);
 let hallow=0;for(const c of g.clouds){c.t-=dt;if(c.fol){c.x+=(p.x-c.x)*Math.min(1,dt*6);c.y+=(p.y-c.y)*Math.min(1,dt*6)}if(c.heal&&Math.hypot(p.x-c.x,p.y-c.y)<c.r){if(c.holy)hallow=Math.max(hallow,c.heal);else mend(c.heal*dt)}if((c.tick-=dt)<=0){c.tick=.5;for(const e of g.en.slice())if(!e.dead&&Math.hypot(e.x-c.x,e.y-c.y)<c.r+e.r){if(c.holy||c.drain)gemCloud(c,e);if(c.holy||e.dead)continue;if(c.fire){e.burn=Math.max(e.burn||0,1.5);continue}e.pois=Math.min(5,(e.pois||0)+1);e.poisT=4;e.poisD=Math.max(e.poisD||0,c.d)}}}g.clouds=g.clouds.filter(c=>c.t>0);if(hallow)mend(hallow*dt);
 if(p.w.regen)mend(p.w.regen*dt);
 for(const e of g.en)updEnemy(e,dt);
 for(const e of g.under)updUnder(e,dt);
 // burrowed moles and hidden mimics live in g.under, where attacks, skills and auto-aim can't reach them
 {const down=g.en.filter(e=>e.under&&!e.dead),up=g.under.filter(e=>!e.under&&!e.dead);g.en=g.en.filter(e=>!e.dead&&!e.under).concat(up);g.under=g.under.filter(e=>e.under&&!e.dead).concat(down)}
 for(let i=0;i<g.en.length;i++)for(let j=i+1;j<g.en.length;j++){const a=g.en[i],b=g.en[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,o=a.r+b.r-d;if(o>0){const ux=dx/d*o/2,uy=dy/d*o/2;a.x-=ux;a.y-=uy;b.x+=ux;b.y+=uy}}
 for(const s of g.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.life!==undefined&&(s.life-=dt)<=0){s.dead=1;continue}if(s.kind!=='key'&&(s.x<X0||s.x>X1||s.y<Y0-6||s.y>Y1)){s.dead=1;continue}if(!s.fr&&g.home&&Math.hypot(g.home.x-s.x,g.home.y-s.y)<13){s.dead=1;hurtHome(s.d,s.vx,s.vy);continue}
  if(s.fr){const pr=g.combo.prism;s.hit2=s.hit2||[];for(const e of g.en)if(!e.dead&&!s.hit2.includes(e)&&Math.hypot(e.x-s.x,e.y-s.y)<e.r+4){hit(e,s.d*(pr?2.25:1.5),false);if(pr)s.hit2.push(e);else{s.dead=1;break}}}
  else if(Math.hypot(p.x-s.x,p.y-s.y)<13&&p.dash<=0){if(p.bulw>0){s.vx*=-1.3;s.vy*=-1.3;s.fr=true;gemBlock();blocked(s.d);burst(s.x,s.y,'#ffe08a',6,80);continue}if(p.w.cls==='crusader'&&angd(Math.atan2(s.y-p.y,s.x-p.x),p.face)<1.2+.15*g.arm.chest){s.dead=1;gemBlock();blocked(s.d);burst(s.x,s.y,'#ffe08a',6,80);continue}if(g.sp.mirror){s.vx*=-1.3;s.vy*=-1.3;s.fr=true;burst(s.x,s.y,'#ffffff',6,80)}else if(p.inv<=0){hurt(s.d,s.vx,s.vy,s.kind);s.dead=1}}}
 g.shots=g.shots.filter(s=>!s.dead);
 for(const d of g.drops){d.t+=dt;const dx=p.x-d.x,dy=p.y-d.y,l=Math.hypot(dx,dy)||1;const calm=g.big&&g.big.quiet>.25&&l<420;if(g.big&&!d.in){d.in=1;hold(d,5)}if(l<80*(1+.5*MI('magnet'))||g.door||calm){const v=g.door?700:calm?480:260;d.x+=dx/l*v*dt;d.y+=dy/l*v*dt}if(l<14){d.dead=1;if(d.k==='soul'){gainSoul(d.v*(g.leg.furnace?2:1))}else if(d.k==='coin'){g.scrap+=d.v;wish('coin',d.v);sfx('coin');txt(p.x,p.y-26,'+'+d.v,'#f2c14e')}else if(d.k==='gear')gear(d.s);else if(d.k==='snack')eat();else{const hh=g.noheal?10:20;mend(hh);sfx('heal');txt(p.x,p.y-26,'+'+hh,'#ef6a47')}}}
 g.drops=g.drops.filter(d=>!d.dead);
 if(g.big)bigTick(dt);if(g.wild)wildTick(dt);funTick(dt);
 if(!g.door&&(g.big?leaving():!g.spawnQ.length&&!g.en.length&&!g.under.length)){g.door=true;g.exitT=g.big?.7:1.3;sfx('door');g.banner={t:1.3,text:g.big?'Down we go!':'Room cleared!'};if(g.room==='fight'&&p.w&&!g.noheal){const h=Math.min(maxHp()-p.hp,maxHp()*.2);if(h>0){p.hp+=h;txt(p.x,p.y-30,`+${Math.round(h)} HP`,'#7ee081')}}voice(pick(ARM.door))}
 if(g.door&&(g.exitT-=dt)<=0)floorDone();
 if(MI('regen')&&p.w)mend(.3*MI('regen')*dt);
 if(p.hp<=0&&g.mode==='play'){if(p.beast)burstOut();else die()}
}
export function nearest(r){let b=null,bd=r;for(const e of g.en){if(e.dead||g.big&&!sees(p.x,p.y,e.x,e.y))continue;const d=Math.hypot(e.x-p.x,e.y-p.y)-e.r;if(d<bd){bd=d;b=e}}return b}
export function roll(m){const am=gemAmbush(),c=Math.random()<crit()||am>0||p.spook>0,rage=(p.w.cls==='berserker'?1+(1-clamp(p.hp/maxHp(),0,1))*1.5:1)*(p.rage>0?1.5:1);return[dmg()*m*(c?2+.5*g.up.keen:1)*(am?am*.75:1)*rage,c]}
export function pshot(ang,v,kind,m,o){if(!p.w)return;const[d,c]=roll(m);g.ps.push(Object.assign({x:p.x+Math.cos(ang)*12,y:p.y-4+Math.sin(ang)*12,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,kind,d,c,hits:[],pierce:0,life:1.6},o||{}))}
export function melee(ang,range,arc,m){range*=g.area||1;p.sw=1;p.swR=range;p.swA=arc;p.swAng=ang;let any=false;
 for(const e of g.en){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<range+e.r&&(angd(Math.atan2(e.y-p.y,e.x-p.x),ang)<arc||d<e.r+12)){const[dd,c]=roll(m);hit(e,dd,c);onHit(e);any=true}}
 if(g.wild)wildMelee(ang,range,arc);
 for(const s of g.shots)if(!s.fr&&Math.hypot(s.x-p.x,s.y-p.y)<range){s.dead=1;burst(s.x,s.y,'#ddd',4,60)}
 if(any)g.shake=Math.max(g.shake,3)}
export function fire(ang){if(p.w.beast)return beastFire(ang);const k=p.w.cls,C=CL[k],L=g.arm.gaunt;p.face=ang;p.act=1;p.atk=C.cd*(p.frenzy>0?.45:1)*(p.rage>0?.7:1)*(k==='goose'?1-.1*L:1)/(1+.2*g.up.swift+.05*MI('haste'))/(p.mom>0?1.3:1)/gemHaste();sfx(C.melee?'swing':'shoot');
 const fan=(n,sp,fn)=>{for(let i=0;i<n;i++)fn(ang+(i-(n-1)/2)*sp)},mm=n=>1-.12*(n-1),n0=g.ps.length,rx=gemReach();
 gemAttack(ang,()=>{
 if(k==='crusader')melee(ang,58+10*L+rx,1.4,1.1+.15*L);
 else if(k==='berserker')melee(ang,56+8*L+rx,Math.PI,1+.15*L);
 else if(k==='goose')melee(ang,46+rx,1.3,.75);
 else if(k==='assassin')pshot(ang,380,'dagger',.55,{life:.45,pois:1,sp:36,cloud:L?18+10*L:0});
 else if(k==='mage'){const n=1+L;fan(n,.18,a=>pshot(a,250,'fire',1.1*mm(n),{aoe:58}))}
 else if(k==='necro'){const n=nb(L);fan(n,.2,a=>pshot(a,200,'bone',.95*mm(n),{sp:54}))}
 else if(k==='ranger'){const n=1+L;fan(n,.12,a=>pshot(a,360,'arrow',.75*mm(n),{pierce:99,sp:26}))}
 else if(k==='bard'){const n=1+L;fan(n,.25,a=>pshot(a+rnd(-.08,.08),220,'note',.62*mm(n),{sp:56}))}
 else pshot(ang,260,'holy',.95,{sp:40+8*L})});
 if(on('split'))fork(n0);beat();const taken=[],st=steady();for(let i=n0;i<g.ps.length;i++){const s=g.ps[i];if(s.free)continue;if(own('fizz'))s.fizz=1;s.d*=st;s.home=1;s.tg=seekTarget(s,taken);if(s.tg)taken.push(s.tg)}}
// Homing basic attacks: each shot locks onto the closest monster roughly ahead of it, preferring one its
// siblings in the same fan have not taken (so a fan still spreads),
// then turns towards it. A shot whose target dies or burrows (or that pierced it) looks for the next one ahead.
export function seekTarget(s,taken){const a=Math.atan2(s.vy,s.vx),reach=Math.hypot(s.vx,s.vy)*s.life+30;let b=null,bs=1e9;
 for(const e of g.en){if(e.dead||e.under||s.hits.includes(e))continue;const dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy);if(d>reach+e.r)continue;if(g.big&&!sees(s.x,s.y,e.x,e.y))continue;
  let da=Math.abs(Math.atan2(dy,dx)-a);if(da>Math.PI)da=2*Math.PI-da;if(da>.7&&d>e.r+10)continue;const sc=d*(1+2*da)*(taken&&taken.includes(e)?3:1);if(sc<bs){bs=sc;b=e}}return b}
function steer(s,dt){let e=s.tg;if(!e||e.dead||e.under||s.hits.includes(e))e=s.tg=seekTarget(s);if(!e)return;
 const v=Math.hypot(s.vx,s.vy),a=Math.atan2(s.vy,s.vx),dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy);let da=Math.atan2(dy,dx)-a;
 if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;const tr=(d<70?18:7)*dt,na=a+Math.max(-tr,Math.min(tr,da));s.vx=Math.cos(na)*v;s.vy=Math.sin(na)*v}
export function addCloud(x,y,r,d){const c=g.clouds.find(c=>Math.hypot(c.x-x,c.y-y)<r*.6);if(c){c.t=2;c.r=r;c.d=Math.max(c.d,d);return}g.clouds.push({x,y,r,d,t:2,tick:0});if(g.clouds.length>6)g.clouds.shift()}
export function onHit(e,s){if(!p.w)return;gemHit(e,s);ownHit(e);const k=p.w.cls,boss=isB(e),heal=v=>{mend(v)};
 if(k==='crusader')e.stun=Math.max(e.stun||0,boss?.1:.35);
 else if(k==='necro')e.slow=2;
 else if(k==='ranger'&&Math.random()<.25&&!e.dead){e.root=boss?.2:.8;txt(e.x,e.y-e.r-16,'pinned','#c9a26b')}
 else if(k==='bard'){heal(1);if(Math.random()<danceP()&&!e.dead)e.stun=boss?.3:1.2}
 else if(k==='berserker')heal(2);
 else if(k==='goose'&&Math.random()<GOO.steal){g.scrap++;txt(e.x,e.y-e.r-16,'+1 scrap','#f2c14e');heal(snackHp())}
 else if(k==='cleric')heal(1.5)}
// Every class's shots also reach the monsters next to the one they hit. The one they hit gets nothing extra, so a lone boss notices no difference.
function splash(s,e){let n=0;for(const o of g.en)if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<s.sp+o.r){hit(o,s.d*.5,false,.2);n++;if(s.pois&&!o.dead){o.pois=Math.min(5,(o.pois||0)+1);o.poisT=4;o.poisD=Math.max(o.poisD||0,s.d*.65)}if(s.kind==='bone')o.slow=2}if(n){const c=CL[p.w.cls].col;g.rings.push({x:e.x,y:e.y,r:s.sp,t:.12,c});burst(e.x,e.y,c,5,s.sp*3)}}
export function boom(x,y,r,d,skip,c){burst(x,y,c||'#ff8a3d',14,r*3);g.rings.push({x,y,r,t:0,c:c||'#ff8a3d'});if(g.wild)wildBoom(x,y,r);for(const e of g.en)if(e!==skip&&!e.dead&&Math.hypot(e.x-x,e.y-y)<r*(g.area||1)+e.r)hit(e,d,false,.5)}
export function ally(k,x,y,life){if(k==='skel'&&own('big'))return raiseBig(x,y,life*allyStay());if(k==='skel')life=contract(life);g.allies.push({k,x,y,t:life*allyStay(),cd:.3,spd:k==='goose'?140:k==='ghost'?120:95,d:dmg()*allyUp()*(k==='goose'?.35:k==='ghost'?.8:.5),walk:0,face:1});burst(x,y,k==='goose'?'#ffffff':'#5fe3c0',10,90)}
export function updAllies(dt){for(const a of g.allies){a.t-=dt;a.cd-=dt;a.walk+=dt*10;if(hopStep(a,dt)||ownAlly(a,dt))continue;let b=null,bd=1e9;for(const e of g.en){const d=Math.hypot(e.x-a.x,e.y-a.y);if(d<bd&&(!g.big||sees(a.x,a.y,e.x,e.y))){bd=d;b=e}}
  const wy=g.big&&!b?around(a):null,tx=b?b.x:wy?wy.x:p.x,ty=b?b.y:wy?wy.y:p.y,dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy)||1;a.face=dx;
  if(b&&d<b.r+(a.big?18:9)){if(a.cd<=0&&!allyHit(a)){a.cd=.6/quick(a);hit(b,a.d,false,.3);bite(a,b)}}else if(b||d>40){const v=a.spd*(a.rat>0?1.4:1)*dt;a.x+=dx/d*v;a.y+=dy/d*v}}
 const gone=own('bones')?g.allies.filter(a=>a.t<=0&&a.k==='skel'):[];g.allies=g.allies.filter(a=>a.t>0);crumble(gone)}
export function classTick(dt){const k=p.w.cls;p.stealth-=dt;p.frenzy-=dt;ownTick(dt);
 if(g.corr>50&&p.hp>1){took('corruption',(g.corr-50)/50*3*dt);p.hp=Math.max(1,p.hp-(g.corr-50)/50*3*dt);if(Math.random()<dt*6)g.parts.push({x:p.x+rnd(-7,7),y:p.y-6,vx:rnd(-8,8),vy:-35,t:0,life:.7,c:'#b05cff',r:2});if(!g.drainSaid){g.drainSaid=true;voice('Mm. You taste better than you look.')}}
 if(g.ulock>0)g.ulock-=dt;else g.ult=Math.min(100,g.ult+dt*(1+kept('fury'))*(1+g.corr/100)*(1+g.arm.helm*.25)*(1+.25*g.up.ult)*(1+.1*MI('ultc')));
 if(p.holy>0){p.holy-=dt;mend(5*dt);if((p.aura=(p.aura||0)-dt)<=0){p.aura=.3;for(const e of g.en)if(Math.hypot(e.x-p.x,e.y-p.y)<75+e.r)hit(e,dmg()*.5,false,.8)}}
 if(p.bulw>0)p.bulw-=dt;if(p.rage>0){p.rage-=dt;if(Math.random()<dt*8)g.parts.push({x:p.x+rnd(-8,8),y:p.y-4,vx:0,vy:-40,t:0,life:.5,c:'#ef6a47',r:2})}}
export function ult(){if(g.mode!=='play'||g.ult<100||!p.w||p.w.beast||p.hop)return;opener();wish('ult');g.ult=0;g.ulock=ULOCK;const pw=1+.2*g.up.ult,k=p.w.cls,d0=dmg()*pw,C=CL[k];sfx('ult');g.shake=10;g.flash={t:.4,c:C.col};say(pick(ULTL[k]));g.banner={t:1.6,text:C.u};
 if(k==='crusader')p.holy=5*pw;
 else if(k==='assassin'){p.inv=2.5;p.stealth=2.5;for(const e of g.en.slice()){burst(e.x,e.y,'#8a63c4',12,140);e.pois=5;e.poisT=5;e.poisD=d0*.4;hit(e,d0*2.2,true,.5)}}
 else if(k==='mage'){const ts=shuffle(g.en.slice());for(let i=0;i<10;i++){const e=ts[i%Math.max(1,ts.length)],t=.4+i*.14;g.bombs.push({x:e?e.x+rnd(-14,14):rnd(X0+30,X1-30),y:e?e.y+rnd(-14,14):rnd(Y0+30,Y1-30),t,max:t,d:d0*2.5})}}
 else if(k==='necro')for(let i=0;i<Math.round(6*pw);i++)ally('skel',p.x+Math.cos(i)*32,p.y+Math.sin(i)*32,12);
 else if(k==='ranger')for(let w=0;w<3;w++)g.timers.push({t:w*.35,f:()=>withPow(pw,()=>{for(let i=0;i<24;i++)pshot(i/24*Math.PI*2+w*.13,360,'arrow',.9,{pierce:99})})});
 else if(k==='bard'){for(const e of g.en)e.stun=(isB(e)?2:4.5)*pw;mend(maxHp()*.25*pw)}
 else if(k==='berserker')p.frenzy=6*pw;
 else if(k==='goose')for(let i=0;i<Math.round(6*pw);i++)ally('goose',p.x+rnd(-30,30),p.y+rnd(-20,20),10);
 else{for(const e of g.en.slice()){g.rings.push({x:e.x,y:e.y,r:30,t:0,c:'#fff3a0'});hit(e,d0*4,true,1)}mend(maxHp()*.3*pw)}}
export function hit(e,d,c,kf=1){if(e.dead)return;if(e.vuln>0)d*=1.5;if(e.amb>g.t)d*=AMB.dmg;d*=tough(e)*soft(e);d*=gemMul(e);if(c&&g.combo.wildfire)for(const o of g.en)if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<70+o.r)o.burn=Math.max(o.burn||0,2.5);if(g.t-(g.lhs||-1)>.06){sfx(c?'crit':'hit');g.lhs=g.t}e.hp-=d;e.flash=.12;const a=Math.atan2(e.y-p.y,e.x-p.x),kb=(isB(e)||e.lead?40:240)*kf*(g.wild&&(g.wild.room||g.wild.ride)?RX.push:1)*(g.cart&&g.cart.on?0:1);if(!g.wild||kb>Math.hypot(e.kx,e.ky)){e.kx=Math.cos(a)*kb;e.ky=Math.sin(a)*kb}num(e,d,c);g.parts.push({x:e.x+crnd()*8-4,y:e.y+crnd()*8-6,vx:0,vy:0,t:0,life:.12,c:'#fff',r:c?9:6,spark:1,rot:crnd()});burst(e.x,e.y,c?'#f2c14e':'#ffffff',c?8:4,100);if(g.sp.fire)e.burn=2.5;if(p.frenzy>0&&p.w)mend(1.5);if(e.hp<=0)kill(e)}
const BURST={slime:'#7bd35a',bat:'#8a63c4',beetle:'#4f86b8',mole:'#9a7650',acolyte:'#f2d46b',mimic:'#f2c14e',mover:'#8fa3bf'};
export function kill(e){if(e.dead)return;e.dead=1;g.kills++;if(e.pack)e.pack.last=e;fell(e);if(g.choose)store.kills=(store.kills||0)+1;sfx(isB(e)?'gary':'kill');const d=EN[e.type];burst(e.x,e.y,BURST[e.type]||'#e9e4d4',18,150);g.parts.push({x:e.x,y:e.y,vx:0,vy:0,t:0,life:.35,c:'rgba(220,210,235,.8)',r:e.r*(isB(e)?1.4:1),poof:1,rot:crnd()});
 const w=e.w||1,n=isB(e)?14:Math.random()<w?1+(Math.random()<.4?1:0):0;for(let i=0;i<n;i++)g.drops.push({x:e.x+rnd(-10,10),y:e.y+rnd(-10,10),k:'coin',v:Math.ceil(d.sc/n*(isB(e)?1:1.5)*(e.mod?2:1)*(1+store.up.scrap*.25)*richer()),t:0});
 if(p.w&&!isB(e)&&!(g.ulock>0)){g.ult=Math.min(100,g.ult+(e.mod?12:4)*w*(1+g.arm.helm*.25)*(1+.25*g.up.ult)*(1+.1*MI('ultc')));if(p.w.cls==='necro'&&(Math.random()<(own('bones')?OWN.rise:.15)||own('big')&&!g.allies.some(a=>a.big))&&g.allies.filter(a=>a.k==='skel').length<4+g.arm.gaunt)ally('skel',e.x,e.y,15)}
 if(e.raise&&p.w&&!isB(e)&&g.allies.filter(a=>a.k==='skel').length<8)ally('skel',e.x,e.y,15);
 if(e.mod==='splits')for(let i=0;i<2;i++)g.en.push({type:'slime',x:e.x+rnd(-12,12),y:e.y+rnd(-12,12),hp:12*D().hp,max:12*D().hp,spd:.9,r:8,dmg:6*D().dm,t:0,cd:9,kx:rnd(-160,160),ky:rnd(-160,160),burn:0,flash:0,vx:0,vy:0});
 if(FEAT.perks)g.drops.push({x:e.x+rnd(-6,6),y:e.y+rnd(-6,6),k:'soul',v:isB(e)?10:e.mod&&!e.ce?3:1,t:0});if(Math.random()<D().heart*w)g.drops.push({x:e.x,y:e.y,k:'heart',t:0});
 gemKill(e);ownKill(e);if(isMage()&&!isB(e)){const c=gemAt(0)?GEMS[gemAt(0).id].col:'#ff8a3d',w=p.w;g.timers.push({t:SPARK.wait,f:()=>{if(p.w===w)boom(e.x,e.y,SPARK.r,dmg()*SPARK.d,e,c)}})}
 if(p.w&&p.w.leech)mend(p.w.leech);
 if(e.type==='landlord'){g.landlordDead=true}
 if(e.type==='gary'){g.garyDead=true;if(g.choose)store.garyKills=(store.garyKills||0)+1;buzz(200);g.shake=16;burst(e.x,e.y,'#f2c14e',60,260);say('Did we… just kill a chest?');setTimeout(()=>voice('Gary had excellent hinges. Mine now.'),1500);g.en.forEach(o=>o!==e&&kill(o))}
 else if(p.w&&Math.random()<.22&&!g.bub)say(pick(p.w.kill))}
// src: what did it, for the bot's statistics
export const took=(k,a)=>{const T=g.took||(g.took={});T[k]=(T[k]||0)+a};
export function hurt(a,vx,vy,src='?'){buzz(18);if(p.holy>0)return;if(p.bulw>0){burst(p.x,p.y,'#ffe08a',6,80);p.inv=.25;gemBlock();blocked(a);return}if(clang()){gemBlock();return}if(p.w.cls==='assassin'&&Math.random()<dodgeP()){p.inv=.35;txt(p.x,p.y-26,'dodge','#5fe3c0');spook();return}if(p.w.cls==='crusader'){blocked(a*.4);a*=.6}if(rally())a*=SX.flagH;if(p.w.cls==='goose'){a*=1-GOO.down;burst(p.x,p.y-6,'#ffffff',7,80)}a=soak(gemHurt(a));sfx('hurt');took(src,a);p.hp-=a;p.hurtT=g.t;p.inv=.7+.1*g.arm.boots;const l=Math.hypot(vx,vy)||1;p.kx=vx/l*260;p.ky=vy/l*260;g.shake=7;burst(p.x,p.y,'#ef6a47',10,120);panic();if(p.hp>0&&isMage()&&!(g.t<(p.flare||0))){p.flare=g.t+SPARK.cd;g.rings.push({x:p.x,y:p.y,r:SPARK.pr,t:0,c:'#ff8a3d'});burst(p.x,p.y,'#ffb347',20,240);for(const e of inR(SPARK.pr)){hit(e,dmg()*SPARK.pd,false,.1);if(!e.dead&&!isB(e)){const a=Math.atan2(e.y-p.y,e.x-p.x);e.kx=Math.cos(a)*SPARK.push;e.ky=Math.sin(a)*SPARK.push;e.stun=Math.max(e.stun||0,.35)}}}
 if(p.hp>0&&Math.random()<.35&&!g.bub)say(pick(p.w.hurt))}
export function updEnemy(e,dt){
 const wax=(g.orbs.length?lure(e):null)||(g.toys?sweet(e):null)||(g.home?prey(e):null),way=g.big&&!wax?around(e):null,T=wax||g.big&&jammed(e,dt,way||p)||way||p,dx=T.x-e.x,dy=T.y-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;if(e.lead){e.stun=Math.min(e.stun||0,.25);e.frz=Math.min(e.frz||0,.4);e.root=0;if(e.mode==='wind')e.stun=e.frz=0}let s=e.spd*60*(e.slow>0?.6:1)*wade(e),vx=0,vy=0;if(e.slow>0)e.slow-=dt;if(e.vuln>0)e.vuln-=dt;
 if(way&&e.cd<.35)e.cd=.35;e.t+=dt;e.age=(e.age||0)+dt;e.flash-=dt;e.bite=Math.max(0,(e.bite||0)-dt);if(e.say&&(e.say.t-=dt)<=0)e.say=null;
 if(e.poisT>0){e.poisT-=dt;{const v=e.pois*e.poisD*dt*poisonRate();e.hp-=v;poisonDrink(v)}if(Math.random()<dt*8)g.parts.push({x:e.x+rnd(-6,6),y:e.y-2,vx:0,vy:-30,t:0,life:.5,c:'#8fdc5a',r:2});if(e.hp<=0)return kill(e)}
 if(e.frz>0||e.stun>0||e.root>0){e.frz-=dt;e.stun-=dt;e.root-=dt;e.x=clamp(e.x+e.kx*dt,X0+e.r,X1-e.r);e.y=clamp(e.y+e.ky*dt,Y0+e.r*.6,Y1-e.r);e.kx*=Math.exp(-8*dt);e.ky*=Math.exp(-8*dt);if(e.burn>0){e.burn-=dt;e.hp-=burnRate()*dt;if(e.hp<=0)return kill(e)}return}
 if(e.burn>0){e.burn-=dt;e.hp-=burnRate()*dt;if(Math.random()<dt*14)g.parts.push({x:e.x+rnd(-6,6),y:e.y-4,vx:0,vy:-40,t:0,life:.45,c:pick(['#ffb347','#ff6b2b']),r:2.5});if(e.hp<=0)return kill(e)}
 if(e.lead){const s0=wax||way?null:p,[u,v]=leadStep(e,dt,s0||T,s);e.x=clamp(e.x+(u+e.kx)*dt,X0+e.r,X1-e.r);e.y=clamp(e.y+(v+e.ky)*dt,Y0+e.r*.6,Y1-e.r);e.kx*=Math.exp(-8*dt);e.ky*=Math.exp(-8*dt);return}
 if(e.scare>g.t&&!isB(e)||e.gold&&!way){if(e.mode==='aim'||e.mode==='cast'||e.mode==='wind')e.mode='walk';e.cd=Math.max(e.cd,.6);e.x=clamp(e.x+(-ux*s*1.3+e.kx)*dt,X0+e.r,X1-e.r);e.y=clamp(e.y+(-uy*s*1.3+e.ky)*dt,Y0+e.r*.6,Y1-e.r);e.kx*=Math.exp(-8*dt);e.ky*=Math.exp(-8*dt);return}
 if(e.type==='slime'){s*=.35+Math.abs(Math.sin(e.t*3));vx=ux*s;vy=uy*s}
 else if(e.type==='skel'){vx=ux*s;vy=uy*s}
 else if(e.type==='bat'){const w=Math.sin(e.t*5)*.9;vx=(ux*Math.cos(w)-uy*Math.sin(w))*s;vy=(uy*Math.cos(w)+ux*Math.sin(w))*s}
 else if(e.type==='gob'){const k=d<130?-1:d>190?1:0;vx=(ux*k-uy*.4)*s;vy=(uy*k+ux*.4)*s;
  // stand still, aim, shoot (one after the other, see fun.js). While aiming cd runs from .4 to 0, which is what the pictures show
  if(fun('aim')){if(e.mode==='aim'){vx=vy=0;e.mt-=dt;e.cd=Math.max(0,.4*e.mt/AIM.aim);if(e.mt>AIM.lock)e.aim=Math.atan2(p.y-e.y,p.x-e.x);if(way||wax){e.mode='walk';e.cd=.6}else if(e.mt<=0){e.mode='walk';e.cd=rnd(1.8,2.6)/D().spd;e.bite=.3;shoot(e.x,e.y,Math.cos(e.aim),Math.sin(e.aim),215,'arrow',e.dmg*AIM.d)}}
   else if((e.cd-=dt)<=.41){if(!way&&!wax&&d<300&&mayAim(e)){e.mode='aim';e.mt=AIM.aim;e.cd=.4;e.aim=Math.atan2(dy,dx)}else e.cd=.41}}
  else if((e.cd-=dt)<=0){e.cd=rnd(1.8,2.6)/D().spd;e.bite=.3;shoot(e.x,e.y,ux,uy,210,'arrow',e.dmg)}}
 else if(e.type==='beetle'){const cs=300*D().spd;
  if(e.mode==='aim'){if((e.mt-=dt)<=0){e.mode='charge';e.mt=.9;e.vx=e.ax*cs;e.vy=e.ay*cs;sfx('swing')}}
  else if(e.mode==='charge'){vx=e.vx;vy=e.vy;e.mt-=dt;const nx=e.x+vx*dt,ny=e.y+vy*dt;if(nx<X0+e.r||nx>X1-e.r||ny<Y0+e.r*.6||ny>Y1-e.r){e.mode='walk';e.stun=1.2;e.cd=rnd(2.4,3.2);g.shake=Math.max(g.shake,4);burst(e.x,e.y,'#c9b8a0',10,110);vx=vy=0}else if(e.mt<=0){e.mode='walk';e.cd=rnd(2.4,3.2)}}
  else{vx=ux*s*.6;vy=uy*s*.6;if((e.cd-=dt)<=0&&d<260){e.mode='aim';e.mt=.6;e.ax=ux;e.ay=uy}}}
 else if(e.type==='mover')[vx,vy]=moverStep(e,dt,T,s,!wax&&!way);
 else if(e.type==='mole'){vx=ux*s;vy=uy*s;if((e.up-=dt)<=0){e.under=1;e.mode='dig';e.mt=2;burst(e.x,e.y+6,'#8a6a45',12,90)}}
 else if(e.type==='acolyte'){const k=d<150?-.6:d>230?1:0;vx=(ux*k-uy*.35)*s;vy=(uy*k+ux*.35)*s;
  if(e.mode==='cast'){vx*=.3;vy*=.3;const t=e.tg;if(!t||t.dead||t.under)e.mode='walk';else if((e.mt-=dt)<=0){t.hp=Math.min(t.max,t.hp+t.max*.25);burst(t.x,t.y,'#7dffa0',10,80);txt(t.x,t.y-t.r-6,'+','#7dffa0');e.mode='walk'}}
  else if((e.cd-=dt)<=0){e.cd=rnd(3,3.6);let b=null,bd=190;for(const o of g.en)if(o!==e&&!o.dead&&o.type!=='acolyte'&&!isB(o)&&o.hp<o.max*.9){const dd=Math.hypot(o.x-e.x,o.y-e.y);if(dd<bd){bd=dd;b=o}}if(b){e.mode='cast';e.mt=.6;e.tg=b}}}
 else if(e.type==='mimic'){if(e.mode==='lunge'){vx=e.vx;vy=e.vy;if((e.mt-=dt)<=0){e.mode='walk';e.cd=rnd(.9,1.3)}}
  else if(e.mode==='wind'){if((e.mt-=dt)<=0){e.mode='lunge';e.mt=.28;e.vx=e.ax*420;e.vy=e.ay*420}}
  else{vx=ux*s*.5;vy=uy*s*.5;if((e.cd-=dt)<=0&&d<170){e.mode='wind';e.mt=.35;e.ax=ux;e.ay=uy}}}
 else if(isB(e))[vx,vy]=updBoss(e,dt,T,s);
 e.x=clamp(e.x+(vx+e.kx)*dt,X0+e.r,X1-e.r);e.y=clamp(e.y+(vy+e.ky)*dt,Y0+e.r*.6,Y1-e.r);e.kx*=Math.exp(-8*dt);e.ky*=Math.exp(-8*dt);
 if(isB(e))return;
 if(wax&&d<e.r+12){if(wax===g.home){e.bite=.35;hurtHome(e.dmg,ux,uy)}else gnaw(e,wax,dt)}
 if((wax||way?Math.hypot(p.x-e.x,p.y-e.y):d)<e.r+11&&p.dash<=0&&p.inv<=0){e.bite=.35;hurt(e.dmg*(e.type!=='gob'&&fun('aim')?AIM.bite:1),ux,uy,e.type);if(g.sp.thorns)hit(e,15+g.arm.chest*4,false)}}
// Burrowed moles travel under the floor towards the wearer, crack the ground for 0.7 s, then pop up and bite.
// Hidden mimics sit still as a scrap pile until the wearer comes close (or the room is otherwise clear), twitch for 0.5 s, then wake.
export function updUnder(e,dt){e.t+=dt;
 if(e.type==='mimic'){if(e.mode==='tell'){if((e.mt-=dt)<=0){e.under=0;e.mode='walk';e.cd=.2;e.age=0;e.say={t:1.4,text:pick(['SURPRISE.','Not loot!','Chomp.'])};burst(e.x,e.y,'#f2c14e',14,120)}}
  else if(Math.hypot(p.x-e.x,p.y-e.y)<70||(!g.en.length&&!g.spawnQ.length)){e.mode='tell';e.mt=.5}return}
 if(e.mode==='dig'){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,v=130*D().spd*dt;if(d>4){e.x+=dx/d*Math.min(d,v);e.y+=dy/d*Math.min(d,v)}if((e.mt-=dt)<=0||d<6){e.mode='tell';e.mt=.7}}
 else if(e.mode==='tell'){if((e.mt-=dt)<=0){e.under=0;e.mode='walk';e.up=rnd(2,3);e.age=0;if(g.big)hold(e,e.r);burst(e.x,e.y,'#8a6a45',18,150);g.shake=Math.max(g.shake,3);const dx=p.x-e.x,dy=p.y-e.y;if(p.w&&Math.hypot(dx,dy)<e.r+20&&p.dash<=0&&p.inv<=0)hurt(e.dmg*1.3,dx||1,dy,e.type)}}}
// what is left of a wearer: the books, a grave, last words
export function bury(w,x,y,pro){mourn();sfx('die');buzz(150);g.lost.push(w);(g.fl=g.fl||{})[g.floor]=(g.fl[g.floor]||0)+1;store.mourned++;if(g.choose){bondUp(w.n,1);const F=store.fallen=store.fallen||{},f=F[w.n]=F[w.n]||{deaths:0,floor:0};f.deaths++;f.floor=Math.max(f.floor,g.floor+1);(store.graves=store.graves||[]).push({n:w.n,c:titleOf(w),floor:g.floor+1,run:(store.runs||0)+1,line:w.die});if(store.graves.length>40)store.graves.shift()}save();g.graves.push({x:x+20,y,n:w.n});if(g.leg.haunt)ally('ghost',x+20,y,12);const gx=x+20,gy=y-14;g.bub={t:3,text:w.die,at:()=>({x:gx,y:gy})};log(w.n,w.die);g.lostPro=!!pro;g.shake=12;burst(x,y,'#5fe3c0',30,180)}
export function die(){bury(p.w,p.x,p.y,p.pro);demote();p.w=null;g.shots=[];if(!letLoose())handOver()}
// the next wearer picks the armour up
export function handOver(){
 const many=g.choose&&g.queue.length>1,nw=many?null:g.queue.shift()||null;g.mode='transfer';g.tr={t:0,nw,pick:many,x:g.big?p.x:W/2,y:g.big?p.y:Y1+10,said:false};setTimeout(()=>voice(pick(ARM.die)),1200);renderSide()}
// Class-themed entrances: the next wearer arrives at the armour in a way that fits their class (drawn by drawEntrance in draw.js).
export const ENT={crusader:1.5,mage:1.4,necro:1.6,assassin:1.1,ranger:1.3,bard:1.5,berserker:1.3,goose:1.4,cleric:1.5};
const part=(x,y,vx,vy,life,c,r,txt)=>g.parts.push({x,y,vx,vy,t:0,life,c,r,txt});
function entFx(E,T){const u=E.t/E.dur,x=T.x,y=T.y,at=(id,v,f)=>{if(u>=v&&!E.fx[id]){E.fx[id]=1;f()}};
 switch(E.k){
 case'crusader':at('a',.05,()=>sfx('swing'));at('land',.45,()=>{sfx('crit');sfx('door');g.shake=16;buzz(70);g.decals.push({k:'crack',x,y:y+10,t:0});g.rings.push({x,y:y+10,r:110,t:0,c:'#c9b8a0'});g.flash={t:.2,c:'#ffffff'};burst(x,y+10,'#9b8b78',34,190);burst(x,y+10,'#ffe08a',10,120)});break;
 case'mage':at('a',0,()=>sfx('absorb'));for(const v of[.1,.2,.3,.4,.5,.6])at('s'+v,v,()=>burst(x+rnd(-18,18),y+rnd(-24,6),'#b88cff',4,60));at('out',.8,()=>{g.rings.push({x,y:y-4,r:40,t:0,c:'#b88cff'});burst(x,y,'#d9c2ff',16,110)});break;
 case'necro':at('a',.02,()=>{sfx('door');g.decals.push({k:'tomb',x:x-26,y:y-2,t:0});g.decals.push({k:'dirt',x,y:y+10,t:0})});for(const v of[.05,.2,.35,.5,.65])at('m'+v,v,()=>{for(let i=0;i<5;i++)part(x+rnd(-34,34),y+rnd(0,12),rnd(-15,15),rnd(-25,-5),1.2,'#6fdc8c',rnd(4,8))});at('b',.4,()=>{burst(x,y+8,'#e9e4d4',12,110);sfx('hit')});at('up',.85,()=>g.rings.push({x,y,r:45,t:0,c:'#6fdc8c'}));break;
 case'assassin':at('a',.05,()=>{sfx('swing');for(let i=0;i<34;i++){const a=rnd(0,7),v=rnd(20,90);part(x,y,Math.cos(a)*v*1.3,Math.sin(a)*v-10,rnd(.7,1.1),i%3?'#6f6878':'#3a3344',rnd(7,14))}});at('b',.7,()=>burst(x,y,'#c9c4b8',8,90));break;
 case'ranger':at('a',0,()=>sfx('swing'));for(let i=1;i<9;i++)at('l'+i,i*.08,()=>{const q=entPos(E,T);part(q.x,q.y-8,rnd(-20,20),rnd(10,40),.9,i%2?'#6aa84f':'#c9a227',2.5)});at('land',.7,()=>{sfx('hit');g.rings.push({x,y:y+10,r:40,t:0,c:'#6aa84f'});burst(x,y+10,'#9b8b78',14,110)});break;
 case'bard':at('a',.15,()=>sfx('coin'));for(const v of[.3,.42,.54,.66,.78])at('n'+v,v,()=>part(x+rnd(-20,20),y-10,rnd(-25,25),-60,1.1,v>.5?'#ff7ac0':'#ffe08a',0,'♪'));at('pose',.62,()=>{sfx('skill');g.rings.push({x,y:y-4,r:55,t:0,c:'#ff7ac0'})});break;
 case'berserker':for(let i=1;i<8;i++)at('d'+i,i*.07,()=>{const q=entPos(E,T);burst(q.x,q.y+10,'#9b8b78',5,60)});at('skid',.55,()=>{sfx('hit');g.decals.push({k:'skid',x,y:y+10,t:0,dir:T.side});burst(x,y+10,'#9b8b78',18,140)});at('roar',.72,()=>{sfx('crit');buzz(40);g.shake=8;g.rings.push({x,y,r:95,t:0,c:'#ef6a47'});g.rings.push({x,y,r:60,t:0,c:'#ffb347'})});break;
 case'goose':for(let i=0;i<7;i++)at('f'+i,i*.1,()=>{const q=entPos(E,T);part(q.x+rnd(-10,10),q.y-6,rnd(-30,30),rnd(15,35),1.2,'#f7f7f2',2.5)});at('land',.72,()=>{sfx('honk');burst(x,y+8,'#f7f7f2',14,100)});break;
 case'cleric':at('a',.12,()=>sfx('heal'));for(const v of[.2,.35,.5,.65])at('g'+v,v,()=>burst(x+rnd(-14,14),y-rnd(0,40),'#ffe08a',5,50));at('land',.78,()=>{sfx('absorb');g.rings.push({x,y,r:60,t:0,c:'#ffe08a'});burst(x,y,'#fff3a0',18,120)});break;}}
// Where the arriving wearer is right now (for trails); mirrors the motion in drawEntrance
export function entPos(E,T){const u=Math.min(1,E.t/E.dur),ez=v=>v*v*(3-2*v);
 if(E.k==='ranger'){const v=Math.min(1,u/.7),sx=g.big?T.x+170*T.side:T.side<0?X0+12:X1-12;return{x:sx+(T.x-sx)*v,y:T.y-Math.sin(v*Math.PI)*110}}
 if(E.k==='berserker'){const v=ez(Math.min(1,u/.55)),sx=g.big?T.x+170*T.side:T.side<0?X0+12:X1-12;return{x:sx+(T.x-sx)*v,y:T.y}}
 if(E.k==='goose'){const v=Math.min(1,u/.72);return{x:T.x+Math.sin(v*9)*16*(1-v),y:T.y-(1-ez(v))*170}}
 if(E.k==='crusader'){const v=clamp((u-.2)/.25,0,1);return{x:T.x,y:T.y-(1-v*v)*H}}
 if(E.k==='cleric'){const v=ez(clamp((u-.2)/.55,0,1));return{x:T.x,y:T.y-(1-v)*80}}
 return{x:T.x,y:T.y}}
export function updTransfer(dt){const T=g.tr;T.t+=dt;for(const e of g.en){e.t+=dt*.3;e.kx*=.9;e.ky*=.9}
 if(T.pick){if(T.t>1.4)showChoose();return}
 if(!T.nw){if(T.t>2.6)gameOver();return}
 if(T.t>1.6){if(!T.ent){const k=ENT[T.nw.cls]?T.nw.cls:'crusader';T.x=p.x;T.y=p.y;T.side=g.big?(Math.random()<.5?-1:1):p.x<W/2?-1:1;T.ent={k,t:0,dur:store.reduceMotion?.01:ENT[k],fx:{}}}
  if(!T.said){T.said=true;g.bub={t:2.4,text:pick(ARM.arrive),at:()=>({x:T.x,y:T.y-56})};log(T.nw.n,g.bub.text)}
  const E=T.ent;E.t+=dt;T.walk=(T.walk||0)+dt*12;if(!E.skip&&!store.reduceMotion)entFx(E,T);if(E.skip||E.t>=E.dur){g.mode='play';g.tr=null;equip(T.nw)}}}
export function floorDone(){if(aboard())return alight();sfx('door');wish('stairs');payGreed();if(p.w)p.earned=true;g.banner=null;g.floor++;if(g.dare&&!g.dareWon&&g.floor>=g.dare.floor){g.dareWon=true;store.daresWon=(store.daresWon||0)+1}store.best=Math.max(store.best,Math.min(g.floor,FLOORS.length));if(g.act2&&g.choose)store.act2Best=Math.max(store.act2Best||0,g.floor);if(g.endless&&g.choose)store.deepest=Math.max(store.deepest||0,g.floor+1);save();if(g.choose)checkAch(null);if(!g.endless&&g.act2&&g.floor>=EB())return winAct2();if(!g.endless&&!g.act2&&g.floor>=FLOORS.length)return win();g.mode='between';g.picked=false;if(!g.noheal)mend(20);g.offers=pile();showBetween()}
// Floor rewards come in three kinds, and each loot screen offers one of each (plus a 4th card with the Armoury perk,
// and a full-heal card half the time):
//  Attack: the weapon tier (class effect, +2 damage) or an attack upgrade (ATK in data.js)
//  Skill:  skill 1 or skill 2: tier I Evolution (new behaviour, −20% cooldown), tier II Mastery (+50% power, −20% cooldown); or the ultimate (+25% charge, +20% power, fills 50% now)
//  Combo:  an extra card once you own both halves of a combo (COMBOS in data.js)
//  Body:   helm, chest, boots or a special piece
const f1=v=>String(Math.round(v*10)/10);
export function offers(){const o={attack:[],skill:[],body:[]};
 if(g.arm.gaunt<4){const t=g.arm.gaunt+1;o.attack.push({k:'tier',kind:'attack',slot:'gaunt',title:`${WPN[p.w.cls].n} ${ROMAN[t]}`,desc:`Attack · ${WPN[p.w.cls].d(t)} · +2 damage`,corr:8})}
 for(const k in ATK)if(g.up[k]<3){const t=g.up[k]+1;o.attack.push({k:'atk',kind:'attack',id:k,title:`${ATK[k].n} ${ROMAN[t]}`,desc:`Attack · ${ATK[k].d(1)}`,corr:8})}
 skillsOf(p.w.cls).forEach((S,i)=>{if(g.up.sk[i]<2){const t=g.up.sk[i]+1;o.skill.push({k:'sk',kind:'skill',i,title:`${S.n} ${ROMAN[t]}`,desc:`Skill · ${t===1?`Evolution: ${S.evo}`:'Mastery: +50% power'} · cooldown ${f1(S.cd*.8**(t-1))} → ${f1(S.cd*.8**t)} s · untouchable ${t>=2?'0.5':'0.3'} s on cast · heals 15% now`,corr:8})}});
 if(g.up.ult<3){const t=g.up.ult+1;o.skill.push({k:'ult',kind:'skill',title:`${CL[p.w.cls].u} ${ROMAN[t]}`,desc:'Ultimate · +25% charge rate · +20% power · fills 50% now',corr:8})}
 for(const k of ['helm','chest','boots'])if(g.arm[k]<4){const t=g.arm[k]+1;o.body.push({k:'tier',kind:'body',slot:k,title:SLOTS[k].tiers[t],desc:`${SLOTS[k].label} · ${SLOTS[k].stat(1)}${k==='chest'?' · heals 20% now':''}`,corr:8})}
 for(const k in SPECIALS)if(!g.sp[k])o.body.push({k:'sp',kind:'body',id:k,title:SPECIALS[k].name,desc:`Special · ${SPECIALS[k].desc}`,corr:14});
 const r=[];for(const kind of ['attack','skill','body'])if(o[kind].length){const c=pick(o[kind]);r.push(c);o[kind].splice(o[kind].indexOf(c),1)}
 const rest=[...o.attack,...o.skill,...o.body];for(let n=(store.up.cards?1:0)+(g.leg.pockets?1:0);n>0&&rest.length;n--){const c=pick(rest);r.push(c);rest.splice(rest.indexOf(c),1)}
 if(g.cur&&g.cur.loot&&r.length>2)r.splice(Math.floor(Math.random()*r.length),1);rollRarity(r);
 const cb=Object.keys(COMBOS).filter(k=>!g.combo[k]&&COMBOS[k].req());if(cb.length){const k=pick(cb);r.push({k:'combo',kind:'combo',id:k,title:`Combo: ${COMBOS[k].n}`,desc:`Combo · ${COMBOS[k].d}`,corr:10})}
 if(Math.random()<.5||r.length<2)r.push({k:'heal',kind:'heal',title:'A Good Polish',desc:'Full heal',corr:-15});return shuffle(r)}

// Each loot card rolls a rarity: Rare adds a free Absorb level; a Legendary roll adds one unique card not yet owned
// to the pile (at most one per pile), so the pile keeps its Attack/Skill/Body choices.
export function rollRarity(r){const legs=Object.keys(LEG).filter(k=>!g.leg[k]&&(FEAT.perks||k!=='furnace'));let leg=null;for(let i=0;i<r.length;i++){const x=Math.random();
 if(x<RARE.l){if(!leg&&legs.length){const k=legs[Math.floor(Math.random()*legs.length)];leg={k:'leg',kind:'legendary',id:k,rar:'l',title:LEG[k].n,desc:`Legendary · ${LEG[k].d}`,corr:5}}}
 else if(FEAT.perks&&x<RARE.l+RARE.r&&!(g.cur&&g.cur.loot))r[i]={...r[i],rar:'r',desc:r[i].desc+' · Gleaming: +1 Absorb level'}}if(leg)r.push(leg);return r}
// Bonds deepen when a wearer dies in the armour or escapes in it; level-ups are shown on the end screen.
export function bondUp(n,v){if(!BONDS[n])return;const B=store.bond=store.bond||{},l0=bondLv(n);B[n]=(B[n]||0)+v;const l1=bondLv(n);if(l1>l0)g.bondUps.push({n,lv:l1})}
// Souls fill the Absorb bar. A full bar banks a level without stopping the fight; the perks are picked once the floor is cleared (showMini in ui.js)
export function gainSoul(v){if(!FEAT.perks)return;g.soul+=v;while(g.soul>=soulNeed(g.soulLv)){g.soul-=soulNeed(g.soulLv);g.soulLv++;g.pendingMini++;if(p.w){txt(p.x,p.y-44,'Level '+(g.soulLv+1)+'!','#9be7ff');sfx('skill')}}}
