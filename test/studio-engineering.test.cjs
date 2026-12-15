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
