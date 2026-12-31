'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {indexFile}=require('../services/studio-atlas');
const {trace,investigate}=require('../services/studio-dialog-investigate');
const index={sha:'version',links:[],unresolved:[],files:[
 indexFile('server.js',"require('./services/accounts')(app);\napp.use('/tools',require('./services/a')(pool));\napp.use('/tools',require('./services/b')(pool));"),
 indexFile('public/main.js',"fetch('/other/session',{method:'DELETE'})"),
 indexFile('services/accounts.js',"app.delete('/other/session',auth,clear)"),
 indexFile('services/a.js',"router.get('/jobs',list)"),
 indexFile('services/b.js',"router.post('/jobs',create)"),
 indexFile('urus-core/scan.js','')
]};
test('resuelve un registro directo aunque no comparta el prefijo del cliente',()=>{
 const check=trace(index).find(c=>c.type==='request');
 assert.equal(check.key,'DELETE /other/session');assert.match(check.refs[1],/server.js:L1 → services\/accounts.js:L1/);
});
test('dos módulos con prefijo compartido solo coinciden si coinciden verbo y ruta',()=>{
 assert.match(trace(index).find(c=>c.type==='prefix').text,/Descarté/);
 const files=index.files.map(f=>f.file==='services/b.js'?indexFile(f.file,"router.get('/jobs',list)"):f);
 assert.match(trace({files}).find(c=>c.type==='prefix').text,/Posible coincidencia literal en GET \/tools\/jobs/);
});
function options(){
 return {index,base:{sha:index.sha,files:index.files.map(f=>f.file)},facts:{goal:'Audita el repositorio',inventory:'6 archivos',context:{'public/main.js':{blocks:[{first:1,code:'start()'}]}},calls:[],mounts:[],verifiedTools:['QuickJS · test']},
 repo:{read:async(p,sha)=>{assert.notEqual(p,'server.js');assert.equal(sha,index.sha);return "router.get('/jobs',list)"}},
 generate:async p=>p.includes('revisor independiente')?JSON.stringify({reviews:[{n:1,text:'Los métodos son distintos.',status:'descartada',ids:['S2']}]}):JSON.stringify({findings:[{text:'Alerta preliminar',ids:['S1']}]}),
 guard:async()=>{},event:async()=>{},limit:2,runner:{run:async name=>{assert.equal(name,'business-scan');return ['caso aislado']}}};
}
test('busca contraejemplos en archivos relacionados y retira la hipótesis inicial',async()=>{
 const r=await investigate(options());
 assert.equal(r.testResults.length,2);assert.ok(r.consulted.includes('services/b.js'));
 assert.match(r.plan,/Los métodos son distintos/);assert.doesNotMatch(r.plan,/Alerta preliminar/);
 assert.ok(r.reviewed);assert.equal(r.files,undefined);
});
test('no excede el presupuesto, conserva fallos y descarta hipótesis sin verificación',async()=>{
 const opts=options();let n=0;
 const r=await investigate({...opts,limit:1,generate:(...a)=>{n++;return opts.generate(...a)},runner:{run:async()=>{throw Error('raw')}}});
 assert.equal(n,1);assert.equal(r.failed.length,1);assert.equal(r.reviewed,false);assert.doesNotMatch(r.plan,/Alerta preliminar|raw/);
});
test('cambio de revisión y cancelación detienen la investigación',async()=>{
 await assert.rejects(investigate({...options(),base:{sha:'nueva'}}),/rama cambió/);
 await assert.rejects(investigate({...options(),guard:async()=>{throw Error('Cancelado')}}),/Cancelado/);
});
