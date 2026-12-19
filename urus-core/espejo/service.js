'use strict';
const learning=require('./learning');
const extract=require('./extract');
const {createHash}=require('node:crypto');
const fail=status=>Object.assign(new Error('espejo'),{status});
const uuid=x=>typeof x==='string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x);

async function transact(pool,id,work){
 if(!uuid(id)) throw fail(401);
 const c=await pool.connect();
 let discard=false;
 try{
  await c.query('BEGIN');
  await c.query("SET LOCAL statement_timeout='5s'");
  const role=(await c.query("SELECT rolsuper OR rolbypassrls AS unsafe FROM pg_roles WHERE rolname=current_user")).rows[0];
  if(!role || role.unsafe) throw fail(503);
  await c.query("SELECT set_config('urus.user_id',$1,true)",[id]);
  const query=async(sql,args=[])=>(await c.query(sql,[id,...args])).rows;
  const result=await work(query);
  await c.query('COMMIT');
  return result;
 }catch(e){
  try{await c.query('ROLLBACK')}catch{discard=true}
  throw e;
 }finally{c.release(discard)}
}

function run(pool,id,input=null){
 return transact(pool,id,async q=>{
  await learning.lock(q);
  if(input){
   await q(`INSERT INTO espejo.users(user_id,day_one_date)
    VALUES($1,(now() AT TIME ZONE 'America/Puerto_Rico')::date) ON CONFLICT DO NOTHING`);
  }
  const [profile]=await q(`SELECT primary_mission,daily_anchor,lifecycle_dimensions,calibration_days,
   day_one_date::text,(now() AT TIME ZONE time_zone)::date::text local_day,
   (now() AT TIME ZONE time_zone)::date-day_one_date+1 day_number FROM espejo.users WHERE user_id=$1`);
  if(!profile) return {started:false,goals:[],priority:null,lesson:null,active_habits:[],next_review:null,learning_status:'needs_goals'};
  if(profile.day_number<1) throw fail(409);
  const goals=await learning.cascade(q);
  if(!profile.primary_mission&&goals[0]?.level==="vision")profile.primary_mission=goals[0].title;
  const focus=goals.at(-1);
  let brake=null;
  if(input){
   const {message,requestId}=input;
   const hash=createHash('sha256').update(message).digest('hex');
   const [prior]=await q(`SELECT evidence->>'hash' AS hash FROM espejo.memory_events
     WHERE user_id=$1 AND evidence->>'request_id'=$2 LIMIT 1`,[requestId]);
   if(prior && prior.hash!==hash) throw fail(409);
   const events=extract(message);
   if(events.length>20) throw fail(400);
   for(const {kind,quote,data,confidence} of events){
    if(kind==='idea') brake={action:'parked',goal_id:focus?.id||null,resume:focus?.title||'Definir la cascada de objetivos'};
    if(prior) continue;
    const evidence={source:'api/chat',request_id:requestId,hash,quote,data};
    await q(`INSERT INTO espejo.memory_events(user_id,local_day,day_one_date,event_text,tags,evidence,confidence_level)
      VALUES($1,$2,$3,$4,$5,$6,$7)`,[profile.local_day,profile.day_one_date,quote,JSON.stringify([kind]),JSON.stringify(evidence),confidence]);
    if(kind==='idea') await q(`INSERT INTO espejo.idea_vault(user_id,idea,urgent_pain,status) VALUES($1,$2,$3,'parked')`,[quote,data.urgent_pain]);
    if(kind==='action') await q(`INSERT INTO espejo.action_energy_logs
      (user_id,local_day,activity,hour_type,trigger_state,hours_spent,energy_cost,return_score)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[profile.local_day,quote,data.hour_type,data.trigger_state,data.hours_spent,data.energy_cost,data.return_score]);
    if(kind==='decision' && data.taken) await q(`INSERT INTO espejo.decision_logs
      (user_id,decision,decision_type,decided_on,metric,taken_conservative,taken_base,taken_accelerated,
       skipped_conservative,skipped_base,skipped_accelerated)
      VALUES($1,$2,'personal',$3,$4,$5,$6,$7,$8,$9,$10)`,[quote,profile.local_day,data.metric,...data.taken,...data.skipped]);
   }
  }
  const recent=await q(`SELECT day_number,event_text,tags,evidence,confidence_level::float8,occurred_at
   FROM espejo.memory_events WHERE user_id=$1 AND NOT (tags ? 'dialogue') ORDER BY day_number DESC,occurred_at DESC,id LIMIT 15`);
  const daily=await q('SELECT * FROM espejo.efficiency WHERE user_id=$1 AND local_day=$2',[profile.local_day]);
  const leaks=await q('SELECT * FROM espejo.leaks WHERE user_id=$1 AND local_day=$2',[profile.local_day]);
  const learningState=input?{}:await learning.live(q,profile,goals);
  const [skills]=await q('SELECT * FROM espejo.skill_compound WHERE user_id=$1');
  const ideas=await q("SELECT id,idea FROM espejo.idea_vault WHERE user_id=$1 AND status='parked' ORDER BY created_at DESC LIMIT 5");
  const decisions=await q('SELECT * FROM espejo.decision_logs WHERE user_id=$1 ORDER BY created_at DESC LIMIT 5');
  return {goals,...learningState,started:true,profile,calibrating:profile.day_number<=profile.calibration_days,
   calibration_days_remaining:Math.max(0,profile.calibration_days-profile.day_number+1),
   focus:focus||null,brake,recent,daily,leaks,skills:skills||null,ideas,decisions};
 });
}
module.exports={run,transact,uuid,fail};
