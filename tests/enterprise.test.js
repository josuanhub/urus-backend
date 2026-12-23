// Test-only dependency: npm install --no-save @electric-sql/pglite
const test=require('node:test'),assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite'),express=require('express');
test('Enterprise: alta, aislamiento, rol, ingreso y cierre',async t=>{
 process.env.STUDIO_PASSWORD="local-test-only";
 const db=new PGlite();
 const pool={query:(s,args)=>s.includes("CREATE TABLE")?db.exec(s):db.query(s,args),connect:async()=>({...pool,release(){}})};
 const calls=[];
 const model=async({messages})=>{
   const data=JSON.parse(messages[1].content);
   calls.push(data);
   if(data.goal==='Revisión especial'&&data.blueprint)return {choices:[{finish_reason:'stop',message:{content:JSON.stringify({ok:false,reason:'Falta corroborar el dato en https://ejemplo.test'})}}]};
   if(data.briefing)return {choices:[{finish_reason:'stop',message:{content:JSON.stringify({responses:[{objective:'Objetivo',answer:'Respuesta'}]})}}]};
   if(data.question)return {choices:[{message:{content:"Propuesta de prueba"}}]};
   const fields=keys=>Object.fromEntries(keys.split(' ').map(k=>[k,'Texto de prueba']));
   const opt=fields('title basis action benefit test stop');
   const value=data.roles?{ids:['DEX']}:data.blueprint?{ok:true,reason:'Revisado'}:data.areas?{
     map:Object.fromEntries(Object.keys(data.areas).map(k=>[k,{status:'unknown',insight:'Datos pendientes',verify:'Comprobar'}])),
     options:[opt,{...opt,title:'Otra opción'}],economics:fields('baseline formula conservative favorable breakEven'),
     privateSpace:fields('use sources permissions integration alternative'),plan:fields('day30 day60 day90')
   }:data.findings?{accepted:['DEX'],caution:'Validar primero'}:{quote:'A0_0',proposal:'Revisar el proceso'};
   return {choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]};
 };
 const app=express();app.use(express.json());app.use(express.static('public'));
 app.use('/v1/os-brain/enterprise',require('../urus-core/enterprise')(pool,model));
 const server=app.listen(0,'127.0.0.1');await new Promise(ok=>server.once('listening',ok));
 t.after(async()=>{server.close();await db.close()});
 const url='http://127.0.0.1:'+server.address().port;
 async function call(path,data,cookie='',status=200,extra={}){
   const r=await fetch(url+'/v1/os-brain/enterprise/'+path,{headers:{'Content-Type':'application/json','X-URUS-Enterprise':'1',cookie,...extra},method:data?'POST':'GET',body:JSON.stringify(data)});
   const body=await r.text();assert.equal(r.status,status,path+' '+body);
   return {...(body.startsWith('{')?JSON.parse(body):{}),cookie:r.headers.get('set-cookie')?.split(';')[0]};
 }
 const creds={name:'Mismo nombre',login:'dueno',password:'una clave de prueba'};
 const a=(await call('register',creds)).cookie,b=(await call('register',{...creds,login:'otro'})).cookie;
 await call('home',undefined,'',401);
 await call('home',undefined,a,403,{origin:'https://example.org'});
 await call('task',{description:'Privado A'},a);
 await call('request',{description:'Nueva capacidad'},a);
 assert.equal((await call('task',{description:'Privado A'},a)).duplicate,true);
 const task=(await call('home',undefined,a)).tasks[0].id;
 const other=await call('home',undefined,b);
 assert.deepEqual(other.tasks,[]);assert.deepEqual(other.requests,[]);
 await call('status',{task,done:true},b,404);
 const {invite}=await call('invite',{},a);
 const c=(await call('join',{...creds,invite,login:'team'})).cookie;
 await call('join',{...creds,invite,login:'test'},'',410);
 await call('invite',{},c,403);await call('request',{description:'test'},c,403);
 await call('requests',undefined,a,401);
 await call('status',{task,done:true},c);
 await call('logout',{},a);await call('home',undefined,a,401);
 const again=(await call('login',creds)).cookie;
 assert.equal((await call('home',undefined,again)).tasks[0].done,true);
 const headers={'x-studio-password':'local-test-only'};
 const goal='Crear un control de compras';
 await call('orion',{goal},again,403);
 await call('portfolio',undefined,again,401);
 const firms=await (await fetch(url+'/v1/os-brain/enterprise/portfolio',{headers:{...headers,'X-URUS-Enterprise':'1'}})).json();
 assert.equal(firms.length,2);
 for(const firm of firms)await call('access',{org:firm.id,enabled:true},'',200,headers);
 await call('orion',{goal},c,403);
 async function analyze(cookie,goal){
   const {id}=await call('orion',{goal,tenantId:firms[0].id},cookie,202);
   for(let i=0;i<50;i++){
     const run=(await call('runs',undefined,cookie)).runs.find(x=>x.id===id);
     if(run.state==='ready'){assert.equal(run.report.blueprint.options.length,2);return id}
     assert.equal(run.state,'pending');await new Promise(ok=>setTimeout(ok,20));
   }
   assert.fail('missing report');
 }
 await call('audit',undefined,c,403);
 assert.ok((await call('audit',undefined,again)).rows.some(x=>x.kind==='duplicate_blocked'));
 await call('orion',{goal,publicQuery:'Glean'},again,400);
 const run=await analyze(again,goal);
 assert.match(JSON.stringify(calls),/Privado A/);
 assert.equal(calls.length,6);assert.ok(calls[0].goal);assert.ok(!calls[0].conversation.includes(goal));calls.length=0;
 assert.deepEqual((await call('runs',undefined,b)).runs,[]);
 await call('approve',{run,index:0},b,409);
 await call('approve',{run,index:0},c,403);
 const receipt=(await call('runs',undefined,again)).runs[0].receipt;
 await call('approve',{run,index:0},again,409);
 await call('approve',{run,index:0,receipt},again);
 const replay=()=>call('replay/'+run,undefined,again);
 const audit=(await replay()).events;
 assert.deepEqual(audit.map(x=>x.kind),['started','review','blocked','blocked','task_created']);
 assert.ok(audit.at(-1).actor&&audit.at(-1).detail.task);
 assert.deepEqual((await replay()).events,audit);
 assert.equal(calls.length,0);
 await call('replay/'+run,undefined,b,404);
 await call('replay/'+run,undefined,c,403);
 await call('approve',{run,index:1,receipt},again,409);
 assert.equal((await call('home',undefined,c)).tasks.length,2);
 await analyze(b,'Organizar las reservas');
 assert.doesNotMatch(JSON.stringify(calls),/Privado A|Nueva capacidad|control de compras/);
 assert.equal((await call('home',undefined,b)).tasks.length,0);
 const proposal=async()=>{
   const id=await analyze(again,goal);
   return {run:id,index:0,receipt:(await call('runs',undefined,again)).runs[0].receipt};
 };
 const stale=await proposal();
 const access=async enabled=>{for(const firm of firms)await call('access',{org:firm.id,enabled},'',200,headers)};
 await access(false);await call('approve',stale,again,403);
 await access(true);await call('approve',stale,again,403);
 const declined=await proposal();
 await call('reject',declined,again);
 await call('approve',declined,again,409);
 const changed=await proposal();
 await db.query("UPDATE ent_run SET report=jsonb_set(report,'{blueprint,options,0,action}',to_jsonb('Otra'::text)) WHERE id=$1",[changed.run]);
 await call('approve',changed,again,409);
 assert.equal((await call('home',undefined,again)).tasks.length,2);
 const org=firms.find(x=>x.login==='dueno').id;
 const scan=require('node:crypto').randomUUID();
 await db.query("INSERT INTO os_business_scans_tenant(tenant_id,id,rev,doc) VALUES($1,$2,1,$3)",[org,scan,JSON.stringify({name:'Privado A'})]);
 await call('source/'+scan,undefined,b,404);
 assert.match((await call('source/'+scan,undefined,again)).text,/Privado A/);
 const profile={text:'Operación privada Delta',scan,rev:1,confirm:true};
 await call('profile',profile,b,409);
 await call('profile',{...profile,confirm:false},again,400);
 await call('profile',profile,again);
 await call('chat',{question:'Trabajo'},c,403);
 await call('chat',{question:'Trabajo'},again);
 await call('chat',{question:'Seguimiento'},again);
 assert.equal(calls.at(-1).profile,profile.text);
 assert.equal(calls.at(-1).history.length,1);
 await call('chat',{question:'Trabajo'},b);
 assert.equal(calls.at(-1).profile,undefined);
 assert.equal(calls.at(-1).history.length,0);
 const thread=require('node:crypto').randomUUID();
 await call('chat',{thread,question:'Privada Delta'},again);
 assert.equal(calls.at(-1).history.length,0);
 await call('chat',{thread,question:'Continuar'},again);
 assert.equal(calls.at(-1).history.length,1);
 assert.equal((await call('conversations/'+thread,undefined,again)).rows.length,2);
 assert.equal((await call('conversations/'+thread,undefined,b)).rows.length,0);
 await call('conversations',undefined,c,403);
 await call('chat',{thread,question:'Prueba',publicQuery:'Glean'},again,400);
 await call('chat',{thread:'otro',question:'Prueba'},again,400);
 const quote={item:'Servicio anual',cents:120000,percent:15};
 await call('quote',quote,again,409);
 await call('connector',{enabled:true},again);
 await call('connector',{enabled:true},b);
 const old=await call('quote',quote,again);
 await call('connector',{enabled:false},again);
 await call('connector',{enabled:true},again);
 await call('decision',{...old,accept:true,exception:true},again,409);
 for(const cookie of [again,b]){
   const other=cookie===b?again:b;
   for(const percent of [10,15]){
    const q=await call('quote',{...quote,percent},cookie);
    assert.equal(q.total,percent===15?102000:108000);
    const decision={run:q.run,receipt:q.receipt,accept:true};
    await call('decision',decision,other,409);
    await call('decision',decision,c,403);
    if(q.exception)await call('decision',decision,cookie,409);
    decision.exception=q.exception;
    await call('decision',{...decision,receipt:'invalid'},cookie,409);
    await call('decision',decision,cookie);
    await call('decision',decision,cookie,409);
    await call('archive/'+q.run,undefined,other,404);
    await call('history/'+q.run,undefined,other,404);
    const history=await call('history/'+q.run,undefined,cookie);
    assert.equal(history.rows.at(-1).kind,'archived');
    const response=await fetch(url+'/v1/os-brain/enterprise/archive/'+q.run,{headers:{cookie,'X-URUS-Enterprise':'1'}});
    const file=Buffer.from(await response.arrayBuffer());
    assert.equal(file.subarray(0,5).toString(),'%PDF-');
    if(process.env.CHECK_PDF)assert.ok(require('node:child_process').execFileSync('pdftotext',['-','-'],{input:file}).toString().includes((q.total/100).toFixed(2)));
   }
 }
 assert.equal((await db.query('SELECT * FROM ent_archive')).rows.length,4);
 const request=(await db.query('SELECT id FROM ent_request WHERE org=$1',[org])).rows[0].id;
 await call('offer',{request,cents:250000},again,401);
 await call('offer',{request,cents:250000},'',200,headers);
 const offer=(await call('work',undefined,again)).rows.find(r=>r.kind==='offer');
 await call('decision',{run:request,receipt:offer.body.receipt,accept:true},again);
 await call('decision',{run:request,receipt:offer.body.receipt,accept:true},again,409);
 const tampered=await call('quote',quote,again);
 await db.query("UPDATE ent_work SET body=body||'{\"total\":1}'::jsonb WHERE run=$1",[tampered.run]);
 await call('decision',{...tampered,accept:true},again,409);
 const decline=await call('quote',quote,again);
 await call('decision',{...decline,accept:false},again);
 await call('decision',{...decline,accept:true},again,409);
 await call('archive/'+decline.run,undefined,again,404);
 const failed=(await call('orion',{goal:'Revisión especial'},again,202)).id;
 let blocked;
 for(let i=0;i<60;i++){
   blocked=(await call('runs',undefined,again)).runs.find(x=>x.id===failed);
   if(blocked?.state==='failed')break;
   await new Promise(ok=>setTimeout(ok,20));
 }
 assert.equal(blocked.state,'failed');
 assert.equal(blocked.reviewReason,'Falta corroborar el dato en [omitido]');
 assert.equal(blocked.report,null);assert.equal(blocked.receipt,null);
 assert.equal((await call('runs',undefined,c)).runs.find(x=>x.id===failed).reviewReason,undefined);
 await call('approve',{run:failed,index:0,receipt:'invalid'},again,409);
 if(process.env.UI_TEST)await require(process.env.UI_TEST)(url,creds);
});
test('Investigación pública · solo se envía la consulta autorizada y se filtran enlaces',async()=>{
 const {research}=require('../urus-core/enterprise-evidence');
 let count=0;
 const query='site:glean.com agent governance';
 const result=await research(query,async(url,opts)=>{
  count++;
  assert.deepEqual(JSON.parse(opts.body),{query,max_results:5,search_depth:'basic'});
  return {ok:true,json:async()=>({results:['https://www.glean.com/ai-agents/agent-governance','javascript:void(0)','https://www.glean.com/'].map(url=>({url,content:'Texto simulado para validar referencias'}))})};
 },'fixture');
 assert.equal(count,1);assert.equal(result.length,1);
 assert.deepEqual(await research('',()=>{count++}),[]);assert.equal(count,1);
});
