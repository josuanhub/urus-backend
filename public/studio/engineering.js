(()=>{
'use strict';
const box=document.createElement('div');
box.id='studio-engineering';box.hidden=true;document.body.append(box);box.style.cssText='position:fixed;inset:0;z-index:5000;overflow:auto;background:#101011';
const ui=box.attachShadow({mode:'open'});
ui.innerHTML=`<style>
*{box-sizing:border-box}main{--line:#303032;--gold:#f3d48c;--soft:#aaa9ac;display:grid;grid-template-columns:245px minmax(0,1fr) 320px;height:100dvh;font:14px/1.55 system-ui,sans-serif;background:#101011;color:#efeeee;color-scheme:dark}
aside,article,section{min-width:0;min-height:0}aside,article{background:#161617;padding:18px 15px;overflow:auto;scrollbar-width:thin}aside{border-right:1px solid var(--line);display:flex;flex-direction:column;gap:13px}article{border-left:1px solid var(--line)}
section{display:flex;flex-direction:column}header,.bar,nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{padding:12px 20px;border-bottom:1px solid var(--line);justify-content:space-between}h1{font:23px Georgia;color:var(--gold);margin:0}h2{font-size:16px;margin:0 0 10px}small,label,summary{color:var(--soft);font-size:12px}b{font-weight:600}button,select,input,textarea{font:inherit;color:inherit;background:#202022;border:1px solid #39393c;border-radius:9px;padding:8px 11px;max-width:100%}input,textarea,select{width:100%}button,summary{cursor:pointer}button:hover,button.on{background:#332f24;color:var(--gold);border-color:#786442}button:disabled{opacity:.45;cursor:wait}.gold{background:var(--gold);color:#18140c;font-weight:600;border:0}.gold:hover{background:#ffe5ae;color:#18140c}button:focus-visible,textarea:focus-visible,input:focus-visible{outline:2px solid var(--gold)}#env,#chosen{overflow-wrap:anywhere}#env{padding:12px 0;border-block:1px solid var(--line)}#info{font-size:12px;color:#b2d9ce;overflow-wrap:anywhere}#files{overflow:auto;max-height:32vh;scrollbar-width:thin}#files button,#recent button{width:100%;display:block;text-align:left;padding:7px;background:transparent;border:0;font-size:13px;overflow-wrap:anywhere}#recent button{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}#recent button:hover,#files button:hover{background:#2a2928}#files input{width:auto;accent-color:#eac983}#history{font-size:12px}#state{font-size:12px;color:var(--gold)}#scroll{overflow:auto;flex:1;scrollbar-width:thin}#out,#actions,footer{width:min(92%,840px);margin:auto;overflow-wrap:anywhere}#out{padding:26px 0 12px}#actions{padding-bottom:20px;display:flex;gap:8px;flex-wrap:wrap}.intro{margin:clamp(25px,11vh,140px) auto 30px;max-width:580px}.intro h2{font-size:clamp(28px,3vw,44px);font-weight:500;letter-spacing:-.04em;line-height:1.14}.intro p{font-size:16px;color:#b6b6b8}.intro button{display:block;text-align:left;width:100%;margin:10px 0;padding:13px 18px;background:#19191b}.intro button:before{content:'↗';margin-right:14px;color:var(--gold)}.bubble{padding:13px 18px;white-space:pre-wrap;border-radius:16px 16px 3px 16px;background:#272728;margin:0 0 22px auto;width:fit-content;max-width:90%}footer{padding:10px 0 17px}.composer{border-radius:18px;border:1px solid #424245;background:#1c1c1e;padding:12px}.composer:focus-within{border-color:#948058}textarea{resize:vertical;max-height:28vh;background:transparent;border:0;padding:6px;font-size:16px}textarea:focus-visible{outline:0}.composer .bar{justify-content:space-between}.composer button,nav button,article button{font-size:13px}.composer small{display:block;margin:6px}nav{padding:9px 16px;border-bottom:1px solid var(--line);gap:4px}nav button{border:0;background:transparent;color:#bebec1;padding:6px 10px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 monospace;padding:12px;background:#19191a;border-radius:8px}pre.add{background:#102e23;color:#b1f4ce}pre.del{background:#381d22;color:#ffb9bf}a{color:#8ae7d5}.track{padding:12px 0;border-bottom:1px solid var(--line)}#map{position:relative;height:235px;margin:10px 0;background:radial-gradient(ellipse,#162521,transparent 70%)}svg{position:absolute;width:100%;height:100%}.node{position:absolute;transform:translate(-50%,-50%);border-radius:25px;background:#19191a;font-size:11px;padding:7px;white-space:nowrap;color:#aaa}.node.lit{border-color:#4fb89d;box-shadow:0 0 13px #27ffcb24;color:#cafff3}.node.hub{border-color:#f3ce83;color:#ffd98c}.node.live{animation:glow 1.3s infinite alternate}@keyframes glow{to{box-shadow:0 0 18px #52ffe4a0}}#detail{color:#c2c5c4;overflow-wrap:anywhere;min-height:50px}article details{border-top:1px solid var(--line);margin:16px 0;padding-top:16px}label{display:block;margin:8px 0}iframe{width:100%;height:49vh;background:white;border:none}#tools,#activity{display:none}
@media(max-width:1100px){main{grid-template-columns:225px minmax(0,1fr)}article{display:none}#activity{display:inline}main.showActivity article{display:block;position:fixed;right:0;width:min(95vw,330px);top:65px;bottom:0;z-index:3;box-shadow:0 0 20px black}}
@media(max-width:760px){main{display:block}section{height:100dvh}aside{display:none}#tools{display:inline}main.showTools aside{display:flex;position:fixed;top:66px;bottom:0;width:260px;z-index:4;box-shadow:0 0 25px black}header{padding:10px}header strong{display:none}nav{padding:5px}nav button{font-size:12px;padding:4px}.intro{margin-top:12px}.intro p{font-size:14px}.composer{padding:7px}.composer button{font-size:12px;padding:7px}footer{padding-bottom:8px}#info{font-size:11px}}
main.docked{display:flex;flex-direction:column;background:transparent;height:auto}main.docked article{display:block;position:static;background:transparent;order:-1;padding:0;border:none;width:auto}main.docked #map{height:156px}main.docked #detail{min-height:0;font-size:12px;margin-bottom:6px}main.docked article h2,main.docked article small,main.docked aside,main.docked footer,main.docked #example,main.docked article details,main.docked header strong,main.docked #activity,main.docked #tools,main.docked .intro{display:none}main.docked header{padding:5px}main.docked nav{padding:5px}main.docked nav button{padding:6px;font-size:12px}main.docked #scroll{overflow:visible}main.docked #out{padding:8px 0}main.docked #out,main.docked #actions{width:100%}main.docked #info{padding:6px 0}main.docked .bar{justify-content:space-between}main.docked #actions button{font-size:12px}main.docked pre{max-height:300px;overflow:auto}main.docked .node{font-size:10px}main.docked #refresh{padding:5px 10px}main.docked #out details{margin:6px 0}
#latest[hidden]{display:none}#latest{color:var(--gold)}#out summary{cursor:pointer;color:var(--gold);overflow-wrap:anywhere}#out details small{display:block;margin-top:8px}#tabs{flex-wrap:wrap}#out pre{white-space:pre-wrap;overflow-wrap:anywhere}main.docked #tabs{position:sticky;top:0;background:#141414;z-index:1}@media(max-width:680px){main.docked header{gap:4px}main.docked header button{padding:5px;font-size:11px}main.docked #tabs{gap:2px;padding:2px}main.docked #tabs button{padding:4px;font-size:11px}}
</style>
<main>
<aside><h1>⬡ URUS Studio</h1><button id=new>＋ Nueva tarea</button><button id=close>↩ Chat de proyectos</button>
<small id=env>Sin verificar</small>
<b>Archivos</b><input id=query placeholder="Buscar en el repositorio"><div id=files></div><small id=chosen></small>
<b>Tareas recientes</b><div id=recent></div><select aria-label="Historial técnico" id=history></select></aside>
<section><header><button id=tools>Archivos</button><strong>urus-backend　/　Ingeniería</strong><span id=state>En espera</span><button id=activity>Agentes</button><button id=latest hidden>Último borrador</button><button id=refresh>Actualizar</button></header>
<nav id=tabs></nav><div id=scroll><div id=out></div><div id=actions></div></div>
<footer><div id=info role=status></div>
<div class=composer><textarea id=goal rows=3 maxlength=2200 aria-label="Instrucción" placeholder="Describe el problema o el cambio que necesitas…"></textarea>
<div class=bar><div><button id=mic>Dictar</button> <button id=say>Escuchar</button> <button id=quiet aria-label="Silenciar">■</button></div>
<div><button id=diagnose>Diagnosticar</button> <button class=gold id=start>Proponer ↑</button></div></div></div>
<small id=budget>Diagnóstico local sin IA · Proponer envía extractos al modelo · GitHub requiere aprobación.</small></footer></section>
<article><div class=bar><button id=atlas>Arquitectura</button><button id=logs>Railway</button><button id=terminal>Probar Studio</button></div><h2>Actividad del equipo</h2><small>Roles y consultas compartidas</small><div id=map></div><div id=detail></div>
<details open><summary>Configuración del encargo</summary><label for=create>Nuevo archivo · opcional</label><input id=create placeholder="services/ejemplo.js">
<label for=limit>Máximo de consultas</label><select id=limit><option value=2>2 · Análisis o cambio directo</option><option value=3>3 · Coordinar y verificar</option><option value=4 selected>4 · Relectura y revisión</option><option value=5>5 · Corregir y volver a revisar</option></select></details>
<button id=example>Probar con un ejemplo</button></article></main>
`;
const $=id=>ui.getElementById(id);ui.querySelector('section').prepend($('info'));
const el=(p,tag,text,cl='')=>{const a=document.createElement(tag);a.textContent=text;a.className=cl;p.append(a);return a};
const note=t=>$('info').textContent=t;
let editable=[],parentJob=null,catalog=[],sha='',selected=new Set(),job=null,timer,tab='Actividad',cursor=null,reading='',rec,seq=0,profiles=false;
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
  el(row,'button',path+(editable.includes(path)?'':' · solo lectura')).onclick=safe(async()=>{const r=await api('/file?sha='+sha+'&path='+encodeURIComponent(path));hideMenus();reading=path+'\n\n'+r.content;tab='Archivo';render()});
 }
 $('chosen').textContent=selected.size?[...selected].join(' · '):'Sin selección · Studio buscará por nombre o puedes marcar archivos.';
}
let lastVersion=null, lastStatus=null, catalogTime='', statusTime='';
const pendingHealth='Perfiles IA · sin verificar';
let healthLabel=pendingHealth;
function formatProfileStatus(data){
 const count=data?.verifiedProfiles;
 if(data?.profiles===false)return 'sin verificar (carga)';
 if(data?.profiles!==true)return 'sin verificar (sin datos)';
 if(count===undefined)return 'sin verificar (conteo ausente)';
 if(!Number.isSafeInteger(count)||count<0)return 'sin verificar (conteo inválido)';
 const errors=Array.isArray(data.profileErrors)?data.profileErrors.length:'sin verificar';
 const time=new Date().toLocaleTimeString('es-PR',{hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 return 'verificados '+count+' · errores '+errors+' · Lectura local '+time;
}
async function refreshHealth(ticket){
 let status;
 try{
  const response=await fetch('/studio-live-health',{cache:'no-store'});
  if(!response.ok)status='sin verificar (HTTP)';
  else{
   try{status=formatProfileStatus(await response.json())}
   catch{status='sin verificar (sin datos)'}
  }
 }catch{status='sin verificar (red)'}
 if(ticket!==statusTicket)return;
 healthLabel='Perfiles IA · '+status;
 renderVersion();
}
function renderVersion(){
 const strip=document.getElementById('version-strip');
 const unknown='sin verificar', env=lastStatus?.railway?.environment;
 const label=env==='studio-pruebas'?'PRUEBAS':env==='production'?'PRODUCCIÓN':env||'Entorno '+unknown;
 const v=lastVersion, commit=lastStatus?.railway?.commit;
 const valid=typeof commit==='string'&&/^[a-f0-9]{40}$/i.test(commit);
 const same=valid&&v?.deployedCommit===commit.toLowerCase()&&typeof v.matches==='boolean';
 const parts=[label+(lastStatus?.release?" · Studio "+lastStatus.release:""),'Rama de trabajo · '+(v?.workBranch||unknown),'Despliegue · '+(valid?commit.slice(0,9):unknown),
  same?(v.matches?'Coinciden':'Versiones distintas'):'Comparación '+unknown,
  'GitHub · '+(catalogTime||unknown),'BD · '+(statusTime||unknown)];
 $('env').textContent=parts.slice(0,3).join(' · ');
 if(!strip)return;
 parts.push(healthLabel);
 strip.dataset.prod=String(env==='production');
 strip.replaceChildren(...parts.map((t,i)=>{const n=document.createElement(i?'span':'strong');n.textContent=t;return n}));
}
let statusTicket=0;
async function refresh(){
 const ticket=++statusTicket;
 healthLabel=pendingHealth;
 renderVersion();
 void refreshHealth(ticket);
 let status;
 try{status=await api(typeof currentProject==='string'?'/status?project='+encodeURIComponent(currentProject):'/status')}
 finally{
  if(ticket===statusTicket){
   lastStatus=status;statusTime=Array.isArray(status?.rows)?'lectura '+new Date().toLocaleTimeString():'';
   profiles=status?.profiles||false;deployment=status?.railway ? status.railway.commit||'' : '';
   renderVersion();
  }
 }
 if(ticket!==statusTicket)return;
 const latest=status.rows.find(row=>row.state==='review');
 $('latest').hidden=!latest;
 $('latest').onclick=latest?safe(async()=>{
  if(watch||working)return note('Espera a que termine el encargo actual.');
  resetStudioReview();parentJob=null;cursor=null;tab='Cambios';
  await follow(latest.id);
  revealReview();
 }):null;
 const h=$('history');h.replaceChildren();el(h,'option','Seleccionar encargo').value='';
 for(const r of status.rows)el(h,'option',states[r.state]+' · '+r.goal.slice(0,55)).value=r.id;
 if(job)h.value=job.id;
 $('recent').replaceChildren();
 for(const row of status.rows.slice(0,5)){
  const b=el($('recent'),'button',row.goal);b.title=row.goal;
  b.onclick=()=>{h.value=row.id;h.onchange();hideMenus()};
 }
}
let catalogTicket=0;
async function init(){
 note('Leyendo la rama de pruebas…');
 const ticket=++catalogTicket;
 lastVersion=null;catalogTime='';renderVersion();
 await Promise.all([refresh(),api('/files').then(r=>{
  if(ticket!==catalogTicket)return;
  catalog=r.files;editable=r.editable||catalog;sha=r.sha;files();
  lastVersion=r.version;catalogTime='lectura '+new Date().toLocaleTimeString();renderVersion();
 }).catch(e=>{
  if(ticket===catalogTicket){lastVersion=null;catalogTime='';catalog=[];editable=[];sha='';renderVersion()}
  throw e;
 })]);
 if(ticket!==catalogTicket)return;
 note(catalog.length+' archivos disponibles · '+sha.slice(0,9)+' · producción fuera de alcance');
 if(job)await follow(job.id);else render()
}
async function follow(id){
 const ticket=++seq;clearTimeout(timer);
 let next;try{next=await api('/jobs/'+id)}catch(e){if(ticket===seq){watch=null;busy.textContent='No se pudo recuperar la respuesta. Prueba «¿Dónde nos quedamos?».'}throw e}
 if(ticket!==seq||box.hidden)return;
 job=next;if(!['running','saving'].includes(job.state)&&!job.goal.startsWith('Pruebas de '))lastContext=job.proposal?.kind==='clarify'?(job.proposal.objective||''):job.proposal?.objective||job.goal;render();reportJob();
 if(job.state==='failed')note(job.events.at(-1)?.note||'Revisa la actividad.');
 if(job.proposal?.kind==='chat')note('Conversación · sin cambios');else if(job.proposal?.kind==='clarify')note('Esperando aclaración');else if(job.proposal?.localOnly)note('Solo evidencia local · El modelo no completó el análisis');else if(job.state==='diagnosed')note('Análisis disponible · sin escritura en GitHub');
 if(job.state==='review')note(job.proposal?.rationale?'Revisa Antes y Después en Cambios.':'Descarta el borrador anterior y envía tu objetivo original.');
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
  b.title=related.length?'Ver actividad registrada':'Sin actividad registrada';
  b.style.left=x+'%';b.style.top=y+'%';b.onclick=()=>$('detail').textContent=related.length?related.map(e=>e.role===id?e.action+' · '+e.note:'Perfil incluido en una consulta compartida. No emitió un informe individual.').join(' / '):'Sin actividad registrada para este rol.';
 }
}
function visualCheck(src,container){
 const tpl=document.createElement('template');tpl.innerHTML=src;
 const doc=tpl.content;
 doc.querySelectorAll('meta,script,link,object,iframe,frame,embed,base,svg,math,template,audio,video,source').forEach(n=>n.remove());
 for(const node of doc.querySelectorAll('*'))for(const attr of [...node.attributes])if(!['class','style','id','type','placeholder','hidden','disabled'].includes(attr.name))node.removeAttribute(attr.name);
 const html='<meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';base-uri \'none\';form-action \'none\'">'+tpl.innerHTML;
 for(const width of [390,1280]){
  const label=el(container,'p','Comprobando '+width+' px…');
  const wrap=el(container,'div','');wrap.style.cssText='width:100%;overflow:hidden;pointer-events:none';
  const frame=document.createElement('iframe');frame.title='Vista estática '+width;frame.tabIndex=-1;
  frame.setAttribute('sandbox','allow-same-origin');frame.referrerPolicy='no-referrer';
  const scale=Math.min(1,(container.clientWidth||340)/width);
  frame.style.cssText='border:0;width:'+width+'px;max-width:none;height:760px;transform-origin:top left;transform:scale('+scale+')';
  wrap.style.height=(760*scale)+'px';
  frame.onload=()=>{
   const page=frame.contentDocument;
   if(!page?.body){label.textContent='No se pudo medir la vista.';return}
   const visible=Array.from(page.querySelectorAll('button,input,textarea,h1,h2,p,a,main,article,section,div')).filter(n=>n.getClientRects().length);
   const clipped=visible.filter(n=>n.matches('button,a,h1,h2')&&n.scrollWidth>n.clientWidth+3&&n.clientWidth>0);
   label.textContent=width+' px · '+(!visible.length?'Sin contenido visible sin JavaScript':page.documentElement.scrollWidth>width+2?'Revisar desplazamiento horizontal':clipped.length?'Revisar '+clipped.length+' elementos con posible recorte':'Sin desbordamiento horizontal detectado');
  };
  frame.srcdoc=html;wrap.append(frame)
 }
}
const releaseLabels={active:'Versión activa en pruebas',pending:'Despliegue solicitado · falta confirmar versión',ready:'Rama creada · pendiente de integración',outdated:'La base cambió · revisión anterior'};
let integrating=false;
function replayFrame(job,cursor){
 const events=(job?.events||[]).slice(0,cursor??undefined);
 const log={id:job?.id,events,version:2};
 if(cursor===null&&job)Object.assign(log,{state:job.state,summary:job.summary,base:job.proposal?.base,hash:job.proposal?.hash,checks:job.proposal?.checks,outcome:job.outcome});
 return log;
}
const workspace=document.getElementById('studio-workspace'),panelToggle=document.getElementById('panel-toggle'),busy=document.getElementById('studio-busy');
function panel(open){
 workspace.classList.toggle('panel-open',open);
 panelToggle.setAttribute('aria-expanded',String(open));
 panelToggle.textContent=open?'Ocultar actividad':'Actividad y cambios';
}
panelToggle.onclick=()=>{
 panel(!workspace.classList.contains('panel-open'));
 try{localStorage.setItem('studio-panel',String(workspace.classList.contains('panel-open')))}catch{}
};
let preferOpen=innerWidth>850;
try{const saved=localStorage.getItem('studio-panel');if(saved!==null)preferOpen=saved==='true'}catch{}
panel(preferOpen);
for(const btn of document.querySelectorAll('#studio-actions button')){
 btn.onclick=async()=>{
  if(working||watch||isRecording)return showNotif('Termina primero la tarea o el dictado.');
  const prev=input.value,origin=thread;
  await window.studioRoute(btn.dataset.task,false);
  if(thread===origin&&prev&&!input.value){input.value=prev;updateCount()}
 };
}
function revealReview(){
 panel(true);
 $('scroll').scrollTop=0;
 const review=document.getElementById('studio-review');
 if(review&&dock.contains(box))review.scrollTop=0;
 if(review&&dock.contains(box)&&innerWidth<=850)review.scrollTop=$('tabs').getBoundingClientRect().top-review.getBoundingClientRect().top-6;
 else $('tabs').scrollIntoView({block:'nearest'});
}
function showDiff(o,p){
 for(const d of p.diff||[]){
  const item=el(o,'details','');
  item.open=true;
  el(item,'summary',d.path+' · línea '+d.line);
  el(item,'small','Antes');el(item,'pre',d.before||'Archivo nuevo','del');
  el(item,'small','Después');el(item,'pre',d.after||'Texto eliminado','add');
 }
}
function operations(out,row){
 const m=row.metrics;
 if(!m){el(out,'small','RUN · '+row.id.slice(0,8)+' · sin medición de consultas');return}
 el(out,'small','RUN · '+row.id.slice(0,8)+'  /  '+m.queries+' de '+m.limit+' consultas IA · '+m.files.length+' archivos · '+m.rereads+' relecturas');
 const report=el(out,'details','');
 el(report,'summary','Autonomía · '+m.checks+' comprobaciones · '+m.retries+' reintentos');
 el(report,'p','Rechazos del revisor · '+m.rejected+' | Referencias del índice pendientes · '+(m.unresolved??'sin medir')+' | Citas pendientes · '+(m.pendingCitations??'sin medir'));
 el(report,'p','Herramientas · '+(Object.entries(m.tools).map(([k,n])=>k+' × '+n).join(' · ')||'ninguna'));
 el(report,'pre',[...m.files,...m.missing.map(x=>'Pendiente · '+x)].join('\n')||'Sin lectura directa de archivos');
 if(row.release==='active'){
  const h=row.health;
  el(out,'small','Tras el despliegue · BD '+(h?.db||'pendiente')+' · REPLAY '+(h?.replay||'pendiente')+' · navegador '+(h?.browser||'pendiente'));
 }
 const batch=lastStatus?.batch;
 if(!batch)return;
 const box=el(out,'details','');
 el(box,'summary','Cierre · '+batch.passed+' logrados de '+batch.total+' evaluados · meta 8/10');
 el(box,'p',(batch.threshold?'Umbral alcanzado. Revisa permisos, continuidad y autocorrección.':'Faltan '+(10-batch.total)+' evaluaciones para completar la muestra.')+(batch.missing.length?' Cobertura pendiente · '+batch.missing.join(', '):''));
 if(row.assessment){el(box,'p',row.assessment.category+' · '+(row.assessment.success?'logrado':'no logrado'));return}
 if(!['diagnosed','saved','failed','cancelled'].includes(row.state)||!row.dialog_project||/^STUDIO_QA/.test(row.dialog_project))return;
 el(box,'p','Evalúa los diez encargos reales consecutivos, incluidos los fallos. Excluye ensayos. La calificación es definitiva.');
 const select=el(box,'select','');select.setAttribute('aria-label','Tipo de encargo');
 for(const c of ['investigación','visual','multiarchivo','backend','otro'])select.add(new Option(c,c));
 for(const success of [true,false]){
  if(success&&(row.state==='saved'?row.release!=='active':row.state!=='diagnosed'||row.proposal?.localOnly))continue;
  el(box,'button',success?'Logrado sin Codex':'No logrado').onclick=safe(async()=>{
   if(job?.id!==row.id||cursor!==null||!confirm(success?'¿Confirmas que verificaste el resultado y que Studio terminó sin ayuda de Codex?':'¿Registrar como encargo real no logrado?'))return;
   const b=await api('/jobs/'+row.id+'/assessment',{category:select.value,success,independent:success,checked:success});
   if(job?.id===row.id){lastStatus.batch=b;await follow(row.id)}
  });
 }
}
function render(){
 const frame=replayFrame(job,cursor),events=frame.events;map(events);
 $('state').textContent=cursor!==null?'REPLAY · solo lectura':job?.release&&cursor===null?releaseLabels[job.release]:job?.state==='review'&&!job.proposal?.rationale?'Propuesta antigua · requiere nueva revisión':states[job?.state]||'En espera';
 $('detail').textContent=events.at(-1)?.note||'Los nodos representan roles del flujo. Una consulta puede compartir perfiles.';
 $('tabs').replaceChildren();const o=$('out'),a=$('actions');o.replaceChildren();a.replaceChildren();
 for(const name of (cursor===null?['Actividad','Archivo','Cambios','Pruebas','Vista previa']:['Actividad']))el($('tabs'),'button',name,name===tab?'on':'').onclick=()=>{tab=name;$('scroll').scrollTop=0;render();revealReview()};
 const p=job?.proposal;
 if(p?.kind==='browser'&&cursor===null&&job.state==='diagnosed'){
  const retry=el(a,'button','Probar corrección con DeepSeek · hasta 3 consultas');
  retry.onclick=()=>{
   if(working||watch||isRecording||input.value.trim()||window.pendingFiles?.length)return showNotif('Termina primero la tarea o el mensaje actual.');
   window.studioRoute('Verificar Studio en navegador',false,'Ensayar corrección con DeepSeek en una copia',true);
  };
 }
 if(p?.kind==='audit'&&cursor===null&&job.state==='diagnosed'){
  const reports=[...(p.targets||[]),...(p.verdicts||[]),...(p.failed||[])];
  if(reports.length){
   const pick=el(a,'select','');pick.setAttribute('aria-label','Hallazgo para el borrador');
   reports.forEach((v,i)=>{el(pick,'option',v.slice(0,92)).value=String(i)});
   const draft=el(a,'button','Preparar solución','gold');
   const label=()=>{draft.textContent=p.draftFiles?.[Number(pick.value)]?.length?'Preparar prueba':'Preparar solución'};
   pick.onchange=label;label();
   draft.onclick=()=>{
    if(working||watch||isRecording||input.value.trim()||window.pendingFiles?.length)return showNotif('Termina o guarda primero el mensaje actual.');
    if(lastVersion?.head&&lastVersion.head!==p.base)return showNotif('La rama cambió. Vuelve a auditar antes de preparar una solución.');
    const idx=Number(pick.value),issue=reports[idx];
    const traceFiles=p.draftFiles?.[idx]||[];
    const testPath='test/revision-'+p.base.slice(0,9)+'-'+(idx+1)+'.test.cjs';
    const goal='Prepara un borrador para este hallazgo de la auditoría '+p.base.slice(0,9)+'. Comprueba el código antes de corregir. Si no hay un defecto confirmado, prepara solamente una prueba de regresión. No publiques. Hallazgo como referencia: '+issue;
    selected.clear();traceFiles.forEach(f=>selected.add(f));files();parentJob=null;
    const target=traceFiles.length?'Crea '+testPath+' con una prueba de regresión aislada para '+issue+'. Usa node:test, datos simulados y los contratos de los archivos consultados. Solo añade esa prueba. No cambies la implementación ni publiques.':goal;
    window.studioRoute(target,true);
   };
  }
 }
 if(tab==='Vista previa'&&p?.visual?.length&&cursor===null){
  el(o,'h2',p.rolledBack?'Ensayo de reversión':'Comparación visual');
  el(o,'p','Chromium con datos de prueba y JavaScript de la versión desplegada. Los scripts del borrador no se ejecutan.');
  for(const item of p.visual){
   el(o,'h3',item.width+' px · '+item.difference+' % de píxeles cambiados');
   for(const [key,label] of [['before',p.rolledBack?'Fallo inducido':'Base'],['after',p.rolledBack?'Restaurado':'Propuesta']]){
    el(o,'small',label);
    const img=el(o,'img','');img.alt=label+' · '+item.width+' px';
    img.style.cssText='display:block;max-width:100%;height:auto;margin:6px auto 16px';
    if(item[key]?.startsWith('data:image/png;base64,'))img.src=item[key];
   }
  }
 }else if(tab==='Actividad'){
  if(job){
   if(cursor===null)operations(o,job);
   else el(o,'small','REPLAY · '+events.length+' eventos visibles');
   el(o,'div',job.goal,'bubble');
   if(job.summary&&cursor===null)el(o,'small',job.summary.events+' eventos · '+job.summary.controls+' controles · '+job.summary.blocks+' bloqueos');
   if(cursor===null&&p?.previous){el(o,'button','Abrir versión anterior').onclick=safe(()=>follow(p.previous))}
   if(p?.report&&cursor===null){
    el(o,'h2',p.localOnly?'Inspección local':'Revisión terminada');
    el(o,'p','Solo lectura. No hay cambios pendientes de aprobación.');
    const evidence=el(o,'details','');el(evidence,'summary','Ver informe y fuentes');
    el(evidence,'pre',[p.plan,...p.evidence].join('\n'))
   }else if(job.state==='review'&&cursor===null){el(o,'h2','Cambio listo para revisar');el(o,'p',p.plan)}
   else if(job.state==='failed'&&cursor===null){el(o,'h2','La tarea se detuvo');el(o,'p',job.events.at(-1)?.note||'Revisa el historial.')}
   const audit=el(o,'details','');el(audit,'summary','GOVERN · permisos y auditoría');
   el(audit,'pre',events.filter(e=>e.role==='09').map(e=>e.action+' · '+e.note).join('\n')||'Sin decisiones en este tramo');
   el(audit,'button','AUDIT · Descargar registro').onclick=()=>{
    const log=frame;
    const url=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='studio-'+job.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
   };
   const bar=el(o,'div','','bar');
   for(const [label,val] of [['Inicio',0],['Anterior',Math.max(0,events.length-1)],['Siguiente',Math.min(job.events.length,events.length+1)],['En vivo',null]])el(bar,'button',label).onclick=()=>{
    if(val!==null){clearTimeout(timer);clearTimeout(releaseTimer);seq++}
    cursor=val;render();
    if(val===null&&['running','saving'].includes(job.state))safe(()=>follow(job.id))();
   };
   el(o,'small','REPLAY · '+events.length+' / '+job.events.length+' · sin llamadas a IA');
   if(events.at(-1)?.annotation)el(o,'p',events.at(-1).annotation.reason);
   const team=el(o,'details','');el(team,'summary','Qué hizo el equipo');
   for(const [id,name] of Object.entries(roles)){
    const tasks=events.filter(e=>e.role===id);
    const shared=events.some(e=>e.action==='Generación'&&e.note.split('perfiles ')[1]?.split(', ').includes(String(Number(id))));
    if(!tasks.length&&!shared)continue;
    const last=tasks.at(-1);
    el(team,'div',name+' · '+(last?last.action+' — '+last.note:'Participación en consulta compartida')+(shared&&last?' · Perfil compartido':''),'track')
   }
   const trace=el(o,'details','');el(trace,'summary','Historial técnico · '+events.length+' eventos');
   for(const e of [...events].reverse())el(trace,'div',new Date(e.at).toLocaleTimeString('es-PR')+' · '+(roles[e.role]||e.role)+' · '+e.action+' · '+e.note+(e.annotation?' · '+e.annotation.phase+' — '+e.annotation.reason:''),'track');
  }else{
   const intro=el(o,'div','','intro');el(intro,'h2','¿Qué vamos a construir?');
   el(intro,'p','Escribe una tarea. Studio puede inspeccionar el código, proponer un cambio y comprobarlo antes de que lo apruebes.');
   el(intro,'button','Explícame la arquitectura de Studio · 1 consulta').onclick=()=>window.studioRoute('Explícame la arquitectura de Studio');
   el(intro,'button','Preparar una función con pruebas').onclick=()=>$('example').click();
   el(intro,'button','Explorar archivos de Studio').onclick=()=>{$('query').value='studio';files();ui.querySelector('main').classList.add('showTools');$('query').focus()};
  }
 }else if(tab==='Archivo'&&!['strategy','audit'].includes(p?.kind))el(o,'pre',reading||'Selecciona el nombre de un archivo.');
 else if(p?.report){
  if(tab==='Pruebas'&&p.kind==='browser'){for(const line of p.evidence)el(o,'div',line,'track')}
  else if(tab==='Pruebas'&&p.testResults?.length){
   el(o,'h2','Comprobaciones · '+p.testResults.length);
   for(const line of p.testResults)el(o,'div','✓ '+line,'track');
   for(const line of p.failed||[])el(o,'div','Pendiente · '+line,'track');
  }else if(tab==='Pruebas'&&p.kind==='tests'){
   el(o,'h2','Resultados · Business Scan');
   for(const line of p.evidence)el(o,'div','✓ '+line,'track');
  }else if(tab==='Archivo'&&['strategy','audit'].includes(p.kind)){
   for(const line of p.evidence)el(o,'pre',line);
  }else el(o,'p','Consulta de solo lectura. No hay cambios que guardar.');
 }
 else if(!p)el(o,'p','Todavía no hay propuesta que haya superado los controles.');
 else if(tab==='Cambios'){
  el(o,'h2',p.plan);el(o,'p',p.rationale||'Propuesta anterior sin revisión de alcance. Vuelve a prepararla.');el(o,'small','Base '+p.base.slice(0,9));
  if(job.state==='review'&&lastVersion?.head&&lastVersion.head!==p.base)el(o,'p','Borrador de una versión anterior. Revisa el código actual antes de crear otra propuesta.');
  showDiff(o,p);
 }else if(tab==='Pruebas'){
  for(const t of p.checks)el(o,'div','✓ '+t,'track');
  el(o,'pre',JSON.stringify(p.cases,null,2));el(o,'small','Las pruebas de texto y sintaxis no comprueban la aplicación completa.');
 }else{
  const pages=Object.entries(p.files).filter(([path])=>path.endsWith('.html'));
  if(p.profilePreview?.length){
   el(o,'h2','Perfiles IA · vista simulada');
   el(o,'p','Resultados del borrador en QuickJS con datos de prueba.');
   for(const sample of p.profilePreview){el(o,'small',sample.name);el(o,'div',sample.text,'track')}
  }
  if(!pages.length&&!p.profilePreview?.length){
   el(o,'h2','Vista del código');
   el(o,'p','El código del borrador se muestra sin ejecutarlo en tu sesión.');
   showDiff(o,p);
  }
  for(const [path,src] of pages){
   el(o,'p',path+' · Render estático sin scripts ni red');
   visualCheck(src,o)
  }
 }
 if(tab==='Actividad'&&cursor===null&&job?.state==='review'&&p?.files){
  for(const [path,src] of Object.entries(p.files))if(path.endsWith('.html')){
   el(o,'small','Revisión visual estática · '+path);visualCheck(src,o)
  }
 }
 if(cursor!==null)return;
 if(job&&['failed','cancelled','saved','review','diagnosed'].includes(job.state)){
  el(a,'button','Retomar instrucción').onclick=()=>{$('goal').value=job.goal;$('goal').focus();input.value=job.goal;input.focus();note('Instrucción recuperada. Verifica los archivos antes de iniciar un nuevo encargo.')};
 }
 if(job?.state==='review'&&p?.rationale&&cursor===null){
  el(a,'button','Pedir ajuste').onclick=()=>{
   parentJob=job.id;$('goal').value='';input.value='';if(ui.querySelector('main').classList.contains('docked'))input.focus();else $('goal').focus();$('start').textContent='Ajustar borrador ↑';
   note('Describe solo el ajuste. Se utilizan los archivos del borrador y se conserva la versión anterior.');
  };
 }
 if(job?.outcome){const link=el(a,'a','Revisar rama '+job.outcome.branch);link.href=job.outcome.url;link.target='_blank';link.rel='noopener'}
 if(job?.release==='ready'&&tab==='Cambios'&&cursor===null&&p?.hash){
  const {id,outcome}=job;
  const promote=el(a,'button','Integrar y desplegar en pruebas','gold');
  promote.disabled=integrating;
  promote.onclick=safe(async()=>{
   if(integrating||job?.id!==id||!confirm('¿Integrar '+outcome.sha.slice(0,9)+' en studio/integracion-04 y desplegar en studio-pruebas? Producción queda intacta.'))return;
   integrating=true;promote.disabled=true;note('Comprobando la propuesta y la base…');
   try{
    await api('/jobs/'+id+'/integrate',{approved:true,target:'studio-pruebas',hash:p.hash,sha:outcome.sha});
    if(job?.id===id){await follow(id);monitorRelease(id)}
   }finally{integrating=false;promote.disabled=false}
  });
 }
 if(job?.release==='pending'&&cursor===null)el(a,'button','Verificar despliegue').onclick=()=>monitorRelease(job.id);
 if(['running','review'].includes(job?.state))el(a,'button',job.state==='running'?'Cancelar':'Descartar').onclick=safe(async()=>{const id=job.id;await api('/jobs/'+id+'/cancel',{});await follow(id)});
 if(job?.state==='review'&&p?.rationale&&tab==='Cambios'&&cursor===null&&(!lastVersion?.head||lastVersion.head===p.base))el(a,'button','Aprobar y crear rama','gold').onclick=safe(async()=>{
  const id=job.id;
  if(!confirm('¿Guardar estos cambios en una rama nueva de GitHub? No se fusionará ni desplegará.'))return;
  try{await api('/jobs/'+id+'/approve',{hash:p.hash,approved:true})}finally{await follow(id)}
 });
 if(job?.state==='review'&&(tab!=='Cambios'||cursor!==null))el(a,'button','Revisar cambios','gold').onclick=()=>{cursor=null;tab='Cambios';render()};
}
let releaseTimer;
function monitorRelease(id,remaining=36){
 clearTimeout(releaseTimer);
 if(job?.id!==id||cursor!==null)return;
 note('Esperando confirmación de Railway…');
 releaseTimer=setTimeout(async()=>{
  if(job?.id!==id||cursor!==null)return;
  try{
   const latest=await api('/jobs/'+id);
   if(job?.id!==id||cursor!==null)return;
   if(latest.release==='active'&&latest.health?.db==='ok'&&latest.health?.replay==='ok'&&latest.health?.browser==='ok'&&latest.health?.checks>0){
    job=latest;render();await init();
    note('Versión, servidor y navegador verificados. Comprueba el cambio específico.');return;
   }
  }catch{}
  if(remaining>1)monitorRelease(id,remaining-1);
  else note('Sin confirmación todavía. Comprueba Railway y pulsa Verificar despliegue.');
 },5000);
}
function hideMenus(){ui.querySelector('main').classList.remove('showActivity','showTools')}
function reset(){lastContext='';watch=null;parentJob=null;$('start').textContent='Proponer ↑';seq++;clearTimeout(timer);job=null;tab='Actividad';cursor=null;selected.clear();$('query').value='';$('create').value='';$('goal').value='';$('history').value='';reading='';files();hideMenus();render();note('Nueva tarea');$('goal').focus()}
$('new').onclick=reset;
$('activity').onclick=()=>{ui.querySelector('main').classList.remove('showTools');ui.querySelector('main').classList.toggle('showActivity')};
$('tools').onclick=()=>{ui.querySelector('main').classList.remove('showActivity');ui.querySelector('main').classList.toggle('showTools')};
$('start').onclick=safe(()=>submit('edit'));
$('diagnose').onclick=safe(()=>submit('diagnose'));
async function submit(mode,fromChat=false){
 if(mode==='edit'&&job?.proposal?.report&&!$('goal').value.trim())$('goal').value=job.goal;
 if(job?.state==='running')return note('Espera el resultado o cancela la tarea actual.');

 const originThread=thread;stopMic();const payload={project:currentProject,prior:mode==='auto'?priorTurns():undefined,provider:document.getElementById("text-provider").value,mode,parent:mode==='edit'?parentJob:null,goal:$('goal').value.trim(),paths:[...selected],create:['auto','edit'].includes(mode)?$('create').value.trim():'',limit:Number($('limit').value),confirmed:true};
 if(mode==='edit'&&/^puedo inventariar la rama/i.test(payload.goal))return note('Es una respuesta de ayuda. Escribe el objetivo del cambio.');
 if(!payload.goal)return note('Describe el cambio.');
 $('diagnose').disabled=$('start').disabled=true;hideMenus();
 try{const r=await api('/jobs',payload);if(originThread!==thread)return;if(fromChat)watch=r.id;parentJob=null;$('start').textContent='Proponer ↑';cursor=null;tab='Actividad';note('Encargo registrado.');await follow(r.id)}finally{$('diagnose').disabled=$('start').disabled=false}
}
$('example').onclick=()=>{reset();$('create').value='services/suma-piloto.js';$('create').parentElement.open=true;$('goal').value='Crea una función pura sumar(a,b) que devuelva la suma de dos números. Exporta con module.exports={sumar}. Incluye la prueba fn sumar con args [2,3] y expected 5. No uses imports.'};
$('history').onchange=safe(async()=>{if($('history').value){watch=null;parentJob=null;$('start').textContent='Proponer ↑';cursor=null;tab='Actividad';await follow($('history').value)}});
$('refresh').onclick=safe(init);
$('mic').onclick=()=>toggleMic($('goal'),$('mic'));
$('quiet').onclick=stopTTS;
$('say').onclick=()=>speakText(spokenResult(job?.proposal?.plan||$('detail').textContent,job?.proposal));
let deployment='',watch=null,working=false,lastContext='',lastAudit=null,thread=0;
const input=document.getElementById('input'),dock=document.getElementById('studio-dock');
function attach(){
 dock.append(box);box.style.cssText='';box.hidden=false;ui.querySelector('main').classList.add('docked');
 $('goal').value=input.value;
 hideMenus();render()
}
function say(t,details=''){
 addMessage('assistant',t,true,details);
 history.push({role:'assistant',content:t.slice(0,20000)});remember();
}
function spokenResult(text,proposal){
 const body=String(text||'').split(/\n\s*(?:#+\s*)?\**EVIDENCIA\b/i)[0]
  .replace(/\*\*/g,'').replace(/^#+\s*/gm,'').trim();
 if(proposal?.localOnly)return 'Pude revisar parte del código, pero el análisis quedó incompleto. No hice cambios.';
 const tech=/[\x60{}]|(?:[\w.-]+\/)+[\w.-]+|\.([cm]?js|html|css|md)\b|:L\d+|verifiedTools|QuickJS|snapshot\(|operations\(|\b(?:SQL|POST|HTTP|GET|DELETE)\b/i;
 const clean=body.split(/\n+|(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚ¿¡])/)
  .map(l=>l.trim().replace(/^(?:veredicto|conclusión|resumen ejecutivo|hecho)\s*[:·]\s*/i,''))
  .filter(l=>l.length>8&&!tech.test(l)&&!/^([#|*-]|informe (?:final|técnico)|clasificación epistémica|rectificación al|fuentes|segunda lectura|evidencia|lectura estática|hechos verificados)/i.test(l));
 let brief='';
 for(const line of clean.slice(0,3)){
  if(brief.length+line.length>570)break;
  brief+=(brief?' ':'')+line;
 }
 return brief||'No tengo una conclusión clara todavía. Dejé lo que pude comprobar en los detalles.';
}
function restoreTurn(m,detail=''){
 let text=m.content;
 if(m.role==='assistant'&&/EVIDENCIA|Informe final|:L\d+|QuickJS|verifiedTools|INVESTIGACIÓN SOLICITADA/i.test(text)){
  const brief=spokenResult(text);
  if(brief!==text)detail=[text,detail].filter(Boolean).join('\n\n');
  text=brief;
 }
 history.push({role:m.role,content:text});addMessage(m.role,text,true,detail,true);
}
function reportJob(){
 if(!watch||job?.id!==watch||['running','saving'].includes(job.state))return;
 watch=null;
 busy.textContent='';
 let t=job.proposal?.plan||job.events.at(-1)?.note||states[job.state];
 const p=job.proposal;
 let detail='';
 if(job.state==='review'){
  resetStudioReview();cursor=null;tab='Cambios';render();revealReview();
  t+='\n\nAbre Cambios para comparar Antes y Después. En Vista previa puedes revisar la muestra disponible.';
  if(p.visual?.length)t+='\n\nChromium verificó el HTML con el JavaScript desplegado. Compara las capturas en Vista previa.';
  if(p.rationale)t+='\n\nPor qué encaja · '+p.rationale;
  detail=p.checks.join('\n');
  t+='\n\nPasaron '+p.checks.length+' comprobaciones. '+(p.visual?.length?'Se comprobó la presentación móvil y de escritorio.':p.profilePreview?.length?'Se probó el indicador con datos simulados.':p.checks.some(v=>v.includes('QuickJS'))?'Se probó una función aislada.':'Falta probar el uso real.')+' Revisa los cambios antes de aprobar. Aún no se ha guardado nada en GitHub.';
 }
 if(job.state==='diagnosed'){
  note(p.kind==='chat'?'Conversación · sin cambios':p.kind==='clarify'?'Esperando aclaración':'Informe de solo lectura');
  if(t.includes('INVESTIGACIÓN SOLICITADA')&&p.evidence?.some(v=>/^QuickJS · /.test(v))&&/sintaxis/.test(t.split('INVESTIGACIÓN SOLICITADA')[0])&&!t.includes('Soy URUS Studio'))t=t.split('INVESTIGACIÓN SOLICITADA').at(-1).trim();
  const parts=t.split(/\n(?:##\s*)?EVIDENCIA\s*:?/i);
  t=parts.shift().replace(/^#+\s*/gm,'').replace(/\*\*/g,'').trim();
  if(p.kind==='browser'){tab='Vista previa';render();revealReview()}
  if(p.kind==='audit'){
   if(p.testResults?.length)parts.push(p.testResults.length+' comprobaciones parciales. Consulta Pruebas para verlas.');
   tab='Archivo';render();revealReview();
  }
  if(p.kind==='strategy'){note(p.reviewed?'Criterio revisado · consulta las fuentes':'Revisión pendiente · comprueba las fuentes')}
  if(p.kind==='tests'){tab='Pruebas';render();revealReview();note('Pruebas aisladas · servicios simulados')}
  if(p.sources?.length)parts.push('Fuentes leídas · '+p.base.slice(0,9)+'\n'+p.sources.join(' · '));
  detail=[...parts,...p.evidence].join('\n');
 }
 if(job.state==='diagnosed'&&p?.report&&!['chat','clarify','memory','browser','tests'].includes(p.kind)){
  const brief=spokenResult(t,p);
  if(brief!==t)detail=t+'\n\n'+detail;
  t=brief;
 }
 if(job.state==='review'){
  detail=t+'\n\n'+detail;
  t=spokenResult(p.plan,p)+'\n\nPreparé un borrador. Puedes comparar los cambios antes de aprobar. Aún no lo guardé.';
 }
 const model=job.events.find(e=>e.action==='Modelo');
 say(t,(model?model.note+'\n':'')+detail)
}
function display(lines){
 $('actions').replaceChildren();$('out').replaceChildren();$('detail').textContent=lines[0];
 for(const line of lines)el($('out'),'pre',line);
}
function showAtlas(a){
 revealReview();
 display([a.plan,...a.evidence]);
 const field=el($('out'),'input','');field.placeholder='Buscar archivo, función, tabla o ruta';
 const area=el($('out'),'div','');
 function list(){
  area.replaceChildren();const q=field.value.toLowerCase();
  const matches=a.files.filter(f=>JSON.stringify(f).toLowerCase().includes(q));
  el(area,'small',matches.length+' resultados · hasta 60 visibles');
  for(const f of matches.slice(0,60)){
   const details=el(area,'details','');el(details,'summary',f.file+' · '+f.lines+' líneas');
   const rel=a.links.filter(x=>x.includes(f.file)).map(x=>x.join(' → '));
   el(details,'pre',[...rel,...f.routes.map(t=>'L'+t.line+' '+t.name),...f.symbols.map(t=>'L'+t.line+' '+t.name),...f.tables].join('\n')||'Sin conexiones literales detectadas.')
  }
 }
 field.oninput=list;list();
 const details=el($('out'),'details','');el(details,'summary','Omisiones y referencias pendientes');
 el(details,'pre',[...a.skipped.map(x=>x.file+' · '+x.reason),...a.unresolved.map(x=>x.join(' → '))].join('\n')||'Sin omisiones.');
 el($('actions'),'button','Descargar inventario JSON').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(a,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='studio-'+a.sha.slice(0,9)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
 };
}
function summarizeTask(task){
 const p=task.proposal;
 const version=deployment?'Versión en pruebas · '+deployment.slice(0,9):'Versión en pruebas sin confirmar';
 const head='Tarea '+task.id.slice(0,8)+' · '+task.goal.slice(0,220);
 const lines=[head];
 if(p?.report){
  lines.push(p.kind==='chat'?'Conversación · sin edición':p.kind==='clarify'?'Falta precisar el objetivo':p.localOnly?'Inspección local · análisis incompleto':'Informe de solo lectura');
  lines.push(spokenResult(p.plan,p));
  
 }else if(p?.diff?.length){
  lines.push(task.state==='review'?'Borrador pendiente de aprobación. Sin guardar.':releaseLabels[task.release]||states[task.state]);
  lines.push('Cambios · '+[...new Set(p.diff.map(d=>d.path))].join(', '));
  lines.push('Comprobaciones registradas · '+(p.checks?.length||0));
  lines.push(p.profilePreview?.length?'Vista previa simulada':Object.keys(p.files||{}).some(f=>f.endsWith('.html'))?'Vista previa HTML':'Vista del código · sin muestra visual');
  if(task.outcome?.sha)lines.push('Rama · '+task.outcome.sha.slice(0,9));
 }else{
  lines.push(states[task.state]||'Estado desconocido');
  if(task.state==='failed')lines.push(task.events.at(-1)?.note||'Revisa la actividad.');
 }
 lines.push(version);
 return lines.filter(Boolean).join('\n');
}
async function recall(turn,preview){
 const endpoint='/resume?project='+encodeURIComponent(currentProject);
 let ctx=await api(endpoint+(preview?'&preview=1':''));
 if(preview&&!ctx.id&&turn===thread)ctx=await api(endpoint);
 if(turn!==thread)return;
 if(!ctx.id){
  say('No encontré tareas de Studio 1.3 guardadas para este proyecto. Las tareas anteriores sin proyecto siguen en Actividad. ¿Qué objetivo retomamos?');
  note('Sin tarea recuperada');return;
 }
 const question=history.at(-1);
 const empty=history.length===1;
 parentJob=null;cursor=null;tab='Actividad';
 await follow(ctx.id);
 if(turn!==thread||job?.id!==ctx.id)return;
 lastContext=ctx.objective||'';
 if(empty){history.splice(0,1,...ctx.turns,question)}
 if(preview&&job.proposal?.diff?.length){tab='Vista previa';render();revealReview()}
 say(summarizeTask(job));
 note('Estado recuperado · '+currentProject+' · sin ejecutar de nuevo');
}
function priorTurns(){
 return {project:currentProject,objective:lastContext,turns:history.slice(0,-1).filter(m=>typeof m.content==='string').slice(-8).map(m=>({role:m.role,content:m.content.slice(0,1000)}))};
}
function remember(){
 try{sessionStorage.setItem('studio-dialog:'+currentProject,JSON.stringify({objective:lastContext.slice(0,1400),turns:history.filter(m=>typeof m.content==='string').slice(-8).map(m=>({role:m.role,content:m.content.slice(0,20000)}))}))}catch{}
}
window.restoreStudioDialog=()=>{
 try{
  const ctx=JSON.parse(sessionStorage.getItem('studio-dialog:'+currentProject));
  if(history.length||!Array.isArray(ctx?.turns)||!ctx.turns.length||
     !ctx.turns.every(m=>['user','assistant'].includes(m?.role)&&typeof m.content==='string'))return false;
  showNotif('Historial recuperado de '+currentProject);
  lastContext=ctx.objective||'';
  for(const m of ctx.turns){restoreTurn(m)}
  return true;
 }catch{return false}
};

window.restoreProject=async()=>{
 const turn=thread;
 const ready=()=>thread===turn&&!history.length;
 try{
  const ctx=await api('/resume?project='+encodeURIComponent(currentProject));
  if(!ready())return;
  if(!ctx.id){window.restoreStudioDialog();return}
  lastContext=ctx.objective||'';
  for(const m of ctx.messages||ctx.turns){
   let detail='';
   if(m.role==='assistant'&&m.content.includes('INVESTIGACIÓN SOLICITADA')&&m.content.includes('QuickJS · ')&&!m.content.includes('Soy URUS Studio')){
    const parts=m.content.split('INVESTIGACIÓN SOLICITADA');
    detail=parts.shift().trim();m.content=parts.join('\n').trim();
   }
   restoreTurn(m,detail);
  }
  remember();
  const msgs=document.getElementById('messages');msgs.scrollTop=msgs.scrollHeight;
  if(ctx.kind==='audit'&&ctx.state==='diagnosed'&&!job&&!working){await follow(ctx.id)}
  if(ctx.state==='running'){watch=ctx.id;busy.textContent='Studio está trabajando…';await follow(ctx.id)}
 }catch{if(ready()){window.restoreStudioDialog();showNotif('No pude recuperar el historial del servidor.')}}
};
window.studioRoute=async function(t,explicit,visible=t,repair=false){
 const clean=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
 const message=clean(t).replace(/^(?:urus|studio|por favor)[, ]+/,'');
 if(message.startsWith('/'))return false;
 const copied=/^puedo inventariar la rama/.test(message)||history.some(m=>m.role==='assistant'&&typeof m.content==='string'&&clean(m.content)===message);
 const scopeText=message.replace(/\b(?:no (?:modifiques|cambies|edites|toques|implementes|hagas cambios)|sin (?:editar|modificar|implementar|hacer cambios))\s+(?:en\s+)?(?:la\s+)?produccion(?=\s*(?:[.!?]|$|ni\s+publiques\b))/g,'');
 const readOnly=/\b(?:no (?:modifiques|cambies|edites|toques|implementes|hagas cambios)|sin (?:editar|implementar|modificar|hacer cambios)|solo (?:analiza|explica|lectura))\b/.test(scopeText);
 let action='auto';
 if(/^[¿]?(?:en que|donde) (?:nos )?quedamos[?!. ]*$|^retoma (?:la )?ultima tarea[.! ]*$/.test(message))action='resume';
 else if(/^(?:ensename|muestrame|dejame ver) (?:como quedo|la vista previa|los cambios|el resultado)[?!. ]*$/.test(message))action='preview';
 else if(/^(?:verificar?|prueba|comprueba|verifica) studio en (?:el )?navegador[.! ]*$/.test(message))action='browser';
 else if(copied)action='clarify';
 else if(/^(?:apruebo|aprobado|publica|haz commit|despliega|fusiona)[.! ]*$/.test(message))action='review';
 else if(/^(?:ejecuta|corre|lanza|prueba|verifica) (?:las )?(?:pruebas (?:de |del )?)?(?:studio|trazabilidad|sintaxis|motor)[.! ]*$/.test(message))action='tests';
 else if(/^(?:inventaria|lista) (?:todo )?el repositorio[.! ]*$/.test(message)||/\bsin (?:ia|modelo)\b/.test(message))action='atlas';
 else if(/^consulta los (?:logs|registros) de railway[.! ]*$/.test(message))action='logs';
 else if(/^(?:ejecuta las pruebas de business scan|.*(?:direccion maestra|marco simbiotico|criterio estrategico))/.test(message))action='auto';
 else if(/^(?:¿?que (?:opinas|te parece)|(?:estoy|ando) (?:pensando|considerando)|pense en|se me ocurre|tengo una idea|(?:dale[, ]+)?(?:hazlo|adelante|implementalo)|investiga)\b/.test(message))action='auto';
 else if(!readOnly&&(explicit||parentJob&&job?.state==='review'&&!/[?¿]/.test(t)))action='edit';

 if(working||watch){showNotif('Ya hay una tarea en curso. Se conserva tu instrucción.');return true}
 const turn=thread;working=true;busy.textContent='Studio está trabajando…';
 const button=document.getElementById('send-btn');button.disabled=true;
 const savedDraft=(action==='browser'||message==='ejecuta las pruebas de studio')&&t!==input.value?input.value:null;
 input.value='';updateCount();addMessage('user',visible);history.push({role:'user',content:visible});
 resetStudioReview();attach();note('Revisando…');
 try{
  if(['tests','logs','atlas','edit','review'].includes(action)||/^(audita|profundiza|investiga|ejecuta las pruebas)/.test(message))panel(true);
  if(action==='resume'||action==='preview'){
   await recall(turn,action==='preview');
  }else if(action==='browser'){
   panel(true);note('Verificando HTTP, escritorio, móvil y reversión…');
   const r=await api('/browser',{project:currentProject,repair:repair===true});
   if(turn!==thread)return true;
   cursor=null;tab='Actividad';watch=r.id;await follow(r.id);
  }else if(action==='tests'){
   const tasks=message.includes('sintaxis')?['sintaxis']:message.includes('trazabilidad')?['trazabilidad']:['sintaxis','trazabilidad'];
   const lines=[];
   for(const task of tasks){
    note('Ejecutando '+task+'…');const r=await api('/tests',{task});
    if(turn!==thread)return true;
    await follow(r.id);if(job.state!=='diagnosed')throw Error(job.events.at(-1)?.note||'Prueba detenida');
    lines.push(...job.proposal.evidence);
   }
   say('Pasaron '+lines.length+' comprobaciones en Studio. Se probó el código desplegado. La experiencia completa del usuario requiere una prueba aparte.',lines.join('\n'));
   note('Pruebas completadas · sin consultas de IA');
  }else if(action==='clarify'){
   display(['Sin ejecución. El mensaje parece una respuesta copiada o una instrucción sin objetivo.']);
   $('state').textContent='Esperando aclaración';map([]);
   note('Sin ejecución · se conserva la tarea anterior.');
   say('Necesito confirmar el objetivo. '+(lastContext?'El último encargo era «'+lastContext.slice(0,240)+'». ¿Quieres retomarlo o cambiar de tarea?':'¿Qué quieres mejorar y qué resultado esperas?')+' No preparé ningún cambio.');
  }else if(action==='help'){
   say('Puedo inventariar la rama de pruebas, relacionar archivos, rutas y tablas, revisar incidencias y preparar cambios con pruebas. Dime «Audita el repositorio» o «Consulta los logs de Railway». Para escribir en GitHub tendrás que revisar y aprobar.');note('Sin consulta de IA.');
  }else if(action==='review'){
   if(job?.state==='review'){tab='Cambios';cursor=null;render()}
   say(job?.state==='review'?'Revisa el parche y pulsa Aprobar y crear rama.':'No hay una propuesta pendiente. Puedes abrir otra tarea en Herramientas.');note('Sin escritura automática.');
  }else if(action==='atlas'){
   const a=await api('/atlas?q='+encodeURIComponent(t.slice(0,850)));
   if(turn!==thread)return true;
   lastAudit=a;showAtlas(a);lastContext=t;
   say('Revisé '+a.analyzed+' de '+a.total+' archivos. Pulsa Auditar repositorio para contrastar rutas, investigar y ejecutar pruebas.',a.plan+'\n'+a.evidence.join('\n'));
   note('Inventario local · pulsa Auditar repositorio para contrastarlo.');
  }else if(action==='logs'){
   const v=await api('/logs');if(turn!==thread)return true;
   const git=await api('/files').catch(()=>null);if(turn!==thread)return true;
   const lines=[v.origin+' · '+v.note,!git?'GitHub sin conexión. Los registros se consultan por separado.':'GitHub '+git.sha.slice(0,9)+' · Railway '+(deployment.slice(0,9)||'sin versión')+' · '+(!deployment?'Sin comparación disponible':deployment===git.sha?'Versiones coincidentes':'Versiones distintas'),...v.events.slice(0,40).map(e=>e.at+' · '+e.label+' '+(e.code||''))];
   display(lines);say(lines.slice(0,7).join('\n')+(v.events.length?'':'\nSin eventos reconocidos en esta muestra.'));note('Sin llamadas al modelo.');
  }else{
   if(/^audita (todo )?el repositorio/.test(message)){lastAudit=null;selected.clear();files()}
   if(action==='auto'){parentJob=null;$('create').value=''}
   if(action==='edit'&&job?.state==='review'&&job.proposal?.rationale&&/^(?:ajusta|modifica|corrige|cambia) (?:el borrador|la propuesta|ese cambio)/i.test(t))parentJob=job.id;

   const createPath=t.match(/(?:services|public|test|routes|urus-core)\/[\w./-]+\.(?:js|html|css|cjs|json|md)\b/i)?.[0];
   if(action==='explain'&&lastContext&&/^(explica(me)? (eso|lo anterior)|profundiza)/i.test(t))t+=' · '+lastContext.slice(0,600);
   if(!parentJob)$('create').value=['auto','edit'].includes(action)&&/^crea/i.test(t)&&createPath&&!catalog.includes(createPath)?createPath:'';
   if(action==='edit'&&!parentJob&&/^(hazlo|corr[ií]gelo|arr[eé]glalo)/i.test(t)&&!lastContext)throw Error('Indica el cambio o el archivo para poder preparar una propuesta.');
   $('goal').value=action==='edit'&&lastContext&&/^(hazlo|corr[ií]gelo|arr[eé]glalo)/i.test(t)?lastContext+'\n'+t:t;
   if(action!=='auto')lastContext=$('goal').value;
   await submit(action,true);
  }
 }catch(e){if(turn===thread){busy.textContent='';watch=null;note(e.message);say(e.message)}}
 finally{working=false;button.disabled=false;if(turn!==thread)return true;if(!watch)busy.textContent='';if(savedDraft&&!input.value)input.value=savedDraft;input.focus()}
 return true;
};
window.clearEngineering=(forget=false)=>{if(forget)try{sessionStorage.removeItem('studio-dialog:'+currentProject)}catch{}thread++;statusTicket++;busy.textContent='';
 $('latest').hidden=true;$('latest').onclick=null;$('history').replaceChildren();$('recent').replaceChildren();
 queueMicrotask(safe(refresh));watch=null;lastContext='';lastAudit=null;reset()};
window.studioReady=()=>{attach();window.restoreProject();safe(init)()};
$('close').onclick=()=>{if($('goal').value)input.value=$('goal').value;attach();input.focus()};
document.getElementById('engineeringOpen').onclick=safe(async()=>{
 if(!ui.querySelector('main').classList.contains('docked'))return $('close').click();
 ui.querySelector('main').classList.remove('docked');document.body.append(box);box.style.cssText='position:fixed;inset:0;z-index:5000;overflow:auto;background:#101011';
 $('goal').value=input.value;render();$('goal').focus();await init()
});
$('atlas').onclick=()=>{if(lastAudit)showAtlas(lastAudit);else window.studioRoute('Inventaria el repositorio',false)};
$('terminal').onclick=()=>window.studioRoute('Ejecuta las pruebas de Studio',false);
$('logs').onclick=()=>window.studioRoute('Consulta los registros de Railway',false);
box.onclick=()=>{};
})();
