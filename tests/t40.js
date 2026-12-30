// One night of fun: aiming goblins, the Mage's chain reactions, ambush and streaks, greedy shrines, floors with a twist, pack leaders, last wishes, music and the Moving Day door.
const {chromium}=require('playwright');const path=require('path');const url='file://'+path.join(__dirname,'../dist-test/index.html');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const open=async(q='?gfx=2d')=>{const pg=await b.newPage({viewport:{width:360,height:740}});pg.on('pageerror',e=>errs.push(e.message));await pg.goto(url+q);await pg.waitForFunction(()=>window.T);
 await pg.evaluate(()=>{T.store.diff='normal';T.store.muted=true;T.store.played=1;T.store.tips=false;const S=window,R=T.NIGHT.TW;R.p0=R.p;R.p=0;
  // a floor with somebody on it who cannot fall
  S.on=(f=1,cls='ranger')=>{T.newRun();const g=T.g,p=T.p;document.querySelector('#ov').classList.remove('on');p.w={...T.WALL.find(w=>w.cls===cls)};g.floor=f;g.room='fight';T.startFloor();document.querySelector('#ov').classList.remove('on');g.tws=['x'];p.hp=9e4;if(g.big)g.big.age=9;g.t=20;return{g,p,B:g.big}};
  // a floor that has what the check is about
  S.having=(test,f)=>{for(let i=0;i<40;i++){const s=on(f);if(test(s.B))return s}throw Error('40 floors without it')};S.shrine=B=>B.spots.find(o=>o.k==='greed');
  S.run=(n,f)=>{for(let i=0;i<n;i++){if(!T.p.w)return i;T.g.mode='play';if(f&&f(i)===false)return i;T.update(1/60)}return n};
  // an empty floor (nobody asleep any more)
  S.bare=(f,c)=>{const s=on(f,c);s.B.packs=[];s.B.lead=null;s.g.en=[];s.g.under=[];return s}})
 ;return pg};
await Promise.all([(async()=>{const pg=await open();
// ---- goblins
const a=await pg.evaluate(()=>{const{g,p}=bare();for(let i=0;i<9;i++)T.spawnE('gob');g.en.forEach((e,i)=>{e.x=p.x+Math.cos(i)*150;e.y=p.y+Math.sin(i)*150;e.cd=0;e.stun=0;e.hp=e.max=1e6;e.age=5});let most=0,shots=0,first=-1,seen=false;const M=T.NIGHT.AIM.most.normal;let stood=true;run(400,i=>{p.atk=9;const A=g.en.filter(e=>e.mode==='aim');most=Math.max(most,A.length);if(A.length)seen=true;if(!seen&&g.proj&&g.proj.some(q=>q.foe))first=i;});
 // never from off screen
 const s=bare();T.spawnE('gob');const e=s.g.en[0];e.x=s.p.x;e.y=s.p.y-T.NIGHT.AIM.up-80;e.cd=0;e.stun=0;e.age=5;return{most,M,seen,far:T.NIGHT.mayAim(e)}});
ok(a.seen&&a.most>=1&&a.most<=a.M,`goblins aim before they shoot, ${a.M} at a time at most (${a.most})`);ok(a.far===false,'a goblin outside of the picture never shoots');
// ---- mage
const m=await pg.evaluate(()=>{const o={};for(const f of[1,0]){T.FUN.mage=f;const{g,p}=bare(1,'mage');T.spawnE('skel');T.spawnE('skel');const[x,y]=g.en;x.x=p.x+90;x.y=p.y;y.x=x.x+20;y.y=x.y;x.hp=1;y.hp=y.max=1e5;x.stun=y.stun=9;p.atk=99;T.hit(x,50,0,0);run(20,()=>{p.atk=9});o[f]=y.hp<1e5}T.FUN.mage=1;return o}).catch(e=>({err:e.message}));
ok(m[1]&&!m[0],'a monster the Mage kills hurts the one next to it (and not with the switch off) '+(m.err||''));
// ---- ambush, streak
const s=await pg.evaluate(()=>{const o={};const{g,p,B}=on(1);const k=B.packs.find(k=>!k.guard&&k.mon.length>3),e=k.mon[0];p.x=e.x;p.y=e.y;p.scd=[0,0,0];T.NIGHT.opener();T.skill(0);o.amb=k.amb===1&&k.up;o.scared=k.mon.filter(e=>e.scare>g.t).length;
 const n0=T.NIGHT.brisk();for(const k of B.packs.slice(0,2)){for(const e of k.mon)e.dead=true;T.NIGHT.packDown(k)}o.n=g.str.n;o.fast=T.NIGHT.brisk()>n0;g.en=[];B.packs=[];/* no shrine underfoot that wakes a new pack */B.spots=[];g.door=false;run(60*8);o.keeps=g.str.n===2;run(60*3);o.over=g.str.n===0;return o});
ok(s.amb&&s.scared>3,`a skill on a sleeping pack is an ambush and they run (${s.scared})`);ok(s.n===2&&s.fast,'two packs in a row: a streak, and you walk faster');ok(s.keeps&&s.over,'the streak lasts 9 seconds without a fight');
// ---- the music
const u=await pg.evaluate(async()=>{const o={},w=ms=>new Promise(r=>setTimeout(r,ms)),A=T.AUDIO;const{g}=bare(1);T.NIGHT.score();o.calm=A.playing().want;for(let i=0;i<14;i++)T.spawnE('skel');T.NIGHT.score();o.fight=A.playing().want;T.g.floor=4;T.startFloor();run(240,()=>!T.g.en.length);T.NIGHT.score();o.gary=A.playing().song;T.store.music=false;A.music(false);o.off=T.store.music===false;return o});
ok(u.calm===0&&u.fight>.8&&u.gary==='gary','music: quiet alone, loud in a fight, and Gary has his own song');
})(),(async()=>{const pg=await open();
// ---- greedy shrine
const r=await pg.evaluate(()=>{const o={};let n=0,k=0;for(let i=0;i<20;i++){const{g,B}=on(1+i%3);const q=B.spots.find(o=>o.k==='greed');if(!q)continue;n++;if(!g.props.some(z=>Math.hypot(z.x-q.x,z.y-q.y)<z.r+20))k++}o.n=n;o.k=k;
 const{g,p,B}=having(shrine,1),q=shrine(B);B.packs=[];g.en=[];const scrap=g.scrap;o.w=[];for(let i=0;i<3;i++){p.x=q.x;p.y=q.y;run(200,()=>{p.x=q.x;p.y=q.y;p.atk=9;return!q.wave});o.w.push(g.en.length);for(const e of g.en)e.dead=true;const m=q.wave.mon;m.forEach(e=>e.dead=true);g.en=[];run(5)}
 o.used=!!q.used;o.owed=g.greed;o.same=g.scrap-scrap;const arm=JSON.stringify([g.arm,g.sp]);T.NIGHT.payGreed();o.paid=g.scrap-scrap-o.same;o.armed=JSON.stringify([g.arm,g.sp])!==arm;
 // walking past costs nothing
 const z=having(shrine,1),y=shrine(z.B);z.p.x=y.x;z.p.y=y.y;run(30,()=>{z.p.x=y.x;z.p.y=y.y});z.p.x=y.x+60;run(60,()=>{z.p.x=y.x+60;z.p.y=y.y});o.past=y.n===0;return o});
ok(r.n===20&&r.k===r.n,`every floor from the second on has a shrine you can stand on (${r.k} of ${r.n})`);ok(r.w[0]>5&&r.w[1]>r.w[0]&&r.w[2]>r.w[1],'each touch wakes more monsters ('+r.w+')');ok(r.used&&r.owed>0&&r.paid>=r.owed&&r.armed,`three times: ${r.owed} scrap and a free upgrade, paid after the floor`);ok(r.past,'half a second on it does nothing');
// ---- twists
const t=await pg.evaluate(()=>{const o={},N=T.NIGHT;N.TW.p=1;let n=0;for(let i=0;i<8;i++){T.newRun();T.g.floor=1;T.startFloor();if(T.g.twist)n++}o.n=n;T.newRun();T.g.floor=0;T.startFloor();o.first=!T.g.twist;N.TW.p=0;
 let s=on(1);N.setTwist('tide');o.w0=N.wade();run(60*50,()=>{s.p.hp=9e4});o.w1=N.wade();o.bat=N.wade({type:'bat'});
 s=on(1);N.setTwist('gold');o.gold=s.B.packs.flatMap(k=>k.mon).filter(e=>e.gold).length;o.cash=N.cash();{const L=s.B.packs.flatMap(k=>k.mon),q=L.find(e=>e.gold),X=T.BIG.GX;T.spawnE('slime');const z=s.g.en.pop();o.bite=Math.abs(q.dmg/z.dmg-X.bite)<.01}o.guard=s.B.packs.filter(k=>k.guard).flatMap(k=>k.mon).some(e=>e.gold);
 s=on(1);N.setTwist('quiet');const k=s.B.packs[0],e=k.mon[0];s.p.x=e.x;s.p.y=e.y+130;const far=k.mon.every(e=>Math.hypot(e.x-s.p.x,e.y-s.p.y)>N.TW.quiet+e.r);o.quiet=!far||N.stirs(k)===false;s.p.y=e.y+20;o.wakes=N.stirs(k)===true;return o});
ok(t.n===8&&t.first,'floors can have a twist, but never the first one');ok(t.w0===1&&t.w1<.9&&t.bat===1,'rising water slows you down, bats do not care');ok(t.gold>0&&!t.guard&&t.cash===2&&t.bite,`payday: double scrap and ${t.gold} golden slimes, none among the guards`);ok(t.quiet&&t.wakes,'nap time: they sleep until you are right next to them');
})(),(async()=>{const pg=await open();
// ---- leaders
const l=await pg.evaluate(()=>{const o={n:0};for(let i=0;i<12;i++){const{B}=on(1+i%3);if(B.lead)o.n++}
 const fight=(step)=>{const{g,p,B}=having(B=>B.lead,2);const e=B.lead,k=B.packs.find(k=>k.mon.includes(e));B.packs=[k];k.mon=[e];/* in the middle of the biggest room, nothing in the way */g.props=[];const R=B.rooms.reduce((a,q)=>q.w*q.h>a.w*a.h?q:a);e.x=(R.x+R.w/2)*T.BIG.T-35;e.y=(R.y+R.h/2)*T.BIG.T;p.x=e.x+70;p.y=e.y;T.BIG.wake(k);e.stun=0;e.cd=0;e.hp=e.max=1e6;p.hp=T.maxHp();p.inv=0;let dir=null,told=0,done=false;run(240,()=>{p.atk=9;if(e.z.length&&!e.z[0].done){told++;if(step&&told>14){const z=e.z[0];/* any way out that is not into a wall */dir??=[...Array(16).keys()].map(i=>i*Math.PI/8).filter(a=>[...Array(9).keys()].every(j=>T.BIG.open(p.x+Math.cos(a)*(j*10+10),p.y+Math.sin(a)*(j*10+10)))).find(a=>!T.BOSS.inMark(z,p.x+Math.cos(a)*80,p.y+Math.sin(a)*80,14))??0;if(T.BOSS.inMark(z,p.x,p.y,14)){p.x+=Math.cos(dir)*2.5;p.y+=Math.sin(dir)*2.5}}}if(e.mode==='tired')done=true;return!done});return{told,hp:p.hp,max:T.maxHp(),e,k,g,p}};
 o.stay=(f=>f.hp<f.max&&f.told>40)(fight(0));let fine=0;for(let i=0;i<6;i++){const f=fight(1);if(f.hp>=f.max)fine++}o.fine=fine;
 const f=fight(0);const n=f.g.drops.length;f.e.lead.item='helm';const h=f.g.arm.helm;T.hit(f.e,1e7,0,0);run(3);o.drop=f.g.drops.some(d=>d.k==='gear');const d=f.g.drops.find(d=>d.k==='gear');if(d){run(120,()=>{f.p.x=d.x;f.p.y=d.y;return f.g.arm.helm===h})}o.helm=f.g.arm.helm===h+1;return o});
ok(l.n>=11,`one pack per floor has a leader (${l.n} of 12)`);ok(l.stay,'a leader marks the floor before the blow lands');ok(l.fine>=5,`walking out of the mark is enough (${l.fine} of 6)`);ok(l.drop&&l.helm,'a beaten leader drops the piece of armour it promised');
// ---- wishes
const w=await pg.evaluate(()=>{const o={};const{g,p}=bare(1);T.NIGHT.newWish();p.wish={id:'keg',n:0,need:2,t:0};T.NIGHT.wish('coin');o.no=p.wish.n===0;T.NIGHT.wish('keg');T.NIGHT.wish('keg');o.done=!!p.wish.done;o.keep=Object.values(g.keep).reduce((a,b)=>a+b,0);g.keep={heart:0};const h=T.maxHp();g.keep={heart:2};o.heart=T.maxHp()>h;g.keep={might:1,heart:1};T.NIGHT.newWish();o.kept=Object.keys(g.keep).length;T.g.paused=true;return o});
ok(w.no&&w.done&&w.keep===1,'a wish counts only its own thing and leaves one keepsake');ok(w.heart&&w.kept===2,'keepsakes work and stay with the armour');
const pn=await pg.evaluate(()=>{T.showPause();return document.querySelector('#ov').innerText});ok(/Keepsakes: lucky spoon/.test(pn)&&/wishes:/.test(pn),'the pause page lists the wish and the keepsakes');
// ---- the Moving Day door
const d=await pg.evaluate(()=>{const N=T.NIGHT,o={};N.RIDE.p=1;T.newRun();T.g.floor=1;T.g.doorOpts=null;T.showDoors();o.r=T.g.doorOpts.r.slice();T.g.floor=0;T.g.doorOpts=null;T.newRun();T.showDoors();o.first=T.g.doorOpts.r.includes('ride');
 const s=on(1);s.g.room='ride';s.g.rode=0;T.startFloor();o.on=!!s.g.ride&&!s.g.big;const c=s.g.scrap;s.g.spawnQ=[];s.g.en=[];T.floorDone();o.paid=s.g.scrap-c;o.back=!s.g.ride&&s.g.floor===1&&s.g.mode==='between';const q=[...document.querySelectorAll('[data-act=room]')].map(b=>b.dataset.r);o.q=q;s.g.room='fight';T.startFloor();o.big=!!s.g.big&&s.g.floor===1;s.g.doorOpts=null;s.g.floor=2;T.showDoors();o.once=!s.g.doorOpts.r.includes('ride');return o});
ok(d.r.length===3&&d.r[2]==='ride'&&!d.first,'Moving Day is a third door, never before the first floor');ok(d.on&&d.paid>0&&d.back&&d.big,`the ride pays ${d.paid} scrap and leads back to the same floor (${d.q})`);ok(d.once,'one ride per run');
})(),(async()=>{
// ---- the pictures change nothing, and every feature can be drawn in both views; switched off, nothing of it is left
const pg=await open('?gfx=3d');await pg.waitForFunction(()=>window.V3,null,{timeout:60000});
for(const v of['3d','2d']){const q=v==='3d'?pg:await open('?gfx=2d');const n=await q.evaluate(async()=>{const wait=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()});let n=0;for(const k of['dark','tide','quiet','gold','lead','greed']){const{g,p,B}=on(2);if(T.NIGHT.TWIST[k])T.NIGHT.setTwist(k);const o=k==='lead'?B.lead:B.spots.find(o=>o.k==='greed');if(o){p.x=o.x;p.y=o.y+60}run(30);g.mode='play';await wait(3);n++}return n});ok(n===6,`every new thing is drawn in ${v}`)}
const o=await (await open()).evaluate(()=>{Object.keys(T.FUN).forEach(k=>T.FUN[k]=0);T.NIGHT.TW.p=1;T.NIGHT.RIDE.p=1;const{g,p,B}=on(2);T.NIGHT.newWish();T.NIGHT.opener();T.g.doorOpts=null;T.showDoors();return{l:!B.lead,s:!B.spots.some(o=>o.k==='greed'),t:!g.twist,w:!p.wish,a:!B.packs.some(k=>k.amb),d:g.doorOpts.r.length===2}});
ok(Object.values(o).every(Boolean),'with every switch off the game is as it was '+JSON.stringify(o));
})()]);
console.log('errors:',errs.length?errs.slice(0,3).join(' | '):'none');await b.close()})();
