// PWA check on a fresh `npm run build`: serves dist/, installs the service worker, then shuts the server down to prove offline play.
const {chromium,devices}=require('playwright');(async()=>{const srv=require('child_process').spawn(require('path').join(__dirname,'../node_modules/.bin/vite'),['preview','--port','4173','--strictPort'],{cwd:require('path').join(__dirname,'..'),stdio:'ignore'});
 for(let i=0;i<60;i++){try{await fetch('http://localhost:4173/');break}catch(e){await new Promise(r=>setTimeout(r,250))}}
 const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:4173/');const man=await pg.evaluate(async()=>{const r=await fetch(document.querySelector('link[rel=manifest]').href);return (await r.json()).name});
for(let i=0;i<20&&!(await pg.evaluate(()=>!!navigator.serviceWorker.controller));i++)await pg.waitForTimeout(250);
const ctrl=await pg.evaluate(()=>!!navigator.serviceWorker.controller);console.log(man==='HOLLOW'?'PASS':'FAIL','manifest served');console.log(ctrl?'PASS':'FAIL','service worker controls the page');
srv.kill();await pg.waitForTimeout(500);let offline=false;try{await pg.reload();await pg.waitForTimeout(1200);offline=await pg.evaluate(()=>!!document.querySelector('[data-act=start]')&&document.fonts.check('700 16px "Pixelify Sans"'))}catch(e){console.log(e.message.split('\n')[0])}
console.log(offline?'PASS':'FAIL','reloads offline, fonts included');await pg.screenshot({path:'/tmp/claude-0/s/867762028940/scratchpad/pwa_offline.png'});
await ctx.close();// it would keep drawing the 3D title and slow the next page down
const f=await b.newPage();f.on('pageerror',e=>errs.push('file:// '+e.message));await f.goto('file://'+process.cwd()+'/../dist/index.html');await f.waitForTimeout(800);console.log(await f.isVisible('[data-act=start]')?'PASS':'FAIL','dist/index.html works on its own (artifact copy)');
console.log('errors',errs.length?errs:'none');await b.close();srv.kill()})();
