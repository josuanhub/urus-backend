'use strict';
const $=id=>document.getElementById(id);
let invite=location.hash.slice(1),mode;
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
}
if($('founder')){
 bind('founder',async()=>{
   const data=Object.fromEntries(new FormData($('founder')));
   $('queue').replaceChildren();$('founder').reset();
   list('queue',await api('requests',undefined,data.key),t=>t.name+' · '+t.org+' · '+t.description);
 },'submit');
}else{
bind('switcher',()=>gate(mode==='login'?'register':'login'));
for(const action of ['auth','task','request'])bind(action,async()=>{
 const data=Object.fromEntries(new FormData($(action)));
 if(action==='auth'&&mode==='join')data.invite=invite;
 await api(action==='auth'?mode:action,data);$(action).reset();await home();
},'submit');
bind('invite',async()=>{
 $('link').value=location.origin+'/enterprise/#'+(await api('invite',{})).invite;
 $('linkbox').hidden=false;$('link').select();
});
bind('logout',async()=>{await api('logout',{});location.reload()});
if(invite)gate('join');else home().catch(e=>$('error').textContent=e.message);
}
