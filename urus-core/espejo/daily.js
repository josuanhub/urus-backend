'use strict';
const {cascade}=require('./learning');
const fields=['achievements','pending','leaks','value_generated','learning','tomorrow_adjustment'];
const fail=status=>{throw Object.assign(Error('daily'),{status})};
async function checkout(q,body){
 if(typeof body.local_day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(body.local_day)||
    !Number.isFinite(Date.parse(body.local_day))||new Date(body.local_day).toISOString().slice(0,10)!==body.local_day)fail(400);
 const values=fields.map(k=>{
  if(typeof body[k]!=='string'||!body[k].trim()||body[k].length>1200)fail(400);
  return body[k].trim();
 });
 await q(`INSERT INTO espejo.users(user_id,day_one_date)
 VALUES($1,(now() AT TIME ZONE 'America/Puerto_Rico')::date) ON CONFLICT DO NOTHING`);
 const [saved]=await q(`INSERT INTO espejo.daily_checkouts(user_id,local_day,achievements,pending,leaks,value_generated,learning,tomorrow_adjustment)
 SELECT user_id,$2::date,$3,$4,$5,$6,$7,$8 FROM espejo.users
 WHERE user_id=$1 AND (now() AT TIME ZONE time_zone)::date=$2::date
 ON CONFLICT(user_id,local_day) DO UPDATE SET achievements=excluded.achievements,
 pending=excluded.pending,leaks=excluded.leaks,value_generated=excluded.value_generated,
 learning=excluded.learning,tomorrow_adjustment=excluded.tomorrow_adjustment
 RETURNING id,local_day::text`,[body.local_day,...values]);
 if(!saved)fail(409);
 return saved;
}
async function initiative(q,kind){
 if(!['am','practice','pm'].includes(kind))fail(400);
 const [day]=await q(`SELECT (now() AT TIME ZONE coalesce(time_zone,'America/Puerto_Rico'))::date::text local_day,daily_anchor
 FROM (VALUES($1::uuid)) AS account(user_id) LEFT JOIN espejo.users USING(user_id)`);
 const result={kind,local_day:day.local_day};
 if(kind==='practice'){
  const [due]=await q(`SELECT r.id,l.lesson,r.due_at FROM espejo.review_spaced_queue r
   JOIN espejo.learning_lessons l ON r.user_id=l.user_id AND r.lesson_id=l.id
   WHERE r.user_id=$1 AND r.reviewed_at IS NULL AND r.due_at<=now() AND l.goal_id IS NOT NULL
   ORDER BY r.due_at,r.id LIMIT 1`);
  return {...result,due:due||null};
 }
 const [record]=await q(`SELECT local_day::text,achievements,pending,leaks,value_generated,learning,tomorrow_adjustment
 FROM espejo.daily_checkouts WHERE user_id=$1 AND local_day=$2::date-$3::int`,[day.local_day,kind==='am'?1:0]);
 if(kind==='pm')return {...result,checkout:record||null,remind:!record};
 return {...result,anchor:day.daily_anchor,previous:record||null,priority:(await cascade(q)).at(-1)||null};
}
module.exports={checkout,initiative};
