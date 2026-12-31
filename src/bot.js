// Demo-only: pick a class and watch a bot play it live. "Trained" uses the settings learned by
// tests/train/train.cjs as an average human (training/tuned/best-policy.json); "Plays like" picks the human
// limits it plays under (src/policy.js HUMAN); "Simple" is the hand-written kiting bot (BASELINE).
// Only included in `npm run build:demo` (bot-demo.html).
import {equip,g,newRun,p} from './game.js';
import {CL,PROMO,WEARERS,floorAt} from './data.js';
import {emblemURL} from './draw.js';
import {FUN} from './fun.js';
import {renderSide,showChoose} from './ui.js';
import {S,ctx,cv,ov,store,view} from './state.js';
import {BASELINE,humanStep,makeHuman,menuStep} from './policy.js';
import trained from '../training/tuned/best-policy.json';
const CSS=`header.band{display:none}.play.band{padding-top:14px!important}
#watch{margin:0 0 4px}#watch summary{cursor:pointer;font-size:13px;color:var(--dim);padding:6px 0;width:max-content}#watch h1{font:700 26px/1.1 'Pixelify Sans',monospace;color:var(--teal);margin:0}#watch p{margin:4px 0 8px;color:var(--dim);font-size:14px}
.faces{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.faces button{background:var(--panel);border:2px solid var(--line);border-radius:10px;padding:3px 3px 4px;color:var(--ink);font:700 10.5px Nunito,sans-serif;cursor:pointer;min-width:0;overflow:hidden;white-space:nowrap}
.faces i{position:relative;display:grid;place-items:center;aspect-ratio:1;border-radius:7px;background:#120c17;margin-bottom:3px;font:700 26px 'Pixelify Sans',monospace;color:var(--teal);overflow:hidden}.faces img{position:absolute;inset:0;margin:auto;width:100%;height:100%;object-fit:cover;display:block}.faces img.em{width:50%;height:50%;object-fit:contain;image-rendering:pixelated}
#watch button[aria-pressed=true]{border-color:var(--teal);box-shadow:0 0 0 1px var(--teal)}#watch button:focus-visible{outline:2px solid #fff;outline-offset:1px}
.wrow{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;align-items:center;font-size:13px;color:var(--dim)}.wrow>span{display:inline-flex;gap:4px;align-items:center}.wrow button{background:var(--panel);border:2px solid var(--line);border-radius:8px;color:var(--ink);font:700 13px Nunito,sans-serif;min-height:34px;padding:2px 10px;cursor:pointer}
#watch .now{margin:8px 0 0;min-height:2.7em;line-height:1.35;color:var(--ink)}#watch .now span{color:var(--teal)}#watch .now small{display:block;color:var(--dim);font-size:12px}
.stage{width:min(520px,calc((100vh - 40px)*.5625))!important}.stage.wide{width:100%!important}@media(min-width:881px){.play{grid-template-columns:minmax(0,1fr) 340px!important}}@media(max-width:880px){#watch{max-width:640px;margin:0 auto 8px}}.ov{position:absolute!important;z-index:2!important}.tbtns{pointer-events:none}
@media(max-width:700px){.play.band{padding-top:6px!important}.logo,#watch p.in{display:none}#watch h1{font-size:20px;margin-bottom:5px}.faces{gap:4px}.faces button{padding:2px 2px 3px}.faces i{aspect-ratio:1.7;margin-bottom:1px}.faces img{object-position:50% 62%}.wrow{margin-top:5px}#watch .now{margin-top:3px;min-height:1.35em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#watch{margin-bottom:5px}.stage{width:max(290px,min(100%,calc((100vh - 268px)*.5625)))!important;width:max(290px,min(100%,calc((100dvh - 268px)*.5625)))!important;min-width:0;border-width:3px}}
html.turned #watch{display:none}`;
export function installBot(){
document.title='HOLLOW: watch the bot';{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
const box=document.createElement('div');box.id='watch';box.innerHTML='<h1>Watch the bot play</h1><p class="in">Pick a class and it starts a new run. After beating Gary it goes on into Act II.</p><div class="faces" id="cls"></div><div class="wrow"><span id="spd">Speed</span><span id="rooms">Rooms</span></div><details><summary>How well it plays</summary><div class="wrow" style="margin-top:0"><span id="hum"></span><span id="pol">Settings</span></div></details><p class="now" aria-live="off"><span id="who1"></span> <b id="why" style="font-weight:600"></b><small id="tally"></small></p>';
// next to the game when there is room for it, above it on a phone
{const wide=matchMedia('(min-width:881px)'),put=()=>wide.matches?document.querySelector('aside.side').prepend(box):document.querySelector('.stage').before(box);put();wide.addEventListener('change',put)}const $=id=>document.getElementById(id);
cv.focus=()=>{};// the game takes the focus at every floor, which would scroll the class buttons away
const TOYS_ON={room:1,beast:1,big:1,toys:1};store.wild=TOYS_ON;store.diff='normal';if(matchMedia('(max-width:700px)').matches)FUN.ride=0;// the sideways ride would turn the whole page on a phone
const BOT={speed:1,P:{...BASELINE,...trained.params},name:'trained',last:{vx:0,vy:0,threats:0,dodges:0},runs:0,wins:0,land:0,cls:'random',human:'average',H:makeHuman('average',Date.now())};
const ROMAN=['','',' II',' III',' IV',' V',' VI',' VII',' VIII',' IX',' X',' XI',' XII'];
// lock the run that just started to one class: every wearer (queue, shop hires, shrine recruits) becomes a numbered copy of that class's wearer
function lockClass(){if(BOT.cls==='random'||!g||g.mode==='title')return;const base=WEARERS.find(w=>w.cls===BOT.cls);let k=1;const copy=()=>{const w={...base,n:base.n+(ROMAN[k]??' '+k)};k++;return w};
 if(p.w)equip(copy());g.queue=g.queue.map(copy);g.pool=g.pool.map(copy);renderSide();if(g.mode==='choose')showChoose()}
const text=(id,t)=>{const el=$(id);if(el.textContent!==t)el.textContent=t};
const AIM={lever:'runs for the lever, they stand on the trap',lamp:'runs for the rope, they stand under the chandelier',cart:'runs for the mine cart',keg:'lines up a keg to kick at the crowd'};
let why='',hold=0;const say=(t,s=1.6)=>{why=t;hold=performance.now()+s*1000;text('why',t)};
function tally(){text('tally',BOT.runs?`${BOT.runs} run${BOT.runs>1?'s':''} finished · beat Gary ${BOT.wins}× · beat the Landlord ${BOT.land}×`:'')}
function tick(dt=1/60){if(!g||g.mode!=='play'||!p.w)return;const r=humanStep(BOT.P,BOT.human==='perfect'?null:BOT.H,dt);BOT.last=r;
 if(BOT.H.state==='looked away'&&BOT.human!=='perfect')say('looked away for a moment',.6);else if(r.toy&&AIM[r.toy])say(AIM[r.toy],.5);else if(r.ult&&!p.w.beast)say(`uses the ultimate, ${CL[p.w.cls].u}`,2.2);else if(r.cast)say(p.w.beast?`uses the ${p.w.n.toLowerCase()}'s own trick`:`casts ${r.cast}`)}
let at=0;function draw(){const now=performance.now();if(now-at>200&&g){at=now;const w=p&&p.w;text('who1',w&&g.mode!=='title'?`${w.beast?'Inside a '+w.n.toLowerCase():w.n+', '+CL[w.cls].n}, floor ${g.floor+1}${floorAt(g.floor).boss?' (boss)':''}:`:'');
  if(now>hold){const r=BOT.last;text('why',!BOT.speed?'paused':g.mode!=='play'?why:r.threats?`backs off from ${r.threats} monster${r.threats>1?'s':''}`:r.dodges?`sidesteps ${r.dodges} shot${r.dodges>1?'s':''}`:g.en.length?'moves in to attack':'looks for the way on')}}
 if(!g||g.mode!=='play'||!p.w)return;const r=BOT.last,l=Math.hypot(r.vx,r.vy);if(l<=1)return;
 // where it wants to go, as an arrow at its feet; in 3D and on a big floor the picture is not the floor plan
 const on=(x,y)=>view.on&&view.at?view.at(x,y):[x-view.cam.x,y-view.cam.y],[x0,y0]=on(p.x+r.vx/l*16,p.y+r.vy/l*16),[x1,y1]=on(p.x+r.vx/l*44,p.y+r.vy/l*44),a=Math.atan2(y1-y0,x1-x0);ctx.save();ctx.setTransform(S,0,0,S,0,0);ctx.globalAlpha=.75;ctx.strokeStyle=ctx.fillStyle='#5fe3c0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.beginPath();ctx.moveTo(x1+5*Math.cos(a),y1+5*Math.sin(a));ctx.lineTo(x1-7*Math.cos(a-.7),y1-7*Math.sin(a-.7));ctx.lineTo(x1-7*Math.cos(a+.7),y1-7*Math.sin(a+.7));ctx.fill();ctx.restore()}
// menus are clicked a beat later so you can read them; faster at 2× and 4×
function menus(){setTimeout(menus,(g&&g.mode!=='title'?2000:900)/Math.max(1,BOT.speed));if(!BOT.speed||!ov.classList.contains('on'))return;
 const deep=ov.querySelector('[data-act="act2"]');
 if(deep&&g&&g.mode==='won'){BOT.wins++;tally();say('beat Gary and goes deeper, into Act II',3);deep.click();return}
 const start=ov.querySelector('[data-act="start"],[data-act="restart"]');
 if(start&&(!g||g.mode==='title'||g.mode==='over'||g.mode==='won')){if(g&&g.mode==='won'&&!g.act2)BOT.wins++;if(g&&g.mode==='won'&&g.act2)BOT.land++;if(g&&(g.mode==='won'||g.mode==='over'))BOT.runs++;tally();say('starts a new run');start.click();lockClass();return}
 const m=menuStep(BOT.P,Math.random,BOT.human==='perfect'?null:BOT.H);if(m&&m.why)say(m.key&&m.key.startsWith('promo:')&&p.w?'was promoted to '+(Object.values(PROMO).flat().find(o=>o.id===m.key.slice(6))||{n:'something'}).n:m.why,2.4)}
setTimeout(menus,900);
const press=(el,b)=>[...el.querySelectorAll('button')].forEach(x=>x.setAttribute('aria-pressed',x===b));
const group=(id,opts,cur,set)=>{const el=$(id);opts.forEach(([label,v,aria])=>{const b=document.createElement('button');b.type='button';b.innerHTML=label;if(aria)b.setAttribute('aria-label',aria);b.dataset[id]=v;b.setAttribute('aria-pressed',v===cur);b.onclick=()=>{set(v);press(el,b)};el.appendChild(b)})};
group('cls',[['<i>?</i>Surprise','random','Surprise me: random classes'],...Object.keys(CL).map(k=>[`<i><img class="em" src="${emblemURL(k)}" alt=""></i>${k==='necro'?'Necro':CL[k].n}`,k,CL[k].n])],'random',v=>{BOT.cls=v;BOT.runs=BOT.wins=BOT.land=0;tally();
 if(!BOT.speed){BOT.speed=1;press($('spd'),$('spd').querySelector('[data-spd="1"]'))}newRun();lockClass();say('starts a new run')});
// the new things to use in a room (src/toys.js), which the bot goes for on purpose
group('rooms',[['Today',0],['New toys',1]],1,v=>{store.wild=v?TOYS_ON:null;newRun();lockClass();say('starts a new run')});
group('spd',[['❚❚',0,'Pause'],['1×',1],['2×',2],['4×',4]],1,v=>{BOT.speed=v;hold=0});
group('hum',[['Beginner','casual'],['Average','average'],['Expert','expert'],['Perfect','perfect']],'average',v=>{BOT.human=v;BOT.H=makeHuman(v,Date.now())});
group('pol',[['Trained','trained'],['Simple','simple']],'trained',v=>{BOT.name=v;BOT.P=v==='trained'?{...BASELINE,...trained.params}:{...BASELINE}});
// the faces come from the 3D view, one per beat so the game keeps running smoothly; without 3D the class emblems stay
{const left=Object.keys(CL),face=()=>{if(!left.length)return;if(view.on&&view.portrait){const k=left.shift(),u=view.portrait(WEARERS.find(w=>w.cls===k));if(u){const i=new Image;i.alt='';i.src=u;box.querySelector(`[data-cls="${k}"] i`).replaceChildren(i)}}setTimeout(face,120)};setTimeout(face,500)}
window.BOTS=()=>({mode:g&&g.mode,floor:g&&g.floor,lost:g&&g.lost.length,log:$('who1').textContent+' '+$('why').textContent,runs:BOT.runs,wins:BOT.wins,bot:BOT.name,human:BOT.human,cls:BOT.cls,wearer:p&&p.w&&(p.w.beast?'beast':p.w.cls),queue:g&&g.queue?g.queue.map(w=>w.cls):[]});
return {get speed(){return BOT.speed},tick,draw}}
