'use strict';
window.installScan=function(api,enter,factory){
 const root=document.getElementById('scan');
 let d={},key='',rev=0,page=0,dirty=false,busy=false,session=0,files=[],status;
 const titles=['Expediente','Entrevista','Diagnóstico','Propuesta','Piloto','Informe'];
 const usd=n=>n==null?'Pendiente':n.toLocaleString('es-PR',{style:'currency',currency:'USD'});
 const fmt=n=>n==null?'Pendiente':Number(n.toFixed(2)).toLocaleString('es-PR');
 const num=k=>d[k]?.trim()&&Number.isFinite(+d[k])&&+d[k]>=0?+d[k]:null;
 const val=k=>d[k]?.trim()||'Pendiente';
 function el(parent,tag,text,cls){
   const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n;
 }
 const row=p=>el(p,'div',null,'row'),card=(p,hero=false)=>el(p,'div',null,'card'+(hero?' hero':''));
 const p=(n,t)=>el(n,'p',t),small=(n,t)=>el(n,'p',t,'muted');
 function btn(n,t,fn,c=''){
   const b=el(n,'button',t,c);b.type='button';b.onclick=fn;return b;
 }
 function field(n,k,label,type='text',options){
   const l=el(n,'label',label),i=el(l,options?'select':type==='area'?'textarea':'input');
   if(options)for(const v of options)i.add(new Option(v||'Por confirmar',v));
   else if(type!=='area')i.type=type;
   if(type==='number'){i.min='0';i.max='100000000';i.step='any'}
   i.maxLength=k==='name'?120:k==='query'?300:4000;
   i.value=d[k]||'';i.dataset.field=k;
   i.oninput=()=>{if(type==='number'&&(+i.value<0||+i.value>100000000))i.value='';d[k]=i.value;if(!['price','monthly','rate','scope','choice','due','users','modules','integrations','mobile'].includes(k))d.reviewed='';mark()};
   return i;
 }
 function mark(){dirty=true;status.textContent='Cambios sin guardar'}
 function download(name,text){
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 async function call(path,payload){
   const r=await api('/scans'+path,payload?{method:'POST',body:JSON.stringify(payload)}:undefined);
   if(!r?.ok)throw Error(r?.error||'No se pudo completar la operación.');
   return r;
 }
 async function guard(fn){
   if(busy)return;
   const ticket=session;busy=true;root.inert=true;status.textContent='Procesando…';
   try{await fn(()=>ticket===session)}
   catch(e){if(ticket===session)status.textContent=e.auth?'Tu sesión expiró. Descarga tus notas antes de salir.':e.message}
   finally{if(ticket===session){busy=false;root.inert=false}}
 }
 function save(options={}){stopMic();return guard(async valid=>{
   const {next,notice}=options;
   if(notice)notice.textContent='Guardando expediente…';
   try{
     const x=await call('',{id:key,rev,doc:d});if(!valid())return;
     if(!Number.isInteger(x.rev))throw Error('El servidor no confirmó el guardado.');
     rev=x.rev;dirty=false;files=[{id:key,name:d.name,rev,santiago:d.santiago},...files.filter(f=>f.id!==key)];
     if(next===2){page=2;render()}
     else{
       const main=root.closest('main'),top=main?.scrollTop;
       const expanded=[...root.querySelectorAll('details')].map(node=>node.open);
       render();
       root.querySelectorAll('details').forEach((node,i)=>node.open=!!expanded[i]);
       if(main)main.scrollTop=top;
     }
     status.textContent='Guardado · versión '+rev;
   }catch(e){if(notice)notice.textContent='No se guardó. '+e.message;throw e}
 })}
 function change(){return !dirty||confirm('¿Descartar los cambios sin guardar?')}
 function fresh(santiago){
   if(!change())return;
   key=crypto.randomUUID();rev=0;page=0;
   d=santiago?{santiago:'yes',name:'Santiago · hogar de adultos mayores',sector:'Cuidado de adultos mayores y preparación de protocolos para otros hogares',goal:'Reducir tiempo administrativo sin perder la revisión del responsable.',a0:'Preparación de protocolos',a1:'Contabilidad',notes:'Relato inicial de Josuán, pendiente de validar con Santiago. Busca plantillas y adapta protocolos para otros hogares. También quiere dedicar menos tiempo a la contabilidad. Ya utiliza ChatGPT y Gmail.'}:{name:'Nuevo diagnóstico',a0:'Proceso A',a1:'Proceso B'};
   dirty=true;render();
 }
 function openFile(id,v){
   if(!change())return;
   guard(async valid=>{const x=await call('/'+id+(v?'?rev='+v:''));if(!valid())return;
     if(v&&d.factoryRun)x.doc.factoryRun=d.factoryRun;
     key=id;d=x.doc;rev=v?rev:x.rev;dirty=!!v;page=d.factoryRun||d.reviewed==='yes'?2:0;render();
     if(v)status.textContent='Versión '+v+' recuperada. Guarda para crear una revisión nueva.';
   });
 }
 function optionalData(n,i){
   const box=el(n,'details');el(box,'summary','Datos opcionales y medición · '+val('a'+i));
   for(const [key,label,type] of [
    ['flow','Proceso actual','area'],['pain','Dificultad','area'],['tools','Herramientas'],['owner','Responsable'],
    ['freq','Casos al mes','number'],['before','Minutos actuales por caso','number'],['after','Minutos previstos por caso','number'],
    ['source','Fuente y fecha','area'],['risk','Límites y riesgos','area']
   ])field(box,key+i,label,type);
   field(box,'quality'+i,'Origen de los tiempos','text',['','Estimación del dueño','Registro del proceso actual','Piloto medido antes y después']);
   for(const k of ['example','books'])if(d[k+i])field(box,k+i,'Notas anteriores','area');
 }
 function metrics(i){
   const f=num('freq'+i),a=num('before'+i),b=num('after'+i),rate=num('rate');
   const hours=f!=null&&a!=null&&Number.isFinite(f*a)?f*a/60:null;
   const delta=hours!=null&&b!=null&&Number.isFinite(f*(a-b))?f*(a-b)/60:null;
   const money=delta!=null&&rate!=null?delta*rate:null;
   const proof=!!d['source'+i]?.trim(),measured=proof&&d['quality'+i]==='Piloto medido antes y después'&&delta!=null;
   return {i,hours,delta,money,measured,proof,name:val('a'+i)};
 }
 function ranking(){
   const all=[metrics(0),metrics(1)];
   if(all.every(m=>m.delta!==null&&m.proof)&&all[0].delta!==all[1].delta&&Math.max(...all.map(m=>m.delta))>0)
     return all.sort((a,b)=>b.delta-a.delta)[0].i;
   return null;
 }
 function recommend(i){
   const n=val('a'+i);
   const proposed=d.reviewed==='yes'&&analysis()?.processes.find(x=>x.name===n)?.action;
   if(proposed)return proposed;
   if(n==='De conversación a propuesta')return 'Registrar la necesidad, preparar una propuesta editable con alcance y precio, y guardar la próxima acción con fecha. Requerir aprobación antes de marcarla como enviada.';
   if(n==='De propuesta a primer cobro')return 'Mostrar propuestas pendientes, fecha de seguimiento y primer pago registrado manualmente. Separar lo cotizado de lo cobrado.';
   if(/protocol|plantilla/i.test(n))return 'Organizar plantillas aprobadas por versión, recoger los datos variables y generar un borrador para revisión del responsable.';
   if(/contab|factura|recibo/i.test(n))return 'Ordenar comprobantes, marcar documentos incompletos y preparar un resumen para el contable. Mantener aprobación humana antes de registrar movimientos.';
   return 'Centralizar solicitudes, asignar responsable y registrar tiempos, estados y excepciones antes de automatizar.';
 }
 function priority(){
   const i=ranking();
   return i==null?'Sin ganador cuantificado. Valida fuentes y tiempos de ambos procesos. Ante un empate, compara riesgos y esfuerzo.':'Mayor recuperación de tiempo estimada · '+val('a'+i)+'. Confirma costo, riesgo y viabilidad antes de decidir.';
 }
 function interview(n){
   if(!analysis()){
     meeting(n);
     btn(n,'Continuar sin IA',()=>go(2));
     return;
   }
   findings(n);
   btn(n,'Ver diagnóstico',()=>go(2));
 }
 let speech;
 function stopMic(){
   const old=speech;speech=null;
   if(old)try{old.stop()}catch{}
 }
 new MutationObserver(()=>{if(root.classList.contains('hide'))stopMic()}).observe(root,{attributes:true,attributeFilter:['class']});
 function meeting(n){
   const a=card(n,true);
   el(a,'div','URUS FACTORY   /   SESIÓN ESTRATÉGICA','ey');
   el(a,'h3',d.name==='URUS'?'Josuán, ¿qué pasó con tu última oportunidad de venta?':'Cuéntame cómo fue el último caso.');
   p(a,'¿Qué te pidieron? ¿Qué hiciste después? ¿Dónde se detuvo el trabajo y quién tuvo que intervenir?');
   const transcript=field(a,'transcript','Conversación editable · hasta 12,000 caracteres','area');
   transcript.maxLength=12000;transcript.rows=7;
   small(a,'Pide permiso antes de dictar. Tu navegador puede procesar voz en línea. Evita nombres de residentes, datos médicos y credenciales. También puedes pegar una transcripción anonimizada.');
   const controls=row(a),note=small(a,'');controls.classList.add('bsControls');
   const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
   const mic=btn(controls,Rec?'Iniciar dictado':'Dictado no disponible',()=>{
     if(speech){stopMic();a.classList.remove('recording');mic.textContent='Reanudar dictado';note.textContent='Pausado. Revisa el texto.';return}
     if(!confirm('¿Los participantes aceptan la transcripción mediante el navegador?'))return;
     try{
       const r=speech=new Rec();r.lang='es-PR';r.continuous=true;r.interimResults=false;
       r.onresult=e=>{
         if(r!==speech)return;
         for(let i=e.resultIndex;i<e.results.length;i++){
           if(!e.results[i].isFinal)continue;
           const text=(transcript.value+' '+e.results[i][0].transcript).trim();
           d.reviewed='';d.transcript=transcript.value=text.slice(0,12000);mark();
           if(text.length>=12000){stopMic();mic.textContent='Límite alcanzado';mic.disabled=true;note.textContent='Revisa y guarda el texto antes de seguir.';break}
         }
       };
       r.onend=()=>{if(r===speech){a.classList.remove('recording');speech=null;mic.textContent='Reanudar dictado';note.textContent='Dictado detenido. Revisa el texto.'}};
       r.onerror=()=>{if(r===speech)note.textContent='Revisa el permiso del micrófono o pega el texto.'};
       r.start();mic.textContent='Detener dictado';a.classList.add('recording');note.textContent='Escuchando · solo se conserva el texto al guardar.';
     }catch{speech=null;note.textContent='Pega el texto o prueba otro navegador.'}
   });
   mic.disabled=!Rec;
   btn(controls,'Analizar con Factory',()=>{
     if(!d.name?.trim()||![d.notes,d.transcript,d.flow0,d.flow1].some(x=>x?.trim())){note.textContent='Completa el nombre y las notas o transcripción.';return}
     if(!confirm('Se enviarán datos del caso, notas, referencias y respuestas a DeepSeek. Consume saldo y actualiza el borrador anterior. ¿Continuar?'))return;
     stopMic();mic.textContent='Reanudar dictado';note.textContent='Analizando la conversación…';
     guard(async valid=>{
       const dialogue=[d.dialogue,d.followup?.trim()&&'Respuesta: '+d.followup.trim()].filter(Boolean).join('\n');
       if(dialogue.length>12000)throw Error('Las aclaraciones exceden el límite de 12 000 caracteres.');
       const data=await call('/factory',{doc:{...d,dialogue,followup:''},approved:true});if(!valid())return;
       if(d.scope && d.scope===analysis()?.scope)d.scope='';
       d.dialogue=dialogue;d.followup='';
       d.analysis=JSON.stringify(data.analysis);d.reviewed='';dirty=true;page=1;render();
     }).finally(()=>{note.textContent='';});
   },'go');
   small(a,'Una consulta de IA bajo tu control. Puedes continuar manualmente sin usar saldo.');
 }
 function analysis(){try{return JSON.parse(d.analysis||'null')}catch{return null}}
 function findings(n,client=false){
   const v=analysis();if(!v||client&&d.reviewed!=='yes')return;
   const a=client?el(n,'article'):card(n,true);
   el(a,'div',client?'SÍNTESIS DE LA REUNIÓN':'FACTORY   /   BORRADOR PARA REVISAR','ey');
   if(!client && v.profiles?.at){
     const meta=el(a,'div',null,'bsTrace');
     el(meta,'span','05 Inteligencia empresarial');
     el(meta,'span','06 Arquitectura de soluciones');
     small(meta,'Una consulta completada · v'+v.profiles.version+' · '+new Date(v.profiles.at).toLocaleString('es-PR'));
   }
   el(a,'h3',v.summary);
   const grid=client?a:el(a,'div',null,'cols');
   for(const x of v.processes){
     const box=client?a:el(grid,'section',null,'bsFinding');
     el(box,'strong',x.name);
     if(client)p(box,[x.flow,x.pain,x.cite?'«'+x.cite+'»':'Sin cita literal verificada.',x.reason&&'Hipótesis · '+x.reason,x.action&&'Recomendación · '+x.action].filter(Boolean).join('\n'));
     else{
       p(box,x.pain||x.flow);
       if(x.action)p(box,x.action);
       const details=el(box,'details');el(details,'summary','Evidencia e hipótesis');
       p(details,[x.flow,x.cite?'«'+x.cite+'»':'Sin cita literal verificada.',x.reason&&'Hipótesis · '+x.reason].filter(Boolean).join('\n'));
     }
   }
   if(v.scope)p(a,'Piloto sugerido · '+v.scope);
   if(v.modules.length)small(a,'Módulos sugeridos · '+v.modules.join(' · '));
   if(client)return;
   const q=v.questions?.[0];
   el(a,'h3',q||'Sin preguntas adicionales');
   if(!q)small(a,'Puedes seguir al diagnóstico o corregir el borrador.');
   if(d.dialogue){
     const history=el(a,'details');el(history,'summary','Aclaraciones anteriores');
     p(history,d.dialogue);
   }
   const input=field(a,'followup',q?'Tu respuesta o corrección':'Corrección opcional','area');
   const feedback=small(a,'');feedback.setAttribute('role','status');
   btn(a,'Reanalizar con mi respuesta',()=>{
     const reply=input.value.trim();
     if(!reply){feedback.textContent='Escribe una respuesta o corrección para actualizar el análisis.';input.focus();return}
     const dialogue=[d.dialogue,q&&'Pregunta: '+q,'Respuesta: '+reply].filter(Boolean).join('\n');
     if(dialogue.length>12000){feedback.textContent='El historial supera 12 000 caracteres. Resume la respuesta antes de continuar.';return}
     if(!confirm('Se enviará el expediente actualizado a DeepSeek. Consume saldo. ¿Reanalizar?'))return;
     feedback.textContent='Actualizando el diagnóstico…';
     guard(async valid=>{
       try{
         const data=await call('/factory',{doc:{...d,dialogue,followup:''},approved:true});
         if(!valid())return;
         if(d.scope && d.scope===v.scope)d.scope='';
         d.dialogue=dialogue;d.followup='';d.reviewed='';
         d.analysis=JSON.stringify(data.analysis);dirty=true;page=1;render();
         status.textContent='Análisis actualizado · Guarda el caso para conservarlo.';
       }catch(e){feedback.textContent='No se actualizó. Conservamos tu respuesta. '+e.message;throw e}
     });
   },'go');
   const notice=el(a,'div',null,'bsNotice');notice.setAttribute('role','status');
   const r=row(a);
   const normal=t=>(t||'').trim().toLowerCase();
   function transfer(){
     let edits=0;
     const skipped=[];
     const reserved=new Set();
     const matches=v.processes.map(x=>[0,1].find(i=>normal(d['a'+i])===normal(x.name)));
     matches.forEach(i=>{if(i!=null)reserved.add(i)});
     function fill(k,value){if(value&&!d[k]?.trim()){d[k]=value;edits++}}
     v.processes.forEach((x,j)=>{
       let i=matches[j];
       if(i==null){
         i=[0,1].find(k=>!reserved.has(k)&&(!d['a'+k]?.trim()||/^Proceso [AB]$/.test(d['a'+k])||
           (d.name==='URUS'&&['De conversación a propuesta','De propuesta a primer cobro'].includes(d['a'+k])))&&
           !['flow','pain','freq','before','after','source','owner','risk','tools','example','books','quality'].some(field=>d[field+k]?.trim()));
         if(i==null){skipped.push(x.name);return}
         reserved.add(i);d['a'+i]=x.name;edits++;
       }
       fill('flow'+i,x.flow);fill('pain'+i,x.pain);
     });
     fill('scope',v.scope);
     if(edits)mark();
     notice.textContent=(edits?edits+' campos actualizados. Guarda el caso.':'No quedan campos compatibles por completar.')+
       (skipped.length?' Se respetaron procesos existentes. Sin asignar: '+skipped.join(', '):'');
     return skipped.length===0;
   }
   const apply=btn(r,'Aplicar a campos vacíos',transfer);
   const label=()=>d.reviewed==='yes'?'Retirar del informe':'Confirmar síntesis para el informe';
   const include=btn(r,label(),()=>{
     d.reviewed=d.reviewed==='yes'?'':'yes';mark();include.textContent=label();
     notice.textContent=d.reviewed?'Síntesis incluida. Guarda para conservarla.':'Síntesis retirada del informe.';
   });
   const proceed=btn(r,'Confirmar, guardar y ver diagnóstico →',()=>{
     if(!transfer()&&!confirm(notice.textContent+' ¿Guardar la síntesis con los procesos actuales?'))return;
     d.reviewed='yes';include.textContent=label();mark();save({next:2,notice});
   },'go');
   const sync=()=>{
     proceed.disabled=apply.disabled=include.disabled=!!input.value.trim();
     include.textContent=label();
     feedback.textContent=include.disabled?'Respuesta pendiente de analizar. Pulsa Reanalizar para actualizar el borrador.':'';
     notice.textContent=d.reviewed?'Síntesis incluida en el informe.':'Revisa el borrador antes de confirmar.';
   };
   input.addEventListener('input',sync);sync();
 }
 function quote(n){
   const box=card(n);el(box,'h3','Cotización de referencia');
   small(box,'Reglas de Factory en USD. Ajusta la cotización final según el alcance y tus costos. El ahorro nunca se fuerza para justificar un precio.');
   const cols=el(box,'div',null,'cols');
   field(cols,'modules','Cantidad de módulos','number');
   field(cols,'integrations','Integraciones activas','number');
   field(cols,'users','Usuarios','number');
   field(cols,'mobile','Aplicación móvil','text',['','Sí','No']);
   const line=p(box,'');
   function estimate(){
     const [m,c,u]=['modules','integrations','users'].map(num);
     if(![m,c,u].every(Number.isInteger)||m<1||u<1||!d.mobile){line.textContent='Completa los cuatro campos para calcular.';return}
     const price=Math.min(5000,1000+200*m+300*c+(d.mobile==='Sí'?500:0));
     const monthly=Math.min(800,300+50*Math.ceil(Math.max(0,u-10)/10)+100*c);
     line.textContent=usd(price)+' al iniciar · '+usd(monthly)+' al mes';
     return {price,monthly};
   }
   box.addEventListener('input',estimate);estimate();
   btn(box,'Usar esta cotización',()=>{
     const v=estimate();if(!v)return;
     if((d.price||d.monthly)&&!confirm('¿Sustituir tu cotización actual?'))return;
     d.price=String(v.price);d.monthly=String(v.monthly);dirty=true;render();
   });
 }
 function exportPdf(out){
   return guard(async valid=>{
     const rows=[...out.querySelectorAll('h2,h3,p,.ey,.metric,strong')].map(e=>({kind:e.tagName,text:e.textContent}));
     const data=await call('/report',{rows});if(!valid())return;
     const blob=new Blob([Uint8Array.from(atob(data.file),c=>c.charCodeAt(0))],{type:'application/pdf'});
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='URUS-Business-Scan.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
     status.textContent='PDF preparado. Revisa el documento antes de compartirlo.';
   });
 }

 function intake(n){
   const group=el(n,'div',null,'bsMeet');
   const a=card(group);el(a,'div','PERFIL DEL NEGOCIO','ey');
   const cols=el(a,'div',null,'cols');
   field(cols,'name','Empresa');field(cols,'sector','¿A qué se dedica?');
   field(cols,'municipality','Municipio o ciudad');field(cols,'website','Sitio web · opcional');field(a,'goal','¿Qué quiere mejorar?');
   const extra=el(a,'details');el(extra,'summary','Procesos y notas previas');
   field(extra,'a0','Primer proceso');field(extra,'a1','Segundo proceso');
   field(extra,'notes','Notas anonimizadas','area');
   meeting(group);
   const proceed=row(n);btn(proceed,analysis()?'Revisar análisis →':'Continuar con la entrevista →',()=>go(1),'go');
   small(proceed,'Puedes seguir sin IA y completar las respuestas a mano.');
   const b=el(n,'details',null,'card');el(b,'summary','Investigar la empresa y documentar fuentes');
   field(b,'query','Consulta opcional · si está vacía se usa empresa, municipio y web');
   small(b,'La búsqueda opcional envía la consulta pública a Tavily y puede consumir crédito. Verifica la identidad antes de usar una fuente.');
   const results=el(b,'div');
   btn(b,'Buscar fuentes públicas',()=>guard(async valid=>{
     const query=d.query?.trim()||[d.name,d.municipality,d.website].filter(Boolean).join(' ');
     if(!confirm('Enviar a Tavily para una búsqueda pública con crédito de búsqueda?\n'+query)){status.textContent='Búsqueda cancelada.';return}
     const r=await call('/research',{query});if(!valid())return;
     results.replaceChildren();status.textContent=r.items.length+' resultados sin verificar';
     for(const item of r.items){
       const line=card(results),link=el(line,'a',item.title||item.url);link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
       small(line,item.content);
       btn(line,'Registrar como referencia',()=>{
         if(refs.value.includes(item.url))return;
         const x=[refs.value,item.title+' · '+item.url+' · '+new Date().toISOString().slice(0,10)].filter(Boolean).join('\n');
         if(x.length>4000){status.textContent='Acorta las referencias antes de añadir otra.';return}
         d.reviewed='';d.refs=refs.value=x;mark();
       });
     }
   }));
   const refs=field(b,'refs','Referencias, documentos y enlaces revisados','area');
   field(b,'evidence','¿Qué confirman las fuentes y qué queda por comprobar?','area');

 }
 function factoryPanel(n){
   const v=analysis(),run=d.factoryRun;
   if(!run&&(!v||d.reviewed!=='yes'))return;
   const panel=card(n,true);
   el(panel,'div','URUS FACTORY   /   APLICACIÓN PRIVADA','ey');
   const title=el(panel,'h3',run?'Aplicación del expediente':'Del diagnóstico a tu aplicación');
   const note=small(panel,'');note.setAttribute('role','status');
   const controls=row(panel);
   function build(retry=false){
     if(!v||d.reviewed!=='yes')return;
     const scope=d.scope?.trim()||v.scope;
     const initial=['Empresa: '+val('name'),scope,
       ...v.processes.map(x=>x.name+' — '+x.action),
       'Módulos: '+v.modules.join(' · '),
       'Conecta los módulos con navegación y datos persistentes. Incluye estados vacíos, edición, seguimiento y confirmación humana. Sin envíos, pagos ni conexiones externas.'].join('\n');
     const brief=el(panel,'textarea');brief.value=initial;brief.rows=7;brief.maxLength=3500;
     brief.style.width='100%';brief.setAttribute('aria-label','Alcance para Factory');
     small(panel,'Revisa lo que recibirá Factory. Construir usa saldo de IA. Después podrás pedir cambios por chat y comparar la propuesta con la versión actual.');
     const actions=row(panel);
     btn(actions,retry?'Reintentar construcción':'Construir en Factory',()=>{
       if(dirty||!rev){note.textContent='Guarda el expediente antes de construir.';return}
       if(!brief.value.trim()||brief.value.length>3500){note.textContent='El encargo debe tener entre 1 y 3500 caracteres.';return}
       if(d.reviewed!=='yes'){note.textContent='Confirma la síntesis en Entrevista antes de construir.';return}
       if(!confirm('¿Crear la aplicación con Factory? Se enviará el encargo a DeepSeek y se consumirá saldo.'))return;
       note.textContent='Iniciando Factory…';
       guard(async valid=>{
         try{
           const result=await call('/'+key+'/build',{rev,brief:brief.value,approved:true,retry});
           if(!valid())return;
           d.factoryRun=result.run_id;rev=result.rev;render();
         }catch(e){note.textContent=e.message;throw e}
       });
     },'go');
   }
   if(!run){build();return}
   const path='platform.html?scan='+encodeURIComponent(key)+'#'+encodeURIComponent(run);
   const progress=el(panel,'div');
   async function poll(){
     if(!panel.isConnected||root.classList.contains('hide'))return;
     try{
       const data=await api('/run/'+encodeURIComponent(run));
       if(!panel.isConnected)return;
       if(!data.run)throw Error('No se pudo recuperar el encargo.');
       const x=data.run;
       progress.replaceChildren();
       for(const e of (x.events||[]).filter(e=>['step_start','step_done','qa_revision'].includes(e.type))){
         small(progress,e.type==='qa_revision'?'Control de calidad solicitó una revisión':(e.type==='step_start'?'Inicio · ':'Fin · ')+(e.agent||e.step));
       }
       if(x.result?.factory?.app&&['completed','completed_with_issues'].includes(x.status)){
         title.textContent=x.result.factory.app.title;
         note.textContent=x.status==='completed'?'Lista para revisar en Factory.':'Revisa las observaciones antes de usarla.';
         const link=el(controls,'a','Abrir chat y vista previa →','btn');link.href=path;
         return;
       }
       if(x.status==='failed'){note.textContent='La construcción falló. Revisa el historial antes de reintentar.';build(true);return}
       if(!['planning','running'].includes(x.status))throw Error('Consulta el estado en Historial de Factory.');
       note.textContent=x.status==='planning'?'Preparando equipo…':'Construyendo en Factory…';
       setTimeout(poll,4000);
     }catch(e){
       note.textContent=e.message;
       btn(controls,'Consultar estado',()=>{controls.replaceChildren();poll()});
     }
   }
   poll();
 }
 function diagnosis(n,report=false){
   if(report)findings(n,true);
   else{
     const intro=card(n,true);el(intro,'div','03   /   DIAGNÓSTICO','ey');
     el(intro,'h2','Diagnóstico de '+val('name'));
     const v=analysis();
     if(v)p(intro,v.summary);
     small(intro,(dirty?'Sin guardar':rev?'Guardado · versión '+rev:'Borrador')+' · '+(d.reviewed==='yes'?'Síntesis incluida en el informe':'Síntesis sin confirmar'));
     const nav=row(intro);
     btn(nav,'Volver a la entrevista',()=>go(1));btn(nav,'Preparar propuesta →',()=>go(3),'go');
   }
   if(!report)factoryPanel(n);
   el(n,'h3','¿Dónde conviene intervenir?');p(n,priority());
   if(!report){
     const compare=el(n,'div',null,'cols');
     for(const m of [metrics(0),metrics(1)]){
       const box=card(compare,ranking()===m.i);el(box,'strong',m.name);
       el(box,'div',m.delta==null?'Por medir':fmt(m.delta)+' h / mes','metric');
       small(box,m.delta==null?'Faltan tiempos o frecuencia.':m.measured?'Según piloto declarado':'Escenario por validar');
     }
   }
   for(const i of [0,1]){
     const m=metrics(i),a=el(n,'article',null,report?'':'card');
     el(a,'div','PROCESO 0'+(i+1),'ey');el(a,'h3',m.name);
     p(a,'Flujo · '+val('flow'+i)+'\nRecursos · '+val('tools'+i)+'\nFricción · '+val('pain'+i));
     if(d['example'+i])p(a,'Plantilla · '+d['example'+i]);
     if(d['books'+i])p(a,'Punto contable · '+d['books'+i]);
     p(a,'Responsable · '+val('owner'+i)+'\nRestricción · '+val('risk'+i));
     p(a,'Fuente · '+val('source'+i)+'\nMétodo · '+val('quality'+i));
     el(a,'div',m.delta==null?'Ahorro por medir':fmt(m.delta)+' h/mes','metric');
     p(a,'Carga actual · '+fmt(m.hours)+' h/mes. Valor del tiempo recuperado · '+usd(m.money));
     small(a,val('freq'+i)+' casos/mes × ('+val('before'+i)+' − '+val('after'+i)+') minutos ÷ 60. '+(m.measured?'Según piloto declarado.':'Escenario sin validación de piloto.')+(m.delta!==null&&m.delta<=0?' Sin ahorro positivo. Revisar el proceso.':''));
     p(a,'Intervención propuesta · '+recommend(i));
     if(!report)optionalData(a,i);
   }
   if(!report&&!d.factoryRun&&d.reviewed!=='yes')blueprint(n);

 }
 function chosen(){return d.choice==='A'?0:d.choice==='B'?1:null}
 function budget(n){
   const i=chosen(),cost=num('price'),monthly=num('monthly'),m=i==null?null:metrics(i);
   const net=m?.money!=null&&monthly!=null?m.money-monthly:null;
   p(n,'Proceso elegido · '+(i==null?'Por decidir':m.name)+'\nImplementación · '+usd(cost)+'    /    Servicio mensual · '+usd(monthly)+'\nValor de una hora · '+usd(num('rate')));
   p(n,'Valor neto mensual estimado · '+usd(net)+'\nRecuperación teórica · '+(net==null||cost==null?'Pendiente':net>0?fmt(cost/net)+' meses':'Sin recuperación con estas cifras'));
   small(n,'USD. El valor del tiempo liberado no garantiza ahorro en efectivo. El cálculo resta el servicio mensual y divide la inversión inicial entre el valor neto positivo.');
 }
 function proposal(n){
   quote(n);
   const a=card(n,true);el(a,'h3','Propuesta de implementación');p(a,priority());
   const choose=field(a,'choice','A · '+val('a0')+'   /   B · '+val('a1'),'text',['','A','B']);
   const action=el(a,'p');
   field(a,'scope','Alcance, límites y entregables','area');field(a,'due','Responsable y fecha de revisión del piloto');
   const cols=el(a,'div',null,'cols');
   for(const [k,l] of [['rate','Valor de una hora en USD'],['price','Precio de implementación en USD'],['monthly','Servicio mensual en USD']])field(cols,k,l,'number');
   const out=card(n);
   function update(){action.textContent=chosen()==null?'Selecciona un proceso para cotizar.':recommend(chosen());out.replaceChildren();budget(out)}
   a.addEventListener('input',update);choose.onchange=update;update();
   btn(n,'Preparar piloto',()=>go(4));btn(n,'Ver informe y PDF →',()=>go(5),'go');
 }
 function pilot(n){
   const measure=card(n,true);el(measure,'h3','Prueba de tres casos comparables');
   const sample=chosen();
   if(sample==null)small(measure,'Elige el proceso en Propuesta para registrar los tiempos.');
   else{
     p(measure,val('a'+sample)+' · Cronometra tres casos. Incluye la revisión y las correcciones.');
     for(let j=1;j<=3;j++){
       const cols=el(measure,'div',null,'cols');
       field(cols,'base'+sample+j,'Caso '+j+' · minutos antes','number');
       field(cols,'trial'+sample+j,'Caso '+j+' · minutos después','number');
     }
     field(measure,'check'+sample,'Fuente, fecha y control de calidad del piloto');
     const feedback=el(measure,'p');
     btn(measure,'Usar los promedios en el diagnóstico',()=>{
       const avg=prefix=>{
         const values=[1,2,3].map(j=>num(prefix+sample+j));
         return values.includes(null)?null:String(+(values.reduce((x,y)=>x+y,0)/3).toFixed(2));
       };
       const before=avg('base'),after=avg('trial'),source=d['check'+sample]?.trim();
       if(before==null||after==null||!source){feedback.textContent='Completa los seis tiempos y la fuente.';return}
       if(!confirm('¿Sustituir tiempos y fuente de este proceso por los promedios del piloto?'))return;
       Object.assign(d,{['before'+sample]:before,['after'+sample]:after,['source'+sample]:source,['quality'+sample]:'Piloto medido antes y después'});
       mark();page=2;render();
     });
   }
   if([d.a0,d.a1].some(name=>/protocol|plantilla/i.test(name))){
   const a=card(n,true);el(a,'h3','Piloto de protocolos');
   small(a,'Solo para preparar borradores. Usa una plantilla aprobada y anonimizada. El texto se procesa en esta pantalla y queda fuera del expediente.');
   const tpl=el(a,'textarea');tpl.placeholder='Pega una plantilla con {{empresa}}, {{fecha}} y {{responsable}}';tpl.style.width='100%';
   const inputs={};
   for(const k of ['empresa','fecha','responsable']){
     const l=el(a,'label',k);inputs[k]=el(l,'input');if(k==='fecha')inputs[k].type='date';
   }
   const result=el(a,'p');const r=row(a);
   function draft(){
     if(!tpl.value.trim()||!/{{(empresa|fecha|responsable)}}/.test(tpl.value))throw Error('Añade al menos un marcador a la plantilla.');
     const text=tpl.value.replace(/{{(empresa|fecha|responsable)}}/g,(all,k)=>inputs[k].value.trim()||all);
     if(/{{|}}/.test(text))throw Error('Faltan valores o quedan marcadores desconocidos.');
     return 'BORRADOR · Requiere revisión y aprobación del responsable\n\n'+text;
   }
   btn(r,'Ver borrador',()=>{try{result.textContent=draft()}catch(e){result.textContent=e.message}});
   btn(r,'Descargar TXT',()=>{try{download('Protocolo-borrador.txt',draft())}catch(e){result.textContent=e.message}});
   a.oninput=()=>{result.textContent=''};
   }
   if(d.factoryRun||d.reviewed==='yes'&&analysis()){factoryPanel(n);return}
   const b=card(n);el(b,'h3','Encargo para Factory');
   const i=chosen();
   if(i==null){p(b,'Elige A o B en Propuesta para preparar el encargo.');return}
   const approved=d.reviewed==='yes'?analysis():null;
   const scope=d.scope?.trim()||approved?.scope||'Pendiente de definir';
   const prompt='Crea una plataforma privada para el proceso «'+val('a'+i)+'». '+recommend(i)+' Alcance: '+scope+'. Incluye estados, responsable, revisión y registro del tiempo antes y después. Usa datos ficticios, sin información personal, sin envíos externos ni operaciones financieras.';
   const brief=el(b,'textarea');brief.value=prompt;brief.style.width='100%';brief.setAttribute('aria-label','Encargo editable para Factory');
   small(b,'Revisa el texto. Abrir Factory prepara el formulario. La construcción requiere que pulses el botón de crear.');
   btn(b,'Preparar en Factory',()=>guard(async valid=>{if(dirty)throw Error('Guarda el caso antes de abrir Factory.');await factory(brief.value,valid);status.textContent='Encargo preparado.'}));
 }
 function report(n){
   const r=row(n);r.classList.add('ui');
   btn(r,'Descargar PDF',()=>exportPdf(out),'go');
   btn(r,'Imprimir / Guardar PDF',()=>window.print());
   btn(r,'Vista previa del informe',()=>{
     const modal=document.createElement('dialog');modal.className='bsPresentation';
     const exit=btn(modal,'Cerrar presentación',()=>modal.close(),'go');
     modal.append(out.cloneNode(true));modal.lastChild.removeAttribute('id');
     root.append(modal);modal.onclose=()=>modal.remove();modal.showModal();exit.focus();
   });
   btn(r,'Descargar informe',()=>download('URUS-Business-Scan.txt',out.innerText));
   if(window.speechSynthesis)btn(r,'Escuchar resumen',()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(val('name')+'. '+priority()+' '+(chosen()==null?'':recommend(chosen())));u.lang='es-PR';speechSynthesis.speak(u)});
   const out=el(n,'section');out.id='bsReport';
   el(out,'div','URUS    /    BUSINESS SCAN     ·    '+new Date().toLocaleDateString('es-PR',{timeZone:'America/Puerto_Rico'}),'ey');
   el(out,'h2',val('name'));p(out,val('sector'));p(out,'Objetivo · '+val('goal'));
   small(out,'Informe de diagnóstico · '+(dirty?'Borrador sin guardar.':'Versión '+rev+'.'));
   p(out,'Referencias · '+val('refs')+'\nEvidencia y límites · '+val('evidence'));
   diagnosis(out,true);
   if(chosen()!=null)blueprint(out);
   const b=el(out,'article');el(b,'h3','Propuesta para revisión');budget(b);
   if(chosen()!=null)p(b,recommend(chosen()));
   p(b,'Alcance · '+val('scope')+'\nResponsable y fecha · '+val('due'));
   p(b,'Próximo paso · Comparar tres casos similares antes y después, registrar tiempos de revisión y corregir errores antes de ampliar el piloto.');
 }
 function go(i){page=i;render()}
 function hero(n){
   const wrap=el(n,'div',null,'bsCover');
   const copy=el(wrap,'div',null,'bsCopy');
   el(copy,'div','URUS    /    BUSINESS SCAN','ey');
   const h=el(copy,'h2','¿Dónde pierde tiempo ');
   el(h,'em','tu empresa?');
   p(copy,'Cuéntame cómo resolviste tu último encargo. Vamos a identificar qué se repite, cuánto tiempo te cuesta y qué puedes delegar.');
   const r=row(copy);
   btn(r,'Comenzar una reunión  →',()=>fresh(false),'go');
   btn(r,'Ver ejemplo',()=>present(true),'ghost');
   small(copy,'Al terminar recibirás un diagnóstico, una prioridad y una propuesta en PDF.');
   const visual=el(wrap,'div',null,'bsArt');visual.setAttribute('aria-hidden','true');
   const NS='http://www.w3.org/2000/svg';
   const draw=(tag,attrs,parent)=>{const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);parent.append(node);return node};
   const svg=draw('svg',{viewBox:'0 0 500 500',width:'100%',height:'100%'},visual);
   const g=draw('g',{transform:'translate(250 250) rotate(-22)'},svg);
   for(let j=0;j<64;j++){
     const t=j/63;
     let path='';
     for(let i=0;i<=144;i++){
       const a=i*Math.PI/72;
       const rad=56+145*t+Math.sin(3*a+4*t)*22+Math.cos(5*a-3*t)*12;
       const x=Math.cos(a)*rad+Math.sin(t*5)*22,y=Math.sin(a)*rad*.86+Math.cos(t*6)*18;
       path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
     }
     draw('path',{d:path+'Z',fill:'none',stroke:j===31?'#ffe3a1':'#72f8d2','stroke-width':j===31?2:1,opacity:j===31?1:.16+.46*Math.pow(Math.sin(t*6),2)},g);
   }
   draw('circle',{r:225,fill:'none',stroke:'#dac08b','stroke-dasharray':'1 8'},g);
   draw('circle',{cx:225,r:4,fill:'#ffe2a3'},g);
   draw('circle',{cx:0,cy:0,r:6,fill:'#ffe2a3'},g);
   const foot=el(n,'div',null,'bsRoad');
   for(const [num,title,detail] of [['01','Tu operación','Reconstruimos un caso real.'],['02','Tu plataforma','Diseñamos los módulos que necesita tu equipo.'],['03','Tu propuesta','Recibes alcance, inversión y próximos pasos.']]){
     const box=el(foot,'div');el(box,'span',num,'ey');el(box,'h3',title);small(box,detail);
   }
 }
 function present(demo=false){
   const modal=document.createElement('dialog');modal.className='bsPresentation';
   const top=row(modal);el(top,'div',demo?'URUS   /   EJEMPLO FICTICIO':'URUS   /   BUSINESS SCAN','ey');
   btn(top,'Cerrar presentación',()=>modal.close());
   const body=el(modal,'div',null,'bsSlides');
   const nav=row(modal);
   let slide=0;
   const back=btn(nav,'← Anterior',()=>{slide--;paint()});
   const counter=el(nav,'small');
   const next=btn(nav,'Siguiente →',()=>{if(slide===2)modal.close();else{slide++;paint()}},'go');
   function paint(){
     body.replaceChildren();modal.scrollTop=0;counter.textContent=(slide+1)+' / 3';back.disabled=!slide;
     next.textContent=slide===2?'Terminar':'Siguiente →';
     const i=demo?0:chosen()??ranking()??0;
     const m=metrics(i);
     const a=analysis();
     el(body,'div',demo?'TALLER NORTE  ·  SIMULACIÓN':val('name'),'ey');
     if(slide===0){
       el(body,'h2',demo?'Cada cotización empieza desde cero.':d.reviewed==='yes'&&a?a.summary:val('goal')==='Pendiente'?'Así funciona hoy tu operación.':val('goal'));
       const cols=el(body,'div',null,'cols');
       for(const j of [0,1]){
         const box=card(cols);
         el(box,'strong',demo?['Cotizaciones','Seguimiento'][j]:val('a'+j));
         p(box,demo?['El dueño busca precios y copia datos entre documentos.','Los pedidos quedan repartidos entre mensajes y correos.'][j]:val('pain'+j));
         small(box,demo?'Fuente · caso simulado':'Fuente · '+val('source'+j));
       }
     }else if(slide===1){
       el(body,'h2',demo?'¿Y si cada cotización tomara 15 minutos?':'¿Cuánto tiempo podrías recuperar?');
       if(!demo&&chosen()==null&&ranking()==null){
         for(const item of [metrics(0),metrics(1)]){
           const line=card(body);el(line,'strong',item.name);p(line,item.delta==null?'Faltan tiempos o frecuencia.':fmt(item.delta)+' h / mes · escenario por validar');
         }
         small(body,priority());return;
       }
       const box=card(body,true);
       el(box,'div',demo?'12 h / mes':m.delta==null?'Falta medir':fmt(m.delta)+' h / mes','metric');
       p(box,demo?'24 cotizaciones al mes × 30 minutos recuperados ÷ 60':m.name+' · '+val('freq'+i)+' casos al mes · '+val('before'+i)+' min antes · '+val('after'+i)+' min después');
       small(box,demo?'Ejemplo ilustrativo de 45 a 15 minutos. No es un resultado medido.':m.measured?'Según piloto declarado.':'Escenario sujeto a validación. El tiempo liberado no equivale necesariamente a efectivo.');
       if(!demo)p(body,priority());
     }else{
       el(body,'h2',demo?'Una sola ficha para cotizar y dar seguimiento.':chosen()==null?'Acordemos qué medir primero.':val('a'+i));
       p(body,demo?'Probar una plantilla con tres solicitudes, revisar los importes con el dueño y comparar tiempos antes de continuar.':chosen()==null?'Selecciona tres casos comparables y registra tiempos, errores y revisiones.':d.scope||recommend(i));
       if(!demo&&chosen()!=null){
         const box=card(body);p(box,'Implementación · '+usd(num('price'))+'     /     Servicio mensual · '+usd(num('monthly')));
         small(box,'Próxima revisión · '+val('due'));
       }
       el(body,'strong','¿Qué caso real podemos revisar juntos para comprobarlo?');
     }
   }
   root.append(modal);modal.onclose=()=>modal.remove();paint();modal.showModal();next.focus();
 }
 function zero(){
   if(dirty){status.textContent='Guarda el caso antes de abrir el piloto.';return}
   stopMic();root.replaceChildren();
   const top=row(root);
   btn(top,'← Business Scan',render);
   el(top,'div','USO INTERNO   /   CLIENTE CERO','ey');
   status=el(root,'div','');status.setAttribute('role','status');
   const intro=card(root,true);
   el(intro,'div','01   /   BUSINESS SCAN','ey');
   el(intro,'h2','Josuán, empieza por URUS');
   p(intro,'Cuéntame cómo pasas de una conversación a una propuesta y al primer cobro. ¿Dónde se detuvo el último caso?');
   small(intro,'Abre un expediente nuevo. Puedes dictar o escribir. Solo se consulta a la IA cuando confirmas el análisis.');
   const start=row(intro);
   btn(start,'Iniciar mi entrevista',()=>{
     key=crypto.randomUUID();rev=0;page=0;
     d={name:'URUS',sector:'Tecnología para empresas e instituciones',goal:'Conseguir el primer piloto de pago',a0:'De conversación a propuesta',a1:'De propuesta a primer cobro'};
     dirty=true;render();
     const input=root.querySelector('[data-field="transcript"]');
     input?.focus();input?.scrollIntoView?.({block:'center'});
   },'go');
   const previous=files.find(f=>f.name==='URUS');
   if(previous)btn(start,'Retomar expediente URUS',()=>openFile(previous.id));
   const template=card(root);
   el(template,'div','02   /   PLANTILLA OPCIONAL · SIN IA','ey');
   el(template,'h2','Del primer contacto al primer cobro');
   p(template,'Ejemplo de seguimiento comercial con Santiago. Esta aplicación predefinida funciona de forma independiente de la entrevista.');
   small(template,'Ejemplo inicial basado en lo que compartiste. No hay ahorros, reunión ni venta confirmados.');
   const cols=el(root,'div',null,'cols');
   for(const [title,desc] of [['Dirección diaria','Ver una acción prioritaria, marcar avances y mantener pendientes entre sesiones.'],['Reunión guiada','Recoger el problema, la información que falta para cotizar y el próximo compromiso.'],['Cierre comercial','Registrar el estado, los cobros declarados y los diez últimos cierres diarios.']]){
     const box=card(cols);el(box,'h3',title);p(box,desc);
   }
   const b=card(root);el(b,'h3','Cómo comprobar que funciona');
   p(b,'Marca una acción, escribe un compromiso de prueba y guarda. Vuelve a entrar en Factory y confirma que ambos siguen ahí.');
   small(b,'Plantilla interna de Factory sin consumo de IA. Usa la sesión privada de Brain. No envía mensajes, no procesa pagos y no da acceso a clientes.');
   const actions=row(b);
   btn(actions,'Aprobar y crear o abrir mi piloto',()=>guard(async valid=>{
     const x=await call('/client-zero',{approve:'urus-operator-v1'});if(!valid())return;
     status.textContent=x.created?'Aplicación creada.':'Recuperando tu aplicación.';
     location.assign('platform.html#'+encodeURIComponent(x.id));
   }),'go');
   const main=root.closest('main');if(main)main.scrollTop=0;
 }
 function blueprint(n){
   const i=chosen(),selected=i==null?ranking():i;
   const b=card(n,true);el(b,'div','URUS FACTORY   /   DISEÑO PROPUESTO','ey');
   el(b,'h3',selected==null?'Tu plataforma · alcance por definir':'Tu plataforma · '+val('a'+selected));
   if(selected==null){p(b,'Elige qué proceso atender en Propuesta para ver el diseño.');return}
   if(i===null)small(b,'Vista preliminar según el tiempo estimado. Falta confirmar la elección.');
   const name=val('a'+selected);
   const steps=/protocol|plantilla/i.test(name)?['Biblioteca de plantillas aprobadas','Preparación de borradores','Revisión y versiones']:
     /contab|factura|recibo/i.test(name)?['Registro de comprobantes','Control de documentos pendientes','Resumen para el contable']:['Registro de solicitudes','Tareas y responsables','Revisión de resultados'];
   const cols=el(b,'div',null,'cols');
   steps.forEach((t,j)=>{const x=card(cols);el(x,'small','0'+(j+1));el(x,'p',t)});
   p(b,d.scope||recommend(selected));small(b,'Diseño preliminar para validar. Las conexiones externas y el acceso de terceros se cotizan y verifican aparte.');
 }
 function render(){
   stopMic();
   root.replaceChildren();
   const head=el(root,'div',null,'ui');const nav=row(head);nav.classList.add('bsNav');
   btn(nav,'← Brain',()=>document.getElementById('start').click());
   el(nav,'div','URUS   /   BUSINESS SCAN','ey');
   if(key)btn(nav,'Presentar al cliente',()=>present(),'go');
   const menu=el(head,'details',null,'bsMenu');el(menu,'summary','Mis expedientes');
   const bar=row(menu);btn(bar,'URUS · Cliente cero',zero);
   if(key&&d.factoryRun&&page!==2)btn(nav,'Mi aplicación en Factory',()=>go(2));
   btn(bar,'Caso Santiago',()=>{
     const old=files.find(f=>f.santiago==='yes'||f.name==='Santiago · hogar de adultos mayores');
     if(d.santiago==='yes'){page=0;render()}else if(old)openFile(old.id);else fresh(true);
   },'go');
   btn(bar,'Nuevo caso',()=>fresh(false));
   const picker=el(bar,'select');picker.setAttribute('aria-label','Expedientes guardados');picker.add(new Option('Abrir expediente',''));
   files.forEach(f=>picker.add(new Option(f.name+' · v'+f.rev,f.id)));
   picker.onchange=()=>{if(picker.value)openFile(picker.value);picker.value=''};
   status=el(head,'div',dirty?'Cambios sin guardar':rev?'Guardado · versión '+rev:'');status.setAttribute('role','status');
   if(!key){
     hero(head);btn(head,'URUS · Cliente cero  →',zero);
     return;
   }
   const actions=row(menu);btn(nav,'Guardar caso',save,'go');btn(actions,'Descargar notas privadas',()=>download('URUS-notas.json',JSON.stringify(d,null,2)));
   if(rev>1){
     const history=el(actions,'select');history.setAttribute('aria-label','Recuperar versión');
     history.add(new Option('Versiones anteriores',''));
     for(let j=rev-1;j>=Math.max(1,rev-30);j--)history.add(new Option('Recuperar v'+j,String(j)));
     history.onchange=()=>{if(history.value)openFile(key,Number(history.value))};
   }
   el(head,'h2',val('name'),'bsTitle');
   const tabs=row(head);tabs.classList.add('bsTabs');titles.forEach((t,i)=>btn(tabs,(i+1)+' · '+t,()=>{page=i;render()},i===page?'sel':''));
   const body=el(root,'div');
   [intake,interview,diagnosis,proposal,pilot,report][page](body);
   if(page!==5)body.className='ui';
   const main=root.closest('main');if(main)main.scrollTop=0;
 }
 function reset(){stopMic();session++;key='';rev=0;dirty=false;busy=false;files=[];d={};root.inert=false;root.replaceChildren()}
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 return {reset,openCase(id){
   enter();render();
   guard(async valid=>{
     const [list,x]=await Promise.all([call(''),call('/'+id)]);
     if(!valid())return;
     files=list.items;key=id;d=x.doc;rev=x.rev;dirty=false;page=2;render();
   });
 },open(){
   enter();if(root.children.length&&key){if(d.factoryRun&&[2,4].includes(page))render();return}
   render();guard(async valid=>{const list=await call('');if(valid()){files=list.items;render()}});
 }};
};
