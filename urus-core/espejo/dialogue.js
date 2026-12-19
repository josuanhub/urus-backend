'use strict';
const {createHash}=require('node:crypto');
const {transact}=require('./service');
const {lock}=require('./learning');
const clip=(value,n=140)=>typeof value==='string'?value.slice(0,n):undefined;

// Only confirmed goals and this account's recent evidence. No shared operator data.
async function contextFor(pool,id,state,key){
 const today=state.profile.local_day;
 return transact(pool,id,async q=>{
  const [previous]=await q(`SELECT pending,tomorrow_adjustment FROM espejo.daily_checkouts
   WHERE user_id=$1 AND local_day=$2::date-1`,[today]);
  const turns=await q(`SELECT event_text,evidence->>'reply' AS reply FROM espejo.memory_events
   WHERE user_id=$1 AND tags ? 'dialogue' AND local_day BETWEEN $2::date-6 AND $2::date
   AND evidence->>'request_id'<>$3 ORDER BY occurred_at DESC LIMIT 5`,[today,key]);
  const patterns=await q(`SELECT trigger_state, hour_type, count(DISTINCT local_day)::int days
   FROM espejo.action_energy_logs WHERE user_id=$1 AND local_day BETWEEN $2::date-6 AND $2::date
   AND (return_score<=3 OR leak_reason IS NOT NULL) GROUP BY trigger_state,hour_type
   HAVING count(DISTINCT local_day)>=2 ORDER BY days DESC LIMIT 2`,[today]);
  const rules=await q("SELECT event_text FROM espejo.memory_events WHERE user_id=$1 AND tags ? 'rule' ORDER BY occurred_at DESC LIMIT 4");
  return {rules:rules.map(r=>clip(r.event_text)),day:state.profile.day_number,calibrating:state.calibrating,
   mission:clip(state.profile.primary_mission,240),focus:clip(state.focus?.title,200),
   goals:state.goals?.slice(0,-1).map(g=>[g.level,clip(g.title,95)]),
   yesterday:previous?[clip(previous.pending),clip(previous.tomorrow_adjustment)]:undefined,
   lowReturn:patterns.length?patterns:undefined,
   recent:state.recent.filter(e=>e.evidence.request_id!==key).slice(0,2).map(e=>clip(e.event_text)),
   dialogue:turns.reverse().map(t=>[clip(t.event_text,200),clip(t.reply,225)])};
 });
}

// Store a bounded excerpt separately from observed actions. A model answer isn't evidence of user behavior.
async function remember(pool,id,profile,key,message,reply){
 const evidence={source:'espejo/dialogue',request_id:key,hash:createHash('sha256').update(message).digest('hex'),reply:clip(reply,1800)};
 return transact(pool,id,async q=>{
  await lock(q);
  await q(`INSERT INTO espejo.memory_events(user_id,local_day,day_one_date,event_text,tags,evidence,confidence_level)
   SELECT $1,$2,$3,$4,'["dialogue"]'::jsonb,$5::jsonb,1
   WHERE NOT EXISTS (SELECT FROM espejo.memory_events WHERE user_id=$1 AND tags ? 'dialogue' AND evidence->>'request_id'=$6)`,
   [profile.local_day,profile.day_one_date,clip(message,1200),JSON.stringify(evidence),key]);
 });
}
async function history(pool,id){
 return transact(pool,id,async q=>{
  const rows=await q(`SELECT event_text AS message,evidence->>'reply' AS reply,local_day::text AS day,tags FROM espejo.memory_events
   WHERE user_id=$1 AND (tags ? 'dialogue' OR tags ? 'rule') ORDER BY occurred_at DESC LIMIT 16`);
  return rows.reverse();
 });
}
module.exports={contextFor,remember,history};
