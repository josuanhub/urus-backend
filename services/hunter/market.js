'use strict';
const {scout}=require('./scout.market');
// Pilot hypotheses, never represented as buyer requirements.
const themes=[
 ['Facturas y conciliación',/accounts? payable|freight audit|payment[s]? operations|reconciliation|cuentas por pagar|concilia[cç]/i,
 '¿Quién compara cada factura con la orden y el recibo cuando los importes difieren?',
 'Cruzar copias de facturas, órdenes y recibos. Separar duplicados y diferencias para revisión humana, sin emitir pagos.',
 'Comparar 20 casos ya resueltos con la revisión habitual. Medir minutos por caso y discrepancias omitidas. Descartar si se omite una diferencia crítica o aumenta el tiempo.'],
 ['Compras y proveedores',/procurement operations|procurement systems|infrastructure procurement|sourcing specialist|gestión de proveedores/i,
 '¿Cómo detectan una compra detenida por falta de aprobación o documentación?',
 'Reunir solicitudes incompletas, identificar el requisito ausente y preparar la siguiente acción para el responsable.',
 'Revisar diez solicitudes históricas. Medir devoluciones y tiempo hasta aprobación. Parar si la ruta de aprobación es incorrecta.'],
 ['Expedientes digitales',/records management system|document management|gestion électronique des documents|gestión documental|digitization of manual/i,
 '¿Qué documento tarda más en localizarse y quién decide qué versión es válida?',
 'Indexar documentos ficticios por versión, responsable y vigencia. Responder con la página de respaldo y respetar permisos.',
 'Probar 30 búsquedas con dos roles. Medir aciertos y tiempo. Detener ante acceso indebido o versión incorrecta.'],
 ['Planificación operativa',/commercial planning|administration information system|planificación operativa/i,
 '¿Qué cambio de agenda obliga a actualizar más de un registro?',
 'Cruzar solicitudes, capacidad y calendario. Proponer una agenda y señalar conflictos antes de confirmarla.',
 'Simular una semana y medir conflictos pendientes. Descartar si se incumplen restricciones de capacidad.'],
 ['Control financiero',/financial management information system|sistema integrado de gestión financiera/i,
 '¿Cómo rastrean un movimiento hasta el comprobante que lo originó?',
 'Probar un visor de trazabilidad de comprobantes con registros sintéticos y consultas de solo lectura.',
 'Reconstruir diez movimientos. Medir documentos sin vínculo y detener si faltan referencias esenciales.'],
 ['Incorporación de clientes',/customer onboarding|customer implementation specialist|client onboarding|implantation specialist/i,
 '¿En qué paso suele detenerse el alta de un cliente?',
 'Crear una lista de requisitos según el servicio y preparar el siguiente paso para aprobación.',
 'Revisar 15 altas. Comparar días hasta activación y pasos omitidos. Detener si se salta una validación obligatoria.'],
 ['Resolución de disputas',/chargebacks?|disputes? (analyst|operations|specialist)/i,
 '¿Quién reúne la evidencia antes del plazo de respuesta?',
 'Organizar cada caso por vencimiento y preparar un expediente con las fuentes y documentos pendientes.',
 'Probar diez casos cerrados y medir tiempo de preparación. Detener si se mezcla evidencia de clientes.']
];
async function runHunterMarket(read,day){
 const {coverage,rows,day:asOf}=await scout(read,day);
 const groups=[];
 for(const [name,re,question,solution,test] of themes){
   const evidence=rows.filter(x=>re.test(x.title));
   if(!evidence.length)continue;
   const buyers=new Set(evidence.filter(x=>x.source==='wb').map(x=>x.org)).size;
   const employers=new Set(evidence.filter(x=>x.source!=='wb').map(x=>x.org)).size;
   groups.push({name,question,solution,test,evidence,buyers,employers});
 }
 groups.sort((a,b)=>b.employers-a.employers||b.buyers-a.buyers);
 const phrases=new Map();
 for(const row of rows){
   if(row.source==='wb'||themes.some(t=>t[1].test(row.title)))continue;
   const words=row.title.toLowerCase().match(/[a-z]{3,}/g)||[];
   for(let i=1;i<words.length;i++){
     const term=words[i-1]+' '+words[i];
     if(!/operations|support|compliance|risk|fraud|logistics|supply|payroll|billing|analytics|quality/.test(term)||/senior|manager|director|lead|specialist|associate|analyst|engineer|head/.test(term))continue;
     if(!phrases.has(term))phrases.set(term,new Map());
     phrases.get(term).set(row.org,row);
   }
 }
 const emerging=[...phrases].filter(([,m])=>m.size>1).map(([term,m])=>({term,examples:[...m.values()]}))
   .sort((a,b)=>b.examples.length-a.examples.length).slice(0,12);
 return {emerging,asOf,coverage,reviewed:coverage.reduce((s,c)=>s+c.total,0),eligible:rows.length,groups};
}
module.exports={runHunterMarket};
