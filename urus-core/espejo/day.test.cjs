'use strict';
const {PGlite}=require('@electric-sql/pglite');
const express=require('express');
const puppeteer=require('puppeteer-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const db=new PGlite(),app=express(),uid=randomUUID();
const read=f=>fs.readFileSync(__dirname+'/sql/'+f+'.sql','utf8');
const pool={connect:async()=>({query:(...a)=>db.query(...a),release(){}})};
let server,browser,calls=0,invalid=0,requests=0,expire=false;
async function test(){
 await db.exec('CREATE TABLE public.users(id uuid PRIMARY KEY,email text);INSERT INTO public.users VALUES(\''+uid+'\',NULL);CREATE ROLE espejo_app;'+
 read('001_urus_espejo')+read('003_learning')+read('grants')+read('003_grants')+'SET ROLE espejo_app;');
 app.use(express.json(),express.static(__dirname+'/../../public'));
 app.post('/v1/auth/login',(_,res)=>res.json({token:'demo-jwt'}));
 const routes=require('./index').handlers({query:async()=>({rows:[{id:uid}]})},pool,async()=>{calls++;return 'Respuesta de prueba'});
 app.use('/api',(req,res,next)=>{
  requests++;
  if(req.headers.authorization!=='Bearer demo-jwt'||req.headers['x-studio-password']!=='demo-key'){invalid++;return res.sendStatus(401)}
  if(expire)return res.status(401).json({});
  req.user={id:uid,email:'demo@example.invalid'};next();
 });
 app.get('/api/espejo/live',routes.live);
 app.get('/api/espejo/goals',routes.goals);
 app.put('/api/espejo/goals',routes.saveGoals);
 app.post('/api/chat',routes.chat);
 app.patch('/api/espejo/habits/:id',routes.habit);
 app.post('/api/espejo/reviews/:id',routes.review);
 server=app.listen(0,'127.0.0.1');
 browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||await require('@sparticuz/chromium').default.executablePath(),headless:true,args:['--no-sandbox']});
 const page=await browser.newPage(),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:1360,height:880});
 const wait=text=>page.waitForFunction(t=>document.body.innerText.includes(t),{},text);
 const click=async text=>{
  await page.waitForFunction(t=>Array.from(document.querySelectorAll('button')).some(b=>b.innerText===t&&b.offsetWidth&&!b.disabled),{},text);
  await page.evaluate(t=>Array.from(document.querySelectorAll('button')).find(b=>b.innerText===t&&b.offsetWidth&&!b.disabled).click(),text);
 };
 await page.goto('http://127.0.0.1:'+server.address().port+'/brain/espejo/');
 await page.type('#email','demo@example.invalid');await page.type('#password','demo');await page.type('#key','demo-key');
 await click('Entrar a Mi día →');await wait('Definir mis objetivos');
 assert.equal(calls,0);
 await page.type('#message','Hola');await click('↑');await wait('Respuesta de prueba');
 await click('Definir mis objetivos →');await page.waitForSelector('dialog[open] input');
 for(const group of [['Autonomía','Negocio propio'],['Ventas','Piloto URUS','Presentar demo'],['Preparar la reunión','Validar el costo con Santiago']]){
  const fields=await page.$$('#fields input');
  assert.equal(fields.length,group.length);
  for(const [i,text] of group.entries())await fields[i].type(text);
  await click(group.length===2&&group[0]==='Preparar la reunión'?'Guardar objetivos':'Continuar →');
 }
 await wait('3 movimientos de hoy');await wait('Calibración de 7 días');
 await click('Capturar idea');await page.type('#message','Nueva aplicación');await click('↑');await wait('Idea aparcada.');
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
 await db.exec(`RESET ROLE; UPDATE espejo.users SET calibration_days=0;
 UPDATE espejo.review_spaced_queue SET due_at=now()-interval '2 hours' WHERE reviewed_at IS NULL; SET ROLE espejo_app;`);
 await click('Actualizar ↻');await wait('Operación');
 await click('Marcar repaso');await page.waitForFunction(()=>!document.body.innerText.includes('Marcar repaso'));
 await click('Cerrar mi día');await wait('borrador');
 await click('Comenzar mi día · Ancla AM');await wait('Ancla de hoy');
 await click('Chequear decisión');await wait('alternativas');
 await click('Ver mi espejo');
 const n=requests;await new Promise(r=>setTimeout(r,400));assert.equal(requests,n);
 assert.equal(invalid,0);assert.equal(calls,1);
 expire=true;await click('Actualizar ↻');await wait('Verifica tu cuenta');
 assert.equal(await page.$eval('#thread',x=>x.textContent),'');
 assert.deepEqual(errors,[]);
 console.log('OK: browser, handlers, PGlite, goals, idea, habits, review, session, desktop/mobile. LLM mock calls:',calls);
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close();await db.close()});
