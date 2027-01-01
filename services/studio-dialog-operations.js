'use strict';
const {readable,sensitive}=require('./studio-git');
const categories=['visual','multiarchivo','backend','investigación','otro'];
function meter(repo,generate,limit,guard){
 const seen=new Set(),missing=new Set();
 const data={queries:0,limit,reads:0,tools:{},revision:null,checks:0,retries:0,rejected:0,unresolved:null};
 function tool(name){data.tools[name]=(data.tools[name]||0)+1}
 const tracked={...repo,
  async catalog(...args){
   tool('catalog');const result=await repo.catalog(...args);data.revision=result.sha;return result;
  },
  async read(path,...args){
   tool('read');
   try{const body=await repo.read(path,...args);if(typeof body==='string'){seen.add(path);data.reads++;missing.delete(path)}else missing.add(path);return body}
   catch(e){if(readable(path))missing.add(path);throw e}
  }};
 async function ask(...args){
  await guard();
  if(data.queries>=limit)throw Error('Límite de consultas alcanzado.');
  data.queries++;return generate(...args);
 }
 function snapshot(result){
  const checks=result?.checks||result?.testResults;
  if(Array.isArray(checks))data.checks=checks.length;
  return {...data,tools:{...data.tools},files:[...seen],rereads:data.reads-seen.size,missing:[...missing]};
 }
 return {repo:tracked,generate:ask,tool,data,snapshot};
}
function continuation(goal){
 const q=goal.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[¿?!.,]/g,' ').replace(/\s+/g,' ').trim();
 return /^(?:y )?(?:eso (?:que falta )?)?(?:tu )?(?:lo )?puedes? (?:tu )?(?:resolver|arreglar|comprobar|verificar|solucionar|revisar)(?:lo)?(?: tu)?(?: eso| lo que falta| lo pendiente)?(?: por favor)?$/.test(q);
}
function previous(rows,goal){
 const follow=continuation(goal)||/anterior|pasaste por alto|pasando por alto|profundiza|contin[uú]a|retoma|pendiente|lagunas|contrasta|revisa cr[ií]ticamente|recu[eé]rdame/i.test(goal);
 const history=rows.map(r=>({revision:r.revision,files:(r.files||[]).filter(readable).slice(0,10),objective:r.objective,conclusion:r.conclusion,refs:r.refs}))
  .filter(v=>!sensitive([v.objective,v.conclusion,...(v.refs||[])].join("\n")));
 const paths=follow?[...new Set(history.flatMap(h=>h.files))].slice(0,6):[];
 return {history:follow?history:[],paths};
}
function assess(row,body,deployed){
 const {category,success}=body||{};
 if(!categories.includes(category)||typeof success!=='boolean'||!row.metrics||row.assessment||!row.dialog_project||/^STUDIO_QA/.test(row.dialog_project))throw Error('Encargo no evaluable.');
 if(!['failed','cancelled','diagnosed','saved'].includes(row.state))throw Error('Encargo aún abierto.');
 const files=Object.keys(row.proposal?.files||{});
 if(success){
  if(body.independent!==true||body.checked!==true)throw Error('Falta confirmar la ejecución autónoma y el resultado.');
  if(row.state==='saved'){
   if(!deployed||row.outcome?.sha!==deployed||!row.outcome.requested||!row.proposal?.rationale||!row.proposal.checks?.length)throw Error('Falta verificar el despliegue aprobado.');
   if(category==='multiarchivo'&&files.length<2||category==='visual'&&!row.proposal.visual?.length||category==='backend'&&!files.some(p=>/^(services|urus-core|routes)\//.test(p)))throw Error('El cambio no cubre esa categoría.');
  }else if(row.state!=='diagnosed'||row.proposal?.localOnly||!row.proposal?.plan||!['investigación','otro'].includes(category))throw Error('Resultado sin verificar.');
 }
 return {category,success,at:new Date().toISOString(),sha:row.outcome?.sha||null};
}
function score(rows){
 const items=rows.slice(0,10),won=items.filter(x=>x.success===true);
 const missing=categories.slice(0,3).filter(c=>!won.some(x=>x.category===c));
 return {total:items.length,passed:won.length,missing,threshold:items.length===10&&won.length>=8&&!missing.length};
}
function gaps(answer,files,context){
 const todo=new Set();
 for(const line of answer.split('\n')){
  if(!/no (?:vi|inspeccion|le[ií]|verifi|comprob|se (?:ley|inspeccion|verific))|pendiente|no (?:est[aá]|aparece) en (?:el )?contexto|falta (?:leer|verificar|inspeccionar)|sin (?:leer|revisar|inspeccionar)/i.test(line))continue;
  for(const [name] of line.matchAll(/[\w./-]+\.(?:[cm]?js|html|css|md)\b/g)){
   const found=files.filter(p=>(p===name||!name.includes('/')&&p.endsWith('/'+name))&&readable(p));
   if(found.length===1&&(!context[found[0]]||context[found[0]].partial))todo.add(found[0]);
   if(todo.size>=3)return [...todo];
  }
 }
 return [...todo];
}
module.exports={continuation,gaps,meter,previous,assess,score};
