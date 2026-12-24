// Test panel: change the wearer mid-fight, jump to a floor, and watch the frame rate. Only in `npm run build:tester`.
import {CL,EXTRA,WEARERS} from './data.js';
import {equip,g,maxHp,p,startFloor} from './game.js';
import {$,cv,hold,view} from './state.js';
import {hide,renderSide,startRun} from './ui.js';
const ALL=WEARERS.concat(EXTRA),CLS=Object.keys(CL),LIST=[...ALL].sort((a,b)=>CLS.indexOf(a.cls)-CLS.indexOf(b.cls)),FL=['1','2','3','4','5 Gary','6','7','8','9 Landlord'];
const opt={safe:false,arm:false,fps:true},pics={};let open=false,was=false,next=null,arm0=null,shown=0;
const CSS=`#tstB{position:absolute;right:6px;top:118px;z-index:70;min-height:44px;padding:0 12px;border-radius:22px;border:2px solid rgba(255,255,255,.3);background:rgba(20,14,25,.82);color:#5fe3c0;font:800 14px Nunito,sans-serif;cursor:pointer}.ov.on~#tstB{top:6px}
#tstF{position:absolute;left:8px;top:124px;z-index:2;pointer-events:none;font:800 13px/1.3 Nunito,sans-serif;color:#fff;background:rgba(20,14,25,.6);border-radius:8px;padding:4px 8px}
#tst{position:absolute;inset:0;z-index:80;overflow-y:auto;-webkit-overflow-scrolling:touch;background:rgba(20,14,25,.97);color:#f7efe3;padding:12px;font:700 14px/1.35 Nunito,sans-serif;text-align:left}#tst[hidden],#tstF[hidden],#tstB[hidden]{display:none}
#tst header{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-12px;background:#140e19;margin:-12px -12px 8px;padding:10px 12px;z-index:1}#tst h2{margin:0;font:900 20px/1.2 Nunito,sans-serif;color:#f7efe3}#tst h3{margin:16px 0 8px;font:900 16px/1.2 Nunito,sans-serif;color:#f7efe3}
#tst button{font:800 14px/1.2 Nunito,sans-serif;color:#f7efe3;background:#2a1c40;border:2px solid #4b3a66;border-radius:12px;min-height:44px;padding:6px 10px;cursor:pointer}#tst button[aria-pressed=true]{border-color:#5fe3c0;background:#1d3a38}#tst button:focus-visible,#tstB:focus-visible{outline:3px solid #5fe3c0;outline-offset:2px}
#tst .w{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#tst .w button{padding:4px 4px 8px;text-align:center}#tst .w img,#tst .w i{display:block;width:100%;aspect-ratio:1;border-radius:9px;margin-bottom:5px;background:#1d1430}#tst .w small{display:block;font:700 13px/1.2 Nunito,sans-serif;color:#c3b4d4}
#tst .r{display:flex;flex-wrap:wrap;gap:8px}#tst p{margin:12px 0 0;font-size:13px;color:#c3b4d4}`;
const wear=w=>{hold.on=true;const run=g.mode!=='title'&&g.mode!=='over'&&!g.ended;
 if(!run){startRun();g.first=false;begin(w)}
 else if(g.mode==='choose'){if(g.tr){g.tr.nw=w;g.tr.pick=false;g.mode='transfer';hide();renderSide()}else begin(w)}
 else if(g.mode==='play'&&p.w)equip(w);else next=w};// in a shop or while the armour changes hands: as soon as play goes on
const begin=w=>{hide();g.mode='play';equip(w);startFloor()};
const go=n=>{hold.on=true;if(g.mode==='title'||g.mode==='over'||g.ended){startRun();g.first=false}const w=next||p.w||(g.tr&&g.tr.nw)||g.queue[0];next=null;hide();g.tr=null;g.floor=n;g.act2=n>4;g.room='fight';g.mode='play';equip(w);startFloor()};
const html=()=>`<header><h2>Test panel</h2><button data-x="close">Close</button></header><div class="w">${LIST.map(w=>`<button data-w="${ALL.indexOf(w)}" aria-pressed="${w===(next||p.w)}">${pics[w.n]?`<img src="${pics[w.n]}" alt="">`:'<i></i>'}${w.n}<small>${CL[w.cls].n}</small></button>`).join('')}</div>
<h3>Go to floor</h3><div class="r">${FL.map((f,i)=>`<button data-f="${i}">${f}</button>`).join('')}</div>
<h3>Options</h3><div class="r">${[['safe','Never die'],['arm','Best armour'],['fps','Show frame rate']].map(([k,n])=>`<button data-o="${k}" aria-pressed="${opt[k]}">${n}</button>`).join('')}</div>
<p>Once you switch character, change floor or turn on an option that helps you, nothing more is saved until you reload the page.</p>`;
export function installTester(){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const stage=cv.parentNode,add=(t,id)=>{const e=document.createElement(t);e.id=id;stage.append(e);return e};
 const B=add('button','tstB'),F=add('div','tstF'),D=add('div','tst');B.textContent='Switch';B.setAttribute('aria-label','Switch character and other test tools');D.hidden=true;D.setAttribute('role','dialog');D.setAttribute('aria-label','Test panel');
 const close=()=>{open=false;D.hidden=true;if(!$('#ov').classList.contains('on')||!was)g.paused=was;cv.focus()};
 const show=()=>{was=g.paused;open=true;g.paused=true;D.innerHTML=html();D.hidden=false;D.scrollTop=0};
 B.onclick=show;
 D.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.w||d.f){was=false;close();g.paused=false;if(d.w)wear(ALL[+d.w]);else go(+d.f);return}
  if(d.o){opt[d.o]=!opt[d.o];if(d.o!=='fps')hold.on=true;if(d.o==='arm'&&!opt.arm&&arm0){Object.assign(g.arm,arm0);arm0=null}b.setAttribute('aria-pressed',opt[d.o]);return}
  close()};
 addEventListener('keydown',e=>{if(open&&e.code==='Escape'){e.stopImmediatePropagation();close()}},true);
 let t0=performance.now(),last=t0,n=0,slow=0,G=null;
 const tick=t=>{requestAnimationFrame(tick);n++;slow=Math.max(slow,t-last);last=t;if(t-t0>=1000){const V=window.V3,q=V&&view.on?', '+['low','medium','high'][V.tier]+' detail':'';F.innerHTML=`${Math.round(n*1000/(t-t0))} frames a second${q}<br>slowest frame ${Math.round(slow)} ms`;t0=t;n=slow=0}
  B.hidden=open;F.hidden=!opt.fps||open;if(G!==g){G=g;arm0=null}
  if(open){g.paused=true;if(view.on&&view.portrait&&shown<LIST.length){const w=LIST[shown++];try{pics[w.n]=view.portrait(w)}catch(e){}const i=D.querySelector(`[data-w="${ALL.indexOf(w)}"] i`);if(i&&pics[w.n]){const m=new Image;m.alt='';m.src=pics[w.n];i.replaceWith(m)}}return}
  if(next&&g.mode==='play'&&p.w){const w=next;next=null;equip(w)}
  if(opt.arm&&g.arm&&p.w&&!arm0){arm0={...g.arm};for(const k in g.arm)g.arm[k]=4;p.hp=maxHp()}
  if(opt.safe&&p.w&&g.mode==='play')p.hp=maxHp()};requestAnimationFrame(tick)}
