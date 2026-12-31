'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {orchestrate,runJob}=require('../services/studio-engineering');
const policy=require('../services/studio-dialog-direction');
const {allowed}=require('../services/studio-git');
const suite=require('../services/studio-runner-scan');
const {run}=require('../services/studio-runner');
const guard=async()=>{},event=guard,sha='b'.repeat(40);
const sample={decision:'Aprovecha el diagnóstico de Enterprise.',reason:'Evita duplicar el análisis.',risk:'El permiso podría no estar conectado.',unknown:'Estado del despliegue',next:'Probar dos organizaciones.',refs:['E1']};
const repo={catalog:async()=>({sha,files:['urus-core/scan.js','urus-core/scan-tenants.js','private/file.js']}),read:async(p,s)=>{assert.equal(s,sha);return fs.readFileSync(p,'utf8')},commit:assert.fail,promote:assert.fail};
const input={mode:'auto',goal:'Estoy pensando en cambiar Business Scan. ¿Qué opinas?',limit:2};
test('criterio estratégico consulta GitHub y corrige citas inválidas antes de responder',async()=>{
 let n=0;
 const result=await orchestrate({repo,input,guard,event,generate:async prompt=>{
  assert.match(prompt,/MS-Ω \/ A33/);assert.match(prompt,/scan-tenants.js/);assert.doesNotMatch(prompt,/private\/file/);
  return JSON.stringify(n++===0?{...sample,refs:['inventada']}:sample);
 }});
 assert.equal(n,2);assert.ok(result.report&&result.reviewed);assert.match(result.sources[0],/scan.js:L/);assert.ok(!result.files);
});
test('sin GitHub separa la dirección del conocimiento técnico, sin inventar fuentes',async()=>{
 const result=await orchestrate({repo:{...repo,catalog:async()=>{throw Error('offline')}},input,guard,event,generate:async()=>JSON.stringify(sample)});
 assert.equal(result.reviewed,false);assert.deepEqual(result.sources,[]);assert.match(result.plan,/Sin evidencia/);
});
test('no confunde una orden explícita con una conversación estratégica',()=>{
 assert.equal(policy.wants('Implementa la dirección maestra',{}),false);
 assert.equal(policy.wants('¿Qué opinas?',{objective:'Revisar Business Scan'}),true);
 assert.equal(allowed('services/studio-dialog-direction.js'),false);
 assert.equal(allowed('services/studio-runner-scan.js'),false);
});
test('el segundo lector retira una cita inventada y no entrega datos del proveedor',async()=>{
 const facts={context:{'a.js':{blocks:[{first:3,last:5}]}},calls:[],mounts:[]};
 const r=await policy.review({answer:'a.js:L1',facts,guard,event,generate:async()=>'a.js:L90'});
 assert.equal(r.reviewed,false);assert.doesNotMatch(r.plan,/a.js/);
 const fixed=await policy.review({answer:'a.js:L1',facts,guard,event,generate:async()=>'Hecho en a.js:L3'});
 assert.ok(fixed.reviewed);
});
test('ejecuta suites desplegadas y detecta una regresión de escritura del candidato',async()=>{
 assert.equal((await run('business-scan')).length,21);
 const path='urus-core/scan.js';
 const broken=fs.readFileSync(path,'utf8').replace('res.status(409)','res.status(200)');
 await assert.rejects(suite.verify({[path]:broken}),/business-scan.test.cjs · caso 1/);
});
test('petición de pruebas directa sin consumir consultas ni generar ediciones',async()=>{
 const result=await orchestrate({repo,input:{...input,goal:'Ejecuta las pruebas de Business Scan'},guard,event,generate:assert.fail});
 assert.equal(result.kind,'tests');assert.equal(result.evidence.length,21);
});
test('repara una función, preserva el resultado esperado aunque la IA lo cambie y espera aprobación',async()=>{
 const path='services/suma-ejemplo.js';
 let n=0;
 const result=await runJob({repo:{...repo,catalog:async()=>({sha,files:[],occupied:[]})},
  input:{mode:'edit',goal:'Crea una función pura sumar',paths:[],create:path,limit:4,verifyGoal:true},
  event,guard,generate:async prompt=>{
   if(prompt.startsWith('REVISIÓN'))return JSON.stringify({ok:true,reason:'Se comprobó la suma.'});
   n++;
   if(n===2)assert.match(prompt,/Conserva los resultados/);
   return JSON.stringify({plan:'Sumar dos cantidades',edits:[{path,before:'',after:'function sumar(a,b){return a'+(n===3?'+':'-')+'b}'}],
    cases:[{path,fn:'sumar',args:[3,2],expected:n===2?1:5}]});
  }});
 assert.equal(n,3);assert.ok(result.hash);assert.match(result.files[path],/a\+b/);
});
