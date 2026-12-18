'use strict';
const {choose,project}=require('./principles');
const levels=['vision','five_year','annual','90_days','weekly','today','next_action'];
const reject=status=>{throw Object.assign(Error('learning'),{status})};
const validText=x=>typeof x==='string' && x.trim() && x.length<=500;
const lock=q=>q('SELECT pg_advisory_xact_lock(hashtextextended($1::text,0))');

async function cascade(q){
 // Follow the earliest active next action through open ancestors only.
 const rows=await q(`WITH RECURSIVE paths AS (
 SELECT id,parent_id,level,title,target_date,created_at,ARRAY[id] AS path FROM espejo.goal_hierarchy
 WHERE user_id=$1 AND level='vision' AND completed_at IS NULL
 UNION ALL
 SELECT g.id,g.parent_id,g.level,g.title,g.target_date,g.created_at,p.path||g.id
 FROM espejo.goal_hierarchy g JOIN paths p ON g.parent_id=p.id
 WHERE g.user_id=$1 AND g.completed_at IS NULL
 ), chosen AS (SELECT path FROM paths WHERE level='next_action'
 ORDER BY target_date NULLS LAST,created_at,id LIMIT 1)
 SELECT id,level,title,target_date::text AS target_date FROM paths,chosen
 WHERE id=ANY(chosen.path) ORDER BY cardinality(paths.path)`);
 return rows;
}
async function saveGoals(q,body){
 const items=body.goals;
 if(!Array.isArray(items)||items.length!==7||items.some((x,i)=>x?.level!==levels[i]||!validText(x.title))) reject(400);
 const old=await cascade(q);
 let parent=null;
 for(const [i,item] of items.entries()){
  const date=item.target_date===undefined?(old[i]?.target_date??null):item.target_date;
  if(date!==null && (typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||
   !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)) reject(400);
  if(old.length){
   if(item.id && item.id!==old[i].id) reject(409);
   await q('UPDATE espejo.goal_hierarchy SET title=$2,target_date=$3 WHERE user_id=$1 AND id=$4',[item.title.trim(),date,old[i].id]);
  }else{
   if(item.id) reject(409);
   const [row]=await q(`INSERT INTO espejo.goal_hierarchy(user_id,level,title,parent_id,target_date)
     VALUES($1,$2,$3,$4,$5) RETURNING id`,[item.level,item.title.trim(),parent,date]);
   parent=row.id;
  }
 }
 return {goals:await cascade(q)};
}

async function today(q,profile,goals){
 const day=profile.local_day;
 const goal=goals.at(-1);
 const [existing]=await q('SELECT id,goal_id FROM espejo.learning_lessons WHERE user_id=$1 AND local_day=$2',[day]);
 if(existing) return;
 const patterns=await q(`SELECT trigger_state,hour_type FROM espejo.action_energy_logs
 WHERE user_id=$1 AND local_day BETWEEN $2::date-6 AND $2::date AND (leak_reason IS NOT NULL OR return_score<=3)
 ORDER BY local_day DESC,created_at DESC LIMIT 8`,[day]);
 const [active]=await q('SELECT skill FROM espejo.skills_tracking WHERE user_id=$1 AND practice_minutes>0 AND as_of<=$2 ORDER BY as_of DESC,created_at DESC LIMIT 1',[day]);
 const [last]=await q("SELECT content->>'principle' AS principle FROM espejo.learning_lessons WHERE user_id=$1 AND local_day<$2 ORDER BY local_day DESC LIMIT 1",[day]);
 const card=choose(profile,goals,patterns.map(x=>x.trigger_state+' '+x.hour_type).join(' '),active?.skill,last?.principle);
 const [prev]=await q('SELECT id,difficulty,score FROM espejo.skills_tracking WHERE user_id=$1 AND skill=$2 AND as_of<=$3 ORDER BY as_of DESC LIMIT 1',[card.skill,day]);
 // Reuse the latest observation. Opening the dashboard is not practice.
 const snapshot=prev || (await q(`INSERT INTO espejo.skills_tracking
 (user_id,skill,as_of,difficulty,score,projected_30d,projected_90d,projected_365d,projected_5y,assumptions)
 VALUES($1,$2,$3,3,0,0,0,0,0,'Índice inicial de práctica sin sesiones registradas')
 RETURNING id,difficulty`,[card.skill,day]))[0];
 card.minutes=snapshot.difficulty<=5?15:20;
 card.exercise+=snapshot.difficulty>5?' Contrasta el resultado con una alternativa.':' Guarda una evidencia concreta.';
 const [lesson]=await q(`INSERT INTO espejo.learning_lessons(user_id,skill_snapshot_id,local_day,lesson,practice,difficulty,goal_id,content)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,[snapshot.id,day,card.principle,card.exercise,snapshot.difficulty,goal.id,JSON.stringify(card)]);
 await q("INSERT INTO espejo.habit_assignments(user_id,lesson_id,proposed,cadence) VALUES($1,$2,$3,'daily')",[lesson.id,card.habit]);
 await q('INSERT INTO espejo.review_spaced_queue(user_id,lesson_id,due_at,interval_days,difficulty) VALUES($1,$2,now(),0,$3)',[lesson.id,snapshot.difficulty]);
}

async function live(q,profile,goals){
 const goal=goals.at(-1);
 if(goal) await today(q,profile,goals);
 const [lesson]=await q(`SELECT l.id,l.goal_id,l.content,l.difficulty,l.applied_at,h.id habit_id,h.status,h.modified,
 r.id review_id FROM espejo.learning_lessons l LEFT JOIN espejo.habit_assignments h
 ON h.user_id=l.user_id AND h.lesson_id=l.id LEFT JOIN espejo.review_spaced_queue r
 ON r.user_id=l.user_id AND r.lesson_id=l.id AND r.reviewed_at IS NULL
 WHERE l.user_id=$1 AND l.local_day=$2 AND l.goal_id=$3`,[profile.local_day,goal?.id??null]);
 const habits=await q(`SELECT id,lesson_id,coalesce(modified,proposed) habit,cadence,status FROM espejo.habit_assignments
 WHERE user_id=$1 AND status IN ('accepted','modified') ORDER BY created_at DESC`);
 const [review]=await q(`SELECT r.id,r.lesson_id,r.due_at,r.difficulty,r.interval_days,r.due_at<=now() due,
 l.lesson,l.practice,l.goal_id FROM espejo.review_spaced_queue r JOIN espejo.learning_lessons l
 ON r.user_id=l.user_id AND r.lesson_id=l.id WHERE r.user_id=$1 AND r.reviewed_at IS NULL AND l.goal_id IS NOT NULL
 ORDER BY r.due_at,r.id LIMIT 1`);
 return {goals,priority:goal?{goal_id:goal.id,title:goal.title}:null,
  lesson:lesson?{...lesson,application:'Para «'+goals[3].title+'», trabaja en «'+goal.title+'». '+lesson.content.exercise}:null,
  learning_status:!goal?'needs_goals':lesson?'ready':'existing_lesson_other_goal',
  active_habits:habits,next_review:review||null};
}

async function habit(q,id,body){
 const {status,modified}=body;
 if(!['accepted','modified','discarded'].includes(status)|| (status==='modified'&&!validText(modified))) reject(400);
 const [item]=await q(`UPDATE espejo.habit_assignments SET status=$3,modified=$4
 WHERE user_id=$1 AND id=$2 RETURNING id,status,coalesce(modified,proposed) habit`,
 [id,status,status==='modified'?modified.trim():null]);
 if(!item) reject(404);
 return item;
}

async function review(q,id,body){
 const {applied,minutes=0}=body;
 if(typeof applied!=='boolean'||!Number.isInteger(minutes)||minutes>1440||(applied?minutes<=0:minutes!==0)) reject(400);
 const [r]=await q(`SELECT r.*,s.skill,(now() AT TIME ZONE u.time_zone)::date::text AS day,
 r.due_at<=now() AS due FROM espejo.review_spaced_queue r
 JOIN espejo.users u USING(user_id)
 JOIN espejo.learning_lessons l ON l.user_id=r.user_id AND l.id=r.lesson_id
 JOIN espejo.skills_tracking s ON s.user_id=l.user_id AND s.id=l.skill_snapshot_id
 WHERE r.user_id=$1 AND r.id=$2 AND l.goal_id IS NOT NULL`,[id]);
 if(!r) reject(404);
 if(!r.due||r.reviewed_at) reject(409);
 const difficulty=Math.min(10,Math.max(1,r.difficulty+(applied?1:-1)));
 const interval=applied?Math.min(90,Math.max(2,r.interval_days*2)):1;
 await q('UPDATE espejo.review_spaced_queue SET applied=$3,reviewed_at=now() WHERE user_id=$1 AND id=$2',[id,applied]);
 if(applied) await q('UPDATE espejo.learning_lessons SET applied_at=coalesce(applied_at,now()) WHERE user_id=$1 AND id=$2',[r.lesson_id]);
 const [next]=await q(`INSERT INTO espejo.review_spaced_queue(user_id,lesson_id,due_at,interval_days,difficulty)
 VALUES($1,$2,now()+make_interval(days=>$3),$3,$4) RETURNING id,due_at,interval_days,difficulty`,[r.lesson_id,interval,difficulty]);
 const [history]=await q(`SELECT count(*) FILTER(WHERE practice_minutes>0)::int days,
 coalesce(sum(practice_minutes) FILTER(WHERE as_of=$3),0)::int used
 FROM espejo.skills_tracking WHERE user_id=$1 AND skill=$2 AND as_of BETWEEN $3::date-29 AND $3::date`,[r.skill,r.day]);
 if(history.used+minutes>1440) reject(400);
 const [last]=await q('SELECT score FROM espejo.skills_tracking WHERE user_id=$1 AND skill=$2 AND as_of<=$3 ORDER BY as_of DESC LIMIT 1',[r.skill,r.day]);
 const practiced=applied && !history.used;
 const score=Number((100-(100-Number(last.score))*(practiced ? .99 : 1)).toFixed(2));
 const days=history.days+Number(practiced);
 const [practice]=await q(`INSERT INTO espejo.skills_tracking(user_id,skill,as_of,difficulty,practice_minutes,score,
 projected_30d,projected_90d,projected_365d,projected_5y,assumptions)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
 ON CONFLICT(user_id,skill,as_of) DO UPDATE SET difficulty=excluded.difficulty,
 practice_minutes=excluded.practice_minutes,score=excluded.score,projected_30d=excluded.projected_30d,
 projected_90d=excluded.projected_90d,projected_365d=excluded.projected_365d,
 projected_5y=excluded.projected_5y,assumptions=excluded.assumptions RETURNING *`,
 [r.skill,r.day,difficulty,history.used+minutes,score,...project(score,days),
 'Simulación: 1% de la brecha por día practicado, frecuencia '+days+'/30. No mide dominio real.']);
 return {next_review:next,practice};
}
module.exports={lock,cascade,saveGoals,live,habit,review};
