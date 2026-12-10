'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { setTimeout: wait } = require('node:timers/promises');
const { test } = require('node:test');
const express = require('express');
const { Pool } = require('pg');
const revealDB = require('../urus-core/reveal.db');
const revealRoutes = require('../urus-core/reveal.routes');
const captureRoutes = require('../urus-core/reveal.capture.routes');
const { discover } = require('../urus-core/reveal.capture.sources');

const database = process.env.REVEAL_TEST_DATABASE_URL;

test('captación: obtiene correo publicado y exige ubicación en fuente de primera parte', async () => {
  const calls = [];
  const tools = async (name,input) => {
    calls.push({ name, input });
    if (name === 'web_search') return { ok:true, data:{ results:[
      {title:'Example',url:'https://us.example/'},
      {title:'Elsewhere',url:'https://elsewhere.example/'},
      {title:'Offsite',url:'https://offsite.example/'}
    ]} };
    const page = {
      'https://us.example/': '<p><a href="/contact">Contact</a></p>',
      'https://us.example/contact': '<p>Austin, TX</p><a href="mailto:sales@us.example">Sales</a>',
      'https://elsewhere.example/': '<p>San Juan, PR</p><p>sales@elsewhere.example</p>',
      'https://offsite.example/': '<p>Austin, TX</p><p>sales@different.example</p>'
    }[input.url];
    return {ok:true,data:{title:'Company',html:page}};
  };
  const results = await discover({ mode:'smtp', niche:'roofing', city:'Austin', state:'TX', limit_count:5 }, tools);
  assert.match(calls[0].input.query,/roofing in Austin, TX/);
  calls.length = 0;
  const scoped = await discover({ mode:'smtp', niche:'roofing', city:'Austin', state:'TX', limit_count:1,
    target_domain:'us.example' }, tools);
  assert.match(calls[0].input.query,/site:us\.example/);
  assert.deepEqual(scoped.map(row => row.domain), ['us.example']);
  assert(!calls.some(call => call.input.url?.includes('offsite.example')));

  assert.deepEqual(results.map(({domain,email,source})=>[domain,email,source]),[
    ['us.example','sales@us.example','https://us.example/contact'],
    ['offsite.example',null,'https://offsite.example/']
  ]);
});

test('captación: lote, envío simulado automático, deduplicación, baja e instalación', {
  skip: !database && 'Define REVEAL_TEST_DATABASE_URL con una base PostgreSQL de pruebas.',
  timeout: 25000
}, async t => {
  const schema = 'reveal_capture_test_' + randomUUID().replaceAll('-', '');
  const admin = new Pool({ connectionString: database });
  const pool = new Pool({ connectionString: database, options:'-c search_path=' + schema, max:8 });
  const previousSecret = process.env.STUDIO_PASSWORD;
  process.env.STUDIO_PASSWORD = 'capture-test-secret';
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
  const reveal = revealDB(pool);
  const app = express();
  app.use(express.json());
  let capture;
  app.use('/v1/os-brain/reveal/capture',(req,res,next) => capture(req,res,next));
  app.use('/v1/os-brain/reveal', revealRoutes({ pool, env: { REVEAL_MODE:'mock' }, startWorker:false }));
  server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const messages = [];
  capture = captureRoutes({
    pool, revealDB:reveal, workspaceMode:'mock', workspaceEnabled:true, startWorker:true, apiOrigin:base,
    env:{REVEAL_CAPTURE_MODE:'mock',REVEAL_POSTAL_ADDRESS:'123 Test St, Austin, TX 78701'},
    delivery:async message=>{
      messages.push(message);
      return { id:'fixture', simulated:true };
    }
  });
  const headers = { 'x-studio-password':process.env.STUDIO_PASSWORD, 'Content-Type':'application/json' };
  const request = async (path, method='GET', data) =>
    fetch(base + '/v1/os-brain/reveal/capture' + path,{method,headers,body:data === undefined ? undefined : JSON.stringify(data)});
  async function until(get, expected) {
    for (let attempts=0; attempts<100; attempts++) {
      const data = await get();
      if (expected(data)) return data;
      await wait(100);
    }
    assert.fail('El pipeline no llegó al estado esperado');
  }
  async function newBatch() {
    const response = await request('/batches','POST',{niche:'roofing',city:'Austin',state:'TX',limit:1});
    assert.equal(response.status,202);
    const { batch } = await response.json();
    await until(async()=> (await (await request('/batches/' + batch.id)).json()).batch, value=>value.status==='completed');
    return batch.id;
  }
  const prospects = async () => (await (await request('/prospects')).json()).prospects;
  assert.equal((await fetch(base + '/v1/os-brain/reveal/capture/prospects')).status,401);
  await newBatch();
  const [sent] = await until(prospects, items=>items[0]?.delivery_status==='simulated');
  assert.equal(sent.status,'contacted');
  assert(sent.workspace_id);
  assert.equal(messages.length,1);
  assert.match(messages[0].text,/123 Test St/);
  assert.match(messages[0].text,/simulated account matches/);
  const invite = messages[0].text.match(/https?:\/\/[^\s]+\/invite\/[^\s]+/)[0];
  const invitation = await (await fetch(invite)).text();
  const key = invitation.match(/data-key=&quot;([a-f0-9]{48})/)[1];
  const track = sourceOrigin => fetch(base + '/v1/os-brain/reveal/track', {
    method:'POST', headers:{ Origin:sourceOrigin, 'Content-Type':'text/plain;charset=UTF-8' },
    body:JSON.stringify({ api_key:key, session_id:randomUUID(), page_url:sourceOrigin + '/' })
  });
  assert.equal((await track('https://wrong.example')).status,403);
  assert.equal((await prospects())[0].status,'contacted');
  assert.equal((await track(sent.origin)).status,204);
  assert.equal((await prospects())[0].status,'installed');

  const optout = messages[0].text.match(/https?:\/\/[^\s]+\/unsubscribe\/[^\s]+/)[0];
  assert.equal((await fetch(optout)).status,200);
  assert.equal((await prospects())[0].suppressed,false);
  assert.equal((await fetch(optout,{method:'POST'})).status,200);
  const secondId = await newBatch();
  const after = (await (await request('/prospects?batch_id=' + secondId)).json()).prospects;
  assert.equal(after.length,1);
  assert.equal(after[0].id,sent.id);
  assert.equal(after[0].suppressed,true);
  assert.equal(after[0].status,'installed');
  assert.equal(messages.length,1);
});
