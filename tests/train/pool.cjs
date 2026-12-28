// A pool of headless Chromium pages running the test build (dist-test). Each job plays a list of seeded runs
// with one policy and returns the per-run results. One browser per worker so they use separate CPU cores.
const {chromium}=require('playwright');const path=require('path');
const PAGE='file://'+path.join(__dirname,'../../dist-test/index.html');
async function makePool(n){
 const workers=[];for(let i=0;i<n;i++){const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(PAGE);await pg.waitForFunction(()=>window.T&&T.playRun);workers.push({b,pg,errs})}
 const spec=await workers[0].pg.evaluate(()=>({SPEC:T.SPEC,BASELINE:T.BASELINE}));
 // jobs: [{P, seeds, diff, human, curses?, deeper?, workshop?, trace?}] -> results arrays, in order
 async function run(jobs){const out=new Array(jobs.length);let next=0;
  await Promise.all(workers.map(async w=>{while(next<jobs.length){const k=next++;const j=jobs[k];
   out[k]=await w.pg.evaluate(({P,seeds,diff,human,curses,deeper,maxMinutes,workshop,trace,cls,who,plain,noGems,noPromo,noExtra,sup,alt})=>seeds.map(seed=>{const r=T.playRun(P,{seed,diff,human:human||'perfect',curses:curses||{},deeper:!!deeper,maxMinutes:maxMinutes||25,workshop:workshop||{},trace:!!trace,cls:cls||null,who:who||null,plain:!!plain,noGems:!!noGems,noPromo:!!noPromo,noExtra:!!noExtra,sup:sup||null,alt:alt||null});return {...r,wearers:r.wearers}}),j);
   if(w.errs.length)throw new Error('page error: '+w.errs[0])}}));return out}
 return {run,spec,eval:f=>workers[0].pg.evaluate(f),all:f=>Promise.all(workers.map(w=>w.pg.evaluate(f))),close:()=>Promise.all(workers.map(w=>w.b.close()))}}
module.exports={makePool};
