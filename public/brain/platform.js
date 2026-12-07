'use strict';
(async()=>{
  const id=location.hash.slice(1);
  const frame=document.querySelector('iframe');
  const status=document.getElementById('message');
  const password=sessionStorage.getItem('brain_pw');
  async function request(path,options={}) {
    const response=await fetch('/v1/os-brain'+path,{...options,headers:{'x-studio-password':password,'Content-Type':'application/json'},cache:'no-store'});
    const body=await response.json();
    if (!response.ok) throw Error(body.error || 'No se pudo completar la operación.');
    return body;
  }
  // Esta función se instala dentro del iframe. Solo recibe el canal para sus propios datos.
  function connect(){
    const channel=new MessageChannel(), pending=new Map();
    let next=0;
    channel.port1.onmessage=({data})=>{
      const pair=pending.get(data.id);
      if (!pair) return;
      pending.delete(data.id);
      if (data.error) pair.reject(Error(data.error)); else pair.resolve(data.value);
    };
    function call(op,data,version){
      return new Promise((resolve,reject)=>{
        const id=++next; pending.set(id,{resolve,reject});
        channel.port1.postMessage({id,op,data,version});
      });
    }
    window.urus=Object.freeze({load:()=>call('load'),save:(data,version)=>call('save',data,version)});
    parent.postMessage('urus-platform-ready','*',[channel.port2]);
  }
  try {
    if (!password) throw Error('Entra a Brain y abre la plataforma desde el Historial.');
    if (!/^[a-f0-9-]{36}$/i.test(id)) throw Error('Encargo inválido.');
    const {run}=await request('/run/'+id);
    const app=run?.result?.factory?.app;
    if (!app || !['completed','completed_with_issues'].includes(run.status)) throw Error('La aplicación todavía no está lista.');
    const nonce=crypto.randomUUID();
    window.addEventListener('message',function bind(event){
      if(event.source!==frame.contentWindow || event.origin!=='null' || event.data!=='urus-platform-ready' || !event.ports[0]) return;
      window.removeEventListener('message',bind);
      const port=event.ports[0];
      port.onmessage=async({data:msg})=>{
        try {
          if(!['load','save'].includes(msg.op)) throw Error('Operación inválida.');
          const options=msg.op==='save'?{method:'PUT',body:JSON.stringify({data:msg.data,version:msg.version})}:{};
          port.postMessage({id:msg.id,value:await request('/platforms/'+id+'/data',options)});
        } catch(error){port.postMessage({id:msg.id,error:error.message});}
      };
    });
    document.getElementById('title').textContent=app.title;
    document.title=app.title+' · URUS';
    frame.srcdoc='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-'+nonce+'\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">'+
      '<style>'+app.css+'</style></head><body>'+app.html+'<script nonce="'+nonce+'">('+connect.toString()+')();<\/script>'+
      '<script nonce="'+nonce+'">'+app.js+'<\/script></body></html>';
    frame.hidden=false;status.hidden=true;
  } catch(error){status.textContent=error.message;}
})();
