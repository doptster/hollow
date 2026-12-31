// Test panel: change the wearer mid-fight, jump to a floor, and watch the frame rate. Only in `npm run build:tester`.
import {CL,EXTRA,PROMO,SK,WEARERS} from './data.js';
import {equip,g,maxHp,p,startFloor} from './game.js';
import {GEMS,GEM_IDS,PATHS,gemDoes,reactOf} from './gems.js';
import {gemIcon} from './icons.js';
import {open as free,sees} from './big.js';
import {railAt} from './toys.js';
import {FUN,NAMES,setTwist} from './fun.js';
import {HELP,HELP_IDS,works} from './help.js';
import {ALT} from './swap.js';
import {$,cv,hold,ov,store,view} from './state.js';
import {hide,renderSide,startRun} from './ui.js';
const ALL=WEARERS.concat(EXTRA),CLS=Object.keys(CL),LIST=[...ALL].sort((a,b)=>CLS.indexOf(a.cls)-CLS.indexOf(b.cls)),FL=['1','2','3','4','5 Gary','6','7','8','9 Landlord'];
const opt={safe:false,arm:false,fps:true},pics={};const pro={};let gems=null,sup=null,alt=null,open=false,was=false,next=null,arm0=null,shown=0;
const CSS=`#tstB{position:absolute;right:6px;top:68px;z-index:70;min-height:44px;padding:0 12px;border-radius:22px;border:2px solid rgba(255,255,255,.3);background:rgba(20,14,25,.82);color:#5fe3c0;font:800 14px Nunito,sans-serif;cursor:pointer}.ov.on~#tstB{top:6px;right:16px}
#tstF{position:absolute;left:6px;bottom:6px;z-index:2;pointer-events:none;font:800 13px/1.3 Nunito,sans-serif;color:#fff;background:rgba(20,14,25,.6);border-radius:8px;padding:4px 8px}
#tst{position:absolute;inset:0;z-index:80;overflow-y:auto;-webkit-overflow-scrolling:touch;background:rgba(20,14,25,.97);color:#f7efe3;padding:12px;font:700 14px/1.35 Nunito,sans-serif;text-align:left}#tst[hidden],#tstF[hidden],#tstB[hidden]{display:none}
#tst header{display:flex;justify-content:space-between;align-items:center;position:sticky;top:-12px;background:#140e19;margin:-12px -12px 8px;padding:10px 12px;z-index:1}#tst h2{margin:0;font:900 20px/1.2 Nunito,sans-serif;color:#f7efe3}#tst h3{margin:16px 0 8px;font:900 16px/1.2 Nunito,sans-serif;color:#f7efe3}
#tst button{font:800 14px/1.2 Nunito,sans-serif;color:#f7efe3;background:#2a1c40;border:2px solid #4b3a66;border-radius:12px;min-height:44px;padding:6px 10px;cursor:pointer}#tst button[aria-pressed=true]{border-color:#5fe3c0;background:#1d3a38}#tst button:focus-visible,#tstB:focus-visible{outline:3px solid #5fe3c0;outline-offset:2px}
#tst .w{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#tst .w button{padding:4px 4px 8px;text-align:center}#tst .w img,#tst .w i{display:block;width:100%;aspect-ratio:1;border-radius:9px;margin-bottom:5px;background:#1d1430}#tst .w small{display:block;font:700 13px/1.2 Nunito,sans-serif;color:#c3b4d4}
#tst .w>div{display:flex;flex-direction:column;gap:6px}#tst .w>div button{width:100%}#tst .w>div .a{padding:6px 2px;font-size:13px}
#tst .g{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:6px}#tst .g button{padding:5px 2px;font-size:13px}#tst .g svg{display:block;width:24px;height:24px;margin:0 auto 3px}#tst .g .s{border-style:dashed}#tst .g .s[aria-pressed=true]{border-style:solid}
#tst .g.h{grid-template-columns:repeat(4,minmax(0,1fr))}#tst .r{display:flex;flex-wrap:wrap;gap:8px}#tst p{margin:12px 0 0;font-size:13px;color:#c3b4d4}`;
const wear=w=>{hold.on=true;const run=g.mode!=='title'&&g.mode!=='over'&&!g.ended;
 if(!run){startRun();g.first=false;begin(w)}
 else if(g.mode==='choose'){if(g.tr){g.tr.nw=w;g.tr.pick=false;g.mode='transfer';hide();renderSide()}else begin(w)}
 else if(g.mode==='play'&&p.w)equip(w);else next=w};// in a shop or while the armour changes hands: as soon as play goes on
const begin=w=>{hide();g.mode='play';equip(w);startFloor()};
const go=n=>{hold.on=true;if(g.mode==='title'||g.mode==='over'||g.ended){startRun();g.first=false}const w=next||p.w||(g.tr&&g.tr.nw)||g.queue[0];next=null;hide();g.tr=null;g.floor=n;g.act2=n>4;g.room='fight';g.mode='play';equip(w);startFloor()};
// Gems: tap one to set it in that skill, tap it again for the next level (I, II, III, then out)
const cur=()=>gems||(g.gems||[null,null]).map(s=>s&&{...s});
const A=(c,i)=>curA()[i]&&ALT[c]?ALT[c][i].n:SK[c][i].n;
const gemHtml=()=>{const w=next||p.w||LIST[0],G=cur();return[0,1].map(i=>{const s=G[i],o=G[1-i],d=s&&gemDoes(w.cls,i,s.id);return`<h3>Gem in ${A(w.cls,i)}${s?`: ${GEMS[s.id].n} ${'I'.repeat(s.lv)}`:''}</h3><div class="g">${GEM_IDS.filter(id=>!o||o.id!==id).map(id=>`<button data-gem="${i}:${id}" class="${PATHS[w.cls].includes(id)?'':'s'}" aria-pressed="${!!s&&s.id===id}">${gemIcon(id,GEMS[id].col)}${GEMS[id].n}${s&&s.id===id?' '+'I'.repeat(s.lv):''}</button>`).join('')}</div>${d?`<p>${d.to?`<b>${d.to}:</b> `:''}${d.d}. ${GEMS[s.id].line}${s.lv>2?` <b>Level III:</b> ${GEMS[s.id].top}.`:''}</p>`:''}${d&&SK[w.cls][2]&&(i===0||!G[0])?(t=>`<p><b>Third skill, ${t.to||SK[w.cls][2].n}:</b> ${t.d}.</p>`)(gemDoes(w.cls,2,s.id)):''}`}).join('')+(G[0]&&G[1]?(r=>`<p><b>Together, ${r.n}:</b> ${r.d}.</p>`)(reactOf(G[0].id,G[1].id)):'<p>Tap a gem to set it, tap again for levels II and III, once more to take it out. Solid borders suit this character.</p>')};
const setGem=v=>{hold.on=true;const[i,id]=v.split(':'),G=cur(),s=G[i];G[i]=!s||s.id!==id?{id,lv:1}:s.lv<3?{id,lv:s.lv+1}:null;gems=G;if(g.gems&&g.mode!=='title'){g.gems=G.map(s=>s&&{...s});gems=null}};
// Helper gems (two at most) and swap gems: one tap in, one tap out
const curS=()=>sup||(g.sup||[null,null]).slice(),curA=()=>alt||(g.alt||[0,0]).slice();
const moreHtml=()=>{const c=(next||p.w||LIST[0]).cls,G=curS(),A=curA(),L=ALT[c];return`<h3>Swap gems</h3><div class="r">${L.map((o,i)=>`<button data-alt="${i}" aria-pressed="${!!A[i]}">${SK[c][i].n} → ${o.n}</button>`).join('')}</div>${L.map((o,i)=>A[i]?`<p><b>${o.n}:</b> ${o.d}. <b>Upgraded:</b> ${o.evo}.</p>`:'').join('')}
<h3>Helper gems (up to two, for all skills)</h3><div class="g h">${HELP_IDS.map(id=>`<button data-sup="${id}" class="${works(id,c)?'':'s'}" aria-pressed="${G.includes(id)}">${gemIcon(id,HELP[id].col)}${HELP[id].n}</button>`).join('')}</div>${G.filter(Boolean).map(id=>`<p><b>${HELP[id].n}:</b> ${works(id,c)?`${HELP[id].up}. <b>The price:</b> ${HELP[id].cost}`:`asleep on this class`}.</p>`).join('')||'<p>Tap one to put it in, tap it again to take it out.</p>'}`};
const setMore=d=>{hold.on=true;if(d.sup){const G=curS(),i=G.indexOf(d.sup);if(i>=0)G[i]=null;else{const e=G.indexOf(null);if(e>=0)G[e]=d.sup;else{G[0]=G[1];G[1]=d.sup}}sup=G}else{const A=curA();A[d.alt]=A[d.alt]?0:1;alt=A;if(p.scd)p.scd[d.alt]=0}if(g.sup&&g.mode!=='title')putMore()};
const putMore=()=>{if(sup){g.sup=sup;sup=null}if(alt){g.alt=alt;alt=null}renderSide()};
// Promotion: stays on while you test, also through a floor jump, until you pick another or none
const proHtml=()=>{const w=next||p.w||LIST[0],L=PROMO[w.cls];return`<h3>Promotion</h3><div class="r">${[null,...L].map((o,i)=>`<button data-p="${i}" aria-pressed="${(pro[w.cls]||0)===i}">${o?o.n:'None'}</button>`).join('')}</div>${pro[w.cls]?`<p><b>${L[pro[w.cls]-1].t}:</b> ${L[pro[w.cls]-1].d}.</p>`:''}`};
const setPro=i=>{const w=next||p.w||LIST[0];hold.on=true;pro[w.cls]=i;if(p.w){p.pro=i?PROMO[p.w.cls][i-1]:null;g.allies=g.allies.filter(a=>a.k!=='skel'&&!a.baby);renderSide()}};
// each new thing of the night: a switch, and a shortcut to a floor that has it
const newHtml=()=>`<p>${Object.values(NAMES).map(n=>`<b>${n[0]}:</b> ${n[1]}.`).join('<br>')}</p>`;
const spot=()=>{const q=g.big&&g.big.spots.find(o=>o.k==='greed');if(q){p.x=q.x;p.y=q.y+44;if(!free(p.x,p.y))p.y=q.y-44}};
// the room toys: floors until one has it, then you stand near it
const toy=k=>{store.wild={room:1,beast:1,big:1,...store.wild,toys:1};let o=null;for(let i=0;i<12&&!o;i++){go(2);if(!g.big||g.ride)continue;g.twist=null;g.hintAll=1;
 if(k==='cart'){if(g.cart){const[x,y]=railAt(g.cart,0);o={x,y}}}else if(k==='lamp')o=g.toys.map(q=>q.k==='lamp'&&{x:q.ax,y:q.ay}).find(Boolean);else if(k==='keg')o=g.props.find(q=>q.k==='keg'&&q.in);else if(k==='mover')o=g.big.packs.flatMap(q=>q.mon).find(e=>e.type==='mover');else o=g.toys.find(q=>q.k==='lever'&&q.w===k)}
 if(!o)return;const B=k==='mover'?150:62;for(let i=0;i<48;i++){const a=i*2.4,d=B+i*1.2,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;if(free(x,y)&&free(x+12,y)&&free(x-12,y)&&free(x,y+12)&&free(x,y-12)&&sees(x,y,o.x+(x-o.x)*.35,o.y+(y-o.y)*.35)&&g.props.every(q=>Math.hypot(q.x-x,q.y-y)>q.r+14)){p.x=x;p.y=y;break}}};
const DEMO={greed:['Greedy shrine',()=>{go(1);spot()}],lead:['Pack leader',()=>{go(1);near()}],dark:['Lights out',()=>{go(2);setTwist('dark')}],tide:['Rising water',()=>{go(2);setTwist('tide');g.tide=.6}],quiet:['Everybody asleep',()=>{go(2);setTwist('quiet')}],gold:['Payday',()=>{go(2);setTwist('gold')}],kegs:['New kegs',()=>toy('keg')],lamp:['Chandelier',()=>toy('lamp')],door:['Trapdoors',()=>toy('door')],spike:['Spike lever',()=>toy('spike')],cart:['Mine cart',()=>toy('cart')],mover:['Removal Troll',()=>toy('mover')],ride:['Moving Day',()=>{go(1);g.room='ride';g.rode=0;startFloor()}]};
const near=()=>{const B=g.big;if(!B||!B.lead)return;const k=B.packs.find(k=>k.mon.includes(B.lead));if(!k)return;const o=B.rooms[k.room],near=B.rooms.filter(r=>r!==o).sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y))[0];if(near){p.x=(near.x+near.w/2)*26;p.y=(near.y+near.h/2)*26}};
const html=()=>`<header><h2>Test panel</h2><button data-x="close">Close</button></header><div id="tstP">${proHtml()}</div><div id="tstG">${gemHtml()}</div><div id="tstH">${moreHtml()}</div><h3>Character</h3><p style="margin:0 0 8px">Tap a picture for the normal class, or a name under it to start as that advanced class.</p><div class="w">${LIST.map(w=>`<div><button data-w="${ALL.indexOf(w)}" aria-pressed="${w===(next||p.w)&&!pro[w.cls]}">${pics[w.n]?`<img src="${pics[w.n]}" alt="">`:'<i></i>'}${w.n}<small>${CL[w.cls].n}${w.own?' ★':''}</small></button>${PROMO[w.cls].map((o,i)=>`<button class="a" data-w="${ALL.indexOf(w)}" data-a="${i+1}" aria-pressed="${w===(next||p.w)&&pro[w.cls]===i+1}">${o.n}</button>`).join('')}</div>`).join('')}</div>${ALL.some(w=>w.own)?`<p>★ has a trick of its own. ${ALL.filter(w=>w.own).map(w=>`<b>${w.n}</b>: ${w.own.d}.`).join(' ')}</p>`:''}
<h3>Go to floor</h3><div class="r">${FL.map((f,i)=>`<button data-f="${i}">${f}</button>`).join('')}</div>
<h3>New tonight</h3><p style="margin:0 0 8px">Turn each one off to feel the difference. Most changes start on the next floor.</p><div class="r">${Object.keys(NAMES).map(k=>`<button data-n="${k}" aria-pressed="${!!FUN[k]}">${NAMES[k][0]}</button>`).join('')}</div><div id="tstN">${newHtml()}</div>
<h3>Show me now</h3><div class="r">${Object.entries(DEMO).map(([k,d])=>`<button data-d="${k}">${d[0]}</button>`).join('')}</div>
<h3>Options</h3><div class="r">${[['safe','Never die'],['arm','Best armour'],['fps','Show frame rate']].map(([k,n])=>`<button data-o="${k}" aria-pressed="${opt[k]}">${n}</button>`).join('')}</div>
<p>Once you switch character, change floor or turn on an option that helps you, nothing more is saved until you reload the page.</p>`;
export function installTester(){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const stage=cv.parentNode,add=(t,id)=>{const e=document.createElement(t);e.id=id;stage.append(e);return e};
 const B=add('button','tstB'),F=add('div','tstF'),D=add('div','tst');B.textContent='Switch';B.setAttribute('aria-label','Switch character and other test tools');D.hidden=true;D.setAttribute('role','dialog');D.setAttribute('aria-label','Test panel');
 const close=()=>{open=false;D.hidden=true;if(!$('#ov').classList.contains('on')||!was)g.paused=was;cv.focus()};
 const show=()=>{was=g.paused;open=true;g.paused=true;D.innerHTML=html();D.hidden=false;D.scrollTop=0};
 B.onclick=show;
 D.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.w||d.f){was=false;close();g.paused=false;if(d.w){const w=ALL[+d.w];pro[w.cls]=+(d.a||0);wear(w);if(p.w===w)setPro(pro[w.cls])}else go(+d.f);return}
  if(d.p){setPro(+d.p);$('#tstP').innerHTML=proHtml();const f=D.querySelector(`[data-p="${d.p}"]`);if(f)f.focus();return}
  if(d.gem){setGem(d.gem);$('#tstG').innerHTML=gemHtml();const f=D.querySelector(`[data-gem="${d.gem}"]`);if(f)f.focus();return}
  if(d.sup||d.alt){setMore(d);$('#tstH').innerHTML=moreHtml();$('#tstG').innerHTML=gemHtml();const f=D.querySelector(d.sup?`[data-sup="${d.sup}"]`:`[data-alt="${d.alt}"]`);if(f)f.focus();return}
  if(d.n){FUN[d.n]=FUN[d.n]?0:1;hold.on=true;b.setAttribute('aria-pressed',!!FUN[d.n]);return}
  if(d.d){was=false;close();g.paused=false;DEMO[d.d][1]();return}
  if(d.o){opt[d.o]=!opt[d.o];if(d.o!=='fps')hold.on=true;if(d.o==='arm'&&!opt.arm&&arm0){Object.assign(g.arm,arm0);arm0=null}b.setAttribute('aria-pressed',opt[d.o]);return}
  close()};
 addEventListener('keydown',e=>{if(open&&e.code==='Escape'){e.stopImmediatePropagation();close()}},true);
 let t0=performance.now(),last=t0,n=0,slow=0,G=null;
 const tick=t=>{requestAnimationFrame(tick);n++;slow=Math.max(slow,t-last);last=t;if(t-t0>=1000){const V=window.V3,q=V&&view.on?' · '+['low','medium','high'][V.tier]:'';F.textContent=`${Math.round(n*1000/(t-t0))} fps${q} · slowest ${Math.round(slow)} ms`;t0=t;n=slow=0}
  B.hidden=open;F.hidden=!opt.fps||open||ov.classList.contains('on')||!!document.querySelector('.tip.on');if(G!==g){G=g;arm0=null}
  if(open){g.paused=true;if(view.on&&view.portrait&&shown<LIST.length){const w=LIST[shown++];try{pics[w.n]=view.portrait(w)}catch(e){}const i=D.querySelector(`[data-w="${ALL.indexOf(w)}"] i`);if(i&&pics[w.n]){const m=new Image;m.alt='';m.src=pics[w.n];i.replaceWith(m)}}return}
  if(p.w&&pro[p.w.cls]&&!p.pro&&g.mode==='play'){p.pro=PROMO[p.w.cls][pro[p.w.cls]-1];renderSide()}
  if(gems&&g.mode!=='title'&&g.gems){g.gems=gems;gems=null}
  if((sup||alt)&&g.mode!=='title'&&g.sup)putMore();
  if(next&&g.mode==='play'&&p.w){const w=next;next=null;equip(w)}
  if(opt.arm&&g.arm&&p.w&&!arm0){arm0={...g.arm};for(const k in g.arm)g.arm[k]=4;p.hp=maxHp()}
  if(opt.safe&&p.w&&g.mode==='play')p.hp=maxHp()};requestAnimationFrame(tick)}
