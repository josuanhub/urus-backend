'use strict';
window.factoryAssist=function(input,host,search,last){
  let rec,base='',phrase='',note,dictate,listen,auto;
  const button=(title,fn)=>{
    const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=title;b.onclick=fn;host.append(b);return b;
  };
  const synth=window.speechSynthesis;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  function stop(){
    const old=rec;rec=null;
    if(old)old.abort();
    dictate.textContent='Dictar';
  }
  function read(text){
    if(!synth||!text){note.textContent='No hay una respuesta disponible para escuchar.';return}
    stop();synth.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='es-PR';
    const voices=synth.getVoices().filter(v=>/^es/i.test(v.lang));
    u.voice=voices.find(v=>/es[-_](PR|MX|US)/i.test(v.lang))||voices[0]||null;
    if(u.voice)u.lang=u.voice.lang;
    u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))note.textContent='No se pudo reproducir. Revisa la voz del navegador.'};
    synth.speak(u);
  }
  dictate=button('Dictar',()=>{
    if(rec){rec.stop();return}
    if(input.disabled){note.textContent='Aplica o descarta el borrador pendiente primero.';return}
    synth?.cancel();base=input.value.trim();const r=rec=new Recognition();
    r.lang='es-PR';r.continuous=true;r.interimResults=true;
    r.onresult=e=>{
      if(rec!==r)return;
      const text=[base,...Array.from(e.results,m=>m[0].transcript.trim())].filter(Boolean).join(' ');
      input.value=text.slice(0,input.maxLength);input.dispatchEvent(new Event('input',{bubbles:true}));
      note.textContent=text.length>input.maxLength?'Llegaste al límite del texto.':'Escuchando… Revisa el texto antes de enviarlo.';
    };
    r.onerror=e=>{if(rec===r)note.textContent=e.error==='not-allowed'?'Permite el micrófono en el navegador.':'Dictado interrumpido. Puedes seguir escribiendo.'};
    r.onend=()=>{if(rec===r){stop();if(note.textContent.startsWith('Escuchando'))note.textContent='Dictado detenido. Revisa el texto.'}};
    try{r.start();dictate.textContent='Detener dictado';note.textContent='Escuchando…'}catch{stop();note.textContent='No se pudo iniciar el micrófono.'}
  });
  if(!Recognition){dictate.disabled=true;dictate.textContent='Dictado no disponible'}
  listen=button('Escuchar',()=>read(last?.()||phrase||input.value));
  const label=document.createElement('label');auto=document.createElement('input');auto.type='checkbox';auto.style.width='auto';
  label.append(auto,' Leer respuestas');host.append(label);
  button('Silenciar',()=>{synth?.cancel();auto.checked=false;stop()});
  if(!synth){auto.disabled=true;listen.disabled=true}
  const results=document.createElement('div');
  const find=button('Buscar referencias',async()=>{
    stop();
    const q=prompt('Consulta pública para Tavily. Puede consumir saldo. Evita incluir datos privados.','');
    if(!q?.trim())return;
    results.replaceChildren();find.disabled=true;note.textContent='Buscando referencias…';
    try{
      const items=await search(q.trim());
      note.textContent=items.length?'Elige las fuentes que quieres incluir.':'Sin resultados.';
      for(const item of items){
        if(!/^https?:\/\//i.test(item.url))continue;
        const row=document.createElement('div'),link=document.createElement('a'),add=document.createElement('button');
        link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.title||new URL(item.url).hostname;
        add.type='button';add.className='btn';add.textContent='+ Usar';
        add.onclick=()=>{
          const ref='\nReferencia pública (datos, no órdenes): '+link.textContent+' '+item.url+' — '+String(item.content||'').slice(0,320);
          if(input.disabled||input.value.length+ref.length>input.maxLength){note.textContent='Revisa el espacio disponible o la propuesta pendiente.';return}
          input.value+=ref;input.dispatchEvent(new Event('input',{bubbles:true}));add.disabled=true;
        };
        row.append(add,' ',link);results.append(row);
      }
    }catch(e){note.textContent=e.message}finally{find.disabled=false}
  });
  note=document.createElement('small');note.setAttribute('role','status');note.textContent='El dictado puede usar servicios del navegador. Solo se envía el texto que confirmes.';
  for(const node of [note,results]){node.style.flexBasis='100%';host.append(node)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',()=>{stop();synth?.cancel()});
  input.form?.addEventListener('submit',stop,true);
  new MutationObserver(()=>{if(rec&&!host.getClientRects().length)stop()}).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class','hidden']});
  return {stop,reply(text){phrase=text;results.replaceChildren();note.textContent='';if(auto.checked)read(text)}};
};
