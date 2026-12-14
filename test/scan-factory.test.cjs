const test=require('node:test'),assert=require('node:assert/strict');
const {analyze,prepare,mount}=require('../urus-core/scan-factory');
const input={name:'Prueba',notes:'Busco plantillas por carpeta',price:'99',transcript:'Quiero ordenar las plantillas.'};
const sample={resumen_ejecutivo:'Caso ficticio',procesos:[{nombre:'Protocolos',cita:'Busco plantillas por carpeta'},{nombre:'Facturas',cita:'Pago demasiado al mes'}],preguntas_faltantes:['¿Cuánto tarda?'],precio_setup:5000};
test('Scan usa una consulta y conserva solo citas literales',async()=>{
 let calls=0;
 const data=prepare(input);
 assert(!data.price);
 const out=await analyze(data,async()=>{calls++;return JSON.stringify(sample)});
 assert.equal(calls,1);assert.equal(out.processes[0].cite,input.notes);assert(!out.processes[1].cite);assert(!out.precio_setup);
});
test('Scan rechaza resultados incompletos y contexto vacío',async()=>{
 assert.equal(prepare({name:'Prueba'}),null);
 await assert.rejects(analyze(input,async()=>'{}'));
});
test('Scan requiere autorización antes de consumir IA',async()=>{
 const routes={};let calls=0;
 mount({post:(k,f)=>routes[k]=f},async()=>{calls++;return JSON.stringify(sample)});
 const res={set(){},status(c){this.code=c;return this},json(d){this.data=d}};
 await routes['/scans/factory']({body:{doc:input}},res);
 assert.equal(calls,0);assert.equal(res.code,400);
 await routes['/scans/factory']({body:{doc:input,approved:true}},res);
 assert.equal(calls,1);assert(res.data.ok);
});
test('PDF ejecutivo con cabecera y varias páginas',async t=>{
 try{require.resolve('pdfkit')}catch{return t.skip('pdfkit no instalado en este entorno')}
 const routes={};mount({post:(k,f)=>routes[k]=f});
 const res={set(){},status(){return this},json(d){this.data=d}};
 await routes['/scans/report']({body:{rows:Array.from({length:60},()=>({kind:'P',text:'Diagnóstico y propuesta. '.repeat(10)}))}},res);
 assert(res.data.ok);const bytes=Buffer.from(res.data.file,'base64');
 assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
 assert(bytes.toString('latin1').match(/\/Type \/Page\b/g).length>1);
});
test('Scan admite cero o una pregunta y conserva la última aclaración',async()=>{
 const data=prepare({...input,dialogue:'a'.repeat(1100)+'empresa URUS'});
 for(const questions of [[],['¿Qué falta?','Otra']]){
   const result=await analyze(data,async prompt=>{
     assert(prompt.includes('empresa URUS'));
     return JSON.stringify({...sample,preguntas_faltantes:questions});
   });
   assert.deepEqual(result.questions,questions.slice(0,1));
 }
});
