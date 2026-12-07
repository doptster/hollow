// Shared basics with no game dependencies: DOM handles, canvas size and scaling, random helpers, the save file.
export const SAVE_KEY=import.meta.env.MODE==='demo'?'hollow-bot':'hollow';
export const $=s=>document.querySelector(s);
export const W=360,H=640,WL=24,TOP=58,X0=WL,X1=W-WL,Y0=TOP,Y1=H-WL;
export const cv=$('#cv'),ctx=cv.getContext('2d'),ov=$('#ov'),logEl=$('#log');
export let S=1;
export function fit(){const d=Math.min(devicePixelRatio||1,2),w=cv.clientWidth||640;cv.width=Math.round(w*d);cv.height=Math.round(w*H/W*d);S=cv.width/W}
export const ro=new ResizeObserver(fit);
ro.observe(cv);
export const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export let store={best:0,mourned:0,wins:0,rust:0,diff:'normal',muted:false,manual:false,up:{}};
try{store=Object.assign(store,JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'))}catch(e){}
store.up=Object.assign({helm:0,chest:0,gaunt:0,boots:0,queue:0,cards:0,special:0,scrap:0},store.up);
export const save=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(store))}catch(e){}};
export const angd=(a,b)=>{let d=Math.abs(a-b)%(2*Math.PI);return d>Math.PI?2*Math.PI-d:d};
