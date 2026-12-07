// Optional dev helper: `node scripts/fix-imports.mjs` rewrites each src module's import lines from what it uses.
import fs from 'fs';import * as acorn from 'acorn';
const dir=new URL('../src/',import.meta.url);const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js'));
const strip=t=>t.split('\n').filter(l=>!/^import \{[^}]*\} from '\.\/[\w-]+\.js';$/.test(l)).join('\n');
const decl={};const texts={};
for(const f of files){const t=strip(fs.readFileSync(new URL(f,dir),'utf8'));texts[f]=t;
 const ast=acorn.parse(t,{ecmaVersion:'latest',sourceType:'module'});
 for(const st of ast.body)if(st.type==='ExportNamedDeclaration'&&st.declaration){const d=st.declaration;(d.type==='FunctionDeclaration'?[d.id.name]:d.declarations.map(x=>x.id.name)).forEach(n=>{if(decl[n]&&decl[n]!==f)throw `${n} declared in ${decl[n]} and ${f}`;decl[n]=f})}}
for(const f of files){const t=texts[f];const own=new Set(Object.entries(decl).filter(([,df])=>df===f).map(([n])=>n));const imp={};
 // only count real code, not strings/comments, by scanning identifiers in the AST
 const used=new Set();const ast=acorn.parse(t,{ecmaVersion:'latest',sourceType:'module'});
 (function v(n){if(!n||typeof n!=='object')return;if(Array.isArray(n))return n.forEach(v);if(n.type==='Identifier')used.add(n.name);
  for(const k in n){if(k==='type'||k==='start'||k==='end')continue;
   if(n.type==='MemberExpression'&&k==='property'&&!n.computed)continue; // a.b: b is not a variable
   if((n.type==='Property'||n.type==='MethodDefinition'||n.type==='PropertyDefinition')&&k==='key'&&!n.computed&&!n.shorthand)continue; // {b:1}
   v(n[k])}})(ast);
 for(const[n,df]of Object.entries(decl))if(df!==f&&!own.has(n)&&used.has(n))(imp[df]=imp[df]||[]).push(n);
 const lines=t.split('\n');const firstCode=lines.findIndex(l=>!l.startsWith('import ')&&!l.startsWith('//'));
 const head=Object.entries(imp).sort().map(([df,ns])=>`import {${ns.sort().join(',')}} from './${df}';`);
 lines.splice(firstCode<0?0:firstCode,0,...head);fs.writeFileSync(new URL(f,dir),lines.join('\n'))}
console.log('imports rebuilt for',files.join(', '))
