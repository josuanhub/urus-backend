'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {build,mount}=require('../services/client-zero');
test('La plantilla de cliente cero cumple el contrato de datos de Factory',()=>{
 const app=build();
 assert.match(app.js,/urus\.load/);assert.match(app.js,/urus\.save/);
 assert.doesNotMatch(app.js,/fetch\(|localStorage|sessionStorage/);
});
test('La creación requiere confirmación y reabre el mismo piloto sin sobrescribirlo',async()=>{
 let call,inserted,queries=0;
 mount({post(path,handler){call=handler}},{
   async query(sql,args){
     queries++;
     if(sql.startsWith('INSERT INTO os_runs')){
       if(inserted)return {rowCount:0};
       inserted=args;return {rowCount:1};
     }
     return {rowCount:1};
   }
 });
 const res={set(){},status(c){this.code=c;return this},json(d){this.data=d}};
 await call({body:{}},res);assert.equal(res.code,400);assert.equal(queries,0);
 const request={body:{approve:'urus-operator-v1'}};
 await call(request,res);assert.equal(res.data.created,true);
 const id=res.data.id;assert.equal(JSON.parse(inserted[4]).factory.app.title,build().title);
 await call(request,res);assert.equal(res.data.id,id);assert.equal(res.data.created,false);
});