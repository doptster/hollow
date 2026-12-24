// Skill gems (trial): the first pile is a choice of path, later piles always carry a card for it, each gem does what its
// card says, level III pays off, two gems react, and the gems stay in the armour.
const {chromium}=require('playwright');const path=require('path');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m),errs=[];
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:390,height:844}});pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.join(__dirname,'../dist-test/index.html'));await pg.waitForFunction(()=>window.T);
await pg.evaluate(()=>{const mk=(x,y,o)=>({type:'skel',x,y,hp:1e6,max:1e6,spd:0,r:10,dmg:0,t:0,cd:99,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0,...o});
 // a wearer of one class with these gems and monsters standing around it
 window.scene=(cls,gems,at,o)=>{T.store.diff='normal';T.store.muted=true;T.newRun();const g=T.g,p=T.p;p.w={...T.WALL.find(w=>w.cls===cls)};g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.banner=null;p.x=180;p.y=330;p.inv=0;p.hp=T.maxHp();p.scd=[0,0];p.atk=99;
  g.gems=gems.map(s=>s&&{id:s.slice(0,-1),lv:+s.slice(-1)});g.en=at.map(([x,y])=>mk(180+x,330+y,o));return{g,p,e:g.en}};
 window.run=n=>{for(let i=0;i<n;i++)T.update(1/60)};window.lost=e=>Math.round(1e6-e.hp)});
const ring=[[40,0],[-40,0],[0,45],[0,-45]];

// ---- loot ----
const l=await pg.evaluate(()=>{const r={};let s=scene('mage',[null,null],[]);s.g.floor=0;s.g.mode='play';T.floorDone();r.first=s.g.offers.map(o=>o.k+o.id+o.slot);r.head=document.querySelector('#ov').textContent.includes('Choose a gem');
 document.querySelector('[data-act=pick][data-i="1"]').click();r.got=JSON.stringify(s.g.gems);r.corr=s.g.corr;
 r.every=true;r.order=true;r.max=0;for(let i=0;i<200;i++){const o=T.GEM.pile();if(!o.some(c=>c.k==='gem'&&c.act==='up'&&c.id==='frost'))r.every=false;if(o[0].k!=='gem')r.order=false;r.max=Math.max(r.max,o.length)}
 const set=T.GEM.pile().find(c=>c.act==='set');r.second=set&&set.slot===1&&set.id!=='frost';
 // the next wearer is an assassin: frost doesn't suit it, so a swap that keeps the level is on offer
 s.g.gems[0].lv=2;s.p.w=T.WALL.find(w=>w.cls==='assassin');const sw=T.GEM.pile().find(c=>c.act==='swap');r.swap=!!sw&&sw.lv===2&&T.GEM.PATHS.assassin.includes(sw.id);
 s.g.gems=[{id:'venom',lv:3},{id:'blood',lv:3}];r.full=true;for(let i=0;i<50;i++)if(!T.GEM.pile().some(c=>c.k==='gem'))r.full=false;return r});
ok(l.first.join()==='gemfire0,gemfrost0,gemstorm0'&&l.head,'the first pile is a choice of three gems for skill 1 ('+l.first+')');
ok(l.got==='[{"id":"frost","lv":1},null]'&&l.corr===8,'picking a card sets the gem ('+l.got+')');
ok(l.every&&l.order,'200 later piles all have a card that strengthens the gem, first in the list');
ok(l.max<=7,'a pile never grows past seven cards ('+l.max+')');
ok(l.second,'piles offer a second gem for skill 2');
ok(l.swap,"a wearer the gem doesn't suit is offered a swap at the same level");
ok(l.full,'with two full gems there is still a path card');

// ---- the gems stay when a wearer dies ----
const d=await pg.evaluate(()=>{const s=scene('mage',['fire2','frost1'],[[150,0]]);s.p.hp=0;s.g.queue.push(T.WALL.find(w=>w.cls==='crusader'));T.update(1/60);return{g:JSON.stringify(T.g.gems),lost:T.g.lost.length}});
ok(d.lost===1&&d.g.includes('"fire","lv":2')&&d.g.includes('"frost"'),'gems stay in the armour when a wearer dies');

// ---- what each gem does ----
const f=await pg.evaluate(ring=>{const r={};let s;const weak={hp:1,max:1};
 s=scene('mage',['fire1',null],[[60,0],[95,0]]);s.e[0].burn=2;s.e[0].hp=1;T.hit(s.e[0],5);r.fire=s.e[1].burn>0;
 s=scene('mage',['frost1',null],[[60,0],[95,0]]);for(let i=0;i<4;i++)T.GEM.gemHit(s.e[0]);r.frz=s.e[0].frz>0;s.e[0].hp=1;T.hit(s.e[0],5);run(10);r.shatter=lost(s.e[0])>0&&lost(s.e[1])>0;
 s=scene('mage',['storm1',null],[[60,0],[110,0]]);for(let i=0;i<3;i++)T.GEM.gemHit(s.e[0]);run(10);r.storm=lost(s.e[1])>0;
 s=scene('assassin',['venom1',null],[[60,0]]);s.e[0].pois=2;s.e[0].poisT=2;s.e[0].poisD=1;s.e[0].hp=1;T.hit(s.e[0],5);r.venom=s.g.clouds.length===1;
 s=scene('assassin',['shadow1',null],[[100,0]]);T.skill(0);r.amb0=s.p.amb;run(40);s.g.ps=[];s.g.parts=[];s.p.atk=0;run(1);const q=s.g.ps[0];r.shadow=r.amb0===2&&s.p.amb===1&&!!q&&q.c&&q.amb;
 s=scene('assassin',['blood1',null],[[60,0]]);s.p.hp=20;s.e[0].hp=1;T.hit(s.e[0],5);r.blood=s.p.hp>20;
 const hurtBy=gems=>{const s=scene('crusader',gems,[[40,0]]);s.e[0].x=s.p.x+15;s.e[0].dmg=50;run(2);return[T.maxHp()-s.p.hp,lost(s.e[0])]};const a=hurtBy([null,null]),b=hurtBy(['iron1',null]);r.iron=b[0]<a[0]&&a[1]===0&&b[1]>0;r.ironN=[...a,...b].map(Math.round);
 const swing=gems=>{const s=scene('crusader',gems,[[66,0]]);T.fire(0);return[s.p.atk,lost(s.e[0])]};const c=swing([null,null]),e=swing(['blade1',null]);r.blade=e[0]<c[0]&&c[1]===0&&e[1]>0;
 s=scene('crusader',['holy1',null],[[20,0]]);s.p.hp=50;for(let i=0;i<8;i++)T.GEM.gemHit(s.e[0]);const w0=s.g.clouds.length;run(60);r.holy=w0===1&&s.p.hp>50&&lost(s.e[0])>0;return r},ring);
ok(f.fire,'Fire: a burning monster passes the fire on when it dies');ok(f.frz&&f.shatter,'Frost: the fourth hit freezes, and a frozen monster shatters');ok(f.storm,'Lightning: the third hit jumps to another monster');
ok(f.venom,'Venom: a poisoned monster bursts into a cloud');ok(f.shadow,'Shadow: the skill readies ambushes and the next attack is one');ok(f.blood,'Blood: a kill heals');
ok(f.iron,'Iron: less damage taken, and it hits back ('+f.ironN+')');ok(f.blade,'Blade: faster and further swings');ok(f.holy,'Holy: the eighth hit lights ground that burns and heals');

// ---- every gem in every skill, at every level, and every pair ----
const all=await pg.evaluate(ring=>{const r={bad:[],n:0,text:0};const C=Object.keys(T.GEM.PATHS),I=T.GEM.GEM_IDS;
 for(const c of C)for(const id of I)for(let sl=0;sl<T.SK[c].length;sl++){const gems=[null,null];gems[sl%2]=id+3;const s=scene(c,gems,ring);const x=T.GEM.gemDoes(c,sl,id);if(!x.d||/undefined/.test(x.d))r.bad.push('text '+c+id);if(x.to)r.text++;if(!T.skill(sl))r.bad.push(c+id);s.p.atk=0;run(50);r.n++;if(!(s.p.hp>0)||s.e.some(e=>!isFinite(e.hp))||!isFinite(s.p.x))r.bad.push(c+' '+id+sl)}
 for(const a of I)for(const b of I)if(a!==b){const s=scene('mage',[a+3,b+3],ring,{hp:40,max:40});T.skill(0);s.p.atk=0;run(30);T.skill(1);s.p.atk=0;run(30);T.skill(2);s.p.atk=0;run(60);if(!(s.p.hp>0)||!T.GEM.reactOf(a,b).d)r.bad.push(a+b);r.n++}return r},ring);
ok(!all.bad.length&&all.text===27,`all ${all.n} gem, skill and pair combinations work; 27 skills are redesigned (${all.bad.slice(0,5)}${all.text})`);
const t=await pg.evaluate(ring=>{const r={};let s=scene('mage',['storm3',null],[[150,0]]);T.skill(0);run(240);const a=lost(s.e[0]);s=scene('mage',['storm2',null],[[150,0]]);T.skill(0);run(240);r.storm=a>0&&lost(s.e[0])<a/2;r.dmg=[a,lost(s.e[0])];
 s=scene('mage',['frost1','storm1'],[[60,0],[95,0]]);s.e[0].frz=2;s.e[0].hp=1;T.hit(s.e[0],5);run(3);r.react=s.g.bolts.length>0;
 const k=(c)=>{const s=scene(c,['fire1',null],[]);return T.GEM.gk('fire')};r.suit=k('mage')>k('assassin')&&k('assassin')>0;return r},ring);
ok(t.storm,'level III Lightning calls a storm ('+t.dmg+')');ok(t.react,'Frost + Lightning: a frozen monster explodes in sparks when it dies');ok(t.suit,'a gem is weaker, but still works, on a class it does not suit');
// ---- the third skill: follows the first gem ----
const th=await pg.evaluate(()=>{const r={};const go=(cls,gem,at,n,o)=>{const s=scene(cls,[gem,null],at,o);s.g.parts=[];r.cast=T.skill(2);run(n);return s},L=[[60,0],[80,25],[80,-25],[110,0]];let s,a,b;
 s=scene('mage',['frost1','fire1'],[]);r.name=T.GEM.skillName(2);s.g.gems[0]=null;r.name2=T.GEM.skillName(2);r.two=T.SK.ranger.length===2&&(s.p.w=T.WALL.find(w=>w.cls==='ranger'),T.skill(2)===false);
 s=go('mage',null,L,60);r.orb=r.cast&&lost(s.e[0])>0&&s.g.orbs.length===1;run(130);r.orbEnd=s.g.orbs.length===0;
 s=go('mage','fire1',L,40);r.fire=s.g.clouds.some(c=>c.fire);s=go('mage','frost1',L,60);r.frost=s.e.some(e=>e.frz>0)&&s.g.orbs[0].r>30;s=go('mage','storm1',L,36);r.storm=s.g.bolts.length>0;
 s=scene('assassin',[null,null],[[110,0]]);T.skill(2);run(1);const x=s.p.x,inv=s.p.inv;run(30);r.stab=x>280&&inv>.3&&Math.abs(s.p.x-180)<8&&lost(s.e[0])>0;a=lost(s.e[0]);
 s=scene('assassin',[null,null],[]);T.skill(2);r.nobody=s.p.scd[2]<1&&Math.abs(s.p.x-180)<1;
 s=go('assassin','venom1',[[110,0]],2);r.venom=s.e[0].pois===5&&s.g.clouds.length>0;s=go('assassin','shadow1',[[110,0]],50);r.shadow=lost(s.e[0])>a*1.4;s=go('assassin','blood1',[[110,0]],2,{hp:200,max:1000});r.blood=s.e[0].dead===1&&s.p.scd[2]<=1.5;
 s=go('crusader',null,L,150);r.toss=s.e.filter(e=>lost(e)>0).length===3&&s.g.orbs.length===0;s=go('crusader',null,[[110,0]],150);r.lone=lost(s.e[0])>6*s.p.w.dmg*2.5;/* three hits on the only monster */const hits=k=>{const s=go('crusader',k,L,150);return s.e.reduce((q,e)=>q+lost(e),0)};a=hits(null);r.blade=hits('blade1')>a*1.4;
 s=scene('crusader',['iron1',null],[[110,0]]);T.skill(2);let bl=0;for(let i=0;i<150;i++){run(1);bl=Math.max(bl,s.p.bulw)}r.iron=bl>.3;s=go('crusader','holy1',L,40);r.holy=s.g.clouds.some(c=>c.holy);return r});
ok(th.name==='Giant Snowball'&&th.name2==='Rolling Sun','the third skill follows the first gem ('+th.name+', then '+th.name2+')');ok(th.two,'classes with two skills have no third');
ok(th.orb&&th.orbEnd&&th.fire&&th.frost&&th.storm,'Spell Orb rolls, hits and ends; fire trail, growing snowball, lightning ('+[th.orb,th.orbEnd,th.fire,th.frost,th.storm]+')');
ok(th.stab&&th.nobody&&th.venom&&th.shadow&&th.blood,'Backstab strikes and returns, and is not wasted on an empty room; venom, shadow and blood versions ('+[th.stab,th.nobody,th.venom,th.shadow,th.blood]+')');
ok(th.toss&&th.lone&&th.blade&&th.iron&&th.holy,'Shield Toss bounces to three monsters and off you; iron, blade and holy versions ('+[th.toss,th.lone,th.iron,th.blade,th.holy]+')');
// ---- a whole run ----
const rn=await pg.evaluate(()=>{const P=T.BASELINE;return[1,2,3].map(seed=>{const r=T.playRun(P,{seed,human:'average'});return r.gems})});ok(rn.every(x=>/\d/.test(x)),'the bot builds a path in full runs ('+rn.join(' | ')+')');
console.log('ERRORS:',errs.length?errs:'none');await b.close()})();
