// Compares the trained policy (training/best-policy.json) with the hand-written baseline on fresh seeds
// (never used in training) on every difficulty, plus per-class results and the choices each one makes.
// Every difficulty is also played under each human profile (perfect/expert/average/casual, see src/policy.js HUMAN).
// Usage: node tests/train/eval.cjs [--seeds 200] [--dir training/human-average] [--human average]
//   --dir: where best-policy.json is read and eval.json written; --human: the main profile for the per-class and choice stats
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};const N=+sarg('seeds',200),MAIN=sarg('human','perfect');
const DIR=path.resolve(__dirname,'../..',sarg('dir','training'));const PROFILES=['perfect','expert','average','casual'];
const wilson=(k,n)=>{const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[c-h,c+h]};
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const trained={...BASELINE,...JSON.parse(fs.readFileSync(path.join(DIR,'best-policy.json'),'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>777000001+k*104729);const chunks=[];for(let k=0;k<N;k+=25)chunks.push(seeds.slice(k,k+25));
 const out={seeds:N,human:MAIN,spec:pool.spec.SPEC,baseline:BASELINE,trained,difficulties:{},profiles:{},classes:{},choices:{}};
 for(const human of PROFILES)for(const diff of ['easy','normal','cursed'])for(const[name,P]of[['baseline',BASELINE],['trained',trained]]){
  const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff,human})))).flat();const main=human===MAIN;const wins=runs.filter(r=>r.won).length;
  const m=k=>runs.reduce((a,r)=>a+r[k],0)/runs.length;
  const pr=out.profiles[human]=out.profiles[human]||{};(pr[diff]=pr[diff]||{})[name]={winRate:wins/runs.length,ci95:wilson(wins,runs.length),floors:m('floors'),wearersLost:m('lost'),minutes:m('minutes'),corruption:m('corr'),score:m('score'),timeouts:runs.filter(r=>r.timeout).length};
  if(main)(out.difficulties[diff]=out.difficulties[diff]||{})[name]=pr[diff][name];
  if(main&&diff==='normal'){const cls={};for(const r of runs)for(const w of r.wearers){const c=cls[w.cls]=cls[w.cls]||{lives:0,floors:0,deaths:0,kills:0};c.lives++;c.floors+=w.to-w.from;c.deaths+=w.died?1:0;c.kills+=w.kills||0}
   out.classes[name]=Object.fromEntries(Object.entries(cls).map(([k,c])=>[k,{lives:c.lives,floorsPerLife:c.floors/c.lives,deathRate:c.deaths/c.lives,killsPerLife:c.kills/c.lives}]));
   const ch={};for(const r of runs)for(const[k,v]of Object.entries(r.choices||{}))ch[k]=(ch[k]||0)+v;out.choices[name]=ch}
  const d=pr[diff][name];console.log(`${human.padEnd(8)} ${diff.padEnd(7)} ${name.padEnd(9)} wins ${(d.winRate*100).toFixed(1)}% [${(d.ci95[0]*100).toFixed(0)}-${(d.ci95[1]*100).toFixed(0)}]  floors ${d.floors.toFixed(2)}  wearers lost ${d.wearersLost.toFixed(2)}`)}
 fs.writeFileSync(path.join(DIR,'eval.json'),JSON.stringify(out,null,1));console.log('wrote',path.relative(process.cwd(),path.join(DIR,'eval.json')));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
