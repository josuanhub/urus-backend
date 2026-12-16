const {fixture}=require('./world.test.cjs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const f=await fixture(),b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await require('@sparticuz/chromium').executablePath(),args:['--no-sandbox']});
 try{
 process.env.WORLD_PUBLIC_ORIGIN='https://test.example';process.env.WORLD_PUBLIC_SECRET=require('node:crypto').randomUUID();
 const page=await b.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(12000);page.on('pageerror',e=>console.error(e.message));
 // Local reverse proxy for a secure browser origin. Preserve Chromium's actual Origin.
 await page.route('https://test.example/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  const response=await route.fetch({url:f.url+url.pathname+url.search,headers:await request.allHeaders()});
  await route.fulfill({response});
 });
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 await page.goto(process.env.WORLD_PUBLIC_ORIGIN+'/v1/os-brain/world/open');
 assert.ok(await page.isVisible('#space'));
 assert.doesNotMatch(await page.innerText('body'),/Brain|Agentes|Expedientes|Solicitudes/);
 await click('Quiero hablar con URUS');
 await page.fill('#person','Sara');await page.fill('#company','Norte');await page.fill('#place','PR');
 await click('Ver descubrimientos');await page.getByRole('article').getByText('Textiles del Norte',{exact:false}).waitFor().catch(async e=>{console.log(await page.innerText('body'));throw e});
 assert.doesNotMatch(await page.innerText('body'),/Privado fundador/);
 await click('Profundizar en este hallazgo');await page.fill('#transcript','Repito medidas. 30 minutos');
 await click('Enviar respuesta');await click('Solicitar implementación');
 await page.getByText('Tu solicitud está en revisión.').waitFor();
 assert.equal((await f.db.query("SELECT doc->>'visitor' AS visitor FROM os_business_scans")).rows[0].visitor,'Sara');
 console.log('OK apertura móvil, evidencia, conversación y solicitud');
 }finally{await b.close();await f.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
