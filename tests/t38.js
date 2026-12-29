// The Deep: floors bigger than the screen (a trial, only in the test-panel build).
const {chromium}=require('playwright');const path=require('path');const url='file://'+path.join(__dirname,'../dist-test/index.html');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const open=async(q='',vp={width:360,height:740})=>{const c=await b.newContext({viewport:vp});const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(url+q);await pg.waitForFunction(()=>window.T);
 await pg.evaluate(()=>{T.store.diff='normal';T.store.muted=true;T.store.played=1;T.store.runs=3;T.store.tips=false;const S=window;
  S.mk=(x,y,o={})=>({type:'slime',x,y,hp:1e6,max:1e6,spd:0,r:10,dmg:0,t:0,cd:99,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0,w:1,age:1,mode:'walk',...o});
  // a fresh big floor; empty: nobody and nothing on it but the map and the finds
  S.deep=(f=1,empty=true)=>{T.store.wild={big:1};T.newRun();T.store.wild=null;const g=T.g,p=T.p;document.querySelector('#ov').classList.remove('on');g.mode='play';p.w={...T.WALL.find(w=>w.cls==='crusader')};g.floor=f;g.room='fight';T.startFloor();const B=g.big;if(empty&&B){g.props=[];for(const k of B.packs){k.up=true;k.mon=k.guard?[{dead:0}]:[]}}Object.assign(p,{inv:0,atk:99});return{g,p,B}};
  S.run=(n,f)=>{for(let i=0;i<n;i++){T.p.atk=99;if(f)f(i);T.update(1/60)}};
  S.key=(c,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c}))});return pg};
await Promise.all([(async()=>{const pg=await open();
const m=await pg.evaluate(()=>{const o={n:0,cut:0,small:9,big:0,first:0,spots:0,chest:0,exit:0,lost:0,in:0,wall:0};const G=T.BIG;for(let i=0;i<150;i++){const{g,p,B}=deep(i%4,false);let a=0;for(let k=0;k<B.map.length;k++)if(B.map[k]){a++;if(B.F[k]>9000)o.cut++}const x=a/(312*558/26/26);if(i%4){o.small=Math.min(o.small,x);o.big=Math.max(o.big,x);o.n+=x/112}else o.first=Math.max(o.first,x);
  o.chest+=B.spots.some(s=>s.k==='chest');for(const s of B.spots)if(G.steps(B.F,s.x,s.y+26)>900)o.lost++;if(G.steps(B.F,B.exit.x,B.exit.y+26)>900||!G.open(B.exit.x,B.exit.y))o.exit++;
  const E=B.packs.flatMap(k=>k.mon);o.in+=g.en.length+g.spawnQ.length;for(const e of E)if(!G.open(e.x,e.y))o.wall++;if(!B.packs.some(k=>k.guard&&k.mon.length>2))o.exit++}return o});
ok(m.cut===0&&m.exit===0&&m.lost===0,'150 floors: every step, the stairs and every find can be reached, and somebody guards the stairs');ok(m.small>1.8&&m.big<3.6,`they are ${m.n.toFixed(1)} times the size of the usual room (${m.small.toFixed(1)} to ${m.big.toFixed(1)})`);ok(m.first>1.2&&m.first<m.small,`the first floor is a smaller one (at most ${m.first.toFixed(1)} times)`);ok(m.chest===150,'every floor hides a chest');ok(m.in===0&&m.wall===0,'monsters start asleep in their rooms, none of them inside a wall');
const w=await pg.evaluate(()=>{const o={};const G=T.BIG;let s=deep();let inWall=0;for(const k of['KeyA','KeyW','KeyD','KeyS','KeyA','KeyS']){key(k,1);run(150,()=>{if(!G.open(T.p.x,T.p.y))inWall++});key(k,0)}o.me=inWall;
 // a shot stops at the wall; a monster knocked at it is slammed; a dash does not go through
 s=deep();const q=s.B.rooms[0],x=(q.x+q.w/2)*26,y=(q.y+1)*26;s.g.shots.push({x,y:(q.y+q.h-1.2)*26,vx:0,vy:300,kind:'arrow',d:5});run(20);o.shot=s.g.shots.length===0;
 s.p.x=x;s.p.y=y+30;const e=mk(x+40,(q.y+q.h-1.2)*26,{ky:600});s.g.en=[e];run(10);o.slam=e.hp<1e6&&e.stun>0&&G.open(e.x,e.y);
 const a=G.sees(x,y+40,x+20,y+60),far=s.B.exit;o.sees=a&&!G.sees(x,y,far.x,far.y);
 // from the far end of the floor to somebody who stands still at the start
 let t=0;s=deep();s.g.keg=999;const c=mk(s.B.exit.x,s.B.exit.y+40,{spd:2.2,hp:1e9});s.g.en=[c];for(;t<60*60;t++){T.p.inv=1;T.p.atk=99;T.p.hp=99;T.update(1/60);if(Math.hypot(c.x-T.p.x,c.y-T.p.y)<30)break}o.way=t/60;
 // somebody with a bow does not shoot at a wall
 s=deep();const g1=mk(s.B.exit.x,s.B.exit.y+40,{type:'gob',cd:.5,dmg:5});s.g.en=[g1];run(200);o.bow=s.g.shots.length===0;return o});
const bt=await pg.evaluate(()=>{const X=T.BIG.GX,low=n=>{const o={};for(let i=0;i<6;i++){deep(n,false);for(const e of T.g.big.packs.flatMap(k=>k.mon))o[e.type]=Math.min(o[e.type]||1e9,e.dmg)}return o};return[1,6].map(n=>{const a=low(n),k=[X.bite,X.bite2];X.bite=X.bite2=1;const b=low(n);[X.bite,X.bite2]=k;const t=Object.keys(a).find(t=>b[t]>0);return a[t]/b[t]})});ok(bt[0]>1.7&&bt[1]>1.1&&bt[1]<1.3,`monsters down here hit harder, less so in Act II (${bt.map(x=>x.toFixed(2))})`);ok(w.me===0,'the wearer cannot walk through walls');ok(w.shot,'arrows stop at walls');ok(w.slam,'a monster knocked into a wall is hurt and stunned');ok(w.sees,'nobody sees through walls');ok(w.way<59,`a monster finds its way across the whole floor (${w.way.toFixed(0)} s)`);ok(w.bow,'an archer around the corner holds its fire');
})(),(async()=>{const pg=await open();
const r=await pg.evaluate(()=>{const o={};const G=T.BIG;
 // sleepers wake when somebody walks in, and only those
 let s=deep(1,false);const k=s.B.packs.find(k=>!k.guard),q=s.B.rooms[k.room],n=k.mon.length;run(30);o.still=s.g.en.length+s.g.under.length===0||s.B.packs.some(k=>!k.up);for(const j of s.B.packs)if(j!==k)j.mon=[];s.g.en=[];s.g.under=[];k.up=false;Object.assign(s.p,{x:(q.x+q.w/2)*26,y:(q.y+q.h-1)*26});G.hold(s.p,10);run(2);o.wake=k.up&&s.g.en.length+s.g.under.length===n;
 // the gate
 s=deep();run(5);const gd=s.B.packs.find(k=>k.guard);s.p.x=s.B.exit.x;s.p.y=s.B.exit.y+6;run(30);o.shut=!s.B.open&&!s.g.door;gd.mon=[{dead:1},{gone:1}];run(2);o.open=s.B.open;s.p.inv=1;s.p.x=s.B.exit.x;s.p.y=s.B.exit.y+6;run(3);o.down=s.g.door;const f=s.g.floor;run(90);o.next=s.g.mode==='between'&&s.g.floor===f+1;
 // what there is to find
 const find=(k,pre)=>{const s=deep();s.g.ps=[];const z=s.B.spots[0];z.k=k;z.w=s.g.pool[0];s.p.hp=30;if(pre)pre(s);s.p.x=z.x;s.p.y=z.y+24;s.z=z;run(2);return s};
 s=find('chest');o.chest=s.z.used&&s.g.drops.filter(d=>d.k==='coin').length+s.g.scrap>=9;s=find('well');o.well=s.p.hp>60;s=find('well',s=>s.p.hp=T.maxHp());o.full=!s.z.used;s=find('idol');o.idol=s.B.rage>20;run(60*27);o.calm=!(s.B.rage>0);
 let ql=0;s=find('cage',s=>ql=s.g.queue.length);o.cage=s.g.queue.length===ql+1&&s.g.queue.at(-1)===s.z.w;
 // the usual arena for bosses; a set of walls never leaks into it, or into the next run
 s=deep(4,false);o.boss=!s.g.big&&s.g.props.length>4;const e=s.p;e.x=9999;run(1);o.b1=e.x<=326;T.store.wild=null;T.newRun();T.startFloor();o.pub=!T.g.big&&!T.g.wild.big&&!!T.g.wild.room;return o});
ok(r.still&&r.wake,'a pack wakes up when you walk into its room, and the others sleep on');ok(r.shut,'the gate stays shut while its guards live');ok(r.open&&r.down&&r.next,'without them it opens, and walking down ends the floor');
ok(r.chest,'a chest pays out');ok(r.well&&r.full,'a well heals somebody who is hurt, and waits for somebody who is not');ok(r.idol&&r.calm,'an idol makes you hit harder for a while');ok(r.cage,'somebody freed from a cell joins the queue');ok(r.boss&&r.b1,'a boss still waits in the usual arena');ok(r.pub,'a normal run never gets the bigger floors');
const v=await pg.evaluate(()=>{const s=deep(1,false);s.g.en=[mk(s.p.x+60,s.p.y-20),mk(s.p.x-80,s.p.y+20)];s.p.leap=0;T.WILD.leap();run(40);const o={worn:!!s.p.beast};s.B.open=true;s.p.x=s.B.exit.x;s.p.y=s.B.exit.y;run(2);o.stay=!s.g.door;for(const k of s.B.packs){k.up=true;k.mon=[]}s.g.en=[];s.g.under=[];run(4);o.back=!s.p.beast&&!s.g.home;return o});ok(v.worn&&v.stay&&v.back,'nobody leaves their wearer behind on a floor');
const run1=await pg.evaluate(()=>{let won=0,fl=0,stuck=0;const F=[];for(let i=0;i<4;i++){const r=T.playRun(T.BASELINE,{seed:700+i,diff:'easy',human:'average',wild:{big:1},maxMinutes:14});F.push(T.g.floor);if(T.g.mode==='play')stuck++;won+=r.won?1:0}return{won,stuck,F}});ok(run1.stuck===0,`a bot plays whole runs through them without getting stuck (${run1.won} of 4 won, floors ${run1.F})`);
})(),(async()=>{const pg=await open('?gfx=3d',{width:390,height:780});await pg.waitForFunction(()=>window.V3,null,{timeout:60000});
const c=await pg.evaluate(async()=>{const wait=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()}),o={at:[],calls:0};T.store.gfxq=1;const s=deep(1,false);for(const k of s.B.packs)k.mon=[];s.g.paused=true;const mid=q=>[(q.x+q.w/2)*26,(q.y+q.h/2)*26];for(const q of s.B.rooms){[s.p.x,s.p.y]=mid(q);await wait(40);o.at.push(V3.project(s.p.x,s.p.y,.8).map(Math.round));o.calls=Math.max(o.calls,V3.R.info.render.calls);const[a,b]=V3.unproject(...V3.project(s.p.x+30,s.p.y-40,.5));o.back=Math.hypot(a-s.p.x-30,b-s.p.y+40)<3&&o.back!==false}
 o.room=!!V3.room.big;s.g.floor=4;T.startFloor();s.g.paused=true;await wait(20);o.lair=!V3.room.big&&Math.abs(V3.project(180,337,0)[0]-180)<40;return o});
ok(c.at.every(([x,y])=>Math.abs(x-180)<30&&y>200&&y<480),`the camera follows the wearer into every room (${c.at.map(a=>a.join(',')).join(' ')})`);ok(c.back,'a tap on the screen still finds the right spot on the floor');ok(c.room&&c.lair&&c.calls<260,`the lair looks as before, and a big floor is not much to draw (${c.calls} calls)`);
})()]);
console.log('errors:',errs.length?errs.slice(0,3).join(' | '):'none');await b.close()})();
