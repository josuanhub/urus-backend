'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {projectNote,coordinate}=require('../services/studio-dialog');
test('Studio solo registra información de proyecto declarada explícitamente',()=>{
 for(const [key,kind] of [['Recuerda que','Nota'],['Mi objetivo es','Objetivo'],['Decisión:','Decisión'],['Aprendizaje:','Aprendizaje']]){
  assert.deepEqual(projectNote(key+' priorizar la demo'),{kind,text:'priorizar la demo'});
 }
 for(const goal of ['¿Qué recuerdas?','Aprendizaje automático','Mi objetivo es vender?','Recuerda probar esto','Decisión: '+ 'x'.repeat(1001)])assert.equal(projectNote(goal),null);
});
test('el coordinador puede iniciar una lectura ante una duda concreta sin editar',async()=>{
 const choice=await coordinate({goal:'¿Cómo se conecta el panel con la base de datos?',prior:{project:'GENERAL'},generate:async()=>JSON.stringify({action:'chat',research:true,terms:['panel']}),event:async()=>{},guard:async()=>{}});
 assert.equal(choice.action,'explain');
 assert.deepEqual(choice.terms,['panel']);
});
