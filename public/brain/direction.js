(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('desk'), fields = $('fields'), msg = $('deskMsg');
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Puerto_Rico'}).format(new Date());
  let doc, rev, agents, api, mode, dirty, busy, selected;
  function field(key,label,value,max=500,options=null) {
    const title = document.createElement('label');
    title.htmlFor='dir-'+key;
    title.textContent=label;
    const el=document.createElement(options?'select':max>500?'textarea':'input');
    if (options) options.forEach(([v,t]) => el.add(new Option(t,v)));
    el.id=title.htmlFor;
    el.maxLength=max;
    el.value=value;
    fields.append(title,el);
    return el;
  }
  const val=k=>$('dir-'+k).value.trim();
  function render(index=-1) {
    selected=index;
    fields.replaceChildren();
    dirty=false;
    msg.textContent='';
    $('deskTitle').textContent=mode==='day'?'Mi día · '+doc.day:'Mis habilidades';
    $('useSkill').hidden=mode==='day';
    if(mode==='day'){
      for(const [k,l] of Object.entries({vision:'Visión',goal:'Objetivo principal',project:'Proyecto en foco'})) field(k,l,doc[k]);
      const sub=document.createElement('small');
      sub.textContent='Prioridades en orden · marca las que termines';
      fields.append(sub);
      doc.tasks.forEach((t,i)=>{
        const row=document.createElement('div');
        row.className='task';
        const check=document.createElement('input'),input=document.createElement('input');
        check.type='checkbox'; check.checked=t.done;
        check.id='done'+i; check.setAttribute('aria-label','Completar prioridad '+(i+1));
        input.id='dir-t'+i; input.maxLength=300; input.value=t.text;
        input.placeholder='Prioridad '+(i+1);input.setAttribute('aria-label',input.placeholder);
        row.append(check,input); fields.append(row);
      });
      field('study','Estudiar · 15 min',doc.study);
      field('apply','Aplicar hoy',doc.apply);
      field('result','Cierre · qué logré y qué sigue',doc.result);
    } else {
      const list=field('list','Biblioteca',String(index),60,[['-1','+ Nueva habilidad'],...doc.skills.map((s,i)=>[String(i),s.name])]);
      list.onchange=()=>{
        if(dirty && !confirm('¿Descartar el borrador?')){list.value=String(index);return;}
        render(Number(list.value));
      };
      const skill=doc.skills[index]||{name:'',agent:'strategy',prompt:''};
      field('name','Nombre',skill.name,60);
      field('agent','Agente',skill.agent,60,agents.map(a=>[a,a]));
      field('prompt','Instrucciones · sin claves ni datos sensibles',skill.prompt,3000);
    }
  }
  fields.oninput=e=>{if(e.target.id!=='dir-list'){dirty=true;msg.textContent='Cambios sin guardar';}};
  function close(){if(!busy && (!dirty || confirm('¿Salir sin guardar?')))dialog.close();}
  $('dismiss').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onclose=()=>{fields.replaceChildren();doc=null;};
  async function open(which,auto=false){
    if(dialog.open||busy)return;
    mode=which;
    const day=today();
    if(auto && localStorage.getItem('brain-last-day')===day)return;
    busy=true;
    try{
      const data=await api('/direction');
      if(!data.ok)throw Error();
      agents=data.agents;rev=data.rev;
      doc=data.doc||{day,vision:'',goal:'',project:'',tasks:[],study:'',apply:'',result:'',skills:[]};
      const previous=doc.day!==day?doc.result:'';
      if(doc.day!==day){
        doc.tasks=doc.tasks.filter(t=>!t.done && t.text);
        doc.day=day;doc.result='';
      }
      while(doc.tasks.length<3)doc.tasks.push({text:'',done:false});
      render();
      if(previous && mode==='day')msg.textContent='Último cierre · '+previous;
      dialog.showModal();
    } catch {if(!auto)alert('No se pudo abrir el espacio personal. Verifica la sesión y el servidor.');}
    finally{busy=false;}
  }
  $('saveDesk').onclick=async()=>{
    if(busy)return;
    const next=structuredClone(doc);
    let index=selected;
    if(mode==='day'){
      for(const k of ['vision','goal','project','study','apply','result'])next[k]=val(k);
      next.tasks=doc.tasks.map((_,i)=>({text:val('t'+i),done:!!val('t'+i)&&$('done'+i).checked}));
    }else{
      if(!val('name')||!val('prompt')){msg.textContent='Faltan el nombre o las instrucciones.';return;}
      if(index<0)index=next.skills.length;
      next.skills[index]={name:val('name'),agent:val('agent'),prompt:val('prompt')};
    }
    busy=true;fields.inert=true;
    try{
      const d=await api('/direction',{method:'POST',body:JSON.stringify({rev,doc:next})});
      if(!d.ok){msg.textContent=d.error||'No se guardó.';return;}
      doc=next;rev=d.rev;render(index);
      msg.textContent='Guardado · versión '+rev;
      if(mode==='day')localStorage.setItem('brain-last-day',doc.day);
    }catch{msg.textContent='No se confirmó el guardado. Comprueba tu conexión.';}
    finally{busy=false;fields.inert=false;}
  };
  $('useSkill').onclick=()=>{
    if(busy||dirty||selected<0){msg.textContent='Guarda o selecciona una habilidad primero.';return;}
    const s=doc.skills[selected], box=$('intent');
    const text='[agente:'+s.agent+'] '+s.prompt+'\n\n'+box.value.trim();
    if(text.length>4000 || box.value.startsWith('[agente:')){msg.textContent='Revisa el encargo anterior antes de añadir otra habilidad.';return;}
    document.querySelector('[data-tab="run"]').click();
    box.value=text;$('review').checked=true;
    dialog.close();box.focus();
  };
  $('daily').onclick=()=>open('day');
  $('skillsBtn').onclick=()=>open('skills');
  window.openDirection=client=>{api=client;open('day',true);};
})();
