const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1100,height:820}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+process.cwd()+'/../bot-demo.html');await pg.waitForTimeout(500);
await pg.click('#spd button:nth-child(3)');
for(let i=0;i<9;i++){await pg.waitForTimeout(10000);const st=await pg.evaluate(()=>BOTS());console.log(JSON.stringify(st));if(i===2)await pg.screenshot({path:'demo1.png'})}
console.log('errors',errs.length?errs:'none');await b.close()})();
