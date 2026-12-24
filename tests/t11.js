// Class skills: every class's three skills fire, respect cooldowns and do something; ultimate lockout; E/R/F keys and buttons.
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{window.HOLLOW_NO_MINI=true});// t17 covers Absorb picks; an open pick would pause the ultimate-charge timing here
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(200);
const r=await pg.evaluate(()=>{const out={};for(const cls of ['crusader','assassin','mage','necro','ranger','bard','berserker','goose','cleric']){
 T.store.diff='normal';T.store.manual=true;T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls});g.floor=1;g.room='fight';T.startFloor();
 for(let i=0;i<90;i++)T.update(1/60);p.inv=0;
 const res={};for(let i=0;i<T.SK[cls].length;i++){
  // park the wearer next to an enemy so area skills have a target
  const e=g.en[0];if(e){p.x=e.x+30;p.y=e.y}const snap=g.en.map(e=>[e,e.hp]);const hpSum=()=>snap.reduce((a,[e,h])=>a+(h-Math.max(0,e.hp)),0);
  p.hp=60;p.scd[i]=0;const h0=-hpSum(),me0=p.hp,sc0=g.scrap;const fired=T.skill(i),again=T.skill(i);
  let cc=false,buff=false;for(let k=0;k<60;k++){T.update(1/60);p.hp=Math.max(p.hp,1);if(g.en.some(e=>e.stun>0||e.frz>0||e.root>0||e.slow>0||e.pois>0))cc=true;if(p.bulw>0||p.rage>0||p.inv>0.3||p.stealth>0)buff=true}
  res[T.SK[cls][i].n]={fired,blockedByCooldown:!again,cd:T.SK[cls][i].cd,damage:Math.round(hpSum()),cc,buff,healed:p.hp>me0,scrap:g.scrap-sc0};p.hp=1e6}
 out[cls]=res}
 // ultimate lockout
 T.newRun();const g=T.g,p=T.p;g.floor=1;T.startFloor();p.hp=1e6;g.ult=100;T.ult();const lock0=g.ulock;for(let i=0;i<60*20;i++){T.update(1/60);p.hp=1e6}const at20=g.ult;for(let i=0;i<60*8;i++){T.update(1/60);p.hp=1e6}
 T.store.manual=false;out.ult={lockSeconds:lock0,chargeAfter20s:Math.round(at20),chargeAfter28s:Math.round(g.ult),maxSkillCd:Math.max(...Object.values(T.SK).flat().map(s=>s.cd))};return out});
let ok=true;for(const[k,v]of Object.entries(r)){if(k==='ult')continue;for(const[n,s]of Object.entries(v)){const did=s.damage>0||s.cc||s.buff||s.healed;const pass=s.fired&&s.blockedByCooldown&&did;ok=ok&&pass;console.log(pass?'PASS':'FAIL',k.padEnd(10),n.padEnd(16),JSON.stringify(s))}}
const u=r.ult,up=u.lockSeconds===25&&u.chargeAfter20s===0&&u.chargeAfter28s>0&&u.lockSeconds>u.maxSkillCd;console.log(up?'PASS':'FAIL','ultimate lockout',JSON.stringify(u));
// real input: E key on desktop, skill button on a phone
const pd=await b.newPage({viewport:{width:1200,height:820}});pd.on('pageerror',e=>errs.push(e.message));await pd.goto('file://'+process.cwd()+'/../dist-test/index.html');await pd.waitForTimeout(300);
await pd.click('[data-act="start"]');await pd.click('[data-act="wearer"]');await pd.waitForTimeout(1500);await pd.evaluate(()=>{T.p.w=T.WALL.find(w=>w.cls==='crusader');T.p.scd=[0,0,0];if(!T.g.en.length)T.spawnE('skel');Object.assign(T.g.en[0],{x:T.p.x+60,y:T.p.y-40})});await pd.focus('#cv');await pd.keyboard.press('e');await pd.waitForTimeout(100);await pd.keyboard.press('r');await pd.waitForTimeout(100);await pd.keyboard.press('f');await pd.waitForTimeout(100);
const kd=await pd.evaluate(()=>T.p.scd.map(x=>x>0));console.log(kd[0]&&kd[1]&&kd[2]?'PASS':'FAIL','E, R and F keys cast skills',JSON.stringify(kd));await pd.screenshot({path:'skills_desktop.png'});
const ctx=await b.newContext({...devices['iPhone 13']});const pm=await ctx.newPage();pm.on('pageerror',e=>errs.push(e.message));await pm.goto('file://'+process.cwd()+'/../dist-test/index.html');await pm.waitForTimeout(300);
await pm.tap('[data-act="start"]');await pm.tap('[data-act="wearer"]');await pm.waitForTimeout(2500);const vis=await pm.isVisible('#tS1');await pm.tap('#tS1');await pm.waitForTimeout(150);
const td=await pm.evaluate(()=>T.p.scd[0]>0);console.log(vis&&td?'PASS':'FAIL','phone skill button visible and casts');
const b3=await pm.evaluate(async()=>{const vis=c=>{T.p.w=T.WALL.find(w=>w.cls===c);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(!!document.querySelector('#tS3').offsetParent))))};let every=true;for(const c in T.SK)every=every&&await vis(c);T.p.w=T.WALL.find(w=>w.cls==='mage');const R=['tA','tS1','tS2','tS3'].map(i=>{const q=document.getElementById(i).getBoundingClientRect();return[q.x+q.width/2,q.y+q.height/2,q.width/2]});let gap=99;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)gap=Math.min(gap,Math.hypot(R[i][0]-R[j][0],R[i][1]-R[j][1])-R[i][2]-R[j][2]);return[every,Math.round(gap)]});console.log(b3[0]&&b3[1]>=4?'PASS':'FAIL','every class shows the third button, clear of the others ('+b3+')');await pm.waitForTimeout(600);await pm.screenshot({path:'skills_phone.png'});
console.log('errors',errs.length?errs:'none');await b.close()})();
