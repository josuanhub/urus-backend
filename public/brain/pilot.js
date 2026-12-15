'use strict';
document.getElementById('access').onsubmit=async function(e){
 e.preventDefault();const button=this.querySelector('button');if(button.disabled)return;button.disabled=true;
 const status=document.getElementById('status');
 const token=document.getElementById('code').value.trim();
 async function request(payload){
  const r=await fetch('/v1/os-brain/client-pilot',{method:'POST',cache:'no-store',credentials:'omit',headers:{'Content-Type':'application/json','x-pilot-key':token},body:JSON.stringify(payload)});
  if(!r.ok)throw Error(r.status===409?'Recarga los datos y comprueba el acceso.':'No se pudo completar la operación.');
  return r.json();
 }
 try{
  if(!/^[a-f0-9]{64}$/.test(token||''))throw Error();
  const {title,html,css,js}=await request({op:'open'});
  this.reset();this.remove();document.title=title;
  status.textContent='Piloto privado · Datos compartidos por este equipo · Utiliza datos de prueba.';
  const frame=document.createElement('iframe');
  frame.title=title;frame.sandbox='allow-scripts';frame.referrerPolicy='no-referrer';
  function connect(){
    const c=new MessageChannel(),pending=new Map();let count=0;
    c.port1.onmessage=({data})=>{const pair=pending.get(data.id);if(pair){pending.delete(data.id);data.error?pair.reject(Error(data.error)):pair.resolve(data.value)}};
    function send(op,data,version){return new Promise((resolve,reject)=>{const id=++count;pending.set(id,{resolve,reject});c.port1.postMessage({op,id,data,version})})}
    window.urus=Object.freeze({load:()=>send('load'),save:(data,version)=>send('save',data,version)});
    parent.postMessage('app-ready','*',[c.port2]);
  }

  function ready(e){
    if(e.source!==frame.contentWindow||e.data!=='app-ready'||!e.ports[0])return;
    removeEventListener('message',ready);
    const port=e.ports[0];
    port.onmessage=async({data:m})=>{
      if(!m||!['load','save'].includes(m.op))return;
      try{
        const value=await request({op:m.op,version:m.version,data:m.data});
        port.postMessage({id:m.id,value});
      }catch(err){port.postMessage({id:m.id,error:err.message})}
    };
  }
  addEventListener('message',ready);
  const nonce=crypto.randomUUID();
  frame.srcdoc=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'nonce-${nonce}';style-src 'unsafe-inline';img-src data: blob:;media-src blob: data:;form-action 'none';base-uri 'none'"><style>${css}</style><body>${html}<script nonce="${nonce}">(${connect.toString()})();<\/script><script nonce="${nonce}">${js}<\/script></body></html>`;
  document.body.append(frame);
 }catch{button.disabled=false;status.textContent='Comprueba el código y la vigencia del piloto.'}
};
