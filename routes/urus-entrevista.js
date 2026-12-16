'use strict';
// Puente privado entre public/entrevista.html y Anthropic. La clave nunca llega al navegador.
const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const crypto = require('node:crypto');

const DAILY = Number(process.env.URUS_ENTREVISTA_MAX_DIA || 80); // llamadas; un análisis usa unas 6
let day = '', used = 0; // se reinicia si el servidor se reinicia
const same = (a, b) => crypto.timingSafeEqual(
  crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

router.post('/', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), async (req, res) => {
  const fail = (status, message) => res.status(status).json({ error: { message } });
  const code = process.env.URUS_ENTREVISTA_CODE, key = process.env.ANTHROPIC_API_KEY;
  if (!code || !key) return fail(503, 'Falta configurar URUS_ENTREVISTA_CODE o ANTHROPIC_API_KEY.');
  if (!same(String(req.get('x-urus-code') || ''), code)) return fail(401, 'Código de acceso incorrecto.');
  const prompt = req.body?.messages?.[0]?.content;
  if (typeof prompt !== 'string' || !prompt || prompt.length > 30000) return fail(400, 'Solicitud no válida.');
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (used >= DAILY) return fail(429, 'Se alcanzó el límite de hoy.');
  used++;
  // El modelo y los límites los decide el servidor, no el navegador.
  const body = { model: process.env.URUS_ENTREVISTA_MODEL || 'claude-sonnet-4-6', max_tokens: 1500,
    messages: [{ role: 'user', content: prompt }] };
  if (req.body.tools) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }];
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: AbortSignal.timeout(120000),
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body) });
    const data = await r.json();
    if (!r.ok) { console.error('[entrevista]', r.status, data.error?.message); return fail(502, 'La IA no respondió. Revisa los registros.'); }
    res.json({ content: data.content });
  } catch (e) { console.error('[entrevista]', e.message); fail(502, 'La IA tardó demasiado o no respondió.'); }
});
module.exports = router;
