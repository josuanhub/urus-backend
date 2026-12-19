'use strict';
process.env.ESPEJO_DAILY_CALLS='8';
process.env.ESPEJO_DAILY_TOKENS='16000';
const {PGlite}=require('@electric-sql/pglite');
const express=require('express');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const db=new PGlite(),app=express(),uid=randomUUID();
const read=f=>fs.readFileSync(__dirname+'/sql/'+f+'.sql','utf8');
const pool={connect:async()=>({query:(...a)=>db.query(...a),release(){}})};
const second=randomUUID();
let server,browser,calls=0,invalid=0,requests=0,expire=false;
async function test(){
 await db.exec('CREATE TABLE public.users(id uuid PRIMARY KEY,email text);INSERT INTO public.users VALUES(\''+uid+'\',NULL);CREATE ROLE espejo_app;'+
 read('001_urus_espejo')+read('003_learning')+read('005_daily')+read('grants')+read('003_grants')+read('005_grants')+'SET ROLE espejo_app;');
 await db.exec(`RESET ROLE; INSERT INTO public.users VALUES('${second}',NULL); SET ROLE espejo_app;`);
 app.use(express.json(),express.static(__dirname+'/../../public'));
 app.get('/api/espejo/access',(req,res)=>res.status(req.headers['x-studio-password']==='demo-key'?200:401).json({}));
 app.use('/v1/os-brain',(_,res)=>res.json({ok:true,projects:[{name:'Proyecto piloto',slug:'pilot',id:'demo'}],agents:[],skills:[],runs:[]}));
 let registered;
 app.use('/v1/auth',(req,res,next)=>{
  if(!req.body.email.endsWith('@device.invalid'))return next();
  if(req.path==='/signup'){
   if(registered)return res.sendStatus(409);
   registered=req.body;
  }else if(JSON.stringify(registered)!==JSON.stringify(req.body))return res.sendStatus(401);
  res.json({token:'second-jwt'});
 });
 app.post('/v1/auth/signup',(req,res)=>req.body.email.startsWith('second')?res.status(409).json({}):res.json({token:'demo-jwt'}));
 app.post('/v1/auth/login',(req,res)=>req.body.password==='incorrecta'?res.status(401).json({}):res.json({token:req.body.email.startsWith('second')?'second-jwt':'demo-jwt'}));
 const routes=require('./index').handlers({query:async()=>({rows:[{id:uid}]})},pool,async(message,context)=>{calls++;
 if(message.includes('valido un cliente')){
  assert.equal(context.selectedBrainProject,'Proyecto piloto');
  return 'Respuesta de prueba\nPLAN: ["Visión nueva","Horizonte","Meta","Piloto","Oferta","Reunión","Llamar"]';
 }
 return 'Respuesta de prueba'});
 process.env.JWT_SECRET=randomUUID();
 const session=require('./browser');
 app.use('/api',(req,res,next)=>{if(req.headers['x-studio-password']!=='demo-key')return res.sendStatus(401);next()});
 app.use('/api',session.identity((req,res,next)=>{
  requests++;
  if(!['Bearer demo-jwt','Bearer second-jwt'].includes(req.headers.authorization)||req.headers['x-studio-password']!=='demo-key'){invalid++;return res.sendStatus(401)}
  if(expire)return res.status(401).json({});
  req.user={id:req.headers.authorization==='Bearer demo-jwt'?uid:second,email:'demo@example.invalid'};next();
 }));
 app.post('/api/espejo/session',session.save);
 app.post('/api/espejo/start',routes.start);
 app.get('/api/espejo/live',routes.live);
 app.get('/api/espejo/goals',routes.goals);
 app.put('/api/espejo/goals',routes.saveGoals);
 app.post('/api/chat',routes.chat);
 app.put('/api/espejo/checkout',routes.checkout);app.post('/api/espejo/initiatives/:kind',routes.initiative);
 app.patch('/api/espejo/habits/:id',routes.habit);
 app.post('/api/espejo/reviews/:id',routes.review);
 server=app.listen(0,'127.0.0.1');
 browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||await require('@sparticuz/chromium').default.executablePath(),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(),errors=[];
 page.setDefaultTimeout(4500);
 page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:1360,height:880});
 const wait=text=>page.waitForFunction(t=>document.body.innerText.includes(t),{},text);
 const click=async text=>{
  await page.waitForFunction(t=>Array.from(document.querySelectorAll('button')).some(b=>b.innerText===t&&b.offsetWidth&&!b.disabled),{},text);
  await page.evaluate(t=>Array.from(document.querySelectorAll('button')).find(b=>b.innerText===t&&b.offsetWidth&&!b.disabled).click(),text);
 };
 await page.evaluateOnNewDocument(()=>{window.SpeechRecognition=window.webkitSpeechRecognition=undefined;
 Object.defineProperty(window,'speechSynthesis',{value:{addEventListener(){},getVoices:()=>[],speak(u){window.spoken=u.text;u.onend()},cancel(){}}});
 window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}});
 await page.goto('http://127.0.0.1:'+server.address().port+'/brain/espejo/');
 await wait('¿Qué quieres resolver hoy?');
 if(process.env.DAY_SHOTS)await page.screenshot({path:'/tmp/first.png',fullPage:true});
 await page.click('#steps .step');
 await page.click('#recover');await page.click('#skip');
 assert.equal(await page.$eval('#count',x=>x.textContent),'1 / 3');
 await click('Escuchar');assert.ok(await page.evaluate(()=>window.spoken.includes('resolver')));
 await click('Mis objetivos');await click('Conseguir mi primer cliente');await click('Conseguir una reunión');
 await click('Usar ese paso');await wait('Usar plan ahora');
 assert.equal(requests,0);
 await page.reload();await wait('¿Qué quieres resolver hoy?');
 const original='URUS, analiza mi situación actual. Quiero conseguir mi primer cliente y generar ingresos. Hazme una pregunta a la vez, identifica qué me está frenando y dirige mi día.';
 await page.evaluate(text=>{
  window.confirm=()=>true;
  window.SpeechRecognition=class{
   start(){
    const tail=text.slice(text.indexOf('actual')).replace(/[.,]/g,'');
    this.onresult({results:[[{transcript:text}],[{transcript:tail}]]});
    this.onresult({results:[[{transcript:text+' '+tail}]]});this.onend();
   }
   abort(){}
  };
 },original);
 await click('● Grabar');assert.equal(await page.$eval('#message',x=>x.value),original);
 await click('↑');await wait('¿ya tienes a alguien');
 assert.equal(requests,0);assert.ok(!(await page.$eval('#thread',x=>x.innerText)).includes('URUS, analiza'));
 await page.click('#steps .step');
 await click('Entrar para usar DeepSeek');
 await page.type('#email','demo@example.invalid');await page.type('#password','incorrecta');await page.type('#key','demo-key');
 await click('Entrar a Mi día →');await wait('Correo o contraseña personal incorrectos');
 await page.click('#continueLocal');assert.equal(await page.$eval('#count',x=>x.textContent),'1 / 3');
 await click('Entrar para usar DeepSeek');await page.type('#email','demo@example.invalid');
 await click('Crear mi cuenta');await page.type('#password','test-demo-123');
 await click('Crear cuenta y entrar →');await wait('Enviar ahora');
 assert.equal(await page.$eval('#message',x=>x.value),original);
 await page.evaluate(()=>{window.SpeechRecognition=undefined});
 await click('Mis objetivos');await click('Conseguir mi primer cliente');await click('Conseguir una reunión');
 await page.type('#message','Validar el costo con Santiago');await click('↑');
 await wait('Guardar plan');assert.equal(await page.$$('#choices li').then(x=>x.length),7);
 await click('Guardar plan');await wait('3 movimientos de hoy');
 assert.equal(calls,0);
 await wait('Día 1');
 for(let i=2;i<=7;i++){
  await db.exec("RESET ROLE; UPDATE espejo.users SET day_one_date=day_one_date-1; SET ROLE espejo_app;");
  await click('Actualizar ↻');await wait('Día '+i+' · Calibración');
 }
 await wait('3 movimientos de hoy');await wait('Calibración de 7 días');
 await db.exec("RESET ROLE; UPDATE espejo.users SET day_one_date=day_one_date-1; SET ROLE espejo_app;");
 await click('Actualizar ↻');await wait('Día 8 · Operación');
 await click('Mis objetivos');await page.type('#message','URUS, analiza mi situación actual');await click('↑');await wait('Respuesta de prueba');
 await click('Idea');await page.type('#message','Nueva aplicación');await click('↑');await wait('Idea aparcada.');
 await click('Aceptar');await wait('Hábitos activos');
 await click('Modificar');await page.type('#panel input[aria-label]',' cada lunes');await click('Guardar hábito');
 await wait('cada lunes');await click('Descartar');await page.waitForFunction(()=>!document.querySelector('#panel').innerText.includes('Hábitos activos'));
 await click('Marcar práctica');await wait('Práctica registrada');
 assert.equal(calls,1);
 for(const width of [1360,390]){
  await page.setViewport({width,height:860});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('#mirror').scrollWidth<=document.querySelector('#mirror').clientWidth));
  if(process.env.DAY_SHOTS)await page.screenshot({path:'/tmp/day'+width+'.png',fullPage:true});
 }
 await db.exec(`RESET ROLE;
 UPDATE espejo.review_spaced_queue SET due_at=now()-interval '2 hours' WHERE reviewed_at IS NULL; SET ROLE espejo_app;`);
 await click('Actualizar ↻');await wait('Operación');
 await click('Marcar repaso');await page.waitForFunction(()=>!document.body.innerText.includes('Marcar repaso'));
 await page.evaluate(()=>{window.confirm=()=>true});
 await click('● Grabar');await wait('Dictado no disponible');
 await page.evaluate(()=>{window.SpeechRecognition=class{
  start(){this.onresult({results:[[{transcript:'Dictado de prueba'}]]});this.onend()}
  abort(){}
 }});
 await click('● Grabar');assert.equal(await page.$eval('#message',x=>x.value),'Dictado de prueba');
 await page.$eval('#message',x=>x.value='');
 await click('Cerrar mi día');await page.waitForSelector('#checkout[open] textarea');
 const notes=['Demo realizada','Enviar propuesta','Redes','Cotización','Validar','Primero llamar'];
 const fields=await page.$$('#pmFields textarea');
 assert.equal(fields.length,6);
 for(const [i,text] of notes.entries())await fields[i].type(text);
 await click('Guardar cierre');await wait('Cierre guardado');
 await db.exec('RESET ROLE; UPDATE espejo.daily_checkouts SET local_day=local_day-1; SET ROLE espejo_app;');
 await click('Ancla AM');await wait('Ancla de hoy');await wait('Cierre de ayer');for(const note of notes)await wait(note);
 await click('Decisión');await wait('alternativas');
 await click('Comparar escenarios a 12 meses');
 for(const v of ['Vender el piloto','clientes','1 3 5','0 1 2']){await page.click('#message');await page.keyboard.type(v);await click('↑')}
 await click('Guardar escenarios');await wait('Escenarios guardados');
 await click('Mi regla');await page.type('#message','Validar antes de construir');await click('↑');await click('Guardar regla');
 await page.waitForFunction(()=>document.querySelector('#turns').textContent.includes('Validar antes de construir'));

 const n=requests;await new Promise(r=>setTimeout(r,400));assert.equal(requests,n);
 assert.equal(invalid,0);assert.equal(calls,1);
 await page.click('#mirror summary');expire=true;await click('Actualizar ↻');await wait('Verifica tu cuenta');
 assert.ok(!(await page.$eval('#thread',x=>x.textContent)).includes('Santiago'));await click('Entrar a mi cuenta');
 expire=false;
 await page.type('#email','second@example.invalid');await page.type('#password','demo');await page.type('#key','demo-key');
 await click('Crear mi cuenta');await page.type('#password','test-demo-123');
 await click('Crear cuenta y entrar →');await wait('Ese correo ya tiene cuenta');
 await page.type('#password','demo');await click('Entrar a Mi día →');
 await wait('¿Qué quieres resolver hoy?');
 await click('Ancla AM');await wait('Sin cierre de ayer.');
 assert.ok(!(await page.$eval('body',x=>x.innerText)).includes('Santiago'));
 assert.equal(invalid,0);assert.equal(calls,1);
 await page.setViewport({width:1360,height:880});
 await page.goto('http://127.0.0.1:'+server.address().port+'/brain/?test=1');
 await page.type('#pw','demo-key');await page.keyboard.press('Enter');
 await page.waitForSelector('#daily',{visible:true});await page.click('#daily');
 const frame=await (await page.waitForSelector('#personalDay iframe')).contentFrame();
 await frame.waitForSelector('#exit:not([hidden])');
 assert.equal(await frame.$eval('#login',x=>x.hidden),true);
 await frame.click('#exit');
 assert.equal(await frame.$eval('#guide',x=>x.offsetWidth),0);
 await frame.click('#quick');await frame.click('#activate');
 await frame.waitForSelector('#exit:not([hidden]):not(:disabled)');
 assert.ok(registered.password.length>=48);
 assert.equal(calls,1);
 await frame.evaluate(()=>Array.from(document.querySelectorAll('#choices button')).find(x=>x.textContent==='Conseguir mi primer cliente').click());
 await frame.waitForFunction(()=>document.querySelector('#thread').innerText.includes('Respuesta de prueba'));
 await frame.waitForSelector('#projects:not(:disabled)');
 assert.equal(calls,2);
 await frame.click('#projects');
 await frame.waitForFunction(()=>Array.from(document.querySelectorAll('#choices button')).some(x=>x.textContent==='Proyecto piloto'));
 await frame.evaluate(()=>Array.from(document.querySelectorAll('#choices button')).find(x=>x.textContent==='Proyecto piloto').click());
 await frame.type('#message','¿Cómo valido un cliente?');await frame.click('#compose button[type=submit],#compose button:last-child');
 await frame.waitForFunction(()=>document.body.innerText.includes('Respuesta de prueba'));
 assert.equal(calls,3);
 await frame.waitForSelector('#guide:not(:disabled)');
 await frame.evaluate(()=>Array.from(document.querySelectorAll('#choices button')).find(x=>x.textContent==='Revisar plan sugerido').click());
 assert.equal(await frame.$$eval('#choices li',x=>x.length),7);
 assert.ok(!(await frame.$eval('#panel',x=>x.textContent)).includes('Visión nueva'));
 await frame.waitForSelector('#guide:not(:disabled)');
 await frame.click('#guide');
 const choose=async title=>frame.evaluate(t=>Array.from(document.querySelectorAll('#choices button')).find(x=>x.textContent===t).click(),title);
 for(const label of ['Conseguir mi primer cliente','Conseguir una reunión','Usar ese paso','Guardar plan'])await choose(label);
 await frame.waitForSelector('#steps .step:not(:disabled)');
 await frame.waitForFunction(()=>document.querySelector('#panel .mission')?.textContent==='Conseguir mi primer cliente'&&document.querySelector('#exit:not(:disabled)'));
 await frame.click('#steps .step');
 assert.equal(await frame.$eval('#count',x=>x.textContent),'1 / 3');
 await frame.waitForSelector('#exit:not(:disabled)');await frame.click('#exit');
 assert.equal(await frame.$eval('#guide',x=>x.offsetWidth),0);
 await frame.click('#quick');await frame.click('#activate');
 await frame.waitForSelector('#exit:not([hidden]):not(:disabled)');
 assert.equal(await frame.$eval('#count',x=>x.textContent),'1 / 3');
 assert.ok(!(await frame.$eval('body',x=>x.innerText)).includes('Santiago'));
 await frame.evaluate(()=>{
  window.confirm=()=>true;window.countMic=0;
  window.SpeechRecognition=class{
   start(){if(++window.countMic===1){this.onresult({results:[[{transcript:'Dame un paso práctico'}]]});this.onend()}}
   abort(){}
  };
 });
 await frame.click('#hands');
 await frame.waitForFunction(()=>window.countMic===2);
 assert.equal(calls,4);
 await frame.click('#hands');
 assert.equal(await frame.$eval('#voice',x=>x.getAttribute('aria-pressed')),'false');
 await frame.click('#exit');await frame.click('#recover');
 await frame.waitForSelector('#email');
 assert.equal(await frame.$eval('#keyLabel',x=>x.hidden),true);
 await frame.type('#email','demo@example.invalid');await frame.type('#password','demo');
 await frame.click('#submitLogin');await frame.waitForSelector('#exit:not([hidden])');
 await page.click('#dayAgenda');await page.waitForSelector('#desk[open]');
 await page.click('#dismiss');await page.click('#dayBack');await page.click('#daily');
 assert.equal(await frame.$eval('main',x=>x.hidden),false);
 await page.click('#dayBack');await page.click('#logout');
 assert.equal(await page.$('#personalDay iframe'),null);
 assert.deepEqual(errors,[]);
 console.log('OK: login 401, signup, existing email, mission, single Brain entry, agenda and logout');
 console.log('OK: browser, handlers, PGlite, goals, idea, habits, review, session, desktop/mobile. LLM mock calls:',calls);
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close();await db.close()});
