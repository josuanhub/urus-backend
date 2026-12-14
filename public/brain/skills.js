'use strict';
window.installSkills = function(api,chooseProject) {
  const $=id=>document.getElementById(id);
  const mode=$('skillMode'),scope=$('skillScope'),manual=$('skillChoice'),agent=$('skillAgent');
  const dialog=$('libraryDesk'),msg=$('skillMsg'),picker=$('skillList'),form=$('skillForm');
  const scopes={personal:'Privado',business:'Empresa',govtech:'GovTech'};
  let items=[],agents=[],legacy=[],current=null,busy=false,dirty=false;
  const bulk=document.createElement('details');
  bulk.innerHTML=`<summary>Importar prompts · hasta 200</summary>
    <small>Primera línea de cada bloque = nombre. Debajo pega el prompt. Separa bloques con una línea de tres guiones. Se guardan privados y en pausa. Revisa antes de activar. Omite credenciales y datos sensibles.</small>
    <textarea id="batch" aria-label="Prompts para importar" placeholder="Investigar una empresa&#10;Busca fuentes y compara…&#10;---&#10;Preparar propuesta&#10;Redacta…"></textarea>
    <button type="button" class="btn ghost" id="previewBatch">Vista previa</button>
    <button type="button" class="btn" id="saveBatch" disabled>Importar</button>
    <div id="batchInfo" role="status" style="white-space:pre-wrap;max-height:160px;overflow:auto"></div>`;
  const demo=document.createElement('button');
  demo.id='samplePrompt';demo.type='button';demo.className='worldBtn';
  demo.textContent='Cargar ejemplo · Diagnóstico de procesos';
  form.before(demo,bulk);
  demo.onclick=()=>task(async()=>{
    if(!discard())return;
    const name='Diagnóstico de procesos · URUS';
    const found=items.find(s=>s.name===name&&s.scope==='personal');
    $('skillFind').value='';filter();
    if(found){picker.value=found.id;render((await request('/skills/'+found.id)).item);return}
    picker.value='';
    render({name,category:'Operaciones',scope:'personal',agents:['strategy','research'].filter(a=>agents.includes(a)),
      description:'Analizar procesos repetitivos, plantillas y protocolos para detectar oportunidades de automatización.',
      prompt:'Revisa el proceso descrito por el dueño. Separa hechos de hipótesis. Identifica la tarea repetitiva más costosa, qué evidencia falta y una pregunta para medir frecuencia y duración. Propón una automatización mínima con revisión humana. Calcula horas mensuales solo con datos suficientes y muestra el cálculo. Cierra con una acción concreta para hoy.'});
    dirty=true;msg.textContent='Ejemplo privado. Guarda la versión y elige Usar en encargo. Solo se ejecuta al aprobar el plan.';
  });
  let queue=[];
  function resetBatch(){
    queue=[];$('saveBatch').disabled=true;$('batchInfo').textContent='';
  }
  $('batch').oninput=resetBatch;
  $('previewBatch').onclick=()=>{
    resetBatch();
    const blocks=$('batch').value.trim().split(/^---[ \t]*\r?$/m);
    const info=$('batchInfo');
    if(blocks.length>200){info.textContent='Máximo 200 por lote.';return}
    const seen=new Set(items.map(s=>s.name.toLowerCase()));
    const lines=[];
    for(const block of blocks){
      const [title,...body]=block.trim().split(/\r?\n/);
      const name=title.trim(),prompt=body.join('\n').trim(),key=name.toLowerCase();
      if(!name||!prompt||name.length>90||prompt.length>12000||seen.has(key)){
        lines.push('Omitido · '+name.slice(0,90)+' (repetido, incompleto o demasiado largo)');continue;
      }
      seen.add(key);
      const t=(name+' '+prompt).toLowerCase();
      const matches=Object.entries({research:/investiga|fuentes|evidencia/,coding:/código|software|javascript/,youtube:/youtube/,narrativa:/narrativa|guion/,scraping:/scraping/})
        .filter(([a,re])=>agents.includes(a)&&re.test(t)).map(([a])=>a);
      if(!matches.length&&agents.includes('strategy'))matches.push('strategy');
      if(!matches.length){lines.push('Sin agente disponible · '+name);continue}
      queue.push({name,prompt,description:prompt.slice(0,340),scope:'personal',enabled:false,version:0,agents:matches});
      lines.push(name+' · '+matches.join(', '));
    }
    info.textContent=queue.length+' listos para importar\n'+lines.join('\n');
    $('saveBatch').disabled=!queue.length;
  };
  $('saveBatch').onclick=()=>task(async()=>{
    bulk.inert=true;
    let count=0;
    try{
      for(const payload of queue){
        await request('/skills',{method:'POST',body:JSON.stringify(payload)});
        $('batchInfo').textContent=++count+' de '+queue.length;
      }
      if(count===queue.length&&!$('batchInfo').textContent.includes('Omitido')&&count===$('batch').value.trim().split(/^---[ \t]*\r?$/m).length)$('batch').value='';
    }finally{
      bulk.inert=false;resetBatch();
      $('batchInfo').textContent=count+' guardados en pausa. Revisa cada habilidad para activarla.';
      await refresh();$('skillFind').value='';filter();
    }
  });
  function fill(select,entries,value){
    select.replaceChildren(...entries.map(([k,label])=>new Option(label,k)));
    if(entries.some(([k])=>String(k)===value))select.value=value;
  }
  function invalidate(){ $('planBox').classList.add('hide'); }
  function syncAgent(){
    const s=items.find(x=>x.id===manual.value);
    fill(agent,(s?.agents||[]).map(a=>[a,a]),agent.value);
    invalidate();
  }
  function sync(){
    const list=items.filter(s=>s.enabled&&s.scope===scope.value);
    fill(manual,[['','Elige habilidad'],...list.map(s=>[s.id,s.name+' · v'+s.version])],manual.value);
    scope.hidden=mode.value==='off';
    manual.hidden=agent.hidden=mode.value!=='manual';
    $('review').disabled=['hybrid','auto'].includes(mode.value);
    $('review').checked=mode.value!=='auto';
    $('run').textContent=$('review').checked?'Revisar plan':'Ejecutar';
    syncAgent();
  }
  $('review').onchange=()=>{invalidate();$('run').textContent=$('review').checked?'Revisar plan':'Ejecutar';};
  mode.onchange=scope.onchange=sync;
  manual.onchange=syncAgent;
  agent.onchange=invalidate;
  $('intent').addEventListener('input',invalidate);
  function options(){
    if(mode.value==='off')return null;
    const result={mode:mode.value,scope:scope.value};
    if(result.mode==='manual'){
      const s=items.find(x=>x.id===manual.value && x.scope===result.scope && x.enabled);
      if(!s||!s.agents.includes(agent.value))throw Error('Selecciona una habilidad activa y su agente.');
      Object.assign(result,{id:s.id,version:s.version,agent:agent.value});
    }
    return result;
  }
  async function request(path,opts){
    const d=await api(path,opts);
    if(!d?.ok)throw Error(d?.error||'Biblioteca no disponible.');
    return d;
  }
  async function refresh(){
    const d=await request('/skills');
    items=d.items;agents=d.agents;sync();
  }
  function filter(){
    const q=$('skillFind').value.toLowerCase().trim();
    const filtered=items.filter(s=>[s.name,s.category,s.description,scopes[s.scope]].join(' ').toLowerCase().includes(q));
    fill(picker,[['','+ Nueva habilidad'],...filtered.map(s=>[s.id,(s.enabled?'':'Pausa · ')+scopes[s.scope]+' · '+s.name+' · v'+s.version]),
      ...legacy.map((s,i)=>['old'+i,'Copiar anterior · '+s.name])],current?.id||'');
    $('libCount').textContent=filtered.length+' de '+items.length;
  }
  function render(s={},latest=s.version||0){
    current=s.id?{id:s.id,version:latest}:null;
    $('skillName').value=s.name||'';
    $('skillWhen').value=s.description||'';
    $('skillText').value=s.prompt||'';
    $('skillCategory').value=s.category||'';
    $('editScope').value=s.scope||'personal';
    $('skillEnabled').checked=s.enabled??true;
    $('skillAgents').replaceChildren();
    for(const a of agents){
      const label=document.createElement('label'),input=document.createElement('input');
      input.type='checkbox';input.value=a;
      input.checked=(s.agents||[s.agent||'strategy']).includes(a);
      label.append(input,' '+a);$('skillAgents').append(label);
    }
    fill($('skillHistory'),Array.from({length:latest},(_,i)=>[latest-i,'Versión '+(latest-i)]),String(s.version));
    $('skillHistory').hidden=!latest;
    dirty=!!latest&&latest!==s.version;
    $('applySkill').disabled=!latest||!s.enabled||dirty;
    msg.textContent=dirty?'Versión anterior. Guarda para restaurarla como versión nueva.':'';
  }
  function discard(){return !dirty||confirm('¿Descartar los cambios sin guardar?');}
  async function task(fn){
    if(busy)return;
    busy=true;form.inert=true;
    try{await fn();}catch(e){msg.textContent=e.message;}
    finally{busy=false;form.inert=false;}
  }
  const open=slug=>task(async()=>{
    if(slug)$('skillTarget').value=slug;
    dialog.showModal();msg.textContent='Cargando biblioteca…';
    $('skillFind').value='';render();filter();
    await refresh();

    filter();render();
  });
  $('skillFind').oninput=filter;
  picker.onchange=()=>task(async()=>{
    const id=picker.value;
    if(!discard()){filter();return;}
    if(!id)return render();
    if(id.startsWith('old'))return render(legacy[Number(id.slice(3))]);
    render((await request('/skills/'+id)).item);
  });
  $('skillHistory').onchange=()=>task(async()=>{
    if(!current||!discard())return;
    render((await request('/skills/'+current.id+'?version='+$('skillHistory').value)).item,current.version);
  });
  $('editorFields').oninput=()=>{dirty=true;$('applySkill').disabled=true;msg.textContent='Cambios sin guardar';};
  form.onsubmit=e=>{
    e.preventDefault();
    task(async()=>{
      const payload={...(current||{version:0}),name:$('skillName').value,description:$('skillWhen').value,
        category:$('skillCategory').value,prompt:$('skillText').value,scope:$('editScope').value,
        enabled:$('skillEnabled').checked,agents:[...$('skillAgents').querySelectorAll(':checked')].map(x=>x.value)};
      const d=await request('/skills',{method:'POST',body:JSON.stringify(payload)});
      current={id:d.id,version:d.version};dirty=false;
      await refresh();
      $('skillFind').value='';filter();render((await request('/skills/'+d.id)).item);
      msg.textContent='Guardada · versión '+d.version;
    });
  };
  $('applySkill').onclick=()=>{
    if(!current||dirty||busy)return;
    if(!chooseProject($('skillTarget').value)){msg.textContent='Elige un proyecto primero.';return;}
    scope.value=$('editScope').value;mode.value='manual';sync();manual.value=current.id;syncAgent();
    $('review').checked=true;$('review').onchange();
    if(!$('intent').value.trim()&&$('skillName').value==='Diagnóstico de procesos · URUS'){
      $('intent').value='Santiago busca plantillas y adapta protocolos para otros hogares de adultos mayores. ¿Qué parte conviene automatizar primero?';
    }
    dialog.close();$('intent').focus();
  };
  $('closeLib').onclick=()=>{if(!busy&&discard()&&(!$('batch').value.trim()||confirm('¿Cerrar y descartar el texto de importación?')))dialog.close();};
  dialog.oncancel=e=>{if(busy||!discard()||$("batch").value.trim())e.preventDefault();};
  dialog.onclose=()=>{render();legacy=[];$('batch').value='';resetBatch();bulk.open=false;};
  function reset(){mode.value='off';scope.value='business';manual.value='';sync();}
  reset();
  return {open,options,reset,load:()=>refresh().catch(()=>{items=[];sync();})};
};

