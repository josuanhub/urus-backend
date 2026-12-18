'use strict';
process.env.ESPEJO_DAILY_CALLS='8';
process.env.ESPEJO_DAILY_TOKENS='16000';
const {PGlite}=require('@electric-sql/pglite');
const db=new PGlite();
const read=name=>require('fs').readFileSync(__dirname+'/sql/'+name+'.sql','utf8');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const {handlers}=require('./index');
const {run,transact}=require('./service');
const extract=require('./extract');
const a=randomUUID(),b=randomUUID(),key=randomUUID();
const pool={connect:async()=>({query:(...args)=>db.query(...args),release(){}})};
async function main(){
 await db.exec(`CREATE TABLE public.users(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email text UNIQUE NOT NULL,password_hash text NOT NULL,created_at timestamptz DEFAULT now());
 CREATE TABLE public.os_operator_direction(rev integer PRIMARY KEY,doc jsonb,saved_at timestamptz DEFAULT now());
 INSERT INTO public.os_operator_direction(rev,doc) VALUES(1,'{"goal":"privado"}')`);
 await db.exec(read('001_urus_espejo'));
 await db.exec(read('003_learning')+read('005_daily'));
 await db.exec(read('preview'));
 const countSql=read('check').split('todos deben dar cero.')[1];
 const before=(await db.query(countSql)).rows;
 await db.exec(read('seed'));
 assert.deepEqual((await db.query(countSql)).rows,before);
 const counts=await db.query("SELECT (SELECT count(*) FROM public.users) accounts,(SELECT count(*) FROM espejo.users) profiles");
 assert.deepEqual(counts.rows[0],{accounts:0,profiles:0});
 await db.query("INSERT INTO public.users(id,email,password_hash) VALUES($1,'a','!'),($2,'b','!')",[a,b]);
 await assert.rejects(run(pool,a),e=>e.status===503);
 await db.exec('CREATE ROLE espejo_app;'+read('grants')+read('003_grants')+read('005_grants')+'SET ROLE espejo_app;');
 await db.exec(read('check').split('-- Para validar')[0].split('-- Después')[1].split('\n').slice(1).join('\n'));
 const message='Construí 2 horas con claridad energía 4 retorno 8; Idea: otra app; Decisión: piloto 12 meses (USD) tomar: 1/2/3 omitir: 0/1/2; Vi videos 30 minutos por fatiga';
 const state=await run(pool,a,{message,requestId:key});
 assert.equal(state.profile.day_number,1);
 assert.equal(state.calibrating,true);
 assert.equal(state.daily.length,1);
 assert.equal(state.decisions.length,1);
 assert.equal(state.ideas.length,1);
 assert.equal(state.brake.action,'parked');
 assert.equal((await run(pool,a,{message,requestId:key})).recent.length,4);
 await assert.rejects(run(pool,a,{message:'otra',requestId:key}),e=>e.status===409);
 assert.equal((await run(pool,b)).started,false);
 await run(pool,b,{message:'Hola',requestId:randomUUID()});
 await transact(pool,b,async q=>assert.equal((await q('SELECT * FROM espejo.memory_events WHERE $1::uuid IS NOT NULL')).length,0));
 await assert.rejects(transact(pool,b,q=>q("INSERT INTO espejo.idea_vault(user_id,idea) VALUES($2,$1::text)",[a])),e=>e.code==='42501');
 assert.equal((await db.query('SELECT * FROM espejo.users')).rows.length,0);
 for(const day of [7,8]){
  await db.exec(`RESET ROLE; UPDATE espejo.users SET day_one_date=(now() AT TIME ZONE time_zone)::date-${day-1} WHERE user_id='${b}'; SET ROLE espejo_app;`);
  assert.equal((await run(pool,b)).calibrating,day===7);
 }
 for(const [verb,type] of [['Construí','construction'],['Publicado position','position'],['Vendí','sold'],['Consumo','consumption']]){
  assert.equal(extract(verb+' 30 min urgencia energía 4 retorno 0')[0].data.hour_type,type);
 }
 const routes=handlers({query:async(_,args)=>({rows:args[0]===a?[{id:a}]:[]})},pool,async()=> 'respuesta');
 const res={set(){},status(n){this.code=n;return this},json(x){return x}};
 const req={headers:{},user:{id:a,email:'a'},body:{message:'Aprendí a vender',user_id:b}};
 assert.equal((await routes.chat(req,res)).reply,'respuesta');
 assert.equal((await routes.live(req,res)).recent.length,5);
 await routes.live({...req,user:null},res);
 assert.equal(res.code,401);
 assert.equal((await run(pool,b)).recent.length,0);
 await require('./learning.test.cjs')(db,pool,a,b);
 await require('./daily.test.cjs')(db,pool,a,b);
 await db.exec('RESET ROLE');
 assert.equal((await db.query('SELECT * FROM public.os_operator_direction')).rows.length,1);
 console.log('OK: seed rollback, preview, roles, RLS, days 1/7/8, extraction, replay, handlers');
}
main().then(()=>db.close()).catch(e=>{console.error(e.message,e.stack?.slice(0,500));process.exit(1)});
