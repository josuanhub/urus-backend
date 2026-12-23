'use strict';
const areas={
  company:'identidad, oferta, sede y competencia documentada',
  model:'cliente, ingreso, canal y dependencia para entregar',
  operations:'flujo de principio a fin, responsables y excepciones',
  finance:'coste, volumen, capacidad y datos que faltan',
  sales:'captación, compra, experiencia y retención',
  automation:'tareas repetidas, herramientas y aprobación humana',
  strategy:'diferenciación y oportunidades aún no exploradas',
  knowledge:'conocimiento privado, fuentes, responsables y actualización'
};
function field(s,max=340){
  if(typeof s!=='string'||!s.trim()||s.length>max)throw Error('Invalid Scan field');
  return s.trim();
}
function fields(obj,keys,max){
  return Object.fromEntries(keys.split(' ').map(k=>{
    try{return [k,field(obj?.[k],max)]}
    catch{throw Object.assign(Error(),{scanCheck:'Se requiere '+k+' como texto de 1 a '+max+' caracteres.'})}
  }));
}
// Map identifiers to verbatim spans on the server. The model cannot supply the quoted text.
function excerpts(input){
  const spans={};
  const add=(prefix,s)=>{
    const chunks=s.trim().match(/[\s\S]{1,145}(?:\s|$)|[\s\S]{1,145}/g)||[];
    chunks.forEach((chunk,i)=>{if(chunk.trim().length>=8)spans[prefix+'_'+i]=chunk.trim()});
  };
  for(const part of input.evidence.split(/\n(?=\[\d+\])/)){
    const head=part.match(/^\[(\d+)\]/);
    if(head)add('S'+head[1],part.slice(head[0].length));
  }
  input.conversation.split(/\nURUS · /).forEach((t,i)=>add('A'+i,t.split('Empresa · ').slice(1).join(' ')));
  return spans;
}
function validate(raw,input){
  const spans=excerpts(input);
  const map={};
  for(const key of Object.keys(areas)){
    const row=raw?.map?.[key];
    const {status,insight,verify}=fields(row,'status insight verify',270);
    if(!['public','declared','hypothesis','unknown'].includes(status))throw Object.assign(Error(),{scanCheck:'map.'+key+'.status debe ser public, declared, hypothesis o unknown.'});
    const cited=['public','declared'].includes(status);
    if(cited&&typeof row.quote!=='string')throw Object.assign(Error(),{scanCheck:'Falta quote en map.'+key});
    const ref=cited?row.quote.trim():'';
    const quote=cited?field(Object.hasOwn(spans,ref)?spans[ref]:ref,150):'';
    let source='';
    if(status==='public'){
      const parts=input.evidence.split(/\n(?=\[\d+\])/);
      const part=parts.find(p=>/^\[\d+\]/.test(p)&&p.includes(quote));
      if(!part||quote.length<8)throw Object.assign(Error(),{scanCheck:'map.'+key+' requiere cita pública S válida o estado unknown.'});
      source=part.match(/^\[\d+\]/)[0];
    }
    if(status==='declared'&&(quote.length<8||!input.conversation.split(/\nURUS · /).some(t=>t.split('Empresa · ').slice(1).join(' ').includes(quote))))throw Object.assign(Error(),{scanCheck:'map.'+key+' requiere cita declarada A válida o estado unknown.'});
    map[key]={status,insight,verify,quote,source};
  }
  if(!Array.isArray(raw.options)||raw.options.length<2||raw.options.length>3)throw Error();
  const options=raw.options.map(x=>fields(x,'title basis action benefit test stop',200));
  if(new Set(options.map(o=>o.title.toLowerCase())).size!==options.length)throw Error();
  const blueprint={map,options,
    economics:fields(raw.economics,'baseline formula conservative favorable breakEven',220),
    privateSpace:fields(raw.privateSpace,'use sources permissions integration alternative',230),
    plan:fields(raw.plan,'day30 day60 day90',230)};
  return blueprint;
}
async function assess(stage,input,advice){
  const task=[
    ...(input.enterprise?['Usa textos breves. Cada campo es una cadena, nunca una lista. En esta etapa entrega solo el esquema del diagnóstico. La respuesta detallada a los objetivos se genera después. '+(input.evidence?'':'No hay fuentes públicas. Nunca uses public.')]:[]),
    'Genera un diagnóstico transversal y específico a partir de la evidencia, la entrevista y advice. Respeta el objetivo, incluso si se crea un servicio nuevo. No atribuyas procesos internos al negocio por lo que ves en la web.',
    'Devuelve JSON con map, options, economics, privateSpace, plan. map contiene las ocho claves de areas. Cada una lleva status, insight (hallazgo y relevancia), verify (dato o prueba que podría refutarlo), quote. Máximo 200 caracteres por texto.',
    'status public exige quote igual a una clave S de spans, por ejemplo S1_0, que respalde el hallazgo. declared exige quote igual a una clave A de spans y solo para declaraciones directas. Para hipótesis usa hypothesis y para vacíos unknown, ambos con quote vacío. No atribuyas una simulación al empresario.',
    'options contiene 2 o 3 alternativas distintas por prioridad. Cada una lleva title, basis (fundamento y limitación), action, benefit, test (indicador y prueba) y stop (cuándo descartarla). Incluye una mejora manual y una automatización condicionada, y si procede una oportunidad comercial inesperada. No repitas el resumen.',
    'economics incluye baseline, formula con unidades, conservative, favorable y breakEven. Usa variables si faltan cifras. Diferencia margen, tiempo y ahorro real. Evita precios y pronósticos inventados.',
    'privateSpace incluye use (pregunta de dirección), sources (fuentes a autorizar), permissions (roles y revisión), integration (flujo de lectura y controles) y alternative (cuándo bastaría una solución simple). Es propuesta de espacio privado en una plataforma compartida, sin conexiones activas.',
    'plan contiene day30, day60, day90. Cada etapa propone responsable, entrega, medición y condición para continuar. No ejecutar acciones.'
  ].join(' ');
  const spans=excerpts(input);
  let result=await stage('ORION',task,{areas,spans,advice},x=>validate(x,input),4600);
  for(let pass=0;pass<2;pass++){
    const verdict=await stage('LYRA','Revisa blueprint frente a las fuentes originales. Detecta cifras inventadas, contradicciones, citas que no respaldan el hallazgo, confusión de sedes, comparaciones incompatibles y acciones sin permiso. Devuelve {"ok":boolean,"reason":"límites o corrección específica en hasta 400 caracteres"}.',{blueprint:result},v=>{
      if(typeof v.ok!=='boolean')throw Error();
      return {ok:v.ok,reason:field(v.reason,400)};
    });
    if(verdict.ok)return {...result,review:verdict.reason};
    if(pass===1)throw Object.assign(Error(),{code:'unresolved',reviewReason:verdict.reason});
    result=await stage('ORION',task+' Corrige los problemas indicados por LYRA.',{areas,spans,advice,previous:result,correction:verdict.reason},x=>validate(x,input),4600);
  }
}
module.exports={assess,validate,areas,excerpts};
