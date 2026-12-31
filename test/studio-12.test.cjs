'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {orchestrate,explain}=require('../services/studio-engineering');
const {decode}=require('../services/studio-response');
const read=p=>fs.readFileSync(p,'utf8');
const output=(finish_reason,content)=>decode({choices:[{finish_reason,message:{content}}]});
test('clasifica el fin del proveedor sin revelar resultados incompletos',()=>{
 assert.equal(output('stop',' listo '),'listo');
 assert.throws(()=>output('length','incompleto'),/TRUNCATED/);
 assert.throws(()=>output('stop','  '),/EMPTY/);
 assert.throws(()=>output('content_filter',''),/FILTERED/);
 assert.throws(()=>output('tool_calls','otro'),/UNEXPECTED_STOP/);
 assert.throws(()=>decode({stop_reason:'max_tokens'},'anthropic'),/TRUNCATED/);
 assert.match(explain({status:400,code:'context_length_exceeded'}),/contexto/);
 assert.match(explain({status:401}),/acceso/);
});
const scan='public/brain/scan.js',timeline='services/studio-timeline.js';
async function scenario(paths,limit,failures){
 const prompts=[],events=[];
 const goal='Verifica capacidades y versión e investiga '+paths.join(' y ')+'. Solo lectura.';
 const result=await orchestrate({
  repo:{catalog:async()=>({files:paths,sha:'a'.repeat(40)}),read,commit:assert.fail},
  guard:async()=>{},event:async(...e)=>events.push(e),
  input:{paths,goal,limit,mode:'auto'},
  generate:async prompt=>{
   prompts.push(prompt);
   const issue=failures[prompts.length-1];if(issue)throw issue;
   if(prompt.startsWith('COORDINAR'))return JSON.stringify({action:'explain',capabilities:true,terms:['scan','timeline']});
   const facts=JSON.parse(prompt.slice(prompt.indexOf('{"goal"')));
   assert(facts.verifiedTools.length);
   for(const path of paths)assert(facts.sources.some(s=>s.startsWith(path)));
   return facts.sources.join(' · ');
  }
 });
 assert(prompts.length<=limit);assert(result.report);assert.match(result.plan,/Versión desplegada/);
 return {prompts,events,result};
}
test('dos módulos y capacidades, conserva fuentes al reducir contexto',async()=>{
 const {result,prompts}=await scenario([scan,timeline],3,[null,{status:400,code:'context_length_exceeded'}]);
 assert.equal(prompts.length,3);assert(prompts[2].length<prompts[1].length);
 assert.match(result.plan,/scan.js:L/);assert.match(result.plan,/studio-timeline.js:L/);
});
test('respuesta vacía al coordinar consume presupuesto, truncamiento final conserva informe parcial',async()=>{
 const {result,prompts}=await scenario([scan],3,[Error('STUDIO_EMPTY'),null,Error('STUDIO_TRUNCATED')]);
 assert(result.localOnly);assert.equal(prompts.length,3);assert.match(result.plan,/truncada/);assert.match(result.plan,/scan.js:L/);
});
test('rechazo y límite de dos llamadas no disparan nuevos intentos',async()=>{
 for(const [limit,issue] of [[4,'STUDIO_FILTERED'],[2,'STUDIO_EMPTY']]){
  const {result,prompts}=await scenario([timeline],limit,[null,Error(issue)]);
  assert(result.localOnly);assert.equal(prompts.length,2);
 }
});
test('REPLAY conserva eventos de control sin incluir datos futuros',()=>{
 const code=read('public/studio/engineering.js').match(/function replayFrame\(job,cursor\)\{[\s\S]*?\n\}/)[0];
 const frame=require('node:vm').runInNewContext('('+code+')');
 const job={id:'uno',events:[{action:'GOVERN'},{action:'Inicio'}],state:'diagnosed',outcome:{branch:'futura'}};
 assert.equal(frame(job,0).events.length,0);
 assert.equal(frame(job,1).events[0].action,'GOVERN');
 assert(!('outcome' in frame(job,1)));assert.equal(frame(job,null).state,job.state);
 assert.equal(job.events.length,2);
});
