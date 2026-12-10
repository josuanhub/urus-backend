'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const cors = require('cors');
const express = require('express');
const { Pool } = require('pg');
const revealDB = require('../urus-core/reveal.db');
const revealRoutes = require('../urus-core/reveal.routes');
const revealService = require('../urus-core/reveal.service');

const database = process.env.REVEAL_TEST_DATABASE_URL;
const origin = 'https://cliente.example';
const foreignOrigin = 'https://otro.example';
const staticRoot = path.resolve(__dirname, '../public');

test('Reveal: snippet, deduplicación, origen, borrador y cuota concurrente', {
  skip: !database && 'Define REVEAL_TEST_DATABASE_URL con una base PostgreSQL de pruebas.',
  timeout: 30000
}, async t => {
  const schema = 'reveal_test_' + randomUUID().replaceAll('-', '');
  const admin = new Pool({ connectionString: database });
  const pool = new Pool({ connectionString: database, options: '-c search_path=' + schema, max: 12 });
  const previousSecret = process.env.STUDIO_PASSWORD;
  process.env.STUDIO_PASSWORD = 'reveal-test-only';
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    if (previousSecret === undefined) delete process.env.STUDIO_PASSWORD;
    else process.env.STUDIO_PASSWORD = previousSecret;
    await pool.end();
    await admin.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE');
    await admin.end();
  });
  await admin.query('CREATE SCHEMA ' + schema);

  const app = express();
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json());
  app.use(express.static(staticRoot));
  const env = { REVEAL_MODE: 'mock', PDL_API_KEY: 'test-never-used' };
  app.use('/v1/os-brain/reveal', (req, res, next) => reveal(req, res, next));
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  env.REVEAL_PUBLIC_BASE_URL = base;
  const reveal = revealRoutes({ pool, env, startWorker: false });
  const db = revealDB(pool);
  const worker = revealService({ db, mode: 'mock' });
  const http = global.fetch;
  t.mock.method(global, 'fetch', (url, options) => {
    assert.equal(new URL(url).origin, base, 'La simulación no debe hacer llamadas externas');
    return http(url, options);
  });

  const auth = { 'x-studio-password': process.env.STUDIO_PASSWORD };
  async function workspace(name) {
    const response = await fetch(base + '/v1/os-brain/reveal/workspace', {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, origin })
    });
    assert.equal(response.status, 201);
    const data = await response.json();
    assert.equal(data.workspace.leads_limit, 25);
    assert.equal(data.workspace.mode, 'mock');
    assert.equal(data.snippet, `<script defer src="${base}/pixel.js" data-key="${data.pixel_key}"></script>`);
    return data;
  }

  function track(key, sessionId, page, source = origin) {
    return fetch(base + '/v1/os-brain/reveal/track', {
      method: 'POST', headers: { Origin: source, 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ api_key: key, session_id: sessionId, page_url: page })
    });
  }
  async function list(id) {
    const response = await fetch(base + '/v1/os-brain/reveal/visitors/' + id, { headers: auth });
    assert.equal(response.status, 200);
    return response.json();
  }

  const first = await workspace('Demo Reveal');
  const pixel = readFileSync(path.join(staticRoot, 'pixel.js'), 'utf8');
  assert(Buffer.byteLength(pixel) < 3000);
  assert.equal(await (await fetch(base + '/pixel.js')).text(), pixel);
  const storage = new Map();
  const submissions = [];
  const context = {
    document: { currentScript: { src: base + '/pixel.js', dataset: { key: first.pixel_key } } },
    navigator: {},
    location: { origin, pathname: '/servicios' },
    URL, crypto: { randomUUID },
    window: { sessionStorage: {
      getItem: key => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key)
    } },
    fetch(url, options) {
      const submission = fetch(url, { ...options, headers: { ...options.headers, Origin: origin } });
      submissions.push(submission);
      return submission;
    }
  };
  runInNewContext(pixel, context);
  runInNewContext(pixel, context);
  assert.equal(submissions.length, 1);
  const accepted = await submissions[0];
  assert.equal(accepted.status, 204);
  assert.equal(accepted.headers.get('access-control-allow-origin'), origin);
  assert.equal(accepted.headers.has('access-control-allow-credentials'), false);
  const session = storage.get('urus-reveal:' + first.pixel_key + ':session');
  assert.equal((await track(first.pixel_key, session, origin + '/servicios?ignored=1')).status, 204);
  const forbidden = await track(first.pixel_key, randomUUID(), foreignOrigin + '/servicios', foreignOrigin);
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.headers.has('access-control-allow-origin'), false);
  assert.equal((await fetch(base + '/v1/os-brain/reveal/visitors/' + first.workspace.id)).status, 401);

  await worker.wake();
  const firstResult = await list(first.workspace.id);
  assert.equal(firstResult.visitors.length, 1);
  assert.equal(firstResult.workspace.leads_used, 1);
  assert.equal(firstResult.visitors[0].draft_status, 'ready');
  assert.equal(firstResult.visitors[0].page_path, '/servicios');
  assert.match(firstResult.visitors[0].ai_draft_message, /^\[SIMULACIÓN\]/);
  assert.equal((await pool.query('SELECT COUNT(ip_address)::integer AS n FROM reveal_visitors')).rows[0].n, 0);

  const second = await workspace('Prueba de cuota');
  const burst = await Promise.all(Array.from({ length: 40 }, (_, i) =>
    track(second.pixel_key, randomUUID(), origin + '/servicios/' + i)
  ));
  assert(burst.every(response => response.status === 204));
  // Workers claim jobs before any increments, then all try to reserve quota concurrently.
  const claimed = await Promise.all(Array.from({ length: 40 }, () => db.claim('mock')));
  assert.equal(new Set(claimed.map(job => job.id)).size, 40);
  assert(claimed.every(job => job.leads_used === 0));
  await Promise.all(claimed.map(job => db.match(job, {
    name: 'Empresa de prueba', domain: 'empresa.example', confidence: 'simulated'
  })));
  await worker.wake();
  const secondResult = await list(second.workspace.id);
  assert.equal(secondResult.workspace.leads_used, 25);
  assert.equal(secondResult.visitors.filter(row => row.draft_status === 'ready').length, 25);
  assert.equal(secondResult.visitors.filter(row => row.enrichment_status === 'quota_exceeded').length, 15);
});
