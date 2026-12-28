// The overnight trials (src/wild.js): rooms that fight back, wearing monsters, and the sideways wagon run. Also that the
// normal game never sees any of it.
const {chromium}=require('playwright');const path=require('path');const url='file://'+path.join(__dirname,'../dist-test/index.html');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const open=async(q='',vp={width:360,height:740},touch=false)=>{const c=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch});const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto(url+q);await pg.waitForFunction(()=>window.T);
 await pg.evaluate(()=>{T.store.diff='normal';T.store.muted=true;T.store.played=1;T.store.tips=false;const S=window;
  S.mk=(x,y,o={})=>({type:'slime',x,y,hp:1e6,max:1e6,spd:0,r:10,dmg:0,t:0,cd:99,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0,w:1,...o});
  // a still floor of a trial run: only the furniture and monsters named here
  S.scene=(wild,props=[],en=[],at=[180,500])=>{T.store.wild=wild;T.newRun();const g=T.g,p=T.p;document.querySelector('#ov').classList.remove('on');g.mode='play';p.w={...T.WALL.find(w=>w.cls==='crusader')};g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.allies=[];g.tw=1;g.keg=999;if(g.ride)g.ride.next=999;
   g.props=props.map(o=>({r:{keg:12,crate:13,pillar:16,spikes:24,pit:30}[o.k],t:0,hp:o.k==='pillar'?3:1,vx:0,vy:0,off:0,s:.5,...o}));g.en=en;Object.assign(p,{inv:0,x:at[0],y:at[1],kx:0,ky:0,atk:99,dash:0});return{g,p}};
  S.run=(n,f)=>{for(let i=0;i<n;i++){T.p.atk=99;if(f)f(i);T.update(1/60)}}});return pg};
await Promise.all([(async()=>{const pg=await open();
const off=await pg.evaluate(()=>{T.store.wild=null;T.newRun();T.g.mode='play';T.p.w={...T.WALL[0]};T.startFloor();return{w:!!T.g.wild,n:T.g.props.length,r:!!T.g.ride,btn:document.querySelector('#tL').hidden,pick:!!document.querySelector('.wild')}});
ok(!off.w&&!off.n&&!off.r&&off.btn&&!off.pick,'with no trial chosen there is no furniture, no leap button and no picker');
const day=await pg.evaluate(()=>{T.store.wild={room:1};const g=T.newRun({daily:1});return!!T.g.wild&&!!T.g.daily});ok(!day,'the daily run never uses a trial');
const r=await pg.evaluate(()=>{const o={};let s=scene({room:1},[{k:'pit',x:180,y:300}],[mk(180,340,{ky:-420}),mk(60,340)]);run(30);o.fell=s.g.en.length===1&&s.g.roomK===1;
 s=scene({room:1},[{k:'pit',x:180,y:300}],[mk(180,336)]);run(40);o.walks=s.g.en.length===1;
 s=scene({room:1},[],[mk(330,300,{kx:500})]);const h=s.g.en[0].hp;run(10);o.slam=s.g.en[0].hp<h&&s.g.en[0].stun>0;
 s=scene({room:1},[{k:'keg',x:180,y:470}],[mk(180,300),mk(60,300)],[180,500]);run(1,()=>{});T.p.y=490;run(60);o.keg=s.g.props.length===0&&s.g.en[0].hp<1e6&&s.g.en[1].hp===1e6;
 s=scene({room:1},[{k:'pillar',x:180,y:300}],[mk(180,200),mk(300,200)]);for(let i=0;i<3;i++){T.WILD.struck(s.g.props[0],-Math.PI/2);run(16)}run(40);o.pillar=s.g.props[0].k==='rubble'&&s.g.en[0].hp<1e6&&s.g.en[1].hp===1e6;
 s=scene({room:1},[{k:'spikes',x:180,y:300}],[mk(180,300),mk(300,300)]);run(60*4);o.spikes=s.g.en[0].hp<1e6&&s.g.en[1].hp===1e6;
 s=scene({room:1},[{k:'pit',x:180,y:300}],[mk(180,336,{ky:-420,hp:1}),mk(190,338,{ky:-420}),mk(170,338,{ky:-420}),mk(20,80)]);run(30);o.cheer=s.g.cheer&&s.g.cheer.text;
 s=scene({room:1},[{k:'pit',x:180,y:300}],[mk(180,336,{type:'gary',boss:1,r:26,ky:-420})]);run(20);o.boss=s.g.en.length===1;return o});
ok(r.fell,'a monster knocked at a pit falls in and counts as a kill by the room');ok(r.walks,'a monster that is not flying stays out of the pit');ok(r.slam,'a monster knocked into a wall is hurt and stunned');ok(r.keg,'walking into a keg kicks it, and it blows up only what is near');
ok(r.pillar,'a pillar falls after three hits, along the hit, onto what stands there');ok(r.spikes,'spikes hurt monsters that stand on them');ok(r.cheer==='TRIPLE!',`three room kills in a row are called out (${r.cheer})`);ok(r.boss,'a boss does not fall into a pit');
})(),(async()=>{const pg=await open();
const w=await pg.evaluate(()=>{const o={};const s=scene({beast:1},[],[mk(180,420,{type:'beetle'}),mk(40,100)]);const{g,p}=s,me=p.w,hp0=p.hp=50;run(1);p.leap=0;T.WILD.leap();o.hop=!!p.hop;run(40);o.worn=p.beast&&p.beast.type;o.home=g.home&&g.home.w===me;o.en=g.en.length;
 p.scd[0]=0;const x=p.y;T.skill(0);run(20);o.trick=Math.abs(p.y-x)>20||p.scd[0]>0;run(60*12);o.back=p.w===me&&!p.beast&&!g.home;o.hp=Math.abs(p.hp-hp0)<30;o.cd=p.leap>0;return o});
const bt=await pg.evaluate(async()=>{scene({beast:1},[],[mk(180,300)]);await new Promise(r=>setTimeout(r,400));return!document.querySelector('#tL').hidden});
ok(bt&&w.hop&&w.worn==='beetle'&&w.en===1,'the leap button puts the armour on the nearest monster');ok(w.home,'the wearer waits where you left them');ok(w.trick,'the borrowed body has its own trick');ok(w.back&&w.hp&&w.cd,'time runs out: back on the same wearer with the same health, and the leap has to recharge');
const l=await pg.evaluate(()=>{const o={};const s=scene({beast:1},[],[mk(180,420,{type:'skel'}),mk(40,100)]);const lost=T.g.lost.length;T.p.inv=0;T.p.hp=0;run(1);T.p.hp=Math.min(T.p.hp,0);run(3);o.mode=T.g.mode;run(200);o.worn=T.p.beast&&T.p.beast.type;run(60*20);o.end=T.g.mode;o.lost=T.g.lost.length-lost;return o});
ok(l.worn==='skel',`when a wearer dies the loose armour grabs a monster (${l.mode}, ${l.worn})`);ok(l.end!=='loose'&&l.lost===1,`and then the next wearer comes (${l.end})`);
const all=await pg.evaluate(()=>Object.keys(T.WILD.BEASTS).map(k=>{const s=scene({beast:1},[],[mk(180,420,{type:k}),mk(200,380,{hp:4000,max:4000}),mk(150,380,{hp:4000,max:4000}),mk(180,330,{hp:4000,max:4000})]);s.p.leap=0;s.p.atk=0;T.WILD.leap();for(let i=0;i<300;i++){if(i===60)s.g.en.forEach((e,j)=>{e.x=s.p.x+(j-1)*22;e.y=s.p.y-30;e.kx=e.ky=0});T.update(1/60)}const q=s.p.beast&&s.p.beast.type;return[k,q,s.g.en.reduce((a,e)=>a+e.max-e.hp,0)>0||s.g.en.length<3]}));
ok(all.length===8&&all.every(x=>x[1]===x[0]&&x[2]),`all eight bodies can be worn and hurt monsters (${all.filter(x=>!x[2]||x[1]!==x[0]).join(' ')||'8 of 8'})`);
})(),(async()=>{const pg=await open('',{width:844,height:390},true);
const t=await pg.evaluate(()=>{const o={};let s=scene({ride:1},[],[mk(400,100,{ky:-420}),mk(400,200)],[100,205]);o.side=document.querySelector('.stage').classList.contains('wide');const c=document.querySelector('#cv').getBoundingClientRect();o.asp=c.width/c.height;run(20);o.over=s.g.en.length===1;
 s=scene({ride:1},[],[mk(400,200),mk(400,310)],[100,200]);s.g.ride.ev={k:'sign',t:.05,gap:200,x:740,hits:[],text:'DUCK'};const hp=s.p.hp;run(100);o.sign=s.g.en.some(e=>e.hp===1e6)&&(s.g.en.length===1||s.g.en.some(e=>e.hp<1e6));o.safe=s.p.hp>=hp;
 s=scene({ride:1},[],[mk(400,200)],[100,310]);s.g.ride.ev={k:'sign',t:.05,gap:150,x:740,hits:[],text:'DUCK'};const h2=s.p.hp;run(100);o.ouch=s.p.hp<h2;
 s=scene({ride:1},[],[mk(300,300),mk(420,300),mk(500,300)],[100,200]);s.g.ride.ev={k:'bump',t:.05,s:1};run(30);o.bump=s.g.en.length;o.fit=document.documentElement.scrollWidth<=innerWidth;T.setField(false);o.up=!document.querySelector('.stage').classList.contains('wide');return o});
ok(t.side&&Math.abs(t.asp-2)<.03&&t.fit,'Moving Day turns the field sideways and fits the screen');ok(t.over,'a monster knocked over the edge is gone');ok(t.sign&&t.safe&&t.ouch,'the low sign hits everyone outside the gap, you included');ok(t.bump===0,`a bump throws monsters near the edge overboard (${t.bump} left)`);ok(t.up,'and the field turns back');
const lock=await open('',{width:390,height:844},true);const u=await lock.evaluate(()=>{scene({ride:1},[],[]);const r=document.querySelector('.stage').getBoundingClientRect(),b=document.body.getBoundingClientRect();return{t:document.documentElement.classList.contains('turned'),tall:r.height>r.width*1.7,in:b.x>=-1&&b.width<=391&&b.height<=845&&r.height<=844}});ok(u.t&&u.tall&&u.in,'on a phone held upright the page itself is turned');
})(),(async()=>{const pg=await open('?gfx=3d');await pg.waitForFunction(()=>window.V3,{timeout:60000});await pg.evaluate(()=>T.store.gfxq=1);
for(const[n,s]of Object.entries({room:"scene({room:1},[{k:'pit',x:180,y:300},{k:'keg',x:80,y:300,lit:1,roll:1},{k:'pillar',x:280,y:300,hp:1},{k:'spikes',x:180,y:200},{k:'crate',x:90,y:450}],[mk(180,340,{ky:-420}),mk(60,200)])",beast:"scene({beast:1},[],[mk(180,420,{type:'bat'}),mk(60,200)]);T.p.leap=0;T.WILD.leap();run(40)",ride:"scene({ride:1},[{k:'keg',x:300,y:200}],[mk(400,100,{ky:-420}),mk(500,200)],[100,205]);T.g.ride.ev={k:'sign',t:.1,gap:200,x:740,hits:[],text:'DUCK'}"})){const before=errs.length;await pg.evaluate(new Function(s));await pg.waitForTimeout(2500);const c=await pg.evaluate(()=>{const c=[...document.querySelectorAll('.stage canvas')];return{n:c.length,w:document.querySelector('.stage').classList.contains('v3')}});ok(errs.length===before&&c.w,`3D draws the ${n} trial without errors`)}
})()]);
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));console.log('page errors:',errs.length?errs.slice(0,3).join(' | '):'none');await b.close()})();
