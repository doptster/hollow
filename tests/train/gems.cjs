// How strong is each gem path? The bot plays runs in which every wearer is the same class and it always follows the same
// path; "none" is the old loot without gems. Seeds are the same for every path.
// Usage: node tests/train/gems.cjs [--cls mage,assassin,crusader] [--seeds 200] [--diff normal] [--human average] [--even] [--pow '{"storm":1.8}'] [--fit '{"goose":{"blade":2}}'] [--pairs] [--no3] [--out file.json]
const fs=require('fs'),path=require('path'),os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},N=+sarg('seeds',200),PAIRS=process.argv.includes('--pairs');
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length)),{BASELINE}=pool.spec,PATHS=await pool.eval(()=>T.GEM.PATHS);await pool.all(()=>{T.store.muted=true});if(sarg('fit'))await pool.all(`(()=>{const F=${sarg('fit')};for(const c in F)T.GEM.FIT[c]={...T.GEM.FIT[c],...F[c]}})()`);if(sarg('pow'))await pool.all(`Object.assign(T.GEM.POW,${sarg('pow')})`);// sound off: thousands of runs otherwise fill the page with audio nodes
 const P={...BASELINE,...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../training/tuned/best-policy.json'),'utf8')).params};
 if(process.argv.includes('--no3'))for(const c in PATHS)P[c+'.skill3']=0;// the bot never presses the third skill
 const seeds=Array.from({length:N},(_,k)=>778000001+k*104729),jobs=[],opt={diff:sarg('diff','normal'),human:sarg('human','average')};
 // The classes differ a lot, so each is tested where it wins about half its runs without gems
 const TOP={diff:'cursed',curses:{thick:3,teeth:3}},HARD={mage:{diff:'normal'},goose:{diff:'normal'},necro:{diff:'cursed'},bard:{diff:'cursed'},ranger:{diff:'cursed'},cleric:{diff:'cursed'},berserker:TOP,assassin:TOP,crusader:TOP};if(process.argv.includes('--even'))delete opt.diff;
 const lvl=c=>opt.diff?{}:sarg('curses')?{diff:sarg('hdiff','cursed'),curses:JSON.parse(sarg('curses'))}:HARD[c]||{diff:'normal'};
 for(const cls of sarg('cls','mage,assassin,crusader').split(',')){const mix=cls==='mix',G=mix?[]:PATHS[cls],L=mix?[null,[]]:[null,...G.map(x=>[x])];// mix: normal runs with every class, the bot picks its own path
  if(PAIRS)for(const a of G)for(const b of G)if(a<b)L.push([a,b]);
  for(const pt of L)for(let k=0;k<N;k+=25)jobs.push({P:pt&&pt.length?{...P,path:pt}:P,seeds:seeds.slice(k,k+25),...opt,...lvl(cls),cls:mix?null:cls,noGems:!pt,tag:cls+' '+(pt?pt.join('+')||'any gem':'none')})}
 const res=await pool.run(jobs),by={};jobs.forEach((j,i)=>(by[j.tag]=by[j.tag]||[]).push(...res[i]));const out={};
 for(const t in by){const r=by[t],m=f=>r.reduce((a,x)=>a+f(x),0)/r.length,w=m(x=>x.won?1:0);out[t]={win:w,ci:1.96*Math.sqrt(w*(1-w)/r.length),floors:m(x=>x.floors),lost:m(x=>x.lost),minutes:m(x=>x.minutes),kpm:m(x=>x.kills)/m(x=>x.minutes)};const o=out[t];
  console.log(`${t.padEnd(24)} wins ${(100*o.win).toFixed(0).padStart(3)}% ±${(100*o.ci).toFixed(0)}  floors ${o.floors.toFixed(2)}  wearers lost ${o.lost.toFixed(2)}  minutes ${o.minutes.toFixed(2)}`)}
 if(sarg('out'))fs.writeFileSync(sarg('out'),JSON.stringify({...opt,seeds:N,results:out},null,1));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
