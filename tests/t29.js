// The 3D cast and rooms: a face for everybody, a painting for every floor, and a death scene that only looks different.
const {chromium}=require('playwright');const path=require('path');const url='file://'+path.join(__dirname,'../dist-test/index.html');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);const errs=[];
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
(async()=>{const b=await chromium.launch({args});
// software WebGL can be very slow, so checks wait for drawn frames (FR) rather than for time, on a small screen
const FR=`window.fr=async n=>{const a=V3.fn;while(V3.fn<a+n)await new Promise(f=>setTimeout(f,8))}`;
const open=async(q,init,vp={width:390,height:780})=>{const c=await b.newContext({viewport:vp});const pg=await c.newPage();pg.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,300)));await pg.addInitScript(FR);if(init)await pg.addInitScript(init);await pg.goto(url+q);await pg.waitForTimeout(500);return pg};
const begin=pg=>pg.evaluate(()=>{T.store.played=1;T.store.tips=false;T.newRun();T.g.spawnQ=[];T.g.en=[];document.querySelector('#ov').classList.remove('on')});
// everybody has a face of their own, every floor its painting, and the death scene moves nobody for real
await (async()=>{const pg=await open('?gfx=3d',null,{width:240,height:480});await pg.waitForFunction(()=>window.V3);await begin(pg);const r=await pg.evaluate(async()=>{const o={},W=T.WALL;o.shots=new Set(W.map(w=>V3.portrait(w))).size;const F=new Set();for(const w of W)if(w.cls!=='goose'){const h=V3.heroRig(w);h.P.faces.forEach(t=>F.add(t.uuid));h.show(false)}o.faces=F.size;o.n=W.length;
const g=T.g,p=T.p;g.door=true;g.exitT=1e9;const art=new Set();for(let f=0;f<10;f++){g.act2=f>4;g.floor=f;V3.setRoom();const c=V3.room.art.material.map.image;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let k=0,h=0;for(let i=3;i<d.length;i+=404){k+=d[i]>120;h=(h*31+d[i-1])%1e9}if(k>1500)art.add(h)}o.art=art.size;
g.floor=4;g.act2=false;g.mode='play';p.w=W[0];p.hp=9e5;g.en=[];T.spawnE('gary');const e=g.en[0];e.age=9;e.cd=99;await fr(2);g.paused=true;e.x=p.x;e.y=p.y+6;const x=e.x,y=e.y,tr=g.tr;g.tr={t:.2,x:p.x,y:p.y};for(let i=0;i<40;i++)V3.monster(e,g.t,0,false);const A=V3.act.get(e);o.step=A.oy;o.still=e.x===x&&e.y===y;g.tr=tr;return o});
ok(r.shots===r.n&&r.faces===2*(r.n-2),'all '+r.n+' wearers have their own portrait and painted face');ok(r.art===10,'ten floors, ten different paintings ('+r.art+')');ok(r.step<-40&&r.still,'monsters step back in the death scene without moving in the game')})();
console.log('ERRORS:',errs.length?errs.slice(0,3).join('\n'):'none');await b.close()})();
