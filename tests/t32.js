// Crowds: more, weaker monsters on floors without a boss, and attacks that reach several of them.
const {chromium}=require('playwright');const path=require('path');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:390,height:844}});pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.join(__dirname,'../dist-test/index.html'));await pg.waitForFunction(()=>window.T);
const f=await pg.evaluate(()=>{T.store.diff='normal';T.store.muted=true;T.newRun();const g=T.g,at=n=>{g.floor=n;g.room='fight';T.startFloor();const q=g.spawnQ.length;for(let i=0;i<70;i++){T.p.hp=1e6;T.update(1/60)}return{q,e:g.en.map(e=>({t:e.type,m:e.max,x:e.x,y:e.y,w:e.w}))}};return{foyer:at(0),peril:at(3),gary:at(4)}});
ok(f.foyer.q>=24&&f.peril.q>=65,`many monsters: ${f.foyer.q} on floor 1, ${f.peril.q} on floor 4 (were 10 and 33)`);
const sl=f.foyer.e.find(e=>e.t==='slime');ok(sl&&Math.abs(sl.m-22*2.4*.42)<.1&&sl.w<.5,'each has less health and pays less ('+(sl&&sl.m.toFixed(1))+' HP)');
const mates=f.peril.e.filter(a=>f.peril.e.some(o=>o!==a&&Math.hypot(o.x-a.x,o.y-a.y)<70)).length;ok(mates>=f.peril.e.length*.6,`they come in packs (${mates} of ${f.peril.e.length} have company)`);
const G=f.gary.e.find(e=>e.t==='gary');ok(f.gary.q===1&&G&&Math.abs(G.m-700*2.4)<1&&G.w===1,'the boss is unchanged');
const r=await pg.evaluate(()=>{const mk=(x,y)=>({type:'skel',x,y,hp:1e6,max:1e6,spd:0,r:10,dmg:0,t:0,cd:99,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0});
 const go=(cls,at)=>{T.newRun();const g=T.g,p=T.p;p.w={...T.WALL.find(w=>w.cls===cls)};g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];p.x=180;p.y=400;p.scd=[9,9,9];p.atk=99;g.en=at.map(([x,y])=>mk(180+x,400+y));const R=Math.random;Math.random=()=>.6;T.fire(-Math.PI/2);for(let i=0;i<50;i++){p.atk=99;T.update(1/60)}Math.random=R;return g.en.map(e=>1e6-e.hp)};
 const out={};for(const cls of['crusader','assassin','mage','necro','ranger','bard','berserker','goose','cleric']){const mel=['crusader','berserker','goose'].includes(cls),d=mel?-30:-90;const pack=go(cls,[[0,d],[-24,d-4],[24,d-4]]),one=go(cls,[[0,d]]);out[cls]={hit:pack.filter(v=>v>0).length,one:one[0],first:Math.max(...pack)}}return out});
const low=Object.entries(r).filter(([,v])=>v.hit<3);ok(!low.length,'one basic attack of every class hurts all three monsters of a small pack '+JSON.stringify(low));
ok(['necro','bard','cleric','ranger'].every(k=>r[k].one<=r[k].first+.01&&r[k].one>0),'a monster on its own takes no splash');
const n=await pg.evaluate(()=>{T.newRun();const g=T.g;g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];let d=0;const N=600;for(let i=0;i<N;i++){g.en=[];g.drops=[];T.spawnE('skel');T.hit(g.en[0],1e9);d+=g.drops.some(x=>x.k==='coin')?1:0}return d/N});ok(n>.3&&n<.5,`about two kills in five drop scrap (${n.toFixed(2)})`);
console.log('ERRORS:',errs.length?errs.slice(0,3).join('\n'):'none');await b.close()})();
