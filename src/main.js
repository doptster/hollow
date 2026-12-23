// Entry point: loads fonts and styles, boots the title screen and runs the frame loop.
import './fonts.css';
import './style.css';
import {updMute} from './audio.js';
import {installBot} from './bot.js';
import {CL,SK} from './data.js';
import {draw} from './draw.js';
import {snap} from './clip.js';
import {icon} from './icons.js';
import {blank,g,p,update} from './game.js';
import {installHooks} from './hooks.js';
import {tA} from './input.js';
import {registerSW} from './pwa.js';
import {$,H,S,W,cv,fit,view} from './state.js';
import {pxOn} from './px/cast.js';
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
const BOT=import.meta.env.MODE==='demo'?installBot():null;
registerSW();
let last=performance.now();
const btnTxt={};
function setB(el,h){if(btnTxt[el.id]!==h){btnTxt[el.id]=h;el.innerHTML=h}}
// the buttons step back while the wearer fights underneath them
function underBtns(){const[x,y]=view.at?view.at(p.x,p.y):[p.x,p.y];return x>W-160&&y>H-172}
function updBtns(){const on=g&&(g.mode==='play'||g.mode==='transfer')&&p.w&&!g.paused;$('.tbtns').style.display=on?'':'none';$('#pauseBtn').style.display=g&&!BOT&&(g.mode==='play'||g.mode==='transfer')&&!g.paused?'':'none';$('.tbtns').classList.toggle('under',!!on&&underBtns());if(!on)return;const col=CL[p.w.cls].col;
 [0,1].forEach(i=>{const el=$('#tS'+(i+1)),S=SK[p.w.cls][i],c=Math.max(0,p.scd[i]),pc=c/S.cd*100;el.classList.toggle('cool',c>0);el.style.background=c>0?`conic-gradient(rgba(15,10,19,.82) ${pc}%, ${col}55 0)`:col;el.style.boxShadow=c>0?'':`0 0 12px ${col}99`;setB(el,icon(S.n)+(c>0?`<i class="cd">${Math.ceil(c)}</i>`:`<i class="k">${i?'R':'E'}</i>`));if(el.title!==S.n){el.title=S.n;el.setAttribute('aria-label',`${S.n}: ${S.d}`)}});
 tA.classList.toggle('ready',g.ult>=100);setB(tA,icon('ult')+(g.ulock>0?`<i class="cd">${Math.ceil(g.ulock)}</i>`:'<i class="k">Space</i>'));{const u=`Ultimate: ${CL[p.w.cls].u}`;if(tA.title!==u){tA.title=u;tA.setAttribute('aria-label',u)}}{const d=$('#tD');d.classList.toggle('off',!g.sp.rocket);setB(d,icon('dash')+'<i class="k">Shift</i>')}}
function frame(now){updBtns();const dt=Math.min(.05,(now-last)/1000);last=now;if(g&&!g.paused){const n=BOT?BOT.speed:1;for(let k=0;k<n&&!g.paused;k++){if(BOT)BOT.tick(dt);update(dt)}guideTick(dt)}{const on=pxOn();if(on!==view.on){view.on=on;cv.parentNode.classList.toggle('px',on)}}draw();snap();if(BOT)BOT.draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
$('#pauseBtn').addEventListener('click',()=>{if(g&&!g.paused&&(g.mode==='play'||g.mode==='transfer'))togglePause()});
