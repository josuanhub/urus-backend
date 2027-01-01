'use strict';
const env=process.env;
const {git,BASE}=require('./studio-git');
const {mount,orchestrate}=require('./studio-engineering');
const runner=require('./studio-runner');
const roles=require('../urus-core/role-pack');
const {callModel}=require('../urus-gateway');
const {Pool}=require('pg');
const state={version:env.RAILWAY_GIT_COMMIT_SHA?.slice(0,9),release:'1.8',db:'pending',github:'pending',ai:'pending',checks:0};
const staging=env.RAILWAY_ENVIRONMENT_ID==='3c5a4d63-d7b5-4850-af38-62cb4db2dd66'&&env.RAILWAY_SERVICE_ID==='d3ef19e2-8462-47a1-ad39-e5977e5741f0';
let model=env.FACTORY_DEEPSEEK_MODEL||'deepseek-flash';
let balanceBlocked=false;
async function generate(prompt,max_tokens,ids=[],options={}){
 const system=roles.profile(...ids);
 const messages=[...(system?[{role:'system',content:system}]:[]),{role:'user',content:prompt}];
 const result=await callModel({provider:'deepseek',model,messages,max_tokens,temperature:0.2,jsonObject:options.audit===true,thinking:{type:'disabled'},raw:true}).catch(e=>{
  if(e.status===402||/insufficient[_ ](?:balance|quota)/i.test(e.message))balanceBlocked=true;
  throw e;
 });
 balanceBlocked=false;
 const choice=result?.choices?.[0];
 if(choice?.finish_reason==='length'&&!choice.message?.tool_calls&&!choice.message?.refusal)
  options.onPartial?.(choice.message?.content);
 return require('./studio-response').decode(result);
}
async function probeAI(){
 try{
  const r=await fetch('https://api.deepseek.com/models',{headers:{Authorization:'Bearer '+env.DEEPSEEK_API_KEY},signal:AbortSignal.timeout(8000)});
  if(r.ok){
   const names=(await r.json()).data.map(x=>x.id);
   if(!names.includes(model))model=names.find(x=>/flash/i.test(x))||names.find(x=>/chat/i.test(x))||model;
  }
 }catch{}
 const proof=await orchestrate({repo:git(),input:{mode:'auto',goal:'Studio, dime cuáles son tus capacidades y todo lo que puedes hacer',limit:1},guard:async()=>{},event:async()=>{},generate});
 state.ai=proof.plan.includes('Leí services/studio-timeline.js')?'ok':'unconfirmed';
}
async function start(router){
 if(!staging)return;
 const repo=git();
 const url=new URL(env.DATABASE_URL);
 const host=url.hostname.toLowerCase();
 if(host!=='postgres-zo5c.railway.internal'&&host!=='postgres-zo5c'){
  state.db='host-unconfirmed';return;
 }
 const pool=new Pool({connectionString:env.DATABASE_URL,max:3,connectionTimeoutMillis:7000,options:'-c search_path=studio_integration'});
 await pool.query('CREATE SCHEMA IF NOT EXISTS studio_integration');
 if((await pool.query('SELECT current_schema() AS s')).rows[0].s!=='studio_integration')throw Error('schema');
 claimTest=async()=>{
  await pool.query('CREATE TABLE IF NOT EXISTS studio_validation_runs (name text PRIMARY KEY, created_at timestamptz DEFAULT now())');
  return (await pool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-12-acceptance-16') ON CONFLICT DO NOTHING")).rowCount===1;
 };
 profilePool=pool;
 state.db='ok';
 mount(router,pool,generate,repo,()=>deploymentProof,()=>({
  db:state.db,ai:state.ai,checks:state.checks,replay:state.replay,browser:state.browser
 }),verifyBrowser);
}
let deploymentProof,claimTest,profilePool,localPort;
async function verifyBrowser(options){
 if(!staging||!localPort)throw Error('Studio sin entorno de pruebas.');
 const driver=require('./studio-runner-browser');
 const http=await driver.http(localPort,env.STUDIO_PASSWORD);
 await options.event?.('08','HTTP',http.join(' · '));
 const report=await driver.run(options);
 let aiNote='';
 if(options.repair){
  try{
   await verifyRepair(options);
   aiNote=state.visualRepair==='ok'?'DeepSeek corrigió la copia y superó la revisión. No se guardó el cambio.':'No pude verificar la corrección generada.';
  }catch(e){
   state.visualRepair='failed';state.visualRepairStage=draftFailure(e.message);
   aiNote='No se completó la reparación con IA.';
  }
  await options.guard();
 }else if(options.drill&&state.visualRepair==='failed')aiNote='La última corrección con IA quedó pendiente.';
 if(balanceBlocked)aiNote='DeepSeek indicó saldo insuficiente en la última consulta. La verificación local funciona sin IA. Reintenta la corrección cuando haya saldo.';
 return {...report,http,aiNote};
}
// Cache only counts and bounded failure categories. Never persist prompts or model answers.
async function profileEvidence(pool,key,audit){
 await pool.query(`CREATE TABLE IF NOT EXISTS studio_profile_evidence(
  config text PRIMARY KEY, claimed_at timestamptz NOT NULL DEFAULT now(), result jsonb)`);
 const ticket=await pool.query(`INSERT INTO studio_profile_evidence(config) VALUES ($1)
  ON CONFLICT(config) DO UPDATE SET claimed_at=now()
  WHERE studio_profile_evidence.result IS NULL AND studio_profile_evidence.claimed_at<now()-interval '10 minutes'
  RETURNING claimed_at`,[key]);
 if(ticket.rows.length){
  const rows=await audit();
  if(rows.length!==9||rows.some((r,i)=>r.id!==i+1||typeof r.ok!=='boolean'))throw Error('profile-count');
  const data={count:rows.filter(r=>r.ok).length,retries:rows.filter(r=>r.retried).length,
   errors:rows.filter(r=>!r.ok).map(r=>[r.id,/^(schema|provider|http-[0-9]{3}|STUDIO_[A-Z_]+)$/.test(r.failure)?r.failure:'provider']),
   at:new Date().toISOString()};
  await pool.query('UPDATE studio_profile_evidence SET result=$2::jsonb WHERE config=$1',[key,JSON.stringify(data)]);
  return {...data,cached:false};
 }
 for(let n=0;n<30;n++){
  const data=(await pool.query('SELECT result FROM studio_profile_evidence WHERE config=$1',[key])).rows[0]?.result;
  if(data&&Number.isInteger(data.count)&&data.count>=0&&data.count<=9&&Array.isArray(data.errors)&&data.count+data.errors.length===9)return {...data,cached:true};
  await new Promise(resolve=>setTimeout(resolve,2000));
 }
 throw Error('profile-pending');
}
async function verifyProfiles(){
 const key=require('node:crypto').createHash('sha256').update(JSON.stringify(['profile-audit-v1',model,roles.profile(1,2,3,4,5,6,7,8,9)])).digest('hex');
 const data=await profileEvidence(profilePool,key,()=>roles.audit(generate,{retry:true}));
 state.verifiedProfiles=data.count;
 state.profileRetries=data.retries;
 state.profileErrors=data.errors;
 state.profileCheckedAt=data.at;
 state.profileAudit=data.cached?'cached':'ok';
}

function install(router){
 if(!staging)return;
 const sub=require('express').Router();
 router.use('/engineering',(req,res,next)=>state.db==='ok'?next():res.status(503).json({error:'Comprobando el aislamiento de Studio.'}));
 router.use(sub);
 start(sub).catch(()=>{state.db='failed'});
}
function probe(app){
 if(!staging)return;
 app.get('/studio-live-health',(_,res)=>res.set('Cache-Control','no-store').json(state));
 state.profiles=roles.status().loaded;
 state.access=!!env.STUDIO_PASSWORD&&['studio/pruebas',BASE].includes(env.STUDIO_EDIT_BRANCH);
 const repo=git();
 (async()=>{
  const catalog=await repo.catalog();
  const file=await repo.read('services/studio-timeline.js',catalog.sha);
  state.github=file.length>0&&catalog.sha===env.RAILWAY_GIT_COMMIT_SHA?'ok':'different-version';
 })().catch(e=>{state.github='failed-'+(e.message.match(/HTTP (\d+)/)?.[1]||'read')});
 (async()=>{state.checks=(await runner.run('sintaxis')).length+(await runner.run('trazabilidad')).length})().catch(()=>{state.checks=-1});
 probeAI().catch(e=>{state.ai='failed-'+(Number(e.status)||'reply')});
}
module.exports={install,probe};
module.exports.verify=async function(port){
 if(!staging)return;
 localPort=port;
 const call=async(path,data)=>{
  const res=await fetch('http://127.0.0.1:'+port+'/v1/os-brain/engineering'+path,{
   redirect:'error',headers:{'x-studio-password':env.STUDIO_PASSWORD,'content-type':'application/json'},
   method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(25000)});
  if(!res.ok)throw Error(String(res.status));
  return res.json();
 };
 try{
  for(let i=0;i<20&&state.db==='pending';i++)await new Promise(r=>setTimeout(r,500));
  if(state.db!=='ok')return;
  const status=await call('/status');
  try{
   const res=await fetch('http://127.0.0.1:'+port+'/studio-live-health',{redirect:'error',signal:AbortSignal.timeout(3000)});
   const health=await res.json();
   if(res.ok&&health.version&&health.version===status.railway.commit?.slice(0,9)){
    deploymentProof={commit:status.railway.commit,at:new Date().toISOString(),
     routes:{'/studio-live-health':{http:res.status,fields:['version','db','github','ai','checks','profiles','access','replay'].filter(k=>Object.hasOwn(health,k))},
      '/v1/os-brain/engineering/status':{authenticated:true,fields:['branch','railway.environment','railway.commit'].filter(k=>k==='branch'?Object.hasOwn(status,k):Object.hasOwn(status.railway,k.split('.')[1]))}}};
   }
  }catch{/* Health evidence is optional and independent of replay. */}
  const {id}=await call('/tests',{task:'trazabilidad'});
  const result=await call('/jobs/'+id);
  state.replay=result.state==='diagnosed'&&result.events.length>1?'ok':'failed';
  if(!result.events.length)return;
  verifyAcceptance(call,status).catch(()=>{state.acceptance='failed'});
  verifyDialog(call).catch(()=>{state.dialog='failed';console.info('Studio 1.3 dialog failed')});
  verifyStrategy().catch(()=>{state.strategy='failed'});
  verifyEngineering().catch(e=>{state.engineering=draftFailure(e.message)});
  verifyRepositoryAudit().catch(()=>{state.repositoryAudit='failed'});
  verifyResearch().catch(()=>{state.researchRecovery='failed'});
  verifyCitations().catch(()=>{state.citationRecovery='failed'});
  verifyBrowserBoot(call).catch(()=>{state.browser='failed'});
  verifyRouting().catch(()=>{state.routing='failed'});
 }catch(e){state.replay=/^\d{3}$/.test(e.message)?e.message:'failed'}
};

// Exercise coordination only. No repository writes, no job submission.
async function verifyDialog(call){
 const {coordinate}=require('./studio-dialog');
 const ask=(goal,prior)=>coordinate({goal,prior,generate,event:async()=>{},guard:async()=>{}});
 const idea=await ask('Estoy pensando en cambiar Business Scan. ¿Qué opinas?');
 const info=await ask('Investiga cómo funciona y qué falta',{objective:idea.objective});
 const missing=await ask('Dale, hazlo');
 const recent=await call('/resume?project=GENERAL');
 state.dialog=idea.action==='chat'&&!!idea.reply&&info.action==='explain'&&
  info.goal.includes('Business Scan')&&missing.action==='clarify'&&Array.isArray(recent.turns)?'ok':'unconfirmed';
 console.info('Studio 1.3 dialog '+state.dialog);
}
// Single bounded rehearsal on the staging release. No commit or promote methods.
async function verifyEngineering(){
 const key='studio-14-engineering-1';
 await profilePool.query('CREATE TABLE IF NOT EXISTS studio_validation_runs (name text PRIMARY KEY, created_at timestamptz DEFAULT now())');
 const claim=await profilePool.query('INSERT INTO studio_validation_runs(name) VALUES($1) ON CONFLICT DO NOTHING',[key]);
 if(!claim.rowCount){state.engineering='previous-run';return}
 const path='services/piloto-suma.js',sha=env.RAILWAY_GIT_COMMIT_SHA;
 const repo={catalog:async()=>({sha,files:[],occupied:[]})};
 state.engineering='running';
 const result=await orchestrate({repo,input:{mode:'edit',create:path,paths:[],limit:3,verifyGoal:true,
  goal:'Crea en services/piloto-suma.js una función pura sumar(a,b) que devuelva la suma de dos números, exportada con module.exports={sumar}. Sin dependencias. Incluye en cases dos pruebas fn sumar, args [3,2] expected 5 y args [-1,1] expected 0.'},
  guard:async()=>{},event:async()=>{},generate});
 if(!result.hash||!result.rationale||!result.files?.[path]){state.engineering='unconfirmed';return}
 const checks=await require('./studio-checks').check(result.files,[{path,fn:'sumar',args:[3,2],expected:5},{path,fn:'sumar',args:[-1,1],expected:0}]);
 state.engineering=checks.length>=3?'reviewed-draft':'unconfirmed';
}
async function verifyStrategy(){
 const guard=async()=>{};
 const result=await orchestrate({repo:git(),generate,guard,event:guard,
  input:{goal:'Estoy pensando en cambiar Business Scan. ¿Qué opinas según la dirección maestra de URUS?',mode:'auto',limit:2}});
 state.conversation=result.reviewed&&result.plan.length>20&&!/Segunda revisión|Siguiente prueba ·|Por verificar ·|Fuentes leídas|URUS MASTER DIRECTION v1.0 ·/i.test(result.plan)?'ok':'unconfirmed';
 state.strategy=result.reviewed&&result.sources?.some(s=>s.includes('scan'))&&result.base===env.RAILWAY_GIT_COMMIT_SHA?'ok':'unconfirmed';
 state.scanChecks=(await runner.run('business-scan')).length;
}
async function verifyRouting(){
 const dialog=require('./studio-dialog');
 for(const [name,goal] of [
 ['repository','Audita el repositorio de URUS. Explícame su arquitectura, sus componentes principales, las dependencias entre ellos y qué problemas de integración encuentras. No modifiques nada.'],
 ['feature','Investiga cómo está implementado Business Scan dentro de URUS Brain. Identifica sus archivos, rutas, conexiones y posibles razones por las que dejó de aparecer en la navegación. Presenta evidencia y un plan de recuperación sin modificar código.']]){
  try{
   const choice=await dialog.coordinate({goal,generate,event:async()=>{},guard:async()=>{}});
   state[name]=choice.action==='explain'&&choice.scope===name?'ok':'unconfirmed';
  }catch{state[name]='failed'}
 }
}

// Staging release validation. No public trigger, prompts, credentials or report text.
async function verifyAcceptance(call,status){
 if(!staging||env.RAILWAY_GIT_BRANCH!=='studio/despliegue-pruebas'||status.branch!==BASE||
    !env.RAILWAY_DEPLOYMENT_ID||status.railway.deploy!==env.RAILWAY_DEPLOYMENT_ID||
    !env.RAILWAY_GIT_COMMIT_SHA||status.railway.commit!==env.RAILWAY_GIT_COMMIT_SHA)return;
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const logs=async()=>{
  for(let i=0;i<4;i++){
   const log=await call('/logs');
   if(log.origin==='Railway · despliegue actual'&&log.deployment===env.RAILWAY_DEPLOYMENT_ID&&log.events.length){
    state.remoteHistory='ok';return
   }
   await delay(5000)
  }
  state.remoteHistory='unconfirmed';
 };
 logs().catch(()=>{state.remoteHistory='failed'});
 // Only this release runs paid checks. A unique staging reservation prevents duplicate runs on restarts.
 const goal='Studio 1.2 · Verifica tus capacidades, permisos, versión y conexiones. Después investiga Business Scan y el módulo de trazabilidad de Studio. Explica ambos con citas de archivo y línea, límites y siguiente paso. No modifiques nada.';
 if(state.github!=='ok'){
  const base=await git().head();
  if(base.sha!==env.RAILWAY_GIT_COMMIT_SHA){state.acceptance='version-mismatch';return}
 }
 if(state.profiles)verifyProfiles().catch(()=>{state.profileAudit='unconfirmed'});
 if(!await claimTest()){state.acceptance='previous-run';return}
 state.acceptance='running';
 const paths=['public/brain/scan.js','urus-core/scan.js','services/studio-timeline.js'];
 const {id}=await call('/jobs',{goal,mode:'auto',paths,limit:4,confirmed:true});
 for(let i=0;i<75;i++){
  await delay(2000);
  const job=await call('/jobs/'+id);
  if(job.state==='running')continue;
  if(job.state!=='diagnosed'){state.acceptance='job-failed';return}
  const result=job.proposal,plan=result.plan||'';
  const body=plan.split('INVESTIGACIÓN SOLICITADA')[1]||'';
  const again=await call('/jobs/'+id);
  state.audit=job.summary.controls>0&&job.events.some(e=>e.action==='GOVERN')&&
    JSON.stringify(again.events)===JSON.stringify(job.events)&&job.summary.queries<=4?'ok':'unconfirmed';
  state.research={version:result.base===env.RAILWAY_GIT_COMMIT_SHA,queries:job.summary.queries,
   capabilities:plan.includes('Leí services/studio-timeline.js'),partial:!!result.localOnly,
   scan:/scan\.js/i.test(body),timeline:/studio-timeline\.js/i.test(body),
   sources:paths.every(p=>result.sources?.some(s=>s.startsWith(p+':L')))};
  const r=state.research;
  state.acceptance=r.version&&r.capabilities&&!r.partial&&r.scan&&r.timeline&&r.sources&&state.audit==='ok'?'ok':'unconfirmed';
  if(state.acceptance==='ok')await verifyDraft().catch(()=>{state.draftCheck.status='failed'});
  return;
 }
 state.acceptance='timeout';
}

// Only bounded diagnostic categories can reach the unauthenticated health response.
function draftFailure(reason){
 const s=String(reason||'');
 const stateCase=/^Prueba de estado ([1-4]|6|7):/.exec(s);
 if(stateCase)return 'profile-state-'+stateCase[1];
 for(const [re,category] of [
  [/^Prueba de montaje: conserva/,'view-runtime'],[/^Prueba de montaje/,'mount'],
  [/^Prueba de estado/,'profile-state'],[/^Prueba de conteos/,'counts'],[/^Prueba de concurrencia/,'race'],
  [/^Máximo ocho/,'case-limit'],[/^Creación/,'creation'],[/^Cannot read|^Cannot access|is not defined|is not a function/,'engine'],[/^Unexpected|^JSON/,'decode'],
  [/^Ancla/,'anchor'],[/^Cambio demasiado extenso/,'size'],[/^Cambio rechazado por alcance/,'review'],
  [/^No se pudo verificar|^No se obtuvo una revisión/,'verifier'],
  [/^No hay cambios/,'empty'],[/^El cambio final/,'reconstruction'],[/^Sintaxis/,'syntax'],
  [/^Archivo|^Cambio fuera|^Contenido/,'scope'],[/^Falta el texto requerido/,'literal'],[/^Falta|^Prueba|^Texto/,'test'],
  [/^Respuesta sin JSON|^Plan ausente|^Se esperan/,'format'],[/^Generación detenida/,'provider']
 ])if(re.test(s))return category;
 return 'other';
}
// One staging-only edit rehearsal. No persistence, review branch or deployment authority.
async function verifyDraft(){
 const result=state.draftCheck={status:'running',queries:0};
 const repo=git(),snapshot=await repo.catalog();
 if(snapshot.sha!==env.RAILWAY_GIT_COMMIT_SHA)throw Error('version');
 const goal='Implementa el indicador de perfiles de IA utilizando /studio-live-health en version-strip. Ejecuta las pruebas funcionales del contrato y del renderizado, corrige automáticamente cualquier fallo y presenta el borrador consolidado para revisión. No publiques nada.';
 const rehearse=(input,result)=>orchestrate({repo:{read:repo.read},snapshot,getProof:()=>deploymentProof,
  input:{mode:'edit',paths:[],limit:5,verifyGoal:true,...input},
  guard:async()=>{},generate:async(...args)=>{
   if(result.queries>=5)throw Error('budget');
   result.queries++;return generate(...args);
  },
  event:async(role,action,note)=>{
   if(action==='Bloqueo')(result.blocks??=[]).push(draftFailure(note));
   if(action==='Bloqueo'&&draftFailure(note)==='review'){
    const categories=[[/obsolet|ticket|carrera/i,'race'],[/duplic|solap/i,'duplicate'],[/estado|false|ausen/i,'state'],[/móvil|visible|shadow|strip/i,'display'],[/prueba|test|caso/i,'coverage'],[/ruta|endpoint/i,'endpoint']];
    result.reviewTopics=categories.filter(([re])=>re.test(note)).map(([,name])=>name);
   }
   if(action==='Coherencia')result.reviews=(result.reviews||0)+1;
   if(action==='Verificación'&&note?.startsWith('Comparación final'))result.rebuilt=true;
   if(['Generación','Verificación','Coherencia','Relectura','Bloqueo','Coherencia validada'].includes(action))result.step=action;
  }});
 const proposal=await rehearse({goal},result);
 if(proposal.report){result.status='diagnosis';return}
 const path='public/studio/engineering.js',files=proposal.files||{};
 const added=proposal.diff.map(x=>x.after).join('\n');
 result.onlyClient=Object.keys(files).length===1&&Boolean(files[path]);
 result.endpoint=added.includes('/studio-live-health');
 result.count=added.includes('verifiedProfiles');
 result.checks=proposal.checks.length;
 result.reviewed=!!proposal.rationale;
 result.status=result.onlyClient&&result.endpoint&&result.count&&result.checks>0&&result.reviewed?'ok':'unconfirmed';
 if(result.status!=='ok')return;
 const adjustment=state.adjustmentCheck={status:'running',queries:0};
 try{
  const previous={id:'local-preview',goal,proposal};
  const revision=await rehearse({previous,paths:[path],goal:'Ajusta el borrador para que el indicador se integre una sola vez en version-strip del documento principal, también en móvil. Usa la etiqueta exacta «Perfiles IA» y añade el prefijo literal «Lectura local» antes de la hora de lectura local en el indicador. Distingue falta de datos y fallos de false. Evita respuestas obsoletas. Conserva el diseño y respeta el Shadow DOM. Presenta el ajuste sin guardar ni publicar.'},adjustment);
  if(revision.report){adjustment.status='diagnosis';return}
  const original=await repo.read(path,snapshot.sha);
  let cursor=0,rebuilt='';
  adjustment.blocksInDiff=revision.diff.length;
  adjustment.reconstructed=revision.diff.length>0&&revision.diff.every(h=>{
   const start=original.split('\n').slice(0,h.line-1).join('\n').length+(h.line>1?1:0);
   if(h.path!==path||start<cursor||original.slice(start,start+h.before.length)!==h.before)return false;
   rebuilt+=original.slice(cursor,start)+h.after;
   cursor=start+h.before.length;
   return true;
  })&&rebuilt+original.slice(cursor)===revision.files[path];
  adjustment.reviewed=!!revision.rationale;
  adjustment.checks=revision.checks.length;
  adjustment.renderChecks=revision.checks.filter(c=>c.startsWith('QuickJS ·')).length;
  adjustment.status=adjustment.reconstructed&&adjustment.checks&&adjustment.reviewed&&revision.files[path].includes('verifiedProfiles')&&revision.files[path].includes('/studio-live-health')?'ok':'unconfirmed';
 }catch(e){adjustment.status='failed';adjustment.reason=draftFailure(e.message)}
}

// Staging only. Run the exact button request once per release, without write tools.
async function verifyRepositoryAudit(){
 await profilePool.query('CREATE TABLE IF NOT EXISTS studio_validation_runs (name text PRIMARY KEY, created_at timestamptz DEFAULT now())');
 const ticket=await profilePool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-160-repository') ON CONFLICT DO NOTHING");
 if(!ticket.rowCount){state.repositoryAudit='previous-run';return}
 state.repositoryAudit='running';
 const {catalog,read}=git();
 const repo={catalog,read,inventorySupported:true};
 const atlas=require('./studio-atlas').cache(repo);
 let queries=0;
 const result=await orchestrate({repo,input:{mode:'auto',goal:require('./studio-dialog-audit').goal,paths:[],create:'',limit:4,verifyGoal:true,atlas},
  guard:async()=>{},event:async()=>{},generate:(...args)=>{queries++;return generate(...args)}});
 state.repositoryAuditChecks=result.testResults?.length||0;
 state.repositoryAuditSources=result.auditEvidence?.length||0;
 state.repositoryAuditQueries=queries;
 state.auditContrasts=result.contrasts||0;
 state.auditAdditionalFiles=result.consulted?.length||0;
 state.auditReviews=result.verdicts?.length||0;
 state.auditSessionTrace=result.targets?.includes('DELETE /api/espejo/session')||false;
 state.auditPrefixTrace=result.targets?.includes('/v1/urus')||false;
 state.repositoryAudit=result.base===env.RAILWAY_GIT_COMMIT_SHA&&result.reconstructed&&result.auditEvidence?.length>0&&result.testResults?.length===33&&result.reviewed&&state.auditAdditionalFiles>0&&queries<=3?'ok':'unconfirmed';
}

async function verifyBrowserBoot(call){
 state.browser='running';
 const {id}=await call('/browser',{project:'STUDIO_QA'});
 for(let i=0;i<55;i++){
  await new Promise(r=>setTimeout(r,1500));
  const job=await call('/jobs/'+id);
  if(job.state==='running')continue;
  const p=job.proposal;
  state.browserHTTP=p?.http?.length||0;
  state.browserViews=p?.visual?.map(v=>v.width)||[];
  state.browserRollback=!!p?.rolledBack&&p.visual.every(v=>v.baselineDifference<=1);
  state.browserDetected=p?.detected?.length||0;
  state.browser=job.state==='diagnosed'&&state.browserHTTP===4&&state.browserViews.length===2&&state.browserRollback&&state.browserDetected>=2?'ok':'unconfirmed';
  if(state.browser==='ok'){
   exercise18(call).catch(()=>{state.continuity='failed'});
   pair18().catch(()=>{state.pair='failed'});
  }
  if(state.browser==='ok')verifyRepair().catch(e=>{state.visualRepair='failed';state.visualRepairStage=draftFailure(e.message)});
  if(state.browser!=='ok')state.browserStage=job.events.at(-1)?.note?.match(/^(?:Prueba de navegador · [a-z]+|Prueba base|Prueba HTTP fallida|Prueba de restauración visual|Prueba sin detección)/)?.[0]||'other';
  return;
 }
 state.browser='timeout';
}

// Bounded rehearsal. Seed a rejected HTML candidate and ask the configured
// generator to repair it. No commit, promotion, or branch writer is provided.
async function verifyRepair(options={}){
 if(!options.repair){
 const ticket=await profilePool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-17-visual-repair') ON CONFLICT DO NOTHING");
 if(!ticket.rowCount){state.visualRepair='previous-run';return}
 }
 state.visualRepair='running';
 const file='public/studio/index.html',sha=env.RAILWAY_GIT_COMMIT_SHA;
 const html=await require('node:fs/promises').readFile(require('node:path').resolve(__dirname,'..',file),'utf8');
 const repo={catalog:async()=>({sha,files:[file]}),read:async p=>{if(p!==file)throw Error('scope');return html}};
 let seed=true,rolled=false,queries=0;
 const result=await orchestrate({repo,input:{mode:'edit',goal:'En public/studio/index.html añade únicamente title="Enviar texto" al botón con id="send-btn". Debe quedar visible y conservar su función. Usa antes id="send-btn" y después id="send-btn" title="Enviar texto". No publiques.',paths:[file],create:'',limit:4,verifyGoal:true,verifyBrowser},
 guard:options.guard||(async()=>{}),event:async(role,action,note)=>{if(action==='Reversión')rolled=true;await options.event?.(role,action,note)},
 generate:async(...args)=>{
  if(!seed){queries++;return generate(...args)}
  seed=false;
  return JSON.stringify({plan:'Añadir título a Enviar',edits:[{path:file,before:'id="send-btn"',after:'id="send-btn" title="Enviar texto" style="display:none!important"'}],cases:[{path:file,contains:'title="Enviar texto"'}]});
 }});
 state.visualRepairQueries=queries;
 state.visualRepair=rolled&&result.rationale&&result.visual?.length===2&&result.files?.[file]?.includes('title="Enviar texto"')?'ok':'unconfirmed';
}

// Staging-only acceptance test. Force one short output and require a cited synthesis.
async function verifyResearch(){
 await profilePool.query('CREATE TABLE IF NOT EXISTS studio_validation_runs (name text PRIMARY KEY, created_at timestamptz DEFAULT now())');
 const ticket=await profilePool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-17-research-01') ON CONFLICT DO NOTHING");
 if(!ticket.rowCount)return;
 state.researchRecovery='running';
 const path='urus-core/scan-enterprise.js';
 const sha=env.RAILWAY_GIT_COMMIT_SHA;
 const repo={catalog:async()=>({files:[path],sha}),read:async p=>{
  if(p!==path)throw Error('scope');
  return require('node:fs/promises').readFile(require('node:path').resolve(__dirname,'..',path),'utf8');
 }};
 let count=0,partial=false,resumed=false,visible;
 const result=await orchestrate({repo,input:{mode:'explain',paths:[path],limit:3,goal:'Explica en español cómo se revisa Business Scan y qué validaciones tiene. Cita líneas exactas de urus-core/scan-enterprise.js.'},
 guard:async()=>{},event:async()=>{},generate:async(prompt,budget,ids,options)=>{
  count++;state.researchQueries=count;
  if(count>1){
   const facts=JSON.parse(prompt.slice(prompt.indexOf('{"goal"')));
   resumed=facts.workingNotes.length>0;visible=facts;
  }
  return generate(prompt,count===1?48:budget,ids,{onPartial:text=>{partial=!!text;options.onPartial(text)}});
 }});
 state.researchRecovery=partial&&resumed&&!result.localOnly&&result.plan.includes(path+':L')&&!require('./studio-dialog-direction').missingCitations(result.plan,visible).length?'ok':'unconfirmed';
}

// Staging only. Seed a reference outside the initial excerpts, then require
// a fresh, grounded answer from DeepSeek using the deployed source tree.
async function verifyCitations(){
 await profilePool.query('CREATE TABLE IF NOT EXISTS studio_validation_runs (name text PRIMARY KEY, created_at timestamptz DEFAULT now())');
 const ticket=await profilePool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-17-citations-01') ON CONFLICT DO NOTHING");
 if(!ticket.rowCount)return;
 state.citationRecovery='running';
 const sha=env.RAILWAY_GIT_COMMIT_SHA,files=['urus-core/scan-enterprise.js','urus-core/scan.js'];
 let read=false,seed=true;
 const repo={inventorySupported:true,catalog:async()=>({sha,files}),read:async(p,rev)=>{
  if(rev!==sha||!files.includes(p))throw Error('scope');
  if(p===files[1])read=true;
  return require('node:fs/promises').readFile(require('node:path').resolve(__dirname,'..',p),'utf8');
 }};
 state.citationQueries=0;
 const result=await orchestrate({repo,input:{mode:'explain',goal:'¿Qué devuelve la ruta de listado de expedientes? Indica qué prueba HTTP falta.',verifyGoal:true,paths:[files[0]],limit:3},
 guard:async()=>{},event:async()=>{},generate:async(...args)=>{
  if(seed){seed=false;return 'Por comprobar en urus-core/scan.js:L13'}
  state.citationQueries++;return generate(...args);
 }});
 state.citationRecovery=read&&result.reconstructed&&result.auditEvidence.some(x=>x.includes('urus-core/scan.js:L13'))?'ok':'unconfirmed';
}

// One paid, isolated exercise. Fixtures and QA runs never enter the operator's score.
async function exercise18(call){
 const project='STUDIO_QA_18',file='urus-core/scan.js';
 const resumePath='/resume?project='+project;
 const past=await profilePool.query(`SELECT id FROM studio_engineering_jobs
  WHERE dialog_project=$1 AND state='diagnosed' AND metrics IS NOT NULL
  AND COALESCE(proposal->>'localOnly','false')='false'
  ORDER BY created_at DESC LIMIT 2`,[project]);
 const history=await call(resumePath);
 const old=await Promise.all(past.rows.map(r=>call('/jobs/'+r.id)));
 const initial=old.find(j=>j.goal.startsWith('Explica GET')&&j.metrics?.files.includes(file));
 const follow=old.find(j=>j.goal.startsWith('Profundiza')&&j.metrics?.files.includes(file)&&j.events.some(e=>e.action==='Memoria técnica'));
 if(initial&&follow&&history.id===follow.id&&history.messages?.some(t=>t.content===initial.goal)){
  state.continuity='ok';state.memorySource='restored';state.memoryRevision=follow.metrics.revision?.slice(0,9);
  state.measuredQueries=[initial.metrics.queries,follow.metrics.queries];return;
 }
 const claimed=await profilePool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-18-operations-02') ON CONFLICT DO NOTHING");
 if(!claimed.rowCount){state.continuity='unconfirmed';return}
 state.continuity='running';
 async function job(goal,mode,limit){
  const {id}=await call('/jobs',{project,mode,goal,limit,confirmed:true,paths:[file]});
  for(let i=0;i<60;i++){
   await new Promise(resolve=>setTimeout(resolve,1000));
   const j=await call('/jobs/'+id);
   if(j.state!=='running')return j;
  }
  throw Error('timeout');
 }
 const first=initial&&history.id===initial.id?initial:await job('Explica GET /scans en urus-core/scan.js. Solo lectura. Cita la línea.', 'explain',2);
 const resume=await call('/resume?project='+project);
 const second=await job('Profundiza en la investigación anterior de Business Scan. Revisa en urus-core/scan.js cómo se lista el expediente. Solo lectura, sin cambios.', 'auto',3);
 state.continuity=first.state==='diagnosed'&&first.metrics?.files.includes(file)&&resume.id===first.id&&second.state==='diagnosed'&&second.events.some(e=>e.action==='Memoria técnica')&&second.metrics?.files.includes(file)&&!second.proposal?.localOnly?'ok':'unconfirmed';
 state.memorySource=initial&&initial.id===first.id?'resumed':'live';state.memoryRevision=second.metrics?.revision?.slice(0,9);
 state.measuredQueries=[first.metrics?.queries,second.metrics?.queries];
}
async function pair18(){
 const claimed=await profilePool.query("INSERT INTO studio_validation_runs(name) VALUES('studio-18-pair-01') ON CONFLICT DO NOTHING");
 if(!claimed.rowCount){state.pair='previous-run';return}
 state.pair='running';
 const a='services/total.js',b='public/total.js';
 const files={[a]:'function total(a,b){return a-b}',[b]:'function label(n){return "Error "+n}'};
 const repo={catalog:async()=>({sha:env.RAILWAY_GIT_COMMIT_SHA,files:[a,b]}),read:async p=>files[p]};
 const guard=async()=>{};
 const m=require('./studio-dialog-operations').meter(repo,generate,4,guard);
 const r=await orchestrate({repo:m.repo,generate:m.generate,guard,event:guard,input:{meter:m,mode:'edit',paths:[a,b],limit:4,verifyGoal:true,goal:'Corrección multiarchivo. En services/total.js total(a,b) debe sumar a+b. En public/total.js label(n) debe devolver "Total "+n. Conserva ambas funciones puras. Incluye pruebas fn total con args [4,3] expected 7 y fn label con args [7] expected "Total 7".'}});
 const checks=await require('./studio-checks').check(r.files,[{path:a,fn:'total',args:[4,3],expected:7},{path:b,fn:'label',args:[7],expected:'Total 7'}]);
 state.pairQueries=m.snapshot().queries;
 state.pair=r.rationale&&checks.filter(c=>c.startsWith('QuickJS')).length===2?'ok':'unconfirmed';
}
