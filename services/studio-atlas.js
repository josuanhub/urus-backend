'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto');
const types=/\.(?:[cm]?[jt]sx?|html?|css|sql|json|md|ya?ml|toml|py|sh)$/i;
const privatePath=/(^|\/)(?:\.env|\.git\/|node_modules\/|private\/|credentials|secrets?|\.npmrc)|\.(pem|key|pfx|sqlite|dump)$/i;
function indexFile(file,source){
 const bindings=[],requests=[],routes=[],symbols=[],tables=new Set(),imports=new Set(),calls=new Set();
 const lines=source.split('\n');
 for(const [i,raw] of lines.entries()){
  const l=raw.slice(0,5000);
  if(/^\s*(\/\/|\*|#)/.test(l))continue;
  // Collect literal wiring only. Never expose the surrounding server source.
  const binding=l.match(/\bapp\.use\(\s*['"]([/\w.-]+)['"]\s*,\s*require\(['"](\.[/\w.-]+)['"]\)/);
  const direct=l.match(/^\s*require\(['"](\.[/\w.-]+)['"]\)\(\s*app\b/);
  if(binding||direct)bindings.push({prefix:binding?binding[1]:'',module:binding?binding[2]:direct[1],line:i+1});
  const req=l.match(/\bfetch\(\s*['"](\/[\w./-]+)['"]\s*,\s*\{[^}]*?\bmethod:\s*['"](get|post|put|patch|delete)['"]/i);
  if(req)requests.push({method:req[2].toUpperCase(),path:req[1],line:i+1});
  const symbol=l.match(/^\s*(?:export\s+)?(?:async\s+)?(?:function|class)\s+([\w$]+)|^\s*(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/);
  if(symbol)symbols.push({name:symbol[1]||symbol[2],line:i+1});
  for(const m of l.matchAll(/\b(?:app|router|api)\.(get|post|put|patch|delete|use)\(\s*['"`]([/\w.:-]+)['"`]/g))routes.push({name:m[1].toUpperCase()+' '+m[2],line:i+1});
  for(const m of l.matchAll(/(?:require\(\s*|from\s+|import\s+|src=)["'](\.{0,2}\/[\w./-]+|[\w.-]+\.js)(?:\?[^"']*)?["']/g))imports.add(m[1]);
  for(const m of l.matchAll(/\b(?:CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?|INSERT\s+INTO|DELETE\s+FROM|UPDATE|JOIN|FROM)\s+([a-zA-Z_][\w.]{1,62})/g))tables.add(m[1]);
  for(const m of l.matchAll(/(?:fetch|request|api)\(\s*["'`]([/\w.:-]+)(?=["'`?])/g))calls.add(m[1]);
 }
 return {file,bindings,requests,lines:lines.length,symbols,routes,tables:[...tables],imports:[...imports],calls:[...calls]};
}
async function build(repo,root=path.resolve(__dirname,'..'),catalog=null){
 const r=catalog||await repo.catalog(),entries=r.inventory||[];
 if(!entries.length)throw Error('GitHub no devolvió inventario.');
 const files=[],skipped=[],names=new Set(entries.map(f=>f.path)),unresolved=[],links=[];
 const pending=[...entries];let budget=32*1024*1024;
 async function scan(){
  while(pending.length){
   const f=pending.shift(),p=f.path,skip=reason=>skipped.push({file:p,reason});
   if(!['100644','100755'].includes(f.mode)||p.includes('..')||path.isAbsolute(p)||privatePath.test(p)){skip('reservado o enlace');continue}
   if(!types.test(p)){skip('sin analizador de texto');continue}
   if(f.size>1500000||f.size>budget){skip('tamaño');continue}
   budget-=f.size;
   try{
    const name=path.resolve(root,p);
    if(await fs.realpath(name)!==name){skip('enlace');continue}
    const buf=await fs.readFile(name);
    if(createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex')!==f.sha){skip('versión local distinta');continue}
    if(buf.includes(0)){skip('binario');continue}
    files.push(indexFile(p,buf.toString('utf8')));
   }catch{skip('ausente del despliegue')}
  }
 }
 await Promise.all([scan(),scan(),scan(),scan()]);
 files.sort((a,b)=>a.file.localeCompare(b.file));
 for(const f of files){
  for(const name of f.imports){
   const target=name.startsWith('/')?'public'+name:path.posix.join(path.posix.dirname(f.file),name);
   const dest=[target,target+'.js',target+'.json',target+'.cjs',target+'/index.js'].find(x=>names.has(x));
   if(dest)links.push([f.file,dest]);else unresolved.push([f.file,name]);
  }
 }
 return {sha:r.sha,total:entries.length,files,skipped,links,unresolved,editable:r.files};
}
function facts(a,goal){
 const words=[...new Set(goal.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9_]{4,}/g)||[])].filter(w=>!['como','para','todo','este','esta','repositorio','arquitectura','archivos','audita','codigo','donde','funciona','dime','revisa','hacer','tengo','ahora','puedes','quiero','studioo'].includes(w));
 const rank=s=>words.filter(w=>s.toLowerCase().includes(w)).length;
 const scored=a.files.map(f=>{
  const symbols=[...f.routes,...f.symbols].filter(x=>rank(x.name)).slice(0,8);
  const n=rank(f.file)*6+Math.min(symbols.length,4)+rank(f.calls.join(' '))+rank(f.tables.join(' '));
  return {f,n,symbols};
 }).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 const focus=scored.length?scored.slice(0,8):a.files.filter(f=>['server.js','urus-core/routes.js','public/studio/index.html','services/studio-engineering.js','services/brain-factory.js'].includes(f.file)).map(f=>({f,symbols:[]}));
 const evidence=focus.map(({f,symbols})=>{
  const deps=a.links.filter(x=>x[0]===f.file).map(x=>x[1]),back=a.links.filter(x=>x[1]===f.file).map(x=>x[0]);
  return [f.file+' · '+f.lines+' líneas',...(symbols.length?symbols:[...f.routes,...f.symbols]).slice(0,4).map(t=>'L'+t.line+' '+t.name),deps.length?'Usa '+deps.slice(0,4).join(', '):'',back.length?'Lo usa '+back.slice(0,3).join(', '):'',f.tables.length?'SQL · '+f.tables.slice(0,6).join(', '):'',f.calls.length?'Solicitudes · '+f.calls.slice(0,5).join(', '):''].filter(Boolean).join('\n');
 });
 const counts={};for(const x of a.skipped)counts[x.reason]=(counts[x.reason]||0)+1;
 const summary='Revisión '+a.sha.slice(0,9)+' · '+a.total+' archivos inventariados, '+a.files.length+' analizados, '+a.skipped.length+' omitidos. '+a.links.length+' conexiones locales y '+a.files.reduce((n,f)=>n+f.routes.length,0)+' rutas o montajes literales. '+a.unresolved.length+' referencias por comprobar.';
 return {plan:summary,evidence:[...evidence,...Object.entries(counts).map(([k,n])=>'Omitidos · '+k+' · '+n),...a.unresolved.slice(0,5).map(x=>'Revisar referencia · '+x.join(' → '))],candidates:scored.filter(x=>a.editable.includes(x.f.file)).map(x=>x.f.file).slice(0,3)};
}
function cache(repo){
 let value,pending,until=0;
 return async(force=false,catalog=null)=>{
  if(!force&&value&&Date.now()<until&&(!catalog||catalog.sha===value.sha))return value;
  if(!pending)pending=build(repo,undefined,catalog).then(v=>{value=v;until=Date.now()+60000;return v}).finally(()=>{pending=null});
  return pending;
 };
}
module.exports={indexFile,build,facts,cache};
