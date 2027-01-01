'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Ops=require('../services/studio-dialog-operations');
const {runJob}=require('../services/studio-engineering');
const guard=async()=>{};
const a='services/total.js',b='public/total.js';
const files={[a]:'function total(a,b){return a-b}',[b]:'function label(n){return "Error "+n}'};
const repo={catalog:async()=>({sha:'a'.repeat(40),files:[a,b]}),read:async p=>files[p]};
test('instrumentación cuenta intentos reales, no eventos, y aplica el presupuesto',async()=>{
 const m=Ops.meter(repo,async()=>{throw Error('modelo')},1,guard);
 await m.repo.read(a);await m.repo.read(a);await m.repo.read('missing.js');
 await assert.rejects(m.generate(),/modelo/);await assert.rejects(m.generate(),/Límite/);
 assert.equal(m.snapshot().queries,1);assert.equal(m.snapshot().rereads,1);
 assert.deepEqual(m.snapshot().missing,['missing.js']);
});
test('recupera contexto solo para seguimiento y descarta texto sensible',()=>{
 const rows=[{files:[a,'private/x.js'],objective:'total'},{files:[b],objective:'password="secreto"'}];
 assert.deepEqual(Ops.previous(rows,'continúa').paths,[a]);
 assert.deepEqual(Ops.previous(rows,'otro asunto').history,[]);
});
test('dos archivos, rechazo, nueva generación, dos pruebas funcionales y aprobación pendiente',async()=>{
 let calls=0;
 const m=Ops.meter(repo,async prompt=>{
  calls++;
  if(calls===2)return '{"ok":false,"reason":"Corrige el contrato de total"}';
  if(calls===4)return '{"ok":true,"reason":"contrato verificado"}';
  if(calls===3)assert.match(prompt,/Corrige el contrato/);
  return JSON.stringify({plan:'Ajuste',edits:[{path:a,before:'a-b',after:'a+b'},{path:b,before:'Error ',after:'Total '}],cases:[{path:a,fn:'total',args:[4,3],expected:7},{path:b,fn:'label',args:[7],expected:'Total 7'}]});
 },4,guard);
 const r=await runJob({repo:m.repo,generate:m.generate,guard,event:guard,input:{meter:m,mode:'edit',paths:[a,b],goal:'Corrección multiarchivo',limit:4,verifyGoal:true}});
 assert.equal(m.data.rejected,1);assert.equal(m.data.retries,1);assert.equal(m.snapshot().queries,4);assert(r.hash);
 assert.equal(r.checks.filter(c=>c.startsWith('QuickJS')).length,2);
});
test('un solo archivo no satisface un cambio multiarchivo',async()=>{
 await assert.rejects(runJob({repo,guard,event:guard,input:{mode:'edit',goal:'Cambio multiarchivo',paths:[a,b],limit:1},generate:async()=>JSON.stringify({plan:'incompleto',edits:[{path:a,before:'a-b',after:'a+b'}],cases:[{path:a,contains:'a+b'}]})}),/segundo archivo/);
});
test('8 de 10 exige las tres categorías y diez evaluaciones',()=>{
 const wins=['backend','multiarchivo','visual',...Array(5).fill('otro')].map(category=>({category,success:true}));
 assert(!Ops.score(wins).threshold);assert(Ops.score([...wins,{},{}]).threshold);
 assert(!Ops.score([...wins.slice(1),{success:true},{},{}]).threshold);
});
test('ensayos, entregas sin verificar y dobles votos no cuentan',()=>{
 const row={metrics:{},dialog_project:'General',state:'saved',outcome:{requested:true,sha:'abc'},proposal:{rationale:'ok',checks:['ok'],files}};
 const body={category:'multiarchivo',success:true,independent:true,checked:true};
 assert.throws(()=>Ops.assess(row,body,'old'));
 assert.throws(()=>Ops.assess({...row,dialog_project:'STUDIO_QA'},body,'abc'));
 assert.throws(()=>Ops.assess({...row,assessment:{}},body,'abc'));
 assert(Ops.assess(row,body,'abc').success);
});
test('investiga lagunas identificables sin adivinar archivos ambiguos o reservados',()=>{
 const list=[a,b,'urus-core/scan.js','private/internal.js'];
 assert.deepEqual(Ops.gaps('No inspeccioné scan.js, total.js ni private/internal.js',list,{}),['urus-core/scan.js']);
 assert.deepEqual(Ops.gaps('No inspeccioné scan.js',list,{'urus-core/scan.js':{}}),[]);
});
