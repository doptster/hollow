// Boss fights are about dodging: no damage by touch, every hit is marked on the floor first, and a worn-out boss is a chance to strike.
const {chromium}=require('playwright');const path=require('path');const url='file://'+path.join(__dirname,'../dist-test/index.html');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const open=async(q='')=>{const pg=await b.newPage({viewport:{width:360,height:740}});pg.on('pageerror',e=>errs.push(e.message));await pg.goto(url+q);await pg.waitForFunction(()=>window.T);
 await pg.evaluate(()=>{T.store.diff='normal';T.store.muted=true;T.store.played=1;T.store.tips=false;const S=window;
  // a boss alone with somebody of a class without a shield or a dodge of its own
  S.lair=(type='gary',o={})=>{T.newRun();const g=T.g,p=T.p;document.querySelector('#ov').classList.remove('on');p.w={...T.WALL.find(w=>w.cls==='ranger')};g.floor=type==='gary'?4:8;g.act2=type!=='gary';g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.under=[];if(!o.props)g.props=[];T.spawnE(type);const e=g.en[0];Object.assign(e,{x:180,y:260,age:5,cd:99,kx:0,ky:0,hp:1e6,max:1e6,fed:1});Object.assign(p,{x:180,y:420,inv:0,hp:9e4,dash:0});g.tally={t:0};return{g,p,e}};
  S.run=(n,f)=>{for(let i=0;i<n;i++){if(!T.p.w)return i;T.g.mode='play';T.p.atk=9;if(f&&f(i)===false)return i;T.update(1/60)}return n}})
 ;return pg};
const G=['chomp','charge','lash','rain'],L=['stamp','notes','lockout','cane'];
await Promise.all([(async()=>{const pg=await open();
const r=await pg.evaluate(({G,L})=>{const o={touch:{},stay:{},step:{},first:{},rest:{},still:{},hits:{}};const B=T.BOSS;
 for(const t of['gary','landlord']){const{p,e}=lair(t);p.hp=100;p.x=e.x;p.y=e.y+20;run(120,()=>{p.x=e.x;p.y=e.y+22;e.cd=99});o.touch[t]=p.hp>=100}
 for(const k of[...G,...L]){const t=G.includes(k)?'gary':'landlord',near=k==='lash'||k==='cane';
  // standing still is punished
  let s=lair(t);if(near)s.p.y=340;B.begin(s.e,k,s.p);const z0=JSON.stringify((s.e.z||[]).map(z=>[z.x,z.y,z.a]));o.first[k]=s.e.wt;const h=s.p.hp;run(k==='lockout'?260:110);o.stay[k]=s.p.hp<h;o.hits[k]=h-s.p.hp;
  // walking out at a normal pace once it has been up for 0.25 s is always enough; the marks do not follow
  s=lair(t);if(near)s.p.y=340;s.p.hp=9e4;const v=150;B.begin(s.e,k,s.p);s.e.again=0;let moved=false;const Z=s.e.z.slice(),m0=Z.map(z=>[z.x,z.y]);run(110,i=>{if(s.e.mode!=='wind'&&s.e.mode!=='charge')return;if(i<15)return;const z=s.e.z.find(z=>!z.done&&B.inMark(z,s.p.x,s.p.y,14));let dx=0,dy=0;if(k==='lockout')return;if(k==='notes'){dx=1}else if(z){const a=z.k==='spot'?(z.x===s.p.x&&z.y===s.p.y?0:Math.atan2(s.p.y-z.y,s.p.x-z.x)):z.k==='lane'?z.a+Math.PI/2:Math.atan2(s.p.y-z.y,s.p.x-z.x);dx=Math.cos(a);dy=Math.sin(a)}s.p.x+=dx*v/60;s.p.y+=dy*v/60;Z.forEach((z,j)=>{if(m0[j]&&(z.x!==m0[j][0]||z.y!==m0[j][1]))moved=true})});if(k==='notes'||k==='lockout')o.step[k]=null;else o.step[k]=s.p.hp>=9e4;o.still[k]=!moved}
 // worn out: stands still, takes more, then goes back to walking with the next attack on cooldown
 let s=lair();B.begin(s.e,'chomp',{x:80,y:500});s.e.again=0;run(70);o.tired=s.e.mode==='tired';let a=s.e.hp;T.hit(s.e,1000);a-=s.e.hp;const x=s.e.x;s.e.kx=s.e.ky=0;run(20);o.stood=Math.abs(s.e.x-x)<2;run(120,()=>s.e.mode==='tired');o.back=s.e.mode==='walk'&&s.e.cd>.5;let c=s.e.hp;T.hit(s.e,1000);c-=s.e.hp;o.open=a/c;o.bar=T.charge(s.e)<1;
 // nobody goes down from full health in one blow, whatever the difficulty, the class or the attack
 o.share={};for(const d of['easy','normal','cursed']){T.store.diff=d;let w=0;for(const c of['mage','assassin','ranger','goose'])for(const k of['chomp','charge','rain','stamp','cane']){const s=lair(k==='stamp'||k==='cane'?'landlord':'gary');s.p.w={...T.WALL.find(x=>x.cls===c)};s.e.hp=s.e.max*.4;B.begin(s.e,k,s.p);w=Math.max(w,...s.e.z.map(z=>z.d/T.maxHp()))}o.share[d]=w}T.store.diff='normal';
 // enraged: several in a row with small marks around you, and walking still gets you out of the big ones
 s=lair();s.e.hp=s.e.max*.4;B.begin(s.e,'chomp',s.p);o.small=s.e.z.filter(z=>z.small).length;o.chain=true;for(let j=0;j<10;j++){s=lair();s.e.hp=s.e.max*.4;B.begin(s.e,'chomp',s.p);s.e.z=s.e.z.filter(z=>!z.small);const a=j*.63;let h=s.p.hp;run(200,i=>{if(s.e.mode==='tired')return false;if(i<15)return;const z=s.e.z.find(z=>!z.done);if(!z)return;let best=null,bd=-1;for(let q=0;q<16;q++){const c=a+q*Math.PI/8,X=s.p.x+Math.cos(c)*Math.max(4,150*z.t),Y=s.p.y+Math.sin(c)*Math.max(4,150*z.t);if(X<34||X>326||Y<72||Y>604)continue;const l=Math.hypot(X-z.x,Y-z.y);if(l>bd+.5){bd=l;best=c}}if(best===null)return;s.p.x+=Math.cos(best)*2.5;s.p.y+=Math.sin(best)*2.5});if(s.p.hp<h)o.chain=(o.chain||'')+' '+j}
 return o},{G,L});
ok(r.touch.gary&&r.touch.landlord,'bumping into a boss costs nothing');ok(Object.values(r.stay).every(Boolean),`standing in any attack hurts (${Object.entries(r.hits).map(([k,v])=>k+' '+Math.round(v)).join(', ')})`);
ok(Object.values(r.first).every(t=>t>=.8),`every attack is marked at least 0.8 s ahead (${Object.values(r.first).map(t=>t.toFixed(2))})`);ok(Object.values(r.step).every(v=>v!==false),'walking out of a mark is always in time: '+Object.entries(r.step).filter(([,v])=>v!==null).map(([k,v])=>k+(v?'':' HIT')).join(', '));ok(Object.values(r.still).every(Boolean),'a mark never moves once it is down');
ok(r.tired&&r.stood,'after an attack the boss is worn out and stands still');ok(Math.abs(r.open-3.2)<.01,'your hits do about three times as much to it then as while it is on its feet');ok(r.share.easy<.5&&r.share.normal<=.71&&r.share.cursed<=.86,`no single blow kills from full health (at most ${Object.entries(r.share).map(([k,v])=>k+' '+Math.round(v*100)+'%').join(', ')})`);ok(r.small>=3&&r.chain===true,`below half health ${r.small} small marks join in, and walking still gets you out of every bite in a row${r.chain===true?'':' HIT'+r.chain}`);ok(r.back&&r.bar,'then the next attack has to charge up again');
})(),(async()=>{const pg=await open();
const r=await pg.evaluate(()=>{const o={},B=T.BOSS;
 // papers leave gaps, and the lockout has a door you can reach
 let s=lair('landlord');B.begin(s.e,'notes',s.p);run(15);s.p.x+=24;run(120);o.gap=s.p.hp>=9e4;o.door=true;for(let i=0;i<60;i++){s=lair('landlord',{props:1});B.begin(s.e,'lockout',{x:40+Math.random()*280,y:90+Math.random()*500});const X=s.e.cx+Math.cos(s.e.gapA)*150,Y=s.e.cy+Math.sin(s.e.gapA)*150;if(X<30||X>330||Y<64||Y>610||T.g.props.some(q=>q.k==='pillar'&&Math.hypot(q.x-X,q.y-Y)<40))o.door=false}
 s=lair('landlord');B.begin(s.e,'lockout',s.p);run(260,()=>{const X=s.e.cx+Math.cos(s.e.gapA)*150-s.p.x,Y=s.e.cy+Math.sin(s.e.gapA)*150-s.p.y,d=Math.hypot(X,Y);if(d>4){s.p.x+=X/d*2.5;s.p.y+=Y/d*2.5}});o.out=s.p.hp>=9e4;
 // stepping out late charges the ultimate, standing far away does not
 const g1=(x,late)=>{const s=lair();s.g.ult=0;s.g.ulock=0;B.begin(s.e,'chomp',{x:180,y:420});s.p.x=x;let u=0;run(70,()=>{if(late&&s.e.mt<.2&&s.e.mode==='wind')s.p.x=290});return s.g.dodges||0};o.late=g1(180,true)===1;o.far=g1(330,false)===0;
 // a dash goes through the bite
 s=lair();B.begin(s.e,'chomp',s.p);run(80,()=>{if(s.e.mode==='wind'&&s.e.mt<.05)s.p.dash=.1});o.dash=s.p.hp>=9e4;
 // below half health: a second bite before the rest, three stamps, and new friends once
 const uses=(t,k)=>{const s=lair(t);s.e.hp=s.e.max*.4;B.begin(s.e,k,s.p);s.p.x=40;run(260,()=>s.e.mode!=='tired');return s.g.tally[k]};s=lair();s.e.fed=0;s.e.hp=s.e.max*.4;run(3);o.friends=s.g.en.filter(e=>e.type==='slime').length;run(60);o.once=s.g.en.filter(e=>e.type==='slime').length===o.friends;
 const cnt=(t,k)=>{const s=lair(t);s.e.hp=s.e.max*.4;B.begin(s.e,k,s.p);let n=1,w=s.e.wt,prev=s.e.mt;run(400,()=>{if(s.e.mode==='tired')return false;if(s.e.mode==='wind'&&s.e.mt>prev+.1)n++;prev=s.e.mode==='wind'?s.e.mt:0});return n};o.bites=cnt('gary','chomp');o.stamps=cnt('landlord','stamp');o.runs=cnt('gary','charge');
 // baiting him into a pillar
 s=lair('gary',{props:1});s.g.props=[{k:'pillar',x:180,y:400,r:16,hp:3,t:0,vx:0,vy:0,off:0,s:.5}];s.p.x=180;s.p.y=520;const h=s.e.hp;B.begin(s.e,'charge',s.p);run(140);o.pillar=s.e.hp<h-20&&s.p.hp>=9e4&&(s.e.mode==='tired'||s.e.stun>0);
 // a new wearer is never dropped into an attack
 s=lair();B.begin(s.e,'chomp',s.p);run(10);T.g.queue.length;s.p.hp=1;T.g.queue=T.g.queue.length?T.g.queue:[{...T.WALL[2]}];s.p.inv=0;run(80);o.died=T.g.mode!=='play'||s.p.hp>1;
 // Endless relatives use the same rules, with everybody else still biting
 s=lair();const sk={type:'skel',x:180,y:430,hp:1e6,max:1e6,spd:1,r:10,dmg:12,t:0,cd:9,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0,w:1,age:1,mode:'walk'};T.g.en.push(sk);const h2=s.p.hp;run(40);o.skel=s.p.hp<h2;return o});
ok(r.gap,'there is room between the letters');ok(r.door&&r.out,'the Lockout always leaves a door you can reach, and it is safe');ok(r.late&&r.far,'stepping out at the last moment charges the ultimate; keeping away does not');ok(r.dash,'a dash goes right through a bite');ok(r.friends>=3&&r.once,'Gary calls his slimes once, at half health');ok(r.bites===3&&r.stamps===3&&r.runs===3,`below half health attacks come in a row (${r.bites} bites, ${r.runs} charges, ${r.stamps} stamps)`);ok(r.pillar,'a charge into a pillar brings it down on his own head');ok(r.died,'a hit can end a wearer');ok(r.skel,'ordinary monsters still bite');
const c=await pg.evaluate(()=>{const s=lair();T.BOSS.begin(s.e,'chomp',s.p);run(10);T.BOSS.calm(s.e);return s.e.mode==='walk'&&!s.e.z.length&&s.e.cd>=1.3});ok(c,'a new wearer is never dropped into an attack');
})(),...['3d','2d'].map(async v=>{const pg=await open('?gfx='+v);if(v==='3d')await pg.waitForFunction(()=>window.V3,null,{timeout:60000});
const n=await pg.evaluate(async({G,L})=>{const wait=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()});let n=0;for(const k of[...G,...L,'bailiffs']){const s=lair(G.includes(k)?'gary':'landlord');T.BOSS.begin(s.e,k,s.p);T.g.paused=true;for(const q of[20,24,10,25]){run(q);T.g.mode='play';await wait(3);n++}T.g.paused=false}return n},{G,L});ok(n===36,`every attack is drawn in ${v}`)})]);
console.log('errors:',errs.length?errs.slice(0,3).join(' | '):'none');await b.close()})();
