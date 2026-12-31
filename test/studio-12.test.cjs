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
test('nueve perfiles con recuperación acotada y sin exponer errores de proveedor',async()=>{
 const pack={legacy:'ID: URUS-ADAPTER-MOLTBOOK-ORION-LEGACY VERSION: 1.2.0-demo'};
 for(let i=1;i<=9;i++)pack[i]='ID: URUS-AGENT-0'+i+'-demo VERSION: 1.2.0-demo';
 const encoded=require('node:zlib').gzipSync(JSON.stringify(pack)).toString('base64');
 const mod={exports:{}}, calls={};
 require('node:vm').runInNewContext(read('urus-core/role-pack.js'),{module:mod,require,Buffer,process:{env:{URUS_ROLE_PACK_V1:encoded}}});
 const rows=await mod.exports.audit(async(task,budget,[id])=>{
  calls[id]=(calls[id]||0)+1;
  if(id===2&&calls[id]===1)return '{}';
  if(id===3)throw Object.assign(Error('private message'),{status:401});
  if(id===5)throw Error('STUDIO_EMPTY');
  return JSON.stringify({funcion:'revisar',entrada:'pedidos',salida:'reporte',limite:'manual'});
 },{retry:true});
 assert.equal(rows.length,9);
 assert.equal(rows.filter(r=>r.ok).length,7);
 assert.equal(rows[1].retried,true);assert.equal(calls[2],2);
 assert.equal(calls[3],1);assert.equal(calls[5],2);
 assert.equal(rows[2].failure,'http-401');
 assert(!JSON.stringify(rows).includes('private message'));
});
const indicatorGoal='Implementa en public/studio/engineering.js un indicador compacto del estado de los perfiles de IA utilizando los datos disponibles en /studio-live-health. Conserva el diseño existente. Genera el código, ejecuta las comprobaciones y presenta el borrador para revisión. No publiques nada.';
const ui='public/studio/engineering.js',live='services/studio-live.js';
for(const paths of [[],[ui]])test('estado de perfiles incluye implementación y vista completas, servidor protegido · '+paths.length,async()=>{
 const seen=[],calls=[];
 const repo={catalog:async()=>({sha:'a'.repeat(40),readable:[ui,live,'services/studio-engineering.js'],files:[ui]}),read:p=>{seen.push(p);return read(p)},commit:assert.fail,promote:assert.fail};
 const outcome=await orchestrate({repo,input:{mode:'edit',paths,limit:5,goal:indicatorGoal,verifyGoal:true,atlas:assert.fail},
  guard:async()=>{},event:async()=>{},generate:async prompt=>{
   calls.push(prompt);
   if(prompt.startsWith('REVISIÓN'))return JSON.stringify({ok:true,reason:'Solo ensayo del contrato de edición.'});
   const data=JSON.parse(prompt.split('\n').at(-1));
   assert.deepEqual(data.editable,[ui]);assert.deepEqual(data.readOnly,[live]);
   for(const path of [ui,live])assert.equal(data.context[path].blocks[0].code,read(path));
   assert(data.dependencies.sources.some(s=>s.code.includes('state.verifiedProfiles')));
   const point=data.insertionPoints.find(p=>p.path===ui);
   return JSON.stringify({plan:'Probar el transporte de un borrador',edits:[{path:ui,line:point.line,side:'before',insert:'// prueba local'}],cases:[{path:ui,contains:'// prueba local'}]});
  }});
 assert.deepEqual(seen,[ui,live]);assert.equal(calls.length,2);assert.ok(outcome.hash);
});
test('una lectura adicional puede completar un archivo omitido en parte',async()=>{
 const files=['public/brain/app.js','public/brain/scan.js',ui];
 const repo={catalog:async()=>({sha:'a'.repeat(40),files}),read:p=>'function demo(){}\n'.repeat(2200)};
 let turns=0;
 await orchestrate({repo,input:{mode:'edit',paths:files,goal:'Prepara un cambio de prueba',limit:2},
  guard:async()=>{},event:async()=>{},generate:async prompt=>{
   const d=JSON.parse(prompt.split('\n').at(-1));
   if(++turns===1){assert(d.context[ui].partial);return JSON.stringify({diagnosis:'Extractos incompletos de '+ui})}
   assert.equal(d.context[ui].blocks[0].code,repo.read(ui));
   return JSON.stringify({diagnosis:'Ensayo terminado'});
  }});
 assert.equal(turns,2);
});
test('ajuste de interfaz conserva la fuente de salud y excluye inserciones revertidas',async()=>{
 const html='public/studio/index.html',sha='a'.repeat(40);
 const original=read(ui),anchor='<small id=env>Sin verificar</small>';
 const transient=anchor+'\n<small id=unused>Temporal</small>';
 const before="let statusTicket=0;";
 const draft=original.replace(anchor,transient).replace(before,'let statusTicket=0; // previo');
 const previous={id:'prev',goal:indicatorGoal,proposal:{base:sha,objective:indicatorGoal,files:{[ui]:draft},
   diff:[{path:ui,line:16,before:anchor,after:transient}]}};
 const repo={catalog:async()=>({sha,files:[ui,html],readable:[ui,html,live]}),read,commit:assert.fail};
 const goal='Revisa el borrador anterior y corrige el montaje en version-strip';
 let attempts=0;
 const result=await orchestrate({repo,input:{mode:'edit',goal,paths:[ui],limit:4,verifyGoal:true,previous},
  guard:async()=>{},event:async()=>{},generate:async prompt=>{
   if(prompt.startsWith('REVISIÓN')){
    const review=JSON.parse(prompt.slice(prompt.indexOf('{"objective"')));
    assert(review.finalContext.includes('// final'));
    assert(!review.finalContext.includes('// previo'));
    assert.equal(review.diff.length,1);
    const h=review.diff[0];
    assert(!JSON.stringify(h).includes('Temporal'));
    assert(!JSON.stringify(h).includes('// previo'));
    assert.equal(original.replace(h.before,h.after),original.replace(before,before+' // final'));
    assert(review.dependencies.sources.some(x=>x.file===live&&x.code.includes('verifiedProfiles')));
    assert(review.dependencies.sources.some(x=>x.file===html&&x.code.includes('version-strip')));
    return '{"ok":true,"reason":"Comprobación del diff"}';
   }
   const data=JSON.parse(prompt.split('\n').at(-1));
   assert(data.context[ui].blocks[0].code.includes('Temporal'));
   if(++attempts===1)return JSON.stringify({plan:'Ajustar',edits:[{path:ui,before:anchor,after:anchor}]});
   if(attempts===2){
    assert.match(data.failure,/No hay cambios/);
    return JSON.stringify({plan:'Ajustar',edits:[{path:ui,before:transient,after:anchor},{path:ui,before:before+' // previo',after:'const invalid = ;'}],cases:[{path:ui,contains:'invalid'}]});
   }
   assert.match(data.failure,/Sintaxis JS inválida/);
   assert.equal(data.repair.path,ui);
   assert(data.repair.snippet.includes('const invalid = ;'));
   assert(!data.failure.includes('const invalid'));
   assert.deepEqual(data.editable,[ui]);
   return JSON.stringify({plan:'Prueba de ajuste',edits:[{path:ui,before:anchor,after:anchor},{path:ui,before:transient,after:anchor},
    {path:ui,before:before+' // previo',after:before+' // final'}],cases:[{path:ui,contains:'// final'}]});
  }});
 assert.equal(result.previous,'prev');assert.equal(result.diff.length,1);
 assert.equal(previous.proposal.files[ui],draft);
});
test('ajustes distantes excluyen el tramo intacto y reconstruyen el archivo en orden',()=>{
 const {netChange}=require('../services/studio-engineering');
 const base=Array.from({length:1800},(_,i)=>'// línea larga de ejemplo '+i).join('\n');
 const final=base.replace('ejemplo 1\n','nuevo\n// adicional\n').replace('ejemplo 1798','final');
 const {diff}=netChange({[ui]:base},{[ui]:final});
 assert.equal(diff.length,2);
 assert(JSON.stringify(diff).length<1200);
 let result=base;
 for(const h of diff.slice().reverse()){
  const start=base.split('\n').slice(0,h.line-1).join('\n').length+Number(h.line>1);
  assert.equal(result.slice(start,start+h.before.length),h.before);
  result=result.slice(0,start)+h.after+result.slice(start+h.before.length);
 }
 assert.equal(result,final);
});
test('perfiles ejecuta render del cliente y rechaza estado falso, duplicados y respuestas anteriores',async()=>{
 const {checkProfileView}=require('../services/studio-checks');
 const candidate=read(ui).replace('let statusTicket=0;', "let healthLabel='Perfiles IA · sin verificar',statusTicket=0;")
 .replace('strip.dataset.prod=', 'parts.push(healthLabel);strip.dataset.prod=')
 .replace('const ticket=++statusTicket;',`const ticket=++statusTicket;
 healthLabel='Perfiles IA · sin verificar';renderVersion();
 function show(reason){if(ticket!==statusTicket)return;healthLabel='Perfiles IA · '+reason;renderVersion()}
 fetch('/studio-live-health',{cache:'no-store'}).then(async r=>{
  if(!r.ok)return show('sin verificar HTTP');
  const h=await r.json(),n=h?.verifiedProfiles;
  if(h?.profiles===false)return show('sin verificar carga');
  if(h?.profiles!==true)return show('sin verificar sin datos');
  if(n===undefined)return show('sin verificar conteo ausente');
  if(!Number.isInteger(n)||n<0)return show('sin verificar conteo inválido');
  show('verificados '+n+' · errores '+(h.profileErrors?.length||0)+' · '+new Date().toLocaleTimeString());
 }).catch(()=>show('sin verificar red'));`);
 assert.equal((await checkProfileView(candidate)).length,3);
 await assert.rejects(checkProfileView(candidate,'prefijo literal «Lectura local»'),/prefijo/);
 assert.equal((await checkProfileView(candidate.replace("+' · '+new Date()", "+' · Lectura local '+new Date()"),'prefijo literal «Lectura local»')).length,3);
 await assert.rejects(checkProfileView(candidate.replace('sin verificar carga','no cargados')),/estado 1/);
 await assert.rejects(checkProfileView(candidate.replace('push(healthLabel)','push(healthLabel,healthLabel)')),/montaje/);
 await assert.rejects(checkProfileView(candidate.replace('if(ticket!==statusTicket)return;healthLabel','healthLabel')),/concurrencia/);
});
