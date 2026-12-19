'use strict';
// Reglas locales. No completar mediciones ni escenarios ausentes.
const types = {
 construction: /\b(construction|construccion|construi|programe|desarrolle|disene|creando)\b/,
 position: /\b(position|posicionamiento|publique|networking|promocione)\b/,
 sold: /\b(sold|vendi|facture|facturable|cobre|venta)\b/,
 consumption: /\b(consumption|consumo|consumi|viendo|vi videos|redes sociales)\b/
};
const states = {
 clarity:/\b(clarity|claridad|enfoque)\b/, urgency:/\b(urgency|urgencia|prisa)\b/,
 boredom:/\b(boredom|aburrimiento|aburrido)\b/, impulse:/\b(impulse|impulso|impulsivo)\b/,
 fatigue:/\b(fatigue|fatiga|cansancio|cansado)\b/
};
function unique(map,s){
 const matches=Object.keys(map).filter(k=>map[k].test(s));
 return matches.length===1?matches[0]:null;
}
function extract(message){
 const events=[];
 for(const quote of message.split(/[;\n]+|(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean)){
  const s=quote.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/^regla:\s+.{4,400}$/.test(s)){
   events.push({kind:'rule',quote,data:{source:'confirmed'},confidence:1});continue;
  }
  if(/\?|\b(nunca|quizas|supongamos|ejemplo|ayer|planeo|voy a|podria|si tuviera)\b/.test(s)) continue;
  if(/\bno\b/.test(s) && !/^(decision|decidi|estoy evaluando)\b/.test(s)) continue;
  const add=(kind,data,confidence)=>events.push({kind,quote,data,confidence});
  if(/^(?:tengo (?:una )?(?:nueva )?idea|idea|se me ocurrio)\b/.test(s)){
   add('idea',{status:'parked',urgent_pain:/dolor urgente/.test(s)?true:null},0.9);
   continue;
  }
  if(/^(decision|decidi|estoy evaluando)\b/.test(s)){
   // Proyección en una línea y en una sola unidad, sin separadores de miles.
   const m=s.replace(/si no (?:la )?tomo|no tomar/g,'omitir').replace(/si (?:la )?tomo/g,'tomar').match(/12 meses\s*\(([^)]+)\)\s*tomar:\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s+omitir:\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s*\.?$/);
   add('decision',{horizon_months:12,metric:m?.[1]||null,taken:m?m.slice(2,5):null,skipped:m?m.slice(5):null},0.9);
   continue;
  }
  const durations=[...s.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(horas?|h|minutos?|min)\b/g)];
  if(durations.length===1 && !/[-+]\s*\d|\b(manana|futuro|dedicare|trabajare|quiero|debo|tengo que)\b/.test(s)){
   const [,n,unit]=durations[0], hours=Number((Number(n.replace(',','.'))/(unit.startsWith('m')?60:1)).toFixed(3));
   const score=k=>{const m=s.match(new RegExp('\\b'+k+'[: ]+([0-9]{1,2})(?![0-9.,]\\d)\\b'));return m?Number(m[1]):null};
   const data={hour_type:unique(types,s),trigger_state:unique(states,s),hours_spent:hours,energy_cost:score('energia'),return_score:score('retorno')};
   const complete=data.hour_type && data.trigger_state && hours>0 && hours<=24 && data.energy_cost>=1 && data.energy_cost<=10 && data.return_score!==null && data.return_score<=10;
   add(complete?'action':'action_pending',data,complete?0.85:0.5);
  } else if(/^(recuerda|aprendi|memoria|hoy logre)\b/.test(s)) add('memory',{},0.9);
 }
 return events;
}
module.exports=extract;
