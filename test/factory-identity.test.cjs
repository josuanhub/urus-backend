const {test}=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../services/brain-factory');
const sample=title=>({title,html:'<main>Catálogo</main>',css:'main{display:grid}',js:'async function start(){const v=await urus.load();await urus.save({},v.version)}'});
test('Factory vuelve a pedir un nombre si impone la marca del constructor',async()=>{
 const stack=[{arquitecto:'Crear',constructor:'Generar',verificador:'Verificar'},{acceptance:['guardar']},sample('URUS Catálogo'),sample('Norte'),{passed:true,issues:[]}];
 const ids=[];
 const r=await build({intent:'Crea una plataforma: catálogo',context:{},emit:async()=>{},saveTeam:async()=>{},generate:async(p,n,roles)=>{ids.push(roles);return JSON.stringify(stack.shift())}});
 assert.equal(r.factory.app.title,'Norte');
 assert.deepEqual(ids,[[1],[2,4],[3],[3],[8]]);
});
