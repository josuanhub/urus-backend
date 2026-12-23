'use strict';
const {randomUUID}=require('node:crypto');
const policy='enterprise.task.v1';
const schema=`
ALTER TABLE ent_orion_access ADD COLUMN IF NOT EXISTS epoch integer NOT NULL DEFAULT 1;
ALTER TABLE ent_run ADD COLUMN IF NOT EXISTS epoch integer;
ALTER TABLE ent_run ADD COLUMN IF NOT EXISTS receipt uuid;
CREATE TABLE IF NOT EXISTS ent_event(
 seq bigserial PRIMARY KEY,org uuid NOT NULL REFERENCES ent_org,run uuid,
 actor uuid,policy text NOT NULL,kind text NOT NULL,detail jsonb NOT NULL,
 at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE INDEX IF NOT EXISTS ent_event_history ON ent_event(org,run,seq);`;
async function transaction(pool,fn){
 const db=await pool.connect();
 try{
   await db.query('BEGIN');
   const result=await fn(db);
   await db.query('COMMIT');
   return result;
 }catch(e){await db.query('ROLLBACK');throw e}
 finally{db.release()}
}
function event(db,org,run,actor,kind,detail){
 return db.query('INSERT INTO ent_event(org,run,actor,policy,kind,detail) VALUES($1,$2,$3,$4,$5,$6)',
 [org,run,actor,policy,kind,JSON.stringify(detail)]);
}
async function access(pool,org,enabled){
 return transaction(pool,async db=>{
   const {rows}=await db.query(`INSERT INTO ent_orion_access(org,enabled)
     SELECT id,$2::boolean FROM ent_org WHERE id::text=$1
     ON CONFLICT(org) DO UPDATE SET enabled=excluded.enabled,
     epoch=ent_orion_access.epoch+CASE WHEN ent_orion_access.enabled<>excluded.enabled THEN 1 ELSE 0 END
     RETURNING org,epoch`,[org,enabled]);
   if(!rows.length)return false;
   await event(db,org,null,null,'access',{enabled,epoch:rows[0].epoch,authority:'studio-founder'});
   return true;
 });
}
async function gate(db,identity){
 const {tenantId,userId}=identity;
 const {rows}=await db.query(`SELECT a.enabled,a.epoch,m.role FROM ent_orion_access a JOIN ent_member m
 ON m.org=a.org WHERE a.org=$1 AND m.id=$2 FOR UPDATE`,[tenantId,userId]);
 return rows[0]?.enabled&&rows[0].role==='admin'?rows[0].epoch:null;
}
async function finish(pool,identity,key,epoch,report,steps,issue){
 const {tenantId:org,userId}=identity;
 return transaction(pool,async db=>{
   const valid=report&&epoch===await gate(db,identity);
   const receipt=valid?randomUUID():null;
   const {rows}=await db.query(`UPDATE ent_run SET
    state=CASE WHEN $3::uuid IS NOT NULL AND created>now()-interval '15 minutes' THEN 'ready' ELSE 'failed' END,
    receipt=$3,report=$4 WHERE org=$1 AND id=$2 AND state='pending' RETURNING state`,
    [org,key,receipt,valid?JSON.stringify(report):null]);
   if(!rows.length)return;
   const ready=rows[0].state==='ready';
   if(!ready)await db.query('UPDATE ent_run SET receipt=NULL,report=NULL WHERE org=$1 AND id=$2',[org,key]);
   await event(db,org,key,userId,ready?'review':'failed',ready?
     {receipt,report,steps,epoch}:{reason:valid?'expired':report?'revoked':issue?'review':'analysis',epoch,
       ...(issue?{reviewReason:issue}:{})});
 });
}
async function decide(pool,identity,body,reject){
 const {tenantId:org,userId}=identity;
 const {run,index,receipt}=body||{};
 if(typeof run!=='string'||run.length!==36||(!reject&&![0,1,2].includes(index)))return 400;
 return transaction(pool,async db=>{
   const epoch=await gate(db,identity);
   const {rows:[r]}=await db.query(`SELECT id,epoch,state,chosen,receipt,report FROM ent_run
    WHERE org=$1 AND id::text=$2 FOR UPDATE`,[org,run]);
   if(!r)return 409;
   const log=(kind,data)=>event(db,org,r.id,userId,kind,data);
   if(!epoch||identity.role!=='admin'||epoch!==r.epoch){
     await log('blocked',{reason:'authority'});return 403;
   }
   const {rows:[snapshot]}=await db.query(`SELECT seq FROM ent_event WHERE org=$1 AND run=$2
     AND kind='review' AND policy=$3 AND detail->>'receipt'=$4 AND detail->'report'=$5::jsonb`,
     [org,r.id,policy,r.receipt,JSON.stringify(r.report)]);
   const option=r.report?.blueprint?.options?.[index];
   if(!snapshot||r.state!=='ready'||r.chosen!==null||!receipt||receipt!==r.receipt||(!reject&&!option)){
     await log('blocked',{reason:'stale_or_resolved'});return 409;
   }
   if(reject){
     await db.query("UPDATE ent_run SET state='rejected' WHERE org=$1 AND id=$2",[org,r.id]);
     await log('rejected',{receipt});return 200;
   }
   const task=randomUUID();
   await db.query('UPDATE ent_run SET chosen=$3 WHERE org=$1 AND id=$2',[org,r.id,index]);
   await db.query('INSERT INTO ent_task(id,org,description) VALUES($1,$2,$3)',
     [task,org,option.action+' · Medición: '+option.test+' · Detener si: '+option.stop]);
   await log('task_created',{receipt,index,task,option,epoch});return 200;
 });
}
module.exports={schema,event,gate,access,finish,decide,transaction};
