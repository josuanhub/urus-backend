'use strict';
document.getElementById('market').onclick=async function(){
 const key=document.querySelector('#founder [name=key]');
 const message=document.getElementById('error');
 if(!key.value){key.focus();message.textContent='Introduce tu clave para descargar el informe.';return}
 this.disabled=true;message.textContent='Consultando fuentes públicas…';
 try{
   const request=fetch('/v1/os-brain/market/report',{headers:{'x-studio-password':key.value},redirect:'error'});
   key.value='';
   const result=await request;
   if(!result.ok)throw Error();
   const link=document.createElement('a');
   link.href=URL.createObjectURL(await result.blob());link.download='URUS-Mercado.html';link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);message.textContent='';
 }catch{message.textContent='No se pudo descargar. Verifica la clave y la disponibilidad de las fuentes.'}
 finally{this.disabled=false}
};
