'use strict';
const {Worker}=require('node:worker_threads');
const {Script}=require('node:vm');

// Only QuickJS evaluates proposed code. No host bindings or module loader.
function isolated(source,json=false,asyncView=false){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(`
    const {parentPort,workerData}=require('node:worker_threads');
    const {getQuickJS,shouldInterruptAfterDeadline}=require('quickjs-emscripten');
    getQuickJS().then(vm=>{
      try{
        if(workerData.asyncView){
         const rt=vm.newRuntime();
         rt.setMemoryLimit(8388608);rt.setMaxStackSize(262144);rt.setInterruptHandler(shouldInterruptAfterDeadline(Date.now()+400));
         const ctx=rt.newContext();
         try{
          ctx.unwrapResult(ctx.evalCode(workerData.source)).dispose();
          for(let i=0;i<40&&rt.hasPendingJob();i++){
           const jobs=rt.executePendingJobs(100);
           if(jobs.error){jobs.error.dispose();throw Error()}
          }
          const value=ctx.getProp(ctx.global,'__result');
          const out=ctx.getString(value);value.dispose();
          parentPort.postMessage(out.length<=16000?out:false);
         }finally{ctx.dispose();rt.dispose()}
         return;
        }
        const ok=vm.evalCode(workerData.source,{memoryLimitBytes:8388608,maxStackSizeBytes:262144,
          shouldInterrupt:shouldInterruptAfterDeadline(Date.now()+400)});
        parentPort.postMessage(typeof ok==="string"&&ok.length<=65000?ok:ok===true)
      }catch{parentPort.postMessage(false)}
    }).catch(()=>parentPort.postMessage(false))`,
    {eval:true,workerData:{source,asyncView},env:{},resourceLimits:{maxOldGenerationSizeMb:48}});
  const timer=setTimeout(()=>end(false),3000);
  function end(ok){clearTimeout(timer);worker.terminate();(json?typeof ok==="string":ok===true)?resolve(ok):reject(Error('Prueba aislada fallida o tiempo agotado'))}
  worker.once('message',end);worker.once('error',()=>end(false));
 });
}
async function check(files,cases=[]){
 if(!Array.isArray(cases)||cases.length>8)throw Error('Máximo ocho comprobaciones.');
 const checks=[];
 for(const [path,src] of Object.entries(files)){
  if(path.endsWith('.js')||path.endsWith('.cjs')){
   try{new Script(src,{filename:path})}catch(err){
    const line=Number(String(err.stack).split('\n')[0].match(/:(\d+)$/)?.[1]);
    const kind=String(err.message).match(/^(?:Unexpected (?:token|identifier|end of input|string|number)|Invalid or unexpected token|Missing initializer|missing \) after argument list|Illegal return statement|Identifier .* has already been declared)/i)?.[0];
    const fault=Error('Sintaxis JS inválida en '+path+(line?' · línea '+line:'')+(kind?' · '+(kind.startsWith('Identifier')?'declaración duplicada':kind):''));
    if(line)fault.location={path,line};
    throw fault;
   }
   checks.push(path+' · sintaxis');
  }else if(path.endsWith('.json')){
   try{JSON.parse(src)}catch{throw Error('JSON inválido en '+path)}
   checks.push(path+' · JSON');
  }else if(path.endsWith('.html')){
   const markup=src.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,(tag,attrs,body)=>{
    if(body.trim()&&!/\b(?:src|type)\s*=/i.test(attrs)){
     try{new Script(body,{filename:path})}catch{throw Error('Sintaxis JS integrada inválida en '+path)}
     checks.push(path+' · sintaxis de script integrado');
    }
    return '<script'+attrs+'></script>';
   }).replace(/<!--[\s\S]*?-->/g,'');
   const ids=Array.from(markup.matchAll(/\sid=["']([^"']+)["']/gi),m=>m[1]);
   if(new Set(ids).size!==ids.length)throw Error('ID HTML duplicado en '+path);
   checks.push(path+' · identificadores HTML');
  }
 }
 for(const [index,c] of cases.entries()){
  if(!c||!Object.hasOwn(files,c.path))throw Error('Prueba fuera del cambio.');
  if(typeof c.contains==='string'&&c.contains.trim()){
   if(!files[c.path].includes(c.contains)){
    const fault=Error('Falta el texto requerido en '+c.path+' · caso '+(index+1)+'. Comprueba el literal en el código final y distingue texto generado en pantalla de texto fuente.');
    fault.textCase=index;
    throw fault;
   }
   checks.push('Texto '+(index+1)+' · '+c.path);
  }else{
   if(!/\.(c?js)$/.test(c.path)||!/^[a-zA-Z_$][\w$]*$/.test(c.fn)||!Array.isArray(c.args)||!Object.hasOwn(c,'expected'))throw Error('Prueba de función incompleta.');
   const source='(()=>{const module={exports:{}},exports=module.exports;\n'+files[c.path]+'\n;const f=module.exports['+JSON.stringify(c.fn)+']||'+c.fn+';return JSON.stringify(f(...'+JSON.stringify(c.args)+'))==='+JSON.stringify(JSON.stringify(c.expected))+'})()';
   await isolated(source);checks.push('QuickJS · '+c.fn+' · caso '+(index+1));
  }
 }
 if(!checks.length)throw Error('Falta al menos una comprobación.');
 return checks;
}
// Run only inside the same QuickJS worker as other candidate checks.
// A small document double keeps the light DOM separate from the panel.
async function checkProfileView(src,goal='',preview){
 const end=src.indexOf('let catalogTicket');
 if(end<0||!src.startsWith('(()=>{'))throw Error('Prueba de montaje: no se pudo aislar refresh y renderVersion.');
 const body=`
 const password='',rootNode=()=>({style:{},dataset:{},kids:[],append(...items){this.kids.push(...items)},prepend(){},replaceChildren(...items){this.kids=items}});
 const panel={getElementById:id=>panel[id]??=rootNode(),querySelector:rootNode};
 const stripNode=rootNode(),document={body:rootNode(),createElement:()=>({...rootNode(),attachShadow:()=>panel}),getElementById:id=>id==='version-strip'?stripNode:null};
 const requests=[];
 function fetch(path,opts){
  if(path==='/v1/os-brain/engineering/status')return Promise.resolve({ok:true,json:async()=>({rows:[]})});
  if(path!=='/studio-live-health'||opts?.cache!=='no-store')throw Error();
  return new Promise((resolve,reject)=>requests.push(v=>v==='network'?reject(Error()):resolve({ok:v!=='http',json:async()=>v})));
 }
 ${src.slice(0,end)}
 const tick=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
 const readStrip=()=>stripNode.kids.map(n=>String(n.textContent)).join(' ');
 (async()=>{
  const results=[];
  const start=async()=>{refresh().catch(()=>{});await tick();if(requests.length!==1)throw Error();return requests.shift()};
  for(const data of [{profiles:true,verifiedProfiles:9,profileErrors:[]},{profiles:false},{},{profiles:true},{profiles:true,verifiedProfiles:-1},{profiles:true,verifiedProfiles:0,profileErrors:[[1,'x'],[2,'x']]},'http','network']){
   (await start())(data);await tick();renderVersion();results.push(readStrip());
  }
  for(const stale of [{profiles:false},'network']){
   const old=await start(),latest=await start();
   latest({profiles:true,verifiedProfiles:7});await tick();old(stale);await tick();
   renderVersion();results.push(readStrip());
  }
  globalThis.__result=JSON.stringify(results);
 })();
 })();`;
 let rows;
 try{rows=JSON.parse(await isolated(body,true,true))}catch{throw Error('Prueba de montaje: conserva refresh, renderVersion y fetch directo /studio-live-health con cache no-store.')}
 if(!Array.isArray(rows)||rows.length!==10||rows.some(t=>typeof t!=='string'||(t.match(/Perfiles IA/gi)||[]).length!==1))throw Error('Prueba de montaje: inserta Perfiles IA exactamente una vez en parts antes de strip.replaceChildren.');
 const labels=rows.map(t=>t.slice(t.search(/Perfiles IA/i)).toLowerCase());
 for(const [i,reason] of [[1,'carga'],[2,'datos'],[3,'ausente'],[4,'inválido'],[6,'http'],[7,'red']]){
  if(!labels[i].includes('sin verificar')||!labels[i].includes(reason))throw Error('Prueba de estado '+i+': se requiere sin verificar con causa '+reason+'.');
 }
 if(!/verificados\D*9\b/.test(labels[0])||!/\d{1,2}:\d{2}/.test(labels[0])||!/verificados\D*0\b/.test(labels[5])||!/errores\D*2\b/.test(labels[5]))throw Error('Prueba de conteos: muestra verificados N (incluido cero), errores N y hora local.');
 if(!labels.slice(8).every(t=>/verificados\D*7\b/.test(t)))throw Error('Prueba de concurrencia: una respuesta antigua cambió el resultado vigente.');
 if(/prefijo literal «Lectura local»/.test(goal)&&![0,5,8,9].every(i=>/lectura local[^0-9]*[0-9]{1,2}:[0-9]{2}/.test(labels[i])))throw Error('Prueba de conteos: falta el prefijo Lectura local antes de la hora.');
 if(preview){
  const names=['Lectura correcta','Carga fallida','Sin datos','Conteo ausente','Conteo inválido','Cero verificados','Error HTTP','Sin conexión'];
  names.forEach((name,i)=>preview.push({name,text:rows[i].slice(rows[i].search(/Perfiles IA/i)).slice(0,180)}));
 }
 return ['QuickJS · montaje único en version-strip con DOM simulado','QuickJS · false, datos ausentes, conteos válidos e inválidos, HTTP y red','QuickJS · respuesta y error obsoletos ignorados'];
}
module.exports={check,isolated,checkProfileView};
