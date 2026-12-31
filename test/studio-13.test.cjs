'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {coordinate}=require('../services/studio-dialog');
const {orchestrate}=require('../services/studio-engineering');
const guard=async()=>{},event=guard;
const decide=(goal,objective,action='edit')=>coordinate({goal,prior:{objective},guard,event,
 generate:async()=>JSON.stringify({action,reply:'Compara el tiempo antes y después.',subject:'Business Scan'})});
test('una opinión no crea un borrador aunque el modelo lo sugiera',async()=>{
 const goal='Estoy pensando en cambiar Business Scan. ¿Qué opinas?';
 for(const action of ['edit','chat']){
  const result=await orchestrate({input:{mode:'auto',limit:4,goal},guard,event,repo:{catalog:assert.fail},
   generate:async()=>JSON.stringify({action,reply:'Compara el tiempo antes y después.'})});
  assert.equal(result.kind,'chat');assert.ok(result.report);assert.equal(result.objective,goal);
 }
});
test('investigación contextual conserva el módulo y excluye editar',async()=>{
 const d=await decide('Investiga cómo funciona y qué falta','Estoy pensando en cambiar Business Scan');
 assert.equal(d.action,'explain');assert.match(d.goal,/Business Scan/);
});
test('sin una decisión concreta se pide contexto incluso si el modelo intenta editar',async()=>{
 for(const prior of ['', 'Estoy pensando en cambiar Business Scan. ¿Qué opinas?', 'Solo lectura. Añade una tabla'])
  assert.equal((await decide('Dale, hazlo',prior)).action,'clarify');
});
test('un mandato breve puede retomar el objetivo de un borrador',async()=>{
 const d=await decide('Dale, hazlo','Añade la fecha local en el informe de Business Scan');
 assert.equal(d.action,'edit');assert.match(d.goal,/fecha local/);
});
