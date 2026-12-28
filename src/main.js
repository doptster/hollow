// Entry point: loads fonts and styles, boots the title screen and runs the frame loop.
import './fonts.css';
import './style.css';
import {updMute} from './audio.js';
import {installBot} from './bot.js';
import {CL,SK} from './data.js';
import {draw as draw2D} from './draw.js';
import {snap} from './clip.js';
import {gemIcon,icon} from './icons.js';
import {GEMS,gemAt,gemDoes,skillName} from './gems.js';
import {recharge} from './help.js';
import {skillsOf} from './swap.js';
import {blank,g,p,update} from './game.js';
import {installHooks} from './hooks.js';
import {tA} from './input.js';
import {installTester} from './tester.js';
import {registerSW} from './pwa.js';
import {$,H,S,W,cv,fit,store,view} from './state.js';
import {start} from './r3d/view.js';
import {readDare} from './dare.js';
import {guideTick,renderSide,showDare,showTitle,togglePause} from './ui.js';
updMute();
blank('title');
renderSide();
showTitle();
// Opened from a dare link: show it once the first frames are drawn (the portrait needs the view)
{const d=readDare(),go=()=>{const d=readDare();if(d){history.replaceState(null,'',location.pathname+location.search);if(!g||g.mode==='title')showDare(d)}};if(d)requestAnimationFrame(()=>requestAnimationFrame(go));addEventListener('hashchange',go)}
fit();
if(import.meta.env.MODE==='test')installHooks();
if(import.meta.env.MODE==='tester')installTester();
const BOT=import.meta.env.MODE==='demo'?installBot():null;
registerSW();
// The 3D view is the default; Settings > 3D graphics (or ?gfx=2d) goes back to the sprites, and so does a browser
// without WebGL. Test builds start in 2D because their checks count sprite frames.
let V3=null,V3bad=false;const forced=(/[?&]gfx=(2d|3d)/.exec(location.search)||[])[1];
if(forced)store.gfx=forced;
const want3D=()=>!V3bad&&(store.gfx||(import.meta.env.MODE==='test'?'2d':'3d'))==='3d';
function draw(now){if(want3D()){if(!V3)try{V3=start();if(import.meta.env.MODE!=='production')window.V3=V3}catch(e){console.warn('3D view unavailable, using 2D',e);V3bad=true}}
 const on=!!V3&&want3D();if(on!==view.on){view.on=on;cv.parentNode.classList.toggle('v3',on)}
 if(on)V3.frame(now);else draw2D()}
let last=performance.now();
const btnTxt={};
function setB(el,h){if(btnTxt[el.id]!==h){btnTxt[el.id]=h;el.innerHTML=h}}
// the buttons step back while the wearer fights underneath them
function underBtns(){const[x,y]=view.at?view.at(p.x,p.y):[p.x,p.y];return x>W-(SK[p.w.cls].length>2?176:160)&&y>H-172}
function updBtns(){const on=g&&(g.mode==='play'||g.mode==='transfer')&&p.w&&!g.paused;$('.tbtns').style.display=on?'':'none';$('#pauseBtn').style.display=g&&!BOT&&(g.mode==='play'||g.mode==='transfer')&&!g.paused?'':'none';$('.tbtns').classList.toggle('under',!!on&&underBtns());if(!on)return;const col0=CL[p.w.cls].col;
 const K3=skillsOf(p.w.cls);$('.tbtns').classList.toggle('three',K3.length>2);K3.forEach((S,i)=>{const el=$('#tS'+(i+1)),c=Math.max(0,p.scd[i]),pc=Math.min(100,Math.ceil(c/S.cd/recharge()*50)*2),gm=gemAt(i),nm=skillName(i),col=gm?GEMS[gm.id].col:col0;el.classList.toggle('cool',c>0);const bg=c>0?`conic-gradient(rgba(15,10,19,.82) ${pc}%, ${col}55 0)`:col;if(el.bg!==bg){el.bg=bg;el.style.background=bg;el.style.boxShadow=c>0?'':`0 0 12px ${col}99`}setB(el,icon(S.n)+(c>0?`<i class="cd">${Math.ceil(c)}</i>`:`<i class="k">${'ERF'[i]}</i>`)+(gm?`<b class="gb">${gemIcon(gm.id,GEMS[gm.id].col)}<i>${'I'.repeat(gm.lv)}</i></b>`:''));if(el.title!==nm){el.title=nm;el.setAttribute('aria-label',`${nm}: ${S.d}${gm?`. ${GEMS[gm.id].n} gem: ${gemDoes(p.w.cls,i,gm.id).d}`:''}`)}});
 tA.classList.toggle('ready',g.ult>=100);setB(tA,icon('ult')+(g.ulock>0?`<i class="cd">${Math.ceil(g.ulock)}</i>`:'<i class="k">Space</i>'));{const u=`Ultimate: ${CL[p.w.cls].u}`;if(tA.title!==u){tA.title=u;tA.setAttribute('aria-label',u)}}{const d=$('#tD');d.classList.toggle('off',!g.sp.rocket);setB(d,icon('dash')+'<i class="k">Shift</i>')}}
function frame(now){updBtns();const dt=Math.min(.05,(now-last)/1000);last=now;if(g&&!g.paused){const n=BOT?BOT.speed:1;for(let k=0;k<n&&!g.paused;k++){if(BOT)BOT.tick(dt);update(dt)}guideTick(dt)}draw(now);snap(view.on?V3.R.domElement:null);if(BOT)BOT.draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
$('#pauseBtn').addEventListener('click',()=>{if(g&&!g.paused&&(g.mode==='play'||g.mode==='transfer'))togglePause()});
