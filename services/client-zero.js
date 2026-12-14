'use strict';
const Factory=require('./brain-factory');
const {createHash}=require('node:crypto');
const title='URUS · Dirección comercial';
const template='urus-operator-v1';
const html=`<main><header><span>◈　URUS　 /　 CLIENTE CERO</span><span id="today"></span></header>
<section><small>PRIORIDAD DE HOY</small><h1 id="lead">Preparando tu jornada…</h1><p id="next"></p>
<div id="meter"><i></i></div><div id="count"></div></section>
<div class="grid"><article><small>01　/　EJECUCIÓN</small><h2>Próximos pasos</h2><div id="steps"></div>
<label>Agregar una acción<input id="new" maxlength="180" placeholder="¿Qué acerca la próxima venta?"></label><button id="add">Añadir</button></article>
<article><small>02　/　REUNIÓN</small><h2>Conversación con Santiago</h2>
<p>“Santiago, ¿me cuentas cómo preparaste el último protocolo, desde que te lo pidieron hasta que lo entregaste?”</p>
<label>¿Dónde se repite trabajo?<textarea id="pain" maxlength="800"></textarea></label>
<label>¿Qué dato falta para cotizar?<textarea id="gap" maxlength="800"></textarea></label>
<label>Próximo compromiso<input id="agreement" maxlength="180" placeholder="Acción, responsable y fecha"></label>
</article></div>
<article><small>03　/　CIERRE</small><h2>Resultado de hoy</h2>
<div class="grid"><label>Avance confirmado<select id="stage"><option>Por contactar</option><option>Reunión acordada</option><option>Diagnóstico revisado</option><option>Propuesta presentada</option><option>Piloto aceptado</option><option>Sin acuerdo</option></select></label>
<label>Importe cobrado en USD · registro manual<input type="number" min="0" step="0.01" id="paid"></label></div>
<label>¿Qué ocurrió y con qué acción empiezas mañana?<textarea id="close" maxlength="800"></textarea></label>
<p>Solo notas operativas. Excluye datos de residentes, información clínica y credenciales.</p>
<details><summary>Cierres anteriores</summary><div id="journal"></div></details></article>
<footer><span id="message" role="status">Cargando…</span><button id="save" disabled>Guardar avance</button></footer></main>`;
const css=`*{box-sizing:border-box}body{margin:0;background:#080f12;color:#f0eee6;font:15px/1.55 system-ui}main{max-width:1060px;margin:auto;padding:22px}header,footer{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:15px 0}header,small{color:#eac686;letter-spacing:.13em;font-size:11px}section,article{border:1px solid #293c40;padding:24px;border-radius:18px;background:#101c20;margin:10px 0}section{background:radial-gradient(ellipse at 95% 0,#1b5149,transparent 72%),#102228}h1,h2{font:normal 27px Georgia;margin:10px 0}h1{font-size:clamp(28px,4vw,46px)}p,summary{color:#bccfcc}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}button,input,textarea,select{color:inherit;background:#091416;border:1px solid #395352;border-radius:9px;padding:12px;font:inherit;width:100%}label{display:block;margin:14px 0;color:#d8e8e5}textarea{min-height:88px}button,summary{cursor:pointer}button{width:auto;color:#9ae2ce}button:disabled{opacity:.5}#save{background:#eac686;color:#121919;font-weight:bold}#meter{background:#132f32;height:5px;margin:12px 0}i{display:block;background:#80dcc5;height:100%;width:0}#steps label{display:flex;gap:10px;align-items:center}input[type=checkbox]{width:20px;height:20px;accent-color:#80dcc5;flex:none}footer{position:sticky;bottom:0;background:#080f12;color:#80dcc5}main{overflow-wrap:anywhere}@media(max-width:680px){.grid{grid-template-columns:1fr}main{padding:10px}article,section{padding:16px}}`;
async function client(){
 const $=id=>document.getElementById(id),keys=['pain','gap','agreement','stage','paid','close'];
 const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Puerto_Rico'}).format(new Date());
 const date=day();
 $('today').textContent=date;
 $('steps').closest('main').inert=true;
 try{
  const loaded=await urus.load();
  let version=loaded.version;
  const data=loaded.data||{tasks:['Invitar a Santiago a revisar un protocolo y una tarea contable','Confirmar día y hora de la conversación','Registrar frecuencia, minutos y quién revisa el documento','Presentar el alcance y acordar el siguiente paso'].map(text=>({text,done:false})),journal:[]};
  if(data.date!==date){data.paid='';data.close=''}
  for(const k of keys)if(data[k]!=null)$(k).value=data[k];
  for(const entry of data.journal){
    const line=document.createElement('p');line.textContent=entry;$('journal').append(line);
  }
  const change=()=>{$('message').textContent='Cambios sin guardar'};
  function draw(){
    $('steps').replaceChildren();
    const left=data.tasks.filter(t=>!t.done);
    $('lead').textContent=left[0]?.text||'Registra el resultado y la próxima decisión';
    $('next').textContent=$('agreement').value||'El objetivo es conseguir una decisión sobre el piloto.';
    $('meter').firstChild.style.width=(100-100*left.length/data.tasks.length)+'%';
    $('count').textContent=(data.tasks.length-left.length)+' de '+data.tasks.length+' acciones completadas';
    for(const task of data.tasks){
      const l=document.createElement('label'),c=document.createElement('input');
      c.type='checkbox';c.checked=task.done;c.onchange=()=>{task.done=c.checked;draw();change()};
      l.append(c,task.text);$('steps').append(l);
    }
  }
  $('add').onclick=()=>{
    const text=$('new').value.trim();
    if(!text||data.tasks.some(t=>t.text===text))return;
    if(data.tasks.length>=30){$('message').textContent='Máximo 30 acciones en este piloto.';return}
    data.tasks.push({text,done:false});$('new').value='';draw();change();
  };
  keys.forEach(k=>$(k).oninput=()=>{change();if(k==='agreement')draw()});
  $('save').onclick=async()=>{
    if(day()!==date){$('message').textContent='Cambió el día. Copia tus notas y vuelve a abrir.';return}
    if(!$('paid').reportValidity())return;
    if($('new').value.trim()){$('message').textContent='Añade o borra la acción pendiente.';return}
    const main=$('save').closest('main');main.inert=true;$('message').textContent='Guardando…';
    try{
      data.date=date;
      for(const k of keys)data[k]=$(k).value.trim();
      const line=[date,data.stage,data.paid?'USD '+data.paid:'',data.close].filter(Boolean).join(' · ');
      data.journal=[line,...data.journal.filter(x=>!x.startsWith(date))].slice(0,10);
      const saved=await urus.save(data,version);version=saved.version;
      $('journal').replaceChildren(...data.journal.map(x=>{const p=document.createElement('p');p.textContent=x;return p}));
      $('message').textContent='Guardado · versión '+version;
    }catch{$('message').textContent='No se guardó. Copia tus cambios y recarga para revisar la versión.'}
    finally{main.inert=false}
  };
  draw();$('save').disabled=false;$('message').textContent=version?'Versión '+version:'Piloto interno · sin guardar';
 }catch{$('message').textContent='No se pudo recuperar el piloto. Vuelve a abrirlo.'}
 finally{$('steps').closest('main').inert=false}
}
function build(){return Factory.validate({title,html,css,js:'('+client.toString()+')()'})}
function mount(router,pool){
 router.post('/scans/client-zero',async(req,res)=>{
   res.set('Cache-Control','no-store');
   if(req.body?.approve!==template)return res.status(400).json({ok:false,error:'Confirma el alcance del piloto.'});
   try{
     const app=build(),hash=createHash('sha256').update(JSON.stringify(app)).digest('hex');
     const id='c129fd31-147b-4481-88e7-55752026483c';
     const result={status:'completed',factory:{app,spec:{template,hash}},deliverable:title+' · Plantilla interna, pendiente de validación operativa.'};
     const events=[{type:'operator_approval',template,t:new Date().toISOString()},{type:'template_validated',hash,t:new Date().toISOString()}];
     await pool.query("INSERT INTO os_projects(name,slug) VALUES('Factory','factory') ON CONFLICT(slug) DO NOTHING");
     const r=await pool.query(`INSERT INTO os_runs(id,project_id,intent,status,plan,events,result)
       SELECT $1,id,$2,'completed',$3::jsonb,$4::jsonb,$5::jsonb FROM os_projects WHERE slug='factory'
       ON CONFLICT(id) DO NOTHING RETURNING id`,[id,title,JSON.stringify({steps:[],template}),JSON.stringify(events),JSON.stringify(result)]);
     if(!r.rowCount){
       const found=await pool.query("SELECT id FROM os_runs WHERE id=$1 AND plan->>'template'=$2",[id,template]);
       if(!found.rowCount)return res.status(409).json({ok:false,error:'No se pudo identificar el piloto existente.'});
     }
     res.json({ok:true,id,created:!!r.rowCount});
   }catch{res.status(500).json({ok:false,error:'No se pudo abrir el piloto de Factory.'})}
 });
}
module.exports={build,mount};
