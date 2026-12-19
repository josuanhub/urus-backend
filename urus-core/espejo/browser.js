'use strict';
// A separate, scoped session. Never store the account's bearer token in web storage.
const {createHmac,timingSafeEqual,randomUUID}=require('node:crypto');
const name='__Host-urus-day';
const lifetime=7*86400*1000;
const opts={httpOnly:true,secure:true,sameSite:'strict',path:'/'};
function mac(data){
 return createHmac('sha256',process.env.JWT_SECRET).update('espejo-browser-v1:'+data).digest();
}
function save(req,res){
 const {id,email}=req.user;
 const handle=randomUUID();
 const data=Buffer.from(JSON.stringify({id,email,handle,until:Date.now()+lifetime})).toString('base64url');
 res.cookie(name,data+'.'+mac(data).toString('base64url'),{...opts,maxAge:lifetime});
 res.set('Cache-Control','no-store').json({handle});
}
function clear(req,res){
 res.clearCookie(name,opts).status(204).end();
}
function identity(authRequired){
 return (req,res,next)=>{
  if(req.headers.authorization)return authRequired(req,res,next);
  try{
   const cookie=(req.headers.cookie||'').split(/;\s*/).find(k=>k.startsWith(name+'='));
   const [data,signature]=cookie.slice(name.length+1).split('.');
   if(!timingSafeEqual(mac(data),Buffer.from(signature,'base64url')))throw Error();
   const x=JSON.parse(Buffer.from(data,'base64url').toString());
   if(x.until<=Date.now()||!x.handle||x.handle!==req.headers['x-day-device'])throw Error();
   req.user={id:x.id,email:x.email};
  }catch{return res.status(401).json({error:'session_required'})}
  return next();
 };
}
module.exports={save,clear,identity};
