'use strict';
const {randomUUID,randomBytes,createHmac}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');

// No configured origin or secret means no public entry, even for existing tokens.
function enabled(){
 const origin=process.env.WORLD_PUBLIC_ORIGIN;
 return !!(origin&&/^https:\/\/[a-z0-9.-]+$/i.test(origin)&&process.env.WORLD_PUBLIC_SECRET?.length>=32);
}
function allowed(req){
 return enabled()&&req.get('origin')===process.env.WORLD_PUBLIC_ORIGIN&&req.is('application/json');
}
// A bounded front-door throttle. Persistent reservations below are authoritative.
function throttle(){
 let minute=-1,requests=0;
 return (req,res,next)=>{
  const current=Math.floor(Date.now()/60000);
  if(current!==minute){minute=current;requests=0}
  if(++requests>90)return res.status(429).set('Retry-After','60').json({ok:false,error:'Demasiadas solicitudes. Espera un minuto.'});
  next();
 };
}
function entry(router,pool,route,hash,reject){
 const limit=throttle();
 const gate=(req,res,next)=>enabled()?next():res.sendStatus(404);
 router.get('/world/open',gate,limit,(req,res)=>{
  const shell=readFileSync(join(__dirname,'../public/brain/business.html'),'utf8')
   .replace('<html lang=es>','<html lang=es data-world-open>')
   .replace(/<button id=agents>.*?<\/button>/,'<button id=agents hidden></button>')
   .replace(/<footer>.*?<\/footer>/,'<footer><button hidden id=back></button><span id=progress></span></footer>')
   .replace('Sesión privada','Acceso empresarial');
  res.set({'Cache-Control':'no-store','Referrer-Policy':'same-origin','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'"}).send(shell);
 });
 let ready;
 router.post('/world/open',gate,limit,route(async(req,res)=>{
  if(!allowed(req))reject(403,'Origen no permitido.');
  const values=['person','name','place'].map(k=>typeof req.body?.[k]==='string'?req.body[k].trim():'');
  if(values.some((x,i)=>x.length<2||x.length>[70,120,100][i]||!/[\p{L}\d]/u.test(x)||/[@<>\x00-\x1f]|https?:|site:/i.test(x)))reject(400,'Revisa tu nombre, empresa y ubicación.');
  const [person,name,place]=values;
  // Conservative by default behind a proxy. Never trust forwarded headers here.
  const client=createHmac('sha256',process.env.WORLD_PUBLIC_SECRET).update(req.socket.remoteAddress||'unknown').digest('hex');
  if(!ready)ready=pool.query('CREATE TABLE IF NOT EXISTS os_world_budget(day date PRIMARY KEY,total int NOT NULL,clients jsonb NOT NULL)').catch(e=>{ready=null;throw e});
  await ready;
  const token=randomBytes(32).toString('hex');
  const state={publicEntry:true,person,name,place,step:'start',events:[],budgetVersion:2};
  // A single atomic reservation covers all possible calls, including failed sessions.
  const r=await pool.query(`WITH reserved AS (
   INSERT INTO os_world_budget AS b(day,total,clients)
   VALUES((now() AT TIME ZONE 'UTC')::date,1,jsonb_build_object($1::text,1))
   ON CONFLICT(day) DO UPDATE SET total=b.total+1,
    clients=jsonb_set(b.clients,ARRAY[$1::text],to_jsonb(coalesce((b.clients->>$1)::int,0)+1))
   WHERE b.total<10 AND coalesce((b.clients->>$1)::int,0)<2 RETURNING day
  ) INSERT INTO os_world_invites(id,digest,expires,state)
    SELECT $2::uuid,$3,now()+interval '45 minutes',$4::jsonb FROM reserved RETURNING id`,
   [client,randomUUID(),hash(token),JSON.stringify(state)]);
  if(!r.rowCount)reject(429,'Se alcanzó el límite diario de investigaciones.');
  res.json({ok:true,token});
 }));
}
module.exports={entry,allowed,throttle};
