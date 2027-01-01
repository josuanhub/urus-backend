'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const Ops=require('../services/studio-dialog-operations');
const {orchestrate}=require('../services/studio-engineering');
const guard=async()=>{};
test('seguimiento oral recupera contexto sin autorizar escritura',()=>{
 for(const q of ['¿Y tú puedes resolverlo?','Y eso que falta puede resolverlo','¿Y eso lo puedes resolver?', '¿Puedes comprobarlo tú?'])assert.ok(Ops.continuation(q),q);
 for(const q of ['No puedes resolverlo','¿Puedes resolver otro asunto?','Apruebo'])assert.ok(!Ops.continuation(q));
 assert.deepEqual(Ops.gaps('Falta leer operations() en public/studio/engineering.js',['public/studio/engineering.js'],{'public/studio/engineering.js':{partial:true}}),['public/studio/engineering.js']);
});
test('sin antecedente no asume un objetivo',async()=>{
 const result=await orchestrate({input:{mode:'auto',goal:'¿Puedes resolverlo?'},guard,event:guard});
 assert.equal(result.kind,'clarify');
});
test('misma conversación lee ambos extremos del medidor y prueba el render aislado',async()=>{
 const paths=['services/studio-dialog-operations.js','services/studio-engineering.js','public/studio/engineering.js'];
 const repo={inventorySupported:true,catalog:async()=>({sha:'a'.repeat(40),files:paths,readable:paths}),read:async p=>fs.readFileSync(require.resolve('../'+p),'utf8')};
 const goal='Y eso que falta puede resolverlo';
 let n=0;
 const result=await orchestrate({repo,input:{mode:'auto',goal,verifyGoal:true,paths:[],limit:3,prior:{objective:'Revisa el medidor de autonomía',turns:[]}},event:guard,guard,generate:async prompt=>{
  n++;
  assert.match(prompt,/function operations\(out,row\)/);
  assert.match(prompt,/meter\.snapshot\(/);
  assert.match(prompt,/pantalla simulados/);
  return 'El medidor recibe los datos. Falta comprobarlo en una sesión real.\nEVIDENCIA\nservices/studio-dialog-operations.js:L6';
 }});
 assert.equal(n,2);assert.equal(result.reviewed,true);assert.ok(result.report);assert.ok(!result.diff);
 assert.ok(result.testResults.some(t=>t.includes('Medidor de autonomía')));
});
test('lenguaje oral separado de evidencia y de respuestas incompletas',()=>{
 const src=fs.readFileSync(require.resolve('../public/studio/engineering.js'),'utf8');
 const speak=require('node:vm').runInNewContext('('+src.match(/function spokenResult[\s\S]*?\n\}/)[0]+')');
 assert.equal(speak('Informe final (segunda lectura)\nEl medidor recibe datos. Falta probarlo en pantalla.\nEVIDENCIA\npublic/studio/engineering.js:L244'),'El medidor recibe datos. Falta probarlo en pantalla.');
 assert.doesNotMatch(speak('services/studio-engineering.js:L987'),/\.js/);
 assert.match(speak('Todo correcto',{localOnly:true}),/incompleto/);
});
