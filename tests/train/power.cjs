// Power-look evaluation: the trained policy plays full runs (going deeper into Act II after Gary) and records the
// floor on which the suit first reaches each power-look stage (total armour tiers 3, 6 and 10; POWER_TIERS in src/data.js).
// Reports, per difficulty and player skill, the share of runs reaching each stage (95% Wilson interval) and the
// median floor where it happens, for a fresh save and for a veteran with every armour workshop upgrade (2 each).
// Usage: node tests/train/power.cjs [--seeds 100] [--dir training/power] [--policy training/tuned/best-policy.json]
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};const N=+sarg('seeds',100);
const ROOT=path.resolve(__dirname,'../..');const DIR=path.resolve(ROOT,sarg('dir','training/power'));const POL=path.resolve(ROOT,sarg('policy','training/tuned/best-policy.json'));
const wilson=(k,n)=>{if(!n)return[0,0];const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[c-h,c+h]};
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const pct=x=>(x*100).toFixed(1)+'%';
(async()=>{fs.mkdirSync(DIR,{recursive:true});const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const P={...BASELINE,...JSON.parse(fs.readFileSync(POL,'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>555000001+k*104729);const chunks=[];for(let k=0;k<N;k+=25)chunks.push(seeds.slice(k,k+25));
 const out={seeds:N,policy:path.relative(ROOT,POL),runs:{}};
 const WS={fresh:{},veteran:{helm:2,chest:2,gaunt:2,boots:2}};
 for(const save of['fresh','veteran'])for(const diff of['normal','cursed'])for(const human of['expert','average','casual']){const t0=Date.now();
  const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff,human,deeper:true,maxMinutes:45,workshop:WS[save]})))).flat();
  // floors are 0-based in the game; reported 1-based as the player sees them
  const stages=[0,1,2].map(i=>{const at=runs.map(r=>r.stageAt[i]).filter(f=>f!==null),k=at.length;
   return {rate:k/N,ci95:wilson(k,N),medianFloor:median(at)===null?null:median(at)+1,act1:at.filter(f=>f<5).length/N}});
  const res={stages,won:runs.filter(r=>r.won).length/N,won2:runs.filter(r=>r.won2).length/N,floors:runs.reduce((a,r)=>a+r.floors,0)/N};
  ((out.runs[save]=out.runs[save]||{})[diff]=out.runs[save][diff]||{})[human]=res;
  console.log(`${save.padEnd(8)}${diff.padEnd(7)} ${human.padEnd(8)} `+stages.map((s,i)=>`stage ${i+1} ${pct(s.rate)} (floor ${s.medianFloor??'-'})`).join('  ')+`  [${((Date.now()-t0)/1000).toFixed(0)} s]`)}
 fs.writeFileSync(path.join(DIR,'power.json'),JSON.stringify(out,null,1));console.log('wrote',path.relative(process.cwd(),path.join(DIR,'power.json')));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
