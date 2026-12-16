'use strict';
// The invitation stays in the fragment; send it only to the scoped endpoint.
const publicScreen=document.documentElement.hasAttribute('data-world-open');
const practice=!publicScreen&&!location.hash&&new URLSearchParams(location.search).get('practice')==='1';
const openWorld=publicScreen||practice;
let openToken='';
const invited=location.hash.startsWith('#visit=');
let visit,revision=0,spoken='';
const welcome='Bienvenido a URUS World.';
const intro='Una conversación para descubrir qué parte de tu negocio podemos mejorar.';
const localTime=t=>new Date(t).toLocaleString('es-PR');
function dialog(content){
 const m=$('modal');
 m.innerHTML=content+btn('Cerrar',"$('modal').close()");
 if(!m.open)m.showModal();
}
function identityForm(){
 return '<label>Nombre público<input id=company maxlength=120 autocomplete=organization placeholder="Nombre de la empresa"></label><details><summary>Afinar búsqueda · opcional</summary><label>Municipio, país o sector<input id=place maxlength=100></label><label>Web o correo corporativo<input id=domain maxlength=240 autocomplete=off></label><small>Solo se utiliza el dominio del correo.</small></details>';
}
function identity(){
 const name=$('company').value.trim(),place=$('place').value.trim();
 const host=$('domain').value.split('@').pop().replace(/^https?:\/\//i,'').split(/[/?#]/)[0];
 return {name,place,host};
}
function prepareMeeting(){
 dialog('<small>URUS ENTERPRISE　 /　 FUNDADOR</small><h2>Preparar una reunión</h2><p>Contrastaré la actividad pública y prepararé preguntas para validar en privado.</p>'+identityForm()+btn('Investigar empresa','invite(true)',true)+'<p role=status id=meetingStatus></p>');
}
function meetingReport(r){
 const v=r.report;
 if(!v)return '';
 const links=v.sources.map((x,i)=>'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">'+(i+1)+' · '+esc(x.title)+'</a></p>').join('');
 const bullets=rows=>rows.map(t=>'<li>'+esc(t)+'</li>').join('');
 return '<small>SOLO FUNDADOR　 /　 '+localTime(v.at)+'</small><h2>'+esc(r.name)+'</h2><p>'+v.searches+' de '+(v.total||2)+' búsquedas · '+(v.domains||new Set(v.sources.map(x=>x.site)).size)+' dominios · '+v.sources.length+' referencias · '+v.findings.length+' citas literales</p>'+
 (v.pages!==undefined?'<p>'+v.pages+' referencias con pasajes de página · Redes con referencias seleccionadas · '+esc(v.channels.join(', ')||'ninguna')+'</p>':'')+
 (v.canonical&&v.canonical!==r.name?'<p>Nombre encontrado · '+esc(v.canonical)+'</p>':'')+
 (v.lead?'<h3>Dirección · referencia pública</h3><a target="_blank" rel="noopener noreferrer" href="'+esc(v.lead.url)+'">'+esc(v.lead.person)+'</a><p>“'+esc(v.lead.quote)+'”</p>':'')+
 '<h3>Relaciones por verificar</h3><p>Una sucursal, un proveedor o una alianza no acreditan propiedad común.</p>'+
 (v.links?.length?v.links.map(x=>'<article class=strip><small>'+esc(x.type)+' · Fuente '+(x.i+1)+'</small><h3>'+esc(x.entity)+'</h3><p>“'+esc(x.quote)+'”</p><a target="_blank" rel="noopener noreferrer" href="'+esc(v.sources[x.i].url)+'">'+esc(v.sources[x.i].site)+'</a></article>').join(''):'<p>Sin vínculos documentados en los extractos.</p>')+
 (v.findings.length?'<h3>Evidencia pública · identidad por confirmar</h3>'+v.findings.map(f=>'<article class=strip><small>FUENTE '+(f.i+1)+' · '+esc(v.sources[f.i].site)+'</small><h3>'+esc(f.topic)+'</h3><p>“'+esc(f.quote)+'”</p><b>Para la reunión</b><p>'+esc(f.question)+'</p></article>').join(''):'<p>'+(v.status==='unavailable'?'El análisis de las fuentes no se completó.':'No hay evidencia suficiente para atribuir actividad.')+' Confirma la identidad o precisa el dominio antes de continuar.</p>')+
 (v.hypotheses.length?'<h3>Hipótesis privadas</h3><ul>'+bullets(v.hypotheses)+'</ul>':'')+(v.gaps.length?'<h3>Por aclarar</h3><ul>'+bullets(v.gaps)+'</ul>':'')+
 (links?'<details><summary>Consultar fuentes</summary>'+links+'</details>':'');
}
function seeResearch(id){return task(async()=>{
 try{dialog(meetingReport(await api('/world/research/'+id)))}catch(e){dialog('<p>'+esc(e.message)+'</p>')}
})}
function invite(prepare=false,live=false){return task(async()=>{
 const data=prepare?{prepare,...identity()}:{};
 if(prepare){
  if(!data.name||data.name.includes('@')){$('meetingStatus').textContent='Indica el nombre público sin correo.';return}
  $('meetingStatus').textContent='Consultando fuentes y contrastando citas…';
  $('modal').querySelectorAll('button').forEach(b=>b.disabled=true);
 }
 let r;
 try{r=await api('/world/invite',data)}catch(e){dialog('<p>'+esc(e.message)+'</p>');return}
 const link=location.origin+location.pathname+'#visit='+r.token;
 if(live){location.replace(location.pathname+'?live=1#visit='+r.token);return}
 dialog(meetingReport(r)+'<h3>Entrevista privada</h3><p>Quien tenga este enlace podrá continuar la entrevista hasta '+localTime(r.expires)+'. Las notas privadas quedan en Brain.</p><input readonly id=share aria-label="Enlace privado" value="'+esc(link)+'">'+btn('Copiar enlace','copyVisit()')+'<a class=launch target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">Abrir como entrevistado →</a><p id=copied></p>');
 $('modal').scrollTop=0;
})}
function processMap(a){
 return '<section class=journey><small>MAPA DEL PROCESO · POR VALIDAR</small>'+a.processes.map(p=>'<h3>'+esc(p.name)+'</h3>'+[['Flujo declarado',p.flow],['Fricción',p.pain],['Causa posible',p.reason],['Intervención',p.action]].filter(x=>x[1]).map(([k,v])=>'<div><b>'+k+'</b><br>'+esc(v)+'</div>').join('')).join('')+'</section>';
}
async function copyVisit(){
 try{await navigator.clipboard.writeText($('share').value);$('copied').textContent='Enlace copiado.'}
 catch{$('share').select();$('copied').textContent='Copia el enlace seleccionado.'}
}
// Render only client-safe citations. Examples never mutate a case or invoke Factory.
function estimateTime(container){
 const [count,minutes]=[...container.querySelectorAll('input')];
 const out=container.querySelector('output');
 if(!count.value||!minutes.value){out.textContent='';return}
 if(!count.validity.valid||!minutes.validity.valid){
  out.textContent='Usa cifras positivas y un número entero de casos.';return
 }
 const hours=Number(count.value)*Number(minutes.value)/60;
 out.textContent=hours.toLocaleString('es-PR',{maximumFractionDigits:2})+' horas de trabajo al mes según tus cifras. Falta medir cuánto podría reducirse.';
}
function timePanel(){
 return '<details class=strip><summary>Calcular tiempo dedicado</summary><p>Cuenta solo trabajo activo, sin incluir la espera. Estos números se quedan en esta pantalla.</p><label>Casos por mes<input type=number min=1 max=10000000 step=1 inputmode=numeric oninput="estimateTime(this.closest(&quot;details&quot;))"></label><label>Minutos de trabajo por caso<input type=number min=0.1 max=100000 step=any inputmode=decimal oninput="estimateTime(this.closest(&quot;details&quot;))"></label><p>Casos × minutos ÷ 60</p><output aria-live=polite></output></details>';
}
function clientResult(s){
 const facts=s.highlights||[];
 const evidence=facts.map(f=>f.topic+' '+f.quote).join(' ');
 const delivery=/entrega|transporte|logística|delivery|shipping|envíos?/i.test(evidence);
 const stores=/showroom|tiendas|sucursales|salas de exhibición|stores/i.test(evidence);
 const booking=/reservas?|citas|appointment|booking/i.test(evidence);
 const focus=delivery?'entrega|transporte|logística|delivery|shipping|envío':stores?'showroom|tiendas|sucursales|salas de exhibición|stores':booking?'reservas?|citas|appointment|booking':'';
 const lead=facts.find(f=>new RegExp(focus,'i').test(f.topic+' '+f.quote));
 const card=f=>'<article class=strip><b>'+esc(f.topic)+'</b><p>“'+esc(f.quote)+'”</p><a target="_blank" rel="noopener noreferrer" href="'+esc(f.url)+'">Consultar fuente ↗</a></article>';
 const validated=s.analysis?.processes?.find(p=>p.cite&&s.turns?.some(t=>t.answer.includes(p.cite)));
 const business=esc(s.displayName||s.name||'tu empresa');
 const example=delivery?['Coordinar ventas y entregas',stores?'Si una tienda promete una entrega que depende de otra sucursal, ¿quién confirma la fecha?':'Si cambia la fecha de una entrega, ¿cómo se enteran ventas y el cliente?', 'Pedido 014 · Entrega prevista para el martes','Simular un retraso','Transporte propone el jueves. Ventas recibe la nueva fecha y el pedido queda pendiente de confirmación del cliente.','Tiempo entre el cambio de fecha y la confirmación del cliente.']:
 stores?['Consultar disponibilidad entre tiendas','¿Qué pasa si una tienda vende un producto disponible en otra ubicación?','Pedido 014 · Sin existencias en la tienda de origen','Simular una transferencia','La segunda tienda recibe la solicitud de reserva. Ventas espera la confirmación antes de prometer una fecha.','Minutos hasta confirmar disponibilidad en otra tienda.']:
 booking?['Recuperar espacios cancelados','¿Cómo sabe el equipo qué espacio quedó libre?','Cita 014 · Martes, 10 a. m.','Simular cancelación','Recepción ve el espacio disponible y puede ofrecerlo a la siguiente persona en espera.','Tiempo hasta cubrir el espacio disponible.']:
 ['Seguir un caso de principio a fin',lead?.question||'¿Qué paso requiere que alguien vuelva a preguntar por el estado de un caso?','Caso 014 · En espera de revisión','Simular cambio de responsable','El nuevo responsable recibe el estado, la tarea pendiente y la fecha de seguimiento.','Tiempo hasta que el siguiente responsable acepta el caso.'];
 return '<section class=journey><small>OPORTUNIDAD POR VALIDAR</small><h3>'+esc(example[0])+'</h3>'+
  (s.step==='confirm'?'':lead?'<p>Encontré esta referencia sobre '+business+'. Falta confirmar cómo opera el equipo.</p>'+card(lead):'<p>No encontré una cita verificable. Este ejemplo es general.</p>')+
  (validated?'<p>Según tu entrevista · “'+esc(validated.cite)+'”</p><p>'+esc(validated.action)+'</p>':'')+
  (s.question===example[1]?'':'<p>'+esc(example[1])+'</p>')+'<article class=strip><small>PILOTO ILUSTRATIVO · SIN CAMBIOS REALES</small><h3>'+esc(example[2])+'</h3>'+
  '<details><summary>'+esc(example[3])+'</summary><p>'+esc(example[4])+'</p><b>Qué medir</b><p>'+esc(example[5])+'</p></details></article>'+
  (s.step!=='confirm'&&facts.length>1?'<details><summary>Otros hallazgos · '+(facts.length-1)+'</summary>'+facts.filter(f=>f!==lead).map(card).join('')+'</details>':'')+
  timePanel()+'<p><b>Primer paso</b> · Revisa los últimos cinco casos y mide cuánto tardó cada uno. Así podrás decidir si vale la pena probar el piloto.</p></section>';
}
function clientPreview(id){return task(async()=>{
 const r=await api('/world/client-view/'+id);
 dialog('<small>VISTA DEL CLIENTE · INVESTIGACIÓN GUARDADA</small><h2>'+esc(r.state.displayName||r.state.name)+'</h2>'+clientResult(r.state)+btn('Volver a solicitudes','inbox()'));
 $('modal').scrollTop=0;
})}
function reviewInterview(id){return task(async()=>{
 const r=await api('/world/review/'+id);
 dialog('<small>SOLO FUNDADOR · ENTREVISTA PRIVADA</small><h2>'+esc(r.name)+'</h2><p>'+r.turns.length+' respuestas guardadas. No hay solicitud de implementación.</p>'+
  (r.canFile?btn('Guardar y abrir expediente',"fileInterview('"+id+"',"+r.revision+")",true)+'<p>Cierra la entrevista y conserva sus respuestas sin consumir consultas ni iniciar una construcción.</p>':'')+
  btn('Volver a solicitudes','inbox()')+
  r.turns.map((t,i)=>'<article class=strip><b>'+(i+1)+' · '+esc(t.question)+'</b><p>'+esc(t.answer)+'</p></article>').join('')+meetingReport(r));
 $('modal').scrollTop=0;
})}
function fileInterview(id,revision){return task(async()=>{
 try{await api('/world/file',{id,revision});location.assign('?case='+id)}
 catch(e){dialog('<p>'+esc(e.message)+'</p>'+btn('Volver a solicitudes','inbox()'))}
})}
function inbox(){return task(async()=>{
 const {items}=await api('/world/inbox');
 dialog('<h2>Solicitudes e invitaciones</h2>'+(items.map(x=>{
  const label=x.run?'Transferida a Factory':x.step==='review'?'Revisión sin implementación':x.step==='talk'&&x.turns>=10?'Lista para revisión':({start:'Sin iniciar',confirm:'Identificación',talk:'Entrevista',report:'Diagnóstico',sent:'Revisión pendiente'})[x.step];
  return '<div class=strip><strong>'+(x.origin_open==='true'?'World · ':'')+esc(x.name||'Invitación')+'</strong> · '+label+'<p>'+localTime(x.expires)+' · '+(x.revoked?'Revocada':x.expired?'Vencida':'Vence')+'</p>'+
   (x.turns&&['talk','report'].includes(x.step)?btn('Revisar entrevista · '+x.turns+' respuestas',"reviewInterview('"+x.id+"')",true):'')+
   (x.researched&&x.origin_open!=='true'?btn('Ver como cliente',"clientPreview('"+x.id+"')"):'')+(x.researched?btn('Informe previo',"seeResearch('"+x.id+"')"):'')+(['sent','review'].includes(x.step)?'<a href="?case='+x.id+'">Revisar expediente →</a> ':'')+
   (x.expired||x.revoked?'':btn('Revocar enlace',"revokeVisit('"+x.id+"')"))+timeline(x.events)+'</div>';
 }).join('')||'<p>Aún no has creado invitaciones.</p>'));
})}
async function revokeVisit(id){
 if(busy||!confirm('¿Cerrar el acceso de esta invitación?'))return;
 await task(()=>api('/world/revoke',{id}));await inbox();
}
function timeline(events){
 return '<details><summary>Actividad · '+events.length+'</summary>'+events.map(e=>'<p>'+localTime(e.at)+' · '+esc(e.label)+(e.roles.length?' · Perfiles '+e.roles.join(' / '):'')+'</p>').join('')+'</details>';
}
async function beginOpen(){
 const body={person:$('person').value.trim(),name:$('company').value.trim(),place:$('place').value.trim()};
 await task(async()=>{
  msg('Preparando tu sesión…');
  if(practice){
   const r=await api('/world/invite',{...body,practice:true});
   openToken=r.token;visit.name=body.name;renderVisit(true);return;
  }
  const response=await fetch('/v1/os-brain/world/open',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Acceso no disponible.');
  openToken=result.token;
  visit.name=body.name;
  renderVisit(true);
 });
 if(openToken)await turn('identify',{text:body.name});
}
async function turn(action,extra={}){
 return task(async()=>{
  rec?.abort();
  window.speechSynthesis?.cancel();
  msg(({identify:'Buscando referencias públicas…',answer:extra.guide?'Contrastando pistas disponibles…':'Analizando tu respuesta…',request:'Enviando la solicitud…'})[action]||'Abriendo entrevista…');
  const response=await fetch('/v1/os-brain/world/session',{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:openWorld?'same-origin':'no-referrer',
   headers:{'Content-Type':'application/json','x-world-invite':openWorld?openToken:location.hash.slice(7),...(publicScreen?{'x-world-channel':'open'}:{})},body:JSON.stringify({action,revision,...extra})});
  const r=await response.json();
  if(!response.ok)throw Error(r.error||'No se pudo abrir la sesión.');
  visit=r.state;revision=r.revision;
  renderVisit(false,action==='answer'&&visit.step==='talk'&&visit.turns.length>=2&&visit.turns.slice(-2).every(t=>/^(?:no (?:lo )?s[eé]|tampoco|ni idea|aver[ií]gua|invest[ií]ga)/i.test(t.answer)));
 });
}
function renderVisit(start=false,summary=false){
 const s=visit;
 active=start||s.step!=='start';
 let body='',label='',title='';
 if(!active){
  spoken=welcome+' '+intro;
  $('view').innerHTML='<section class=home>'+globe+'<h1>'+welcome+'</h1><p>'+intro+'</p>'+btn('Quiero hablar con URUS','renderVisit(true)',true)+'</section>';
  speak(spoken);return;
 }
 if(s.step==='start'&&openWorld){
  label='01 · Tu empresa';title='¿Qué empresa investigamos?';
  body=openToken?btn('Reintentar investigación',"turn('identify',{text:visit.name})",true):
   '<label>Tu nombre<input id=person maxlength=70 autocomplete=given-name></label><label>Empresa<input id=company maxlength=120 autocomplete=organization></label><label>País o municipio<input id=place maxlength=100 autocomplete=address-level2></label><p>Buscaré tu empresa y ubicación en fuentes públicas. Tu nombre queda en la sesión de URUS. Si solicitas implementación, el fundador recibirá tu nombre y entrevista. Al recargar perderás el acceso.</p>'+btn('Ver descubrimientos','beginOpen()',true);
  if(practice)body=body.replace(/<p>Buscaré.*?<\/p>/,'<p>Práctica privada con búsquedas reales. No se enviará ninguna solicitud.</p>');
 }else if(s.step==='start'){
  label='01 · Identificación';title='¿Cómo se llama tu negocio?';
  body=identityForm()+'<p>Buscaré información pública antes de preguntarte por tu operación. Usa solo información autorizada.</p>'+btn('Buscar mi empresa',"turn('identify',{text:identity().name,...identity()})",true);
 }else if(s.step==='confirm'){
  label='02 · Identidad';title='¿Qué referencia corresponde a '+s.name+'?';
  const choices=s.sources.map((r,i)=>({r,i,f:s.evidence?.find(f=>f.i===i)})).sort((a,b)=>Number(!!b.f)-Number(!!a.f)||(a.f&&b.f?s.evidence.indexOf(a.f)-s.evidence.indexOf(b.f):0));
  if(openWorld){
   title=s.evidence?.length?'Lo que encontré sobre '+s.name:'Aún no pude verificar tu empresa';
   label='02 · Primeros descubrimientos';
   body=(s.highlights?.length?'<details><summary>Ver oportunidad y piloto</summary>'+clientResult(s)+'</details>':'')+(s.evidence||[]).slice(0,4).map((f,j)=>'<article class=strip><small>POR CONFIRMAR</small><h3>'+esc(f.topic)+'</h3><p>“'+esc(f.quote)+'”</p><a rel="noopener noreferrer" target="_blank" href="'+esc(s.sources[f.i].url)+'">'+esc(s.sources[f.i].site)+'</a><div>'+btn('Profundizar en este hallazgo',"turn('confirm',{source:"+f.i+",discovery:"+j+"})",true)+'</div></article>').join('')+'<p>Puedes detenerte aquí o continuar la conversación.</p>'+btn('Continuar sin referencia',"turn('confirm',{source:-1})");
  }else body=(choices.map(({r,i,f})=>'<article class=strip><small>'+esc(r.site||'Referencia pública')+'</small><h3><a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(f?.topic||r.title)+'</a></h3><p>'+esc(f?'“'+f.quote+'”':r.excerpt)+'</p>'+btn('Es mi empresa',"turn('confirm',{source:"+i+"})",!!f)+'</article>').join('')||'<p>No encontré una referencia comprobable. Podemos trabajar con tu relato.</p>')+btn('Continuar sin referencia',"turn('confirm',{source:-1})",!choices.length);
 }else if(s.step==='review'){
  label='04 · Resultados';title=s.displayName||s.name;
  body=clientResult(s)+'<p>Entrevista guardada para revisión. No se solicitó una implementación.</p><details><summary>Ver mis respuestas</summary>'+s.turns.map(t=>'<p>'+esc(t.question)+'</p>'+esc(t.answer)).join('')+'</details>';
 }else if(s.step==='talk'&&(s.atLimit||summary)){
  label='04 · Resumen';title='Lo que sabemos de '+s.name;
  body='<p>'+s.turns.length+' respuestas guardadas. '+(s.atLimit?'La entrevista alcanzó su límite.':'Puedes revisar lo conversado antes de continuar.')+'</p>'+
   clientResult(s)+
   '<details><summary>Respuestas guardadas</summary>'+s.turns.map(t=>'<p>'+esc(t.question)+'</p>'+esc(t.answer)).join('')+'</details>'+
   (practice?'<p>Práctica sin envío.</p>':'<p>Puedes enviar la entrevista para revisión humana sin solicitar una implementación.</p>'+btn('Enviar a revisión',"turn('review')",true))+(s.atLimit?'':btn('Volver a conversar','renderVisit()'));
 }else if(s.step==='talk'){
  label='03 · Conversación';title=s.question;
  body=(s.turns.length?btn('Ver resumen','renderVisit(false,true)'):'<details><summary>Ver oportunidad y piloto</summary>'+clientResult(s)+'</details>')+(s.turns.length?'<details><summary>Respuestas anteriores</summary>'+s.turns.map(t=>'<p>'+esc(t.question)+'</p>'+esc(t.answer)).join('')+'</details>':'')+
   (s.pointers?.length?'<p>Otras pistas para explorar · '+s.pointers.map(esc).join(' / ')+'</p>':'')+'<label>Tu respuesta<textarea id=transcript rows=4 maxlength=2000 oninput="msg(\'\')"></textarea></label><p>Evita datos personales o sensibles. El dictado puede enviar audio al proveedor del navegador. Revisa el texto antes de enviarlo.</p>'+btn('Dictar','dictate()')+btn('Enviar respuesta',"turn('answer',{text:$('transcript').value})",true)+btn('Investiga tú',"turn('answer',{text:'No lo sé. Averígualo tú',guide:true})");
 }else if(s.step==='report'){
  label='04 · Descubrimientos';analysis=s.analysis;d.name=s.name;title=analysis.summary;
  body=analysis.processes.map((p,i)=>'<article class=strip><small>0'+(i+1)+' · '+esc(p.name)+'</small><h3>'+esc(p.pain)+'</h3><p>'+esc(p.cite?'Tu relato · “'+p.cite+'”':'Sin cita literal · por validar')+'</p><p>Hipótesis · '+esc(p.reason)+'</p><strong>'+esc(p.action)+'</strong></article>').join('')+
   processMap(analysis)+(baseline(d)?'<p>'+esc(impact(d))+'</p>':'')+(s.refs?'<p>Referencia confirmada · '+esc(s.refs)+'</p>':'')+(s.pending?'<p>Por validar · '+esc(s.pending)+'</p>':'')+
   '<h2>Propuesta de piloto</h2><p>'+esc(analysis.scope)+'</p>'+analysis.modules.map(m=>'<div class=strip>'+esc(m)+'</div>').join('')+'<div id=sample>'+preview()+'</div><p>El ejemplo es ilustrativo. La solicitud envía tu entrevista al fundador para revisión, sin cargo ni construcción automática.</p>'+btn('Solicitar implementación',"turn('request')",true);
 }else{
  label='05 · Solicitud enviada';title='Tu solicitud está en revisión.';body='<p>'+esc(s.name)+' · El fundador revisará el diagnóstico y el alcance antes de autorizar una construcción.</p>';
 }
 spoken=(label==='03 · Conversación'&&(s.hint||s.analysis?.reflection)?(s.hint||s.analysis.reflection)+' ':'')+title;

 $('progress').textContent=label;
 $('view').innerHTML='<section class=split><aside>'+globe+'<b>'+esc(s.name||'Business Scan')+'</b></aside><section class=box><div class=meter><i style="width:'+(20*Number(label.slice(0,2)))+'%"></i></div><small>'+label+'</small>'+(label==='03 · Conversación'&&(s.hint||s.analysis?.reflection)?'<p class=reflection>'+esc(s.hint||s.analysis.reflection)+'</p>':'')+'<h2>'+esc(title)+'</h2>'+body+timeline(s.events)+'</section></section>';
 if(practice&&s.step==='report'){
  const send=[...$('view').querySelectorAll('button')].find(b=>b.textContent==='Solicitar implementación');
  if(send){send.previousElementSibling.textContent='Ejemplo ilustrativo. La práctica no envía solicitudes.';send.remove()}
 }
 speak(spoken);scrollTo(0,0);
}
function openVisit(){
 document.body.classList.add('interview');$('agents').hidden=true;$('back').hidden=true;
 document.querySelector('footer a')?.remove();
 if(practice){
  $('back').hidden=false;$('back').textContent='Salir de práctica';$('back').onclick=()=>location.assign(location.pathname);
 }
 document.querySelector('header small').textContent=practice?'Práctica · sin envío':openWorld?'Acceso empresarial':'Entrevista privada';
 $('voice').onclick=()=>{voice=!voice;$('voice').textContent=voice?'Silenciar':'Activar voz';speak(spoken)};
 if(openWorld){visit={step:'start',events:[]};renderVisit();return}
 turn('read');
}
