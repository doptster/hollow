// Entry point: loads fonts and styles, boots the title screen and runs the frame loop.
import './fonts.css';
import './style.css';
import {updMute} from './audio.js';
import {installBot} from './bot.js';
import {CL,SK} from './data.js';
import {draw} from './draw.js';
import {blank,g,p,update} from './game.js';
import {installHooks} from './hooks.js';
import {tA} from './input.js';
import {registerSW} from './pwa.js';
import {$,S,fit} from './state.js';
import {renderSide,showTitle} from './ui.js';
updMute();
blank('title');
renderSide();
showTitle();
fit();
if(import.meta.env.MODE==='test')installHooks();
const BOT=import.meta.env.MODE==='demo'?installBot():null;
registerSW();
let last=performance.now();
const btnTxt={};
function setB(el,h){if(btnTxt[el.id]!==h){btnTxt[el.id]=h;el.innerHTML=h}}
function updBtns(){const on=g&&(g.mode==='play'||g.mode==='transfer')&&p.w;$('.tbtns').style.display=on?'':'none';if(!on)return;const col=CL[p.w.cls].col;
 [0,1].forEach(i=>{const el=$('#tS'+(i+1)),S=SK[p.w.cls][i],c=Math.max(0,p.scd[i]),pc=c/S.cd*100;el.classList.toggle('cool',c>0);el.style.background=c>0?`conic-gradient(rgba(15,10,19,.82) ${pc}%, ${col}55 0)`:col;el.style.boxShadow=c>0?'':`0 0 12px ${col}99`;setB(el,`${S.n.split(' ').slice(-1)[0]}${c>0?`<i>${Math.ceil(c)}s</i>`:`<i class="k">${i?'R':'E'}</i>`}`)});
 tA.classList.toggle('ready',g.ult>=100);setB(tA,g.ulock>0?`Ult<i style="display:block">${Math.ceil(g.ulock)}s</i>`:`Ult<i class="k">Space</i>`);$('#tD').classList.toggle('off',!g.sp.rocket)}
function frame(now){updBtns();const dt=Math.min(.05,(now-last)/1000);last=now;if(g&&!g.paused){const n=BOT?BOT.speed:1;for(let k=0;k<n&&!g.paused;k++){if(BOT)BOT.tick();update(dt)}}draw();if(BOT)BOT.draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
