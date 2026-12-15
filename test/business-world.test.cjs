const test=require('node:test'), assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const script=fs.readFileSync(__dirname+'/../public/brain/business.html','utf8').split('<script>')[1].split('</script>')[0]
function scene(){
 const els={},context=vm.createContext({crypto:require('node:crypto'),document:{getElementById:id=>els[id]??={parentElement:{},getContext:()=>({setTransform(){}})}},window:{},innerWidth:1200,innerHeight:800,devicePixelRatio:1,requestAnimationFrame(){},addEventListener(){},scrollTo(){},URLSearchParams,location:{hash:'',search:''},clearTimeout})
 vm.runInContext(script,context)
 return s=>vm.runInContext(s,context)
}
test('Tiempo y retorno distinguen caja y capacidad',()=>{
 const run=scene()
 const text=run("impact({hours:'20',after:'5',rate:'25'})")
 assert.match(text,/65.0 h/);assert.doesNotMatch(text,/ROI/)
 assert.match(run("impact({hours:'20',after:'5',cash:'200',price:'1200',monthly:'0'})"),/100.0 %/)
})
test('Expediente de prueba, análisis y construcción autorizada con servicios simulados',async()=>{
 const run=scene()
 await run(`globalThis.history={replaceState(){}}
 globalThis.confirm=()=>true
 const calls=[]
 api=async(path,data)=>{
 calls.push([path,data])
 if(path==='/scans/factory')return {analysis:{summary:'ventas',processes:[],modules:['Seguimiento'],questions:[],scope:'Registrar ventas',preview:['Pedido','Inicial','Enviar','Enviado']}}
 if(path==='/scans')return {rev:rev+1}
 if(path.endsWith('/build'))return {run_id:key,rev:rev+1}
 return {run:{status:'completed',result:{factory:{app:{}}},events:[{type:'step_done',step:'constructor'}]}}
 }
 task=fn=>fn()
 page(1);d.name='Cliente cero';d.transcript='Quiero seguimiento comercial'
 analyze()`)
 assert.equal(run('n'),2)
 run("page(3);page(4);d.terms='Una semana';d.monthly='0';d.price='500'")
 await run('review()')
 assert.equal(run("calls.some(([p])=>p.endsWith('/build'))"),false)
 await run('page(6);build()')
 assert.equal(run('n'),7)
 assert.match(run("$('result').innerHTML"),/platform.html/)
 run('toggle();for(let j=1;j<=9;j++)pick(j);replay(0);replay(null)')
 assert.equal(run('calls.length'),5)
})
test('Studio valida el símbolo antes de entregar un destino',async()=>{
 const studio=require('../services/studio-orchestrator')
 const v=await studio.planStudioTask('planStudioTask',async()=>JSON.stringify({plan:'revisar',target:{file:'services/studio-orchestrator.js',symbol:'planStudioTask'}}))
 assert.equal(v.target.symbol,'planStudioTask')
 assert.equal(v.preflight.sha256.length,64)
})

test('El operador puede avanzar sin calcular horas ni inventar precios',()=>{
 const run=scene()
 run("analysis={measurement:{period:'mes',count:80,minutes:6,after:null},modules:['A','B'],scope:'Piloto',processes:[]};defaults()")
 assert.match(run('impact(d)'),/8.0 h/)
 assert.equal(run('d.price'),'1400')
 assert.equal(run('d.monthly'),'300')
 assert.ok(run('d.terms'))
})
