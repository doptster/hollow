// Builds <dir>/report.html (self-contained page with a chart) and <dir>/REPORT.md from the power-look evaluation
// (power.json from power.cjs), findings.json and stages.png (an in-game picture of the three stages).
// Usage: node tests/train/powerreport.cjs [--dir training/power]
const fs=require('fs'),path=require('path');const ai=process.argv.indexOf('--dir');const DIR=path.resolve(__dirname,'../..',ai>0?process.argv[ai+1]:'training/power');
const rd=f=>JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'));const A=rd('power.json'),F=rd('findings.json');
const img=fs.existsSync(path.join(DIR,'stages.png'))?'data:image/png;base64,'+fs.readFileSync(path.join(DIR,'stages.png')).toString('base64'):null;
const P=x=>Math.round(x*100)+'%',CI=c=>`${Math.round(c[0]*100)}–${Math.round(c[1]*100)}%`;const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const SAVES={fresh:'Fresh save',veteran:'Full workshop'},DIFFS={normal:'Normal',cursed:'Cursed'},PROF=['expert','average','casual'],ST=['Stage 1 · aura','Stage 2 · shards','Stage 3 · wings'];
const rows=[];for(const s in SAVES)for(const d in DIFFS)for(const p of PROF){const r=A.runs[s]&&A.runs[s][d]&&A.runs[s][d][p];if(r)rows.push({s,d,p,r})}
// chart: one group per save x difficulty x skill, three bars (stages 1-3) with 95% whiskers, ordinal blue ramp
const W=720,L=190,R=40,T=24,BH=9,GAP=2,GH=3*(BH+GAP)+12,SEC=26,secs=Object.keys(SAVES).length,H=T+rows.length*GH+secs*SEC+30,x=v=>L+v*(W-L-R);
let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of bot runs reaching each power-look stage, by save, difficulty and skill">`;
for(let v=0;v<=1.0001;v+=.25)svg+=`<line x1="${x(v)}" x2="${x(v)}" y1="${T-6}" y2="${H-26}" class="grid"/><text x="${x(v)}" y="${H-10}" class="lab" text-anchor="middle">${Math.round(v*100)}%</text>`;
let y=T,last=null;
rows.forEach(r=>{if(r.s!==last){last=r.s;svg+=`<text x="0" y="${y+14}" class="sec">${SAVES[r.s]}</text>`;y+=SEC}
 svg+=`<text x="${L-10}" y="${y+GH/2-4}" class="cat" text-anchor="end" dominant-baseline="middle">${DIFFS[r.d]} · ${r.p}</text>`;
 r.r.stages.forEach((st,i)=>{const yy=y+i*(BH+GAP),w=Math.max(0,x(st.rate)-x(0));
  const tip=`${SAVES[r.s]}, ${DIFFS[r.d]}, ${r.p}: ${ST[i]} reached in ${P(st.rate)} of runs (95% CI ${CI(st.ci95)})`+(st.medianFloor?`, median floor ${st.medianFloor}`:'');
  svg+=`<g class="hit" data-tip="${esc(tip)}"><rect x="${x(0)}" y="${yy-1}" width="${W-L-R}" height="${BH+2}" fill="transparent"/>`+
   (w>0?`<path class="s${i+1}" d="M${x(0)},${yy}h${Math.max(0,w-3)}a3,3 0 0 1 3,3v${BH-6}a3,3 0 0 1 -3,3h${-Math.max(0,w-3)}z"/>`:'')+
   `<line class="wh" x1="${x(st.ci95[0])}" x2="${x(st.ci95[1])}" y1="${yy+BH/2}" y2="${yy+BH/2}"/></g>`});
 const top=r.r.stages[2];svg+=`<text x="${x(Math.max(top.ci95[1],r.r.stages[0].ci95[1]))+6}" y="${y+BH/2}" class="val" dominant-baseline="middle">${P(r.r.stages[0].rate)}</text>`;
 y+=GH});
svg+=`<line x1="${x(0)}" x2="${x(0)}" y1="${T-6}" y2="${H-26}" class="axis"/></svg>`;
const fl=v=>v===null?'–':Number.isInteger(v)?v:v.toFixed(1);
const tr=rows.map(r=>`<tr><td>${SAVES[r.s]}</td><td>${DIFFS[r.d]}</td><td>${r.p}</td>`+r.r.stages.map(st=>`<td>${P(st.rate)} <small>${CI(st.ci95)} · floor ${fl(st.medianFloor)}</small></td>`).join('')+`<td>${P(r.r.won)}</td><td>${P(r.r.won2)}</td></tr>`).join('');
const g=(s,d,p)=>A.runs[s][d][p].stages;const fe=g('fresh','normal','expert'),ve=g('veteran','normal','expert');
const fnd=F.map(f=>`<li><b>${esc(f.title)}</b> ${esc(f.text)}</li>`).join('');
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HOLLOW: power looks report</title>
<meta name="claude:search" content="Report on how often the HOLLOW self-training bot reaches each power-look stage (soul aura, orbiting shards, ghost wings) that grows with total armour tiers, for a fresh save and a fully upgraded workshop, on Normal and Cursed difficulty and three player skill levels, with the median floor where each stage appears.">
<style>
.viz-root{color-scheme:light;--surface-1:#fff;--surface-2:#f4f4f2;--text-primary:#191919;--text-secondary:#666;--grid:#e4e4e4;--s1:#84b9f3;--s2:#257de0;--s3:#0f4a96}
@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#232323;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333;--s1:#1757ac;--s2:#338ced;--s3:#9dc8f7}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--surface-1:#191919;--surface-2:#232323;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#333;--s1:#1757ac;--s2:#338ced;--s3:#9dc8f7}
body{margin:0}.viz-root{background:var(--surface-1);color:var(--text-primary);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}
main{max-width:780px;margin:0 auto;padding:28px 20px 60px}h1{font-size:24px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px}p.sub{color:var(--text-secondary);margin:0 0 18px}
.tiles{display:flex;gap:12px;flex-wrap:wrap}.tile{background:var(--surface-2);border-radius:10px;padding:12px 16px;flex:1 1 160px}.tile b{display:block;font-size:26px}.tile span{color:var(--text-secondary);font-size:13px}
figure{margin:0}figure img{width:100%;height:auto;border-radius:10px;display:block;background:#16111f}figcaption{color:var(--text-secondary);font-size:13px;margin-top:6px}
svg{width:100%;height:auto;display:block}.grid{stroke:var(--grid)}.axis{stroke:var(--text-secondary)}.lab{fill:var(--text-secondary);font-size:11px}.cat{fill:var(--text-primary);font-size:12px}.sec{fill:var(--text-primary);font-size:13px;font-weight:700}.val{fill:var(--text-primary);font-size:11px;font-weight:600}
.s1{fill:var(--s1)}.s2{fill:var(--s2)}.s3{fill:var(--s3)}.wh{stroke:var(--text-secondary);stroke-width:1}.hit:hover path{opacity:.8}
.legend{display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--text-secondary);margin:6px 0}.legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--grid);vertical-align:top}th{color:var(--text-secondary);font-weight:600}small{color:var(--text-secondary);display:block}
#tip{position:fixed;pointer-events:none;background:var(--surface-2);color:var(--text-primary);border:1px solid var(--grid);border-radius:6px;padding:6px 9px;font-size:12px;display:none;max-width:260px}
li{margin-bottom:8px}</style></head><body><div class="viz-root"><main>
<h1>Power looks report</h1><p class="sub">How often the bot's runs reach each power-look stage, and on which floor. ${A.seeds} runs per row with the tuned bot policy (<code>${esc(A.policy)}</code>). The bot always goes deeper into Act II after Gary. Ranges are 95% confidence intervals.</p>
${img?`<figure><img src="${img}" alt="Four in-game heroes: Stage 1 with a soul aura, Stage 2 adding orbiting shards, and two at Stage 3 adding ghost wings."><figcaption>The three stages in the game. Stages unlock at 3, 6 and 10 total armour tiers (helm, chest, weapon and boots, out of 16), and allies share the hero's stage.</figcaption></figure>`:''}
<h2>At a glance (Normal, expert)</h2>
<div class="tiles"><div class="tile"><span>Stage 1, fresh save</span><b>${P(fe[0].rate)}</b><span>of runs${fe[0].medianFloor?`, median floor ${fl(fe[0].medianFloor)}`:''}</span></div><div class="tile"><span>Stage 3, fresh save</span><b>${P(fe[2].rate)}</b><span>of runs${fe[2].medianFloor?`, median floor ${fl(fe[2].medianFloor)}`:''}</span></div><div class="tile"><span>Stage 3, full workshop</span><b>${P(ve[2].rate)}</b><span>of runs${ve[2].medianFloor?`, median floor ${fl(ve[2].medianFloor)}`:''}</span></div></div>
<h2>Share of runs reaching each stage</h2><div class="legend"><span><i style="background:var(--s1)"></i>${ST[0]}</span><span><i style="background:var(--s2)"></i>${ST[1]}</span><span><i style="background:var(--s3)"></i>${ST[2]}</span></div>${svg}
<p class="sub">The label at the end of each group is the Stage 1 share. A full workshop means all four armour upgrades bought twice, so the suit starts at 8 tiers.</p>
<h2>Findings</h2><ul>${fnd}</ul>
<h2>All numbers</h2><div class="tw"><table><thead><tr><th>Save</th><th>Difficulty</th><th>Skill</th><th>${ST[0]}</th><th>${ST[1]}</th><th>${ST[2]}</th><th>Act I win</th><th>Act II clear</th></tr></thead><tbody>${tr}</tbody></table></div>
</main><div id="tip"></div></div><script>const t=document.getElementById('tip');document.querySelectorAll('.hit').forEach(g=>{g.addEventListener('mousemove',e=>{t.textContent=g.dataset.tip;t.style.display='block';t.style.left=Math.min(e.clientX+12,innerWidth-270)+'px';t.style.top=(e.clientY+12)+'px'});g.addEventListener('mouseleave',()=>t.style.display='none')})</script></body></html>`;
fs.writeFileSync(path.join(DIR,'report.html'),html);
const md=`# Power looks report\n\n${A.seeds} runs per row with \`${A.policy}\`; the bot always goes deeper after Gary. Each cell: share of runs reaching the stage (95% CI), median floor. Open [report.html](report.html) for the chart.\n\n| Save | Difficulty | Skill | ${ST.join(' | ')} | Act I win | Act II clear |\n|---|---|---|---|---|---|---|---|\n`+
 rows.map(r=>`| ${SAVES[r.s]} | ${DIFFS[r.d]} | ${r.p} | `+r.r.stages.map(st=>`${P(st.rate)} (${CI(st.ci95)}), floor ${fl(st.medianFloor)}`).join(' | ')+` | ${P(r.r.won)} | ${P(r.r.won2)} |`).join('\n')+
 `\n\n## Findings\n\n`+F.map(f=>`- **${f.title}** ${f.text}`).join('\n')+'\n';
fs.writeFileSync(path.join(DIR,'REPORT.md'),md);console.log('wrote',path.join(DIR,'report.html'),'and REPORT.md');
