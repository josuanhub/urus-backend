const test=require('node:test');
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const Factory=require('../services/brain-factory');
const roles=require('../urus-core/role-pack');
test('role routing and invalid pack',()=>{
 assert.equal(roles.decode(''),null);
 assert.throws(()=>roles.decode(gzipSync('{}').toString('base64')));
 for(const [agent,title,id] of [['research','web',7],['scraping','datos',7],['coding','interfaz',4],['strategy','diagnóstico',5],['strategy','propuesta',6],['strategy','gobernanza',9],['coding','construir',3],['coding','arquitectura técnica',2]]) {
   assert.deepEqual(roles.stepRoles({agent,title}),[id]);
 }
 assert.deepEqual(roles.stepRoles({agent:'strategy'},'Moltbook'),[9,'legacy']);
});
test('Factory passes profiles without saving private prompts',async()=>{
 const sequence=[];
 const replies=[{arquitecto:'a',constructor:'c',verificador:'v'},{acceptance:['guardar']},
 {title:'Protocolos',html:'<main></main>',css:'main{}',js:'async function demo(){await urus.load();await urus.save({},1)}'},
 {passed:true,issues:[]}];
 const out=await Factory.build({intent:'Protocolos',context:{},emit:async()=>{},saveTeam:async()=>{},
 generate:async(p,t,ids)=>{sequence.push(ids);return JSON.stringify(replies.shift())}});
 assert.deepEqual(sequence,[[1],[2,4],[3],[8]]);
 assert.equal(out.status,'completed');
 assert.ok(!JSON.stringify(out).includes('[SYSTEM_HEADER]'));
});
test('Business Scan delegates initial diagnosis only to BI',async()=>{
 let keys;
 await require('../urus-core/scan-factory').analyze({name:'Demo',notes:'Solicitud de protocolo'},async(p,t,ids)=>{
 keys=ids;return JSON.stringify({resumen_ejecutivo:'Caso',procesos:[{nombre:'Protocolos',cita:'Solicitud de protocolo'}]});
 });
 assert.deepEqual(keys,[5]);
});
