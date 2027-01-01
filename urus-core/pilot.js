'use strict';
const {randomUUID,createHash}=require('node:crypto');
const tenant='urus-pilot';
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
async function json(url,token,body){
 const r=await fetch(url,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(30000),
 headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw Error('HTTP_'+r.status);
 return r.json();
}
function gateway(adapter){
 return async function invoke(model_id,messages,tools,tenant_id){
  const out={request_id:randomUUID(),tenant_id,model_id,status:'error',text:'',tool_calls:[],
   usage:{input_tokens:null,output_tokens:null,cost_usd:null},error:null};
  const fail=code=>({...out,error:{code,retryable:['TIMEOUT','RATE_LIMIT','PROVIDER'].includes(code),message:code}});
  if(tenant_id!==tenant||model_id!=='principal'||process.env.URUS_PILOT_DISABLED==='1')return fail('DENIED');
  if(!Array.isArray(tools)||tools.length)return fail('UNSUPPORTED');
  if(!Array.isArray(messages)||!messages.length||messages.some(m=>!m||!['system','user'].includes(m.role)||typeof m.content!=='string'))return fail('INVALID_INPUT');
  if(JSON.stringify(messages).length>10000)return fail('CONTEXT_LIMIT');
  try{
   const a=await adapter(messages);
   if(!a?.text?.trim()||a.calls?.length||a.finish!=='stop')return fail('INVALID_RESPONSE');
   return {...out,status:'ok',text:a.text,usage:{...out.usage,input_tokens:a.input??null,output_tokens:a.output??null}};
  }catch(e){return fail(e.name==='TimeoutError'?'TIMEOUT':e.message==='HTTP_429'?'RATE_LIMIT':e.message==='HTTP_401'?'AUTH':'PROVIDER')}
 };
}
async function deepseek(messages){
 const key=process.env.DEEPSEEK_API_KEY;
 if(!key)throw Error('HTTP_401');
 const r=await json('https://api.deepseek.com/chat/completions',key,{
 model:process.env.URUS_PILOT_MODEL||'deepseek-v4-flash',messages,max_tokens:1800,thinking:{type:'disabled'}});
 const c=r.choices?.[0];
 return {text:c?.message?.content,calls:c?.message?.tool_calls,finish:c?.finish_reason,input:r.usage?.prompt_tokens,output:r.usage?.completion_tokens};
}
const invoke=gateway(deepseek);
async function gmail(){
 const token=process.env.URUS_PILOT_GMAIL_TOKEN;
 if(!token)return 'not_configured';
 try{
 const p=await json('https://gmail.googleapis.com/gmail/v1/users/me/profile',token);
 return p.emailAddress==='somosurus@gmail.com'?'verified':'wrong_account';
 }catch{return 'unavailable'}
}
module.exports={gateway,invoke,gmail,tenant,hash,json};
async function smoke(){
 const messages=[{role:'user',content:'Restaurante ficticio abre de 11 a.m. a 9 p.m. ¿A qué hora abre? Responde solo en formato HH:MM de 24 horas.'}];
 const simulated=gateway(async()=>({text:'11:00',finish:'stop'}));
 const a=await simulated('principal',messages,[],tenant);
 const b=await invoke('principal',messages,[],tenant);
 console.info('URUS_GATE_TEST',JSON.stringify({simulated:a.text==='11:00',deepseek:b.text.trim()==='11:00',error:b.error?.code,usage:b.usage,gmail:await gmail()}));
}
module.exports.smoke=smoke;
