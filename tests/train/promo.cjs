// How strong are the promotions? The bot plays runs in which every wearer is the same person: never promoted, and always
// promoted to one of the two. Same seeds for all three.
// Usage: node tests/train/promo.cjs [--cls mage,necro] [--diff normal] [--seeds 200] [--own '{"run":.25}'] [--still .5] [--out file.json]
// The bot never stands still, so the Sharpshooter's bonus never starts for it. --still .5 gives it half of the bonus all the
// time instead, which is roughly somebody who stands still for half of their shots.
const fs=require('fs'),path=require('path'),os=require('os');const {makePool}=require('./pool.cjs');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d},N=+sarg('seeds',200),STILL=+sarg('still',.5);
(async()=>{const pool=await makePool(Math.min(4,os.cpus().length));await pool.all(()=>{T.store.muted=true});if(sarg('own'))await pool.all(`Object.assign(T.OWN.OWN,${sarg('own')})`);
 const P={...pool.spec.BASELINE,...JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../training/tuned/best-policy.json'),'utf8')).params};
 // each class where there is room to do better and worse
 const ALL={mage:['Kevin','normal',['fizz','time']],necro:['Grandma Edna','cursed',['big','bones']],ranger:['Doug','cursed',['run','still']],
  crusader:['Sir Brenda','cursed',['bucket','grudge']],assassin:['Pip','cursed',['toxic','ghost']],bard:['Lute-ella','cursed',['baton','rock']],berserker:['Chef Bernard','cursed',['rush','snack']],goose:['Lady Honk','normal',['babies','gold']],cleric:['Brother Gerald','cursed',['grace','bell']]};
 const seeds=Array.from({length:N},(_,k)=>778000001+k*104729),out={};
 const play=async jobs=>{const res=await pool.run(jobs),by={};jobs.forEach((j,i)=>(by[j.tag]=by[j.tag]||[]).push(...res[i]));for(const t in by){const r=by[t],m=f=>r.reduce((a,x)=>a+f(x),0)/r.length,w=m(x=>x.won?1:0),o=out[t]={win:w,ci:1.96*Math.sqrt(w*(1-w)/r.length),floors:m(x=>x.floors),lost:m(x=>x.lost)};console.log(`${t.padEnd(28)} wins ${(100*w).toFixed(0).padStart(3)}% ±${(100*o.ci).toFixed(0)}  floors ${o.floors.toFixed(2)}  wearers lost ${o.lost.toFixed(2)}`)}};
 const L=[],late=[];for(const c of sarg('cls',Object.keys(ALL).join()).split(',')){const[who,d0,ids]=ALL[c],diff=sarg('diff',d0);for(const id of[null,...ids])for(let k=0;k<N;k+=20)(id==='still'?late:L).push({P:id?{...P,promo:id}:P,seeds:seeds.slice(k,k+20),human:'average',diff,who,noPromo:!id,tag:`${c} (${diff}) ${id||'no promotion'}`})}
 await play(L);if(late.length){await pool.all(`(()=>{const O=T.OWN.OWN,v=O.aim*${STILL};O.aimOff=-1;Object.defineProperty(O,'aim',{get(){return T.p.aim>0?v/T.p.aim:0}})})()`);await play(late)}
 if(sarg('out')){fs.mkdirSync(path.dirname(sarg('out')),{recursive:true});fs.writeFileSync(sarg('out'),JSON.stringify({human:'average',seeds:N,still:STILL,results:out},null,1))}console.log('END');await pool.close()})().catch(e=>{console.error(e);process.exit(1)});
