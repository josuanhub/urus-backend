'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {apply,select,runJob}=require('../services/studio-engineering');
const {allowed,git,sensitive}=require('../services/studio-git');
const {check,isolated}=require('../services/studio-checks');
const path='services/suma.js';
const source={[path]:'function sumar(a,b){return a-b}'};
const cases=[{path,fn:'sumar',args:[2,3],expected:5}];
const answer=after=>JSON.stringify({plan:'Suma',edits:[{path,before:'a-b',after}],cases});
const repo={catalog:async()=>({sha:'a'.repeat(40),files:[path],occupied:[path]}),read:async()=>source[path]};
test('limita alcance y detecta material sensible',()=>{
 for(const s of ['.env','server.js','services/../server.js','services/studio-git.js','routes/auth.js','public/%2f/a.js','public/.env.js','package.json'])assert.equal(allowed(s),false);
 assert(sensitive('const apiKey="test-fake-key"'));
 assert.deepEqual(select([path,'public/demo.html'],'Revisar suma'),[path]);
});
test('rechaza anclas ambiguas y rutas ajenas',()=>{
 for(const edit of [{path,before:'a',after:'nuevo'},{path:'public/a.js',before:'a-b',after:'x'},{path,before:'no existe',after:'otro'}])assert.throws(()=>apply(source,[edit],''));
});
test('creación explícita y aplicación exacta',()=>{
 const p='public/demo.html';
 assert.throws(()=>apply({[p]:''},[{path:p,before:'',after:'<p>ok</p>'}],''));
 assert.equal(apply({[p]:''},[{path:p,before:'',after:'<p>ok</p>'}],p).files[p],'<p>ok</p>');
});
test('QuickJS no tiene objetos del servidor y detiene bucles',async()=>{
 await isolated("typeof process==='undefined'&&typeof require==='undefined'&&typeof fetch==='undefined'");
 await assert.rejects(isolated("while(true){}"));
 await assert.rejects(check(source,cases));
});
test('corrige en el segundo intento y conserva los casos',async()=>{
 const events=[];let count=0;
 const result=await runJob({repo,input:{goal:'suma',paths:[path],limit:2},event:async(...a)=>events.push(a),guard:async()=>{},generate:async()=>++count===1?answer('a*b'):answer('a+b')});
 assert.equal(count,2);assert.equal(result.files[path],'function sumar(a,b){return a+b}');assert(events.some(e=>e[1]==='Bloqueo'));
});
test('límite y cancelación',async()=>{
 let calls=0;
 const opts={repo,input:{goal:'suma',paths:[],limit:3},event:async()=>{},guard:async()=>{},generate:async()=>{calls++;return '{}'}};
 await assert.rejects(runJob(opts));assert.equal(calls,3);
 await assert.rejects(runJob({...opts,guard:async()=>{throw Error('cancel')}}));assert.equal(calls,3);
});
test('GitHub solo crea referencias de revisión tras verificar la base',async()=>{
 const calls=[],api=git({GITHUB_USERNAME:'owner',GITHUB_TOKEN:'fake'},async(url,opts)=>{
  calls.push([url,opts.method,opts.body]);return {ok:true,json:async()=>({object:{sha:'base'},tree:{sha:'tree'},sha:'created'})}
 });
 await assert.rejects(api.commit({base:'old'}));assert(!calls.some(c=>c[1]==='POST'));
 await api.commit({base:'base',files:source,id:'demo'});
 assert.equal(JSON.parse(calls.at(-1)[2]).ref,'refs/heads/studio/revision-demo');assert.equal(calls.filter(c=>c[1]==='POST').length,3);
});
test('Jarvis prioriza el controlador y la decisión; el ejemplo nuevo no arrastra archivos',async()=>{
 const files=['public/jarvis/index.html','routes/jarvis-panels.js','routes/controllers/jarvis.controller.js','routes/decision.routes.js','routes/jarvis.routes.js'];
 assert.deepEqual(select(files,'jarvis no responde whatsapp').slice(0,2),files.slice(2,4));
 const result=await runJob({repo:{catalog:async()=>({files,occupied:[],sha:'test'}),read:async()=>assert.fail()},input:{mode:'edit',paths:[],limit:1,create:path,goal:'jarvis'},generate:async()=>JSON.stringify({plan:'crear',edits:[{path,before:'',after:'function sumar(a,b){return a+b}'}],cases}),event:async()=>{},guard:async()=>{}});
 assert.equal(result.create,path)
});
test('diagnosticar no invoca un modelo ni entrega archivos para commit',async()=>{
 const r=await runJob({repo,input:{goal:'suma',mode:'diagnose',paths:[path],limit:1},event:async()=>{},guard:async()=>{},generate:()=>assert.fail()});
 assert(r.report);assert(!r.files);
});
test('los ajustes conservan el cambio original y verifican la nueva versión',async()=>{
 const opts={repo,input:{goal:'suma',paths:[path],limit:1},event:async()=>{},guard:async()=>{},generate:async()=>answer('a+b')};
 const proposal=await runJob(opts);
 const result=await runJob({...opts,input:{...opts.input,previous:{id:'prev',goal:'suma',proposal}},generate:async()=>JSON.stringify({plan:'ajuste',edits:[{path,before:'a+b',after:'(a+b)'}],cases})});
 assert.equal(result.diff.length,2);assert.equal(result.previous,'prev');assert.match(result.files[path],/return \(a\+b\)/)
});
test('el fallo del proveedor no filtra la instrucción o la clave',async()=>{
 await assert.rejects(runJob({repo,input:{goal:'suma',paths:[path],limit:1},event:async()=>{},guard:async()=>{},generate:async()=>{throw Error('429 DATO_PRIVADO')}}),e=>e.message.includes('Límite')&&!e.message.includes('DATO_PRIVADO'))
});
test('inventario coteja hashes, separa omisiones y resuelve dependencias',async()=>{
 const atlas=require('../services/studio-atlas'),fs=require('node:fs'),crypto=require('node:crypto');
 const inventory=['services/studio-atlas.js','services/studio-engineering.js'].map(path=>{
  const buf=fs.readFileSync(require('node:path').resolve(__dirname,'..',path));
  return {path,size:buf.length,mode:'100644',sha:crypto.createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex')};
 });
 inventory.push({path:'.env',mode:'100644'},{path:'services/studio-git.js',mode:'100644',size:1,sha:'bad'});
 const data=await atlas.cache({})(false,{sha:'abcd',inventory,files:[]});
 assert.equal(data.files.length,2);assert.equal(data.skipped.length,2);
 assert(data.links.some(([a,b])=>a.endsWith('engineering.js')&&b.endsWith('atlas.js')));
 assert.match(atlas.facts(data,'arquitectura').plan,/4 archivos inventariados/);
});
test('Railway separa fuentes y descarta texto y credenciales',async()=>{
 const {read}=require('../services/studio-observability');
 const env={RAILWAY_DEPLOYMENT_ID:'test',STUDIO_RAILWAY_PROJECT_TOKEN:'testkey'};
 const r=await read(env,async(url,o)=>{assert.equal(o.headers['Project-Access-Token'],'testkey');return {ok:true,json:async()=>({data:{deploymentLogs:[{message:'ETIMEDOUT secreto'},{message:'texto privado'}]}})}});
 assert.equal(r.events.length,1);assert.doesNotMatch(JSON.stringify(r),/secreto|privado|testkey/);
 assert.match((await read({})).origin,/local/);
});
