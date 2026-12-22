'use strict';
// Only Orion and the private diagnostic opt into this test policy.
module.exports = async function analyze(run, env=process.env) {
  const staging = env.RAILWAY_ENVIRONMENT_ID === '3c5a4d63-d7b5-4850-af38-62cb4db2dd66' &&
    env.RAILWAY_SERVICE_ID === 'd3ef19e2-8462-47a1-ad39-e5977e5741f0';
  const model = (env.URUS_DEFAULT_MODEL || 'gpt-4o-mini').trim();
  const choices = staging ? [['deepseek','deepseek-v4-flash'],['openai','gpt-4o-mini']]
    : [[/^deepseek-/i.test(model)?'deepseek':'openai',model]];
  for (const [provider,name] of choices) {
    try {
      const value = await run(provider,name);
      return {value,provider};
    } catch (error) {
      if (!staging || provider !== 'deepseek' || error?.code === 'content_filter') throw error;
      console.warn('ANALYSIS_FALLBACK',Number.isInteger(error?.status)?error.status:'unavailable');
    }
  }
};
