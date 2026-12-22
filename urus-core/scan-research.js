'use strict';
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const operations=/\b(citas?|reservas?|booking|book online|appointments?|servicios?|services?|pedidos?|orders?|delivery|entregas?|cotizaciones?|quotes?|requisitos|cancelaciones?|returns?|devoluciones?|admisiones|admissions|payments?|pagos?)\b/;
async function research(search,name,location,domain='',focus='',broad=false){
  const id='"'+name.replace(/"/g,' ')+'" ';
  const queries=[id+location+' '+domain,id+(domain?'site:'+domain:location)+' servicios requisitos pedidos citas reservas entregas políticas services booking'];
  if(broad&&!focus)queries.push(id+location+' canales de venta productos precios clientes distribuidores membresías',id+location+' experiencias reseñas alternativas competencia atención postventa');
  if(focus)queries.splice(0,2,id+location+' '+focus);
  const batches=await Promise.allSettled(queries.map(async(query,i)=>{
    const data=await search({query,max_results:6,depth:i?'advanced':'basic'});
    if(!Array.isArray(data?.results))throw Error('search');
    return data.results;
  }));
  if(batches.every(b=>b.status==='rejected'))throw Error('search');
  const found=new Map(),identity=norm(name),city=norm(location.split(/[,·]/)[0]);
  const host=domain.toLowerCase().replace(/^www[.]/,'');
  function collect(batch){for(const r of batch.value||[]){
    if(!r||typeof r.content!=='string'||!r.content.trim())continue;
    let u;try{u=new URL(r.url)}catch{continue}
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.href.length>500)continue;
    u.hash='';
    for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(k))u.searchParams.delete(k);
    const title=String(r.title||'').slice(0,160),content=r.content.trim().slice(0,900);
    const t=norm(title+' '+content+' '+u.pathname);
    const matched=!!identity&&(' '+t+' ').includes(' '+identity+' ');
    const local=!!city&&(' '+t+' ').includes(' '+city+' ');
    const site=!!host&&(u.hostname===host||u.hostname.endsWith('.'+host));
    if(!matched||(!local&&!site))continue;
    const op=operations.test(norm(title+" "+content));
    const score=6*Number(local)+8*Number(matched)+4*Number(site)+2*Number(op)+Number(norm(location).split(' ').some(w=>w.length>3&&t.includes(w)));
    const item={title,content,url:u.href,score,topic:local?'Coincidencia textual · confirma negocio y sede':'Dominio indicado · valida la ubicación',site,matched,local};
    const prev=found.get(u.href);if(!prev||prev.score<score||(prev.score===score&&content.length>prev.content.length))found.set(u.href,item);
  }
  }
  batches.forEach(collect);
  const enough=()=>[...found.values()].some(x=>x.local&&(!host||x.site));
  if(!focus&&!enough()){
    const municipality=location.split(/[,·]/)[0].replace(/"/g,' ');
    for(const query of [id+'"'+municipality+'" dirección contacto ubicación teléfono', (host?'site:'+host+' ':id)+location+' ubicación sucursal horarios contacto']){
      try{
        const data=await search({query,max_results:6,depth:'advanced'});
        if(!Array.isArray(data?.results))throw Error();
        const batch={value:data.results};
        batches.push(batch);collect(batch);
      }catch{batches.push({status:'rejected'})}
      if(enough())break;
    }
  }
  const ranked=[...found.values()].sort((a,b)=>b.score-a.score);
  const items=ranked.slice(0,8);
  if(broad&&!focus){
    for(const group of batches.slice(2,4)){
      const candidate=ranked.find(x=>x.local&&group.value?.some(r=>r?.url===x.url));
      if(candidate&&!items.includes(candidate))items.push(candidate);
    }
  }
  return {attempts:batches.length,partial:batches.some(b=>!b.value?.length),items};
}
module.exports=research;
