'use strict';
module.exports = function platformData(router, pool, wrap) {
  let storage;
  const route = '/platforms/:id/data';
  async function ready(req,res,next) {
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(req.params.id)) return res.sendStatus(404);
    const found = await pool.query("SELECT 1 FROM os_runs WHERE id=$1 AND status IN ('completed','completed_with_issues') AND result->'factory'->'app' IS NOT NULL",[req.params.id]);
    if (!found.rowCount) return res.sendStatus(404);
    storage ??= pool.query('CREATE TABLE IF NOT EXISTS os_platform_data (run_id uuid PRIMARY KEY REFERENCES os_runs(id) ON DELETE CASCADE, data jsonb NOT NULL, version integer NOT NULL)').catch(e=>{storage=null; throw e;});
    await storage;
    return next();
  }
  const check = (req,res,next)=>ready(req,res,next).catch(next);
  router.get(route,check,wrap(async(req,res)=>{
    const r=await pool.query('SELECT data,version FROM os_platform_data WHERE run_id=$1',[req.params.id]);
    res.json(r.rows[0] || {data:null,version:0});
  }));
  router.put(route,check,wrap(async(req,res)=>{
    const {data,version}=req.body||{};
    if (!data || typeof data!=='object' || !Number.isSafeInteger(version) || version<0 || Buffer.byteLength(JSON.stringify(data))>64000)
      return res.status(400).json({error:'Documento o versión inválidos (máximo 64 KB).'});
    const params=[req.params.id,JSON.stringify(data)];
    const r=version===0
      ? await pool.query('INSERT INTO os_platform_data VALUES ($1,$2,1) ON CONFLICT DO NOTHING RETURNING data,version',params)
      : await pool.query('UPDATE os_platform_data SET data=$2,version=version+1 WHERE run_id=$1 AND version=$3 RETURNING data,version',[...params,version]);
    if (!r.rowCount) return res.status(409).json({error:'Los datos cambiaron. Recarga antes de guardar.'});
    res.json(r.rows[0]);
  }));
};
