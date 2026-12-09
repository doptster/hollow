// Curse check: how much win rate each curse costs per point of heat, and whether stacked Heat 5 lands where
// the per-curse costs predict. Plays the trained policy on the eval seeds with each curse at its maximum rank.
// Usage: node tests/train/curses.cjs --dir training/next [--diff normal] [--human expert] [--seeds 200]
const fs=require('fs'),path=require('path'),os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const N=+sarg('seeds',200),DIFF=sarg('diff','normal'),HUM=sarg('human','expert'),DIR=path.resolve(__dirname,'../..',sarg('dir','training'));
const wilson=(k,n)=>{const z=1.96,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return[c-h,c+h]};
// mirrors CURSES in src/data.js: [id, max rank, heat per rank]
const CUR=[['swarm',3,1],['thick',3,1],['teeth',3,1],['queue',2,2],['elite',2,2],['gary',2,1],['noshop',1,1],['loot',1,2],['fragile',1,1]];
// three different Heat 5 stacks a player might pick
const STACKS={'Heat 5 (monsters)':{swarm:2,thick:2,teeth:1},'Heat 5 (resources)':{queue:1,loot:1,fragile:1},'Heat 5 (mixed)':{swarm:1,elite:1,gary:1,noshop:1}};
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length));const {BASELINE}=pool.spec;
 const P={...BASELINE,...JSON.parse(fs.readFileSync(path.join(DIR,'best-policy.json'),'utf8')).params};
 const seeds=Array.from({length:N},(_,k)=>777000001+k*104729),chunks=[];for(let k=0;k<N;k+=25)chunks.push(seeds.slice(k,k+25));
 const play=async curses=>{const runs=(await pool.run(chunks.map(s=>({P,seeds:s,diff:DIFF,human:HUM,curses})))).flat();const w=runs.filter(r=>r.won).length;const[lo,hi]=wilson(w,N);return{win:+(100*w/N).toFixed(1),lo:Math.round(100*lo),hi:Math.round(100*hi)}};
 const base=await play({});console.log(`${HUM} ${DIFF}, no curses: ${base.win}% [${base.lo}-${base.hi}]`);
 const out={human:HUM,diff:DIFF,seeds:N,base,curses:{},stacks:{}};
 for(const[id,max,h]of CUR){const r=await play({[id]:max}),heat=max*h,per=+((base.win-r.win)/heat).toFixed(1);out.curses[id]={rank:max,heat,...r,perHeat:per};
  console.log(`${id.padEnd(8)} rank ${max} (heat ${heat}): ${r.win}% [${r.lo}-${r.hi}]  costs ${per} points per heat`)}
 for(const[n,c]of Object.entries(STACKS)){const r=await play(c);out.stacks[n]={curses:c,...r};console.log(`${n.padEnd(20)}: ${r.win}% [${r.lo}-${r.hi}]`)}
 fs.writeFileSync(path.join(DIR,'curses.json'),JSON.stringify(out,null,1));console.log('wrote',path.join(DIR,'curses.json'));await pool.close()})();
