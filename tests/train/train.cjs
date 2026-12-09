// Self-training: evolves the bot policy (src/policy.js) with a separable CMA-ES.
// Each generation: 24 candidate policies, each plays the same fresh set of seeded runs on Normal; the best half pull
// the search distribution towards them. The current mean policy and the hand-written baseline are scored on the
// same seeds every generation for a fair learning curve.
// Usage: node tests/train/train.cjs [--minutes 100] [--total-hours 4] [--seeds 32] [--human average] [--out training/human-average]
//        [--init training/best-policy.json]   (resumes from <out>/checkpoint.json; --init warm-starts a new run from a saved policy)
//        [--reset loot.]   (with --init: params whose names start with this go back to their BASELINE values, to re-learn them)
const fs=require('fs');const path=require('path');const os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},arg=(k,d)=>{const v=sarg(k);return v===undefined?d:+v};
const HUMAN=sarg('human','perfect'),INIT=sarg('init'),RESET=sarg('reset');
const SEGMENT_MIN=arg('minutes',100),TOTAL_H=arg('total-hours',4),NSEEDS=arg('seeds',32),PATIENCE=arg('patience',60);
const DIR=path.resolve(__dirname,'../..',sarg('out','training'));fs.mkdirSync(DIR,{recursive:true});
const CK=path.join(DIR,'checkpoint.json'),LOG=path.join(DIR,'log.csv');
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
// seeded normal samples so a resumed run continues reproducibly
let rs=1;const urand=()=>{rs=(rs*1103515245+12345)%2147483648;return (rs+.5)/2147483648};
const gauss=()=>Math.sqrt(-2*Math.log(urand()))*Math.cos(2*Math.PI*urand());

(async()=>{const t0=Date.now();const pool=await makePool(Math.max(1,Math.min(4,os.cpus().length)));
 const {SPEC,BASELINE}=pool.spec;const n=SPEC.length;
 const sig=x=>1/(1+Math.exp(-x)),logit=y=>Math.log(y/(1-y));
 const decode=z=>Object.fromEntries(SPEC.map(([k,lo,hi],i)=>[k,lo+(hi-lo)*sig(z[i])]));
 const encode=P=>SPEC.map(([k,lo,hi])=>logit(Math.min(.98,Math.max(.02,(P[k]-lo)/(hi-lo)))));
 // sep-CMA-ES constants
 const lam=24,mu=12,wr=Array.from({length:mu},(_,i)=>Math.log(mu+.5)-Math.log(i+1)),ws=wr.reduce((a,b)=>a+b),w=wr.map(x=>x/ws),mueff=1/w.reduce((a,b)=>a+b*b,0);
 const cs=(mueff+2)/(n+mueff+5),ds=1+2*Math.max(0,Math.sqrt((mueff-1)/(n+1))-1)+cs,cc=4/(n+4);
 const c1=2/((n+1.3)**2+mueff)*(n+2)/3,cmu=Math.min(1-c1,2*(mueff-2+1/mueff)/((n+2)**2+mueff)*(n+2)/3),chiN=Math.sqrt(n)*(1-1/(4*n)+1/(21*n*n));
 let S=fs.existsSync(CK)?JSON.parse(fs.readFileSync(CK,'utf8')):null;
 if(!S){const init=INIT?{...BASELINE,...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../..',INIT),'utf8')).params}:BASELINE;if(INIT&&RESET)for(const k of Object.keys(init))if(k.startsWith(RESET))init[k]=BASELINE[k];
  S={human:HUMAN,init:INIT||'baseline',gen:0,m:encode(init),sigma:.6,C:Array(n).fill(1),ps:Array(n).fill(0),pc:Array(n).fill(0),rs:1,elapsedMs:0,best:{score:-1e9,gen:0,z:null},history:[]};
  fs.writeFileSync(LOG,'gen,minutes,seeds,mean_policy_score,mean_policy_winrate,baseline_score,baseline_winrate,best_candidate_score,sigma\n')}
 rs=S.rs;if((S.human||'perfect')!==HUMAN)throw new Error(`checkpoint was trained with --human ${S.human||'perfect'}`);console.log(`human profile: ${HUMAN}; resuming at generation ${S.gen}, ${(S.elapsedMs/60000).toFixed(0)} min trained so far`);
 const segEnd=t0+SEGMENT_MIN*60000;
 while(Date.now()<segEnd&&S.elapsedMs<TOTAL_H*3600000){const g0=Date.now(); // S.elapsedMs already includes this segment's finished generations
  const seeds=Array.from({length:NSEEDS},(_,i)=>1000003*(S.gen+1)+i*7919);
  const Z=[],Y=[];for(let k=0;k<lam;k++){const z=Array.from({length:n},gauss),y=z.map((v,i)=>Math.sqrt(S.C[i])*v);Y.push(y);Z.push(S.m.map((v,i)=>v+S.sigma*y[i]))}
  const jobs=[...Z.map(z=>({P:decode(z),seeds,diff:'normal',human:HUMAN})),{P:decode(S.m),seeds,diff:'normal',human:HUMAN},{P:BASELINE,seeds,diff:'normal',human:HUMAN}];
  const res=await pool.run(jobs);const sc=res.map(r=>mean(r.map(x=>x.score))),wr_=res.map(r=>mean(r.map(x=>x.won?1:0)));
  const order=sc.slice(0,lam).map((s,i)=>[s,i]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  const yw=Array(n).fill(0);for(let j=0;j<mu;j++)for(let i=0;i<n;i++)yw[i]+=w[j]*Y[order[j]][i];
  S.m=S.m.map((v,i)=>v+S.sigma*yw[i]);
  S.ps=S.ps.map((v,i)=>(1-cs)*v+Math.sqrt(cs*(2-cs)*mueff)*yw[i]/Math.sqrt(S.C[i]));
  const psn=Math.sqrt(S.ps.reduce((a,b)=>a+b*b,0)),hs=psn/Math.sqrt(1-(1-cs)**(2*(S.gen+1)))/chiN<1.4+2/(n+1)?1:0;
  S.pc=S.pc.map((v,i)=>(1-cc)*v+hs*Math.sqrt(cc*(2-cc)*mueff)*yw[i]);
  S.C=S.C.map((v,i)=>{let r=0;for(let j=0;j<mu;j++)r+=w[j]*Y[order[j]][i]**2;return Math.min(50,Math.max(1e-4,(1-c1-cmu)*v+c1*S.pc[i]**2+cmu*r))});
  S.sigma=Math.min(3,S.sigma*Math.exp(cs/ds*(psn/chiN-1)));
  S.gen++;S.rs=rs;S.elapsedMs+=Date.now()-g0;
  const mScore=sc[lam],bScore=sc[lam+1];S.history.push({gen:S.gen,m:mScore,b:bScore});
  // "best" = best smoothed mean-policy score (average of the last 5 generations, each on fresh seeds)
  const last=S.history.slice(-5),smooth=mean(last.map(h=>h.m-h.b));
  if(S.history.length>=5&&smooth>S.best.score){S.best={score:smooth,gen:S.gen,z:S.m.slice()}}
  fs.appendFileSync(LOG,[S.gen,(S.elapsedMs/60000).toFixed(1),NSEEDS,mScore.toFixed(3),wr_[lam].toFixed(3),bScore.toFixed(3),wr_[lam+1].toFixed(3),sc[order[0]].toFixed(3),S.sigma.toFixed(3)].join(',')+'\n');
  fs.writeFileSync(CK,JSON.stringify(S));
  fs.writeFileSync(path.join(DIR,'best-policy.json'),JSON.stringify({generation:S.best.gen||S.gen,human:HUMAN,note:'Learned by tests/train/train.cjs. Values are in each setting\'s own units; see src/policy.js SPEC for meanings.',params:decode(S.best.z||S.m)},null,1));
  console.log(`gen ${S.gen}  mean policy ${mScore.toFixed(2)} (wins ${(wr_[lam]*100).toFixed(0)}%)  baseline ${bScore.toFixed(2)} (wins ${(wr_[lam+1]*100).toFixed(0)}%)  best candidate ${sc[order[0]].toFixed(2)}  sigma ${S.sigma.toFixed(2)}  ${((Date.now()-g0)/1000).toFixed(0)}s`);
  if(S.gen-(S.best.gen||0)>PATIENCE&&S.history.length>PATIENCE){console.log('no improvement for',PATIENCE,'generations: stopping');S.done=true;fs.writeFileSync(CK,JSON.stringify(S));break}}
 if(S.elapsedMs>=TOTAL_H*3600000){S.done=true;fs.writeFileSync(CK,JSON.stringify(S));console.log('time budget used: stopping')}
 console.log(S.done?'TRAINING DONE':'SEGMENT DONE (rerun to resume)');await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
