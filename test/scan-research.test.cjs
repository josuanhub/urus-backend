const test=require('node:test'),assert=require('node:assert/strict');
const research=require('../urus-core/scan-research');
const row=(url,content)=>({url,content});
const site=row('https://ejemplo.test/citas','Salón Norte · citas con depósito');
test('dos búsquedas, prioriza coincidencia, deduplica y descarta enlaces inválidos',async()=>{
 const calls=[];
 const r=await research(async x=>{
  calls.push(x);
  return {results:x.depth==='basic'?[row('https://otros.test','Salón Sur pagos'),row(site.url+'?utm_source=a','Salón Norte'),row('javascript:x','error')]:[site]};
 },'Salon Norte','Arecibo','ejemplo.test');
 assert.deepEqual(calls.map(x=>x.depth),['basic','advanced']);
 assert.match(calls[1].query,/site:ejemplo.test/);
 assert.equal(r.items.length,2);
 assert.equal(r.items[0].content,site.content);
 assert.equal(r.items[1].matched,false);
 assert.equal(r.partial,false);
});
test('conserva búsqueda parcial y propaga fallo total',async()=>{
 const r=await research(async x=>{if(x.depth==='advanced')throw Error();return {results:[site]}},'Salon','PR');
 assert.ok(r.partial);assert.equal(r.items.length,1);
 await assert.rejects(research(async()=>{throw Error()},'Salon','PR'));
});
test('ruta profunda excluye respuestas y notas privadas de ambas consultas',async()=>{
 let handler;const queries=[];
 require('../urus-core/scan').mount({get(){},post(p,f){if(p==='/scans/research')handler=f}},{query:async()=>({})},{IMPL:{web_search:async x=>{queries.push(x.query);return {results:[site]}}}});
 let result;
 await handler({body:{query:'privado',conversation:'privado',deep:true,name:'Salon Norte',location:'PR'}},{set(){},json(x){result=x},status(){return this}});
 assert.ok(result.ok);assert.equal(queries.length,2);assert.ok(!queries.join('').includes('privado'));
});
