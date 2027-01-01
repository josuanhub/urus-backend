'use strict';
const {runJob}=require('../services/studio-engineering');
const assert=require('node:assert/strict');
const test=require('node:test');
const scan='urus-core/scan-enterprise.js', other='public/brain/scan.js';
const run=(generate,limit=3,paths=[scan],guard=async()=>{},event=async()=>{})=>runJob({
 repo:{catalog:async()=>({files:paths,sha:'a'.repeat(40)}),read:p=>require('node:fs').readFileSync(p,'utf8')},
 input:{mode:'explain',paths,limit,goal:'Revisa críticamente la auditoría anterior de Business Scan.'},generate,event,guard
});
test('dos cortes conservan notas solo en la tarea, sin exponerlas en eventos',async()=>{
 let n=0,total=0,events=[];
 const result=await run(async(prompt,budget,ids,opts)=>{
  total+=budget;n++;
  if(n===3){
   assert.match(prompt,/NOTA1/);assert.match(prompt,/NOTA2/);assert.doesNotMatch(prompt,/fantasma.js:L900/);
   return 'Conclusión final';
  }
  opts.onPartial('NOTA'+n+'\nfantasma.js:L900');
  throw Error('STUDIO_TRUNCATED');
 },3,[scan],async()=>{},async(...e)=>events.push(e));
 assert.equal(n,3);assert(total<=8400);assert.equal(result.plan,'Conclusión final');
 assert.doesNotMatch(JSON.stringify(events),/NOTA1/);
 await run(async p=>{assert.doesNotMatch(p,/NOTA1/);return 'otra tarea'},1);
});
test('investigación por grupos y síntesis',async()=>{
 let n=0;
 const r=await run(async p=>{
  const f=JSON.parse(p.slice(p.indexOf('{"goal"')));
  if(++n===1){assert.equal(Object.keys(f.context).length,1);return 'primer grupo'}
  assert.equal(Object.keys(f.context).length,2);assert.deepEqual(f.workingNotes,['primer grupo']);return 'síntesis';
 },3,[scan,other]);
 assert.equal(r.plan,'síntesis');assert.equal(n,2);
});
test('cortes persistentes respetan el máximo y nunca publican el fragmento',async()=>{
 let n=0;
 const r=await run(async(p,b,i,o)=>{n++;o.onPartial('privado');throw Error('STUDIO_TRUNCATED')},2);
 assert.equal(n,2);assert(r.localOnly);assert.doesNotMatch(JSON.stringify(r),/privado/);
});
test('cancelación después de un corte impide la consulta siguiente',async()=>{
 let n=0;
 await assert.rejects(run(async()=>{n++;throw Error('STUDIO_TRUNCATED')},3,[scan],async()=>{if(n)throw Error('cancelado')}),/cancelado/);
 assert.equal(n,1);
});
