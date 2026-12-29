const {chromium}=require('playwright');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:820}});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const url='file://'+process.cwd()+'/../dist-test/index.html';
await pg.goto(url);await pg.waitForTimeout(300);await pg.evaluate(()=>{T.store.wild={room:1,beast:1}});/* one-room floors: this suite puts everything at fixed spots */
await pg.screenshot({path:'n_title.png'});
// difficulty persists
await pg.click('[data-act=diff][data-d=cursed]');await pg.reload();await pg.waitForTimeout(200);
ok(await pg.evaluate(()=>T.store.diff)==='cursed','difficulty persists across reload');
// armoury buy
await pg.evaluate(()=>{T.store.rust=200});await pg.click('[data-act=armoury]');
await pg.click('[data-act=buy][data-id=helm]');await pg.click('[data-act=buy][data-id=queue]');
ok(await pg.evaluate(()=>T.store.rust===140&&T.store.up.helm===1&&T.store.up.queue===1),'armoury buys deduct rust and raise levels');
await pg.screenshot({path:'n_arm.png'});
await pg.click('[data-act=start]');await pg.click('[data-act=wearer]');await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>T.g.arm.helm===1&&T.g.queue.length+1===5),'perks apply (helm 1, cursed 4+1 wearers)');
ok(await pg.evaluate(()=>{try{['swing','hit','crit','kill','hurt','coin','heal','door','die','absorb','gary','buy'].forEach(T.sfx);return true}catch(e){return false}}),'all sfx run');
// natural play
for(let i=0;i<30;i++){const k=['KeyW','KeyA','KeyD','KeyS'][i%4];await pg.keyboard.down(k);await pg.keyboard.press('Space');await pg.waitForTimeout(120);await pg.keyboard.up(k)}
// clear floor -> between -> doors
await pg.evaluate(()=>{T.g.en=[];T.g.spawnQ=[];T.g.scrap=200;T.g.pendingMini=0;T.floorDone()});await pg.waitForTimeout(100);
if(await pg.$('[data-act=promote]'))await pg.click('[data-act=promote]');// the wearer is random: some are promoted first (t34)
await pg.click('[data-act=pick][data-i="0"]');await pg.waitForSelector('[data-act=room]',{timeout:3000});// one tap: the doors follow by themselves
ok(await pg.locator('[data-act=room]').count()===2,'door choice shows 2 rooms');
// one tap takes exactly one card; "Take nothing" still leaves the pile alone; the pause screen names the floor and the scrap
const tap=await pg.evaluate(async()=>{const g=T.g,wait=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),room=g.doorOpts;const pile=()=>{g.picked=false;g.offers=[{k:'atk',kind:'attack',id:'keen',title:'Keen',desc:'',corr:0},{k:'atk',kind:'attack',id:'swift',title:'Swift',desc:'',corr:0}];g.up.keen=g.up.swift=0;T.showBetween()};
 pile();const skip=q('[data-next]').textContent;q('[data-act=pick]').click();const lit=!!q('.cb.chosen'),b=q('[data-next]').hidden;document.querySelectorAll('[data-act=pick]')[1].click();await wait(600);const o={skip,lit,b,took:[g.up.keen,g.up.swift],doors:document.querySelectorAll('[data-act=room]').length};
 pile();q('[data-next]').click();await wait(500);o.none=[g.up.keen,g.up.swift,document.querySelectorAll('[data-act=room]').length];const mode=g.mode;g.mode='play';g.paused=false;q('#ov').classList.remove('on');q('#pauseBtn').click();o.pause=q('#ov').textContent;q('[data-act=resume]').click();g.mode=mode;g.doorOpts=room;return o});
ok(tap.skip==='Take nothing'&&tap.lit&&tap.b&&tap.took.join()==='1,0'&&tap.doors===2&&tap.none.join()==='0,0,2','one tap takes a card and opens the doors, or take nothing');
ok(/Floor 2 of 5: .+ · \w+ · 200 scrap/.test(tap.pause),'the pause screen shows the floor, the difficulty and the scrap');
await pg.screenshot({path:'n_doors.png'});
// force elite

await pg.evaluate(()=>{T.g.room='elite';document.querySelector('#ov').classList.remove('on');T.g.paused=true;T.startFloor();T.p.hp=1e6});
// step until the first monsters are in, before any can die and split (split children carry no modifier)
ok(await pg.evaluate(()=>{for(let i=0;i<300&&T.g.en.length<2;i++)T.update(1/60);const r=T.g.en.length>0&&T.g.en.every(e=>e.mod);T.g.paused=false;return r}),'elite enemies all have modifiers');
await pg.screenshot({path:'n_elite.png'});
// kill a splits enemy
// pause the live loop and step one frame by hand, so auto-attacks can't kill other enemies (or the minis) in between
const minis=await pg.evaluate(()=>{T.g.paused=true;const e=T.g.en[0];e.mod='splits';e.hp=-1;e.burn=1;const ids=new Set(T.g.en);T.update(1/60);
 const n=T.g.en.filter(x=>!ids.has(x)&&x.type==='slime'&&!x.dead).length;T.g.paused=false;return n});
ok(minis===2,'splits spawns minis');
// shop
await pg.evaluate(()=>{T.g.en=[];T.g.spawnQ=[];T.g.floor=1;T.g.pendingMini=0;T.floorDone()});await pg.waitForTimeout(100);
await pg.evaluate(()=>{T.g.doorOpts={floor:T.g.floor,r:['shop','shrine']}});await pg.click('[data-act=doors]');await pg.evaluate(()=>{T.p.hp=10});await pg.click('[data-act=room][data-r=shop]');
await pg.screenshot({path:'n_shop.png'});
await pg.evaluate(()=>{T.p.hp=10});const sc=await pg.evaluate(()=>T.g.scrap);await pg.click('[data-act=shop][data-id=band]');
ok(await pg.evaluate(s=>T.g.scrap<s&&T.p.hp===50,sc),'shop buy works');
await pg.click('[data-act=leave]');
ok(await pg.locator('[data-act=room]').count()===2 && await pg.evaluate(()=>T.g.floor===2&&T.g.doorOpts.r.slice().sort().join()==='elite,fight'),'leaving shop returns to the same floor with only combat doors');
ok(await pg.evaluate(()=>!T.g.doorOpts.r.includes('shop')),'shop not offered twice in a row');
// shrine
await pg.evaluate(()=>{T.g.floor=3;T.g.room='shrine';T.startFloor()});await pg.screenshot({path:'n_shrine.png'});
const c0=await pg.evaluate(()=>T.g.corr);await pg.click('[data-act=shrine][data-c=feed]');
ok(await pg.evaluate(c=>T.g.corr===Math.min(100,c+25)&&T.g.floor===3&&T.g.mode==='between',c0)&&await pg.locator('[data-act=room][data-r=fight]').count()===1,'shrine feed adds corruption, then the floor still has to be fought');
await pg.click('[data-act=room][data-r=fight]');await pg.waitForTimeout(100);
await pg.evaluate(()=>{T.g.en=[];T.g.spawnQ=[];T.g.pendingMini=0;T.floorDone()});await pg.waitForTimeout(100);await pg.click('[data-act=pick]');await pg.waitForTimeout(900);// one tap also leads straight to the boss

ok(await pg.evaluate(()=>T.g.floor===4&&T.g.en.length+T.g.spawnQ.length>0&&T.g.mode==='play'),'Gary floor starts');
// win
await pg.evaluate(()=>{T.g.kills=40;T.g.garyDead=true;T.g.en=[];T.g.spawnQ=[];T.g.pendingMini=0;T.floorDone()});await pg.waitForTimeout(200);
const r1=await pg.evaluate(()=>T.store.rust);ok(r1>140,'win pays rust: '+r1);
await pg.screenshot({path:'n_win.png'});
// game over path
await pg.click('[data-act=start]');await pg.click('[data-act=wearer]');await pg.waitForTimeout(300);
// rooms only: these checks need the next wearer to come at once, without the loose armour's few seconds (t37 covers those)
await pg.evaluate(()=>{T.g.wild={room:1}});
for(let i=0;i<14&&!(await pg.evaluate(()=>T.g.mode==='over'));i++){await pg.evaluate(()=>{if(T.p.w)T.p.hp=-1});await pg.waitForTimeout(2600);const w=await pg.$('[data-act=wearer]');if(w)await w.click()}
ok(await pg.evaluate(()=>T.g.mode==='over'),'game over reached');
await pg.screenshot({path:'n_over.png'});
const r2=await pg.evaluate(()=>T.store.rust);await pg.reload();
ok(await pg.evaluate(r=>T.store.rust===r,r2),'rust persists after reload');
// pause + mute
await pg.click('[data-act=start]');await pg.click('[data-act=wearer]');await pg.keyboard.press('KeyP');await pg.click('[data-act=mute]');
ok(await pg.evaluate(()=>T.store.muted===true),'mute from pause');
await pg.click('[data-act=restart]');await pg.click('[data-act=wearer]');ok(await pg.evaluate(()=>!T.g.paused&&T.g.mode==='play'),'restart run');
// easy natural loop
await pg.keyboard.press('KeyM');
console.log('ERRORS:',errs.join('\n')||'none');
const m=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage();m.on('pageerror',e=>console.log('M',e.message));
await m.goto(url);await m.waitForTimeout(300);await m.screenshot({path:'m_title.png',fullPage:false});await m.click('[data-act=armoury]');await m.screenshot({path:'m_arm.png'});
await b.close()})();
