const {chromium,devices}=require('playwright');const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(400);await pg.screenshot({path:'p_title.png'});
await pg.click('[data-act=start]');await pg.click('[data-act=wearer]');await pg.waitForTimeout(2500);
const box=await pg.locator('#cv').boundingBox();console.log('canvas box',JSON.stringify(box),'viewport',JSON.stringify(pg.viewportSize()));
ok(box.y+box.height<=844+1,'stage fits phone screen without scrolling');
// floating joystick via pointer events
const x0=await pg.evaluate(()=>T.p.x);
await pg.evaluate(({bx,by,bw,bh})=>{const cv=document.querySelector('#cv');const ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));window._ev=ev;ev('pointerdown',bx+bw*.5,by+bh*.7);ev('pointermove',bx+bw*.5-60,by+bh*.7)},{bx:box.x,by:box.y,bw:box.width,bh:box.height});
await pg.waitForTimeout(150);await pg.screenshot({path:'p_fight.png'});await pg.waitForTimeout(450);
const x1=await pg.evaluate(()=>T.p.x);ok(x1<x0-20,'touch-drag moves player left ('+Math.round(x0)+'→'+Math.round(x1)+')');
await pg.evaluate(()=>{_ev('pointerup',0,0)});const jx=await pg.evaluate(()=>{T.update(0);return 0});
// ult button
await pg.evaluate(()=>{T.g.ult=100});await pg.tap('#tA');await pg.waitForTimeout(100);ok(await pg.evaluate(()=>T.g.ult<100),'Ult button fires ultimate');
await pg.evaluate(()=>{T.g.sp.rocket=1;T.p.dcd=0});await pg.tap('#tD');await pg.waitForTimeout(30);ok(await pg.evaluate(()=>T.p.dcd>0),'Dash button dashes');
// banner/hud screenshot on elite floor
await pg.evaluate(()=>{T.p.hp=1e5;T.g.corr=70;T.g.floor=2;T.g.room='elite';T.startFloor()});await pg.waitForTimeout(900);await pg.screenshot({path:'p_elite.png'});
await pg.evaluate(()=>{T.g.en=[];T.g.spawnQ=[];T.g.scrap=60;T.floorDone()});await pg.waitForTimeout(200);await pg.screenshot({path:'p_loot.png'});
await pg.evaluate(()=>{T.g.room='shop';T.startFloor()});await pg.screenshot({path:'p_shop.png'});
const d=await (await b.newContext({viewport:{width:1200,height:820}})).newPage();d.on('pageerror',e=>errs.push(e.message));await d.goto('file://'+process.cwd()+'/../dist-test/index.html');await d.waitForTimeout(300);await d.click('[data-act=start]');await d.click('[data-act=wearer]');await d.waitForTimeout(3000);await d.screenshot({path:'p_desk.png'});
await d.evaluate(()=>{T.g.en=[];T.g.spawnQ=[];T.floorDone()});await d.waitForTimeout(200);await d.screenshot({path:'p_desk_loot.png'});
console.log('errors',errs.length?errs:'none');await b.close()})();
