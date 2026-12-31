'use strict';
const {Worker}=require('node:worker_threads');
const {Script}=require('node:vm');

// Only QuickJS evaluates proposed code. No host bindings or module loader.
function isolated(source,json=false){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(`
    const {parentPort,workerData}=require('node:worker_threads');
    const {getQuickJS,shouldInterruptAfterDeadline}=require('quickjs-emscripten');
    getQuickJS().then(vm=>{
      try{
        const ok=vm.evalCode(workerData,{memoryLimitBytes:8388608,maxStackSizeBytes:262144,
          shouldInterrupt:shouldInterruptAfterDeadline(Date.now()+400)});
        parentPort.postMessage(typeof ok==="string"&&ok.length<=65000?ok:ok===true)
      }catch{parentPort.postMessage(false)}
    }).catch(()=>parentPort.postMessage(false))`,
    {eval:true,workerData:source,env:{},resourceLimits:{maxOldGenerationSizeMb:48}});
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
   if(!files[c.path].includes(c.contains))throw Error('Falta el texto requerido en '+c.path);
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
module.exports={check,isolated};
