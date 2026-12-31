'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {recover,catalog}=require('../services/studio-dialog-audit');
const facts={goal:'audita',context:{'src/a.js':{blocks:[{first:22,last:400,code:'x\ny'}]}},calls:['src/b.js:L34 api()'],mounts:[],verifiedTools:['QuickJS · casos']};
const noop=async()=>{};
test('solo enlaza fragmentos realmente presentes, incluso si el bloque está recortado',()=>{
 assert.deepEqual(catalog(facts).map(i=>i.ref),['src/a.js:L22-L23','src/b.js:L34']);
});
test('la reconstrucción aparta la conclusión sin respaldo y separa las fuentes',async()=>{
 const result=await recover({facts,canRetry:true,guard:noop,event:noop,generate:async()=>JSON.stringify({findings:[{text:'Falso',ids:['S99']},{text:'Válido',ids:['S2']}]})});
 assert.match(result.plan,/Válido/);assert.doesNotMatch(result.plan,/Falso/);
 assert.match(result.auditEvidence[0],/src\/b.js:L34/);
 assert.equal(result.reviewed,false);
});
test('con el presupuesto agotado da alcance y límites sin consumir otra consulta',async()=>{
 let n=0;
 const result=await recover({facts,canRetry:false,guard:noop,event:noop,generate:async()=>n++});
 assert.equal(n,0);assert.equal(result.localOnly,true);assert.ok(result.auditEvidence.length);assert.match(result.plan,/pendiente/);
});
