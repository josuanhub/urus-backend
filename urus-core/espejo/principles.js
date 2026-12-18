'use strict';
// Paráfrasis para ejercicios, sin citas ni predicciones financieras.
const library=[
 ['Primeros principios','Análisis','Separa lo comprobado de los supuestos antes de diseñar una solución.',
 'Anota tres hechos, identifica una suposición y diseña una prueba pequeña.',
 'Antes de construir, escribe qué supuesto vas a comprobar.',/constru|diseñ|producto|sistema|análi/i],
 ['Schopenhauer · voluntad y deseo','Discernimiento','Distingue el impulso inmediato del propósito que elegiste.',
 'Enumera dos distracciones y contrasta su beneficio con el de terminar la tarea.',
 'Haz una pausa antes de cambiar de tarea.',/impuls|distra|boredom|discern/i],
 ['Jim Rohn · disciplina diaria','Constancia','Convierte una intención amplia en una conducta pequeña que puedas repetir.',
 'Define el mínimo entregable, produce una primera versión y guarda evidencia.',
 'Al iniciar el día, termina una unidad pequeña.',/hábito|rutina|disciplin|constancia/i],
 ['Leyes universales y flujo · causa y efecto','Concentración','Usa el flujo como metáfora de trabajo. Observa qué condiciones facilitan avanzar.',
 'Elimina una interrupción, trabaja en un bloque continuo y documenta el resultado.',
 'Silencia las alertas al comenzar el bloque.',/fatigue|flujo|concentra|consumption/i],
 ['Criterio financiero · costo de oportunidad','Decisión financiera','Compara dos usos del mismo tiempo considerando costos y cobros verificables.',
 'Compara dos alternativas. Anota tiempo, costo y cobro esperado, y marca lo desconocido.',
 'Antes de comprometer horas, registra qué alternativa dejas pasar.',/venta|vender|ingreso|financ|precio|cobr|sold/i]
];
function choose(profile,goals,patterns,skill,previous){
 const signals=[patterns,goals.at(-1).title,profile.primary_mission,skill,goals[2].title];
 const ranked=library.map(([principle,name,explanation,exercise,habit,match],i)=>({
  principle,skill:name,explanation,exercise,habit,
  weight:signals.reduce((n,x,j)=>n+(x && match.test(x)?6-j:0),0)
    +(i===((profile.day_number-1)%library.length)?1:0)-(previous===principle?20:0)
 }));
 const {weight,...card}=ranked.sort((a,b)=>b.weight-a.weight)[0];
 return card;
}
// Escenario de continuidad: cada sesión cierra el 1% de la brecha restante.
// La frecuencia se calcula sobre 30 días, incluidos los días sin práctica.
function project(score,days){
 const rate=days/30;
 return [30,90,365,1826].map(n=>Number((100-(100-score)*Math.pow(.99,n*rate)).toFixed(2)));
}
module.exports={choose,project};
