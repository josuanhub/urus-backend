'use strict';
window.installScan=function(api,enter,factory){
 const root=document.getElementById('scan');
 let d={},key='',rev=0,page=0,idx=0,dirty=false,busy=false,session=0,files=[],status;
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
   i.oninput=()=>{if(type==='number'&&(+i.value<0||+i.value>100000000))i.value='';d[k]=i.value;mark()};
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
 function save(){return guard(async valid=>{
   const x=await call('',{id:key,rev,doc:d});if(!valid())return;
   rev=x.rev;dirty=false;files=[{id:key,name:d.name,rev,santiago:d.santiago},...files.filter(f=>f.id!==key)];render();
 })}
 function change(){return !dirty||confirm('¿Descartar los cambios sin guardar?')}
 function fresh(santiago){
   if(!change())return;
   key=crypto.randomUUID();rev=0;idx=0;page=0;
   d=santiago?{santiago:'yes',name:'Santiago · hogar de adultos mayores',sector:'Cuidado de adultos mayores y preparación de protocolos para otros hogares',goal:'Reducir tiempo administrativo sin perder la revisión del responsable.',a0:'Preparación de protocolos',a1:'Contabilidad',notes:'Relato inicial de Josuán, pendiente de validar con Santiago. Busca plantillas y adapta protocolos para otros hogares. También quiere dedicar menos tiempo a la contabilidad. Ya utiliza ChatGPT y Gmail.'}:{name:'Nuevo diagnóstico',a0:'Proceso A',a1:'Proceso B'};
   dirty=true;render();
 }
 function openFile(id,v){
   if(!change())return;
   guard(async valid=>{const x=await call('/'+id+(v?'?rev='+v:''));if(!valid())return;
     key=id;d=x.doc;rev=v?rev:x.rev;dirty=!!v;page=0;idx=0;render();
     if(v)status.textContent='Versión '+v+' recuperada. Guarda para crear una revisión nueva.';
   });
 }
 const qs=[
   ['flow','Cuéntame el último caso, desde que llegó la solicitud hasta que terminaste.','area'],
   ['tools','¿Qué herramientas, personas o archivos intervinieron?','area'],
   ['pain','¿En qué paso perdiste tiempo o repetiste trabajo?','area'],
   ['example','¿Qué plantilla buscas y qué partes cambian en cada entrega?','area'],
   ['books','¿Qué consume más tiempo al preparar la contabilidad?','text',['','Ordenar recibos','Transcribir datos','Conciliar movimientos','Preparar informes','Otro']],
   ['owner','¿Quién comprueba el resultado antes de usarlo o enviarlo?'],
   ['freq','¿Cuántos casos hiciste el último mes?','number'],
   ['before','¿Cuántos minutos de trabajo activo tomó cada caso?','number'],
   ['after','¿Cuántos minutos quedarían por caso, incluyendo revisión? Déjalo vacío si aún no lo sabes.','number'],
   ['source','¿En qué te basas? Anota la fuente y la fecha, sin datos personales.','area'],
   ['quality','¿Cómo obtuviste los tiempos?','text',['','Estimación del dueño','Registro del proceso actual','Piloto medido antes y después']],
   ['risk','¿Qué condición impide automatizar este paso sin revisión?','area']
 ];
 function questions(){
   return [0,1].flatMap(i=>qs.filter(([k])=>k==='example'?/protocol|plantilla/i.test(d['a'+i]):k==='books'?/contab|factura|recibo/i.test(d['a'+i]):true).map(([k,...rest])=>[i,k+i,...rest]));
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
   if(/protocol|plantilla/i.test(n))return 'Organizar plantillas aprobadas por versión, recoger los datos variables y generar un borrador para revisión del responsable.';
   if(/contab|factura|recibo/i.test(n))return 'Ordenar comprobantes, marcar documentos incompletos y preparar un resumen para el contable. Mantener aprobación humana antes de registrar movimientos.';
   return 'Centralizar solicitudes, asignar responsable y registrar tiempos, estados y excepciones antes de automatizar.';
 }
 function priority(){
   const i=ranking();
   return i==null?'Sin ganador cuantificado. Valida fuentes y tiempos de ambos procesos. Ante un empate, compara riesgos y esfuerzo.':'Mayor recuperación de tiempo estimada · '+val('a'+i)+'. Confirma costo, riesgo y viabilidad antes de decidir.';
 }
 function interview(n){
   const list=questions();idx=Math.min(idx,list.length-1);
   const [i,k,q,type,opts]=list[idx];
   const box=card(n,true);el(box,'div',val('a'+i)+' · '+(idx+1)+' / '+list.length,'ey');
   const bar=el(box,'progress');bar.max=list.length;
   const count=el(box,'small');
   const update=()=>{bar.value=list.filter(a=>d[a[1]]?.trim()).length;count.textContent=bar.value+' respuestas · '+(bar.max-bar.value)+' pendientes'};
   update();el(box,'h3',q);
   const input=field(box,k,'Respuesta',type,opts);input.addEventListener('input',update);
   const r=row(box);
   btn(r,'Atrás',()=>{idx--;render()}).disabled=!idx;
   btn(r,idx===list.length-1?'Ver diagnóstico':'Siguiente',()=>{if(idx===list.length-1)page=2;else idx++;render()},'go');
   btn(r,'Ir a la primera pendiente',()=>{let j=list.findIndex(a=>!d[a[1]]?.trim());if(j<0)page=2;else idx=j;render()});
   if(window.speechSynthesis)btn(r,'Escuchar pregunta',()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q);u.lang='es-PR';speechSynthesis.speak(u)});
   small(box,'Puedes saltar cualquier pregunta. Los campos vacíos se conservan como pendientes.');
   const pick=row(n);[0,1].forEach(j=>btn(pick,val('a'+j),()=>{idx=list.findIndex(x=>x[0]===j);render()},i===j?'sel':''));
 }
 function intake(n){
   const a=card(n,true);el(a,'div','01   /   CONTEXTO EMPRESARIAL','ey');
   const cols=el(a,'div',null,'cols');
   field(cols,'name','Nombre del caso');field(cols,'sector','Actividad y servicios');field(cols,'a0','Primer proceso');field(cols,'a1','Segundo proceso');
   field(a,'goal','Objetivo de la intervención');field(a,'notes','Conversación inicial o notas anonimizadas','area');
   const b=card(n);el(b,'h3','Investigación y evidencia');
   field(b,'query','Nombre público, web o municipio');
   small(b,'La búsqueda opcional envía únicamente el campo anterior a Tavily y puede consumir crédito. Verifica la identidad antes de usar una fuente.');
   const results=el(b,'div');
   btn(b,'Buscar fuentes públicas',()=>guard(async valid=>{
     const r=await call('/research',{query:d.query});if(!valid())return;
     results.replaceChildren();status.textContent=r.items.length+' resultados sin verificar';
     for(const item of r.items){
       const line=card(results),link=el(line,'a',item.title||item.url);link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
       small(line,item.content);
       btn(line,'Registrar como referencia',()=>{
         if(refs.value.includes(item.url))return;
         const x=[refs.value,item.title+' · '+item.url+' · '+new Date().toISOString().slice(0,10)].filter(Boolean).join('\n');
         if(x.length>4000){status.textContent='Acorta las referencias antes de añadir otra.';return}
         d.refs=refs.value=x;mark();
       });
     }
   }));
   const refs=field(b,'refs','Referencias, documentos y enlaces revisados','area');
   field(b,'evidence','¿Qué confirman las fuentes y qué queda por comprobar?','area');
   const panel=card(n);
   el(panel,'h3','Diagnóstico conversacional');
   small(panel,'Al solicitar análisis enviarás al proveedor de IA la actividad, objetivo, notas, resumen de evidencia y conversación. Usa información anonimizada. Puede consumir crédito.');
   if(d.conversation)p(panel,d.conversation);
   if(d.hypothesis)p(panel,d.hypothesis);
   field(panel,'answer','Cuéntame qué ocurre o responde la última pregunta','area');
   btn(panel,'Analizar y preguntar',()=>guard(async valid=>{
     const {sector,goal,notes,evidence,conversation,answer}=d;
     const {draft:x}=await call('/assist',{sector,goal,notes,evidence,conversation,answer});
     if(!valid())return;
     d.conversation=[conversation,answer?.trim()?'Empresa · '+answer.trim():'','URUS · '+x.question].filter(Boolean).join('\n');
     d.hypothesis=['Borrador pendiente de validar','Dato aportado · '+x.quote,'Posible fricción · '+x.pain,'Automatización · '+x.automation,'Medición · '+x.measure].join('\n');
     d.answer='';render();mark();
   }),'go');
   btn(n,'Iniciar entrevista',()=>{page=1;render()},'go');
 }
 function diagnosis(n,report=false){
   if(!report&&d.hypothesis)p(n,d.hypothesis);
   el(n,'h3','Mapa y prioridades');p(n,priority());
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
     if(!report){
       field(a,'focus'+i,'Tarea que concentra el tiempo');
       field(a,'focusMinutes'+i,'Minutos de esa tarea por caso','number');
     }
     if(!report)field(a,'approvedPlan'+i,'Automatización revisada para el informe','area');
     p(a,'Intervención propuesta · '+(d['approvedPlan'+i]?.trim()||recommend(i)));
     const pending=questions().filter(x=>x[0]===i&&!d[x[1]]?.trim());
     if(pending.length)small(a,'Siguiente pregunta · '+pending[0][2]);
     if(!report)btn(a,'Revisar respuestas',()=>{idx=questions().findIndex(x=>x[0]===i);page=1;render()});
   }
   if(!report)btn(n,'Preparar propuesta',()=>{page=3;render()},'go');
 }
 function chosen(){return d.choice==='A'?0:d.choice==='B'?1:null}
 function budget(n){
   const i=chosen(),cost=num('price'),monthly=num('monthly'),m=i==null?null:metrics(i);
   const net=m?.money!=null&&monthly!=null?m.money-monthly:null;
   p(n,'Proceso elegido · '+(i==null?'Por decidir':m.name)+'\nImplementación · '+usd(cost)+'    /    Servicio mensual · '+usd(monthly)+'\nValor de una hora · '+usd(num('rate')));
   p(n,'Valor neto mensual estimado · '+usd(net)+'\nRecuperación si se aprovecha el 100 % · '+(net==null||cost==null?'Pendiente':net>0?fmt(cost/net)+' meses':'Sin recuperación con estas cifras'));
   small(n,'USD. El valor del tiempo liberado no garantiza ahorro en efectivo. El cálculo resta el servicio mensual y divide la inversión inicial entre el valor neto positivo.');
 }
 function proposal(n){
   const map=card(n);
   el(map,'h3','Mapa de la operación elegida');
   small(map,'Una etapa por línea. Incluye el responsable y marca el punto de espera.');
   field(map,'currentMap','Cómo funciona hoy','area');
   field(map,'targetMap','Cómo funcionaría con controles','area');
   field(map,'decisionRule','Cuándo detener y escalar');
   field(map,'successRule','Criterio medible para continuar');

   const a=card(n,true);el(a,'h3','Propuesta de implementación');p(a,priority());
   const choose=field(a,'choice','A · '+val('a0')+'   /   B · '+val('a1'),'text',['','A','B']);
   const action=el(a,'p');
   field(a,'scope','Alcance, límites y entregables','area');field(a,'due','Responsable y fecha de revisión del piloto');
   el(a,'h3','Presupuesto privado · solo para el fundador');
   const cols=el(a,'div',null,'cols');
   for(const [k,l] of [['rate','Valor de una hora en USD'],['price','Precio de implementación en USD'],['monthly','Servicio mensual en USD']])field(cols,k,l,'number');
   const out=card(n);
   function update(){action.textContent=chosen()==null?'Selecciona un proceso para cotizar.':recommend(chosen());out.replaceChildren();budget(out)}
   a.addEventListener('input',update);choose.onchange=update;update();
   btn(n,'Preparar piloto',()=>{page=4;render()},'go');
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
   const b=card(n);el(b,'h3','Encargo para Factory');
   const i=chosen();
   if(i==null){p(b,'Elige A o B en Propuesta para preparar el encargo.');return}
   const prompt='Crea una plataforma privada para '+val('a'+i)+'. '+recommend(i)+' Alcance: '+val('scope')+'. Incluye estados, responsable, revisión y registro del tiempo antes y después. Usa datos ficticios, sin datos de residentes, sin envíos externos ni operaciones financieras.';
   const brief=el(b,'textarea');brief.value=prompt;brief.style.width='100%';brief.setAttribute('aria-label','Encargo editable para Factory');
   small(b,'Revisa el texto. Abrir Factory prepara el formulario. La construcción requiere que pulses el botón de crear.');
   btn(b,'Preparar en Factory',()=>guard(async valid=>{if(dirty)throw Error('Guarda el caso antes de abrir Factory.');await factory(brief.value,valid);status.textContent='Encargo preparado.'}));
 }
 function executive(out){
   const i=chosen()??ranking(),m=i==null?null:metrics(i);
   const line=(s,label,value)=>{
     const r=el(s,'div',null,'ledger');el(r,'span',label);el(r,'strong',value);
   };
   let economicsBlock;
   const full=d.businessMap&&d.opportunities&&d.strategy;
   const sheet=()=>{
     const s=el(out,'section',null,'sheet');
     el(s,'header','◉  URUS Enterprise   /   '+val('name'));
     return s;
   };
   const a=sheet(),now=sheet(),risk=sheet(),b=sheet(),future=sheet(),pilot=sheet();
   const pages=[a,now,risk,b,future,pilot];
   const number=j=>String(j+1).padStart(2,'0');
   if(full){
     const map=JSON.parse(d.businessMap),options=JSON.parse(d.opportunities);
     const {economics,privateSpace,plan,review}=JSON.parse(d.strategy);
     const extra=Array.from({length:6},sheet);
     const [profile,journey,insights,choices,space,roadmap]=extra;
     const labels={public:'Evidencia pública',declared:'Declaración',hypothesis:'Hipótesis',unknown:'Por investigar'};
     const area=(page,key,title)=>{
       const x=map[key];
       el(page,'div',title+' · '+labels[x.status],'scanLabel');
       p(page,x.insight);
       if(x.quote)small(page,(x.source||'Entrevista')+' «'+x.quote+'»');
       small(page,'Verificar · '+x.verify);
     };
     const heading=(page,section,title)=>{el(page,'h3',section);el(page,'h2',title)};
     heading(profile,'02   Radiografía empresarial','Cómo genera valor');
     area(profile,'company','Empresa y mercado');area(profile,'model','Modelo de negocio');
     heading(journey,'03   Recorrido del cliente','De la captación a la entrega');
     area(journey,'sales','Relación comercial');area(journey,'operations','Operación y excepciones');
     heading(insights,'06   Dirección y capacidad','Dónde intervenir');
     area(insights,'strategy','Oportunidad estratégica');area(insights,'automation','Trabajo delegable');
     heading(choices,'07   Alternativas','Prioridades por validar');
     for(const [j,x] of options.entries()){
       el(choices,'div',number(j)+'   '+x.title,'scanLabel');
       p(choices,x.basis+' '+x.action);
       small(choices,'Beneficio esperado · '+x.benefit);
       small(choices,'Prueba · '+x.test+'  /  Descartar si · '+x.stop);
     }
     heading(space,'10   URUS Enterprise','Espacio privado de la empresa');
     small(space,'Propuesta sobre una plataforma multiempresa. Requiere autorización, permisos y aislamiento verificado antes de conectar datos.');
     area(space,'knowledge','Conocimiento del negocio');
     for(const [label,key] of [['Pregunta de dirección','use'],['Fuentes a autorizar','sources'],['Acceso por función','permissions'],['Flujo propuesto','integration'],['Cuándo basta algo más sencillo','alternative']])line(space,label,privateSpace[key]);
     heading(roadmap,'12   Hoja de ruta','Decisiones a 30, 60 y 90 días');
     for(const day of [30,60,90])el(roadmap,'div','Día '+day+' · '+plan['day'+day],'step');
     el(roadmap,'div','Revisión de LYRA · '+review,'decision');
     small(roadmap,'Cada etapa exige una decisión del responsable. El diagnóstico no crea conexiones ni aprueba inversiones.');
     pages.splice(0,6,a,profile,journey,now,risk,insights,choices,b,future,space,pilot,roadmap);
     out.append(...pages);
     economicsBlock=()=>{area(b,'finance','Capacidad y coste');
       for(const [label,key] of [['Base','baseline'],['Cálculo','formula'],['Escenario conservador','conservative'],['Escenario favorable','favorable'],['Umbral para invertir','breakEven']])line(b,label,economics[key]);
     };
   }
   pages.forEach((page,j)=>{
     page.insertBefore(el(page,'div','BUSINESS SCAN     /     '+number(j)+'   —   '+String(pages.length).padStart(2,'0'),'folio'),page.children[1]);
   });
   function flow(page,k){
     const items=(d[k]||'').split('\n').map(x=>x.trim()).filter(Boolean);
     if(!items.length){p(page,'Pendiente de validar con el equipo.');return}
     items.forEach((t,j)=>{
       const node=el(page,'div',null,'step');
       el(node,'b',String(j+1).padStart(2,'0'));el(node,'span',t.replace(/^\d{1,2}[.)]\s+/,''));
     });
   }
   const annual=m?.money!=null?m.money*12:null;
   const rate=num('rate');
   const mins=num('focusMinutes'+i),base=num('before'+i);
   const valid=m&&m.hours!=null&&base>0&&mins!=null&&mins<=base&&d['focus'+i]?.trim();
   const team=teamData();
   el(a,'h3','01   Resumen ejecutivo');
   el(a,'h2',val('name'));
   if(d.location)small(a,d.location);
   if(team){
     el(a,'div','ORIÓN   /   RECOMENDACIÓN PARA REVISIÓN HUMANA','scanLabel');
     small(a,'Equipo consultado · '+team.participants.map(x=>x.id).join(' + ')+' · Revisión de evidencia por LYRA');
     small(a,d.refs?'Fuentes seleccionadas y entrevista · validar la identidad antes de actuar':'Solo entrevista · sin verificación externa');

   }else if(d.notes)small(a,'Borrador de entrevista · sin revisión de especialistas');
   el(a,'div',valid?fmt(mins*num('freq'+i)/60)+' h al mes en '+val('focus'+i):m?m.name:'Prioridad por determinar','scanLead');
   p(a,val('sector')+' · '+val('goal'));
   p(a,m?val('pain'+i):priority());
   small(a,(dirty?'Borrador':'Versión '+rev)+' · '+new Date().toLocaleDateString('es-PR',{timeZone:'America/Puerto_Rico'}));
   if(m&&m.hours!=null){
     line(a,'Operación prioritaria',m.name);
     line(a,'Dedicación actual al mes',fmt(m.hours)+' h');
     line(a,'Tiempo recuperable estimado',fmt(m.delta)+' h/mes');
     line(a,'Valor potencial mensual',usd(m.money));
     small(a,'Estimación basada en los datos declarados. Validar con tiempos reales y contrastar el resultado del piloto.');
   }
   el(now,'h3',(full?'04':'02')+'   Mapa operativo actual');el(now,'h2',team?'Recorrido y puntos por confirmar':m?.name||'Proceso pendiente');
   flow(now,'currentMap');
   if(team){
     el(now,'div','LYRA · Límites de la evidencia','scanLabel');p(now,team.caution);
   }
   if(m)line(now,'Responsable',val('owner'+i));
   el(risk,'h3',(full?'05':'03')+'   Diagnóstico operacional');
   el(risk,'h2',valid?val('focus'+i):'Evidencia y riesgos');
   if(m)p(risk,val('risk'+i));
   if(valid){
     const pct=mins/base*100;
     const bar=el(risk,'div',null,'ratio');el(bar,'div').style.width=pct+'%';
     line(risk,val('focus'+i),fmt(mins)+' min · '+fmt(pct)+' %');
     line(risk,'Resto del proceso',fmt(base-mins)+' min');
   }
   for(const j of [0,1]){
     const v=metrics(j);
     if(j!==i&&v.hours==null&&!d['pain'+j])continue;
     if(!team||v.hours!=null||j!==i)line(risk,v.name,v.hours==null?'Por medir':fmt(v.hours)+' h/mes');
     if(j!==i)p(risk,val('pain'+j));
     small(risk,'Fuente · '+val('source'+j)+' / '+val('quality'+j));
   }
   p(risk,'Evidencia y límites · '+val('evidence'));
   if(d.refs)p(risk,d.refs);
   el(a,'div',m?'Decisión propuesta · '+(d['approvedPlan'+i]?.trim()||recommend(i)):'Documentar tiempos y elegir un proceso en Propuesta.','decision');
   el(b,'h3',(full?'08':'04')+'   Impacto económico');
   el(b,'h2',annual==null?'Cómo medir el impacto':usd(annual)+' de capacidad anual estimada');
   if(m){
     if(!team)p(b,m.name);
     if(num('freq'+i)!=null)line(b,'Casos al mes',fmt(num('freq'+i)));
     if(base!=null)line(b,'Minutos actuales por caso',fmt(base));
     const after=num('after'+i);
     if(base>0&&after!=null){
       const peak=Math.max(base,after);
       for(const [label,value] of [['Actual',base],['Piloto · '+(m.measured?'declarado':'estimación'),after]]){
         line(b,label,fmt(value)+' min por caso');
         const bar=el(b,'div',null,'ratio');el(bar,'div').style.width=(100*value/peak)+'%';
       }
     }
     if(m.delta!=null)line(b,'Cambio estimado en horas al mes',fmt(m.delta));
     if(m.money!=null)line(b,'Valor mensual del tiempo',usd(m.money));
   }
   if(full)economicsBlock();
   if(team){
     const contributions=full?pages[5]:b;
     el(contributions,'div','Aportes de los especialistas','scanLabel');
     p(b,val('successRule'));
     for(const agent of team.participants){
       const f=team.findings.find(x=>x.id===agent.id);
       const block=el(contributions,'div',null,'scanAdvice');
       el(block,'strong',agent.id+' · '+agent.role);
       p(block,f?f.proposal:'LYRA dejó esta propuesta fuera de la síntesis.');
     }
   }else p(b,val('successRule'));
   if(annual==null)p(b,'Todavía no hay datos suficientes para expresar el impacto en dinero. Registra tiempo, volumen y errores en una muestra y compara con el piloto.');
   small(b,'El tiempo recuperado solo reduce gastos si se evita un desembolso. No se han supuesto ahorros ni ventas.');
   el(future,'h3',(full?'09':'05')+'   Automatización y gobernanza');
   el(future,'h2','Operación propuesta');
   flow(future,'targetMap');
   if(m)p(future,d['approvedPlan'+i]?.trim()||recommend(i));
   el(future,'div','Regla de bloqueo · '+val('decisionRule'),'decision');
   small(future,'Diseño propuesto. Registrar la fuente, la versión, el responsable, la decisión y el resultado de cada caso.');
   el(pilot,'h3',(full?'11':'06')+'   Plan piloto');
   el(pilot,'h2','Prueba propuesta');
   p(pilot,val('scope'));
   line(pilot,'Revisión',val('due'));
   if(m)line(pilot,'Responsable',val('owner'+i));
   p(pilot,'Usar únicamente los casos autorizados para el piloto. Registrar tiempos, errores y decisiones. Detener la prueba si se omite una aprobación.');
   el(pilot,'div',team?'Antes de ampliar · Revisar la medición de la sección '+(full?'08':'04')+' y registrar la decisión del responsable.':'Criterio de éxito · '+val('successRule'),'decision');
   small(pilot,'Propuesta sujeta a autorización. Este informe no activa automatizaciones ni envía datos a clientes.');
 }
 function furniture(){
   if(!change())return;
   key=crypto.randomUUID();rev=0;idx=0;page=5;dirty=true;
   d={name:'Muebles Horizonte · Caso ficticio',sector:'Venta de muebles y entregas',goal:'Responder en la primera visita con un precio y una fecha confiables.',a0:'Cotizaciones de sala y comedor',choice:'A',freq0:'500',before0:'20',after0:'8',rate:'25',monthly:'750',price:'4000',focus0:'Confirmar precio y disponibilidad',focusMinutes0:'14',pain0:'El vendedor espera dos confirmaciones mientras el cliente está en la tienda. La lista de precios y el inventario se consultan por separado.',source0:'Escenario ficticio, sin medición de campo',quality0:'Estimación',risk0:'Un precio vencido reduce el margen. Una fecha sin inventario confirmado puede obligar a reprogramar la entrega.',owner0:'Gerencia de ventas',approvedPlan0:'Preparar un borrador con precio vigente y existencia confirmada. Reservar la autorización final al encargado.',evidence:'Las cifras son supuestos. Contrastar con cotizaciones fechadas, registros de almacén y costos laborales. No se ha cuantificado pérdida de ventas.',scope:'Una tienda y una familia de muebles. Probar con copias anonimizadas, sin modificar inventario ni enviar cotizaciones.',due:'Día 7 del piloto propuesto',currentMap:'Cliente · Elige modelo y acabado\nVentas · Localiza la referencia en el catálogo\nEspera · Gerencia confirma la tarifa vigente\nEspera · Almacén confirma disponibilidad y fecha\nVentas · Prepara y revisa la cotización',targetMap:'Ventas · Registra modelo y acabado\nURUS · Contrasta referencia, tarifa y existencia\nExcepciones · Detiene discrepancias y avisa al encargado\nGerencia · Aprueba o rechaza el borrador\nVentas · Registra el resultado y el tiempo',decisionRule:'Si hay dos precios o falta confirmación del almacén, detener el borrador y solicitar revisión.',successRule:'Ampliar a diez casos si los tres primeros pasan el control. Meta de 8 minutos de promedio, cero precios incorrectos y todas las aprobaciones registradas.'};
   render();
 }
 function example(){
   if(!change())return;
   key=crypto.randomUUID();rev=0;idx=0;page=5;dirty=true;
   d={name:'Ejemplo ficticio · Taller Norte',sector:'Servicios comerciales',goal:'Reducir retrasos en cotizaciones',a0:'Cotizaciones',a1:'Archivo de facturas',choice:'A',freq0:'120',before0:'20',after0:'8',rate:'25',monthly:'150',price:'900',focus0:'Buscar tarifas',focusMinutes0:'19',pain0:'El equipo consulta tres listas. El encargado detectó cuatro precios desactualizados antes del envío.',source0:'Supuestos ficticios para demostración',risk0:'El encargado aprueba precios antes del envío.',owner0:'Ventas',approvedPlan0:'Consultar la lista vigente y preparar el borrador para revisión.',freq1:'40',before1:'10',after1:'7',source1:'Supuestos ficticios',evidence:'Entrevista simulada. Sin pérdida de ventas confirmada. Validar volumen, tiempos y costos.',scope:'Borradores de cotización sin envío automático.',due:'Ventas · revisión tras tres casos'};
   render();
 }
 function teamData(){
   try{
     const t=JSON.parse(d.teamReview);
     if(Array.isArray(t.participants)&&Array.isArray(t.findings)&&typeof t.caution==='string'&&
        t.participants.every(x=>x&&typeof x.id==='string'&&typeof x.role==='string')&&
        t.findings.every(x=>x&&typeof x.proposal==='string'))return t;
   }catch{}
   return null;
 }
 function pdfPages(out){
   return Array.from(out.children,page=>Array.from(page.children)
     .filter(x=>!x.matches('header,.folio'))
     .map(x=>{
       if(x.matches('.ratio'))return {kind:'ratio',text:'',percent:parseFloat(x.firstChild.style.width)};
       const kind=x.matches('h2')?'title':x.matches('h3,.scanLabel')?'label':
         x.matches('.step')?'step':x.matches('.ledger')?'ledger':x.matches('.decision')?'decision':
         x.matches('.scanAdvice')?'advice':x.matches('.muted')?'note':'text';
       const text=x.children.length&&['step','ledger','advice'].includes(kind)?
         Array.from(x.children,c=>c.textContent).join('   ·   '):x.textContent;
       return {kind,text};
     }));
 }
 function report(n){
   const team=teamData();
   const r=row(n);r.classList.add('ui','reportActions');
   const savePdf=btn(r,'Descargar PDF',async()=>{
     savePdf.disabled=true;savePdf.textContent='Preparando PDF…';notice.textContent='';
     try{
       const result=await call('/pdf',{name:val('name'),pages:pdfPages(out)});
       const bytes=Uint8Array.from(atob(result.pdf),c=>c.charCodeAt(0));
       if(String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')throw Error();
       const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
       const link=el(r,'a');link.href=url;link.download='URUS-Business-Scan-'+val('name').replace(/[^a-z0-9áéíóúñ]+/gi,'-')+'.pdf';
       link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
     }catch{notice.textContent='No se pudo descargar el PDF. Usa Imprimir y selecciona Guardar como PDF.'}
     finally{savePdf.disabled=false;savePdf.textContent='Descargar PDF'}
   },'go');
   btn(r,'Imprimir',()=>window.print());
   btn(r,'Presentar',async()=>{try{await out.requestFullscreen()}catch{notice.textContent='Usa la vista de impresión para presentar.'}});
   const notice=el(n,'div',null,'ui');notice.setAttribute('role','status');
   if(team){
     const banner=el(n,'details',null,'ui scanTeam');
     el(banner,'summary','Equipo de Orión · '+team.participants.map(x=>x.id).join(' + ')+' · LYRA');
     const grid=el(banner,'div',null,'scanGrid');
     for(const agent of team.participants){
       const f=team.findings.find(x=>x.id===agent.id);
       const box=el(grid,'div',null,'scanCheck');
       el(box,'strong',agent.id+' · '+agent.role);
       p(box,f?f.proposal:'Propuesta excluida en la revisión de evidencia.');
       if(f)small(box,'Fragmento citado · «'+f.quote+'»');
     }
     const audit=el(grid,'div',null,'scanCheck');
     el(audit,'strong','LYRA · Qué falta comprobar');p(audit,team.caution);
     if(d.orionTrace)small(banner,d.orionTrace);
   }
   btn(r,'Texto',()=>download('URUS-Business-Scan.txt',out.innerText));
   if(window.speechSynthesis)btn(r,'Escuchar resumen',()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(val('name')+'. '+priority()+' '+(chosen()==null?'':recommend(chosen())));u.lang='es-PR';speechSynthesis.speak(u)});
   const out=el(n,'section');out.id='bsReport';
   executive(out);
 }
 let stopAudio=()=>{};
 function audioControls(stage,response,question,summary,progress){
   const bar=row(stage),say=window.speechSynthesis;
   const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
   let rec=null,utter=null;
   const mic=btn(bar,'🎙 Hablar',()=>{
     if(rec){rec.stop();return}
     stopAudio();
     if(!Rec){progress('Dictado no disponible aquí. Usa el micrófono del teclado o prueba Chrome.');return}
     const before=response.value.trim();
     try{
       const r=rec=new Rec();r.lang='es-PR';r.interimResults=true;r.continuous=true;
       r.onresult=e=>{
         if(rec!==r)return;
         const text=[before,...Array.from(e.results,x=>x[0].transcript.trim())].filter(Boolean).join(' ');
         response.value=text.slice(0,response.maxLength);
         if(text.length>=response.maxLength){progress('Llegaste al límite. Revisa tu respuesta.');r.stop()}
       };
       r.onerror=e=>{
         if(rec!==r)return;
         progress(e.error==='not-allowed'?'Permite el micrófono en el navegador o escribe tu respuesta.':'Dictado interrumpido. Revisa el texto o usa el teclado.');
       };
       r.onend=()=>{
         if(rec!==r)return;
         rec=null;mic.textContent='🎙 Hablar';response.readOnly=false;
         if(status.textContent==='Escuchando…')progress('Revisa tu respuesta antes de continuar.');
       };
       r.start();response.readOnly=true;mic.textContent='■ Terminar dictado';progress('Escuchando…');
     }catch{rec=null;progress('No se pudo iniciar el micrófono. Puedes escribir.')}
   });
   function speak(text){
     stopAudio();
     if(!say||!window.SpeechSynthesisUtterance){progress('Lectura de voz no disponible en este navegador.');return}
     const u=utter=new SpeechSynthesisUtterance(text);
     u.lang='es-PR';
     const v=say.getVoices?.().find(v=>/^es[-_]/i.test(v.lang));
     if(v){u.voice=v;u.lang=v.lang}
     u.onerror=()=>{if(utter===u)progress('No se pudo reproducir la voz. Revisa el audio del dispositivo.')};
     u.onend=()=>{if(utter===u)utter=null};
     say.speak(u);
   }
   btn(bar,'Escuchar pregunta',()=>speak(question));
   btn(bar,'Escuchar análisis',()=>speak(summary));
   btn(bar,'Detener voz',()=>{stopAudio();progress('')});
   stopAudio=()=>{
     if(utter){utter=null;say.cancel()}
     if(rec){const r=rec;rec=null;r.abort();mic.textContent='🎙 Hablar';response.readOnly=false}
   };
   small(stage,'El dictado puede usar servicios de voz externos. Revisa el texto antes de enviarlo. Evita información sensible.');
   return ()=>!!rec;
 }

 let desk=false,sky,client=false;
 function landing(){
   const main=el(root,'section',null,'sw');
   if(!sky){
     sky=el(main,'div',null,'sky');
     const canvas=el(sky,'canvas'),toggle=btn(sky,'Ⅱ',()=>{});
     toggle.setAttribute('aria-label','Pausar rotación');
     window.mountUrusPlanet?.(sky,canvas,toggle);
   }else main.append(sky);
   const pane=el(main,'div',null,'swpane'),stage=el(pane,'div');
   status=el(pane,'p','','swstatus');status.setAttribute('role','status');
   const progress=t=>{status.textContent=t};
   const title=(step,t)=>{stage.replaceChildren();progress('');el(stage,'div','URUS WORLD    /    '+step,'ey');el(stage,'h2',t)};
   let domain='',chosen=new Set(),partial=false;let asked=[];let name='',location='',web='',sources=[],evidence='',conversation='',refs='',draft;
   function input(n,label,placeholder,max=120,area=false){
     const wrap=el(n,'label',label),i=el(wrap,area?'textarea':'input');
     i.placeholder=placeholder;i.maxLength=max;i.required=true;return i
   }
   function start(){
     title('01   EMPRESA','Conozcamos tu negocio');
     p(stage,'Investigamos tu empresa y conversamos contigo para descubrir qué mejorar, automatizar o crear desde cero.');
     const form=el(stage,'form');
     const who=input(form,'Nombre del negocio','Nombre comercial'),where=input(form,'Ubicación','Ciudad y país',100),site=input(form,'Sitio web · opcional','empresa.com',76);
     who.value=name;where.value=location;site.value=web;site.required=false;
     small(form,'Usamos datos públicos para buscar en internet. Las fuentes elegidas y tus respuestas se analizarán con IA. Omite información sensible.');
     el(form,'button','Investigar empresa   →','go').type='submit';
     form.onsubmit=e=>{e.preventDefault();guard(async valid=>{
       name=who.value.trim();location=where.value.trim();web=site.value.trim();
       if(!name||!location)throw Error('Indica nombre y ubicación.');
       domain='';
       if(web){
         try{
           const u=new URL(/^https?:\/\//i.test(web)?web:'https://'+web);
           if(!u.hostname.includes('.')||u.username||u.password||u.hostname.length>76)throw Error();
           domain=u.hostname;
         }catch{throw Error('Revisa el sitio web. Puedes dejarlo vacío.')}
       }
       progress('Investigando la empresa, sus servicios y reglas de operación…');
       const r=await call('/research',{deep:true,broad:true,name,location,domain,query:[name,location,domain].filter(Boolean).join(' ')});
       if(!valid())return;
       partial=!!r.partial;chosen=new Set();sources=r.items.filter(x=>URL.canParse(x.url)&&/^https?:\/\//i.test(x.url)&&x.url.length<=500&&typeof x.content==='string'&&x.content.trim()).slice(0,10);
       if(!sources.length){
         title('02   INVESTIGACIÓN','Falta confirmar el negocio');
         p(stage,'Tras '+r.attempts+' consultas no encontré una fuente que permita identificar '+name+' en '+location+'. Comprueba el nombre comercial, el municipio o el dominio oficial.');
         btn(stage,'Precisar la búsqueda',start,'go');
         btn(stage,'Continuar solo con mi relato',()=>guard(interview),'swlink');
         return;
       }
       review();
     })};
     btn(stage,'Abrir expedientes y herramientas',()=>{desk=true;render()},'swlink');
   }
   function interview(valid){
     refs='';chosen=new Set();asked=[];
     evidence='Sin fuentes seleccionadas. Solo entrevista, sin verificación externa.';
     return ask(valid,'',false);
   }
   function review(keep=chosen){
     stopAudio();asked=[];
     title('02   INVESTIGACIÓN','¿Es esta tu empresa?');
     p(stage,name+' · '+location+' — Selecciona solo las fuentes que corresponden al negocio.');
     small(stage,'Contrasta la oferta y las reglas con la experiencia del cliente. Elige hasta cinco fuentes. Una reseña por sí sola no confirma un problema.');
     if(partial)small(stage,'Investigación parcial. Una búsqueda no aportó resultados. Puedes ampliar las fuentes.');
     btn(stage,'Conversar sin usar estas fuentes',()=>guard(interview),'swlink');
     const checks=sources.map(item=>{
       const box=el(stage,'div',null,'swsource'),l=el(box,'label'),c=el(l,'input');c.type='checkbox';c.checked=keep.has(item.url);
       if(item.topic)small(box,item.topic+(item.site?' · dominio indicado':'')+(item.matched?'':' · comprobar identidad'));
       el(l,'span',(item.title||item.url).slice(0,100));
       small(box,item.content.slice(0,210));
       if(item.content.length>210){const more=el(box,'details');el(more,'summary','Ver extracto completo');p(more,item.content)}
       const a=el(box,'a',new URL(item.url).hostname+' ↗');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';
       return c;
     });
     btn(stage,'Confirmar y conversar   →',()=>guard(async valid=>{
       const selected=sources.filter((x,j)=>checks[j].checked);
       if(selected.length>5)throw Error('Elige las cinco fuentes más útiles como máximo.');
       if(!selected.length)throw Error('Selecciona al menos una fuente o corrige la búsqueda.');
       chosen=new Set(selected.map(x=>x.url));
       evidence=selected.map((x,j)=>'['+(j+1)+'] '+(x.title||'').slice(0,100)+' '+x.content.slice(0,920)).join('\n');
       refs=selected.map((x,j)=>'['+(j+1)+'] '+x.url).join('\n');
       await ask(valid,'',false);
     }),'go');
     const deeper=el(stage,'details');
     el(deeper,'summary','Profundizar la investigación');
     const focus=input(deeper,'Tema que quieres investigar','Ej. pedidos, reservas, reseñas o servicios',90);
     small(deeper,'Consulta pública adicional. Puede consumir crédito. Conserva hasta cinco fuentes para el informe.');
     btn(deeper,'Buscar más fuentes',()=>guard(async valid=>{
       if(!focus.value.trim())throw Error('Escribe un tema de investigación.');
       const keep=new Set(sources.filter((x,j)=>checks[j].checked).map(x=>x.url));
       const r=await call('/research',{deep:true,name,location,domain,focus:focus.value.trim(),query:[name,focus.value.trim(),location].join(' ').slice(0,300)});
       if(!valid())return;
       const seen=new Set(sources.map(x=>x.url)),count=sources.length;
       for(const x of r.items){
         if(sources.length>=15||seen.has(x.url)||!URL.canParse(x.url)||!/^https?:[/][/]/i.test(x.url)||x.url.length>500||typeof x.content!=='string'||!x.content.trim())continue;
         sources.push(x);seen.add(x.url);
       }
       if(count===sources.length)throw Error('Sin fuentes adicionales. Prueba otro tema o continúa con las seleccionadas.');
       review(keep);progress('Fuentes nuevas · '+(sources.length-count));
     }));
     btn(stage,'Corregir búsqueda',start,'swlink');
   }
   function checkpoint(){
     title('04   REVISIÓN','¿Entendimos bien tu caso?');
     small(stage,name+' · '+location+' · '+(refs?'Fuentes seleccionadas, pendientes de contraste':'Sin verificación externa'));
     for(const [label,k] of [['Actividad y oferta','sector'],['Objetivo','goal'],['Situación interpretada','currentMap'],['Riesgo por validar','risk0'],['Quién decide','owner0'],['Cómo medirlo','successRule']]){
       const block=el(stage,'div',null,'scanCheck');
       el(block,'strong',label);p(block,draft[k]||'Por confirmar');
     }
     small(stage,'Esta lectura es provisional. Confirma la situación actual y distingue lo que ya ocurre de lo que quieres crear.');
     const history=el(stage,'details');el(history,'summary','Ver entrevista');p(history,conversation);
     const room=11000-conversation.length-40;
     const correction=room>0?input(stage,'¿Qué falta o qué interpretamos mal?','Añade un ejemplo o corrige la interpretación…',Math.min(3000,room),true):null;
     if(correction)correction.required=false;
     const close=(orion,more=false)=>guard(async valid=>{
       const note=correction?.value.trim();
       if(more&&!note)throw Error('Añade una corrección o un ejemplo para profundizar.');
       const next=conversation+(note?'\nEmpresa · Aclaración: '+note:'');
       if(!note&&!orion)return deliver();
       await ask(valid,next,!more,orion);
     });
     if(correction)btn(stage,'Revisar con mis aclaraciones',()=>close(false,true),'swlink');
     p(stage,'Orión selecciona hasta dos especialistas según tu caso. LYRA contrasta sus propuestas con la evidencia. Tú decides qué hacer.');
     btn(stage,'Generar informe con Orión',()=>close(true),'go');
     small(stage,'Informe integral · 12 secciones. De 6 a 9 consultas de IA, hasta 18 intentos con respaldo. No ejecuta cambios.');
     btn(stage,'Solo borrador sin especialistas',()=>close(false),'swlink');
   }
   async function ask(valid,next,finish,orion=false,reviewNow=false){
     const first=!next;
     const adaptive=!first&&!finish&&!reviewNow&&asked.length<9&&next.length<9600;
     progress(first?'Contrastando las fuentes…':orion?'Análisis de Orión solicitado · esperando la revisión de evidencia…':'Revisando tu respuesta y los datos pendientes…');
     const r=first&&!refs?{draft:{summary:'No hay fuentes confirmadas para '+name+' en '+location+'. Trabajaremos con lo que declares.'}}:await call('/world',{name,location,evidence,conversation:next,finish:!first,adaptive,asked,orion,integral:orion});
     if(!valid())return;
     conversation=next;draft=r.draft;
     if(finish)return deliver();
     if(!first&&(!adaptive||!draft.gap||asked.includes(draft.gap)||!draft.question))return checkpoint();
     if(!first)asked.push(draft.gap);
     title('03   CONVERSACIÓN',name);
     small(stage,first?'Conversación libre · '+location:'Aclaración '+asked.length+' de hasta 9 · '+draft.gap);
     small(stage,'Entrevista → Revisar el caso → Elegir análisis con Orión');
     const summary=first?draft.summary:draft.goal;
     p(stage,summary);
     if(first&&refs){const detail=el(stage,'details');el(detail,'summary','Fuentes de esta lectura');p(detail,refs)}
     if(conversation){const history=el(stage,'details');el(history,'summary','Ver conversación');p(history,conversation)}
     const prompt=first?'Cuéntame cómo funciona tu negocio y qué te gustaría mejorar o crear desde cero. Puedes hablar de cualquier área.':draft.question;
     const response=input(stage,prompt,'Cuéntamelo a tu manera…',Math.min(6500,10950-conversation.length-prompt.length),true);
     const listening=audioControls(stage,response,prompt,summary,progress);
     const help=el(stage,'details');
     el(help,'summary','¿Qué puedo responder?');
     p(help,first?'Ejemplo · Quiero organizar la contabilidad. Hoy recibo facturas en papel y por correo. Quiero reunirlas y revisarlas antes de pasarlas al contador.':'Puedes explicar un caso reciente o decir que no conoces ese dato.');
     small(stage,'Puedes terminar después de tu primera respuesta. Si algún dato falta, te indicaremos cómo medirlo.');
     const reply=reviewNow=>guard(async valid=>{
       if(listening())throw Error('Termina el dictado y revisa el texto.');
       stopAudio();
       const answer=response.value.trim();
       if(!answer&&reviewNow&&conversation)return checkpoint();
       if(!answer)throw Error('Cuéntame qué quieres resolver o crear.');
       const next=conversation+'\nURUS · '+prompt+'\nEmpresa · '+answer;
       await ask(valid,next,false,false,reviewNow);
     });
     btn(stage,'Responder y continuar',()=>reply(false),'go');
     btn(stage,'Revisar ahora con lo disponible',()=>reply(true),'swlink');
     if(first&&sources.length)btn(stage,'Revisar fuentes',()=>review(),'swlink');
     if(first)btn(stage,'Corregir nombre o añadir sitio web',start,'swlink');
     dirty=true;
   }
   function deliver(){
     stopAudio();
     const {question,gap,...doc}=draft;
     d={...doc,name,location,query:[name,location,web].join(' ').trim(),refs,notes:conversation,source0:(refs?'Entrevista y fuentes seleccionadas · ':'Solo entrevista · ')+new Date().toISOString().slice(0,10),quality0:'Declaración por validar',choice:'A'};
     key=crypto.randomUUID();idx=0;rev=0;dirty=true;page=5;client=true;render();
   }
   start();
 }

 function render(){
   root.replaceChildren();
   if(client){
     const body=el(root,'div');
     report(body);
     const tools=el(body,'div',null,'ui');

     btn(tools,'Nuevo diagnóstico',()=>{if(change()){client=false;key='';d={};dirty=false;desk=false;render()}});
     btn(tools,'Volver a Brain · gestión privada',()=>{client=false;render()});
     const shell=root.closest('main');if(shell)shell.scrollTop=0;
     root.scrollIntoView({block:'start',behavior:'instant'});
     return;
   }
   if(!key&&!desk){landing();return}
   const head=el(root,'div',null,'ui');el(head,'div','URUS   /   BUSINESS BLUEPRINT','ey');
   el(head,'h2','Business Scan');
   const bar=row(head);
   btn(bar,'URUS World',()=>{if(change()){key='';d={};dirty=false;desk=false;render()}});
   btn(bar,'Caso Santiago',()=>{
     const old=files.find(f=>f.santiago==='yes'||f.name==='Santiago · hogar de adultos mayores');
     if(d.santiago==='yes'){page=0;render()}else if(old)openFile(old.id);else fresh(true);
   },'go');
   btn(bar,'Demo · Mueblería',furniture,'go');btn(bar,'Demo · Taller',example);
   btn(bar,'Nuevo caso',()=>fresh(false));
   const picker=el(bar,'select');picker.setAttribute('aria-label','Expedientes guardados');picker.add(new Option('Abrir expediente',''));
   files.forEach(f=>picker.add(new Option(f.name+' · v'+f.rev,f.id)));
   picker.onchange=()=>{if(picker.value)openFile(picker.value);picker.value=''};
   status=el(head,'div',dirty?'Cambios sin guardar':rev?'Guardado · versión '+rev:'');status.setAttribute('role','status');
   if(!key){
     const start=card(head,true);el(start,'h3','¿Qué proceso depende demasiado del dueño?');
     p(start,'Abre el caso de Santiago para comparar protocolos y contabilidad, calcular el valor del tiempo y preparar una propuesta.');
     small(start,'Trabaja con datos de operación. Excluye datos de residentes, cuentas bancarias, contraseñas e información clínica.');
     return;
   }
   const actions=row(head);btn(actions,'Guardar caso',save,'go');btn(actions,'Descargar notas privadas',()=>download('URUS-notas.json',JSON.stringify(d,null,2)));
   if(rev>1){
     const history=el(actions,'select');history.setAttribute('aria-label','Recuperar versión');
     history.add(new Option('Versiones anteriores',''));
     for(let j=rev-1;j>=Math.max(1,rev-30);j--)history.add(new Option('Recuperar v'+j,String(j)));
     history.onchange=()=>{if(history.value)openFile(key,Number(history.value))};
   }
   small(head,val('name')+' · Solo datos operativos anonimizados. Guarda antes de salir.');
   const tabs=row(head);titles.forEach((t,i)=>btn(tabs,(i+1)+' · '+t,()=>{page=i;render()},i===page?'sel':''));
   const body=el(root,'div');
   [intake,interview,diagnosis,proposal,pilot,report][page](body);
   if(page!==5)body.className='ui';
   const main=root.closest('main');if(main)main.scrollTop=0;
 }
 function reset(){client=false;stopAudio();desk=false;session++;key='';rev=0;dirty=false;busy=false;files=[];d={};root.inert=false;root.replaceChildren()}
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 return {reset,open(){
   enter();if(root.children.length)return;
   render();guard(async valid=>{const list=await call('');if(valid()){files=list.items;if(desk)render();else status.textContent=''}});
 }};
};
