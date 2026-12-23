'use strict';
const {randomUUID}=require('node:crypto');
const coordinate=require('./scan-orion');
const gov=require('./enterprise-governance');
exports.schema=`
CREATE TABLE IF NOT EXISTS ent_orion_access(org uuid PRIMARY KEY REFERENCES ent_org,enabled boolean NOT NULL);
CREATE TABLE IF NOT EXISTS ent_run(id uuid PRIMARY KEY,org uuid NOT NULL REFERENCES ent_org,
 author uuid NOT NULL REFERENCES ent_member,created timestamptz DEFAULT now(),goal text NOT NULL,
 state text NOT NULL DEFAULT 'pending',report jsonb,chosen integer);
CREATE INDEX IF NOT EXISTS ent_run_org ON ent_run(org,created);
${gov.schema}`;
exports.mount=(r,pool,wrap,model)=>{
 const founder=require('./studio-auth');
 r.get('/access-log',founder,wrap(async(req,res)=>{
   const result=await pool.query(`SELECT o.name,e.at,CASE WHEN e.detail->>'enabled'='true' THEN 'Activado' ELSE 'Pausado' END AS kind
     FROM ent_event e JOIN ent_org o ON o.id=e.org WHERE e.kind='access' ORDER BY e.seq DESC LIMIT 40`);
   res.json(result.rows);
 }));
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
   if(!await gov.access(pool,org,enabled))return res.sendStatus(404);
   res.json({ok:true});
 }));
};
exports.privateRoutes=(r,pool,wrap,model)=>{
 r.get('/runs',wrap(async(req,res)=>{
   const org=req.identity.tenantId;
   const enabled=(await pool.query('SELECT enabled FROM ent_orion_access WHERE org=$1',[org])).rows[0]?.enabled===true;
   const runs=(await pool.query(`SELECT id,goal,created,chosen,report,receipt,
     EXISTS(SELECT 1 FROM ent_orion_access a WHERE a.org=ent_run.org AND a.enabled AND a.epoch=ent_run.epoch) AS current_access,
     CASE WHEN state='pending' AND created<now()-interval '15 minutes' THEN 'failed' ELSE state END state
     FROM ent_run WHERE org=$1 ORDER BY created DESC LIMIT 10`,[org])).rows;
   if(req.identity.role==='admin'){
    const failures=runs.filter(x=>x.state==='failed').map(x=>x.id);
    if(failures.length){
     const events=(await pool.query(`SELECT run,detail->>'reviewReason' AS reason FROM ent_event
       WHERE org=$1 AND run=ANY($2::uuid[]) AND kind='failed'`,[org,failures])).rows;
     for(const item of runs)item.reviewReason=events.find(e=>e.run===item.id)?.reason;
    }
   }
   res.json({enabled,runs});
 }));
 r.post('/orion',wrap(async(req,res)=>{
   const {tenantId:org,userId,role,name}=req.identity;
   if(role!=='admin')return res.sendStatus(403);
   const goal=typeof req.body?.goal==='string'?req.body.goal.trim():'';
   if(goal.length<8||goal.length>4000)return res.status(400).json({error:'Describe tu objetivo en 8 a 4000 caracteres.'});
   const query=req.body?.publicQuery??'';
   if(typeof query!=='string'||query.length>240||query&&req.body?.allowSearch!==true)return res.sendStatus(400);
   const key=randomUUID();
   let epoch;
   const db=await pool.connect();
   try{
     await db.query('BEGIN');
     epoch=await gov.gate(db,req.identity);
     if(!epoch){await db.query('ROLLBACK');return res.sendStatus(403)}
     const recent=await db.query(`SELECT count(*) n FROM ent_run WHERE org=$1 AND created>now()-interval '24 hours'
      HAVING count(*)>=10 OR bool_or(state='pending' AND created>now()-interval '15 minutes')`,[org]);
     if(recent.rows.length){await db.query('ROLLBACK');return res.status(429).json({error:'Hay un análisis activo o alcanzaste el límite de 10 intentos en 24 horas.'})}
     await db.query('INSERT INTO ent_run(id,org,author,goal,epoch) VALUES($1,$2,$3,$4,$5)',[key,org,userId,goal,epoch]);
     await gov.event(db,org,key,userId,'started',{goal,epoch,limit:10,role,query});
     await db.query('COMMIT');
   }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
   const finish=async()=>{
     const read=async sql=>(await pool.query(sql,[org])).rows;
     const context={
       perfil:await read("SELECT body FROM ent_work WHERE org=$1 AND kind='profile' ORDER BY seq DESC LIMIT 1"),
       tareas:await read('SELECT left(description,300) tarea,done FROM ent_task WHERE org=$1 ORDER BY created DESC LIMIT 8'),
       solicitudes:await read('SELECT left(description,300) solicitud FROM ent_request WHERE org=$1 ORDER BY created DESC LIMIT 4'),
       objetivosPrevios:await read("SELECT left(goal,300) objetivo FROM ent_run WHERE org=$1 AND state='ready' ORDER BY created DESC LIMIT 3")
     };
     const sources=await require('./enterprise-evidence').research(query);
     const profile=context.perfil[0]?.body?.text||'';
     delete context.perfil;
     const input={name,location:'Por confirmar',asked:[],goal,context,enterprise:true,
       evidence:sources.map((s,i)=>'['+(i+1)+'] '+s.excerpt).join('\n'),
       conversation:'Empresa · '+(profile||'Perfil aún sin confirmar').replace(/\s+/g,' ')};
     const guarded=async opts=>{
       const active=await pool.query(`SELECT 1 FROM ent_orion_access a JOIN ent_member m ON a.org=m.org
         WHERE a.org=$1 AND a.enabled AND a.epoch=$2 AND m.id=$3 AND m.role='admin'`,[org,epoch,userId]);
       if(!active.rows.length)throw Error('revoked');
       return (model||require('../urus-gateway').callModel)(opts);
     };
     const {participants,advice,blueprint,trace}=await coordinate(input,guarded,true);
     await gov.finish(pool,req.identity,key,epoch,{participants,advice,blueprint,sources,query},trace);
   };
   res.status(202).json({id:key});
   finish().catch(async err=>{
     console.error('Enterprise Orion',err.code==='unresolved'?'review':'failed');
     const issue=err.code==='unresolved'&&typeof err.reviewReason==='string'
       ?err.reviewReason.slice(0,400).replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+|[A-Za-z0-9_=-]{28,}/g,'[omitido]'):undefined;
     await gov.finish(pool,req.identity,key,epoch,null,[],issue);
   }).catch(()=>console.error('Enterprise Orion persistence failed'));
 }));
 for(const path of ['/approve','/reject'])r.post(path,wrap(async(req,res)=>{
   const status=await gov.decide(pool,req.identity,req.body,path==='/reject');
   if(status!==200)return res.sendStatus(status);
   res.json({ok:true});
 }));
 r.get('/replay/:id',wrap(async(req,res)=>{
   if(req.identity.role!=='admin')return res.sendStatus(403);
   const {rows}=await pool.query(`SELECT seq,actor,at,kind,policy,detail FROM ent_event
     WHERE org=$1 AND run::text=$2 ORDER BY seq`,[req.identity.tenantId,req.params.id]);
   if(!rows.length)return res.sendStatus(404);
   res.json({events:rows});
 }));
};
