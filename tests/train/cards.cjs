// Card-value experiment: plays the trained policy again, but forcing a preference for one kind of loot card, and
// compares win rates. Tells whether a card kind is weak, or only unpopular with the policy.
//   node tests/train/cards.cjs --dir training/balance [--seeds 200] [--human average]
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const DIR=arg('dir','training'),N=+arg('seeds',200),HUMAN=arg('human','average');
const wilson=(k,n)=>{const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,c-h),Math.min(1,c+h)]};
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const trained={...BASELINE,...JSON.parse(fs.readFileSync(path.join(DIR,'best-policy.json'),'utf8')).params};
 const force=(keys)=>{const P={...trained};for(const k of keys)P['loot.'+k]=5;return P};
 const variants={'as trained':trained,'always Attack':force(['weapon','attack']),'always Skill':force(['skill','ult']),'always Body':force(['helm','chest','boots','special'])};
 const seeds=Array.from({length:N},(_,i)=>900001+i),chunks=[];for(let i=0;i<N;i+=10)chunks.push(seeds.slice(i,i+10));
 const out={seeds:N,human:HUMAN,results:{}};
 for(const diff of ['normal','cursed']){out.results[diff]={};
  for(const [name,P] of Object.entries(variants)){const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff,human:HUMAN})))).flat();
   const w=runs.filter(r=>r.won).length,ci=wilson(w,runs.length),fl=runs.reduce((a,r)=>a+r.floors,0)/runs.length;
   out.results[diff][name]={wins:w/runs.length,ci,floors:fl};
   console.log(diff.padEnd(7),name.padEnd(14),`wins ${(w/runs.length*100).toFixed(1)}% [${(ci[0]*100).toFixed(0)}-${(ci[1]*100).toFixed(0)}]  floors ${fl.toFixed(2)}`)}}
 fs.writeFileSync(path.join(DIR,'cards.json'),JSON.stringify(out,null,1));console.log('wrote',path.join(DIR,'cards.json'));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
