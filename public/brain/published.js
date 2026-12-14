'use strict';
(async()=>{
 const token=location.hash.slice(1),status=document.getElementById('status');
 try{
  if(!/^[a-f0-9-]{36}$/.test(token))throw Error();
  const response=await fetch('/v1/os-brain/published/'+token,{cache:'no-store',credentials:'omit'});
  if(!response.ok)throw Error();
  const {title,html,css,js}=await response.json();
  document.title=title;
  status.textContent='Aplicación pública · Tus cambios se guardan únicamente en este navegador.';
  const frame=document.createElement('iframe');
  frame.title=title;frame.sandbox='allow-scripts';frame.referrerPolicy='no-referrer';
  function connect(){
    const c=new MessageChannel(),pending=new Map();let count=0;
    c.port1.onmessage=({data})=>{const pair=pending.get(data.id);if(pair){pending.delete(data.id);data.error?pair.reject(Error(data.error)):pair.resolve(data.value)}};
    function send(op,data,version){return new Promise((resolve,reject)=>{const id=++count;pending.set(id,{resolve,reject});c.port1.postMessage({op,id,data,version})})}
    window.urus=Object.freeze({load:()=>send('load'),save:(data,version)=>send('save',data,version)});
    parent.postMessage('app-ready','*',[c.port2]);
  }
  const key='published:'+token;
  function ready(e){
    if(e.source!==frame.contentWindow||e.data!=='app-ready'||!e.ports[0])return;
    removeEventListener('message',ready);
    const port=e.ports[0];
    port.onmessage=async({data:m})=>{
      if(!m||!['load','save'].includes(m.op))return;
      const process=()=>{
        let value=JSON.parse(localStorage.getItem(key)||'{"version":0,"data":null}');
        if(m.op==='save'){
          if(value.version!==m.version)throw Error('La versión cambió. Recarga los datos.');
          if(!m.data||typeof m.data!=='object'||new TextEncoder().encode(JSON.stringify(m.data)).length>64000)throw Error('Datos inválidos o demasiado grandes.');
          value={data:m.data,version:value.version+1};localStorage.setItem(key,JSON.stringify(value));
        }
        port.postMessage({id:m.id,value});
      };
      try{if(navigator.locks)await navigator.locks.request(key,process);else process()}catch(err){port.postMessage({id:m.id,error:err.message})}
    };
  }
  addEventListener('message',ready);
  const nonce=crypto.randomUUID();
  frame.srcdoc=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'nonce-${nonce}';style-src 'unsafe-inline';img-src data: blob:;media-src blob: data:;form-action 'none';base-uri 'none'"><style>${css}</style><body>${html}<script nonce="${nonce}">(${connect.toString()})();<\/script><script nonce="${nonce}">${js}<\/script></body></html>`;
  document.body.append(frame);
 }catch{status.textContent='Este enlace no está disponible.'}
})();
