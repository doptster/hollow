const {chromium}=require('playwright');const SKILLS=process.argv[2]!=='noskills';
(async()=>{const b=await chromium.launch();
for(const file of ['dist-test']){const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(200);
for(const diff of ['normal','normal']){
 const res=await pg.evaluate(([diff,SKILLS])=>{T.store.diff=diff;T.store.up={helm:0,chest:0,gaunt:0,boots:0,queue:0,cards:0,special:0,scrap:0};const out=[];
  for(let run=0;run<12;run++){T.newRun();let steps=0;
   while(steps<60*60*15){const g=T.g,p=T.p;
    if(g.mode==='play'&&p.w){let vx=0,vy=0;for(const e of g.en){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<140){vx+=dx/d*(140-d);vy+=dy/d*(140-d)}}
     for(const s of g.shots){const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1;if(d<60){vx+=-s.vy/60*40;vy+=s.vx/60*40}}
     vx+=(180-p.x)*.15;vy+=(330-p.y)*.15;const l=Math.hypot(vx,vy);if(l>1){const v=p.w.spd*60*(1+g.arm.boots*.1);p.x+=vx/l*v/60;p.y+=vy/l*v/60;p.x=Math.max(36,Math.min(324,p.x));p.y=Math.max(72,Math.min(604,p.y))}
     if(g.ult>=100&&g.en.length>=3)T.ult();if(SKILLS&&g.en.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<160))for(const i of [0,1])if(p.scd[i]<=0)T.skill(i)}
    T.update(1/60);steps++;if(g.mode==='play'&&g.door)T.floorDone();
    if(T.g.mode==='between'&&T.g.offers){const o=T.g.offers.find(o=>o.k!=='heal')||T.g.offers[0];if(o.k==='tier')T.g.arm[o.slot]++;else if(o.k==='sp')T.g.sp[o.id]=1;T.g.corr=Math.max(0,Math.min(100,T.g.corr+o.corr));T.g.offers=null;T.g.room='fight';T.startFloor()}
    if(T.g.mode==='over'||T.g.mode==='won')break}
   out.push({floors:T.g.floor,lost:T.g.lost.length,won:T.g.mode==='won'})}
  return out},[diff,SKILLS]);
 const lost=res.reduce((a,r)=>a+r.lost,0)/res.length,won=res.filter(r=>r.won).length,fl=res.reduce((a,r)=>a+r.floors,0)/res.length;
 console.log(diff.padEnd(7),SKILLS?'kiting bot + skills:':'kiting bot, no skills:',' avg wearers lost',lost.toFixed(1),'| wins',won+'/12','| avg floors cleared',fl.toFixed(1),'of 5')}
console.log('errors',errs.length?errs.slice(0,3):'none')}
await b.close()})();
