'use strict';
// A new, explicitly chosen browser profile. Never infer an existing identity from Studio.
// IndexedDB serializes competing tabs. Keep only a non-exportable signing key locally.
window.dayProfile=async function(api){
 await api('/api/espejo/access');
 const candidate=await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256'},false,['sign']);
 const db=await new Promise((resolve,reject)=>{
  const open=indexedDB.open('urus-private-day',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('keys');
  open.onsuccess=()=>resolve(open.result);
  open.onerror=()=>reject(open.error);
 });
 async function record(confirmed=false){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('keys','readwrite'),table=tx.objectStore('keys');
   const read=table.get('day');
   let entry;
   read.onsuccess=()=>{
    entry=read.result||{key:candidate,ready:false};
    if(confirmed)entry.ready=true;
    if(!read.result||confirmed)table.put(entry,'day');
   };
   tx.oncomplete=()=>resolve(entry);
   tx.onabort=()=>reject(tx.error);
  });
 }
 try{
  const {key,ready}=await record();
  async function derive(label){
   const bytes=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('urus-day-v1/'+label));
   return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  }
  const [alias,password]=await Promise.all([derive('alias'),derive('login')]);
  const body={email:'day-'+alias.slice(0,40)+'@device.invalid',password};
  const login=()=>api('/v1/auth/login','POST',body);
  if(ready)return await login();
  let result;
  try{result=await api('/v1/auth/signup','POST',body)}
  catch(e){if(e.status!==409)throw e;result=await login()}
  if(result.token)await record(true);
  return result;
 }finally{db.close()}
};
