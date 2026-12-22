const test=require('node:test'),assert=require('node:assert/strict');
const {mount}=require('../urus-core/scan');
const sample={quote:'Se duplican tareas',pain:'Doble trabajo',automation:'Proponer y aprobar',measure:'Medir minutos',question:'¿Cuántas veces?'};
async function invoke(body,draft=sample,reason='stop'){
 let action,request;
 mount({get(){},post(p,f){if(p==='/scans/assist')action=f}},{query:async()=>({})},{scanModel:async opts=>{
 request=opts;return {choices:[{finish_reason:reason,message:{content:JSON.stringify(draft)}}]};
 }});
 const res={code:200,set(){},status(c){this.code=c;return this},json(x){this.data=x}};
 await action({body},res);return {...res,request};
}
test('usa evidencia y respuesta sin enviar el expediente completo',async()=>{
 const r=await invoke({answer:sample.quote,conversation:'Anterior',evidence:'Registro',name:'Privado',refs:'Privado'});
 assert.deepEqual(r.data.draft,sample);
 const input=JSON.parse(r.request.messages[1].content);
 assert.equal(input.conversation,'Anterior');assert.equal(input.evidence,'Registro');assert.ok(!('name' in input||'refs' in input));
});
test('omite citas inventadas y respuestas parciales',async()=>{
 assert.equal((await invoke({notes:'Otro caso'})).code,502);
 assert.equal((await invoke({notes:sample.quote},sample,'length')).code,502);
 assert.equal((await invoke({notes:sample.quote},{...sample,measure:''})).code,502);
});
test('sin datos o con notas demasiado largas evita llamadas',async()=>{
 for(const notes of ['',{},'z'.repeat(4001)]){const r=await invoke({notes});assert.equal(r.code,400);assert.ok(!r.request)}
});
