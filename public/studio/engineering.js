(()=>{
'use strict';
const box=document.createElement('div');
box.id='studio-engineering';box.hidden=true;document.body.append(box);
const ui=box.attachShadow({mode:'open'});
ui.innerHTML=`<style>
*{box-sizing:border-box}main{--line:#303032;--gold:#f3d48c;--soft:#aaa9ac;display:grid;grid-template-columns:245px minmax(0,1fr) 320px;height:100dvh;font:14px/1.55 system-ui,sans-serif;background:#101011;color:#efeeee;color-scheme:dark}
aside,article,section{min-width:0;min-height:0}aside,article{background:#161617;padding:18px 15px;overflow:auto;scrollbar-width:thin}aside{border-right:1px solid var(--line);display:flex;flex-direction:column;gap:13px}article{border-left:1px solid var(--line)}
section{display:flex;flex-direction:column}header,.bar,nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{padding:12px 20px;border-bottom:1px solid var(--line);justify-content:space-between}h1{font:23px Georgia;color:var(--gold);margin:0}h2{font-size:16px;margin:0 0 10px}small,label,summary{color:var(--soft);font-size:12px}b{font-weight:600}button,select,input,textarea{font:inherit;color:inherit;background:#202022;border:1px solid #39393c;border-radius:9px;padding:8px 11px;max-width:100%}input,textarea,select{width:100%}button,summary{cursor:pointer}button:hover,button.on{background:#332f24;color:var(--gold);border-color:#786442}button:disabled{opacity:.45;cursor:wait}.gold{background:var(--gold);color:#18140c;font-weight:600;border:0}.gold:hover{background:#ffe5ae;color:#18140c}button:focus-visible,textarea:focus-visible,input:focus-visible{outline:2px solid var(--gold)}#env,#chosen{overflow-wrap:anywhere}#env{padding:12px 0;border-block:1px solid var(--line)}#info{font-size:12px;color:#b2d9ce;overflow-wrap:anywhere}#files{overflow:auto;max-height:32vh;scrollbar-width:thin}#files button,#recent button{width:100%;display:block;text-align:left;padding:7px;background:transparent;border:0;font-size:13px;overflow-wrap:anywhere}#recent button{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}#recent button:hover,#files button:hover{background:#2a2928}#files input{width:auto;accent-color:#eac983}#history{font-size:12px}#state{font-size:12px;color:var(--gold)}#scroll{overflow:auto;flex:1;scrollbar-width:thin}#out,#actions,footer{width:min(92%,840px);margin:auto;overflow-wrap:anywhere}#out{padding:26px 0 12px}#actions{padding-bottom:20px;display:flex;gap:8px;flex-wrap:wrap}.intro{margin:clamp(25px,11vh,140px) auto 30px;max-width:580px}.intro h2{font-size:clamp(28px,3vw,44px);font-weight:500;letter-spacing:-.04em;line-height:1.14}.intro p{font-size:16px;color:#b6b6b8}.intro button{display:block;text-align:left;width:100%;margin:10px 0;padding:13px 18px;background:#19191b}.intro button:before{content:'↗';margin-right:14px;color:var(--gold)}.bubble{padding:13px 18px;white-space:pre-wrap;border-radius:16px 16px 3px 16px;background:#272728;margin:0 0 22px auto;width:fit-content;max-width:90%}footer{padding:10px 0 17px}.composer{border-radius:18px;border:1px solid #424245;background:#1c1c1e;padding:12px}.composer:focus-within{border-color:#948058}textarea{resize:vertical;max-height:28vh;background:transparent;border:0;padding:6px;font-size:16px}textarea:focus-visible{outline:0}.composer .bar{justify-content:space-between}.composer button,nav button,article button{font-size:13px}.composer small{display:block;margin:6px}nav{padding:9px 16px;border-bottom:1px solid var(--line);gap:4px}nav button{border:0;background:transparent;color:#bebec1;padding:6px 10px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 monospace;padding:12px;background:#19191a;border-radius:8px}pre.add{background:#102e23;color:#b1f4ce}pre.del{background:#381d22;color:#ffb9bf}a{color:#8ae7d5}.track{padding:12px 0;border-bottom:1px solid var(--line)}#map{position:relative;height:235px;margin:10px 0;background:radial-gradient(ellipse,#162521,transparent 70%)}svg{position:absolute;width:100%;height:100%}.node{position:absolute;transform:translate(-50%,-50%);border-radius:25px;background:#19191a;font-size:11px;padding:7px;white-space:nowrap;color:#aaa}.node.lit{border-color:#4fb89d;box-shadow:0 0 13px #27ffcb24;color:#cafff3}.node.hub{border-color:#f3ce83;color:#ffd98c}.node.live{animation:glow 1.3s infinite alternate}@keyframes glow{to{box-shadow:0 0 18px #52ffe4a0}}#detail{color:#c2c5c4;overflow-wrap:anywhere;min-height:50px}article details{border-top:1px solid var(--line);margin:16px 0;padding-top:16px}label{display:block;margin:8px 0}iframe{width:100%;height:49vh;background:white;border:none}#tools,#activity{display:none}
@media(max-width:1100px){main{grid-template-columns:225px minmax(0,1fr)}article{display:none}#activity{display:inline}main.showActivity article{display:block;position:fixed;right:0;width:min(95vw,330px);top:65px;bottom:0;z-index:3;box-shadow:0 0 20px black}}
@media(max-width:760px){main{display:block}section{height:100dvh}aside{display:none}#tools{display:inline}main.showTools aside{display:flex;position:fixed;top:66px;bottom:0;width:260px;z-index:4;box-shadow:0 0 25px black}header{padding:10px}header strong{display:none}nav{padding:5px}nav button{font-size:12px;padding:4px}.intro{margin-top:12px}.intro p{font-size:14px}.composer{padding:7px}.composer button{font-size:12px;padding:7px}footer{padding-bottom:8px}#info{font-size:11px}}
</style>
<main>
<aside><h1>⬡ URUS Studio</h1><button id=new>＋ Nueva tarea</button><button id=close>↩ Chat de proyectos</button>
<small id=env>studio/pruebas</small>
<b>Archivos</b><input id=query placeholder="Buscar en el repositorio"><div id=files></div><small id=chosen></small>
<b>Tareas recientes</b><div id=recent></div><select aria-label="Historial técnico" id=history></select></aside>
<section><header><button id=tools>Archivos</button><strong>urus-backend　/　Ingeniería</strong><span id=state>En espera</span><button id=activity>Agentes</button><button id=refresh>Actualizar</button></header>
<nav id=tabs></nav><div id=scroll><div id=out></div><div id=actions></div></div>
<footer><div id=info role=status></div>
<div class=composer><textarea id=goal rows=3 maxlength=2200 aria-label="Instrucción" placeholder="Describe el problema o el cambio que necesitas…"></textarea>
<div class=bar><div><button id=mic>Dictar</button> <button id=say>Escuchar</button> <button id=quiet aria-label="Silenciar">■</button></div>
<div><button id=diagnose>Diagnosticar</button> <button class=gold id=start>Proponer ↑</button></div></div></div>
<small id=budget>Diagnóstico local sin IA · Proponer envía extractos al modelo · GitHub requiere aprobación.</small></footer></section>
<article><h2>Actividad del equipo</h2><small>Roles y consultas compartidas</small><div id=map></div><div id=detail></div>
<details open><summary>Configuración del encargo</summary><label for=create>Nuevo archivo · opcional</label><input id=create placeholder="services/ejemplo.js">
<label for=limit>Máximo de consultas</label><select id=limit><option value=1>1 · Ahorro</option><option value=2>2 · Una corrección</option><option value=3>3 · Dos correcciones</option></select></details>
<button id=example>Probar con un ejemplo</button></article></main>
`;
const $=id=>ui.getElementById(id);
const el=(p,tag,text,cl='')=>{const a=document.createElement(tag);a.textContent=text;a.className=cl;p.append(a);return a};
const note=t=>$('info').textContent=t;
let parentJob=null,catalog=[],sha='',selected=new Set(),job=null,timer,tab='Actividad',cursor=null,reading='',rec,seq=0,profiles=false;
const states={diagnosed:'Diagnóstico listo',running:'Trabajando',review:'Espera tu aprobación',failed:'Detenido',cancelled:'Descartado',saved:'Rama creada',saving:'Guardando'};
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
  el(row,'button',path).onclick=safe(async()=>{const r=await api('/file?sha='+sha+'&path='+encodeURIComponent(path));hideMenus();reading=path+'\n\n'+r.content;tab='Archivo';render()});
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
 $('recent').replaceChildren();
 for(const row of status.rows.slice(0,5)){
  const b=el($('recent'),'button',row.goal);b.title=row.goal;
  b.onclick=()=>{h.value=row.id;h.onchange();hideMenus()};
 }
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
 if(ticket!==seq||box.hidden)return;
 job=next;render();
 if(job.state==='failed')note(job.events.at(-1)?.note||'Revisa la actividad.');
 if(job.state==='diagnosed')note('Análisis disponible · sin escritura en GitHub');
 if(job.state==='review')note('Abre Cambios para revisar el parche.');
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
 for(const name of ['Actividad','Archivo','Cambios','Pruebas','Vista previa'])el($('tabs'),'button',name,name===tab?'on':'').onclick=()=>{tab=name;$('scroll').scrollTop=0;render()};
 const p=job?.proposal;
 if(tab==='Actividad'){
  if(job){
   el(o,'div',job.goal,'bubble');
   if(p?.previous){el(o,'button','Abrir versión anterior').onclick=safe(()=>follow(p.previous))}
   if(p?.report&&cursor===null){
    el(o,'h2','Diagnóstico');el(o,'p',p.plan);
    for(const line of p.evidence)el(o,'div',line,'track')
   }else if(job.state==='review'&&cursor===null){el(o,'h2','Cambio listo para revisar');el(o,'p',p.plan)}
   else if(job.state==='failed'&&cursor===null){el(o,'h2','La tarea se detuvo');el(o,'p',job.events.at(-1)?.note||'Revisa el historial.')}
   const bar=el(o,'div','','bar');
   for(const [label,val] of [['Inicio',0],['Anterior',Math.max(0,events.length-1)],['Siguiente',Math.min(job.events.length,events.length+1)],['En vivo',null]])el(bar,'button',label).onclick=()=>{cursor=val;render()};
   el(o,'small','Reproducción de eventos · '+events.length+' / '+job.events.length+' · sin llamadas a IA');
   for(const e of [...events].reverse())el(o,'div',new Date(e.at).toLocaleTimeString('es-PR')+' · '+e.action+' · '+e.note,'track');
  }else{
   const intro=el(o,'div','','intro');el(intro,'h2','¿Qué vamos a construir?');
   el(intro,'p','Escribe una tarea. Studio puede inspeccionar el código, proponer un cambio y comprobarlo antes de que lo apruebes.');
   el(intro,'button','Diagnosticar Jarvis y WhatsApp').onclick=()=>{reset();$('goal').value='Jarvis no responde por WhatsApp. Revisa las rutas de entrada y los avisos.';$('diagnose').click()};
   el(intro,'button','Preparar una función con pruebas').onclick=()=>$('example').click();
   el(intro,'button','Explorar archivos de Studio').onclick=()=>{$('query').value='studio';files();ui.querySelector('main').classList.add('showTools');$('query').focus()};
  }
 }else if(tab==='Archivo')el(o,'pre',reading||'Selecciona el nombre de un archivo.');
 else if(p?.report)el(o,'p','Este diagnóstico es de solo lectura. Puedes preparar un cambio desde la barra inferior.');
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
 if(job&&['failed','cancelled','saved','review','diagnosed'].includes(job.state)){
  el(a,'button','Retomar instrucción').onclick=()=>{$('goal').value=job.goal;$('goal').focus();note('Instrucción recuperada. Verifica los archivos antes de iniciar un nuevo encargo.')};
 }
 if(job?.state==='review'&&cursor===null){
  el(a,'button','Pedir ajuste').onclick=()=>{
   parentJob=job.id;$('goal').value='';$('goal').focus();$('start').textContent='Ajustar borrador ↑';
   note('Describe solo el ajuste. Se utilizan los archivos del borrador y se conserva la versión anterior.');
  };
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
function hideMenus(){ui.querySelector('main').classList.remove('showActivity','showTools')}
function reset(){parentJob=null;$('start').textContent='Proponer ↑';seq++;clearTimeout(timer);job=null;tab='Actividad';cursor=null;selected.clear();$('query').value='';$('create').value='';$('goal').value='';$('history').value='';reading='';files();hideMenus();render();note('Nueva tarea');$('goal').focus()}
$('new').onclick=reset;
$('activity').onclick=()=>{ui.querySelector('main').classList.remove('showTools');ui.querySelector('main').classList.toggle('showActivity')};
$('tools').onclick=()=>{ui.querySelector('main').classList.remove('showActivity');ui.querySelector('main').classList.toggle('showTools')};
$('start').onclick=safe(()=>submit('edit'));
$('diagnose').onclick=safe(()=>submit('diagnose'));
async function submit(mode){
 if(mode==='edit'&&job?.proposal?.report&&!$('goal').value.trim())$('goal').value=job.goal;
 if(job?.state==='running')return note('Espera el resultado o cancela la tarea actual.');
 
 const payload={mode,parent:mode==='edit'?parentJob:null,goal:$('goal').value.trim(),paths:[...selected],create:mode==='edit'?$('create').value.trim():'',limit:Number($('limit').value),confirmed:true};
 if(!payload.goal)return note('Describe el cambio.');
 $('diagnose').disabled=$('start').disabled=true;hideMenus();
 try{const r=await api('/jobs',payload);parentJob=null;$('start').textContent='Proponer ↑';cursor=null;tab='Actividad';note('Encargo registrado.');await follow(r.id)}finally{$('diagnose').disabled=$('start').disabled=false}
}
$('example').onclick=()=>{reset();$('create').value='services/suma-piloto.js';$('create').parentElement.open=true;$('goal').value='Crea una función pura sumar(a,b) que devuelva la suma de dos números. Exporta con module.exports={sumar}. Incluye la prueba fn sumar con args [2,3] y expected 5. No uses imports.'};
$('history').onchange=safe(async()=>{if($('history').value){parentJob=null;$('start').textContent='Proponer ↑';cursor=null;tab='Actividad';await follow($('history').value)}});
$('refresh').onclick=safe(init);
$('mic').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return note('Dictado no disponible en este navegador.');if(rec){rec.stop();return}
 const r=rec=new R;r.lang='es-PR';r.onresult=e=>$('goal').value+=' '+e.results[0][0].transcript;r.onerror=()=>note('No se pudo usar el micrófono.');r.onend=()=>{rec=null;$('mic').textContent='Dictar'};r.start();$('mic').textContent='Detener'};
$('quiet').onclick=()=>window.speechSynthesis?.cancel();
$('say').onclick=()=>{if(window.speechSynthesis){$('quiet').click();const u=new SpeechSynthesisUtterance(job?.proposal?.plan||$('detail').textContent);u.lang='es-PR';speechSynthesis.speak(u)}};
$('close').onclick=()=>{box.hidden=true;document.getElementById('app').style.display='flex';clearTimeout(timer);seq++;rec?.abort();$('quiet').click()};
document.getElementById('engineeringOpen').onclick=safe(async()=>{
 const instruction=document.getElementById('input').value.trim();
 if(instruction)$('goal').value=instruction.replace(/^\/ingenier[ií]a\s*/i,'');
 document.getElementById('app').style.display='none';box.hidden=false;render();$('goal').focus();await init()
});
})();
