'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {orchestrate}=require('../services/studio-engineering');
const scan='public/brain/scan.js',timeline='services/studio-timeline.js';
const goal='Verifica capacidades, conexiones y versión. Después investiga Business Scan. No modifiques nada.';
async function run(decision,{failure=false,limit=2,prior,question=goal}={}){
 const reads=[],events=[],calls=[];
 let catalogs=0;
 const repo={
  async catalog(){
   if(++catalogs===1&&failure)throw Error('offline');
   return {sha:'a'.repeat(40),files:[scan,timeline],readable:[scan,timeline]};
  },
  async read(path){reads.push(path);return 'function scan(){}'},
  commit:assert.fail,promote:assert.fail
 };
 const result=await orchestrate({repo,input:{mode:'auto',goal:question,paths:[scan],limit,prior},
  guard:async()=>{},event:async(...args)=>events.push(args),
  generate:async prompt=>{
   calls.push(prompt);
   return prompt.startsWith('COORDINAR')?JSON.stringify(decision):'Informe de Business Scan';
  }});
 assert.ok(result.report);
 assert.ok(!result.diff);
 assert.ok(calls.length<=limit);
 return {result,reads,events,calls};
}
const combined={action:'explain',capabilities:true,terms:['scan']};
for(const decision of [combined,{action:'capabilities',research:true}]){
 test('capacidades e investigación · '+decision.action,async()=>{
  const {result,reads,calls}=await run(decision);
  assert.match(result.plan,/GitHub .*aaaaaaaaa[^]*Informe de Business Scan/);
  assert.equal(result.objective,goal);
  assert.ok(reads.includes(scan)&&reads.includes(timeline));
  assert.equal(calls.length,2);
 });
}
test('solo capacidades no analiza archivos del proyecto',async()=>{
 const {reads,calls,result}=await run({action:'capabilities'},{question:'¿Qué puedes hacer?'});
 assert.deepEqual(reads,[timeline]);
 assert.equal(calls.length,1);
 assert.match(result.plan,/aprobación/);
});
test('investigación independiente conserva el informe original',async()=>{
 const {result}=await run({action:'explain'},{question:'Investiga Business Scan'});
 assert.equal(result.plan,'Informe de Business Scan');
});
test('lectura inicial fallida no impide investigar después',async()=>{
 const {result}=await run(combined,{failure:true});
 assert.match(result.plan,/No pude completar[^]*Informe de Business Scan/);
});
test('presupuesto insuficiente no dispara otra llamada',async()=>{
 const {result,calls}=await run(combined,{limit:1});
 assert.match(result.plan,/límite/);
 assert.equal(calls.length,1);
});
