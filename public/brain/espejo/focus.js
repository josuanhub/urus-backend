'use strict';
// Keep only checkmarks and change fingerprints, scoped to a verified goal and day.
window.focusPanel=function({speak,guide,showPlan,ask,review}){
 const $=id=>document.getElementById(id);
 let done=new Set(),signature='',items=[],lesson,active=false;
 let storage='',day='';
 function markKey(text){
  let h=0;
  for(const c of text)h=(Math.imul(h,31)+c.codePointAt(0))|0;
  return String(h);
 }
 function persist(){
  if(!storage)return;
  try{localStorage.setItem(storage,JSON.stringify({day,marks:items.map((x,i)=>done.has(i)?markKey(x):null)}))}catch{}
 }
 const tracks={
 start:['Tu próxima decisión','Elegir qué resultado importa hoy.','Reservar un bloque para probarlo.','Comprobar qué cambió antes de cerrar.'],
 sales:['Conseguir mi primer cliente','Elegir una persona a quien pueda ayudar.','Preparar una pregunta sobre lo que le cuesta el problema.','Proponer dos horarios para conversar.'],
 demo:['Preparar una demostración','Elegir un problema concreto del cliente.','Probar el recorrido de principio a fin.','Guardar un ejemplo para enseñar.'],
 focus:['Desbloquear un proyecto','Identificar qué entrega está detenida.','Quitar un paso innecesario.','Comprobar si la entrega avanzó.']
 };
 function paint(){
  $('steps').replaceChildren();$('count').textContent=done.size+' / '+items.length;
  $('bar').style.width=(100*done.size/items.length)+'%';
  items.forEach((title,i)=>{
   const row=document.createElement('button');
   const checked=done.has(i);
   row.className='step'+(checked?' complete':'');
   row.setAttribute('aria-pressed',String(checked));
   const tick=document.createElement('span');tick.textContent=checked?'✓':String(i+1).padStart(2,'0');
   row.append(tick,document.createTextNode(title));
   row.onclick=()=>{checked?done.delete(i):done.add(i);persist();paint();$('steps').children[i].focus()};
   $('steps').append(row);
  });
  $('focusAction').textContent=done.size===items.length?'Revisar el resultado':active?'Escuchar mi próximo paso':'Hacer mío este plan';
 }
 function update(state={},key,actions){
  const m=state.profile?.primary_mission;
  const t=tracks[key]||(!m?tracks.start:/cliente|venta|ingreso/i.test(m)?tracks.sales:/demo/i.test(m)?tracks.demo:tracks.focus);
  const current=state.priority?.title;
  const goal=state.profile?.primary_mission;
  const next=actions||(current?[current,state.lesson&&!state.lesson.applied_at?'Aplicar la lección de hoy.':state.goals[5].title,
     state.active_habits?.[0]?.habit||'Registrar el resultado en el cierre.']:t.slice(1));
  const id=JSON.stringify([state.profile?.local_day,state.priority?.goal_id,next]);
  if(id!==signature){
   done.clear();signature=id;
   day=state.profile?.local_day;
   storage=day&&state.priority?.goal_id?'urus.steps.'+state.priority.goal_id:'';
   if(storage)try{
    const old=JSON.parse(localStorage.getItem(storage));
    if(old?.day===day)next.forEach((x,i)=>{if(old.marks[i]===markKey(x))done.add(i)});
   }catch{}
  }
  active=!!current;lesson=state.lesson;items=next;
  $('target').textContent=active?state.goals[5].title:goal||t[0];
  $('target').previousElementSibling.firstElementChild.textContent=active?'3 movimientos de hoy':'PLAN SUGERIDO';
  $('topic').textContent=lesson?.content.principle||(t===tracks.demo?'Una demo, un resultado':t===tracks.sales?'Validar antes de vender':'Primero, el cuello de botella');
  $('tip').textContent=lesson?.content.explanation||(t===tracks.demo?'Ensaya el antes y el después del proceso con un ejemplo real.':t===tracks.sales?'Pregunta cuándo ocurrió el problema por última vez y cuánto tiempo costó.':'Si solo pudieras terminar una tarea hoy, ¿cuál desbloquearía las demás?');
  $('study').textContent=lesson?'Ver ejercicio · '+lesson.content.minutes+' min':'Practicar · 15 min';
  paint();
 }
 $('focusAction').onclick=()=>{
  if(done.size===items.length){ask('¿Qué resultado concreto obtuviste hoy?');return}
  if(!active){review($('target').textContent,items);return}
  speak(items.find((x,i)=>!done.has(i)));
 };
 $('study').onclick=()=>{
  if(lesson){showPlan();return}
  ask('Durante 15 minutos, trabaja solo en el primer paso pendiente. ¿Qué evidencia te dirá que avanzaste?',[
   ['Escuchar el paso',()=>speak(items.find((x,i)=>!done.has(i))||'Revisa el resultado de hoy.')]
  ]);
 };
 return {update,reset(){signature='';done.clear();update()}};
};
// Decorative, generated locally. Redraw only on recording/playback state changes.
(()=>{
 const c=document.getElementById('orb'),g=c.getContext('2d');
 function draw(){
  const live=document.querySelector('#voice[aria-pressed=true],#listen[data-speaking]');
  g.clearRect(0,0,680,340);
  g.save();g.translate(340,170);g.globalCompositeOperation='lighter';
  const glow=g.createRadialGradient(0,0,0,0,0,175);
  glow.addColorStop(0,'#24414933');glow.addColorStop(.65,'#30647140');glow.addColorStop(1,'#00000000');
  g.fillStyle=glow;g.fillRect(-180,-170,360,340);
  for(let j=0;j<88;j++){
   const f=j/87,phase=f*6.283;
   g.beginPath();
   for(let i=0;i<=260;i++){
    const a=i/260*Math.PI*2,r=106+22*Math.sin(a*3+phase)+12*Math.cos(a*2-phase);
    const x=r*Math.cos(a),y=r*Math.sin(a)*(0.6+0.4*f)+23*Math.sin(a*2+phase);
    g.lineTo(x*.92-y*.39,x*.39+y*.92);
   }
   g.strokeStyle=j<29?'rgba(246,171,99,.29)':live?'rgba(116,255,183,.32)':'rgba(80,194,222,.26)';
   g.lineWidth=.95;g.stroke();
  }
  g.restore();
 }
 draw();new MutationObserver(draw).observe(document.getElementById('audio'),{attributes:true,subtree:true,attributeFilter:['data-speaking','aria-pressed']});
})();
