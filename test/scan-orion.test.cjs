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
