'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {check,isolated}=require('./studio-checks');
const governance=require('./studio-governance');
const timeline='services/studio-timeline.js',engine='services/studio-engineering.js';
const snapshot=p=>fs.readFile(path.resolve(__dirname,'..',p),'utf8');
async function verify(files={}){
 const strategy=files[governance.strategy];
 const [tags,plan]=await Promise.all([governance.annotations(strategy),governance.decide({goal:'Auditar trazabilidad',trace:true,design:false,attempt:2,failure:'Ancla inválida'},strategy)]);
 if(!tags.has('09Aprobado')||!plan.roles.includes(9)||!plan.repair)throw Error('Prueba de estrategia fallida.');
 const src=files[timeline]??await snapshot(timeline);
 const core=await snapshot(engine);
 // No Node imports, credentials or I/O are exposed to the guest.
 await isolated(`(()=>{const module={exports:{}}, require=()=>({});
 ${core}
 return tracing('Mejora la trazabilidad') && !tracing('Micrófono') &&
 select(['public/home/index.html','public/studio/engineering.js'],'RUN GOVERN REPLAY AUDIT')[0]==='public/studio/engineering.js'
 })()`);
 const uiPath='public/studio/engineering.js';
 const ui=files[uiPath]??await snapshot(uiPath);
 const replay=ui.match(/function replayFrame\(job,cursor\)\{[\s\S]*?\n\}/)?.[0];
 if(!replay)throw Error('REPLAY sin función de lectura.');
 const rows=[{role:'01',action:'Inicio'},{role:'03',action:'Generación'},{role:'09',action:'Coherencia'},{role:'08',action:'Bloqueo'}];
 for(const list of [[],rows]){
  await isolated(`(()=>{const module={exports:{}};
  ${src}
  const events=${JSON.stringify(list)}, copy=JSON.stringify(events);
  const x=module.exports.summarize(events);
  ${replay}
  const job={id:'control',events,state:'diagnosed',summary:x};
  const first=replayFrame(job,0), partial=replayFrame(job,1), live=replayFrame(job,null);
  if(first.events.length||partial.events.length!==Math.min(1,events.length)||'summary' in partial||'state' in partial||live.events.length!==events.length||live.summary!==x)return false;
  return x.events===events.length && x.queries===${list.length?2:0} && x.controls===${list.length?1:0} && x.blocks===${list.length?1:0} && JSON.stringify(events)===copy
  })()`);
 }
 return ['QuickJS · clasificación de eventos y recuperación','QuickJS · selección del módulo correcto','QuickJS · REPLAY y AUDIT sin eventos futuros','QuickJS · consultas, controles y bloqueos sin alterar eventos'];
}
async function run(task){
 if(task==='business-scan')return require('./studio-runner-scan').verify();
 if(task==='trazabilidad')return verify();
 if(task==='sintaxis'){
  const entries=await Promise.all([engine,timeline,'services/studio-response.js',governance.strategy,'services/studio-governance.js','public/studio/index.html','public/studio/engineering.js'].map(async p=>[p,await snapshot(p)]));
  return check(Object.fromEntries(entries));
 }
 throw Error('Solicitud de pruebas desconocida.');
}
module.exports={verify,run,timeline,engine};
