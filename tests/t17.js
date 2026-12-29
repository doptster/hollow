// Absorb level-ups: soul wisps fill a bar; a full bar banks a level, and the small perks (up to rank V each) are picked after the floor.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false})});
// for now the whole thing is switched off: a cleared floor goes straight to the loot
const off=await pg.evaluate(()=>{T.newRun();T.g.noPromo=true;const g=T.g,p=T.p,was=T.FEAT.perks;g.en=[];g.spawnQ=['slime'];g.drops=[];const e={type:'slime',x:p.x+40,y:p.y,hp:1,max:1,spd:.9,r:8,dmg:1,t:0,cd:9,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0};g.en.push(e);T.hit(e,999);T.gainSoul(500);const souls=g.drops.filter(d=>d.k==='soul').length;let odd=0;for(let i=0;i<600;i++){g.leg={};for(const o of T.rollRarity([{k:'atk',desc:''}]))if(o.rar==='r'||o.id==='furnace')odd++}g.en=[];g.spawnQ=[];T.floorDone();T.showBetween();return{was,souls,odd,lv:g.soulLv,pend:g.pendingMini,minis:document.querySelectorAll('[data-act="mini"]').length,loot:document.querySelectorAll('[data-act="pick"]').length}});
ok(off.was===false&&!off.souls&&!off.odd&&!off.lv&&!off.pend&&!off.minis&&off.loot>=2,'small perks are off: no souls, levels, Rare cards or perk screen, straight to the loot ('+JSON.stringify(off)+')');
// the rest checks that they still work when switched back on
await pg.evaluate(()=>{T.FEAT.perks=true});
// kills drop soul wisps that fill the bar
const k=await pg.evaluate(()=>{T.newRun();T.g.noPromo=true;const g=T.g,p=T.p;g.en=[];g.spawnQ=['slime','slime'];g.drops=[];g.spawnT=99;const e={type:'slime',x:p.x+40,y:p.y,hp:1,max:1,spd:.9,r:8,dmg:1,t:0,cd:9,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0};g.en.push(e);T.hit(e,999);const n=g.drops.filter(d=>d.k==='soul').length;for(let i=0;i<120;i++)T.update(1/60);return{n,soul:g.soul+g.soulLv}});
ok(k.n>=1&&k.soul>=1,'kills drop soul wisps that the armour absorbs ('+JSON.stringify(k)+')');
// a full bar banks a level and the fight goes on
const m=await pg.evaluate(()=>{const g=T.g;g.mode='play';g.en=[];g.drops=[];g.door=false;g.spawnQ=Array(30).fill('slime');/* or the room is empty, and ends, on a slow machine */T.gainSoul(T.soulNeed(g.soulLv)-g.soul);T.gainSoul(T.soulNeed(g.soulLv));const t0=g.t;for(let i=0;i<30;i++)T.update(1/60);return{pend:g.pendingMini,mode:g.mode,ran:g.t>t0,open:document.querySelector('#ov').classList.contains('on'),n:document.querySelectorAll('[data-act="mini"]').length}});
ok(m.pend===2&&m.mode==='play'&&m.ran&&!m.open&&m.n===0,'levels gained in a fight never pause it ('+JSON.stringify(m)+')');
// once the floor is cleared, one screen offers all the picks, then the loot follows
const look=()=>({mode:T.g.mode,pend:T.g.pendingMini,ids:[...document.querySelectorAll('[data-act="mini"]')].map(b=>b.dataset.id),loot:document.querySelectorAll('[data-act="pick"]').length,head:(document.querySelector('#ov h2')||{}).textContent});
const c0=await pg.evaluate(f=>{T.g.en=[];T.g.spawnQ=[];T.floorDone();return{hp:T.maxHp(),...eval(f)()}},'('+look+')');
ok(c0.mode==='between'&&c0.pend===2&&c0.ids.length===4&&new Set(c0.ids).size===4&&c0.loot===0,'after the floor, two banked levels offer 4 different perks before the loot ('+c0.head+')');
const c1=await pg.evaluate(f=>{document.querySelector('[data-act="mini"]').click();return eval(f)()},'('+look+')');
ok(c1.pend===1&&c1.ids.length===3&&c1.ids.join()===c0.ids.slice(1).join(),'the first pick leaves the other cards for the second');
const c2=await pg.evaluate(f=>{document.querySelector('[data-act="mini"]').click();return{...eval(f)(),mini:{...T.g.mini}}},'('+look+')');
ok(c2.pend===0&&c2.ids.length===0&&c2.loot>=3&&Object.values(c2.mini).reduce((a,b)=>a+b,0)===2,'both perks apply and the loot follows ('+JSON.stringify(c2.mini)+')');
const c3=await pg.evaluate(()=>{const g=T.g;for(const k of Object.keys(g.mini))delete g.mini[k];for(const m of T.MINI)g.mini[m.id]=5;g.pendingMini=1;T.showBetween();return{pend:g.pendingMini,loot:document.querySelectorAll('[data-act="pick"]').length}});
ok(c3.pend===0&&c3.loot>=3,'with every perk at rank V the loot opens straight away');
// perks scale stats and cap at rank V
const st=await pg.evaluate(()=>{const g=T.g;g.mini={};const h0=T.maxHp();g.mini.hp=5;const h5=T.maxHp();g.mini={dmg:5,crit:5,haste:5,hp:5,speed:5,skd:5,cdr:5,ultc:5,regen:5};g.pendingMini=1;T.showMini();const ids=[...document.querySelectorAll('[data-act="mini"]')].map(b=>b.dataset.id);return{h0,h5,ids}});
ok(st.h5===Math.round(st.h0*1.2)&&st.ids.length===1&&st.ids[0]==='magnet','Extra Padding V gives +20% max HP; maxed perks stop being offered ('+st.ids+')');
// the requirement grows each level
const nd=await pg.evaluate(()=>[0,1,2,5].map(T.soulNeed));
ok(nd[0]<nd[1]&&nd[1]<nd[2]&&nd[2]<nd[3],'each level needs more souls ('+nd+')');
// levels and perks survive a wearer dying
const dd=await pg.evaluate(()=>{T.newRun();T.g.noPromo=true;const g=T.g,p=T.p;g.mini={dmg:2};g.soulLv=3;g.en=[];g.spawnQ=['slime'];p.hp=-1;let n=0;T.update(.017);while(g.mode==='transfer'&&n<600){T.update(.017);n++}return{mode:g.mode,mini:g.mini.dmg,lv:g.soulLv}});
ok(dd.mini===2&&dd.lv===3,'the armour keeps its perks when the wearer dies');
// the bot plays through mini picks and rewards come about once a minute. It uses the shipped bot's trained policy:
// the hand-written Simple bot no longer survives long enough on 4-wearer Normal to reach several level-ups.
const TRAINED=require('../training/tuned/best-policy.json');
const runs=await pg.evaluate(tp=>{/* a plain last floor: greedy waves and leaders add levels that no stop is left for */Object.keys(T.FUN).forEach(k=>T.FUN[k]=0);/* and the crowd the pace of these levels was made for (they are switched off in the game) */T.BIG.GX.more=.25;const P=Object.assign(T.decode(T.BASELINE),tp);return[11,12,13].map(seed=>{const r=T.playRun(P,{seed,human:'average'});return{lv:T.g.soulLv,mini:Object.keys(r.choices).filter(k=>k.startsWith('mini:')).reduce((a,k)=>a+r.choices[k],0),gaps:r.rewardGaps,min:r.minutes}})},TRAINED.params);
const gaps=runs.flatMap(r=>r.gaps.slice(0,-1)).filter(x=>x>1);// picks made on the same stop between floors count once
const avg=gaps.reduce((a,b)=>a+b,0)/Math.max(1,gaps.length);
console.log(JSON.stringify(runs.map(r=>({lv:r.lv,mini:r.mini,min:r.min}))),'avg gap',avg.toFixed(1)+'s');
ok(runs.every(r=>r.mini>=2&&r.mini<=r.lv&&r.lv-r.mini<=2),'the bot picks its level-ups between floors (only those of its last floor go unused)');
// (it was under 40 s before the bigger floors, which take longer and have chests, wells and idols on the way)
ok(avg<70,'average time between reward stops is under 70 s ('+avg.toFixed(1)+' s)');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
