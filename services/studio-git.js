'use strict';
const BASE='studio/integracion-04';
const allowed=p=>typeof p==='string'&&p.length<155&&/^(public|services|urus-core|test|routes)\/(?:[\w-]+\/)*[\w-][\w.-]*\.(js|cjs|css|html|json|md)$/.test(p)&&!/(?:auth|secrets?|token|credentials?|permissions?|password|keyfile|dealer-pause|studio-(?:live|git|checks|engineering|dialog|governance|runner|atlas|observability)|studio-auth|^urus-core\/routes\.js)/i.test(p);
const readable=p=>allowed(p)||(typeof p==='string'&&p.length<180&&!p.includes('..')&&
 /^(?:[\w-]+\/)*[\w-][\w.-]*\.(?:[cm]?[jt]sx?|html?|css|md|sql|py|toml|ya?ml|json)$/i.test(p)&&
 !/(?:^|\/)(?:node_modules|private|vendor)\/|auth|secrets?|token|credentials?|password|keyfile|config\.json|account|backup|dump|^server[\w .()-]*\.js$/i.test(p));
function sensitive(s){
 return /-----BEGIN [^-]*PRIVATE KEY|(?:sk-|gh[pousr]_|github_pat_|gsk_|AIza|xox[baprs]-)[\w-]{16,}|(?:postgres(?:ql)?|redis):\/\/[^\s]*@|(?:password|secret|api[_-]?key|access[_-]?token)["']?\s*[:=]\s*["'][^"']{5,}["']|\+1\d{10}\b/i.test(s)
}
function production(env){
 return env.RAILWAY_ENVIRONMENT_ID==='4576b7a7-bc21-421b-b672-61834772992d'&&
  env.RAILWAY_SERVICE_ID==='54a5a827-6c27-49a5-8c32-1f5f046ee5a1'&&
  env.RAILWAY_GIT_BRANCH==='main'&&env.GITHUB_USERNAME==='josuanhub';
}
function git(env=process.env,request=fetch){
 const owner=env.GITHUB_USERNAME;
 async function api(path,body,method=body?'POST':'GET'){
  if(!env.GITHUB_TOKEN||!/^[a-z0-9-]+$/i.test(owner||''))throw Error('GitHub sin configurar.');
  const r=await request('https://api.github.com/repos/'+owner+'/urus-backend/'+path,{
    headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','Content-Type':'application/json'},
    method,redirect:'error',signal:AbortSignal.timeout(15000),body:body?JSON.stringify(body):undefined});
  if(!r.ok)throw Error('GitHub HTTP '+r.status);
  return r.json();
 }
 async function head(){
  const {object}=await api('git/ref/heads/'+BASE);
  const {tree}=await api('git/commits/'+object.sha);
  return {sha:object.sha,tree:tree.sha};
 }
 async function catalog(){
  const base=await head();
  const data=await api('git/trees/'+base.tree+'?recursive=1');
  if(data.truncated)throw Error('Listado incompleto de GitHub.');
  return {...base,readable:data.tree.filter(f=>f.type==='blob'&&f.mode==='100644'&&readable(f.path)&&f.size<=120000).map(f=>f.path),inventory:data.tree.filter(f=>f.type!=='tree').map(({path,sha,size,mode})=>({path,sha,size,mode})),files:data.tree.filter(f=>f.type==='blob'&&f.mode==='100644'&&allowed(f.path)&&f.size<=120000).map(f=>f.path),occupied:data.tree.map(f=>f.path)};
 }
 async function read(path,sha){
  if(!readable(path)||!/^[a-f0-9]{40}$/.test(sha))throw Error('Ruta o versión fuera de alcance.');
  const item=await api('contents/'+path+'?ref='+sha);
  if(item.type!=='file'||item.size>120000||item.encoding!=='base64')throw Error('El archivo excede el alcance de Studio.');
  const s=Buffer.from(item.content,'base64').toString('utf8');
  if(sensitive(s)||s.includes('\0'))throw Error('Archivo reservado por posible contenido sensible.');
  return s;
 }
 async function commit(row){
  const current=await head();
  if(row.base!==current.sha)throw Error('La rama cambió. Genera otra propuesta.');
  const tree=Object.entries(row.files).map(([path,content])=>{
   if(!allowed(path)||sensitive(content))throw Error('Contenido restringido.');
   return {type:'blob',mode:'100644',path,content};
  });
  const t=await api('git/trees',{base_tree:current.tree,tree});
  const c=await api('git/commits',{message:'Studio · revisión '+row.id,tree:t.sha,parents:[row.base]});
  const branch='studio/revision-'+row.id;
  const ref=await api('git/refs',{ref:'refs/heads/'+branch,sha:c.sha});
  if(ref.object?.sha!==c.sha||ref.ref!=='refs/heads/'+branch)throw Error('GitHub no confirmó la referencia de revisión.');
  return {sha:c.sha,branch,url:'https://github.com/'+owner+'/urus-backend/compare/'+BASE+'...'+branch};
 }
 async function deployed(){
  if(!production(env))return env.RAILWAY_GIT_COMMIT_SHA;
  try{
   const res=await request('https://lucid-consideration-studio-pruebas.up.railway.app/studio-live-health',{redirect:'error',signal:AbortSignal.timeout(4500),cache:'no-store'});
   if(!res.ok)return null;
   const {version,db,access,github}=await res.json();
   if(!/^[a-f0-9]{9}$/.test(version)||db!=='ok'||!access||github!=='ok')return null;
   const ref=(await api('git/ref/heads/studio/despliegue-pruebas')).object.sha;
   return ref.startsWith(version)?ref:null;
  }catch{return null}
 }
 async function promote(id,base,outcome){
  const target='studio/despliegue-pruebas',review='studio/revision-'+id;
  const sha=outcome?.sha;
  if(!production(env)&&(env.RAILWAY_ENVIRONMENT_ID!=='3c5a4d63-d7b5-4850-af38-62cb4db2dd66'||env.RAILWAY_SERVICE_ID!=='d3ef19e2-8462-47a1-ad39-e5977e5741f0'||env.RAILWAY_GIT_BRANCH!==target||env.GITHUB_USERNAME!=='josuanhub'))throw Error('Se esperan únicamente las pruebas de Studio.');
  if(!/^[a-f0-9-]{36}$/.test(id)||outcome?.branch!==review||![base,sha].every(x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x))||base===sha||(await deployed())!==base)throw Error('La versión desplegada no coincide con la base. Revisa el encargo.');
  const ref=async name=>(await api('git/ref/heads/'+name)).object.sha;
  const [candidate,work,release,commitInfo]=await Promise.all([ref(review),ref(BASE),ref(target),api('git/commits/'+sha)]);
  if(candidate!==sha||commitInfo.parents?.length!==1||commitInfo.parents[0].sha!==base)throw Error('La revisión cambió. Prepara otra propuesta.');
  if(![base,sha].includes(work)||![base,sha].includes(release))throw Error('La rama avanzó. No se sobrescribirá.');
  async function advance(name){
   const result=await api('git/refs/heads/'+name,{sha,force:false},'PATCH');
   if(result.object?.sha!==sha)throw Error('GitHub no confirmó la integración.');
  }
  if(work===base)await advance(BASE);
  if(await ref(BASE)!==sha)throw Error('La integración cambió. Revisa GitHub.');
  if(release===base)await advance(target);
  return sha;
 }
 return {production:production(env),deployed,head,catalog,read,commit,promote,inventorySupported:true};
}
module.exports={production,readable,allowed,sensitive,git,BASE};
