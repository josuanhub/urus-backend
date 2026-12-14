'use strict';

const scopes=['personal','business','govtech'];
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const clean=(s,n)=>typeof s==='string' && s.trim().length<=n ? s.trim() : '';
const fail=message=>{throw Object.assign(new Error(message),{input:true});};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const ignore=new Set('para como este esta estos estas desde todos todas entre sobre quiero puedes analiza hacer genera crear cuando donde segun necesito proceso procesos negocio empresa'.split(' '));
function tokens(s){
  return [...new Set((norm(s).match(/[a-z0-9]{3,}/g)||[]).filter(t=>!ignore.has(t)))];
}
function category(text){
  const t=norm(text);
  for(const [label,re] of [
    ['Finanzas',/contab|nomina|presupuest|factur|finanz/],
    ['Documentos',/protocol|plantilla|document/],
    ['Investigación',/investiga|fuentes|evidencia/],
    ['Tecnología',/codigo|software|programa|backend/],
    ['Ventas',/venta|comercial|clientes/],
    ['Organización',/prioridad|agenda|rutina/]
  ]) if(re.test(t))return label;
  return 'General';
}
function validate(body,agents){
  const name=clean(body.name,90),description=clean(body.description,350),prompt=clean(body.prompt,12000);
  const allowed=body.agents;
  if(!name||!description||!prompt||!scopes.includes(body.scope)||typeof body.enabled!=='boolean'||
    !Array.isArray(allowed)||!allowed.length||allowed.some(a=>!agents.includes(a))||
    !Number.isSafeInteger(body.version)||body.version<0||
    (body.version===0?!!body.id:!uuid.test(body.id)))fail('Revisa nombre, descripción, instrucciones, ámbito y agentes.');
  return {name,description,prompt,scope:body.scope,enabled:body.enabled,agents:[...new Set(allowed)],
    category:clean(body.category,60)||category(name+' '+description+' '+prompt)};
}
function shortlist(rows,intent,scope){
  const query=tokens(intent);
  return rows.filter(s=>s.enabled && s.scope===scope).map(s=>{
    const names=tokens(s.name),words=tokens(s.description+' '+s.category);
    const hits=query.filter(q=>names.includes(q)||words.includes(q));
    const score=hits.reduce((n,q)=>n+(names.includes(q)?3:1),0);
    return {...s,hits,score};
  }).filter(s=>s.score>=2).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,6);
}
// Una sola biblioteca. Las habilidades anteriores siguen siendo privadas.
const currentDoc = `jsonb_build_object('name',name,'description',description,'prompt',instructions,
  'enabled',enabled,'agents',coalesce(brain_meta->'agents','["strategy"]'::jsonb),
  'category',coalesce(brain_meta->>'category','General'),'scope',coalesce(brain_meta->>'scope','personal'))`;
function create(pool,registry){
  const agents=Object.keys(registry.AGENTS).filter(k=>registry.AGENTS[k].type!=='panel');
  let init;
  async function db(sql,args=[]){
    if(!init)init=pool.query(`CREATE TABLE IF NOT EXISTS urus_skills(
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE,
      description text NOT NULL DEFAULT '', triggers text[] NOT NULL DEFAULT '{}',
      instructions text NOT NULL, enabled boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
      ALTER TABLE urus_skills ADD COLUMN IF NOT EXISTS brain_meta jsonb NOT NULL DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS brain_history jsonb NOT NULL DEFAULT '[]'`)
      .catch(e=>{init=null;throw e;});
    await init;
    return pool.query(sql,args);
  }
  async function list(scope){
    const r=await db(`SELECT id, jsonb_array_length(brain_history)+1 AS version,
      (${currentDoc}) - 'prompt' AS info FROM urus_skills
      WHERE ($1::text IS NULL OR coalesce(brain_meta->>'scope','personal')=$1) ORDER BY lower(name),id`,[scope||null]);
    return r.rows.map(x=>({...x.info,id:x.id,version:x.version}));
  }
  async function get(id,version){
    if(!uuid.test(id)|| (version!=null && (!Number.isSafeInteger(version)||version<1)))fail('Versión inválida.');
    const r=await db(`SELECT id, coalesce($2::int,jsonb_array_length(brain_history)+1) AS version,
      CASE WHEN $2::int IS NULL OR $2=jsonb_array_length(brain_history)+1 THEN ${currentDoc}
      ELSE brain_history->($2::int-1) END AS doc FROM urus_skills WHERE id=$1`,[id,version??null]);
    const x=r.rows[0];
    if(!x?.doc)fail('Habilidad no disponible.');
    return {...x.doc,id:x.id,version:x.version};
  }
  async function save(b){
    const doc=validate(b,agents);
    const {name,description,prompt,enabled,...meta}=doc;
    const args=[name,description,prompt,enabled,JSON.stringify(meta)];
    let r;
    try {
      r=b.version===0 ? await db(`INSERT INTO urus_skills(name,description,instructions,enabled,brain_meta)
        VALUES($1,$2,$3,$4,$5) RETURNING id,1 AS version`,args)
      : await db(`UPDATE urus_skills SET name=$1,description=$2,instructions=$3,enabled=$4,brain_meta=$5,
        brain_history=brain_history || jsonb_build_array(${currentDoc})
        WHERE id=$6 AND jsonb_array_length(brain_history)+1=$7
        RETURNING id,jsonb_array_length(brain_history)+1 AS version`,[...args,b.id,b.version]);
    } catch(e){if(e.code==='23505')fail('Ya hay una habilidad con ese nombre.');throw e;}
    if(!r.rows.length)fail('La habilidad cambió. Copia tu borrador y vuelve a abrirla.');
    return r.rows[0];
  }
  async function prepare(opts,intent){
    if(!opts)return null;
    const {mode,scope,id,agent}=opts;
    if(!scopes.includes(scope)||!['manual','auto','hybrid'].includes(mode))fail('Modo o ámbito incorrecto.');
    const rows=await list(scope);
    if(mode==='manual'){
      const s=rows.find(x=>x.id===id && x.enabled && x.scope===scope && x.agents.includes(agent));
      if(!s||s.version!==opts.version)fail('Revisa la versión, el ámbito y el agente de la habilidad.');
      return {mode,scope,agent,items:[s]};
    }
    return {mode,scope,items:shortlist(rows,intent,scope)};
  }
  async function hydrate(plan){
    const instructions=new Map();
    for(const step of plan.steps){
      const ref=step.operatorSkill;
      if(!ref)continue;
      const s=await get(ref.id);
      if(s.version!==ref.version||!s.enabled||s.scope!==ref.scope||!s.agents.includes(step.agent))
        fail('La habilidad cambió. Vuelve a revisar el plan.');
      instructions.set(step.id,s.prompt);
    }
    return instructions;
  }
  function mount(router){
    const endpoint=fn=>async(req,res)=>{
      res.set('Cache-Control','no-store');
      try{res.json({ok:true,...await fn(req)});}
      catch(e){res.status(e.input?400:500).json({ok:false,error:e.input?e.message:'Biblioteca no disponible.'});}
    };
    router.get('/skills',endpoint(async()=>({agents,items:await list()})));
    router.get('/skills/:id',endpoint(async req=>({item:await get(req.params.id,req.query.version?Number(req.query.version):null)})));
    router.post('/skills',endpoint(async req=>save(req.body||{})));
  }
  return {mount,prepare,hydrate,save,list,get};
}
module.exports={create,shortlist,category,validate};
