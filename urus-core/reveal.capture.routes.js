'use strict';

const express = require('express');
const studioAuth = require('./studio-auth');
const database = require('./reveal.capture.db');
const { discover } = require('./reveal.capture.sources');
const { readConfig, makeDelivery, compose, token, digest } = require('./reveal.capture.outreach');

const states = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const statuses = new Set(['new','queued','contacted','installed']);
const validToken = /^[a-zA-Z0-9_-]{43}$/;
const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const clean = input => typeof input === 'string' ? input.trim().replace(/\s+/g, ' ') : '';
const id = input => /^\d{1,10}$/.test(String(input)) && Number(input) > 0 && Number(input) <= 2147483647 ? Number(input) : null;
const fail = (res, status, error) => res.status(status).json({ ok: false, error });
const handle = fn => (req, res, next) => Promise.resolve(fn(req,res)).catch(next);

function page(res, title, content) {
  res.set('Referrer-Policy','no-referrer');
  return res.type('html').send(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' +
    escape(title) + '</title><main><h1>' + escape(title) + '</h1>' + content + '</main></html>'
  );
}

module.exports = function captureRoutes({
  pool, revealDB, env, apiOrigin, workspaceMode, workspaceEnabled, startWorker, delivery, source = discover
}) {
  const router = express.Router();
  const db = database(pool, revealDB);
  const config = { ...readConfig(env, apiOrigin), workspaceMode };
  config.enabled = config.enabled && workspaceEnabled;
  const send = config.enabled ? delivery || makeDelivery(config, env) : null;

  let discovering = false;
  async function runBatch() {
    if (discovering || !config.enabled) return;
    discovering = true;
    try {
      const batch = await db.claimBatch(config.mode);
      if (!batch) return;
      try {
        await db.saveBatch(batch, await source(batch));
      } catch {
        await db.failBatch(batch.id);
      }
    } catch (error) {
      console.error('[Reveal capture] Error en lote', error.code || error.name);
    } finally {
      discovering = false;
    }
  }

  let delivering = false;
  async function runDelivery() {
    if (delivering || !config.enabled) return;
    delivering = true;
    try {
      const invite = token();
      const optout = token();
      const job = await db.claimEmail(config, { invite: digest(invite), unsubscribe: digest(optout) });
      if (!job) return;
      if (await db.suppressed(job.email)) {
        await db.finishEmail(job.id, 'suppressed');
        return;
      }
      let receipt;
      try {
        receipt = await send(compose(job, config, invite, optout));
      } catch (error) {
        const rejected = [550, 551, 553].includes(error.responseCode) && error.command === 'RCPT TO';
        await db.finishEmail(job.id, rejected ? 'failed' : 'unknown');
        return;
      }
      await db.finishEmail(job.id, receipt.simulated ? 'simulated' : 'sent', receipt.id);
    } catch (error) {
      console.error('[Reveal capture] Error en entrega', error.code || error.name);
    } finally {
      delivering = false;
    }
  }

  if (config.enabled && startWorker) {
    setInterval(runBatch, 2500).unref();
    setInterval(runDelivery, 2500).unref();
  }

  router.use((req,res,next) => { res.set('Cache-Control','no-store'); next(); });
  router.get('/invite/:token', handle(async (req,res) => {
    const workspace = validToken.test(req.params.token) && await db.invite(digest(req.params.token));
    if (!workspace || !apiOrigin) return fail(res,404,'Invitation not found.');
    const snippet = '<script defer src="' + apiOrigin + '/pixel.js" data-key="' + workspace.pixel_key + '"></script>';
    return page(res, 'URUS Reveal trial', '<p>Workspace: ' + escape(workspace.name) + '</p><p>Install this snippet on ' +
      escape(workspace.origin) + ' and open a page to confirm installation.</p><p>' +
      (workspace.mode === 'mock' ? 'Simulated data. ' : '') + 'Trial limit: ' + workspace.leads_limit + ' matched visits.</p><pre>' +
      escape(snippet) + '</pre>');
  }));

  router.get('/unsubscribe/:token', (req,res) => {
    if (!validToken.test(req.params.token)) return fail(res,404,'Link not found.');
    return page(res, 'Unsubscribe from URUS Reveal', '<form method="post"><button type="submit">Unsubscribe</button></form>');
  });
  router.post('/unsubscribe/:token', handle(async (req,res) => {
    if (!validToken.test(req.params.token) || !await db.unsubscribe(digest(req.params.token))) {
      return fail(res,404,'Link not found.');
    }
    return page(res, 'You are unsubscribed', '<p>Future URUS Reveal outreach to this address is blocked.</p>');
  }));

  router.use(studioAuth);
  router.get('/status', (req,res) => res.json({ ok: true, mode: config.mode, enabled: config.enabled }));
  router.post('/batches', handle(async (req,res) => {
    if (!config.enabled) return fail(res,503,'Captación no configurada.');
    const input = { niche: clean(req.body?.niche), city: clean(req.body?.city),
      state: clean(req.body?.state).toUpperCase(), limit: req.body?.limit ?? 5,
      targetDomain: clean(req.body?.target_domain).toLowerCase().replace(/^www\./, '') };
    if (req.body?.target_domain !== undefined &&
        (input.targetDomain.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(input.targetDomain))) {
      return fail(res,400,'target_domain debe ser un hostname público sin ruta.');
    }
    if (!input.niche || input.niche.length > 100 || !input.city || input.city.length > 80 ||
        !states.has(input.state) || !Number.isInteger(input.limit) || input.limit < 1 || input.limit > 8) {
      return fail(res,400,'Indica niche, city, código estatal de EE. UU. y limit entre 1 y 8.');
    }
    const batch = await db.createBatch(input, config);
    res.status(202).json({ ok: true, batch });
    if (startWorker) void runBatch();
  }));
  router.get('/batches/:id', handle(async (req,res) => {
    if (!id(req.params.id)) return fail(res,400,'Lote inválido.');
    const batch = await db.batchById(id(req.params.id));
    if (!batch) return fail(res,404,'Lote no encontrado.');
    return res.json({ ok: true, batch });
  }));
  router.get('/prospects', handle(async (req,res) => {
    const { batch_id, status, before_id } = req.query;
    if ((batch_id !== undefined && !id(batch_id)) || (status !== undefined && !statuses.has(status)) ||
        (before_id !== undefined && !id(before_id))) return fail(res,400,'Filtro inválido.');
    const prospects = await db.list(id(batch_id), status || null, id(before_id));
    return res.json({ ok: true, prospects });
  }));
  router.post('/prospects/:id/workspace', handle(async (req,res) => {
    const prospectId = id(req.params.id);
    const workspaceId = id(req.body?.workspace_id);
    if (!prospectId || !workspaceId) return fail(res,400,'Identificador inválido.');
    let prospect;
    try {
      prospect = await db.linkWorkspace(prospectId,workspaceId,config.mode,config.workspaceMode);
    } catch (error) {
      if (error.code !== '23505') throw error;
    }
    if (!prospect) return fail(res,409,'Workspace incompatible o ya vinculado.');
    return res.json({ ok: true, prospect });
  }));
  router.use((error,req,res,next) => {
    if (res.headersSent) return next(error);
    console.error('[Reveal capture] HTTP', error.code || error.name);
    return fail(res,500,'No se pudo completar la operación de captación.');
  });
  return router;
};
