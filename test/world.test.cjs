'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const express=require('express');
const {mount}=require('../urus-core/world');
const {randomUUID}=require('node:crypto');
// Integration fixture uses an ephemeral PostgreSQL engine, never DATABASE_URL.
// npm install --no-save @electric-sql/pglite
async function fixture(){
 const {PGlite}=require('@electric-sql/pglite');
 const db=new PGlite(),app=express(),router=express.Router();
 const pool={query:async(...args)=>{const r=await db.query(...args);return {...r,rowCount:r.affectedRows||r.rows.length}}};
 const tools={IMPL:{web_search:async({query})=>({results:[{url:'javascript:bad'},{url:'https://example.org/',title:query,content:'Textiles del Norte'}]})}};
 let calls=0;
 const generate=async prompt=>{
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
