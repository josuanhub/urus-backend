'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {orchestrate}=require('../services/studio-engineering');
const scan='public/brain/scan.js',timeline='services/studio-timeline.js';
const goal='Verifica capacidades, conexiones y versión. Después investiga Business Scan. No modifiques nada.';
async function run(decision,{failure=false,limit=2,prior,question=goal}={}){
 const reads=[],events=[],calls=[];
 let catalogs=0;
 const repo={
  async catalog(){
   if(failure==='always'||(++catalogs===1&&failure))throw Error('offline');
   return {sha:'a'.repeat(40),files:[scan,timeline],readable:[scan,timeline]};
  },
  async read(path){reads.push(path);return 'function scan(){}'},
  commit:assert.fail,promote:assert.fail
 };
 const result=await orchestrate({repo,getHealth:()=>({db:'ok',ai:'pending',checks:11,replay:'ok'}),input:{mode:'auto',goal:question,paths:[scan],limit,prior},
  guard:async()=>{},event:async(...args)=>events.push(args),
  generate:async prompt=>{
   calls.push(prompt);
   return prompt.startsWith('COORDINAR')?JSON.stringify(decision):'Informe de Business Scan';
  }});
 assert.ok(result.report);
 assert.ok(!result.diff);
 assert.ok(calls.length<=limit);
 return {result,reads,events,calls};
}
const combined={action:'explain',capabilities:true,terms:['scan']};
for(const decision of [combined,{action:'capabilities',research:true}]){
 test('capacidades e investigación · '+decision.action,async()=>{
  const {result,reads,calls}=await run(decision);
  assert.match(result.plan,/GitHub .*aaaaaaaaa[^]*Informe de Business Scan/);
  assert.equal(result.objective,goal);
  assert.ok(reads.includes(scan)&&reads.includes(timeline));
  assert.equal(calls.length,2);
 });
}
test('solo capacidades no analiza archivos del proyecto',async()=>{
 const {reads,calls,result}=await run({action:'capabilities'},{question:'¿Qué puedes hacer?'});
 assert.deepEqual(reads,[timeline]);
 assert.equal(calls.length,1);
 assert.match(result.plan,/aprobación/);
});
test('investigación independiente conserva el informe original',async()=>{
 const {result}=await run({action:'explain'},{question:'Investiga Business Scan'});
 assert.equal(result.plan,'Informe de Business Scan');
});
test('lectura inicial fallida no impide investigar después',async()=>{
 const {result}=await run(combined,{failure:true});
 assert.match(result.plan,/No pude completar[^]*Informe de Business Scan/);
});
test('presupuesto insuficiente no dispara otra llamada',async()=>{
 const {result,calls}=await run(combined,{limit:1});
 assert.match(result.plan,/límite/);
 assert.equal(calls.length,1);
});
test('chat nuevo sustituye el objetivo anterior',async()=>{
 const {result}=await run({action:'chat',reply:'Hola'},{question:'Buenos días',prior:{objective:'Auditoría anterior'}});
 assert.equal(result.objective,'Buenos días');
 assert.equal(result.plan,'Hola');
});
test('una conexión fallida no se presenta como verificada',async()=>{
 const {events,result}=await run(combined,{failure:true,limit:1});
 assert.doesNotMatch(JSON.stringify(events),/Capacidades verificadas/);
 assert.match(result.plan,/No pude completar[^]*Versión desplegada[^]*límite/);
});
test('capacidades y pruebas locales se completan juntas',async()=>{
 const {result,events}=await run({action:'capabilities',tests:true},{question:'Verifica capacidades y ejecuta pruebas'});
 assert.match(result.plan,/Perfiles/);
 assert.ok(events.some(e=>e[1]==='Pruebas'));
});
test('un pedido de pruebas con investigación conserva ambos objetivos',async()=>{
 const {result,events}=await run({action:'tests',research:true});
 assert.match(result.plan,/Informe de Business Scan/);
 assert.ok(events.some(e=>e[1]==='Pruebas'));
});
test('consulta ambigua no activa herramientas',async()=>{
 const {reads,events}=await run({action:'clarify',tests:true,capabilities:true});
 assert.deepEqual(reads,[]);
 assert.ok(!events.some(e=>e[1]==='Pruebas'));
});
test('sin catálogo se informa lo pendiente sin inventar resultados',async()=>{
 const {result,calls}=await run(combined,{failure:'always'});
 assert.match(result.plan,/Versión desplegada[^]*Investigación pendiente/);
 assert.equal(calls.length,1);
});
test('sin configuración remota solo se consulta el registro local',async()=>{
 const {read}=require('../services/studio-observability');
 let requested=false;
 const r=await read({},async()=>{requested=true});
 assert.equal(requested,false);
 assert.match(r.origin,/local/);
});
test('los nueve perfiles se cargan por separado y conservan el contrato',()=>{
 const pack={};
 for(let i=1;i<=9;i++)pack[i]='ID: URUS-AGENT-0'+i+'-demo VERSION: 1.2.0-demo';
 pack.legacy='ID: URUS-ADAPTER-MOLTBOOK-ORION-LEGACY VERSION: 1.2.0-demo';
 const encoded=require('node:zlib').gzipSync(JSON.stringify(pack)).toString('base64');
 const source=require('node:fs').readFileSync(require.resolve('../urus-core/role-pack'),'utf8');
 const module={exports:{}};
 require('node:vm').runInNewContext(source,{module,require,Buffer,process:{env:{URUS_ROLE_PACK_V1:encoded}}});
 const roles=module.exports;
 assert.equal(roles.status().loaded,true);
 assert.equal(roles.status().profiles.length,9);
 for(let i=1;i<=9;i++){
  const body=roles.individual(i);
  assert.ok(body.startsWith(pack[i]));
  assert.match(body,/Contrato de ejecución prioritario/);
 }
 assert.throws(()=>roles.individual(10));
});
test('el historial de Studio limita la sesión al proyecto solicitado',async()=>{
 const source=require('node:fs').readFileSync(require.resolve('../server.js'),'utf8');
 const start=source.indexOf("app.get('/v1/studio/conversations/last'");
 assert.ok(start>=0);
 const route=source.slice(start,source.indexOf('\n});',start)+4);
 const calls=[];
 let handle;
 const studioAuth=()=>{};
 const app={get(path,auth,handler){assert.equal(auth,studioAuth);handle=handler}};
 const pool={async query(sql,args){
  calls.push({sql,args});
  return {rows:[{session_id:'shared'}]};
 }};
 require('node:vm').runInNewContext(route,{app,studioAuth,pool});
 const response=await handle({query:{project:'B'}},{json:value=>value});
 assert.ok(response.ok);
 assert.match(calls[0].sql,/WHERE project = \$1/);
 assert.match(calls[1].sql,/WHERE session_id = \$1 AND project = \$2/);
 assert.deepEqual([...calls[1].args],['shared','B']);
});
test('la investigación recibe los mismos controles que muestra el informe',async()=>{
 const {result,calls}=await run(combined);
 const facts=JSON.parse(calls[1].slice(calls[1].indexOf('{"goal"')));
 assert.ok(result.plan.includes(facts.verifiedTools[0]));
 assert.match(result.plan,/Base de datos correcto · IA pendiente · REPLAY correcto · 11 comprobaciones/);
});
test('Railway distingue falta de configuración, denegación y respuesta vacía',async()=>{
 const {read}=require('../services/studio-observability');
 const env={RAILWAY_DEPLOYMENT_ID:'deployment',STUDIO_RAILWAY_PROJECT_TOKEN:require('node:crypto').randomUUID()};
 assert.match((await read({})).note,/Falta el token/);
 const denied=await read(env,async()=>({ok:false,status:403}));
 assert.match(denied.origin,/local/);
 assert.match(denied.note,/rechazó/);
 const remote=await read(env,async()=>({ok:true,json:async()=>({data:{deploymentLogs:[]}})}));
 assert.match(remote.origin,/Railway/);
 assert.deepEqual(remote.events,[]);
});
test('Railway no refleja texto libre de mensajes ni fechas',async()=>{
 const {read}=require('../services/studio-observability');
 const env={RAILWAY_DEPLOYMENT_ID:'deployment',STUDIO_RAILWAY_PROJECT_TOKEN:require('node:crypto').randomUUID()};
 const rows=[null,{timestamp:'dato privado',message:'ETIMEDOUT dato privado'}];
 const r=await read(env,async()=>({ok:true,json:async()=>({data:{deploymentLogs:rows}})}));
 assert.equal(r.events.length,1);
 assert.doesNotMatch(JSON.stringify(r),/dato privado/);
});
