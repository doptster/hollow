const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(200);await pg.evaluate(()=>{T.store.wild={room:1,beast:1}});/* one-room floors: this suite puts everything at fixed spots */
const r=await pg.evaluate(()=>{const out={};for(const cls of ['crusader','assassin','mage','necro','ranger','bard','berserker','goose','cleric']){
 T.store.diff='easy';T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls});g.arm.gaunt=3;g.floor=1;g.room='fight';T.startFloor();p.hp=1e6;
 let maxPs=0,clouds=0,swR=0;for(let i=0;i<60*6;i++){const n0=g.ps.length;T.update(1/60);maxPs=Math.max(maxPs,g.ps.length-n0);clouds=Math.max(clouds,g.clouds.length);swR=Math.max(swR,p.swR)}
 out[cls]={shotsPerCast:maxPs,clouds,swR,kills:g.kills}}return out});
for(const[k,v]of Object.entries(r))console.log(k.padEnd(10),JSON.stringify(v));
ok(r.mage.shotsPerCast>=4&&r.ranger.shotsPerCast>=4&&r.bard.shotsPerCast>=4&&r.necro.shotsPerCast>=3,'multi-shot at weapon level 3');
ok(r.assassin.clouds>0,'assassin poison clouds');ok(r.crusader.swR===88,'crusader reach 88');ok(r.berserker.swR===80,'berserker radius 80');
// auto-advance
const adv=await pg.evaluate(()=>{T.store.diff='easy';T.newRun();const g=T.g;g.en=[];g.spawnQ=[];g.drops.push({x:60,y:60,k:'coin',v:5,t:0});const s0=g.scrap;let t=0;while(g.mode==='play'&&t<3){T.update(1/60);t+=1/60}return{mode:g.mode,t:+t.toFixed(2),scrap:g.scrap-s0,floor:g.floor}});
ok(adv.mode==='between'&&adv.t<1.6&&adv.scrap>=5,'auto-advance after clear in '+adv.t+'s, coins collected: '+adv.scrap);
// loot card
// the first pile is the choice of a skill gem; the usual pile (one card of each kind) comes after it
const cards=await pg.evaluate(()=>({first:T.g.offers.map(o=>o.k),usual:T.offers().map(o=>o.desc)}));console.log(cards);const U=cards.usual;
ok(cards.first.join()==='gem,gem,gem'&&U.some(c=>/^Attack ·/.test(c))&&U.some(c=>/^(Skill|Ultimate) ·/.test(c))&&U.some(c=>/^(Helm|Chest|Boots|Special) ·/.test(c)),'the first pile is three gems; later ones have one Attack, one Skill and one Body card');
await pg.screenshot({path:'w_loot.png'});
// balance: skill tiers, ult card, chest card, fight-room heal
const bal=await pg.evaluate(()=>{const ov=document.querySelector('#ov');const pickCard=o=>{T.g.offers=[o];T.g.picked=null;const btn=document.createElement('button');btn.dataset.act='pick';btn.dataset.i='0';ov.appendChild(btn);btn.click();btn.remove()};
 T.store.diff='normal';T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:'mage'});g.floor=1;g.room='fight';T.startFloor();
 g.up.sk[0]=2;p.scd[0]=0;let pow=0;const S=T.SK.mage[0],f=S.f;S.f=()=>{pow=g.pow};T.skill(0);S.f=f;const cd=p.scd[0]/S.cd;
 g.ult=10;pickCard({k:'ult',corr:0});const ult=g.ult;
 const mx=()=>p.w.hp+g.arm.chest*50;p.hp=10;pickCard({k:'tier',slot:'chest',corr:0});const chestHeal=p.hp-10-50,chestExp=mx()*.2;
 const clear=room=>{T.newRun();T.p.w=Object.assign({},T.p.w,{regen:0});T.g.room=room;T.startFloor();T.g.en=[];T.g.spawnQ=[];T.p.hp=20;T.update(1/60);return T.p.hp-20};
 return{pow,cd,ult,chestHeal,chestExp,fight:clear('fight'),elite:clear('elite'),mhp:T.p.w.hp}});
console.log(JSON.stringify(bal));
ok(Math.abs(bal.pow-1.5)<1e-9&&Math.abs(bal.cd-.64)<1e-9,'skill tier II (Mastery): ×1.5 power, ×0.64 cooldown');
ok(bal.ult===60,'ultimate card fills 50 charge');
ok(Math.abs(bal.chestHeal-bal.chestExp)<1e-6,'chest card heals 20% of max HP');
ok(bal.fight>0&&bal.elite===0,'clearing a Fight heals ('+bal.fight.toFixed(1)+' HP), an Elite does not');
// wearer picker: the first ever run offers only Sir Brenda; after a death you pick 1 of the next 3, the others stay in line
const ch=await pg.evaluate(()=>{T.store.played=0;T.store.tips=undefined;T.startRun();const names=()=>[...document.querySelectorAll('[data-act=wearer] b')].map(b=>b.textContent);const first=names();
 document.querySelector('[data-act=wearer]').click();const w1=T.p.w.n,q=T.g.queue.length,guide=!!T.g.guide;T.p.hp=0;for(let i=0;i<400&&T.g.mode!=='choose';i++)T.update(1/60);
 const opts=names(),third=T.g.queue[2].n,skipped=[T.g.queue[0].n,T.g.queue[1].n];document.querySelectorAll('[data-act=wearer]')[2].click();for(let i=0;i<900&&T.g.mode!=='play';i++)T.update(1/60);
 return{first,w1,guide,opts,third,w2:T.p.w&&T.p.w.n,q,q2:T.g.queue.length,still:skipped.every(n=>T.g.queue.some(w=>w.n===n))}});
console.log(JSON.stringify(ch));
ok(ch.first.length===1&&ch.first[0]==='Sir Brenda'&&ch.w1==='Sir Brenda'&&ch.guide,'first ever run: Sir Brenda only, with tips on');
ok(ch.opts.length===3&&ch.w2===ch.third&&ch.q2===ch.q-1&&ch.still,'after a death: pick 1 of 3, the other two stay in line');
// pause sheet lists the wearer's skills and ultimate
const sh=await pg.evaluate(()=>{T.g.paused=false;document.querySelector('#pauseBtn').click();const t=document.querySelector('.sheet')?.textContent||'';const k=T.p.w.cls;const r=T.SK[k].every(S=>t.includes(S.n))&&/damage per hit/.test(t)&&/Basic attack/.test(t);document.querySelector('[data-act=resume]').click();return r});
ok(sh,'pause screen shows stats, basic attack, both skills and the ultimate');
// visual shots
for(const cls of ['mage','crusader','assassin']){await pg.evaluate(c=>{document.querySelector('#ov').classList.remove('on');T.store.diff='normal';T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:c,wpn:c==='crusader'?'sword':p.w.wpn});g.arm.gaunt=3;g.arm.chest=c==='crusader'?4:0;g.floor=2;g.room='fight';T.startFloor();p.hp=1e6},cls);await pg.waitForTimeout(3200);await pg.screenshot({path:'w_'+cls+'.png',clip:{x:40,y:130,width:820,height:500}})}
console.log('errors',errs.length?errs:'none');await b.close()})();
