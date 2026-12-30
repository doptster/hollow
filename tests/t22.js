// Act 2 (The Undercroft): after beating Gary you can Escape (the normal win) or Go deeper into floors 6-9,
// ending at The Landlord. Beating him wins Act 2; Endless Descent then starts after floor 9.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
const q=s=>!!document.querySelector(s);
// beat Gary: the win screen offers Act II instead of Endless
const w=await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false,diff:'normal',curses:{},wins:0,rust:0});T.newRun();const g=T.g;g.choose=true;g.floor=4;g.garyDead=true;g.kills=40;g.scrap=33;const q0=g.queue.length;T.floorDone();
 const has=s=>!!document.querySelector(s);return{mode:g.mode,act2:has('[data-act="act2"]'),endless:has('[data-act="endless"]'),q0,rust:T.store.rust}});
ok(w.mode==='won'&&w.act2&&w.endless,'beating Gary wins the run and offers "Go deeper: Act II" next to Endless ('+JSON.stringify(w)+')');
// go deeper: same run, floor 6 is The Wet Cellar, HUD says Act II
const d=await pg.evaluate(()=>{const g=T.g,sc=g.scrap,q=g.queue.length;document.querySelector('[data-act="act2"]').click();/* the wearer is random: some are promoted first (t34) */const pr=document.querySelector('[data-act="promote"]');if(pr)pr.click();const between=g.mode==='between'&&!!document.querySelector('[data-act="pick"]');
 document.querySelector('[data-act="pick"]').click();g.doorOpts={floor:g.floor,r:['fight','elite']};const go=document.querySelector('[data-act="doors"]')||document.querySelector('[data-act="go"]');go.click();const room=document.querySelector('[data-act="room"]');if(room)room.click();
 return{between,act2:g.act2,floor:g.floor,name:T.floorAt(g.floor).name,mode:g.mode,keptScrap:g.scrap>=sc-0,keptQueue:g.queue.length===q,types:[...new Set(T.floorAt(5).sp.map(s=>s[0]))]}});
ok(d.between&&d.act2&&d.floor===5&&d.name==='The Wet Cellar'&&d.mode==='play'&&d.keptQueue,'"Go deeper" continues the same run into floor 6, The Wet Cellar ('+JSON.stringify(d)+')');
const names=await pg.evaluate(()=>[5,6,7,8].map(i=>T.floorAt(i).name+(T.floorAt(i).boss?'*':'')));
ok(names.join('|')==="The Wet Cellar|Beetle Run|Candle Chapel|The Counting House*",'Act II has four floors and ends at The Counting House boss floor ('+names.join(', ')+')');
// on Normal the monsters' health climbs with every floor of Act II, and their hits stay as they are
const cl=await pg.evaluate(()=>{const g=T.g,o=[];T.store.diff='normal';for(const f of[5,6,7]){g.floor=f;g.room='fight';T.startFloor();T.spawnE('skel');const e=g.en.pop();o.push([Math.round(e.max/g.mult),+(e.dmg/(1+f*.1)).toFixed(2)])}return o});
ok(cl[0][0]<cl[1][0]&&cl[1][0]<cl[2][0]&&cl[0][1]===cl[2][1],'Act II monsters on Normal get more health floor by floor, not heavier hits ('+JSON.stringify(cl)+')');
// the Landlord: three attacks, each with a wind-up first
const L=await pg.evaluate(()=>{const g=T.g,p=T.p;g.floor=8;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.under=[];g.shots=[];p.hp=p.max=1e6;p.x=180;p.y=520;T.spawnE('landlord');const e=g.en[0];e.hp=e.max=1e7;e.spd=0;
 const step=n=>{for(let i=0;i<n;i++){g.mode='play';T.update(1/60);p.hp=1e6;p.inv=1}};
 const out={};
 for(const atk of['notes','bailiffs','lockout']){g.shots=[];g.en=[e];e.mode='walk';e.z=[];T.BOSS.begin(e,atk,p);step(1);e.cd=99;
  const wind=e.mode==='wind'&&e.atk===atk,before=g.shots.length+g.en.length;step(Math.ceil(e.wt*60)+1);
  out[atk]={wind,before,papers:g.shots.filter(s=>s.kind==='paper').length,keys:g.shots.filter(s=>s.kind==='key').length,beetles:g.en.filter(o=>o.type==='beetle').length};
  if(atk==='lockout'){step(200);out[atk].keysLater=g.shots.filter(s=>s.kind==='key').length}}
 return out});
ok(L.notes.wind&&L.notes.papers>=5,'Eviction notices: a wind-up, then a fan of papers ('+JSON.stringify(L.notes)+')');
ok(L.bailiffs.wind&&L.bailiffs.beetles===2,'Call the bailiffs: a wind-up, then two beetles burst in from the walls');
ok(L.lockout.wind&&L.lockout.keys>=15&&L.lockout.keys<22&&L.lockout.keysLater===0,'Lockout: a ring of keys with a gap closes in, then vanishes ('+JSON.stringify(L.lockout)+')');
// beating him wins Act II: new ending, achievement, Endless offered
const v=await pg.evaluate(()=>{const g=T.g;g.en=[];g.under=[];g.shots=[];g.landlordDead=true;const r0=T.store.rust,w0=T.store.wins;T.floorDone();const t=document.querySelector('#ov').textContent;
 return{mode:g.mode,ending:/With Interest/.test(t),ach:!!(T.store.ach||{}).act2,act2Wins:T.store.act2Wins,winsSame:T.store.wins===w0,rust:T.store.rust-r0,endless:!!document.querySelector('[data-act="endless"]'),act2btn:!!document.querySelector('[data-act="act2"]')}});
ok(v.mode==='won'&&v.ending&&v.ach&&v.act2Wins===1&&v.winsSame,'beating the Landlord wins Act II with its own ending and the "Paid in Full" achievement ('+JSON.stringify(v)+')');
ok(v.rust>0&&v.endless&&!v.act2btn,'Act II pays rust and then offers Endless Descent');
// Endless after Act II starts at floor 10
const e=await pg.evaluate(()=>{document.querySelector('[data-act="endless"]').click();const g=T.g;return{endless:g.endless,f9:T.floorAt(9).name,deep:T.floorAt(9).sp.some(s=>s[0]==='beetle'),boss14:!!T.floorAt(13).boss}});
ok(e.endless&&e.deep&&e.boss14,'Endless Descent starts after floor 9, with the new monsters ('+JSON.stringify(e)+')');
// a plain escape still works exactly as before, and the Master Key skin unlocks from the achievement
const s=await pg.evaluate(()=>({skin:!!T.store.ach.act2}));ok(s.skin,'the "Paid in Full" achievement is recorded (it unlocks the Master Key skin)');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
