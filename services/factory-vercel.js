'use strict';

const { setTimeout: sleep } = require('node:timers/promises');

const API = 'https://api.vercel.com';

async function deployFactoryProject({
  name,
  repo,
  files,
  token,
  teamId,
  fetchImpl = fetch,
  wait = sleep,
  maxPolls = 60,
}) {
  if (!token) throw new Error('Falta configurar VERCEL_TOKEN.');
  if (Boolean(repo) === Boolean(files)) throw new Error('Usa un repositorio o archivos estáticos.');
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  async function request(method, path, body, description) {
    const url = new URL(path, API);
    if (teamId) url.searchParams.set('teamId', teamId);
    const response = await fetchImpl(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      const code = data?.error?.code;
      throw Object.assign(new Error(`${description}: HTTP ${response.status}${code ? ` (${code})` : ''}`),
        { status: response.status, code });
    }
    return data;
  }

  let project;
  let gitSource;
  if (repo) {
    try {
      project = await request('POST', '/v10/projects', {
        name,
        gitRepository: { type: 'github', repo },
        framework: 'vite',
      }, 'Vercel no pudo conectar el repositorio');
    } catch (error) {
      if (error.status !== 409) throw error;
      project = await request('GET', `/v9/projects/${encodeURIComponent(name)}`, undefined,
        'Vercel no pudo recuperar el proyecto existente');
      const link = project.link;
      if (link?.type !== 'github' || `${link.org}/${link.repo}`.toLowerCase() !== repo.toLowerCase()) {
        throw new Error('El proyecto existente de Vercel está vinculado a otro repositorio.');
      }
    }
    const repoId = project.link?.repoId;
    if (!project.id || !repoId) throw new Error('Vercel no confirmó el proyecto y su repositorio.');
    gitSource = { type: 'github', repoId, ref: project.link.productionBranch || 'main' };
  }

  let deployment = await request('POST', '/v13/deployments', {
    name,
    ...(project ? { project: project.id, gitSource } : {
      files,
      projectSettings: { framework: null },
    }),
    target: 'production',
  }, 'Vercel no pudo iniciar el despliegue');
  const deploymentId = deployment.id;
  if (!deploymentId) throw new Error('Vercel devolvió un despliegue sin identificador.');

  for (let attempt = 0; deployment.readyState !== 'READY'; attempt += 1) {
    const state = deployment.readyState;
    if (state === 'ERROR' || state === 'CANCELED') {
      const code = deployment.errorCode ? ` (${deployment.errorCode})` : '';
      throw new Error(`Despliegue ${deploymentId}: ${state}${code}.`);
    }
    if (attempt === maxPolls) throw new Error(`Despliegue ${deploymentId}: sigue en ${state || 'estado desconocido'}.`);
    await wait(5_000);
    deployment = await request('GET', `/v13/deployments/${encodeURIComponent(deploymentId)}`, undefined,
      `No se pudo consultar el despliegue ${deploymentId}`);
  }

  // Check only Vercel-assigned hosts, with no API credentials and no redirects.
  const assignedAliases = Array.isArray(deployment.alias) && deployment.aliasAssigned === true
    ? deployment.alias : [];
  const candidates = [...new Set([...assignedAliases, deployment.url])]
    .filter((host) => typeof host === 'string' && /^[a-z0-9-]+\.vercel\.app$/i.test(host));
  if (!candidates.length) {
    throw new Error(`Despliegue ${deploymentId}: Vercel no devolvió una URL de aplicación válida.`);
  }
  let url;
  let visitorStatus;
  for (const host of candidates) {
    const candidate = `https://${host}`;
    const page = await fetchImpl(candidate, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    });
    visitorStatus = page.status;
    const html = page.headers.get('content-type')?.includes('text/html');
    if (page.body) await page.body.cancel();
    if (page.ok && html) {
      url = candidate;
      break;
    }
  }
  if (!url) {
    throw new Error(`Despliegue ${deploymentId}: la aplicación no abrió como visitante (HTTP ${visitorStatus}).`);
  }

  const customDomain = project ? `${name}.urusverify.com` : null;
  let customDomainError = null;
  if (customDomain) {
    try {
      await request('POST', `/v10/projects/${encodeURIComponent(project.id)}/domains`,
        { name: customDomain }, 'Vercel no pudo asignar el dominio personalizado');
    } catch (error) {
      customDomainError = error.message;
    }
  }

  return {
    vercel_project_id: project?.id || deployment.projectId || null,
    vercel_deployment_id: deploymentId,
    deployment_url: url,
    custom_domain: customDomain,
    custom_domain_error: customDomainError,
    status: 'done',
  };
}

module.exports = { deployFactoryProject };
