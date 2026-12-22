const test=require('node:test'),assert=require('node:assert/strict');
const research=require('../urus-core/scan-research');
const row=(url,content)=>({url,content});
const site=row('https://ejemplo.test/citas','Salón Norte · Arecibo · citas con depósito');
test('dos búsquedas, prioriza coincidencia, deduplica y descarta enlaces inválidos',async()=>{
 const calls=[];
 const r=await research(async x=>{
  calls.push(x);
  return {results:x.depth==='basic'?[row('https://otros.test','Salón Sur pagos'),row(site.url+'?utm_source=a','Salón Norte'),row('javascript:x','error')]:[site]};
 },'Salon Norte','Arecibo','ejemplo.test');
 assert.deepEqual(calls.map(x=>x.depth),['basic','advanced']);
 assert.match(calls[1].query,/site:ejemplo.test/);
 assert.equal(r.items.length,1);
 assert.equal(r.items[0].content,site.content);
 assert.equal(r.partial,false);
});
test('conserva búsqueda parcial y propaga fallo total',async()=>{
 const r=await research(async x=>{if(x.depth==='advanced')throw Error();return {results:[site]}},'Salon','Norte');
 assert.ok(r.partial);assert.equal(r.items.length,1);
 await assert.rejects(research(async()=>{throw Error()},'Salon','Norte'));
});
test('ruta profunda excluye respuestas y notas privadas de las consultas de ampliación',async()=>{
 let handler;const queries=[];
 require('../urus-core/scan').mount({get(){},post(p,f){if(p==='/scans/research')handler=f}},{query:async()=>({})},{IMPL:{web_search:async x=>{queries.push(x.query);return {results:[site]}}}});
 let result;
 await handler({body:{query:'privado',conversation:'privado',deep:true,name:'Salon Norte',location:'PR'}},{set(){},json(x){result=x},status(){return this}});
 assert.ok(result.ok);assert.equal(queries.length,4);assert.ok(!queries.join('').includes('privado'));
});
test('URUS Arecibo descarta homónimos extranjeros y resultados solo de la ciudad',async()=>{
 const results=['URUS Educación Metepec México','URUS equipos médicos Santo Domingo','Universidad de Arecibo','Lamborghini Urus en México','URUS Arecibos'].map((x,i)=>row('https://ejemplo.test/'+i,x));
 const run=()=>research(async()=>({results}),'URUS','Arecibo, Puerto Rico');
 assert.deepEqual((await run()).items,[]);
 results.push(row('https://empresa.test','Urus · Arecibo, Puerto Rico'));
 assert.equal((await run()).items.length,1);
});
test('una mención textual no confirma la identidad de la sede',async()=>{
 const r=await research(async()=>({results:[row('https://example.test','Crossway · Puerto Rico')]}),'Crossway','Puerto Rico','');
 assert.match(r.items[0].topic,/confirma negocio y sede/);
});
test('si el dominio carece de sede amplía y se detiene al hallar ambos indicios',async()=>{
 let calls=0;
 const r=await research(async()=>({results:[++calls<3?row('https://ejemplo.test','Salón Norte'):site]}),'Salón Norte','Arecibo','ejemplo.test');
 assert.equal(r.attempts,3);
 assert.ok(r.items[0].local&&r.items[0].site);
});
test('homónimos sin municipio no fuerzan una identidad tras agotar la búsqueda',async()=>{
 const r=await research(async()=>({results:[row('https://otro.test','Salón Norte en Lima')]}),'Salón Norte','Arecibo');
 assert.equal(r.attempts,4);assert.deepEqual(r.items,[]);
});
test('investigación integral incluye canales y experiencia con límite de búsquedas',async()=>{
 const queries=[];
 const r=await research(async x=>{queries.push(x.query);return {results:[site]}},'Salon Norte','Arecibo','ejemplo.test','',true);
 assert.equal(r.attempts,4);assert.equal(r.items.length,1);
 assert.ok(queries.some(x=>x.includes('canales de venta')));
 assert.ok(queries.some(x=>x.includes('reseñas')));
});
