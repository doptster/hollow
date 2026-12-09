// Wearer bonds and the armour's diary: dying is progress.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false,bond:{},runs:0,curses:{}})});
// a wearer dying in the armour deepens their bond, shows on the end screen and on their card
const d1=await pg.evaluate(()=>{T.startRun();document.querySelector('[data-act="wearer"]').click();const n=T.p.w.n,hp0=T.maxHp();const g=T.g;g.queue=[];g.en=[];g.spawnQ=['slime'];T.p.hp=-1;T.update(.017);let k=0;while(g.mode==='transfer'&&k<600){T.update(.017);k++}
 const ov=document.querySelector('#ov').textContent;return{n,b:T.store.bond[n],mode:g.mode,grew:/Your bond with/.test(ov)&&ov.includes(n),diary:/new page in the armour's diary/.test(ov),runs:T.store.runs}});
console.log(JSON.stringify(d1));
ok(d1.b===1&&d1.mode==='over'&&d1.grew,'a wearer who dies in the armour reaches Bond I, shown on the end screen');
ok(d1.diary&&d1.runs===1,'the first run unlocks the first diary page');
// bond perks: +5% HP and damage per level, only for that wearer
const pk=await pg.evaluate(n=>{T.store.bond={};T.newRun();T.g.choose=true;const w=T.g.queue.find(x=>x.n===n)||T.p.w;T.p.w=w;const h0=T.maxHp();T.store.bond[w.n]=5;const h3=T.maxHp();return{n:w.n,h0,h3}},d1.n);
ok(pk.h3===Math.round(pk.h0*1.15),'Bond III gives that wearer +15% HP ('+pk.h0+' → '+pk.h3+')');
// escaping counts double, and level III unlocks the last chapter
const ch=await pg.evaluate(()=>{T.store.bond={};T.startRun();document.querySelector('[data-act="wearer"]').click();const n=T.p.w.n;T.store.bond[n]=3;T.win();const ov=document.querySelector('#ov');return{n,b:T.store.bond[n],chap:!!ov.querySelector('.chapter'),txt:(ov.querySelector('.chapter')||{}).textContent||''}});
ok(ch.b===5&&ch.chap&&ch.txt.includes(ch.n),'an escape adds 2 bond and Bond III shows the last chapter ('+ch.txt.slice(0,60)+'…)');
// wearer cards and the Hall show bonds; the diary lists locked pages
const hl=await pg.evaluate(n=>{T.startRun();const card=[...document.querySelectorAll('[data-act="wearer"]')].map(x=>x.textContent).find(t=>t.includes('Bond'))||'';T.showHall();const ov=document.querySelector('#ov');return{card:!!card,chap:ov.querySelectorAll('details.chap').length,diary:ov.querySelectorAll('.diary-list li').length,locked:ov.querySelectorAll('.diary-list .locked').length}},ch.n);
ok(hl.chap>=1&&hl.diary===5&&hl.locked<5,'the Hall shows bonds, last chapters and the diary ('+JSON.stringify(hl)+')');
// every wearer has bond lines and a last chapter
const src=require('fs').readFileSync(__dirname+'/../src/data.js','utf8');const names=[...src.matchAll(/\{n:'([^']+)',c:/g)].map(m=>m[1]);const bk=src.slice(src.indexOf('export const BONDS'),src.indexOf('export const DIARY'));
const miss=names.filter(n=>!bk.includes(`'${n}':[`));ok(names.length===15&&!miss.length,'all '+names.length+' wearers have bond lines and a last chapter'+(miss.length?' (missing '+miss+')':''));
// bot runs don't touch bonds
const bt=await pg.evaluate(()=>{T.store.bond={};const P=T.decode(T.BASELINE);T.playRun(P,{seed:3,human:'average'});return Object.keys(T.store.bond).length});
ok(bt===0,'bot runs leave bonds alone');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
