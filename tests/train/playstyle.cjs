// Playstyle trace: the tuned policy plays seeded runs (Normal, expert human, going deeper into Act II) with tracing on,
// and the per-run traces are summed into training/playstyle/playstyle.json: where the suit stands (13x23 grid of
// 24 px cells, sampled every 0.1 s), where monsters die, what deals the damage, where wearers fall, and per-class stats.
// Usage: node tests/train/playstyle.cjs [--seeds 200] [--dir training/playstyle] [--policy training/tuned/best-policy.json]
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};const N=+sarg('seeds',200);
const ROOT=path.resolve(__dirname,'../..');const DIR=path.resolve(ROOT,sarg('dir','training/playstyle'));const POL=path.resolve(ROOT,sarg('policy','training/tuned/best-policy.json'));
const add=(a,b)=>{for(const k in b)a[k]=(a[k]||0)+b[k]};const addv=(a,b)=>b.forEach((v,i)=>a[i]+=v);
(async()=>{fs.mkdirSync(DIR,{recursive:true});const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const P={...BASELINE,...JSON.parse(fs.readFileSync(POL,'utf8')).params};const t0=Date.now();
 const seeds=Array.from({length:N},(_,k)=>777000001+k*104729);const chunks=[];for(let k=0;k<N;k+=10)chunks.push(seeds.slice(k,k+10));
 const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff:'normal',human:'expert',deeper:true,maxMinutes:45,trace:true})))).flat();
 const A={runs:N,grid:[13,23],cell:24,origin:[24,58],pos:[new Array(299).fill(0),new Array(299).fill(0)],kpos:new Array(299).fill(0),kills:{},deaths:[],dmg:{},near:new Array(16).fill(0),low:0,samples:0,dist:0,ult:0,skills:{},floorT:{},clsT:{},clsK:{},clsDmg:{},choices:{},
  won:0,won2:0,minutes:0,lost:0,killsTotal:0,wearers:[],best:null};
 for(const r of runs){const T=r.trace;addv(A.pos[0],T.pos[0]);addv(A.pos[1],T.pos[1]);addv(A.kpos,T.kpos);addv(A.near,T.near);A.deaths.push(...T.deaths);
  for(const k of['kills','dmg','skills','floorT','clsT','clsK','clsDmg'])add(A[k],T[k]);add(A.choices,r.choices);
  A.low+=T.low;A.samples+=T.samples;A.dist+=T.dist;A.ult+=T.ult;A.won+=r.won;A.won2+=r.won2;A.minutes+=r.minutes;A.lost+=r.lost;A.killsTotal+=r.kills;
  for(const w of r.wearers)A.wearers.push([w.cls,w.from,w.to,w.kills,w.died?1:0]);
  if(!A.best||r.kills>A.best.kills)A.best={kills:r.kills,floors:r.floors,minutes:r.minutes,won2:r.won2}}
 A.dist=Math.round(A.dist);fs.writeFileSync(path.join(DIR,'playstyle.json'),JSON.stringify(A));
 console.log(`${N} runs in ${((Date.now()-t0)/1000).toFixed(0)} s · Act I ${A.won} · Act II ${A.won2} · kills ${A.killsTotal} · deaths ${A.deaths.length}`);await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
