// Sprite art (on by default): every class, the allies and all monsters are drawn with DawnLike sprites; Settings > Sprite art turns them off.
const {chromium}=require('playwright');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:420,height:760}});const errs=[];pg.on('pageerror',e=>errs.push(String(e.stack||e.message||e).slice(0,300)));
const DT=process.env.DT||process.cwd()+'/../dist-test';await pg.goto('file://'+DT+'/index.html');await pg.waitForTimeout(300);
// frames drawn with the knight sprite while this wearer stands in the arena
const drawn=async(cls,on)=>{await pg.evaluate(([cls,on])=>{Object.assign(T.store,{played:1,tips:false,diff:'easy',reduceMotion:true,sprites:on});document.querySelector('#ov').classList.remove('on');T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls});g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.tr=null;p.hp=p.max=1e6;p.x=180;p.y=420},[cls,on]);
 const f0=await pg.evaluate(()=>T.spriteFrames);await pg.waitForTimeout(400);return (await pg.evaluate(()=>T.spriteFrames))-f0};
const off=await drawn('crusader',false),on=await drawn('crusader',true),bardOff=await drawn('bard',false);
ok(off===0&&on>5,'with Sprite art on, the Crusader is drawn with the knight sprite (sprite frames in 0.4 s: off '+off+', on '+on+')');
const cls={};for(const c of['ranger','mage','assassin','necro','berserker','cleric','bard','goose'])cls[c]=await drawn(c,true);
ok(Object.values(cls).every(n=>n>5),'the other eight classes are drawn with their sprites too ('+JSON.stringify(cls)+')');
ok(bardOff===0,'with Sprite art off, heroes keep the drawn look ('+bardOff+' sprite frames on the Bard)');
// Necromancer minions (skeletons from the ultimate) use the skeleton sprite
const minions=async on=>{await drawn('necro',on);await pg.evaluate(()=>{T.g.ult=100;T.ult()});const f0=await pg.evaluate(()=>T.allyFrames);await pg.waitForTimeout(300);return pg.evaluate(f0=>({n:T.g.allies.filter(a=>a.k==='skel').length,frames:T.allyFrames-f0}),f0)};
const nOff=await minions(false),nOn=await minions(true);
ok(nOff.frames===0&&nOn.n>0&&nOn.frames>=nOn.n*5,'Necromancer minions are drawn with the skeleton sprite (frames in 0.3 s: off '+nOff.frames+', on '+nOn.frames+' for '+nOn.n+' minions)');
// sprites are on by default: a save without the setting draws the Crusader with the sprite
const dflt=await (async()=>{await drawn('crusader',true);await pg.evaluate(()=>{delete T.store.sprites});const f0=await pg.evaluate(()=>T.spriteFrames);await pg.waitForTimeout(300);return (await pg.evaluate(()=>T.spriteFrames))-f0})();
ok(dflt>0,'Sprite art is on by default ('+dflt+' sprite frames with no saved setting)');
// Wardrobe skins and armour tiers tint the hero sprite; a plain suit with no armour is drawn untinted
const tint=async(skin,tier)=>{await drawn('crusader',true);await pg.evaluate(([skin,tier])=>{T.store.skin=skin;for(const k of['helm','chest','boots'])T.g.arm[k]=tier},[skin,tier]);const f0=await pg.evaluate(()=>T.tintFrames);await pg.waitForTimeout(300);return (await pg.evaluate(()=>T.tintFrames))-f0};
const tPlain=await tint('plain',0),tArm=await tint('plain',3),tSkin=await tint('gold',0);await pg.evaluate(()=>{T.store.skin='plain'});
ok(tPlain===0&&tArm>0&&tSkin>0,'skins and armour tiers tint the sprite (tinted frames in 0.3 s: plain '+tPlain+', tier 3 armour '+tArm+', Rusty Gold skin '+tSkin+')');
// the setting is in Settings and flips store.sprites
const st=await pg.evaluate(()=>{T.store.sprites=false;T.showSettings();const r=document.querySelector('[data-act="set"][data-k="sprites"]');if(!r)return{row:false};r.click();return{row:true,now:T.store.sprites}});
ok(st.row&&st.now===true,'Settings has a "Sprite art" switch ('+JSON.stringify(st)+')');
// swinging and getting hit with the sprite on cause no errors
await pg.evaluate(()=>{document.querySelector('#ov').classList.remove('on');T.store.sprites=true;T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:'crusader'});g.floor=1;g.room='fight';T.startFloor();p.hp=p.max=1e6});
await pg.waitForTimeout(1500);
// every monster type is drawn with a sprite when the setting is on, and none when it is off
const mon=async on=>{await pg.evaluate(on=>{document.querySelector('#ov').classList.remove('on');T.store.sprites=on;T.newRun();const g=T.g,p=T.p;g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.under=[];g.tr=null;p.hp=p.max=1e6;p.x=180;p.y=600;
 ['slime','skel','bat','gob','beetle','mole','acolyte','mimic','gary','landlord'].forEach((t,i)=>{T.spawnE(t);const e=g.en[g.en.length-1];e.x=40+(i%5)*70;e.y=150+Math.floor(i/5)*150;e.spd=0;e.hp=e.max=1e9;e.cd=99;e.under=0;if(t==='mimic'||t==='mole')e.mode='walk'})},on);
 const f0=await pg.evaluate(()=>T.monFrames);await pg.waitForTimeout(300);return pg.evaluate(f0=>({n:T.g.en.length,frames:T.monFrames-f0}),f0)};
const mOff=await mon(false),mOn=await mon(true);
ok(mOff.frames===0&&mOn.n===10&&mOn.frames>=10*5,'with Sprite art on, all 10 monster types are drawn with sprites (frames in 0.3 s: off '+mOff.frames+', on '+mOn.frames+')');
// DawnLike's hidden Platino: a slime that first appears while lifetime kills end in 777 is drawn as him
const plat=[];const k0=await pg.evaluate(()=>T.store.kills);
for(const k of[776,777]){await pg.evaluate(k=>{document.querySelector('#ov').classList.remove('on');T.store.sprites=true;T.store.kills=k;T.newRun();const g=T.g;g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];T.spawnE('slime');T.g.en[0].hp=T.g.en[0].max=1e9},k);await pg.waitForTimeout(150);plat.push(await pg.evaluate(()=>!!(T.g.en[0]&&T.g.en[0].plat)))}
await pg.evaluate(k=>{T.store.kills=k},k0);
ok(plat[0]===false&&plat[1]===true,'Platino hides as a slime only when lifetime kills end in 777 ('+JSON.stringify(plat)+')');
// attack animation pulses: firing sets p.act, a monster that bites sets e.bite (both drawn as a lunge or recoil)
const pulse=await pg.evaluate(()=>{T.store.reduceMotion=false;T.newRun();const g=T.g,p=T.p;g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];p.w=Object.assign({},p.w,{cls:'crusader'});p.hp=p.max=1e9;p.inv=0;p.dash=0;p.atk=0;T.fire(Math.PI);const act=p.act;p.atk=99;
 T.spawnE('skel');const e=g.en[0];e.x=p.x+5;e.y=p.y;e.hp=e.max=1e9;let bit=0;for(let i=0;i<30&&!bit;i++){p.inv=0;T.update(1/60);bit=e.bite||0}return{act,bit}});
await pg.waitForTimeout(300);
ok(pulse.act===1&&pulse.bit>0,'attacks start an animation pulse for the hero and the monster ('+JSON.stringify(pulse)+')');
// power looks: aura, shards and wings stack up at 3, 6 and 10 total armour tiers, on both looks, and only on the worn hero
const pw=async(tiers,sp)=>{await pg.evaluate(([t,sp])=>{document.querySelector('#ov').classList.remove('on');T.store.sprites=sp;T.newRun();const g=T.g,p=T.p;g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];p.hp=p.max=1e9;
 const k=['helm','chest','gaunt','boots'];k.forEach((s,i)=>{g.arm[s]=Math.floor(t/4)+(i<t%4?1:0)})},[tiers,sp]);const f0=await pg.evaluate(()=>T.powerFrames);await pg.waitForTimeout(300);return pg.evaluate(f0=>({stage:T.powerStage(),frames:T.powerFrames-f0}),f0)};
const P={};for(const n of[2,3,6,10,16])P[n]=await pw(n,true);const pDrawn=await pw(6,false);
ok(P[2].stage===0&&P[2].frames===0&&P[3].stage===1&&P[6].stage===2&&P[10].stage===3&&P[16].stage===3&&P[10].frames>5&&pDrawn.frames>5,'power looks grow in stages with total armour tiers, on sprite and drawn heroes ('+JSON.stringify({...P,drawn:pDrawn})+')');
// allies (Necromancer skeletons here) carry the same power look, scaled to their size
const apw=async t=>{await pg.evaluate(t=>{document.querySelector('#ov').classList.remove('on');T.store.sprites=true;T.newRun();const g=T.g,p=T.p;p.w=Object.assign({},p.w,{cls:'necro'});g.floor=1;g.room='fight';T.startFloor();g.spawnQ=[];g.en=[];g.tr=null;p.hp=p.max=1e9;
 ['helm','chest','gaunt','boots'].forEach((s,i)=>{g.arm[s]=Math.floor(t/4)+(i<t%4?1:0)});g.ult=100;g.ulock=0;T.ult()},t);const f0=await pg.evaluate(()=>T.allyPowerFrames);await pg.waitForTimeout(300);return pg.evaluate(f0=>({allies:T.g.allies.length,frames:T.allyPowerFrames-f0}),f0)};
const a0=await apw(0),a13=await apw(13);
ok(a0.frames===0&&a13.allies>0&&a13.frames>=a13.allies*5,'allies show the wearer\'s power look ('+JSON.stringify({none:a0,stage3:a13})+')');
// Trial: the heroes can use sprites rendered from the 3D models (on by default): front view walking down, back view walking up
const r3=async(on,key)=>{await drawn('crusader',true);await pg.evaluate(on=>{if(on===undefined)delete T.store.r3d;else T.store.r3d=on},on);if(key)await pg.keyboard.down(key);const f0=await pg.evaluate(()=>[T.r3Frames,T.r3Back,T.spriteFrames]);await pg.waitForTimeout(400);if(key)await pg.keyboard.up(key);
 return pg.evaluate(f0=>({r3:T.r3Frames-f0[0],back:T.r3Back-f0[1],sprite:T.spriteFrames-f0[2]}),f0)};
const rOff=await r3(false),rDef=await r3(undefined,'s'),rUp=await r3(true,'w'),rAll={};for(const c of['ranger','mage','assassin','necro','berserker','cleric','bard','goose']){await drawn(c,true);const f0=await pg.evaluate(()=>T.r3Frames);await pg.waitForTimeout(300);rAll[c]=(await pg.evaluate(()=>T.r3Frames))-f0}
ok(rOff.r3===0&&rOff.sprite>5&&rDef.r3>5&&rDef.back===0&&rUp.back>0&&Object.values(rAll).every(n=>n>5),'3D-rendered heroes are on by default for all nine classes, face front walking down and show their backs walking up ('+JSON.stringify({off:rOff,dflt:rDef,up:rUp,others:rAll})+')');
// the 3D-rendered art covers the monsters and the Necromancer's minions too, and the switch turns them all back
const m3=async on=>{const r=await mon(true);await pg.evaluate(on=>{T.store.r3d=on},on);const f0=await pg.evaluate(()=>[T.m3Frames,T.monFrames]);await pg.waitForTimeout(300);return pg.evaluate(f0=>({n:T.g.en.length,m3:T.m3Frames-f0[0],mon:T.monFrames-f0[1]}),f0)};
const m3On=await m3(true),m3Off=await m3(false);await pg.evaluate(()=>{delete T.store.r3d});
const a3=await (async()=>{await drawn('necro',true);await pg.evaluate(()=>{T.g.ult=100;T.ult()});const f0=await pg.evaluate(()=>T.m3Frames);await pg.waitForTimeout(300);return pg.evaluate(f0=>({n:T.g.allies.length,m3:T.m3Frames-f0}),f0)})();
ok(m3On.n===10&&m3On.m3>=10*5&&m3Off.m3===0&&m3Off.mon>=10*5&&a3.n>0&&a3.m3>=a3.n*5,'3D-rendered art draws all 10 monster types and the minions; switched off, the pixel art returns ('+JSON.stringify({on:m3On,off:m3Off,minions:a3})+')');
const st3=await pg.evaluate(()=>{T.showSettings();const r=document.querySelector('[data-act="set"][data-k="r3d"]');if(!r)return{row:false};r.click();const a=T.store.r3d;document.querySelector('[data-act="set"][data-k="r3d"]').click();return{row:true,first:a,second:T.store.r3d}});
ok(st3.row&&st3.first===false&&st3.second===true,'Settings has a "3D-rendered art" switch ('+JSON.stringify(st3)+')');
console.log('errors',errs.length?errs:'none');ok(!errs.length,'no page errors');await b.close()})();
