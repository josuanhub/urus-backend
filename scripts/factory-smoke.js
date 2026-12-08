'use strict';

const { randomBytes } = require('node:crypto');
const { deployFactoryProject } = require('../services/factory-vercel');

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>URUS Factory · Demo de entrega</title>
<style>
:root{color-scheme:dark;font-family:system-ui,sans-serif;background:#101216;color:#eeeff2}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:1.25rem;box-sizing:border-box}
main{max-width:34rem;background:#181b21;border:1px solid #3e4148;border-radius:1rem;padding:clamp(1.5rem,5vw,3rem)}
h1{font-size:clamp(1.65rem,6vw,2.7rem);line-height:1.1;margin:.5rem 0 1rem}
p{line-height:1.55;color:#c4c7ce}
header{color:#ddbd75;font-weight:650}
details{border-top:1px solid #474a51;margin-top:1.4rem;padding-top:1rem}
summary{cursor:pointer;color:#f0d38f}
</style>
</head>
<body><main>
<header>URUS Factory</header>
<h1>Demo de entrega externa</h1>
<p>Aplicación de prueba publicada desde el entorno de pruebas de URUS.</p>
<details><summary>Ver caso de muestra</summary><p>Empresa ficticia: Taller Horizonte. Próxima acción: revisar el formulario de ingreso.</p></details>
</main></body>
</html>`;

async function main() {
  if (process.env.RAILWAY_ENVIRONMENT_NAME !== 'studio-pruebas') {
    throw new Error('Esta prueba solo se ejecuta en el entorno studio-pruebas.');
  }
  const resumeDeploymentId = process.argv[2];
  if (resumeDeploymentId && !/^dpl_[a-zA-Z0-9]+$/.test(resumeDeploymentId)) {
    throw new Error('Identificador de despliegue inválido.');
  }
  const result = await deployFactoryProject({
    name: `urus-factory-demo-${randomBytes(4).toString('hex')}`,
    token: process.env.VERCEL_TOKEN,
    teamId: process.env.VERCEL_TEAM_ID,
    ...(resumeDeploymentId ? { resumeDeploymentId } : {
      files: [{ file: 'index.html', encoding: 'base64', data: Buffer.from(html).toString('base64') }],
    }),
    maxPolls: 24,
  });
  console.log('[Factory smoke] READY', result.vercel_deployment_id, result.deployment_url);
}

main().catch((error) => {
  console.error('[Factory smoke] ERROR', error.message);
  process.exitCode = 1;
});
