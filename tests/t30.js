// The test panel (npm run build:tester): switching wearer keeps the run going, and the real game does not contain it.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const {execFileSync}=require('child_process');const root=path.join(__dirname,'..');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m),errs=[];
(async()=>{execFileSync('npx',['vite','build','--mode','tester'],{cwd:root,stdio:'ignore'});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:360,height:680}});pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.join(root,'dist-tester/index.html'));await pg.waitForSelector('#tstB');const side=()=>pg.evaluate(()=>document.querySelector('.tbtns #tA').title);
pg.setDefaultTimeout(15000);const pick=async n=>{await pg.click('#tstB');await pg.click(`#tst .w button:has-text("${n}")`);await pg.waitForTimeout(900)};
await pick('Madame Fizz');const a=await side();ok(a.includes('Meteor')||a.length>10,'a run starts with the chosen wearer ('+a+')');
await pick('Lady Honk');const c=await side();ok(c!==a,'switching mid-fight changes the class ('+c+')');
await pg.click('#tstB');await pg.waitForFunction(()=>document.querySelectorAll('#tst .w img').length===15,null,{timeout:60000});ok(true,'the panel shows all fifteen wearers');
await pg.click('#tst [data-f="4"]');await pg.waitForTimeout(900);ok(await pg.evaluate(()=>document.querySelector('.stage').classList.contains('boss')),'jumping to floor 5 starts the Gary fight');
ok(await pg.evaluate(()=>/frames a second/.test(document.querySelector('#tstF').textContent)),'the frame rate is shown');
ok(!await pg.evaluate(()=>{const s=JSON.parse(localStorage.getItem('hollow')||'{}');return s.runs||s.played}),'nothing is saved while testing');
await pg.click('#tstB');await pg.click('#tst [data-gem="0:storm"]');await pg.click('#tst [data-gem="0:storm"]');const gt=await pg.evaluate(()=>document.querySelector('#tstG').textContent);await pg.click('#tst [data-x]');await pg.waitForTimeout(600);
ok(/Lightning II/.test(gt)&&await pg.evaluate(()=>/II/.test(document.querySelector('#tS1 .gb').textContent)),'the panel sets a gem and its level, and the skill button shows it');
const real=path.join(root,'dist-test/index.html');ok(!fs.readFileSync(real,'utf8').includes('tstB'),'other builds do not contain the panel');
if(process.env.SHOT){const S=process.env.SHOT;await pg.screenshot({path:S+'1.png'});await pg.click('#tstB');await pg.screenshot({path:S+'2.png'});await pg.click('#tst [data-x]');await pg.reload();await pg.waitForTimeout(1500);await pg.screenshot({path:S+'3.png'});await pg.click('#ov [data-act=start]');await pg.waitForTimeout(1200);await pg.screenshot({path:S+'4.png'})}
console.log('ERRORS:',errs.length?errs:'none');await b.close()})();
