'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {check,isolated}=require('./studio-checks');
const timeline='services/studio-timeline.js',engine='services/studio-engineering.js';
const snapshot=p=>fs.readFile(path.resolve(__dirname,'..',p),'utf8');
async function verify(files={}){
 const src=files[timeline]??await snapshot(timeline);
 const core=await snapshot(engine);
 // No Node imports, credentials or I/O are exposed to the guest.
 await isolated(`(()=>{const module={exports:{}}, require=()=>({});
 ${core}
 return tracing('Mejora la trazabilidad') && !tracing('Micrófono') &&
 select(['public/home/index.html','public/studio/engineering.js'],'RUN GOVERN REPLAY AUDIT')[0]==='public/studio/engineering.js'
 })()`);
 const rows=[{role:'01',action:'Inicio'},{role:'03',action:'Generación'},{role:'09',action:'Coherencia'},{role:'08',action:'Bloqueo'}];
 for(const list of [[],rows]){
  await isolated(`(()=>{const module={exports:{}};
  ${src}
  const events=${JSON.stringify(list)}, copy=JSON.stringify(events);
  const x=module.exports.summarize(events);
  return x.events===events.length && x.queries===${list.length?2:0} && x.controls===${list.length?1:0} && x.blocks===${list.length?1:0} && JSON.stringify(events)===copy
  })()`);
 }
 return ['QuickJS · selección del módulo correcto','QuickJS · historial vacío','QuickJS · consultas, controles y bloqueos sin alterar eventos'];
}
async function run(task){
 if(task==='trazabilidad')return verify();
 if(task==='sintaxis'){
  const entries=await Promise.all([engine,timeline,'public/studio/index.html','public/studio/engineering.js'].map(async p=>[p,await snapshot(p)]));
  return check(Object.fromEntries(entries));
 }
 throw Error('Solicitud de pruebas desconocida.');
}
module.exports={verify,run,timeline,engine};
