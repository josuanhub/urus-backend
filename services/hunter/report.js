'use strict';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function render(r){
 const evidence=rows=>rows.map(x=>`<li><a target="_blank" rel="noopener noreferrer" href="${esc(x.link)}">${esc(x.org)} ↗</a> · ${esc(x.place)}<br>${esc(x.title)}<br><small>${x.source==='wb'?'Banco Mundial · '+esc(x.kind):x.source==='remotive'?'Remotive · Vacante':'Greenhouse · Vacante'} · ${esc(x.date)} ${x.deadline?' · Cierre indicado '+esc(x.deadline):''}</small></li>`).join('');
 return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>URUS · Mercado internacional</title><style>
 body{background:#091112;color:#f1f5ee;font:16px/1.55 system-ui;margin:5vh auto;padding:0 5%;max-width:940px}header,small{color:#96c8c4;letter-spacing:.04em}h1,h2{font:normal clamp(28px,5vw,47px)/1.1 Georgia;color:#f5dfad}h2{font-size:29px}article,aside{border:1px solid #2c4949;padding:24px;border-radius:16px;margin:20px 0;background:#101e20}aside{border-left:4px solid #e8be7e}a,summary,b{color:#f3ce8e}summary{cursor:pointer}li{margin-bottom:15px}a{overflow-wrap:anywhere}nav a{display:inline-block;margin:4px 15px 4px 0} @media print{body,*{color:black!important;background:white!important}article{break-before:page}}
 </style><header>URUS　/　HUNTER + SCOUT　·　${esc(r.asOf)}</header>
 <h1>¿Dónde probar la próxima solución?</h1>
 <p>${r.reviewed.toLocaleString('es-PR')} registros recibidos · ${r.eligible} registros únicos tras el filtro · ${r.coverage.filter(x=>!x.failed).length} de ${r.coverage.length} fuentes disponibles</p>
 <aside>${r.groups.length?'Primera hipótesis para contrastar · <b>'+esc(r.groups[0].name)+'</b><p>'+esc(r.groups[0].question)+'</p>':'Sin coincidencias priorizadas.'}Una vacante revela trabajo asignado. Una convocatoria expresa intención de contratar bajo condiciones concretas. Ninguna confirma que el comprador quiera URUS.</aside>
 <nav>${r.groups.map((g,i)=>'<a href="#g'+i+'">'+esc(g.name)+'</a>').join('')}</nav>
 ${r.groups.map((g,i)=>`<article id="g${i}"><small>0${i+1}　/　${g.employers} empleadores · ${g.buyers} proyectos públicos</small><h2>${esc(g.name)}</h2><p>${esc(g.question)}</p><p><b>Piloto propuesto</b>　${esc(g.solution)}</p><p><b>Cómo validarlo</b>　${esc(g.test)}</p><details ${i===0?'open':''}><summary>Consultar evidencia (${g.evidence.length})</summary><ul>${evidence(g.evidence)}</ul></details></article>`).join('')}
 <h2>Otras señales por investigar</h2><p>Expresiones repetidas en varias empresas fuera de los temas priorizados. Revisa el contexto antes de inferir un problema.</p>
 ${r.emerging.map(x=>'<details><summary>'+esc(x.term)+' · '+x.examples.length+' organizaciones</summary><ul>'+evidence(x.examples)+'</ul></details>').join('')}
 <h2>Alcance y límites</h2>
 <p>Muestra internacional de compras financiadas por el Banco Mundial y ofertas de empleo. Sesgo hacia tecnología y anuncios en inglés. El filtro admite fechas de publicación o actualización de hasta 90 días y excluye adjudicaciones, convocatorias sin fecha límite y cierres de hoy o anteriores. Verifica plazos, requisitos y vigencia en cada enlace.</p>
 <p>Hunter ordena por empleadores distintos y después por proyectos públicos. Las propuestas proceden de reglas temáticas sobre títulos. Son hipótesis de piloto para otras empresas con ese proceso. Los tamaños de prueba son sugerencias. No se estiman ventas ni ahorros.</p>
 ${r.coverage.map(c=>esc(c.source)+' · '+(c.failed?'sin acceso':c.total+' registros')).join('<br>')}</html>`;
}
module.exports={render};
// Mounted behind studio-auth, with single-flight and no storage of private inputs.
let pending,cache;
module.exports.handler=async(req,res)=>{
 res.set('Cache-Control','private, no-store');
 try{
  if(!cache||cache.until<Date.now()){
   if(!pending)pending=require('./brain').runHunterMarket(undefined,new Date().toLocaleDateString('sv-SE',{timeZone:'America/Puerto_Rico'}))
    .then(data=>({until:Date.now()+3600000,html:render(data)})).finally(()=>{pending=null});
   cache=await pending;
  }
  res.attachment('URUS-Mercado.html').send(cache.html);
 }catch{res.status(503).json({error:'No hay fuentes disponibles.'})}
};
