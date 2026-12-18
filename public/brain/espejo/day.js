'use strict';
(()=>{
const $=id=>document.getElementById(id), main=document.querySelector('main');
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
 jwt='';studio='';state={};draft=[];retry=null;mode='talk';
 $('wizard').close();$('fields').replaceChildren();$('login').reset();$('compose').reset();
 $('panel').replaceChildren();$('thread').replaceChildren();$('hint').textContent='';
 $('login').hidden=false;main.hidden=$('exit').hidden=true;credentials();notify('');
 document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
}
$('exit').onclick=logout;
window.addEventListener('pageshow',e=>{if(e.persisted)logout()});
async function task(fn){
 if(busy)return;
 busy=true;notify('');
 const buttons=[...document.querySelectorAll('button:not(:disabled)')];
 buttons.forEach(b=>b.disabled=true);
 try{await fn()}catch(e){
  if(e.status===401){logout();notify('Verifica tu cuenta individual y la clave de Studio.')}
  else{
   const text=e.status===409?'Este registro cambió o el repaso aún no vence. Actualiza el espejo.':e.committed?'Los datos se guardaron. La respuesta de URUS no está disponible.':'No se pudo completar la solicitud. Revisa la conexión y vuelve a intentar.';
   if($('wizard').open)$('step').textContent=text;else notify(text);
  }
 }finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
async function api(path,method='GET',body,key){
 const login=path==='/v1/auth/login';
 const headers={'Content-Type':'application/json'};
 if(!login){
  if(!jwt||!studio)throw {status:401};
  headers.Authorization='Bearer '+jwt;headers['x-studio-password']=studio;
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
 const lead=$('thread').querySelector('p');if(lead&&state.priority)lead.textContent=state.priority.title;
}
$('refresh').onclick=()=>task(refresh);
$('login').onsubmit=e=>{
 e.preventDefault();task(async()=>{
  const password=$('password').value;
  studio=studio||$('key').value;
  $('password').value=$('key').value='';
  try{
   const data=await api('/v1/auth/login','POST',{email:$('email').value.trim(),password});
   jwt=data.token;
   await refresh();
  }catch(e){studio='';jwt='';credentials();throw e}
  $('login').hidden=true;main.hidden=$('exit').hidden=false;
  $('thread').append(el('div','¿Qué quieres avanzar hoy?','intro'),el('p',state.priority?.title||'Puedes conversar ahora o definir tu rumbo en Espejo Vivo.'));
 });
};
function bubble(text,mine=false){
 const log=$('thread');log.append(el('div',text,mine?'bubble me':'bubble'));log.scrollTop=log.scrollHeight;
}
const hints={talk:'',am:'Escribe tu intención para hoy.',decision:'Describe la decisión, las alternativas y lo que está en juego.',
 idea:'Escribe una idea breve para aparcarla.',close:'Borrador de cierre en el chat. El cierre definitivo estará disponible en la Fase 5.'};
function select(next){
 mode=next;$('hint').textContent=hints[next];
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===next));
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 const next=b.dataset.mode;
 if(next==='mirror'){$('mirror').focus();$('mirror').scrollIntoView({block:'start'});return}
 select(next);
 if(next==='am')bubble([state.profile?.daily_anchor||'Ancla de hoy',...moves().map((x,i)=>(i+1)+'. '+x)].join('\n'));
 if(next==='close')bubble('¿Qué lograste, qué quedó pendiente y qué ajustarás mañana? Este es un borrador.');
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
  const prefix={idea:'Idea: ',decision:'Decisión: ',am:'Recuerda: ',close:'Borrador de cierre: ',talk:''}[mode];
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
