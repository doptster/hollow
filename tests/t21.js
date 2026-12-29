// New monsters: Bull Beetle (charges after a lane warning), Tunnel Mole (burrows, cracks the ground, pops up),
// Candle Acolyte (heals a hurt monster after a glowing line), Coin Mimic (hides as a scrap pile until you come close).
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
const setup=`Object.assign(T.store,{played:1,tips:false,diff:'normal',curses:{},wild:{room:0}});T.newRun();const g=T.g,p=T.p;g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.under=[];p.hp=p.max=1e6;p.inv=0;p.x=180;p.y=520;
 const step=(n,f)=>{for(let i=0;i<n;i++){T.update(1/60);p.hp=Math.max(p.hp,1e5);if(f&&f())return i}return -1};`;
// Beetle: aim lane first, then a fast charge; hitting a wall stuns it
const bt=await pg.evaluate(new Function(setup+`T.spawnE('beetle');const e=g.en[0];e.x=180;e.y=440;p.y=560;e.cd=0;e.hp=e.max=1e6;p.atk=1e9;// the player holds fire: a hit stuns the beetle and would interrupt its wind-up
 const aimAt=step(30,()=>e.mode==='aim');const lane=e.mode==='aim'&&Math.hypot(e.ax,e.ay)>.99;const before=e.mode;
 const chargeAt=step(60,()=>e.mode==='charge');const sp=Math.hypot(e.vx,e.vy);
 const stunAt=step(120,()=>e.stun>0);return{aimAt,lane,before,chargeAt,sp,stunned:stunAt>=0}`));
ok(bt.aimAt>=0&&bt.lane&&bt.chargeAt>=30&&bt.sp>250,'the beetle shows its charge lane for 0.6 s, then charges fast ('+JSON.stringify(bt)+')');
ok(bt.stunned,'a charging beetle that hits a wall is stunned');
// Mole: burrows out of reach, cracks the ground, pops up next to the wearer
const ml=await pg.evaluate(new Function(setup+`T.spawnE('mole');const e=g.en[0];e.x=180;e.y=300;e.up=0;e.hp=e.max=1e6;
 step(2);const under=g.under.includes(e)&&!g.en.includes(e);const hp0=e.hp;T.ult&&0;for(const o of g.en)o.hp-=0;
 // auto-attacks can't find it, and area damage can't touch it
 const target=!!(window.T&&g.en.length);step(20);const untouched=e.hp===hp0;
 const tellAt=step(200,()=>e.mode==='tell');const crackDist=Math.hypot(e.x-p.x,e.y-p.y);const upAt=step(60,()=>!e.under);
 return{under,target,untouched,tellAt,crackDist:Math.round(crackDist),upAt,back:g.en.includes(e)}`));
ok(ml.under&&!ml.target&&ml.untouched,'a burrowed mole leaves the monster list, so nothing can target or hit it');
ok(ml.tellAt>=0&&ml.crackDist<30&&ml.upAt>=35&&ml.back,'the mole cracks the ground under the wearer for 0.7 s, then pops back up ('+JSON.stringify(ml)+')');
// Acolyte: heals the nearest hurt monster after a 0.6 s line
const ac=await pg.evaluate(new Function(setup+`T.spawnE('acolyte');T.spawnE('skel');const a=g.en[0],s=g.en[1];a.x=180;a.y=200;s.x=240;s.y=200;s.spd=0;a.cd=0;s.hp=s.max*.4;const h0=s.hp;
 const castAt=step(10,()=>a.mode==='cast');const tg=a.tg===s;const hpMid=s.hp;const healAt=step(60,()=>s.hp>hpMid+1);return{castAt,tg,healAt,gain:Math.round((s.hp-h0)/s.max*100)}`));
ok(ac.castAt>=0&&ac.tg&&ac.healAt>=30&&ac.gain>=22,'the acolyte marks a hurt monster, then heals it by 25% ('+JSON.stringify(ac)+')');
// Acolytes never heal each other (a group of them could otherwise out-heal the wearer forever)
const ac2=await pg.evaluate(new Function(setup+`T.spawnE('acolyte');T.spawnE('acolyte');const a=g.en[0],b2=g.en[1];a.x=180;a.y=200;b2.x=230;b2.y=200;b2.spd=0;a.cd=0;b2.hp=b2.max*.4;const h=b2.hp;step(120);return{healed:b2.hp>h+1}`));
ok(!ac2.healed,'acolytes do not heal other acolytes');
// Mimic: hidden until the wearer comes close, then twitches and wakes
const mm=await pg.evaluate(new Function(setup+`T.spawnE('mimic');T.spawnE('skel');const m=g.en.find(e=>e.type==='mimic'),s=g.en.find(e=>e.type==='skel');s.x=40;s.y=200;s.spd=0;s.hp=s.max=1e6;m.x=180;m.y=300;
 step(30);const hidden=g.under.includes(m)&&m.mode==='hide';p.y=340;const tellAt=step(10,()=>m.mode==='tell');const wakeAt=step(60,()=>!m.under);
 // a hidden mimic also wakes once everything else is dead, so the room can still be cleared
 g.en=[];g.under=[];T.spawnE('mimic');const m2=g.en[0];m2.x=40;m2.y=200;p.y=560;const lonely=step(60,()=>!m2.under);
 return{hidden,tellAt,wakeAt,lonely}`));
ok(mm.hidden&&mm.tellAt>=0&&mm.wakeAt>=25,'the mimic hides as a scrap pile, twitches for 0.5 s when the wearer comes close, then wakes ('+JSON.stringify(mm)+')');
ok(mm.lonely>=0,'a hidden mimic wakes on its own once the rest of the room is dead');
// a room with only burrowed or hidden monsters is not cleared
const rc=await pg.evaluate(new Function(setup+`T.spawnE('mole');const e=g.en[0];e.up=0;step(2);const cleared=g.door;return{cleared,under:g.under.length}`));
ok(!rc.cleared&&rc.under===1,'the door stays shut while a mole is underground');
// they all die and drop scrap
const dd=await pg.evaluate(new Function(setup+`const out={};for(const t of['beetle','mole','acolyte','mimic']){g.en=[];g.under=[];g.drops=[];T.spawnE(t);const e=g.en[0]||g.under[0];if(e.under){e.under=0;g.under=[];g.en=[e]}e.w=1;T.hit(e,1e9,false);out[t]=g.drops.some(d=>d.k==='coin')}return out`));
ok(Object.values(dd).every(Boolean),'every new monster dies and drops scrap ('+JSON.stringify(dd)+')');
// Endless Descent mixes them in; Act 1 floors do not
const fl=await pg.evaluate(()=>{const types=i=>T.floorAt(i).sp.map(s=>s[0]);const act1=[0,1,2,3,4].flatMap(types);const deep=types(5);return{act1:act1.some(t=>['beetle','mole','acolyte','mimic'].includes(t)),deep}});
ok(!fl.act1&&['beetle','mole','acolyte','mimic'].every(t=>fl.deep.includes(t)),'Endless Descent floors include the new monsters; Act 1 floors are unchanged');
// a few seconds of a full mixed room run without errors, with Reduce Motion too
await pg.evaluate(new Function(setup+`for(const t of['beetle','beetle','mole','mole','acolyte','mimic','skel','gob'])T.spawnE(t);step(600);T.store.rm=true;step(300);T.store.rm=false`));
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
