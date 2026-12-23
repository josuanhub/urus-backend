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
 const click=async s=>p.evaluate(s=>Array.from(document.querySelectorAll('#workspace button')).find(b=>b.textContent===s).click(),s);
 await p.type('#workspace > label textarea','¿Qué oportunidades tenemos?');
 await click('Preguntar');
 await p.waitForFunction(()=>document.querySelector('#workspace').innerText.includes('¿Qué oportunidades tenemos?'));
 await p.evaluate(()=>{const inputs=document.querySelectorAll('#workspace input');inputs[0].value='Prueba de interfaz';inputs[1].value='1200';inputs[2].value='15'});
 await click('Preparar cotización');
 await p.waitForFunction(()=>document.querySelector('article').innerText.includes('Prueba de interfaz'));
 await click('Autorizar excepción y archivar');
 await p.waitForFunction(()=>document.querySelector('article').innerText.includes('Descargar PDF'));
 console.log('UI OK');
 }finally{await browser.close()}
}
