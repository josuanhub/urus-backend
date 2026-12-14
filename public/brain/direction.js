(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('desk'), fields = $('fields'), msg = $('deskMsg');
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Puerto_Rico'}).format(new Date());
  let doc, rev, agents, api, mode, dirty, busy, selected;
  let runs=[],projects=[],last='',history=[];
  function guide(){
    const panel=document.createElement('section');
    panel.innerHTML=`<span id="progress"></span><div class="eyebrow">URUS  /  DIRECCIÓN PERSONAL</div>
    <h3>Josuán, vamos a enfocar tu día.</h3><p id="lead"></p>
    <div class="daygrid"><div><div class="eyebrow">PRIORIDADES Y SUGERENCIAS</div><div id="moves"></div></div>
    <div><div class="eyebrow">TIEMPO DISPONIBLE</div><div id="minutes"></div><div id="strip" aria-hidden="true"></div><div id="pace" aria-live="polite"></div></div></div>
    <div id="thread" aria-live="polite"></div><div id="suggested"></div>
    <div class="askrow"><input id="askDay" maxlength="600" placeholder="¿Qué puedo adelantar hoy?" aria-label="Pregunta sobre mi día">
    <button type="button" class="btn" id="coach">Consultar IA</button></div>
    <small>La consulta comparte el plan, el cierre, el chat y encargos recientes con el modelo y puede consumir saldo.</small>`;
    function brief(x){
      const clean=x.replace(/crea una plataforma:\s*/i,'').replace(/\s+/g,' ').trim();
      return clean.length>84?clean.slice(0,81).replace(/\s+\S*$/,'')+'…':clean;
    }
    function card(text,action,fn){
      const b=button('moves','',fn);
      b.title=text;
      for(const [tag,value] of [['b',action==='Añadir'?'+':String($('moves').children.length).padStart(2,'0')],['span',brief(text)],['em',action]]){
        const el=document.createElement(tag);el.textContent=value;b.append(el);
      }
    }
    const edit=document.createElement('details');
    edit.innerHTML='<summary>Editar plan, aprendizaje y cierre</summary>';
    edit.append(...fields.childNodes);
    fields.append(panel,edit);
    const pending=()=>[0,1,2].filter(i=>val('t'+i)&&!$('done'+i).checked);
    function button(parent,label,fn){
      const b=document.createElement('button');
      b.type='button';b.className='btn ghost';b.textContent=label;b.onclick=fn;
      $(parent).append(b);return b;
    }
    function draw(){
      const ids=pending(), first=ids[0];
      $('lead').textContent=first!=null?'Empieza por '+brief(val('t'+first)):[0,1,2].some(i=>val('t'+i))?'Prioridades completas. Guarda tu cierre para mañana.':'Elige una sugerencia para empezar.';
      const total=[0,1,2].filter(i=>val('t'+i)).length;
      $('progress').textContent=total?(total-ids.length)+' de '+total+' listas':'';
      $('moves').replaceChildren();
      ids.forEach((i,n)=>card(val('t'+i),n?'Subir':'Completar',()=>{
        if(n){
          const a=val('t'+first);$('dir-t'+first).value=val('t'+i);$('dir-t'+i).value=a;
        }else $('done'+i).checked=true;
        changed();draw();
      }));
      const slot=[0,1,2].find(i=>!val('t'+i));
      if(slot!==undefined){
        const ideas=[val('goal'),val('apply'),last&&'Retomar el cierre · '+last,
          ...runs.map(r=>(['failed','error'].includes(r.status)?'Resolver fallo · ':'Revisar · ')+r.intent),
          ...projects.map(p=>'Definir la próxima entrega de '+p.name)];
        [...new Set(ideas.filter(Boolean).map(x=>x.slice(0,300)))].filter(x=>![0,1,2].some(i=>val('t'+i)===x)).slice(0,3)
          .forEach(x=>card(x,'Añadir',()=>{$('dir-t'+slot).value=x;changed();draw()}));
      }
      if(!$('moves').children.length&&!total)$('moves').textContent='Abre Editar plan o consulta a URUS para elegir tu primera prioridad.';
    }
    function changed(){dirty=true;msg.textContent='Guarda para conservar tu plan.'}
    edit.oninput=draw;
    draw();
    const key='urus-day-duration';
    let duration=60;
    try{duration=Number(localStorage.getItem(key))||60}catch{}
    const choices=[30,60,120,180,240,300,360,420,480];
    if(!choices.includes(duration))duration=60;
    function schedule(n){
      duration=n;
      const pauses=n<120?0:Math.floor(n/60)*5;
      const study=n<60?5:15,close=n<120?5:15;
      const focus=n-pauses-study-close;
      $('pace').replaceChildren();$('strip').replaceChildren();
      for(const [label,m,color] of [['Trabajo enfocado',focus,'#e9c681'],['Pausas',pauses,'#7fd2bd'],['Estudio y práctica',study,'#91afdc'],['Cierre',close,'#b09fc9']]){
        if(!m)continue;
        const bar=document.createElement('span');bar.style.flex=String(m);bar.style.background=color;$('strip').append(bar);
        const row=document.createElement('div'),v=document.createElement('strong');
        v.textContent=(m>=60?Math.floor(m/60)+' h ':'')+(m%60?m%60+' min':'');
        row.append(label+' ',v,' ');$('pace').append(row);
      }
      [...$('minutes').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(choices[i]===n)));
    }
    for(const n of choices)button('minutes',n===30?'30 min':n===60?'1 hora':n/60+' horas',()=>{
      schedule(n);try{localStorage.setItem(key,String(n))}catch{}
    });
    schedule(duration);
    function thread(){
      $('thread').textContent=history.map(m=>m.join(' · ')).join('\n\n');
      $('suggested').replaceChildren();
      const answer=history.at(-1)?.[1];
      if(answer){
        const action=answer.split('\n').find(x=>x.trim())?.replace(/^[#*\s]+/,'').slice(0,300);
        if(action)button('suggested','Añadir primera línea al plan',()=>{
          const slot=[0,1,2].find(i=>!val('t'+i));
          if(slot===undefined){edit.open=true;msg.textContent='Las tres prioridades están ocupadas. Edita una para hacer espacio.';return}
          $('dir-t'+slot).value=action;changed();draw();$('suggested').replaceChildren();
        });
      }
      $('thread').scrollTop=$('thread').scrollHeight;
    }
    thread();
    $('askDay').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('coach').click()};
    $('coach').onclick=async()=>{
      if(busy)return;
      const question=$('askDay').value.trim()||'¿Qué hago primero y por qué?';
      const context={question,history:history.slice(-4).map(([role,text])=>[role,text.slice(0,650)]),time:duration+' min · '+$('pace').textContent,last,
        plan:['vision','goal','project','study','apply','result'].map(k=>[k,val(k)]),
        pending:pending().map(i=>val('t'+i)),recent:runs.slice(0,4).map(r=>[r.status,r.intent.slice(0,180)])};
      busy=true;fields.inert=true;$('coach').textContent='Pensando…';
      try{
        const d=await api('/direction/coach',{method:'POST',body:JSON.stringify(context)});
        if(!d.ok)throw Error();
        history.push(['Tú',question],['URUS',d.answer]);thread();$('askDay').value='';
      }catch{msg.textContent='No se pudo consultar la IA. Tu plan sigue disponible.'}
      finally{busy=false;fields.inert=false;$('coach').textContent='Consultar IA'}
    };
  }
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
    $('deskTitle').textContent=mode==='day'?'Mi día · '+new Date(doc.day+'T12:00:00').toLocaleDateString('es-PR',{day:'numeric',month:'long'}):'Mis habilidades';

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
      field('result','Cierre · qué logré y qué sigue',doc.result);guide();
    }
  }
  fields.oninput=e=>{if(e.target.id!=='askDay'){dirty=true;msg.textContent='Cambios sin guardar';}};
  function close(){if(!busy && ((!dirty&&!$('askDay')?.value.trim()) || confirm('¿Salir sin guardar?')))dialog.close();}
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
      const [data,r,p]=await Promise.all([api('/direction'),api('/runs?limit=6').catch(()=>null),api('/projects').catch(()=>null)]);
      runs=r?.runs?.filter(x=>x.intent)||[];projects=p?.projects||[];history=[];
      if(!data.ok)throw Error();
      agents=data.agents;rev=data.rev;
      doc=data.doc||{day,vision:'',goal:'',project:'',tasks:[],study:'',apply:'',result:'',skills:[]};
      const previous=doc.day!==day?doc.result:'';
      last=previous; if(doc.day!==day){
        doc.tasks=doc.tasks.filter(t=>!t.done && t.text);
        doc.day=day;doc.result='';
      }
      while(doc.tasks.length<3)doc.tasks.push({text:'',done:false});
      render();
      if(previous && mode==='day')msg.textContent='Último cierre · '+previous;
      dialog.showModal();
      try{localStorage.setItem('brain-seen-day',day)}catch{}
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
    }
    busy=true;fields.inert=true;
    try{
      const d=await api('/direction',{method:'POST',body:JSON.stringify({rev,doc:next})});
      if(!d.ok){msg.textContent=d.error||'No se guardó.';return;}
      doc=next;rev=d.rev;render(index);summary(doc);
      msg.textContent='Guardado · versión '+rev;
      if(mode==='day')localStorage.setItem('brain-last-day',doc.day);
    }catch{msg.textContent='No se confirmó el guardado. Comprueba tu conexión.';}
    finally{busy=false;fields.inert=false;}
  };
  $('daily').onclick=()=>open('day');

  function summary(d){
    const first=d?.tasks?.find(t=>!t.done && t.text)?.text;
    $('daily').textContent='◷　Mi día'+(first?' · '+first.slice(0,19)+(first.length>19?'…':''):'');
    $('daily').title=first||'Ver prioridades del día';
  }
  window.openDirection=client=>{
    api=client;
    api('/direction').then(d=>{if(d.ok){
      summary(d.doc);
      if(localStorage.getItem('brain-seen-day')!==today()&&!location.search&&!document.querySelector('dialog[open]')&&!$('app').classList.contains('hide'))open('day',true);
    }}).catch(()=>{});
  };
})();

