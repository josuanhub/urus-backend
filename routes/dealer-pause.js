'use strict';

// These POST routes run before the shared server.js handlers. Acknowledge
// disabled traffic without a reply, a model call or a provider retry.
module.exports = function mountDealerPause(router, db) {
  const dealer = 'ivan_auto_imports';
  const digits = value => String(value || '').replace(/\D/g, '');
  const silent = res => res.status(200).type('text/xml').send('<Response></Response>');
  router.post('/webhook/facebook', (req,res,next) => {
    const body = req.body;
    if (body?.object !== 'page' || !Array.isArray(body.entry)) return next();
    const remaining = body.entry.filter(e => String(e?.id) !== '179445479537142');
    if (!remaining.length) return res.sendStatus(200);
    body.entry = remaining;
    return next();
  });
  router.post('/webhook/whatsapp-dealer',async (req,res,next) => {
    const to = digits(req.body?.To);
    if (!to) return silent(res);
    try {
      const result = await db().query(
        "SELECT 1 FROM dealers WHERE dealer_id=$1 AND regexp_replace(whatsapp_from,'[^0-9]','','g')=$2 LIMIT 1",
        [dealer,to]);
      if (result.rows.length) return silent(res);
    } catch { return res.sendStatus(503); }
    return next();
  });
  router.post('/v1/whatsapp/webhook',async (req,res,next) => {
    const to=String(req.body?.To || '').replace('whatsapp:', '').trim();
    if (!to) return next();
    try {
      const result=await db().query(
        `SELECT 1 FROM factory_integrations fi JOIN factory_specs fs ON fs.project_id=fi.project_id
         WHERE fi.tipo='whatsapp-twilio' AND fi.estado='conectada'
         AND fi.credenciales->>'numero_twilio'=$1
         AND lower(trim(COALESCE(to_jsonb(fs)->>'company',to_jsonb(fs)->'spec'->>'company',''))) ~ '^iv[aá]n[ _-]*auto[ _-]*imports?([^a-z]|$)' LIMIT 1`,[to]);
      if(result.rows.length)return silent(res);
    } catch {return res.sendStatus(503);}
    return next();
  });
};
