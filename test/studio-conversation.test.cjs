'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {orchestrate}=require('../services/studio-engineering');
const guard=async()=>{},event=guard;
const path='urus-core/scan.js';
const repo={catalog:async()=>({files:[path],sha:'a'.repeat(40)}),read:async()=>"router.post('/scans',save)",commit:assert.fail,promote:assert.fail};
test('la respuesta conversacional conserva evidencias fuera del texto y rechaza una plantilla',async()=>{
 let calls=0;
 const answer='Yo empezaría por ver dónde se detiene el cliente. ¿Te preocupa el diagnóstico o lo que pasa después?';
 const result=await orchestrate({guard,event,repo,input:{goal:'Estoy pensando en cambiar Business Scan. ¿Qué opinas?',mode:'auto',limit:2},generate:async prompt=>{
  assert.ok(prompt.includes('MS-Ω'));return JSON.stringify({reply:++calls===1?'Riesgo · nada':answer,refs:['E1']});
 }});
 assert.equal(result.plan,answer);assert.equal(calls,2);assert.ok(result.reviewed);assert.deepEqual(result.sources,[path+':L1']);assert.ok(result.evidence.some(e=>e.includes('Segunda revisión')));
});
test('por voz se mantiene el hilo sin editar aunque se dicte una instrucción',async()=>{
 const input={goal:'Crea el archivo y publícalo',mode:'auto',conversationOnly:true,prior:{objective:'Diagnóstico',turns:[{role:'user',content:'La pregunta anterior'}]}};
 const r=await orchestrate({guard,event,repo,input,generate:async prompt=>{assert.match(prompt,/La pregunta anterior/);return 'Para preparar el cambio, usa el chat escrito.'}});
 assert.equal(r.kind,'chat');assert.equal(r.objective,'Diagnóstico');assert.ok(r.report);assert.ok(!r.files);
});
