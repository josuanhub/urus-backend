(()=>{
'use strict';
const box=document.createElement('dialog');
box.style.cssText='padding:0;border:1px solid #385057;border-radius:18px;background:#081115;color:#eaf4f4;margin:auto;width:96vw;height:94dvh;max-width:1560px;max-height:96dvh';
document.body.append(box);
const host=document.createElement('div');box.append(host);const ui=host.attachShadow({mode:'open'});
ui.innerHTML=`<style>
*{box-sizing:border-box}main{font:15px/1.5 system-ui;min-height:100%;background:radial-gradient(ellipse at 66% 0,#103137,transparent 60%),#071013;color:#edf7f5;padding:22px}
header,.bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}header{padding-bottom:16px;border-bottom:1px solid #274144}h1,h2,p{margin:4px 0 11px}h1{font:30px Georgia;color:#ffe3a1}h2{font:600 17px system-ui}small,label{color:#b4cdca}label{display:block;margin:12px 0 5px}small{font-size:13px}button,select,input,textarea{font:inherit;padding:9px 11px;border:1px solid #385055;border-radius:9px;background:#0c1b20;color:#e9f7f4;max-width:100%}input,textarea,select{width:100%}textarea{resize:vertical}button{cursor:pointer;font-size:14px}button:hover,button.on{color:#82ffe6;border-color:#54d7c4}button:disabled{opacity:.5;cursor:wait}button.gold{background:#f1ce83;color:#1a190e;font-weight:650}section{display:grid;grid-template-columns:minmax(275px,30%) minmax(0,1fr);gap:18px}aside,article{min-width:0}article{padding:18px;background:#061012ab;border:1px solid #274144;border-radius:14px}#info{margin:12px 0;color:#7ce2cd;min-height:22px;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 monospace;max-height:50vh;overflow:auto;padding:13px;background:#08161a;border-radius:8px}pre.add{background:#102f28;color:#adffdf}pre.del{background:#331c21;color:#ffc9cd}#files{max-height:100px;overflow:auto;margin:6px 0}#files button{display:block;text-align:left;width:100%;border:0;padding:5px;overflow-wrap:anywhere}#files input{width:auto}#chosen{overflow-wrap:anywhere;color:#ffdea3}a{color:#73e5d1}nav{display:flex;gap:5px;flex-wrap:wrap;margin:12px 0}.track{padding:9px;border-bottom:1px solid #294146;overflow-wrap:anywhere}#map{position:relative;aspect-ratio:2.65;max-height:265px;margin:auto;background:radial-gradient(ellipse,#12373955,transparent 70%)}svg{position:absolute;width:100%;height:100%}.node{position:absolute;transform:translate(-50%,-50%);border-radius:30px;background:#122021;font-size:clamp(11px,1vw,15px);padding:9px;color:#acc3c3;white-space:nowrap}.node.lit{border-color:#64fdd7;box-shadow:0 0 14px #27ffcb4d;color:#cafff3}.node.hub{border-color:#f3ce83;color:#ffd98c}.node.live{animation:glow 1.3s infinite alternate}@keyframes glow{to{box-shadow:0 0 19px #52ffe4a0}}#detail{min-height:48px;color:#9cc4c2}#out{margin:10px 0;overflow-wrap:anywhere}iframe{width:100%;height:45vh;background:white;border:none}details{margin:8px 0}summary{cursor:pointer}#approve{margin-top:14px}#state{color:#f0d18e}
@media(max-width:830px){section{display:block}article{margin-top:15px;padding:10px}main{padding:12px}#map{aspect-ratio:1.6}.node{font-size:11px;padding:5px}}
</style>
<main><header><div><h1>⬡ URUS Studio</h1><small id="env">Ingeniería · studio/pruebas</small></div><div class=bar><button id="refresh">Actualizar</button><button id="close">Volver al chat</button></div></header>
<div id=info role=status></div><section><aside>
<h2>¿Qué quieres cambiar?</h2>
<textarea id=goal rows=3 maxlength=2200 placeholder="Describe el cambio y cómo sabremos que funciona."></textarea>
<div class=bar><button id=mic>Dictar</button><button id=say>Escuchar resumen</button><button id=quiet>Silenciar</button></div>
<label for=query>Buscar archivos permitidos</label><input id=query placeholder="Nombre o carpeta"><div id=files></div><small id=chosen></small>
<details><summary>Crear archivo o ajustar intentos</summary>
<label for=create>Ruta nueva opcional</label><input id=create placeholder="services/ejemplo.js">
<label for=limit>Consultas máximas por encargo</label><select id=limit><option value=1>1 · Ahorro</option><option value=2>2 · Corregir una vez</option><option value=3>3 · Corregir hasta dos veces</option></select></details>
<small>Se enviarán la instrucción y extractos de hasta tres archivos al modelo configurado. Evita datos privados. Solo se guarda en GitHub si apruebas.</small>
<div class=bar style="margin-top:12px"><button id=start class=gold>Preparar propuesta</button><button id=example>Ejemplo</button></div>
<label for=history>Historial técnico</label><select id=history></select></aside>
<article><div class=bar><h2>Actividad de ingeniería</h2><span id=state>En espera</span></div>
<div id=map></div><div id=detail>Selecciona un nodo para revisar la actividad registrada.</div>
<nav id=tabs></nav><div id=out></div><div id=actions></div></article></section></main>`;
const $=id=>ui.getElementById(id);
const el=(p,tag,text,cl='')=>{const a=document.createElement(tag);a.textContent=text;a.className=cl;p.append(a);return a};
const note=t=>$('info').textContent=t;
let catalog=[],sha='',selected=new Set(),job=null,timer,tab='Actividad',cursor=null,reading='',rec,seq=0,profiles=false;
const states={running:'Trabajando',review:'Espera tu aprobación',failed:'Detenido',cancelled:'Descartado',saved:'Rama creada',saving:'Guardando'};
async function api(path,payload){
 const r=await fetch('/v1/os-brain/engineering'+path,{method:payload?'POST':'GET',headers:{'Content-Type':'application/json','x-studio-password':password},cache:'no-store',body:payload?JSON.stringify(payload):undefined});
 const v=await r.json().catch(()=>({error:'Servidor no disponible.'}));
 if(!r.ok||v.error)throw Error(v.error||'Revisa la sesión.');
 return v;
}
function safe(fn){return async()=>{try{await fn()}catch(e){note(e.message)}}}
function files(){
 const div=$('files');div.replaceChildren();
 const matches=catalog.filter(p=>p.toLowerCase().includes($('query').value.toLowerCase()));
 for(const path of matches.slice(0,80)){
  const row=el(div,'div','');row.style.display='flex';
  const cb=el(row,'input','');cb.type='checkbox';cb.checked=selected.has(path);cb.setAttribute('aria-label','Seleccionar '+path);
  cb.onchange=()=>{if(cb.checked&&selected.size>=3){cb.checked=false;return note('Máximo tres archivos por encargo.')}cb.checked?selected.add(path):selected.delete(path);files()};
  el(row,'button',path).onclick=safe(async()=>{const r=await api('/file?sha='+sha+'&path='+encodeURIComponent(path));reading=path+'\n\n'+r.content;tab='Archivo';render()});
 }
 $('chosen').textContent=selected.size?[...selected].join(' · '):'Sin selección · Studio buscará por nombre o puedes marcar archivos.';
}
async function refresh(){
 const status=await api('/status');
 profiles=status.profiles;
 $('env').textContent=status.branch+' · '+(status.railway.environment||'local')+' · '+(status.railway.commit||'sin SHA').slice(0,9)+' · '+(profiles?'Perfiles cargados':'Sin paquete de perfiles');
 const h=$('history');h.replaceChildren();el(h,'option','Seleccionar encargo').value='';
 for(const r of status.rows)el(h,'option',states[r.state]+' · '+r.goal.slice(0,55)).value=r.id;
 if(job)h.value=job.id;
}
async function init(){
 note('Leyendo la rama de pruebas…');
 await Promise.all([refresh(),api('/files').then(r=>{catalog=r.files;sha=r.sha;files()})]);
 note(catalog.length+' archivos disponibles · '+sha.slice(0,9)+' · producción fuera de alcance');
 if(job)await follow(job.id);else render()
}
async function follow(id){
 const ticket=++seq;clearTimeout(timer);
 const next=await api('/jobs/'+id);
 if(ticket!==seq||!box.open)return;
 job=next;render();
 if(['running','saving'].includes(job.state))timer=setTimeout(safe(()=>follow(id)),2500);
 else await refresh();
}
const roles={'01':'Coordinación','02':'Arquitectura','03':'Ingeniería','04':'Diseño','08':'Pruebas','09':'Control'};
function map(events){
 const m=$('map');m.replaceChildren();
 const points={'01':[50,49],'02':[19,19],'03':[18,78],'04':[50,90],'08':[82,78],'09':[81,19]};
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');m.append(svg);
 for(const [id,[x,y]] of Object.entries(points)){
  const related=events.filter(e=>e.role===id||(['02','04'].includes(id)&&profiles&&e.action==='Generación'&&e.note.split('perfiles ')[1]?.split(', ').includes(String(Number(id)))));
  const line=document.createElementNS(ns,'line');
  for(const [k,v] of Object.entries({x1:'50%',y1:'49%',x2:x+'%',y2:y+'%',stroke:related.length?'#d4ba79':'#345052'}))line.setAttribute(k,v);
  svg.append(line);
  const b=el(m,'button',id+' '+roles[id],'node'+(id==='01'?' hub':'')+(related.length?' lit':'')+(job?.state==='running'&&events.at(-1)?.role===id?' live':''));
  b.style.left=x+'%';b.style.top=y+'%';b.onclick=()=>$('detail').textContent=related.length?related.map(e=>e.action+' · '+e.note).join(' / '):'Sin actividad registrada para este rol.';
 }
}
function render(){
 const events=(job?.events||[]).slice(0,cursor??undefined);map(events);
 $('state').textContent=states[job?.state]||'En espera';
 $('detail').textContent=events.at(-1)?.note||'Los nodos representan roles del flujo. Una consulta puede compartir perfiles.';
 $('tabs').replaceChildren();const o=$('out'),a=$('actions');o.replaceChildren();a.replaceChildren();
 for(const name of ['Actividad','Archivo','Cambios','Pruebas','Vista previa'])el($('tabs'),'button',name,name===tab?'on':'').onclick=()=>{tab=name;render()};
 const p=job?.proposal;
 if(tab==='Actividad'){
  if(job){
   el(o,'h2',job.goal);const bar=el(o,'div','','bar');
   for(const [label,val] of [['Inicio',0],['Anterior',Math.max(0,events.length-1)],['Siguiente',Math.min(job.events.length,events.length+1)],['En vivo',null]])el(bar,'button',label).onclick=()=>{cursor=val;render()};
   el(o,'small','Reproducción de eventos · '+events.length+' / '+job.events.length+' · sin llamadas a IA');
   for(const e of [...events].reverse())el(o,'div',new Date(e.at).toLocaleTimeString('es-PR')+' · '+e.action+' · '+e.note,'track');
  }else el(o,'p','Elige un archivo para leerlo o pulsa Ejemplo para preparar tu primer encargo. Podrás revisar cada cambio antes de crear una rama.');
 }else if(tab==='Archivo')el(o,'pre',reading||'Selecciona el nombre de un archivo.');
 else if(!p)el(o,'p','Todavía no hay propuesta que haya superado los controles.');
 else if(tab==='Cambios'){
  el(o,'h2',p.plan);el(o,'small','Base '+p.base.slice(0,9));
  for(const d of p.diff){el(o,'p',d.path+' · línea '+d.line);el(o,'pre',d.before||'Archivo nuevo','del');el(o,'pre',d.after,'add')}
 }else if(tab==='Pruebas'){
  for(const t of p.checks)el(o,'div','✓ '+t,'track');
  el(o,'pre',JSON.stringify(p.cases,null,2));el(o,'small','Las pruebas de texto y sintaxis no comprueban la aplicación completa.');
 }else{
  const pages=Object.entries(p.files).filter(([path])=>path.endsWith('.html'));
  if(!pages.length)el(o,'p','Este cambio no incluye una página HTML. Revisa el código en Cambios.');
  for(const [path,src] of pages){
   el(o,'p',path+' · Render estático sin scripts ni red');
   const frame=el(o,'iframe','');frame.title=path;frame.setAttribute('sandbox','');frame.referrerPolicy='no-referrer';
   const tpl=document.createElement('template');tpl.innerHTML=src;const doc=tpl.content;
   doc.querySelectorAll('meta,script,link,object,iframe,embed,base,form,svg,math').forEach(n=>n.remove());
   for(const node of doc.querySelectorAll('*'))for(const attr of [...node.attributes])if(!['class','style','id','type','placeholder'].includes(attr.name))node.removeAttribute(attr.name);
   frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';base-uri \'none\';form-action \'none\'">'+tpl.innerHTML;
  }
 }
 if(job&&['failed','cancelled','saved','review'].includes(job.state)){
  el(a,'button','Retomar instrucción').onclick=()=>{$('goal').value=job.goal;$('goal').focus();note('Instrucción recuperada. Verifica los archivos antes de iniciar un nuevo encargo.')};
 }
 if(job?.outcome){const link=el(a,'a','Revisar rama '+job.outcome.branch);link.href=job.outcome.url;link.target='_blank';link.rel='noopener'}
 if(['running','review'].includes(job?.state))el(a,'button',job.state==='running'?'Cancelar':'Descartar').onclick=safe(async()=>{const id=job.id;await api('/jobs/'+id+'/cancel',{});await follow(id)});
 if(job?.state==='review'&&tab==='Cambios'&&cursor===null)el(a,'button','Aprobar y crear rama','gold').onclick=safe(async()=>{
  const id=job.id;
  if(!confirm('¿Guardar estos cambios en una rama nueva de GitHub? No se fusionará ni desplegará.'))return;
  try{await api('/jobs/'+id+'/approve',{hash:p.hash,approved:true})}finally{await follow(id)}
 });
 if(job?.state==='review'&&(tab!=='Cambios'||cursor!==null))el(a,'button','Revisar cambios','gold').onclick=()=>{cursor=null;tab='Cambios';render()};
}
$('start').onclick=safe(async()=>{
 const payload={goal:$('goal').value.trim(),paths:[...selected],create:$('create').value.trim(),limit:Number($('limit').value),confirmed:true};
 if(!payload.goal)return note('Describe el cambio.');
 $('start').disabled=true;
 try{const r=await api('/jobs',payload);cursor=null;tab='Actividad';note('Encargo registrado.');await follow(r.id)}finally{$('start').disabled=false}
});
$('example').onclick=()=>{selected.clear();files();$('create').value='services/suma-piloto.js';$('create').parentElement.open=true;$('goal').value='Crea una función pura sumar(a,b) que devuelva la suma de dos números. Exporta con module.exports={sumar}. Incluye la prueba fn sumar con args [2,3] y expected 5. No uses imports.'};
$('history').onchange=safe(async()=>{if($('history').value){cursor=null;tab='Actividad';await follow($('history').value)}});
$('refresh').onclick=safe(init);
$('mic').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return note('Dictado no disponible en este navegador.');if(rec){rec.stop();return}
 const r=rec=new R;r.lang='es-PR';r.onresult=e=>$('goal').value+=' '+e.results[0][0].transcript;r.onerror=()=>note('No se pudo usar el micrófono.');r.onend=()=>{rec=null;$('mic').textContent='Dictar'};r.start();$('mic').textContent='Detener'};
$('quiet').onclick=()=>window.speechSynthesis?.cancel();
$('say').onclick=()=>{if(window.speechSynthesis){$('quiet').click();const u=new SpeechSynthesisUtterance(job?.proposal?.plan||$('detail').textContent);u.lang='es-PR';speechSynthesis.speak(u)}};
$('close').onclick=()=>box.close();
box.onclose=()=>{clearTimeout(timer);seq++;rec?.abort();$('quiet').click()};
document.getElementById('engineeringOpen').onclick=safe(async()=>{const instruction=document.getElementById('input').value.trim();
 if(instruction)$('goal').value=instruction.replace(/^\/ingenier[ií]a\s*/i,'');
 box.showModal();render();await init()});
})();
