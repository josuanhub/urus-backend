'use strict';
// Do not persist or relay raw output. Only match pre-defined operational signals.
const labels=[
 [/GROQ_FAIL|No AI provider available/i,'Proveedor de IA no disponible'],
 [/TWILIO_WA_WEBHOOK_ERROR/,'Twilio · error del webhook'],
 [/TWILIO_SEND_ERROR/,'Twilio · envío fallido'],
 [/TWILIO_WA_INBOUND/,'Twilio · entrada recibida'],
 [/DECISION_ERROR/,'Motor de decisión · fallo'],
 [/JARVIS LOOP ERROR/,'Jarvis · ciclo detenido'],
 [/STUDIO_JOB_STORAGE_ERROR/,'Studio · error de almacenamiento'],
 [/URUS backend listening/,'Servicio iniciado'],
 [/rate.limit|429 Too Many Requests/i,'Límite de solicitudes'],
 [/ETIMEDOUT|ECONNREFUSED|ENOTFOUND/,'Fallo de conexión'],
 [/DatabaseError|PostgresError/,'Base de datos · error']
];
const local=[];let installed=false;
function classify(text,time){
 const match=labels.find(([pattern])=>pattern.test(text));
 if(!match)return null;
 const code=text.match(/\b(400|401|402|403|404|408|429|500|502|503|504)\b/)?.[1];
 return {at:time,label:match[1],code:code||null};
}
function capture(){
 if(installed||!['studio/pruebas',require('./studio-git').BASE].includes(process.env.STUDIO_EDIT_BRANCH))return;
 installed=true;
 for(const level of ['log','warn','error']){
  const original=console[level];
  console[level]=function(...args){
   const event=classify(args.slice(0,2).map(v=>typeof v==='string'?v.slice(0,180):'').join(' '),new Date().toISOString());
   if(event){local.push(event);if(local.length>100)local.shift()}
   return original.apply(this,args);
  };
 }
}
async function read(env=process.env,request=fetch){
 const deployment=env.RAILWAY_DEPLOYMENT_ID,token=env.STUDIO_RAILWAY_PROJECT_TOKEN;
 const fallback=note=>({origin:'Proceso local · desde el arranque',note,events:local.slice().reverse(),deployment:deployment||null});
 if(!token)return fallback('Historial remoto sin configurar. Falta el token del proyecto de pruebas.');
 if(!deployment)return fallback('No se pudo identificar el despliegue de Railway.');
 try{
  const res=await request('https://backboard.railway.com/graphql/v2',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{'Content-Type':'application/json','Project-Access-Token':token},
   body:JSON.stringify({query:'query StudioLogs($id:String!){deploymentLogs(deploymentId:$id,limit:150){timestamp message}}',variables:{id:deployment}})});
  if([401,403].includes(res.status))return fallback('Railway rechazó el acceso a los registros de este despliegue.');
  if(!res.ok)return fallback('Railway HTTP '+res.status);
  const result=await res.json();
  if(result.errors?.length||!Array.isArray(result.data?.deploymentLogs))return fallback('Railway no devolvió registros. Revisa el acceso del proyecto.');
  const lines=result.data.deploymentLogs.filter(l=>typeof l?.message==='string');
  return {origin:'Railway · despliegue actual',deployment,note:'Se revisaron '+lines.length+' líneas. Solo se muestran eventos reconocidos.',events:lines.map(l=>classify(l.message,typeof l.timestamp==='string'&&Number.isFinite(Date.parse(l.timestamp))?new Date(l.timestamp).toISOString():'Sin fecha')).filter(Boolean).sort((a,b)=>String(b.at).localeCompare(String(a.at)))};
 }catch{return fallback('Railway no respondió.')}
}
module.exports={capture,read,classify};
