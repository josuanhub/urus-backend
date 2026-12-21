'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {apply,select,runJob}=require('../services/studio-engineering');
const {allowed,git,sensitive}=require('../services/studio-git');
const {check,isolated}=require('../services/studio-checks');
const path='services/suma.js';
const source={[path]:'function sumar(a,b){return a-b}'};
const cases=[{path,fn:'sumar',args:[2,3],expected:5}];
const answer=after=>JSON.stringify({plan:'Suma',edits:[{path,before:'a-b',after}],cases});
const repo={catalog:async()=>({sha:'a'.repeat(40),files:[path],occupied:[path]}),read:async()=>source[path]};
test('limita alcance y detecta material sensible',()=>{
 for(const s of ['.env','server.js','services/../server.js','services/studio-git.js','routes/auth.js','public/%2f/a.js','public/.env.js','package.json'])assert.equal(allowed(s),false);
 assert(sensitive('const apiKey="test-fake-key"'));
 assert.deepEqual(select([path,'public/demo.html'],'Revisar suma'),[path]);
});
test('rechaza anclas ambiguas y rutas ajenas',()=>{
 for(const edit of [{path,before:'a',after:'nuevo'},{path:'public/a.js',before:'a-b',after:'x'},{path,before:'no existe',after:'otro'}])assert.throws(()=>apply(source,[edit],''));
});
test('creación explícita y aplicación exacta',()=>{
 const p='public/demo.html';
 assert.throws(()=>apply({[p]:''},[{path:p,before:'',after:'<p>ok</p>'}],''));
 assert.equal(apply({[p]:''},[{path:p,before:'',after:'<p>ok</p>'}],p).files[p],'<p>ok</p>');
});
test('QuickJS no tiene objetos del servidor y detiene bucles',async()=>{
 await isolated("typeof process==='undefined'&&typeof require==='undefined'&&typeof fetch==='undefined'");
 await assert.rejects(isolated("while(true){}"));
 await assert.rejects(check(source,cases));
});
test('corrige en el segundo intento y conserva los casos',async()=>{
 const events=[];let count=0;
 const result=await runJob({repo,input:{goal:'suma',paths:[path],limit:2},event:async(...a)=>events.push(a),guard:async()=>{},generate:async()=>++count===1?answer('a*b'):answer('a+b')});
 assert.equal(count,2);assert.equal(result.files[path],'function sumar(a,b){return a+b}');assert(events.some(e=>e[1]==='Bloqueo'));
});
test('límite y cancelación',async()=>{
 let calls=0;
 const opts={repo,input:{goal:'suma',paths:[],limit:3},event:async()=>{},guard:async()=>{},generate:async()=>{calls++;return '{}'}};
 await assert.rejects(runJob(opts));assert.equal(calls,3);
 await assert.rejects(runJob({...opts,guard:async()=>{throw Error('cancel')}}));assert.equal(calls,3);
});
test('GitHub solo crea referencias de revisión tras verificar la base',async()=>{
 const calls=[],api=git({GITHUB_USERNAME:'owner',GITHUB_TOKEN:'fake'},async(url,opts)=>{
  calls.push([url,opts.method,opts.body]);return {ok:true,json:async()=>url.endsWith('git/refs')?{ref:JSON.parse(opts.body).ref,object:{sha:'created'}}:({object:{sha:'base'},tree:{sha:'tree'},sha:'created'})}
 });
 await assert.rejects(api.commit({base:'old'}));assert(!calls.some(c=>c[1]==='POST'));
 await api.commit({base:'base',files:source,id:'demo'});
 assert.equal(JSON.parse(calls.at(-1)[2]).ref,'refs/heads/studio/revision-demo');assert.equal(calls.filter(c=>c[1]==='POST').length,3);
});
test('Jarvis prioriza el controlador y la decisión; el ejemplo nuevo no arrastra archivos',async()=>{
 const files=['public/jarvis/index.html','routes/jarvis-panels.js','routes/controllers/jarvis.controller.js','routes/decision.routes.js','routes/jarvis.routes.js'];
 assert.deepEqual(select(files,'jarvis no responde whatsapp').slice(0,2),files.slice(2,4));
 const result=await runJob({repo:{catalog:async()=>({files,occupied:[],sha:'test'}),read:async()=>assert.fail()},input:{mode:'edit',paths:[],limit:1,create:path,goal:'jarvis'},generate:async()=>JSON.stringify({plan:'crear',edits:[{path,before:'',after:'function sumar(a,b){return a+b}'}],cases}),event:async()=>{},guard:async()=>{}});
 assert.equal(result.create,path)
});
test('diagnosticar no invoca un modelo ni entrega archivos para commit',async()=>{
 const r=await runJob({repo,input:{goal:'suma',mode:'diagnose',paths:[path],limit:1},event:async()=>{},guard:async()=>{},generate:()=>assert.fail()});
 assert(r.report);assert(!r.files);
});
test('los ajustes conservan el cambio original y verifican la nueva versión',async()=>{
 const opts={repo,input:{goal:'suma',paths:[path],limit:1},event:async()=>{},guard:async()=>{},generate:async()=>answer('a+b')};
 const proposal=await runJob(opts);
 const result=await runJob({...opts,input:{...opts.input,previous:{id:'prev',goal:'suma',proposal}},generate:async()=>JSON.stringify({plan:'ajuste',edits:[{path,before:'a+b',after:'(a+b)'}],cases})});
 assert.equal(result.diff.length,2);assert.equal(result.previous,'prev');assert.match(result.files[path],/return \(a\+b\)/)
});
test('el fallo del proveedor no filtra la instrucción o la clave',async()=>{
 await assert.rejects(runJob({repo,input:{goal:'suma',paths:[path],limit:1},event:async()=>{},guard:async()=>{},generate:async()=>{throw Error('429 DATO_PRIVADO')}}),e=>e.message.includes('Límite')&&!e.message.includes('DATO_PRIVADO'))
});
test('inventario coteja hashes, separa omisiones y resuelve dependencias',async()=>{
 const atlas=require('../services/studio-atlas'),fs=require('node:fs'),crypto=require('node:crypto');
 const inventory=['services/studio-atlas.js','services/studio-engineering.js'].map(path=>{
  const buf=fs.readFileSync(require('node:path').resolve(__dirname,'..',path));
  return {path,size:buf.length,mode:'100644',sha:crypto.createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex')};
 });
 inventory.push({path:'.env',mode:'100644'},{path:'services/studio-git.js',mode:'100644',size:1,sha:'bad'});
 const data=await atlas.cache({})(false,{sha:'abcd',inventory,files:[]});
 assert.equal(data.files.length,2);assert.equal(data.skipped.length,2);
 assert(data.links.some(([a,b])=>a.endsWith('engineering.js')&&b.endsWith('atlas.js')));
 assert.match(atlas.facts(data,'arquitectura').plan,/4 archivos inventariados/);
});
test('Railway separa fuentes y descarta texto y credenciales',async()=>{
 const {read}=require('../services/studio-observability');
 const env={RAILWAY_DEPLOYMENT_ID:'test',STUDIO_RAILWAY_PROJECT_TOKEN:'testkey'};
 const r=await read(env,async(url,o)=>{assert.equal(o.headers['Project-Access-Token'],'testkey');return {ok:true,json:async()=>({data:{deploymentLogs:[{message:'ETIMEDOUT secreto'},{message:'texto privado'}]}})}});
 assert.equal(r.events.length,1);assert.doesNotMatch(JSON.stringify(r),/secreto|privado|testkey/);
 assert.match((await read({})).origin,/local/);
});
test('Studio relee el HTML real en bloques literales y verifica dos archivos',async()=>{
 const fs=require('node:fs'),html='public/studio/index.html',js='public/studio/engineering.js';
 const files=[html,js],data=Object.fromEntries(files.map(f=>[f,fs.readFileSync(require('node:path').resolve(__dirname,'..',f),'utf8')]));
 let calls=0;const events=[];
 const result=await runJob({repo:{catalog:async()=>({files,sha:'a'.repeat(40)}),read:async p=>data[p]},input:{goal:'Mejora la interfaz de Studio',paths:[],limit:2},event:async(...e)=>events.push(e),guard:async()=>{},generate:async prompt=>{
  calls++;
  const {context}=JSON.parse(prompt.slice(prompt.indexOf('{"goal":')));
  for(const f of files)for(const b of context[f].blocks)assert.equal(b.code,data[f].split('\n').slice(b.first-1,b.last).join('\n'));
  if(calls===1)return JSON.stringify({read:{path:html,line:807}});
  assert(context[html].blocks.some(b=>b.code.includes('engineeringOpen')));
  return JSON.stringify({plan:'Ajustar etiquetas',edits:[{path:html,before:'◎ Herramientas',after:'◎ Herramientas de desarrollo'},{path:js,before:'Abrir versión anterior',after:'Ver versión previa'}],cases:[{path:html,contains:'◎ Herramientas de desarrollo'},{path:js,contains:'Ver versión previa'}]});
 }});
 assert.equal(calls,2);assert.equal(result.diff.length,2);assert(events.some(e=>e[1]==='Relectura'));
});
test('explicación con IA sin parche ni segunda consulta',async()=>{
 let calls=0;
 const r=await runJob({repo,input:{goal:'explica suma',paths:[path],limit:2,mode:'explain'},guard:async()=>{},event:async()=>{},generate:async p=>{calls++;assert(p.includes('a-b'));return 'La función resta.'}});
 assert.equal(calls,1);assert(r.report);assert(!r.files);
});
test('un pedido de lectura no permite abrir archivos fuera del alcance',async()=>{
 let calls=0;
 await assert.rejects(runJob({repo,input:{goal:'suma',paths:[path],limit:2},guard:async()=>{},event:async()=>{},generate:async()=>{calls++;return '{"read":{"path":".env","line":1}}'}}));
 assert.equal(calls,1)
});
test('rechaza IDs realmente duplicados y scripts rotos',async()=>{
 await assert.rejects(check({'public/a.html':'<p id="a"></p><div id="a"></div>'}),/duplicado/);
 await assert.rejects(check({'public/a.html':'<script>function a(</script>'}),/Sintaxis/);
});
test('DeepSeek recupera una respuesta truncada con contexto reducido',async()=>{
 let calls=0;const events=[];
 const out=await runJob({repo,input:{goal:'explica suma',paths:[path],limit:2,mode:'explain'},guard:async()=>{},event:async(...e)=>events.push(e),generate:async prompt=>{
  if(++calls===1)throw Error('length');
  assert(prompt.includes('a-b'));return 'Análisis'
 }});
 assert.equal(calls,2);assert.equal(out.plan,'Análisis');assert(!events.some(e=>e[1]==='Plan'))
});
test('sin saldo conserva evidencia y evita reintentar',async()=>{
 let calls=0;
 const out=await runJob({repo,input:{goal:'explica suma',paths:[path],limit:2,mode:'explain'},guard:async()=>{},event:async()=>{},generate:async()=>{calls++;throw Error('402 secreto')}});
 assert.equal(calls,1);assert(out.localOnly);assert.match(out.plan,/Saldo/);assert(!out.plan.includes('secreto'));
});
test('chat de texto valida entrada y no envía adjuntos',async()=>{
 const {chatText}=require('../services/studio-engineering');
 await assert.rejects(chatText(assert.fail,''));
 const out=await chatText(async prompt=>{assert(!prompt.includes('foto'));return 'Hola'},'Saludos',[{role:'user',content:['foto']}]);
 assert.equal(out.reply,'Hola');
});
test('registra proveedor y rechaza una propuesta de varios archivos sin pruebas para cada uno',async()=>{
 const events=[],second='services/otra.js';
 const files=[path,second];
 await assert.rejects(runJob({repo:{catalog:async()=>({files,sha:'test'}),read:async()=>source[path]},input:{provider:'original',goal:'sumar',paths:files,limit:1},guard:async()=>{},event:async(...e)=>events.push(e),generate:async()=>JSON.stringify({plan:'suma',edits:files.map(f=>({path:f,before:'a-b',after:'a+b'})),cases})}),/cada archivo/);
 assert(events.some(e=>e[1]==='Modelo'&&e[2].includes('Anthropic')))
});
const traceGoal='Mejora tu sistema de trazabilidad. Primero inspecciona las capacidades existentes de RUN, GOVERN, REPLAY y AUDIT. Identifica qué está implementado y qué falta. Reutiliza todo lo existente, evita duplicar componentes y prepara una propuesta de código para completar las capacidades pendientes. Ejecuta las pruebas disponibles y explícame el resultado en lenguaje sencillo. No publiques nada sin mi aprobación.';
const auditPath='public/studio/engineering.js';
function trial(generate,limit=4,goal=traceGoal){
 return runJob({repo:{catalog:async()=>({files:[auditPath],sha:'a'.repeat(40)}),read:async()=>'function log(events){return events}'},input:{verifyGoal:true,goal,mode:'edit',paths:[],limit},event:async()=>{},guard:async()=>{},generate})
}
const patch=after=>JSON.stringify({plan:'Trazabilidad',edits:[{path:auditPath,before:'return events',after}],cases:[{path:auditPath,contains:after}]});
test('la orden completa prioriza Studio y descarta una respuesta copiada sin consultar IA',async()=>{
 assert.equal(select(['public/home/index.html',auditPath],traceGoal)[0],auditPath);
 await assert.rejects(trial(assert.fail,4,'Puedo inventariar la rama de pruebas.'),/ambigua/);
});
test('bloquea un cambio del micrófono aunque tenga una prueba válida',async()=>{
 let n=0;await assert.rejects(trial(async()=>{n++;return patch('return microphone.start()')},2),/ajeno/);
 assert.equal(n,1);
});
test('corrige una desviación y exige una segunda revisión antes de presentar',async()=>{
 let calls=0;
 const out=await trial(async(prompt,max,roles)=>{
  calls++;
  if(calls%2===0){assert.deepEqual(roles,[8,9]);assert(prompt.includes(traceGoal));return JSON.stringify({ok:calls===4,reason:calls===2?'No registra la hora':'Registra la hora'})}
  assert(roles.includes(9));assert(!roles.includes(4));
  if(calls===3)assert(prompt.includes('No registra la hora'));
  return patch(calls===1?'return events.slice()':'return events.map(e=>({...e,at:Date.now()}))')
 });
 assert.equal(calls,4);assert.equal(out.rationale,'Registra la hora');assert.equal(out.objective,traceGoal);
});
test('sin veredicto válido no permite aprobar ni supera el presupuesto',async()=>{
 let calls=0;await assert.rejects(trial(async()=>++calls===1?patch('return events.slice()'):'{}',2),/revisión válida/);assert.equal(calls,2)
});
test('la auditoría recibe todo el motor protegido y el resumen editable',async()=>{
 const {engine,timeline}=require('../services/studio-runner'),{readable}=require('../services/studio-git');
 const files=[timeline,auditPath],paths=[engine,...files],fs=require('node:fs');
 const read=path=>fs.readFileSync(require('node:path').resolve(__dirname,'..',path),'utf8');
 assert(readable(engine)&&!allowed(engine)&&allowed(timeline));
 for(const p of ['.env','server.js','../services/a.js','secrets/config.js','credentials.json'])assert(!readable(p));
 assert.throws(()=>apply({[engine]:read(engine)},[{path:engine,before:'runJob',after:'other'}],''));
 let seen=false;
 const result=await runJob({repo:{catalog:async()=>({files,readable:paths,sha:'abc'}),read},input:{paths:[],limit:2,goal:traceGoal,mode:'edit',verifyGoal:true},guard:async()=>{},event:async()=>{},generate:async prompt=>{
  const p=JSON.parse(prompt.slice(prompt.indexOf('{"goal":')));
  seen=p.readOnly.includes(engine)&&p.context[engine].blocks[0].code===read(engine)&&!!p.context[timeline];
  return '{"diagnosis":"verificado"}'
 }});
 assert(seen&&result.report)
});
test('ejecutor de pruebas acepta únicamente tareas conocidas y detecta regresiones',async()=>{
 const runner=require('../services/studio-runner');
 assert.equal((await runner.run('trazabilidad')).length,4);
 assert((await runner.run('sintaxis')).length>=4);
 await assert.rejects(runner.run('comando libre'));
 await assert.rejects(runner.verify({[runner.timeline]:'module.exports={summarize:()=>({})}'}));
});
test('la estrategia no obtiene herramientas ni puede cambiar la aprobación',async()=>{
 const g=require('../services/studio-governance');
 const inputs={goal:'trazabilidad',attempt:1,trace:true,design:false};
 for(const key of ['process','require','fetch']){
  await assert.rejects(g.decide(inputs,'module.exports.plan=()=>'+key+'.env'))
 }
 await assert.rejects(g.decide(inputs,'module.exports.plan=()=>({roles:[2],focus:"prueba",repair:"",checks:[],approved:true})'));
 for(const name of ['governance','git','engineering','checks','runner','observability']){
  const p='services/studio-'+name+'.js';
  assert.equal(allowed(p),false);
  assert.throws(()=>g.authorize({rationale:'ok',checks:['ok'],files:{[p]:'x'}}));
 }
 assert(allowed(g.strategy))
});
test('la clasificación conserva los campos protegidos y los eventos anteriores',async()=>{
 const g=require('../services/studio-governance');
 const old={seq:9,action:'Aprobado',at:'2026',role:'09',note:'huella'};
 assert.deepEqual(g.unpack(old),old);
 const row=g.unpack({...old,note:await g.encode('09','Aprobado',old.note)});
 assert.equal(row.annotation.phase,'GOVERN');assert(row.annotation.reason.includes('autorización'));
 delete row.annotation;assert.deepEqual(row,old);
 await assert.rejects(g.annotations('module.exports.describe=()=>({phase:"GOVERN",reason:"ok",role:"09"})'));
});
test('Studio prepara un cambio en el emisor editable, comprueba la propuesta y no guarda en GitHub',async()=>{
 const g=require('../services/studio-governance'),r=require('../services/studio-runner');
 const files=[g.strategy,r.timeline,auditPath],readable=[r.engine,...files];
 const repo={inventorySupported:true,catalog:async()=>({files,readable,sha:'abc'}),commit:assert.fail,read:p=>require('node:fs').readFileSync(require('node:path').resolve(__dirname,'..',p),'utf8')};
 const after="Inicio:'Registrar el objetivo del evento y su presupuesto.',";
 let calls=0;
 const result=await runJob({repo,input:{goal:traceGoal,paths:[],limit:2,mode:'edit',verifyGoal:true},event:async()=>{},guard:async()=>{},generate:async prompt=>{
  if(++calls===2)return JSON.stringify({ok:true,reason:'Clasifica el inicio del evento.'});
  const ctx=JSON.parse(prompt.slice(prompt.indexOf('{"goal":')));
  assert(ctx.readOnly.includes(r.engine)&&!ctx.readOnly.includes(g.strategy));
  assert(ctx.context[g.strategy].blocks[0].code.includes('function describe'));
  return JSON.stringify({plan:'Completar el registro de inicio',edits:[{path:g.strategy,before:"Inicio:'Conservar el límite de consultas del encargo.',",after}],cases:[{path:g.strategy,contains:after}]})
 }});
 assert(result.hash&&result.checks.some(t=>t.includes('clasificación')));assert.equal(calls,2);
});
const {coordinate}=require('../services/studio-dialog');
const {orchestrate}=require('../services/studio-engineering');
const compound='URUS, inspecciona tu nueva arquitectura de ingeniería y gobernanza. Identifica una mejora concreta que aumente tu autonomía utilizando tus componentes editables. Impleméntala en una propuesta, ejecuta las pruebas y explícame qué mejorarías y por qué. Espera mi aprobación antes de guardar.';
test('profundiza conserva el inventario y permanece en solo lectura',async()=>{
 const prior={objective:'Audita el repositorio de Studio',turns:[{role:'assistant',content:'Revisé 149 archivos'}]};
 const d=await coordinate({goal:'profundiza',prior,guard:async()=>{},event:async()=>{},generate:async p=>{assert(p.includes('149 archivos'));return '{"action":"edit","subject":"Studio"}'}});
 assert.equal(d.action,'explain');assert(d.goal.includes(prior.objective));assert(d.goal.includes('149 archivos'))
});
test('una aclaración vacía no genera consultas y una aprobación textual no es una herramienta',async()=>{
 const common={guard:async()=>{},event:async()=>{}};
 assert.equal((await coordinate({...common,goal:'Profundiza.',generate:assert.fail})).action,'clarify');
 assert.equal((await coordinate({...common,goal:'Aprueba',generate:async()=>'{"action":"approve"}'})).action,'clarify');
 assert.equal((await coordinate({...common,goal:'No modifiques nada',generate:async()=>'{"action":"edit"}'})).action,'explain')
});
test('instrucción compuesta recorre inspección, pruebas, propuesta y revisión en un encargo',async()=>{
 const events=[];let calls=0;
 const out=await orchestrate({repo:{catalog:async()=>({files:[auditPath],sha:'abc'}),read:async()=>'function log(events){return events}',commit:assert.fail},input:{mode:'auto',goal:compound,limit:3,verifyGoal:true,paths:[]},guard:async()=>{},event:async(...e)=>events.push(e),generate:async p=>{
  calls++;assert(p.includes(compound));
  if(calls===1)return '{"action":"edit","subject":"trazabilidad de Studio","tests":true}';
  if(calls===2)return patch('return events.map(e=>({...e,at:Date.now()}))');
  return '{"ok":true,"reason":"Registra hora"}'
 }});
 assert.equal(calls,3);assert(out.hash);for(const label of ['Coordinación','Pruebas','Inspección','Resultado','Coherencia validada'])assert(events.some(e=>e[1]===label))
});
test('cinco consultas cubren coordinación y una corrección revisada sin aprobar',async()=>{
 let n=0;
 const out=await orchestrate({repo:{catalog:async()=>({files:[auditPath],sha:'abc'}),read:async()=>'function log(events){return events}',commit:assert.fail},input:{mode:'auto',goal:compound,limit:5,verifyGoal:true,paths:[]},guard:async()=>{},event:async()=>{},generate:async p=>{
  n++;
  if(n===1)return '{"action":"edit","subject":"Studio"}';
  if(n===3||n===5)return JSON.stringify({ok:n===5,reason:n===3?'No conserva la hora':'Incluye la hora'});
  if(n===4)assert(p.includes('No conserva la hora'));
  return patch(n===2?'return events.slice()':'return events.map(e=>({...e,at:Date.now()}))')
 }});
 assert.equal(n,5);assert.equal(out.rationale,'Incluye la hora');
});
test('Studio acredita sus capacidades con una lectura real del adaptador o informa el fallo',async()=>{
 for(const fail of [true,false]){
  const out=await orchestrate({input:{goal:'Dime cuáles son tus capacidades',mode:'auto'},guard:async()=>{},event:async()=>{},repo:{catalog:async()=>({sha:'abcdef01234',files:[],readable:['services/studio-timeline.js']}),read:async()=>{if(fail)throw Error();return 'source'}},generate:async(p,n,ids)=>{assert.deepEqual(ids,[]);return '{"action":"capabilities"}'}});
  assert.match(out.plan,fail?/No pude completar/:/abcdef012/);
 }
});
test('Auditoría general y Business Scan incluyen navegación, fuentes y revisión',async()=>{
 const atlas=require('../services/studio-atlas');
 const files=['public/brain/index.html','public/brain/app.js','urus-core/routes.js','services/brain-factory.js','urus-core/master.js','urus-core/scan.js','public/brain/scan.js','public/studio/index.html'];
 const index={sha:'abc',files:files.map(p=>atlas.indexFile(p,'\nfunction businessScan(){}')),editable:files,total:files.length,links:[],skipped:[],unresolved:[]};
 for(const scope of ['repository','feature']){
 const out=await orchestrate({input:{mode:'auto',goal:scope==='feature'?'Investiga Business Scan sin modificar código':'Audita el repositorio de URUS. No modifiques nada.',paths:[],limit:4,atlas:async()=>index},guard:async()=>{},event:async()=>{},repo:{catalog:async()=>({sha:'abc',files,readable:files}),read:async()=>'\nfunction businessScan(){}'},generate:async p=>p.startsWith('COORDINAR')?JSON.stringify({action:'explain',scope,terms:['scan']}):'Informe'});
 assert(out.sources.includes('public/brain/index.html:L2'));assert(out.sources.includes('urus-core/routes.js:L2'));assert(out.sources.includes(scope==='feature'?'urus-core/scan.js:L2':'services/brain-factory.js:L2'));assert.equal(out.base,'abc');
 }
});
test('una auditoría global explícita de solo lectura conserva su alcance aunque el modelo lo reduzca',async()=>{
 const goal='Audita el repositorio de URUS. Explícame su arquitectura, sus componentes principales, las dependencias entre ellos y qué problemas de integración encuentras. No modifiques nada.';
 const d=await coordinate({goal,guard:async()=>{},event:async()=>{},generate:async()=>'{"action":"edit","scope":"feature","terms":["studio"]}'});
 assert.equal(d.action,'explain');assert.equal(d.scope,'repository');assert.deepEqual(d.terms,[]);
});
test('una relectura conserva la cadena HTTP indirecta aunque el modelo agote el primer intento',async()=>{
 const fs=require('node:fs'),paths=['public/brain/scan.js','public/brain/app.js','urus-core/scan.js','urus-core/routes.js'];
 const repo={catalog:async()=>({files:paths,sha:'abc'}),read:async p=>fs.readFileSync(p,'utf8')};
 const attempts=[];
 await runJob({repo,input:{goal:'Investiga el recorrido de Business Scan',terms:['scan','business'],paths,limit:2,mode:'explain'},guard:async()=>{},event:async()=>{},generate:async p=>{
  attempts.push(p);if(attempts.length===1)throw Error('length');return 'Informe';
 }});
 assert.equal(attempts.length,2);
 for(const p of attempts){
  const facts=JSON.parse(p.slice(p.indexOf('{"goal"')));
  for(const part of ["api('/scans'+path","call('/research'","fetch(API + path","API = '/v1/os-brain'","onclick=businessScan.open","require('./scan').mount","router.post('/scans/research'","tools.IMPL.web_search","call('')"])
   assert(facts.calls.some(l=>l.includes(part)),part);
 }
 assert(attempts[1].length<attempts[0].length);
});
test('separa el límite de producción de una prohibición general',async()=>{
 const classify=async suffix=>(await coordinate({goal:'Prepara una propuesta de código. '+suffix,guard:async()=>{},event:async()=>{},generate:async()=>'{"action":"edit"}'})).action;
 for(const s of ['No modifiques producción ni publiques automáticamente.','Sin modificar producción.'])assert.equal(await classify(s),'edit');
 for(const s of ['No modifiques producción ni el código','No modifiques nada.','Solo lectura. No modifiques producción.'])assert.equal(await classify(s),'explain');
});
test('Studio recupera anclas inválidas con líneas visibles y revisa el borrador',async()=>{
 const fs=require('node:fs'),html='public/studio/index.html',js='public/studio/engineering.js';
 const files=[html,js,'services/studio-engineering.js','services/studio-live.js'];
 let calls=0;
 const result=await runJob({getProof:()=>({commit:'stale'}),repo:{catalog:async()=>({files,sha:'abc'}),read:async p=>fs.readFileSync(p,'utf8')},input:{goal:'Implementa indicador de entorno en URUS Studio. Conserva el diseño y la gobernanza. No modifiques producción ni publiques automáticamente.',mode:'edit',paths:[],limit:4,verifyGoal:true},guard:async()=>{},event:async()=>{},generate:async prompt=>{
  calls++;
  if(prompt.startsWith('REVISIÓN')){
   const dep=JSON.parse(prompt.slice(prompt.indexOf('{"objective":'))).dependencies;
   assert.equal(dep.startup,null);
   assert.ok(dep.sources.some(x=>x.code.includes("app.get('/studio-live-health'")));
   assert.ok(dep.sources.some(x=>x.code.includes('railway:{environment')));
   return '{"ok":true,"reason":"Revisión de prueba"}';}
  const data=JSON.parse(prompt.split('\n').at(-1));
  const point=data.insertionPoints.find(x=>x.path===html&&x.anchor.includes('id="topbar-right"'));
  assert.ok(point);assert.ok(data.insertionPoints.some(x=>x.path===js&&x.anchor.includes('status.railway')));
  const insert='<span id="deployment-test"></span>';
  const edit={path:html,line:point.line,side:'after',insert};
  if(calls===1)edit.line=-1;
  if(calls===2){assert.match(data.failure,/Ancla/);return JSON.stringify({plan:'prueba',edits:[{path:html,before:'missing-fragment-abc',after:insert}]})}
  if(calls===3)assert.match(data.failure,/Ancla .*index.html/);
  return JSON.stringify({plan:'prueba',edits:[edit],cases:[{path:html,contains:insert}]});
 }});
 assert.equal(calls,4);assert.ok(result.files[html].includes('id="topbar-right">\n<span id="deployment-test">'));assert.ok(result.hash);
});
test('distingue rama GitHub y despliegue incluso cuando coinciden los primeros nueve caracteres',()=>{
 const {versionInfo}=require('../services/studio-engineering');
 const sha='a'.repeat(40),other=sha.slice(0,39)+'b';
 const v=versionInfo(sha,other);
 assert.equal(v.workBranch,require('../services/studio-git').BASE);
 assert.equal(v.head,sha);assert.equal(v.deployedCommit,other);
 assert.equal(v.matches,false);assert.equal(versionInfo(sha,sha).matches,true);
 for(const missing of [undefined,null,'',sha.slice(0,9),'invalid']){
  assert.equal(versionInfo(missing,sha).matches,null);
  assert.equal(versionInfo(sha,missing).matches,null);
 }
});
test('localiza un botón por su etiqueta sin seleccionar archivo ni mencionar Studio',async()=>{
 const html='public/studio/index.html',files=['public/brain/index.html',html,'public/studio/engineering.js'];
 const goal='Cambia el nombre del botón «Limpiar» por «Limpiar conversación». Conserva su funcionamiento y diseño. Ejecuta las comprobaciones disponibles y presenta el cambio para mi aprobación. No publiques automáticamente.';
 assert.equal(select(files,goal)[0],html);
 assert.equal(select(files,'Renombra el botón "Herramientas"')[0],html);
 assert.ok(!select(files,goal+' En Brain.').includes(html));
 const before='onclick="clearChat()">Limpiar</button>',after=before.replace('Limpiar','Limpiar conversación');
 // Reproduce la revisión anterior al cambio con el botón original.
 const fixture='<main>'+('<!-- contexto -->\n'.repeat(1500))+'<button class="top-btn" '+before+'</main>';
 const result=await runJob({repo:{catalog:async()=>({files,sha:'abc'}),read:async p=>p===html?fixture:require('node:fs').readFileSync(p,'utf8')},input:{goal,paths:[],mode:'edit',limit:2,verifyGoal:true},guard:async()=>{},event:async()=>{},generate:async prompt=>{
  if(prompt.startsWith('REVISIÓN'))return JSON.stringify({ok:true,reason:'Solo cambia el texto del botón.'});
  const data=JSON.parse(prompt.split('\n').at(-1));
  assert.ok(data.context[html].blocks.some(b=>b.code.includes(before)));
  return JSON.stringify({plan:'Cambiar la etiqueta',edits:[{path:html,before,after}],cases:[{path:html,contains:after}]});
 }});
 assert.ok(result.hash);assert.deepEqual(Object.keys(result.files),[html]);
 assert.equal(result.files[html],fixture.replace(before,after));
});
test('integración limitada a pruebas, sin forzar y recuperable tras una interrupción',async()=>{
 const base='a'.repeat(40),sha='b'.repeat(40),id=require('node:crypto').randomUUID();
 const work='studio/integracion-04',target='studio/despliegue-pruebas',branch='studio/revision-'+id;
 const env={GITHUB_USERNAME:'josuanhub',GITHUB_TOKEN:'test',RAILWAY_GIT_COMMIT_SHA:base,RAILWAY_GIT_BRANCH:target,RAILWAY_ENVIRONMENT_ID:'3c5a4d63-d7b5-4850-af38-62cb4db2dd66',RAILWAY_SERVICE_ID:'d3ef19e2-8462-47a1-ad39-e5977e5741f0'};
 const refs={[work]:base,[target]:base,[branch]:sha},writes=[];
 let fail=true;
 const api=git(env,async(url,o)=>{
  const name=url.split('/heads/')[1];
  if(o.method==='PATCH'){
   assert.ok([work,target].includes(name));assert.deepEqual(JSON.parse(o.body),{sha,force:false});
   if(name===target&&fail)throw Error('interrumpido');
   writes.push(name);refs[name]=sha;
  }
  return {ok:true,json:async()=>name?{object:{sha:refs[name]}}:{parents:[{sha:base}]}};
 });
 const run=()=>api.promote(id,base,{branch,sha});
 env.RAILWAY_GIT_BRANCH='main';await assert.rejects(run);env.RAILWAY_GIT_BRANCH=target;
 for(const name of Object.keys(refs)){const old=refs[name];refs[name]='c'.repeat(40);await assert.rejects(run);refs[name]=old}
 assert.deepEqual(writes,[]);await assert.rejects(run,/interrumpido/);
 assert.deepEqual(writes,[work]);fail=false;assert.equal(await run(),sha);
 await run();assert.deepEqual(writes,[work,target]);
});

test('Studio en producción valida el servicio y el despliegue de pruebas antes de integrar',async()=>{
 const base='a'.repeat(40),sha='b'.repeat(40),id=require('node:crypto').randomUUID();
 const work='studio/integracion-04',target='studio/despliegue-pruebas',branch='studio/revision-'+id;
 const env={GITHUB_USERNAME:'josuanhub',GITHUB_TOKEN:'test',RAILWAY_GIT_COMMIT_SHA:'c'.repeat(40),RAILWAY_GIT_BRANCH:'main',RAILWAY_ENVIRONMENT_ID:'4576b7a7-bc21-421b-b672-61834772992d',RAILWAY_SERVICE_ID:'54a5a827-6c27-49a5-8c32-1f5f046ee5a1'};
 const refs={[work]:base,[target]:base,[branch]:sha},writes=[];
 let version='deadbeef0';
 const request=async(url,o)=>{
  if(url.endsWith('/studio-live-health')){
   assert.equal(o.headers,undefined);
   return {ok:true,json:async()=>({version,db:'ok',access:true,github:'ok'})};
  }
  const name=url.split('/heads/')[1];
  if(o.method==='PATCH'){
   assert.deepEqual(JSON.parse(o.body),{sha,force:false});
   writes.push(name);refs[name]=sha;
  }
  return {ok:true,json:async()=>name?{object:{sha:refs[name]}}:{parents:[{sha:base}]}};
 };
 const run=()=>git(env,request).promote(id,base,{branch,sha});
 await assert.rejects(run);version=base.slice(0,9);
 const saved=env.RAILWAY_SERVICE_ID;env.RAILWAY_SERVICE_ID='otro';await assert.rejects(run);
 env.RAILWAY_SERVICE_ID=saved;assert.deepEqual(writes,[]);
 assert.equal(await run(),sha);assert.deepEqual(writes,[work,target]);
});
