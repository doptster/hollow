// Builds training/report.html (a self-contained page with charts) and training/REPORT.md from
// <dir>/log.csv, eval.json and findings.json. Usage: node tests/train/report.cjs [--dir training/human-average]
const fs=require('fs');const path=require('path');const ai=process.argv.indexOf('--dir');const DIR=path.resolve(__dirname,'../..',ai>0?process.argv[ai+1]:'training');
const log=fs.readFileSync(path.join(DIR,'log.csv'),'utf8').trim().split('\n').slice(1).map(l=>{const c=l.split(',').map(Number);return{gen:c[0],min:c[1],m:c[3],mw:c[4],b:c[5],bw:c[6],best:c[7],sigma:c[8]}});
const ev=JSON.parse(fs.readFileSync(path.join(DIR,'eval.json'),'utf8'));
const F=JSON.parse(fs.readFileSync(path.join(DIR,'findings.json'),'utf8'));
const roll=(a,k)=>a.map((_,i)=>{const s=a.slice(Math.max(0,i-k+1),i+1);return s.reduce((x,y)=>x+y,0)/s.length});
const curve={gen:log.map(r=>r.gen),t:roll(log.map(r=>r.m),5),b:roll(log.map(r=>r.b),5),tw:roll(log.map(r=>r.mw),5),bw:roll(log.map(r=>r.bw),5)};
const NAMES={crusader:'Crusader',assassin:'Assassin',mage:'Mage',necro:'Necromancer',ranger:'Ranger',bard:'Bard',berserker:'Berserker',goose:'Goose',cleric:'Cleric'};
const diffs=['easy','normal','cursed'].map(d=>({d,t:ev.difficulties[d].trained,b:ev.difficulties[d].baseline}));
const classes=Object.keys(NAMES).map(k=>({k,n:NAMES[k],t:ev.classes.trained[k],b:ev.classes.baseline[k]})).filter(c=>c.t&&c.b).sort((a,b)=>b.t.floorsPerLife-a.t.floorsPerLife);
// parameters that moved most (as a share of their range)
const moved=ev.spec.map(([k,lo,hi,base,desc])=>({k,desc,lo,hi,base:ev.baseline[k],tr:ev.trained[k],d:(ev.trained[k]-ev.baseline[k])/(hi-lo)})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
const fmt=v=>Math.abs(v)>=10?Math.round(v):Math.abs(v)>=1?v.toFixed(1):v.toFixed(2);
const pct=v=>{const x=v*100,r=Math.round(x);return (Math.abs(x-r)<.05?r:x.toFixed(1))+'%'}; // 99.5% must not read as 100%
const choiceKeys=[...new Set([...Object.keys(ev.choices.trained),...Object.keys(ev.choices.baseline)])].sort();
const PROF=['perfect','expert','average','casual'],HUM={perfect:'Perfect reflexes',expert:'Expert',average:'Average',casual:'Casual'};
const prof=ev.profiles?['normal','cursed','easy'].map(d=>({d,rows:PROF.filter(h=>ev.profiles[h]).map(h=>({h,n:HUM[h],t:ev.profiles[h][d].trained,b:ev.profiles[h][d].baseline}))})):null;
const who=ev.human&&ev.human!=='perfect'?`${HUM[ev.human].toLowerCase()} human player`:'perfect-reflex bot';
const DATA={prof,curve,diffs,classes,lastGen:log.length,minutes:log.length?log[log.length-1].min:0};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const md0=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
// "lead text\n  - item\n  - item" becomes the lead followed by a nested list
const md=s=>{const [lead,...items]=String(s).split(/\n\s*- /);return md0(lead)+(items.length?'<ul>'+items.map(i=>'<li>'+md0(i)+'</li>').join('')+'</ul>':'')};

const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HOLLOW: what the self-training bot learned</title>
<meta name="claude:search" content="A training report for a game-playing bot that taught itself an action roguelike by evolution strategies. It shows a learning curve, win rates by difficulty with confidence intervals, per-class strength bars, the choices the bot made and suggested balance changes. Light and dark charts with table views.">
<style>
.viz-root{color-scheme:light;--surface-1:#ffffff;--surface-2:#f5f4f1;--text-primary:#191919;--text-secondary:#666666;--grid:#e6e6e6;--series-1:#257de0;--series-2:#f47230;--line:#dddddd}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#222222;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#2e2e2e;--series-1:#338ced;--series-2:#e76624;--line:#333333}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#222222;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#2e2e2e;--series-1:#338ced;--series-2:#e76624;--line:#333333}
body{margin:0}.viz-root{background:var(--surface-1);color:var(--text-primary);font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}
main{max-width:860px;margin:0 auto;padding:32px 20px 60px}h1{font-size:28px;margin:0 0 4px}h2{font-size:19px;margin:36px 0 6px}.sub{color:var(--text-secondary);margin:0 0 18px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:18px 0}.tile{background:var(--surface-2);border-radius:10px;padding:12px 14px}.tile b{display:block;font-size:26px;line-height:1.2}.tile span{color:var(--text-secondary);font-size:13px}
.card{background:var(--surface-2);border-radius:12px;padding:14px 14px 8px;margin:10px 0 6px;position:relative}.legend{display:flex;gap:16px;font-size:13px;color:var(--text-secondary);margin:0 0 6px}.legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
svg{display:block;width:100%;height:auto;overflow:visible}svg text{fill:var(--text-secondary);font-size:11px}.tip{position:absolute;pointer-events:none;background:var(--surface-1);border:1px solid var(--line);border-radius:8px;padding:6px 9px;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.15);display:none;white-space:nowrap;z-index:2}.tip b{font-size:13px}
table{border-collapse:collapse;width:100%;font-size:13px;margin:6px 0}th,td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line)}th{color:var(--text-secondary);font-weight:600}td.n{text-align:right;font-variant-numeric:tabular-nums}
details{margin:4px 0 10px}summary{cursor:pointer;color:var(--text-secondary);font-size:13px}ul{padding-left:20px}li{margin:6px 0}.note{color:var(--text-secondary);font-size:13px}
</style></head><body><div class="viz-root"><main>
<h1>What the self-training bot learned</h1>
<p class="sub">HOLLOW · ${DATA.lastGen} generations of evolution (${Math.round(DATA.minutes)} minutes, ${(DATA.lastGen*26*(log.length?32:0)).toLocaleString()} games) · evaluated on ${ev.seeds} fresh games per difficulty · trained and judged as an ${who}${ev.human&&ev.human!=='perfect'?' (sees the game '+({expert:150,average:250,casual:350}[ev.human])+' ms late, re-steers a few times a second, misses some shots)':''}</p>
<div class="tiles">
<div class="tile"><b>${pct(diffs[1].t.winRate)}</b><span>trained bot wins on Normal as an ${who} (simple bot: ${pct(diffs[1].b.winRate)})</span></div>
<div class="tile"><b>${diffs[1].t.wearersLost.toFixed(1)}</b><span>wearers lost per run on Normal (simple bot: ${diffs[1].b.wearersLost.toFixed(1)})</span></div>
<div class="tile"><b>${pct(diffs[2].t.winRate)}</b><span>trained bot wins on Cursed as an ${who} (simple bot: ${pct(diffs[2].b.winRate)})</span></div>
</div>
<h2>Findings</h2><ul>${F.findings.map(f=>`<li>${md(f)}</li>`).join('')}</ul>
<h2>Suggested balance changes</h2><p class="note">Suggestions only: nothing in the game was changed.</p><ul>${F.suggestions.map(f=>`<li>${md(f)}</li>`).join('')}</ul>

<h2>Learning curve</h2><p class="note">Average score per game (floors cleared, +3 for a win, −0.2 per wearer lost), 5-generation rolling average. Each generation both bots play the same new set of games.</p>
<div class="card" id="c1"><div class="legend"><span><i style="background:var(--series-1)"></i>Trained bot</span><span><i style="background:var(--series-2)"></i>Simple bot</span></div><svg id="s1" viewBox="0 0 800 300" role="img" aria-label="Learning curve: score per game by generation"></svg><div class="tip"></div></div>
<details><summary>Table view</summary><table><tr><th>Generation</th><th class="n">Trained</th><th class="n">Simple</th></tr>${log.filter((_,i)=>i%Math.max(1,Math.ceil(log.length/20))===0||i===log.length-1).map((r,i)=>`<tr><td>${r.gen}</td><td class="n">${curve.t[r.gen-1].toFixed(2)}</td><td class="n">${curve.b[r.gen-1].toFixed(2)}</td></tr>`).join('')}</table></details>

<h2>Win rate by difficulty</h2><p class="note">Played as an ${who}. ${ev.seeds} fresh games each, never used in training. Whiskers show the 95% confidence interval.</p>
<div class="card" id="c2"><div class="legend"><span><i style="background:var(--series-1)"></i>Trained bot</span><span><i style="background:var(--series-2)"></i>Simple bot</span></div><svg id="s2" viewBox="0 0 800 280" role="img" aria-label="Win rate by difficulty"></svg><div class="tip"></div></div>
<details><summary>Table view</summary><table><tr><th>Difficulty</th><th>Bot</th><th class="n">Win rate</th><th class="n">95% CI</th><th class="n">Floors</th><th class="n">Wearers lost</th><th class="n">Corruption</th></tr>${diffs.flatMap(x=>[['Trained',x.t],['Simple',x.b]].map(([n,v])=>`<tr><td>${x.d[0].toUpperCase()+x.d.slice(1)}</td><td>${n}</td><td class="n">${pct(v.winRate)}</td><td class="n">${pct(v.ci95[0])}–${pct(v.ci95[1])}</td><td class="n">${v.floors.toFixed(2)}</td><td class="n">${v.wearersLost.toFixed(2)}</td><td class="n">${Math.round(v.corruption)}%</td></tr>`)).join('')}</table></details>

${prof?`<h2>Win rate by player skill</h2><p class="note">The same two strategies played with human limits: <b>Expert</b> reacts in 150 ms, <b>Average</b> in 250 ms, <b>Casual</b> in 350 ms. Slower profiles also re-steer less often, steer less precisely, miss more shots, look away now and then, and sometimes pick the second-best card or door. ${ev.seeds} fresh games each; whiskers are 95% confidence intervals.</p>
${prof.slice(0,2).map((x,i)=>`<div class="card" id="c${4+i}"><div class="legend"><b style="color:var(--text-primary)">${x.d[0].toUpperCase()+x.d.slice(1)}</b><span><i style="background:var(--series-1)"></i>Trained bot</span><span><i style="background:var(--series-2)"></i>Simple bot</span></div><svg id="s${4+i}" viewBox="0 0 800 240" role="img" aria-label="Win rate by player skill on ${x.d}"></svg><div class="tip"></div></div>`).join('')}
<details><summary>Table view</summary><table><tr><th>Difficulty</th><th>Player</th><th class="n">Trained wins</th><th class="n">95% CI</th><th class="n">Simple wins</th><th class="n">95% CI</th><th class="n">Wearers lost (trained)</th></tr>${prof.flatMap(x=>x.rows.map(r=>`<tr><td>${x.d[0].toUpperCase()+x.d.slice(1)}</td><td>${r.n}</td><td class="n">${pct(r.t.winRate)}</td><td class="n">${pct(r.t.ci95[0])}–${pct(r.t.ci95[1])}</td><td class="n">${pct(r.b.winRate)}</td><td class="n">${pct(r.b.ci95[0])}–${pct(r.b.ci95[1])}</td><td class="n">${r.t.wearersLost.toFixed(2)}</td></tr>`)).join('')}</table></details>`:''}

<h2>Class strength on Normal</h2><p class="note">Floors cleared per wearer before they die or the run ends. Higher is stronger. Sorted by the trained bot.</p>
<div class="card" id="c3"><div class="legend"><span><i style="background:var(--series-1)"></i>Trained bot</span><span><i style="background:var(--series-2)"></i>Simple bot</span></div><svg id="s3" viewBox="0 0 800 ${classes.length*44+30}" role="img" aria-label="Floors cleared per wearer, by class"></svg><div class="tip"></div></div>
<details><summary>Table view</summary><table><tr><th>Class</th><th class="n">Floors per wearer (trained)</th><th class="n">Death rate (trained)</th><th class="n">Kills per wearer (trained)</th><th class="n">Floors per wearer (simple)</th><th class="n">Death rate (simple)</th></tr>${classes.map(c=>`<tr><td>${c.n}</td><td class="n">${c.t.floorsPerLife.toFixed(2)}</td><td class="n">${pct(c.t.deathRate)}</td><td class="n">${c.t.killsPerLife.toFixed(1)}</td><td class="n">${c.b.floorsPerLife.toFixed(2)}</td><td class="n">${pct(c.b.deathRate)}</td></tr>`).join('')}</table></details>

<h2>Choices it makes</h2><p class="note">Totals over the ${ev.seeds} Normal games.</p>
<table><tr><th>Choice</th><th class="n">Trained</th><th class="n">Simple</th></tr>${choiceKeys.map(k=>`<tr><td>${esc(k.replace(':',': '))}</td><td class="n">${ev.choices.trained[k]||0}</td><td class="n">${ev.choices.baseline[k]||0}</td></tr>`).join('')}</table>

<h2>Settings that changed most</h2><p class="note">Out of ${ev.spec.length} tunable settings, these moved furthest from the hand-written bot (as a share of each setting's range).</p>
<table><tr><th>Setting</th><th class="n">Simple</th><th class="n">Trained</th></tr>${moved.slice(0,16).map(m=>`<tr><td>${esc(m.desc)}</td><td class="n">${fmt(m.base)}</td><td class="n">${fmt(m.tr)}</td></tr>`).join('')}</table>
<p class="note">How it works: the bot's behaviour is ${ev.spec.length} numbers (src/policy.js). Each generation, 24 variations of the current best guess each play 32 games on Normal; the best half pull the next guess towards them (an evolution strategy, sep-CMA-ES). Code: tests/train/.</p>
</main></div>
<script>
const D=${JSON.stringify(DATA)};
const NS='http://www.w3.org/2000/svg',el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
const txt=(p,x,y,s,a)=>{const t=el('text',Object.assign({x,y},a||{}),p);t.textContent=s;return t};
function tipAt(card,html,x,y){const t=card.querySelector('.tip');t.replaceChildren();html.forEach(([b,s])=>{const d=document.createElement('div');if(b){const e=document.createElement('b');e.textContent=b;d.appendChild(e);d.appendChild(document.createTextNode(' '+s))}else d.textContent=s;t.appendChild(d)});t.style.display='block';const r=card.getBoundingClientRect();let lx=x+14;if(lx+t.offsetWidth>r.width)lx=x-t.offsetWidth-14;t.style.left=lx+'px';t.style.top=Math.max(0,y-10)+'px'}
const hide=card=>card.querySelector('.tip').style.display='none';
// 1: learning curve
(()=>{const s=document.getElementById('s1'),card=document.getElementById('c1'),W=800,H=300,L=40,R=86,T=10,B=28;const n=D.curve.gen.length;if(!n)return;
 const all=D.curve.t.concat(D.curve.b),lo=Math.floor(Math.min(...all)),hi=Math.ceil(Math.max(...all));const X=i=>L+(W-L-R)*(n>1?i/(n-1):0),Y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo||1));
 for(let v=lo;v<=hi;v+=Math.max(1,Math.round((hi-lo)/5))){el('line',{x1:L,x2:W-R,y1:Y(v),y2:Y(v),stroke:'var(--grid)'},s);txt(s,L-8,Y(v)+4,v,{'text-anchor':'end'})}
 const step=Math.max(1,Math.ceil(n/8));for(let i=0;i<n;i+=step)txt(s,X(i),H-8,D.curve.gen[i],{'text-anchor':'middle'});txt(s,W-R,H-8,'generation',{'text-anchor':'end',dy:-14});
 [['b','var(--series-2)','Simple bot'],['t','var(--series-1)','Trained bot']].forEach(([k,c,name])=>{el('path',{d:D.curve[k].map((v,i)=>(i?'L':'M')+X(i)+','+Y(v)).join(''),fill:'none',stroke:c,'stroke-width':2,'stroke-linejoin':'round'},s);const v=D.curve[k][n-1];txt(s,X(n-1)+8,Y(v)+4,name,{style:'fill:var(--text-primary)'})});
 const hair=el('line',{y1:T,y2:H-B,stroke:'var(--text-secondary)','stroke-width':1,opacity:0},s);const dots=['t','b'].map(k=>el('circle',{r:4,fill:k==='t'?'var(--series-1)':'var(--series-2)',stroke:'var(--surface-2)','stroke-width':2,opacity:0},s));
 const hit=el('rect',{x:L,y:T,width:W-L-R,height:H-T-B,fill:'transparent'},s);
 const move=e=>{const r=s.getBoundingClientRect(),px=(e.clientX-r.left)*W/r.width;const i=Math.max(0,Math.min(n-1,Math.round((px-L)/(W-L-R)*(n-1))));hair.setAttribute('x1',X(i));hair.setAttribute('x2',X(i));hair.setAttribute('opacity',.5);
  dots.forEach((d,j)=>{const v=D.curve[j?'b':'t'][i];d.setAttribute('cx',X(i));d.setAttribute('cy',Y(v));d.setAttribute('opacity',1)});
  tipAt(card,[[null,'Generation '+D.curve.gen[i]],[D.curve.t[i].toFixed(2),'trained · wins '+Math.round(D.curve.tw[i]*100)+'%'],[D.curve.b[i].toFixed(2),'simple · wins '+Math.round(D.curve.bw[i]*100)+'%']],X(i)*r.width/W+14,Y(D.curve.t[i])*r.height/H)};
 hit.addEventListener('pointermove',move);hit.addEventListener('pointerleave',()=>{hide(card);hair.setAttribute('opacity',0);dots.forEach(d=>d.setAttribute('opacity',0))})})();
// shared bar helper (vertical groups or horizontal rows)
function bars(id,cats,get,opt){const s=document.getElementById(id),card=s.parentNode,vb=s.viewBox.baseVal,W=vb.width,H=vb.height;const max=opt.max;
 const tip=(e,c,k)=>{const r=card.getBoundingClientRect();tipAt(card,opt.tip(c,k),e.clientX-r.left,e.clientY-r.top)};
 if(opt.horizontal){const L=110,R=60,rowH=44,T=6;for(let v=0;v<=max;v+=opt.tick){const x=L+(W-L-R)*v/max;el('line',{x1:x,x2:x,y1:T,y2:H-22,stroke:'var(--grid)'},s);txt(s,x,H-6,opt.fmtTick(v),{'text-anchor':'middle'})}
  cats.forEach((c,i)=>{const y=T+i*rowH;txt(s,L-10,y+rowH/2+4,opt.label(c),{'text-anchor':'end',style:'fill:var(--text-primary)'});
   [['t','var(--series-1)'],['b','var(--series-2)']].forEach(([k,col],j)=>{const v=get(c,k),w=Math.max(2,(W-L-R)*v/max),by=y+6+j*16;
    const r=el('path',{d:(q=>\`M\${L},\${by}h\${w-q}a\${q},\${q} 0 0 1 \${q},\${q}v\${14-2*q}a\${q},\${q} 0 0 1 -\${q},\${q}h-\${w-q}z\`)(Math.min(4,w/2)),fill:col},s);txt(s,L+w+6,by+11,opt.fmtVal(v));
    const h=el('rect',{x:L,y:by-2,width:W-L-R,height:18,fill:'transparent'},s);h.addEventListener('pointermove',e=>tip(e,c,k));h.addEventListener('pointerleave',()=>hide(card))})})}
 else{const L=44,R=10,T=14,B=30,gw=(W-L-R)/cats.length,bw=Math.min(70,gw/3.2);for(let v=0;v<=max;v+=opt.tick){const y=T+(H-T-B)*(1-v/max);el('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:'var(--grid)'},s);txt(s,L-8,y+4,opt.fmtTick(v),{'text-anchor':'end'})}
  cats.forEach((c,i)=>{const cx=L+gw*(i+.5);txt(s,cx,H-8,opt.label(c),{'text-anchor':'middle',style:'fill:var(--text-primary)'});
   [['t','var(--series-1)'],['b','var(--series-2)']].forEach(([k,col],j)=>{const v=get(c,k),x=cx+(j?1:-1)*(bw/2+1)-bw/2,y0=H-B,h=Math.max(2,(H-T-B)*v/max),y=y0-h;
    el('path',{d:(q=>\`M\${x},\${y0}v-\${h-q}a\${q},\${q} 0 0 1 \${q},-\${q}h\${bw-2*q}a\${q},\${q} 0 0 1 \${q},\${q}v\${h-q}z\`)(Math.min(4,h/2)),fill:col},s);
    if(opt.ci){const [a,b]=opt.ci(c,k),ya=T+(H-T-B)*(1-a/max),yb=T+(H-T-B)*(1-b/max);el('path',{d:\`M\${x+bw/2},\${ya}V\${yb}M\${x+bw/2-5},\${ya}h10M\${x+bw/2-5},\${yb}h10\`,stroke:'var(--text-secondary)','stroke-width':1.5,fill:'none'},s)}
    txt(s,x+bw/2,Math.min(y,opt.ci?T+(H-T-B)*(1-opt.ci(c,k)[1]/max):y)-6,opt.fmtVal(v),{'text-anchor':'middle',style:'fill:var(--text-primary)'});
    const hr=el('rect',{x:x-2,y:T,width:bw+4,height:H-T-B,fill:'transparent'},s);hr.addEventListener('pointermove',e=>tip(e,c,k));hr.addEventListener('pointerleave',()=>hide(card))})})}}
const P=v=>{const x=v*100,r=Math.round(x);return (Math.abs(x-r)<.05?r:x.toFixed(1))+'%'},cap=s=>s[0].toUpperCase()+s.slice(1),nm={t:'Trained bot',b:'Simple bot'};
bars('s2',D.diffs,(c,k)=>c[k].winRate,{max:1,tick:.25,fmtTick:P,fmtVal:P,label:c=>cap(c.d),ci:(c,k)=>c[k].ci95,tip:(c,k)=>[[null,cap(c.d)+' · '+nm[k]],[P(c[k].winRate),'wins (95% CI '+P(c[k].ci95[0])+'–'+P(c[k].ci95[1])+')'],[c[k].wearersLost.toFixed(2),'wearers lost per run']]});
if(D.prof)D.prof.slice(0,2).forEach((x,i)=>bars('s'+(4+i),x.rows,(c,k)=>c[k].winRate,{max:1,tick:.25,fmtTick:P,fmtVal:P,label:c=>c.n,ci:(c,k)=>c[k].ci95,tip:(c,k)=>[[null,cap(x.d)+' · '+c.n+' · '+nm[k]],[P(c[k].winRate),'wins (95% CI '+P(c[k].ci95[0])+'–'+P(c[k].ci95[1])+')'],[c[k].wearersLost.toFixed(2),'wearers lost per run']]}));
const cmax=Math.ceil(Math.max(...D.classes.flatMap(c=>[c.t.floorsPerLife,c.b.floorsPerLife]))*2)/2;
bars('s3',D.classes,(c,k)=>c[k].floorsPerLife,{horizontal:true,max:cmax,tick:.5,fmtTick:v=>v,fmtVal:v=>v.toFixed(2),label:c=>c.n,tip:(c,k)=>[[null,c.n+' · '+nm[k]],[c[k].floorsPerLife.toFixed(2),'floors per wearer'],[P(c[k].deathRate),'of wearers die'],[c[k].killsPerLife.toFixed(1),'kills per wearer']]});
</script></body></html>`;
fs.writeFileSync(path.join(DIR,'report.html'),html);
const mdOut=`# What the self-training bot learned

${DATA.lastGen} generations (${Math.round(DATA.minutes)} min). Evaluated on ${ev.seeds} fresh games per difficulty. Open \`report.html\` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
${diffs.map(x=>`| ${x.d} | ${pct(x.t.winRate)} (${pct(x.t.ci95[0])}–${pct(x.t.ci95[1])}) | ${pct(x.b.winRate)} (${pct(x.b.ci95[0])}–${pct(x.b.ci95[1])}) | ${x.t.wearersLost.toFixed(2)} | ${x.b.wearersLost.toFixed(2)} |`).join('\n')}

## Findings
${F.findings.map(f=>'- '+f).join('\n')}

## Suggested balance changes (not applied)
${F.suggestions.map(f=>'- '+f).join('\n')}

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
${classes.map(c=>`| ${c.n} | ${c.t.floorsPerLife.toFixed(2)} | ${c.b.floorsPerLife.toFixed(2)} | ${pct(c.t.deathRate)} |`).join('\n')}

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
${moved.slice(0,16).map(m=>`| ${m.desc} | ${fmt(m.base)} | ${fmt(m.tr)} |`).join('\n')}
`;
fs.writeFileSync(path.join(DIR,'REPORT.md'),mdOut);console.log('wrote',path.relative(process.cwd(),path.join(DIR,'report.html')),'and REPORT.md');
