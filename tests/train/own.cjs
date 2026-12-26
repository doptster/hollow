// How strong are the hidden wearers' own tricks? The bot plays runs in which every wearer is the same person: the first
// wearer of the class, the hidden one without the trick ("plain") and the hidden one with it. Same seeds for all three.
// Usage: node tests/train/own.cjs [--who "Twig,Barnaby"] [--seeds 200] [--own '{"rocket":.25}'] [--hp 140, with one --who] [--out file.json]
const fs=require('fs'),path=require('path'),os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},N=+sarg('seeds',200);
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length)),{BASELINE}=pool.spec;await pool.all(()=>{T.store.muted=true});if(sarg('own'))await pool.all(`Object.assign(T.OWN.OWN,${sarg('own')})`);
 if(sarg('hp'))await pool.all(`for(const w of T.WALL)if(${JSON.stringify(sarg('who'))}===w.n)w.hp=${+sarg('hp')}`);
 const P={...BASELINE,...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../training/tuned/best-policy.json'),'utf8')).params};
 // each class where it wins about half its runs, as in gems.cjs
 const TOP={diff:'cursed',curses:{thick:3,teeth:3}},ALL={'Barnaby':['Sir Brenda',TOP],'Madame Fizz':['Kevin',{diff:'normal'}],'Gravedigger Moss':['Grandma Edna',{diff:'cursed'}],'Twig':['Doug',{diff:'cursed'}],'Sister Agnes':['Brother Gerald',{diff:'cursed'}],'Sir Honksalot':['Lady Honk',{diff:'normal'}]};
 const seeds=Array.from({length:N},(_,k)=>778000001+k*104729),jobs=[];
 for(const w of sarg('who',Object.keys(ALL).join()).split(',')){const[m,lvl]=ALL[w];for(const[tag,o]of[[m,{who:m}],[w+' plain',{who:w,plain:true}],[w,{who:w}]])for(let k=0;k<N;k+=25)jobs.push({P,seeds:seeds.slice(k,k+25),human:'average',...lvl,...o,tag})}
 const res=await pool.run(jobs),by={};jobs.forEach((j,i)=>(by[j.tag]=by[j.tag]||[]).push(...res[i]));const out={};
 for(const t in by){const r=by[t],m=f=>r.reduce((a,x)=>a+f(x),0)/r.length,w=m(x=>x.won?1:0);const o=out[t]={win:w,ci:1.96*Math.sqrt(w*(1-w)/r.length),floors:m(x=>x.floors),lost:m(x=>x.lost),minutes:m(x=>x.minutes)};
  console.log(`${t.padEnd(24)} wins ${(100*o.win).toFixed(0).padStart(3)}% ±${(100*o.ci).toFixed(0)}  floors ${o.floors.toFixed(2)}  wearers lost ${o.lost.toFixed(2)}  minutes ${o.minutes.toFixed(2)}`)}
 if(sarg('out'))fs.writeFileSync(sarg('out'),JSON.stringify({human:'average',seeds:N,results:out},null,1));await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
