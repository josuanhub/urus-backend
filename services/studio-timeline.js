'use strict';
// Pure reporting layer. It cannot grant permissions or change the event stream.
function summarize(events){
 const totals={events:0,queries:0,controls:0,blocks:0};
 for(const item of events){
  totals.events++;
  if(['Coordinación','Generación','Interpretación','Coherencia'].includes(item.action))totals.queries++;
  if(item.role==='09')totals.controls++;
  if(['Bloqueo','Detenido'].includes(item.action))totals.blocks++;
 }
 return totals;
}
module.exports={summarize};
