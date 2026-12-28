// Swap gems (trial): a second version of a skill. The gem sits in the armour (g.alt) and works for every class that has a
// second version of that skill; for the others it sleeps. Upgrades of the skill count for both versions.
// Element gems shape these skills too: the skill gets the gem's name g and strength k, as the third skills do.
import {SK,awayA,isB} from './data.js';
import {bolt,flames,freeze,ground,heal,near,poison,puddle,strike,D} from './gems.js';
import {ally,boom,burst,dmg,g,hit,maxHp,nearest,p,txt} from './game.js';
import {add,crowd,inside,stun,touch} from './third.js';
import {widen} from './help.js';
import {boomerknives,brambleRun,brambleStep,chiliStep,crackStep,crowStep,discoBall,discoStep,earworm,extraSpicy,featherStep,flagStep,flockOff,flockStep,groundbreaker,hotPotato,knivesStep,markStep,pillowFight,priceOnHead,scarecrow,spudStep,warBanner,wormStep} from './swap6.js';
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

export const STEP2={hail:hailStep,wax:waxStep,sermon:sermonStep,candle:candleStep,
 crack:crackStep,flag:flagStep,knives:knivesStep,mark:markStep,crow:crowStep,bramble:brambleStep,worm:wormStep,disco:discoStep,spud:spudStep,chili:chiliStep,flock:flockStep,feather:featherStep};
export const ALT={
 mage:[{n:'Hailstorm',cd:8,d:'Ice falls on the crowd for 4 s and follows it · 55% damage for each stone · slows',f:hailstorm,evo:'every fifth stone is huge and freezes what it hits'},
  {n:'Wax Double',cd:9,d:'Hop away and leave a fake you · monsters attack it for up to 3 s · then it explodes for 220% damage',f:waxDouble,evo:'it lasts half as long again and leaves burning wax'}],
 necro:[{n:'Rattle',cd:7,d:'Your skeletons leap into the crowd for 50% damage each and attack twice as fast for 4 s · raises up to two first',f:rattle,evo:'landing also stuns, and up to four are raised first'},
  {n:'Night Shift',cd:12,d:'Five skeletons climb out around you and work for 7 s',f:nightShift,evo:'eight skeletons'}],
 cleric:[{n:'Long Sermon',cd:8,d:'A holy beam for 2.4 s · 45% damage five times a second to all in line (×2 on skeletons) · heals you while it hits',f:longSermon,evo:'goes on for 4 s'},
  {n:'Vigil Candle',cd:13,d:'A candle at your side for 7 s · heals 6% of your health a second while you are near it · burns monsters around it',f:vigil,evo:'goes out with a 200% blast'}],
 // these twelve are in swap6.js
 crusader:[{n:'Groundbreaker',cd:6,d:'A crack runs away from you · four bursts of 110% damage in a line · stun 0.8 s',f:groundbreaker,evo:'the crack runs half as far again'},
  {n:'War Banner',cd:12,d:'Plant a banner for 7 s · near it you hit 35% harder and take half the damage',f:warBanner,evo:'also hits and stuns everything around it when it lands'}],
 assassin:[{n:'Boomerknives',cd:6,d:'Six poison knives fly out and come back to you · 80% damage each way to everything they pass',f:boomerknives,evo:'nine knives'},
  {n:'Price on Your Head',cd:11,d:'You slip out of reach for 1 s · the toughest monster takes 50% more damage for 6 s · if it dies it bursts for 170% and the price passes on, up to four times · if not, it takes 250%',f:priceOnHead,evo:'passes on up to seven times'}],
 ranger:[{n:'Scarecrow',cd:10,d:'A scarecrow with a bow shoots for you for 8 s · about two arrows a second · 55% damage',f:scarecrow,evo:'two scarecrows'},
  {n:'Bramble Run',cd:9,d:'Run 40% faster for 3 s · brambles grow behind you · they hold monsters, slow them and hurt them for 30% again and again',f:brambleRun,evo:'lasts 5 s'}],
 bard:[{n:'Earworm',cd:7,d:'A worm hums in the ear of one monster after another · 9 bites of 28% · stuns each one as it leaves',f:earworm,evo:'15 bites'},
  {n:'Disco Ball',cd:11,d:'Hangs over the crowd for 5 s · 25% damage twice a second · on every third beat they all have to dance',f:discoBall,evo:'lasts 7 s'}],
 berserker:[{n:'Hot Potato',cd:7,d:'Throw a potato that hops from monster to monster and explodes four times · 120% damage each, the last one bigger · burns',f:hotPotato,evo:'explodes six times'},
  {n:'Extra Spicy',cd:11,d:'Eat a chili and breathe fire for 2.4 s · 45% damage five times a second · burns · you rage meanwhile · heals 20',f:extraSpicy,evo:'lasts 3.6 s'}],
 goose:[{n:'Flock Off',cd:7,d:'Five geese run through the room in a row · 110% damage and a short stun to everybody in the way',f:flockOff,evo:'eight geese'},
  {n:'Pillow Fight',cd:10,d:'A storm of feathers around you for 4 s · 45% damage four times a second · knocks shots out of the air · you run 20% faster',f:pillowFight,evo:'lasts 6 s'}]};
// the skill in slot i of a class right now
export const skAt=(i,cls=p.w.cls)=>g&&g.alt&&g.alt[i]&&ALT[cls][i]||SK[cls][i];
export const skillsOf=cls=>SK[cls].map((_,i)=>skAt(i,cls));
// swap gems a pile may offer
export const swaps=()=>[0,1].filter(i=>!g.alt[i]);
export const TWIST2={
 Hailstorm:{fire:{n:'Cinder Rain',d:'Glowing cinders instead of ice: every one hits harder and burns',f:call('fire')},frost:{n:'Whiteout',d:'Every stone freezes what it hits',f:call('frost')},storm:{n:'Thunderhail',d:'Every third stone brings a bolt of lightning down with it',f:call('storm')}},
 'Wax Double':{fire:{n:'Roman Candle',d:'A second, bigger explosion that leaves burning ground',f:call('fire')},frost:{n:'Ice Sculpture',d:'Shatters and freezes everything around it',f:call('frost')},storm:{n:'Lightning Rod',d:'Strikes two monsters near it twice a second for as long as it stands',f:call('storm')}},
 Rattle:{venom:{n:'Rotten Teeth',d:'Every hit of theirs poisons',f:call('venom')},blood:{n:'Thirsty Bones',d:'Every hit of theirs heals you a little',f:call('blood')},frost:{n:'Cold Hands',d:'Their hits slow, and every third one freezes',f:call('frost')}},
 'Night Shift':{venom:{n:'Graveyard Shift',d:'They climb out of a poison cloud, and their hits poison',f:call('venom')},blood:{n:'Blood Drive',d:'Every hit of theirs heals you a little',f:call('blood')},frost:{n:'Cold Storage',d:'Freezes everything close to you as they climb out, and their hits slow',f:call('frost')}},
 'Long Sermon':{holy:{n:'Open-Air Mass',d:'Lights holy ground along the beam',f:call('holy')},iron:{n:'Stern Lecture',d:'You block everything for the first moments',f:call('iron')},fire:{n:'Fire and Brimstone',d:'Burns everything it touches, for more damage',f:call('fire')}},
 'Vigil Candle':{holy:{n:'Altar Candle',d:'Stands on wide holy ground',f:call('holy')},iron:{n:'Storm Lantern',d:'You block everything for the first two seconds',f:call('iron')},fire:{n:'Bonfire',d:'Burns harder, on burning ground',f:call('fire')}},
 Groundbreaker:{iron:{n:'Fault Line',d:'Stuns for twice as long, and you block everything while it runs',f:call('iron')},blade:{n:'Sword Harvest',d:'Swords come up through the crack: every burst cuts again',f:call('blade')},holy:{n:'Pilgrim\'s Road',d:'Holy ground all along the crack',f:call('holy')}},
 'War Banner':{iron:{n:'Garrison',d:'You block everything at first, and monsters near the banner slow down',f:call('iron')},blade:{n:'Blade Standard',d:'Blades circle the banner and cut whatever comes near',f:call('blade')},holy:{n:'Church Bunting',d:'Stands on wide holy ground',f:call('holy')}},
 Boomerknives:{venom:{n:'Sticky Knives',d:'Every knife leaves a poison cloud where it turns round',f:call('venom')},shadow:{n:'Behind You',d:'On the way back every hit is a critical one',f:call('shadow')},blood:{n:'Homesick Knives',d:'Every hit heals you a little, out and back',f:call('blood')}},
 'Price on Your Head':{venom:{n:'Poisoned Contract',d:'Fills the wanted monster with poison, and its death leaves a poison cloud',f:call('venom')},shadow:{n:'No Witnesses',d:'Every death hides you for a moment and readies an ambush',f:call('shadow')},blood:{n:'Blood Money',d:'Every death heals you',f:call('blood')}},
 Scarecrow:{fire:{n:'Straw on Fire',d:'Shoots burning arrows that explode, and goes up in flames at the end',f:call('fire')},shadow:{n:'Night Watch',d:'Shoots at two monsters at once, and every hit is a critical one',f:call('shadow')},storm:{n:'Weathervane',d:'Every second shot brings a bolt of lightning down',f:call('storm')}},
 'Bramble Run':{fire:{n:'Bushfire',d:'The brambles burn',f:call('fire')},shadow:{n:'Gone to Seed',d:'Nothing can touch you for the first second, and ambushes are ready',f:call('shadow')},storm:{n:'Live Wire',d:'The brambles strike monsters near them with lightning',f:call('storm')}},
 Earworm:{storm:{n:'Bad Reception',d:'Lightning follows it from one head to the next',f:call('storm')},frost:{n:'Brain Freeze',d:'Slows the monster it is in and freezes it as it leaves',f:call('frost')},holy:{n:'Catchy Hymn',d:'Every bite heals you a little',f:call('holy')}},
 'Disco Ball':{storm:{n:'Strobe Light',d:'Lightning strikes two of the dancers on every beat',f:call('storm')},frost:{n:'Ice Disco',d:'Slows the crowd, and every third beat freezes it',f:call('frost')},holy:{n:'Stained Glass',d:'Lights holy ground under the crowd',f:call('holy')}},
 'Hot Potato':{blade:{n:'Crinkle Cut',d:'Blades fly out of every explosion and cut again',f:call('blade')},blood:{n:'Comfort Food',d:'Every explosion heals you',f:call('blood')},fire:{n:'Jacket Potato',d:'Every explosion leaves burning ground',f:call('fire')}},
 'Extra Spicy':{blade:{n:'Sharp Aftertaste',d:'You also spin the pan as you breathe',f:call('blade')},blood:{n:'Bloody Hot',d:'Every monster you burn heals you',f:call('blood')},fire:{n:'Ghost Pepper',d:'Reaches a third further and leaves burning ground',f:call('fire')}},
 'Flock Off':{blade:{n:'Sharp Beaks',d:'Every goose bites as it runs past, for more damage',f:call('blade')},iron:{n:'Armoured Column',d:'Stuns for longer, and you block everything while they set off',f:call('iron')},storm:{n:'Storm Geese',d:'Lightning strikes every second monster they run over',f:call('storm')}},
 'Pillow Fight':{blade:{n:'Razor Down',d:'The feathers reach further and cut deeper',f:call('blade')},iron:{n:'Down Armour',d:'You block everything for the first moments',f:call('iron')},storm:{n:'Static Cling',d:'Lightning strikes two monsters near you twice a second',f:call('storm')}}};
