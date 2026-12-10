// Progression: skill evolutions, combo cards, hidden wearers, end-of-run progress and the Hall of the Fallen.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(200);
// evolutions: compare a skill at tier 0 and tier I on the same setup
const ev=await pg.evaluate(()=>{const setup=(cls,L)=>{T.store.diff='normal';T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls});g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];
  for(let i=0;i<4;i++)g.en.push({type:'skel',x:p.x+30+i*8,y:p.y-30,hp:1e6,max:1e6,spd:0,r:10,dmg:0,t:0,cd:9,kx:0,ky:0,burn:0,flash:0,vx:0,vy:0});g.up.sk=[L,L];p.scd=[0,0];return{g,p}};
 const r={};
 // Fan of Knives: 12 daggers, 18 when evolved
 let s=setup('assassin',0);T.skill(0);r.knives0=s.g.ps.length;s=setup('assassin',1);T.skill(0);r.knives1=s.g.ps.length;
 // Frost Nova: evolved freeze makes monsters vulnerable (+50% damage)
 s=setup('mage',1);T.skill(0);r.vuln=s.g.en.every(e=>e.vuln>0);const e=s.g.en[0],h0=e.hp;T.g.pow=1;
 // Goose Rush: evolved brings a goose ally
 s=setup('goose',0);T.skill(1);r.geese0=s.g.allies.length;s=setup('goose',1);T.skill(1);r.geese1=s.g.allies.length;
 // Explosive Arrow: 3 arrows when evolved
 s=setup('ranger',1);T.skill(0);r.arrows=s.g.ps.length;
 // card text names the evolution
 s=setup('mage',0);r.card=T.offersText?T.offersText():'';return r});
console.log(JSON.stringify(ev));
ok(ev.knives0===12&&ev.knives1===18,'Fan of Knives evolves from 12 to 18 daggers');
ok(ev.vuln,'Frost Nova evolution makes frozen monsters vulnerable');
ok(ev.geese0===0&&ev.geese1===1,'Goose Rush evolution brings a goose ally');
ok(ev.arrows===3,'Explosive Arrow evolution splits into 3 arrows');
// vulnerability really adds 50%
const vu=await pg.evaluate(()=>{const e={type:'skel',x:0,y:0,hp:1000,max:1000,r:10,kx:0,ky:0,flash:0,burn:0};T.g.en=[e];T.g.sp={};T.g.combo={};T.hit(e,100,false);const a=1000-e.hp;e.vuln=2;T.hit(e,100,false);return[a,1000-a-e.hp]});
ok(vu[0]===100&&vu[1]===150,'vulnerable monsters take +50% damage ('+vu.join(' → ')+')');
// combo card only when both halves are owned
const cb=await pg.evaluate(()=>{T.store.diff='normal';T.store.up={...T.store.up,cards:0};T.newRun();const g=T.g;g.floor=1;const has=()=>{for(let i=0;i<30;i++)if(T.offers().some(o=>o.k==='combo'))return true;return false};
 const none=has();g.up.keen=1;const half=has();g.sp.fire=1;const both=has();const o=T.offers().find(x=>x.k==='combo');g.combo.wildfire=1;const after=T.offers().some(x=>x.k==='combo');return{none,half,both,title:o&&o.title,after}});
console.log(JSON.stringify(cb));
ok(!cb.none&&!cb.half&&cb.both&&/Wildfire/.test(cb.title)&&!cb.after,'Wildfire combo is offered only with Keen Edge + Smouldering Knuckle, and once');
// skill cards: two tiers, tier I names the evolution
const sk=await pg.evaluate(()=>{T.newRun();const g=T.g;g.floor=1;const out=new Set();for(let i=0;i<40;i++)for(const o of T.offers())if(o.k==='sk')out.add(o.desc);g.up.sk=[2,2];const none=!T.offers().some(o=>o.k==='sk');return{desc:[...out],none}});
ok(sk.desc.length&&sk.desc.every(d=>/Evolution: /.test(d))&&sk.none,'skill cards: tier I shows its evolution; no cards after tier II');
// hidden wearers: locked until earned, then in the pool; training ignores them
const hw=await pg.evaluate(()=>{const S=T.store;S.unlocked=[];S.hardWins=0;S.played=1;S.tips=false;T.store.diff='normal';
 T.startRun();const inPool0=[...T.g.queue,...T.g.pool].some(w=>w.n==='Madame Fizz');
 document.querySelector('[data-act=wearer]').click();T.g.kills=3;T.g.corr=80;T.win();const unl=S.unlocked.includes('Madame Fizz'),prog=document.querySelector('.prog')?.textContent||'';
 T.startRun();const inPool1=[...T.g.queue,...T.g.pool].some(w=>w.n==='Madame Fizz');
 const run=T.playRun({...T.BASELINE},{seed:1,diff:'easy',maxMinutes:.05});const afterTrain=S.unlocked.length;S.unlocked=['Madame Fizz'];return{inPool0,unl,prog,inPool1,afterTrain}});
console.log(JSON.stringify(hw));
ok(!hw.inPool0&&hw.unl&&hw.inPool1,'winning on Normal unlocks Madame Fizz and adds her to the next run');
ok(/New wearer unlocked: Madame Fizz/.test(hw.prog)&&/(rust until|afford an Armoury)/.test(hw.prog),'end screen shows the unlock and what the rust is close to');
ok(hw.afterTrain===0,'bot runs (playRun) always use the base wearers');
// Hall of the Fallen
// picking a Skill card heals 15% right away and readies that skill
const skp=await pg.evaluate(()=>{T.store.diff='normal';T.newRun();const g=T.g,p=T.p;g.mode='between';g.picked=false;g.floor=1;let i=-1;for(let k=0;k<40&&i<0;k++){g.offers=T.offers();i=g.offers.findIndex(o=>o.k==='sk')}
 if(i<0)return{none:true};const o=g.offers[i],mx=p.w.hp+g.arm.chest*50;p.hp=mx*.5;p.scd=[5,5];T.showBetween();document.querySelector(`[data-act="pick"][data-i="${i}"]`).click();return{txt:/heals 15% now/.test(o.desc),hp:Math.round(p.hp/mx*100),cd:p.scd[o.i]}});
console.log(JSON.stringify(skp));ok(skp.txt&&skp.hp===65&&skp.cd===0,'a Skill card heals 15% and resets that skill\'s cooldown');
// casting an evolved skill makes the wearer briefly untouchable (0.3 s, 0.5 s once mastered); a plain skill does not
// pinned to the mage: Frost Nova sets no invulnerability of its own (a random wearer's dash or leap would)
const inv=await pg.evaluate(()=>{T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:'mage'});g.mode='play';const cast=L=>{g.up.sk[0]=L;p.scd[0]=0;p.inv=0;T.skill(0);return +p.inv.toFixed(2)};return[cast(0),cast(1),cast(2)]});
ok(inv[0]===0&&inv[1]===.3&&inv[2]===.5,'evolved skills give 0.3 s of invulnerability on cast, mastered 0.5 s ('+inv+')');
const hall=await pg.evaluate(()=>{T.showHall();const t=document.querySelector('#ov').textContent;return{cards:document.querySelectorAll('.hc').length,locked:document.querySelectorAll('.hc.locked').length,exp:6-T.store.unlocked.length,t:/Hall of the Fallen/.test(t)}});
console.log(JSON.stringify(hall));
ok(hall.t&&hall.cards===15&&hall.locked===hall.exp&&hall.locked<6,'Hall of the Fallen: 15 wearers, '+hall.locked+' still hidden');
await pg.screenshot({path:'p_hall.png'});
console.log('errors',errs.length?errs:'none');await b.close()})();
