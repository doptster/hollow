// Helper gems (trial): two slots that change how all skills behave, whoever wears the armour. Each has a price.
// skill() in data.js casts through castSkill(), so no skill needs to know about them.
import {MI} from './data.js';
import {gemCast} from './gems.js';
import {skAt} from './swap.js';
import {boom,burst,dmg,g,maxHp,p,txt,withPow} from './game.js';

// Numbers to tune. The texts below state them, so keep the two in step.
export const HP={wide:1.35,wideD:.9,focus:1.5,focusR:.8,echo:.4,echoCd:1.25,echoT:.5,echoShock:1.6,splitD:.85,splitSide:.3,over:1.4,overT:1.4,overD:.85,second:1.3,secondD:.85,shieldMax:.2,price:1.5,priceHp:.03,panicAt:.3,panicCd:10};
export const HELP={
 wide:{n:'Wide',col:'#ffb0e4',up:'Skills cover 35% more ground: wider circles, bigger shots',cost:'Skills deal 10% less damage'},
 focus:{n:'Focus',col:'#ff6f5e',up:'Skills deal 50% more damage',cost:'Skills cover 20% less ground'},
 echo:{n:'Echo',col:'#8fb6ff',up:'Half a second after each skill it happens again, at 40% strength. A skill that moves you echoes as a shockwave',cost:'Skills take 25% longer to recharge'},
 split:{n:'Split',col:'#9be86a',up:'Attacks and skills that shoot send two small extra shots, at 30% strength',cost:'The other shots deal 15% less damage'},
 over:{n:'Overtime',col:'#5fe3c0',up:'Your helpers hit 40% harder and stay 40% longer',cost:'You hit 15% weaker yourself'},
 second:{n:'Second Helping',col:'#ffd98a',up:'You heal 30% more, and healing you have no room for becomes a shield of up to 20% of your health',cost:'You deal 15% less damage'},
 price:{n:'Blood Price',col:'#e0445c',up:'Skills deal 50% more damage',cost:'Each skill costs you 3% of your health'},
 panic:{n:'Panic Button',col:'#ffa24d',up:'When a hit leaves you under 30% health, your first skill goes off by itself, free of charge',cost:'Once every 10 seconds'}};
export const HELP_IDS=Object.keys(HELP);
const SHOOT=['mage','necro','ranger','bard','assassin','cleric'],SUMMON=['necro','goose'],HEAL=['cleric','bard','berserker','necro','goose'];
// does this class get anything out of it? If not the gem sleeps: no gain, no price
export const works=(id,cls=p.w&&p.w.cls)=>id==='split'?SHOOT.includes(cls):id==='over'?SUMMON.includes(cls):true;
export const on=id=>!!(p.w&&g.sup&&(g.sup[0]===id||g.sup[1]===id)&&works(id));
// what a loot pile may offer: nothing you own, nothing that sleeps, not Wide next to Focus, healing only for those who heal
export const wanted=()=>{const c=p.w.cls,has=id=>g.sup.includes(id);return HELP_IDS.filter(id=>!has(id)&&works(id,c)&&!(id==='wide'&&has('focus')||id==='focus'&&has('wide'))&&(id!=='second'||HEAL.includes(c)||g.gems.some(s=>s&&(s.id==='blood'||s.id==='holy'))))};
// the slot a new helper gem goes to: an empty one, else one whose gem is asleep, else none
export const helpSlot=()=>{const e=g.sup.indexOf(null);return e>=0?e:g.sup.findIndex(id=>!works(id))};

// ---- size: everything that f makes (rings, clouds, shots, things in the room, and what follows later) reaches a times as far ----
// While f runs, g.area widens inR, near, boom and melee.
export function widen(a,f){if(!a||a===1||(g.area||1)!==1)return f();
 const r=g.rings.length,s=g.ps.length,t=g.timers.length,o=g.orbs.length,c=new Set(g.clouds);g.area=a;
 try{return f()}finally{g.area=1;for(const q of g.rings.slice(r))q.r*=a;for(const q of g.timers.slice(t)){const f0=q.f;q.f=()=>widen(a,f0)}for(const q of g.orbs.slice(o))q.ar=a;for(const q of g.clouds)if(!c.has(q))q.r*=a;
  for(const q of g.ps.slice(s)){for(const k of['aoe','sp','cloud'])if(q[k])q[k]*=a;q.wd=a>1?6:-1.5;q.sz=a>1?1.3:.85;if(q.land){const f0=q.land;q.land=(x,y)=>widen(a,()=>f0(x,y))}}}}
const size=()=>(on('wide')?HP.wide:1)*(on('focus')?HP.focusR:1),power=()=>(on('wide')?HP.wideD:1)*(on('focus')?HP.focus:1)*(on('price')?HP.price:1);

// ---- casting ----
const MOVES=new Set(['Shield Bash','Blink','Leap Back','Leap Slam','Goose Rush','Wax Double']);
export function castSkill(i,w=1,hx=1,shock=false){const S=skAt(i),L=g.up.sk[i],n=g.ps.length;g.skL=L;g.hx=hx;
 try{widen(size(),()=>withPow((L>=2?1.5:1)*(1+.07*MI('skd'))*w*power(),()=>{if(shock)boom(p.x,p.y,85,dmg()*HP.echoShock,null,HELP.echo.col);else{gemCast(i,o=>S.f(o));if(on('split'))fork(n)}}))}finally{g.skL=0;g.hx=1}}
export const recharge=()=>on('echo')?HP.echoCd:1;
// before and after a skill the player pressed
export function castWith(i,w){if(on('price')){const c=Math.min(p.hp-1,maxHp()*HP.priceHp);if(c>0){p.hp-=c;burst(p.x,p.y,HELP.price.col,8,90);txt(p.x+16,p.y-18,'−'+Math.round(c),HELP.price.col)}}
 castSkill(i,w);
 if(on('echo')){const who=p.w;g.timers.push({t:HP.echoT,f:()=>{if(p.w!==who||g.mode!=='play'||!on('echo'))return;const cd=p.scd;p.scd=cd.slice();g.rings.push({x:p.x,y:p.y,r:30,t:0,c:HELP.echo.col});try{castSkill(i,HP.echo,HP.echo,MOVES.has(skAt(i).n))}finally{p.scd=cd}}})}}
// two more shots, one on each side of the ones there are
export function fork(n){const L=g.ps.slice(n).filter(s=>!s.free);if(!L.length)return;const turn=(s,a)=>{const c=Math.cos(a),q=Math.sin(a);g.ps.push({...s,vx:s.vx*c-s.vy*q,vy:s.vx*q+s.vy*c,hits:[...s.hits],tg:null,thin:1,d:s.d*HP.splitSide,aoe:s.aoe&&s.aoe*.7,sp:s.sp&&s.sp*.7,cloud:0,land:undefined,raise:0})};
 turn(L[0],-.24);turn(L[L.length-1],.24);for(const s of L)s.d*=HP.splitD}

// ---- the other hooks: damage, helpers, healing, getting hurt ----
export const helpDmg=()=>(on('over')?HP.overD:1)*(on('second')?HP.secondD:1);
export const allyUp=()=>on('over')?HP.over/HP.overD:1,allyStay=()=>on('over')?HP.overT:1;
export const healUp=()=>(g.hx||1)*(on('second')?HP.second:1);
export function overflow(v){if(v>0&&on('second'))p.shield=Math.min(maxHp()*HP.shieldMax,(p.shield||0)+v)}
export function soak(a){if(!(p.shield>0))return a;const s=Math.min(p.shield,a);p.shield-=s;burst(p.x,p.y,HELP.second.col,8,110);return a-s}
export function panic(){if(!on('panic')||p.hp<=0||p.hp>=maxHp()*HP.panicAt||g.t<(g.panicT||0))return;g.panicT=g.t+HP.panicCd;const who=p.w;txt(p.x,p.y-52,'PANIC!',HELP.panic.col);g.timers.push({t:.02,f:()=>{if(p.w===who&&g.mode==='play'){const cd=p.scd;p.scd=cd.slice();try{castSkill(0)}finally{p.scd=cd}}}})}
