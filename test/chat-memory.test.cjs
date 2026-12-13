const test=require('node:test'), assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dir=process.cwd();
function setup(mode) {
 let chat, prompt, calls=0;
 const router={use(){},get(){},delete(){},post(p,...args){if(p==='/chat')chat=args.at(-1)}};
 const env={OPENAI_API_KEY:'mock',URUS_CHAT_EMBEDDINGS:mode};
 const mod={exports:{}};
 const mocks={express:{Router:()=>router,json:()=>()=>{}},'./urus-gateway':{callModelChain:async ({messages})=>{prompt=JSON.stringify(messages);return {text:'ok'}}},openai:{default:class{embeddings={create:async()=>{calls++;if(mode==='fail')throw Error('quota');return {data:[{embedding:[1,2]}]}}}}}};
 vm.runInNewContext(fs.readFileSync(path.join(dir,'urus-chat.js'),'utf8'),{module:mod,process:{env},console,require:x=>mocks[x]||require(x.startsWith('.')?path.resolve(dir,x):x),setImmediate:()=>{}});
 const logs=[];
 mod.exports({query:async(sql,args)=>{
  logs.push([sql,args]);
  if(sql.includes('ts_rank'))return {rows:args[1].includes('santiago')?[{content:sql.includes("type = 'conversation'")?'Santiago protocolos antiguos':'Santiago dato sin vector',type:'fact',created_at:new Date()}]:[]};
  if(sql.includes('<=>'))return {rows:[{content:'resultado semántico',similarity:0.9,created_at:new Date()}]};
  return {rows:[]};
 }});
 return async()=>{
 let data;
 await chat({body:{message:'¿Qué recuerdas sobre Santiago?',session_id:'test'}},{status(){return this},json(d){data=d}});
 assert.equal(data.ok,true,JSON.stringify(data));
 assert.match(prompt,/protocolos antiguos/);assert.match(prompt,/dato sin vector/);
 const text=logs.filter(([s])=>s.includes('ts_rank'));
 assert.ok(text.length>=2);for(const [s,a] of text){assert.match(s,/source = \$1/);assert.equal(a[0],'urus');assert.equal(a[1],'santiago')}
 assert.equal(data.pasado_usado,mode==='on'?2:1);
 if(mode==='on')assert.match(prompt,/resultado semántico/);
 return calls;
 };
}
for(const mode of ['off','fail','on']) test(mode,async()=>{const ask=setup(mode);assert.equal(await ask(),mode==='off'?0:1);if(mode==='fail')assert.equal(await ask(),1)});
