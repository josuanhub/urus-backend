const test=require('node:test'),assert=require('node:assert/strict');
const {valid,mount}=require('../urus-core/direction');
const doc={day:'2026-12-13',vision:'',goal:'',project:'',study:'',apply:'',result:'',tasks:Array.from({length:3},()=>({text:'',done:false})),skills:[{name:'Caso',agent:'strategy',prompt:'Analiza el proceso'}]};
test('Valida prioridades y habilidades',()=>{
 assert.ok(valid(doc,['strategy']));
 assert.ok(!valid(doc,[]));
 assert.ok(!valid({...doc,tasks:[]},['strategy']));
 assert.ok(!valid({...doc,skills:doc.skills.concat(doc.skills)},['strategy']));
});
test('Rechaza ediciones simultáneas obsoletas',async()=>{
 let save;
 mount({get(){},post(_,f){save=f}},{query:async()=>({rowCount:0})},{AGENTS:{strategy:{}}});
 let status;
 await save({method:'POST',body:{rev:1,doc}},{set(){},status(s){status=s;return this},json(){}});
 assert.equal(status,409);
});
test('Selecciona el agente sin llamar al planificador externo',async()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const mod={exports:{}};
 vm.runInNewContext(fs.readFileSync('urus-core/master.js','utf8'),{module:mod,require:k=>k==='./registry'?require('../urus-core/registry'):k==='./memory'?{embed:async()=>null,personalContext:async()=>[],search:async()=>[]}:{}});
 const result=await mod.exports.understand({intent:'[agente:strategy] Analiza el proceso'});
 assert.equal(result.plan.steps[0].agent,'strategy');
 assert.equal(result.plan.steps[0].goal,'Analiza el proceso');
 assert.equal(result.planner.model,'operador');
});
