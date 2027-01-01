'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {runJob}=require('../services/studio-engineering');
const {missingCitations}=require('../services/studio-dialog-direction');
const {restore}=require('../services/studio-dialog-audit');
const a='public/app.js',b='urus-core/scan.js';
const noop=async()=>{};
test('no confunde prefijos de línea, sufijos de ruta ni líneas truncadas',()=>{
 const facts={mounts:[],calls:['public/app.js:L123 api()'],context:{[a]:{blocks:[{first:30,last:100,code:'x'}]}}};
 assert.deepEqual(missingCitations('app.js:L123 public/app.js:L12 public/app.js:L31 public/app.js:L123',facts),['app.js:L123','public/app.js:L12','public/app.js:L31']);
});
test('relee con la misma revisión, descarta texto sin respaldo y reconstruye al segundo intento',async()=>{
 let n=0,reads=[];
 const r=await runJob({input:{mode:'explain',paths:[a],limit:3,verifyGoal:true,goal:'Investiga el módulo'},
 repo:{inventorySupported:true,catalog:async()=>({sha:'base',files:[a,b]}),read:async(path,sha)=>{reads.push([path,sha]);return path===a?'function abrir(){}':"router.get('/scans', listar)"}},
 guard:noop,event:noop,generate:async prompt=>{
  if(++n===1)return 'Conclusión inventada urus-core/scan.js:L1';
  const sources=JSON.parse(prompt.slice(prompt.indexOf('{"pregunta"'))).fragmentos;
  assert.match(sources[0].ref,/scan.js:L1/);
  return JSON.stringify({findings:[{text:'Existe una ruta. Verifica la respuesta HTTP.',ids:[n===2?'S999':sources[0].id]}]});
 }});
 assert.equal(n,3);assert(r.reconstructed);assert.match(r.plan,/Existe una ruta/);assert.doesNotMatch(r.plan,/inventada/);assert.deepEqual(reads,[[a,'base'],[b,'base']]);
});
test('solo consulta fuentes autorizadas y deja pendientes líneas inexistentes',async()=>{
 const r=await restore({facts:{context:{}},refs:['private/x.js:L1','public/app.js:L88','otra.js:L5'],files:[a,'private/x.js'],repo:{read:async p=>{assert.equal(p,a);return 'ok'}},guard:noop,event:noop});
 assert.equal(r.pending.length,3);assert.deepEqual(r.found,[]);
});
test('la voz automática prioriza Google masculina, luego masculina conocida y Google español',()=>{
 const html=require('node:fs').readFileSync('public/studio/index.html','utf8');
 const rank=require('node:vm').runInNewContext('('+html.slice(html.indexOf('function spanishVoices'),html.indexOf('const voiceMenu'))+')');
 assert.deepEqual(rank(['Lucía','Google español','Jorge','Google español Male'].map(name=>({name,lang:'es-ES'})).concat({name:'Google Male',lang:'en-US'})).map(v=>v.name),['Google español Male','Jorge','Google español','Lucía']);
});
