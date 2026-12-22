const test=require('node:test'),assert=require('node:assert/strict');
const {mount}=require('../urus-core/scan');
async function post(body){
 let handler;
 mount({get(){},post(path,f){if(path==='/scans/pdf')handler=f}},null);
 const res={status(code){this.code=code;return this},set(k,v){this.cache=v},json(x){this.data=x}};
 await handler({body},res);
 return res;
}
const pages=Array.from({length:6},(_,i)=>[{kind:'title',text:'Sección '+(i+1)}]);
test('PDF privado de seis hojas, texto seleccionable y sin caché',async()=>{
 const r=await post({name:'URUS',pages});
 assert.equal(r.cache,'no-store');
 const file=Buffer.from(r.data.pdf,'base64');
 assert.equal(file.toString('ascii',0,5),'%PDF-');
 assert.equal((file.toString('latin1').match(/\/Type \/Page\b/g)||[]).length,6);
});
test('rechaza estructuras ajenas al informe y tamaños excesivos',async()=>{
 for(const invalid of [[],[...pages.slice(1),[{kind:'html',text:'x'}]],[...pages.slice(1),[{kind:'text',text:'x'.repeat(16001)}]]]){
   assert.equal((await post({name:'URUS',pages:invalid})).code,400);
 }
});
test('el informe ampliado conserva las doce secciones y añade continuaciones si hacen falta',async()=>{
 const extended=pages.concat(pages);
 for(const [text,count] of [['Hoja breve',12],['Texto para una continuación. '.repeat(260),13]]){
   const r=await post({name:'Demo',pages:[...extended.slice(0,11),[{kind:'text',text}]]});
   const data=Buffer.from(r.data.pdf,'base64').toString('latin1');
   const total=data.match(/\/Type \/Page\b/g).length;
   assert.ok(count===12?total===12:total>=count);
 }
});
