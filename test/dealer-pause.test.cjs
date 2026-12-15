const test=require('node:test'),assert=require('node:assert/strict');
const mount=require('../routes/dealer-pause');
test('Paused dealer is silent, unrelated entries are passed through', async()=>{
 const routes={},router={post:(path,fn)=>routes[path]=fn};
 const res={status(v){return this},sendStatus(v){return v},type(){return this},send(v){return v}};
 mount(router,()=>({query:async(sql,args)=>({rows:args.at(-1).endsWith('1000')?[{}]:[]})}));
 const next=()=> 'pass';
 const post=(route,body)=>routes[route]({body},res,next);
 const ivan={id:'179445479537142'},other={id:'other'};
 const batch={object:'page',entry:[ivan,other]};
 assert.equal(post('/webhook/facebook',{object:'page',entry:[ivan]}),200);
 assert.equal(post('/webhook/facebook',batch),'pass');
 assert.deepEqual(batch.entry,[other]);
 for(const route of ['/webhook/whatsapp-dealer','/v1/whatsapp/webhook']){
   assert.equal(await post(route,{To:'whatsapp:+1000'}),'<Response></Response>');
   assert.equal(await post(route,{To:'whatsapp:+1001'}),'pass');
 }
});