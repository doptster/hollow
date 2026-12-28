// How strong is each helper gem and swap gem? The bot plays runs in which every wearer is the same class and the armour
// starts with one of them ("none": without). Same seeds for all, promotions and element gems as usual, no other extras.
// Usage: node tests/train/helpers.cjs [--cls mage,necro,cleric] [--only none,wide,swap1] [--seeds 100] [--human average] [--diff normal] [--hp '{"split":0.6}'] [--sw '{"waxD":2}'] [--sx '{"crowD":0.6}'] [--goo '{"snack":3}'] [--pairs a+b,c+d] [--out file.json]
const fs=require('fs'),path=require('path'),os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},N=+sarg('seeds',100);
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length)),{BASELINE}=pool.spec;await pool.all(()=>{T.store.muted=true});await pool.all(`(()=>{Object.assign(T.HELPERS.HP,${sarg('hp','{}')});Object.assign(T.SWAP.SW,${sarg('sw','{}')});Object.assign(T.SX,${sarg('sx','{}')});Object.assign(T.GOO,${sarg('goo','{}')})})()`);
 const INFO=await pool.eval(()=>({ids:T.HELPERS.HELP_IDS,works:Object.fromEntries(Object.keys(T.SPEC&&T.GEM.PATHS).map(c=>[c,T.HELPERS.HELP_IDS.filter(id=>T.HELPERS.works(id,c))])),alt:Object.fromEntries(Object.entries(T.SWAP.ALT).map(([c,L])=>[c,L.map(o=>o.n)]))}));
 const P={...BASELINE,...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../training/tuned/best-policy.json'),'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>778000001+k*104729),jobs=[],human=sarg('human','average'),only=sarg('only')&&sarg('only').split(',');
 // each class where it wins about half its runs
 const TOP={diff:'cursed',curses:{thick:3,teeth:3}},HARD={mage:{diff:'normal'},goose:{diff:'normal'},necro:{diff:'cursed'},bard:{diff:'cursed'},ranger:{diff:'cursed'},cleric:{diff:'cursed'},berserker:TOP,assassin:TOP,crusader:TOP};
 for(const cls of sarg('cls','mage,necro,cleric').split(',')){const L=[['none',{}]];for(const id of INFO.works[cls])L.push([id,{sup:[id,null]}]);(INFO.alt[cls]||[]).forEach((n,i)=>L.push(['swap'+(i+1)+' '+n,{alt:i?[0,1]:[1,0]}]));if(INFO.alt[cls])L.push(['swap1+2',{alt:[1,1]}]);
  for(const q of (sarg('pairs','')||'').split(',').filter(Boolean)){const m=q.split('+');L.push([q,{sup:m.filter(x=>!x.startsWith('swap')).slice(0,2),alt:[m.includes('swap1')?1:0,m.includes('swap2')?1:0]}])}
  for(const[n,o]of L)if(!only||only.includes(n.split(' ')[0])||n.includes('+')&&sarg('pairs'))for(let k=0;k<N;k+=25)jobs.push({P,seeds:seeds.slice(k,k+25),human,...(sarg('diff')?{diff:sarg('diff')}:HARD[cls]),cls,noExtra:true,...o,tag:cls+' '+n})}
 const res=await pool.run(jobs),by={};jobs.forEach((j,i)=>(by[j.tag]=by[j.tag]||[]).push(...res[i]));const out={};
 for(const t in by){const r=by[t],m=f=>r.reduce((a,x)=>a+f(x),0)/r.length,w=m(x=>x.won?1:0);out[t]={win:w,ci:1.96*Math.sqrt(w*(1-w)/r.length),floors:m(x=>x.floors),lost:m(x=>x.lost),minutes:m(x=>x.minutes)};const o=out[t];
  console.log(`${t.padEnd(28)} wins ${(100*o.win).toFixed(0).padStart(3)}% ±${(100*o.ci).toFixed(0)}  floors ${o.floors.toFixed(2)}  wearers lost ${o.lost.toFixed(2)}  minutes ${o.minutes.toFixed(2)}`)}
 if(sarg('out'))fs.writeFileSync(sarg('out'),JSON.stringify({human,seeds:N,results:out},null,1));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
