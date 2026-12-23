'use strict';
const {runHunterMarket}=require('./brain');
const {render}=require('./report');
const fs=require('node:fs');
async function run(){
 const day=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Puerto_Rico'});
 const result=await runHunterMarket(undefined,day);
 const path=process.argv[2]||'URUS-Mercado.html';
 fs.writeFileSync(path,render(result));
 console.log(day,result.reviewed,result.eligible,result.coverage,result.groups.map(g=>[g.name,g.evidence.length]),result.emerging.map(x=>x.term));
}
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1});
