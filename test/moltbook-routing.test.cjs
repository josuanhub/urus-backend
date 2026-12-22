const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const calls = [], writes = [];
let failure;
class Client {
  constructor(options) {
    this.chat = { completions: { create: async payload => {
      calls.push({ url: options.baseURL, payload });
      if (failure === calls.length) throw Object.assign(new Error(), {status:404});
      return {choices:[{finish_reason:failure==='length'?'length':'stop',
        message:{content: failure==='empty'?'':'Lectura de estrategia '+calls.length}}]};
    }}};
  }
}
const load = Module._load;
let controller;
try {
  Module._load = function(name,...args) {
    if(name==='openai') return {default:Client};
    return load.call(this,name,...args);
  };
  controller = require('../routes/controllers/moltbook.controller');
} finally { Module._load = load; }

const env = {...process.env};
const pool = global.__URUS_DB__;
test.beforeEach(()=>{
  calls.length=writes.length=0;
  failure=null;
  process.env.URUS_DEFAULT_MODEL='deepseek-v4-flash';
  process.env.OPENAI_API_KEY=process.env.DEEPSEEK_API_KEY='offline';
  process.env.URUS_AUTONOMOUS_SECRET='offline';
  global.__URUS_DB__={query:async(sql,args)=>writes.push(args)};
});
test.afterEach(()=>{
  global.__URUS_DB__=pool;
  for(const k of ['URUS_DEFAULT_MODEL','DEEPSEEK_API_KEY','OPENAI_API_KEY','URUS_AUTONOMOUS_SECRET']){
    if(env[k]===undefined) delete process.env[k]; else process.env[k]=env[k];
  }
});
async function send(body={message:'prioridad'},headers={}){
  const res={code:200,status(code){this.code=code;return this},json(data){this.data=data}};
  await controller.message({body,headers},res);
  return res;
}
test('DeepSeek, deliberación cruzada y síntesis',async()=>{
  const r=await send({message:'estrategia miedo equipo'});
  assert.equal(r.code,200);
  assert.equal(calls.length,5);
  assert.ok(calls.every(c=>c.url==='https://api.deepseek.com' && c.payload.model==='deepseek-v4-flash'));
  assert.deepEqual(r.data.loop.consulted_names,['AURION','MIRA','VORLAN']);
  assert.match(calls[3].payload.messages[1].content,/MIRA:[\s\S]*VORLAN:/);
  assert.match(calls[4].payload.messages[1].content,/Lectura de estrategia 4/);
  assert.ok(writes.some(a=>a[0]==='message_approved'));
});
test('OpenAI conserva su proveedor',async()=>{
  process.env.URUS_DEFAULT_MODEL='gpt-4o-mini';
  const r=await send();
  assert.equal(r.data.consulted_agents[0].source,'openai');
  assert.ok(calls.every(c=>!c.url));
});
for(const fail of [1,3,'length','empty']) test('fallo visible sin falsa aprobación '+fail,async()=>{
  failure=fail;
  const r=await send();
  assert.equal(r.code,503);
  assert.equal(r.data.output,undefined);
  assert.ok(writes.some(a=>a[0]==='model_failed'));
  assert.ok(!writes.some(a=>['message_approved','agent_to_human'].includes(a[0])));
});
test('mensaje bloqueado sin consumo',async()=>{
  assert.equal((await send({message:'violencia'})).code,400);
  assert.equal(calls.length,0);
});
test('ambos accesos autónomos exigen autorización',async()=>{
  for(const mode of ['autonomous','AUTONOMOUS'])assert.equal((await send({mode})).code,401);
  assert.equal(calls.length,0);
});
test('ciclo autorizado y política de entrada',async()=>{
  const h={'x-urus-secret':'offline'};
  assert.equal((await send({mode:'autonomous',seed:'violencia'},h)).code,400);
  assert.equal(calls.length,0);
  assert.equal((await send({mode:'autonomous'},h)).data.mode,'autonomous');
  assert.ok(writes.some(a=>a[0]==='autonomous_cycle_completed'));
});
