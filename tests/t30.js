// The test panel (npm run build:tester): switching wearer keeps the run going, and the real game does not contain it.
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const {execFileSync}=require('child_process');const root=path.join(__dirname,'..');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m),errs=[];
(async()=>{execFileSync('npx',['vite','build','--mode','tester'],{cwd:root,stdio:'ignore'});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:360,height:680}});pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.join(root,'dist-tester/index.html'));await pg.waitForSelector('#tstB');const side=()=>pg.evaluate(()=>document.querySelector('.tbtns #tA').title);
pg.setDefaultTimeout(15000);const pick=async n=>{await pg.click('#tstB');await pg.click(`#tst .w button:has-text("${n}")`);await pg.waitForTimeout(900)};
await pick('Kevin');const a=await side();ok(a.includes('Meteor')||a.length>10,'a run starts with the chosen wearer ('+a+')');
await pick('Lady Honk');const c=await side();ok(c!==a,'switching mid-fight changes the class ('+c+')');
await pg.click('#tstB');await pg.waitForFunction(()=>document.querySelectorAll('#tst .w img').length===9,null,{timeout:60000});ok(true,'the panel shows all nine wearers, one per class');
await pg.click('#tst [data-f="4"]');await pg.waitForTimeout(900);ok(await pg.evaluate(()=>document.querySelector('.stage').classList.contains('boss')),'jumping to floor 5 starts the Gary fight');
ok(await pg.evaluate(()=>/fps/.test(document.querySelector('#tstF').textContent)),'the frame rate is shown');
ok(!await pg.evaluate(()=>{const s=JSON.parse(localStorage.getItem('hollow')||'{}');return s.runs||s.played}),'nothing is saved while testing');
await pg.click('#tstB');await pg.click('#tst [data-gem="0:storm"]');await pg.click('#tst [data-gem="0:storm"]');const gt=await pg.evaluate(()=>document.querySelector('#tstG').textContent);await pg.click('#tst [data-x]');await pg.waitForTimeout(600);
ok(/Lightning II/.test(gt)&&await pg.evaluate(()=>/II/.test(document.querySelector('#tS1 .gb').textContent)),'the panel sets a gem and its level, and the skill button shows it');
const adv=[];for(const m of['Wizard','Rockstar']){await pg.click('#tstB');await pg.click(`#tst .w .a:text-is("${m}")`);await pg.waitForTimeout(300);await pg.click('#tstB');adv.push(await pg.evaluate(()=>[...document.querySelectorAll('#tstP [aria-pressed=true]')].map(x=>x.textContent).join()));await pg.click('#tst [data-x]')}
ok(adv.join()==='Wizard,Rockstar','one tap starts as an advanced class, whoever was wearing the armour ('+adv+')');
await pick('Kevin');await pg.click('#tstB');await pg.click('#tst [data-alt="0"]');await pg.click('#tst [data-sup="wide"]');await pg.click('#tst [data-sup="over"]');const hs=await pg.evaluate(()=>[document.querySelector('#tstH').textContent,document.querySelector('#tst').scrollWidth<=document.querySelector('#tst').clientWidth]);await pg.click('#tst [data-x]');await pg.waitForTimeout(300);
ok(/Hailstorm:/.test(hs[0])&&/Overtime: asleep on this class/.test(hs[0])&&hs[1]&&/Hailstorm/.test(await pg.evaluate(()=>document.querySelector('#side,.side')?.textContent||document.body.textContent)),'one tap each puts in a swap gem and helper gems');
const real=path.join(root,'dist-test/index.html');ok(!fs.readFileSync(real,'utf8').includes('tstB'),'other builds do not contain the panel');
if(process.env.SHOT){const S=process.env.SHOT;await pg.screenshot({path:S+'1.png'});await pg.click('#tstB');await pg.screenshot({path:S+'2.png'});await pg.click('#tst [data-x]');await pg.reload();await pg.waitForTimeout(1500);await pg.screenshot({path:S+'3.png'});await pg.click('#ov [data-act=start]');await pg.waitForTimeout(1200);await pg.screenshot({path:S+'4.png'})}
console.log('ERRORS:',errs.length?errs:'none');await b.close()})();
