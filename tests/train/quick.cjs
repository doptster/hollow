// Quick balance check: one policy, one difficulty, one human profile, on the eval seeds.
// Usage: node tests/train/quick.cjs --dir training/hooks2 [--diff normal] [--human average] [--seeds 200]
const fs=require('fs'),path=require('path'),os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const N=+sarg('seeds',200),DIFF=sarg('diff','normal'),HUM=sarg('human','average'),DIR=path.resolve(__dirname,'../..',sarg('dir','training'));
const wilson=(k,n)=>{const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[c-h,c+h]};
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const P={...BASELINE,...JSON.parse(fs.readFileSync(path.join(DIR,'best-policy.json'),'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>777000001+k*104729),chunks=[];for(let k=0;k<N;k+=25)chunks.push(seeds.slice(k,k+25));
 const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff:DIFF,human:HUM})))).flat(),w=runs.filter(r=>r.won).length,[lo,hi]=wilson(w,N);
 const gaps=runs.flatMap(r=>(r.rewardGaps||[]).slice(0,-1)),avg=gaps.reduce((a,b)=>a+b,0)/Math.max(1,gaps.length);
 const mean=k=>(runs.reduce((a,r)=>a+r[k],0)/N).toFixed(2);
 console.log(`${HUM} ${DIFF}: wins ${(100*w/N).toFixed(1)}% [${Math.round(100*lo)}-${Math.round(100*hi)}]  floors ${mean('floors')}  wearers lost ${mean('lost')}  minutes ${mean('minutes')}  avg reward gap ${avg.toFixed(1)} s`);
 await pool.close()})();
