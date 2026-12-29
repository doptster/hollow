// Endless boss floors alternate Gary and Landlord relatives; basic ranged attacks home in on monsters.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);await pg.evaluate(()=>{T.store.wild={room:1,beast:1}});/* one-room floors: this suite puts everything at fixed spots */
// boss floors in Endless: Gary kin, then Landlord kin, after Act I and after Act II
const f=await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false,diff:'normal',curses:{},wins:1});T.newRun();const g=T.g,o={};
 for(const a2 of[false,true]){g.act2=a2;const eb=a2?9:5;o[a2?'act2':'act1']=[4,9,14,19].map(k=>{const fl=T.floorAt(eb+k);return fl.boss+':'+fl.sp[0][0]+':'+fl.name})}return o});
const shape=a=>a.map(s=>s.split(':').slice(0,2).join(':')).join(',');
ok(shape(f.act1)==='1:gary,1:landlord,1:gary,1:landlord'&&shape(f.act2)===shape(f.act1),'Endless boss floors alternate Gary and Landlord relatives ('+f.act1.map(s=>s.split(':')[2]).join(', ')+')');
// a Landlord relative: scaled like Gary's relatives, labelled with its floor name, and beating it does not win Act II
const r=await pg.evaluate(()=>{const g=T.g,p=T.p;g.act2=true;g.endless=true;g.floor=9+9;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.under=[];T.spawnE('landlord');const e=g.en[0];
 const want=1000*g.mult/2.2*T.D().hp;const c=document.querySelector('canvas');return{hp:Math.round(e.max),want:Math.round(want),name:T.floorAt(g.floor).name}});
ok(Math.abs(r.hp-r.want)<2&&r.hp>800,'a Landlord relative has the Act II Landlord\'s hp scaled like Gary\'s relatives ('+JSON.stringify(r)+')');
const w=await pg.evaluate(()=>{const g=T.g;g.en.forEach(e=>{e.hp=1;T.hit(e,10,false,0)});for(let i=0;i<30;i++)T.update(1/60);return{mode:g.mode,wins:T.store.act2Wins||0}});
ok(w.mode!=='won'&&w.wins===0,'beating a Landlord relative in Endless does not count as winning Act II ('+JSON.stringify(w)+')');
// homing: a shot aimed 25 degrees off a monster still hits it; a fan locks onto different monsters; ultimates do not home
const setup=`(cls)=>{T.store.diff='easy';T.newRun();const g=T.g,p=T.p;g.act2=false;g.endless=false;p.w=Object.assign({},p.w,{cls});g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.under=[];p.hp=p.max=1e6;p.x=180;p.y=560;g.arm.gaunt=0}`;
const h=await pg.evaluate(s=>{const set=eval(s),out={};
 for(const cls of['mage','necro','ranger','bard','cleric','assassin']){set(cls);const g=T.g,p=T.p;T.spawnE('skel');const e=g.en[0];const d=cls==='assassin'?110:170,ang=-Math.PI/2;e.x=p.x+Math.sin(.44)*d;e.y=p.y-Math.cos(.44)*d;e.spd=0;e.hp=e.max=1e6;
  T.fire(ang);const shots=g.ps.length,homing=g.ps.every(s=>s.home);for(let i=0;i<70;i++){T.update(1/60);e.x=p.x+Math.sin(.44)*d;e.y=p.y-Math.cos(.44)*d}out[cls]={shots,homing,hit:e.hp<e.max}}
 // a bat flying sideways across the shot's path
 set('mage');{const g=T.g,p=T.p;T.spawnE('bat');const e=g.en[0];e.x=p.x-60;e.y=p.y-170;e.hp=e.max=1e6;e.spd=0;T.fire(-Math.PI/2);for(let i=0;i<70;i++){T.update(1/60);e.x+=140/60}out.bat={hit:e.hp<e.max}}
 // fan of 3 arrows at three monsters spread out: each locks on a different one
 set('ranger');{const g=T.g,p=T.p;g.arm.gaunt=2;['skel','skel','skel'].forEach((t,i)=>{T.spawnE(t);const e=g.en[i];e.x=p.x+(i-1)*70;e.y=p.y-200;e.spd=0;e.hp=e.max=1e6});T.fire(-Math.PI/2);out.fan={shots:g.ps.length,targets:new Set(g.ps.map(s=>g.en.indexOf(s.tg))).size}}
 // ultimate volley does not home
 set('ranger');{const g=T.g;g.mode='play';g.ult=100;g.ulock=0;T.ult();for(let i=0;i<5;i++)T.update(1/60);out.ult={shots:g.ps.length,homing:g.ps.filter(s=>s.home).length}}
 return out},setup);
for(const cls of['mage','necro','ranger','bard','cleric','assassin'])ok(h[cls].homing&&h[cls].hit,cls+': a basic shot aimed 25 degrees off still curves into the monster ('+JSON.stringify(h[cls])+')');
ok(h.bat.hit,'a fireball catches a bat flying across its path');
ok(h.fan.shots===3&&h.fan.targets===3,'a fan of arrows spreads over three monsters instead of all chasing one ('+JSON.stringify(h.fan)+')');
ok(h.ult.shots>0&&h.ult.homing===0,'the ranger ultimate volley does not home ('+JSON.stringify(h.ult)+')');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
