// Swap gems (trial): a second version of a skill. The gem sits in the armour (g.alt) and works for every class that has a
// second version of that skill; for the others it sleeps. Upgrades of the skill count for both versions.
// Element gems shape these skills too: the skill gets the gem's name g and strength k, as the third skills do.
import {SK,awayA,isB} from './data.js';
import {bolt,flames,freeze,ground,heal,near,poison,puddle,strike,D} from './gems.js';
import {ally,boom,burst,dmg,g,hit,maxHp,nearest,p,txt} from './game.js';
import {add,crowd,inside,stun,touch} from './third.js';
import {widen} from './help.js';
import {X0,X1,Y0,Y1,clamp,pick} from './state.js';
import {sfx} from './audio.js';

// Numbers to tune
export const SW={hailR:92,hailT:4,hailTick:.2,hailD:.55,waxT:3,waxHp:8,waxD:2.2,waxR:80,rattleT:4,rattleD:.5,shiftN:5,shiftT:7,sermonT:2.4,sermonD:.45,sermonHeal:.003,sermonL:200,candleT:7,candleHeal:.06,candleD:.4,candleR:85};
const ring=(x,y,r,c)=>g.rings.push({x,y,r,t:0,c}),ev=()=>g.skL>=1,nobody=i=>{p.scd[i]=.6;txt(p.x,p.y-28,'Nobody near','#ffffff')},call=id=>(k,base)=>base({g:id,k});

// ---- Mage: Hailstorm ----
function hailstorm({g:el,k=1}={}){const t=nearest(340)&&crowd();if(!t)return nobody(0);sfx('freeze');p.face=Math.atan2(t.y-p.y,t.x-p.x);const[x,y]=inside(t.x,t.y);add({k:'hail',tw:el,gk:k,x,y,r:SW.hailR,tick:0,n:0,q:[],big:ev(),d:dmg()*SW.hailD})}
function hailStep(o,dt){o.t+=dt;const c=crowd();if(c&&o.t<SW.hailT){const a=Math.atan2(c.y-o.y,c.x-o.x),v=Math.min(60*dt,Math.hypot(c.x-o.x,c.y-o.y));o.x+=Math.cos(a)*v;o.y+=Math.sin(a)*v}
 if((o.tick-=dt)<=0&&o.t<SW.hailT){o.tick=SW.hailTick;o.n++;const L=near(o.x,o.y,o.r),R=o.r*(g.area||1);let x,y;if(L.length&&Math.random()<.65){const e=pick(L);x=e.x;y=e.y}else{const a=Math.random()*7,d=Math.sqrt(Math.random())*R;x=o.x+Math.cos(a)*d;y=o.y+Math.sin(a)*d}o.q.push({x,y,t:.28,big:o.big&&o.n%5===0,n:o.n})}
 for(const s of o.q)if((s.t-=dt)<=0){const r=s.big?62:36;boom(s.x,s.y,r,o.d*(s.big?2.2:1),null,o.tw==='fire'?'#ff7a2e':'#bfeaff');
  for(const e of near(s.x,s.y,r)){e.slow=Math.max(e.slow||0,1);touch(o,e);if(s.big)freeze(e,1.2);if(o.tw==='frost')freeze(e,.45+.1*o.gk);if(o.tw==='fire'){e.burn=Math.max(e.burn||0,3);hit(e,o.gd*.16*o.gk,false,0)}}
  if(o.tw==='storm'&&s.n%3===0){const e=near(s.x,s.y,90)[0];if(e){bolt({x:e.x,y:e.y,sky:1},e);strike(e,o.gd*.3*o.gk)}}}
 o.q=o.q.filter(s=>s.t>0);if(o.t>=SW.hailT&&!o.q.length)o.dead=1}

// ---- Mage: Wax Double. Ordinary monsters go for it instead of you (updEnemy in game.js) ----
function waxDouble({g:el,k=1}={}){const a=awayA(),x=p.x,y=p.y;p.x=clamp(p.x+Math.cos(a)*100,X0+10,X1-10);p.y=clamp(p.y+Math.sin(a)*100,Y0+12,Y1-10);p.inv=Math.max(p.inv,.5);burst(x,y,'#ffe9c2',16,120);burst(p.x,p.y,'#ffb347',10,110);add({k:'wax',tw:el,gk:k,x,y,r:SW.waxR,life:SW.waxT*(ev()?1.5:1),hp:SW.waxHp*(ev()?1.5:1),ev:ev(),zap:.3,face:p.face,d:dmg()*SW.waxD})}
function waxStep(o,dt){o.t+=dt;if(o.tw==='storm'&&(o.zap-=dt)<=0){o.zap=.5;for(const e of near(o.x,o.y,130).slice(0,2)){bolt({x:o.x,y:o.y-16},e);strike(e,o.gd*.3*o.gk)}}
 for(const s of g.shots)if(!s.fr&&s.kind!=='key'&&Math.hypot(s.x-o.x,s.y-o.y)<14){s.dead=1;o.hp--;burst(s.x,s.y,'#ffe9c2',4,60)}
 if(o.t<o.life&&o.hp>0)return;o.dead=1;g.shake=Math.max(g.shake,6);boom(o.x,o.y,o.r,o.d,null,'#ffb347');for(const e of near(o.x,o.y,o.r)){touch(o,e);e.burn=Math.max(e.burn||0,3)}if(o.ev||o.tw==='fire')flames(o.x,o.y,o.r*.8,3);
 if(o.tw==='fire')boom(o.x,o.y,o.r*1.25,o.gd*.8*o.gk,null,'#ff7a2e');if(o.tw==='frost'){ring(o.x,o.y,o.r*1.2,'#7fdcff');burst(o.x,o.y,'#e4fbff',24,240);for(const e of near(o.x,o.y,o.r*1.2)){hit(e,o.gd*.4*o.gk,false,.2);freeze(e,1.6+.3*o.gk)}}}
export const lure=e=>{if(isB(e))return null;for(const o of g.orbs)if(o.k==='wax'&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<240)return o;return null};
export function gnaw(e,o,dt){if((e.gn=(e.gn||0)-dt)>0)return;e.gn=.7;e.bite=.35;o.hp--;burst(o.x,o.y,'#ffe9c2',5,70)}

// ---- Necromancer: Rattle ----
const bones=()=>g.allies.filter(a=>a.k==='skel');
function rattle({g:el,k=1}={}){const t=nearest(360)&&crowd();if(!t)return nobody(0);const min=ev()?4:2;for(let i=0;i<min&&bones().length<min;i++)ally('skel',p.x+(i-1)*18,p.y+6,15);sfx('honk');ring(p.x,p.y,40,'#5fe3c0');
 bones().forEach((a,i)=>{const b=i*2.4,r=i?18+7*Math.sqrt(i):0,[x,y]=inside(t.x+Math.cos(b)*r,t.y+Math.sin(b)*r);a.rat=SW.rattleT;a.t=Math.max(a.t,SW.rattleT+1);a.el=el;a.gk=k;a.hop={x0:a.x,y0:a.y,x,y,t:-i*.05,d:dmg()*SW.rattleD*(a.big?1+.35*a.n:1),r:a.big?70:44,ar:g.area||1,ev:ev()}})}
// moves an ally that is in the air; true: nothing else to do for it
export function hopStep(a,dt){if(a.rat>0)a.rat-=dt;const H=a.hop;if(!H)return false;H.t+=dt;const u=clamp(H.t/.38,0,1);a.face=H.x-H.x0;a.x=H.x0+(H.x-H.x0)*u;a.y=H.y0+(H.y-H.y0)*u;a.h=Math.sin(u*Math.PI)*46;if(u<1)return true;a.hop=null;a.h=0;
 widen(H.ar,()=>{boom(a.x,a.y,H.r,H.d,null,'#5fe3c0');for(const e of near(a.x,a.y,H.r)){bite(a,e);if(H.ev)stun(e,.8)}});return true}
export const quick=a=>a.rat>0?2:1;
// what a skeleton's hit does with an element gem behind it
export function bite(a,e){if(!a.el||e.dead)return;if(a.el==='venom')poison(e,1);else if(a.el==='blood')heal(maxHp()*.004*a.gk);else if(a.el==='frost'){e.slow=Math.max(e.slow||0,1.5);e.chl=(e.chl||0)+1;if(e.chl>=3&&!(e.frz>0))freeze(e,.8+.1*a.gk)}else if(a.el==='fire')e.burn=Math.max(e.burn||0,2)}

// ---- Necromancer: Night Shift ----
function nightShift({g:el,k=1}={}){const n=ev()?SW.shiftN+3:SW.shiftN,old=new Set(g.allies);ring(p.x,p.y,70,'#5fe3c0');for(let i=0;i<n&&bones().length<14;i++){const a=i/n*Math.PI*2,[x,y]=inside(p.x+Math.cos(a)*36,p.y+Math.sin(a)*32);ally('skel',x,y,SW.shiftT)}
 for(const a of bones())if(!old.has(a)||a.big){a.el=el;a.gk=k}
 if(el==='venom')puddle(p.x,p.y,80,D('venom')*.3*k);if(el==='frost'){ring(p.x,p.y,110,'#7fdcff');for(const e of near(p.x,p.y,110)){hit(e,D('frost')*.4*k,false,.2);freeze(e,1.2+.2*k)}}}

// ---- Cleric: Long Sermon, a beam that turns towards the nearest monster ----
function longSermon({g:el,k=1}={}){const t=nearest(300);if(!t)return nobody(0);sfx('heal');add({k:'sermon',tw:el,gk:k,x:p.x,y:p.y,a:Math.atan2(t.y-p.y,t.x-p.x),who:p.w,r:SW.sermonL,w:15,tick:0,n:0,life:SW.sermonT+(ev()?1.6:0),d:dmg()*SW.sermonD});if(el==='iron'){p.bulw=Math.max(p.bulw,1+.25*k);ring(p.x,p.y,40,'#b9c9d9')}}
function sermonStep(o,dt){o.t+=dt;if(p.w!==o.who||o.t>o.life){o.dead=1;return}o.x=p.x;o.y=p.y;const t=nearest(300);if(t){let d=Math.atan2(t.y-p.y,t.x-p.x)-o.a;d=Math.atan2(Math.sin(d),Math.cos(d));o.a+=clamp(d,-5*dt,5*dt)}
 if((o.tick-=dt)>0)return;o.tick=.2;o.n++;const A=g.area||1,c=Math.cos(o.a),s=Math.sin(o.a);let n=0;for(const e of g.en.slice()){if(e.dead||e.under)continue;const x=e.x-p.x,y=e.y-p.y,u=x*c+y*s;if(u<-e.r||u>o.r*A+e.r||Math.abs(y*c-x*s)>o.w*A+e.r)continue;n++;hit(e,o.d*(e.type==='skel'?2:1),false,.08);touch(o,e);if(o.tw==='fire'&&!e.dead){e.burn=Math.max(e.burn||0,3);hit(e,o.gd*.12*o.gk,false,0)}}
 if(n)heal(maxHp()*SW.sermonHeal*Math.min(3,n));if(o.tw==='holy'&&o.n%3===1){const u=50+(o.n*37)%120;ground(p.x+c*u,p.y+s*u,42,3)}}

// ---- Cleric: Vigil Candle ----
function vigil({g:el,k=1}={}){const[x,y]=inside(p.x+(p.x>(X0+X1)/2?-34:34),p.y+4);sfx('heal');ring(x,y,SW.candleR,'#ffd76a');add({k:'candle',tw:el,gk:k,x,y,r:SW.candleR,tick:.2,life:SW.candleT,ev:ev(),d:dmg()*SW.candleD,hx:g.hx||1});if(el==='holy')ground(x,y,SW.candleR,SW.candleT);if(el==='iron'){p.bulw=Math.max(p.bulw,1.6+.3*k);ring(p.x,p.y,50,'#b9c9d9')}if(el==='fire')flames(x,y,SW.candleR*.8,SW.candleT)}
function candleStep(o,dt){o.t+=dt;if((o.tick-=dt)<=0&&o.t<o.life){o.tick=.5;if(Math.hypot(p.x-o.x,p.y-o.y)<o.r*(g.area||1))heal(maxHp()*SW.candleHeal*.5*o.hx);for(const e of near(o.x,o.y,o.r)){hit(e,o.d+(o.tw==='fire'?o.gd*.18*o.gk:0),false,.05);e.burn=Math.max(e.burn||0,1.5);touch(o,e)}}
 if(o.t<o.life)return;o.dead=1;if(o.ev)boom(o.x,o.y,o.r,o.d/SW.candleD*2,null,'#ffd76a');else burst(o.x,o.y,'#ffd76a',14,100)}

export const STEP2={hail:hailStep,wax:waxStep,sermon:sermonStep,candle:candleStep};
export const ALT={
 mage:[{n:'Hailstorm',cd:8,d:'Ice falls on the crowd for 4 s and follows it · 55% damage for each stone · slows',f:hailstorm,evo:'every fifth stone is huge and freezes what it hits'},
  {n:'Wax Double',cd:9,d:'Hop away and leave a fake you · monsters attack it for up to 3 s · then it explodes for 220% damage',f:waxDouble,evo:'it lasts half as long again and leaves burning wax'}],
 necro:[{n:'Rattle',cd:7,d:'Your skeletons leap into the crowd for 50% damage each and attack twice as fast for 4 s · raises up to two first',f:rattle,evo:'landing also stuns, and up to four are raised first'},
  {n:'Night Shift',cd:12,d:'Five skeletons climb out around you and work for 7 s',f:nightShift,evo:'eight skeletons'}],
 cleric:[{n:'Long Sermon',cd:8,d:'A holy beam for 2.4 s · 45% damage five times a second to all in line (×2 on skeletons) · heals you while it hits',f:longSermon,evo:'goes on for 4 s'},
  {n:'Vigil Candle',cd:13,d:'A candle at your side for 7 s · heals 6% of your health a second while you are near it · burns monsters around it',f:vigil,evo:'goes out with a 200% blast'}]};
// the skill in slot i of a class right now
export const skAt=(i,cls=p.w.cls)=>g&&g.alt&&g.alt[i]&&ALT[cls]&&ALT[cls][i]||SK[cls][i];
export const skillsOf=cls=>SK[cls].map((_,i)=>skAt(i,cls));
// swap gems a pile may offer
export const swaps=()=>[0,1].filter(i=>!g.alt[i]&&ALT[p.w.cls]&&ALT[p.w.cls][i]);
export const TWIST2={
 Hailstorm:{fire:{n:'Cinder Rain',d:'Glowing cinders instead of ice: every one hits harder and burns',f:call('fire')},frost:{n:'Whiteout',d:'Every stone freezes what it hits',f:call('frost')},storm:{n:'Thunderhail',d:'Every third stone brings a bolt of lightning down with it',f:call('storm')}},
 'Wax Double':{fire:{n:'Roman Candle',d:'A second, bigger explosion that leaves burning ground',f:call('fire')},frost:{n:'Ice Sculpture',d:'Shatters and freezes everything around it',f:call('frost')},storm:{n:'Lightning Rod',d:'Strikes two monsters near it twice a second for as long as it stands',f:call('storm')}},
 Rattle:{venom:{n:'Rotten Teeth',d:'Every hit of theirs poisons',f:call('venom')},blood:{n:'Thirsty Bones',d:'Every hit of theirs heals you a little',f:call('blood')},frost:{n:'Cold Hands',d:'Their hits slow, and every third one freezes',f:call('frost')}},
 'Night Shift':{venom:{n:'Graveyard Shift',d:'They climb out of a poison cloud, and their hits poison',f:call('venom')},blood:{n:'Blood Drive',d:'Every hit of theirs heals you a little',f:call('blood')},frost:{n:'Cold Storage',d:'Freezes everything close to you as they climb out, and their hits slow',f:call('frost')}},
 'Long Sermon':{holy:{n:'Open-Air Mass',d:'Lights holy ground along the beam',f:call('holy')},iron:{n:'Stern Lecture',d:'You block everything for the first moments',f:call('iron')},fire:{n:'Fire and Brimstone',d:'Burns everything it touches, for more damage',f:call('fire')}},
 'Vigil Candle':{holy:{n:'Altar Candle',d:'Stands on wide holy ground',f:call('holy')},iron:{n:'Storm Lantern',d:'You block everything for the first two seconds',f:call('iron')},fire:{n:'Bonfire',d:'Burns harder, on burning ground',f:call('fire')}}};
