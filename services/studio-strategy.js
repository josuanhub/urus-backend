'use strict';
// Runs only in QuickJS. Suggestions do not change permissions or budgets.
function plan({goal,trace,design,attempt,failure}){
 const roles=[2,3];
 if(trace)roles.push(9);
 if(design&&!trace)roles.push(4);
 if(attempt>1)roles.push(8);
 const focus=trace?'Inspeccionar el ciclo RUN, las decisiones GOVERN, la reproducción REPLAY y la exportación AUDIT.':design?'Comprobar el flujo visible y sus estados.':'Identificar la función responsable y probar su comportamiento.';
 const repair=!failure?'':/ancla|literal/i.test(failure)?'Releer líneas contiguas y usar un ancla única.':/alcance|ajeno/i.test(failure)?'Retirar cambios ajenos y demostrar la relación con el objetivo.':'Reproducir la comprobación fallida y corregir su causa.';
 return {roles,focus,repair,wide:attempt>1,checks:trace?['trazabilidad']:[]};
}
// Derived metadata is captured when each event is written. No raw notes are supplied here.
function describe(action,role){
 const phase=role==='09'?'GOVERN':role==='08'?'VERIFY':role==='03'?'BUILD':role==='02'?'PLAN':'RUN';
 const reason={
  Inicio:'Conservar el límite de consultas del encargo.',
  Base:'Identificar la versión de partida.',
  Objetivo:'Conservar la intención original para revisar el cambio.',
  Generación:'Preparar una propuesta sin guardar cambios.',
  Relectura:'Completar la evidencia que faltaba.',
  Verificación:'Comprobar el código propuesto.',
  Bloqueo:'Impedir el avance de una propuesta insuficiente.',
  Coherencia:'Comparar la propuesta con el objetivo original.',
  Revisión:'Esperar una decisión humana.',
  Aprobado:'Vincular la autorización al contenido exacto.',
  Commit:'Identificar la versión guardada en la rama de revisión.'
 }[action]||'Registrar el paso y su resultado.';
 return {phase,reason};
}
module.exports={plan,describe};
