'use strict';
const {randomBytes,createHash}=require('node:crypto');
const fs=require('node:fs/promises'),path=require('node:path');
const {deployFactoryProject}=require('../services/factory-vercel');
const digest=s=>createHash('sha256').update(s).digest('hex');
const pending=new Set();
async function ensure(pool){
 await pool.query(`CREATE TABLE IF NOT EXISTS os_client_pilots (
 app_id uuid PRIMARY KEY, access_hash text UNIQUE, snapshot jsonb NOT NULL,
 doc jsonb, version integer NOT NULL DEFAULT 0, expires_at timestamptz NOT NULL)`);
}
function pilots(router,pool){
 router.post('/client-pilot',async(req,res)=>{
  res.set('Cache-Control','no-store');
  const secret=req.get('x-pilot-key')||'';
  if(!/^[a-f0-9]{64}$/.test(secret))return res.sendStatus(403);
  const {op,version,data}=req.body||{};
  if(!['open','load','save'].includes(op))return res.sendStatus(400);
  const args=[digest(secret)];
  let sql='SELECT '+(op==='open'?'snapshot':'version,doc AS data')+' FROM os_client_pilots WHERE access_hash=$1 AND expires_at>now()';
  if(op==='save'){
   if(!data||typeof data!=='object'||!Number.isSafeInteger(version)||version<0||Buffer.byteLength(JSON.stringify(data))>64000)return res.sendStatus(400);
   args.push(JSON.stringify(data),version);
   sql='UPDATE os_client_pilots SET doc=$2::jsonb,version=version+1 WHERE access_hash=$1 AND version=$3 AND expires_at>now() RETURNING version,doc AS data';
  }
  try{
   const {rows:[v]}=await pool.query(sql,args);
   if(!v)return res.sendStatus(op==='save'?409:403);
   if(op==='open'){const {title,html,css,js}=v.snapshot;return res.json({title,html,css,js})}
   res.json(v);
  }catch{res.sendStatus(503)}
 });
}
async function filesFor(app,id){
 const dir=path.join(__dirname,'../public/brain');
 const [html,js]=await Promise.all(['published.html','published.js'].map(f=>fs.readFile(path.join(dir,f),'utf8')));
 const runtime=js.replace('location.hash.slice(1)',JSON.stringify(id)).replace("'/v1/os-brain/published/'+token","'./app.json'");
 if(runtime.includes('/v1/os-brain'))throw Error('Runtime incompatible');
 const {title,html:body,css,js:source}=app;
 return [{file:'index.html',data:html},{file:'published.js',data:runtime},{file:'app.json',data:JSON.stringify({title,html:body,css,js:source})}];
}
function operator(router,pool,wrap,route,editable){
 router.post(route+'/delivery',wrap(async(req,res)=>{
  res.set('Cache-Control','no-store');
  const {id}=req.params,{approved,mode,version}=req.body||{};
  if(approved!==true||!['pilot','revoke','vercel'].includes(mode))return res.status(400).json({error:'Confirma el destino.'});
  if(pending.has(id))return res.status(409).json({error:'Entrega en proceso.'});
  pending.add(id);
  try{
   const record=async(type,meta={})=>pool.query('UPDATE os_runs SET events=events || $2::jsonb WHERE id=$1',[id,JSON.stringify([{type,t:new Date().toISOString(),mode,...meta}])]);
   if(mode==='revoke'){
    await ensure(pool);
    await pool.query('UPDATE os_client_pilots SET access_hash=NULL,expires_at=now() WHERE app_id=$1',[id]);
    await record('pilot_revoked');return res.json({ok:true});
   }
   const {rows:[row]}=await pool.query(`SELECT result #> '{factory,app}' AS app FROM os_runs WHERE ${editable} AND result #> '{factory,app}'=$2::jsonb AND result #> '{factory,editor,draft}' IS NULL`,[id,JSON.stringify(version)]);
   if(!row)return res.status(409).json({error:'Revisa la versión y los cambios pendientes.'});
   await record('delivery_approved');
   if(mode==='pilot'){
    await ensure(pool);
    const secret=randomBytes(32).toString('hex');
    const {rows:[pilot]}=await pool.query(`INSERT INTO os_client_pilots(app_id,access_hash,snapshot,expires_at)
     VALUES($1,$2,$3,now()+interval '30 days') ON CONFLICT(app_id) DO UPDATE SET
     access_hash=excluded.access_hash,snapshot=excluded.snapshot,expires_at=excluded.expires_at RETURNING expires_at`,[id,digest(secret),JSON.stringify(row.app)]);
    await record('pilot_issued');return res.json({secret,expires:pilot.expires_at});
   }
   if(!process.env.VERCEL_TOKEN)return res.status(503).json({error:'Falta VERCEL_TOKEN en este entorno.'});
   const v=await deployFactoryProject({name:'factory-'+id,files:await filesFor(row.app,id),token:process.env.VERCEL_TOKEN,teamId:process.env.VERCEL_TEAM_ID});
   await record('vercel_ready',{url:v.deployment_url});
   res.json({url:v.deployment_url});
  }catch(e){await recordFailure(pool,id,mode);res.status(502).json({error:'No se pudo verificar la entrega. Revisa el destino antes de repetir.'})}
  finally{pending.delete(id)}
 }));
}
async function recordFailure(pool,id,mode){
 await pool.query('UPDATE os_runs SET events=events || $2::jsonb WHERE id=$1',[id,JSON.stringify([{type:'delivery_unverified',mode,t:new Date().toISOString()}])]).catch(()=>{});
}
module.exports={pilots,operator,filesFor};
