const menu=document.querySelector('#menu'), nav=document.querySelector('#nav')
function toggle(open){
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  menu.textContent=open?'×':'☰'
}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape' && nav.classList.contains('open')){toggle(false);menu.focus()}
})
document.querySelectorAll('.client').forEach(button=>button.onclick=()=>document.querySelector('dialog').showModal())
document.querySelectorAll('[data-tabs]').forEach(group=>{
 const panels=group.querySelectorAll('article'), buttons=group.querySelectorAll('button')
 buttons.forEach((button,n)=>button.onclick=()=>{
   buttons.forEach((b,k)=>{b.setAttribute('aria-pressed',String(n===k));panels[k].hidden=k!==n})
 })
})
const calc=document.querySelector('#calc')
if(calc){
 const result=document.querySelector('output'), fields=[...calc.querySelectorAll('input')]
 const fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:2})
 calc.oninput=()=>{
  if(fields.some(x=>!x.validity.valid)){result.textContent='Revisa los campos. Usa valores positivos o cero, al menos una persona, hasta 168 horas y un porcentaje de 0 a 100.';return}
  const [n,h,c,r]=fields.map(x=>x.valueAsNumber), hours=n*h*52, freed=hours*r/100
  result.innerHTML='<b>'+fmt(freed)+' h</b> de capacidad recuperable <b>$'+fmt(freed*c)+'</b> de valor potencial<hr>Trabajo actual · '+fmt(hours)+' h · $'+fmt(hours*c)
 }
 calc.oninput()
}
