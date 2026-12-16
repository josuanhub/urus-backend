'use strict';
// Access by expiring invitation only. Operator actions always require Studio.
const {randomUUID,randomBytes,createHash}=require('node:crypto');
const auth=require('./studio-auth');
const {ensureScans}=require('./scan');
const {prepare,analyze}=require('./scan-factory');
const pack=require('./role-pack');
const hash=s=>createHash('sha256').update(s).digest('hex');
const trim=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const reject=(status,error)=>{throw Object.assign(new Error(error),{status,publicError:true})};
function sources(rows){
 const seen=new Set(),list=[];
 for(const r of rows||[]){
  try{
   const u=new URL(r.url);
   if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.href.length>500||seen.has(u.href))continue;
   seen.add(u.href);
   list.push({url:u.href,title:trim(r.title,110)||u.hostname,excerpt:trim(r.content,220)});
   if(list.length===4)break;
  }catch{}
 }
 return list;
}
function mount(router,pool,tools,generate){
 let ready;
 const route=fn=>async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
   if(!ready)ready=ensureScans(pool).then(()=>pool.query(`CREATE TABLE IF NOT EXISTS os_world_invites(
    id uuid PRIMARY KEY,digest text UNIQUE NOT NULL,expires timestamptz NOT NULL,
    revoked boolean NOT NULL DEFAULT false,revision int NOT NULL DEFAULT 0,
    lease uuid,until_at timestamptz,attempts int NOT NULL DEFAULT 0,
    state jsonb NOT NULL DEFAULT '{"step":"start","events":[]}'::jsonb)`)).catch(e=>{ready=null;throw e});
   await ready;
   await fn(req,res);
  }catch(e){
   res.status(e.publicError?e.status:503).json({ok:false,error:e.publicError?e.message:'No se pudo completar este paso. Conserva tu respuesta y reintenta.'});
  }
 };
 router.post('/world/invite',auth,route(async(req,res)=>{
  const token=randomBytes(32).toString('hex'),id=randomUUID();
  const {rows:[row]}=await pool.query("INSERT INTO os_world_invites(id,digest,expires) VALUES($1,$2,now()+interval '24 hours') RETURNING expires",[id,hash(token)]);
  res.json({ok:true,id,token,expires:row.expires});
 }));
 router.get('/world/inbox',auth,route(async(req,res)=>{
  const {rows}=await pool.query(`SELECT w.id,w.expires,w.revoked,w.expires<=now() AS expired,w.state->>'step' AS step,
    w.state->>'name' AS name,w.state->'events' AS events,
    (SELECT doc->>'factoryRun' FROM os_business_scans WHERE id=w.id ORDER BY rev DESC LIMIT 1) AS run
    FROM os_world_invites w ORDER BY w.expires DESC LIMIT 100`);
  res.json({ok:true,items:rows});
 }));
 router.post('/world/revoke',auth,route(async(req,res)=>{
  const r=await pool.query('UPDATE os_world_invites SET revoked=true WHERE id::text=$1',[trim(req.body?.id,36)]);
  res.json({ok:!!r.rowCount});
 }));
 router.post('/world/session',route(async(req,res)=>{
  const token=req.get('x-world-invite')||'';
  const denied=()=>reject(403,'La invitación venció o no está disponible.');
  if(!/^[a-f0-9]{64}$/.test(token))denied();
  const valid='digest=$1 AND NOT revoked AND expires>now()';
  const digest=hash(token);
  const {action,revision,text,place,source}=req.body||{};
  const {rows:[row]}=await pool.query('SELECT id,revision,state FROM os_world_invites WHERE '+valid,[digest]);
  if(!row)denied();
  const s=row.state;
  const send=rev=>res.json({ok:true,revision:rev,state:s.step==='sent'?{step:s.step,name:s.name,events:s.events}:s});
  if(action==='read')return send(row.revision);
  const intended={start:'identify',confirm:'confirm',talk:'answer',report:'request'};
  if(!Object.hasOwn(intended,s.step)||intended[s.step]!==action||revision!==row.revision)reject(409,'La sesión cambió. Recarga la página.');
  const value=trim(text,2001);
  if(action==='identify'&&(!value||value.length>120||!trim(place,100)))reject(400,'Indica nombre y municipio o sector.');
  if(action==='answer'&&(!value||value.length>2000))reject(400,'Responde en 1 a 2000 caracteres.');
  if(action==='confirm'&&(source!==-1&&(!Number.isInteger(source)||!s.sources[source])))reject(400,'Confirma una referencia o continúa sin ella.');
  const lease=randomUUID(),metered=['identify','answer'].includes(action);
  const lock=await pool.query(`UPDATE os_world_invites SET lease=$3,until_at=now()+interval '120 seconds',attempts=attempts+$4
    WHERE ${valid} AND revision=$2 AND (lease IS NULL OR until_at<now()) AND attempts+$4<=7`,[digest,revision,lease,metered?1:0]);
  if(!lock.rowCount)reject(429,'Hay un turno en curso o se alcanzó el límite de consultas. Consulta al operador.');
  const log=(label,roles=[])=>s.events.push({label,roles,at:new Date().toISOString()});
  try{
   let doc=null;
   if(action==='identify'){
    s.name=value;s.place=trim(place,100);s.sources=[];
    try{
     const r=await tools.IMPL.web_search({query:s.name+' '+s.place,max_results:5,depth:'basic'});
     s.sources=sources(r.results);
     log('Búsqueda pública · '+s.sources.length+' referencias');
    }catch{log('Búsqueda no disponible · continuar con la entrevista')}
    s.step='confirm';
   }else if(action==='confirm'){
    s.selected=source;
    const ref=s.sources[source];
    s.refs=ref?[ref.title,ref.url,ref.excerpt].join(' '):'';
    log(ref?'Referencia confirmada por el cliente':'Sin referencia confirmada');
    s.question='En '+s.name+', ¿qué tarea se repite más de lo que quisieras? Cuéntame el último caso.';
    s.turns=[];s.step='talk';
   }else if(action==='answer'){
    s.turns.push({question:s.question,answer:value});
    s.transcript=s.turns.map(t=>'URUS · '+t.question+'\nCliente · '+t.answer).join('\n');
    const a=await analyze(prepare({name:s.name,municipality:s.place,refs:s.refs,transcript:s.transcript}),generate);
    if(!a.scope)reject(502,'Falta el alcance del piloto. Conserva tu respuesta y reintenta.');
    for(const p of a.processes)if(!s.turns.some(t=>t.answer.includes(p.cite)))p.cite='';
    const status=pack.status();
    if(status.loaded)a.profiles={version:status.version,ids:['05','06'],at:new Date().toISOString()};
    log('Análisis empresarial · turno '+s.turns.length,status.loaded?['05','06']:[]);
    s.analysis=a;
    s.question=a.questions[0]||'';
    if(s.turns.length>=4||s.turns.some(t=>t.question===s.question)||!s.question){
     s.step='report';s.pending=s.question;s.question='';
    }
   }else{
    s.step='sent';log('Implementación solicitada · pendiente de revisión');
    doc={name:s.name,municipality:s.place,transcript:s.transcript,analyzedText:s.transcript,refs:s.refs,
     analysis:JSON.stringify(s.analysis),worldRequest:'yes',worldEvents:JSON.stringify(s.events),pending:s.pending||''};
   }
   // A stale lease, expired link or repeated submission cannot create a case.
   const saved=await pool.query(`WITH advanced AS (
     UPDATE os_world_invites SET state=$3::jsonb,revision=revision+1,lease=NULL,until_at=NULL
     WHERE ${valid} AND lease=$2 RETURNING id,revision
    ), submitted AS (
     INSERT INTO os_business_scans(id,rev,doc) SELECT id,1,$4::jsonb FROM advanced WHERE $4::jsonb IS NOT NULL
    ) SELECT revision FROM advanced`,[digest,lease,JSON.stringify(s),doc&&JSON.stringify(doc)]);
   if(!saved.rowCount)denied();
   send(saved.rows[0].revision);
  }finally{await pool.query('UPDATE os_world_invites SET lease=NULL WHERE id=$1 AND lease=$2',[row.id,lease]).catch(()=>{})}
 }));
}
module.exports={mount};
