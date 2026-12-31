'use strict';
// Reuse the shipped tests inside QuickJS. Guest code never executes in Node.
const {isolated}=require('./studio-checks');
const fs=require('node:fs/promises'),path=require('node:path');
const modules=['scan','scan-tenants','scan-orion','scan-enterprise','enterprise-evidence','analysis-provider'];
const suites=['business-scan','scan-assist','scan-orion'];
const core=n=>'urus-core/'+n+'.js';
const affected=files=>modules.some(n=>Object.hasOwn(files,core(n)));
const read=p=>fs.readFile(path.resolve(__dirname,'..',p),'utf8');
function guest(sources,testSource){
 const factories=Object.entries(sources).map(([name,src])=>JSON.stringify(name)+':function(module,exports,require){\n'+src+'\n}').join(',\n');
 return `(async()=>{
 const console={warn(){},error(){},log(){}},process={env:{}},Buffer={byteLength:s=>encodeURIComponent(s).replace(/%[0-9A-F]{2}/g,'_').length};
 const queue=[],cache=new Map(),modules={${factories}};
 function ok(v){if(!v)throw Error('assert')}
 const assert={ok,equal:(a,b)=>ok(Object.is(a,b)),deepEqual:(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b)),
   match:(s,r)=>ok(typeof s==='string'&&r.test(s)),doesNotMatch:(s,r)=>ok(typeof s==='string'&&!r.test(s)),
   throws:fn=>{try{fn()}catch{return}throw Error('throws')}};
 function require(key){
  if(key==='node:test')return (name,fn)=>queue.push(fn);
  if(key==='node:assert/strict')return assert;
  const name=key.replace(/^\\.\\.\\/urus-core\\/|^\\.\\//,'');
  if(!Object.hasOwn(modules,name))throw Error('module');
  if(!cache.has(name)){
   const m={exports:{}};cache.set(name,m);modules[name](m,m.exports,require);
  }
  return cache.get(name).exports;
 }
 (function(){${testSource}\n})();
 let count=0;
 for(const fn of queue){
  const clean=[];
  try{await fn({after:f=>clean.push(f)});count++}
  catch{globalThis.__result='fail-'+(count+1);return}
  finally{for(const f of clean)await f()}
 }
 globalThis.__result='ok-'+count;
 })()`;
}
async function verify(files={}){
 const sources=Object.fromEntries(await Promise.all(modules.map(async name=>[name,files[core(name)]??await read(core(name))])));
 const checks=[];
 for(const name of suites){
  const testPath='test/'+name+'.test.cjs';
  const suite=await read(testPath);
  const result=await isolated(guest(sources,suite),true,true);
  if(!/^ok-[1-9]\d*$/.test(result))throw Error('Prueba de comportamiento fallida · '+testPath+(/^fail-\d+$/.test(result)?' · caso '+result.slice(5):''));
  const count=Number(result.slice(3));
  if(count<[3,3,15][suites.indexOf(name)]||count>100)throw Error('Prueba fuera de rango.');
  for(let i=1;i<=count;i++)checks.push('QuickJS · '+name+' · caso '+i+' · dependencias simuladas');
 }
 return checks;
}
module.exports={affected,verify};
