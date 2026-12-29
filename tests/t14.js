// Class-themed entrances: every class arrives its own way, ends up wearing the armour, and a tap skips it.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.goto('file://'+(process.env.DT||process.cwd()+'/../dist-test')+'/index.html');await pg.waitForTimeout(200);
// rooms only: these checks need the next wearer to come at once, without the loose armour's few seconds (t37 covers those)
const kill=`(c)=>{T.store.wild={room:1};T.store.diff='normal';T.newRun();const g=T.g;g.en=[];g.spawnQ=['slime'];g.paused=true;const all=g.queue.concat(g.pool,[T.p.w]);const w=all.find(w=>w.cls===c);g.queue=[w].concat(g.queue.filter(x=>x!==w));T.p.hp=-1;for(let i=0;i<100;i++)T.update(.017);return w.n}`;
const cls=['crusader','mage','necro','assassin','ranger','bard','berserker','goose','cleric'];const res={};
for(const c of cls)res[c]=await pg.evaluate(([src,c])=>{const n=eval(src)(c);const g=T.g,E=g.tr&&g.tr.ent;if(!E)return'no entrance';const k=E.k,fx0=Object.keys(E.fx).length;let i=0;while(g.mode==='transfer'&&i++<300){T.update(.017);if(g.tr&&g.tr.ent)var fx=Object.keys(g.tr.ent.fx).length}return g.mode==='play'&&!g.tr&&T.p.w&&T.p.w.n===n&&k===c&&fx>fx0?'ok':`${g.mode} ${k} fx=${fx}`},[kill,c]);
console.log(JSON.stringify(res));
ok(cls.every(c=>res[c]==='ok'),'all 9 classes play their own entrance and end wearing the armour');
// the whole entrance is short (no class takes longer than 1.6 s)
const durs=await pg.evaluate(([src])=>['crusader','necro','cleric'].map(c=>{eval(src)(c);return T.g.tr.ent.dur}),[kill]);
ok(Math.max(...durs)<=1.6,'entrances last at most 1.6 s ('+durs.join(', ')+')');
// a tap (or any key) skips straight to wearing the armour
const sk=await pg.evaluate(([src])=>{eval(src)('necro');return T.g.tr.ent.t<.2},[kill]);
await pg.evaluate(()=>{T.g.paused=false});await pg.mouse.click(600,400);
const after=await pg.evaluate(()=>{T.g.paused=true;T.update(.017);return T.g.mode});
ok(sk&&after==='play','tapping during an entrance skips it');
// ground marks fade away and are cleared on a new floor
const dec=await pg.evaluate(([src])=>{eval(src)('crusader');const g=T.g;while(g.mode==='transfer')T.update(.017);const had=g.decals.length;T.startFloor();return had>0&&g.decals.length===0},[kill]);
ok(dec,'crusader landing leaves a crack that is cleared on the next floor');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
