'use strict';
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const operations=/\b(citas?|reservas?|booking|book online|appointments?|servicios?|services?|pedidos?|orders?|delivery|entregas?|cotizaciones?|quotes?|requisitos|cancelaciones?|returns?|devoluciones?|admisiones|admissions|payments?|pagos?)\b/;
async function research(search,name,location,domain=''){
  const id='"'+name.replace(/"/g,' ')+'" ';
  const queries=[id+location+' '+domain,id+(domain?'site:'+domain:location)+' servicios requisitos pedidos citas reservas entregas políticas services booking'];
  const batches=await Promise.allSettled(queries.map(async(query,i)=>{
    const data=await search({query,max_results:6,depth:i?'advanced':'basic'});
    if(!Array.isArray(data?.results))throw Error('search');
    return data.results;
  }));
  if(batches.every(b=>b.status==='rejected'))throw Error('search');
  const found=new Map(),words=norm(name).split(' ').filter(w=>w.length>2);
  for(const batch of batches)for(const r of batch.value||[]){
    if(!r||typeof r.content!=='string'||!r.content.trim())continue;
    let u;try{u=new URL(r.url)}catch{continue}
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.href.length>500)continue;
    u.hash='';
    for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(k))u.searchParams.delete(k);
    const title=String(r.title||'').slice(0,160),content=r.content.trim().slice(0,900);
    const t=norm(title+' '+content+' '+u.pathname);
    const matched=words.length>0&&words.every(w=>t.split(' ').includes(w));
    const site=!!domain&&(u.hostname===domain||u.hostname.endsWith('.'+domain));
    const op=operations.test(norm(title+" "+content));
    const score=8*Number(matched)+4*Number(site)+2*Number(op)+Number(norm(location).split(' ').some(w=>w.length>3&&t.includes(w)));
    const item={title,content,url:u.href,score,topic:op?'Operación posible':'Identidad y contexto',site,matched};
    const prev=found.get(u.href);if(!prev||prev.score<score||(prev.score===score&&content.length>prev.content.length))found.set(u.href,item);
  }
  return {partial:batches.some(b=>!b.value?.length),items:[...found.values()].sort((a,b)=>b.score-a.score).slice(0,8)};
}
module.exports=research;
