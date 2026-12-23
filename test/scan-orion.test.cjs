const test=require('node:test'),assert=require('node:assert/strict');
const {mount}=require('../urus-core/scan');
const body={name:'Ejemplo',location:'PR',conversation:'Crear protocolos',evidence:'Sin fuentes',finish:true,orion:true};
const final=Object.fromEntries('sector goal a0 pain0 risk0 owner0 currentMap focus0 approvedPlan0 targetMap decisionRule scope successRule due evidence'.split(' ').map(k=>[k,'Por confirmar']));
const answers=[{ids:['DEX','VORLAN']},{quote:body.conversation,proposal:'Usar copias'},{quote:body.conversation,proposal:'Sin revisión'},{accepted:['DEX'],caution:'Revisar'},final];
async function run(input,steps){
 let action;
 const calls=[];
 mount({get(){},post(path,f){if(path==='/scans/world')action=f}},{query:async()=>({})},{scanModel:async opts=>{
   const step=steps[calls.length];calls.push(opts);
   return {usage:{total_tokens:100},choices:[{finish_reason:step?'stop':'content_filter',message:{content:JSON.stringify(step)}}]};
 }});
 const res={code:200,set(){},status(c){this.code=c;return this},json(x){this.data=x}};
 await action({body:input},res);
 return {...res,calls};
}
test('Orión separa especialistas, LYRA excluye propuestas y la traza omite datos privados',async()=>{
 const r=await run(body,answers);
 assert.equal(r.code,200);assert.equal(r.calls.length,5);assert.match(r.data.draft.orionTrace,/tokens 500/);
 assert.ok(r.calls.every(x=>!x.tools));
 assert.ok(!r.calls[2].messages[1].content.includes('Usar copias'));
 const advice=JSON.parse(r.calls[4].messages[1].content).advice;
 assert.deepEqual(advice.findings.map(f=>f.id),['DEX']);
 const team=JSON.parse(r.data.draft.teamReview);
 assert.deepEqual(team.participants.map(x=>x.id),['DEX','VORLAN']);
 assert.deepEqual(team.findings,advice.findings);
 assert.equal(team.caution,'Revisar');
 assert.doesNotMatch(r.data.draft.teamReview,/Sin revisión/);
 assert.equal(advice.caution,'Revisar');
 assert.match(r.data.draft.orionTrace,/ORION.*DEX.*VORLAN.*LYRA.*ORION/);
 assert.doesNotMatch(r.data.draft.orionTrace,/protocolos/);
});
test('B2 conserva una llamada y Orión solo acepta cierre explícito',async()=>{
 const r=await run({...body,orion:false},[final]);
 assert.deepEqual(r.data.draft,final);assert.equal(r.calls.length,1);
 for(const x of [{adaptive:true},{finish:false},{orion:'true'}]){
   const bad=await run({...body,...x},[]);
   assert.equal(bad.code,400);assert.equal(bad.calls.length,0);
 }
});
test('bloquea selección inválida, cita falsa, revisión ajena y filtro del proveedor',async()=>{
 for(const steps of [[{ids:['DEX','DEX']}],[{ids:['admin']}],[answers[0],{quote:'Cita inventada',proposal:'x'}],[...answers.slice(0,3),{accepted:['MIRA'],caution:'x'}],[]]){
   const r=await run(body,steps);
   assert.equal(r.code,502);assert.ok(!r.data.draft);
 }
});

test('entrevista admite seis aclaraciones distintas y evita repetir un tema',async()=>{
 const asked=['objetivo','operacion','impacto','responsable','riesgo','ejemplo'];
 for(let i=0;i<=6;i++){
   const input={...body,adaptive:true,orion:false,asked:asked.slice(0,i)};
   const r=await run(input,[{...final,gap:asked[i]||'objetivo',question:'¿Quién puede revisar el primer caso?'}]);
   assert.equal(r.code,200);
   assert.equal(r.data.draft.gap,asked[i]);
   assert.ok(!r.data.draft.teamReview);
 }
 const repeated=await run({...body,adaptive:true,orion:false,asked:['riesgo']},[{...final,gap:'riesgo',question:'¿Qué riesgo hay?'}]);
 assert.ok(!repeated.data.draft.question);
});
const {areas,validate}=require('../urus-core/scan-enterprise');
const obj=keys=>Object.fromEntries(keys.split(' ').map(k=>[k,'Por verificar con el responsable']));
const make=()=>({
  map:Object.fromEntries(Object.keys(areas).map(k=>[k,{status:'unknown',insight:'Sin documentación',verify:'Verificar '+k}])),
  options:['Revisar manualmente','Probar automatización'].map(title=>({title,...obj('basis action benefit test stop')})),
  economics:obj('baseline formula conservative favorable breakEven'),
  plan:obj('day30 day60 day90'),
  privateSpace:obj('use sources permissions integration alternative')
});
const input={...body,integral:true,conversation:'\nURUS · ¿Qué quieres?\nEmpresa · Crear protocolos',evidence:'[1] Reserva anticipada'};
const ok={ok:true,reason:'Confirmar volumen'};
const issue={ok:false,reason:'Cifras sin respaldo'};
test('LYRA exige corrección antes de la síntesis y rechaza reincidencia',async()=>{
 const steps=[...answers.slice(0,4),make(),issue,make()];
 const r=await run(input,[...steps,ok,final]);
 assert.equal(r.code,200);assert.equal(r.calls.length,9);
 assert.equal(JSON.parse(r.data.draft.strategy).review,ok.reason);
 assert.equal(Object.keys(JSON.parse(r.data.draft.businessMap)).length,8);
 const fail=await run(input,[...steps,issue]);
 assert.equal(fail.code,502);assert.ok(!fail.data.draft);
});
test('rechaza cita del entrevistador, interpolaciones y dimensiones ausentes',()=>{
 const raw=make(),row=raw.map.company;
 row.status='declared';row.quote='¿Qué quieres?';assert.throws(()=>validate(raw,input));
 row.quote='Crear protocolos';validate(raw,input);
 row.status='public';assert.throws(()=>validate(raw,input));
 row.quote='Reserva anticipada';assert.equal(validate(raw,input).map.company.source,'[1]');
 delete raw.map.strategy;assert.throws(()=>validate(raw,input));
});
test('exige cierre explícito para análisis ampliado',async()=>{
 const r=await run({...input,orion:false},[]);
 assert.equal(r.code,400);assert.equal(r.calls.length,0);
});
test('deniega acceso sin identidad o con permisos insuficientes antes de consultar datos',async()=>{
 for(const identity of [null,{userId:'bad'},{role:'viewer',userId:'11111111-1111-1111-1111-111111111111',tenantId:'22222222-2222-2222-2222-222222222222'}]){
   const handlers={};
   mount({get(){},post(path,h){handlers[path]=h}},null,{resolveScanTenant:async()=>identity});
   for(const path of ['/scans','/scans/world','/scans/research']){
     let code;
     await handlers[path]({body:{tenantId:'otro'}},{set(){},sendStatus(c){code=c}});
     assert.equal(code,403);
   }
 }
});
for(const [sector,quote,id] of [['Turismo','Turnos por orden de llegada','SINDRA'],['Taller','Cada pieza requiere autorización','VORLAN'],['Distribución','Se recibe por lotes de diez','REX-4']]){
 test('flujo integral simulado · '+sector,async()=>{
   const raw=make();
   Object.assign(raw.map.operations,{status:'public',quote,insight:quote});
   const result=await run({...input,evidence:'[1] '+quote},[{ids:[id]},{quote,proposal:'Prueba reversible'},{accepted:[id],caution:'Verificar'},raw,ok,{...final,sector}]);
   assert.equal(result.code,200);
   assert.equal(result.calls.length,6);
   assert.equal(JSON.parse(result.data.draft.businessMap).operations.quote,quote);
   assert.equal(JSON.parse(result.data.draft.teamReview).participants[0].id,id);
   assert.ok(result.calls.every(x=>!x.tools));
 });
}
test('referencias de citas resueltas por servidor, sin aceptar claves cruzadas',()=>{
 const raw=make(),row=raw.map.company;
 row.status='public';row.quote='S1_0';
 assert.equal(validate(raw,input).map.company.quote,'Reserva anticipada');
 row.quote='A1_0';assert.throws(()=>validate(raw,input));
 row.status='declared';assert.equal(validate(raw,input).map.company.quote,'Crear protocolos');
 row.quote='S99_1';assert.throws(()=>validate(raw,input));
});

test('LYRA corrige una forma inválida sin aceptar IDs ajenos ni repetir investigación',async t=>{
 const env={...process.env};
 t.after(()=>{process.env=env});
 process.env.RAILWAY_ENVIRONMENT_ID='3c5a4d63-d7b5-4850-af38-62cb4db2dd66';
 process.env.RAILWAY_SERVICE_ID='d3ef19e2-8462-47a1-ad39-e5977e5741f0';
 const r=await run(input,[{ids:['DEX']},{quote:'S1_0',proposal:'Validar'}, {accepted:['OTRO'],caution:'Verificar'}, {accepted:['DEX'],caution:'Revisar'},make(),ok,final]);
 assert.equal(r.calls[3].provider,'deepseek');
 assert.match(r.calls[3].messages[0].content,/Reconstruye/);
 assert.equal(r.code,200);
});

test('Enterprise · dos rechazos de esquema permiten respaldo validado y revisión LYRA',async t=>{
 const env={...process.env};t.after(()=>{process.env=env});
 process.env.RAILWAY_ENVIRONMENT_ID='3c5a4d63-d7b5-4850-af38-62cb4db2dd66';
 process.env.RAILWAY_SERVICE_ID='d3ef19e2-8462-47a1-ad39-e5977e5741f0';
 const responses=[{ids:['DEX']},{quote:'S1_0',proposal:'Validar'},{accepted:['DEX'],caution:'Revisar'},{},{},make(),ok,{responses:[{objective:'Glean',answer:'Verificar'}]}];
 const calls=[];
 const result=await require('../urus-core/scan-orion')({...input,goal:'Comparar Glean',enterprise:true},async opts=>{
  calls.push(opts);
  return {choices:[{finish_reason:'stop',message:{content:JSON.stringify(responses.shift())}}]};
 },true);
 assert.deepEqual(calls.slice(3,6).map(c=>c.provider),['deepseek','deepseek','openai']);
 assert.match(calls[5].messages[0].content,/Se requiere status/);
 assert.equal(result.blueprint.review,ok.reason);
});

test('Consejo Enterprise · cuatro aportaciones en orden, objeciones y revisión',async()=>{
 const ids=['DEX','MIRA','AURION','VORLAN'];
 const replies=[{ids},...ids.map(id=>({quote:'S1_0',proposal:'Validar '+id})),{accepted:['MIRA'],caution:'Revisar'},make(),ok,{responses:[{objective:'Comparación',answer:'Verificar'}]}];
 const history=[];
 const report=await require('../urus-core/scan-orion')({...input,goal:'Analiza operaciones, personal, mercado y permisos',enterprise:true},async opts=>{
  history.push(JSON.parse(opts.messages[1].content));
  return {choices:[{finish_reason:'stop',message:{content:JSON.stringify(replies.shift())}}]};
 },true);
 assert.deepEqual(report.participants.map(x=>x.id),ids);
 assert.equal(history[4].prior.length,3);
 assert.deepEqual(report.advice.findings.map(x=>x.id),['MIRA']);
});
