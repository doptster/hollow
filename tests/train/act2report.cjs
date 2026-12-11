// Builds <dir>/report.html (self-contained page with a chart) and <dir>/REPORT.md from the Act II
// evaluations: before.json (pre-tuning), act2.json (after) and findings.json.
// Usage: node tests/train/act2report.cjs [--dir training/act2]
const fs=require('fs'),path=require('path');const ai=process.argv.indexOf('--dir');const DIR=path.resolve(__dirname,'../..',ai>0?process.argv[ai+1]:'training/act2');
const rd=f=>JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'));const B=rd('before.json'),A=rd('act2.json'),F=rd('findings.json');
const P=x=>(x*100).toFixed(1)+'%',CI=c=>`${Math.round(c[0]*100)}–${Math.round(c[1]*100)}%`;const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const DIFFS=['normal','cursed'],PROF=['expert','average','casual'],NAMES={crusader:'Crusader',assassin:'Assassin',mage:'Mage',necro:'Necromancer',ranger:'Ranger',bard:'Bard',berserker:'Berserker',goose:'Goose',cleric:'Cleric'};
const rows=[];for(const d of DIFFS)for(const p of PROF){const b=B.runs[d]&&B.runs[d][p],a=A.runs[d]&&A.runs[d][p];if(a&&b)rows.push({d,p,b,a})}
const ne=A.runs.normal.expert,nb=B.runs.normal.expert;
// chart geometry: one group per difficulty x profile, two bars each (before, after) with 95% whiskers
const W=720,L=150,R=24,T=34,GH=46,BH=14,H=T+rows.length*GH+34,x=v=>L+v*(W-L-R);
let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Act II clear rate before and after tuning, by difficulty and skill">`;
svg+=`<rect x="${x(.5)}" y="${T-6}" width="${x(.65)-x(.5)}" height="${GH*3}" class="band"/><text x="${(x(.5)+x(.65))/2}" y="${T-12}" class="lab" text-anchor="middle">target, Normal</text>`;
for(let v=0;v<=1.0001;v+=.25)svg+=`<line x1="${x(v)}" x2="${x(v)}" y1="${T-6}" y2="${H-30}" class="grid"/><text x="${x(v)}" y="${H-14}" class="lab" text-anchor="middle">${Math.round(v*100)}%</text>`;
rows.forEach((r,i)=>{const y0=T+i*GH;svg+=`<text x="${L-10}" y="${y0+GH/2}" class="cat" text-anchor="end" dominant-baseline="middle">${r.d==='normal'?'Normal':'Cursed'} · ${r.p}</text>`;
 [['b',r.b.act2,'before'],['a',r.a.act2,'after']].forEach(([k,v,lbl],j)=>{const y=y0+4+j*(BH+2),w=Math.max(0,x(v.rate)-x(0));
  const tip=`${r.d==='normal'?'Normal':'Cursed'}, ${r.p}, ${lbl} tuning: ${P(v.rate)} clear Act II (95% CI ${CI(v.ci95)})`;
  svg+=`<g class="hit" data-tip="${esc(tip)}"><rect x="${x(0)}" y="${y-1}" width="${W-L-R}" height="${BH+2}" fill="transparent"/><path class="s${k}" d="M${x(0)},${y}h${Math.max(0,w-4)}a4,4 0 0 1 4,4v${BH-8}a4,4 0 0 1 -4,4h${-Math.max(0,w-4)}z"/>`+
   `<line class="wh" x1="${x(v.ci95[0])}" x2="${x(v.ci95[1])}" y1="${y+BH/2}" y2="${y+BH/2}"/><line class="wh" x1="${x(v.ci95[0])}" x2="${x(v.ci95[0])}" y1="${y+3}" y2="${y+BH-3}"/><line class="wh" x1="${x(v.ci95[1])}" x2="${x(v.ci95[1])}" y1="${y+3}" y2="${y+BH-3}"/></g>`});
 svg+=`<text x="${x(r.a.act2.ci95[1])+6}" y="${y0+4+BH+2+BH/2}" class="val" dominant-baseline="middle">${P(r.a.act2.rate)}</text>`});
svg+=`<line x1="${x(0)}" x2="${x(0)}" y1="${T-6}" y2="${H-30}" class="axis"/></svg>`;
const tr=rows.map(r=>`<tr><td>${r.d==='normal'?'Normal':'Cursed'}</td><td>${r.p}</td><td>${P(r.a.act1.rate)}</td><td>${P(r.b.act2.rate)} <small>${CI(r.b.act2.ci95)}</small></td><td>${P(r.a.act2.rate)} <small>${CI(r.a.act2.ci95)}</small></td><td>${P(r.a.act2GivenAct1.rate)}</td><td>${[6,7,8,9].map(f=>r.a.endsOnFloor[f]||0).join(' / ')}</td><td>${r.a.timeouts}</td></tr>`).join('');
const cls=Object.entries(ne.classes).sort((a,b)=>b[1].floorsPerLife-a[1].floorsPerLife).map(([k,v])=>`<tr><td>${NAMES[k]||k}</td><td>${v.floorsPerLife.toFixed(2)}</td><td>${v.lives}</td></tr>`).join('');
const fnd=F.map(f=>`<li><b>${esc(f.title)}</b> ${esc(f.text)}</li>`).join('');
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HOLLOW: Act II balance report</title><style>
.viz-root{color-scheme:light;--surface-1:#fff;--surface-2:#f4f4f2;--text-primary:#191919;--text-secondary:#666;--grid:#e4e4e4;--before:#f47230;--after:#257de0;--band:rgba(0,138,23,.10)}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#232323;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333;--before:#e76624;--after:#338ced;--band:rgba(10,172,35,.14)}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#232323;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333;--before:#e76624;--after:#338ced;--band:rgba(10,172,35,.14)}
body{margin:0}.viz-root{background:var(--surface-1);color:var(--text-primary);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}
main{max-width:780px;margin:0 auto;padding:28px 20px 60px}h1{font-size:24px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px}p.sub{color:var(--text-secondary);margin:0 0 18px}
.tiles{display:flex;gap:12px;flex-wrap:wrap}.tile{background:var(--surface-2);border-radius:10px;padding:12px 16px;flex:1 1 160px}.tile b{display:block;font-size:26px}.tile span{color:var(--text-secondary);font-size:13px}
svg{width:100%;height:auto;display:block}.grid{stroke:var(--grid)}.axis{stroke:var(--text-secondary)}.band{fill:var(--band)}.lab{fill:var(--text-secondary);font-size:11px}.cat{fill:var(--text-primary);font-size:12px}.val{fill:var(--text-primary);font-size:12px;font-weight:600}
.sb{fill:var(--before)}.sa{fill:var(--after)}.wh{stroke:var(--text-primary);stroke-width:1.5}.hit:hover path{opacity:.8}
.legend{display:flex;gap:16px;font-size:13px;color:var(--text-secondary);margin:6px 0}.legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
table{border-collapse:collapse;width:100%;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--grid)}th{color:var(--text-secondary);font-weight:600}small{color:var(--text-secondary)}
#tip{position:fixed;pointer-events:none;background:var(--surface-2);color:var(--text-primary);border:1px solid var(--grid);border-radius:6px;padding:6px 9px;font-size:12px;display:none;max-width:260px}
li{margin-bottom:8px}</style></head><body><div class="viz-root"><main>
<h1>Act II balance report</h1><p class="sub">${A.seeds} runs per row with the tuned bot policy (<code>${esc(A.policy)}</code>), no retraining. The bot always chooses <b>Go deeper</b> after Gary. Ranges are 95% confidence intervals.</p>
<div class="tiles"><div class="tile"><span>Act II clear, Normal expert</span><b>${P(ne.act2.rate)}</b><span>was ${P(nb.act2.rate)} · target 50–65%</span></div><div class="tile"><span>Act I win, Normal expert</span><b>${P(ne.act1.rate)}</b><span>target 87–93%</span></div><div class="tile"><span>Landlord's share of Act II losses</span><b>${Math.round(100*(ne.endsOnFloor[9]||0)/Object.values(ne.endsOnFloor).reduce((s,v)=>s+v,0))}%</b><span>Normal expert</span></div></div>
<h2>Act II clear rate, before and after the tuning pass</h2><div class="legend"><span><i style="background:var(--before)"></i>Before (Landlord 800 hp, 18 damage)</span><span><i style="background:var(--after)"></i>After (1000 hp, 22 damage)</span></div>${svg}
<h2>Findings</h2><ul>${fnd}</ul>
<h2>All numbers (after tuning)</h2><table><thead><tr><th>Difficulty</th><th>Skill</th><th>Act I win</th><th>Act II before</th><th>Act II after</th><th>Act II, of Act I winners</th><th>Runs ending on floor 6 / 7 / 8 / 9</th><th>Timeouts</th></tr></thead><tbody>${tr}</tbody></table>
<h2>Classes in Act II runs (Normal expert, after)</h2><table><thead><tr><th>Class</th><th>Floors per life</th><th>Lives</th></tr></thead><tbody>${cls}</tbody></table>
</main><div id="tip"></div></div><script>const t=document.getElementById('tip');document.querySelectorAll('.hit').forEach(g=>{g.addEventListener('mousemove',e=>{t.textContent=g.dataset.tip;t.style.display='block';t.style.left=Math.min(e.clientX+12,innerWidth-270)+'px';t.style.top=(e.clientY+12)+'px'});g.addEventListener('mouseleave',()=>t.style.display='none')})</script></body></html>`;
fs.writeFileSync(path.join(DIR,'report.html'),html);
const md=`# Act II balance report\n\n${A.seeds} runs per row with \`${A.policy}\`, no retraining; the bot always goes deeper after Gary. Open [report.html](report.html) for the chart.\n\n| Difficulty | Skill | Act I win | Act II before | Act II after | Act II of Act I winners | Ends on 6/7/8/9 | Timeouts |\n|---|---|---|---|---|---|---|---|\n`+
 rows.map(r=>`| ${r.d} | ${r.p} | ${P(r.a.act1.rate)} | ${P(r.b.act2.rate)} (${CI(r.b.act2.ci95)}) | ${P(r.a.act2.rate)} (${CI(r.a.act2.ci95)}) | ${P(r.a.act2GivenAct1.rate)} | ${[6,7,8,9].map(f=>r.a.endsOnFloor[f]||0).join(' / ')} | ${r.a.timeouts} |`).join('\n')+
 `\n\n## Findings\n\n`+F.map(f=>`- **${f.title}** ${f.text}`).join('\n')+'\n';
fs.writeFileSync(path.join(DIR,'REPORT.md'),md);console.log('wrote',path.join(DIR,'report.html'),'and REPORT.md');
