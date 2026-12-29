// iOS readiness: Settings, save codes, reduce motion, auto-pause, particle cap, privacy page.
const {chromium}=require('playwright');const fs=require('fs');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1200,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(200);
await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false,rust:77});T.showTitle()});
// Settings opens from the title and its toggles change the save
const st=await pg.evaluate(()=>{document.querySelector('[data-act="settings"]').click();const n=document.querySelectorAll('[data-act="set"]').length;const flip=k=>{const v=JSON.stringify(T.store[k]);document.querySelector(`[data-k="${k}"]`).click();return v!==JSON.stringify(T.store[k])};
 const r={n,haptics:flip('haptics'),motion:flip('reduceMotion'),manual:flip('manual'),music:flip('music')};flip('haptics');flip('manual');flip('music');return r});
console.log(JSON.stringify(st));ok(st.n===9&&st.haptics&&st.motion&&st.manual&&st.music,'Settings: sound, music, vibration, reduce motion, aim, sprite art, 3D graphics and tips toggles');
// reduce motion: new wearers appear instantly
// rooms only: these checks need the next wearer to come at once, without the loose armour's few seconds (t37 covers those)
const rm=await pg.evaluate(()=>{T.store.reduceMotion=true;T.newRun();T.g.wild={room:1};const g=T.g;g.en=[];g.spawnQ=['slime'];g.paused=true;T.p.hp=-1;let n=0;T.update(.017);while(g.mode==='transfer'&&n<400){T.update(.017);n++}T.store.reduceMotion=false;return{mode:g.mode,frames:n}});
ok(rm.mode==='play'&&rm.frames<110,'reduce motion skips entrances ('+rm.frames+' frames)');
// save codes: export, change something, import restores it; junk is rejected
const sv=await pg.evaluate(()=>{T.showSettings();document.querySelector('[data-act="export"]').click();const code=document.querySelector('#savecode').value;T.store.rust=1;
 document.querySelector('#savecode').value='nonsense';document.querySelector('[data-act="import"]').click();const bad=document.querySelector('#savemsg').textContent;return{code:code.slice(0,8),len:code.length,bad,c:code}});
const sv2=await pg.evaluate(c=>{let reloaded=false;document.querySelector('#savecode').value=c;document.querySelector('[data-act="import"]').click();return{rust:T.store.rust,msg:document.querySelector('#savemsg').textContent}},sv.c);
ok(sv.code==='HOLLOW1:'&&/doesn't look right/.test(sv.bad)&&sv2.rust===77&&/loaded/.test(sv2.msg),'save code round-trips (rust 1 → 77) and rejects junk');
await pg.waitForTimeout(1200);await pg.evaluate(()=>{Object.assign(T.store,{played:1,tips:false})});
// erase needs a second tap
const rs=await pg.evaluate(()=>{T.showSettings();const b=document.querySelector('[data-act="reset"]');b.click();return{still:T.store.rust,txt:b.textContent}});
ok(rs.still===77&&/again/.test(rs.txt),'erasing the save asks for a second tap');
// How to play
const ht=await pg.evaluate(()=>{T.showSettings();document.querySelector('[data-act="howto"]').click();return document.querySelectorAll('.howto li').length});
ok(ht>=6,'How to play lists the basics ('+ht+' points)');
// leaving the app pauses the game
const vp=await pg.evaluate(()=>{T.startRun();document.querySelector('[data-act="wearer"]').click();Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));const p=T.g.paused;Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});return p});
ok(vp,'switching away from the app pauses the game');
// particle cap keeps old phones smooth
const pc=await pg.evaluate(()=>{const g=T.g;for(let i=0;i<3000;i++)g.parts.push({x:0,y:0,vx:0,vy:0,t:0,life:5,c:'#fff',r:1});g.paused=true;T.update(.017);return g.parts.length});
ok(pc<=600,'particles are capped ('+pc+')');
// privacy page ships with the game and loads nothing external
const pv=fs.existsSync(DT+'/privacy.html')&&!/https?:\/\//.test(fs.readFileSync(DT+'/privacy.html','utf8'));
ok(pv,'privacy policy page is included and self-contained');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
