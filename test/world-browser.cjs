// Local only. NODE_PATH must include playwright, @sparticuz/chromium and @electric-sql/pglite.
const {fixture}=require('./world.test.cjs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const f=await fixture(),b=await chromium.launch({executablePath:await require('@sparticuz/chromium').executablePath(),args:['--no-sandbox']});
 try{
 const url=f.url+'/brain/business.html',op=await b.newPage({viewport:{width:1360,height:900}});
 const errors=[];
 const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000)};
 watch(op);await op.goto(url);await op.evaluate(v=>sessionStorage.setItem('brain_pw',v),process.env.STUDIO_PASSWORD);
 const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
 const image=(p,name)=>process.env.QA_IMAGES?p.screenshot({path:process.env.QA_IMAGES+'/'+name+'.png',fullPage:true}):Promise.resolve();
 await op.reload();await image(op,'inicio');
 await click(op,'Investigar antes de la reunión');await op.fill('#company','Norte');await click(op,'Investigar empresa');await op.waitForSelector('#share');
 assert.match(await op.innerText('dialog'),/Privado fundador/);await image(op,'previo');
 const link=await op.inputValue('#share');await click(op,'Cerrar');
 const p=await b.newPage({viewport:{width:375,height:812}});watch(p);
 await p.goto(link);await p.getByText('Es mi empresa').waitFor();
 assert.doesNotMatch(await p.innerText('body'),/Privado fundador/);
 await click(p,'Es mi empresa');await p.getByText('¿Cómo reciben un pedido de telas?').waitFor();await image(p,'entrevista');
 await p.fill('#transcript','Repito medidas');await click(p,'Enviar respuesta');await p.getByText('¿Cuánto tarda?').waitFor();
 await p.reload();await p.getByText('¿Cuánto tarda?').waitFor();await p.fill('#transcript','30 minutos');await click(p,'Enviar respuesta');
 await click(p,'Ver resultado');await image(p,'diagnostico');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),375);
 await click(p,'Solicitar implementación');await p.getByText('Tu solicitud está en revisión.').waitFor();
 await click(op,'Solicitudes');await op.getByText('Revisar expediente →').click();await click(op,'Medir impacto');await click(op,'Revisar recomendación en privado');await op.getByText('Aprobar alcance y construir').waitFor();console.log('OK entrevista, reanudación, mapa y revisión');
 const old=await f.request('world/invite','',{},true);
 const state={step:'talk',name:'Taller',turns:Array.from({length:10},(_,i)=>({question:'Pregunta '+i,answer:'Respuesta '+i})),events:[]};
 await f.db.query('UPDATE os_world_invites SET state=$1::jsonb WHERE id=$2',[JSON.stringify(state),old.id]);
 await p.goto(url+'#visit='+old.token);await p.reload();await p.getByText('Lo que sabemos de Taller').waitFor();
 assert.equal(await p.locator('#transcript').count(),0);
 await op.goto(url+'#reviews');await op.reload();await click(op,'Revisar entrevista · 10 respuestas');
 await op.getByText('Respuesta 9',{exact:true}).waitFor();await click(op,'Guardar y abrir expediente');
 await op.waitForSelector('#transcript');assert.match(await op.inputValue('#transcript'),/Respuesta 9/);
 console.log('OK recuperación privada de diez respuestas en expediente');
 await p.reload();await p.getByText('Ver mis respuestas').waitFor();await p.getByText('Simular cambio de responsable').click();
 await p.getByText('Qué medir').waitFor();
 await op.goto(url);await click(op,'Probar como cliente');await click(op,'Quiero hablar con URUS');
 await op.fill('#person','Sara');await op.fill('#company','Norte');await op.fill('#place','PR');await click(op,'Ver descubrimientos');
 await op.getByText('Ver oportunidad y piloto').click();await op.getByText('Simular cambio de responsable').click();
 await op.getByText('Qué medir').waitFor();await op.getByText('Calcular tiempo dedicado').click();
 await op.getByLabel('Casos por mes').fill('20');await op.getByLabel('Minutos de trabajo por caso').fill('15');
 await op.getByText(/5 horas de trabajo al mes/).waitFor();await click(op,'Profundizar en este hallazgo');
 await op.fill('#transcript','Repito medidas. 30 minutos');await click(op,'Enviar respuesta');await op.getByText('Propuesta de piloto').waitFor();
 assert.doesNotMatch(await op.innerText('body'),/Solicitar implementación|Privado fundador/);
 await click(op,'Salir de práctica');await click(op,'Solicitudes');await click(op,'Ver como cliente');
 await op.getByText('VISTA DEL CLIENTE · INVESTIGACIÓN GUARDADA').waitFor();
 assert.doesNotMatch(await op.innerText('dialog'),/Privado fundador/);
 console.log('OK práctica con búsqueda, resultado tras revisión y vista sin repetir la investigación');
 await op.goto(url);await click(op,'Conversar en vivo');await click(op,'Quiero hablar con URUS');await op.fill('#company','Norte');await click(op,'Buscar mi empresa');await click(op,'Continuar sin referencia');await op.waitForSelector('#transcript');console.log('OK modo en vivo');
 const app={title:'Ensayo',html:'<main><button>Guardar</button></main>',css:'main{width:610px}button{height:44px}',js:'urus.load()'};
 await op.route('**/platforms/**',r=>r.fulfill({json:r.request().url().endsWith('/editor')?{app,turns:[]}:{data:null,version:0}}));
 await op.goto(f.url+'/brain/platform.html#'+require('node:crypto').randomUUID());
 await op.locator('#layout').filter({hasText:/px/}).waitFor();console.log(await op.innerText('#layout'));await click(op,'Vista móvil');await op.getByText(/375 px · desborde/).waitFor();console.log(await op.innerText('#layout'));
 await p.route('**/client-pilot',r=>r.fulfill({json:r.request().postDataJSON().op==='open'?app:{data:null,version:0}}));
 await p.goto(f.url+'/brain/pilot.html');await p.fill('#code','a'.repeat(64));await click(p,'Entrar');await p.frameLocator('iframe').getByText('Guardar').waitFor();assert.doesNotMatch(await p.innerText('body'),/Aplicar cambio|Publicar/);
 assert.deepEqual(errors,[]);console.log('OK piloto privado con datos simulados');
 }finally{await b.close();await f.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
