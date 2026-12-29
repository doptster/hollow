// Curse Levels: stackable challenge modifiers after the first escape; heat scales rust and is recorded per class.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
// locked until the first escape
const lk=await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false,wins:0,diff:'normal',curses:{}});T.showTitle();const a=!!document.querySelector('[data-act="curses"]');T.store.wins=1;T.showTitle();return{a,b:!!document.querySelector('[data-act="curses"]')}});
ok(!lk.a&&lk.b,'Curses unlock after the first escape');
// picker: tapping raises rank and wraps; heat adds up
const pk=await pg.evaluate(()=>{document.querySelector('[data-act="curses"]').click();const n=document.querySelectorAll('[data-act="curse"]').length;const tap=k=>document.querySelector(`[data-k="${k}"]`).click();
 tap('swarm');tap('swarm');tap('queue');tap('noshop');const h1=document.querySelector('.heat b').textContent;tap('noshop');tap('noshop');return{n,cur:{...T.store.curses},h1,h2:document.querySelector('.heat b').textContent}});
ok(pk.n===9&&pk.cur.swarm===2&&pk.cur.queue===1&&pk.cur.noshop===1&&pk.h1==='8'&&pk.h2==='8','the picker stacks ranks, wraps at the max, and totals heat ('+JSON.stringify(pk)+')');
// modifiers change difficulty, wearers, rust and the doors
const md=await pg.evaluate(()=>{const s=T.store;s.curses={};T.newRun();const b={...T.D()},w0=T.g.queue.length+1;
 s.curses={swarm:2,thick:3,teeth:1,queue:2,noshop:1,fragile:1};T.newRun();const d=T.D(),g=T.g;let shop=0;for(let i=0;i<60;i++){g.doorOpts=null;g.lastRoom='fight';T.showDoors();if(g.doorOpts.r.includes('shop'))shop++}
 const p=T.p;g.mode='play';g.en=[];g.spawnQ=[];p.hp=10;g.drops=[{x:p.x,y:p.y,k:'heart',t:0}];T.update(.001);const heart=Math.round(p.hp-10);
 return{heart,heat:g.heat,n:d.n,hp:d.hp/b.hp,cnt:d.cnt/b.cnt,dm:d.dm/b.dm,rust:d.rust/b.rust,w:g.queue.length+1,w0,noheal:g.noheal,shop}});
console.log(JSON.stringify(md));
ok(md.heat===16&&/Heat 16/.test(md.n)&&Math.abs(md.hp-1.45)<1e-9&&Math.abs(md.cnt-1.4)<1e-9&&Math.abs(md.dm-1.1)<1e-9,'Swarming (+20%) and Thick-Skinned (+15%) and Sharp Teeth (+10%) scale monsters');
ok(md.w===md.w0-2&&md.noheal&&md.heart===10&&md.shop===0,'Short Queue removes wearers, Fragile stops room healing and halves hearts, Closed for Lunch removes Shops ('+md.heart+')');
ok(Math.abs(md.rust-2.6)<1e-9,'each heat adds +10% rust (Heat 16 → ×2.6)');
// Elite Everything, Hasty Gary, Cursed Loot
// 200 piles: a legendary joins some piles at random, so 20 piles was too few to see the one-card drop reliably
const ex=await pg.evaluate(()=>{const s=T.store;T.FEAT.perks=true;/* off in the game for now; Rare cards and souls are what these curses act on */s.curses={};T.newRun();const g=T.g;let n0=0;for(let i=0;i<200;i++)n0+=T.offers().filter(o=>o.k!=='heal'&&o.k!=='combo').length;
 s.curses={elite:2,gary:2,loot:1};T.newRun();
 let n1=0,gl=0;for(let i=0;i<200;i++){const o=T.offers();n1+=o.filter(o=>o.k!=='heal'&&o.k!=='combo').length;gl+=o.filter(o=>o.rar==='r').length}return{n0:n0/200,n1:n1/200,gl}});
ok(ex.n1<=ex.n0-.9&&ex.gl===0,'Cursed Loot removes a card from every pile and all Gleaming rolls ('+ex.n0+' → '+ex.n1+', '+ex.gl+')');
const el=await pg.evaluate(()=>{const s=T.store;s.curses={elite:2,gary:2};T.newRun();const g=T.g;g.room='fight';g.en=[];for(let i=0;i<400;i++)T.spawnE('slime');const mods=g.en.filter(e=>e.mod).length,base=g.en.find(e=>!e.mod).max,ehp=g.en.filter(e=>e.mod&&e.mod!=='tough').every(e=>Math.abs(e.max/base-1.5)<1e-6);const ce=g.en.find(e=>e.ce);g.drops=[];T.hit(ce,1e9);const soul=(g.drops.find(d=>d.k==='soul')||{}).v;g.en=[];T.spawnE('gary');const gh=g.en[0].max;s.curses={};T.newRun();T.g.en=[];T.spawnE('gary');return{mods,ehp,soul,gh:gh/T.g.en[0].max}});
ok(el.mods>140&&el.mods<260&&el.ehp&&el.soul===1&&Math.abs(el.gh-1.5)<1e-9,'Elite Everything gives ~50% of monsters a trait, +50% HP and no bonus souls; Hasty Gary +50% HP ('+JSON.stringify(el)+')');
// winning records heat per class and unlocks the heat achievement + skin
const wn=await pg.evaluate(()=>{const s=T.store;s.curses={swarm:3,thick:2};s.heatMax=0;s.heat={};T.startRun();document.querySelector('[data-act="wearer"]').click();const cls=T.p.w.cls;T.win();return{heat:s.heat[cls],max:s.heatMax,ach:!!(s.ach||{}).heat5,cls}});
ok(wn.heat===5&&wn.max===5&&wn.ach,'an escape records the heat for the winning class and unlocks Turning Up the Heat');
const hl=await pg.evaluate(()=>{T.showHall();return /Highest heat escaped/.test(document.querySelector('#ov').textContent)});ok(hl,'the Hall shows heat records');
// bot runs ignore the player's curses unless asked
const bt=await pg.evaluate(()=>{const P=T.decode(T.BASELINE);T.store.curses={swarm:3};const a=T.playRun(P,{seed:5,human:'average'});const ha=T.g.heat||0;const c=T.playRun(P,{seed:5,human:'average',curses:{thick:3}});return{ha,hc:T.g.heat,cur:T.store.curses.swarm}});
ok(bt.ha===0&&bt.hc===3&&bt.cur===3,'bot runs use only the curses they are given');
// Goose reach (40 px) and trait scrap (1.5x)
const gz=await pg.evaluate(()=>{T.store.manual=false;T.store.curses={};/* a fixed room: a wall of a random floor could stand in between */T.store.wild={room:1,beast:1};T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:'goose'});g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];p.hp=p.max=1e6;
 T.spawnE('slime');const e=g.en[0];e.spd=0;e.hp=e.max=1e6;p.x=180;p.y=400;e.x=p.x+35+e.r;e.y=p.y;p.atk=0;let hit=false;for(let i=0;i<20;i++){T.update(1/60);e.x=p.x+35+e.r;e.y=p.y;if(e.hp<1e6)hit=true}
 const coins=mod=>{const r0=Math.random;let s=1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;try{g.en=[];g.drops=[];T.spawnE('gob');const m=g.en[0];m.mod=mod;T.hit(m,1e9,false);return g.drops.filter(d=>d.k==='coin').reduce((a,d)=>a+d.v,0)}finally{Math.random=r0}};
 T.store.wild=null;return{hit,plain:coins(undefined),mod:coins('tough')}});
ok(gz.hit,'the Goose pecks a monster whose edge is 35 px away');
ok(gz.plain>0&&gz.mod/gz.plain>1.7&&gz.mod/gz.plain<2.3,'monsters with a trait drop about 2x scrap ('+JSON.stringify({plain:gz.plain,mod:gz.mod})+')');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
