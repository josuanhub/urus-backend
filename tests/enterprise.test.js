// Test-only dependency: npm install --no-save @electric-sql/pglite
const test=require('node:test'),assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite'),express=require('express');
test('Enterprise: alta, aislamiento, rol, ingreso y cierre',async t=>{
 process.env.STUDIO_PASSWORD="local-test-only";
 const db=new PGlite();
 const pool={query:(s,args)=>s.includes("CREATE TABLE")?db.exec(s):db.query(s,args),connect:async()=>({...pool,release(){}})};
 const app=express();app.use(express.json());app.use(express.static('public'));
 app.use('/v1/os-brain/enterprise',require('../urus-core/enterprise')(pool));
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
 if(process.env.UI_TEST)await require(process.env.UI_TEST)(url);
});
