'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const { isIP } = require('node:net');
const studioAuth = require('./studio-auth');
const revealDB = require('./reveal.db');
const revealService = require('./reveal.service');

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const PIXEL_KEY = /^[0-9a-f]{48}$/;
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

function normalizeOrigin(value) {
  if (typeof value !== 'string' || value.length > 256) return null;
  try {
    const url = new URL(value);
    const supported = url.protocol === 'https:' || (url.protocol === 'http:' && LOOPBACK.has(url.hostname));
    if (!supported || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

const fail = (res, status, error) => res.status(status).json({ ok: false, error });
const handle = handler => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);

module.exports = function revealRoutes({ pool, env = process.env, startWorker = true }) {
  const router = express.Router();
  const mode = env.REVEAL_MODE || 'mock';
  const railwayOrigin = env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + env.RAILWAY_PUBLIC_DOMAIN : null;
  const apiOrigin = normalizeOrigin(env.REVEAL_PUBLIC_BASE_URL || railwayOrigin);
  const enabled = mode === 'mock' || (mode === 'real' && Boolean(env.PDL_API_KEY));
  const db = revealDB(pool);
  const service = revealService({ db, mode, pdlKey: env.PDL_API_KEY });
  router.use('/capture', require('./reveal.capture.routes')({
    pool, revealDB: db, env, apiOrigin, workspaceMode: mode, workspaceEnabled: enabled, startWorker
  }));
  if (enabled && startWorker) {
    setInterval(service.wake, 1500).unref();
  }

  const trackLimit = rateLimit({
    windowMs: 60_000,
    limit: 180,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  });

  // The pixel sends a simple, credential-free request. Check the actual Origin on every POST.
  router.post('/track', (req, res, next) => {
    res.removeHeader('Access-Control-Allow-Origin');
    res.removeHeader('Access-Control-Allow-Credentials');
    res.set('Cache-Control', 'no-store');
    res.vary('Origin');
    if (!enabled) return fail(res, 503, 'Reveal no está configurado.');
    if (!req.is('text/plain')) return fail(res, 415, 'Usa text/plain.');
    next();
  }, trackLimit, express.text({ type: 'text/plain', limit: '4kb', inflate: false }), handle(async (req, res) => {
    const origin = normalizeOrigin(req.get('Origin'));
    if (!origin) return fail(res, 403, 'Origen no autorizado.');
    let body;
    let page;
    try {
      body = JSON.parse(req.body);
      if (typeof body?.page_url !== 'string' || body.page_url.length > 1600) throw Error();
      page = new URL(body.page_url);
    } catch {
      return fail(res, 400, 'Evento inválido.');
    }
    if (typeof body.api_key !== 'string' || !PIXEL_KEY.test(body.api_key) ||
        typeof body.session_id !== 'string' || !UUID.test(body.session_id)) {
      return fail(res, 400, 'Evento inválido.');
    }
    if (page.origin !== origin || page.protocol + '//' + page.host !== origin || page.username || page.password) {
      return fail(res, 403, 'Origen no autorizado.');
    }
    const ip = mode === 'real' && isIP(req.ip || '') ? req.ip : null;
    const result = await db.track({
      key: body.api_key, origin, sessionId: body.session_id,
      pagePath: page.pathname, ip, mode
    });
    if (!result.accepted) return fail(res, 403, 'Origen o pixel no autorizado.');
    res.set('Access-Control-Allow-Origin', origin).status(204).end();
    if (result.inserted && startWorker) void service.wake();
  }));

  router.post('/workspace', studioAuth, handle(async (req, res) => {
    if (!enabled || !apiOrigin) return fail(res, 503, 'Configura REVEAL_MODE y REVEAL_PUBLIC_BASE_URL.');
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const origin = normalizeOrigin(req.body?.origin);
    if (!name || name.length > 120 || !origin) {
      return fail(res, 400, 'Indica name y origin exacto, por ejemplo https://www.empresa.com.');
    }
    const { pixel_key, ...workspace } = await db.createWorkspace({ name, origin, mode });
    const snippet = `<script defer src="${apiOrigin}/pixel.js" data-key="${pixel_key}"></script>`;
    res.set('Cache-Control', 'no-store').status(201).json({ ok: true, workspace, pixel_key, snippet });
  }));

  router.get('/visitors/:workspaceId', studioAuth, handle(async (req, res) => {
    const id = Number(req.params.workspaceId);
    if (!/^\d+$/.test(req.params.workspaceId) || !Number.isInteger(id) || id < 1 || id > 2147483647) {
      return fail(res, 400, 'Workspace inválido.');
    }
    const result = await db.listVisitors(id);
    if (!result) return fail(res, 404, 'Workspace no encontrado.');
    res.set('Cache-Control', 'no-store').json({ ok: true, ...result });
  }));

  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413) return fail(res, 413, 'Evento demasiado grande.');
    if (error.status === 415) return fail(res, 415, 'Formato no admitido.');
    console.error('[Reveal] Error HTTP', error.code || error.name);
    return fail(res, 500, 'No se pudo completar la operación.');
  });

  return router;
};
