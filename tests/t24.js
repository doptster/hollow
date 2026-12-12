// Sprite art trial: Settings > "Sprite art (trial)" draws the Crusader with 0x72's CC0 knight frames.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:420,height:760}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(300);
// the knight's teal armour, counted in a box around the wearer
const teal=async(cls,on)=>{await pg.evaluate(([cls,on])=>{Object.assign(T.store,{played:1,tips:false,diff:'easy',reduceMotion:true,sprites:on});document.querySelector('#ov').classList.remove('on');T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls});g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.tr=null;p.hp=p.max=1e6;p.x=180;p.y=420},[cls,on]);
 await pg.waitForTimeout(400);return pg.evaluate(()=>{const c=document.querySelector('canvas'),x=c.getContext('2d'),s=c.width/360,p=T.p,d=x.getImageData(Math.round((p.x-24)*s),Math.round((p.y-50)*s),Math.round(48*s),Math.round(66*s)).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<150&&d[i+1]>185&&d[i+2]>175&&Math.abs(d[i+1]-d[i+2])<40)n++;return n})};
const off=await teal('crusader',false),on=await teal('crusader',true),mage=await teal('mage',true);
ok(off<20&&on>150,'with Sprite art on, the Crusader is drawn with the knight sprite (teal pixels: off '+off+', on '+on+')');
ok(mage<20,'other classes keep the drawn look ('+mage+' teal pixels on the Mage)');
// the setting is in Settings and flips store.sprites
const st=await pg.evaluate(()=>{T.store.sprites=false;T.showSettings();const r=document.querySelector('[data-act="set"][data-k="sprites"]');if(!r)return{row:false};r.click();return{row:true,now:T.store.sprites}});
ok(st.row&&st.now===true,'Settings has a "Sprite art (trial)" switch ('+JSON.stringify(st)+')');
// swinging and getting hit with the sprite on cause no errors
await pg.evaluate(()=>{document.querySelector('#ov').classList.remove('on');T.store.sprites=true;T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:'crusader'});g.floor=1;g.room='fight';T.startFloor();p.hp=p.max=1e6});
await pg.waitForTimeout(1500);
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
