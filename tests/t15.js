// Daily Curse, Endless Descent, achievements, armour skins, death postcards, music and haptics.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.goto('file://'+(process.env.DT||process.cwd()+'/../dist-test')+'/index.html');await pg.waitForTimeout(200);
await pg.evaluate(()=>{localStorage.clear();Object.assign(T.store,{played:1,tips:false,ach:{},kills:0,daily:null,dailyLast:null,dailyStreak:0,skin:'plain'})});
// 1. Daily Curse: same day → same wearers and twist; a different day differs; the twist changes the numbers
const d=await pg.evaluate(()=>{const q=k=>{T.startRun({daily:k});return T.g.queue.map(w=>w.n).join(',')+'|'+T.g.mut};const a=q('2026-12-08'),a2=q('2026-12-08');const others=['2026-12-09','2026-12-10','2026-12-11'].map(q);
 T.startRun({daily:'2026-12-08'});return{same:a===a2,differs:others.some(o=>o!==a),mut:T.g.mut,dd:T.D().n,title:document.querySelector('#ov').textContent.slice(0,40)}});
console.log(JSON.stringify(d));ok(d.same&&d.differs&&d.dd==='Daily Curse','Daily Curse: everyone gets the same line-up and twist on a given day ('+d.mut+')');
// scored once a day; a second attempt is practice
const sc=await pg.evaluate(()=>{const k=T.floorAt?null:0;const today=new Date(),key=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 T.startRun({daily:key});document.querySelector('[data-act="wearer"]').click();T.g.floor=2;T.g.lost=[1,2].map(()=>T.g.queue[0]);T.gameOver();const first=!!T.g.dailyScored,txt=document.querySelector('#ov').textContent;
 T.startRun({daily:key});document.querySelector('[data-act="wearer"]').click();T.gameOver();return{first,second:!!T.g.dailyScored,share:!!document.querySelector('[data-act="share"]'),stored:T.store.daily&&T.store.daily.floor,streak:T.store.dailyStreak,txt:/scored attempt/.test(txt)}});
console.log(JSON.stringify(sc));ok(sc.first&&!sc.second&&sc.stored===3&&sc.streak===1&&sc.share&&sc.txt,'only the first daily attempt is scored; the result can be shared');
// 2. Achievements: lifetime kills over 100 → award + toast, listed in the Hall
const ac=await pg.evaluate(()=>{T.store.kills=150;T.startRun();document.querySelector('[data-act="wearer"]').click();T.gameOver();const got=!!T.store.ach.k100,shown=/Pest Control/.test(document.querySelector('#ov').textContent);T.showHall();return{got,shown,list:document.querySelectorAll('.ach li').length,done:document.querySelectorAll('.ach li.done').length}});
await pg.waitForTimeout(400);const toast=await pg.evaluate(()=>{const t=document.querySelector('#toast');return t&&t.textContent});
console.log(JSON.stringify(ac),toast);ok(ac.got&&ac.shown&&ac.list>=30&&ac.done>=2&&/🏆/.test(toast||''),'achievements: awarded at run end, toasted, and listed in the Hall ('+ac.list+')');
// 3. Wardrobe: skins are locked until their achievement; a skin recolours the armour
const sk=await pg.evaluate(()=>{T.showWardrobe();const locked=document.querySelector('[data-s="gold"]').disabled;T.store.ach.winC='x';T.showWardrobe();document.querySelector('[data-s="gold"]').click();return{locked,now:T.store.skin,chosen:document.querySelector('[data-s="gold"]').classList.contains('chosen')}});
ok(sk.locked&&sk.now==='gold'&&sk.chosen,'Wardrobe: a skin unlocks with its achievement and can be worn');
// 4. Endless Descent: after a win you can keep going; floors keep coming, tougher, with a boss every 5th
const en=await pg.evaluate(()=>{T.store.diff='normal';T.startRun();document.querySelector('[data-act="wearer"]').click();const g=T.g;g.floor=5;T.win();const btn=document.querySelector('[data-act="endless"]');if(!btn)return{btn:false};btn.click();const between=g.mode==='between'&&/cleared/.test(document.querySelector('#ov').textContent);
 document.querySelector('[data-act="pick"]').click();const hasDoors=!!document.querySelector('[data-act="doors"]');g.room='fight';T.startFloor();const f5=T.floorAt(5).name,m5=g.mult;g.en=[];g.spawnQ=[];
 return{btn:true,hasDoors,between,mode:g.mode,f5,m5,boss:T.floorAt(9).name,bossSp:T.floorAt(9).sp[0][0],m4:1+4*.3}});
console.log(JSON.stringify(en));ok(en.btn&&en.hasDoors&&en.between&&en.mode==='play'&&en.m5>en.m4*1.2&&en.bossSp==='gary','Endless Descent: continue past the win into tougher floors ('+en.f5+'; '+en.boss+' on floor 10)');
// dying in Endless records the depth and doesn't count the run twice
const ed=await pg.evaluate(()=>{const runs=T.store.runs;T.g.floor=9;T.gameOver();return{deep:T.store.deepest||0,runs:T.store.runs-runs,txt:/floor 10/.test(document.querySelector('#ov').textContent)}});
ok(ed.runs===0&&ed.txt&&ed.deep===10,'dying in Endless ends the run without counting it twice');
// 5. Postcards: an image of this run's fallen; button on the end screens
const pc=await pg.evaluate(()=>{const c=T.postcardCanvas();return{w:c.width,h:c.height,btn:!!document.querySelector('[data-act="postcard"]')}});
ok(pc.w===600&&pc.h>=420&&pc.btn,'death postcard renders ('+pc.w+'×'+pc.h+') and the end screen offers it');
// 6. Music and vibration toggles live in the pause menu and don't break anything
const mu=await pg.evaluate(()=>{T.startRun();document.querySelector('[data-act="wearer"]').click();document.querySelector('#pauseBtn').click();const m=document.querySelector('[data-act="music"]'),h=document.querySelector('[data-act="haptics"]');m.click();const off=T.store.music===false;document.querySelector('[data-act="music"]').click();document.querySelector('[data-act="haptics"]').click();return{m:!!m,h:!!h,off,on:T.store.music!==false,hap:T.store.haptics===false}});
ok(mu.m&&mu.h&&mu.off&&mu.on&&mu.hap,'pause menu has Music and Vibration toggles');
await pg.evaluate(()=>{T.store.haptics=true;T.showTitle()});await pg.screenshot({path:'p_title2.png'});
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
