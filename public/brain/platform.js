'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const id = location.hash.slice(1);
  const scanId=new URLSearchParams(location.search).get('scan');
  if(/^[a-f0-9-]{36}$/i.test(scanId||'')){
    const back=document.createElement('a');
    back.href='./?scan='+encodeURIComponent(scanId);
    back.textContent='Volver al diagnóstico';
    document.querySelector('nav').append(back);
  }
  const activity=document.createElement('a');
  activity.href='business.html#run='+encodeURIComponent(id);
  activity.target='_blank';
  activity.rel='opener';
  activity.textContent='Mapa de agentes';
  document.querySelector('nav').append(activity);
  const password = sessionStorage.getItem('brain_pw');
  const editorURL = '/platforms/' + id + '/editor';
  const dataURL = '/platforms/' + id + '/data';
  let app, draft, frame, port, poll;
  let turns = [], mode = 'current', busy = false;

  async function request(path, method = 'GET', payload) {
    const response = await fetch('/v1/os-brain' + path, {
      method,
      headers: {'x-studio-password': password, 'Content-Type': 'application/json'},
      body: payload === undefined ? undefined : JSON.stringify(payload),
      cache: 'no-store'
    });
    if (response.status === 401) throw Error('La sesión venció. Vuelve a entrar en Brain.');
    const body = await response.json();
    if (!response.ok) {
      const error = Error(body.error || 'No se pudo completar la operación.');
      error.status = response.status;
      throw error;
    }
    return body;
  }

  // Installed inside the sandbox. The app gets a data channel, never the password.
  function connect() {
    const channel = new MessageChannel(), pending = new Map();
    let next = 0;
    channel.port1.onmessage = ({data}) => {
      const pair = pending.get(data.id);
      if (!pair) return;
      pending.delete(data.id);
      if (data.error) pair.reject(Error(data.error));
      else pair.resolve(data.value);
    };
    function call(op, data, version) {
      return new Promise((resolve, reject) => {
        const id = ++next;
        pending.set(id, {resolve, reject});
        channel.port1.postMessage({id, op, data, version});
      });
    }
    window.urus = Object.freeze({load: () => call('load'), save: (data, version) => call('save', data, version)});
    // Layout observations only. No text or document data leave the frame.
    let scheduled;
    function audit(){
      clearTimeout(scheduled);
      scheduled=setTimeout(()=>{
        const root=document.documentElement;
        const controls=[...document.querySelectorAll('button,input:not([type=hidden]),select,textarea,a[href]')].slice(0,250);
        let small=0,clipped=0,unnamed=0;
        for(const el of controls){
          const box=el.getBoundingClientRect();
          if(!box.width||!box.height||getComputedStyle(el).visibility==='hidden')continue;
          if(box.height<32&&el.matches('button,input:not([type=checkbox]):not([type=radio]),select'))small++;
          if(box.right>innerWidth+2||box.left< -2||el.matches('button')&&el.scrollWidth>el.clientWidth+2)clipped++;
          if(!el.labels?.length&&!el.textContent.trim()&&!el.getAttribute('aria-label')&&!el.getAttribute('aria-labelledby')&&!el.title&&!el.matches('input[type=submit],input[type=button]'))unnamed++;
        }
        channel.port1.postMessage({op:'layout',width:innerWidth,overflow:Math.max(0,root.scrollWidth-innerWidth),small,clipped,unnamed});
      },160);
    }
    addEventListener('resize',audit);
    addEventListener('load',audit);
    new MutationObserver(audit).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
    audit();
    parent.postMessage('urus-platform-ready', '*', [channel.port2]);
  }

  $('compact').onclick=()=>{
    const small=$('compact').getAttribute('aria-pressed')!=='true';
    $('compact').setAttribute('aria-pressed',String(small));
    $('preview').classList.toggle('compact',small);
  };
  function renderPreview() {
    $('layout').textContent='Midiendo vista…';
    const inProposal = mode === 'proposal';
    const source = inProposal ? draft.app : app;
    if (port) {
      port.close();
      port = null;
    }
    if (frame) frame.remove();
    const nextFrame = document.createElement('iframe');
    nextFrame.title = inProposal ? 'Propuesta de aplicación' : 'Aplicación actual';
    nextFrame.setAttribute('sandbox', 'allow-scripts allow-forms');
    frame = nextFrame;
    const nonce = crypto.randomUUID();
    nextFrame.srcdoc = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-'+nonce+'\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; form-action \'none\'; base-uri \'none\'">'+
      '<style>'+source.css+'</style></head><body>'+source.html+'<script nonce="'+nonce+'">('+connect.toString()+')();<\/script>'+
      '<script nonce="'+nonce+'">'+source.js+'<\/script></body></html>';
    $('preview').append(nextFrame);
  }

  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== 'null' ||
        event.data !== 'urus-platform-ready' || !event.ports[0] || port) return;
    const bound = event.ports[0];
    const inProposal = mode === 'proposal';
    port = bound;
    let snapshot;
    bound.onmessage = async ({data: msg}) => {
      if(bound!==port||!msg)return;
      if(msg.op==='layout'){
        const keys=['width','overflow','small','clipped','unnamed'];
        if(!keys.every(k=>Number.isSafeInteger(msg[k])&&msg[k]>=0&&msg[k]<100000))return;
        const flags=[msg.overflow>1&&('desborde '+msg.overflow+' px'),msg.clipped&&('recortes posibles '+msg.clipped),msg.small&&('controles pequeños '+msg.small),msg.unnamed&&('revisar etiquetas '+msg.unnamed)].filter(Boolean);
        $('layout').textContent=msg.width+' px · '+(flags.join(' · ')||'Sin alertas de ancho, tamaño o etiquetas');
        return;
      }
      if(!['load','save'].includes(msg.op))return;
      try {
        let value;
        if (inProposal) {
          if (!snapshot) {
            snapshot = request(dataURL).catch(error => {
              snapshot = null;
              throw error;
            });
          }
          value = await snapshot;
          if (msg.op === 'save') {
            if (msg.version !== value.version) throw Error('Los datos cambiaron. Recarga antes de guardar.');
            if (!msg.data || typeof msg.data !== 'object' ||
                new TextEncoder().encode(JSON.stringify(msg.data)).length > 64000) {
              throw Error('Documento inválido (máximo 64 KB).');
            }
            value = {data: msg.data, version: value.version + 1};
            snapshot = Promise.resolve(value);
          }
        } else {
          value = msg.op === 'load' ? await request(dataURL) :
            await request(dataURL, 'PUT', {data: msg.data, version: msg.version});
        }
        bound.postMessage({id: msg.id, value});
      } catch (error) {
        bound.postMessage({id: msg.id, error: error.message});
      }
    };
  });

  let latestAnswer='';
  const consultations=[];
  const assistant=window.factoryAssist($('instruction'),$('assist'),async query=>{
    const result=await request('/scans/research','POST',{query});
    return result.items;
  },()=>latestAnswer||draft?.summary||turns.at(-1)?.summary||'');
  $('consult').onclick=async()=>{
    const question=$('instruction').value.trim();
    if(busy)return;
    if(!question){$('feedback').textContent='Escribe o dicta tu pregunta primero.';return}
    assistant.stop();busy=true;controls();
    $('feedback').textContent='Consultando sin editar…';
    try{
      const {summary}=await request(editorURL+'/consult','POST',{question,proposalId:mode==='proposal'?draft?.id:null});
      latestAnswer=summary;consultations.push({question,summary});
      if($('instruction').value.trim()===question)$('instruction').value='';
      renderChat();assistant.reply(summary);
      $('feedback').textContent='Consulta de esta sesión. No se modificó la aplicación.';
    }catch(e){$('feedback').textContent=e.message}finally{busy=false;controls()}
  };
  function publication(token){
    $('publication').hidden=!token;
    $('publish').textContent=token?'Actualizar publicación':'Publicar';
    if(token)$('publicLink').href='published.html#'+encodeURIComponent(token);
    else $('publicLink').removeAttribute('href');
  }
  $('delivery').onclick=()=>$('dest').showModal();
  $('closeDest').onclick=()=>$('dest').close();
  $('dest').onclose=()=>$('deliveryResult').textContent='';
  $('dest').oncancel=e=>{if(busy)e.preventDefault()};
  for(const mode of ['pilot','revoke','vercel'])$(mode).onclick=async()=>{
    const out=$('deliveryResult');
    if(busy)return;
    if(draft&&mode!=='revoke'){out.textContent='Aplica o descarta la propuesta pendiente.';return}
    if(!confirm({pilot:'¿Autorizar el piloto de esta aplicación para el mismo equipo? Conserva sus datos y reemplaza la clave.',revoke:'¿Revocar el acceso del equipo al servidor? Se conservan los datos.',vercel:'¿Publicar una copia del código y ejemplos para todo el mundo en Vercel? Comprueba que no haya información privada. Puede generar costes.'}[mode]))return;
    busy=true;controls();$('closeDest').disabled=true;out.textContent='Preparando entrega…';
    try{
      const v=await request(editorURL+'/delivery','POST',{approved:true,mode,version:app});
      out.textContent=mode==='pilot'?new URL('pilot.html',location.href).href+'\nEnvía el código por separado y guárdalo antes de cerrar.\n'+v.secret:mode==='vercel'?v.url:'Acceso revocado.';
    }catch(e){out.textContent=e.message}finally{busy=false;controls();$('closeDest').disabled=false}
  };
  async function share(remove){
    if(busy||(!remove&&draft))return;
    const message=remove?'¿Retirar el enlace? Las copias ya abiertas o descargadas no se pueden recuperar.':
      'Cualquier persona con el enlace verá la versión actual y su código, incluidos los ejemplos incrustados. No se comparten el chat ni los registros privados. Cada visitante guarda datos en su navegador. Confirma que tienes permiso para publicar todo el contenido y que no hay datos sensibles. ¿Publicar?';
    if(!confirm(message))return;
    busy=true;controls();
    try{
      const data=await request(editorURL+'/publish',remove?'DELETE':'POST',remove?undefined:{approved:true,version:app});
      publication(data.published);
      $('feedback').textContent=remove?'Enlace retirado.':'Versión publicada. Los cambios posteriores requieren actualizar la publicación.';
    }catch(e){$('feedback').textContent=e.message}finally{busy=false;controls()}
  }
  $('publish').onclick=()=>share(false);
  $('unpublish').onclick=()=>share(true);
  $('copyLink').onclick=async()=>{try{await navigator.clipboard.writeText($('publicLink').href);$('feedback').textContent='Enlace copiado.'}catch{$('feedback').textContent=$('publicLink').href}};
  function bubble(text, operator) {
    const el = document.createElement('p');
    el.className = operator ? 'bubble operator' : 'bubble';
    el.textContent = text;
    $('messages').append(el);
  }
  function renderChat() {
    $('messages').replaceChildren();
    if (!turns.length && !draft) bubble('Pide un cambio concreto, por ejemplo «Añade un filtro por mes».');
    for (const turn of turns) {
      bubble(turn.instruction, true);
      bubble(turn.summary);
    }
    for(const c of consultations){bubble(c.question,true);bubble(c.summary)}
    if (draft) {
      for(const t of draft.history||[]){bubble(t.instruction,true);bubble(t.summary)}
      bubble(draft.instruction, true);
      bubble(draft.state === 'ready' ? draft.summary : 'Preparando la propuesta…');
    }
    $('messages').scrollTop = $('messages').scrollHeight;
  }
  function controls() {
    $('consult').disabled=busy;
    $('publish').disabled=busy||!!draft;
    $('unpublish').disabled=busy;
    const ready = draft?.state === 'ready';
    for (const name of ['proposal','apply','discard']) $(name).disabled = busy || !ready;
    $('discard').hidden = !ready;
    $('instruction').disabled=false;
    $('send').disabled=busy||draft?.state==='generating';
    $('send').textContent=ready?'Refinar propuesta':'Proponer cambio';
    $('draftHint').textContent=ready?'Los cambios se suman a la propuesta. La versión actual se conserva hasta que pulses Aplicar cambio.':draft?'Puedes escribir mientras Factory trabaja.':'';
    $('draftHint').hidden=!draft;
    $('current').setAttribute('aria-pressed', String(mode === 'current'));
    $('proposal').setAttribute('aria-pressed', String(mode === 'proposal'));
    $('previewNote').hidden = mode !== 'proposal';
  }
  function switchTo(next) {
    if (next === mode || (next === 'proposal' && draft?.state !== 'ready')) return;
    mode = next;
    controls();
    renderPreview();
  }

  async function loadWorkspace() {
    clearTimeout(poll);
    const data = await request(editorURL);
    const first = !app;
    const previousMode = mode;
    const previousApp = app;
    const previousDraft = draft?.id;
    ({app, draft, turns} = data);publication(data.published);
    mode = draft?.state === 'ready' ? 'proposal' : 'current';
    $('title').textContent = app.title;
    document.title = app.title + ' · URUS Brain';
    $('message').hidden = true;
    $('workspace').hidden = false;
    renderChat();
    controls();
    if (first || previousMode !== mode || (mode === 'proposal' && previousDraft !== draft?.id) ||
        (mode === 'current' && ['html','css','js'].some(key => previousApp[key] !== app[key]))) renderPreview();
    if (draft?.state === 'generating') {
      poll = setTimeout(() => loadWorkspace().catch(error => {
        $('feedback').textContent = error.message + ' Recarga para volver a comprobar.';
      }), 3500);
    }
  }

  $('current').onclick = () => switchTo('current');
  $('proposal').onclick = () => switchTo('proposal');
  $('changeForm').onsubmit = async event => {
    event.preventDefault();
    const instruction = $('instruction').value.trim();
    if (!instruction || busy || draft?.state==='generating') return;
    busy = true;
    controls();
    $('feedback').textContent = 'Preparando la propuesta…';
    try {
      ({draft} = await request(editorURL + '/proposals', 'POST', {instruction,proposalId:draft?.id}));
      if($('instruction').value.trim()===instruction)$('instruction').value='';
      $('feedback').textContent = 'Cambio listo para revisar.';
      latestAnswer=draft.summary;assistant.reply(draft.summary);
      renderChat();
      if(mode==='proposal')renderPreview();else switchTo('proposal');
    } catch (error) {
      if (error.status === 409) await loadWorkspace().catch(() => {});
      $('feedback').textContent = error.message;
    } finally {
      busy = false;
      controls();
    }
  };

  async function finish(apply) {
    if (busy || draft?.state !== 'ready') return;
    const proposalId = draft.id;
    busy = true;
    controls();
    $('feedback').textContent = apply ? 'Aplicando cambio…' : 'Descartando propuesta…';
    try {
      if (apply) {
        ({app, turns} = await request(editorURL + '/apply', 'POST', {proposalId}));
      } else {
        await request(editorURL + '/proposals/' + proposalId, 'DELETE');
      }
      $('title').textContent=app.title;document.title=app.title+' · URUS Brain';
      draft = null;
      mode = 'current';
      renderChat();
      renderPreview();
      $('feedback').textContent = apply ? 'Cambio aplicado.' : 'Propuesta descartada.';
    } catch (error) {
      if (error.status === 409) await loadWorkspace().catch(() => {});
      $('feedback').textContent = error.message;
    } finally {
      busy = false;
      controls();
    }
  }
  $('apply').onclick = () => finish(true);
  $('discard').onclick = () => finish(false);

  if (!password) {
    $('message').textContent = 'Entra a Brain y abre la app desde Mis aplicaciones.';
  } else if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) {
    $('message').textContent = 'Identificador de aplicación inválido.';
  } else {
    loadWorkspace().catch(error => { $('message').textContent = error.message; });
  }
})();
