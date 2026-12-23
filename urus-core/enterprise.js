'use strict';
const {randomUUID:id,randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto');
const derive=require('node:util').promisify(scrypt);
const token=()=>randomBytes(32).toString('hex');
const hash=x=>createHash('sha256').update(x).digest('hex');
const ddl=`
CREATE TABLE IF NOT EXISTS ent_org(id uuid PRIMARY KEY,name text NOT NULL);
CREATE TABLE IF NOT EXISTS ent_member(id uuid PRIMARY KEY,org uuid NOT NULL REFERENCES ent_org,
 login text NOT NULL UNIQUE,salt text NOT NULL,secret bytea NOT NULL,role text NOT NULL CHECK(role IN ('admin','operator')));
CREATE TABLE IF NOT EXISTS ent_session(key text PRIMARY KEY,member uuid REFERENCES ent_member ON DELETE CASCADE,expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS ent_invite(key text PRIMARY KEY,org uuid REFERENCES ent_org,expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS ent_task(id uuid PRIMARY KEY,org uuid NOT NULL REFERENCES ent_org,description text NOT NULL,
 done boolean NOT NULL DEFAULT false,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS ent_request(id uuid PRIMARY KEY,org uuid NOT NULL REFERENCES ent_org,description text NOT NULL,created timestamptz DEFAULT now());
${require("./enterprise-orion").schema}
${require("./enterprise-work").schema}
CREATE INDEX IF NOT EXISTS ent_tasks_org ON ent_task(org,created);
`;
module.exports=(pool,model)=>{
 const r=require('express').Router();
 const store=require('./scan-tenants')(pool,req=>req.identity);
 let ready;
 const path='/v1/os-brain/enterprise';
 const session=req=>hash((req.headers.cookie||'').match(/(?:^|; *)urus_ent=([a-f0-9]{64})(?:;|$)/)?.[1]||'');
 const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next);
 const fail=(res,status,error)=>res.status(status).json({error});
 const clean=(x,max)=>typeof x==='string'&&x.trim().length<=max?x.trim():'';
 r.use(wrap(async(req,res,next)=>{
   res.set('Cache-Control','no-store');
   res.removeHeader('Access-Control-Allow-Origin');
   if(req.headers['x-urus-enterprise']!=='1'||(req.headers.origin&&req.headers.origin!=='https://'+req.get('host')&&
     !(['localhost','127.0.0.1'].includes(req.hostname)&&req.headers.origin==='http://'+req.get('host'))))return res.sendStatus(403);
   if(!ready)ready=pool.query(ddl).catch(e=>{ready=null;throw e});
   await ready;
   next();
 }));
 r.post(['/register','/login','/join'],require('express-rate-limit').rateLimit({windowMs:600000,limit:20,
   message:{error:'Demasiados intentos. Vuelve en diez minutos.'}}),wrap(async(req,res)=>{
   const {login,password,name,invite}=req.body||{};
   const user=clean(login,64).toLowerCase();
   if(!/^[a-z0-9._-]{4,64}$/.test(user)||typeof password!=='string'||password.length<12||password.length>128)
     return fail(res,400,'Usa un usuario de 4 a 64 caracteres y una contraseña de 12 a 128.');
   const registering=req.path==='/register',joining=req.path==='/join';
   if(registering&&!clean(name,120))return fail(res,400,'Escribe el nombre de la empresa.');
   const old=registering||joining?null:(await pool.query('SELECT * FROM ent_member WHERE login=$1',[user])).rows[0];
   const salt=old?.salt||token(),secret=await derive(password,salt,64,{N:32768,maxmem:67108864});
   if(!registering&&!joining&&(!old||!timingSafeEqual(old.secret,secret)))return fail(res,401,'Usuario o contraseña incorrectos.');
   const db=await pool.connect(),key=token(),member=old?.id||id();
   try{
     await db.query('BEGIN');
     if(!old){
       let org=id();
       if(registering)await db.query('INSERT INTO ent_org VALUES($1,$2)',[org,name.trim()]);
       else{
         org=(await db.query('DELETE FROM ent_invite WHERE key=$1 AND expires>now() RETURNING org',[hash(clean(invite,64))])).rows[0]?.org;
         if(!org){await db.query('ROLLBACK');return fail(res,410,'Invitación vencida o utilizada.');}
       }
       await db.query('INSERT INTO ent_member VALUES($1,$2,$3,$4,$5,$6)',[member,org,user,salt,secret,registering?'admin':'operator']);
     }
     await db.query('DELETE FROM ent_session WHERE key=$1 OR expires<=now()',[session(req)]);
     await db.query("INSERT INTO ent_session VALUES($1,$2,now()+interval '8 hours')",[hash(key),member]);
     await db.query('COMMIT');
   }catch(e){await db.query('ROLLBACK');if(e.code==='23505')return fail(res,409,'Elige otro nombre de usuario.');throw e}
   finally{db.release()}
   res.cookie('urus_ent',key,{path,secure:true,httpOnly:true,sameSite:'strict',maxAge:28800000}).json({ok:true});
 }));
 require('./enterprise-orion').mount(r,pool,wrap);
 require('./enterprise-work').founder(r,pool,wrap);
 r.get('/requests',require('./studio-auth'),wrap(async(req,res)=>{
   res.json((await pool.query("SELECT o.name,r.*,(SELECT CASE kind WHEN 'offer' THEN 'Cotizada' WHEN 'accepted' THEN 'Aceptada' ELSE 'Rechazada' END FROM ent_work WHERE org=r.org AND run=r.id AND kind IN ('offer','accepted','declined') ORDER BY seq DESC LIMIT 1) state FROM ent_request r JOIN ent_org o ON o.id=r.org ORDER BY created DESC")).rows);
 }));
 r.post('/logout',wrap(async(req,res)=>{
   await pool.query('DELETE FROM ent_session WHERE key=$1',[session(req)]);
   res.clearCookie('urus_ent',{path,secure:true,httpOnly:true,sameSite:'strict'}).json({ok:true});
 }));
 r.use(wrap(async(req,res,next)=>{
   const m=(await pool.query(`SELECT m.org AS "tenantId",m.id AS "userId",m.role,m.login,o.name FROM ent_session s
     JOIN ent_member m ON s.member=m.id JOIN ent_org o ON o.id=m.org WHERE s.key=$1 AND s.expires>now()`,[session(req)])).rows[0];
   if(!m)return fail(res,401,'Inicia sesión.');
   req.identity=m;next();
 }));
 require('./enterprise-orion').privateRoutes(r,pool,wrap,model);
 require('./enterprise-work').mount(r,pool,wrap,model,store);
 r.get('/home',wrap(async(req,res)=>{
   const {name,login,role,tenantId}=req.identity;
   await store.init();
   const tasks=(await pool.query('SELECT id,description,done FROM ent_task WHERE org=$1 ORDER BY created DESC',[tenantId])).rows;
   const scans=(await store.list(tenantId)).rows;
   const requests=(await pool.query('SELECT description FROM ent_request WHERE org=$1 ORDER BY created DESC',[tenantId])).rows;
   res.json({name,login,role,tasks,scans,requests});
 }));
 r.post('/invite',wrap(async(req,res)=>{
   if(req.identity.role!=='admin')return res.sendStatus(403);
   const key=token();
   await pool.query("INSERT INTO ent_invite VALUES($1,$2,now()+interval '24 hours')",[hash(key),req.identity.tenantId]);
   res.json({invite:key});
 }));
 r.post('/request',wrap(async(req,res)=>{
   if(req.identity.role!=='admin')return res.sendStatus(403);
   const description=clean(req.body?.description,2000);
   if(!description)return fail(res,400,'Describe la solicitud.');
   await pool.query('INSERT INTO ent_request(id,org,description) VALUES($1,$2,$3)',[id(),req.identity.tenantId,description]);
   res.json({ok:true});
 }));
 r.post('/task',wrap(async(req,res)=>{
   const description=clean(req.body?.description,2000);
   if(!description)return fail(res,400,'Describe la tarea.');
   const {tenantId:org,userId}=req.identity;
   const result=await require('./enterprise-governance').transaction(pool,async db=>{
     await db.query('SELECT id FROM ent_org WHERE id=$1 FOR UPDATE',[org]);
     const existing=(await db.query("SELECT id FROM ent_task WHERE org=$1 AND NOT done AND lower(trim(description))=lower($2) LIMIT 1",[org,description])).rows[0];
     const task=existing?.id||id();
     if(!existing)await db.query('INSERT INTO ent_task(id,org,description) VALUES($1,$2,$3)',[task,org,description]);
     await db.query("INSERT INTO ent_event(org,actor,run,kind,policy,detail) VALUES($1,$2,$3,$4,'enterprise.manual.v1',$5)",[org,userId,task,existing?'duplicate_blocked':'manual_task',JSON.stringify({task})]);
     return {task,duplicate:!!existing};
   });
   res.json(result);
 }));
 r.post('/status',wrap(async(req,res)=>{
   const {task,done}=req.body||{};
   if(typeof done!=='boolean'||typeof task!=='string'||!/^[0-9a-f-]{36}$/.test(task))return res.sendStatus(400);
   const result=await pool.query('UPDATE ent_task SET done=$1 WHERE org=$2 AND id::text=$3 RETURNING id',[done,req.identity.tenantId,task]);
   if(!result.rows.length)return res.sendStatus(404);
   res.json({ok:true});
 }));
 r.use((req,res)=>res.sendStatus(404));
 r.use((err,req,res,next)=>{console.error('Enterprise',err.code||err.name);fail(res,500,'No se pudo completar la operación.')});
 return r;
};
