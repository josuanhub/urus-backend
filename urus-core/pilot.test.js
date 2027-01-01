const test=require('node:test'),assert=require('node:assert/strict');
const {gateway,tenant}=require('./pilot');
const msg=[{role:'user',content:'hora'}];
test('proveedor alternativo',async()=>{
 const provider=async()=>({answer:'11:00'});
 const call=gateway(async()=>({text:(await provider()).answer,finish:'stop'}));
 assert.equal((await call('principal',msg,[],tenant)).text,'11:00');
});
test('sin acceso cruzado, herramientas ni exceso de contexto',async()=>{
 let calls=0;
 const call=gateway(()=>calls++);
 for(const args of [[msg,[],'otro'],[msg,['send'],tenant],[[{role:'user',content:'a'.repeat(11000)}],[],tenant]])
 assert.equal((await call('principal',...args)).status,'error');
 assert.equal(calls,0);
});
test('bloquear acciones propuestas y truncamiento',async()=>{
 for(const data of [{finish:'stop',calls:[{}]},{finish:'length'}]){
 const r=await gateway(async()=>({text:'hola',...data}))('principal',msg,[],tenant);
 assert.equal(r.error.code,'INVALID_RESPONSE');
 }
});
