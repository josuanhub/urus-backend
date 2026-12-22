const test=require('node:test'),assert=require('node:assert/strict');
const policy=require('../urus-core/analysis-provider');
const env={RAILWAY_ENVIRONMENT_ID:'3c5a4d63-d7b5-4850-af38-62cb4db2dd66',RAILWAY_SERVICE_ID:'d3ef19e2-8462-47a1-ad39-e5977e5741f0'};
test('pruebas prioriza DeepSeek y solo usa respaldo tras fallo',async()=>{
 const calls=[];
 const r=await policy(async(p,m)=>{calls.push(m);if(p==='deepseek')throw Error();return 'ok'},env);
 assert.deepEqual(calls,['deepseek-v4-flash','gpt-4o-mini']);
 assert.equal(r.provider,'openai');
 assert.equal((await policy(async p=>p,env)).value,'deepseek');
});
test('otros destinos conservan configuración',async()=>{
 for(const key of Object.keys(env))assert.equal((await policy(async p=>p,{...env,[key]:'other'})).value,'openai');
});
test('fallo doble y filtro no fabrican éxito',async()=>{
 let count=0;
 await assert.rejects(policy(async()=>{count++;throw Error()},env));
 assert.equal(count,2);
 await assert.rejects(policy(async()=>{count++;throw Object.assign(Error(),{code:'content_filter'})},env));
 assert.equal(count,3);
});
