// Loot rarity: Rare (+1 Absorb level) and unique Legendary cards, with a staggered reveal.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
// rooms only: these checks need the next wearer to come at once, without the loose armour's few seconds (t37 covers those)
await pg.evaluate(()=>{Object.assign(T.store,{wild:{room:1},played:1,tips:false,reduceMotion:false});T.FEAT.perks=true});
// distribution over 4000 rolls: about 70 / 25 / 5
// a Legendary is added to the pile instead of replacing a card, so the kinds on offer stay intact
const d=await pg.evaluate(()=>{T.newRun();const c={n:0,r:0,l:0};for(let i=0;i<4000;i++){T.g.leg={};const r=T.rollRarity([{k:'atk',title:'x',desc:'y',corr:8}]);if(r.some(o=>o.k==='leg'))c.l++;else c[r[0].rar||'n']++}return c});
ok(Math.abs(d.r/4000-.25)<.03&&Math.abs(d.l/4000-.05)<.015,'rarity rolls ~70/25/5 ('+JSON.stringify(d)+')');
// Legendaries are unique: owned ones are never offered again
const u=await pg.evaluate(()=>{const g=T.g;g.leg={skin:1,haunt:1,furnace:1};const ids=new Set();for(let i=0;i<500;i++){for(const o of T.rollRarity([{k:'atk',desc:''},{k:'atk',desc:''}]))if(o.k==='leg')ids.add(o.id)}g.leg={skin:1,haunt:1,furnace:1,pockets:1};let any=0;for(let i=0;i<300;i++)for(const o of T.rollRarity([{k:'atk',desc:''}]))if(o.k==='leg')any++;return{ids:[...ids],any}});
ok(u.ids.join()==='pockets'&&u.any===0,'owned Legendaries are never offered again');
const kp=await pg.evaluate(()=>{T.g.leg={};let ok=true,seen=0;for(let i=0;i<400;i++){const r=T.rollRarity([{k:'atk',kind:'attack',desc:''},{k:'sk',kind:'skill',desc:''},{k:'tier',kind:'body',desc:''}]);const L=r.filter(o=>o.k==='leg').length;seen+=L;ok=ok&&L<=1&&['attack','skill','body'].every(k=>r.some(o=>o.kind===k))}return{ok,seen}});
ok(kp.ok&&kp.seen>20,'a Legendary joins the pile (at most one) and never replaces the Attack, Skill or Body card ('+kp.seen+' in 400 piles)');
// a Rare pick gives a free Absorb level
const rr=await pg.evaluate(()=>{T.newRun();const g=T.g;g.floor=1;g.mode='between';g.picked=false;g.offers=[{k:'atk',kind:'attack',id:'keen',rar:'r',title:'Keen Edge I',desc:'Attack · Gleaming',corr:8}];T.showBetween();const lv=g.soulLv;document.querySelector('[data-act="pick"]').click();const o={lv0:lv,lv1:g.soulLv,pend:g.pendingMini,keen:g.up.keen,cards:document.querySelectorAll('[data-act="mini"]').length};document.querySelector('[data-act="mini"]').click();return{...o,left:g.pendingMini,back:!!document.querySelector('[data-act="pick"]')}});
ok(rr.keen===1&&rr.lv1===rr.lv0+1&&rr.pend===1&&rr.cards===3&&rr.left===0&&rr.back,'a Rare card applies and grants a free Absorb level, picked on the spot');
// the reveal: cards flip in one by one and a Legendary gets a gold card
const rv=await pg.evaluate(()=>{const g=T.g;g.picked=false;g.offers=[{k:'heal',title:'Polish',desc:'',corr:-15},{k:'leg',id:'furnace',rar:'l',title:'Soul Furnace',desc:'Legendary',corr:5}];T.showBetween();const bs=[...document.querySelectorAll('[data-act="pick"]')];const cs=getComputedStyle(bs[1]);const r={rv:bs.every(x=>x.classList.contains('rv')),delay:cs.animationDelay,leg:bs[1].classList.contains('rar-l'),tag:bs[1].querySelector('.rt').textContent};T.showBetween();r.again=document.querySelector('[data-act="pick"]').classList.contains('rv');return r});
ok(rv.rv&&rv.leg&&rv.tag==='Legendary'&&/0\.14s/.test(rv.delay)&&!rv.again,'cards flip in one by one, Legendary is gold, and the reveal plays once ('+rv.delay+')');
// Legendary effects
const fx=await pg.evaluate(()=>{const g=T.g,p=T.p;document.querySelectorAll('[data-act="pick"]')[1].click();const owned=!!g.leg.furnace;
 g.mode='play';g.en=[];g.spawnQ=['slime'];g.soul=0;g.soulLv=0;g.drops=[{k:'soul',v:1,x:p.x,y:p.y,t:1,vx:0,vy:0}];for(let i=0;i<5;i++)T.update(1/60);const furn=g.soul;
 g.pendingMini=0;g.mode='play';g.leg.skin=1;g.leg.haunt=1;g.ult=0;g.allies=[];p.hp=-1;let n=0;T.update(.017);const ghost=g.allies.filter(a=>a.k==='ghost').length;while(g.mode==='transfer'&&n<600){T.update(.017);n++}
 g.leg.pockets=1;T.store.up.cards=0;let len=0;for(let i=0;i<50;i++)len+=T.offers().filter(o=>o.k!=='heal'&&o.k!=='combo'&&o.k!=='leg').length;
 g.leg.pockets=0;let len0=0;for(let i=0;i<50;i++)len0+=T.offers().filter(o=>o.k!=='heal'&&o.k!=='combo'&&o.k!=='leg').length;
 return{owned,furn,ghost,ult:g.ult,mode:g.mode,len:len/50,len0:len0/50}});
console.log(JSON.stringify(fx));
ok(fx.owned&&fx.furn===2,'Soul Furnace doubles soul wisps');
ok(fx.ghost===1&&fx.mode==='play'&&fx.ult===100,"Haunted Plate raises the fallen wearer's ghost; Second Skin gives the next wearer a full ultimate");
ok(fx.len>fx.len0+.9,'Bottomless Pockets adds a card to every loot pile ('+fx.len0+' → '+fx.len+')');
// the bot plays through runs with rarity
const runs=await pg.evaluate(()=>{const P=T.decode(T.BASELINE);return[21,22,23,24].map(seed=>{const r=T.playRun(P,{seed,diff:'easy',human:'average'});return{floors:r.floors,leg:Object.keys(T.g.leg).length,ch:r.choices['loot:legendary']||0}})});
console.log(JSON.stringify(runs));ok(runs.every(r=>r.floors>=1&&r.leg===r.ch),'the bot plays runs with rarity and takes Legendaries');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
