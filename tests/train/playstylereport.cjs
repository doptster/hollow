// Builds training/playstyle/report.html (a self-contained page) from training/playstyle/playstyle.json.
// Usage: node tests/train/playstylereport.cjs [--dir training/playstyle]
const fs=require('fs');const path=require('path');
const sarg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const DIR=path.resolve(__dirname,'../..',sarg('dir','training/playstyle'));const A=JSON.parse(fs.readFileSync(path.join(DIR,'playstyle.json'),'utf8'));
const MON={slime:'Slime',skel:'Skeleton',bat:'Bat',gob:'Goblin',beetle:'Bull Beetle',mole:'Tunnel Mole',acolyte:'Candle Acolyte',mimic:'Coin Mimic',gary:'Gary',landlord:'The Landlord',shot:'Projectiles'};
const CLS={crusader:'Crusader',ranger:'Ranger',mage:'Mage',assassin:'Assassin',berserker:'Berserker',cleric:'Cleric',bard:'Bard',necro:'Necromancer',goose:'Goose'};
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0),pct=(a,b)=>Math.round(100*a/b),fmt=n=>Math.round(n).toLocaleString('en-US');
const hours=A.minutes/60,kills=A.killsTotal,dmgT=sum(A.dmg),deaths=A.deaths.length;
const kSorted=Object.entries(A.kills).sort((a,b)=>b[1]-a[1]),dSorted=Object.entries(A.dmg).sort((a,b)=>b[1]-a[1]);
const lostBy={};for(const d of A.deaths)lostBy[d[4]]=(lostBy[d[4]]||0)+1;const lSorted=Object.entries(lostBy).sort((a,b)=>b[1]-a[1]);
const lostFloor=Array(9).fill(0);for(const d of A.deaths)lostFloor[Math.min(8,d[2])]++;
const near=A.near,nearT=near.reduce((a,b)=>a+b,0);let acc=0,med=0;for(let i=0;i<near.length;i++){acc+=near[i];if(acc>=nearT/2){med=i;break}}
const cls=Object.keys(A.clsT).map(c=>{const m=A.clsT[c]/3600;return{c,n:CLS[c]||c,min:m,kpm:(A.clsK[c]||0)/m,dpm:(A.clsDmg[c]||0)/m,spm:(A.skills[c]||0)/m}}).sort((a,b)=>b.min-a.min);
const top=(arr,k)=>arr.slice().sort((a,b)=>b[k]-a[k])[0],low=(arr,k)=>arr.slice().sort((a,b)=>a[k]-b[k])[0];
const doors=['fight','elite','shop','shrine'].map(d=>[d,A.choices['door:'+d]||0]);const doorT=doors.reduce((a,b)=>a+b[1],0);
const loot=Object.entries(A.choices).filter(([k])=>k.startsWith('loot:')).sort((a,b)=>b[1]-a[1]).slice(0,6);
const LOOT={special:'Special piece',skill:'Skill upgrade',chest:'Chest tier',weapon:'Weapon tier',heal:'Heal',attack:'Attack upgrade',combo:'Combo card',ult:'Ultimate upgrade',helm:'Helm tier',boots:'Boots tier'};
const km=A.dist/26*1.8/1000; // a suit is about 26 px tall; call that 1.8 m
const center=A.pos[0][11*13+6]/A.pos[0].reduce((a,b)=>a+b,0);
const best=A.best;
const lostFrac=lostFloor[8]/deaths;
const D={pos:A.pos,kpos:A.kpos,deaths:A.deaths.map(d=>[d[0],d[1],d[4]]),grid:A.grid};
const bar=(rows,max,fmtv,cls='')=>rows.map(([l,v,note])=>`<div class="row ${cls}"><span class="l">${l}</span><span class="track"><i style="width:${(100*v/max).toFixed(1)}%"></i></span><span class="v">${fmtv(v)}${note?` <small>${note}</small>`:''}</span></div>`).join('');
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HOLLOW bot playstyle</title>
<meta name="claude:search" content="Playstyle report for the self-trained bot in the browser roguelike HOLLOW, from ${A.runs} traced runs. Heatmaps of where the armour suit stands and where monsters die on the arena, a map of where wearers fall, bars for kills and damage by monster, class stats and fun facts. Dark dungeon colours with gold heat; a game analytics or telemetry dashboard.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Rubik:wght@500;700;800&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#1b1422;--panel:#261c30;--line:#3d2e4b;--ink:#f3ecf8;--dim:#b8a8c7;--gold:#f2c14e;--rust:#ef6a47;--teal:#5fe3c0}
*{box-sizing:border-box;min-width:0}html,body{margin:0;background:var(--bg);color:var(--ink)}
body{font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:clip}
.band{padding-block:clamp(28px,4vw,56px);padding-inline:max(5vw,16px)}.wrap{max-width:1180px;margin:0 auto}
h1,h2,h3,.big{font-family:Rubik,system-ui,sans-serif}h1{font-size:clamp(32px,5vw,50px);line-height:1.05;margin:0 0 12px;font-weight:800}
h2{font-size:clamp(22px,3vw,30px);line-height:1.1;margin:0 0 6px}h3{font-size:18px;margin:0 0 4px}p{margin:0 0 12px;max-width:68ch}.sub{color:var(--dim)}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:clamp(20px,4vw,48px);align-items:center}
.maps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.map figcaption{font-size:14px;color:var(--dim);margin-top:6px;text-align:center}
figure{margin:0}svg.arena{width:100%;height:auto;display:block;border-radius:10px;background:#120d17}
.scale{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--dim);margin-top:10px}.scale i{flex:0 0 140px;height:10px;border-radius:3px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:20px}
.tile{background:var(--panel);border-radius:12px;padding:16px 18px}.tile .big{font-size:34px;font-weight:700;color:var(--gold);line-height:1.1;display:block}.tile p{font-size:15px;margin:6px 0 0;color:var(--ink)}
.alt{background:var(--panel)}.alt .tile{background:var(--bg)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:clamp(20px,4vw,48px)}
.row{display:grid;grid-template-columns:minmax(90px,9em) minmax(0,1fr) minmax(64px,auto);gap:10px;align-items:center;font-size:15px;padding:3px 0}
.track{height:14px;background:rgba(255,255,255,.05);border-radius:0 4px 4px 0;display:block}.track i{display:block;height:100%;background:var(--gold);border-radius:0 4px 4px 0}
.rust .track i{background:var(--rust)}.teal .track i{background:var(--teal)}.v{font-variant-numeric:tabular-nums;text-align:end}.v small{color:var(--dim)}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}th,td{padding:8px 10px;text-align:end;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums}th:first-child,td:first-child{text-align:start}th{color:var(--dim);font-weight:500}
td.hi{color:var(--gold);font-weight:700}.key{display:flex;gap:16px;flex-wrap:wrap;font-size:14px;color:var(--dim);margin-top:8px}.key span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:var(--c)}
.hist{display:flex;align-items:flex-end;gap:3px;height:150px;margin-top:10px}.hist i{flex:1;background:var(--teal);border-radius:3px 3px 0 0;min-height:1px}.hist i.m{background:var(--gold)}
.hx{display:flex;justify-content:space-between;font-size:13px;color:var(--dim);margin-top:4px}
footer{color:var(--dim);font-size:14px}
@media(max-width:760px){.hero{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){table{font-size:13px}.stack thead{display:none}.stack tr{display:grid;padding-block:10px;border-bottom:1px solid var(--line)}.stack td{display:flow-root;border:0;padding:3px 0;padding-inline-start:9em;text-align:start}.stack td::before{content:attr(data-l);float:inline-start;width:8.5em;margin-inline-start:-9em;color:var(--dim)}}
</style></head><body>
<section class="band"><div class="wrap hero">
<div><h1>The bot holds the middle and fights from arm's length</h1>
<p>${A.runs} runs of the self-trained bot on Normal, playing as an expert human and pressing on into Act II after Gary. That is ${fmt(hours)} hours of play, ${fmt(kills)} monsters and ${fmt(deaths)} lost wearers. It escaped Act I in ${pct(A.won,A.runs)}% of runs and cleared Act II in ${pct(A.won2,A.runs)}%.</p>
<p class="sub">The maps show the arena as the player sees it; each floor starts at the bottom middle. Brighter gold means more time spent there, or more monsters killed there.</p>
<div class="scale"><span>rare</span><i id="ramp"></i><span>often</span></div></div>
<div class="maps"><figure class="map"><svg class="arena" id="m0" viewBox="0 0 312 552"></svg><figcaption>Where it stands, Act I</figcaption></figure>
<figure class="map"><svg class="arena" id="m1" viewBox="0 0 312 552"></svg><figcaption>Where it stands, Act II</figcaption></figure>
<figure class="map"><svg class="arena" id="m2" viewBox="0 0 312 552"></svg><figcaption>Where monsters die</figcaption></figure></div>
</div></section>
<section class="band alt"><div class="wrap"><h2>Fun facts</h2>
<div class="tiles">
<div class="tile"><span class="big">${fmt(km)} km</span><p>walked in total, if a suit of armour stands 1.8 m tall. That's about ${fmt(km/A.runs)} km a run.</p></div>
<div class="tile"><span class="big">${pct(center,1)}%</span><p>of Act I time is spent on a single tile, the dead centre of the arena. That's nearly four times its next favourite. When nothing threatens it, the bot drifts back to the middle.</p></div>
<div class="tile"><span class="big">${pct(A.kills.slime,kills)}%</span><p>of all kills are slimes, yet slimes deal only ${pct(A.dmg.slime,dmgT)}% of the damage it takes.</p></div>
<div class="tile"><span class="big">${pct(A.dmg.shot,dmgT)}%</span><p>of its damage comes from projectiles, more than from any monster up close. Bull Beetles are the worst melee threat (${pct(A.dmg.beetle,dmgT)}%).</p></div>
<div class="tile"><span class="big">${Math.round((A.choices['door:elite']||0)/(A.choices['door:fight']||1))}×</span><p>as many Elite doors as plain Fight doors. It almost always takes the harder room for the loot.</p></div>
<div class="tile"><span class="big">${pct(lostFrac,1)}%</span><p>of all lost wearers fall on the Landlord's floor, more than the whole of Act I put together.</p></div>
<div class="tile"><span class="big">${pct(A.low,A.samples)}%</span><p>of its time is spent below a quarter of max HP, living on the edge.</p></div>
<div class="tile"><span class="big">${best.kills}</span><p>monsters in the best run, cleared through Act II in ${best.minutes} minutes.</p></div>
</div></div></section>
<section class="band"><div class="wrap cols">
<div><h2>What it kills</h2><p class="sub">Monsters killed, all ${A.runs} runs.</p>${bar(kSorted.map(([k,v])=>[MON[k]||k,v]),kSorted[0][1],fmt)}</div>
<div><h2>What hurts it</h2><p class="sub">Share of all damage taken. A hit counts as projectile damage when no monster stood within 50 px.</p>${bar(dSorted.map(([k,v])=>[MON[k]||k,100*v/dmgT]),100*dSorted[0][1]/dmgT,v=>v.toFixed(v<1?1:0)+'%','rust')}</div>
</div></section>
<section class="band alt"><div class="wrap cols">
<div><h2>Where wearers fall</h2><p class="sub">Each dot is one lost wearer (${fmt(deaths)}). Gary and the Landlord account for ${pct((lostBy.gary||0)+(lostBy.landlord||0),deaths)}% of them.</p>
<svg class="arena" id="m3" viewBox="0 0 312 552" style="max-width:360px"></svg>
<div class="key"><span style="--c:#f2c14e">Gary</span><span style="--c:#ef6a47">The Landlord</span><span style="--c:#5fe3c0">Skeleton</span><span style="--c:#8a7b99">Everything else</span></div></div>
<div><h2>Wearers lost by floor</h2><p class="sub">Floors 1–5 are Act I (Gary on 5), floors 6–9 are Act II (the Landlord on 9).</p>
${bar(lostFloor.map((v,i)=>['Floor '+(i+1),v]),Math.max(...lostFloor),fmt,'rust')}
<h2 style="margin-top:28px">What finished them</h2>${bar(lSorted.slice(0,6).map(([k,v])=>[MON[k]||k,v]),lSorted[0][1],fmt,'rust')}</div>
</div></section>
<section class="band"><div class="wrap cols">
<div><h2>How close it stands</h2><p class="sub">Distance from the suit to the nearest monster's edge, sampled every 0.1 s. Most of the time it sits ${med*20}–${med*20+20} px away (gold), a little outside sword reach.</p>
<div class="hist">${near.map((v,i)=>`<i class="${i===med?'m':''}" style="height:${(100*v/Math.max(...near)).toFixed(1)}%" title="${i*20}${i===15?'+':'–'+(i*20+20)} px: ${pct(v,nearT)}% of samples"></i>`).join('')}</div>
<div class="hx"><span>0 px</span><span>150</span><span>300+ px</span></div></div>
<div><h2>Doors it picks</h2><p class="sub">After each floor in both acts.</p>${bar(doors.map(([d,v])=>[d[0].toUpperCase()+d.slice(1),100*v/doorT]),100*Math.max(...doors.map(d=>d[1]))/doorT,v=>Math.round(v)+'%','teal')}
<h2 style="margin-top:28px">Loot it takes</h2>${bar(loot.map(([k,v])=>[LOOT[k.slice(5)]||k.slice(5),v]),loot[0][1],fmt,'teal')}</div>
</div></section>
<section class="band alt"><div class="wrap"><h2>Class by class</h2><p class="sub">Wearers are random, so time worn differs. The highest value in each column is in gold.</p>
<div class="scroll"><table class="stack"><thead><tr><th>Class</th><th>Minutes worn</th><th>Kills a minute</th><th>Damage taken a minute</th><th>Skill casts a minute</th></tr></thead><tbody>
${cls.map(r=>`<tr><td>${r.n}</td><td class="${r===top(cls,'min')?'hi':''}">${fmt(r.min)}</td><td class="${r===top(cls,'kpm')?'hi':''}">${r.kpm.toFixed(1)}</td><td class="${r===top(cls,'dpm')?'hi':''}">${fmt(r.dpm)}</td><td class="${r===top(cls,'spm')?'hi':''}">${r.spm.toFixed(1)}</td></tr>`).join('')}
</tbody></table></div>
<p class="sub" style="margin-top:12px">The ${top(cls,'kpm').n} kills fastest (${top(cls,'kpm').kpm.toFixed(1)} a minute). The ${low(cls,'dpm').n} takes the least damage (${fmt(low(cls,'dpm').dpm)} a minute), and the ${top(cls,'dpm').n} takes the most (${fmt(top(cls,'dpm').dpm)} a minute). It used its ultimate ${fmt(A.ult)} times, about ${(A.ult/A.minutes).toFixed(1)} a minute.</p></div></section>
<footer class="band"><div class="wrap"><p>Made with <code>node tests/train/playstyle.cjs --seeds ${A.runs}</code>, then <code>node tests/train/playstylereport.cjs</code>. Same tuned policy as the other reports, with no workshop upgrades, seeds 777000001 + k × 104729. Skill casts are counted from cooldown resets, so they are approximate.</p></div></footer>
<script>{
const D=${JSON.stringify(D)};const NS='http://www.w3.org/2000/svg';
const ramp=t=>{const a=[36,24,44],b=[242,193,78],c=[255,246,214];const m=t<.7?[a,b,t/.7]:[b,c,(t-.7)/.3];return 'rgb('+m[0].map((v,i)=>Math.round(v+(m[1][i]-v)*m[2])).join(',')+')'};
document.getElementById('ramp').style.background='linear-gradient(90deg,'+[0,.25,.5,.7,.85,1].map(ramp).join(',')+')';
const frame=s=>{s.innerHTML='<rect x="0" y="0" width="312" height="552" fill="#120d17"/><rect x="1" y="1" width="310" height="550" fill="none" stroke="#3d2e4b" stroke-width="2" rx="6"/>'};
const heat=(id,g)=>{const s=document.getElementById(id);frame(s);const mx=g.slice().sort((a,b)=>a-b)[Math.floor(g.length*.97)]||1,t=g.reduce((a,b)=>a+b,0);let h='';
 g.forEach((v,i)=>{const x=(i%13)*24,y=Math.floor(i/13)*24;h+='<rect x="'+(x+1)+'" y="'+(y+1)+'" width="22" height="22" rx="3" fill="'+ramp(Math.min(1,Math.sqrt(v/mx)))+'"><title>'+(100*v/t).toFixed(2)+'% here</title></rect>'});s.insertAdjacentHTML('beforeend',h)};
heat('m0',D.pos[0]);heat('m1',D.pos[1]);heat('m2',D.kpos);
const C={gary:'#f2c14e',landlord:'#ef6a47',skel:'#5fe3c0'};const s3=document.getElementById('m3');frame(s3);
s3.insertAdjacentHTML('beforeend',D.deaths.slice().sort((a,b)=>(C[a[2]]?1:0)-(C[b[2]]?1:0)).map(d=>'<circle cx="'+(d[0]-24)+'" cy="'+(d[1]-58)+'" r="3.2" fill="'+(C[d[2]]||'#8a7b99')+'" fill-opacity=".75" stroke="#120d17" stroke-width=".8"/>').join(''));
}</script></body></html>`;
fs.writeFileSync(path.join(DIR,'report.html'),html);console.log('wrote',path.relative(process.cwd(),path.join(DIR,'report.html')),html.length,'bytes');
