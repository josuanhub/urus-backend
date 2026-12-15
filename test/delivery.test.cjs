const test=require('node:test'),assert=require('node:assert/strict')
const {measurement,analyze}=require('../urus-core/scan-factory')
const {filesFor,pilots,operator}=require('../urus-core/delivery')
const {review}=require('../services/studio-review')
test('La estimación descarta cifras no citadas y preguntas del entrevistador',()=>{
 const t='80 recibos al mes, 6 minutos cada uno.'
 const m={frecuencia:'mes',volumen:{valor:80,cita:t},minutos:{valor:6,cita:t},minutos_despues:{valor:2,cita:'2 minutos'}}
 assert.equal(measurement(t+'\nURUS · ¿2 minutos?',m).after,null)
 assert.equal(measurement(t,m).count,80)
 assert.equal(measurement('sin medición',m),null)
})
test('Contabilidad sin tarea concreta necesita una aclaración',async()=>{
 const r=await analyze({name:'Demo',transcript:'Me toma mucho tiempo la contabilidad'},async()=>JSON.stringify({resumen_ejecutivo:'demo',procesos:[{nombre:'Cierre'}]}))
 assert.match(r.questions[0],/comprobantes/)
})
test('Vercel solo recibe archivos de interfaz, sin memoria del operador',async()=>{
 const files=await filesFor({title:'App',html:'x',css:'y',js:'z',chat:'INTERNAL'},require('crypto').randomUUID())
 assert.equal(files.length,3);assert.ok(!JSON.stringify(files).includes('INTERNAL'))
 assert.match(files[1].data,/app.json/);new (require('vm').Script)(files[1].data)
})
test('Código de piloto revocable y control de versión con base simulada',async()=>{
 const routes={},router={post:(path,fn)=>routes[path]=fn}
 let hash,version=0
 const pool={query:async(sql,args)=>{
  if(sql.startsWith('SELECT result'))return {rows:[{app:{title:'A'}}]}
  if(sql.startsWith('INSERT INTO os_client_pilots')){hash=args[1];return {rows:[{expires_at:'test'}]}}
  if(sql.startsWith('UPDATE os_client_pilots SET access_hash'))hash=null
  if(sql.includes('WHERE access_hash=$1')){
   assert.match(sql,/expires_at>now/)
   if(!hash||args[0]!==hash)return {rows:[]}
   if(sql.startsWith('UPDATE')){if(args[2]!==version)return {rows:[]};version++}
   return {rows:[{version,data:null}]}
  }
  return {rows:[]}
 }}
 operator(router,pool,f=>f,'/editor','TRUE');pilots(router,pool)
 async function call(path,body,token){
  let value;const res={set(){},status(){return this},json(v){value=v},sendStatus(s){value=s}}
  await routes[path]({body,get:()=>token,params:{id:'app'}},res);return value
 }
 const send=mode=>call('/editor/delivery',{approved:true,mode,version:{}})
 const {secret}=await send('pilot')
 assert.notEqual(secret,hash)
 const save={op:'save',data:{},version:0}
 assert.equal((await call('/client-pilot',save,secret)).version,1)
 assert.equal(await call('/client-pilot',save,secret),409)
 assert.equal(await call('/client-pilot',{op:'load'},'a'.repeat(64)),403)
 await send('revoke');assert.equal(await call('/client-pilot',{op:'load'},secret),403)
})
test('Studio detecta almacenamiento incompatible y controles duplicados',()=>{
 assert.equal(review({html:'<p id="a"></p><p id="a"></p>',js:'localStorage.clear()'}).length,2)
})
