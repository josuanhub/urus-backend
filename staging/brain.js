'use strict';
// Servicio independiente de ensayo. Nunca cargar server.js ni usar DATABASE_URL.
const express=require('express');
const {Pool}=require('pg');
const path=require('node:path');
const fs=require('node:fs');
const crypto=require('node:crypto');
const env=process.env;
if(env.URUS_STAGE!=='isolated' || !env.URUS_TEST_DATABASE_URL ||
   env.DATABASE_URL || !env.URUS_TEST_PASSWORD || env.URUS_TEST_PASSWORD.length<16 ||
   /^prod(uction)?$/i.test(env.RAILWAY_ENVIRONMENT_NAME||'')) {
  throw Error('Configura un entorno de pruebas aislado, sin DATABASE_URL de producción.');
}
process.env.STUDIO_PASSWORD=env.URUS_TEST_PASSWORD;
process.env.URUS_CHAT_EMBEDDINGS='off';
const pool=new Pool({connectionString:env.URUS_TEST_DATABASE_URL,max:4,connectionTimeoutMillis:8000,
  options:'-c search_path=urus_qa'});
const app=express();
app.disable('x-powered-by');
const root=path.join(__dirname,'../public/brain');
const hash=s=>crypto.createHash('sha256').update(s).digest();
const password=hash(env.URUS_TEST_PASSWORD);
function auth(req,res,next){
 if(!crypto.timingSafeEqual(password,hash(req.get('x-studio-password')||'')))
   return res.status(401).json({ok:false,error:'Acceso de prueba requerido'});
 next();
}
async function start(){
 // La base asignada debe ser nueva o haber sido inicializada por este servicio.
 const used=await pool.query(`SELECT 1 FROM pg_catalog.pg_tables
  WHERE schemaname NOT IN ('pg_catalog','information_schema','urus_qa')
  AND schemaname NOT LIKE 'pg_%' LIMIT 1`);
 if(used.rowCount)throw Error('Se requiere una base nueva y exclusiva.');
 await pool.query(fs.readFileSync(path.join(__dirname,'brain.sql'),'utf8'));
 const models=require('../urus-core/models');
 const tools=require('../urus-core/tools');
 // Simulador sin proveedor, sin herramientas y sin peticiones externas.
 tools.run=async()=>({ok:false,error:'Herramientas externas deshabilitadas en prueba'});
 models.callJSON=async({route,messages})=>{
   if(route==='verify')return {json:{passed:true,verdict:'Simulación sin verificación externa.'}};
   const line=messages[1].content.split('\n').find(x=>x.startsWith('[{"id":'));
   const candidate=line?JSON.parse(line)[0]:null;
   const agent=candidate?.agents[0]||'strategy';
   const skill=require('../urus-core/registry').AGENTS[agent].skills[0];
   return {model:'simulador',provider:'local',json:{steps:[{agent,skill,title:'Ensayo de selección',
     goal:'Comprobar el recorrido del encargo.',operator_skill_id:candidate?.id}]}};
 };
 models.callRoute=async(route,{messages})=>({model:'simulador',provider:'local',
   text:'SIMULACIÓN LOCAL. '+(messages[1].content.includes('INSTRUCCIONES DEL OPERADOR PARA ESTE PASO:')?
    'El agente recibió las instrucciones de la biblioteca. ':'Se utilizó una habilidad de fábrica. ')+
    'Se comprobó el recorrido del encargo en el entorno de pruebas. No se consultó ningún modelo de IA ni se ejecutaron acciones externas.'});
 app.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Frame-Options','DENY');next();});
 await require('./studio-qa')(app,pool,auth);
 app.get('/health',async(req,res)=>{
   try{await pool.query('SELECT 1');res.json({ok:true,mode:'simulation'});}
   catch{res.sendStatus(503);}
 });
 app.get('/',(req,res)=>res.redirect('/brain/'));
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8')
   .replace('<nav id="projects"', '<a class="proj" style="color:var(--gold2)" href="/studio/">Studio QA</a><a class="proj" href="/memory">Probar memoria</a><nav id="projects"')
   .replace('<h1>URUS Brain</h1>','<h1>URUS Brain · Pruebas</h1>')
   .replace('<section id="sec-run">','<section id="sec-run"><strong>SIMULACIÓN · Sin IA externa. Usa solo datos ficticios.</strong>');
 app.get(['/brain/','/brain/index.html'],(req,res)=>res.type('html').send(html));
 for(const file of ['app.js','skills.js','direction.js'])
   app.get('/brain/'+file,(req,res)=>res.sendFile(path.join(root,file)));
 app.get('/memory',(req,res)=>res.sendFile(path.join(__dirname,'memory.html')));
 app.use('/v1',auth,express.json({limit:'96kb'}));
 app.use('/v1/os-brain',require('../urus-core/routes')({pool}));
 const chat=require('../urus-chat')(pool);
 app.post('/v1/urus/learn',(req,res,next)=>{req.body.type='fact';next();});
 app.use('/v1/urus',(req,res,next)=>{
   if(!['POST /learn','POST /memory/pin','GET /memory/health'].includes(req.method+' '+req.path))return res.sendStatus(404);
   next();
 },chat);
 const recall=require('../urus-recall').createRecall({pool,embed:async()=>null,log:{warn(){}}});
 app.post('/v1/recall',async(req,res)=>{
   try{
    const result=await recall.recall({message:String(req.body.message||'').slice(0,500)});
    res.json({ok:true,core:result.core,knowledge:result.knowledge.filter(x=>x.rank!=null)});
   }catch{res.sendStatus(500);}
 });
 app.listen(Number(env.PORT||3000),env.RAILWAY_ENVIRONMENT_NAME?'0.0.0.0':'127.0.0.1',()=>console.log('READY · simulación'));
}
start().catch(e=>{console.error('No se inició el entorno aislado',e.code||'Configuración de prueba inválida');process.exit(1);});
