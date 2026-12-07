const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const file of ['dist-test']){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(200);
for(const diff of ['normal']){
 const res=await pg.evaluate(diff=>{T.store.diff=diff;T.store.up={helm:0,chest:0,gaunt:0,boots:0,queue:0,cards:0,special:0,scrap:0};const out=[];
  for(let run=0;run<12;run++){T.newRun();let floors=0,steps=0;
   while(steps<60*60*8){T.update(1/60);steps++;const g=T.g;if(g.mode==='play'&&g.door)T.floorDone();
    if(g.mode==='between'){floors++;if(g.offers){g.offers=null}g.room='fight';T.startFloor()}
    if(g.mode==='over'||g.mode==='won'||g.floor>=3)break}
   out.push({floors:T.g.floor,lost:T.g.lost.length,over:T.g.mode==='over'})}
  return out},diff);
 const lost=res.reduce((a,r)=>a+r.lost,0)/res.length,overs=res.filter(r=>r.over).length,fl=res.reduce((a,r)=>a+r.floors,0)/res.length;
 console.log(file.padEnd(13),diff.padEnd(7),'avg wearers lost',lost.toFixed(1),'| runs wiped',overs+'/12','| avg floors cleared',fl.toFixed(1),'of 3')}
console.log('errors',errs.length?errs.slice(0,3):'none');await pg.close()}
await b.close()})();
