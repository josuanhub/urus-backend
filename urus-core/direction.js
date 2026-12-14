'use strict';
// Espacio del operador único del router privado de Brain. Versiones inmutables.
function valid(doc, agents) {
  const str = (x,n) => typeof x === 'string' && x.length <= n;
  if(doc?.mantra!==undefined&&!str(doc.mantra,200))return false;
  if(doc?.agenda!==undefined&&(!Array.isArray(doc.agenda)||doc.agenda.length>50||
    !doc.agenda.every(a=>a&&str(a.text,160)&&a.text.trim()&&typeof a.daily==='boolean'&&
      /^\d{4}-\d\d-\d\d$/.test(a.date)&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(a.time)&&
      (a.done===''||/^\d{4}-\d\d-\d\d$/.test(a.done)))))return false;
  return doc && /^\d{4}-\d\d-\d\d$/.test(doc.day) &&
    ['vision','goal','project','study','apply','result'].every(k => str(doc[k],500)) &&
    Array.isArray(doc.tasks) && doc.tasks.length === 3 &&
    doc.tasks.every(t => t && str(t.text,300) && typeof t.done === 'boolean') &&
    Array.isArray(doc.skills) && doc.skills.length <= 30 &&
    doc.skills.every(s => s && str(s.name,60) && s.name.trim() && agents.includes(s.agent) &&
      str(s.prompt,3000) && s.prompt.trim()) &&
    new Set(doc.skills.map(s => s.name.trim().toLowerCase())).size === doc.skills.length;
}

function mount(router,pool,registry) {
  const agents = Object.keys(registry.AGENTS).filter(k => registry.AGENTS[k].type !== 'panel');
  let ready;
  async function handle(req,res) {
    res.set('Cache-Control','no-store');
    try {
      if (!ready) ready = pool.query('CREATE TABLE IF NOT EXISTS os_operator_direction (rev integer PRIMARY KEY, doc jsonb NOT NULL, saved_at timestamptz NOT NULL DEFAULT now())')
        .catch(e => { ready = null; throw e; });
      await ready;
      if (req.method === 'GET') {
        const {rows} = await pool.query('SELECT rev,doc FROM os_operator_direction ORDER BY rev DESC LIMIT 1');
        let home;
        if(process.env.RAILWAY_ENVIRONMENT_NAME==='production'){
          try{
            home=(await pool.query(`SELECT texto,cuando,completado FROM home_recordatorios
              WHERE NOT completado OR cuando>=now()-interval '24 hours'
              ORDER BY completado,cuando LIMIT 12`)).rows;
          }catch{ /* Home can be absent without blocking the personal desk. */ }
        }
        return res.json({ok:true,agents,home,...(rows[0] || {rev:0,doc:null})});
      }
      const {rev,doc} = req.body || {};
      if (!Number.isSafeInteger(rev) || rev < 0 || !valid(doc,agents) || Buffer.byteLength(JSON.stringify(doc)) > 80000)
        return res.status(400).json({ok:false,error:'Revisa campos, tamaño y nombres de habilidades.'});
      const saved = await pool.query(`INSERT INTO os_operator_direction(rev,doc)
        SELECT $1::integer+1,$2::jsonb WHERE $1 = COALESCE((SELECT max(rev) FROM os_operator_direction),0)
        ON CONFLICT DO NOTHING RETURNING rev`,[rev,JSON.stringify(doc)]);
      if (!saved.rowCount) return res.status(409).json({ok:false,error:'Hay cambios en otra ventana. Copia tus notas antes de recargar.'});
      res.json({ok:true,rev:saved.rows[0].rev});
    } catch { res.status(500).json({ok:false,error:'No se pudo acceder a Mi día.'}); }
  }
  router.get('/direction',handle);
  router.post('/direction',handle);
}
module.exports={mount,valid};
