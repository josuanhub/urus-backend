'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runJob}=require('../services/studio-engineering');
const driver=require('../services/studio-runner-browser');
const html=driver.htmlFile,source=readFileSync(html,'utf8');
test('HTTP exige una dirección local y autenticación',async()=>{
 await assert.rejects(driver.http('invalid','example'),/servidor local/);
 await assert.rejects(driver.http(3000,''),/servidor local/);
});
test('control visual conserva el objetivo, corrige y repite antes de presentar el borrador',async()=>{
 let attempts=0,checks=0,feedback=false;
 const before='id="send-btn"',sha=process.env.RAILWAY_GIT_COMMIT_SHA||'b'.repeat(40);
 const old=process.env.RAILWAY_GIT_COMMIT_SHA;
 process.env.RAILWAY_GIT_COMMIT_SHA=sha;
 try{
  const result=await runJob({repo:{catalog:async()=>({sha,files:[html]}),read:async()=>source},
   input:{goal:'Añade un título al botón de envío',mode:'edit',paths:[html],limit:4,verifyGoal:true,
    verifyBrowser:async input=>{
     checks++;
     if(process.env.STUDIO_BROWSER_TEST==='1')return driver.run(input);
     if(input.candidate.includes('data-fallo'))throw Error('Prueba visual · 390 px · send-btn inaccesible');
     return {visual:[{width:390,difference:1}]};
    }},
   guard:async()=>{},event:async()=>{},
   generate:async prompt=>{
    if(prompt.startsWith('REVISIÓN DE ALCANCE'))return JSON.stringify({ok:true,reason:'Conserva Enviar y añade el título.'});
    attempts++;
    if(attempts>1)feedback=prompt.includes('send-btn inaccesible');
    const after=before+' title="Enviar texto"'+(attempts===1?' data-fallo style="display:none!important"':'');
    return JSON.stringify({plan:'Añadir título',edits:[{path:html,before,after}],cases:[{path:html,contains:'title="Enviar texto"'}]});
   }});
  assert.equal(attempts,2);assert.equal(checks,2);assert.ok(feedback);
  assert.ok(result.hash&&result.visual.length);assert.doesNotMatch(result.files[html],/data-fallo/);
 }finally{if(old===undefined)delete process.env.RAILWAY_GIT_COMMIT_SHA;else process.env.RAILWAY_GIT_COMMIT_SHA=old}
});
