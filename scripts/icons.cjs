// Renders public/icon.svg to the PNG sizes phones and the web app manifest need. Run: node scripts/icons.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const svg=fs.readFileSync(path.join(__dirname,'../public/icon.svg'),'utf8');const b=await chromium.launch();
 for(const[name,size,pad]of[['icon-192.png',192,0],['icon-512.png',512,0],['icon-maskable-512.png',512,.12],['apple-touch-icon.png',180,0]]){
  const pg=await b.newPage({viewport:{width:size,height:size}});
  await pg.setContent(`<body style="margin:0;background:#140e19"><div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${svg.replace('<svg ',`<svg width="${size*(1-2*pad)}" height="${size*(1-2*pad)}" `)}</div></body>`);
  await pg.screenshot({path:path.join(__dirname,'../public',name)});await pg.close()}
 await b.close();console.log('icons written')})();
