// Demo-only: a bot plays live with its reasoning drawn on screen. "Trained" uses the settings learned by
// tests/train/train.cjs (training/best-policy.json); "Simple" is the hand-written kiting bot (BASELINE).
// Only included in `npm run build:demo` (bot-demo.html).
import {equip,g,newRun,p} from './game.js';
import {CL,WEARERS} from './data.js';
import {renderSide} from './ui.js';
import {H,S,W,ctx,ov,store} from './state.js';
import {BASELINE,fightStep,menuStep} from './policy.js';
import trained from '../training/best-policy.json';
export function installBot(){
document.title='HOLLOW: watch the bot';
document.querySelector('header.band').innerHTML='<h1>HOLLOW: bot demo</h1><p>A bot playing Normal live. <b>Trained</b> uses the settings it taught itself over thousands of games; <b>Simple</b> is the hand-written kiting bot. Pick a class to watch only that class.</p><p class="botctl">Bot: <span id="pol"></span> Speed: <span id="spd"></span></p><p class="botctl">Class: <span id="cls"></span></p><p class="botctl" id="botlog" style="font-size:12px;color:#5fe3c0;min-height:1.2em"></p>';
{const st=document.createElement('style');st.textContent='header p.botctl{font-size:13px;max-width:none}header p.botctl button{margin:2px 3px!important}@media(max-width:700px){header p.botctl{display:block}}';document.head.appendChild(st)}
store.diff='normal';
const BOT={speed:1,P:{...BASELINE,...trained.params},name:'trained',last:{vx:0,vy:0,threats:0,dodges:0},runs:0,wins:0,cls:'random'};
const ROMAN=['','',' II',' III',' IV',' V',' VI',' VII',' VIII',' IX',' X',' XI',' XII'];
// lock the run that just started to one class: every wearer (queue, shop hires, shrine recruits) becomes a numbered copy of that class's wearer
function lockClass(){if(BOT.cls==='random'||!g||!p.w)return;const base=WEARERS.find(w=>w.cls===BOT.cls);let k=1;const copy=()=>{const w={...base,n:base.n+(ROMAN[k]??' '+k)};k++;return w};
 equip(copy());g.queue=g.queue.map(copy);g.pool=g.pool.map(copy);renderSide()}
const asCls=()=>BOT.cls==='random'?'':' as '+CL[BOT.cls].n;
let said='';const say=t=>{if(t===said)return;said=t;const el=document.getElementById('botlog');if(el)el.textContent='Bot: '+t};
function tick(){if(!g||g.mode!=='play'||!p.w)return;const r=fightStep(BOT.P);BOT.last=r;
 if(r.ult)say('ultimate is full and enough monsters are up: firing it');else if(r.cast)say(`casting ${r.cast}`)}
function draw(){if(!g||g.mode!=='play'||!p.w)return;const r=BOT.last,P=BOT.P,c=p.w.cls;ctx.save();ctx.setTransform(S,0,0,S,0,0);
 ctx.strokeStyle='rgba(95,227,192,.35)';ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(p.x,p.y,P[c+'.danger'],0,7);ctx.stroke();ctx.setLineDash([]);
 const l=Math.hypot(r.vx,r.vy);if(l>1){const ax=p.x+r.vx/l*34,ay=p.y+r.vy/l*34;ctx.strokeStyle=ctx.fillStyle='#5fe3c0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(ax,ay);ctx.stroke();
  const a=Math.atan2(r.vy,r.vx);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax-9*Math.cos(a-.5),ay-9*Math.sin(a-.5));ctx.lineTo(ax-9*Math.cos(a+.5),ay-9*Math.sin(a+.5));ctx.fill()}
 const why=r.threats?`backing off from ${r.threats} monster${r.threats>1?'s':''}`+(r.dodges?`, sidestepping ${r.dodges} shot${r.dodges>1?'s':''}`:''):r.dodges?`sidestepping ${r.dodges} shot${r.dodges>1?'s':''}`:'moving into position';
 ctx.fillStyle='rgba(16,10,21,.75)';ctx.fillRect(0,H-22,W,22);ctx.fillStyle='#5fe3c0';ctx.font='700 11px Nunito, sans-serif';ctx.textAlign='center';ctx.fillText(`${BOT.name.toUpperCase()} BOT: ${why}`,W/2,H-7);ctx.restore()}
// menus are clicked a beat later so you can read them
setInterval(()=>{if(!ov.classList.contains('on'))return;
 const start=ov.querySelector('[data-act="start"],[data-act="restart"]');
 if(start&&(!g||g.mode==='title'||g.mode==='over'||g.mode==='won')){if(g&&g.mode==='won')BOT.wins++;if(g&&(g.mode==='won'||g.mode==='over'))BOT.runs++;say(BOT.runs?`starting a new run${asCls()} (${BOT.wins} wins in ${BOT.runs} runs${asCls()} so far)`:`starting a run on Normal${asCls()}`);start.click();lockClass();return}
 const m=menuStep(BOT.P);if(m&&m.why)say(m.why)},2200);
const group=(id,opts,cur,set)=>{const el=document.getElementById(id);opts.forEach(([label,v])=>{const b=document.createElement('button');b.textContent=label;b.className='btn alt';b.style.cssText='padding:2px 10px;margin:0 3px;font-size:12px';
 b.onclick=()=>{set(v);[...el.children].forEach(x=>x.style.outline='');b.style.outline='2px solid #5fe3c0'};el.appendChild(b);if(v===cur)b.style.outline='2px solid #5fe3c0'})};
group('pol',[['Trained','trained'],['Simple','simple']],'trained',v=>{BOT.name=v;BOT.P=v==='trained'?{...BASELINE,...trained.params}:{...BASELINE}});
group('cls',[['Random','random'],...Object.keys(CL).map(k=>[CL[k].n,k])],'random',v=>{BOT.cls=v;BOT.runs=BOT.wins=0;
 if(g&&g.mode!=='title'){newRun();lockClass();say(`switched: starting a new run${asCls()||' with random wearers'}`)}});
group('spd',[['1×',1],['2×',2],['4×',4]],1,v=>BOT.speed=v);
window.BOTS=()=>({mode:g&&g.mode,floor:g&&g.floor,lost:g&&g.lost.length,log:document.getElementById('botlog').textContent,runs:BOT.runs,wins:BOT.wins,bot:BOT.name,cls:BOT.cls,wearer:p&&p.w&&p.w.cls,queue:g&&g.queue?g.queue.map(w=>w.cls):[]});
return {get speed(){return BOT.speed},tick,draw}}
