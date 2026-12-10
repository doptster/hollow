// Absorb level-ups: soul wisps fill a bar; a full bar offers a quick pick of 3 small perks that stack to rank V.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false})});
// kills drop soul wisps that fill the bar
const k=await pg.evaluate(()=>{T.newRun();const g=T.g,p=T.p;g.en=[];g.spawnQ=['slime','slime'];g.drops=[];g.spawnT=99;const e={type:'slime',x:p.x+40,y:p.y,hp:1,max:1,spd:.9,r:8,dmg:1,t:0,cd:9,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0};g.en.push(e);T.hit(e,999);const n=g.drops.filter(d=>d.k==='soul').length;for(let i=0;i<120;i++)T.update(1/60);return{n,soul:g.soul+g.soulLv}});
ok(k.n>=1&&k.soul>=1,'kills drop soul wisps that the armour absorbs ('+JSON.stringify(k)+')');
// filling the bar opens a pick of 3
const m=await pg.evaluate(()=>{const g=T.g;g.mode='play';T.gainSoul(T.soulNeed(g.soulLv)-g.soul);const pend=g.pendingMini;T.update(1/60);const bs=[...document.querySelectorAll('[data-act="mini"]')];return{pend,mode:g.mode,n:bs.length,ids:bs.map(b=>b.dataset.id),cls:document.querySelector('#ov').className}});
ok(m.pend===1&&m.mode==='mini'&&m.n===3&&new Set(m.ids).size===3&&/mini/.test(m.cls),'a full soul bar pauses for a pick of 3 different perks');
// picking applies the perk and resumes
const pk=await pg.evaluate(()=>{const g=T.g,p=T.p;T.showMini;const hp0=T.maxHp();document.querySelectorAll('[data-act="mini"]').forEach(b=>{if(b.dataset.id==='hp')b.click()});if(g.mode==='mini')document.querySelector('[data-act="mini"]').click();return{mode:g.mode,mini:{...g.mini},pend:g.pendingMini,hp0,hp1:T.maxHp()}});
ok(pk.mode==='play'&&pk.pend===0&&Object.values(pk.mini).reduce((a,b)=>a+b,0)===1,'picking a perk applies it and resumes the fight ('+JSON.stringify(pk.mini)+')');
// perks scale stats and cap at rank V
const st=await pg.evaluate(()=>{const g=T.g;g.mini={};const h0=T.maxHp();g.mini.hp=5;const h5=T.maxHp();g.mini={dmg:5,crit:5,haste:5,hp:5,speed:5,skd:5,cdr:5,ultc:5,regen:5};T.showMini();const ids=[...document.querySelectorAll('[data-act="mini"]')].map(b=>b.dataset.id);return{h0,h5,ids}});
ok(st.h5===Math.round(st.h0*1.2)&&st.ids.length===1&&st.ids[0]==='magnet','Extra Padding V gives +20% max HP; maxed perks stop being offered ('+st.ids+')');
// the requirement grows each level
const nd=await pg.evaluate(()=>[0,1,2,5].map(T.soulNeed));
ok(nd[0]<nd[1]&&nd[1]<nd[2]&&nd[2]<nd[3],'each level needs more souls ('+nd+')');
// levels and perks survive a wearer dying
const dd=await pg.evaluate(()=>{T.newRun();const g=T.g,p=T.p;g.mini={dmg:2};g.soulLv=3;g.en=[];g.spawnQ=['slime'];p.hp=-1;let n=0;T.update(.017);while(g.mode==='transfer'&&n<600){T.update(.017);n++}return{mode:g.mode,mini:g.mini.dmg,lv:g.soulLv}});
ok(dd.mini===2&&dd.lv===3,'the armour keeps its perks when the wearer dies');
// the bot plays through mini picks and rewards come every ~30 s. It uses the shipped bot's trained policy:
// the hand-written Simple bot no longer survives long enough on 4-wearer Normal to reach several level-ups.
const TRAINED=require('../training/tuned/best-policy.json');
const runs=await pg.evaluate(tp=>{const P=Object.assign(T.decode(T.BASELINE),tp);return[11,12,13].map(seed=>{const r=T.playRun(P,{seed,human:'average'});return{lv:T.g.soulLv,mini:Object.keys(r.choices).filter(k=>k.startsWith('mini:')).reduce((a,k)=>a+r.choices[k],0),gaps:r.rewardGaps,min:r.minutes}})},TRAINED.params);
const gaps=runs.flatMap(r=>r.gaps.slice(0,-1));const avg=gaps.reduce((a,b)=>a+b,0)/Math.max(1,gaps.length);
console.log(JSON.stringify(runs.map(r=>({lv:r.lv,mini:r.mini,min:r.min}))),'avg gap',avg.toFixed(1)+'s');
ok(runs.every(r=>r.mini>=2&&r.mini===r.lv),'the bot takes every level-up it earns');
ok(avg<40,'average time between rewards is under 40 s ('+avg.toFixed(1)+' s)');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
