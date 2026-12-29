// Shared basics with no game dependencies: DOM handles, canvas size and scaling, random helpers, the save file.
export const SAVE_KEY=import.meta.env.MODE==='demo'?'hollow-bot':'hollow';
export const $=s=>document.querySelector(s);
// The field: upright (360×640) unless a run turns it sideways (Moving Day, src/wild.js). Everything reads these live.
const UP=[360,640,24,336,58,616],SIDE=[720,360,30,690,84,326];
export let[W,H,X0,X1,Y0,Y1]=UP,side=false;
// a floor bigger than the screen (src/big.js) has bounds of its own; null puts the usual ones back
export function setWorld(b){[X0,X1,Y0,Y1]=b||(side?SIDE:UP).slice(2)}
export const WL=24,TOP=58;// the drawn walls of the upright 2D room
export const onField=[];
export const cv=$('#cv'),ctx=cv.getContext('2d'),ov=$('#ov'),logEl=$('#log');
export let S=1;
// Set by the 3D view: turns a canvas point into a point on the arena floor (null in 2D, where they are the same).
export const view={ground:null,on:false,cam:{x:0,y:0}};// cam: where the 2D view has scrolled to on a big floor
export function setField(on){if(on===side)return;side=on;[W,H,X0,X1,Y0,Y1]=on?SIDE:UP;cv.parentNode.classList.toggle('wide',on);turn();fit();for(const f of onField)f()}
// A sideways run on a phone that stays upright (rotation locked) turns the whole page instead; once the phone turns by itself, it doesn't.
export const turned={on:false};
export function turn(){const on=side&&innerHeight>innerWidth&&innerWidth<620;turned.on=on;const c=document.documentElement.classList;c.toggle('turned',on);c.toggle('sideways',side);if(side)scrollTo(0,0)}
addEventListener('resize',()=>turn());
export function fit(){const d=Math.min(devicePixelRatio||1,2),w=cv.clientWidth||640;cv.width=Math.round(w*d);cv.height=Math.round(w*H/W*d);S=cv.width/W}
export const ro=new ResizeObserver(fit);
ro.observe(cv);
export const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export let store={best:0,mourned:0,wins:0,rust:0,diff:'normal',muted:false,manual:false,up:{}};
try{store=Object.assign(store,JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'))}catch(e){}
store.up=Object.assign({helm:0,chest:0,gaunt:0,boots:0,queue:0,cards:0,special:0,scrap:0},store.up);
// Saving goes through a small adapter: localStorage on the web; inside a native iOS/Android wrapper (Capacitor) it is
// mirrored to the native Preferences store too, because iOS may clear a web view's localStorage when space runs low.
const NP=()=>{try{return window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Preferences}catch(e){return null}};
export const hold={on:false};// the test panel stops saving once it has been used
export const save=()=>{if(hold.on)return;const j=JSON.stringify(store);try{localStorage.setItem(SAVE_KEY,j)}catch(e){}try{const P=NP();P&&P.set({key:SAVE_KEY,value:j})}catch(e){}};
// If localStorage came back empty but the native copy survived, restore from it (then reload so everything picks it up).
try{const P=NP();if(P&&!localStorage.getItem(SAVE_KEY))P.get({key:SAVE_KEY}).then(r=>{if(r&&r.value){localStorage.setItem(SAVE_KEY,r.value);location.reload()}})}catch(e){}
if(store.reduceMotion===undefined)try{store.reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){store.reduceMotion=false}
// Save codes: a copy of the save file as text, to back it up or move it to another device.
export const exportSave=()=>'HOLLOW1:'+btoa(unescape(encodeURIComponent(JSON.stringify(store))));
export function importSave(code){const m=/^HOLLOW1:([A-Za-z0-9+/=]+)$/.exec(String(code).trim());if(!m)return false;let d;try{d=JSON.parse(decodeURIComponent(escape(atob(m[1]))))}catch(e){return false}
 if(!d||typeof d!=='object'||typeof d.mourned!=='number'||!d.up)return false;for(const k of Object.keys(store))delete store[k];Object.assign(store,d);save();return true}
export const angd=(a,b)=>{let d=Math.abs(a-b)%(2*Math.PI);return d>Math.PI?2*Math.PI-d:d};
