// Armour workshop check: how much each workshop armour upgrade changes the win rate. The trained policy plays full
// runs (going deeper into Act II after Gary) with a fresh save, each armour upgrade alone at level 2, all four at
// level 1 and all four at level 2. Reports Act I win and Act II clear rates with 95% Wilson intervals.
// Usage: node tests/train/workshop.cjs [--seeds 100] [--only chest2,all1] [--dir training/workshop] [--policy training/tuned/best-policy.json]
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};const N=+sarg('seeds',100);
const ROOT=path.resolve(__dirname,'../..');const DIR=path.resolve(ROOT,sarg('dir','training/workshop'));const POL=path.resolve(ROOT,sarg('policy','training/tuned/best-policy.json'));
const wilson=(k,n)=>{if(!n)return[0,0];const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[c-h,c+h]};
const pct=x=>(x*100).toFixed(1)+'%';
const CONFIGS={fresh:{},helm2:{helm:2},chest2:{chest:2},weapon2:{gaunt:2},boots2:{boots:2},all1:{helm:1,chest:1,gaunt:1,boots:1},all2:{helm:2,chest:2,gaunt:2,boots:2}};
(async()=>{fs.mkdirSync(DIR,{recursive:true});const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const P={...BASELINE,...JSON.parse(fs.readFileSync(POL,'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>333000001+k*104729);const chunks=[];for(let k=0;k<N;k+=25)chunks.push(seeds.slice(k,k+25));
 const out={seeds:N,policy:path.relative(ROOT,POL),configs:CONFIGS,runs:{}};
 const ONLY=sarg('only','');for(const cfg in CONFIGS)if(!ONLY||ONLY.split(',').includes(cfg))for(const diff of['normal','cursed'])for(const human of['expert','average']){const t0=Date.now();
  const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff,human,deeper:true,maxMinutes:45,workshop:CONFIGS[cfg]})))).flat();
  const k1=runs.filter(r=>r.won).length,k2=runs.filter(r=>r.won2).length;
  const res={act1:{rate:k1/N,ci95:wilson(k1,N)},act2:{rate:k2/N,ci95:wilson(k2,N)},lost:runs.reduce((a,r)=>a+r.lost,0)/N,floors:runs.reduce((a,r)=>a+r.floors,0)/N};
  ((out.runs[cfg]=out.runs[cfg]||{})[diff]=out.runs[cfg][diff]||{})[human]=res;
  console.log(`${cfg.padEnd(8)}${diff.padEnd(7)} ${human.padEnd(8)} Act I ${pct(res.act1.rate)}  Act II ${pct(res.act2.rate)}  wearers lost ${res.lost.toFixed(2)}  [${((Date.now()-t0)/1000).toFixed(0)} s]`)}
 fs.writeFileSync(path.join(DIR,'workshop.json'),JSON.stringify(out,null,1));console.log('wrote',path.relative(process.cwd(),path.join(DIR,'workshop.json')));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
