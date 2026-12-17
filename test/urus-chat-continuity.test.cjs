'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const express=require('express');
const key=require('node:crypto').randomUUID();
process.env.STUDIO_PASSWORD=key;
process.env.URUS_CHAT_EMBEDDINGS='off';
process.env.OPENAI_API_KEY='local-fixture';
const calls=[],rows=[],queries=[];
let fail=false;
require.cache[require.resolve('openai')]={exports:{default:class{
  chat={completions:{create:async ({messages})=>{
    if(fail)throw Error('simulated outage');
    calls.push(messages);
    return {choices:[{message:{content:'Consejo'}}]};
  }}};
}}};
require.cache[require.resolve('../urus-gateway')]={exports:{gatewayStatus:()=>({}),callModel:async({messages})=>{
  if(messages[0].content.startsWith('Extraes'))return '[]';
  calls.push(messages);
  return 'Respuesta';
}}};
const pool={query:async (sql,args)=>{
 queries.push(sql);
 if(sql.includes('INSERT INTO jarvis_memory')){
   rows.unshift({metadata:JSON.parse(args[2])});
   return {rows:[{id:rows.length}]};
 }
 if(sql.includes('SELECT metadata FROM')||sql.includes('SELECT id, content, metadata'))return {rows:rows.filter(x=>x.metadata.session_id===args[1])};
 if(sql.includes('GROUP BY metadata'))return {rows:[...new Set(rows.map(x=>x.metadata.session_id))].map(session_id=>({session_id,titulo:'Prueba'}))};
 return {rows:[]};
}};
const app=express();
app.use('/v1/urus',require('../urus-chat')(pool));
test('Chat privado · continuidad, consulta de equipo y recuperación ante fallos',async t=>{
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 t.after(()=>server.close());
 const send=async body=>fetch('http://127.0.0.1:'+server.address().port+'/v1/urus/chat',{method:'POST',headers:{'content-type':'application/json','x-studio-password':key},body:JSON.stringify(body)}).then(r=>r.json());
 const first=await send({message:'Azul'});
 assert.equal(rows.length,1);
 const second=await send({message:'Rojo'});
 assert.doesNotMatch(JSON.stringify(calls.at(-1)),/Azul/);
 const session_id=first.session_id;
 assert.equal((await send({message:'¿Cuál?',session_id})).turnos_cargados,1);
 assert.equal(calls.at(-1)[1].content,'Azul');
 assert(!queries.some(q=>q.includes('IS DISTINCT FROM')||q.includes("type = 'conversation'")));
 const team=await send({message:'Estrategia',agent:'ORION',session_id});
 assert.deepEqual(team.herramientas.map(x=>x.tool),['AURION','ORION']);
 assert.match(JSON.stringify(calls.at(-2)),/Azul/);
 assert.doesNotMatch(JSON.stringify(calls.at(-2)),/Rojo/);
 assert(!queries.some(q=>q.includes('moltbook_messages')));
 fail=true;
 assert.equal((await send({message:'Otra',agent:'MIRA',session_id})).ok,false);
 assert.equal(rows.length,4);
 assert.notEqual(first.session_id,second.session_id);
});
