'use strict';
const mandates={
 AURION:'Contrasta dos rutas comerciales, su cliente, canal, coste de oportunidad y criterio de abandono.',
 MIRA:'Identifica resistencias del equipo y prueba un cambio reversible con quienes hacen el trabajo.',
 VORLAN:'Define quién solicita, autoriza y verifica. Bloquea conflictos e indica qué registrar.',
 KAIOS:'Desafía la premisa central con una alternativa de bajo coste falsable en un piloto.',
 SINDRA:'Recorre la experiencia del cliente y reduce una fricción medible sin quitar controles.',
 DEX:'Traza dependencias, fallo previsible, prueba y reversión antes de automatizar.',
 'REX-4':'Define unidad de medida, dato inicial, fórmula y sensibilidad sin inventar valores.'
};
async function research(query,request=fetch,key=process.env.TAVILY_API_KEY){
 if(!query)return [];
 if(!key)return [];
 try{
  const res=await request('https://api.tavily.com/search',{method:'POST',signal:AbortSignal.timeout(12000),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
   body:JSON.stringify({query,max_results:5,search_depth:'basic'})});
  if(!res.ok)return [];
  const seen=new Set(),sources=[];
  for(const row of (await res.json()).results.slice(0,5)){
   try{
    const url=new URL(row.url);
    if(url.protocol!=='https:'||url.username||url.password||seen.has(url.hostname)||typeof row.content!=='string'||row.content.trim().length<20)continue;
    seen.add(url.hostname);
    sources.push({url:url.href,title:String(row.title||url.hostname).slice(0,140),excerpt:row.content.replace(/\s+/g,' ').trim().slice(0,700)});
   }catch{}
  }
  return sources;
 }catch{return []}
}
module.exports={mandates,research};
