'use strict';
(()=>{
const $=id=>document.getElementById(id), main=document.querySelector('main');
const embedded=window.parent!==window && new URLSearchParams(location.search).get('brain')==='1';
document.body.classList.toggle('embedded',embedded);
if(embedded){
 $('exit').textContent='Cambiar cuenta';
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin)return;
  if(e.data==='urus:pause'){stopVoice();audio.clearClip()}
  if(e.data==='urus:resume'&&jwt&&!main.hidden)task(refresh);
 });
}
const levels=['vision','five_year','annual','90_days','weekly','today','next_action'];
const names=['Visión','En 5 años','Este año','En 90 días','Esta semana','Hoy','Próxima acción'];

let jwt='',studio=sessionStorage.getItem('brain_pw')||'',state={},busy=false,mode='talk',retry=null;
const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;return x};
const btn=(text,fn)=>{const x=el('button',text);x.type='button';x.onclick=fn;return x};
const notify=text=>{
 const node=$('account').open?$('authError'):$('notice');
 node.textContent=text;node.hidden=!text;
};
function credentials(){
 $('keyLabel').hidden=!!studio;$('key').required=!studio;
}
credentials();
$('date').textContent=new Intl.DateTimeFormat('es-PR',{timeZone:'America/Puerto_Rico',dateStyle:'full'}).format(new Date());
function logout(){
 audio.reset();handoff='';previous=null;mission='';plan=[];spoken='';answer=null;$('choices').replaceChildren();$('checkout').close();$('pmFields').replaceChildren();
 formMode(false);
 jwt='';studio=embedded?(sessionStorage.getItem('brain_pw')||''):'';state={};retry=null;mode='talk';
 $('account').close();$('login').reset();$('compose').reset();focusPanel.reset();
 $('panel').replaceChildren();$('thread').replaceChildren();$('hint').textContent='';
 credentials();notify('');enter();
 document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
}
$('exit').onclick=()=>{
 localStorage.removeItem(device);
 fetch('/api/espejo/session',{method:'DELETE',headers:{'x-studio-password':studio},keepalive:true}).catch(()=>{});
 logout();
};
window.addEventListener('pageshow',e=>{if(e.persisted)logout()});
async function task(fn){
 if(busy)return;
 busy=true;stopVoice();notify('');
 const buttons=[...document.querySelectorAll('button:not(:disabled)')];
 buttons.forEach(b=>b.disabled=true);
 try{await fn()}catch(e){
  if(e.status===401){logout();notify('Verifica tu cuenta individual. La sesión de Mi día venció.')}
  else{
   const text=e.status===409?'Este registro cambió o el repaso aún no vence. Actualiza el espejo.':e.committed?'Los datos se guardaron. La respuesta de URUS no está disponible.':'No se pudo completar la solicitud. Revisa la conexión y vuelve a intentar.';
   if($('checkout').open)$('pmStatus').textContent=e.status===409?'Cambió el día. Vuelve a abrir el cierre.':text;else notify(text);
  }
 }finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
async function api(path,method='GET',body,key){
 const login=path==='/v1/auth/login'||path==='/v1/auth/signup';
 const headers={'Content-Type':'application/json'};
 if(!login){
  if(!studio||(!jwt&&path!=='/api/espejo/access'))throw {status:401};
  if(jwt==='cookie')headers['x-day-device']=localStorage.getItem(device)||'';
  else if(jwt)headers.Authorization='Bearer '+jwt;
  headers['x-studio-password']=studio;
 }
 if(key)headers['Idempotency-Key']=key;
 const res=await fetch(path,{headers,method,body:body?JSON.stringify(body):undefined,
  cache:'no-store',redirect:'error',credentials:'same-origin',signal:AbortSignal.timeout(60000)});
 if(res.status===401)throw {status:401};
 const data=await res.json();
 if(!res.ok)throw {status:res.status,committed:data.transaction_committed};
 return data;
}
const base='/api/espejo/';
async function refresh(){
 const fresh=await api(base+'live');
 if(fresh.started&&fresh.profile?.local_day!==state.profile?.local_day){
  previous=null;
  if(fresh.profile.day_number>1)previous=(await initiative('am').catch(()=>null))?.previous||null;
 }
 state=fresh;render();focusPanel.update(state,undefined,state.priority?moves():null);
 $('date').textContent=new Intl.DateTimeFormat('es-PR',{timeZone:state.profile?.time_zone||'America/Puerto_Rico',dateStyle:'full'}).format(new Date());
 const lead=$('thread').querySelector('p');if(lead&&state.priority)lead.textContent=state.priority.title;
}
$('refresh').onclick=()=>task(refresh);
let creating=false;
function formMode(create){
 creating=create;
 $('authTitle').textContent=create?'Crear cuenta':'Retomar mi día';
 $('password').type='password';$('reveal').textContent='Ver';
 $('password').autocomplete=create?'new-password':'current-password';
 $('password').minLength=create?8:1;
 $('password').value='';
 $('submitLogin').textContent=create?'Crear cuenta y entrar →':'Entrar a Mi día →';
 $('switchLogin').textContent=create?'Ya tengo cuenta':'Crear mi cuenta';
 $('intro').textContent=create?'Elige un correo y una contraseña personal de al menos 8 caracteres.':'Conecta tu cuenta una vez en este navegador privado para recordar tus metas durante 7 días.';
}
$('reveal').onclick=()=>{
 const show=$('password').type==='password';
 $('password').type=show?'text':'password';$('reveal').textContent=show?'Ocultar':'Ver';
};
$('switchLogin').onclick=()=>{notify('');formMode(!creating);$('email').focus()};
$('login').onsubmit=e=>{
 e.preventDefault();task(async()=>{
  const password=$('password').value;
  studio=studio||$('key').value;
  $('password').value=$('key').value='';
  try{
   await api(base+'access');credentials();
  }catch(err){
   studio='';credentials();
   notify(err.status===401?'Revisa la clave de Studio.':'No pude validar Studio. Inténtalo de nuevo.');
   return;
  }
  const registering=creating;
  try{
   const data=await api('/v1/auth/'+(registering?'signup':'login'),'POST',{email:$('email').value.trim(),password});
   if(!data.token)throw Error();
   jwt=data.token;
  }catch(err){
   if(err.status===409){formMode(false);notify('Ese correo ya tiene cuenta. Entra con tu contraseña personal.');return}
   if(err.status===401){notify('Correo o contraseña personal incorrectos. Revisa la contraseña que elegiste para Mi día.');
   $('help').open=true;$('password').focus();return}
   notify(err.status===429?'Demasiados intentos. Espera unos minutos.':'No se pudo acceder a tu cuenta. Inténtalo de nuevo.');
   return;
  }
  formMode(false);
  try{await refresh()}catch(err){
   jwt='';
   notify((registering?'Tu cuenta ya se creó. ':'Tu cuenta es válida. ')+'No se pudo abrir el perfil de Espejo. Vuelve a entrar sin crear otra cuenta.');
   return;
  }
  try{
   const session=await api(base+'session','POST',{});
   if(session.handle)localStorage.setItem(device,session.handle);
  }catch{notify('Acceso válido para esta sesión. Este navegador no pudo recordar la cuenta.')}
  const pending=guest&&plan.length===7&&!state.priority?plan:null;
  const draft=[handoff,$('message').value.trim()].filter(Boolean).join('\n').slice(0,3980);
  $('account').close();
  handoff='';
  enter();
  if(draft){
   askForSend(draft);
   return;
  }
  if(pending&&!state.profile?.primary_mission){plan=pending;reviewPlan()}

 });
};
function bubble(text,mine=false){
 if(!mine){spoken=text;if($('follow').checked)audio.speak(text,$('listen'))}
 const log=$('thread');log.append(el('div',text,mine?'bubble me':'bubble'));log.scrollTop=log.scrollHeight;
}
const checkoutFields={achievements:'Logros',pending:'Pendientes',leaks:'Fugas de tiempo o energía',
 value_generated:'Valor generado',learning:'Aprendizaje del día',tomorrow_adjustment:'Ajuste para mañana'};
const initiative=kind=>api(base+'initiatives/'+kind,'POST',{});
async function morning(){
 await refresh();
 const data=await initiative('am');
 const lines=[data.anchor||'Ancla de hoy'];
 if(data.previous){
  lines.push('Cierre de ayer · '+data.previous.local_day);
  for(const [key,label] of Object.entries(checkoutFields))lines.push(label+': '+data.previous[key]);
 }else lines.push('Sin cierre de ayer.');
 lines.push('Para hoy',...moves().map((x,i)=>(i+1)+'. '+x));
 bubble(lines.join('\n'));$('message').focus();
}
async function openCheckout(){
 const data=await initiative('pm');
 $('pmDate').textContent=data.local_day;
 $('pmStatus').textContent=data.checkout?'Ya cerraste hoy. Puedes actualizar el registro.':'Si algo no aplica, escribe «Ninguno».';
 $('pmFields').replaceChildren();
 for(const [name,title] of Object.entries(checkoutFields)){
  const label=el('label',title),input=el('textarea');
  input.name=name;input.rows=2;input.required=true;input.maxLength=1200;
  input.value=data.checkout?.[name]||'';
  input.oninput=()=>input.setCustomValidity(input.value.trim()?'':'Escribe una respuesta.');
  const mic=btn('● Grabar',()=>audio.record(input,mic));
  label.append(input,mic);$('pmFields').append(label);
 }
 $('checkout').showModal();
}
$('checkout').onclose=()=>stopVoice();
$('cancelPM').onclick=()=>$('checkout').close();
$('pm').onsubmit=e=>{
 e.preventDefault();
 const body={local_day:$('pmDate').textContent,...Object.fromEntries(new FormData(e.target))};
 task(async()=>{
  const saved=await api(base+'checkout','PUT',body);
  $('checkout').close();$('pmFields').replaceChildren();
  bubble('Cierre guardado · '+saved.local_day+'. Mañana retomaremos tus pendientes y tu ajuste en el Ancla AM.');
  await refresh();
 });
};
const hints={talk:'',am:'Escribe tu intención para hoy.',decision:'Describe la decisión, las alternativas y lo que está en juego.',
 idea:'Escribe una idea breve para aparcarla.'};
function channel(){
 $('channel').textContent=guest?'Guía local':mode==='talk'?'URUS · Conversación':'URUS · '+({idea:'Ideas',decision:'Decisiones',am:'Ancla AM'}[mode]||'Hoy');
}
function select(next){

 mode=next;channel();$('hint').textContent=hints[next];
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===next));
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 const next=b.dataset.mode;
 stopVoice();
 if(next==='close'){task(openCheckout);return}
 ask(({talk:state.focus?.title?'Tu próximo paso es «'+state.focus.title+'». ¿Qué te está frenando?':'¿Qué quieres resolver hoy?',idea:'¿Qué idea quieres guardar?',decision:'¿Qué decisión estás considerando?',am:'Tu ancla de hoy'})[next]);
 select(next);
 if(next==='talk')$('hint').textContent='DeepSeek · Se usan fragmentos recientes de tu cuenta.';
 if(next==='am'){task(morning);return}
 $('message').focus();
});
$('message').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('compose').requestSubmit()}
};
$('compose').onsubmit=e=>{
 e.preventDefault();
 const raw=$('message').value.trim();
 if(!raw)return;
 task(async()=>{
  audio.clearClip();
  if(answer&&answer!==appendReply&&/(?:anal[ií]za(?:me)?|hazme (?:una )?pregunta|dir[ií]geme|ay[uú]dame|qu[eé] me (?:frena|recomiendas)|[¿?])/i.test(raw)){
   answer=null;select('talk');$('choices').replaceChildren();$('thread').replaceChildren();
  }
  if(guest&&!answer){guestReply(raw);return}
  if(answer){
   if(raw.length>500){notify('Resume tu respuesta en 500 caracteres.');return}
   $('message').value='';await answer(raw);return;
  }
  $('choices').replaceChildren();
  const prefix={idea:'Idea: ',decision:'Decisión: ',am:'Recuerda: ',talk:''}[mode];
  const message=prefix+raw;
  if(retry?.message!==message)retry={message,key:crypto.randomUUID()};
  $('message').readOnly=true;notify('URUS está procesando tu mensaje…');
  try{
   const out=await api('/api/chat','POST',{message,localOnly:mode!=='talk'},retry.key);
   if(mode==='talk')$('channel').textContent=out.mode==='model'?'DeepSeek · Respuesta recibida':'Respuesta local';
   notify(out.memory_warning?'Respuesta disponible. No se pudo guardar el extracto.':'');bubble(raw,true);bubble(out.reply);retry=null;$('message').value='';if(mode==='talk')$('hint').textContent=out.mode==='model'?'DeepSeek · Conversación activa':'Modo local';
  }finally{$('message').readOnly=false}
  await refresh();
 });
};
function moves(){
 const l=state.lesson,r=state.next_review;
 if(!state.priority)return ['Elige un resultado concreto para hoy.','Reserva 15 minutos para el primer paso.','Anota qué cambió al terminar.'];
 return [state.priority.title,
  l&&!l.applied_at?'Aplicar '+l.content.principle+' · '+l.content.minutes+' min':'Comprobar qué cambió y guardar una evidencia.',
  r?.due&&r.lesson_id!==l?.id?'Repasar '+r.lesson:state.active_habits[0]?.habit||'Anotar el resultado de la acción en el chat.'];
}
function render(){
 const p=$('panel'),s=state,l=s.lesson,r=s.next_review;
 p.replaceChildren();
 const add=(tag,text,cls)=>p.appendChild(el(tag,text,cls));
 const block=title=>add('h3',title,'block');
 
 add('div',s.started?'Día '+s.profile.day_number+'  ·  '+(s.calibrating?'Calibración de '+s.profile.calibration_days+' días':'Operación'):'Tu día 1 comienza con una meta o un mensaje','status');
 add('small','MISIÓN ACTIVA');
 add('div',s.profile?.primary_mission||s.goals[0]?.title||'Define tu rumbo','mission');
 const parked=s.recent?.find(x=>x.day_number===s.profile.day_number&&x.tags?.includes('idea'));
 if(parked||s.leaks?.length)add('div',(parked?'Idea aparcada. ':'Fuga registrada. ')+(s.priority?'Vuelve a '+s.priority.title:'Define tu próximo paso.'),'alert');
 if(!s.priority){

  const start=btn('Definir mis objetivos →',openGoals);start.className='primary';p.append(start);
 }else{
  const summary=add('details','');summary.append(el('summary','Mi cascada · 7 niveles'));
  s.goals.forEach((g,i)=>{const row=el('div','','row');row.append(el('b',names[i]),el('span',g.title));summary.append(row)});
  summary.append(btn('Editar objetivos',openGoals));
 }
 if(l){
  const c=l.content;
  block('Microlección · '+c.minutes+' min');
  add('small',c.principle);add('p',c.explanation);add('div',l.application);
  p.append(btn('Escuchar lección',e=>audio.speak(c.principle+'. '+c.explanation+' '+l.application,e.currentTarget)));
  if(l.applied_at)add('p','✓ Práctica registrada');
  else if(l.review_id===r?.id&&r.due&&r.interval_days===0)practice(p,r,c.minutes);
  else if(l.review_id&&l.review_id!==r?.id)add('p','Completa el repaso pendiente para ver la siguiente práctica.');
  if(l.status!=='discarded'){
   block('Hábito recomendado');
   add('p',l.modified||c.habit);
   habitControls(p,l.habit_id,l.status,l.modified||c.habit);
  }
 }else if(s.priority)add('p','La lección de hoy pertenece a otro objetivo. La próxima se vinculará a tu cascada activa.');
 if(r&&(!l||r.id!==l.review_id||!r.due||l.applied_at||r.interval_days>0)){
  block('Próximo repaso');
  add('p',r.lesson+' · '+new Date(r.due_at).toLocaleString('es-PR',{timeZone:s.profile.time_zone,dateStyle:'medium',timeStyle:'short'}));
  if(r.due){add('div',r.practice);practice(p,r,15)}
 }
 if(s.active_habits.length){
  const d=add('details','');d.append(el('summary','Hábitos activos · '+s.active_habits.length));
  for(const h of s.active_habits){d.append(el('p',h.habit));habitControls(d,h.id,h.status,h.habit)}
 }
}
function practice(parent,r,minutes){
 const form=el('form','','actions'),label=el('label','Minutos practicados');
 const n=el('input');n.type='number';n.min=1;n.max=1440;n.required=true;n.value=minutes;
 const save=applied=>task(async()=>{
  await api(base+'reviews/'+r.id,'POST',{applied,minutes:applied?Number(n.value):0});await refresh();
 });
 label.append(n);form.append(label,el('button',r.interval_days>0?'Marcar repaso':'Marcar práctica'),btn('No lo apliqué',()=>save(false)));
 form.onsubmit=e=>{e.preventDefault();save(true)};parent.append(form);
}
function habitControls(parent,id,status,text){
 const bar=el('div','','actions');
 const update=(status,modified)=>task(async()=>{await api(base+'habits/'+id,'PATCH',{status,modified});await refresh()});
 if(status==='pending')bar.append(btn('Aceptar',()=>update('accepted')));
 else bar.append(el('small','✓ ACTIVO'));
 bar.append(btn('Modificar',()=>{
  const input=el('input');input.value=text;input.maxLength=500;input.setAttribute('aria-label','Nuevo hábito');
  bar.replaceChildren(input,btn('Guardar hábito',()=>{if(input.value.trim())update('modified',input.value.trim())}),btn('Cancelar',render));input.focus();
 }),btn('Descartar',()=>update('discarded')));
 parent.append(bar);
}
const audio=window.dayAudio(notify);
const stopVoice=()=>audio.cancel();
let handoff='',answer=null,spoken='',plan=[],mission='',guest=true,previous=null;
const device='urus.day.device';
const focusPanel=window.focusPanel({
 speak:text=>audio.speak(text,$('listen')),showPlan,guide,ask,
 review:(goal,items)=>{
  mission=state.profile?.primary_mission||goal;
  setToday(goal);
  plan[6].title=items[0];
  reviewPlan();
  window.scrollTo(0,0);
 }
});
$('listen').onclick=()=>audio.speak(spoken,$('listen'));
$('voice').onclick=()=>audio.record($('message'),$('voice'));
window.addEventListener('pagehide',stopVoice);
window.addEventListener('storage',e=>{if(e.key===device&&!guest)logout()});
function ask(text,options=[],fn=null){
 stopVoice();audio.clearClip();spoken=text;answer=fn;
 if($('follow').checked)queueMicrotask(()=>{if(!main.hidden)audio.speak(spoken,$('listen'))});
 $('thread').replaceChildren(el('div',text,'intro'));
 $('thread').scrollTop=0;$('choices').replaceChildren();
 $('message').value='';
 for(const [title,act] of options)$('choices').append(btn(title,()=>{if(!busy){stopVoice();act()}}));
}
function askForSend(queued){
 ask('Tu mensaje está listo. ¿Quieres enviarlo a DeepSeek?',[['Enviar ahora',()=>$('compose').requestSubmit()]]);
 $('message').value=queued;
}
function guestReply(raw){
 handoff=raw;
 const sales=/cliente|ingreso|venta|vender|negocio|prospecto/i.test(raw);
 const question=sales?'Para conseguir tu primer cliente, ¿ya tienes a alguien con quien puedas hablar hoy?':'¿Qué te impide dar el primer paso hoy?';
 focusPanel.update(state,sales?'sales':/demo|prototipo|producto/i.test(raw)?'demo':'focus');
 const options=[];
 if(sales){
  options.push(['Sí, tengo a alguien',()=>ask('¿Qué problema concreto le ayudarías a resolver?', [studio?['Conversar con memoria',()=>$('quick').click()]:['Entrar para usar DeepSeek',connect]],appendReply)],
   ['Todavía no',()=>ask('¿Qué tipo de negocio conoces lo suficiente para ofrecerle una demostración?', [studio?['Conversar con memoria',()=>$('quick').click()]:['Entrar para usar DeepSeek',connect]],appendReply)]);
 }
 options.push(studio?['Conversar con memoria',()=>$('quick').click()]:['Entrar para usar DeepSeek',connect]);ask(question,options,appendReply);
 $('hint').textContent='Tu mensaje sigue aquí hasta que confirmes el envío.';
}
function appendReply(text){
 handoff=(handoff+'\n'+spoken+'\n'+text).slice(0,3980);
 const commercial=/cliente|ingreso|venta|reunión/i.test(handoff);
 const next=commercial?'Prepara una conversación de 15 minutos. Pregunta cuánto tiempo pierde hoy y qué ha intentado resolver.':'Reserva 15 minutos para quitar un bloqueo y comprobar si la tarea avanzó.';
 ask(next,[['Preparar mi plan',guide],studio?['Conversar con memoria',()=>$('quick').click()]:['Entrar para usar DeepSeek',connect],['Empezar de nuevo',enter]],guestReply);
}
$('quick').onclick=()=>{stopVoice();$('privateDay').showModal()};
$('backLocal').onclick=()=>$('privateDay').close();
$('activate').onclick=()=>{
 $('privateDay').close();
 task(async()=>{
  const draft=[handoff,$('message').value.trim()].filter(Boolean).join('\n').slice(0,3980);
  const pending=plan.length===7&&!$('message').value.trim()?plan:null;
  try{
   const result=await window.dayProfile(api);
   if(!result.token)throw Error();
   jwt=result.token;
   await refresh();
  }catch(e){
   jwt='';state={};
   notify(e.status===429?'Demasiados intentos. Espera unos minutos.':'No pude abrir el perfil. Comprueba tu acceso a Brain y los permisos de almacenamiento del navegador.');
   return;
  }
  let remembered=false;
  try{
   const session=await api(base+'session','POST',{});
   if(session.handle){localStorage.setItem(device,session.handle);remembered=true}
  }catch{}
  enter();
  if(pending&&!state.priority){plan=pending;reviewPlan()}
  else if(draft)askForSend(draft);
  if(!remembered)notify('Sesión temporal. Puedes volver a abrir el perfil desde este navegador.');
 });
};
function connect(){
 stopVoice();audio.clearClip();notify('');
 $('authError').hidden=true;$('help').open=false;
 $('login').hidden=false;$('account').showModal();$('email').focus();
}
$('recover').onclick=connect;
function cancelAccount(){
 if(busy)return;
 $('login').reset();formMode(false);notify('');$('account').close();$('login').hidden=true;
}
$('continueLocal').onclick=$('skip').onclick=cancelAccount;
$('account').oncancel=e=>{e.preventDefault();cancelAccount()};
function enter(){
 handoff='';$('login').hidden=true;main.hidden=false;
 guest=!jwt;$('quick').hidden=!guest||!studio;$('recover').hidden=!guest;$('exit').hidden=guest;
 $('mirror').hidden=guest;$('mirror').open=false;focusPanel.update(state,undefined,state.priority?moves():null);
 $('guide').hidden=false;
 document.querySelector('nav').hidden=guest;
 select('talk');
 plan=state.goals?.map(x=>({...x}))||[];
 if(guest){
  ask('¿Qué quieres resolver hoy?',[
   ['Conseguir mi primer cliente',()=>guestReply('Quiero conseguir mi primer cliente.')],
   ['Preparar una demo',()=>{focusPanel.update(state,'demo');ask('¿Qué problema quieres resolver en la demostración?',[],x=>{mission=x;setToday('Preparar una demo')})}],
   ['Desbloquear un proyecto',()=>{focusPanel.update(state,'focus');ask('¿Qué entrega se quedó detenida?',[],x=>{mission=x;setToday('Desbloquear el proyecto')})}]
  ]);
  $('hint').textContent='El plan de esta sesión es temporal.';
  return;
 }
 if(!state.priority){
  const goal=state.profile?.primary_mission||'';
  const sales=/cliente|ingreso|venta|vender/i.test(goal);
  ask(sales?'¿Ya tienes un posible cliente en mente o necesitas encontrar a quién contactar?':
   goal?'¿Qué obstáculo te impide avanzar con tu misión hoy?':'¿Qué quieres resolver hoy?',
   [['Preparar mi plan',guide],['Conseguir mi primer cliente',()=>{mission='Conseguir mi primer cliente';chooseToday()}],['Preparar una demo',()=>{mission='Preparar una demostración funcional';chooseToday()}]]);
  $('hint').textContent='Habla con DeepSeek o elige una meta para construir tu plan.';
  return;
 }
 const focus=state.priority.title;
 const continuity=previous?.tomorrow_adjustment?'Ayer elegiste este ajuste: '+previous.tomorrow_adjustment.slice(0,160)+'\n':'';
 ask(continuity+'Hoy te propusiste '+focus+'. ¿Qué necesitas para avanzar?',[
  ['Conversar con URUS',()=>document.querySelector('[data-mode=talk]').click()],['Escuchar mi plan',()=>audio.speak(moves().join('. '),$('listen'))],
  ['Ver mi plan',showPlan],['Me falta tiempo',()=>prioritize('tiempo')],['Ajustar mi día',()=>edit(6)]
 ]);
 $('hint').textContent='DeepSeek · Se usan fragmentos recientes de tu cuenta.';
}
function prioritize(obstacle){
 const action=state.priority.title;
 const suggestion=/tiempo|prisa|cansad|agotad/i.test(obstacle)?
  'Reserva 15 minutos para «'+action+'». ¿Qué parte puedes terminar en ese tiempo?':
  /miedo|insegur|confianza/i.test(obstacle)?
  'Ensaya una versión en privado de «'+action+'». ¿Con quién podrías probarla sin compromiso?':
  /cliente|vend|contact|reunión/i.test(obstacle)?
  'Empieza con una persona concreta. ¿A quién puedes preguntar cuánto le cuesta hoy el problema?':
  'Para avanzar con «'+action+'», ¿qué puedes hacer ahora para resolver «'+obstacle+'»?';
 ask(suggestion,[['Mantener mi plan',enter]],text=>{plan[6].title=text;reviewPlan()});
}
function showPlan(){
 $('mirror').open=true;$('mirror').scrollIntoView({block:'start',behavior:'smooth'});
}
function guide(){
 handoff='';
 $('channel').textContent='Plan de objetivos · Borrador';
 $('hint').textContent=guest?'Puedes probar el plan sin iniciar sesión.':'Solo se guarda cuando confirmas el plan.';
 mission=state.profile?.primary_mission||state.goals?.[0]?.title||'';
 plan=state.goals?.map(x=>({...x}))||[];
 if(plan.length){reviewPlan();return}
 if(mission){chooseToday();return}
 ask('¿Qué es lo más importante que quieres lograr?',[
  ['Conseguir mi primer cliente',()=>setMission('Conseguir mi primer cliente')],
  ['Terminar un proyecto',()=>setMission('Terminar mi proyecto principal')]
 ],setMission);
}
function setMission(text){mission=text;chooseToday()}
function chooseToday(){
 const sales=/cliente|vend|venta|factur|ingreso|contrato|cobrar/i.test(mission);
 const build=/termin|funcional|plataforma|proyecto|producto|urus/i.test(mission);
 const picks=[];
 if(previous?.pending&&!/^ningun[oa]s?[.!]?$/i.test(previous.pending))picks.push(['Retomar lo de ayer',()=>setToday(previous.pending)]);
 if(sales)picks.push(['Conseguir una reunión',()=>setToday('Conseguir una reunión con un posible cliente')]);
 if(build||!sales)picks.push(['Preparar una demo',()=>setToday('Preparar una demostración que pueda enseñar')]);
 picks.push(['Resolver un bloqueo',()=>ask('¿Qué te está frenando hoy?',[],x=>setToday('Resolver este bloqueo: '+x))]);
 ask('¿Qué resultado concreto quieres tener hoy?',picks,setToday);
}
function setToday(today){
 const sales=/cliente|reuni|vend|venta|contact|prospect/i.test(today);
 const demo=/demo|producto|prototipo|funcional/i.test(today);
 const next=sales?'Elegir un posible cliente y enviarle dos horarios para hablar':
  demo?'Ensayar el recorrido de un cliente y anotar el primer fallo':'Identificar el primer obstáculo y probar una solución en 15 minutos';
 const weekly=sales?'Validar una necesidad en una conversación y acordar el siguiente paso':
  demo?'Mostrar la demo a una persona y registrar qué le falta':'Comprobar el resultado y registrar lo que cambió';
 const business=/cliente|empresa|negocio|ingreso|vend/i.test(mission);
 const titles=[mission,business?'Sostener un negocio rentable con clientes recurrentes':'Mantener el resultado de forma sostenible',
  business?'Validar una oferta que se pueda vender repetidamente':'Convertir el avance en una práctica repetible',
  business?'Completar un piloto y obtener una decisión de compra':'Validar una primera versión del resultado',weekly,today,next];
 plan=levels.map((level,i)=>({level,title:titles[i].slice(0,500)}));
 ask('Te propongo este primer paso. '+next+'. ¿Qué cambiarías?',[
  ['Usar ese paso',reviewPlan],['Cambiar el resultado',chooseToday]
 ],x=>{plan[6].title=x;reviewPlan()});
}
function edit(i){
 plan=plan.length?plan:state.goals.map(x=>({...x}));
 ask(names[i]+' · '+plan[i].title+'\n¿Qué prefieres poner aquí?',[
  ['Dejar como está',reviewPlan]
 ],x=>{plan[i].title=x;reviewPlan()});
}
function reviewPlan(){
 $('channel').textContent='Plan de objetivos · Borrador';
 ask('Este es mi plan sugerido. ¿Lo guardamos?',[],x=>{
  if(/^(s[ií]|guardar|aceptar|adelante|guardar plan)[.!]?$/i.test(x))return savePlan();
  const index=names.findIndex(n=>x.toLowerCase().includes(n.toLowerCase()));
  if(index>=0)edit(index);else notify('Elige un nivel para ajustarlo o responde «sí» para guardar.');
 });
 const list=el('ol');
 plan.forEach((x,i)=>{
  const row=el('li',names[i]+' · '+x.title+' ');
  row.append(btn('Cambiar',()=>edit(i)));list.append(row);
 });
 $('choices').append(list,btn(guest?'Usar plan ahora':'Guardar plan',()=>task(savePlan)));
 spoken+=' '+plan.map((x,i)=>names[i]+'. '+x.title).join('. ');
}
async function savePlan(){
 if(guest){
  focusPanel.update({priority:{title:plan[6].title},goals:plan,profile:{primary_mission:plan[0].title}});
  ask('Tu plan está listo para esta sesión. ¿Con qué paso quieres empezar?',[
   ['Escuchar mi plan',()=>audio.speak(plan.slice(4).map(x=>x.title).join('. '),$('listen'))],
   studio?['Guardar en este perfil',()=>$('quick').click()]:['Guardar en mi cuenta',connect]
  ],guestReply);
  $('channel').textContent='Plan temporal';return;
 }
 if(!state.started)await api(base+'start','POST',{mission:plan[0].title});
 await api(base+'goals','PUT',{goals:plan});
 await refresh();enter();showPlan();
}
$('guide').onclick=guide;
function openGoals(){guide();window.scrollTo(0,0)}
async function resume(){
 if(!studio||!localStorage.getItem(device)){enter();return}
 jwt='cookie';
 try{await refresh();enter()}
 catch(e){jwt='';state={};enter();notify(e.status===401?'Vincula tu cuenta para recuperar tus metas.':'No pude recuperar tus metas. Intenta de nuevo.')}
}
task(resume);

})();
