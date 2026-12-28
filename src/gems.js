// Skill gems (trial). The first two skills each have a gem socket. A gem does four things:
//  1. it changes the skill it sits in (TWIST for the classes it suits, CAST for everyone else),
//  2. it has an effect that is always on (gemHit, gemKill, gemHurt and the small hooks in game.js),
//  3. at level III it adds one big payoff (TOP),
//  4. next to a different gem it sets off a reaction (REACT, or a "twin cast").
// The third skill (third.js) has no socket: it takes its shape from the first gem.
// Gems belong to the armour, so they stay when a wearer dies. A gem is stronger on the classes it suits (PATHS).
import {aimA,isB,inR,ROMAN} from './data.js';
import {boom,burst,dmg,g,hit,maxHp,melee,nearest,offers,p,pshot,txt,withPow} from './game.js';
import {angd,pick,shuffle} from './state.js';
import {mend} from './own.js';
import {HELP,helpSlot,wanted} from './help.js';
import {TWIST2,skAt,swaps} from './swap.js';

export const GEMS={
 fire:{n:'Fire',col:'#ff7a2e',line:'Your hits burn. A burning monster passes the fire on when it dies.',top:'Burning monsters explode when they die'},
 frost:{n:'Frost',col:'#7fdcff',line:'Every fourth hit freezes. Frozen monsters take more damage and shatter when they die.',top:'Shattering freezes everything nearby'},
 storm:{n:'Lightning',col:'#ffe14a',line:'Every third hit sends lightning on to other monsters.',top:'This skill calls a 3 s lightning storm'},
 venom:{n:'Venom',col:'#8fdc5a',line:'Your hits poison. Poisoned monsters burst into a cloud when they die.',top:'Bursts give monsters nearby full poison'},
 shadow:{n:'Shadow',col:'#a77bff',line:'After this skill your next attacks are ambushes: sure critical hits for far more damage.',top:'Every ambush also throws a ring of blades'},
 blood:{n:'Blood',col:'#ff4d6a',line:'Your hits draw blood: extra damage and a little healing. Every kill heals you more.',top:'Every 16th kill starts a 4 s frenzy'},
 iron:{n:'Iron',col:'#b9c9d9',line:'You take less damage, and what is blocked hits back at everything close to you.',top:'Hitting back reaches twice as far and stuns'},
 blade:{n:'Blade',col:'#ff9f5a',line:'You attack faster. Swings reach further, and shots go through a monster.',top:'Every third attack throws a cutting wave'},
 holy:{n:'Holy',col:'#ffd76a',line:'Every eighth hit lights holy ground: it burns monsters and heals you.',top:'Holy ground follows you'}};
export const GEM_IDS=Object.keys(GEMS);
// The three paths each class is offered; these are also the gems that are at full strength on it.
export const PATHS={mage:['fire','frost','storm'],assassin:['venom','shadow','blood'],crusader:['iron','blade','holy'],
 necro:['venom','blood','frost'],ranger:['fire','shadow','storm'],bard:['storm','frost','holy'],berserker:['blade','blood','fire'],goose:['blade','iron','storm'],cleric:['holy','iron','fire']};
const LVK=[0,1,1.5,2.1],OFF=.7;
export const suits=(id,cls=p.w&&p.w.cls)=>!!cls&&PATHS[cls].includes(id);
export const gemLv=id=>{for(const s of g.gems)if(s&&s.id===id)return s.lv;return 0};
export const gk=id=>{const l=gemLv(id);return l?LVK[l]*(suits(id)?1:OFF):0};
const top=id=>gemLv(id)>=3,both=(a,b)=>gemLv(a)>0&&gemLv(b)>0,C=id=>GEMS[id].col;
export const gemCol=()=>{const s=g.gems&&(g.gems[0]||g.gems[1]);return s?GEMS[s.id].col:null};
// Tuning: one number per gem multiplies the damage (or healing) it adds.
export const POW={fire:1.25,frost:1,storm:2.8,venom:1.45,shadow:1.6,blood:2.7,iron:.45,blade:.55,holy:.62};
// The classes fight so differently that one number per gem isn't enough: this evens out the three paths of a class.
export const FIT={necro:{venom:.58,blood:1.7,frost:2.6},ranger:{fire:1.15,shadow:.65,storm:.9},bard:{storm:1,frost:1.35,holy:3},
 berserker:{blade:1.8,blood:1.5,fire:1.75},goose:{blade:6.5,iron:2.6,storm:1.2},cleric:{holy:2.6,iron:.8,fire:1.5}};
export const pw=id=>POW[id]*(p.w&&FIT[p.w.cls]&&FIT[p.w.cls][id]||1),D=id=>dmg()*pw(id);

const later=(t,f)=>g.timers.push({t,f});
export const near=(x,y,r,not)=>g.en.filter(e=>e!==not&&!e.dead&&!e.under&&Math.hypot(e.x-x,e.y-y)<r*(g.area||1)+e.r);
export const heal=v=>{if(v>0&&p.hp>0)mend(v)};
const ring=(x,y,r,c)=>g.rings.push({x,y,r,t:0,c});
export const bolt=(a,b,c=C('storm'))=>{g.bolts.push({x1:a.x,y1:a.y,x2:b.x,y2:b.y,sky:a.sky||0,t:0,c});if(g.bolts.length>24)g.bolts.shift()};
export const ignite=(e,t=3)=>{e.burn=Math.max(e.burn||0,t)};
export const burnRate=()=>8+(gemLv('fire')?D('fire')*.3*gk('fire'):0);
export const poisonRate=()=>1+.2*gk('venom')*pw('venom');
export function poison(e,n){e.pois=Math.min(5,(e.pois||0)+n);e.poisT=4;e.poisD=Math.max(e.poisD||0,D('venom')*.18*Math.max(.7,gk('venom')))}
export function freeze(e,t){if(e.dead)return;e.frz=Math.max(e.frz||0,isB(e)?t*.3:t);e.chl=0;burst(e.x,e.y,'#c9f3ff',6,90);
 if(both('fire','frost')&&e.burn>0){e.burn=0;boom(e.x,e.y,55,D('fire')*.9*gk('fire'),null,'#e8f6ff')}}
export function strike(e,d){if(e.dead)return;const cold=e.frz>0;hit(e,d,false,.2);if(both('frost','storm')&&cold){ring(e.x,e.y,55,C('storm'));for(const o of near(e.x,e.y,55,e))hit(o,d*.8,false,.3)}
 if(both('fire','storm')){ignite(e);boom(e.x,e.y,34,d*.4,e,C('fire'))}}
// Lightning runs from monster to monster; with nobody left to jump to it comes down on the first one again.
function chain(e,n,d){const seen=[e];let a=e;for(let i=0;i<n;i++){let b=null,bd=140;for(const o of g.en)if(!o.dead&&!o.under&&!seen.includes(o)){const q=Math.hypot(o.x-a.x,o.y-a.y)-o.r;if(q<bd){bd=q;b=o}}
  if(!b){if(i||e.dead)return;b=e;a={x:e.x,y:e.y,sky:1}}const from=a,to=b;later(.04+i*.06,()=>{bolt(from,to);strike(to,d)});if(b===e)return;seen.push(b);a=b}}
export function ground(x,y,r,t){const k=gk('holy')||.7,d=D('holy')*.22*k*(top('holy')?1.4:1),c=g.clouds.find(c=>c.holy&&Math.hypot(c.x-x,c.y-y)<c.r*.6);if(c){c.t=Math.max(c.t,t);c.r=Math.max(c.r,r);c.holy=d;return c}
 const n={x,y,r,d:0,t,tick:.1,holy:d,heal:(2+1.2*k)*pw('holy'),fol:top('holy')};g.clouds.push(n);ring(x,y,r,C('holy'));if(g.clouds.length>8)g.clouds.shift();return n}
const onGround=()=>g.clouds.some(c=>c.holy&&Math.hypot(p.x-c.x,p.y-c.y)<c.r);
export const spin=(r,m)=>{if(p.w)melee(p.face,r,Math.PI+.01,m*pw('blade'))};
export const flames=(x,y,r,t)=>g.clouds.push({x,y,r,d:0,t,tick:0,fire:1});

// What a gem adds to any skill (k = strength)
const CAST={
 fire:{d:'also blasts everything close to you and leaves burning ground',f:k=>{boom(p.x,p.y,70,D('fire')*.7*k,null,C('fire'));flames(p.x,p.y,60,3)}},
 frost:{d:'also freezes everything close to you',f:k=>{ring(p.x,p.y,85,C('frost'));for(const e of inR(85))freeze(e,.8+.2*k)}},
 storm:{d:'also strikes the three nearest monsters with lightning',f:k=>zap(3,D('storm')*.7*k)},
 venom:{d:'also leaves a poison cloud',f:k=>g.clouds.push({x:p.x,y:p.y,r:62+5*k,d:D('venom')*.3*k,t:3,tick:0})},
 shadow:{d:'also hides you for a moment and readies ambushes',f:k=>vanish(.6,1+gemLv('shadow'))},
 blood:{d:'also drains everything close to you',f:k=>{ring(p.x,p.y,85,C('blood'));for(const e of inR(85)){hit(e,D('blood')*.6*k,false,.2);sip(e,maxHp()*.01)}}},
 iron:{d:'also makes you block everything for a moment',f:k=>{p.bulw=Math.max(p.bulw,.6+.25*k);ring(p.x,p.y,40,C('iron'))}},
 blade:{d:'also spins your weapon right round you',f:k=>spin(64,.8+.3*k)},
 holy:{d:'also lights holy ground where you stand',f:()=>ground(p.x,p.y,58,4)}};
const zap=(n,d)=>{const L=g.en.filter(e=>!e.dead&&!e.under).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,n);L.forEach((e,i)=>later(.04+i*.05,()=>{bolt({x:e.x,y:e.y,sky:1},e);strike(e,d)}))};
const vanish=(t,n)=>{p.inv=Math.max(p.inv,t);p.stealth=Math.max(p.stealth,t+.3);p.amb=Math.max(p.amb||0,n);burst(p.x,p.y,C('shadow'),16,120)};
export const sip=(e,v)=>{heal(v*pw('blood'));for(let i=0;i<3;i++)g.parts.push({x:e.x,y:e.y,vx:(p.x-e.x)*2,vy:(p.y-e.y)*2,t:0,life:.5,c:C('blood'),r:2.6})};

// The designed skill changes: a new name, what it does, and f(k, base) where base() casts the normal skill
const ev=()=>g.skL>=1;
const call=id=>(k,base)=>base({g:id,k});// the third skills know their gem versions themselves (third.js)
const shots=(base,f)=>{const n=g.ps.length;base();for(const s of g.ps.slice(n))f(s)};
// something that follows a moment later, as strong as the skill was, unless the wearer is gone by then
const then=(t,f)=>{const w=g.pow,who=p.w;later(t,()=>{if(p.w===who&&g.mode==='play')withPow(w,f)})};
const cone=()=>{const a=aimA();return g.en.filter(e=>!e.dead&&!e.under&&Math.hypot(e.x-p.x,e.y-p.y)<150*(g.area||1)+e.r&&angd(Math.atan2(e.y-p.y,e.x-p.x),a)<.7)};// what Power Chord reaches
export const TWIST={
 'Frost Nova':{
  fire:{n:'Flame Nova',d:'Fire instead of ice: heavy damage all round you, and everything burns',f:k=>{ring(p.x,p.y,105,C('fire'));ring(p.x,p.y,70,'#ffb347');flames(p.x,p.y,92,1.4);for(const e of inR(105)){if(ev())e.vuln=3;hit(e,D('fire')*(1+.5*k),false,1.8);ignite(e,4)}}},
  frost:{n:'Deep Freeze',d:'Reaches 40% further and freezes for longer',f:(k,base)=>{base();ring(p.x,p.y,133,C('frost'));for(const e of inR(133)){if(ev())e.vuln=3;freeze(e,2.2+.4*k);hit(e,D('frost')*.35*k,false,.4)}}},
  storm:{n:'Static Nova',d:'Every monster it freezes throws lightning at another',f:(k,base)=>{base();for(const e of inR(95).slice(0,8))chain(e,1,D('storm')*.6*k)}}},
 Blink:{
  fire:{n:'Fire Step',d:'Leaves a trail of burning ground behind you',f:(k,base)=>{const x=p.x,y=p.y;base();for(let i=0;i<4;i++)flames(x+(p.x-x)*i/3,y+(p.y-y)*i/3,40,2.5+.4*k)}},
  frost:{n:'Ice Step',d:'Freezes everything where you stood and where you land',f:(k,base)=>{const o={x:p.x,y:p.y};base();for(const q of[o,{x:p.x,y:p.y}]){ring(q.x,q.y,85,C('frost'));for(const e of near(q.x,q.y,85)){hit(e,D('frost')*.5*k,false,.3);freeze(e,1.2+.3*k)}}}},
  storm:{n:'Thunder Step',d:'Lightning strikes the four monsters nearest to where you land',f:(k,base)=>{const o={x:p.x,y:p.y};base();bolt(o,p);zap(4,D('storm')*.9*k)}}},
 'Fan of Knives':{
  venom:{n:'Viper Fan',d:'Every knife leaves a poison cloud where it hits',f:(k,base)=>{const n=g.ps.length;base();for(const s of g.ps.slice(n))s.cloud=24+4*k}},
  shadow:{n:'Shadow Fan',d:'A second ring of knives follows, and every one of them is a critical hit',f:(k,base)=>{base();p.amb=Math.max(p.amb||0,1+gemLv('shadow'));const w=g.pow,L=g.skL;later(.28,()=>{const n=g.ps.length;g.skL=L;try{withPow(w,base)}finally{g.skL=0}for(const s of g.ps.slice(n)){if(!s.c)s.d*=2;s.c=true;s.el='shadow'}})}},
  blood:{n:'Red Fan',d:'Every knife that hits heals you',f:(k,base)=>{const n=g.ps.length;base();for(const s of g.ps.slice(n))s.leech=maxHp()*.012*k}}},
 'Smoke Bomb':{
  venom:{n:'Plague Bomb',d:'The cloud is far bigger, stronger and lasts 6 s',f:(k,base)=>{base();const c=g.clouds[g.clouds.length-1];c.r*=1.35;c.t=6;c.d*=1+.25*k}},
  shadow:{n:'Vanish',d:'Untouchable for 2.5 s, with extra ambushes ready',f:(k,base)=>{base();vanish(2.5,2+gemLv('shadow'))}},
  blood:{n:'Red Mist',d:'The cloud drinks from every monster in it and heals you',f:(k,base)=>{base();g.clouds[g.clouds.length-1].drain=maxHp()*.006*k}}},
 'Shield Bash':{
  iron:{n:'Ram',d:'A longer charge, and you block everything during it and just after',f:(k,base)=>{base();p.dash=.3;p.bulw=Math.max(p.bulw,.45+.15*k)}},
  blade:{n:'Whirl Charge',d:'Ends in two full spins of your sword',f:(k,base)=>{base();const w=g.pow;for(const t of[.22,.42])later(t,()=>withPow(w,()=>spin(74,.9+.3*k)))}},
  holy:{n:'Blazing Charge',d:'Leaves a path of holy fire',f:(k,base)=>{base();for(const t of[.01,.11,.22])later(t,()=>ground(p.x,p.y,44,3.5))}}},
 Bulwark:{
  iron:{n:'Spiked Bulwark',d:'While you block, hitting back does double damage',f:(k,base)=>{base();p.spikes=g.t+3}},
  blade:{n:'Blade Guard',d:'Blades circle you for as long as you block',f:(k,base)=>{base();const w=g.pow;for(let i=0;i<8;i++)later(.15+i*.35,()=>withPow(w,()=>spin(66,.35+.15*k)))}},
  holy:{n:'Sanctuary',d:'Wide holy ground around you while you block',f:(k,base)=>{base();ground(p.x,p.y,92,4.5)}}},
 'Spell Orb':{
  fire:{n:'Rolling Sun',d:'Leaves burning ground where it rolls and explodes at the end',f:call('fire')},
  frost:{n:'Giant Snowball',d:'Grows as it rolls, freezes whatever it rolls over and bursts at the end',f:call('frost')},
  storm:{n:'Ball Lightning',d:'Strikes the two nearest monsters again and again as it rolls',f:call('storm')}},
 Backstab:{
  venom:{n:'Viper Bite',d:'Fills the monster with poison at once and leaves a cloud around it',f:call('venom')},
  shadow:{n:'Five at Once',d:'Four more stabs on the monsters nearby before you are back',f:call('shadow')},
  blood:{n:'Last Drop',d:'Heals you and finishes off weak monsters. After a kill it is ready again in 1.5 s',f:call('blood')}},
 'Shield Toss':{
  iron:{n:'Anvil Toss',d:'Every bounce shakes and stuns the monsters around it, and you block everything for a moment after the catch',f:call('iron')},
  blade:{n:'Buzzsaw',d:'Three more bounces, faster, and it cuts everything it flies through',f:call('blade')},
  holy:{n:'Halo',d:'Every bounce lights holy ground under the monster it hits',f:call('holy')}},
 // ---- Necromancer ----
 'Bone Spear':{
  venom:{n:'Plague Spear',d:'Leaves a poison cloud in every monster it goes through',f:(k,base)=>shots(base,s=>{s.cloud=26+4*k;s.cloudD=D('venom')*.2*k})},
  blood:{n:'Marrow Spear',d:'Every monster it goes through heals you',f:(k,base)=>shots(base,s=>{s.leech=maxHp()*.02*k;s.d*=1+.1*k})},
  frost:{n:'Icicle Spear',d:'Freezes everything it goes through',f:(k,base)=>shots(base,s=>{s.frz=1.2+.3*k;s.d*=1+.35*k})}},
 'Soul Drain':{
  venom:{n:'Plague Drain',d:'Fills every monster it drains with poison',f:(k,base)=>{base();for(const e of inR(130))poison(e,3+k)}},
  blood:{n:'Feast',d:'Drains each monster a second time, for more damage and more healing',f:(k,base)=>{base();then(.3,()=>{ring(p.x,p.y,130,C('blood'));for(const e of inR(130)){hit(e,D('blood')*.35*k,false,.1);sip(e,maxHp()*.012*k)}})}},
  frost:{n:'Cold Grasp',d:'Freezes everything it drains',f:(k,base)=>{base();ring(p.x,p.y,130,C('frost'));for(const e of inR(130)){hit(e,D('frost')*.8*k,false,.1);freeze(e,1.4+.3*k)}}}},
 // ---- Ranger ----
 'Explosive Arrow':{
  fire:{n:'Firebomb Arrow',d:'A bigger explosion that leaves burning ground',f:(k,base)=>shots(base,s=>{s.aoe*=1.3;s.ac=C('fire');s.land=(x,y)=>{flames(x,y,60,3);for(const e of near(x,y,75)){hit(e,D('fire')*.6*k,false,.2);ignite(e)}}})},
  shadow:{n:'Ghost Arrow',d:'A second arrow follows at once, and it is always a critical hit',f:(k,base)=>{base();p.amb=Math.max(p.amb||0,1+gemLv('shadow'));const L=g.skL;then(.22,()=>{g.skL=L;try{shots(base,s=>{if(!s.c)s.d*=2;s.c=true;s.el='shadow';s.d*=.45+.15*k;s.ac=C('shadow')})}finally{g.skL=0}})}},
  storm:{n:'Thunder Arrow',d:'Calls lightning on up to four monsters where it lands',f:(k,base)=>shots(base,s=>{const d=D('storm')*.3*k;s.land=(x,y)=>{for(const e of near(x,y,120).slice(0,4)){bolt({x:e.x,y:e.y,sky:1},e);strike(e,d)}}})}},
 'Leap Back':{
  fire:{n:'Scorched Leap',d:'Blows up the ground you leap from and leaves it burning',f:(k,base)=>{const x=p.x,y=p.y,d=D('fire')*1.1*k;base();flames(x,y,70,3);boom(x,y,75,d,null,C('fire'))}},
  shadow:{n:'Vanishing Leap',d:'Hides you for 1.2 s, with extra ambushes ready',f:(k,base)=>{base();vanish(1.2,2+gemLv('shadow'))}},
  storm:{n:'Thunder Leap',d:'Lightning strikes every monster you snare',f:(k,base)=>{const L=inR(75).slice(0,8),d=D('storm')*.45*k;base();L.forEach((e,i)=>later(.04+i*.04,()=>{bolt({x:e.x,y:e.y,sky:1},e);strike(e,d)}))}}},
 // ---- Bard ----
 'Power Chord':{
  storm:{n:'Thunder Chord',d:'Every monster it hits throws lightning at another',f:(k,base)=>{const L=cone();base();for(const e of L.slice(0,8))chain(e,1,D('storm')*.45*k)}},
  frost:{n:'Cold Snap',d:'Freezes everything it hits',f:(k,base)=>{const L=cone();base();for(const e of L){hit(e,D('frost')*.8*k,false,0);freeze(e,1.5+.3*k)}}},
  holy:{n:'Hymn',d:'Leaves a path of holy ground from you to the monsters',f:(k,base)=>{base();const a=p.face;for(let i=0;i<4;i++)ground(p.x+Math.cos(a)*42*i,p.y+Math.sin(a)*42*i,44,4)}}},
 Lullaby:{
  storm:{n:'Rude Awakening',d:'Lightning strikes every sleeper just before it wakes',f:(k,base)=>{base();const L=inR(150).slice(0,10),d=D('storm')*.5*k;then(2.2,()=>L.forEach((e,i)=>later(i*.04,()=>{if(!e.dead&&!e.under){bolt({x:e.x,y:e.y,sky:1},e);strike(e,d)}})))}},
  frost:{n:'Winter Lullaby',d:'The sleepers also freeze, so they take more damage and shatter',f:(k,base)=>{base();for(const e of inR(150)){hit(e,D('frost')*.7*k,false,0);freeze(e,2.2+.3*k)}}},
  holy:{n:'Evensong',d:'Wide holy ground that follows you for 6 s',f:(k,base)=>{base();ground(p.x,p.y,95,6).fol=1}}},
 // ---- Berserker ----
 'Leap Slam':{
  blade:{n:'Cleaver Slam',d:'Two full spins of your pan after you land',f:(k,base)=>{base();for(const t of[.18,.38])then(t,()=>spin(78,1+.45*k))}},
  blood:{n:'Red Slam',d:'Drains every monster it hits',f:(k,base)=>{base();for(const e of inR(75)){hit(e,D('blood')*.25*k,false,0);sip(e,maxHp()*.012*k)}}},
  fire:{n:'Meteor Slam',d:'A second, bigger explosion that leaves burning ground',f:(k,base)=>{base();const x=p.x,y=p.y,d=D('fire')*.7*k;flames(x,y,80,3);later(.16,()=>{boom(x,y,100,d,null,C('fire'));for(const e of near(x,y,100))ignite(e)})}}},
 'War Cry':{
  blade:{n:'Kitchen Frenzy',d:'Your pan spins by itself while the cry lasts',f:(k,base)=>{base();for(let i=0;i<8;i++)then(.3+i*.55,()=>spin(74,.6+.25*k))}},
  blood:{n:'Blood Cry',d:'Drains everything close to you once a second while the cry lasts',f:(k,base)=>{base();for(let i=0;i<5;i++)then(.1+i,()=>{ring(p.x,p.y,90,C('blood'));for(const e of inR(90)){hit(e,D('blood')*.16*k,false,0);sip(e,maxHp()*.005*k)}})}},
  fire:{n:'Hot Kitchen',d:'You leave burning ground wherever you walk while the cry lasts',f:(k,base)=>{base();for(let i=0;i<10;i++)then(.05+i*.5,()=>{flames(p.x,p.y,48,1.6);for(const e of inR(52))hit(e,D('fire')*.14*k,false,0)})}}},
 // ---- Goose ----
 Honk:{
  blade:{n:'Sharp Honk',d:'Throws a ring of ten blades',f:(k,base)=>{base();for(let i=0;i<10;i++)pshot(i/10*Math.PI*2,340,'dagger',(.7+.35*k)*pw('blade'),{life:.4,pierce:1,el:'blade',free:1})}},
  iron:{n:'Brass Honk',d:'You block everything for 1 s, and it hits like a wall',f:(k,base)=>{base();const r=80+15*g.arm.gaunt;p.bulw=Math.max(p.bulw,.8+.2*k);ring(p.x,p.y,r,C('iron'));for(const e of inR(r))hit(e,D('iron')*.7*k,false,1.6)}},
  storm:{n:'Thunder Honk',d:'Lightning strikes up to four monsters',f:(k,base)=>{base();zap(4,D('storm')*.3*k)}}},
 'Goose Rush':{
  blade:{n:'Razor Rush',d:'You spin with your wings out all the way',f:(k,base)=>{base();for(const t of[.05,.18,.31])then(t,()=>spin(64,.9+.4*k))}},
  iron:{n:'Cannonball',d:'You block everything during the charge and stun everything where it ends',f:(k,base)=>{base();p.bulw=Math.max(p.bulw,.6+.2*k);then(.3,()=>{g.shake=Math.max(g.shake,6);boom(p.x,p.y,80,D('iron')*1.2*k,null,C('iron'));for(const e of inR(80))e.stun=Math.max(e.stun||0,isB(e)?.2:1)})}},
  storm:{n:'Live Wire',d:'Lightning strikes along the whole charge',f:(k,base)=>{base();for(const t of[.06,.18,.3])then(t,()=>zap(2,D('storm')*.28*k))}}},
 // ---- Cleric ----
 'Holy Nova':{
  holy:{n:'Great Nova',d:'Hits harder and leaves wide holy ground where you cast it',f:(k,base)=>{base();ground(p.x,p.y,100,5);for(const e of inR(110))hit(e,D('holy')*.7*k,false,0)}},
  iron:{n:'Ringing Nova',d:'Stuns everything it hits, and you block everything for 1 s',f:(k,base)=>{base();p.bulw=Math.max(p.bulw,.7+.2*k);ring(p.x,p.y,110,C('iron'));for(const e of inR(110)){hit(e,D('iron')*.6*k,false,.3);e.stun=Math.max(e.stun||0,isB(e)?.3:1.1)}}},
  fire:{n:'Sunburst',d:'A second wave of fire that sets everything alight',f:(k,base)=>{base();flames(p.x,p.y,85,2);then(.2,()=>{boom(p.x,p.y,120,D('fire')*.6*k,null,C('fire'));for(const e of inR(120))ignite(e,4)})}}},
 Mend:{
  holy:{n:'Blessing',d:'Wide holy ground that follows you for 7 s',f:(k,base)=>{base();ground(p.x,p.y,90,7).fol=1}},
  iron:{n:'Patch and Polish',d:'You also block everything for 2 s',f:(k,base)=>{base();p.bulw=Math.max(p.bulw,1.6+.3*k);ring(p.x,p.y,50,C('iron'))}},
  fire:{n:'Phoenix',d:'You heal in a burst of flame that burns everything close to you',f:(k,base)=>{base();boom(p.x,p.y,95,D('fire')*.9*k,null,C('fire'));flames(p.x,p.y,80,3);for(const e of inR(95))ignite(e,4)}}},
 // ---- the other six third skills ----
 'Open Grave':{
  venom:{n:'Plague Pit',d:'The hands poison everything they hold, and the grave ends in a poison cloud',f:call('venom')},
  blood:{n:'Hungry Grave',d:'Every bite of the hands draws blood and heals you',f:call('blood')},
  frost:{n:'Cold Grave',d:'Freezes the crowd instead of holding it, then bursts in ice',f:call('frost')}},
 'Pumpkin Patch':{
  fire:{n:"Jack-o'-Lanterns",d:'They burst into flames and leave burning ground',f:call('fire')},
  shadow:{n:'Night Harvest',d:'Each one throws a ring of shadow blades and readies an ambush',f:call('shadow')},
  storm:{n:'Thunder Pumpkins',d:'Each one calls lightning on up to three monsters',f:call('storm')}},
 'Big Drum':{
  storm:{n:'Thunder Drum',d:'Every beat calls lightning on two monsters',f:call('storm')},
  frost:{n:'Winter Drum',d:'Every second beat freezes everything it reaches',f:call('frost')},
  holy:{n:'Choir Drum',d:'Stands on holy ground, and every beat heals you',f:call('holy')}},
 'Dinner Time':{
  blade:{n:'Chopping Board',d:'Three more spins of your pan once they are at the table',f:call('blade')},
  blood:{n:'Rare Steak',d:'The blow drains everyone at the table and heals you',f:call('blood')},
  fire:{n:'Flambé',d:'The table goes up in flames',f:call('fire')}},
 'Angry Egg':{
  blade:{n:'Razor Egg',d:'The shell flies apart in ten blades',f:call('blade')},
  iron:{n:'Iron Egg',d:'Hits harder, stuns everything around it, and you block everything for 1 s',f:call('iron')},
  storm:{n:'Thunder Egg',d:'Calls lightning on up to five monsters when it hatches',f:call('storm')}},
 'Falling Bell':{
  holy:{n:'Blessed Bell',d:'Leaves wide holy ground where it lands',f:call('holy')},
  iron:{n:'Guardian Bell',d:'You block everything for a moment as it falls',f:call('iron')},
  fire:{n:'Burning Bell',d:'Rings three more times, each time with a wave of fire',f:call('fire')}}};
// The gem that shapes skill i. The third skill follows the first gem.
export const gemAt=i=>i<2?g.gems[i]:g.gems[0]||g.gems[1];
export const twistOf=(cls,i,id)=>{const n=skAt(i,cls).n,T=TWIST[n]||TWIST2[n];return T&&T[id]||null};
export const skillName=i=>{const s=g.gems&&gemAt(i),t=s&&twistOf(p.w.cls,i,s.id);return t?t.n:skAt(i).n};
export const gemDoes=(cls,i,id)=>{const t=twistOf(cls,i,id),S=skAt(i,cls).n;return t?{from:S,to:t.n,d:t.d}:{from:S,to:null,d:`${S} ${CAST[id].d}`}};

// Two different gems react. Pairs without their own reaction share the twin cast.
export const REACT={
 'fire+frost':{n:'Steam',d:'freezing a burning monster makes it burst into scalding steam'},
 'frost+storm':{n:'Superconduct',d:'frozen monsters explode in sparks when lightning hits them or when they die'},
 'fire+storm':{n:'Flashfire',d:'every lightning strike also explodes in flames'},
 'shadow+venom':{n:'Night Venom',d:'an ambush sets off all the poison in a monster at once'},
 'blood+venom':{n:'Leech Poison',d:'poison damage heals you'},
 'blood+shadow':{n:'Red Veil',d:'every kill readies another ambush'},
 'blade+iron':{n:'Riposte',d:'after hitting back, your next attack spins right round for double damage'},
 'holy+iron':{n:'Consecrated Iron',d:'hitting back lights holy ground under you'},
 'blade+holy':{n:'Sunblade',d:'attacks made on holy ground throw a cutting wave'}};
const TWIN={n:'Twin cast',d:'each skill also sets off a small version of the other gem',twin:1};
export const reactOf=(a,b)=>!a||!b||a===b?null:REACT[[a,b].sort().join('+')]||TWIN;

export function gemCast(i,base){const s=gemAt(i);if(!s)return base();const k=gk(s.id),n=g.ps.length,m=g.orbs.length,t=twistOf(p.w.cls,i,s.id);
 if(t)t.f(k,base);else{base();CAST[s.id].f(k)}
 for(const q of[...g.ps.slice(n),...g.orbs.slice(m)])q.el=s.id;
 if(i<2&&s.id==='storm'&&s.lv>=3)for(let j=0;j<12;j++)later(.3+j*.25,()=>{const L=g.en.filter(e=>!e.dead&&!e.under);if(!L.length||!p.w)return;const e=pick(L);bolt({x:e.x,y:e.y,sky:1},e);ring(e.x,e.y,26,C('storm'));strike(e,D('storm')*.42*k)});
 const o=g.gems[i===1?0:1],r=o&&reactOf(s.id,o.id);if(r&&r.twin)CAST[o.id].f(gk(o.id)*.5)}
// Every hit of a weapon or a thrown/shot skill (not explosions, clouds or lightning). s: the shot, if there was one
export function gemHit(e,s){if(s&&s.leech)sip(e,s.leech);if(s&&s.frz)freeze(e,s.frz);if(!g.gems[0]&&!g.gems[1])return;const amb=s?s.amb:p.ambOn;
 if(gemLv('fire'))ignite(e);
 if(gemLv('frost')&&!(e.frz>0)&&!e.dead){e.slow=Math.max(e.slow||0,1.2);e.chl=(e.chl||0)+1;if(e.chl>=(isB(e)?10:4))freeze(e,1+.25*gk('frost'))}
 if(gemLv('storm')&&++g.gc.zap>=3){g.gc.zap=0;chain(e,1+gemLv('storm'),D('storm')*.4*gk('storm'))}
 if(gemLv('venom')&&!e.dead)poison(e,1);
 if(gemLv('blood')&&!e.dead){hit(e,D('blood')*.14*gk('blood'),false,0);heal(maxHp()*.003*gk('blood')*pw('blood'))}
 if(gemLv('holy')&&++g.gc.holy>=8){g.gc.holy=0;ground(e.x,e.y,40,2.5)}
 if(amb&&both('shadow','venom')&&e.pois>0&&!e.dead){const v=e.pois*e.poisD*e.poisT*poisonRate();e.pois=0;e.poisT=0;ring(e.x,e.y,34,C('venom'));burst(e.x,e.y,C('venom'),14,130);hit(e,v,true,.2)}}
export const gemMul=e=>gemLv('frost')?1+(e.frz>0?.4:e.chl>0?.12:0)*gk('frost')*pw('frost'):1;
export function gemKill(e){if(!p.w||!g.gems[0]&&!g.gems[1])return;const cold=e.frz>0;
 if(gemLv('fire')&&e.burn>0){const k=gk('fire');for(const o of near(e.x,e.y,75,e)){ignite(o);g.parts.push({x:e.x,y:e.y,vx:(o.x-e.x)*4,vy:(o.y-e.y)*4,t:0,life:.3,c:C('fire'),r:3.5})}if(top('fire'))later(.08,()=>boom(e.x,e.y,64,D('fire')*.9*k,null,C('fire')))}
 if(gemLv('frost')&&cold){const k=gk('frost');ring(e.x,e.y,62,C('frost'));burst(e.x,e.y,'#e4fbff',22,240);later(.06,()=>{for(const o of near(e.x,e.y,62,e)){hit(o,D('frost')*.8*k,false,.4);if(top('frost'))freeze(o,1.2);else o.chl=(o.chl||0)+2}})}
 if(both('frost','storm')&&cold)chain(e,3,D('storm')*.6*gk('storm'));
 if(gemLv('venom')&&e.pois>0){const k=gk('venom');burst(e.x,e.y,C('venom'),14,140);puddle(e.x,e.y,30+5*k,D('venom')*.22*k);if(top('venom'))for(const o of near(e.x,e.y,72,e)){hit(o,D('venom')*.4*k,false,.2);poison(o,5)}}
 if(gemLv('blood')){sip(e,maxHp()*.014*gk('blood')*(e.w||1));if(top('blood')&&++g.gc.kills>=16){g.gc.kills=0;p.frenzy=Math.max(p.frenzy,4);ring(p.x,p.y,80,C('blood'));txt(p.x,p.y-40,'FRENZY',C('blood'))}}
 if(both('shadow','blood'))p.amb=Math.min(6,(p.amb||0)+1)}
export function puddle(x,y,r,d){const c=g.clouds.find(c=>!c.holy&&!c.fire&&Math.hypot(c.x-x,c.y-y)<r*.6);if(c){c.t=Math.max(c.t,2);c.d=Math.max(c.d,d);c.r=Math.max(c.r,r);return}g.clouds.push({x,y,r,d,t:2.2,tick:0});if(g.clouds.length>10)g.clouds.shift()}
// Iron: called when something is blocked (skill, shield or the gem itself)
export function gemBlock(){if(!gemLv('iron')||g.t<(p.blkT||0))return;p.blkT=g.t+.7;const k=gk('iron'),t=top('iron'),r=t?125:66,d=D('iron')*.9*k*(p.spikes>g.t?2:1);ring(p.x,p.y,r,C('iron'));burst(p.x,p.y,C('iron'),12,170);
 for(const e of inR(r)){hit(e,d,false,.5);if(t)e.stun=Math.max(e.stun||0,isB(e)?.1:.5)}if(gemLv('blade'))p.rip=1;if(gemLv('holy'))ground(p.x,p.y,48,3)}
export const gemHurt=a=>{if(!gemLv('iron'))return a;gemBlock();return a*(1-Math.min(.4,.08*gk('iron')))};
// Basic attacks (fire() in game.js): attack speed, reach, ambushes, waves
export const gemHaste=()=>1+.09*gk('blade'),gemReach=()=>7*gk('blade');
export const gemAmbush=()=>p.ambOn?2+.35*gk('shadow')*pw('shadow'):0;
export function gemAttack(ang,go){if(!g.gems[0]&&!g.gems[1])return go();const n=g.ps.length,rip=p.rip;p.ambOn=p.amb>0;if(p.ambOn){p.amb--;ring(p.x,p.y,30,C('shadow'))}p.rip=0;
 const A=g.gems.filter(Boolean),el=A[g.gc.n++%A.length].id;go();
 for(const s of g.ps.slice(n)){s.el=el;s.amb=p.ambOn;if(s.aoe&&!s.ac)s.ac=C(el);if(gemLv('blade'))s.pierce++}
 if(rip)withPow(2,()=>spin(76,1));
 if(p.ambOn&&top('shadow')){const t=nearest(260)||p,x=t.x,y=t.y;p.ambOn=false;for(let i=0;i<8;i++)pshot(i/8*Math.PI*2,320,'dagger',.45,{life:.35,x,y,el:'shadow',free:1})}
 p.ambOn=false;
 const w=top('blade')&&g.gc.n%3===0,sun=both('blade','holy')&&onGround();if(w||sun)pshot(ang,300,'wave',(w?1.6:1)*pw('blade'),{pierce:99,life:.75,free:1,el:sun&&!w?'holy':'blade'})}
export function gemCloud(c,e){if(c.holy)hit(e,c.holy,false,0);if(c.drain)sip(e,c.drain)}
export const poisonDrink=d=>{if(both('venom','blood'))heal(d*.05*pw('blood'))};

// ---- Loot ----
const card=(o)=>({k:'gem',kind:'gem',corr:8,title:`${GEMS[o.id].n} gem${o.lv>1?' '+ROMAN[o.lv]:''}`,desc:GEMS[o.id].line,...o});
// The first pile is always the choice of a path: three gems for skill 1.
const first=()=>PATHS[p.w.cls].map(id=>card({act:'set',slot:0,id,lv:1}));
// After that each pile has one or two cards for the path: strengthen a gem, add the second one, or swap one that doesn't suit this wearer.
export function pathCards(){const r=[],cls=p.w.cls,own=g.gems.filter(Boolean).map(s=>s.id),free=PATHS[cls].filter(id=>!own.includes(id));
 g.gems.forEach((s,i)=>{if(s&&s.lv<3)r.push(card({act:'up',slot:i,id:s.id,lv:s.lv+1}))});
 r.sort((a,b)=>b.lv-a.lv);
 const empty=g.gems[0]?g.gems[1]?-1:1:0;if(empty>=0&&free.length)r.splice(1,0,card({act:'set',slot:empty,id:pick(free),lv:1}));
 const odd=g.gems.findIndex(s=>s&&!suits(s.id));if(free.length&&(odd>=0||!r.length)){const i=odd>=0?odd:Math.floor(Math.random()*2);r.splice(r.length?1:0,0,card({act:'swap',slot:i,id:pick(free),lv:g.gems[i].lv,old:g.gems[i].id}))}
 return r.slice(0,2)}
// One more card from the second pile on: a helper gem or a swap gem, as long as there is one this wearer can use.
export function extraCard(){if(g.noExtra)return null;const S=swaps(),slot=helpSlot(),H=slot<0?[]:wanted(),swap=S.length&&(!H.length||Math.random()<.45),j=Math.random();
 if(swap){const i=pick(S),was=skAt(i);g.alt[i]=1;const S2=skAt(i);g.alt[i]=0;return{k:'gem',kind:'gem',act:'alt',slot:i,id:'swap',from:was.n,S:S2,corr:8,title:S2.n,desc:S2.d,j}}
 if(!H.length)return null;const id=pick(H);return{k:'gem',kind:'gem',act:'help',slot,id,old:g.sup[slot],corr:8,title:`${HELP[id].n} gem`,desc:HELP[id].up,j}}
export function pile(){if(g.noGems||!p.w)return offers();if(!g.gems[0]&&!g.gems[1])return first();
 const path=pathCards(),x=extraCard(),r=offers(),plain=r.filter(o=>['attack','skill','body'].includes(o.kind));
 while(plain.length>2){const o=plain.splice(Math.floor(Math.random()*plain.length),1)[0];r.splice(r.indexOf(o),1)}
 if(x){path.push(x);while(path.length+r.length>6&&plain.length>1)r.splice(r.indexOf(plain.pop()),1)}return[...path,...shuffle(r)]}
export function takeGem(o){if(o.act==='help'){g.sup[o.slot]=o.id;return}if(o.act==='alt'){g.alt[o.slot]=1;p.scd[o.slot]=0;return}g.gems[o.slot]={id:o.id,lv:o.lv};p.scd[o.slot]=0;if(!o.slot)p.scd[2]=0}
