'use strict';
const {randomUUID}=require('node:crypto');
const coordinate=require('./scan-orion');
exports.schema=`
CREATE TABLE IF NOT EXISTS ent_orion_access(org uuid PRIMARY KEY REFERENCES ent_org,enabled boolean NOT NULL);
CREATE TABLE IF NOT EXISTS ent_run(id uuid PRIMARY KEY,org uuid NOT NULL REFERENCES ent_org,
 author uuid NOT NULL REFERENCES ent_member,created timestamptz DEFAULT now(),goal text NOT NULL,
 state text NOT NULL DEFAULT 'pending',report jsonb,chosen integer);
CREATE INDEX IF NOT EXISTS ent_run_org ON ent_run(org,created);`;
exports.mount=(r,pool,wrap,model)=>{
 const founder=require('./studio-auth');
 r.get('/portfolio',founder,wrap(async(req,res)=>{
   const result=await pool.query(`SELECT o.id,o.name,m.login,coalesce(a.enabled,false) enabled,
    (SELECT count(*) FROM ent_task WHERE org=o.id AND NOT done) pending,
    (SELECT state FROM ent_run WHERE org=o.id ORDER BY created DESC LIMIT 1) state
    FROM ent_org o JOIN ent_member m ON m.org=o.id AND m.role='admin'
    LEFT JOIN ent_orion_access a ON a.org=o.id ORDER BY o.name`);
   res.json(result.rows);
 }));
 r.post('/access',founder,wrap(async(req,res)=>{
   const {org,enabled}=req.body||{};
   if(typeof enabled!=='boolean'||typeof org!=='string')return res.sendStatus(400);
   const q=await pool.query(`INSERT INTO ent_orion_access SELECT id,$2::boolean FROM ent_org WHERE id::text=$1
     ON CONFLICT(org) DO UPDATE SET enabled=excluded.enabled RETURNING org`,[org,enabled]);
   if(!q.rows.length)return res.sendStatus(404);
   res.json({ok:true});
 }));
};
exports.privateRoutes=(r,pool,wrap,model)=>{
 r.get('/runs',wrap(async(req,res)=>{
   const org=req.identity.tenantId;
   const enabled=(await pool.query('SELECT enabled FROM ent_orion_access WHERE org=$1',[org])).rows[0]?.enabled===true;
   const runs=(await pool.query(`SELECT id,goal,created,chosen,report,
     CASE WHEN state='pending' AND created<now()-interval '15 minutes' THEN 'failed' ELSE state END state
     FROM ent_run WHERE org=$1 ORDER BY created DESC LIMIT 10`,[org])).rows;
   res.json({enabled,runs});
 }));
 r.post('/orion',wrap(async(req,res)=>{
   const {tenantId:org,userId,role,name}=req.identity;
   if(role!=='admin')return res.sendStatus(403);
   const goal=typeof req.body?.goal==='string'?req.body.goal.trim():'';
   if(goal.length<8||goal.length>4000)return res.status(400).json({error:'Describe tu objetivo en 8 a 4000 caracteres.'});
   const key=randomUUID();
   const db=await pool.connect();
   try{
     await db.query('BEGIN');
     const access=await db.query('SELECT enabled FROM ent_orion_access WHERE org=$1 FOR UPDATE',[org]);
     if(!access.rows[0]?.enabled){await db.query('ROLLBACK');return res.sendStatus(403)}
     const recent=await db.query(`SELECT count(*) n FROM ent_run WHERE org=$1 AND created>now()-interval '24 hours'
      HAVING count(*)>=10 OR bool_or(state='pending' AND created>now()-interval '15 minutes')`,[org]);
     if(recent.rows.length){await db.query('ROLLBACK');return res.status(429).json({error:'Hay un análisis activo o alcanzaste el límite de 10 intentos en 24 horas.'})}
     await db.query('INSERT INTO ent_run(id,org,author,goal) VALUES($1,$2,$3,$4)',[key,org,userId,goal]);
     await db.query('COMMIT');
   }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
   const finish=async()=>{
     const read=async sql=>(await pool.query(sql,[org])).rows;
     const context={
       tareas:await read('SELECT left(description,300) tarea,done FROM ent_task WHERE org=$1 ORDER BY created DESC LIMIT 8'),
       solicitudes:await read('SELECT left(description,300) solicitud FROM ent_request WHERE org=$1 ORDER BY created DESC LIMIT 4'),
       objetivosPrevios:await read("SELECT left(goal,300) objetivo FROM ent_run WHERE org=$1 AND state='ready' ORDER BY created DESC LIMIT 3")
     };
     const input={name,location:'Por confirmar',asked:[],evidence:'Sin fuentes públicas. Registros internos, sin verificación externa: '+JSON.stringify(context),
       conversation:'Empresa · '+goal.replace(/\s+/g,' ')};
     const {participants,advice,blueprint}=await coordinate(input,model||require('../urus-gateway').callModel,true);
     await pool.query(`UPDATE ent_run SET state='ready',report=$3::jsonb WHERE org=$1 AND id=$2 AND state='pending'
       AND created>now()-interval '15 minutes'`,[org,key,JSON.stringify({participants,advice,blueprint})]);
   };
   res.status(202).json({id:key});
   finish().catch(async err=>{
     console.error('Enterprise Orion',err.code==='unresolved'?'review':'failed');
     await pool.query("UPDATE ent_run SET state='failed' WHERE org=$1 AND id=$2",[org,key]);
   }).catch(()=>console.error('Enterprise Orion persistence failed'));
 }));
 r.post('/approve',wrap(async(req,res)=>{
   const {tenantId:org,role}=req.identity;
   if(role!=='admin')return res.sendStatus(403);
   const {run,index}=req.body||{};
   if(typeof run!=='string'||![0,1,2].includes(index))return res.sendStatus(400);
   const result=await pool.query(`WITH approved AS (
      UPDATE ent_run SET chosen=$3::int WHERE org=$1 AND id::text=$2 AND chosen IS NULL AND state='ready'
      AND report->'blueprint'->'options'->$3::int IS NOT NULL
      RETURNING report->'blueprint'->'options'->chosen AS opt)
      INSERT INTO ent_task(id,org,description) SELECT $4,$1,concat(opt->>'action',' · Medición: ',opt->>'test',' · Detener si: ',opt->>'stop')
      FROM approved RETURNING id`,[org,run,index,randomUUID()]);
   if(!result.rows.length)return res.sendStatus(409);
   res.json({ok:true});
 }));
};
