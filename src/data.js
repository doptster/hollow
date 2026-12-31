// Game content: difficulties, classes and their skills, weapons, armour slots, specials, perks, rooms, enemies, floors, wearers and their lines.
import {sfx} from './audio.js';
import {skillName} from './gems.js';
import {angryEgg,backstab,bigDrum,dinnerTime,fallingBell,openGrave,pumpkins,shieldToss,spellOrb} from './third.js';
import {ally,boom,burst,dmg,g,hit,maxHp,nearest,p,pshot,txt} from './game.js';
import {mend,payback} from './own.js';
import {castWith,recharge,widen} from './help.js';
import {skAt} from './swap.js';
import {trick} from './wild.js';
import {S,X0,X1,Y0,Y1,angd,clamp,store} from './state.js';
// Normal only: multiplies monster [health, damage, number] per floor. Floors 2 to 4 make up for promotions: there a single hit is a little harder than on Cursed (2.38× and 2.55× against 2.3×; health on 3 and 4 is 2% above),
// but Cursed is faster, tougher from floor 1 and still loses more wearers (training/promotions). Floor 1 and Gary (floor 5) stay as they are, so a first run starts gently.
// Floors 6 to 9 only count once a run goes deeper; Endless Descent has its own scaling and is left alone.
// Act II climbs by health, floor by floor (single hits did not get heavier): an average player who beat Gary wins it a bit more than half the time.
export const UP=[[1,1,1],[1.1,1.4,1.2],[1.15,1.5,1.35],[1.15,1.5,1.35],[1,1,1],[1.28,1.3,1.2],[1.5,1.3,1.3],[1.68,1.3,1.3],[1.6,1.2,1]];
export const floorUp=(d,i,deeper)=>d.up&&(i<5||deeper&&i<9)?d.up[i]:[1,1,1];
// Cursed only climbs in Act II, just enough to stay above Normal there
export const UPC=[...Array(5).fill([1,1,1]),[1.15,1,1],[1.35,1,1],[1.51,1,1],[1.44,1,1]];
export const DIFF={easy:{n:'Easy',w:8,hp:1.6,dm:1.1,cnt:1.3,spd:1.1,heart:.1,rust:.75,d:'8 wearers · 1.6× monster HP · 1.1× damage · 1.3× monster count'},normal:{n:'Normal',w:4,hp:2.4,dm:1.7,cnt:1.6,spd:1.2,heart:.06,rust:1,up:UP,d:'4 wearers · 2.4× HP · 1.7× damage · 1.6× count · 20% faster · harder from floor 2'},cursed:{n:'Cursed',w:4,hp:2.7,dm:2.3,cnt:2.2,spd:1.4,heart:.04,rust:1.5,up:UPC,d:'4 wearers · 2.7× HP · 2.3× damage · 2.2× count · 1.5× rust'}};
export const PERKS=[{id:'helm',name:'Pre-dented Helm',cost:[20,45]},{id:'chest',name:'Hand-me-down Chest',cost:[20,45]},{id:'gaunt',name:'Sharpened Start',cost:[20,45]},{id:'boots',name:'Broken-in Boots',cost:[20,45]},
 {id:'queue',name:'Louder Rumours',desc:'One more adventurer comes looking for you each run.',cost:[40,80]},{id:'cards',name:'Bigger Loot Pile',desc:'Choose from 4 loot cards instead of 3.',cost:[60]},
 {id:'special',name:'Heirloom',desc:'Start every run with a random special piece.',cost:[90]},{id:'scrap',name:'Scavenger',desc:'+25% scrap from every coin.',cost:[30,60]}];
export const ROOMS={fight:{n:'Fight',d:'A regular floor full of monsters.'},elite:{n:'Elite',d:'Fewer monsters, but each has a nasty trait. Double scrap.'},shop:{n:'Shop',d:'A side room: spend scrap on healing and new wearers. You still fight this floor after.'},shrine:{n:'Shrine',d:'A side room with something old and hungry. Make a deal, or pray. You still fight this floor after.'},ride:{n:'Moving Day',d:'A bonus ride. Turn your phone sideways and knock everybody off the wagon for scrap. You still fight this floor after.',extra:1}};
export const MODC={fast:'#5fe3c0',tough:'#ef6a47',splits:'#7bd35a'};
const f1=v=>String(Math.round(v*10)/10);
// Attack upgrades: the other Attack cards next to the weapon tier (each up to tier III; effects in game.js)
export const ATK={swift:{n:'Quick Hands',d:L=>`+${L*20}% attack speed`},keen:{n:'Keen Edge',d:L=>`+${L*10}% crit chance, +${L*50}% crit damage`},heavy:{n:'Heavy Hitter',d:L=>`+${L*15}% damage`}};
// skills whose damage the +25% per skill tier applies to (the others only get the shorter cooldown)
export const HIT=new Set(['Shield Bash','Fan of Knives','Smoke Bomb','Frost Nova','Blink','Bone Spear','Soul Drain','Explosive Arrow','Power Chord','Leap Slam','Goose Rush','Holy Nova']);
export const SLOTS={
 helm:{label:'Helm',tiers:['Bucket','Pot Helm','Iron Helm','Horned Helm','Crown of Spite'],stat:t=>`+${t*15}% crit, +${t*25}% ult charge`,c0:'#8d8d8d'},
 chest:{label:'Chest',tiers:['Padded Tunic','Chain Vest','Iron Plate','Spiked Plate','Dragonhide'],stat:(t,b=0)=>`+${t*50-b*25} max HP`+(p&&p.w&&p.w.cls==='crusader'&&t?` · shield ${100+20*t}% size`:''),c0:'#6b6475'},
 gaunt:{label:'Weapon',tiers:['Bare hands','Weapon I','Weapon II','Weapon III','Weapon IV'],stat:(t,b=0)=>`+${t*2-b} damage`+(p&&p.w&&t?` · ${WPN[p.w.cls].d(t)}`:''),c0:'#d64545'},
 boots:{label:'Boots',tiers:['Socks','Sandals','Greaves','Swift Boots','Seven-League Boots'],stat:t=>`+${t*12}% speed, +${f1(t*.1)} s safety after a hit`,c0:'#efe6d6'}
};
// Armour tier colours, a rarity ladder: iron, steel blue, violet, gold.
export const TC=[null,'#b9c2cc','#6fa8dc','#a27bff','#f2c14e'];
// Combo cards: offered as an extra card once you own both halves (effects in game.js)
export const COMBOS={
 wildfire:{n:'Wildfire',d:'Critical hits set monsters nearby on fire',need:'Keen Edge + Smouldering Knuckle',req:()=>g.up.keen>0&&!!g.sp.fire},
 spiked:{n:'Spiked Rush',d:'Dashing through monsters deals 3× thorns damage',need:'Rocket Soles + Hedgehog Plating',req:()=>!!g.sp.rocket&&!!g.sp.thorns},
 prism:{n:'Prism',d:'Reflected shots pierce and do +50% damage',need:'Mirror Visor + a tier II helm',req:()=>!!g.sp.mirror&&g.arm.helm>=2},
 momentum:{n:'Momentum',d:'Each skill you cast gives +30% attack speed for 3 s',need:'Quick Hands + any skill upgrade',req:()=>g.up.swift>0&&g.up.sk.some(t=>t>0)}};
export const SPECIALS={
 fire:{name:'Smouldering Knuckle',desc:'Attacks burn: 20 damage over 2.5 s'},
 thorns:{name:'Hedgehog Plating',desc:'Enemies touching you take 15 damage (+4 per chest tier)'},
 mirror:{name:'Mirror Visor',desc:'Reflects enemy shots back for 150% damage'},
 rocket:{name:'Rocket Soles',desc:'Dash with Shift: 0.2 s, 0.9 s cooldown, dodges everything'}
};
export const WEARERS=[
 {n:'Sir Brenda',c:'Knight',col:'#4d7bd1',hp:130,spd:1.7,dmg:1.1,skin:'#e0a982',hair:'#7a3b1d',wpn:'sword',perk:'Sturdy, slow, extremely polite.',hi:['Finally, armour that fits!','Why is it humming?'],hurt:['Merely a flesh wound.','Ow. Rude.'],kill:['For honour!','Sorry! Reflex!'],die:"Tell my horse… actually, don't."},
 {n:'Pip',c:'Thief',col:'#4a4a4a',hp:65,spd:2.7,dmg:.9,crit:.2,skin:'#f1c8a5',hair:'#2b2b2b',wpn:'dagger',perk:'Fast, fragile, crits a lot.',hi:['Ooh, resale value.',"This'll fetch a fortune."],hurt:['Not the face!','I bruise like a peach!'],kill:['Yoink.','Mine now.'],die:'I only stole a LITTLE.'},
 {n:'Brother Gerald',c:'Priest',col:'#e8e1cf',hp:85,spd:2,dmg:.9,regen:2.5,skin:'#c68b5e',hair:'#bdbdbd',wpn:'mace',perk:'Slowly heals. Disapproves of you.',hi:['This armour is clearly cursed.','I shall pray for both of us.'],hurt:["Forgive them. Or don't.",'Lord, why.'],kill:['Go with… somewhere.','Amen, I guess.'],die:'I KNEW it was cursed.'},
 {n:'Doug',c:'Farmer',col:'#6f8f3b',hp:115,spd:2,dmg:1,reach:1.5,skin:'#e8b48a',hair:'#d9a441',wpn:'fork',perk:'Pitchfork reach. Thinks you are a hat.',hi:['Nice hat.','Bit roomy, this hat.'],hurt:['Ow, me knees.',"That's not a cow."],kill:['Harvest time!','Back to the soil with ye.'],die:"Who's gonna feed the chickens…"},
 {n:'Lute-ella',c:'Bard',col:'#c0508f',hp:70,spd:2.3,dmg:.85,leech:5,skin:'#8d5a3b',hair:'#e85d9a',wpn:'lute',perk:'Heals 5 per kill. Sings constantly.',hi:['♪ A shiny new costume ♪','Great acoustics in here!'],hurt:['Off-key!','My strings!'],kill:['♪ Another one bites… ♪','Encore!'],die:'♪ …and scene. ♪'},
 {n:'Grandma Edna',c:'Retiree',col:'#8e6fc2',hp:55,spd:1.5,dmg:1.7,skin:'#f0cdb4',hair:'#eeeeee',wpn:'brolly',perk:'Hits like a cart. Walks like a glacier.',hi:["Ooh, it's chilly.",'Back in my day armour was heavier.'],hurt:['Young man, I will END you.','My hip!'],kill:["That's for the bus fare.",'Mind your manners.'],die:"I'll just have a little lie-down."},
 {n:'Kevin',c:'Intern',col:'#d08b3a',hp:60,spd:2.1,dmg:1,skin:'#f5d0b0',hair:'#5a3a22',wpn:'mop',perk:'Here by accident. Aggressively average.',hi:['Is this the break room?','Do I get dental with this?'],hurt:['Is this in my contract?','HR!'],kill:['Ticket closed.','Was that… allowed?'],die:'Tell my manager I was busy.'},
 {n:'Chef Bernard',c:'Cook',col:'#f4f1ea',hp:100,spd:1.9,dmg:1.05,leech:3,skin:'#d9a07a',hair:'#3a2a1a',wpn:'pan',perk:'Heals 3 per kill. Seasons everything.',hi:['Needs salt, this armour.','Smells like old soup in here.'],hurt:['Oof, overcooked!','Not my good arm!'],kill:['Order up!','Medium rare.'],die:'The secret ingredient… was butter.'},
 {n:'Lady Honk',c:'Goose Noble',col:'#f7f7f2',hp:105,spd:2.4,dmg:.85,atkSpd:.6,skin:'#ffffff',hair:'#f29a2e',wpn:'beak',perk:'Pecks very fast, steals snacks. Is a goose.',hi:['HONK.','Honk? HONK.'],hurt:['HONK!!','*furious hissing*'],kill:['Honk.','*smug waddle*'],die:'…honk.'}
];
export const ARM={new:['Another one. Delicious.','Hello, snack.','Mm. Warm.','Put me on. Yes. Good.'],die:['…Next.','They always break.',"Shame. I liked that one's elbows.",'Somebody clean that up.'],absorb:['The metal remembers.','More. MORE.',"Ooh, that's going straight to my hips."],door:['Room clear. Onward.','Downstairs. More snacks.'],arrive:['Ooh, shiny!',"Free armour? Don't mind if I do.","Is this anyone's?",'Finders keepers!']};
export const CL={
 crusader:{n:'Crusader',range:58,cd:.55,melee:1,col:'#ffe08a',u:'Holy Ground',d:'Wide sword sweep · stuns 0.35 s · shield blocks frontal shots · −40% damage taken',ud:'5 s of invulnerability with a burning, healing aura.'},
 assassin:{n:'Assassin',range:165,cd:.32,col:'#8a63c4',u:'Shadow Step',d:'Fast daggers that spray poison on everything close · poison stacks up to 5 · 30% dodge',ud:'Strikes every enemy at once, poisons them all, then vanishes briefly.'},
 mage:{n:'Mage',dm:1.15,range:270,cd:.85,col:'#ff8a3d',u:'Meteor Shower',d:'Long-range fireballs · wide explosion · burn 3 s · what dies bursts too',ud:'Ten meteors crash onto the room.'},
 necro:{n:'Necromancer',dm:1.15,range:220,cd:.9,col:'#5fe3c0',u:'Mass Grave',d:'Bone bolts that splinter into the crowd · slow enemies 40% for 2 s · 15% of kills rise as skeletons',ud:'Six skeletons climb out of the floor.'},
 ranger:{n:'Ranger',range:260,cd:.7,col:'#c9a26b',u:'Volley',d:'Piercing arrows that splinter · 25% chance to pin for 0.8 s',ud:'Three rings of piercing arrows in every direction.'},
 bard:{n:'Bard',range:210,cd:.45,col:'#ff7ac0',u:'Encore',d:'Notes that ring out over the crowd · +1 HP per hit · 15% chance to make a monster dance · +15% speed',ud:'Every monster dances helplessly, and she heals 25%.'},
 berserker:{n:'Berserker',range:56,cd:.6,melee:1,col:'#ef6a47',u:'Frenzy',d:'360° pan spin · +2 HP per hit · more damage at low HP',ud:'6 s of double-speed spins that heal on hit.'},
 goose:{n:'Goose',range:46,cd:.3,melee:1,col:'#f7f7f2',u:'The Flock',d:'Rapid pecks at everything in front · 15% chance to steal 1 scrap and a snack (+3 HP) · thick down: −25% damage taken',ud:'Six geese join the fight.'},
 cleric:{n:'Cleric',range:240,cd:.7,col:'#fff3a0',u:'Smite',d:'Holy bolts that burst · +1.5 HP per hit · 2× damage to skeletons · slow regen',ud:'Smites every enemy on screen and heals 30%.'}};
// What keeps a Goose alive so close to the monsters: how likely a peck steals a scrap, how much health the snack that comes with it
// gives, and how much of a hit her thick down soaks up
export const GOO={steal:.15,snack:3,down:.25};
export const ULOCK=25;
export const inR=r=>g.en.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<r*(g.area||1)+e.r),isB=e=>!!(EN[e.type]&&EN[e.type].boss),aimA=()=>{const t=nearest(420);return t?Math.atan2(t.y-p.y,t.x-p.x):p.face},awayA=()=>{const t=nearest(320);return t?Math.atan2(p.y-t.y,p.x-t.x):p.face+Math.PI},dashTo=(a,t,v,fn,r)=>{p.dashA=a;p.face=a;p.dash=t;p.dashV=v;p.inv=Math.max(p.inv,t);const A=g.area||1;p.dhit=fn?{hits:[],fn:A===1?fn:e=>widen(A,()=>fn(e)),r:(r||40)*A,pow:g.pow||1}:null};
// Skill tiers: I = Evolution (new behaviour, evo text), II = Mastery (+50% power). E() is true while an evolved skill is cast.
const E=()=>g.skL>=1;
export const SK={
 crusader:[{n:'Shield Bash',cd:6,d:'Charge forward · 160% damage and stun 1.2 s · each hit also sends out a 60% shockwave',f(){const ev=E();dashTo(aimA(),.22,4,e=>{g.rings.push({x:e.x,y:e.y,r:28,t:0,c:'#ffe08a'});hit(e,dmg()*1.6,false,1.6);e.stun=Math.max(e.stun||0,isB(e)?.3:1.2);g.shake=6;const R=ev?85:60;g.rings.push({x:e.x,y:e.y,r:R,t:0,c:'#ffe08a'});for(const o of g.en)if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<R*(g.area||1)+o.r){hit(o,dmg()*(ev?.8:.6),false,1.2);if(ev)o.stun=Math.max(o.stun||0,isB(o)?.2:.8)}},52)},evo:'the shockwave reaches further, hits harder and stuns'},
  {n:'Bulwark',cd:12,d:'3 s: block all damage · reflect shots',f(){p.bulw=3;if(E()){const d=dmg()*1.2;g.timers.push({t:3,f:()=>{if(p.w)boom(p.x,p.y,90,d,null,'#ffe08a')}})}},evo:'ends with a 120% blast around you'},
  {n:'Shield Toss',cd:10,d:'Your shield bounces off up to 5 monsters · 60% damage each · short stun',f:shieldToss,evo:'bounces 3 more times'}],
 assassin:[{n:'Fan of Knives',cd:5,d:'12 poison daggers in a ring, each goes through a monster · 70% damage each',f(){const n=E()?18:12;for(let i=0;i<n;i++)pshot(i/n*Math.PI*2,380,'dagger',.7,{life:.5,pois:1,pierce:E()?3:1})},evo:'18 daggers that go through three monsters'},
  {n:'Smoke Bomb',cd:10,d:'Poison cloud 4 s · stun 1 s · 1.5 s untouchable',f(){g.clouds.push({x:p.x,y:p.y,r:80,d:dmg()*.5,t:4,tick:0,heal:E()?4:0});p.inv=Math.max(p.inv,1.5);p.stealth=1.5;for(const e of inR(80))e.stun=Math.max(e.stun||0,isB(e)?.3:1);burst(p.x,p.y,'#8a63c4',26,180)},evo:'heals you 4 HP/s while you stand in the cloud'},
  {n:'Backstab',cd:7,d:'Appear behind the nearest monster, stab for 300% damage, slash everything around it for 120%, and be back where you stood',f:backstab,evo:'stabs a second monster too'}],
 mage:[{n:'Frost Nova',cd:7,d:'Freeze everything within 95 for 2 s · 40% damage',f(){sfx('freeze');g.rings.push({x:p.x,y:p.y,r:95,t:0,c:'#9be7ff'});burst(p.x,p.y,'#c9f3ff',24,200);for(const e of inR(95)){e.frz=isB(e)?.8:2;if(E())e.vuln=3;hit(e,dmg()*.4,false,1.5)}},evo:'frozen monsters take +50% damage for 3 s'},
  {n:'Blink',cd:6,d:'Teleport 130 away · 150% fire blast where you stood',f(){const a=awayA(),ox=p.x,oy=p.y;p.x=clamp(p.x+Math.cos(a)*130,X0+10,X1-10);p.y=clamp(p.y+Math.sin(a)*130,Y0+12,Y1-10);p.inv=Math.max(p.inv,.5);burst(p.x,p.y,'#ff8a3d',16,140);boom(ox,oy,60,dmg()*1.5);for(const e of g.en)if(Math.hypot(e.x-ox,e.y-oy)<60*(g.area||1)+e.r)e.burn=Math.max(e.burn,3);if(E())boom(p.x,p.y,60,dmg()*1.5)},evo:'a second fire blast where you land'},
  {n:'Spell Orb',cd:9,d:'A slow orb rolls into the crowd for 3 s · 60% damage every 0.3 s to all it touches',f:spellOrb,evo:'a second orb rolls the other way'}],
 necro:[{n:'Bone Spear',cd:5,d:'Piercing spear · 300% damage · slows',f(){pshot(aimA(),430,'bone',3,{pierce:99,life:1.2,big:1,raise:E()})},evo:'every monster it kills rises as a skeleton'},
  {n:'Soul Drain',cd:10,d:'90% damage within 130 · heal 30% of it · slow 3 s',f(){let tot=0;g.rings.push({x:p.x,y:p.y,r:130,t:0,c:'#5fe3c0'});for(const e of inR(130)){const d=dmg()*.9;hit(e,d,false,.2);e.slow=3;tot+=d;for(let i=0;i<4;i++)g.parts.push({x:e.x,y:e.y,vx:(p.x-e.x)*2,vy:(p.y-e.y)*2,t:0,life:.5,c:'#5fe3c0',r:2.5})}mend(Math.min(tot*(E()?.6:.3),maxHp()*(E()?.4:.25)))},evo:'heals 60% of the damage instead of 30%'},
  {n:'Open Grave',cd:10,d:'Hands hold a crowd for 1.6 s · 35% damage every 0.4 s · a skeleton climbs out',f:openGrave,evo:'three skeletons climb out'}],
 ranger:[{n:'Explosive Arrow',cd:6,d:'200% damage · explodes for 120% around it',f(){const a=aimA();for(const o of E()?[-.22,0,.22]:[0])pshot(a+o,380,'arrow',2,{aoe:90,ac:'#ff8a3d',big:1})},evo:'splits into 3 arrows'},
  {n:'Leap Back',cd:7,d:'Leap away · snare everything near you for 1.5 s',f(){const ox=p.x,oy=p.y;g.rings.push({x:ox,y:oy,r:75,t:0,c:'#c9a26b'});for(const e of g.en)if(Math.hypot(e.x-ox,e.y-oy)<75*(g.area||1)+e.r)e.root=isB(e)?.4:1.5;if(E()){const a=aimA();for(let i=0;i<5;i++)pshot(a+(i-2)*.16,360,'arrow',.9,{pierce:99})}dashTo(awayA(),.25,4.5)},evo:'fires a fan of 5 arrows as you leap'},
  {n:'Pumpkin Patch',cd:9,d:'Lob 3 pumpkins that explode when stepped on · 110% damage each',f:pumpkins,evo:'5 pumpkins'}],
 bard:[{n:'Power Chord',cd:6,d:'Sound blast in a cone · 130% damage · huge knockback',f(){const a=aimA();p.face=a;for(let i=1;i<=3;i++)g.rings.push({x:p.x+Math.cos(a)*38*i,y:p.y+Math.sin(a)*38*i,r:14+10*i,t:0,c:'#ff7ac0'});for(const e of g.en){const d=Math.hypot(e.x-p.x,e.y-p.y);if(!e.dead&&d<150*(g.area||1)+e.r&&angd(Math.atan2(e.y-p.y,e.x-p.x),a)<.7){hit(e,dmg()*1.3,false,3.5);if(E())e.stun=Math.max(e.stun||0,isB(e)?.3:1)}}g.shake=5},evo:'also stuns everything it hits for 1 s'},
  {n:'Lullaby',cd:12,d:'Sleep everything within 150 for 2.5 s · heal 10%',f(){g.rings.push({x:p.x,y:p.y,r:150,t:0,c:'#ff7ac0'});for(const e of inR(150)){e.stun=Math.max(e.stun||0,isB(e)?.6:2.5);txt(e.x,e.y-e.r-14,'zzz','#ff7ac0')}mend(maxHp()*(E()?.25:.1))},evo:'heals 25% instead of 10%'},
  {n:'Big Drum',cd:12,d:'Throw a drum into the crowd · it plays 5 beats by itself · 50% damage and a push each beat',f:bigDrum,evo:'plays 8 beats'}],
 berserker:[{n:'Leap Slam',cd:7,d:'Leap at the nearest enemy · 200% damage around you · stun 0.6 s',f(){const t=nearest(230);let tx,ty;if(t){const a=Math.atan2(p.y-t.y,p.x-t.x);tx=t.x+Math.cos(a)*(t.r+10);ty=t.y+Math.sin(a)*(t.r+10)}else{tx=p.x+Math.cos(p.face)*90;ty=p.y+Math.sin(p.face)*90}
   for(let i=0;i<8;i++)g.parts.push({x:p.x+(tx-p.x)*i/8,y:p.y+(ty-p.y)*i/8,vx:0,vy:-20,t:0,life:.35,c:'#ef6a47',r:3});p.x=clamp(tx,X0+10,X1-10);p.y=clamp(ty,Y0+12,Y1-10);p.inv=Math.max(p.inv,.4);boom(p.x,p.y,85,dmg()*2,null,'#ef6a47');for(const e of inR(85))e.stun=Math.max(e.stun||0,isB(e)?.2:.6);if(E())g.clouds.push({x:p.x,y:p.y,r:75,d:0,t:3,tick:0,fire:1});g.shake=9},evo:'leaves burning ground for 3 s'},
  {n:'War Cry',cd:12,d:'5 s: +50% damage · +40% attack speed · heal 15',f(){p.rage=E()?7:5;mend(15);txt(p.x,p.y-34,'RAAAH','#ef6a47');g.rings.push({x:p.x,y:p.y,r:E()?90:70,t:0,c:'#ef6a47'});if(E())for(const e of inR(90))e.stun=Math.max(e.stun||0,isB(e)?.3:1)},evo:'lasts 7 s and stuns everything within 90'},
  {n:'Dinner Time',cd:9,d:'Pull everything within 190 to you and stun it · then a 150% swing all round',f:dinnerTime,evo:'you also rage for 2.5 s'}],
 goose:[{n:'Honk',cd:4,d:'Stun everything within 80 (+15 per weapon level) for 1 s',f(){sfx('honk');txt(p.x,p.y-30,'HONK','#f2c14e');const hr=80+15*g.arm.gaunt;g.rings.push({x:p.x,y:p.y,r:hr,t:0,c:'#f2c14e'});for(const e of inR(hr)){e.stun=Math.max(e.stun||0,isB(e)?.4:1);if(E())e.vuln=3}},evo:'honked monsters take +50% damage for 3 s'},
  {n:'Goose Rush',cd:7,d:'Charge forward · 120% damage to all in the way · steal scrap',f(){let n=0;dashTo(aimA(),.3,4.5,e=>{hit(e,dmg()*1.2,false,1.2);if(++n<=3){g.scrap++;txt(e.x,e.y-e.r-16,'+1 scrap','#f2c14e')}},52);if(E())ally('goose',p.x,p.y,8)},evo:'a goose ally joins you for 8 s'},
  {n:'Angry Egg',cd:9,d:'Lay an egg by the nearest monsters · it explodes for 220% damage after 1 s · a goose hatches for 8 s',f:angryEgg,evo:'a bigger blast and two geese'}],
 cleric:[{n:'Holy Nova',cd:7,d:'150% damage within 110 (×2 on skeletons) · heal 3 per enemy',f(){g.rings.push({x:p.x,y:p.y,r:110,t:0,c:'#fff3a0'});burst(p.x,p.y,'#fff3a0',22,200);let n=0;for(const e of inR(110)){hit(e,dmg()*(e.type==='skel'?3:1.5),false,E()?3:1);n++}mend((E()?6:3)*n)},evo:'heals 6 per monster and knocks them back'},
  {n:'Mend',cd:12,d:'Heal 30% of max HP · 0.8 s untouchable',f(){mend(maxHp()*.3);p.inv=Math.max(p.inv,.8);sfx('heal');txt(p.x,p.y-30,'+'+Math.round(maxHp()*.3),'#5fe3c0');burst(p.x,p.y,'#fff3a0',18,120);if(E())boom(p.x,p.y,90,dmg()*1.5,null,'#fff3a0')},evo:'also a 150% holy blast around you'},
  {n:'Falling Bell',cd:10,d:'A church bell drops on a crowd · 160% damage (×2 on skeletons) · stun 1 s',f:fallingBell,evo:'drops twice'}]};
export function skill(i){if(p.w&&p.w.beast)return g.mode==='play'&&i===0&&trick();if(g.mode!=='play'||!p.w||!SK[p.w.cls][i]||p.scd[i]>0)return false;const S=skAt(i),L=g.up.sk[i];p.scd[i]=S.cd*.8**L*(1-.04*MI('cdr'))*recharge();if(g.combo&&g.combo.momentum)p.mom=3;if(S.n!=='Frost Nova'&&S.n!=='Honk')sfx('skill');txt(p.x,p.y-42,skillName(i),CL[p.w.cls].col);if(L)p.inv=Math.max(p.inv,L>=2?.5:.3);castWith(i,payback(i));return true}
export const nb=L=>1+Math.floor((L+1)/2);
export const WPN={crusader:{n:'Longsword',d:L=>`Reach ${58+10*L} · ${Math.round((1.1+.15*L)*100)}% sword damage`},
 assassin:{n:'Venom Daggers',d:L=>`Poison cloud radius ${18+10*L}`},
 mage:{n:'Fireball Staff',d:L=>`${1+L} fireballs per cast`},
 necro:{n:'Bone Staff',d:L=>`${nb(L)} bolts per cast · ${4+L} skeleton cap`},
 ranger:{n:'Longbow',d:L=>`${1+L} arrows per shot`},
 bard:{n:'Lute',d:L=>`${1+L} notes per strum`},
 berserker:{n:'Frying Pan',d:L=>`Spin radius ${56+8*L} · ${100+15*L}% spin damage`},
 goose:{n:'Beak',d:L=>`${(1/(.3*(1-.1*L))).toFixed(1)} pecks/s · honk radius ${80+15*L}`},
 cleric:{n:'Holy Symbol',d:L=>`Holy burst radius ${40+8*L}`}};
export const ROMAN=['','I','II','III','IV','V'];
export const CLS_OF={'Sir Brenda':'crusader',Pip:'assassin','Brother Gerald':'cleric',Doug:'ranger','Lute-ella':'bard','Grandma Edna':'necro',Kevin:'mage','Chef Bernard':'berserker','Lady Honk':'goose'};
export const ULTL={crusader:['BY THE LIGHT! Sorry, was that loud?'],assassin:['Nothing personal.','Now you see me…'],mage:['Is this… the right spell?','I read about this one!'],necro:['Up you get, dearies.','Back to work, boys.'],ranger:['Arrows! Like seeds, but angrier.'],bard:['♪ Everybody DANCE ♪'],berserker:['YES, CHEF!'],goose:['HONK HONK HONK'],cleric:['Smite. Politely.']};
// Hidden wearers: twists on the classes, unlocked by lifetime milestones (checked at the end of each real run in ui.js).
// For now the game has one wearer per class, so all six are shelved. To bring one back, put the name in BACK.
// SHELF keeps its order: dare links (dare.js) store wearers by position.
// unlock.have(store) counts progress towards unlock.need.
export const SHELF=[
 {n:'Barnaby',c:'Bucket Knight',cls:'crusader',col:'#7d8a99',hp:125,spd:1.5,dmg:1.05,own:{id:'bucket',n:'Second Bucket',d:'Every 15 s one hit does nothing at all: CLANG, and every monster nearby is stunned'},skin:'#d9a07a',hair:'#5a3a22',wpn:'sword',hi:['Two buckets! Double protection.','Is it dark in here, or is it me?'],hurt:['Dented!','My good bucket!'],kill:['Bucketed.','Clang!'],die:'Bury me in a… you know.',unlock:{text:'Reach floor 3',need:3,have:s=>s.best||0}},
 {n:'Madame Fizz',c:'Pyromancer',cls:'mage',col:'#e05ad0',hp:50,spd:2.1,dmg:1.25,own:{id:'fizz',n:'Fireworks',d:'Fireballs burst into four little rockets that fly on to other monsters'},skin:'#f1c8a5',hair:'#7a3bd1',wpn:'brolly',hi:['Ooh, fireproof. Mostly.','Stand back, darlings.'],hurt:['My eyebrows!','Rude!'],kill:['Flambé!','Ta-da!'],die:'That… was not the finale I planned.',unlock:{text:'Win a run on Normal or Cursed',need:1,have:s=>s.hardWins||0}},
 {n:'Gravedigger Moss',c:'Gravedigger',cls:'necro',col:'#4f7a5a',hp:90,spd:1.8,dmg:1.4,own:{id:'big',n:'One Big Lad',d:'Raises one huge skeleton instead of small ones. It grows with every body, hits everything around it and blocks shots'},skin:'#c9b49a',hair:'#3a3a3a',wpn:'fork',hi:['I\'ve dug worse holes than this.','Plenty of room down here.'],hurt:['Oof. Shallow grave.','Watch the shovel!'],kill:['Back you go.','Another customer.'],die:'Dig it… deep…',unlock:{text:'Mourn 25 wearers',need:25,have:s=>s.mourned||0}},
 {n:'Twig',c:'Scout',cls:'ranger',col:'#9bbf4a',hp:80,spd:2.6,dmg:.95,own:{id:'run',n:'On the Run',d:'Shoots up to 30% faster while moving'},skin:'#e8b48a',hair:'#6b4a1d',wpn:'dagger',hi:['Light as a leaf!','Bit big. I\'ll grow.'],hurt:['Snap!','Ow, splinters!'],kill:['Got one!','Easy!'],die:'Tell the trees I tried.',unlock:{text:'Defeat 500 monsters',need:500,have:s=>s.kills||0}},
 {n:'Sister Agnes',c:'Nun',cls:'cleric',col:'#cfd6e8',hp:80,spd:1.9,dmg:.95,regen:4,own:{id:'grace',n:'Overflowing Grace',d:'Healing at full health is never wasted: it builds up and bursts out as damage around her'},skin:'#f0cdb4',hair:'#1d1d2a',wpn:'mace',hi:['Hm. A tin confessional.','Behave, armour.'],hurt:['Language!','Mind your manners!'],kill:['Repent.','Shoo.'],die:'I forgive you. Mostly.',unlock:{text:'Win with the "A Decent Bucket" ending',need:1,have:s=>s.cleanWins||0}},
 {n:'Sir Honksalot',c:'Goose Knight',cls:'goose',col:'#e8e2c8',hp:120,spd:2.2,dmg:.9,own:{id:'babies',n:'Goslings',d:'Three goslings follow him everywhere and peck whatever comes close'},skin:'#ffffff',hair:'#f29a2e',wpn:'beak',hi:['HONK. (Knightly.)','Honk honk. (Chivalry.)'],hurt:['HONK!','*indignant flapping*'],kill:['Honk.','*victory waddle*'],die:'…honourable honk.',unlock:{text:'Win a run while a Goose wears you',need:1,have:s=>s.gooseWins||0}}];
const BACK=[];
export const EXTRA=SHELF.filter(w=>BACK.includes(w.n));
WEARERS.concat(SHELF).forEach(w=>{w.cls=w.cls||CLS_OF[w.n];const c=CL[w.cls];w.c=c.n;w.perk=`${c.d}. Skills: ${SK[w.cls].map(S=>S.n).join(', ')}. Ultimate: ${c.u}.`;delete w.leech;delete w.reach;delete w.atkSpd;if(w.cls==='bard')w.regen=2});
// Promotions: a wearer who clears a floor alive picks one of two advanced classes for the class they have.
// It lasts until that wearer dies. id is the trick in own.js and the hat in r3d/hats.js.
export const PROMO={
 mage:[{id:'fizz',n:'Wizard',t:'Fireworks',d:'Fireballs burst into four little rockets that fly on to other monsters',hi:'A hat. A real wizard hat. Nobody touch it.'},
  {id:'time',n:'Chronomancer',t:'Coffee Break',d:'Every 8 s, time stops for 2 s for every monster near you, and shots around you slow to a crawl',hi:'I have stopped time. I will use it to sit down.'}],
 necro:[{id:'big',n:'Gravelord',t:'One Big Lad',d:'Raises one huge skeleton instead of small ones. It grows with every body, hits everything around it and blocks shots',hi:'Go big or go home. They cannot go home.'},
  {id:'bones',n:'Bonecaller',t:'Short Contracts',d:'Skeletons rise twice as often. After 6 s they crumble in a blast that hurts and stuns every monster close by',hi:'Up you get. Down you go. Mind the bang.'}],
 ranger:[{id:'run',n:'Pathfinder',t:'On the Run',d:'Shoots up to 30% faster while moving',hi:'Keep up, hat.'},
  {id:'still',n:'Sharpshooter',t:'Deep Breath',d:'Stand still for a moment and arrows hit up to twice as hard. Moving off breaks the aim',hi:'Shh. Nobody move. Especially me.'}],
 crusader:[{id:'bucket',n:'Warden',t:'Clang',d:'Every 15 s one hit does nothing at all: CLANG, and every monster nearby is stunned',hi:'None shall pass. One may knock.'},
  {id:'grudge',n:'Avenger',t:'Kept the Receipts',d:'Every blow you block is written down. The next use of your first skill pays it all back, up to three times as hard and in a wide blast',hi:'I am very calm. I have made a list.'}],
 assassin:[{id:'toxic',n:'Toxicologist',t:'Side Effects',d:'Poisoned monsters burst when they die, and poison everything around them',hi:'Trust me. I read half the label.'},
  {id:'ghost',n:'Phantom',t:'Never Here',d:'Dodges more often. Each dodge turns you into a ghost for 1.5 s: nothing can touch you and every hit is critical',hi:'Boo. Professionally.'}],
 bard:[{id:'baton',n:'Conductor',t:'All Together Now',d:'Every fourth attack is played by the whole room and hits everybody',hi:'From the top, please. And a one, and a two…'},
  {id:'rock',n:'Rockstar',t:'Mosh Pit',d:'Monsters dance more often, and every dancing monster hurts the ones next to it',hi:'HELLO, DUNGEON! Are you ready to be evicted?'}],
 berserker:[{id:'rush',n:'Butcher',t:'Rush Order',d:'Every kill makes you 7% faster for 3 s, on your feet and with the pan, up to 6 times',hi:'Next! Who is next? NEXT!'},
  {id:'snack',n:'Head Chef',t:'Leftovers',d:'Some monsters leave a snack behind. Eating it heals you and makes you angry for a moment: 50% more damage',hi:'Nothing is wasted in my kitchen. Nothing.'}],
 goose:[{id:'babies',n:'Mother Goose',t:'Goslings',d:'Three goslings follow you everywhere, peck whatever comes close and steal snacks for you',hi:'Honk. (These are my children. Be afraid.)'},
  {id:'gold',n:'Golden Goose',t:'Inflation',d:'Every scrap you pick up makes you hit 1% harder, up to 50% · stolen snacks heal twice as much',hi:'Honk. (I am worth more than you.)'}],
 cleric:[{id:'grace',n:'Saint',t:'Overflowing Grace',d:'Healing at full health is never wasted: it builds up and bursts out as damage around you',hi:'I forgive you all. In advance.'},
  {id:'bell',n:'Exorcist',t:'Ring It Out',d:'Every fourth bolt that hits drops a small bell on the spot, which hurts and stuns everything around it',hi:'Out, out, out. Mind the step.'}]};
export const EN={slime:{hp:22,spd:.7,r:11,dmg:8,sc:2},skel:{hp:34,spd:1.15,r:10,dmg:12,sc:3},bat:{hp:14,spd:2,r:8,dmg:6,sc:2},gob:{hp:26,spd:.9,r:10,dmg:9,sc:4},beetle:{hp:48,spd:.55,r:13,dmg:14,sc:4},mole:{hp:30,spd:.8,r:10,dmg:12,sc:3},acolyte:{hp:24,spd:.8,r:10,dmg:6,sc:4},mimic:{hp:40,spd:1,r:11,dmg:14,sc:8},mover:{hp:130,spd:.5,r:17,dmg:15,sc:12},landlord:{hp:1000,spd:.7,r:26,dmg:22,sc:90,boss:1},gary:{boss:1,hp:700,spd:.85,r:30,dmg:18,sc:60}};
// Crowds: on floors without a boss every monster type comes in larger numbers with less health: [count, health].
// What a kill pays (scrap, ult charge, hearts) shrinks by the same count, so a floor is worth what it was.
export const CROWD={slime:[2.8,.42],skel:[2.5,.5],bat:[2.8,.45],gob:[1.9,.6],beetle:[1.8,.6],mole:[1.9,.6],acolyte:[1.4,.75],mimic:[1,1]};
export const CROWD_DMG=.85,ON_SCREEN=30;
export const FLOORS=[{name:'The Damp Foyer',sp:[['slime',6]]},{name:'The Bone Pantry',sp:[['slime',4],['skel',4],['bat',3]]},{name:'Goblin Book Club',sp:[['gob',4],['skel',4],['bat',4]]},{name:'Hall of Mild Peril',sp:[['skel',6],['gob',5],['bat',5],['slime',4]]},{name:"Gary's Lair",sp:[['gary',1]]}];
export const GARY=['You touched my coins?',"I'm not a chest, I'm a lifestyle.",'Open wide!','Rent is DUE.'];
// ---- Daily Curse: one run a day, the same wearers and the same twist for everyone (seeded from the date) ----
export const MUTS={
 swarm:{n:'The Swarm',d:'50% more monsters, but each has 30% less HP.',diff:{cnt:1.5,hp:.7}},
 speedy:{n:'Too Much Coffee',d:'Monsters move 35% faster.',diff:{spd:1.35}},
 glass:{n:'Glass Cannons',d:'You deal double damage. So do they.',diff:{dm:2},dmg:2},
 noheal:{n:'No Snacks',d:'No healing between rooms and no hearts from monsters.',noheal:1},
 corrupt:{n:'Bad Influence',d:'You start at 40% corruption.',corr:40},
 crowd:{n:'Open Auditions',d:'Three extra wearers, but monsters have 30% more HP.',diff:{w:3,hp:1.3}}};
export const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const daySeed=k=>{let h=2166136261;for(const c of 'hollow'+k){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
export const seeded=s=>()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
export const dailyMut=k=>{const ks=Object.keys(MUTS);return ks[daySeed(k)%ks.length]};
// ---- Endless Descent: after a win you can keep going down; every fifth floor is one of Gary's relatives ----
const DEEP=['The Damp Laundry','Moist Archives','The Sulking Caves','A Very Dark Bit','The Lost Socks Vault','Basement of the Basement','The Echoing Pantry','Hall of Major Peril'];
const KIN=["Gary's Cousin","Gary's Lawyer","Gary's Accountant","Gary's Mum"];
// Endless boss floors alternate: a Gary relative, then a Landlord relative, and so on.
const LKIN=["The Landlord's Nephew","The Letting Agent","The Landlord's Landlord","The Bailiff-in-Chief"];
// Act 2 (The Undercroft): optional floors 6-9 after Gary, ending at The Landlord.
export const FLOORS2=[{name:'The Wet Cellar',sp:[['slime',6],['mole',4]]},{name:'Beetle Run',sp:[['beetle',4],['skel',4],['bat',4]]},{name:'Candle Chapel',sp:[['acolyte',3],['gob',4],['skel',5]]},{name:'The Counting House',sp:[['landlord',1],['mimic',2]],boss:1}];
export const LANDLORD=['Rent is DUE.','That armour is a sublet.','No pets. No geese.','I\'m keeping the deposit.','Sign here. And here. And here.'];
// where Endless Descent starts: after Gary, or after the Landlord once a run has gone deeper
export const EB=()=>g.act2?FLOORS.length+FLOORS2.length:FLOORS.length;
export function floorAt(i){if(i<FLOORS.length)return FLOORS[i];if(g.act2&&i<EB())return FLOORS2[i-FLOORS.length];const k=i-EB(),b=Math.floor(k/5),mix=[...FLOORS[3].sp,['beetle',2],['mole',2],['acolyte',1],['mimic',1]].map(([t,n])=>[t,Math.round(n*(1+.08*k))]);
 if((k+1)%5===0){const j=b>>1;return b%2?{name:LKIN[j%LKIN.length],sp:[['landlord',1],['mimic',2],['skel',2+j]],boss:1}:{name:KIN[j%KIN.length],sp:[['gary',1],['skel',3+j],['bat',3+j]],boss:1}}return{name:DEEP[k%DEEP.length],sp:mix}}
export const BIOME=['rgba(0,0,0,0)','rgba(40,110,160,.16)','rgba(170,60,40,.15)','rgba(60,160,80,.14)','rgba(150,80,200,.18)'];
// ---- Achievements: checked at the end of each run (and when floors are cleared). Some award armour skins. ----
// have(s,r): progress towards need; s is the save file, r a summary of the run that just ended (null mid-run).
const R=(f)=>(s,r)=>r?f(r,s):0,cnt=k=>s=>s[k]||0;
export const ACH=[
 {id:'first',n:'First Blood (Technically Slime)',d:'Kill a monster.',need:1,have:cnt('kills')},
 {id:'k100',n:'Pest Control',d:'Kill 100 monsters.',need:100,have:cnt('kills')},
 {id:'k1000',n:'Professional Exterminator',d:'Kill 1,000 monsters.',need:1000,have:cnt('kills')},
 {id:'k5000',n:'The Monsters Have a Word for You',d:'Kill 5,000 monsters.',need:5000,have:cnt('kills'),skin:'bone'},
 {id:'m10',n:'Revolving Door',d:'Mourn 10 wearers.',need:10,have:cnt('mourned')},
 {id:'m50',n:'Funeral Regular',d:'Mourn 50 wearers.',need:50,have:cnt('mourned'),skin:'bucket'},
 {id:'m200',n:'Undertaker of the Month',d:'Mourn 200 wearers.',need:200,have:cnt('mourned')},
 {id:'f3',n:'Getting Somewhere',d:'Reach floor 3.',need:3,have:cnt('best')},
 {id:'win',n:'Daylight!',d:'Win a run.',need:1,have:cnt('wins')},
 {id:'winN',n:'Not on Easy Mode',d:'Win on Normal or Cursed.',need:1,have:cnt('hardWins')},
 {id:'winC',n:'Cursed and Proud',d:'Win on Cursed.',need:1,have:cnt('cursedWins'),skin:'gold'},
 {id:'clean',n:'A Decent Bucket',d:'Win with corruption under 60%.',need:1,have:cnt('cleanWins'),skin:'holy'},
 {id:'dark',n:'The Hollow King',d:'Win with 60% corruption or more.',need:1,have:cnt('darkWins'),skin:'shadow'},
 {id:'solo',n:'Brenda Did It All',d:'Win without losing a single wearer.',need:1,have:R(r=>r.won&&r.lost===0?1:0)},
 {id:'bad',n:'A Bad Day at the Office',d:'Lose 3 wearers on one floor.',need:3,have:R(r=>r.worst)},
 {id:'gary',n:'Not a Chest',d:'Defeat Gary.',need:1,have:cnt('garyKills')},
 {id:'goose',n:'Honk if You Won',d:'Win while a Goose wears you.',need:1,have:cnt('gooseWins'),skin:'plume'},
 {id:'cls3',n:'Range',d:'Win with 3 different classes.',need:3,have:s=>Object.keys(s.classWins||{}).length},
 {id:'cls9',n:'Everyone Gets a Turn',d:'Win with all 9 classes.',need:9,have:s=>Object.keys(s.classWins||{}).length,skin:'rainbow'},
 {id:'combo',n:'Synergy!',d:'Take a combo card.',need:1,have:s=>(s.combos||[]).length},
 {id:'combo4',n:'Combo Connoisseur',d:'Take all 4 combo cards (over any runs).',need:4,have:s=>(s.combos||[]).length},
 {id:'master',n:'Overachiever',d:'Master a skill (tier II).',need:1,have:cnt('mastered')},
 {id:'c100',n:'Fully Possessed',d:'Reach 100% corruption.',need:1,have:cnt('maxCorr')},
 {id:'r10',n:'Creature of Habit',d:'Play 10 runs.',need:10,have:cnt('runs')},
 {id:'r50',n:'This Is My Life Now',d:'Play 50 runs.',need:50,have:cnt('runs')},
 {id:'daily',n:'Daily Dose',d:'Play a Daily Curse.',need:1,have:cnt('dailies')},
 {id:'streak',n:'Cursed Routine',d:'Play the Daily Curse 3 days in a row.',need:3,have:cnt('dailyBest')},
 {id:'deep10',n:'Spelunker',d:'Reach floor 10 in Endless Descent.',need:10,have:cnt('deepest')},
 {id:'deep15',n:'Should Have Turned Back',d:'Reach floor 15 in Endless Descent.',need:15,have:cnt('deepest'),skin:'deep'},
 {id:'hidden',n:'Talent Scout',d:'Find all 6 hidden wearers.',need:6,have:s=>(s.unlocked||[]).length},
 {id:'card',n:'Wish You Were Here',d:'Send a death postcard.',need:1,have:cnt('postcards')},
 {id:'fast',n:'Speedrun (Allegedly)',d:'Win a run in under 12 minutes.',need:1,have:R(r=>r.won&&r.time<720?1:0)},
 {id:'heat5',n:'Turning Up the Heat',d:'Win a run at Heat 5 or more.',need:5,have:s=>Math.min(5,s.heatMax||0)},
 {id:'heat10',n:'Hot Under the Collar',d:'Win a run at Heat 10 or more.',need:10,have:s=>Math.min(10,s.heatMax||0)},
 {id:'heat15',n:'Forged in Spite',d:'Win a run at Heat 15 or more.',need:15,have:s=>Math.min(15,s.heatMax||0)},
 {id:'act2',n:'Paid in Full',d:'Beat the Landlord at the bottom of Act II.',need:1,have:cnt('act2Wins'),skin:'keys'},
 {id:'act2goose',n:'No Pets Allowed',d:'Beat the Landlord while a Goose wears you.',need:1,have:cnt('act2Goose')}].filter(a=>a.id!=='hidden'||EXTRA.length);
// ---- Armour skins (cosmetic only). 'by' is the achievement that unlocks it. ----
export const SKINS={
 plain:{n:'Standard Issue',d:'Rusty, dented, yours.'},
 bucket:{n:'The Bucket',d:'A bucket for a helmet. Barnaby approves.',by:'m50',extra:'bucket'},
 gold:{n:'Rusty Gold',d:'Gold leaf over rust. Classy.',by:'winC',mix:['#f2c14e',.5]},
 bone:{n:'Bone Plate',d:'Made of… let\'s not ask.',by:'k5000',mix:['#efe9d8',.55]},
 holy:{n:'Shiny and Righteous',d:'Polished to a smug gleam.',by:'clean',mix:['#ffffff',.35],extra:'halo'},
 shadow:{n:'Hollow King',d:'Darker than it needs to be.',by:'dark',mix:['#2a1240',.55],extra:'crown'},
 plume:{n:'Goose Plume',d:'A single, magnificent feather.',by:'goose',extra:'plume'},
 rainbow:{n:'Everyone\'s Favourite',d:'Slowly shifts colour. Show-off.',by:'cls9',rainbow:1},
 deep:{n:'Abyssal',d:'Still dripping.',by:'deep15',mix:['#2a6ea0',.5]},
 ember:{n:'Ember-Forged',d:'Glows faintly. Smells of toast.',by:'heat5',mix:['#ff7a2e',.45]},
 void:{n:'Voidplate',d:'Light goes in. Nothing comes out.',by:'heat10',mix:['#3b1d6e',.6],extra:'crown'},
 keys:{n:'Master Key',d:'Brass trim and a jangling key ring. The building is yours now.',by:'act2',mix:['#c9a227',.4],extra:'keys'}};

// ---- Absorb level-ups: souls from kills fill a bar; each level offers a pick of 3 small perks (up to rank 5 each) ----
// Switched off for now: with perks false there are no soul wisps, no level ring, no small perks and no Rare cards or Soul Furnace (both only pay in levels). Set it to true to bring them all back.
export const FEAT={perks:false};
export const MI=k=>g&&g.mini&&g.mini[k]||0;
export const MINI=[
 {id:'dmg',n:'Sharper Edges',d:r=>`+${4*r}% damage`},
 {id:'haste',n:'Twitchy Gauntlets',d:r=>`+${5*r}% attack speed`},
 {id:'crit',n:'Lucky Rivets',d:r=>`+${3*r}% crit chance`},
 {id:'hp',n:'Extra Padding',d:r=>`+${4*r}% max HP`},
 {id:'speed',n:'Greased Joints',d:r=>`+${4*r}% move speed`},
 {id:'skd',n:'Loud Skills',d:r=>`+${7*r}% skill damage`},
 {id:'cdr',n:'Restless Spirit',d:r=>`−${4*r}% skill cooldowns`},
 {id:'ultc',n:'Hungry Visor',d:r=>`+${10*r}% ultimate charge`},
 {id:'regen',n:'Self-Polishing',d:r=>`heals ${(.3*r).toFixed(1)} HP/s`},
 {id:'magnet',n:'Magnetic Personality',d:r=>`+${50*r}% pickup range`}];
export const soulNeed=lv=>8+4*lv;

// Loot rarity: Rare cards also give a free Absorb level; Legendary cards are unique, once per run.
export const RARE={r:.25,l:.05};
export const LEG={
 skin:{n:'Second Skin',d:'every new wearer arrives with a full ultimate'},
 haunt:{n:'Haunted Plate',d:"fallen wearers' ghosts fight beside you for 12 s"},
 furnace:{n:'Soul Furnace',d:'soul wisps are worth double'},
 pockets:{n:'Bottomless Pockets',d:'one extra card in every loot pile'}};

// Curse Levels: stackable challenge modifiers, unlocked by the first escape. Each rank adds heat; heat adds +10% rust.
export const CURSES={
 swarm:{n:'Swarming',max:3,h:1,d:r=>`+${20*r}% more monsters`},
 thick:{n:'Thick-Skinned',max:3,h:1,d:r=>`+${15*r}% monster HP`},
 teeth:{n:'Sharp Teeth',max:3,h:1,d:r=>`+${10*r}% monster damage`},
 queue:{n:'Short Queue',max:2,h:3,d:r=>`${r} fewer wearer${r>1?'s':''}`},
 elite:{n:'Elite Everything',max:2,h:2,d:r=>`${25*r}% of all monsters get an elite trait, +50% HP and +20% damage (no bonus souls)`},
 gary:{n:'Hasty Gary',max:2,h:1,d:r=>`Gary has +${25*r}% HP and speed`},
 noshop:{n:'Closed for Lunch',max:1,h:3,d:()=>'no Shop doors'},
 loot:{n:'Cursed Loot',max:1,h:2,d:()=>'one card fewer in every loot pile, and no Gleaming cards'},
 fragile:{n:'Fragile',max:1,h:1,d:()=>'no healing when a room is cleared · hearts and the Shop heal half'}};
export const heatOf=c=>Object.keys(c||{}).reduce((a,k)=>a+(CURSES[k]?Math.min(c[k]||0,CURSES[k].max)*CURSES[k].h:0),0);
export const HEAT_MAX=heatOf(Object.fromEntries(Object.entries(CURSES).map(([k,v])=>[k,v.max])));

// Wearer bonds: dying in the armour (+1) or escaping in it (+2) deepens a bond. Each level unlocks a line and
// +5% HP and damage for that wearer; level III unlocks their last chapter.
export const BOND_AT=[1,3,5];
export const bondLv=n=>{const v=(store.bond||{})[n]||0;return BOND_AT.filter(t=>v>=t).length};
export const BONDS={
 'Sir Brenda':["You again. Fine. I'll keep you polished.","My father wore armour like you. He also talked to it. Still does, actually.","She retired to a small farm and named every turnip after a monster she'd slain. The turnips did not fight back, which she found disappointing. Every Sunday she oiled an empty armour stand and said, 'Not you. But close.'"],
 'Pip':["I've nicked your polish. Professional courtesy.","Honestly? Best hiding spot I've ever had.","Pip finally pulled off the Big One, the royal treasury, then returned every coin with a note: 'Your locks are rubbish. Hire me.' The Queen did. Pip still steals her biscuits."],
 'Brother Gerald':["Still cursed. Still praying. Still here, apparently.","I've grown fond of you, foul vessel. Don't tell the abbot.","He wrote a 900-page treatise called 'On Haunted Ironmongery'. It sold three copies. All three were bought by a suit of armour, which nobody can explain."],
 'Doug':["Same hat as last time? Lovely.","Reckon you'd scare crows better than my scarecrow.","Doug went home, planted a field, and put a bucket on his scarecrow in your honour. The crows stayed away. So did the tax collector. Doug calls that a good harvest."],
 'Lute-ella':["♪ Back for the sequel, darling ♪","I wrote a ballad about you. It's mostly screaming.","Her ballad 'The Hollow and the Hungry' toured every tavern in the realm. Critics called it 'loud'. Lute-ella printed that on the posters."],
 'Grandma Edna':["Ooh, my favourite tin. You've lost weight.","My Harold had armour like you. Smelled better, though.","Edna knitted you a cosy. It is lumpy, mustard yellow and far too small. She insists you wear it in winter. In a way, you haunt it."],
 'Kevin':["Is this a permanent position now?","My review says 'dies often, but with enthusiasm'.","Kevin was promoted to Senior Intern. The pay is the same. The title is longer. He framed his helmet dent and hung it in the break room."],
 'Chef Bernard':["Ah, my old stockpot! I mean, my armour.","I made a soup of the last slime. Do not ask.","He opened a restaurant called The Rusty Ladle. Its signature dish, Dungeon Stew, has a two-year waiting list and a liability waiver."],
 'Lady Honk':["HONK. (Affectionate.)","Honk honk honk. (I have told my flock about you.)","HONK. HONK HONK. (She founded a noble house. The family crest is a goose wearing armour. The motto is 'HONK'.)"],
 'Barnaby':["Bucket number two, reporting!","I've upgraded to three buckets. Jealous?","Barnaby became the realm's first Bucket Laureate. His acceptance speech was muffled. Everyone clapped anyway."],
 'Madame Fizz':["Darling, you kept the scorch marks. Sentimental.","One more flambé, for old times' sake?","Her farewell show ended in the biggest explosion in theatre history. She took a bow from the rubble. The fire brigade gave her a standing ovation, mostly out of exhaustion."],
 'Gravedigger Moss':["Saved you a plot. You don't need it, I know.","You're the only customer who keeps coming back.","Moss dug a grave for every wearer who fell in you and carved one word on each: 'Brave'. On the last stone, Moss carved a second word, for you: 'Thanks'."],
 'Twig':["I grew half an inch! Still doesn't fit.","The trees say hello. Well, they rustle. Same thing.","Twig mapped every forest in the realm and named the tallest tree after you. It is hollow inside. Twig thought you'd like that."],
 'Sister Agnes':["Have you been behaving? Don't lie to a nun.","I've added you to my prayers. Bottom of the list, mind.","She became Mother Superior and banned swearing, gambling and sarcasm. The abbey is very quiet now. She visits you on feast days to complain about it."],
 'Sir Honksalot':["HONK. (Well met again, steel friend.)","Honk. (A knight never forgets a good saddle.)","HONK. (He was knighted a second time for valour. The ceremony was delayed when he bit the King. The King said it was an honour.)"]};
// The armour's diary: pages unlock with runs played and slowly reveal who cursed it.
export const DIARY=[
 {at:1,t:"Day 1. I am armour. I have thoughts. I did not used to have thoughts. I blame the wizard."},
 {at:5,t:"Day ???. The wizard was called Mortimer. He sharpened my owner's sword, and my owner, Sir Reginald, said 'Put it on my tab.' Mortimer did not have a tab."},
 {at:15,t:"Mortimer's curse: 'May you never be empty, and never be full.' Reginald took me off that very night and ran. I have been hungry ever since."},
 {at:30,t:"Found Reginald's name scratched inside my left boot. Under it, smaller: 'Sorry.' I am not sure how I feel. I am armour. I feel hungry."},
 {at:50,t:"I know where Mortimer lives now. Below Gary. Gary guards the coins, and the coins were always the tab. Next time, I'm going deeper."}];
// Power looks: total armour tiers (helm, chest, weapon and boots, out of 16) at which stages 1, 2 and 3 begin.
export const POWER_TIERS=[3,6,10];
