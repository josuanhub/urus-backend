'use strict';
const $=id=>document.getElementById(id);
let invite=location.hash.slice(1),mode;const registering=location.search==='?registro=1';
history.replaceState(null,'',location.pathname);
function gate(m){
 mode=m;
 $('home').hidden=true;$('gate').hidden=false;
 $('company').hidden=m!=='register';$('auth').elements.name.required=m==='register';
 $('auth').elements.password.autocomplete=m==='login'?'current-password':'new-password';
 $('title').textContent={register:'Crea tu espacio privado',login:'Bienvenido de vuelta',join:'Únete al equipo'}[m];
 $('intro').textContent=m==='register'?'Crea una empresa nueva. Si ya existe, pide una invitación al administrador.':'Usa tu nombre de usuario y contraseña.';
 $('enter').textContent={register:'Crear empresa',login:'Entrar',join:'Crear mi cuenta y entrar'}[m];
 $('switcher').textContent=m==='login'?'Registrar empresa':'Ya tengo cuenta';
}
async function api(path,data,key){
 const headers={'Content-Type':'application/json','X-URUS-Enterprise':'1'};
 if(key)headers['X-Studio-Password']=key;
 const r=await fetch('/v1/os-brain/enterprise/'+path,{headers,method:data?'POST':'GET',body:JSON.stringify(data)});
 const result=await r.json().catch(()=>({}));
 if(!r.ok){
   if(r.status===401&&path==='home'){gate('login');return}
   throw Error(result.error||'Operación no disponible.');
 }
 return result;
}
function bind(id,fn,event='click'){
 $(id).addEventListener(event,async e=>{
   e.preventDefault();$('error').textContent='';
   const button=$(id).querySelector('button')||$(id);button.disabled=true;
   try{await fn()}catch(err){$('error').textContent=err.message}finally{button.disabled=false}
 });
}
function list(id,rows,format){
 $(id).replaceChildren(...rows.map(row=>{
   const li=document.createElement('li');li.textContent=format(row);return li;
 }));
}
async function home(){
 const m=await api('home');if(!m)return;
 const admin=m.role==='admin';
 $('audit').hidden=!admin;
 navigation(admin?{top:'Inicio',workspace:'Conversación',memory:'Conocimiento',specialists:'Agentes',operations:'Conectores',team:'Equipo y tareas',orders:'Solicitudes',decisions:'Gobernanza',audit:'Auditoría'}:{top:'Inicio',specialists:'Informes',team:'Tareas',orders:'Solicitudes'});
 $('home').hidden=false;$('gate').hidden=true;
 $('org').textContent=m.name;$('who').textContent=m.login+' · '+(m.role==='admin'?'Administrador':'Equipo');
 $('admin').hidden=$('request').hidden=m.role!=='admin';
 list('tasks',m.tasks,t=>t.description);
 m.tasks.forEach((t,i)=>{
   const box=document.createElement('input');box.type='checkbox';box.checked=t.done;
   box.setAttribute('aria-label',t.description);
   box.onchange=async()=>{box.disabled=true;try{await api('status',{task:t.id,done:box.checked})}catch(err){box.checked=t.done;$('error').textContent=err.message}finally{box.disabled=false}};
   $('tasks').children[i].prepend(box);
 });
 list('requests',m.requests,t=>'Recibida · '+t.description);
 $('files').hidden=!m.scans.length;list('scans',m.scans,t=>t.name);
 await reports(m.role==='admin');
 if(m.role==='admin')await workspace(m.scans);
}
if($('founder')){
 bind('founder',async()=>{
   const data=Object.fromEntries(new FormData($('founder')));
   $('queue').replaceChildren();$('founder').reset();
   const firms=await api('portfolio',undefined,data.key);
   $('access').hidden=true;$('dashboard').hidden=false;
   navigation({top:'Resumen',firms:'Empresas y accesos',offers:'Solicitudes',onboard:'Nueva empresa',accessHistory:'Auditoría de acceso'});
   $('lock').onclick=()=>location.reload();
   $('reload').onclick=()=>{$('founder').elements.key.value=data.key;$('founder').requestSubmit()};
   $('copy').onclick=async()=>{await navigator.clipboard.writeText(location.origin+'/enterprise/?registro=1');$('copy').textContent='Enlace copiado'};
   list('portfolio',firms,f=>'');
   firms.forEach((f,i)=>{
    const li=$('portfolio').children[i];
    node(li,'strong',f.name+' · '+f.login);
    node(li,'small',(f.enabled?'Orión activo':'Orión pausado')+' · '+f.pending+' tareas pendientes');
   });
   firms.forEach((f,i)=>{const b=document.createElement('button');b.textContent=f.enabled?'Pausar Orión':'Activar Orión';b.onclick=async()=>{b.disabled=true;try{await api('access',{org:f.id,enabled:!f.enabled},data.key);f.enabled=!f.enabled;$('reload').click();b.textContent=f.enabled?'Pausar Orión':'Activar Orión'}catch(e){document.getElementById('error').textContent=e.message}finally{b.disabled=false}};document.getElementById('portfolio').children[i].append(b)});
   const requests=await api('requests',undefined,data.key);
   const accessLog=await api('access-log',undefined,data.key);
   list('changes',accessLog,e=>e.name+' · '+new Date(e.at).toLocaleString()+' · '+e.kind);
   $('metrics').replaceChildren();
   for(const [label,count] of [['Empresas',firms.length],['Orión activo',firms.filter(f=>f.enabled).length],['Por cotizar',requests.filter(t=>!t.state).length]]){
    const card=node($('metrics'),'div',label);card.className='metric';node(card,'b',String(count));
   }
   list('queue',requests,t=>t.name+' · '+t.description+(t.state?' · '+t.state:''));
   requests.forEach((t,i)=>{
    if(t.state)return;
    action($('queue').children[i],'Cotizar ampliación',async button=>{
     const amount=prompt('Precio total de esta ampliación en USD');
     if(!amount)return;
     const cents=usd(amount);
     if(!confirm(t.name+' · Enviar cotización por USD '+(cents/100).toFixed(2)+' para '+t.description+'?'))return;
     await api('offer',{request:t.id,cents:usd(amount)},data.key);
     button.replaceWith(' · Cotización enviada');$('reload').click();
    });
   });
 },'submit');
}else{
bind('switcher',()=>gate(mode==='login'?'register':'login'));
for(const action of ['auth','task','request'])bind(action,async()=>{
 const data=Object.fromEntries(new FormData($(action)));
 if(action==='auth'&&mode==='join')data.invite=invite;
 const result=await api(action==='auth'?mode:action,data);$(action).reset();await home();
 if(result.duplicate)$('error').textContent='Ya existe esa tarea pendiente. No se creó otra.';
},'submit');
bind('invite',async()=>{
 $('link').value=location.origin+'/enterprise/#'+(await api('invite',{})).invite;
 $('linkbox').hidden=false;$('link').select();
});
bind('logout',async()=>{await api('logout',{});location.reload()});
if(invite)gate('join');else if(registering)gate('register');else home().catch(e=>$('error').textContent=e.message);
}
var timer;
if($('consult'))bind('consult',async()=>{
 const fields=$('consult').elements;
 if(fields.query.value.trim()&&!fields.allow.checked)throw Error('Autoriza la búsqueda o borra la consulta pública.');
 await api('orion',{goal:fields.goal.value,publicQuery:fields.query.value.trim(),allowSearch:fields.allow.checked});
 $('consult').reset();await reports(true);
},'submit');
async function reports(admin){
 clearTimeout(timer);
 const {enabled,runs}=await api('runs');
 const pending=runs.some(x=>x.state==='pending');
 $('availability').textContent=pending?'Orión está analizando la operación…':!enabled?'Activación pendiente de URUS.':admin?'Elige una propuesta para convertirla en tarea.':'Informes del equipo';
 $('consult').hidden=!admin||!enabled||pending;
 $('reports').replaceChildren();
 $('decisions').replaceChildren();
 const pendingReview=runs.filter(x=>x.state==='ready'&&x.current_access&&x.chosen===null);
 node($('decisions'),'p',pendingReview.length?'Informes por revisar · '+pendingReview.length:'Sin informes pendientes entre los últimos diez.');
 for(const run of pendingReview){
  const a=node($('decisions'),'a',run.goal.slice(0,78)+' ↗');a.href='#run-'+run.id;
  a.onclick=()=>{$('run-'+run.id).open=true};node($('decisions'),'br');
 }
 function add(parent,tag,text){
   const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 }
 for(const [n,run] of runs.entries()){
   const panel=add($('reports'),'details','');panel.open=n===0;panel.id='run-'+run.id;
   add(panel,'summary',run.goal);
   add(panel,'small',new Date(run.created).toLocaleString()+' · '+({failed:'Fallido',ready:'Informe validado',pending:'En curso',rejected:'Rechazado'}[run.state]||run.state));
   const canDecide=admin&&enabled&&run.current_access&&run.receipt&&run.state==='ready'&&run.chosen===null;
   if(run.state==='rejected')add(panel,'strong','Rechazada · Sin tarea');
   if(admin&&run.state==='ready'&&run.chosen===null&&!canDecide)add(panel,'p','Sin autorización vigente. Solicita un nuevo análisis cuando esté habilitado.');
   if(admin){
     const replay=add(panel,'button','Ver historial de decisiones');
     replay.onclick=async()=>{
       try{
         const {events}=await api('replay/'+run.id);
         const history=add(panel,'details','');history.open=true;
         add(history,'summary','Historial · Solo lectura');
         const labels={started:'Inicio',review:'Informe comprobado',blocked:'Bloqueada',rejected:'Rechazada',task_created:'Tarea creada',failed:'Análisis fallido'};
         for(const e of events)add(history,'p',[new Date(e.at).toLocaleString(),labels[e.kind],e.actor,e.policy,e.detail.reason,e.detail.task,e.detail.option?.action].filter(Boolean).join(' · '));
         replay.remove();
       }catch{$('error').textContent='Historial no disponible para este informe.'}
     };
   }
   if(!run.report){
    add(panel,'p',run.state==='pending'?'En curso':'El análisis no produjo un informe validado. Los informes anteriores se conservan por separado.');
    if(admin&&enabled&&!pending&&run.state==='failed')action(panel,'Revisar antes de reintentar',()=>{
     $('consult').reset();$('consult').elements.goal.value=run.goal;$('consult').elements.goal.focus();
     $('error').textContent='Revisa el objetivo y vuelve a autorizar la búsqueda si corresponde.';
    });
    continue;
   }
   const {blueprint:b,participants,advice}=run.report;
   add(panel,'small',participants.map(x=>x.id).join(' · ')+' · LYRA');
   if(advice.responses){
    add(panel,'h3','Respuesta de Orión');
    if(!advice.responses.length)add(panel,'p','Síntesis incompleta. Revisa los objetivos pendientes antes de decidir.');
    for(const item of advice.responses){add(panel,'strong',item.objective);add(panel,'p',item.answer)}
    add(panel,'h3','Fuentes y límites');
    if(!run.report.sources?.length)add(panel,'p',run.report.query?'Sin resultados públicos utilizables. Comparación pendiente.':'Análisis interno sin búsqueda externa.');
    for(const [i,item] of (run.report.sources||[]).entries()){
     const link=add(panel,'a','['+(i+1)+'] '+item.title);link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
     add(panel,'p',item.excerpt);
    }
    add(panel,'h3','Contraste de especialistas');
   }
   for(const f of advice.findings)add(panel,'p',f.id+' · «'+f.quote+'» '+f.proposal);
   add(panel,'p',advice.caution+' '+b.review);
   b.options.forEach((o,index)=>{
     add(panel,'h3',o.title);
     add(panel,'p',o.basis+' '+o.action+' '+o.benefit);
     add(panel,'p','Prueba · '+o.test+' · Cuándo parar · '+o.stop);
     if(run.chosen===index)add(panel,'strong','Aprobada como tarea');
     if(canDecide){
       const button=add(panel,'button','Aprobar y crear tarea');
       button.onclick=async()=>{
         button.disabled=true;
         try{await api('approve',{run:run.id,index,receipt:run.receipt});await home()}
         catch(e){$('error').textContent=e.message;button.disabled=false}
       };
     }
   });
   if(canDecide){
     const reject=add(panel,'button','Rechazar todas las alternativas');
     reject.onclick=async()=>{
       if(!confirm('¿Cerrar esta propuesta sin crear una tarea?'))return;
       try{await api('reject',{run:run.id,receipt:run.receipt});await home()}
       catch(e){$('error').textContent=e.message}
     };
   }
   const areas=add(panel,'details','');add(areas,'summary','Diagnóstico por área');
   for(const [k,v] of Object.entries(b.map)){
     add(areas,'h3',({company:'Empresa',model:'Modelo',operations:'Operaciones',finance:'Finanzas',sales:'Ventas',automation:'Automatización',strategy:'Estrategia',knowledge:'Conocimiento'})[k]);
     add(areas,'p',({declared:'Declaración',unknown:'Por confirmar',hypothesis:'Hipótesis',public:'Fuente pública'})[v.status]+' · '+v.insight+' '+v.verify+' '+v.quote);
   }
   for(const [label,obj] of [['Impacto económico',b.economics],['Espacio privado',b.privateSpace],['Plan a 30, 60 y 90 días',b.plan]]){
     const section=add(panel,'details','');add(section,'summary',label);
     for(const [k,v] of Object.entries(obj))add(section,'p',(k.startsWith('day')?'Día '+k.slice(3)+' · ':'')+v);
   }
 }
 if(pending)timer=setTimeout(()=>reports(admin).catch(e=>$('error').textContent=e.message),3500);
}

function navigation(items){
 const paths=['M3 10L12 3L21 10V21H3Z','M3 4H21V17H10L4 21V17H3Z','M4 3H20V21H4ZM8 8H16M8 13H16','M12 3L3 18H21ZM12 8V15','M9 4H3V11H9ZM15 13H21V20H15ZM9 8H17V13','M4 5H20V20H4ZM8 10L11 13L17 7','M3 5H21V19H3ZM3 5L12 13L21 5','M12 2L21 6V13Q20 19 12 22Q4 19 3 13V6Z','M4 20V12M12 20V4M20 20V9'];
 $('nav').replaceChildren();
 Object.entries(items).forEach(([id,label],i)=>{
  const a=node($('nav'),'a',label);a.href='#'+id;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',paths[i]);svg.append(path);a.prepend(svg);
  if(i===0)a.className='active';
  a.onclick=()=>{for(const link of $('nav').children)link.classList.toggle('active',link===a);if(id==='memory')$(id).open=true;if(id==='audit')$('log').click()};
 });
}
if($('log'))bind('log',async()=>{
 const {rows}=await api('audit');
 list('history',rows,e=>new Date(e.at).toLocaleString()+' · '+e.kind.split('-')[0]);
 rows.forEach((e,i)=>node($('history').children[i],'small',e.policy+' · '+(e.actor||'URUS')+' · '+e.run));
});
function node(parent,tag,text){
 const el=document.createElement(tag);
 el.textContent=text||'';parent.append(el);return el;
}
function action(parent,title,fn){
 const b=node(parent,'button',title);b.type='button';
 b.onclick=async()=>{
  b.disabled=true;$('error').textContent='';
  try{await fn(b)}catch(e){$('error').textContent=e.message}finally{b.disabled=false}
 };
}
function usd(value){
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(value))throw Error('Revisa el importe en USD.');
 return Math.round(Number(value)*100);
}
async function workspace(scans){
 const state=await api('work');
 const panel=$('workspace')||document.createElement('section');
 panel.id='workspace';panel.replaceChildren();
 $('consult').closest('section').before(panel);
 const refresh=()=>workspace(scans);
 const field=(p,label,tag='input',value='')=>{
  const el=node(node(p,'label',label),tag);el.value=value;return el;
 };
 const money=n=>'$'+(n/100).toFixed(2);
 node(panel,'h2','Orión');
 const tasks=Array.from($('tasks').children).filter(x=>!x.querySelector('input').checked).map(x=>x.textContent.trim());
 const duplicates=tasks.length-new Set(tasks).size;
 node(panel,'p',duplicates?'Detecté '+duplicates+(duplicates===1?' coincidencia':' coincidencias')+' entre las tareas pendientes. Revisa el equipo antes de delegar.':tasks.length?'Tienes '+tasks.length+' tareas abiertas. Pídeme priorizarlas según tu objetivo.':'¿Qué decisión quieres tomar hoy?').id='insight';
 const profile=node(panel,'details');profile.id='memory';
 node(profile,'summary','Memoria privada · '+(state.profile?'Editar perfil':'Confirmar perfil'));
 let source={};
 const excerpt=node(profile,'pre');excerpt.style.whiteSpace='pre-wrap';excerpt.style.overflowWrap='anywhere';
 for(const scan of scans)action(profile,'Revisar '+scan.name,async()=>{
   const result=await api('source/'+scan.id);
   excerpt.textContent=result.text;source={scan:scan.id,rev:result.rev};
 });
 const text=field(profile,'Confirma solo hechos que puedan aparecer en informes compartidos con tu equipo. Al confirmar se sustituirá el perfil activo.','textarea',state.profile?.text);
 action(profile,'Confirmar perfil',async()=>{
   await api('profile',{text:text.value,confirm:true,...source});await refresh();
 });
 for(const row of state.rows.filter(x=>x.kind==='answer').slice(0,4).reverse()){
  node(panel,'strong',row.body.question);for(const line of row.body.answer.split('\n')){
   if(!line.trim())continue;
   const out=node(panel,/^#{1,6} /.test(line)?'h3':'p');
   line.replace(/^#{1,6} /,'').replace(/^- /,'• ').split('**').forEach((piece,i)=>{
    if(i%2)node(out,'b',piece);else out.append(document.createTextNode(piece));
   });
  }
 }
 const question=field(panel,'Conversación privada','textarea');
 question.placeholder='¿Qué quieres delegar hoy?';question.maxLength=1800;
 if(window.SpeechRecognition||window.webkitSpeechRecognition)action(panel,'Dictar',()=>{
  const voice=new (window.SpeechRecognition||window.webkitSpeechRecognition)();voice.lang='es-PR';
  voice.onresult=e=>{question.value=(question.value+' '+e.results[0][0].transcript).trim().slice(0,1800)};
  voice.onerror=()=>{$('error').textContent='No se pudo iniciar el dictado.'};voice.start();
 });
 const attachment=node(panel,'input');attachment.type='file';attachment.accept='.txt,.md';attachment.hidden=true;
 attachment.onchange=async()=>{const file=attachment.files[0];if(!file)return;
 if(file.size>7000||!/[.](txt|md)$/i.test(file.name))return $('error').textContent='Usa un texto breve TXT o MD.';
 const draft=question.value+'\n'+await file.text();
 if(draft.length>1800)return $('error').textContent='El texto supera 1800 caracteres. Selecciona un fragmento.';
 question.value=draft;};
 action(panel,'Adjuntar texto',()=>attachment.click());
 action(panel,'Preguntar',async()=>{
  await api('chat',{question:question.value});await refresh();
 });
 action(panel,'Preparar análisis con especialistas',()=>{
  if($('consult').hidden)throw Error($('availability').textContent);
  $('consult').elements.goal.value=question.value;$('consult').elements.goal.focus();
 });
 Array.from(panel.querySelectorAll('button')).find(b=>b.textContent==='Preguntar').className='send';
 const host=$('operations');host.replaceChildren();
 const ops=node(host,'section');ops.id='archive';
 node(ops,'h2','Conectores y cotizaciones');
 node(ops,'p','Archivo privado · '+(state.connected?'Conectado':'Desconectado')+' · Límite de descuento 10 %. Desconectar invalida los borradores.');
 action(ops,state.connected?'Desconectar archivo':'Conectar archivo',async()=>{
  await api('connector',{enabled:!state.connected});await refresh();
 });
 if(state.connected){
  const item=field(ops,'Concepto'),amount=field(ops,'Base en USD'),percent=field(ops,'Descuento en %','input','0');
  action(ops,'Preparar cotización',async()=>{
   if(!/^\d{1,3}$/.test(percent.value))throw Error('Revisa el descuento.');
   await api('quote',{item:item.value,cents:usd(amount.value),percent:Number(percent.value)});await refresh();
  });
 }
 for(const row of state.rows.filter(x=>['quote','offer'].includes(x.kind))){
  const {body:q,run}=row,quote=row.kind==='quote';
  const group=node(ops,'article');
  node(group,'h3',quote?q.item:'Ampliación de URUS · '+q.description);
  node(group,'p',quote?money(q.cents)+' − '+q.percent+' % · Total '+money(q.total):'Precio adicional '+money(q.cents));
  const decision=state.rows.find(x=>x.run===run&&['accepted','declined'].includes(x.kind));
  if(!decision){
   for(const accept of [true,false])action(group,accept?(quote?(q.exception?'Autorizar excepción y archivar':'Aprobar y archivar'):'Aceptar precio adicional'):'Rechazar',async()=>{
    await api('decision',{run,receipt:q.receipt,accept,exception:q.exception});await refresh();
   });
  }else if(decision.kind==='declined')node(group,'p','Rechazada');
  else if(!quote)node(group,'p','Aceptada · pendiente de implementación por URUS');
  else action(group,'Descargar PDF',async()=>{
   const response=await fetch('/v1/os-brain/enterprise/archive/'+run,{headers:{'X-URUS-Enterprise':'1'}});
   if(!response.ok)throw Error('Archivo no disponible.');
   const a=document.createElement('a');a.href=URL.createObjectURL(await response.blob());
   a.download='URUS-'+run+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
  const log=node(group,'div');
  action(group,'Ver auditoría',async()=>{
   const {rows}=await api('history/'+run);log.replaceChildren();
   for(const event of rows)node(log,'p',event.at+' · '+event.kind.split('-')[0]+' · '+(event.actor||'URUS'));
  });
 }
}
