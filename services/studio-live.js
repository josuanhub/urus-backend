'use strict';
const env=process.env;
const {git,BASE,production}=require('./studio-git');
const {mount,orchestrate}=require('./studio-engineering');
const runner=require('./studio-runner');
const roles=require('../urus-core/role-pack');
const {callModel}=require('../urus-gateway');
const {Pool}=require('pg');
const state={version:env.RAILWAY_GIT_COMMIT_SHA?.slice(0,9),db:'pending',github:'pending',ai:'pending',checks:0};

let model=env.FACTORY_DEEPSEEK_MODEL||'deepseek-flash';
async function generate(prompt,max_tokens,ids=[]){
 const system=roles.profile(...ids);
 const messages=[...(system?[{role:'system',content:system}]:[]),{role:'user',content:prompt}];
 const result=await callModel({provider:'deepseek',model,messages,max_tokens,temperature:0.2,thinking:{type:'disabled'},raw:true});
 const c=result.choices?.[0];
 if(c?.finish_reason!=='stop'||!c.message?.content?.trim())throw Error('length');
 return c.message.content.trim();
}
async function probeAI(){
 try{
  const r=await fetch('https://api.deepseek.com/models',{headers:{Authorization:'Bearer '+env.DEEPSEEK_API_KEY},signal:AbortSignal.timeout(8000)});
  if(r.ok){
   const names=(await r.json()).data.map(x=>x.id);
   if(!names.includes(model))model=names.find(x=>/flash/i.test(x))||names.find(x=>/chat/i.test(x))||model;
  }
 }catch{}
 state.ai=(await generate('Responde únicamente OK',32)).includes('OK')?'ok':'unconfirmed';
}
function install(app,ssl){
 if(!production(env))return false;
 const repo=git(),sub=require('express').Router();
 state.profiles=roles.status().loaded;
 state.access=!!env.STUDIO_PASSWORD&&env.STUDIO_PASSWORD!=='urus2026';
 app.get('/studio-live-health',(_,res)=>res.set('Cache-Control','no-store').json(state));
 app.use('/v1/os-brain/engineering',require('../urus-core/studio-auth'),(req,res,next)=>{
  if(!req.headers['x-studio-password']||!state.access)return res.sendStatus(403);
  if(state.db!=='ok')return res.status(503).json({error:'Comprobando el aislamiento de Studio.'});
  next();
 });
 app.use('/v1/os-brain',sub);
 (async()=>{
  if(!env.DATABASE_URL)throw Error('db');
  const pool=new Pool({connectionString:env.DATABASE_URL,ssl,max:3,connectionTimeoutMillis:7000,options:'-c search_path=studio_production'});
  pool.on('error',()=>console.error('[Studio] Conexión inactiva cerrada'));
  await pool.query('CREATE SCHEMA IF NOT EXISTS studio_production');
  if((await pool.query('SELECT current_schema() AS s')).rows[0].s!=='studio_production')throw Error('schema');
  mount(sub,pool,generate,repo);
  state.db='ok';
 })().catch(()=>{state.db='failed'});
 (async()=>{
  const catalog=await repo.catalog();
  const file=await repo.read('services/studio-timeline.js',catalog.sha);
  state.github=file.length>0?'ok':'failed';
  state.staging=await repo.deployed()===catalog.sha;
 })().catch(()=>{state.github='failed'});
 (async()=>{state.checks=(await runner.run('sintaxis')).length+(await runner.run('trazabilidad')).length})().catch(()=>{state.checks=-1});
 probeAI().catch(()=>{state.ai='failed'});
 return true;
}
async function verify(port){
 if(!production(env)||!state.access)return;
 for(let i=0;i<30&&state.db==='pending';i++)await new Promise(r=>setTimeout(r,500));
 const read=async path=>{
  const res=await fetch('http://127.0.0.1:'+port+'/v1/os-brain/engineering/'+path,{redirect:'error',headers:{'x-studio-password':env.STUDIO_PASSWORD},signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error('access');
  return res.json();
 };
 try{
  const status=await read('status');
  state.operator=status.branch===BASE&&status.railway.commit===env.RAILWAY_GIT_COMMIT_SHA;
  const files=await read('files');
  state.repository=files.version.workBranch===BASE&&files.files.includes('public/studio/index.html');
 }catch{state.operator=false}
}
module.exports={install,verify};
