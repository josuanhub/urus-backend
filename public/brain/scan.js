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
   p(n,'Valor neto mensual estimado · '+usd(net)+'\nRecuperación teórica · '+(net==null||cost==null?'Pendiente':net>0?fmt(cost/net)+' meses':'Sin recuperación con estas cifras'));
   small(n,'USD. El valor del tiempo liberado no garantiza ahorro en efectivo. El cálculo resta el servicio mensual y divide la inversión inicial entre el valor neto positivo.');
 }
 function proposal(n){
   const a=card(n,true);el(a,'h3','Propuesta de implementación');p(a,priority());
   const choose=field(a,'choice','A · '+val('a0')+'   /   B · '+val('a1'),'text',['','A','B']);
   const action=el(a,'p');
   field(a,'scope','Alcance, límites y entregables','area');field(a,'due','Responsable y fecha de revisión del piloto');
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
   const i=chosen()??ranking(),box=card(out,true);
   el(box,'div','RESUMEN EJECUTIVO','ey');
   if(i==null){p(box,'Selecciona un proceso en Propuesta o compara dos procesos con tiempos documentados.');return}
   const m=metrics(i),fee=num('monthly'),cost=num('price');
   const annual=chosen()!=null&&fee!=null&&cost!=null&&m.money!=null?12*(m.money-fee)-cost:null;
   el(box,'h3',m.name);
   p(box,'Problema observado · '+val('pain'+i));
   const grid=el(box,'div',null,'summaryGrid');
   for(const [label,value] of [['Horas liberadas al mes',fmt(m.delta)],['Valor mensual del tiempo',usd(m.money)],['Balance estimado del primer año',usd(annual)]]){
     const item=el(grid,'div');small(item,label);el(item,'strong',value)
   }
   small(box,(m.measured?'Tiempos reportados como medidos':'Escenario pendiente de medición')+'. Fuente · '+val('source'+i));
   if(annual!=null){
     small(box,'Primer año = 12 × (valor mensual del tiempo − servicio mensual) − implementación. El tiempo recuperado solo genera ahorro en efectivo si reduce gastos reales.');
     p(box,annual>0?'Validar con un piloto antes de invertir.':'Revisar costos y alcance. Estas cifras no justifican la inversión por tiempo recuperado.')
   }
   p(box,'Automatización propuesta · '+(d['approvedPlan'+i]?.trim()||recommend(i)));
   p(box,'Control humano · '+val('risk'+i)+'\nResponsable · '+val('owner'+i));
 }
 function example(){
   if(!change())return;
   key=crypto.randomUUID();rev=0;idx=0;page=5;dirty=true;
   d={name:'Ejemplo ficticio · Taller Norte',sector:'Servicios comerciales',goal:'Reducir retrasos en cotizaciones',a0:'Cotizaciones',a1:'Archivo de facturas',choice:'A',freq0:'120',before0:'20',after0:'8',rate:'25',monthly:'150',price:'900',pain0:'El equipo copia cada solicitud a una plantilla y espera revisión.',source0:'Supuestos ficticios para demostración',risk0:'El encargado aprueba precios antes del envío.',owner0:'Ventas',approvedPlan0:'Preparar un borrador con los datos recibidos y marcar información faltante.',freq1:'40',before1:'10',after1:'7',source1:'Supuestos ficticios',evidence:'Simulación sin datos de clientes. Validar volumen, tiempos y costos.',scope:'Borradores de cotización sin envío automático.',due:'Ventas · revisión tras tres casos'};
   render();
 }
 function report(n){
   const r=row(n);r.classList.add('ui');
   btn(r,'Presentar solo el informe',()=>out.requestFullscreen().catch(()=>{status.textContent='Usa la vista de impresión para presentar.'}));
   btn(r,'Imprimir / Guardar PDF',()=>window.print(),'go');
   btn(r,'Descargar informe',()=>download('URUS-Business-Scan.txt',out.innerText));
   if(window.speechSynthesis)btn(r,'Escuchar resumen',()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(val('name')+'. '+priority()+' '+(chosen()==null?'':recommend(chosen())));u.lang='es-PR';speechSynthesis.speak(u)});
   const out=el(n,'section');out.id='bsReport';
   el(out,'div','URUS    /    BUSINESS SCAN     ·    '+new Date().toLocaleDateString('es-PR',{timeZone:'America/Puerto_Rico'}),'ey');
   el(out,'h2',val('name'));p(out,val('sector'));p(out,'Objetivo · '+val('goal'));
   executive(out);
   const missing=questions().filter(x=>!d[x[1]]?.trim()).length;
   small(out,'Informe de diagnóstico · '+missing+' respuestas pendientes. '+(dirty?'Borrador sin guardar.':'Versión '+rev+'.'));
   p(out,'Referencias · '+val('refs')+'\nEvidencia y límites · '+val('evidence'));
   diagnosis(out,true);
   const b=el(out,'article');el(b,'h3','Propuesta para revisión');budget(b);
   if(chosen()!=null)p(b,d['approvedPlan'+chosen()]?.trim()||recommend(chosen()));
   p(b,'Alcance · '+val('scope')+'\nResponsable y fecha · '+val('due'));
   p(b,'Próximo paso · Comparar tres casos similares antes y después, registrar tiempos de revisión y corregir errores antes de ampliar el piloto.');
 }
 function render(){
   root.replaceChildren();
   const head=el(root,'div',null,'ui');el(head,'div','URUS   /   BUSINESS BLUEPRINT','ey');
   el(head,'h2','Business Scan');
   const bar=row(head);
   btn(bar,'Caso Santiago',()=>{
     const old=files.find(f=>f.santiago==='yes'||f.name==='Santiago · hogar de adultos mayores');
     if(d.santiago==='yes'){page=0;render()}else if(old)openFile(old.id);else fresh(true);
   },'go');
   btn(bar,'Ver ejemplo ficticio',example);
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
 function reset(){session++;key='';rev=0;dirty=false;busy=false;files=[];d={};root.inert=false;root.replaceChildren()}
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 return {reset,open(){
   enter();if(root.children.length&&key)return;
   render();guard(async valid=>{const list=await call('');if(valid()){files=list.items;render()}});
 }};
};
