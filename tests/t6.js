const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+process.cwd()+'/../dist-test/index.html');await pg.waitForTimeout(200);
const r=await pg.evaluate(()=>{const out={};const W=T.g;for(const cls of ['crusader','assassin','mage','necro','ranger','bard','berserker','goose','cleric']){
 T.store.diff='easy';T.newRun();const g=T.g,p=T.p;const w=g.queue.concat([p.w]).find(x=>x.cls===cls)||null;
 // force class
 p.w=Object.assign({},p.w,{cls});g.floor=1;g.room='fight';T.startFloor();p.hp=1e6;
 let st={stun:0,slow:0,root:0,pois:0,burn:0},hp0=0,sc0=g.scrap,healed=0;
 for(let i=0;i<60*8;i++){const before=p.hp;T.update(1/60);if(p.hp>before)healed+=p.hp-before;for(const e of g.en){if(e.stun>0)st.stun++;if(e.slow>0)st.slow++;if(e.root>0)st.root++;if(e.pois>0&&e.poisT>0)st.pois++;if(e.burn>0)st.burn++}}
 out[cls]={kills:g.kills,stun:st.stun>0,slow:st.slow>0,root:st.root>0,poison:st.pois>0,burn:st.burn>0,healed:Math.round(healed),scrapStolen:g.scrap-sc0}}return out});
for(const[k,v]of Object.entries(r))console.log(k.padEnd(10),JSON.stringify(v));console.log('errors',errs.length?errs:'none');await b.close()})();
