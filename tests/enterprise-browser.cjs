module.exports=async (url,creds)=>{
 const browser=await require('puppeteer').launch({executablePath:await require('@sparticuz/chromium').executablePath(),args:['--no-sandbox']});
 try{
 const p=await browser.newPage();p.setDefaultTimeout(4000);
 p.on('pageerror',e=>console.log('UI ERROR',e.message));
 await p.goto(url+'/enterprise/');
 await p.waitForSelector('#enter',{visible:true});
 await p.type('#auth [name=login]',creds.login);
 await p.type('#auth [name=password]',creds.password);
 await p.click('#enter');
 await p.waitForSelector('#workspace');
 const click=async s=>p.evaluate(s=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent===s).click(),s);
 await p.type('#workspace > label textarea','¿Qué oportunidades tenemos?');
 await click('Preguntar');
 await p.waitForFunction(()=>document.querySelector('#workspace').innerText.includes('¿Qué oportunidades tenemos?'));
 await p.evaluate(()=>{const inputs=document.querySelectorAll('#operations input');inputs[0].value='Prueba de interfaz';inputs[1].value='1200';inputs[2].value='15'});
 await click('Preparar cotización');
 await p.waitForFunction(()=>document.querySelector('article').innerText.includes('Prueba de interfaz'));
 await click('Autorizar excepción y archivar');
 await p.waitForFunction(()=>document.querySelector('article').innerText.includes('Descargar PDF'));
 await click('Consultar actividad');
 await p.waitForSelector('#history li');
 await p.goto(url+'/enterprise/revision.html');
 await p.type('#founder input',process.env.STUDIO_PASSWORD);
 await p.click('#founder button');
 await p.waitForSelector('#portfolio li');
 await p.waitForSelector('#queue li');
 for(const width of [1440,390]){
  await p.setViewport({width,height:900});
  if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Founder overflow');
 }
 await p.click('#lock');
 await p.waitForSelector('#access',{visible:true});
 console.log('UI OK · administrador, auditoría y fundador');
 }finally{await browser.close()}
}
