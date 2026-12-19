'use strict';
(()=>{
const $=id=>document.getElementById(id), main=document.querySelector('main');
const embedded=window.parent!==window && new URLSearchParams(location.search).get('brain')==='1';
document.body.classList.toggle('embedded',embedded);
if(embedded){
 $('exit').textContent='Cambiar cuenta';
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin)return;
  if(e.data==='urus:pause')stopVoice();
  if(e.data==='urus:resume'&&jwt&&!main.hidden)task(refresh);
 });
}
const levels=['vision','five_year','annual','90_days','weekly','today','next_action'];
const names=['Visión','En 5 años','Este año','En 90 días','Esta semana','Hoy','Próxima acción'];
const groups=[[0,1],[2,3,4],[5,6]];
let jwt='',studio=sessionStorage.getItem('brain_pw')||'',state={},draft=[],step=0,busy=false,mode='talk',retry=null;
const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;x.className=cls;return x};
const btn=(text,fn)=>{const x=el('button',text);x.type='button';x.onclick=fn;return x};
const notify=text=>{$('notice').textContent=text;$('notice').hidden=!text};
function credentials(){
 $('keyLabel').hidden=!!studio;$('key').required=!studio;
}
credentials();
$('date').textContent=new Intl.DateTimeFormat('es-PR',{timeZone:'America/Puerto_Rico',dateStyle:'full'}).format(new Date());
function logout(){
 stopVoice();consent=false;$('checkout').close();$('pmFields').replaceChildren();
 $('welcome').hidden=true;$('welcome').reset();formMode(false);
 jwt='';studio=embedded?(sessionStorage.getItem('brain_pw')||''):'';state={};draft=[];retry=null;mode='talk';
 $('wizard').close();$('fields').replaceChildren();$('login').reset();$('compose').reset();
 $('panel').replaceChildren();$('thread').replaceChildren();$('hint').textContent='';
 $('login').hidden=false;main.hidden=$('exit').hidden=true;credentials();notify('');
 document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
}
$('exit').onclick=logout;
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
   if($('checkout').open)$('pmStatus').textContent=e.status===409?'Cambió el día. Vuelve a abrir el cierre.':text;else if($('wizard').open)$('step').textContent=text;else notify(text);
  }
 }finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
async function api(path,method='GET',body,key){
 const login=path==='/v1/auth/login'||path==='/v1/auth/signup';
 const headers={'Content-Type':'application/json'};
 if(!login){
  if(!studio||(!jwt&&path!=='/api/espejo/access'))throw {status:401};
  if(jwt)headers.Authorization='Bearer '+jwt;
  headers['x-studio-password']=studio;
 }
 if(key)headers['Idempotency-Key']=key;
 const res=await fetch(path,{headers,method,body:body?JSON.stringify(body):undefined,
  cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(60000)});
 if(res.status===401)throw {status:401};
 const data=await res.json();
 if(!res.ok)throw {status:res.status,committed:data.transaction_committed};
 return data;
}
const base='/api/espejo/';
async function refresh(){
 state=await api(base+'live');render();
 $('date').textContent=new Intl.DateTimeFormat('es-PR',{timeZone:state.profile?.time_zone||'America/Puerto_Rico',dateStyle:'full'}).format(new Date());
 const lead=$('thread').querySelector('p');if(lead&&state.priority)lead.textContent=state.priority.title;
}
$('refresh').onclick=()=>task(refresh);
let creating=false;
function formMode(create){
 creating=create;
 $('password').autocomplete=create?'new-password':'current-password';
 $('password').minLength=create?8:1;
 $('password').value='';
 $('submitLogin').textContent=create?'Crear cuenta y entrar →':'Entrar a Mi día →';
 $('switchLogin').textContent=create?'Ya tengo cuenta':'Crear mi cuenta';
 $('intro').textContent=create?'Elige un correo y una contraseña personal de al menos 8 caracteres.':'Usa tu cuenta personal de URUS. Si es tu primera vez, crea una aquí.';
}
$('switchLogin').onclick=()=>{notify('');formMode(!creating);$('email').focus()};
function enter(){
 $('welcome').hidden=true;main.hidden=false;
 $('thread').replaceChildren(el('div','¿Qué quieres avanzar hoy?','intro'),
  el('p',state.priority?.title||state.profile?.primary_mission||'Puedes conversar ahora o definir tu rumbo en Espejo Vivo.'));
 select('talk');
}
$('later').onclick=enter;
$('welcome').onsubmit=e=>{
 e.preventDefault();
 const mission=$('mission').value.trim();
 if(!mission){notify('Escribe tu misión en una frase.');return}
 task(async()=>{
  await api(base+'start','POST',{mission});
  await refresh();enter();
 });
};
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
   if(err.status===401){notify('Correo o contraseña personal incorrectos. Si solo has usado la clave de Brain, pulsa «Crear mi cuenta».');return}
   notify(err.status===429?'Demasiados intentos. Espera unos minutos.':'No se pudo acceder a tu cuenta. Inténtalo de nuevo.');
   return;
  }
  formMode(false);
  try{await refresh()}catch(err){
   jwt='';
   notify((registering?'Tu cuenta ya se creó. ':'Tu cuenta es válida. ')+'No se pudo abrir el perfil de Espejo. Vuelve a entrar sin crear otra cuenta.');
   return;
  }
  $('login').hidden=true;$('exit').hidden=false;
  if(state.started)enter();
  else{$('welcome').hidden=false;$('mission').focus()}
 });
};
function bubble(text,mine=false){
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
  label.append(input);$('pmFields').append(label);
 }
 $('checkout').showModal();
}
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
let recognition=null,consent=false;
function stopVoice(){
 const active=recognition;recognition=null;
 if(active)active.abort();
 $('voice').textContent='Dictar';$('voice').setAttribute('aria-pressed','false');
}
$('voice').onclick=()=>{
 if(recognition){stopVoice();return}
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech||!window.isSecureContext){notify('Dictado no disponible aquí. Puedes escribir en el chat.');$('message').focus();return}
 if(!consent&&!window.confirm('El navegador puede enviar audio a su servicio de reconocimiento. El texto queda como borrador hasta que lo envíes. ¿Activar el micrófono?'))return;
 consent=true;notify('');
 try{
  const mic=recognition=new Speech();
  mic.lang='es-PR';mic.continuous=false;mic.interimResults=false;
  mic.onresult=e=>{
   if(recognition!==mic)return;
   const input=$('message');
   input.value=(input.value+' '+e.results[0][0].transcript).trim().slice(0,input.maxLength);
   input.focus();
  };
  mic.onerror=()=>{if(recognition===mic){stopVoice();notify('No se pudo dictar. Puedes seguir escribiendo.')}};
  mic.onend=()=>{if(recognition===mic)stopVoice()};
  mic.start();$('voice').textContent='Detener';$('voice').setAttribute('aria-pressed','true');
 }catch{stopVoice();notify('Dictado no disponible. Sigue por texto.')}
};
window.addEventListener('pagehide',stopVoice);

const hints={talk:'',am:'Escribe tu intención para hoy.',decision:'Describe la decisión, las alternativas y lo que está en juego.',
 idea:'Escribe una idea breve para aparcarla.'};
function select(next){
 mode=next;$('hint').textContent=hints[next];
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===next));
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 const next=b.dataset.mode;
 if(next==='mirror'){$('mirror').focus();$('mirror').scrollIntoView({block:'start'});return}
 if(next==='close'){task(openCheckout);return}
 select(next);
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
  const prefix={idea:'Idea: ',decision:'Decisión: ',am:'Recuerda: ',talk:''}[mode];
  const message=prefix+raw;
  if(retry?.message!==message)retry={message,key:crypto.randomUUID()};
  $('message').readOnly=true;notify('URUS está procesando tu mensaje…');
  try{
   const out=await api('/api/chat','POST',{message},retry.key);
   notify('');bubble(raw,true);bubble(out.reply);retry=null;$('message').value='';select('talk');
  }finally{$('message').readOnly=false}
  await refresh();
 });
};
function moves(){
 const l=state.lesson,r=state.next_review;
 if(!state.priority)return ['Define tu próxima acción en la cascada.'];
 return [state.priority.title,
  l&&!l.applied_at?'Aplicar '+l.content.principle+' · '+l.content.minutes+' min':state.goals[5].title,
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
  add('p','Completa tu rumbo en tres pasos. El chat sigue disponible.');
  const start=btn('Definir mis objetivos →',openGoals);start.className='primary';p.append(start);
 }else{
  block('3 movimientos de hoy');
  const list=add('ol','');moves().forEach(x=>list.append(el('li',x)));
  const summary=add('details','');summary.append(el('summary','Mi cascada · 7 niveles'));
  s.goals.forEach((g,i)=>{const row=el('div','','row');row.append(el('b',names[i]),el('span',g.title));summary.append(row)});
  summary.append(btn('Editar objetivos',openGoals));
 }
 if(l){
  const c=l.content;
  block('Microlección · '+c.minutes+' min');
  add('small',c.principle);add('p',c.explanation);add('div',l.application);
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
function openGoals(){
 task(async()=>{
  const data=await api(base+'goals');
  draft=levels.map((level,i)=>({...data.goals[i],level,title:data.goals[i]?.title||''}));
  step=0;showStep();$('wizard').showModal();
 });
}
function showStep(){
 $('fields').replaceChildren();$('step').textContent='PASO '+(step+1)+' DE 3';
 $('question').textContent=['¿Hacia dónde vas?','¿Qué quieres conseguir?','¿Qué harás hoy?'][step];
 $('back').hidden=!step;$('next').textContent=step===2?'Guardar objetivos':'Continuar →';
 for(const i of groups[step]){
  const label=el('label',names[i]),input=el('input');input.required=true;input.maxLength=500;input.value=draft[i].title;
  input.oninput=()=>{draft[i].title=input.value.trim();input.setCustomValidity(draft[i].title?'':'Completa este nivel.')};
  label.append(input);$('fields').append(label);
 }
 $('fields').querySelector('input').focus();
}
$('back').onclick=()=>{if(step){step--;showStep()}};
$('cancel').onclick=()=>$('wizard').close();
$('goals').onsubmit=e=>{
 e.preventDefault();if(step<2){step++;showStep();return}
 task(async()=>{await api(base+'goals','PUT',{goals:draft});$('wizard').close();await refresh()});
};
})();
