'use strict';
// Optional Enterprise adapter. The server must verify session and membership
// on every request. Never use a tenant from a form, query or request header.
const uuid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const allowed={admin:['read','write','analyze'],operator:['read','write','analyze'],viewer:['read']};
function storage(pool,resolve){
  let ready;
  const shared=typeof resolve==='function';
  if(resolve!==undefined&&!shared)throw Error('Invalid Scan identity resolver');
  const table=shared?'os_business_scans_tenant':'os_business_scans';
  function protect(action,handler){
    return async(req,res)=>{
      res.set('Cache-Control','no-store');
      let tenant=null;
      if(shared){
        try{
          const identity=await resolve(req);
          if(!identity||!uuid.test(identity.tenantId)||!uuid.test(identity.userId)||
             !Object.hasOwn(allowed,identity.role)||!allowed[identity.role].includes(action))return res.sendStatus(403);
          tenant=identity.tenantId;
        }catch{return res.sendStatus(403)}
      }
      return handler(req,res,tenant);
    };
  }
  async function init(){
    if(!ready)ready=pool.query(`CREATE TABLE IF NOT EXISTS ${table}(
      ${shared?'tenant_id uuid NOT NULL,':''}id uuid NOT NULL,rev integer NOT NULL,
      doc jsonb NOT NULL,saved_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(${shared?'tenant_id,':''}id,rev))`).catch(e=>{ready=null;throw e});
    await ready;
  }
  const filter=n=>shared?' AND tenant_id=$'+n+'::uuid':'';
  const params=(tenant,...args)=>shared?[...args,tenant]:args;
  return {protect,init,
    list:tenant=>pool.query(`SELECT * FROM (SELECT DISTINCT ON(id) id,rev,doc->>'name' AS name,
      doc->>'santiago' AS santiago,saved_at FROM ${table} WHERE true${filter(1)}
      ORDER BY id,rev DESC) x ORDER BY saved_at DESC`,params(tenant)),
    read:(tenant,id,v)=>pool.query(`SELECT id,rev,doc FROM ${table}
      WHERE id=$1 AND ($2::integer IS NULL OR rev=$2)${filter(3)} ORDER BY rev DESC LIMIT 1`,params(tenant,id,v)),
    append:(tenant,id,rev,doc)=>pool.query(`INSERT INTO ${table}(${shared?'tenant_id,':''}id,rev,doc)
      SELECT ${shared?'$4::uuid,':''}$1::uuid,$2::integer+1,$3::jsonb
      WHERE $2=coalesce((SELECT max(rev) FROM ${table} WHERE id=$1${filter(4)}),0)
      ON CONFLICT DO NOTHING RETURNING rev`,params(tenant,id,rev,JSON.stringify(doc)))
  };
}
module.exports=storage;
