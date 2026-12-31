// Runs every check suite. t3-t11 use ../dist-test (npm run build:test); t12-pwa uses ../dist (npm run build).
const {execFileSync}=require('child_process');
const suites=[['t3.js',19],['t6.js',0],['t7.js',13],['t8.js',5],['t10.js',4],['t11.js',31],['t12-pwa.js',4],['t13.js',13],['t14.js',5],['t15.js',9],['t16.js',9],['t17.js',13],['t18.js',10],['t19.js',11],['t20.js',8],['t21.js',12],['t22.js',11],['t23.js',13],['t24.js',13],['t25.js',15],['t27.js',9],['t28.js',9],['t29.js',7],['t30.js',10],['t31.js',36],['t32.js',9],['t33.js',13],['t34.js',16],['t35.js',18],['t36.js',39],['t37.js',39],['t38.js',29],['t39.js',22],['t40.js',28],['t41.js',36]];let bad=0;
for(const[f,want]of suites){let out='',late='';try{out=execFileSync('node',[f],{cwd:__dirname,encoding:'utf8',timeout:300000})}catch(e){out=(e.stdout||'')+(e.stderr||'');if(e.code==='ETIMEDOUT')late='(stopped after 5 minutes)'}
 const pass=(out.match(/^PASS/gm)||[]).length,fail=(out.match(/^FAIL/gm)||[]).length,errs=/errors?:? none|ERRORS: none/i.test(out);
 const ok=fail===0&&errs&&(!want||pass>=want);if(!ok)bad++;console.log(ok?'ok  ':'FAIL',f.padEnd(7),want?`${pass}/${want} checks`:'',errs?'':late||'(page errors or crash)');if(!ok)console.log(out.split('\n').filter(l=>!/^PASS/.test(l)).slice(0,15).join('\n'))}
console.log(bad?`${bad} suite(s) failed`:'all suites passed');process.exit(bad?1:0)
