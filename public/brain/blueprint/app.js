'use strict';
const el=id=>document.getElementById(id);
const sectionIds=['login','start','archive','report'];
let place=null,reading=null,queryNumber=0,requestId='',requestBody='',followId='',followBody='';
function show(id){sectionIds.forEach(k=>el(k).hidden=k!==id);el('status').textContent='';window.scrollTo(0,0);}
function msg(s){el('status').textContent=s;}
function node(tag,value){const n=document.createElement(tag);n.textContent=value;return n;}
async function api(path,body){
  const res=await fetch('/v1/os-brain/blueprint/'+path,{method:body?'POST':'GET',cache:'no-store',headers:{'x-studio-password':sessionStorage.getItem('brain_pw')||'','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  if(res.status===401){show('login');throw Error('Entra con tu acceso de Brain.');}
  const result=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(result.error||'No se pudo abrir esta lectura.');
  return result;
}
async function submit(form,job,progress){
  const btn=form.querySelector('button.primary');if(btn.disabled)return;
  btn.disabled=true;msg(progress);
  try{await job();}catch(e){msg(e.message);}finally{btn.disabled=false;}
}
function newReading(){location.hash='';el('entry').reset();place=null;el('chosen').textContent='';el('places').replaceChildren();requestId='';show('start');}
document.querySelectorAll('.new').forEach(b=>b.onclick=newReading);
el('date').max=new Date().toLocaleDateString('en-CA');
el('city').oninput=async()=>{
  const seq=++queryNumber;place=null;el('lat').value=el('lon').value=el('zone').value='';el('chosen').textContent='';el('places').replaceChildren();
  const q=el('city').value.trim();if(q.length<2)return;
  try{
    const items=await api('places?q='+encodeURIComponent(q));if(seq!==queryNumber)return;
    const buttons=items.map(item=>{const b=node('button',item.label+' · '+item.zone);b.type='button';b.onclick=()=>{
      place=item;el('city').value=item.label;el('lat').value=item.lat;el('lon').value=item.lon;el('zone').value=item.zone;el('places').replaceChildren();el('chosen').textContent=item.label+' · '+item.zone;
    };return b;});
    el('places').replaceChildren(...buttons);
    if(!items.length)el('chosen').textContent='Puedes indicar las coordenadas y zona en Ajustes, o dejar el lugar vacío.';
  }catch(e){msg(e.message);}
};
function details(title,lines){const d=node('details','');d.append(node('summary',title),node('pre',lines.join('\n')));return d;}
const labels={natal:'Carta Natal y ciclo',bodygraph:'BodyGraph · Human Design',numerologia:'Numerología',tarot:'Tarot',akashicos:'Registros Akáshicos',sintesis:'Síntesis',accion:'Tu próxima acción',invitacion:'Para seguir explorando'};
function display(row){
  reading=row;location.hash=row.id;show('report');el('person').textContent=row.profile.name;
  el('meta').textContent=[row.profile.date,row.profile.time||'Hora desconocida',row.profile.place?.label,row.profile.place?.zone,row.profile.utc?'UTC '+row.profile.utc:'',row.facts.precision].filter(Boolean).join(' · ');
  const f=row.facts;
  el('content').replaceChildren(...Object.entries(labels).map(([key,title])=>{
    const a=node('article','');a.append(node('h3',title));
    if(key==='natal'){
      const lines=f.chart?Object.entries(f.chart).map(([n,v])=>n+' · '+v.sign+' '+v.degree+'° · casa '+v.house):['Sol posible: '+f.possibleSolarSigns.join(' / ')];
      if(f.asc)lines.unshift('Ascendente · '+f.asc.sign+' '+f.asc.degree+'°');
      lines.push('Sol de referencia al '+f.asOf+' · '+f.currentSun.sign+' '+f.currentSun.degree+'°');
      a.append(details('Ver posiciones calculadas',lines));
    }
    if(key==='bodygraph'&&f.bodygraph){const b=f.bodygraph;a.append(node('strong',[b.type,b.authority,b.profile].join(' · ')),details('Activaciones, centros y canales',['Diseño UTC '+b.designUTC,'Centros: '+(b.centers.join(', ')||'Ninguno'),'Canales: '+(b.channels.join(', ')||'Ninguno'),...Object.keys(b.birth).map(k=>k+' · Personalidad '+b.birth[k].gate+'.'+b.birth[k].line+' / Diseño '+b.prenatal[k].gate+'.'+b.prenatal[k].line)]));}
    if(key==='numerologia')a.append(node('p',f.numerology.steps.join('\n')+'\n'+f.numerology.method));
    if(key==='tarot')a.append(node('p',f.tarot.map(t=>t.focus+' · '+t.card).join('\n')));
    a.append(node('p',row.reading[key]));return a;
  }));
  el('turns').replaceChildren(...row.turns.map(t=>{const a=node('article','');a.append(node('strong',t.question),node('p',t.answer));return a;}));el('question').value='';
}
el('entry').onsubmit=e=>{
  e.preventDefault();submit(el('entry'),async()=>{
    const city=el('city').value.trim(),zone=el('zone').value.trim(),lat=el('lat').value,lon=el('lon').value;
    if((city||zone||lat||lon)&&(!zone||!lat||!lon))throw Error('Selecciona tu ciudad de la lista o completa los ajustes. También puedes dejar el lugar vacío.');
    const body={name:el('name').value,date:el('date').value,time:el('time').value,place:zone?{label:city||place?.label||zone,zone,lat:Number(lat),lon:Number(lon)}:null,occurrence:el('occ').value,situation:el('situation').value};
    const key=JSON.stringify(body);if(!requestId||requestBody!==key){requestBody=key;requestId=crypto.randomUUID();}
    display(await api('readings',{...body,id:requestId}));
  },'Calculando posiciones y preparando tu lectura…');
};
el('follow').onsubmit=e=>{e.preventDefault();submit(el('follow'),async()=>{
  const question=el('question').value.trim(),key=reading.id+question;
  if(key!==followBody){followId=crypto.randomUUID();followBody=key;}
  const updated=await api('readings/'+reading.id+'/followup',{question,requestId:followId});display(updated);followBody='';el('turns').lastElementChild?.scrollIntoView();
},'Consultando tu lectura…');};
el('history').onclick=async()=>{
  try{const rows=await api('readings');show('archive');el('items').replaceChildren(...rows.map(row=>{const b=node('button',row.name+' · '+new Date(row.created_at).toLocaleString('es-PR'));b.onclick=async()=>{try{display(await api('readings/'+row.id));}catch(e){msg(e.message);}};return b;}));if(!rows.length)el('items').textContent='Todavía no hay lecturas.';}catch(e){msg(e.message);}
};
async function init(){if(!sessionStorage.getItem('brain_pw'))return show('login');try{const id=location.hash.slice(1);if(id)display(await api('readings/'+encodeURIComponent(id)));else show('start');}catch(e){msg(e.message);}}
el('access').onsubmit=e=>{e.preventDefault();submit(el('access'),async()=>{sessionStorage.setItem('brain_pw',el('secret').value);await api('readings');el('secret').value='';await init();},'Comprobando acceso…');};
init();
