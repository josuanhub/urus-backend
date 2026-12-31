'use strict';
const {readFile}=require('node:fs/promises'),path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const origin='https://studio.invalid',home=origin+'/studio/';
const htmlFile='public/studio/index.html';
const root=path.resolve(__dirname,'..');
let occupied=false;
const hashes=s=>createHash('sha256').update(s).digest('base64');
const widths=[390,1366];
async function http(port,secret){
 if(!/^[0-9]{1,5}$/.test(String(port))||!Number.isInteger(+port)||port<1||port>65535||!secret)throw Error('Studio sin servidor local');
 const checks=[],project='VERIFY_'+randomUUID().replace(/-/g,'');
 async function request(route,auth,status,valid){
  const response=await fetch('http://127.0.0.1:'+port+route,{headers:auth?{'x-studio-password':secret}:{},redirect:'error',signal:AbortSignal.timeout(6000)});
  if(response.status!==status||!valid(await response.json()))throw Error('Prueba HTTP fallida · '+route.split('?')[0]+' · '+response.status);
  checks.push(route.split('?')[0]+' · HTTP '+status);
 }
 await request('/v1/studio/access',true,200,r=>r.ok===true);
 const prefix='/v1/os-brain/engineering/';
 await request(prefix+'status?project='+project,true,200,r=>Array.isArray(r.rows)&&!r.rows.length);
 await request(prefix+'resume?project='+project,true,200,r=>r.project===project&&!r.id&&!r.turns?.length);
 await request(prefix+'resume?project='+project,false,401,r=>!!r.error);
 return checks;
}
function compare(a,b){
 const {PNG}=require('pngjs'),x=PNG.sync.read(a),y=PNG.sync.read(b);
 if(x.width!==y.width||x.height!==y.height)return 100;
 let changed=0;
 for(let i=0;i<x.data.length;i+=4)if(Math.abs(x.data[i]-y.data[i])+Math.abs(x.data[i+1]-y.data[i+1])+Math.abs(x.data[i+2]-y.data[i+2])>45)changed++;
 return Math.round(changed*10000/(x.width*x.height))/100;
}
async function launch(){
 const chrome=require('@sparticuz/chromium');
 const executablePath=await chrome.executablePath();
 const env={LANG:'C.UTF-8',HOME:'/tmp',TMPDIR:'/tmp'};
 for(const k of ['LD_LIBRARY_PATH','FONTCONFIG_PATH','PATH'])if(process.env[k])env[k]=process.env[k];
 return require('puppeteer-core').launch({executablePath,env,headless:'shell',pipe:true,timeout:15000,protocolTimeout:12000,
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND']});
}
// Only the deployed JS runs. Credentials and user content never enter the browser.
async function render(browser,html,script){
 const ctx=await browser.createBrowserContext();
 try{
  const page=await ctx.newPage(),errors=[],views=[];
  page.setDefaultTimeout(6000);
  await page.setViewport({width:1366,height:820});
  page.on('pageerror',()=>errors.push('Excepción JavaScript'));
  page.on('error',()=>errors.push('Chromium interrumpido'));
  await page.setRequestInterception(true);
  const csp="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; frame-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";
  page.on('request',r=>{
   const reply=(status,type,body)=>r.respond({status,contentType:type,body,headers:{'Content-Security-Policy':csp}}).catch(()=>{});
   if(r.url()===home&&r.isNavigationRequest())return reply(200,'text/html; charset=utf-8',html);
   const url=new URL(r.url());
   if(url.origin!==origin||r.method()!=='GET'||r.resourceType()!=='fetch')return r.abort().catch(()=>{});
   const data={
    '/v1/studio/access':{ok:true},'/v1/os-brain/engineering/files':{files:[],editable:[],sha:'0'.repeat(40)},
    '/v1/os-brain/engineering/status':{rows:[],release:'1.7',railway:{environment:'studio-pruebas'}},
    '/v1/os-brain/engineering/resume':{turns:[],messages:[]},
    '/studio-live-health':{profiles:true,verifiedProfiles:9,profileErrors:[]}
   }[url.pathname];
   if(!data)errors.push('Petición inesperada');
   return reply(data?200:404,'application/json',JSON.stringify(data||{}));
  });
  await page.goto(home,{waitUntil:'domcontentloaded'});
  // Execute trusted assets through the DevTools isolated test driver, never a candidate script.
  await page.evaluate(script);
  await page.evaluate("document.querySelector('#pwd-input').value='local-fixture';login()");
  await page.waitForSelector('#app',{visible:true});
  await page.waitForFunction(()=>document.querySelector('#version-strip')?.textContent.includes('Perfiles IA'));
  await page.evaluate(()=>{const b=document.querySelector('#panel-toggle');if(b.getAttribute('aria-expanded')==='true')b.click()});
  await page.evaluate(()=>{const s=document.createElement('style');s.textContent='*{transition:none!important;animation:none!important;caret-color:transparent!important}#version-strip{visibility:hidden!important}';document.head.append(s);document.activeElement?.blur()});
  for(const width of widths){
   await page.setViewport({width,height:820});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const issues=await page.evaluate(()=>{
    const issues=[];
    for(const id of ['input','send-btn','panel-toggle','mic-btn','prepare-edit-btn']){
     const n=document.getElementById(id),r=n?.getBoundingClientRect();
     if(!r||!r.width||!r.height||r.right>innerWidth+2||r.left< -2||r.bottom>innerHeight+2||r.top<0||n.disabled||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(id+' inaccesible');
    }
    if(document.documentElement.scrollWidth>innerWidth+2)issues.push('desbordamiento horizontal');
    return issues;
   });
   errors.push(...issues.map(t=>width+' px · '+t));
   const png=Buffer.from(await page.screenshot({type:'png'}));
   views.push({width,png});
  }
  await page.click('#panel-toggle');
  if(!await page.evaluate(()=>document.querySelector('#studio-review')?.getBoundingClientRect().width>0))errors.push('Panel no visible');
  return {errors:[...new Set(errors)],views};
 }finally{await ctx.close()}
}
async function run({candidate,drill=false,event=async()=>{},guard=async()=>{}}={}){
 if(occupied)throw Error('Studio ya está verificando otra vista.');
 occupied=true;
 let browser,stage='inicio';
 try{
  const original=await readFile(path.join(root,htmlFile),'utf8');
  const js=await readFile(path.join(root,'public/studio/engineering.js'),'utf8');
  const inline=original.match(/<script>([\s\S]*?)<\/script>/)[1];
  const script=inline+'\n;\n'+js+'\n;void 0';
  await guard();
  stage='chromium';browser=await launch();
  stage='base';const base=await render(browser,original,script);
  if(base.errors.length)throw Error('Prueba base · '+base.errors.join(', '));
  await event('08','Navegador','Controles de Studio · 390 y 1366 px');
  let broken=null,rolledBack=false,repaired=original;
  if(drill){
   stage='ensayo';
   const marker='<style>#send-btn{display:none!important}</style>';
   const trial=original.replace('</head>',marker+'</head>');
   broken=await render(browser,trial,script);
   if(!broken.errors.some(t=>t.includes('send-btn')))throw Error('Prueba sin detección');
   await event('09','Reversión','Copia defectuosa descartada · sin tocar la rama');
   rolledBack=true;
   repaired=trial.replace(marker,'');
   if(repaired!==original)throw Error('Prueba de reversión incompleta');
   await event('03','Corrección','Retirada la regla de prueba que ocultaba Enviar. Se repite en un contexto limpio.');
  }
  await guard();
  stage='resultado';
  const after=await render(browser,candidate??repaired,script);
  if(after.errors.length){
   const restored=await render(browser,original,script);
   if(restored.errors.length||restored.views.some((v,i)=>compare(v.png,base.views[i].png)>1))throw Error('Prueba de restauración visual');
   await event('09','Reversión','Base restaurada y comprobada. Borrador descartado · '+after.errors.slice(0,3).join(', '));
   throw Error('Prueba visual · '+after.errors.slice(0,3).join(', '));
  }
  const visual=after.views.map(({width,png},i)=>{
   const before=(broken||base).views[i].png;
   const image=b=>'data:image/png;base64,'+b.toString('base64');
   return {width,before:image(before),after:image(png),difference:compare(before,png),baselineDifference:compare(base.views[i].png,png)};
  });
  if(drill&&visual.some(v=>!v.difference||v.baselineDifference>1))throw Error('Prueba de restauración visual');
  await guard();
  await event('08','Repetición','Controles visibles tras repetir · comparación de píxeles');
  return {visual,rolledBack,detected:broken?.errors||[],source:hashes(original),checked:[...widths]};
 }catch(e){
  if(/^Prueba |^Encargo cancelado/.test(e.message))throw e;
  throw Error('Prueba de navegador · '+stage+' · '+(e.name==='TimeoutError'?'tiempo agotado':'interrumpida'));
 }finally{
  if(browser)await browser.close().catch(()=>browser.process()?.kill());
  occupied=false;
 }
}
module.exports={run,http,compare,htmlFile};
