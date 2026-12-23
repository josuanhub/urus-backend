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
 const run=await analyze(again,goal);
 assert.match(JSON.stringify(calls),/Privado A/);
 assert.equal(calls.length,5);calls.length=0;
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
 if(process.env.UI_TEST)await require(process.env.UI_TEST)(url);
});
