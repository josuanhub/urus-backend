const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const R=require('../urus-core/registry');
const {create,validate,shortlist}=require('../urus-core/operator-skills');
const intent='Preparar protocolos y plantillas de Santiago';
const sample={name:'Protocolos Santiago',description:'Adaptar plantillas a una solicitud',agents:['strategy','research'],scope:'business',enabled:true,prompt:'SECRETO_DEL_PROMPT',version:0};
const item=(i)=>({...sample,id:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),version:1,category:'Documentos',name:'Otro '+i,description:'Proyecto ajeno'});
function fixture(){
  let all=Array.from({length:200},(_,i)=>item(i));
  for(const i of [10,11,12,152])Object.assign(all[i],{name:sample.name,description:sample.description});
  all[10].scope='personal';all[11].scope='govtech';all[12].enabled=false;
  const db={query:async(sql,args)=>{
    if(sql.includes('CREATE TABLE'))return {};
    if(sql.includes("AS info FROM urus_skills"))return {rows:all.map(({id,version,prompt,...info})=>({id,version,info}))};
    if(sql.includes('WHERE id=$1'))return {rows:all.filter(s=>s.id===args[0]).map(({id,version,...doc})=>({id,version,doc}))};
    throw Error('SQL no previsto');
  }};
  return {all,store:create(db,R)};
}
function load(file,models){
  const mod={exports:{}};
  const deps={'./registry':R,'./models':models,'./tools':{},'./memory':{embed:async()=>null,personalContext:async()=>[],search:async()=>[],save:async()=>{}}};
  vm.runInNewContext(fs.readFileSync('urus-core/'+file+'.js','utf8'),{module:mod,process:{env:{}},console,require:k=>deps[k]});
  return mod.exports;
}
test('200 entradas, aislamiento por ámbito, pausa, irrelevantes y máximo seis',async()=>{
  const {all,store}=fixture();
  const l=await store.prepare({mode:'auto',scope:'business'},intent);
  assert.deepEqual(l.items.map(s=>s.id),[all[152].id]);
  assert.equal(shortlist(all,'comprar ventanas','business').length,0);
  assert.equal(shortlist(all.map(x=>({...x,name:sample.name})),intent,'business').length,6);
  assert.equal(validate(sample,['strategy','research']).category,'Documentos');
  assert.throws(()=>validate({...sample,agents:['inexistente']},['strategy']));
});
test('Manual respeta agente, ámbito, estado y versión',async()=>{
  const {store,all}=fixture();
  const opts={mode:'manual',scope:'business',agent:'research',id:all[152].id,version:1};
  for(const change of [{id:all[10].id},{id:all[12].id},{version:2},{agent:'coding'}])
    await assert.rejects(store.prepare({...opts,...change},intent));
  const library=await store.prepare(opts,intent);
  const result=await load('master',{}).understand({intent,library});
  assert.equal(result.plan.steps[0].agent,'research');
  assert.equal(result.plan.steps[0].operatorSkill.version,1);
  all[152].version++;
  await assert.rejects(store.hydrate(result.plan));
});
for(const mode of ['auto','hybrid'])test(mode+' entrega solo al paso autorizado y registra motivo',async()=>{
  const {store,all}=fixture();
  const library=await store.prepare({mode,scope:'business'},intent);
  let sent,executed;
  const models={
    callJSON:async r=>{
      if(r.route==='verify')return {json:{passed:true}};
      sent=JSON.stringify(r.messages);
      return {json:{steps:[{id:'e1',title:'Preparar',goal:intent,agent:'strategy',skill:'strategic_analysis',operator_skill_id:all[152].id}]}};
    },
    callRoute:async(route,r)=>{executed=r.messages;return {text:'Recomendación para Santiago. Seleccionar una plantilla aprobada y preparar un borrador con los datos confirmados. Revisar las diferencias con el responsable del negocio y marcar cualquier campo pendiente antes de compartir el documento.',provider:'sim',model:'sim'};}
  };
  const u=await load('master',models).understand({intent,library});
  assert.ok(sent.includes(all[152].id)&&!sent.includes(all[10].id)&&!sent.includes(sample.prompt));
  assert.match(u.plan.steps[0].operatorSkill.reason,/santiago/);
  assert.ok(!JSON.stringify(u.plan).includes(sample.prompt));
  const instructions=await store.hydrate(u.plan);
  const out=await load('loop',models).runPlan({...u,intent,instructions,emit:async()=>{}});
  assert.equal(out.status,'completed');
  assert.ok(executed[1].content.includes(sample.prompt));
  assert.ok(!executed[0].content.includes(sample.prompt));
});
test('Master descarta selecciones ajenas e incompatibles del modelo',async()=>{
  const {store,all}=fixture();
  const library=await store.prepare({mode:'hybrid',scope:'business'},intent);
  const m=load('master',{callJSON:async()=>({json:{steps:[
    {agent:'research',operator_skill_id:all[10].id},
    {agent:'coding',operator_skill_id:all[152].id}
  ]}})});
  const u=await m.understand({intent,library});
  assert.equal((await store.hydrate(u.plan)).size,0);
});
test('Híbrido bloquea el envío directo, exige aprobación y no vuelve a planificar',async()=>{
  let planned=0,executed=0;
  const handlers={};
  const router={use(){},get(){},patch(){},delete(){},post(path,fn){handlers[path]=fn;}};
  const plan={steps:[{id:'s1',agent:'strategy',title:'Caso'}]};
  const deps={
    './reveal.routes':()=>{},'./studio-auth':()=>{},'./platform-editor':()=>{},'./platform-data':()=>{},'./blueprint':()=>{},'../services/brain-factory':{requested:()=>false},'./chat-attachment':{},'../services/factory-model':{},
    express:{Router:()=>router},crypto:require('node:crypto'),'./registry':R,'./models':{},
    './tools':{init(){}},'./memory':{init(){}},'./direction':{mount(){}},'./scan':{mount(){}},
    './master':{init(){},understand:async()=>{planned++;return {plan,context:{personal:[],project_memory:[]},planner:{model:'sim'}};}},
    './loop':{runPlan:async opts=>{assert.equal(opts.plan,plan);executed++;return {status:'completed'};}},
    './operator-skills':{create:()=>({mount(){},prepare:async o=>o,hydrate:async()=>new Map()})}
  };
  const mod={exports:{}};
  vm.runInNewContext(fs.readFileSync('urus-core/routes.js','utf8'),{require:k=>deps[k],module:mod,console,process:{env:{}},setTimeout,clearTimeout});
  mod.exports({pool:{query:async sql=>({rows:[],rowCount:sql.includes('INSERT')?1:0})}});
  async function post(path,body){
    const res={code:200,status(n){this.code=n;return this;},json(obj){this.data=obj;this.headersSent=true;}};
    await handlers[path]({body},res);return res;
  }
  const body={intent,library:{mode:'hybrid',scope:'business'}};
  assert.equal((await post('/intent',body)).code,400);
  const {data}=await post('/plan',body);
  assert.ok(data.preview_id);assert.equal(executed,0);
  assert.equal((await post('/approve',{intent:'Otro',preview_id:data.preview_id})).code,409);
  assert.equal((await post('/approve',{intent,preview_id:data.preview_id})).code,202);
  await new Promise(setImmediate);
  assert.equal(planned,1);assert.equal(executed,1);
});

test('El Master recupera una coincidencia única y evita empates y pasos ajenos',async()=>{
 const {store}=fixture();
 const library=await store.prepare({mode:'auto',scope:'business'},intent);
 const master=load('master',{callJSON:async()=>({json:{steps:[
   null,{agent:'strategy',title:'Protocolos Santiago',goal:intent},
   {agent:'strategy',title:'Ventas',goal:'Definir precios'}
 ]}})});
 const u=await master.understand({intent,library});
 assert.equal(u.plan.steps[0].operatorSkill.id,library.items[0].id);
 assert.equal(u.plan.steps[1].operatorSkill,undefined);
 library.items.push({...library.items[0],id:'segundo'});
 assert.equal((await master.understand({intent,library})).plan.steps[0].operatorSkill,undefined);
});
test('Un veredicto incompleto nunca cuenta como aprobado',async()=>{
 const models={callJSON:async()=>({json:{}}),callRoute:async()=>({text:'Informe de protocolos. '.repeat(15),model:'sim',provider:'sim'})};
 const {store,all}=fixture();
 const library=await store.prepare({mode:'manual',scope:'business',id:all[152].id,version:1,agent:'strategy'},intent);
 const u=await load('master',models).understand({intent,library});
 const out=await load('loop',models).runPlan({...u,intent,instructions:await store.hydrate(u.plan),emit:async()=>{}});
 assert.equal(out.status,'completed_with_issues');
 assert.equal(out.qa.passed,false);
});
