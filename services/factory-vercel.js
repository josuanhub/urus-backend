'use strict';

const { setTimeout: sleep } = require('node:timers/promises');

const API = 'https://api.vercel.com';

async function deployFactoryProject({
  name,
  repo,
  files,
  resumeDeploymentId,
  token,
  teamId,
  fetchImpl = fetch,
  wait = sleep,
  maxPolls = 60,
}) {
  if (!token) throw new Error('Falta configurar VERCEL_TOKEN.');
  if ([repo, files, resumeDeploymentId].filter(Boolean).length !== 1) {
    throw new Error('Indica un repositorio, archivos estáticos o un despliegue existente.');
  }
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

  const getDeployment = (id) => request('GET', `/v13/deployments/${encodeURIComponent(id)}`, undefined,
    `No se pudo consultar el despliegue ${id}`);
  let deployment = resumeDeploymentId ? await getDeployment(resumeDeploymentId) : await request('POST', '/v13/deployments', {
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
    deployment = await getDeployment(deploymentId);
  }

  // Check only Vercel-assigned hosts, with no API credentials and no redirects.
  let url;
  const visitorStatuses = new Map();
  for (let attempt = 0; attempt < 4 && !url; attempt += 1) {
    if (attempt) {
      await wait(3_000);
      deployment = await getDeployment(deploymentId);
    }
    const assignedAliases = Array.isArray(deployment.alias) && deployment.aliasAssigned === true
      ? deployment.alias : [];
    const candidates = [...new Set([...assignedAliases, deployment.url])]
      .filter((host) => typeof host === 'string' && /^[a-z0-9-]+\.vercel\.app$/i.test(host));
    for (const host of candidates) {
      const candidate = `https://${host}`;
      const page = await fetchImpl(candidate, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(15_000),
      });
      visitorStatuses.set(host, page.status);
      const html = page.headers.get('content-type')?.includes('text/html');
      if (page.body) await page.body.cancel();
      if (page.ok && html) {
        url = candidate;
        break;
      }
    }
  }
  if (!url) {
    const details = [...visitorStatuses].map(([host, status]) => `${host}: HTTP ${status}`).join(', ');
    throw new Error(`Despliegue ${deploymentId}: la aplicación no abrió como visitante (${details || 'sin URL válida'}).`);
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
