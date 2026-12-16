'use strict';
// The invitation stays in the fragment; send it only to the scoped endpoint.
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
function invite(){return task(async()=>{
 const r=await api('/world/invite',{});
 const link=location.origin+location.pathname+'#visit='+r.token;
 dialog('<h2>Invitación privada</h2><p>Un enlace por empresa. Quien lo tenga podrá leer y continuar esta entrevista hasta '+localTime(r.expires)+'.</p><input readonly id=share aria-label="Enlace privado" value="'+esc(link)+'">'+btn('Copiar enlace','copyVisit()')+'<a target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">Abrir entrevista</a><p id=copied></p>');
})}
async function copyVisit(){
 try{await navigator.clipboard.writeText($('share').value);$('copied').textContent='Enlace copiado.'}
 catch{$('share').select();$('copied').textContent='Copia el enlace seleccionado.'}
}
function inbox(){return task(async()=>{
 const {items}=await api('/world/inbox');
 dialog('<h2>Solicitudes e invitaciones</h2>'+(items.map(x=>{
  const label=x.run?'Transferida a Factory':({start:'Sin iniciar',confirm:'Identificación',talk:'Entrevista',report:'Diagnóstico',sent:'Revisión pendiente'})[x.step];
  return '<div class=strip><strong>'+esc(x.name||'Invitación')+'</strong> · '+label+'<p>'+localTime(x.expires)+' · '+(x.revoked?'Revocada':x.expired?'Vencida':'Vence')+'</p>'+
   (x.step==='sent'?'<a href="?case='+x.id+'">Revisar expediente →</a> ':'')+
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
async function turn(action,extra={}){
 return task(async()=>{
  rec?.abort();
  msg(({identify:'Buscando referencias públicas…',answer:'Analizando tu respuesta…',request:'Enviando la solicitud…'})[action]||'Abriendo entrevista…');
  const response=await fetch('/v1/os-brain/world/session',{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
   headers:{'Content-Type':'application/json','x-world-invite':location.hash.slice(7)},body:JSON.stringify({action,revision,...extra})});
  const r=await response.json();
  if(!response.ok)throw Error(r.error||'No se pudo abrir la sesión.');
  visit=r.state;revision=r.revision;renderVisit();
 });
}
function renderVisit(start=false){
 const s=visit;
 active=start||s.step!=='start';
 let body='',label='',title='';
 if(!active){
  spoken=welcome+' '+intro;
  $('view').innerHTML='<section class=home>'+globe+'<h1>'+welcome+'</h1><p>'+intro+'</p>'+btn('Quiero hablar con URUS','renderVisit(true)',true)+'</section>';
  speak(spoken);return;
 }
 if(s.step==='start'){
  label='01 · Identificación';title='¿Cómo se llama tu negocio?';
  body='<label>Nombre público<input id=company maxlength=120 autocomplete=organization></label><label>Municipio y sector<input id=place maxlength=100 placeholder="Arecibo · Textiles"></label><p>Buscaré solo estos datos en la web. Usa información autorizada. Este enlace da acceso a la entrevista durante 24 horas desde su emisión.</p>'+btn('Buscar mi empresa',"turn('identify',{text:$('company').value,place:$('place').value})",true);
 }else if(s.step==='confirm'){
  label='02 · Identidad';title='¿Qué referencia corresponde a '+s.name+'?';
  body=(s.sources.map((r,i)=>'<article class=strip><a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(r.title)+'</a><p>'+esc(r.excerpt)+'</p>'+btn('Es mi empresa',"turn('confirm',{source:"+i+"})")+'</article>').join('')||'<p>No encontré una referencia comprobable. Podemos trabajar con tu relato.</p>')+btn('Continuar sin referencia',"turn('confirm',{source:-1})",true);
 }else if(s.step==='talk'){
  label='03 · Conversación';title=s.question;
  body=(s.turns.length?'<details><summary>Respuestas anteriores</summary>'+s.turns.map(t=>'<p>'+esc(t.question)+'</p>'+esc(t.answer)).join('')+'</details>':'')+
   '<label>Tu respuesta<textarea id=transcript rows=4 maxlength=2000 oninput="msg(\'\')"></textarea></label><p>Evita datos personales o sensibles. El dictado puede enviar audio al proveedor del navegador. Revisa el texto antes de enviarlo.</p>'+btn('Dictar','dictate()')+btn('Enviar respuesta',"turn('answer',{text:$('transcript').value})",true);
 }else if(s.step==='report'){
  label='04 · Descubrimientos';analysis=s.analysis;d.name=s.name;title=analysis.summary;
  body=analysis.processes.map((p,i)=>'<article class=strip><small>0'+(i+1)+' · '+esc(p.name)+'</small><h3>'+esc(p.pain)+'</h3><p>'+esc(p.cite?'Tu relato · “'+p.cite+'”':'Sin cita literal · por validar')+'</p><p>Hipótesis · '+esc(p.reason)+'</p><strong>'+esc(p.action)+'</strong></article>').join('')+
   (s.refs?'<p>Referencia confirmada · '+esc(s.refs)+'</p>':'')+(s.pending?'<p>Por validar · '+esc(s.pending)+'</p>':'')+
   '<h2>Propuesta de piloto</h2><p>'+esc(analysis.scope)+'</p>'+analysis.modules.map(m=>'<div class=strip>'+esc(m)+'</div>').join('')+'<div id=sample>'+preview()+'</div><p>El ejemplo es ilustrativo. La solicitud envía tu entrevista al fundador para revisión, sin cargo ni construcción automática.</p>'+btn('Solicitar implementación',"turn('request')",true);
 }else{
  label='05 · Solicitud enviada';title='Tu solicitud está en revisión.';body='<p>'+esc(s.name)+' · El fundador revisará el diagnóstico y el alcance antes de autorizar una construcción.</p>';
 }
 spoken=title;
 $('progress').textContent=label;
 $('view').innerHTML='<section class=split><aside>'+globe+'<b>'+esc(s.name||'Business Scan')+'</b></aside><section class=box><small>'+label+'</small><h2>'+esc(title)+'</h2>'+body+timeline(s.events)+'</section></section>';
 speak(title);scrollTo(0,0);
}
function openVisit(){
 $('agents').hidden=true;$('back').hidden=true;
 document.querySelector('footer a').remove();
 document.querySelector('header small').textContent='Entrevista privada';
 $('voice').onclick=()=>{voice=!voice;$('voice').textContent=voice?'Silenciar':'Activar voz';speak(spoken)};
 turn('read');
}
