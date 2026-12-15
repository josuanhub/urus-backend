'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {isolated}=require('./studio-checks');
const {allowed,sensitive}=require('./studio-git');
const strategy='services/studio-strategy.js';
const deployed=readFileSync(join(__dirname,'studio-strategy.js'),'utf8');
const timeline=readFileSync(join(__dirname,'studio-timeline.js'),'utf8');
const actions=['Inicio','Base','Objetivo','Generación','Relectura','Verificación','Bloqueo','Coherencia','Revisión','Aprobado','Commit','Plan','Resultado','Detenido','Cancelado','Lectura','Arquitectura','Modelo','GOVERN','Inspección','Diagnóstico','Pruebas','Interpretación','Alcance','Lectura protegida','Coherencia validada','Plan de cambio','Análisis','Continuación','Proveedor','Verificar rama','Excluido'];
function valid(s,n){return typeof s==='string'&&s.trim()&&s.length<=n&&!sensitive(s)}
async function guest(src,expr){
 return JSON.parse(await isolated('(()=>{const module={exports:{}};\n'+src+'\nreturn JSON.stringify('+expr+')})()',true));
}
async function decide(input,src=deployed){
 const v=await guest(src,'module.exports.plan('+JSON.stringify(input)+')');
 if(!v||!Array.isArray(v.roles)||!v.roles.every(id=>[2,3,4,8,9].includes(id))||!valid(v.focus,500)||!(v.repair===''||valid(v.repair,400))||!Array.isArray(v.checks)||!v.checks.every(c=>c==='trazabilidad')||Object.keys(v).some(k=>!['roles','focus','repair','wide','checks'].includes(k)))throw Error('Plan de estrategia inválido o fuera de alcance.');
 return {roles:[...new Set([2,3,...v.roles,...(input.trace?[9]:[])])],focus:v.focus,repair:v.repair,wide:v.wide===true,checks:[...new Set(v.checks)]};
}
async function annotations(src=deployed){
 const pairs=actions.flatMap(a=>['01','02','03','04','08','09'].map(r=>[a,r]));
 const entries=await guest(src,JSON.stringify(pairs)+'.map(([a,r])=>module.exports.describe(a,r))');
 if(!Array.isArray(entries)||entries.length!==pairs.length||entries.some(v=>!v||!valid(v.phase,24)||!valid(v.reason,220)||Object.keys(v).some(k=>!['phase','reason'].includes(k))))throw Error('Prueba de clasificación inválida.');
 return new Map(pairs.map(([a,r],i)=>[r+a,entries[i]]));
}
let cached;
async function encode(role,action,note){
 const text=String(note).slice(0,900);
 try{
  const info=(await (cached??=annotations())).get(role+action);
  if(info)return 'URS1 '+JSON.stringify({text,info});
 }catch{console.warn('STUDIO_STRATEGY_UNAVAILABLE')}
 return text;
}
function unpack(event){
 if(event.note.startsWith('URS1 '))try{
  const {text,info}=JSON.parse(event.note.slice(5));
  if(typeof text==='string'&&info)return {...event,note:text,annotation:info};
 }catch{}
 return event;
}
async function summary(events){
 const rows=events.map(({role,action})=>({role,action}));
 const totals={events:rows.length,queries:rows.filter(e=>['Coordinación','Generación','Interpretación','Coherencia'].includes(e.action)).length,controls:rows.filter(e=>e.role==='09').length,blocks:rows.filter(e=>['Bloqueo','Detenido'].includes(e.action)).length};
 try{
  const extra=await guest(timeline,'module.exports.summarize('+JSON.stringify(rows)+')');
  return {...extra,...totals};
 }catch{return totals}
}
function authorize(proposal){
 if(!proposal?.rationale||!Array.isArray(proposal.checks)||!proposal.checks.length||!Object.keys(proposal.files||{}).length||Object.entries(proposal.files).some(([p,s])=>!allowed(p)||typeof s!=='string'||sensitive(s)))throw Error('Aprobación bloqueada. Revisa el alcance de los archivos.');
}
module.exports={decide,annotations,encode,unpack,summary,authorize,strategy};
