import sys
s=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','index.html')).read()
def R(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
# separate save slot so the demo never touches real progress
R("localStorage.getItem('hollow')","localStorage.getItem('hollow-bot')")
R("localStorage.setItem('hollow',","localStorage.setItem('hollow-bot',")
R('<title>HOLLOW</title>','<title>HOLLOW: watch the bot</title>')
R('<header class="band"><h1>HOLLOW</h1><p>You are a cursed suit of armour. The adventurers who wear you are… temporary.</p></header>',
 '<header class="band"><h1>HOLLOW: bot demo</h1><p>This is the same kiting bot I use for balance tests, playing Normal live. It casts each skill the moment it is ready and a monster is close. Speed: <span id="spd"></span></p><p id="botlog" style="font-size:12px;color:#5fe3c0;min-height:1.2em"></p></header>')
# bot drives movement every tick, before the game's own update; speed multiplier repeats ticks
R("if(g&&!g.paused)update(dt);draw();","if(g&&!g.paused)for(let k=0;k<BOT.speed&&g&&!g.paused;k++){botTick();update(dt)}draw();botDraw();")
bot = r"""
const BOT={speed:1,vx:0,vy:0,why:'',runs:0,wins:0};
function botTick(){if(!g||g.mode!=='play'||!p.w){return}
 let vx=0,vy=0,threats=0,dodges=0;
 for(const e of g.en){const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<140){threats++;vx+=dx/d*(140-d);vy+=dy/d*(140-d)}}
 for(const s of g.shots){const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1;if(d<60){dodges++;vx+=-s.vy/60*40;vy+=s.vx/60*40}}
 vx+=(W/2-p.x)*.15;vy+=(330-p.y)*.15;const l=Math.hypot(vx,vy);
 BOT.vx=vx;BOT.vy=vy;
 if(l>1){joy.x=vx/l;joy.y=vy/l}else{joy.x=joy.y=0}
 BOT.why=threats?`running from ${threats} monster${threats>1?'s':''}`+(dodges?`, sidestepping ${dodges} shot${dodges>1?'s':''}`:''):dodges?`sidestepping ${dodges} shot${dodges>1?'s':''}`:'drifting back to the middle';
 if(g.ult>=100&&g.en.length>=3){wantUlt=true;botSay('Ultimate is full and 3+ monsters are up: firing it')}
 if(g.en.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<160))for(const i of [0,1])if(p.scd[i]<=0){wantSk[i]=true;botSay(`a monster is within 160: casting ${SK[p.w.cls][i].n}`)}}
function botDraw(){if(!g||g.mode!=='play'||!p.w)return;ctx.save();ctx.setTransform(S,0,0,S,0,0);
 ctx.strokeStyle='rgba(95,227,192,.35)';ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(p.x,p.y,140,0,7);ctx.stroke();ctx.setLineDash([]);
 const l=Math.hypot(BOT.vx,BOT.vy);if(l>1){const ax=p.x+BOT.vx/l*34,ay=p.y+BOT.vy/l*34;ctx.strokeStyle='#5fe3c0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(ax,ay);ctx.stroke();
  const a=Math.atan2(BOT.vy,BOT.vx);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax-9*Math.cos(a-.5),ay-9*Math.sin(a-.5));ctx.lineTo(ax-9*Math.cos(a+.5),ay-9*Math.sin(a+.5));ctx.fill()}
 ctx.fillStyle='rgba(16,10,21,.75)';ctx.fillRect(0,H-22,W,22);ctx.fillStyle='#5fe3c0';ctx.font='700 11px Nunito, sans-serif';ctx.textAlign='center';ctx.fillText('BOT: '+BOT.why,W/2,H-7);ctx.restore()}
let botLast='';function botSay(t){if(t===botLast)return;botLast=t;const el=document.getElementById('botlog');if(el)el.textContent='Bot: '+t}
// the bot also clicks through menus, a beat later so you can read them
setInterval(()=>{if(!ov.classList.contains('on'))return;const q=a=>[...ov.querySelectorAll(`[data-act="${a}"]:not([disabled])`)];
 const pick=q('pick');if(pick.length&&g.offers){const i=g.offers.findIndex(o=>o.k!=='heal');const b=pick[i<0?0:i];botSay(`picked "${g.offers[i<0?0:i].title}" (always the first non-heal card)`);return b.click()}
 for(const a of ['resume','doors','go','room','leave','shrine','restart','start']){const b=q(a);if(b.length){const c=a==='room'?b[Math.floor(Math.random()*b.length)]:b[0];
  if(a==='room')botSay('chose the '+c.querySelector('b').textContent+' door at random');
  if(a==='start'||a==='restart'){if(g&&g.mode==='won')BOT.wins++;if(g&&(g.mode==='won'||g.mode==='over'))BOT.runs++;botSay(BOT.runs?`starting a new run (${BOT.wins} wins in ${BOT.runs} runs so far)`:'starting a run on Normal')}
  return c.click()}}},2200);
(function(){const el=document.getElementById('spd');[1,2,4].forEach(n=>{const b=document.createElement('button');b.textContent=n+'×';b.className='btn alt';b.style.cssText='padding:2px 10px;margin:0 3px;font-size:12px';b.onclick=()=>{BOT.speed=n;[...el.children].forEach(x=>x.style.outline='');b.style.outline='2px solid #5fe3c0'};el.appendChild(b);if(n===1)b.style.outline='2px solid #5fe3c0'})})();
store.diff='normal';window.BOTS=()=>({mode:g&&g.mode,floor:g&&g.floor,lost:g&&g.lost.length,log:document.getElementById('botlog').textContent,runs:BOT.runs,wins:BOT.wins,en:g&&g.en.length,q:g&&g.spawnQ.length,room:g&&g.room,hp:p&&Math.round(p.hp),ov:ov.classList.contains('on'),ovt:ov.textContent.slice(0,80),door:g&&g.door,paused:g&&g.paused});
"""
R("requestAnimationFrame(frame);","requestAnimationFrame(frame);"+bot)
# never auto-pause the demo when the tab loses focus
R("document.addEventListener('visibilitychange',()=>{if(document.hidden","document.addEventListener('visibilitychange',()=>{if(false&&document.hidden")
open(sys.argv[1],'w').write(s)
