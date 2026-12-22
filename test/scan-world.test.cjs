const {test}=require('node:test'),assert=require('node:assert/strict');
const {mount}=require('../urus-core/scan');
const base={name:'Demo',location:'PR',evidence:'[1] Tienda'};
async function check(input,body){
 let action,status=200,result;
 mount({get(){},post(k,f){if(k==='/scans/world')action=f}},{query:async()=>({})},{scanModel:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(body)}}]})});
 await action({body:input},{set(){},status(n){status=n;return this},json(r){result=r}});
 return {status,result};
}
test('requiere evidencia y entrevista para cierre',async()=>{
 for(const x of [{...base,evidence:''},{...base,finish:true},{...base,conversation:'a'.repeat(6001)}])assert.equal((await check(x)).status,400);
});
test('solo retorna una pregunta y resumen, sin cifras del modelo',async()=>{
 const {result}=await check(base,{summary:'Tienda',question:'¿Cómo cotizan?',rate:'99'});
 assert.deepEqual(Object.keys(result.draft),['summary','question']);
});
test('descarta informe incompleto',async()=>assert.equal((await check({...base,finish:true,conversation:'hay demoras'},{})).status,502));
test('respeta la lista de campos para el informe',async()=>{
 const body=Object.fromEntries('sector goal a0 pain0 risk0 owner0 currentMap focus0 approvedPlan0 targetMap decisionRule scope successRule due evidence'.split(' ').map(k=>[k,'Por confirmar']));
 const {result}=await check({...base,finish:true,conversation:'hay demoras'},{...body,price:'5000',approved:true});
 assert.deepEqual(result.draft,body);
});
