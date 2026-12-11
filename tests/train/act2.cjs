// Act II evaluation: the trained policy plays full runs and, after beating Gary, always goes deeper into Act II.
// Reports the Act I win rate (should match eval.cjs), the Act II clear rate (overall and among Act I winners),
// where Act II runs end, and floors cleared per life by class inside Act II.
// Usage: node tests/train/act2.cjs [--seeds 200] [--dir training/act2] [--policy training/tuned/best-policy.json]
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};const N=+sarg('seeds',200);
const ROOT=path.resolve(__dirname,'../..');const DIR=path.resolve(ROOT,sarg('dir','training/act2'));const POL=path.resolve(ROOT,sarg('policy','training/tuned/best-policy.json'));
const wilson=(k,n)=>{if(!n)return[0,0];const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[c-h,c+h]};
const pct=x=>(x*100).toFixed(1)+'%',ci=c=>`[${(c[0]*100).toFixed(0)}-${(c[1]*100).toFixed(0)}]`;
(async()=>{fs.mkdirSync(DIR,{recursive:true});const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const P={...BASELINE,...JSON.parse(fs.readFileSync(POL,'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>777000001+k*104729);const chunks=[];for(let k=0;k<N;k+=25)chunks.push(seeds.slice(k,k+25));
 const out={seeds:N,policy:path.relative(ROOT,POL),runs:{}};
 for(const diff of['normal','cursed'])for(const human of['expert','average','casual']){
  const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff,human,deeper:true,maxMinutes:45})))).flat();
  const w1=runs.filter(r=>r.won),w2=runs.filter(r=>r.won2);const ends={};for(const r of w1)if(!r.won2){const f=r.floors+1;ends[f]=(ends[f]||0)+1}
  const cls={};for(const r of w1)for(const w of r.wearers){if(w.to<=5)continue;const c=cls[w.cls]=cls[w.cls]||{lives:0,floors:0};c.lives++;c.floors+=w.to-Math.max(5,w.from)}
  const res={act1:{rate:w1.length/N,ci95:wilson(w1.length,N)},act2:{rate:w2.length/N,ci95:wilson(w2.length,N)},act2GivenAct1:{rate:w1.length?w2.length/w1.length:0,ci95:wilson(w2.length,w1.length)},
   endsOnFloor:ends,minutes:runs.reduce((a,r)=>a+r.minutes,0)/N,timeouts:runs.filter(r=>r.timeout).length,
   classes:Object.fromEntries(Object.entries(cls).map(([k,c])=>[k,{lives:c.lives,floorsPerLife:c.floors/c.lives}]))};
  (out.runs[diff]=out.runs[diff]||{})[human]=res;
  console.log(`${diff.padEnd(7)} ${human.padEnd(8)} Act I ${pct(res.act1.rate)} ${ci(res.act1.ci95)}  Act II ${pct(res.act2.rate)} ${ci(res.act2.ci95)}  (of Act I winners ${pct(res.act2GivenAct1.rate)} ${ci(res.act2GivenAct1.ci95)})  ends ${JSON.stringify(ends)}  ${res.minutes.toFixed(1)} min  timeouts ${res.timeouts}`)}
 fs.writeFileSync(path.join(DIR,'act2.json'),JSON.stringify(out,null,1));console.log('wrote',path.relative(process.cwd(),path.join(DIR,'act2.json')));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
