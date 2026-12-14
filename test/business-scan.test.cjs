const test=require('node:test'),assert=require('node:assert/strict');
const {mount}=require('../urus-core/scan');
const key='abcdefab-1234-4321-abcd-123456789012';
function setup(){
 const handlers={},api={get(){},post(path,fn){handlers[path]=fn}};
 let version=0;
 mount(api,{query:async(sql,args)=>{
   if(!args)return {};
   if(version!==args[1])return {rows:[],rowCount:0};
   return {rows:[{rev:++version}],rowCount:1};
 }},{IMPL:{web_search:async input=>({results:[{url:'javascript:invalid'},{url:'https://example.org',title:input.query}]})}});
 return async(body,path='/scans')=>{
   const res={code:200,set(){},status(code){this.code=code;return this},json(data){this.data=data}};
   await handlers[path]({body},res);return res;
 };
}
test('Scan conserva revisiones y rechaza escrituras obsoletas',async()=>{
 const call=setup(),body={id:key,doc:{name:'Prueba'},rev:0};
 assert.equal((await call(body)).data.rev,1);
 assert.equal((await call(body)).code,409);
 assert.equal((await call({...body,rev:1})).data.rev,2);
});
test('Scan rechaza expedientes sin nombre y campos no textuales',async()=>{
 const call=setup();
 for(const doc of [{name:' '},{name:'Caso',field:{}},{name:'a'.repeat(121)}])assert.equal((await call({id:key,doc,rev:0})).code,400);
});
test('Investigación solo envía consulta y devuelve enlaces web',async()=>{
 const r=await setup()({query:'Negocio ejemplo',notes:'privado'},'/scans/research');
 assert.deepEqual(r.data.items,[{url:'https://example.org',title:'Negocio ejemplo'}]);
});