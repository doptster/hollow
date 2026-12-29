// Keyboard, mouse, the floating touch joystick and the on-screen buttons.
import {AC,music,musicOn,toggleMute} from './audio.js';
import {I,g,joy,keys,p} from './game.js';
import {$,H,W,cv,turned,view} from './state.js';
import {togglePause} from './ui.js';
addEventListener('keydown',e=>{const k=e.code,ae=document.activeElement;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&(ae===document.body||ae===cv))e.preventDefault();if(keys[k])return;keys[k]=true;if(k==='Space'||k==='KeyQ')I.wantUlt=true;if(k==='KeyE'||k==='Digit1')I.wantSk[0]=true;if(k==='KeyR'||k==='Digit2')I.wantSk[1]=true;if(k==='KeyF'||k==='Digit3')I.wantSk[2]=true;if(k==='KeyG'||k==='Digit4')I.wantLeap=true;if(k==='KeyJ')I.wantAtk=true;if(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyK')I.wantDash=true;if(k==='KeyM')toggleMute();if((k==='KeyP'||k==='Escape')&&g&&(g.mode==='play'||g.mode==='transfer'))togglePause()});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
let wasMusic=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){wasMusic=musicOn();music(false)}else if(wasMusic)music(true);if(import.meta.env.MODE!=='demo'&&document.hidden&&g&&!g.paused&&(g.mode==='play'||g.mode==='transfer'))togglePause()});
// iOS only lets a page play sound after a tap: wake the audio context on the first one
addEventListener('pointerdown',()=>{try{if(AC&&AC.state==='suspended')AC.resume()}catch(e){}},{capture:true});
cv.addEventListener('pointerdown',e=>{if(!g||g.mode!=='play'||e.pointerType==='touch')return;const[cx,cy]=cpos(e),[x,y]=view.on?view.ground(cx,cy):[cx+view.cam.x,cy+view.cam.y];p.face=Math.atan2(y-p.y,x-p.x);I.wantAtk=true;I.mouseHeld=true;cv.focus()});
addEventListener('pointerup',()=>{I.mouseHeld=false});
export const cpos=e=>{const r=cv.getBoundingClientRect();if(turned.on)return[(e.clientY-r.top)/r.height*W,(r.right-e.clientX)/r.width*H];return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!g||g.mode!=='play'&&g.mode!=='loose')return;e.preventDefault();const[x,y]=cpos(e);I.fj={id:e.pointerId,ox:x,oy:y,x,y};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!I.fj||e.pointerId!==I.fj.id)return;const[x,y]=cpos(e);let dx=x-I.fj.ox,dy=y-I.fj.oy;const l=Math.hypot(dx,dy),RJ=42;if(l>RJ){dx*=RJ/l;dy*=RJ/l}I.fj.x=I.fj.ox+dx;I.fj.y=I.fj.oy+dy;joy.x=dx/RJ;joy.y=dy/RJ});
export const fje=e=>{if(I.fj&&e.pointerId===I.fj.id){I.fj=null;joy.x=joy.y=0}};
cv.addEventListener('pointerup',fje);
cv.addEventListener('pointercancel',fje);
export const tA=$('#tA');
tA.addEventListener('pointerdown',e=>{e.preventDefault();I.wantUlt=true});
['pointerup','pointercancel','pointerleave'].forEach(t=>tA.addEventListener(t,()=>I.touchAtk=false));
$('#tD').addEventListener('pointerdown',e=>{e.preventDefault();I.wantDash=true});
$('#tL').addEventListener('pointerdown',e=>{e.preventDefault();I.wantLeap=true});
[0,1,2].forEach(i=>$('#tS'+(i+1)).addEventListener('pointerdown',e=>{e.preventDefault();I.wantSk[i]=true}));
document.getElementById('muteBtn').addEventListener('click',toggleMute);
// Any key or tap during a wearer's entrance skips to the end of it (pause keys and on-screen buttons excepted)
const skipEnt=e=>{if(!g||g.mode!=='transfer'||!g.tr||!g.tr.ent||g.paused)return;if(e.type==='keydown'&&['Escape','KeyP'].includes(e.code))return;if(e.target&&e.target.closest&&e.target.closest('button'))return;g.tr.ent.skip=true};
addEventListener('keydown',skipEnt,true);addEventListener('pointerdown',skipEnt,true);
