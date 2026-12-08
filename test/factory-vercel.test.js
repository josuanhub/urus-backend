'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { deployFactoryProject } = require('../services/factory-vercel');

const name = 'cliente-12345678';
const repo = 'example/cliente';
const project = { id: 'prj_test', link: { repoId: '123', productionBranch: 'main' } };
const pending = { id: 'dpl_test', readyState: 'BUILDING' };
const ready = { id: 'dpl_test', readyState: 'READY', url: 'cliente-build.vercel.app' };
const html = () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } });

function run(...responses) {
  const source = responses[0]?.files || responses[0]?.resumeDeploymentId ? responses.shift() : { repo };
  const calls = [];
  const execute = () => deployFactoryProject({
    name, ...source, token: 'test-token', teamId: 'team_test', maxPolls: 1,
    wait: async () => {},
    fetchImpl: async (url, options) => {
      const parsed = new URL(url);
      calls.push({ parsed, options });
      if (parsed.hostname === 'api.vercel.com') {
        assert.equal(parsed.searchParams.get('teamId'), 'team_test');
      } else {
        assert.equal(options.headers, undefined);
        assert.equal(options.redirect, 'manual');
      }
      assert.ok(responses.length, 'Unexpected fetch');
      const response = responses.shift();
      return response instanceof Response ? response : Response.json(response);
    },
  });
  return { calls, execute };
}

test('waits for READY and delivers the reachable URL if the custom domain fails', async () => {
  const { calls, execute } = run(project, pending, ready,
    new Response('<html></html>', { headers: { 'content-type': 'text/html' } }),
    Response.json({ error: { code: 'domain_error' } }, { status: 403 }));
  const result = await execute();
  assert.equal(result.deployment_url, 'https://cliente-build.vercel.app');
  assert.equal(result.vercel_deployment_id, 'dpl_test');
  assert.match(result.custom_domain_error, /domain_error/);
  assert.deepEqual(calls.map(({ parsed, options }) => [options.method, parsed.pathname]), [
    ['POST', '/v10/projects'], ['POST', '/v13/deployments'], ['GET', '/v13/deployments/dpl_test'],
    ['GET', '/'], ['POST', '/v10/projects/prj_test/domains'],
  ]);
});

test('reports a failed build before attempting any public URL', async () => {
  const { calls, execute } = run(project, pending, {
    id: 'dpl_test', readyState: 'ERROR', errorCode: 'BUILD_FAILED',
  });
  await assert.rejects(execute, /dpl_test: ERROR \(BUILD_FAILED\)/);
  assert.equal(calls.length, 3);
});

test('times out a build still running', async () => {
  const { execute } = run(project, pending, pending);
  await assert.rejects(execute, /sigue en BUILDING/);
});

test('refuses to deliver a protected URL', async () => {
  const protectedPage = () => new Response('<html></html>', { status: 401 });
  const { execute } = run(project, ready, protectedPage(), ready, protectedPage(), ready, protectedPage(), ready, protectedPage());
  await assert.rejects(execute, /no abrió como visitante \(cliente-build.vercel.app: HTTP 401\)/);
});

test('reuses an existing deployment and waits for the public alias', async () => {
  const { calls, execute } = run({ resumeDeploymentId: 'dpl_test' }, ready,
    Response.redirect('https://vercel.com/login'),
    { ...ready, aliasAssigned: true, alias: ['cliente.vercel.app'] }, html());
  assert.equal((await execute()).deployment_url, 'https://cliente.vercel.app');
  assert.ok(calls.every(({ options }) => options.method === 'GET'));
});

test('uses an assigned production alias if it opens as a visitor', async () => {
  const { execute } = run(project, { ...ready, aliasAssigned: true, alias: ['cliente.vercel.app'] },
    new Response('<html></html>', { headers: { 'content-type': 'text/html' } }), {});
  assert.equal((await execute()).deployment_url, 'https://cliente.vercel.app');
});

test('refuses to deploy into an existing project linked to another repository', async () => {
  const { execute } = run(Response.json({}, { status: 409 }), {
    ...project, link: { ...project.link, type: 'github', org: 'example', repo: 'other' },
  });
  await assert.rejects(execute, /vinculado a otro repositorio/);
});

test('uploads a static demo and verifies it without linking a repository or domain', async () => {
  const files = [{ file: 'index.html', encoding: 'base64', data: 'dGVzdA==' }];
  const { calls, execute } = run({ files }, pending, ready,
    new Response('<html></html>', { headers: { 'content-type': 'text/html' } }));
  const result = await execute();
  assert.equal(result.deployment_url, 'https://cliente-build.vercel.app');
  assert.equal(result.custom_domain, null);
  assert.deepEqual(calls.map(({ parsed }) => parsed.pathname), [
    '/v13/deployments', '/v13/deployments/dpl_test', '/',
  ]);
  assert.deepEqual(JSON.parse(calls[0].options.body).files, files);
});
