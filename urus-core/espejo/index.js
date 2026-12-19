'use strict';
const daily=require('./daily');
const dialogue=require('./dialogue');
const budget=require('./budget');
const learning=require('./learning');
const {run,uuid,fail,transact}=require('./service');
const {randomUUID}=require('node:crypto');

function handlers(accounts,pool,answer){
 const handle=(chat,operation)=>async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
   // authRequired verifies the signature and expiry before this handler.
   const id=req.user?.id;
   if(!uuid(id)) throw fail(401);
   if(!pool) throw fail(503);
   const account=await accounts.query('SELECT id FROM public.users WHERE id=$1 AND email=$2',[id,req.user.email]);
   if(!account.rows.length) throw fail(401);
   if(operation){
    const key=req.params?.id;
    if(['habit','review'].includes(operation)&&!uuid(key)) throw fail(400);
    const result=await transact(pool,id,async q=>{
     if(operation==='initiative')return daily.initiative(q,req.params.kind);
     if(operation==='goals') return {goals:await learning.cascade(q)};
     await learning.lock(q);
     if(operation==='start'){
      const mission=req.body?.mission;
      if(typeof mission!=='string'||!mission.trim()||mission.length>500)throw fail(400);
      const rows=await q(`INSERT INTO espejo.users(user_id,day_one_date,primary_mission)
       VALUES($1,(now() AT TIME ZONE 'America/Puerto_Rico')::date,$2)
       ON CONFLICT(user_id) DO NOTHING RETURNING user_id`,[mission.trim()]);
      return {created:!!rows.length};
     }
     if(operation==='checkout')return daily.checkout(q,req.body||{});
     if(operation==='saveGoals'){
      await q(`INSERT INTO espejo.users(user_id,day_one_date)
       VALUES($1,(now() AT TIME ZONE 'America/Puerto_Rico')::date) ON CONFLICT DO NOTHING`);
      return learning.saveGoals(q,req.body||{});
     }
     return learning[operation](q,key,req.body||{});
    });
    return res.json(result);
   }
   const message=typeof req.body?.message==='string'?req.body.message.trim():'';
   const requestId=req.headers['idempotency-key']??randomUUID();
   if(chat && (!message || message.length>4000 || !uuid(requestId))) throw fail(400);
   const state=await run(pool,id,chat?{message,requestId}:null);
   if(!chat){
    const [usage,history]=await Promise.all([budget.usage(pool,id,!!answer),dialogue.history(pool,id)]);
    return res.json({...state,usage,history});
   }
   res.set('Idempotency-Key',requestId);
   if(state.brake) return res.json({ok:true,goal_id:state.focus?.id||null,reply:'Guardé la idea en la bóveda. Retoma tu prioridad: '+state.brake.resume});
   if(req.body?.localOnly===true){
    return res.json({ok:true,mode:'local',reply:state.recent.some(x=>x.evidence.request_id===requestId)
     ?'Anotado en tu memoria de hoy.':'No pude identificar el dato. Prueba con una frase corta.'});
   }
   const context=await dialogue.contextFor(pool,id,state,requestId);
   if(typeof req.body?.project==='string')context.selectedBrainProject=req.body.project.slice(0,120);
   const response=await budget.respond(pool,id,requestId,message,context,answer);
   if(response.mode==='model'){
    try{await dialogue.remember(pool,id,state.profile,requestId,message,response.reply)}
    catch{response.memory_warning=true}
   }
   return res.json({ok:true,goal_id:state.focus?.id||null,...response});
  }catch(e){
   const code=[400,401,404,409,503].includes(e.status)?e.status:503;
   return res.status(code).json({ok:false,error:'espejo_unavailable',status:code});
  }
 };
 return {start:handle(false,'start'),checkout:handle(false,'checkout'),initiative:handle(false,'initiative'),live:handle(false),chat:handle(true),goals:handle(false,'goals'),
  saveGoals:handle(false,'saveGoals'),habit:handle(false,'habit'),review:handle(false,'review')};
}
module.exports=function mount(app,accounts,authRequired){
 if(!process.env.ESPEJO_DATABASE_URL) return;
 const pool=new (require('pg').Pool)({connectionString:process.env.ESPEJO_DATABASE_URL,max:2,connectionTimeoutMillis:5000});
 pool.on('error',()=>console.error('Espejo pool connection error'));
 const studio=require('../studio-auth');
 const browser=require('./browser');
 const personal=browser.identity(authRequired);
 app.post('/api/espejo/session',studio,authRequired,browser.save);
 app.delete('/api/espejo/session',studio,browser.clear);
 const routes=handlers(accounts,pool,budget.provider());
 app.get('/api/espejo/access',studio,(_req,res)=>res.set('Cache-Control','no-store').json({ok:true}));
 app.post('/api/espejo/start',studio,personal,routes.start);
 app.put('/api/espejo/checkout',studio,personal,routes.checkout);
 app.post('/api/espejo/initiatives/:kind',studio,personal,routes.initiative);
 app.get('/api/espejo/live',studio,personal,routes.live);
 app.get('/api/espejo/goals',studio,personal,routes.goals);
 app.put('/api/espejo/goals',studio,personal,routes.saveGoals);
 app.patch('/api/espejo/habits/:id',studio,personal,routes.habit);
 app.post('/api/espejo/reviews/:id',studio,personal,routes.review);
 app.post('/api/chat',studio,personal,routes.chat);
};
module.exports.handlers=handlers;
