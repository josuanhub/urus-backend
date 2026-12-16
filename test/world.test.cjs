'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const express=require('express');
const {mount}=require('../urus-core/world');
const {randomUUID}=require('node:crypto');
// Integration fixture uses an ephemeral PostgreSQL engine, never DATABASE_URL.
// npm install --no-save @electric-sql/pglite
function adapter(search){
 return {run:async(kind,input)=>kind==='web_search'?{ok:true,data:await search(input)}:{ok:false}};
}
const verify=JSON.stringify({cargo:true,validos:['H1','H2'],vinculos:['V1'],viable:true,modelo:true});
async function fixture(){
 const {PGlite}=require('@electric-sql/pglite');
 const db=new PGlite(),app=express(),router=express.Router();
 const pool={query:async(...args)=>{const r=await db.query(...args);return {...r,rowCount:r.affectedRows||r.rows.length}}};
 const tools=adapter(async({query})=>({results:[{url:'javascript:bad'},{url:'https://example.org/',title:query,content:'Textiles del Norte'}]}));
 let calls=0;
 const generate=async (prompt,n,ids)=>{
  assert.equal(ids.length,1);
  if(prompt.startsWith('Propón una intervención'))return JSON.stringify({oportunidad:{fuente:1,cita:'Textiles del Norte',diagnostico:'Medidas por validar',accion:'Comparar medidas',impacto:'Errores',prueba:'Revisar lotes'}});
  if(prompt.startsWith('Diseña una intervención'))return '{"propuesta":"Registrar medidas","modulos_sugeridos":["Pedidos"],"ejemplo":{"registro":"Tela","inicial":"Abierto","accion":"Validar medidas","final":"Validado"}}';
  if([1,2,3,4,9].includes(ids[0]))return '{}';
  if(prompt.startsWith('Planifica'))return JSON.stringify({acciones:prompt.includes('"attempts":[]')?[{buscar:'Norte telas'}]:[]});
  if(prompt.startsWith('Verifica'))return verify;
  if(prompt.startsWith('Eres analista'))return JSON.stringify({oportunidad:{fuente:1,cita:'Textiles del Norte',diagnostico:'Medidas por validar',accion:'Comparar medidas',impacto:'Errores',prueba:'Revisar lotes'},hallazgos:[{fuente:1,cita:'Textiles del Norte',tema:'Telas',pregunta:'¿Cómo reciben un pedido de telas?'},{fuente:1,cita:'Texto falso que no figura en la web'}],hipotesis:['Privado fundador'],pendientes:['Capacidad']});
  calls++;
  return JSON.stringify({resumen_ejecutivo:'La revisión se repite.',procesos:[{nombre:'Medidas',friccion:'Doble captura',cita:'Repito medidas',hipotesis:'Falta un registro',intervencion:'Agrupar por pedido'}],preguntas_faltantes:prompt.includes('30 minutos')?[]:['¿Cuánto tarda?'],propuesta:'Registrar medidas',modulos_sugeridos:['Pedidos'],ejemplo:{registro:'Tela',inicial:'Abierto',accion:'Validar medidas',final:'Validado'}});
 };
 process.env.STUDIO_PASSWORD=randomUUID();
 mount(router,pool,tools,generate);
 router.use(require('../urus-core/studio-auth'));
 require('../urus-core/scan').mount(router,pool,tools);
 app.use(express.json());app.use('/v1/os-brain',router);
 app.use(express.static('public'));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
 const url='http://127.0.0.1:'+server.address().port;
 const request=async(path,token='',body,op=false)=>{
  const r=await fetch(url+'/v1/os-brain/'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json','x-world-invite':token,...(op?{'x-studio-password':process.env.STUDIO_PASSWORD}:{})},body:JSON.stringify(body)});
  return {...await r.json(),status:r.status};
 };
 return {url,db,request,count:()=>calls,close:async()=>{server.close();await db.close()}};
}
module.exports={fixture};
if(require.main===module)test('World: aislamiento, evidencia, control de coste y solicitud única',async t=>{
 try{require.resolve('@electric-sql/pglite')}catch{return t.skip('instala @electric-sql/pglite para pruebas SQL locales')}
 const f=await fixture();t.after(f.close);
 const {request:q}=f;
 assert.equal((await q('world/invite','',{})).status,401);
 const a=await q('world/invite','',{},true),b=await q('world/invite','',{},true);
 const turn=(action,revision,extra={},token=a.token)=>q('world/session',token,{action,revision,...extra});
 assert.equal((await turn('read',0,{},'a'.repeat(64))).status,403);
 assert.equal((await q('world/inbox',a.token)).status,401);
 assert.equal((await q('scans',a.token)).status,401);
 const first=await turn('identify',0,{text:'Norte',place:'PR'});
 assert.equal(first.state.sources.length,1);
 assert.equal((await turn('read',0,{},b.token)).state.name,undefined);
 assert.equal((await turn('request',1)).status,409);
 await turn('confirm',1,{source:0});
 const pair=await Promise.all([1,2].map(()=>turn('answer',2,{text:'Repito medidas'})));
 assert.equal(pair.filter(r=>r.status===200).length,1);assert.equal(f.count(),1);
 const r=await turn('answer',3,{text:'30 minutos'});
 assert.equal(r.state.step,'report');assert.equal(r.state.analysis.processes[0].cite,'Repito medidas');
 assert.equal((await turn('request',4)).state.step,'sent');
 assert.equal((await turn('request',4)).status,409);
 const scan=await q('scans/'+a.id,'',undefined,true);
 assert.equal(scan.doc.worldRequest,'yes');assert.equal(scan.doc.reviewed,undefined);
 assert.equal((await q('scans','',undefined,true)).items.length,1);
 await q('world/revoke','',{id:a.id},true);
 assert.equal((await turn('read',5)).status,403);
 await f.db.query("UPDATE os_world_invites SET expires=now()-interval '1 day'");
 assert.equal((await turn('read',0,{},b.token)).status,403);
});
if(require.main===module)test('Investigación antes de la reunión, privacidad y primera pregunta',async t=>{
 try{require.resolve('@electric-sql/pglite')}catch{return t.skip('requiere PGlite')}
 const f=await fixture();t.after(f.close);
 const q=f.request,prep=await q('world/invite','',{prepare:true,name:'Norte',host:'ana@example.org'},true);
 assert.equal(prep.report.findings.length,1);
 assert.ok(!JSON.stringify(prep.report).includes('ana@'));
 const path='world/research/'+prep.id;
 assert.equal((await q(path,prep.token)).status,401);
 assert.equal((await q(path,'',undefined,true)).report.hypotheses[0],'Privado fundador');
 const read=await q('world/session',prep.token,{action:'read'});
 assert.equal(read.state.step,'confirm');assert.ok(!JSON.stringify(read).includes('Privado fundador'));
 const confirmed=await q('world/session',prep.token,{action:'confirm',source:0,revision:0});
 assert.equal(confirmed.state.question,'¿Cómo reciben un pedido de telas?');
 const other=await q('world/invite','',{prepare:true,name:'Norte'},true);
 const fallback=await q('world/session',other.token,{action:'confirm',source:-1,revision:0});
 assert.equal(fallback.state.refs,'');assert.ok(!fallback.state.question.includes('telas'));
});
test('Sin fuente fiable no se inventa evidencia ni se genera diagnóstico',async()=>{
 const {domain,investigate}=require('../urus-core/world-research');
 assert.equal(domain('ana@empresa.pr'),'empresa.pr');assert.equal(domain('ana@gmail.com'),'');
 let calls=0;
 const r=await investigate({name:'Sastrería Azul',place:'PR',host:''},adapter(async()=>({results:[]})),p=>{if(p.startsWith('Eres analista'))calls++;return '{}'});
 assert.equal(r.sources.length,0);assert.equal(calls,0);
});
test('Descarta políticas y comprueba vigencia antes de asumir una promoción',async()=>{
 const {investigate}=require('../urus-core/world-research');
 const results=[{url:'https://norte.pr/es/legal/politica-de-cookies',content:'Cita para tu cocina'},{url:'https://norte.pr/tienda',content:'Ahorra un 10% en cocinas.'}];
 const r=await investigate({name:'Norte',place:'PR',host:'norte.pr'},adapter(async()=>({results})),async p=>p.startsWith('Verifica')?verify:JSON.stringify({hallazgos:[{fuente:1,tema:'Cocinas',cita:'Ahorra un 10% en cocinas.',pregunta:'¿Sigue vigente la promoción?'}]}));
 assert.equal(r.sources.length,1);assert.equal(r.sources[0].url,results[1].url);assert.match(r.findings[0].question,/Sigue vigente/);
});
test('Factory incorpora base adaptable sin sustituir el estilo propio',()=>{
 const {validate}=require('../services/brain-factory');
 const output=validate({title:'Ensayo',html:'<button>Listo</button>',css:'button{color:green}',js:'async function act(){await urus.load();await urus.save({},0)}'});
 assert.match(output.css,/min-height:44px/);assert.ok(output.css.endsWith('button{color:green}'));
 assert.equal(validate(output).css,output.css);
});
test('Amplía la búsqueda usando el nombre corregido y la dirección, sin convertir alianzas en propiedad',async()=>{
 const {investigate}=require('../urus-core/world-research');
 const queries=[];
 const tools=adapter(async({query})=>{
  queries.push(query);
  if(query.includes('Ana Montes'))return {results:[{url:'https://alianza.example/',title:'Ana Montes',content:'Ana Montes anunció una alianza con Taller Uno.'}]};
  return {results:[{url:'https://casas.example/',title:'Casa Norte Design – Inicio',content:'Ana Montes es fundadora de Casa Norte Design.',page:'Casa Norte Design pertenece a una red de distribución regional.'},{url:'https://prensa.example/',title:'Casa Norte Design',content:'Casa Norte Design anunció sus planes.'}]};
 });
 const r=await investigate({name:'Casa Norte Desing',place:'PR',host:''},tools,async p=>p.startsWith('Verifica')?verify:p.startsWith('Planifica')?JSON.stringify({acciones:[{buscar:'Ana Montes'}],direccion:{nombre:'Ana Montes',fuente:1,cita:'Ana Montes es fundadora de Casa Norte Design.'}}):JSON.stringify({vinculos:[{entidad:'Taller Uno',fuente:3,cita:'Ana Montes anunció una alianza con Taller Uno.',tipo:'propiedad'}]}));
 assert.equal(r.canonical,'Casa Norte Design');assert.equal(r.searches,2);assert.equal(r.domains,3);assert.equal(r.links[0].type,'por confirmar');
 assert.ok(queries.some(q=>q.includes('Ana Montes')));
});
if(require.main===module)test('Recupera una entrevista anterior con siete intentos fallidos al decir no lo sé',async t=>{
 try{require.resolve('@electric-sql/pglite')}catch{return t.skip('requiere PGlite')}
 const f=await fixture();t.after(f.close);
 const q=f.request,a=await q('world/invite','',{},true);
 const state={step:'talk',name:'Norte',place:'PR',question:'¿Qué tarea se repite?',sources:[],turns:[],events:[]};
 await f.db.query('UPDATE os_world_invites SET attempts=7,state=$1::jsonb WHERE id=$2',[JSON.stringify(state),a.id]);
 const next=await q('world/session',a.token,{action:'answer',revision:0,text:'No lo sé Averígualo tú'});
 assert.equal(next.status,200);assert.equal(next.state.question,'¿Cómo reciben un pedido de telas?');assert.equal(f.count(),0);
 assert.equal(next.state.step,'talk');assert.ok(!JSON.stringify(next).includes('Privado fundador'));
 const again=await q('world/session',a.token,{action:'answer',revision:1,text:'No sé'});
 assert.notEqual(again.state.question,next.state.question);
 assert.match(again.state.hint,/No encontré evidencia pública/);
 const done=await q('world/session',a.token,{action:'answer',revision:2,text:'Repito medidas. 30 minutos'});
 assert.equal(done.state.step,'report');assert.equal(f.count(),1);
});

if(require.main===module)test('Entrada abierta cerrada por defecto, cuotas atómicas y aislamiento entre canales',async t=>{
 const f=await fixture();t.after(f.close);
 const origin='https://test.example';
 delete process.env.WORLD_PUBLIC_ORIGIN;
 const send=async(path,data,token='',channel='open',site=origin)=>{
  const r=await fetch(f.url+'/v1/os-brain/world/'+path,{method:'POST',headers:{origin:site,'content-type':'application/json','x-world-invite':token,'x-world-channel':channel},body:JSON.stringify(data)});
  return {status:r.status,...await r.json().catch(()=>({}))};
 };
 const data={name:'Norte',person:'Sara',place:'PR'};
 assert.equal((await send('open',data)).status,404);
 process.env.WORLD_PUBLIC_ORIGIN=origin;process.env.WORLD_PUBLIC_SECRET=randomUUID();
 t.after(()=>{delete process.env.WORLD_PUBLIC_SECRET;delete process.env.WORLD_PUBLIC_ORIGIN});
 assert.equal((await send('open',data,'','open','https://other.example')).status,403);
 assert.equal((await send('open',{})).status,400);
 const batch=await Promise.all([1,2,3].map(i=>send('open',{...data,name:i===1?'Norte':'Norte '+i})));
 assert.deepEqual(batch.map(x=>x.status).sort(),[200,200,429]);
 const [a,b]=batch.filter(x=>x.token);
 assert.notEqual(a.token,b.token);
 const read={action:'read'};
 assert.equal((await send('session',read,a.token,'private')).status,403);
 const inv=await f.request('world/invite','',{},true);
 assert.equal((await send('session',read,inv.token)).status,403);
 const name=(await send('session',read,a.token)).state.name;
 const first=await send('session',{action:'identify',revision:0,text:name},a.token);
 assert.equal(first.state.step,'confirm');
 assert.match(first.state.events[0].label,/1 de 1/);
 assert.doesNotMatch(JSON.stringify(first),/Privado fundador|Sara|research|budgetVersion/);
 assert.equal((await send('session',read,b.token)).state.step,'start');
 assert.equal((await send('session',{action:'identify',revision:0,text:name},a.token)).status,409);
 assert.equal((await f.request('world/inbox',a.token)).status,401);
 await f.db.query("UPDATE os_world_invites SET attempts=5 WHERE state->>'publicEntry'='true'");
 assert.equal((await send('session',{action:'identify',revision:0,text:(await send('session',read,b.token)).state.name},b.token)).status,429);
 await f.db.query("UPDATE os_world_budget SET clients='{}',total=10");
 assert.equal((await send('open',data)).status,429);
 delete process.env.WORLD_PUBLIC_ORIGIN;
 assert.equal((await send('session',read,a.token)).status,403);
});
test('El pasaje de página respalda el cargo y las pistas indirectas quedan privadas',async()=>{
 const {investigate,attach,visible}=require('../urus-core/world-research');
 const queries=[],quote='Ana Montes es fundadora de Casa Norte.';
 const r=await investigate({name:'Casa Norte'}, adapter(async({query})=>{
  queries.push(query);
  return {results:query.includes('Ana Montes')?[{url:'https://grupo.example',title:'Ana Montes',content:'Ana Montes dirige Grupo Sur.'}]:[{url:'https://casa.example',title:'Casa Norte',content:'Inicio',page:quote},{url:'https://radio.example',title:'Casa Norte',content:'Casa Norte abre una tienda.'}]};
 }),async p=>p.startsWith('Verifica')?verify:p.startsWith('Planifica')?JSON.stringify({acciones:[{buscar:'Ana Montes'}],direccion:{nombre:'Ana Montes',fuente:1,cita:quote}}):JSON.stringify({hallazgos:[{tema:'Privado',fuente:3,cita:'Ana Montes dirige Grupo Sur.',pregunta:'¿Quién?'}]}));
 assert.equal(r.pages,1);assert.equal(r.lead.person,'Ana Montes');
 assert.equal(queries.filter(x=>x.includes('Ana Montes')).length,1);
 assert.equal(r.sources[2].indirect,true);
 const s={events:[]};attach(s,r);assert.doesNotMatch(JSON.stringify(visible(s)),/Grupo Sur|grupo.example|Privado/);
});
test('El control de ráfagas frena antes de acceder al motor',()=>{
 const limit=require('../urus-core/world-entry').throttle();
 let accepted=0,refused=0;
 const res={status(code){assert.equal(code,429);refused++;return this},set(){return this},json(){}};
 for(let i=0;i<91;i++)limit({},res,()=>accepted++);
 assert.equal(accepted,90);assert.equal(refused,1);
});

if(require.main===module)test('Recupera diez turnos sin cobrar, duplicar ni solicitar una construcción',async t=>{
 const f=await fixture();t.after(f.close);
 const q=f.request;
 const state={step:'talk',name:'Taller',turns:Array.from({length:10},(_,i)=>({question:'Pregunta '+i,answer:'Respuesta '+i})),events:[],budgetVersion:2};
 for(const actor of ['founder','visitor']){
  const {token,id}=await q('world/invite','',{},true);
  await f.db.query('UPDATE os_world_invites SET state=$1::jsonb,attempts=7 WHERE id=$2',[JSON.stringify(state),id]);
  const read=await q('world/session',token,{action:'read'});
  assert.equal(read.state.atLimit,true);
  const path='world/review/'+id;
  assert.equal((await q(path,token)).status,401);
  assert.equal((await q('world/file',token,{id,revision:0})).status,401);
  const op=await q(path,'',undefined,true);
  assert.equal(op.canFile,true);assert.equal(op.turns.length,10);
  const file=()=>q('world/file','',{id,revision:0},true);
  const review=()=>q('world/session',token,{action:'review',revision:0});
  assert.equal((await (actor==='founder'?file():review())).status,200);
  assert.equal((await file()).status,409);assert.equal((await review()).status,409);
  const {doc}=await q('scans/'+id,'',undefined,true);
  assert.match(doc.transcript,/Respuesta 9/);assert.equal(doc.worldReview,'yes');
  assert.equal(doc.worldRequest,undefined);assert.equal(doc.factoryRun,undefined);
 }
 assert.equal(f.count(),0);
});

if(require.main===module)test('Práctica autenticada, vista del cliente sin notas privadas y sin solicitudes',async t=>{
 const f=await fixture();t.after(f.close);
 const q=f.request,data={practice:true,name:'Norte',place:'PR',person:'Sara'};
 assert.equal((await q('world/invite','',data)).status,401);
 const {id,token}=await q('world/invite','',data,true);
 const turn=(action,revision,extra={})=>q('world/session',token,{action,revision,...extra});
 const first=await turn('identify',0,{text:'Norte'});
 assert.match(first.state.events[0].label,/1 de 1/);
 assert.equal(first.state.highlights[0].quote,'Textiles del Norte');
 await turn('confirm',1,{source:0,discovery:0});
 await turn('answer',2,{text:'Repito medidas. 30 minutos'});
 for(const action of ['review','request'])assert.equal((await turn(action,3)).status,403);
 assert.equal((await q('world/inbox','',undefined,true)).items.length,0);
 assert.equal((await q('scans','',undefined,true)).items.length,0);
 const other=await q('world/invite','',{prepare:true,name:'Norte'},true);
 const path='world/client-view/'+other.id;
 assert.equal((await q(path,token)).status,401);
 const r=await q(path,'',undefined,true);
 assert.equal(r.state.highlights.length,1);assert.doesNotMatch(JSON.stringify(r),/Privado fundador|hipotesis|hypotheses|turns|lead/);
});
test('Plan adaptativo sigue enlaces de Core, contrasta el PDF y descarta propuesta rechazada',async()=>{
 const {investigate,attach,visible}=require('../urus-core/world-research');
 const trace=[],roles=new Set();
 const tools={run:async(kind,input)=>{
  trace.push(kind);
  if(kind==='web_search')return {ok:true,data:{results:[{title:'Bosque Norte',url:'https://bosque.example/',content:'Bosque Norte publica informes.'}]}};
  if(kind==='web_scrape')return {ok:true,data:{text:'Bosque Norte',links:[{url:'https://bosque.example/informe.pdf',text:'Bosque Norte'}]}};
  assert.equal(input.url,'https://bosque.example/informe.pdf');
  return {ok:true,data:{text:'Bosque Norte produce semillas.'}};
 }};
 let k=0;
 const generate=async(p,n,ids)=>{
  assert.equal(ids.length,1);ids.forEach(id=>roles.add(id));
  if(p.startsWith('Planifica'))return JSON.stringify({acciones:[[{leer:1},{leer:999}],[{documento:2}],[]][k++]});
  if(p.startsWith('Verifica'))return JSON.stringify({validos:['H1'],viable:false});
  const proof={fuente:2,cita:'Bosque Norte produce semillas.'};
  return JSON.stringify({hallazgos:[{...proof,tema:'Cultivo',pregunta:'¿Cómo validan los lotes?'}],oportunidad:{...proof,accion:'No mostrar',impacto:'x',diagnostico:'y',prueba:'z'}});
 };
 const r=await investigate({name:'Bosque Norte'},tools,generate);
 assert.deepEqual(trace,['web_search','web_scrape','pdf_extract']);
 assert.equal(roles.size,9);assert.equal(r.findings.length,1);assert.equal(r.opportunity,undefined);
 const s={events:[]};attach(s,r);assert.doesNotMatch(JSON.stringify(visible(s)),/No mostrar|archive|trace|profiles/);
});
test('Un JSON parcial se recupera con las fuentes ya disponibles y sin consultas adicionales',async()=>{
 const {investigate}=require('../urus-core/world-research');
 let calls=0,search=0;
 const r=await investigate({name:'Bosque Norte'},adapter(async()=>{
  search++;return {results:[{title:'Bosque Norte',url:'https://bosque.example',content:'Bosque Norte vende plantas.'}]};
 }),async p=>{
  if(p.startsWith('Planifica'))return '{"acciones":[]}';
  if(p.startsWith('Verifica'))return verify;
  if(!p.startsWith('Eres analista'))return '{}';
  calls++;
  return calls===1?'{"hallazgos":':JSON.stringify({hallazgos:[{fuente:1,tema:'Plantas',cita:'Bosque Norte vende plantas.',pregunta:'¿Qué cultivan?'}]});
 });
 assert.equal(search,1);assert.equal(calls,2);assert.equal(r.findings.length,1);
 assert.equal(r.trace.find(t=>t.stage==='diagnóstico').reason,'JSON');
});

test('No asigna a la empresa el ejecutivo de otra organización aunque el modelo lo proponga',async()=>{
 const {investigate}=require('../urus-core/world-research');
 const cita='Ana López es presidenta de Grupo Sur.';
 const r=await investigate({name:'Bosque Norte'},adapter(async()=>({results:[{title:'Bosque Norte',url:'https://bosque.example',content:cita}]})),async p=>{
  if(p.startsWith('Planifica'))return JSON.stringify({acciones:[],direccion:{nombre:'Ana López',fuente:1,cita}});
  return p.startsWith('Verifica')?verify:'{"hallazgos":[]}';
 });
 assert.equal(r.lead,undefined);
});

test('La prescripción solicitada se contrasta sin atribuir una carencia a quien pregunta',async()=>{
 const seen=[];
 const a=await require('../urus-core/scan-factory').analyze({dialogue:'No lo sé',transcript:'No lo sé',prescribe:true},async(_,n,ids)=>{
  seen.push(ids);
  return JSON.stringify({
   5:{resumen_ejecutivo:'No hay medición',procesos:[{nombre:'Entrega',cita:'No lo sé',friccion:'No miden'}]},
   6:{propuesta:'Medir entregas'},
   8:{resumen:'Medición por confirmar',propuesta:'Revisar primero las mediciones disponibles',procesos:[{riesgo:'Cobertura por comprobar',hipotesis:'Podrían faltar datos',cita:''}]}
  }[ids[0]]);
 });
 assert.deepEqual(seen,[[5],[6],[8]]);
 assert.equal(a.processes[0].cite,'');
 assert.equal(a.summary,'Medición por confirmar');
 assert.match(a.scope,/disponibles/);
});
