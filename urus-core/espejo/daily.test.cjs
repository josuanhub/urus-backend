'use strict';
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {handlers}=require('./index');
const {transact}=require('./service');

module.exports=async function dailyTest(db,pool,a,b){
 let calls=0;
 const routes=handlers({query:async()=>({rows:[{}]})},pool,async()=>{calls++;throw Error('simulated provider failure')});
 async function send(user,op,body={},kind='',status=200,key=randomUUID()){
  const res={code:200,set(){},status(n){this.code=n;return this},json(x){return x}};
  const out=await routes[op]({user:{id:user,email:'demo'},body,params:{kind},headers:{'idempotency-key':key}},res);
  assert.equal(res.code,status,JSON.stringify(out));return out;
 }
 const pm=await send(a,'initiative',{},'pm');
 assert.equal(pm.remind,true);
 const record={local_day:pm.local_day,achievements:'Demo',pending:'Contrato',leaks:'Distracción',
  value_generated:'Cotización',learning:'Preguntar',tomorrow_adjustment:'Llamar a las 9',user_id:b};
 await send(a,'checkout',{...record,learning:''},'',400);
 await send(a,'checkout',{...record,local_day:'2000-01-01'},'',409);
 const first=await send(a,'checkout',record);
 assert.equal((await send(a,'checkout',{...record,pending:'Firmar'})).id,first.id);
 assert.equal((await send(a,'initiative',{},'pm')).checkout.pending,'Firmar');
 assert.equal((await send(b,'initiative',{},'pm')).checkout,null);
 assert.equal((await send(a,'initiative',{},'am')).previous,null);
 assert.ok((await send(a,'initiative',{},'practice')).due);
 await send(a,'initiative',{},'bad',400);
 await db.exec("RESET ROLE; UPDATE espejo.daily_checkouts SET local_day=local_day-1; SET ROLE espejo_app;");
 assert.equal((await send(a,'initiative',{},'am')).previous.tomorrow_adjustment,record.tomorrow_adjustment);
 assert.equal((await send(b,'initiative',{},'am')).previous,null);
 await assert.rejects(transact(pool,b,q=>q('INSERT INTO espejo.daily_checkouts(user_id,local_day) VALUES($2,current_date) RETURNING $1::text',[a])),e=>e.code==='42501');
 assert.equal(calls,0);
 process.env.ESPEJO_DAILY_TOKENS='1';
 const low=await send(b,'chat',{message:'Aprendí a registrar costos'});
 assert.equal(low.mode,'local');assert.equal(calls,0);
 assert.ok((await send(b,'live')).recent.some(x=>x.event_text.includes('costos')));
 process.env.ESPEJO_DAILY_TOKENS='16000';
 process.env.ESPEJO_DAILY_CALLS='2';
 const key=randomUUID();
 assert.equal((await send(b,'chat',{message:'Hola'},'',200,key)).reason,'unavailable');
 await send(b,'chat',{message:'Hola'},'',200,key);
 assert.equal(calls,1);
 await send(b,'chat',{message:'Otra pregunta'});
 assert.equal(calls,2);
 assert.equal((await send(b,'chat',{message:'Otra más'})).mode,'local');
 assert.equal(calls,2);
 await transact(pool,b,async q=>assert.equal((await q('SELECT * FROM espejo.llm_reservations WHERE $1::uuid IS NOT NULL')).length,2));
 assert.equal((await db.query('SELECT * FROM espejo.llm_reservations')).rows.length,0);
 await assert.rejects(transact(pool,b,q=>q('INSERT INTO espejo.llm_reservations(user_id,request_id,local_day,reserved_tokens) VALUES($2,$1,current_date,1)',[a])),e=>e.code==='42501');
 console.log('OK: checkout continuity, initiatives, RLS, deterministic fallback, token/call budgets, duplicate key');
};
