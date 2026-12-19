'use strict';
// Paráfrasis para ejercicios, sin citas ni predicciones financieras.
// Operadores y Gobernadores de Alto Nivel. Solo la primera ficha adapta
// The Algorithm de Elon Musk. Las demás son ejercicios de gestión de URUS.
const operators=[
 ['Primeros principios · The Algorithm de Elon Musk','Simplificación operativa',
 'Cuestiona el requisito, elimina lo innecesario, simplifica lo que queda, acelera y solo entonces automatiza.',
 'Dibuja un proceso de tu meta. Identifica quién exige cada paso y por qué. En una copia, retira uno redundante, simplifica otro y compara tiempos. Anota qué automatizarías si la calidad se mantiene.',
 'Antes de automatizar, comprueba qué paso puedes eliminar sin perder controles.',/the algorithm|elon musk|requisito|eliminar pasos|simplifica|automatiza/i],
 ['Time-blocking extremo · un cuello de botella','Asignación de tiempo',
 'Reserva el primer bloque para la restricción que impide avanzar al resto. Elige una salida verificable.',
 'Identifica la entrega que está esperando otra persona. Dedica dos minutos a definir “listo”, diez a desbloquearla y tres a verificar el resultado.',
 'Antes de abrir mensajes, bloquea un tramo para el obstáculo principal.',/time.?blocking|cuello de botella|bloque de tiempo|desbloque|bloqueo operativo/i],
 ['Física de la ejecución · avance del activo','Progreso medible',
 'El esfuerzo consume tiempo. El progreso cambia algo comprobable en el activo que construyes.',
 'Elige un indicador del activo, como pruebas superadas o propuestas listas. Registra el valor inicial, cambia una sola pieza y vuelve a medir. Si no cambió, anota qué te frenó.',
 'Cierra cada bloque con evidencia del antes y el después.',/activo|progreso medible|esfuerzo|avance medible|ejecución extrema/i],
 ['Estándar de gobernador · reversibilidad','Gobierno propio',
 'Bajo incertidumbre, distingue un ensayo reversible de un compromiso difícil de deshacer. Ajusta el tiempo de análisis al riesgo.',
 'Escribe el costo en dinero y horas de revertir la decisión. Si es bajo, diseña una prueba con límite y fecha. Si es alto, registra el peor caso, la evidencia faltante y cuándo revisarás en frío.',
 'Antes de comprometer capital o tiempo, define el límite de pérdida y la salida.',/reversible|incertidumbre|gobernador|gobierno propio|asignación de capital|irreversib/i],
 ['Apalancamiento · arquitectura de equipos y sistemas','Delegación y sistemas',
 'Reserva el criterio humano para las excepciones. Una regla clara permite delegar trabajo repetido con supervisión.',
 'Elige una tarea repetitiva. Define entrada, responsable, regla, resultado y cuándo escalar. Simula un caso normal y una excepción. Compara tiempo liberado con costo de mantenimiento.',
 'Al repetir una tarea, documenta la regla y quién revisa las excepciones.',/apalancamiento|equipo|delegar|delegación|repetitiv|arquitectura de sistemas/i]
];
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
 'Antes de comprometer horas, registra qué alternativa dejas pasar.',/venta|vender|ingreso|financ|precio|cobr|sold/i],
 ['Munger · inversión','Prevención','Piensa cómo fracasarías y elimina un riesgo.','Escribe tres causas de fracaso y prueba una medida preventiva.','Antes de publicar, ensaya el fallo más probable.',/riesgo|fracaso/i],
 ['Buffett · margen de seguridad','Capital','Deja espacio para equivocarte.','Recalcula tu oferta si duplica las horas y tarda en cobrarse.','Comprueba los costes antes de dar precio.',/precio|margen/i],
 ['Bezos · partir del cliente','Producto','Empieza por el cambio que percibirá la persona.','Escribe una promesa verificable y diseña una demostración de tres pasos.','Antes de programar, define el beneficio observable.',/demo|cliente/i],
 ['Naval · apalancamiento','Sistemas','Construye un activo que puedas volver a usar.','Convierte una tarea repetida en una plantilla y comprueba que otra persona la entiende.','Guarda un ejemplo reutilizable por entrega.',/plantilla|sistema/i],
 ['Drucker · contribución','Dirección','Elige la entrega que desbloquea a otra persona.','Identifica quién espera qué de ti y termina una parte que pueda probar hoy.','Define la entrega del día antes de abrir mensajes.',/equipo|entrega/i],
 ['Estoicismo · control','Gobierno propio','Distingue lo que depende de ti de lo que solo puedes influir.','Divide un bloqueo en dos columnas y ejecuta una acción bajo tu control.','Al cerrar el día, evalúa tus acciones y sus resultados por separado.',/miedo|incertidumbre/i],
 ['Negociación · diagnóstico','Ventas','Valida el coste del problema antes de presentar una solución.','Prepara tres preguntas sobre frecuencia, coste y urgencia para una conversación real.','Pregunta por un ejemplo reciente antes de ofrecer una demo.',/reuni|prospecto|negocia/i],
 ...operators
];
function choose(profile,goals,patterns,skill,previous){
 const signals=[patterns,goals.at(-1).title,profile.primary_mission,skill,goals[2].title];
 const ranked=library.map(([principle,name,explanation,exercise,habit,match],i)=>({
  principle,skill:name,explanation,exercise,habit,
  weight:signals.reduce((n,x,j)=>n+(x && match.test(x)?6-j:0),0)
    +(i>=library.length-operators.length && match.test(goals.at(-1).title)?2:0)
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
