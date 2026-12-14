(()=>{
  'use strict';
  const $=id=>document.getElementById(id),box=$('connectBox'),state=$('googleState');
  const config={
    gmail:['Gmail','gmail.metadata','Cantidad de mensajes sin leer en Recibidos. El permiso de metadatos permite leer encabezados, pero URUS solo pide el contador.'],
    calendar:['Google Calendar','calendar.events.readonly','Hasta cinco próximos eventos del calendario principal en las siguientes 24 horas.'],
    drive:['Google Drive','drive.metadata.readonly','Nombres de los cinco archivos modificados más recientemente. Sin descargar contenido.']
  };
  const feeds=new Map();
  let selected,epoch=0,loading=false;
  const key='brain.google.client';
  function client(){try{return localStorage.getItem(key)||''}catch{return ''}}
  function draw(){
    $('googleFeed').textContent=feeds.get(selected)||'';
    for(const el of document.querySelectorAll('[data-google]'))el.dataset.ready=String(feeds.has(el.dataset.google));
    const info=$('dayFeed');
    if(info)info.textContent=[...feeds.values()].join('\n');
  }
  window.brainFeed=()=>[...feeds.values()].join('\n');
  function setup(){
    $('connectGoogle').disabled=true;
    if(!client()){state.textContent='Falta el ID de cliente de Google.';return}
    if(window.google?.accounts?.oauth2){$('connectGoogle').disabled=false;state.textContent='Listo para solicitar acceso.';return}
    state.textContent='Preparando Google…';
    if(loading)return;
    loading=true;
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.onload=()=>{loading=false;if(box.open&&window.google?.accounts?.oauth2)setup()};
    script.onerror=()=>{loading=false;state.textContent='No se pudo cargar Google. Vuelve a abrir el conector.'};
    document.head.append(script);
  }
  for(const el of document.querySelectorAll('[data-google]'))el.onclick=()=>{
    selected=el.dataset.google;
    $('serviceHeading').textContent=config[selected][0];
    $('scopeInfo').textContent=config[selected][2];
    $('googleOrigin').textContent=location.origin;
    $('googleClient').value=client();$('googleSetup').open=!client();
    draw();box.showModal();setup();
  };
  $('closeGoogle').onclick=()=>box.close();
  box.onclose=()=>{epoch++};
  $('saveGoogle').onclick=()=>{
    const id=$('googleClient').value.trim();
    if(!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(id)){state.textContent='Revisa el ID de cliente web.';return}
    try{localStorage.setItem(key,id)}catch{state.textContent='Almacenamiento del navegador bloqueado.';return}
    epoch++;feeds.clear();draw();$('googleSetup').open=false;setup();
  };
  $('forgetGoogle').onclick=()=>{epoch++;feeds.delete(selected);draw();setup()};
  $('logout').addEventListener('click',()=>{epoch++;feeds.clear();draw();if(box.open)box.close()});
  $('connectGoogle').onclick=()=>{
    const kind=selected,ticket=++epoch,scope='https://www.googleapis.com/auth/'+config[kind][1];
    $('connectGoogle').disabled=true;state.textContent='Esperando autorización…';
    function done(msg){if(ticket===epoch){state.textContent=msg;$('connectGoogle').disabled=false}}
    try{
      google.accounts.oauth2.initTokenClient({
        client_id:client(),scope,include_granted_scopes:false,
        error_callback:()=>done('Autorización interrumpida. Comprueba las ventanas emergentes.'),
        callback:async r=>{
          if(ticket!==epoch)return;
          if(!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,scope))return done('Google no concedió el permiso.');
          const now=Date.now(),fmt=new Intl.DateTimeFormat('es-PR',{timeZone:'America/Puerto_Rico',hour:'numeric',minute:'2-digit'});
          const urls={
            gmail:'https://gmail.googleapis.com/gmail/v1/users/me/labels/INBOX?fields=messagesUnread',
            calendar:'https://www.googleapis.com/calendar/v3/calendars/primary/events?'+new URLSearchParams({singleEvents:'true',orderBy:'startTime',timeMin:new Date(now).toISOString(),timeMax:new Date(now+86400000).toISOString(),maxResults:'5',fields:'items(summary,start)'}),
            drive:'https://www.googleapis.com/drive/v3/files?'+new URLSearchParams({q:'trashed = false',orderBy:'modifiedTime desc',pageSize:'5',fields:'files(name)'})
          };
          try{
            const result=await fetch(urls[kind],{headers:{Authorization:'Bearer '+r.access_token},cache:'no-store',redirect:'error',credentials:'omit'});
            if(!result.ok)return done('Google respondió '+result.status+'. Revisa la API habilitada y sus permisos.');
            const data=await result.json();if(ticket!==epoch)return;
            let lines;
            if(kind==='gmail')lines=[String(data.messagesUnread??0)+' sin leer'];
            if(kind==='drive')lines=(data.files||[]).map(f=>f.name);
            if(kind==='calendar')lines=(data.items||[]).map(e=>(e.start.date||fmt.format(new Date(e.start.dateTime)))+' · '+(e.summary||'Evento privado'));
            feeds.set(kind,config[kind][0]+' · '+fmt.format(now)+'\n'+(lines.join('\n')||'Sin resultados'));
            draw();done('Resumen actualizado. También puedes verlo en Mi día.');
          }catch{done('No se pudo leer el servicio. Inténtalo de nuevo.')}
        }
      }).requestAccessToken();
    }catch{done('Revisa la configuración del cliente web.')}
  };
})();